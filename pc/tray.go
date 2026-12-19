//go:build windows

// Ícone junto ao relógio com um menu, feito diretamente com a API do Windows.
package main

import (
	"os"
	"path/filepath"
	"runtime"
	"sync"
	"syscall"
	"unsafe"
)

var (
	pRegisterClassExW = user32.NewProc("RegisterClassExW")
	pCreateWindowExW  = user32.NewProc("CreateWindowExW")
	pDefWindowProcW   = user32.NewProc("DefWindowProcW")
	pGetMessageW      = user32.NewProc("GetMessageW")
	pTranslateMessage = user32.NewProc("TranslateMessage")
	pDispatchMessageW = user32.NewProc("DispatchMessageW")
	pPostMessageW     = user32.NewProc("PostMessageW")
	pPostQuitMessage  = user32.NewProc("PostQuitMessage")
	pCreatePopupMenu  = user32.NewProc("CreatePopupMenu")
	pAppendMenuW      = user32.NewProc("AppendMenuW")
	pTrackPopupMenu   = user32.NewProc("TrackPopupMenu")
	pDestroyMenu      = user32.NewProc("DestroyMenu")
	pGetCursorPos     = user32.NewProc("GetCursorPos")
	pSetForegroundWin = user32.NewProc("SetForegroundWindow")
	pLoadImageW       = user32.NewProc("LoadImageW")
	pShellNotifyIconW = shell32.NewProc("Shell_NotifyIconW")
	pGetModuleHandleW = kernel32.NewProc("GetModuleHandleW")
)

const (
	wmApp        = 0x8000
	wmTray       = wmApp + 1
	wmRefresh    = wmApp + 2
	wmLButtonUp  = 0x0202
	wmRButtonUp  = 0x0205
	wmDestroy    = 0x0002
	nimAdd       = 0
	nimModify    = 1
	nimDelete    = 2
	nifMessage   = 0x1
	nifIcon      = 0x2
	nifTip       = 0x4
	nifInfo      = 0x10
	mfString     = 0x0
	mfGrayed     = 0x1
	mfChecked    = 0x8
	mfSeparator  = 0x800
	tpmReturnCmd = 0x100
	tpmRightBtn  = 0x2
)

type notifyIconData struct {
	Size            uint32
	Wnd             uintptr
	ID              uint32
	Flags           uint32
	CallbackMessage uint32
	Icon            uintptr
	Tip             [128]uint16
	State           uint32
	StateMask       uint32
	Info            [256]uint16
	Version         uint32
	InfoTitle       [64]uint16
	InfoFlags       uint32
	GUIDItem        [16]byte
	BalloonIcon     uintptr
}

type wndClassEx struct {
	Size       uint32
	Style      uint32
	WndProc    uintptr
	ClsExtra   int32
	WndExtra   int32
	Instance   uintptr
	Icon       uintptr
	Cursor     uintptr
	Background uintptr
	MenuName   *uint16
	ClassName  *uint16
	IconSm     uintptr
}

type msg struct {
	Wnd     uintptr
	Message uint32
	WParam  uintptr
	LParam  uintptr
	Time    uint32
	Pt      struct{ X, Y int32 }
	Private uint32
}

// O que o ícone mostra; muda a partir do ciclo principal e é aplicado na linha do ícone.
type trayView struct {
	Icon    string // "on", "off", "err"
	Tip     string
	Status  string // primeira linha do menu
	Balloon [2]string
	Paused  bool
	Paired  bool
}

type menuItem struct {
	ID    int
	Label string
	Flags uintptr
}

var (
	trayMu   sync.Mutex
	trayNext trayView
	trayWnd  uintptr
	icons    = map[string]uintptr{}
	// onMenu recebe o comando escolhido; montado no main.
	onMenu   func(id int)
	menuFunc func() []menuItem
)

func trayUpdate(v trayView) {
	trayMu.Lock()
	trayNext = v
	w := trayWnd
	trayMu.Unlock()
	if w != 0 {
		pPostMessageW.Call(w, wmRefresh, 0, 0)
	}
}

func loadIcons() {
	dir := dataDir()
	for name, data := range iconFiles {
		p := filepath.Join(dir, "icon-"+name+".ico")
		os.WriteFile(p, data, 0o600)
		ps, _ := syscall.UTF16PtrFromString(p)
		const imageIcon, lrLoadFromFile, lrDefaultSize = 1, 0x10, 0x40
		h, _, _ := pLoadImageW.Call(0, uintptr(unsafe.Pointer(ps)), imageIcon, 0, 0, lrLoadFromFile|lrDefaultSize)
		icons[name] = h
	}
}

