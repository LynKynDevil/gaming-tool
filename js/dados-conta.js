/* Gaming Tool · Conta (Firebase): login Google/email, documento users/{uid}, ecrã de entrada, importação do GitHub, saudação. */
/* ---------- Conta (Firebase): login e um documento por pessoa em users/{uid} ---------- */
const FB_CFG = {
  apiKey: 'AIzaSyA3QmPB7nmrTUSh2PKDfyxv0_ywKF8HOIs',
  authDomain: 'gaming-tool-13caa.firebaseapp.com',
  projectId: 'gaming-tool-13caa',
  storageBucket: 'gaming-tool-13caa.firebasestorage.app',
  messagingSenderId: '233842290001',
  appId: '1:233842290001:web:50e8d1410ca13987a5f770'
};
const FBV = '13.0.0',
  SK = 'gaming-tool-store',
  SITE = 'https://lynkyndevil.github.io/gaming-tool/';
let FB = null,
  fbUser = null,
  fbRev = 0,
  fbBusy = false,
  fbUnsub = null,
  fbListen = false,
  fbWanted = false;
let authView = 'login',
  authTab = 'in',
  authErr = '',
  authOk = '',
  authBusy = false,
  authEmail = '',
  PEND_NAME = '',
  CARRY = null,
  delStep = false;
