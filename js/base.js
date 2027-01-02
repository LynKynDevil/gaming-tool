/* Gaming Tool · Base: cores, estado ST, datas, língua (tr), mensagens, gravação local e persist(). */
/* versão do site (data da publicação): mudar sempre que se publica. Aparece na Ajuda › Versões. */
const SITE_VER = '2027.01.02';
const PAL = ['#ff5a36', '#14a3a3', '#f0a500', '#e0457b', '#2d9cdb', '#8e6cf0', '#7cb518', '#c0712f'];
const KEY = 'gaming-tool-v1';
const ST = { games: {}, sessions: {}, cfg: {} };
const FILE = 'gaming-data.json';
let mode = 'loading',
  dir = null,
  dirH = null,
  wTimer = null,
  lastMod = 0,
  editing = null,
  sesEdit = null,
  advOpen = false,
  confirmDel = null,
  calM = null,
  selDay = null,
  pending = false;

const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const T = () => ymd(new Date());
const addD = (s, n) => {
  const d = pd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const esc = v =>
  String(v ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const col = g => (g && g.role === 'avulso' ? '#8a8e95' : PAL[((g && g.color) || 0) % PAL.length]);
const LK = 'gaming-tool-lang';
let LANG = (() => {
  try {
    const v = localStorage.getItem(LK);
    if (v === 'pt' || v === 'en') return v;
  } catch (e) {}
  return /^pt/i.test(navigator.language || '') ? 'pt' : 'en';
})();
let LOC = LANG === 'en' ? 'en-GB' : 'pt-PT';
const tr = (k, ...a) => ((LANG === 'en' && EN[k]) || k).replace(/\{(\d)\}/g, (m, i) => a[i]);
const cap = x => (x ? x[0].toUpperCase() + x.slice(1) : x);
function setLang(l) {
  LANG = l;
  LOC = l === 'en' ? 'en-GB' : 'pt-PT';
  try {
    localStorage.setItem(LK, l);
  } catch (e) {}
  document.documentElement.lang = l === 'en' ? 'en' : 'pt-PT';
}
/* dias da semana a começar à segunda: 2024-01-01 foi segunda */
const wdName = (i, f) =>
  new Date(2024, 0, 1 + i)
    .toLocaleDateString(LOC, { weekday: f })
    .replace(/\.$/, '')
    .replace(/-feira$/, '');
const fmtD = s => pd(s).toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short' });
const fmtMin = m =>
  m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60 ? pad(m % 60) + ' min' : '') : m + ' min';

function msg(t) {
  const m = document.getElementById('msg');
  m.textContent = t || '';
  m.style.display = t ? 'block' : 'none';
}

/* ---------- armazenamento ---------- */
function saveLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify(ST));
  } catch (e) {}
}
function loadLocal() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    ST.games = o.games || {};
    ST.sessions = o.sessions || {};
    ST.cfg = o.cfg || {};
  } catch (e) {}
}
let toastT = null;
function toast(t) {
  const el = document.getElementById('toast');
  el.textContent = t;
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => {
    el.hidden = true;
  }, 3500);
}
/* ---------- alterações por gravar ----------
   Cada alteração fica logo neste browser (chave PK + sítio) até a gravação ser confirmada. Se a rede falhar
   ou a página fechar antes, a próxima abertura junta-a ao que está guardado. SBASE é a última versão que se
   sabe gravada: comparar com ela diz o que mudou aqui e o que mudou noutro dispositivo. */
const PK = 'gaming-tool-pend:';
let SBASE = null,
  SWHO = '',
  wFail = 0;
const whoNow = () =>
  mode === 'fb' && fbUser
    ? 'fb:' + fbUser.uid
    : mode === 'gh' && gh
      ? 'gh:' + gh.repo
      : mode === 'file' && dir
        ? 'file:' + dir.name
        : '';
