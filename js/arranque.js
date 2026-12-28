/* Gaming Tool · Arranque: decide onde estão os dados e abre a página. */
/* ---------- arranque ---------- */
addEventListener('focus', async () => {
  if ((mode === 'gh' || mode === 'fb') && Date.now() - newsAt > 600000) ghNews();
  wkNews();
  if (mode === 'gh' && !wTimer && !ghBusy) {
    try {
      const cur = await ghRead();
      if (cur && cur.sha !== ghSha && mode === 'gh' && !wTimer && !ghBusy) {
        ghSha = cur.sha;
        useData(cur.data);
        syncBase(whoNow(), cur.data);
        saveLocal();
        render(true);
      }
    } catch (e) {}
    return;
  }
  if (mode !== 'file' || wTimer) return;
  try {
    const f = await (await dir.getFileHandle(FILE)).getFile();
    if (f.lastModified > lastMod) {
      const o = JSON.parse(await f.text());
      if (wTimer) return;
      lastMod = f.lastModified;
      useData(o);
      syncBase(whoNow(), o);
      render(true);
    }
  } catch (e) {}
});
async function boot() {
  setLang(LANG);
  const pref = getStore(),
    cfg = ghCfg();
  if (pref !== 'fb' && cfg && cfg.repo && cfg.token) return ghOpen(cfg, false);
  const canFS = !!window.showDirectoryPicker && window.top === window;
  if (pref === 'file' && canFS) {
    dirH = await kvGet('dir');
    if (dirH) {
      try {
        if ((await dirH.queryPermission({ mode: 'readwrite' })) === 'granted') return openDir(dirH);
      } catch (e) {}
    }
    mode = 'connect';
    authView = 'gh';
    render(true);
    return;
  }
  if (isWeb() && window.top === window) {
    mode = 'loading';
    authView = pref === 'gh' ? 'gh' : 'login';
    if (authView === 'gh') {
      mode = 'connect';
      render(true);
      return;
    }
    render(true);
    fbStart();
    return;
  }
  if (!canFS) {
    mode = 'local';
    loadLocal();
    msg(
      tr(
        'Aqui os dados ficam só neste browser. Para gravar na pasta, abre o index.html da pasta Gaming Tool no Chrome ou no Edge.'
      )
    );
    render(true);
    return;
  }
  dirH = await kvGet('dir');
  if (dirH) {
    try {
      if ((await dirH.queryPermission({ mode: 'readwrite' })) === 'granted') return openDir(dirH);
    } catch (e) {}
  }
  mode = 'connect';
  render(true);
}
boot();
