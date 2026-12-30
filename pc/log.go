//go:build windows

// Registo (log) da app: fica só neste PC, em %APPDATA%\GamingToolPC\log.txt.
// Diz o que foi detetado, o que foi ignorado e que programas a app viu sem os reconhecer como jogo.
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

const (
	logMax   = 1 << 20         // 1 MB; depois passa a log-antigo.txt e começa outro
	seenWait = 2 * time.Minute // só regista programas desconhecidos abertos há pelo menos isto
)

var logMu sync.Mutex

func logPath() string { return filepath.Join(dataDir(), "log.txt") }

func logf(format string, a ...any) {
	logMu.Lock()
	defer logMu.Unlock()
	p := logPath()
	if i, err := os.Stat(p); err == nil && i.Size() > logMax {
		old := filepath.Join(dataDir(), "log-antigo.txt")
		os.Remove(old)
		os.Rename(p, old)
	}
	f, err := os.OpenFile(p, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		return
	}
	defer f.Close()
	fmt.Fprintf(f, "%s  %s\r\n", time.Now().Format("2006-01-02 15:04:05"), fmt.Sprintf(format, a...))
}

// logErr escreve um erro numa linha, sem identificadores da conta. Chamar com mu fechado.
func logErr(s string) {
	for _, x := range []string{st.Refresh, st.UID, st.AppUID} {
		if x != "" {
			s = strings.ReplaceAll(s, x, "…")
		}
	}
	s = strings.ReplaceAll(s, apiKey, "…")
	s = strings.Join(strings.Fields(s), " ")
	if r := []rune(s); len(r) > 300 {
		s = string(r[:300]) + "…"
	}
	logf("Erro de ligação: %s", s)
}

// ---------- programas vistos e não reconhecidos ----------

type seenProg struct {
	first  time.Time
	last   time.Time
	path   string
	logged bool
}

var (
	others      map[string]*seenProg // nil até à primeira volta
	windowsDirs = []string{`:\windows\`, `\windowsapps\microsoft`}
)

// noteOthers recebe os programas que não são jogos conhecidos nem estão em pastas de jogos.
func noteOthers(list []proc, now time.Time) {
	first := others == nil
	if first {
		others = map[string]*seenProg{}
	}
	names := []string{}
	for _, p := range list {
		system := false
		for _, d := range windowsDirs {
			system = system || strings.Contains(p.path, d)
		}
		if system {
			continue
		}
		s := others[p.exe]
		if s == nil {
			s = &seenProg{first: now, path: p.path, logged: first}
			others[p.exe] = s
			names = append(names, p.exe)
		}
		s.last = now
		if !s.logged && now.Sub(s.first) >= seenWait {
			s.logged = true
			logf("Não reconhecido como jogo: %s · %s", p.exe, pathOr(p.path))
		}
	}
	if first && len(names) > 0 {
		sort.Strings(names)
		logf("Já abertos quando a app começou a vigiar, não reconhecidos como jogo: %s", strings.Join(names, ", "))
	}
	for exe, s := range others {
		if s.last.Equal(now) {
			continue
		}
		if s.logged {
			logf("Fechou (não reconhecido): %s · aberto %s · %s", exe, fmtMin(int(s.last.Sub(s.first).Seconds())), pathOr(s.path))
		}
		delete(others, exe)
	}
}

func pathOr(p string) string {
	if p == "" {
		return "o Windows não deixou ver a pasta"
	}
	return p
}
