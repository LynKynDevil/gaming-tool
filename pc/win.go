//go:build windows

// Chamadas ao Windows sem bibliotecas externas: processos, inatividade, comandos,
// arranque com o Windows, uma só cópia aberta, abrir o site e mensagens.
package main

import (
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

var (
	kernel32 = syscall.NewLazyDLL("kernel32.dll")
	user32   = syscall.NewLazyDLL("user32.dll")
	shell32  = syscall.NewLazyDLL("shell32.dll")
	advapi32 = syscall.NewLazyDLL("advapi32.dll")
	xinput   = syscall.NewLazyDLL("xinput1_4.dll")

	pCreateToolhelp32Snapshot = kernel32.NewProc("CreateToolhelp32Snapshot")
	pProcess32FirstW          = kernel32.NewProc("Process32FirstW")
	pProcess32NextW           = kernel32.NewProc("Process32NextW")
	pOpenProcess              = kernel32.NewProc("OpenProcess")
	pQueryFullProcessImageW   = kernel32.NewProc("QueryFullProcessImageNameW")
	pCloseHandle              = kernel32.NewProc("CloseHandle")
	pGetTickCount             = kernel32.NewProc("GetTickCount")
	pCreateMutexW             = kernel32.NewProc("CreateMutexW")
	pGetLastInputInfo         = user32.NewProc("GetLastInputInfo")
	pMessageBoxW              = user32.NewProc("MessageBoxW")
	pShellExecuteW            = shell32.NewProc("ShellExecuteW")
	pRegOpenKeyExW            = advapi32.NewProc("RegOpenKeyExW")
	pRegSetValueExW           = advapi32.NewProc("RegSetValueExW")
	pRegDeleteValueW          = advapi32.NewProc("RegDeleteValueW")
	pRegQueryValueExW         = advapi32.NewProc("RegQueryValueExW")
	pRegCloseKey              = advapi32.NewProc("RegCloseKey")
	pXInputGetState           = xinput.NewProc("XInputGetState")
)

type processEntry32 struct {
	Size            uint32
	Usage           uint32
	ProcessID       uint32
	DefaultHeapID   uintptr
	ModuleID        uint32
	Threads         uint32
	ParentProcessID uint32
	PriClassBase    int32
	Flags           uint32
	ExeFile         [260]uint16
}

type proc struct {
	exe  string // nome do ficheiro em minúsculas, ex.: atomicheart-win64-shipping.exe
	path string // caminho completo em minúsculas (pode vir vazio)
}

// processes devolve os programas abertos (um por nome de executável).
func processes() []proc {
	const th32csSnapProcess = 0x2
	h, _, _ := pCreateToolhelp32Snapshot.Call(th32csSnapProcess, 0)
	if h == uintptr(syscall.InvalidHandle) {
		return nil
	}
	defer pCloseHandle.Call(h)
	var e processEntry32
	e.Size = uint32(unsafe.Sizeof(e))
	seen := map[string]bool{}
	out := []proc{}
	r, _, _ := pProcess32FirstW.Call(h, uintptr(unsafe.Pointer(&e)))
	for r != 0 {
		exe := strings.ToLower(syscall.UTF16ToString(e.ExeFile[:]))
		if exe != "" && !seen[exe] {
			seen[exe] = true
			out = append(out, proc{exe: exe, path: strings.ToLower(procPath(e.ProcessID))})
		}
		r, _, _ = pProcess32NextW.Call(h, uintptr(unsafe.Pointer(&e)))
	}
	return out
}

func procPath(pid uint32) string {
	const queryLimited = 0x1000
	h, _, _ := pOpenProcess.Call(queryLimited, 0, uintptr(pid))
	if h == 0 {
		return ""
	}
	defer pCloseHandle.Call(h)
	buf := make([]uint16, 1024)
	n := uint32(len(buf))
	r, _, _ := pQueryFullProcessImageW.Call(h, 0, uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&n)))
	if r == 0 {
		return ""
	}
	return syscall.UTF16ToString(buf[:n])
}

