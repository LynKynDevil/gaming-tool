/* Gaming Tool · Dados no GitHub: ler e gravar o gaming-data.json num repositório privado com token. */
/* ---------- GitHub: dados num repositório privado de cada pessoa ---------- */
const GHK = 'gaming-tool-github';
let gh = null,
  ghSha = null,
  ghErr = '',
  ghBusy = false;
function ghCfg() {
  try {
    return JSON.parse(localStorage.getItem(GHK) || 'null');
  } catch (e) {
    return null;
  }
}
const b64e = t => {
  const b = new TextEncoder().encode(t);
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
};
const b64d = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)));
function ghFetch(method, body) {
  return fetch(
    `https://api.github.com/repos/${gh.repo}/contents/${FILE}${method === 'GET' ? '?t=' + Date.now() : ''}`,
    {
      method,
      cache: 'no-store',
      headers: {
        Authorization: 'Bearer ' + gh.token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: body ? JSON.stringify(body) : undefined
    }
  );
}
async function ghRead() {
  const res = await ghFetch('GET');
  if (res.status === 404) {
    const rr = await fetch(`https://api.github.com/repos/${gh.repo}`, {
      headers: { Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' }
    });
    if (!rr.ok)
      throw new Error(
        rr.status === 404
          ? tr('repositório não encontrado ou o token não tem acesso a ele')
          : tr('erro {0}', rr.status)
      );
    return null;
  }
  if (res.status === 401) throw new Error(tr('o token não é válido ou expirou'));
  if (res.status === 403) throw new Error(tr('o token não tem permissão para este repositório'));
  if (!res.ok) throw new Error(tr('erro {0}', res.status));
  const j = await res.json();
  return { sha: j.sha, data: JSON.parse(b64d(j.content || '') || '{}') };
}
async function ghWrite() {
  wTimer = null;
  if (mode !== 'gh') return;
  if (ghBusy) {
    wTimer = setTimeout(ghWrite, 500);
    return;
  }
  ghBusy = true;
  try {
    const res = await ghFetch('PUT', {
      message: 'Gaming Tool · ' + T(),
      content: b64e(dump()),
      ...(ghSha ? { sha: ghSha } : {})
    });
    if (res.status === 409 || res.status === 422) {
      const cur = await ghRead();
      if (cur) {
        ghSha = cur.sha;
        useData(cur.data);
        saveLocal();
      }
      msg(tr('Os dados mudaram noutro dispositivo. Atualizei a página; repete a última ação.'));
      render(true);
    } else if (!res.ok) {
      msg(tr('Não foi possível gravar no GitHub (erro {0}). Tenta de novo.', res.status));
    } else {
      ghSha = (await res.json()).content.sha;
      ST.cfg._saved = Date.now();
      msg('');
    }
  } catch (e) {
    msg(
      tr(
        'Sem ligação ao GitHub: {0}. As alterações ficam neste browser até voltares a gravar.',
        (e && e.message) || e
      )
    );
  }
  ghBusy = false;
}
async function ghOpen(cfg, fresh) {
  gh = cfg;
  mode = 'loading';
  render(true);
  try {
    const cur = await ghRead();
    if (cur) {
      ghSha = cur.sha;
      useData(cur.data);
    } else {
      ghSha = null;
      loadLocal();
    }
    const carried = applyCarry();
    try {
      localStorage.setItem(GHK, JSON.stringify(cfg));
    } catch (e) {}
    setStore('gh');
    mode = 'gh';
    ghErr = '';
    msg('');
    saveLocal();
    if (!cur || carried) await ghWrite();
    render(true);
    ghNews();
  } catch (e) {
    gh = null;
    ghErr = tr('Não consegui ligar: {0}.', (e && e.message) || e);
    mode = 'connect';
    render(true);
  }
}
