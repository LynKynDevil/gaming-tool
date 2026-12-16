/* Gaming Tool · Ecrã Estatísticas. */
let statsP = '30';
function vStats() {
  const all = sesList(),
    t = T();
  const head = `<div class="shead"><h1>${tr('Estatísticas')}</h1></div>`;
  if (!all.length)
    return `<section class="band"><div class="wrap">${head}<p class="mut">${tr('Ainda sem registos. Marca o primeiro “Joguei hoje” e os números aparecem aqui.')}</p></div></section>`;
  /* atividade: 12 semanas, segunda a domingo */
  const dm = {};
  for (const x of all) dm[x.date] = (dm[x.date] || 0) + (+x.min || 0) + 0.001;
  const td = pd(t),
    mon = addD(t, -((td.getDay() + 6) % 7)),
    st0 = addD(mon, -77);
  let cells = '';
  for (let w = 0; w < 12; w++)
    for (let k = 0; k < 7; k++) {
      const day = addD(st0, w * 7 + k),
        v = dm[day];
      const lv = day > t ? 'x' : !v ? 0 : v < 30 ? 1 : v < 90 ? 2 : 3;
      cells += `<i class="h${lv}" style="grid-column:${w + 2};grid-row:${k + 1}" title="${fmtD(day)}${v ? ' · ' + fmtMin(Math.round(v)) : ''}"></i>`;
    }
  const in12 = Object.keys(dm).filter(k => k >= st0 && k <= t),
    wd = [0, 0, 0, 0, 0, 0, 0];
  for (const k of in12) wd[(pd(k).getDay() + 6) % 7]++;
  const wmax = Math.max(...wd),
    wbest = wmax ? wdName(wd.indexOf(wmax), 'long') : '—';
  const m12 = in12.reduce((a, k) => a + Math.round(dm[k]), 0),
    avg12 = in12.length ? Math.round(m12 / in12.length) : 0;
  const lab = [0, 1, 2, 3, 4, 5, 6]
    .map(k => `<span style="grid-row:${k + 1}">${k % 2 ? '' : wdName(k, 'short').slice(0, 3)}</span>`)
    .join('');
  /* prateleira resumida: o resto está no ecrã Sessões */
  const te = games()
      .filter(g => g.status === 'terminado')
      .sort((a, b) => (b.done || '').localeCompare(a.done || '')),
    rs = te.filter(g => g.rating),
    tm = te.reduce((a, g) => a + gStats(g.id).m, 0);
  const avgR = rs.length
    ? (rs.reduce((a, g) => a + g.rating, 0) / rs.length).toLocaleString(LOC, { maximumFractionDigits: 1 })
    : '';
  const shelfMini = te.length
    ? `<section class="card smini"><h2>${tr('Prateleira')}</h2><div class="sm1"><b>${te.length}</b><span>${tr(te.length === 1 ? 'jogo terminado' : 'jogos terminados')}${tm ? ' · ' + kMin(tm) : ''}${avgR ? `<br>${tr('nota média {0}', `<b>${avgR}</b>`)}` : ''}</span></div>${te
        .slice(0, 3)
        .map(
          g =>
            `<div class="sm2" style="--c:${col(g)}"><b>${esc(g.name)}${g.rating ? ' · ' + g.rating + '/10' : ''}</b><span class="mut">${[g.how === '100' ? '100%' : g.how ? tr('História') : '', g.done ? mShortY(g.done) : ''].filter(Boolean).join(' · ')}</span></div>`
        )
        .join('')}<a class="all" href="#sessoes">${tr('Ver a prateleira e todas as sessões →')}</a></section>`
    : `<section class="card smini"><h2>${tr('Sessões')}</h2><a class="all" href="#sessoes">${tr('Ver todas as sessões')} →</a></section>`;
  const jkHas = jokers() || jkEarned() || jkSpent();
  return `<section class="band"><div class="wrap">${head}${vResumo()}
  <div class="sgrid">
   <div class="scol">
  <section class="card heat"><div class="sec-h" style="margin:0"><h2>${tr('Atividade · últimas 12 semanas')}</h2><span class="hl">${tr('Menos')} <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i> ${tr('Mais tempo')}</span></div>
  <div class="hwrap"><div class="hg">${lab}${cells}</div><div class="hsum"><div><b>${in12.length}</b><span>${tr('dias com jogo em 12 semanas')}</span></div><div><b>${avg12 ? kMin(avg12) : '—'}</b><span>${tr('em média, nos dias em que jogas')}</span></div><div><b>${wbest}</b><span>${tr('o dia da semana em que mais jogas')}</span></div></div></div></section>
   </div>
   <div class="scol2">${jkHas ? jkCard() : ''}${shelfMini}</div>
  </div>
  </div></section>`;
}
