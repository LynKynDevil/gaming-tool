//go:build windows

// Gaming Tool · App do PC
// Vê que jogos estão abertos e durante quanto tempo, e envia cada sessão para a caixa
// "Detetado no PC" do site, onde a pessoa decide o que fazer. Nada é registado sozinho.
// Só lê a lista de programas abertos: não mexe nos jogos nem em anti-cheats.
package main

import (
	"crypto/rand"
	"encoding/json"
	"fmt"
	"math/big"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

const (
	version   = "1.0.4"
	apiKey    = "AIzaSyA3QmPB7nmrTUSh2PKDfyxv0_ywKF8HOIs"
	projectID = "gaming-tool-13caa"
	siteURL   = "https://lynkyndevil.github.io/gaming-tool/"
	tick      = 30 * time.Second
	endAfter  = 3 * time.Minute  // o jogo fechado há mais disto termina a sessão
	idleAfter = 10 * 60          // segundos sem teclado, rato ou comando = parado
	codeLife  = 10 * time.Minute // validade do código de ligação
)

// Pastas onde costumam estar jogos: servem para sugerir programas que ainda não estão na lista.
var gameDirs = []string{
	`\steamapps\common\`, `\epic games\`, `\xboxgames\`, `\gog games\`, `\gog galaxy\games\`,
	`\ubisoft game launcher\games\`, `\ea games\`, `\riot games\`, `\battle.net\`, `\rockstar games\`,
	`\origin games\`, `\amazon games\library\`, `\games\`, `\jogos\`,
}

// Programas que nunca contam (lançadores, ajudantes, anti-cheat).
var alwaysIgnore = []string{
	"steam.exe", "steamwebhelper.exe", "epicgameslauncher.exe", "epicwebhelper.exe", "galaxyclient.exe",
	"eadesktop.exe", "upc.exe", "ubisoftconnect.exe", "battle.net.exe", "riotclientservices.exe",
	"riotclientux.exe", "xboxapp.exe", "gamebar.exe", "unrealcefsubprocess.exe", "crashreportclient.exe",
	"easyanticheat.exe", "easyanticheat_eos.exe", "beservice.exe", "vgtray.exe", "socialclubhelper.exe",
}

type session struct {
	Exe    string    `json:"exe"`
	Name   string    `json:"name"`
	Start  time.Time `json:"start"`
	Last   time.Time `json:"last"`
	Active int       `json:"active"` // segundos
	Idle   int       `json:"idle"`
	// Running: o programa está aberto agora. Depois de fechar, a sessão espera 3 minutos
	// (para o caso de o jogo reabrir) mas já não aparece como "a jogar".
	Running bool `json:"running"`
	// Parts: o mesmo tempo repartido por dia, para as sessões que passam da meia-noite.
	Parts []part `json:"parts,omitempty"`
}

type part struct {
	Day    string `json:"day"`
	Start  string `json:"start"`
	End    string `json:"end"`
	Active int    `json:"active"` // segundos
	Idle   int    `json:"idle"`
}

const dayFmt, hourFmt = "2006-01-02", "15:04"

// add conta mais um passo (segundos) da sessão no dia em que aconteceu.
func (s *session) add(now time.Time, active, idle int) {
	if len(s.Parts) == 0 {
		// sessão nova, ou começada numa versão anterior da app (traz o tempo já contado)
		s.Parts = []part{{Day: s.Start.Format(dayFmt), Start: s.Start.Format(hourFmt), End: s.Last.Format(hourFmt), Active: s.Active, Idle: s.Idle}}
	}
	day := now.Format(dayFmt)
	if p := &s.Parts[len(s.Parts)-1]; p.Day != day {
		s.Parts = append(s.Parts, part{Day: day, Start: now.Format(hourFmt)})
	}
	p := &s.Parts[len(s.Parts)-1]
	p.Active += active
	p.Idle += idle
	p.End = now.Format(hourFmt)
	s.Active += active
	s.Idle += idle
}

// days devolve as partes a enviar. Um bocado com menos de min segundos ativos junta-se
// ao dia do lado: não se perde tempo nem fica um dia com um ou dois minutos.
func (s *session) days(min int) []part {
	l := append([]part(nil), s.Parts...)
	for len(l) > 1 {
		i := 0
		for i < len(l) && l[i].Active >= min {
			i++
		}
		if i == len(l) {
			break
		}
		if i == 0 {
			l[1].Start = l[0].Start
			l[1].Active += l[0].Active
			l[1].Idle += l[0].Idle
			l = l[1:]
			continue
		}
		l[i-1].End = l[i].End
		l[i-1].Active += l[i].Active
		l[i-1].Idle += l[i].Idle
		l = append(l[:i], l[i+1:]...)
	}
	return l
}

type pending struct {
	Exe, Name, Day, Start, End string
	Active, Idle               int
}

type state struct {
	Refresh   string              `json:"refresh"`
	AppUID    string              `json:"app"`
	UID       string              `json:"uid"`
	Code      string              `json:"code"`
	CodeAt    time.Time           `json:"codeAt"`
	Started   bool                `json:"started"`
	Shown     bool                `json:"shown"` // o site já abriu sozinho com um código
	PauseTill time.Time           `json:"pauseTill"`
	Open      map[string]*session `json:"open"`
	Queue     []pending           `json:"queue"`
}

// Definições que o site escreve no documento do PC.
type remote struct {
	Who    string
	Exes   map[string]string // executável -> nome do jogo
	Ignore map[string]bool
	Min    int
	Idle   bool
}

var (
	mu      sync.Mutex
	st      state
	rc      = remote{Exes: map[string]string{}, Ignore: map[string]bool{}, Min: 5, Idle: true}
	fb      *fire
	online  = true
	lastErr string
)

func statePath() string { return filepath.Join(dataDir(), "state.json") }

func load() {
	b, err := os.ReadFile(statePath())
	if err == nil {
		json.Unmarshal(b, &st)
	}
	if st.Open == nil {
		st.Open = map[string]*session{}
	}
}

func save() {
	b, _ := json.MarshalIndent(st, "", " ")
	tmp := statePath() + ".tmp"
	if os.WriteFile(tmp, b, 0o600) == nil {
		os.Rename(tmp, statePath())
	}
}

func newCode() string {
	n, _ := rand.Int(rand.Reader, big.NewInt(1000000))
	return fmt.Sprintf("%06d", n.Int64())
}

func pretty(code string) string {
	if len(code) == 6 {
		return code[:3] + " " + code[3:]
	}
	return code
}

func hostName() string {
	h, _ := os.Hostname()
	if h == "" {
		h = "PC"
	}
	return h
}

func fmtMin(sec int) string {
	m := sec / 60
	if m < 60 {
		return fmt.Sprintf("%d min", m)
	}
	return fmt.Sprintf("%d h %02d", m/60, m%60)
}

// ---------- ligação à conta ----------

// pairStep: cria/renova o código e vê se o site já o usou. Devolve true quando fica ligado.
func pairStep() bool {
	mu.Lock()
	code, at := st.Code, st.CodeAt
	mu.Unlock()
	if code == "" || time.Since(at) > codeLife {
		code = newCode()
		_, err := fb.do("PATCH", "pair/"+code, url.Values{"currentDocument.exists": {"false"}}, map[string]any{
			"fields": map[string]any{"app": sv(fb.appUID), "name": sv(hostName()), "created": tv(time.Now())},
		})
		if err != nil {
			setErr(err)
			return false
		}
		mu.Lock()
		st.Code, st.CodeAt = code, time.Now()
		first := !st.Shown
		st.Shown = true
		save()
		mu.Unlock()
		// O site só abre sozinho da primeira vez. Quando o código expira, o novo aparece
		// no ícone; para abrir o site outra vez há "Mostrar o código outra vez" no menu.
		if first {
			showCode(code)
		}
		return false
	}
	doc, err := fb.do("GET", "pair/"+code, nil, nil)
	if err != nil {
		if err == errNotFound {
			mu.Lock()
			st.Code = ""
			mu.Unlock()
		} else {
			setErr(err)
		}
		return false
	}
	uid := getS(fields(doc), "uid")
	if uid == "" {
		return false
	}
	fb.do("DELETE", "pair/"+code, nil, nil)
	mu.Lock()
	st.UID, st.Code = uid, ""
	logf("Ligada à conta")
	save()
	mu.Unlock()
	refreshRemote()
	trayUpdate(view(fmt.Sprintf("Ligada a %s", whoOr("ti")), "A app vai mostrar no site os jogos que deteta."))
	return true
}

func showCode(code string) {
	trayUpdate(view("Código: "+pretty(code), "No site: Definições › App do PC › código "+pretty(code)))
	openURL(siteURL + "?pc=" + code + "#definicoes")
	go message("Gaming Tool · PC", "Liga a app à tua conta:\n\nNo site, abre Definições › App do PC e escreve o código\n\n        "+pretty(code)+"\n\nO site já abriu com o código preenchido. Válido 10 minutos.")
}

func whoOr(def string) string {
	mu.Lock()
	defer mu.Unlock()
	if rc.Who != "" {
		return rc.Who
	}
	return def
}

func devPath() string { return "users/" + st.UID + "/devices/" + fb.appUID }

// refreshRemote lê as definições que o site guardou para este PC.
func refreshRemote() {
	mu.Lock()
	if st.UID == "" {
		mu.Unlock()
		return
	}
	p := devPath()
	mu.Unlock()
	doc, err := fb.do("GET", p, nil, nil)
	if err == errNotFound {
		// O PC foi desligado no site: volta a pedir código.
		mu.Lock()
		st.UID, st.Shown = "", false
		logf("PC desligado no site: à espera de nova ligação")
		save()
		mu.Unlock()
		return
	}
	if err != nil {
		setErr(err)
		return
	}
	f := fields(doc)
	r := remote{Who: getS(f, "who"), Exes: map[string]string{}, Ignore: map[string]bool{}, Min: getI(f, "min", 5), Idle: getB(f, "idle", true)}
	for _, x := range getA(f, "exes") {
		if i := strings.Index(x, "|"); i > 0 {
			r.Exes[strings.ToLower(x[:i])] = x[i+1:]
		}
	}
	for _, x := range getA(f, "ign") {
		r.Ignore[strings.ToLower(x)] = true
	}
	mu.Lock()
	if !online {
		logf("Ligação reposta")
	}
	if fmt.Sprint(r) != fmt.Sprint(rc) {
		logf("Definições do site: %d executáveis associados, %d ignorados, mínimo %d min, descontar tempo parado: %t", len(r.Exes), len(r.Ignore), r.Min, r.Idle)
	}
	rc = r
	online = true
	lastErr = ""
	mu.Unlock()
}

func setErr(err error) {
	mu.Lock()
	if online || lastErr != err.Error() {
		logErr(err.Error())
	}
	online = false
	lastErr = err.Error()
	mu.Unlock()
}

// ---------- deteção ----------

var lastPads [4]uint32
var padAt time.Time

func userIdle() bool {
	p := padPackets()
	if p != lastPads {
		lastPads, padAt = p, time.Now()
	}
	kb := idleSeconds()
	pad := int(time.Since(padAt).Seconds())
	if padAt.IsZero() {
		pad = kb
	}
	if pad < kb {
		kb = pad
	}
	return kb >= idleAfter
}

func ignored(exe string) bool {
	for _, x := range alwaysIgnore {
		if x == exe {
			return true
		}
	}
	return rc.Ignore[exe]
}

func gameLike(p proc) bool {
	if p.path == "" {
		return false
	}
	for _, d := range gameDirs {
		if strings.Contains(p.path, d) {
			return true
		}
	}
	return false
}

// scan: um passo de vigia. Devolve os programas tipo jogo abertos (para as sugestões do site).
func scan() []string {
	now := time.Now()
	procs := processes()
	idle := userIdle()
	mu.Lock()
	defer mu.Unlock()
	paused := now.Before(st.PauseTill)
	open := []string{}
	running := map[string]bool{}
	unknown := []proc{}
	for _, p := range procs {
		if ignored(p.exe) {
			continue
		}
		name, known := rc.Exes[p.exe]
		if !known && !gameLike(p) {
			unknown = append(unknown, p)
			continue
		}
		open = append(open, p.exe)
		if paused || st.UID == "" {
			continue
		}
		running[p.exe] = true
		s := st.Open[p.exe]
		if s == nil {
			s = &session{Exe: p.exe, Name: name, Start: now, Last: now}
			st.Open[p.exe] = s
			if known {
				logf("Jogo aberto: %s (%s)", p.exe, name)
			} else {
				logf("Jogo aberto: %s (ainda não está na lista do site) · %s", p.exe, p.path)
			}
		}
		step := int(now.Sub(s.Last).Seconds())
		if step <= 0 || step > 120 { // PC suspenso ou primeira volta
			step = int(tick.Seconds())
		}
		if rc.Idle && idle {
			s.add(now, 0, step)
		} else {
			s.add(now, step, 0)
		}
		s.Last = now
		if name != "" {
			s.Name = name
		}
	}
	noteOthers(unknown, now)
	for exe, s := range st.Open {
		s.Running = running[exe]
		if s.Running {
			continue
		}
		if now.Sub(s.Last) > endAfter || paused {
			sum := fmt.Sprintf("%s · %s às %s · ativo %s · parado %s", s.Exe, s.Start.Format("15:04"), s.Last.Format("15:04"), fmtMin(s.Active), fmtMin(s.Idle))
			if s.Active < rc.Min*60 {
				logf("Sessão ignorada (menos de %d min ativos): %s", rc.Min, sum)
			} else {
				logf("Sessão terminada: %s", sum)
				l := s.days(rc.Min * 60)
				if len(l) > 1 {
					logf("Passou da meia-noite: dividida por %d dias", len(l))
				}
				for _, p := range l {
					st.Queue = append(st.Queue, pending{
						Exe: s.Exe, Name: s.Name, Day: p.Day, Start: p.Start, End: p.End,
						Active: p.Active / 60, Idle: p.Idle / 60,
					})
				}
			}
			delete(st.Open, exe)
		}
	}
	save()
	sort.Strings(open)
	return open
}

// ---------- envio ----------

// O Firestore recusa sessões com 1440 minutos ou mais, e uma recusa prendia todas as seguintes.
const maxMin = 1439

func capMin(n int) int {
	if n > maxMin {
		return maxMin
	}
	return n
}

func flush() {
	mu.Lock()
	if st.UID == "" || len(st.Queue) == 0 {
		mu.Unlock()
		return
	}
	q := append([]pending(nil), st.Queue...)
	uid := st.UID
	mu.Unlock()
	sent := 0
	for _, p := range q {
		_, err := fb.do("POST", "users/"+uid+"/inbox", nil, map[string]any{"fields": map[string]any{
			"dev": sv(fb.appUID), "exe": sv(p.Exe), "name": sv(p.Name), "day": sv(p.Day),
			"start": sv(p.Start), "end": sv(p.End), "active": iv(capMin(p.Active)), "idle": iv(p.Idle), "v": sv(version),
		}})
		if err != nil {
			setErr(err)
			break
		}
		sent++
		logf("Enviada para rever no site: %s · %s · %d min", p.Exe, p.Day, capMin(p.Active))
	}
	mu.Lock()
	st.Queue = st.Queue[sent:]
	save()
	mu.Unlock()
}

var lastOpen, lastNow string
var lastSeen time.Time

func heartbeat(open []string) {
	mu.Lock()
	if st.UID == "" {
		mu.Unlock()
		return
	}
	var cur *session
	for _, s := range st.Open {
		if s.Running && (cur == nil || s.Active > cur.Active) {
			cur = s
		}
	}
	p := devPath()
	mu.Unlock()
	now := nv()
	nowKey := ""
	if cur != nil {
		n := cur.Name
		if n == "" {
			n = cur.Exe
		}
		now = mv(map[string]any{"name": sv(n), "since": sv(cur.Start.Format("15:04")), "active": iv(cur.Active / 60)})
		nowKey = n + fmt.Sprint(cur.Active/120)
	}
	openKey := strings.Join(open, ",")
	if openKey == lastOpen && nowKey == lastNow && time.Since(lastSeen) < 5*time.Minute {
		return
	}
	q := url.Values{"updateMask.fieldPaths": {"seen", "open", "now", "version"}, "currentDocument.exists": {"true"}}
	_, err := fb.do("PATCH", p, q, map[string]any{"fields": map[string]any{
		"seen": tv(time.Now()), "open": av(open), "now": now, "version": sv(version),
	}})
	if err == errNotFound {
		refreshRemote()
		return
	}
	if err != nil {
		setErr(err)
		return
	}
	lastOpen, lastNow, lastSeen = openKey, nowKey, time.Now()
}

// ---------- ícone ----------

func view(status, tip string) trayView {
	mu.Lock()
	defer mu.Unlock()
	icon := "on"
	if !online {
		icon = "err"
	} else if time.Now().Before(st.PauseTill) || st.UID == "" {
		icon = "off"
	}
	v := trayView{Icon: icon, Status: status, Tip: "Gaming Tool · " + status, Paused: time.Now().Before(st.PauseTill), Paired: st.UID != ""}
	if tip != "" {
		v.Balloon = [2]string{"Gaming Tool · PC", tip}
	}
	return v
}

func statusLine() string {
	mu.Lock()
	uid, code := st.UID, st.Code
	paused := time.Now().Before(st.PauseTill)
	till := st.PauseTill
	var cur *session
	for _, s := range st.Open {
		if s.Running && (cur == nil || s.Active > cur.Active) {
			cur = s
		}
	}
	off := !online
	mu.Unlock()
	switch {
	case uid == "" && code != "":
		return "Código para ligar: " + pretty(code)
	case uid == "":
		return "A preparar a ligação…"
	case off:
		return "Sem ligação · guarda e envia depois"
	case paused:
		return "Em pausa até às " + till.Format("15:04")
	case cur != nil:
		n := cur.Name
		if n == "" {
			n = cur.Exe
		}
		return fmt.Sprintf("A jogar: %s · %s", n, fmtMin(cur.Active))
	}
	return "A vigiar · nenhum jogo aberto"
}

const (
	cmStatus = iota + 1
	cmSite
	cmPause
	cmAuto
	cmCode
	cmLog
	cmQuit
)

func menu() []menuItem {
	mu.Lock()
	paused := time.Now().Before(st.PauseTill)
	paired := st.UID != ""
	mu.Unlock()
	items := []menuItem{{ID: cmStatus, Label: statusLine(), Flags: mfGrayed}, {Flags: mfSeparator}, {ID: cmSite, Label: "Abrir o site"}, {ID: cmLog, Label: "Abrir o registo"}}
	if !paired {
		items = append(items, menuItem{ID: cmCode, Label: "Mostrar o código outra vez"})
	} else if paused {
		items = append(items, menuItem{ID: cmPause, Label: "Retomar agora"})
	} else {
		items = append(items, menuItem{ID: cmPause, Label: "Pausar 1 hora"})
	}
	var auto uintptr
	if autostartOn() {
		auto = mfChecked
	}
	items = append(items, menuItem{ID: cmAuto, Label: "Arrancar com o Windows", Flags: auto}, menuItem{Flags: mfSeparator}, menuItem{ID: cmQuit, Label: "Sair (deixa de detetar)"})
	return items
}

func command(id int) {
	switch id {
	case cmSite:
		openURL(siteURL + "#hoje")
	case cmLog:
		openURL(logPath())
	case cmPause:
		mu.Lock()
		if time.Now().Before(st.PauseTill) {
			st.PauseTill = time.Time{}
			logf("Pausa terminada")
		} else {
			st.PauseTill = time.Now().Add(time.Hour)
			logf("Em pausa durante 1 hora")
		}
		save()
		mu.Unlock()
		trayUpdate(view(statusLine(), ""))
	case cmAuto:
		setAutostart(!autostartOn())
	case cmCode:
		mu.Lock()
		code := st.Code
		mu.Unlock()
		if code != "" {
			showCode(code)
		}
	case cmQuit:
		logf("App fechada pelo menu")
		mu.Lock()
		save()
		mu.Unlock()
		trayQuit()
	}
}

// ---------- arranque ----------

func main() {
	if !singleInstance() {
		message("Gaming Tool · PC", "A app já está aberta: procura o ícone junto ao relógio.")
		return
	}
	load()
	logf("App iniciada · versão %s · ligada à conta: %t", version, st.UID != "")
	if !st.Started {
		setAutostart(true)
		st.Started = true
		save()
	}
	fb = newFire(st.Refresh, st.AppUID)
	menuFunc, onMenu = menu, command
	go loop()
	runTray(view("A arrancar…", ""))
}

func loop() {
	for st.Refresh == "" {
		if err := fb.signUp(); err != nil {
			setErr(err)
			trayUpdate(view("Sem ligação à internet", ""))
			time.Sleep(time.Minute)
			continue
		}
		mu.Lock()
		st.Refresh, st.AppUID = fb.refresh, fb.appUID
		save()
		mu.Unlock()
	}
	refreshRemote()
	t := time.NewTicker(tick)
	defer t.Stop()
	n := 0
	for {
		mu.Lock()
		paired := st.UID != ""
		mu.Unlock()
		if !paired {
			pairStep()
		} else {
			if n%4 == 0 { // a cada 2 minutos
				refreshRemote()
			}
			open := scan()
			flush()
			heartbeat(open)
		}
		trayUpdate(view(statusLine(), ""))
		n++
		if !paired {
			time.Sleep(5 * time.Second) // à espera do código: verifica mais vezes
			continue
		}
		<-t.C
	}
}