const isWeb = () => !!window.__FBMOCK || location.protocol === 'https:' || location.hostname === 'localhost';
const getStore = () => {
  try {
    return localStorage.getItem(SK) || '';
  } catch (e) {
    return '';
  }
};
const setStore = v => {
  try {
    localStorage.setItem(SK, v);
  } catch (e) {}
};
const snap = () => JSON.parse(dump());
function applyCarry() {
  const c = CARRY;
  CARRY = null;
  if (c && c.games && Object.keys(c.games).length && !Object.keys(ST.games).length) {
    const nm = ST.cfg.userName;
    useData(c);
    if (nm && !ST.cfg.userName) ST.cfg.userName = nm;
    toast(tr('Copiei os teus jogos para o novo sítio.'));
    return true;
  }
  return false;
}
async function fbLoad() {
  if (FB) return FB;
  if (window.__FBMOCK) {
    FB = window.__FBMOCK;
    return FB;
  }
  const u = n => `https://www.gstatic.com/firebasejs/${FBV}/firebase-${n}.js`;
  const [A, U, F] = await Promise.all([import(u('app')), import(u('auth')), import(u('firestore'))]);
  const app = A.initializeApp(FB_CFG),
    auth = U.getAuth(app),
    db = F.getFirestore(app),
    ref = uid => F.doc(db, 'users', uid);
  FB = {
    onAuth: cb => U.onAuthStateChanged(auth, cb),
    google: () => U.signInWithPopup(auth, new U.GoogleAuthProvider()),
    signIn: (e, p) => U.signInWithEmailAndPassword(auth, e, p),
    signUp: async (e, p, n) => {
      const c = await U.createUserWithEmailAndPassword(auth, e, p);
      if (n)
        try {
          await U.updateProfile(c.user, { displayName: n });
        } catch (x) {}
      return c;
    },
    reset: e => U.sendPasswordResetEmail(auth, e),
    signOut: () => U.signOut(auth),
    delUser: () => U.deleteUser(auth.currentUser),
    get: async uid => {
      const d = await F.getDoc(ref(uid));
      return d.exists() ? d.data() : null;
    },
    watch: (uid, cb) =>
      F.onSnapshot(
        ref(uid),
        d => {
          if (!d.metadata.hasPendingWrites) cb(d.exists() ? d.data() : null);
        },
        () => {}
      ),
    put: (uid, rev, json) =>
      F.runTransaction(db, async tx => {
        const d = await tx.get(ref(uid)),
          r = d.exists() ? d.data().rev || 0 : 0;
        if (r !== rev) {
          const e = new Error('conflict');
          e.conflict = d.data();
          throw e;
        }
        tx.set(ref(uid), { json, rev: r + 1, at: F.serverTimestamp() });
        return r + 1;
      }),
    del: uid => F.deleteDoc(ref(uid)),
    /* App do PC: código de ligação, PCs ligados e caixa de sessões detetadas */
    pairGet: async code => {
      const d = await F.getDoc(F.doc(db, 'pair', code));
      return d.exists() ? d.data() : null;
    },
    pairClaim: (code, uid) => F.updateDoc(F.doc(db, 'pair', code), { uid }),
    devSet: (uid, dev, data, merge) =>
      F.setDoc(F.doc(db, 'users', uid, 'devices', dev), data, merge ? { merge: true } : {}),
    devNew: (uid, dev, data) =>
      F.setDoc(F.doc(db, 'users', uid, 'devices', dev), { ...data, linked: F.serverTimestamp() }),
    devDel: (uid, dev) => F.deleteDoc(F.doc(db, 'users', uid, 'devices', dev)),
    devWatch: (uid, cb) =>
      F.onSnapshot(
        F.collection(db, 'users', uid, 'devices'),
        s =>
          cb(
            s.docs.map(d => {
              const x = d.data(),
                ms = t => (t && t.toMillis ? t.toMillis() : 0);
              return { ...x, id: d.id, seen: ms(x.seen), linked: ms(x.linked) };
            })
          ),
        () => cb([])
      ),
    inboxWatch: (uid, cb) =>
      F.onSnapshot(
        F.collection(db, 'users', uid, 'inbox'),
        s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }))),
        () => cb([])
      ),
    inboxDel: (uid, id) => F.deleteDoc(F.doc(db, 'users', uid, 'inbox', id)),
    pcWipe: async uid => {
      for (const c of ['inbox', 'devices']) {
        const s = await F.getDocs(F.collection(db, 'users', uid, c));
        await Promise.all(s.docs.map(d => F.deleteDoc(d.ref)));
      }
    }
  };
  return FB;
}
function fbErr(e) {
  const c = (e && e.code) || '';
  const M = {
    'auth/invalid-credential': 'Email ou palavra-passe errados.',
    'auth/wrong-password': 'Email ou palavra-passe errados.',
    'auth/user-not-found': 'Não há nenhuma conta com esse email.',
    'auth/invalid-login-credentials': 'Email ou palavra-passe errados.',
    'auth/email-already-in-use': 'Já existe uma conta com esse email. Entra em vez de criar.',
    'auth/weak-password': 'A palavra-passe é demasiado fraca: usa pelo menos 8 caracteres.',
    'auth/invalid-email': 'Esse email não parece válido.',
    'auth/missing-email': 'Escreve o teu email primeiro.',
    'auth/popup-blocked':
      'O browser bloqueou a janela do Google. Autoriza janelas pop-up para este site e tenta de novo.',
    'auth/network-request-failed': 'Sem ligação à internet. Tenta de novo.',
    'auth/too-many-requests': 'Demasiadas tentativas. Espera um pouco e tenta de novo.',
    'auth/unauthorized-domain':
      'Este endereço ainda não está autorizado no Firebase (Authentication › Settings › Authorized domains).',
    'auth/operation-not-allowed': 'Este tipo de login não está ativo no Firebase.',
    'auth/requires-recent-login': 'Por segurança, volta a entrar e repete o pedido.',
    'permission-denied':
      'A base de dados recusou o acesso. Confirma que as regras do Firestore foram publicadas.',
    unavailable: 'Sem ligação à base de dados. Tenta de novo.'
  };
  return M[c] ? tr(M[c]) : tr('Algo correu mal: {0}', c || (e && e.message) || e);
}
async function fbStart() {
  fbWanted = true;
  if (fbListen) return;
  fbListen = true;
  try {
    await fbLoad();
  } catch (e) {
    fbListen = false;
    authErr = tr('Não consegui carregar o login: {0}.', (e && e.message) || e);
    if (mode === 'connect' || mode === 'loading') {
      mode = 'connect';
      render(true);
    }
    return;
  }
  FB.onAuth(u => {
    if (!fbWanted) return;
    if (u) {
      if (!fbUser || fbUser.uid !== u.uid || mode !== 'fb') fbOpen(u);
      return;
    }
    const was = mode === 'fb' || mode === 'loading';
    fbUser = null;
    pcStop();
    if (fbUnsub) {
      fbUnsub();
      fbUnsub = null;
    }
    if (was) {
      useData({});
      mode = 'connect';
      authView = 'login';
      if (location.hash && location.hash !== '#hoje') history.replaceState(null, '', '#hoje');
      render(true);
    }
  });
}
function leaveFb() {
  fbWanted = false;
  pcStop();
  if (fbUnsub) {
    fbUnsub();
    fbUnsub = null;
  }
  if (FB && fbUser) {
    fbUser = null;
    FB.signOut().catch(() => {});
  }
  fbUser = null;
}
async function fbOpen(user) {
  fbUser = user;
  mode = 'loading';
  clearTimeout(wTimer);
  wTimer = null;
  render(true);
  try {
    const d = await FB.get(user.uid);
    if (d) {
      fbRev = d.rev || 0;
      useData(JSON.parse(d.json || '{}'));
    } else {
      fbRev = 0;
      useData({});
    }
    const who = 'fb:' + user.uid,
      server = core(ST);
    syncBase(who, server);
    let dirty = !d;
    if (pendTake(who, server)) dirty = true;
    if (applyCarry()) dirty = true;
    if (!ST.cfg.userName) {
      const n = (PEND_NAME || (user.displayName || '').trim().split(/\s+/)[0] || '').trim();
      if (n) {
        ST.cfg.userName = n;
        dirty = true;
      }
    }
    PEND_NAME = '';
    setStore('fb');
    mode = 'fb';
    authErr = '';
    authOk = '';
    msg('');
    saveLocal();
    if (dirty) {
      pendSave();
      await fbWrite();
    }
    if (fbUnsub) fbUnsub();
    fbUnsub = FB.watch(user.uid, fbRemote);
    pcStart(user.uid);
    const g = ghCfg();
    if (g && g.repo && g.token) {
      gh = g;
      ghNews();
    } else {
      gh = null;
      wkNews();
    }
    render(true);
  } catch (e) {
    fbUser = null;
    mode = 'connect';
    authView = 'login';
    authErr = fbErr(e);
    render(true);
  }
}
function fbRemote(d) {
  if (!d || mode !== 'fb') return;
  if ((d.rev || 0) > fbRev && !wTimer && !fbBusy) {
    fbRev = d.rev;
    useData(JSON.parse(d.json || '{}'));
    syncBase(whoNow(), ST);
    saveLocal();
    render(true);
  }
}
async function fbWrite() {
  wTimer = null;
  if (mode !== 'fb' || !fbUser) return;
  if (fbBusy) {
    wTimer = setTimeout(fbWrite, 500);
    return;
  }
  fbBusy = true;
  const who = whoNow(),
    sent = dump();
  try {
    const rev = await FB.put(fbUser.uid, fbRev, sent);
    if (whoNow() === who) {
      fbRev = rev;
      pendDone(who, JSON.parse(sent));
      ST.cfg._saved = Date.now();
      msg('');
    }
  } catch (e) {
    if (whoNow() !== who) {
      /* saiu da conta entretanto: fica guardado neste browser para a próxima entrada */
    } else if (e && e.conflict) {
      const server = JSON.parse(e.conflict.json || '{}');
      fbRev = e.conflict.rev || 0;
      useData(merge3(SBASE, ST, server));
      syncBase(who, server);
      persist();
      toast(tr('Os dados mudaram noutro dispositivo. Juntei as tuas alterações às de lá.'));
      render();
    } else {
      msg(
        tr(
          'Não foi possível gravar na conta: {0} As alterações ficam guardadas neste browser e volto a tentar sozinho.',
          fbErr(e)
        )
      );
      retryLater(fbWrite);
    }
  }
  fbBusy = false;
}
const GLOGO =
  '<svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
