/* Gaming Tool · Resumo do mês/ano, imagem e faixa do início do mês. */
/* ---------- resumo do mês / ano ---------- */
let rsMode = 'mes',
  rsKey = null,
  rsAll = false;
function rsRange() {
  const t = T();
  if (rsMode === 'sempre') {
    const f = sesList()
      .map(x => x.date)
      .sort()[0];
    return { from: f || t, to: t, title: tr('Desde o início'), cur: true, all: true };
  }
  if (!rsKey) rsKey = rsMode === 'mes' ? t.slice(0, 7) : t.slice(0, 4);
  if (rsMode === 'mes') {
    const from = rsKey + '-01',
      d = pd(from),
      n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return {
      from,
      to: addD(from, n - 1),
      title: cap(d.toLocaleDateString(LOC, { month: 'long', year: 'numeric' })),
      cur: rsKey === t.slice(0, 7)
    };
  }
  return { from: rsKey + '-01-01', to: rsKey + '-12-31', title: rsKey, cur: rsKey === t.slice(0, 4) };
}
function rsCalc(from, to) {
  const t = T(),
    end = to < t ? to : t,
    ss = sesList().filter(x => x.date >= from && x.date <= end);
  const mins = ss.reduce((a, x) => a + (+x.min || 0), 0),
    days = new Set(ss.map(x => x.date));
  const sv = [...jkSaved()].filter(k => k >= from && k <= end),
    dd = new Set([...days, ...sv]);
  let rec = 0,
    run = 0,
    prev = null;
  for (const d of [...dd].sort()) {
    run = prev && addD(prev, 1) === d ? run + 1 : 1;
    rec = Math.max(rec, run);
    prev = d;
  }
  const per = {};
  for (const x of ss) {
    const q = (per[x.gameId] = per[x.gameId] || { m: 0, d: new Set(), ss: [] });
    q.m += +x.min || 0;
    q.d.add(x.date);
    q.ss.push(x);
  }
  const rows = Object.entries(per)
    .map(([id, v]) => ({ g: ST.games[id], ...v }))
    .filter(r => r.g)
    .sort((a, b) => b.m - a.m || b.d.size - a.d.size);
  const fins = games()
    .filter(g => g.status === 'terminado' && g.done && g.done >= from && g.done <= to)
    .sort((a, b) => b.done.localeCompare(a.done));
  const spent = jkLog().filter(x => x.s < 0 && x.date >= from && x.date <= end).length;
  const tot = end < from ? 0 : Math.round((pd(end) - pd(from)) / 864e5) + 1;
  return {
    ss,
    mins,
    days: days.size,
    rec,
    rows,
    fins,
    jok:
      ss.filter(x => x.adv).length + jkLog().filter(x => x.s > 0 && x.date >= from && x.date <= end).length,
    tot,
    spent
  };
}
function rsTop(R) {
  const top = R.rows[0];
  if (!top || (!top.m && !top.d.size)) return null;
  const ps = top.ss.filter(x => x.prog).sort((a, b) => a.date.localeCompare(b.date));
  const pr =
    ps.length > 1 && ps[0].prog !== ps[ps.length - 1].prog
      ? tr('de {0} a {1}', ps[0].prog, ps[ps.length - 1].prog)
      : '';
  return {
    g: top.g,
    line: [top.m ? kMin(top.m) : '', tr(top.d.size === 1 ? '{0} dia' : '{0} dias', top.d.size), pr]
      .filter(Boolean)
      .join(' · ')
  };
}
/* dias seguidos até hoje (inclui dias salvos com joker) */
function curStreak() {
  const allD = playDays(),
    t = T();
  let n = 0,
    d = allD.has(t) ? t : addD(t, -1);
  while (allD.has(d)) {
    n++;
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
  return { n, rec };
}
function vResumo() {
  if (!sesList().length) return '';
  const r = rsRange(),
    R = rsCalc(r.from, r.to),
    top = rsTop(R),
    mx = Math.max(1, ...R.rows.map(x => x.m));
  const sk = curStreak(),
    avg = R.days ? Math.round(R.mins / R.days) : 0;
  /* [valor, rótulo, pormenor, vermelho] */
  const kp = [
    [R.mins ? kMin(R.mins) : '—', tr('jogadas'), avg ? tr('média {0} por dia', kMin(avg)) : ''],
    [R.days, tr('dias com jogo'), tr(R.tot === 1 ? 'de {0} dia' : 'de {0} dias', R.tot)],
    r.cur
      ? [sk.n, tr('dias seguidos'), tr('recorde: {0}', sk.rec), 1]
      : [R.rec, tr('dias seguidos'), tr('o máximo neste período'), 1],
    [
      R.fins.length,
      tr(R.fins.length === 1 ? 'jogo terminado' : 'jogos terminados'),
      R.fins[0] ? esc(R.fins[0].name) : ''
    ],
    [R.jok, tr('jokers'), tr('{0} ganhos · {1} gastos', R.jok, R.spent)]
  ];
  const bars = rsAll ? R.rows : R.rows.slice(0, 6),
    more = R.rows.length - 6;
  return `<section class="rsb"><div class="rsh"><div>${r.all ? '' : `<button type="button" class="ghost" data-a="rsnav" data-id="-1" aria-label="${tr(rsMode === 'mes' ? 'Mês anterior' : 'Ano anterior')}">←</button>`}<h2>${esc(r.title)}</h2>${r.all ? '' : `<button type="button" class="ghost" data-a="rsnav" data-id="1" aria-label="${tr(rsMode === 'mes' ? 'Mês seguinte' : 'Ano seguinte')}"${r.cur ? ' disabled' : ''}>→</button>`}</div>
  <div class="seg2" role="group" aria-label="${tr('Período')}">${[
    ['mes', 'Mês'],
    ['ano', 'Ano'],
    ['sempre', 'Sempre']
  ]
    .map(
      ([k, l]) =>
        `<button type="button" data-a="rsmode" data-id="${k}" aria-pressed="${rsMode === k}">${tr(l)}</button>`
    )
    .join('')}</div></div>
  ${
    R.ss.length
      ? `<div class="rkp">${kp.map(([v, l, d, red]) => `<div><b${red && v ? ' class="r"' : ''}>${v}</b><span>${l}</span>${d ? `<small>${d}</small>` : ''}</div>`).join('')}</div>
  <div class="rgrid">${bars.length ? `<div class="rbars"><span class="lb">${tr('Por jogo · dias e horas')}</span>${bars.map(x => `<div class="rbar" style="--c:${col(x.g)}"><span>${esc(x.g.name)}</span><div><i style="width:${Math.max(2, (x.m / mx) * 100)}%"></i></div><b>${tr(x.d.size === 1 ? '{0} dia' : '{0} dias', x.d.size)}${x.m ? ' · ' + kMin(x.m) : ''}</b></div>`).join('')}${more > 0 ? `<button type="button" class="ghost small rball" data-a="rsall">${rsAll ? tr('Mostrar só os 6 primeiros') : tr('Ver todos os jogos ({0})', R.rows.length)}</button>` : ''}</div>` : '<div></div>'}
  ${top ? `<div class="rtop"><span class="k" style="display:block;font-size:14px;font-weight:600;color:var(--acc2)">${tr(rsMode === 'mes' ? 'Jogo do mês' : rsMode === 'ano' ? 'Jogo do ano' : 'O mais jogado')}</span><b>${esc(top.g.name)}</b><span>${esc(top.line)}</span></div>` : ''}</div>
  ${R.fins.length ? `<p style="margin:0">${tr('Terminados')}: <b style="color:#fff">${R.fins.map(g => esc(g.name)).join(', ')}</b></p>` : ''}
  <div style="display:flex;justify-content:flex-end"><button type="button" class="ghost" data-a="rsimg">${tr('Guardar como imagem')}</button></div>`
      : `<p style="margin:0">${tr('Sem registos neste período.')}</p>`
  }</section>`;
}
function rsImg() {
  const r = rsRange(),
    R = rsCalc(r.from, r.to),
    top = rsTop(R),
    bars = R.rows.filter(y => y.m),
    F = (w, sz, fam) => `${w} ${sz}px ${fam === 'c' ? '"Barlow Condensed"' : 'Barlow'}, sans-serif`,
    m0 = document.createElement('canvas').getContext('2d');
  m0.font = F(500, 22, 'b');
  /* coluna dos nomes do tamanho do nome mais comprido: a imagem alarga em vez de cortar */
  const nameW = Math.max(230, ...bars.map(y => Math.ceil(m0.measureText(y.g.name).width))),
    barX = 60 + nameW + 20,
    W = Math.max(1200, barX + 560 + 20 + 130 + 40),
    H = Math.max(675, 350 + bars.length * 52 + (top ? 140 : 40)),
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#0b0b0c';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#d7090b';
  x.fillRect(0, 0, W, 10);
  x.fillStyle = '#ff4d44';
  x.font = F(600, 24, 'b');
  x.fillText('GAMING TOOL' + (ST.cfg.userName ? ' · ' + ST.cfg.userName.toUpperCase() : ''), 60, 70);
  x.fillStyle = '#fff';
  x.font = F(700, 76, 'c');
  x.fillText(r.title, 60, 150);
  const kp = [
    [R.mins ? kMin(R.mins) : '—', tr('jogadas')],
    [String(R.days), tr('dias com jogo')],
    [String(R.rec), tr('dias seguidos')],
    [String(R.fins.length), tr(R.fins.length === 1 ? 'jogo terminado' : 'jogos terminados')]
  ];
  kp.forEach(([v, l], i) => {
    const X = 60 + i * 270;
    x.fillStyle = i === 2 ? '#ff3b30' : '#fff';
    x.font = F(700, 64, 'c');
    x.fillText(v, X, 250);
    x.fillStyle = '#a3a7ae';
    x.font = F(400, 22, 'b');
    x.fillText(l, X, 284);
  });
  const mx = Math.max(1, ...bars.map(y => y.m));
  bars.forEach((y, i) => {
    const Y = 350 + i * 52;
    x.fillStyle = '#d4d7db';
    x.font = F(500, 22, 'b');
    x.fillText(y.g.name, 60, Y + 16);
    x.fillStyle = '#24262a';
    x.fillRect(barX, Y, 560, 18);
    x.fillStyle = col(y.g);
    x.fillRect(barX, Y, Math.max(8, (y.m / mx) * 560), 18);
    x.fillStyle = '#fff';
    x.font = F(700, 26, 'c');
    x.fillText(kMin(y.m), barX + 580, Y + 18);
  });
  if (top) {
    x.fillStyle = '#ff4d44';
    x.font = F(600, 20, 'b');
    x.fillText(
      tr(rsMode === 'mes' ? 'Jogo do mês' : rsMode === 'ano' ? 'Jogo do ano' : 'O mais jogado').toUpperCase(),
      60,
      H - 70
    );
    x.fillStyle = '#fff';
    x.font = F(700, 36, 'c');
    x.fillText(top.g.name, 60, H - 32);
  }
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = 'gaming-tool-' + (rsKey || 'resumo') + '.png';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 500);
}
function monthBand() {
  const t = T();
  if (+t.slice(8, 10) > 3) return '';
  const d = pd(t.slice(0, 7) + '-01');
  d.setMonth(d.getMonth() - 1);
  const k = d.getFullYear() + '-' + pad(d.getMonth() + 1);
  if (ST.cfg.rsSeen === k) return '';
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
    R = rsCalc(k + '-01', addD(k + '-01', n - 1));
  if (!R.ss.length) return '';
  const mn = d.toLocaleDateString(LOC, { month: 'long' });
  return `<section class="band mband"><div class="wrap"><span>${tr('O teu {0} em números:', mn)} <b>${[R.mins ? kMin(R.mins) : '', tr(R.days === 1 ? '{0} dia' : '{0} dias', R.days), R.fins.length ? tr(R.fins.length === 1 ? '{0} terminado' : '{0} terminados', R.fins.length) : ''].filter(Boolean).join(' · ')}</b></span><a href="#estatisticas" data-a="rsgo" data-id="${k}">${tr('Ver resumo')} →</a><button type="button" class="ghost small" data-a="rsno" data-id="${k}" aria-label="${tr('Fechar')}" style="color:#d4d7db;border-color:#4a4d53">✕</button></div></section>`;
}
