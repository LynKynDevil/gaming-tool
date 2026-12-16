/* Gaming Tool · Gravar e carregar: jogos, sessões, definições, pasta do PC, exportar/importar. */
function ghLogout() {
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
  try {
    const fh = await dir.getFileHandle(FILE, { create: true }),
      wr = await fh.createWritable();
    await wr.write(dump());
    await wr.close();
    lastMod = (await fh.getFile()).lastModified;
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
    if (txt) useData(JSON.parse(txt));
    else {
      loadLocal();
      mode = 'file';
      await writeNow();
    }
    mode = 'file';
    setStore('file');
    if (applyCarry()) await writeNow();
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
