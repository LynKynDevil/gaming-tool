/* Gaming Tool · Notícias: news.json da tarefa do GitHub ou estafeta Cloudflare (NEWS_WK); coluna de notícias. */
/* ---------- notícias (news.json gerado pela tarefa do GitHub) ---------- */
let NEWS,
  newsAt = 0,
  newsF = 'all';
const newsOpen = new Set();
const NEWS_YML =
  "name: Gaming Tool news\n# Vai buscar notícias dos jogos ativos (Google News) e grava-as em news.json.\non:\n  schedule:\n    - cron: '17 */6 * * *'\n  workflow_dispatch:\npermissions:\n  contents: write\njobs:\n  news:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - name: Fetch news\n        run: |\n          python3 - \u003c\u003c'PY'\n          import json, os, urllib.request, urllib.parse, xml.etree.ElementTree as ET, email.utils, datetime\n          data = json.load(open('gaming-data.json', encoding='utf-8'))\n          games = [g for g in data.get('games', {}).values() if g.get('status') == 'ativo' and g.get('name')]\n          import re, unicodedata\n          def norm(t):\n              t = unicodedata.normalize('NFKD', t.lower())\n              t = ''.join(c for c in t if not unicodedata.combining(c))\n              return ' ' + ' '.join(re.sub(r'[^a-z0-9]+', ' ', t).split()) + ' '\n          def aliases(g):\n              \"\"\"Formas aceites no titulo: nome completo, a parte mais especifica e siglas de sequelas (ex.: MW4).\"\"\"\n              name = g['name']\n              al = {norm(name)}\n              parts = [p for p in re.split(r'\\s[-:\\u2013\\u2014]\\s|:\\s', name) if p.strip()]\n              if len(parts) > 1:\n                  al.add(norm(parts[-1]))\n              for p in parts:\n                  w = norm(p).split()\n                  nums = [x for x in w if x.isdigit()]\n                  letters = [x for x in w if not x.isdigit() and x not in ('of', 'the', 'de', 'do', 'da')]\n                  if nums and len(letters) >= 2:\n                      al.add(' ' + ''.join(x[0] for x in letters) + nums[-1] + ' ')\n              for x in g.get('aliases') or []:\n                  al.add(norm(x))\n              return [a for a in al if len(a.strip()) >= 3]\n          LANGS = {'pt': ('pt-PT', 'PT', 'PT:pt-150'), 'en': ('en-GB', 'GB', 'GB:en')}\n          out = {}\n          for g in games:\n              entry = {'name': g['name']}\n              al = aliases(g)\n              for lang, (hl, gl, ceid) in LANGS.items():\n                  q = urllib.parse.quote('\"%s\" when:30d' % g['name'])\n                  url = 'https://news.google.com/rss/search?q=%s&hl=%s&gl=%s&ceid=%s' % (q, hl, gl, ceid)\n                  items = []\n                  try:\n                      req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Gaming Tool news)'})\n                      root = ET.fromstring(urllib.request.urlopen(req, timeout=20).read())\n                      for it in root.iter('item'):\n                          title = (it.findtext('title') or '').strip()\n                          src = (it.findtext('source') or '').strip()\n                          if src and title.endswith(' - ' + src):\n                              title = title[:-len(src) - 3]\n                          link = (it.findtext('link') or '').strip()\n                          pub = it.findtext('pubDate')\n                          try:\n                              ts = int(email.utils.parsedate_to_datetime(pub).timestamp()) if pub else 0\n                          except Exception:\n                              ts = 0\n                          if title and link.startswith('https://') and any(a in norm(title) for a in al):\n                              items.append({'title': title, 'source': src, 'link': link, 'ts': ts})\n                  except Exception as e:\n                      print('erro', g['name'], lang, e)\n                  items.sort(key=lambda x: -x['ts'])\n                  entry[lang] = items[:5]\n              out[g['id']] = entry\n          prev = {}\n          if os.path.exists('news.json'):\n              try:\n                  prev = json.load(open('news.json', encoding='utf-8'))\n              except Exception:\n                  prev = {}\n          now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace('+00:00', 'Z')\n          changed = prev.get('games') != out\n          json.dump({'updated': now if changed else prev.get('updated', now), 'checked': now, 'games': out},\n                    open('news.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)\n          print('notícias novas' if changed else 'sem novidades', '- verificado', now)\n          PY\n      - name: Commit\n        run: |\n          git config user.name \"gaming-tool-bot\"\n          git config user.email \"41898282+github-actions[bot]@users.noreply.github.com\"\n          git add news.json || true\n          git diff --cached --quiet || (git commit -m \"Notícias $(date -u +'%F %H:%M')\" && git push)\n";
