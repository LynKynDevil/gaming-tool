/* Gaming Tool · Base: cores, estado ST, datas, língua (tr), mensagens, gravação local e persist(). */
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
function persist() {
  saveLocal();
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