func copyUTF16(dst []uint16, s string) {
	u := syscall.StringToUTF16(s)
	if len(u) > len(dst) {
		u = u[:len(dst)]
		u[len(u)-1] = 0
	}
	copy(dst, u)
}

func notify(op uintptr, v trayView, balloon bool) {
	var d notifyIconData
	d.Size = uint32(unsafe.Sizeof(d))
	d.Wnd = trayWnd
	d.ID = 1
	d.Flags = nifMessage | nifIcon | nifTip
	d.CallbackMessage = wmTray
	d.Icon = icons[v.Icon]
	copyUTF16(d.Tip[:], v.Tip)
	if balloon && v.Balloon[1] != "" {
		d.Flags |= nifInfo
		copyUTF16(d.InfoTitle[:], v.Balloon[0])
		copyUTF16(d.Info[:], v.Balloon[1])
		d.InfoFlags = 1 // NIIF_INFO
	}
	pShellNotifyIconW.Call(op, uintptr(unsafe.Pointer(&d)))
}

func showMenu() {
	m, _, _ := pCreatePopupMenu.Call()
	for _, it := range menuFunc() {
		if it.Flags&mfSeparator != 0 {
			pAppendMenuW.Call(m, mfSeparator, 0, 0)
			continue
		}
		l, _ := syscall.UTF16PtrFromString(it.Label)
		pAppendMenuW.Call(m, mfString|it.Flags, uintptr(it.ID), uintptr(unsafe.Pointer(l)))
	}
	var pt struct{ X, Y int32 }
	pGetCursorPos.Call(uintptr(unsafe.Pointer(&pt)))
	pSetForegroundWin.Call(trayWnd)
	id, _, _ := pTrackPopupMenu.Call(m, tpmReturnCmd|tpmRightBtn, uintptr(pt.X), uintptr(pt.Y), 0, trayWnd, 0)
	pDestroyMenu.Call(m)
	if id != 0 && onMenu != nil {
		go onMenu(int(id))
	}
}

var lastBalloon string

func wndProc(hwnd uintptr, m uint32, wp, lp uintptr) uintptr {
	switch m {
	case wmTray:
		if lp == wmRButtonUp || lp == wmLButtonUp {
			showMenu()
		}
		return 0
	case wmRefresh:
		trayMu.Lock()
		v := trayNext
		trayMu.Unlock()
		b := v.Balloon[0] + v.Balloon[1]
		notify(nimModify, v, b != "" && b != lastBalloon)
		lastBalloon = b
		return 0
	case wmDestroy:
		notify(nimDelete, trayView{}, false)
		pPostQuitMessage.Call(0)
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(hwnd, uintptr(m), wp, lp)
	return r
}

// runTray fica com a linha principal até a app fechar.
func runTray(first trayView) {
	runtime.LockOSThread()
	loadIcons()
	inst, _, _ := pGetModuleHandleW.Call(0)
	cls, _ := syscall.UTF16PtrFromString("GamingToolPCTray")
	wc := wndClassEx{WndProc: syscall.NewCallback(wndProc), Instance: inst, ClassName: cls}
	wc.Size = uint32(unsafe.Sizeof(wc))
	pRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc)))
	const hwndMessage = ^uintptr(2) // (HWND)-3
	w, _, _ := pCreateWindowExW.Call(0, uintptr(unsafe.Pointer(cls)), uintptr(unsafe.Pointer(cls)), 0, 0, 0, 0, 0, hwndMessage, 0, inst, 0)
	trayMu.Lock()
	trayWnd = w
	trayMu.Unlock()
	notify(nimAdd, first, false)
	pPostMessageW.Call(w, wmRefresh, 0, 0)
	var mm msg
	for {
		r, _, _ := pGetMessageW.Call(uintptr(unsafe.Pointer(&mm)), 0, 0, 0)
		if r == 0 || int32(r) == -1 {
			break
		}
		pTranslateMessage.Call(uintptr(unsafe.Pointer(&mm)))
		pDispatchMessageW.Call(uintptr(unsafe.Pointer(&mm)))
	}
}

func trayQuit() {
	trayMu.Lock()
	w := trayWnd
	trayMu.Unlock()
	notify(nimDelete, trayView{}, false)
	if w != 0 {
		pPostMessageW.Call(w, wmDestroy, 0, 0)
	}
	os.Exit(0)
}