async function ghNews() {
  if (!(mode === 'gh' || mode === 'fb') || !gh) return;
  newsAt = Date.now();
  try {
    const res = await fetch(`https://api.github.com/repos/${gh.repo}/contents/news.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' }
    });
    if (res.status === 404) NEWS = null;
    else if (res.ok) {
      const j = await res.json();
      NEWS = JSON.parse(b64d(j.content || '') || 'null');
    }
  } catch (e) {}
  render();
  /* o agendamento do GitHub pode falhar: se as notícias tiverem mais de 6 h, pede uma atualização (precisa de Actions: Read and write no token) */
  const nt = NEWS && (NEWS.checked || NEWS.updated);
  if (NEWS && newsN() && (!nt || Date.now() - Date.parse(nt) > 6 * 3600e3)) newsKick();
}
let kickAt = 0,
  kickState = '';
async function newsKick(force) {
  if (!(mode === 'gh' || mode === 'fb') || !gh || (!force && Date.now() - kickAt < 30 * 60e3)) return;
  kickAt = Date.now();
  const H = { Authorization: 'Bearer ' + gh.token, Accept: 'application/vnd.github+json' };
  try {
    let ref = 'main';
    try {
      const rr = await fetch(`https://api.github.com/repos/${gh.repo}`, { headers: H });
      if (rr.ok) ref = (await rr.json()).default_branch || ref;
    } catch (e) {}
    const res = await fetch(
      `https://api.github.com/repos/${gh.repo}/actions/workflows/gaming-news.yml/dispatches`,
      { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ ref }) }
    );
    kickState = res.status === 204 ? 'ok' : res.status === 403 || res.status === 401 ? 'noperm' : 'err';
    if (kickState === 'ok') {
      if (force) toast(tr('A atualizar as notícias… aparecem dentro de 1 a 2 minutos.'));
      setTimeout(ghNews, 90e3);
      setTimeout(ghNews, 180e3);
    } else if (force)
      msg(
        kickState === 'noperm'
          ? tr(
              'O token não tem permissão para atualizar as notícias. Acrescenta Actions: Read and write ao token.'
            )
          : tr('Não foi possível pedir a atualização das notícias.')
      );
  } catch (e) {
    kickState = 'err';
  }
  if (v0() === 'definicoes') render();
}
const v0 = () => location.hash.slice(1);
const newsN = () => ST.cfg.newsN ?? 3;
function ago(ts) {
  const d = Math.max(0, Date.now() / 1000 - ts),
    m = Math.round(d / 60),
    h = Math.round(d / 3600),
    dd = Math.round(d / 86400);
  return d < 3600
    ? tr('há {0} min', Math.max(1, m))
    : d < 86400
      ? tr('há {0} h', h)
      : dd < 8
        ? tr(dd === 1 ? 'há {0} dia' : 'há {0} dias', dd)
        : new Date(ts * 1000).toLocaleDateString(LOC, { day: 'numeric', month: 'short' });
}
/* ---------- notícias sem GitHub: estafeta (Cloudflare Worker) devolve o RSS do Google News; a página filtra como a tarefa ---------- */
const NEWS_WK = 'https://gaming-news.imendes-iscac.workers.dev/',
  NK = 'gaming-tool-news';