const core = o => ({ games: o.games || {}, sessions: o.sessions || {}, cfg: o.cfg || {} });
function syncBase(who, data) {
  SWHO = who;
  SBASE = JSON.parse(JSON.stringify(core(data)));
}
function pendSave() {
  if (!SWHO || !SBASE || whoNow() !== SWHO) return;
  try {
    localStorage.setItem(PK + SWHO, JSON.stringify({ base: SBASE, data: core(ST) }));
  } catch (e) {}
}
function pendDrop(who) {
  try {
    localStorage.removeItem(PK + who);
  } catch (e) {}
}
const pendHas = () => {
  try {
    return !!SWHO && localStorage.getItem(PK + SWHO) !== null;
  } catch (e) {
    return false;
  }
};
/* gravação confirmada: se entretanto houve outra alteração, essa continua por gravar */
function pendDone(who, data) {
  syncBase(who, data);
  wFail = 0;
  if (wTimer) pendSave();
  else pendDrop(who);
}
/* ao abrir: junta o que ficou por gravar ao que veio do servidor. Devolve true se é preciso gravar. */
function pendTake(who, server) {
  let p = null;
  try {
    p = JSON.parse(localStorage.getItem(PK + who) || 'null');
  } catch (e) {}
  if (!p || !p.base || !p.data) return false;
  const m = merge3(p.base, p.data, server);
  if (same(m, core(server))) {
    pendDrop(who);
    return false;
  }
  useData(m);
  toast(tr('Recuperei alterações que ainda não estavam gravadas.'));
  return true;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
/* junta por chave: o que mudou aqui (m) em relação à base (b) passa para a versão do servidor (s) */
function mergeObj(b, m, s, deep) {
  const out = { ...s };
  for (const k of new Set([...Object.keys(b), ...Object.keys(m)])) {
    if (same(b[k], m[k])) continue;
    if (!(k in m)) delete out[k];
    else if (deep && isObj(b[k]) && isObj(m[k]) && isObj(s[k])) out[k] = mergeObj(b[k], m[k], s[k], false);
    else out[k] = m[k];
  }
  return out;
}
function mergeArr(b, m, s) {
  const J = x => JSON.stringify(x),
    B = new Set(b.map(J)),
    M = new Set(m.map(J)),
    S = new Set(s.map(J));
  return [...s.filter(x => !B.has(J(x)) || M.has(J(x))), ...m.filter(x => !B.has(J(x)) && !S.has(J(x)))];
}
function merge3(b, m, s) {
  b = core(b);
  m = core(m);
  s = core(s);
  const cfg = mergeObj(b.cfg, m.cfg, s.cfg, false),
    pick = (from, k) => {
      if (k in from) cfg[k] = from[k];
      else delete cfg[k];
    };
  /* listas (jokers, Quero jogar, programas ignorados): juntam-se as entradas dos dois lados */
  for (const k of ['jkLog', 'wish', 'pcIgn'])
    if (Array.isArray(m.cfg[k]) && Array.isArray(s.cfg[k]) && !same(b.cfg[k], s.cfg[k]))
      cfg[k] = mergeArr(b.cfg[k] || [], m.cfg[k], s.cfg[k]);
  /* o bloco atual só faz sentido em conjunto: se mudou no servidor, vale o do servidor */
  const blk = ['currentId', 'blockStart', 'carry', 'ext'];
  if (blk.some(k => !same(b.cfg[k], s.cfg[k]))) blk.forEach(k => pick(s.cfg, k));
  pick(s.cfg, '_saved');
  return {
    games: mergeObj(b.games, m.games, s.games, true),
    sessions: mergeObj(b.sessions, m.sessions, s.sessions, true),
    cfg
  };
}
/* a gravação falhou: volta a tentar sozinho (5 s, 10 s, 20 s… até 1 min) */
function retryLater(fn) {
  if (wTimer) return;
  wTimer = setTimeout(fn, Math.min(60000, 5000 * 2 ** wFail));
  wFail++;
}
/* grava já o que está à espera (página a fechar, rede de volta) */
function flushNow() {
  if (!wTimer) return Promise.resolve();
  clearTimeout(wTimer);
  wTimer = null;
  return mode === 'fb' ? fbWrite() : mode === 'gh' ? ghWrite() : mode === 'file' ? writeNow() : Promise.resolve();
}
addEventListener('online', flushNow);
addEventListener('pagehide', flushNow);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushNow();
});
function persist() {
  saveLocal();
  pendSave();
  if (mode === 'file') {
    clearTimeout(wTimer);
    wTimer = setTimeout(writeNow, 300);
  }
  if (mode === 'gh') {
    clearTimeout(wTimer);
    wTimer = setTimeout(ghWrite, 800);
  }
  if (mode === 'fb') {
    clearTimeout(wTimer);
    wTimer = setTimeout(fbWrite, 800);
  }
}
