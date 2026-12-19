// Ligação ao Firebase por REST: conta anónima da app e documentos no Firestore.
package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"
)

var errNotFound = errors.New("not found")

type fire struct {
	mu      sync.Mutex
	refresh string
	appUID  string
	idToken string
	expires time.Time
	http    *http.Client
}

func newFire(refresh, appUID string) *fire {
	return &fire{refresh: refresh, appUID: appUID, http: &http.Client{Timeout: 20 * time.Second}}
}

// signUp cria a conta anónima da app (só na primeira vez).
func (f *fire) signUp() error {
	body := strings.NewReader(`{"returnSecureToken":true}`)
	res, err := f.http.Post("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key="+apiKey, "application/json", body)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	var r struct {
		IDToken      string `json:"idToken"`
		RefreshToken string `json:"refreshToken"`
		LocalID      string `json:"localId"`
		ExpiresIn    string `json:"expiresIn"`
	}
	if res.StatusCode != 200 {
		b, _ := io.ReadAll(res.Body)
		return fmt.Errorf("signUp %d: %s", res.StatusCode, b)
	}
	if err := json.NewDecoder(res.Body).Decode(&r); err != nil {
		return err
	}
	sec, _ := strconv.Atoi(r.ExpiresIn)
	f.mu.Lock()
	f.refresh, f.appUID, f.idToken = r.RefreshToken, r.LocalID, r.IDToken
	f.expires = time.Now().Add(time.Duration(sec-120) * time.Second)
	f.mu.Unlock()
	return nil
}

func (f *fire) token() (string, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	if f.idToken != "" && time.Now().Before(f.expires) {
		return f.idToken, nil
	}
	form := url.Values{"grant_type": {"refresh_token"}, "refresh_token": {f.refresh}}
	res, err := f.http.PostForm("https://securetoken.googleapis.com/v1/token?key="+apiKey, form)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		b, _ := io.ReadAll(res.Body)
		return "", fmt.Errorf("token %d: %s", res.StatusCode, b)
	}
	var r struct {
		IDToken      string `json:"id_token"`
		RefreshToken string `json:"refresh_token"`
		ExpiresIn    string `json:"expires_in"`
		UserID       string `json:"user_id"`
	}
	if err := json.NewDecoder(res.Body).Decode(&r); err != nil {
		return "", err
	}
	sec, _ := strconv.Atoi(r.ExpiresIn)
	f.idToken, f.refresh = r.IDToken, r.RefreshToken
	if r.UserID != "" {
		f.appUID = r.UserID
	}
	f.expires = time.Now().Add(time.Duration(sec-120) * time.Second)
	return f.idToken, nil
}

const docsBase = "https://firestore.googleapis.com/v1/projects/" + projectID + "/databases/(default)/documents/"

// do faz um pedido ao Firestore; path é relativo a documents/.
func (f *fire) do(method, path string, q url.Values, body any) (map[string]any, error) {
	tok, err := f.token()
	if err != nil {
		return nil, err
	}
	u := docsBase + path
	if len(q) > 0 {
		u += "?" + q.Encode()
	}
	var rd io.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		rd = bytes.NewReader(b)
	}
	req, _ := http.NewRequest(method, u, rd)
	req.Header.Set("Authorization", "Bearer "+tok)
	req.Header.Set("Content-Type", "application/json")
	res, err := f.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	if res.StatusCode == 404 {
		return nil, errNotFound
	}
	if res.StatusCode >= 300 {
		return nil, fmt.Errorf("%s %s: %d %s", method, path, res.StatusCode, b)
	}
	out := map[string]any{}
	if len(b) > 0 {
		_ = json.Unmarshal(b, &out)
	}
	return out, nil
}

// ---- valores do Firestore ----

func sv(s string) map[string]any { return map[string]any{"stringValue": s} }
func iv(n int) map[string]any    { return map[string]any{"integerValue": strconv.Itoa(n)} }
func tv(t time.Time) map[string]any {
	return map[string]any{"timestampValue": t.UTC().Format(time.RFC3339)}
}
func av(xs []string) map[string]any {
	vals := make([]any, 0, len(xs))
	for _, x := range xs {
		vals = append(vals, sv(x))
	}
	return map[string]any{"arrayValue": map[string]any{"values": vals}}
}
func mv(m map[string]any) map[string]any {
	return map[string]any{"mapValue": map[string]any{"fields": m}}
}
func nv() map[string]any { return map[string]any{"nullValue": nil} }

func fields(doc map[string]any) map[string]any {
	if doc == nil {
		return map[string]any{}
	}
	f, _ := doc["fields"].(map[string]any)
	if f == nil {
		return map[string]any{}
	}
	return f
}
func getS(fs map[string]any, k string) string {
	v, _ := fs[k].(map[string]any)
	s, _ := v["stringValue"].(string)
	return s
}
func getI(fs map[string]any, k string, def int) int {
	v, _ := fs[k].(map[string]any)
	if s, ok := v["integerValue"].(string); ok {
		n, err := strconv.Atoi(s)
		if err == nil {
			return n
		}
	}
	if d, ok := v["doubleValue"].(float64); ok {
		return int(d)
	}
	return def
}
func getB(fs map[string]any, k string, def bool) bool {
	v, _ := fs[k].(map[string]any)
	if b, ok := v["booleanValue"].(bool); ok {
		return b
	}
	return def
}
func getA(fs map[string]any, k string) []string {
	v, _ := fs[k].(map[string]any)
	a, _ := v["arrayValue"].(map[string]any)
	vals, _ := a["values"].([]any)
	out := []string{}
	for _, x := range vals {
		if m, ok := x.(map[string]any); ok {
			if s, ok := m["stringValue"].(string); ok {
				out = append(out, s)
			}
		}
	}
	return out
}
