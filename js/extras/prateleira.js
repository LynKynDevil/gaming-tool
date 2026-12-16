/* Gaming Tool · Ficha de fim de jogo e prateleira. */
/* ---------- ficha de fim de jogo e prateleira ---------- */
let finOpen = null,
  finR = 0,
  finK = 'historia',
  finQ = null,
  shelfAll = false;
function gStats(gid) {
  const ss = sesList().filter(x => x.gameId === gid),
    m = ss.reduce((a, x) => a + (+x.min || 0), 0),
    ds = ss.map(x => x.date).sort(),
    g = ST.games[gid];
  return {
    n: ss.length,
    m,
    blocks: g && g.role === 'principal' ? blocksOf(gid).blocks.length : 0,
    first: ds[0],
    last: ds[ds.length - 1]
  };
}
function finStart(id) {
  const g = ST.games[id];
  if (!g) return;
  finOpen = id;
  finR = g.rating || 0;
  finK = g.how || 'historia';
  finQ = null;
}
function finBand() {
  const g = finOpen && ST.games[finOpen];
  if (!g) return '';
  const s = gStats(g.id);
  const span = s.first
    ? s.first === s.last
      ? dShort(s.first)
      : tr('de {0} a {1}', dShort(s.first), dShort(s.last))
    : '—';
  const kp = [
    [s.m ? kMin(s.m) : '—', tr('jogadas')],
    ...(s.blocks ? [[s.blocks, tr(s.blocks === 1 ? 'bloco' : 'blocos')]] : []),
    [s.n, tr(s.n === 1 ? 'sessão' : 'sessões')],
    [span, tr('período')]
  ];
  return `<section class="band" style="padding-bottom:0"><div class="wrap"><form id="f-fin" class="finb" data-id="${esc(g.id)}"><span class="k">${tr('Jogo terminado')}${g.done ? ' · ' + dLong(g.done) : ''}</span><h2>${esc(g.name)}</h2>
  <div class="fkp">${kp.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  <div><span class="fl">${tr('A tua nota')}</span><div class="rate" role="group" aria-label="${tr('A tua nota')}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button type="button" data-a="frate" data-id="${i}" aria-pressed="${i <= finR}" aria-label="${i}/10">${i}</button>`).join('')}</div></div>
  <div><span class="fl">${tr('Terminaste')}</span><div class="seg2" role="group">${[
    ['historia', 'A história'],
    ['100', 'A 100%']
  ]
    .map(
      ([k, l]) =>
        `<button type="button" data-a="fhow" data-id="${k}" aria-pressed="${finK === k}">${tr(l)}</button>`
    )
    .join('')}</div></div>
  <div><label class="fl" for="f-q">${tr('Numa frase')}</label><input id="f-q" maxlength="140" value="${esc(finQ !== null ? finQ : g.quote || '')}" placeholder="${tr('O que fica deste jogo?')}"></div>
  <div class="acts"><button class="pri" type="submit">${tr(g.shelf ? 'Guardar' : 'Pôr na prateleira')}</button><button type="button" class="ghost" data-a="finno">${tr(g.shelf ? 'Cancelar' : 'Agora não')}</button></div></form></div></section>`;
}
const mShortY = k => {
  const d = pd(k);
  return mShort(d) + ' ' + d.getFullYear();
};
function shelfSec() {
  const te = games()
    .filter(g => g.status === 'terminado')
    .sort((a, b) => (b.done || '').localeCompare(a.done || ''));
  if (!te.length) return '';
  const st = te.map(g => ({ g, ...gStats(g.id) })),
    tm = st.reduce((a, x) => a + x.m, 0),
    rs = te.filter(g => g.rating);
  const avg = rs.length
    ? (rs.reduce((a, g) => a + g.rating, 0) / rs.length).toLocaleString(LOC, { maximumFractionDigits: 1 })
    : '';
  const shown = shelfAll ? st : st.slice(0, 8);
  return `<section class="card shelf"><div class="sec-h" style="margin:0"><h2>${tr('Prateleira')}</h2><span class="mut">${tr(te.length === 1 ? '{0} jogo terminado' : '{0} jogos terminados', te.length)}${tm ? ' · ' + kMin(tm) : ''}${avg ? ' · ' + tr('nota média {0}', avg) : ''}</span></div>
  <div class="books">${shown.map(x => `<button type="button" class="book" data-a="finedit" data-id="${esc(x.g.id)}" style="--c:${col(x.g)}" aria-label="${tr('Ficha de {0}', esc(x.g.name))}"><span class="top"><b>${esc(x.g.name)}</b>${x.g.rating ? `<em>${x.g.rating}<small>/10</small></em>` : ''}</span><span class="bot"><span class="mut">${[x.g.how === '100' ? '100%' : x.g.how ? tr('História') : '', x.m ? kMin(x.m) : '', x.g.done ? mShortY(x.g.done) : ''].filter(Boolean).join(' · ')}</span>${x.g.quote ? `<i>“${esc(x.g.quote)}”</i>` : ''}</span></button>`).join('')}</div>
  ${st.length > 8 && !shelfAll ? `<div><button type="button" class="ghost small" data-a="shelfall">${tr('Ver todos ({0})', st.length)}</button></div>` : ''}</section>`;
}
