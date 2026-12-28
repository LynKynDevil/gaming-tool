/* Gaming Tool · Gravar e carregar: jogos, sessões, definições, pasta do PC, exportar/importar. */
async function ghLogout() {
  await flushOut();
  msg('');
  NEWS = undefined;
  try {
    localStorage.removeItem(GHK);
    localStorage.removeItem(KEY);
  } catch (e) {}
  gh = null;
  ghSha = null;
  useData({});
  mode = 'connect';
  authView = isWeb() ? 'login' : 'gh';
  render(true);
}
/* antes de sair: tenta gravar o que falta (no máximo 4 s). O que não der fica guardado para a próxima entrada. */
async function flushOut() {
  if (pendHas()) await Promise.race([flushNow(), new Promise(r => setTimeout(r, 4000))]);
}
function saveGame(g) {
  ST.games[g.id] = g;
  persist();
}
function delGame(id) {
  delete ST.games[id];
  persist();
}
function saveSes(s) {
  ST.sessions[s.id] = s;
  persist();
}
function delSes(id) {
  delete ST.sessions[id];
  persist();
}
function saveCfg(c) {
  ST.cfg = { ...ST.cfg, ...c };
  persist();
}
const dump = () =>
  JSON.stringify(
    {
      app: 'gaming-tool',
      version: 1,
      saved: new Date().toISOString(),
      games: ST.games,
      sessions: ST.sessions,
      cfg: ST.cfg
    },
    null,
    2
  );
function useData(o) {
  ST.games = o.games || {};
  ST.sessions = o.sessions || {};
  ST.cfg = o.cfg || {};
}
async function writeNow() {
  wTimer = null;
  if (!dir) return;
  const who = 'file:' + dir.name,
    sent = dump();
  try {
    const fh = await dir.getFileHandle(FILE, { create: true }),
      wr = await fh.createWritable();
    await wr.write(sent);
    await wr.close();
    lastMod = (await fh.getFile()).lastModified;
    pendDone(who, JSON.parse(sent));
    msg('');
  } catch (e) {
    msg(tr('Não foi possível gravar em {0}: {1}. Volta a ligar a pasta.', FILE, (e && e.message) || e));
    mode = 'connect';
    render(true);
  }
}
async function openDir(h) {
  try {
    const fh = await h.getFileHandle(FILE, { create: true }),
      f = await fh.getFile(),
      txt = (await f.text()).trim();
    dir = h;
    lastMod = f.lastModified;
    const who = 'file:' + h.name;
    let restored = false;
    if (txt) {
      const server = JSON.parse(txt);
      useData(server);
      syncBase(who, server);
      restored = pendTake(who, server);
    } else {
      loadLocal();
      syncBase(who, {});
      mode = 'file';
      await writeNow();
    }
    mode = 'file';
    setStore('file');
    if (applyCarry() || restored) await writeNow();
    msg('');
    render(true);
  } catch (e) {
    msg(tr('Não consegui ler a pasta: {0}', (e && e.message) || e));
    mode = 'connect';
    render(true);
  }
}
/* idb guarda a pasta escolhida, para não teres de a escolher sempre */
function idb() {
  return new Promise((res, rej) => {
    const q = indexedDB.open('gaming-tool', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
async function kvGet(k) {
  try {
    const d = await idb();
    return await new Promise(res => {
      const q = d.transaction('kv').objectStore('kv').get(k);
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => res(null);
    });
  } catch (e) {
    return null;
  }
}
async function kvSet(k, v) {
  try {
    const d = await idb();
    d.transaction('kv', 'readwrite').objectStore('kv').put(v, k);
  } catch (e) {}
}
async function connect() {
  try {
    if (dirH && (await dirH.requestPermission({ mode: 'readwrite' })) === 'granted') return openDir(dirH);
    await pick();
  } catch (e) {
    msg(tr('Sem acesso à pasta: {0}', (e && e.message) || e));
  }
}
async function pick() {
  try {
    const h = await window.showDirectoryPicker({ id: 'gaming-tool', mode: 'readwrite' });
    dirH = h;
    await kvSet('dir', h);
    await openDir(h);
  } catch (e) {
    if (e && e.name !== 'AbortError') msg(tr('Não foi possível usar essa pasta: {0}', e.message || e));
  }
}
/* cópia a importar: confirma que é mesmo uma cópia da Gaming Tool antes de tocar nos dados */
let impPend = null;
function readBackup(txt) {
  const o = JSON.parse(txt);
  const ok =
    isObj(o) &&
    isObj(o.games) &&
    isObj(o.sessions) &&
    (o.cfg === undefined || isObj(o.cfg)) &&
    Object.entries(o.games).every(([k, g]) => isObj(g) && g.id === k && typeof g.name === 'string') &&
    Object.entries(o.sessions).every(
      ([k, s]) =>
        isObj(s) && s.id === k && typeof s.gameId === 'string' && /^\d{4}-\d\d-\d\d$/.test(s.date || '')
    );
  if (!ok) throw new Error('backup');
  return core(o);
}
function exportCopy() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([dump()], { type: 'application/json' }));
  a.download = tr('gaming-data-copia') + '-' + T() + '.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
}
