/* Gaming Tool · Ecrã Estatísticas. */
let statsP = '30';
function vStats() {
  const all = sesList(),
    t = T();
  const head = `<div class="shead"><h1>${tr('Estatísticas')}</h1><div class="per">${[
    ['30', '30 dias'],
    ['ano', 'Este ano'],
    ['sempre', 'Sempre']
  ]
    .map(
      ([k, l]) =>
        `<button class="small${statsP === k ? ' on' : ''}" data-a="period" data-id="${k}">${tr(l)}</button>`
    )
    .join('')}</div></div>`;
  if (!all.length)
    return `<section class="band"><div class="wrap">${head}<p class="mut">${tr('Ainda sem registos. Marca o primeiro “Joguei hoje” e os números aparecem aqui.')}</p></div></section>`;
  const from = statsP === '30' ? addD(t, -29) : statsP === 'ano' ? t.slice(0, 4) + '-01-01' : '0000';
  const ss = all.filter(x => x.date >= from && x.date <= t);
  const dates = new Set(ss.map(x => x.date)),
    allD = playDays();
  let st = 0,
    d = allD.has(t) ? t : addD(t, -1);
  while (allD.has(d)) {
    st++;
    d = addD(d, -1);
  }
  let rec = 0,
    run = 0,
    prev = null;
  for (const x of [...allD].sort()) {
    run = prev && addD(prev, 1) === x ? run + 1 : 1;
    rec = Math.max(rec, run);
    prev = x;
  }
  const mins = ss.reduce((a, x) => a + (+x.min || 0), 0),
    hrs = (Math.round(mins / 6) / 10).toLocaleString(LOC);
  const avg = dates.size ? Math.round(mins / dates.size) : 0;
  const fins = games()
    .filter(g => g.status === 'terminado' && (g.done || '') >= from)
    .sort((a, b) => (b.done || '').localeCompare(a.done || ''));
  const span = tr(statsP === '30' ? 'de 30' : statsP === 'ano' ? 'este ano' : 'no total');
  const per = {};
  for (const x of ss) {
    const q = (per[x.gameId] = per[x.gameId] || { p: 0, s: 0, m: 0 });
    x.kind === 'principal' ? q.p++ : q.s++;
    q.m += +x.min || 0;
  }
  const rows = Object.entries(per)
    .map(([id, v]) => ({ g: ST.games[id], ...v }))
    .filter(r => r.g)
    .sort((a, b) => b.p + b.s - (a.p + a.s));
  const mx = Math.max(1, ...rows.map(r => r.p + r.s));
  const last = all
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0))
    .slice(0, 6);
  const rel = k => (k === t ? tr('Hoje') : k === addD(t, -1) ? tr('Ontem') : fmtD(k));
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
    .map(k => `<span style="grid-row:${k + 1}">${k % 2 ? '' : wdName(k, 'short')}</span>`)
    .join('');
  return `<section class="band"><div class="wrap">${head}${vResumo()}
  <div class="kpis">
   <div><b>${dates.size}</b><span>${tr('dias com jogo')}</span><small>${span}</small></div>
   <div><b class="red">${st}</b><span>${tr('dias seguidos')}</span><small>${tr('recorde: {0}', rec)}</small></div>
   <div><b>${hrs}</b><span>${tr('horas registadas')}</span><small>${avg ? tr('média {0} por dia', fmtMin(avg)) : tr('sem minutos registados')}</small></div>
   <div><b>${jokers()}</b><span>${tr('jokers')}</span><small>${tr('{0} ganhos · {1} gastos', jkEarned(), jkSpent())}</small></div>
   <div><b>${fins.length}</b><span>${tr(fins.length === 1 ? 'jogo terminado' : 'jogos terminados')}</span><small>${fins[0] ? esc(fins[0].name) + (fins[0].done ? tr(', a {0}', fmtD(fins[0].done)) : '') : tr('ainda nenhum')}</small></div>
  </div>
  <div class="sgrid">
   <div class="scol">
   <section class="card spanel"><div class="sec-h" style="margin:0"><h2>${tr('Dias por jogo')}</h2><span class="mut">${tr('Cor cheia: principal · clara: secundário')}</span></div>
   <div class="bars">${rows.length ? rows.map(r => `<div class="bar" style="--c:${col(r.g)}"><b>${esc(r.g.name)}</b><div class="tr"><i style="width:${(r.p / mx) * 100}%;background:var(--c)"></i><i style="width:${(r.s / mx) * 100}%;background:color-mix(in srgb,var(--c) 40%,transparent)"></i></div><span class="mut">${tr(r.p + r.s === 1 ? '{0} dia' : '{0} dias', r.p + r.s)}${r.m ? ' · ' + fmtMin(r.m) : ''}</span></div>`).join('') : `<p class="mut">${tr('Sem registos neste período.')}</p>`}</div></section>
  <section class="card heat"><div class="sec-h" style="margin:0"><h2>${tr('Atividade · últimas 12 semanas')}</h2><span class="hl">${tr('Menos')} <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i> ${tr('Mais tempo')}</span></div>
  <div class="hwrap"><div class="hg">${lab}${cells}</div><div class="hsum"><div><b>${in12.length}</b><span>${tr('dias com jogo em 12 semanas')}</span></div><div><b>${avg12 ? fmtMin(avg12) : '—'}</b><span>${tr('em média, nos dias em que jogas')}</span></div><div><b>${wbest}</b><span>${tr('o dia da semana em que mais jogas')}</span></div></div></div></section>
   </div>
   <div class="scol2"><aside class="card slast"><h2>${tr('Últimas sessões')}</h2>${last
     .map(x => {
       const g = ST.games[x.gameId];
       return `<div class="li"><i style="background:${col(g)}"></i><div><b>${esc(g ? g.name : tr('Jogo removido'))}</b><span class="mut">${rel(x.date)} · ${tr(x.kind === 'principal' ? 'principal' : 'secundário')}${x.min ? ' · ' + fmtMin(x.min) : ''}</span>${x.prog || x.note ? `<span>${esc(x.prog || x.note)}</span>` : ''}</div></div>`;
     })
     .join('')}<a class="all" href="#sessoes">${tr('Ver todas as sessões')} →</a></aside>${jkCard()}</div>
  </div>

  </div></section>`;
}