let wkBusy = false;
const nrm = t =>
  ' ' +
  String(t || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .join(' ') +
  ' ';
function newsAl(g) {
  const al = new Set([nrm(g.name)]),
    parts = g.name.split(/\s[-:–—]\s|:\s/).filter(x => x.trim());
  if (parts.length > 1) al.add(nrm(parts[parts.length - 1]));
  for (const x of parts) {
    const w = nrm(x).trim().split(' '),
      nums = w.filter(y => /^\d+$/.test(y)),
      lets = w.filter(y => !/^\d+$/.test(y) && !['of', 'the', 'de', 'do', 'da'].includes(y));
    if (nums.length && lets.length >= 2)
      al.add(' ' + lets.map(y => y[0]).join('') + nums[nums.length - 1] + ' ');
  }
  for (const x of g.aliases || []) al.add(nrm(x));
  return [...al].filter(a => a.trim().length >= 3);
}
/* há nomes de jogos que também são frases comuns: “Will AI and Quantum Break Bitcoin?” não é sobre o jogo.
   Um título que fale de criptomoedas, encriptação ou computação quântica só passa se também falar de jogos. */
const NEWS_GAME =
  / (games?|gamers?|gaming|gameplay|jogos?|jogadores|videojogos?|videogames?|xbox|playstation|ps[345]|steam|nintendo|remaster|remake|dlc|trailer|sequel|sequela) /;
const NEWS_GSRC = /gam(e|ing)|jogo| ign |kotaku|polygon|xbox|playstation|nintendo|vgc|destructoid/;
const NEWS_OFF =
  / (bitcoins?|btc|crypto|cripto|cryptocurrenc(y|ies)|criptomoedas?|ethereum|blockchain|encryption|encriptacao|cryptograph(y|ic)|criptografia|qubits?|quantum comput(er|ers|ing)|computacao quantica|computador(es)? quanticos?) /;
function newsOk(g, title, source) {
  let t = nrm(title).replace(/ game changer /g, ' ');
  for (const a of newsAl(g)) t = t.split(a).join(' ');
  return !NEWS_OFF.test(t) || NEWS_GAME.test(t) || NEWS_GSRC.test(nrm(source));
}
const wkOn = () => !!NEWS_WK && mode === 'fb' && !gh;
async function wkNews(force) {
  if (!wkOn() || !newsN() || wkBusy) return;
  const gs = games().filter(g => g.status === 'ativo' && g.name),
    key =
      LANG +
      '|' +
      gs
        .map(g => g.id + ':' + g.name)
        .sort()
        .join(',');
  let c = null;
  try {
    c = JSON.parse(localStorage.getItem(NK) || 'null');
  } catch (e) {}
  if (!force && c && c.key === key && Date.now() - c.at < 3 * 3600e3) {
    if (NEWS !== c.news) {
      NEWS = c.news;
      render();
    }
    return;
  }
  wkBusy = true;
  const out = {};
  let ok = 0;
  await Promise.all(
    gs.map(async g => {
      try {
        const r = await fetch(NEWS_WK + '?lang=' + LANG + '&q=' + encodeURIComponent(g.name));
        if (!r.ok) return;
        const xml = new DOMParser().parseFromString(await r.text(), 'text/xml'),
          al = newsAl(g),
          items = [];
        for (const it of xml.querySelectorAll('item')) {
          const tx = s => ((it.querySelector(s) || {}).textContent || '').trim();
          let t = tx('title');
          const src = tx('source'),
            link = tx('link'),
            pub = tx('pubDate');
          if (src && t.endsWith(' - ' + src)) t = t.slice(0, -src.length - 3);
          const ts = pub ? Math.floor(Date.parse(pub) / 1000) || 0 : 0;
          if (t && link.startsWith('https://') && al.some(a => nrm(t).includes(a)) && newsOk(g, t, src))
            items.push({ title: t, source: src, link, ts });
        }
        items.sort((a, b) => b.ts - a.ts);
        out[g.id] = { name: g.name, [LANG]: items.slice(0, 5) };
        ok++;
      } catch (e) {}
    })
  );
  wkBusy = false;
  if (!ok && gs.length) {
    if (!NEWS && c && c.news) NEWS = c.news;
    render();
    return;
  }
  const now = new Date().toISOString();
  NEWS = { updated: now, checked: now, games: out };
  try {
    localStorage.setItem(NK, JSON.stringify({ key, at: Date.now(), news: NEWS }));
  } catch (e) {}
  render();
}
function newsRail() {
  if (!(mode === 'gh' || mode === 'fb') || !(gh || wkOn()) || NEWS === undefined || !newsN()) return '';
  if (NEWS === null)
    return `<aside class="nrail"><h2>${tr('Notícias')}</h2><p class="nmut">${tr('Mostra aqui as notícias dos teus jogos. Ativa-as em Definições › Dados.')}</p><a class="nlink" href="#definicoes">${tr('Como ativar')}</a></aside>`;
  const cur = curGame(),
    q = queue(),
    p = pool();
  const order = [
    ...(cur ? [[cur, 'agora']] : []),
    ...q.filter(g => !cur || g.id !== cur.id).map((g, i) => [g, i === 0 ? 'a seguir' : 'na fila']),
    ...p.map(g => [g, 'secundário'])
  ];
  const list = order.filter(
    ([g, t]) => newsF === 'all' || (newsF === 'main' ? t !== 'secundário' : t === 'secundário')
  );
  const groups = list
    .map(([g, t]) => {
      const e = NEWS.games && NEWS.games[g.id];
      const all = e ? (e[LANG] || e.en || []).filter(x => /^https:\/\//.test(x.link) && newsOk(g, x.title, x.source)).slice(0, newsN()) : [];
      if (!all.length) return '';
      const open = newsOpen.has(g.id),
        it = open ? all : all.slice(0, 1),
        more = all.length - 1;
      const mb = more
        ? `<button type="button" class="nmore" data-a="newsmore" data-id="${esc(g.id)}" aria-expanded="${open}">${open ? tr('Mostrar menos') : tr(more === 1 ? '+1 notícia' : '+{0} notícias', more)}</button>`
        : '';
      return `<div class="ngrp"><div class="nh"><i style="background:${col(g)}"></i><b>${esc(g.name)}</b><span class="${t === 'agora' ? 'now' : ''}">${tr(t)}</span></div>${it.map(x => `<a class="nit" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer"><span class="nt">${esc(x.title)}</span><span class="nm">${esc(x.source || '')}${x.ts ? ' · ' + ago(x.ts) : ''} <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></span></a>`).join('')}${mb}</div>`;
    })
    .join('');
  const nt = NEWS.checked || NEWS.updated,
    up = nt ? ago(Date.parse(nt) / 1000) : '';
  return `<aside class="nrail"><div class="nhead"><h2>${tr('Notícias')}</h2>${up ? `<span class="nmut">${tr('verificado {0}', up)}</span>` : ''}</div>
  <div class="nf" role="group" aria-label="${tr('Filtrar notícias')}">${[
    ['all', 'Todos'],
    ['main', 'Principais'],
    ['side', 'Secundários']
  ]
    .map(
      ([k, l]) =>
        `<button type="button" data-a="newsf" data-id="${k}" aria-pressed="${newsF === k}">${tr(l)}</button>`
    )
    .join('')}</div>
  ${groups ? `<div class="ngrid">${groups}</div>` : `<p class="nmut">${tr('Sem notícias recentes para estes jogos.')}</p>`}
  <p class="nmut" style="font-size:13px">${tr(wkOn() ? 'Fonte: Bing Notícias e Google News. Os links abrem o artigo no site original.' : 'Fonte: Google News. Os links abrem o artigo no site original.')}</p></aside>`;
}
