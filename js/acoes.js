/* Gaming Tool · Ações: o que cada botão (data-a) faz, formulários e eventos. */
/* ---------- ações ---------- */
const MAXSEC = 5;
const secFull = () => {
  if (pool().length >= MAXSEC) {
    toast(tr('Só podes ter {0} jogos secundários ativos. Põe um em pausa ou termina-o primeiro.', MAXSEC));
    return true;
  }
  return false;
};
/* máximo de jogos no ciclo principal: com mais, cada jogo só voltaria passados meses */
const MAXMAIN = 5;
const mainFull = () => {
  if (queue().length >= MAXMAIN) {
    toast(
      tr(
        'O ciclo principal tem no máximo {0} jogos. Termina um, põe-no em pausa ou guarda o novo em Quero jogar.',
        MAXMAIN
      )
    );
    return true;
  }
  return false;
};
function addGame(name, role, len, plat) {
  name = name.trim();
  if (!name) return false;
  if (role === 'secundario' && secFull()) return false;
  if (role === 'principal' && mainFull()) return false;
  /* um jogo avulso com o mesmo nome passa a principal/secundário e fica com o histórico */
  const av = games().find(g => g.role === 'avulso' && g.name.trim().toLowerCase() === name.toLowerCase());
  if (av) {
    saveGame({
      ...av,
      role,
      status: 'ativo',
      len: Math.max(1, Math.min(30, +len || av.len || 4)),
      order: Math.max(0, ...games().map(g => g.order || 0)) + 1,
      plat: plat || av.plat
    });
    return true;
  }
  const all = games(),
    max = all.length ? Math.max(...all.map(g => g.order || 0)) : 0;
  saveGame({
    id: uid(),
    kind: 'game',
    name,
    role,
    len: Math.max(1, Math.min(30, +len || ST.cfg.defLen || 4)),
    status: 'ativo',
    order: max + 1,
    color: all.length % PAL.length,
    note: '',
    prog: '',
    plat: plat || ST.cfg.defPlat || 'pc',
    created: T()
  });
  return true;
}
/* regista minutos num dia (soma se já houver registo nesse dia) */
function logDay(g, day, min) {
  const id = day + '_' + g.id,
    s = ST.sessions[id];
  if (s) {
    saveSes({ ...s, min: (+s.min || 0) + min });
    return;
  }
  /* ontem, no principal: se o bloco só começou hoje, passa a começar nesse dia para o registo contar */
  const bs = ST.cfg.blockStart;
  if (g.id === ST.cfg.currentId && bs && day < bs)
    saveCfg({
      blockStart: day,
      jkLog: jkLog().map(j => (j.why === 'ext' && j.gid === g.id && j.bs === bs ? { ...j, bs: day } : j))
    });
  saveSes({
    id,
    date: day,
    gameId: g.id,
    kind: g.role,
    min,
    ...(g.role === 'principal' ? { prog: g.prog || '' } : {}),
    note: '',
    at: Date.now()
  });
}
function moveQ(id, dir) {
  const cur = curGame(),
    q = queue().filter(g => !cur || g.id !== cur.id),
    i = q.findIndex(g => g.id === id),
    j = i + dir;
  if (i < 0 || j < 0 || j >= q.length) return;
  const a = q[i],
    b = q[j],
    oa = a.order,
    ob = b.order;
  saveGame({ ...a, order: ob === oa ? ob + dir : ob });
  saveGame({ ...b, order: oa });
}
const act = {
  google: () => {
    if (!FB) {
      authErr = tr('O login ainda está a carregar. Tenta de novo daqui a um segundo.');
      fbStart();
      return;
    }
    authErr = '';
    authOk = '';
    FB.google().catch(e => {
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
      authErr = fbErr(e);
      render(true);
    });
  },
  authtab: id => {
    const em = document.getElementById('u-email');
    if (em) authEmail = em.value;
    authTab = id === 'up' ? 'up' : 'in';
    authErr = '';
    authOk = '';
  },
  forgot: () => {
    const em = document.getElementById('u-email'),
      e = ((em && em.value) || '').trim();
    authEmail = e;
    authOk = '';
    if (!e) {
      authErr = tr('Escreve o teu email primeiro.');
      return;
    }
    if (!FB) return;
    authErr = '';
    FB.reset(e)
      .then(() => {
        authOk = tr('Enviámos um email para {0} para mudares a palavra-passe.', e);
        render(true);
      })
      .catch(x => {
        authErr = fbErr(x);
        render(true);
      });
  },
  authview: id => {
    authErr = '';
    if (id === 'gh') {
      const c = ghCfg();
      if (c && c.repo && c.token) {
        fbWanted = false;
        ghOpen(c, false);
        return;
      }
      authView = 'gh';
    } else {
      authView = 'login';
      setStore('fb');
    }
  },
  usefile: () => {
    pick();
  },
  fbout: async () => {
    delStep = false;
    await flushOut();
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(GHK);
      localStorage.removeItem(NK);
    } catch (e) {}
    gh = null;
    NEWS = undefined;
    if (FB) FB.signOut();
  },
  delno: () => {
    delStep = false;
  },
  delacc: () => {
    if (!delStep) {
      delStep = true;
      return;
    }
    delStep = false;
    const u = fbUser;
    if (!u || !FB) return;
    (async () => {
      try {
        if (fbUnsub) {
          fbUnsub();
          fbUnsub = null;
        }
        pcStop();
        if (FB.pcWipe)
          try {
            await FB.pcWipe(u.uid);
          } catch (e) {}
        clearTimeout(wTimer);
        wTimer = null;
        await FB.del(u.uid);
        SWHO = '';
        pendDrop('fb:' + u.uid);
        try {
          localStorage.removeItem(KEY);
        } catch (e) {}
        try {
          await FB.delUser();
          toast(tr('A tua conta e os teus dados foram apagados.'));
        } catch (e) {
          msg(tr('Os teus dados foram apagados. Para apagar também a conta, entra outra vez e repete.'));
          FB.signOut();
        }
      } catch (e) {
        msg(fbErr(e));
      }
    })();
  },
  store: id => {
    if (id === mode) return;
    const has = Object.keys(ST.games).length > 0;
    if (id === 'fb') {
      CARRY = mode !== 'gh' && has ? snap() : null;
      setStore('fb');
      mode = 'connect';
      authView = 'login';
      authTab = 'in';
      history.replaceState(null, '', '#hoje');
      fbStart();
      return;
    }
    if (id === 'gh') {
      CARRY = has ? snap() : null;
      leaveFb();
      const c = ghCfg();
      if (c && c.repo && c.token) {
        ghOpen(c, false);
      } else {
        mode = 'connect';
        authView = 'gh';
        history.replaceState(null, '', '#hoje');
      }
      return;
    }
    if (id === 'file') {
      CARRY = has ? snap() : null;
      pick().then(() => {
        if (mode === 'file') leaveFb();
      });
    }
  },
  ghimport: () => {
    (async () => {
      try {
        const cur = await ghRead();
        if (!cur) {
          toast(tr('O repositório ainda não tem dados.'));
          return;
        }
        const nm = ST.cfg.userName;
        useData(cur.data);
        if (nm && !ST.cfg.userName) ST.cfg.userName = nm;
        persist();
        toast(
          tr(
            'Importei {0} jogos e {1} sessões do GitHub.',
            Object.keys(ST.games).length,
            Object.keys(ST.sessions).length
          )
        );
        render(true);
      } catch (e) {
        msg(tr('Não consegui ler o GitHub: {0}', (e && e.message) || e));
      }
    })();
  },
  impno: () => {
    saveCfg({ impNo: true });
  },
  ghoff: () => {
    try {
      localStorage.removeItem(GHK);
    } catch (e) {}
    gh = null;
    NEWS = undefined;
    setTimeout(() => wkNews(true), 0);
  },
  connect: () => {
    connect();
  },
  repick: () => {
    pick();
  },
  export: () => exportCopy(),
  impyes: () => {
    if (!impPend) return;
    useData(impPend);
    impPend = null;
    persist();
    toast(tr('Cópia importada'));
  },
  impcancel: () => {
    impPend = null;
  },
  logout: () => ghLogout(),
  preset: () => {
    for (const role of ['principal', 'secundario'])
      PRESET[role].forEach((n, i) => {
        const g = findName(n),
          order = -100 + i;
        if (g) saveGame({ ...g, role, status: 'ativo', order });
        else {
          addGame(n, role, 4);
          const ng = findName(n);
          saveGame({ ...ng, order });
        }
      });
    const cur = curGame(),
      first = findName(PRESET.principal[0]);
    if (!cur || (cur.id !== first.id && blockDays(cur) === 0))
      saveCfg({ currentId: first.id, blockStart: T() });
    if (!ST.cfg.secId || !pool().some(g => g.id === ST.cfg.secId))
      saveCfg({ secId: findName(PRESET.secundario[0]).id });
  },
  undo: id => {
    const x = ST.sessions[id];
    if (x && x.adv && x.advUsed && x.gameId === ST.cfg.currentId)
      saveCfg({ carry: Math.max(0, (ST.cfg.carry || 0) - 1) });
    delSes(id);
    sesEdit = null;
    advOpen = false;
  },
  advopen: () => {
    advOpen = !advOpen;
  },
  sedit: id => {
    sesEdit = id || null;
  },
  finish: id => {
    const g = ST.games[id];
    if (g) {
      saveGame({ ...g, status: 'terminado', done: T() });
      if (TM() && TM().gid === id) saveCfg({ timer: null });
      rotate(false);
      finStart(id);
      sugFor = null;
      window.scrollTo(0, 0);
    }
  },
  tstart: id => {
    const gid = id === 'sec' ? (document.getElementById('s-g') || {}).value : id;
    if (!gid || !ST.games[gid]) return;
    const n = Date.now();
    tmDisc = false;
    saveCfg({ timer: { gid, start: n, first: n, acc: 0, pausedAt: null } });
  },
  tpause: () => {
    const t = TM();
    if (!t) return;
    const n = Date.now();
    saveCfg({
      timer: t.pausedAt
        ? { ...t, start: n, pausedAt: null }
        : { ...t, days: tmDays(t, n), acc: (t.acc || 0) + Math.max(0, n - t.start), pausedAt: n }
    });
  },
  tdisc: () => {
    if (!tmDisc) {
      tmDisc = true;
      return;
    }
    tmDisc = false;
    saveCfg({ timer: null });
  },
  tstop: () => {
    const t = TM();
    if (!t) return;
    const g = ST.games[t.gid],
      parts = tmParts(t, Date.now());
    tmDisc = false;
    saveCfg({ timer: null });
    if (!g) return;
    /* último dia do bloco: hoje o principal já seria outro, por isso fica tudo no dia em que começou */
    const d0 = parts[0][0];
    if (
      parts.length > 1 &&
      g.id === ST.cfg.currentId &&
      blockDays(g) + (ST.sessions[d0 + '_' + g.id] ? 0 : 1) >= blen(g)
    )
      parts.splice(0, parts.length, [d0, parts.reduce((a, x) => a + x[1], 0)]);
    const past = parts.filter(x => x[0] < T()),
      min = (parts.find(x => x[0] === T()) || [])[1] || 0,
      ptxt = past.map(([k, m]) => fmtD(k) + ', ' + fmtMin(m).trim()).join(' · ');
    past.forEach(([k, m]) => logDay(g, k, m));
    if (!min) {
      toast(tr('Registado: {0} · {1}', g.name, ptxt));
      return;
    }
    const ex = ST.sessions[T() + '_' + g.id];
    if (ex && !ex.adv) sesEdit = ex.id;
    tmPre = { gid: g.id, min };
    if (location.hash !== '#hoje') location.hash = '#hoje';
    toast(
      past.length
        ? tr('Passou da meia-noite. Já registado: {0}. Confirma os {1} min de hoje.', ptxt, min)
        : tr('{0} min de {1}. Confirma o registo.', min, g.name)
    );
  },
  jksave: id => {
    if (jokers() < 1 || jkSaved().has(id)) return;
    saveCfg({ jkLog: [...jkLog(), { s: -1, why: 'save', date: T(), day: id }] });
    toast(tr('Sequência salva com 1 joker.'));
  },
  jkno: id => {
    saveCfg({ jkNo: id });
  },
  jkext: id => {
    const g = curGame();
    if (!g || g.id !== id || jokers() < 1) return;
    const used = jkLog().filter(x => x.why === 'ext' && x.gid === id && x.bs === ST.cfg.blockStart).length;
    if (used >= 2) return;
    saveCfg({
      jkLog: [...jkLog(), { s: -1, why: 'ext', date: T(), gid: id, bs: ST.cfg.blockStart || T() }],
      ext: extNow() + 1
    });
    toast(tr('{0} fica mais um dia: bloco de {1} dias.', g.name, blen(g)));
  },
  wpick: id => {
    wPick = id || null;
  },
  wmove: id => {
    const [a, d] = id.split('|'),
      w = [...wish()],
      i = w.findIndex(x => x.id === a),
      j = i + +d;
    if (i < 0 || j < 0 || j >= w.length) return;
    [w[i], w[j]] = [w[j], w[i]];
    saveCfg({ wish: w });
  },
  wdel: id => {
    saveCfg({ wish: wish().filter(x => x.id !== id) });
  },
  wput: id => {
    const [a, role] = id.split('|'),
      x = wish().find(y => y.id === a);
    if (!x) return;
    if (!addGame(x.name, role, ST.cfg.defLen || 4, x.plat)) return;
    saveCfg({ wish: wish().filter(y => y.id !== a) });
    wPick = null;
    sugFor = null;
    toast(tr('{0} entrou na fila.', x.name));
  },
  sugother: () => {
    sugFor = null;
    location.hash = '#fila';
  },
  sugno: () => {
    sugFor = null;
  },
  frate: id => {
    const q = document.getElementById('f-q');
    if (q) finQ = q.value;
    finR = finR === +id ? 0 : +id;
  },
  fhow: id => {
    const q = document.getElementById('f-q');
    if (q) finQ = q.value;
    finK = id;
  },
  finno: () => {
    const g = ST.games[finOpen];
    finOpen = null;
    if (g && g.role === 'principal' && !g.shelf && wish().length) sugFor = g.name;
  },
  finedit: id => {
    finStart(id);
    window.scrollTo(0, 0);
  },
  shelfall: () => {
    shelfAll = true;
  },
  rsall: () => {
    rsAll = !rsAll;
  },
  rsmode: id => {
    if (rsMode !== id) {
      rsMode = id;
      rsKey = null;
    }
  },
  rsnav: id => {
    const r = rsRange();
    if (+id > 0 && r.cur) return;
    if (rsMode === 'ano') {
      rsKey = String(+rsKey + +id);
      return;
    }
    const d = pd(rsKey + '-01');
    d.setMonth(d.getMonth() + +id);
    rsKey = d.getFullYear() + '-' + pad(d.getMonth() + 1);
  },
  rsimg: () => {
    try {
      rsImg();
    } catch (e) {
      toast(tr('Não consegui criar a imagem.'));
    }
  },
  rsgo: id => {
    rsMode = 'mes';
    rsKey = id;
    saveCfg({ rsSeen: id });
    location.hash = '#estatisticas';
  },
  rsno: id => {
    saveCfg({ rsSeen: id });
  },
  skip: () => rotate(true),
  up: id => moveQ(id, -1),
  down: id => moveQ(id, 1),
  edit: id => {
    editing = editing === id ? null : id;
    confirmDel = null;
  },
  now: id => {
    const g = ST.games[id];
    if (!g) return;
    const cur = curGame();
    if (cur) {
      const max = Math.max(...queue().map(x => x.order));
      saveGame({ ...cur, order: max + 1 });
    }
    startBlock(id, T());
    editing = null;
    location.hash = '#hoje';
  },
  del: id => {
    if (confirmDel !== id) {
      confirmDel = id;
      return;
    }
    for (const s of sesList()) if (s.gameId === id) delSes(s.id);
    delGame(id);
    editing = null;
    confirmDel = null;
  },
  day: id => {
    selDay = selDay === id ? null : id;
    sesEdit = null;
    /* no telemóvel o detalhe fica por baixo do calendário: leva o ecrã até ele */
    if (selDay && innerWidth <= 820)
      setTimeout(
        () => document.querySelector('.cside')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        50
      );
  },
  mprev: () => {
    calM = new Date(calM.getFullYear(), calM.getMonth() - 1, 1);
  },
  mnext: () => {
    calM = new Date(calM.getFullYear(), calM.getMonth() + 1, 1);
  },
  mtoday: () => {
    calM = null;
    selDay = T();
  },
  period: id => {
    statsP = id;
  },
  sgame: id => {
    sesG = id;
    sesMore = false;
    sesEdit = null;
  },
  speriod: id => {
    sesP = id;
    sesMore = false;
  },
  smore: () => {
    sesMore = true;
  },
  lang: id => {
    setLang(id);
    if (wkOn()) setTimeout(() => wkNews(), 0);
  },
  newsf: id => {
    newsF = id;
  },
  /* ---- App do PC ---- */
  pcopen: () => {
    pcOpen = !pcOpen;
  },
  pcdel: id => {
    pcInbox = pcInbox.filter(x => x.id !== id);
    FB.inboxDel(fbUser.uid, id).catch(() => {});
  },
  pcall: () => {
    pcInbox.forEach(x => FB.inboxDel(fbUser.uid, x.id).catch(() => {}));
    pcInbox = [];
    pcOpen = false;
  },
  pcfill: id => {
    const x = pcInbox.find(y => y.id === id),
      g = x && pcGame(x.exe);
    if (!g) return;
    tmPre = { gid: g.id, min: +x.active || 0 };
    act.pcdel(id);
    pcOpen = false;
    setTimeout(
      () =>
        (document.getElementById(g.role === 'principal' ? 'm-min' : 's-min') || {}).scrollIntoView?.({
          block: 'center'
        }),
      60
    );
  },
  pcadv: id => {
    const x = pcInbox.find(y => y.id === id),
      g = x && pcGame(x.exe);
    if (!g) return;
    advOpen = true;
    tmPre = { gid: g.id, min: +x.active || 0, adv: true };
    act.pcdel(id);
    pcOpen = false;
    setTimeout(() => (document.getElementById('v-min') || {}).scrollIntoView?.({ block: 'center' }), 60);
  },
  pcadd: id => {
    const x = pcInbox.find(y => y.id === id),
      g = x && pcGame(x.exe),
      s = g && ST.sessions[x.day + '_' + g.id];
    if (!s) return;
    saveSes({ ...s, min: (+s.min || 0) + (+x.active || 0) });
    toast(tr('Registo atualizado: {0}', fmtMin((+s.min || 0) + (+x.active || 0))));
    act.pcdel(id);
  },
  pcswap: id => {
    const x = pcInbox.find(y => y.id === id),
      g = x && pcGame(x.exe),
      s = g && ST.sessions[x.day + '_' + g.id];
    if (!s) return;
    saveSes({ ...s, min: +x.active || 0 });
    toast(tr('Registo atualizado'));
    act.pcdel(id);
  },
  pcmake: id => {
    const x = pcInbox.find(y => y.id === id),
      g = x && pcGame(x.exe);
    if (!g || ST.sessions[x.day + '_' + g.id]) return;
    logDay(g, x.day, +x.active || 0);
    toast(tr('Registado: {0} · {1}', g.name, fmtD(x.day)));
    act.pcdel(id);
  },
  pcassoc: id => {
    const x = pcInbox.find(y => y.id === id),
      g = x && ST.games[pcAssoc[id]];
    if (!g) return toast(tr('Escolhe primeiro o jogo.'));
    saveGame({ ...g, exe: x.exe.toLowerCase() });
    delete pcAssoc[id];
    pcPush();
    toast(tr('{0} passa a ser reconhecido como {1}.', x.exe, g.name));
  },
  pcign: id => {
    const x = pcInbox.find(y => y.id === id);
    if (!x) return;
    const exe = x.exe.toLowerCase();
    saveCfg({ pcIgn: [...new Set([...(ST.cfg.pcIgn || []), exe])] });
    pcInbox.filter(y => y.exe.toLowerCase() === exe).forEach(y => act.pcdel(y.id));
    pcPush();
  },
  pcunign: id => {
    saveCfg({ pcIgn: (ST.cfg.pcIgn || []).filter(x => x !== id) });
    pcPush();
  },
  pcmin: id => {
    saveCfg({ pcMin: Math.max(1, Math.min(60, (ST.cfg.pcMin || 5) + (+id || 0))) });
    pcPush();
  },
  pcidle: () => {
    saveCfg({ pcIdle: ST.cfg.pcIdle === false });
    pcPush();
  },
  pcmore: () => {
    pcMore = !pcMore;
    pcErr = '';
  },
  pcunlink: id => {
    FB.devDel(fbUser.uid, id).catch(() => {});
    pcDevs = pcDevs.filter(d => d.id !== id);
    toast(tr('PC desligado. A app volta a mostrar um código.'));
  },
  /* ---- jogo avulso ---- */
  avopen: () => {
    avOpen = !avOpen;
  },
  avfila: () => {
    avFilaOpen = !avFilaOpen;
  },
  tstartav: () => {
    const g = avEnsure(
      (document.getElementById('av-name') || {}).value,
      (document.getElementById('av-plat') || {}).value
    );
    if (!g) return;
    const n = Date.now();
    tmDisc = false;
    avOpen = true;
    sentForm = document.getElementById('f-av');
    saveCfg({ timer: { gid: g.id, start: n, first: n, acc: 0, pausedAt: null } });
  },
  avrole: id => {
    const [gid, role] = id.split('|'),
      g = ST.games[gid];
    if (!g) return;
    if (role === 'secundario' && secFull()) return;
    if (role === 'principal' && mainFull()) return;
    saveGame({
      ...g,
      role,
      status: 'ativo',
      order: Math.max(0, ...games().map(x => x.order || 0)) + 1
    });
    toast(tr(role === 'principal' ? '{0} entrou no ciclo principal.' : '{0} passou a secundário.', g.name));
  },
  avwish: id => {
    const g = ST.games[id];
    if (!g) return;
    if (!wish().some(x => x.name.trim().toLowerCase() === g.name.trim().toLowerCase()))
      saveCfg({ wish: [...wish(), { id: uid(), name: g.name, plat: g.plat || '', note: '', added: T() }] });
    if (Object.values(ST.sessions).some(s => s.gameId === g.id)) saveGame({ ...g, status: 'pausa' });
    else delGame(g.id);
    toast(tr('{0} está em Quero jogar.', g.name));
  },
  pcavulso: id => {
    const x = pcInbox.find(y => y.id === id);
    if (!x) return;
    const i = document.querySelector(`.pcavn[data-id="${CSS.escape(id)}"]`),
      g = avEnsure((i && i.value) || pcAvName[id] || avNameFromExe(x.exe), 'pc');
    if (!g) return;
    saveGame({ ...ST.games[g.id], exe: x.exe.toLowerCase() });
    avLog(ST.games[g.id], +x.active || 0, '', x.day);
    pcPush();
    toast(tr('Registado: {0} (avulso) · {1}', g.name, fmtD(x.day)));
    act.pcdel(id);
  },
  hgo: id => {
    setTimeout(
      () => document.getElementById('h-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      0
    );
  },
  addopen: () => {
    fAddOpen = !fAddOpen;
    if (fAddOpen) setTimeout(() => document.getElementById('a-name')?.focus(), 0);
  },
  finall: () => {
    finAll = !finAll;
  },
  newsmore: id => {
    if (newsOpen.has(id)) newsOpen.delete(id);
    else newsOpen.add(id);
  },
  advmax: id => {
    if (mode === 'connect') return;
    saveCfg({ advMax: Math.max(0, Math.min(2, advMax() + +id)) });
  },
  newsn: id => {
    if (mode === 'connect') return;
    saveCfg({ newsN: Math.max(0, Math.min(5, newsN() + +id)) });
  },
  newskick: () => {
    newsKick(true);
  },
  wknow: () => {
    wkNews(true);
    toast(tr('A procurar notícias…'));
  },
  copyyml: () => {
    try {
      navigator.clipboard.writeText(NEWS_YML).then(
        () => toast(tr('Ficheiro copiado. Cola-o no GitHub.')),
        () => msg(tr('Não consegui copiar. Seleciona e copia manualmente.'))
      );
    } catch (e) {
      msg(tr('Não consegui copiar. Seleciona e copia manualmente.'));
    }
  },
  deflen: id => {
    if (mode === 'connect') return;
    saveCfg({ defLen: Math.max(1, Math.min(30, (ST.cfg.defLen || 4) + +id)) });
  },
  alert: () => {
    if (mode === 'connect') return;
    saveCfg({ alert: ST.cfg.alert === false });
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || mode === 'loading') return;
  if (b.dataset.a === 'pcexe') {
    /* só preenche o campo: redesenhar apagava o resto do formulário */
    e.preventDefault();
    const i = document.getElementById('e-exe');
    if (i) i.value = b.dataset.id;
    return;
  }
  if (b.dataset.a === 'pwshow') {
    e.preventDefault();
    const i = document.getElementById('u-pass');
    if (i) {
      const sh = i.type === 'password';
      i.type = sh ? 'text' : 'password';
      b.textContent = tr(sh ? 'Esconder' : 'Mostrar');
    }
    return;
  }
  e.preventDefault();
  act[b.dataset.a] && act[b.dataset.a](b.dataset.id, b);
  render(true);
});
document.addEventListener('submit', e => {
  /* este formulário fica limpo depois de registado; os outros mantêm o que lá está escrito.
     Se o registo for recusado (não chega a redesenhar), o texto também fica. */
  sentForm = e.target;
  try {
    onSubmit(e);
  } finally {
    sentForm = null;
  }
});
function onSubmit(e) {
  e.preventDefault();
  if (mode === 'loading') return;
  const f = e.target,
    v = id => (document.getElementById(id) || {}).value || '',
    t = T();
  if (f.id === 'f-pc') {
    pcLink(v('pc-code'));
    return;
  }
  if (f.id === 'f-main') {
    const g = curGame();
    if (!g) return;
    const prog = v('m-prog').trim(),
      note = v('m-note').trim();
    {
      const o = ST.sessions[t + '_' + g.id];
      if (o && o.adv && o.advUsed) saveCfg({ carry: Math.max(0, (ST.cfg.carry || 0) - 1) });
    }
    saveSes({
      id: t + '_' + g.id,
      date: t,
      gameId: g.id,
      kind: 'principal',
      min: +v('m-min') || 0,
      prog,
      note,
      at: Date.now()
    });
    saveGame({ ...g, prog, note });
    const n = blockDays(g);
    toast(tr('Registado: {0} · dia {1} de {2}', g.name, Math.min(n, blen(g)), blen(g)));
  }
  if (f.id === 'f-av') {
    const g = avEnsure(v('av-name'), v('av-plat'));
    if (!g) return;
    const sum = avLog(g, +v('av-min') || 0, v('av-note'));
    toast(tr(sum ? 'Somado ao registo de hoje: {0}' : 'Registado: {0} (avulso)', g.name));
    avOpen = true;
    render(true);
    return;
  }
  if (f.id === 'f-sec') {
    const gid = v('s-g');
    if (!ST.games[gid]) return;
    saveSes({
      id: t + '_' + gid,
      date: t,
      gameId: gid,
      kind: 'secundario',
      min: +v('s-min') || 0,
      note: v('s-note').trim(),
      at: Date.now()
    });
    if (ST.cfg.secId !== gid) saveCfg({ secId: gid });
    toast(tr('Registado: {0} (secundário)', ST.games[gid].name));
  }
  if (f.id === 'f-adv') {
    const nx = ST.games[v('v-g')];
    if (nx && nx.role === 'principal') {
      saveSes({
        id: t + '_' + nx.id,
        date: t,
        gameId: nx.id,
        kind: 'principal',
        adv: true,
        advUsed: false,
        from: ST.cfg.currentId,
        min: +v('v-min') || 0,
        prog: v('v-prog').trim(),
        note: v('v-note').trim(),
        at: Date.now()
      });
      saveGame({ ...nx, prog: v('v-prog').trim(), note: v('v-note').trim() });
      advOpen = false;
      toast(tr('Dia adiantado para {0}. Ganhaste um joker!', nx.name));
    }
  }
  if (f.id === 'f-sedit') {
    const x = ST.sessions[f.dataset.id];
    if (x) {
      const nx = { ...x, min: +v('x-min') || 0, note: v('x-note').trim() };
      if (x.kind === 'principal') nx.prog = v('x-prog').trim();
      saveSes(nx);
      const g = ST.games[x.gameId];
      if (g && x.kind === 'principal') {
        const lastP = sesList()
          .filter(y => y.gameId === g.id && y.kind === 'principal')
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        if (lastP && lastP.id === x.id) saveGame({ ...g, prog: nx.prog, note: nx.note });
      }
      toast(tr('Registo atualizado'));
    }
    sesEdit = null;
  }
  if (f.id === 'f-auth') {
    const em = v('u-email').trim(),
      pw = (document.getElementById('u-pass') || {}).value || '',
      up = authTab === 'up',
      nm = v('u-name').trim();
    authEmail = em;
    authErr = '';
    authOk = '';
    if (!FB) {
      authErr = tr('O login ainda está a carregar. Tenta de novo daqui a um segundo.');
      fbStart();
      render(true);
      return;
    }
    authBusy = true;
    render(true);
    if (up) PEND_NAME = nm;
    (up ? FB.signUp(em, pw, nm) : FB.signIn(em, pw))
      .catch(x => {
        PEND_NAME = '';
        authErr = fbErr(x);
      })
      .finally(() => {
        authBusy = false;
        if (mode === 'connect') render(true);
      });
    return;
  }
  if (f.id === 'f-gh') {
    const repo = v('g-repo')
        .trim()
        .replace(/^https:\/\/github\.com\//, '')
        .replace(/\/$/, ''),
      token = v('g-tok').trim();
    if (repo && token) ghOpen({ repo, token }, true);
    return;
  }
  if (f.id === 'f-add') {
    if (addGame(v('a-name'), v('a-role'), v('a-len'), v('a-plat'))) fAddOpen = false;
    else sentForm = null;
  }
  if (f.id === 'f-wish') {
    const n = v('w-name').trim();
    if (n) {
      if (wish().some(x => x.name.toLowerCase() === n.toLowerCase()) || findName(n)) {
        toast(tr('{0} já está na lista ou na fila.', n));
        return;
      }
      saveCfg({
        wish: [
          ...wish(),
          {
            id: uid(),
            name: n,
            plat: v('w-plat') || ST.cfg.defPlat || 'pc',
            note: v('w-note').trim(),
            at: T()
          }
        ]
      });
    }
  }
  if (f.id === 'f-fin') {
    const g = ST.games[f.dataset.id];
    if (g) {
      const first = !g.shelf;
      saveGame({ ...g, rating: finR || null, how: finK, quote: v('f-q').trim(), shelf: true });
      finOpen = null;
      finQ = null;
      toast(tr('{0} está na prateleira.', g.name));
      if (first && g.role === 'principal' && wish().length) sugFor = g.name;
    }
  }
  if (f.id === 'f-edit') {
    const g = ST.games[f.dataset.id];
    if (g) {
      const role = v('e-role');
      let order = g.order;
      if (
        role === 'secundario' &&
        v('e-st') === 'ativo' &&
        !(g.role === 'secundario' && g.status === 'ativo') &&
        secFull()
      )
        return;
      if (
        role === 'principal' &&
        v('e-st') === 'ativo' &&
        !(g.role === 'principal' && g.status === 'ativo') &&
        mainFull()
      )
        return;
      if (role === 'principal' && g.role !== 'principal')
        order = Math.max(0, ...games().map(x => x.order || 0)) + 1;
      const fin = v('e-st') === 'terminado' && g.status !== 'terminado';
      saveGame({
        ...g,
        name: v('e-name').trim() || g.name,
        role,
        len: Math.max(1, Math.min(30, +v('e-len') || 4)),
        status: v('e-st'),
        plat: v('e-plat') || g.plat || '',
        exe: v('e-exe').trim().toLowerCase(),
        prog: v('e-prog').trim(),
        note: v('e-note').trim(),
        order,
        ...(fin ? { done: T() } : {})
      });
      editing = null;
      if ((g.exe || '') !== v('e-exe').trim().toLowerCase() || g.name !== (v('e-name').trim() || g.name))
        pcPush();
      if (fin) {
        finStart(g.id);
        window.scrollTo(0, 0);
      }
    }
  }
  if (document.activeElement) document.activeElement.blur();
  render(true);
}
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.classList && t.classList.contains('pcsel')) {
    pcAssoc[t.dataset.id] = t.value;
    return;
  }
  if (t.id === 's-gsel') {
    sesG = t.value;
    sesMore = false;
    sesEdit = null;
    render(true);
    return;
  }
  if (t.id === 'imp' && t.files[0]) {
    try {
      impPend = readBackup(await t.files[0].text());
      msg('');
      /* sem nada para substituir, importa logo; senão pede confirmação nas Definições */
      if (!games().length && !sesList().length) act.impyes();
      render(true);
    } catch (err) {
      impPend = null;
      msg(tr('Esse ficheiro não é uma cópia válida.'));
      render(true);
    }
    return;
  }
  if (t.id === 'v-g') {
    const g = ST.games[t.value];
    if (g) {
      const a = document.getElementById('v-prog'),
        b = document.getElementById('v-note');
      if (a) a.value = g.prog || '';
      if (b) b.value = g.note || '';
    }
    return;
  }
  if (t.id === 'p-name' && mode !== 'connect') {
    saveCfg({ userName: t.value.trim().slice(0, 40) });
    render(true);
    return;
  }
  if (t.id === 'p-plat' && mode !== 'connect') {
    saveCfg({ defPlat: t.value });
    render(true);
    return;
  }
  if (t.id === 'a-role' || t.id === 'e-role') t.form.classList.toggle('nolen', t.value !== 'principal');
});
/* Um desenho adiado (cronómetro, notícias, sincronização) só acontece quando sais dos campos.
   Não pode acontecer a meio de um clique: se o formulário fosse redesenhado entre o carregar e o
   largar do botão, o clique perdia-se e os campos ficavam vazios sem registo. */
let ptrDown = false;
const inField = () => {
  const a = document.activeElement;
  return !!(a && a.closest && a.closest('#view') && a.matches('input,textarea,select'));
};
document.addEventListener('pointerdown', () => (ptrDown = true), true);
const ptrEnd = () =>
  setTimeout(() => {
    ptrDown = false;
    if (pending && !inField()) render();
  }, 0);
document.addEventListener('pointerup', ptrEnd, true);
document.addEventListener('pointercancel', ptrEnd, true);
document.addEventListener('focusout', () =>
  setTimeout(() => {
    if (pending && !ptrDown && !inField()) render();
  }, 50)
);
addEventListener('hashchange', () => {
  impPend = null;
  editing = null;
  sesEdit = null;
  render(true);
  scrollTo(0, 0);
});
setInterval(() => render(), 60000);
setInterval(() => {
  if (mode === 'gh' || mode === 'fb') ghNews();
  wkNews();
}, 1800000);