function loginView() {
  const up = authTab === 'up',
    canFS = !!window.showDirectoryPicker && window.top === window;
  const pts = [
    ['Fila em blocos de 4 dias jogados', 'O jogo principal fica em foco até passar a vez ao seguinte.'],
    ['Sessões, estatísticas e notícias', 'Tudo o que jogaste, e o que se passa nos teus jogos.'],
    ['No PC e no telemóvel', 'A mesma conta em qualquer lado, sem instalar nada.']
  ];
  return `<section class="band"><div class="wrap"><div class="authg">
  <section class="ahero"><p class="kick">${tr('Um jogo de cada vez')}</p><h1>${tr('Joga em blocos.<br>Acaba o que começas.')}</h1><ul>${pts.map(([a, b]) => `<li><span><b>${tr(a)}</b><span>${tr(b)}</span></span></li>`).join('')}</ul><div class="aprev" aria-hidden="true"><div class="ph"><span>${tr('Jogo principal')}</span><b>${tr('Dia {0} / {1}', 2, 4)}</b></div><strong>${tr('O teu jogo')}</strong><div class="pips" style="--n:4"><i class="on"></i><i></i><i></i><i></i></div><div class="pb"><span class="pp">${tr('Joguei hoje')}</span><span class="pg">▶ ${tr('Começar a jogar')}</span></div></div></section>
  <section class="card aform"><h2>${tr(up ? 'Cria a tua conta' : 'Entra na tua conta')}</h2>
   <div class="atabs" role="tablist"><button type="button" role="tab" aria-selected="${!up}" data-a="authtab" data-id="in">${tr('Entrar')}</button><button type="button" role="tab" aria-selected="${up}" data-a="authtab" data-id="up">${tr('Criar conta')}</button></div>
   ${authErr ? `<p class="aerr" role="alert">${esc(authErr)}</p>` : ''}${authOk ? `<p class="aok" role="status">${esc(authOk)}</p>` : ''}
   <button type="button" class="gbtn" data-a="google"${authBusy ? ' disabled' : ''}>${GLOGO}${tr(up ? 'Continuar com Google' : 'Entrar com Google')}</button>
   <div class="aor"><span></span>${tr('ou com email')}<span></span></div>
   <form id="f-auth">
    ${up ? `<div><label for="u-name">${tr('Como te chamamos?')}</label><input id="u-name" type="text" autocomplete="given-name" placeholder="${tr('O teu nome')}"></div>` : ''}
    <div><label for="u-email">Email</label><input id="u-email" type="email" required autocomplete="email" placeholder="${tr('o.teu@email.pt')}" value="${esc(authEmail)}"></div>
    <div><label for="u-pass">${tr('Palavra-passe')}</label><div class="pw"><input id="u-pass" type="password" required${up ? ' minlength="8"' : ''} autocomplete="${up ? 'new-password' : 'current-password'}"><button type="button" class="ghost" data-a="pwshow">${tr('Mostrar')}</button></div>${up ? `<small>${tr('Pelo menos 8 caracteres.')}</small>` : ''}</div>
    ${up ? `<label class="chk"><input type="checkbox" id="u-ok" required><span>${tr('Li a nota sobre os dados e aceito que os meus jogos fiquem guardados na conta.')}</span></label>` : `<button type="button" class="alink" data-a="forgot">${tr('Esqueci-me da palavra-passe')}</button>`}
    <button type="submit" class="pri big"${authBusy ? ' disabled' : ''}>${tr(up ? 'Criar conta' : 'Entrar')}</button>
   </form>
   <div class="apriv"><b>${tr('Os teus dados')}</b>${tr('Guardamos o teu email e os teus jogos numa base de dados Firebase (Google), em servidores na Europa. Só tu vês os teus jogos. O responsável pela ferramenta consegue aceder aos dados apenas para manutenção. Podes exportar ou apagar tudo nas Definições.')}</div>
  </section></div>
  <p class="aother">${tr('Preferes guardar os dados contigo?')} <button type="button" class="alink" data-a="authview" data-id="gh">${tr('Usar o meu GitHub')}</button>${canFS ? ` · <button type="button" class="alink" data-a="usefile">${tr('Pasta do PC')}</button>` : ''}</p>
  </div></section>`;
}
function impBanner() {
  if (mode !== 'fb' || !gh || games().length || ST.cfg.impNo) return '';
  return `<section class="impb"><div><span class="k">${tr('Bem-vindo à tua conta')}</span><h2>${tr('Trazer os teus jogos do GitHub?')}</h2><p>${tr('Este browser ainda está ligado a <b>{0}</b>. Copiamos tudo para a conta. O repositório fica como está e continua a dar-te as notícias.', esc(gh.repo))}</p></div>
  <div class="acts"><button type="button" class="pri" data-a="ghimport">${tr('Importar para a conta')}</button><button type="button" class="ghost" data-a="impno">${tr('Agora não')}</button></div></section>`;
}
const greet = () => {
  const h = new Date().getHours();
  return h >= 6 && h < 12 ? 'Bom dia' : h >= 12 && h < 20 ? 'Boa tarde' : 'Boa noite';
};