// idleSeconds: segundos desde o último toque no teclado ou rato.
func idleSeconds() int {
	var li struct {
		Size uint32
		Time uint32
	}
	li.Size = uint32(unsafe.Sizeof(li))
	r, _, _ := pGetLastInputInfo.Call(uintptr(unsafe.Pointer(&li)))
	if r == 0 {
		return 0
	}
	now, _, _ := pGetTickCount.Call()
	return int((uint32(now) - li.Time) / 1000)
}

// padPackets: número de "pacotes" de cada comando Xbox ligado; muda quando o comando é usado.
func padPackets() [4]uint32 {
	var out [4]uint32
	if xinput.Load() != nil {
		return out
	}
	var st [16]byte
	for i := 0; i < 4; i++ {
		r, _, _ := pXInputGetState.Call(uintptr(i), uintptr(unsafe.Pointer(&st[0])))
		if r == 0 {
			out[i] = *(*uint32)(unsafe.Pointer(&st[0]))
		}
	}
	return out
}

// singleInstance: false se a app já estiver aberta.
func singleInstance() bool {
	name, _ := syscall.UTF16PtrFromString("Local\\GamingToolPC")
	h, _, err := pCreateMutexW.Call(0, 0, uintptr(unsafe.Pointer(name)))
	if h == 0 {
		return true
	}
	return err != syscall.Errno(183) // ERROR_ALREADY_EXISTS
}

func openURL(u string) {
	verb, _ := syscall.UTF16PtrFromString("open")
	p, _ := syscall.UTF16PtrFromString(u)
	pShellExecuteW.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(p)), 0, 0, 1)
}

func message(title, text string) {
	t, _ := syscall.UTF16PtrFromString(title)
	m, _ := syscall.UTF16PtrFromString(text)
	const mbIconInfo, mbTopmost = 0x40, 0x40000
	pMessageBoxW.Call(0, uintptr(unsafe.Pointer(m)), uintptr(unsafe.Pointer(t)), mbIconInfo|mbTopmost)
}

// ---- arranque com o Windows (HKCU\...\Run) ----

const runKey = `Software\Microsoft\Windows\CurrentVersion\Run`
const runName = "GamingToolPC"

func openRun(write bool) (uintptr, bool) {
	const hkcu = 0x80000001
	access := uintptr(0x20019) // KEY_READ
	if write {
		access = 0x20006 // KEY_WRITE
	}
	k, _ := syscall.UTF16PtrFromString(runKey)
	var h uintptr
	r, _, _ := pRegOpenKeyExW.Call(hkcu, uintptr(unsafe.Pointer(k)), 0, access, uintptr(unsafe.Pointer(&h)))
	return h, r == 0
}

func autostartOn() bool {
	h, ok := openRun(false)
	if !ok {
		return false
	}
	defer pRegCloseKey.Call(h)
	n, _ := syscall.UTF16PtrFromString(runName)
	r, _, _ := pRegQueryValueExW.Call(h, uintptr(unsafe.Pointer(n)), 0, 0, 0, 0)
	return r == 0
}

func setAutostart(on bool) {
	h, ok := openRun(true)
	if !ok {
		return
	}
	defer pRegCloseKey.Call(h)
	n, _ := syscall.UTF16PtrFromString(runName)
	if !on {
		pRegDeleteValueW.Call(h, uintptr(unsafe.Pointer(n)))
		return
	}
	exe, _ := os.Executable()
	exe, _ = filepath.Abs(exe)
	v := syscall.StringToUTF16(`"` + exe + `"`)
	const regSZ = 1
	pRegSetValueExW.Call(h, uintptr(unsafe.Pointer(n)), 0, regSZ, uintptr(unsafe.Pointer(&v[0])), uintptr(len(v)*2))
}

func dataDir() string {
	d := os.Getenv("APPDATA")
	if d == "" {
		d, _ = os.UserConfigDir()
	}
	p := filepath.Join(d, "GamingToolPC")
	os.MkdirAll(p, 0o700)
	return p
}
