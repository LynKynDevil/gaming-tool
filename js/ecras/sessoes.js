/* Gaming Tool · Ecrã Sessões: histórico jogo a jogo, blocos reconstruídos. */
/* ---------- sessões ---------- */
let sesG = null,
  sesP = 'sempre',
  sesMore = false;
const kMin = m => (m >= 60 ? Math.floor(m / 60) + ' h ' + pad(m % 60) : m + ' min');
const cntS = n => tr(n === 1 ? '{0} sessão' : '{0} sessões', n);
const dLong = k => pd(k).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' });
const mShort = d => d.toLocaleDateString(LOC, { month: 'short' }).replace('.', '');
const dShort = k => {
  const d = pd(k);
  return d.getDate() + ' ' + mShort(d);
};
function blocksOf(gid) {
  /* blocos de um jogo, reconstruídos a partir dos registos principais */
  const out = [],
    pend = {},
    ls = {};
  let last = null,
    cur = null;
  for (const x of sesList()
    .filter(x => x.kind === 'principal')
    .sort((a, b) => a.date.localeCompare(b.date) || (a.adv ? -1 : 1))) {
    const g = ST.games[x.gameId];
    if (x.adv) {
      (pend[x.gameId] = pend[x.gameId] || []).push(x);
      continue;
    }
    if (x.gameId === last && cur && cur.ss.length < cur.len) {
      cur.ss.push(x);
    } else {
      cur = {
        gid: x.gameId,
        ss: [...(pend[x.gameId] || []), x],
        len: (g ? g.len : 4) + extBetween(x.gameId, ls[x.gameId] || '', x.date)
      };
      ls[x.gameId] = x.date;
      pend[x.gameId] = [];
      if (x.gameId === gid) out.push(cur);
    }
    last = x.gameId;
  }
  return { blocks: out, pending: pend[gid] || [] };
}
function vSes() {
  const all = sesList(),
    t = T();
  const tot = all.reduce((a, x) => a + (+x.min || 0), 0);
  const head = `<div class="shead"><h1>${tr('Sessões')}</h1><span class="mut">${cntS(all.length)} · ${tr('{0} registadas', fmtMin(tot))}</span></div>`;
  const gs = games();
  if (!all.length || !gs.length)
    return `<section class="band"><div class="wrap">${head}<p class="mut">${tr('Ainda sem sessões registadas.')}</p></div></section>`;
  const per = {};
  for (const x of all) {
    const q = (per[x.gameId] = per[x.gameId] || { n: 0, m: 0 });
    q.n++;
    q.m += +x.min || 0;
  }
  if (!sesG || !ST.games[sesG]) {
    const c = curGame();
    sesG = c && per[c.id] ? c.id : Object.keys(per).find(id => ST.games[id]) || gs[0].id;
  }
  /* jogos com sessões primeiro; os sem sessões ficam no fim de cada grupo */
  const has = g => (per[g.id] ? 0 : 1),
    ord = (a, b) => has(a) - has(b) || (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name);
  const grp = [
    [
      'Principais',
      gs.filter(g => g.role === 'principal' && (g.status === 'ativo' || g.status === 'pausa')).sort(ord)
    ],
    [
      'Secundários',
      gs.filter(g => g.role === 'secundario' && (g.status === 'ativo' || g.status === 'pausa')).sort(ord)
    ],
    [
      'Avulsos',
      gs.filter(g => g.role === 'avulso' && g.status !== 'terminado' && g.status !== 'abandonado').sort(ord)
    ],
    [
      'Terminados',
      gs
        .filter(g => g.status === 'terminado')
        .sort((a, b) => has(a) - has(b) || (b.done || '').localeCompare(a.done || ''))
    ],
    ['Abandonados', gs.filter(g => g.status === 'abandonado').sort(ord)]
  ];
  const list = `<aside class="sgames"><h2>${tr('Jogos')}</h2><div class="gl">${grp
    .filter(([, l]) => l.length)
    .map(
      ([h, l]) =>
        `<div class="sl">${tr(h)}</div>` +
        l
          .map(g => {
            const q = per[g.id];
            return `<button type="button" class="g${q ? '' : ' none'}" data-a="sgame" data-id="${esc(g.id)}" aria-pressed="${g.id === sesG}"><i style="background:${col(g)}"></i><span class="w"><b>${esc(g.name)}</b><span class="m">${q ? cntS(q.n) + ' · ' + fmtMin(q.m) : tr('sem sessões')}</span></span></button>`;
          })
          .join('')
    )
    .join('')}</div></aside>`;
  const gsel = `<label class="gsel"><span>${tr('Jogo')}</span><select id="s-gsel" style="--c:${col(ST.games[sesG])}">${grp
    .filter(([, l]) => l.length)
    .map(
      ([h, l]) =>
        `<optgroup label="${esc(tr(h))}">${l.map(g => `<option value="${esc(g.id)}"${g.id === sesG ? ' selected' : ''}>${esc(g.name)}${per[g.id] ? '' : ' · ' + tr('sem sessões')}</option>`).join('')}</optgroup>`
    )
    .join('')}</select></label>`;
  const g = ST.games[sesG],
    pr = g.role === 'principal';
  const from = sesP === '30' ? addD(t, -29) : sesP === 'ano' ? t.slice(0, 4) + '-01-01' : '0000';
  const inP = x => x.date >= from && x.date <= t;
  const mine = all.filter(x => x.gameId === g.id),
    ss = mine.filter(inP);
  const mins = ss.reduce((a, x) => a + (+x.min || 0), 0),
    withMin = ss.filter(x => +x.min > 0).length;
  let groups = [];
  if (pr) {
    const { blocks, pending } = blocksOf(g.id);
    blocks.forEach((b, i) => {
      b.n = i + 1;
    });
    const lastB = blocks[blocks.length - 1];
    if (pending.length)
      groups.push({
        title: tr('Adiantado para o próximo bloco'),
        sub: tr(pending.length === 1 ? '{0} adiantado' : '{0} adiantados', pending.length),
        ss: pending
      });
    for (const b of blocks.slice().reverse()) {
      const ds = b.ss.map(x => x.date).sort(),
        a = b.ss.filter(x => x.adv).length,
        pl = b.ss.length - a;
      const live =
        b === lastB && ST.cfg.currentId === g.id && ds[ds.length - 1] >= (ST.cfg.blockStart || '0000');
      const st = b.ss.length >= b.len ? 'concluído' : live ? 'a decorrer' : 'interrompido';
      const range =
        ds[0] === ds[ds.length - 1] ? dShort(ds[0]) : dShort(ds[0]) + ' – ' + dShort(ds[ds.length - 1]);
      groups.push({
        blk: 1,
        title: tr('Bloco {0}', b.n) + ' · ' + range,
        sub:
          tr(pl === 1 ? '{0} dia' : '{0} dias', pl) +
          (a ? ' + ' + tr(a === 1 ? '{0} adiantado' : '{0} adiantados', a) : '') +
          ' · ' +
          tr(st),
        ss: b.ss
      });
    }
    /* registos que não encaixam num bloco (ex.: jogo mudado de tipo) */
    const inB = new Set(groups.flatMap(x => x.ss.map(y => y.id))),
      rest = mine.filter(x => !inB.has(x.id));
    if (rest.length) groups.push({ title: tr('Outros registos'), sub: cntS(rest.length), ss: rest });
  } else {
    const bm = {};
    for (const x of mine) (bm[x.date.slice(0, 7)] = bm[x.date.slice(0, 7)] || []).push(x);
    groups = Object.keys(bm)
      .sort()
      .reverse()
      .map(k => ({
        title: cap(pd(k + '-01').toLocaleDateString(LOC, { month: 'long', year: 'numeric' })),
        sub: cntS(bm[k].length) + ' · ' + fmtMin(bm[k].reduce((a, x) => a + (+x.min || 0), 0)),
        ss: bm[k]
      }));
  }
  groups = groups
    .map(x => ({ ...x, ss: x.ss.filter(inP).sort((a, b) => b.date.localeCompare(a.date)) }))
    .filter(x => x.ss.length);
  const nBlk = pr ? groups.filter(x => x.blk).length : 0,
    nAdv = ss.filter(x => x.adv).length;
  const shown = sesMore ? groups : groups.slice(0, 3),
    hidden = groups.slice(3).reduce((a, x) => a + x.ss.length, 0);
  const row = x => {
    const d = pd(x.date),
      wd = d.toLocaleDateString(LOC, { weekday: 'short' }).replace('.', '').slice(0, 3),
      mo = mShort(d);
    const main = x.prog || (!pr && x.note) || '',
      sub = x.prog ? x.note : '';
    const r = `<div class="srow"><div class="dt"><b>${d.getDate()}</b><span>${esc(wd)} · ${esc(mo)}${x.date.slice(0, 4) !== t.slice(0, 4) ? ' ' + x.date.slice(0, 4) : ''}</span></div><div class="tx">${main ? `<b>${esc(main)}</b>` : `<span class="mut" style="display:inline">—</span>`}${x.adv ? `<span class="tadv">${tr('Adiantado')}</span>` : ''}${sub ? `<span class="mut">${esc(sub)}</span>` : ''}${x.adv && x.from && ST.games[x.from] ? `<span class="mut">${tr('Jogado durante o bloco de {0}', esc(ST.games[x.from].name))} · ${tr('+1 joker')}</span>` : ''}</div><div class="tm"><b>${x.min ? fmtMin(+x.min) : '—'}</b><button class="ghost small" data-a="sedit" data-id="${esc(x.id)}">${tr('Editar')}</button></div></div>`;
    return sesEdit === x.id ? r + `<div class="sedit">${sesForm(x)}</div>` : r;
  };
  const stl =
    { ativo: 'Ativo', pausa: 'Em pausa', terminado: 'Terminado', abandonado: 'Abandonado' }[g.status] ||
    'Ativo';
  const pp = PLAT.find(q => q[0] === g.plat),
    plat = pp ? tr(pp[1]) : '';
  const kp = [
    [tr(ss.length === 1 ? 'sessão' : 'sessões'), ss.length],
    [tr('jogadas'), mins ? kMin(mins) : '—'],
    [tr('por sessão'), withMin ? kMin(Math.round(mins / withMin)) : '—']
  ];
  if (pr) {
    kp.push([tr(nBlk === 1 ? 'bloco' : 'blocos'), nBlk]);
    kp.push([tr(nAdv === 1 ? 'dia adiantado' : 'dias adiantados'), nAdv, 1]);
  }
  const fs = mine.map(x => x.date).sort();
  const hero = `<div class="card shero" style="--c:${col(g)}"><div class="top"><div><span class="lbl">${tr(pr ? 'Principal' : g.role === 'avulso' ? 'Avulso' : 'Secundário')} · ${tr(stl).toLowerCase()}${plat ? ' · ' + esc(plat) : ''}</span><h2>${esc(g.name)}</h2></div><div class="per">${[
    ['30', '30 dias'],
    ['ano', 'Este ano'],
    ['sempre', 'Sempre']
  ]
    .map(
      ([k, l]) =>
        `<button class="small${sesP === k ? ' on' : ''}" data-a="speriod" data-id="${k}">${tr(l)}</button>`
    )
    .join('')}</div></div>
   ${
     g.status === 'terminado' && (g.rating || g.how || g.quote || g.done)
       ? `<div class="sfic">${g.rating ? `<em>${g.rating}<small>/10</small></em>` : ''}<div><span class="lbl">${[g.done ? tr('Terminado a {0}', dShort(g.done)) : tr('Terminado'), g.how === '100' ? '100%' : g.how ? tr('História') : '', g.shelf ? tr('na prateleira') : ''].filter(Boolean).join(' · ')}</span>${g.quote ? `<i>“${esc(g.quote)}”</i>` : ''}</div><button type="button" class="ghost small" data-a="finedit" data-id="${esc(g.id)}">${tr('Editar ficha')}</button></div>`
       : ''
   }
   <div class="skp">${kp.map(([l, v, r]) => `<div><b${r && v ? ' class="r"' : ''}>${v}</b><span>${l}</span></div>`).join('')}</div>
   ${fs.length ? `<span class="mut" style="font-size:15px">${tr('Primeira sessão: {0} · última: {1}', dLong(fs[0]), fs[fs.length - 1] === t ? tr('hoje') : dLong(fs[fs.length - 1]))}</span>` : ''}</div>`;
  const body = groups.length
    ? `<div class="card slist">${shown.map(x => `<div class="sblk"><h3>${x.title}</h3><span>${x.sub}</span></div>` + x.ss.map(row).join('')).join('')}${!sesMore && hidden ? `<div class="smore"><button class="ghost small" data-a="smore">${tr('Mostrar sessões mais antigas ({0})', hidden)}</button></div>` : ''}</div>`
    : `<div class="card slist"><p class="mut">${tr(mine.length ? 'Sem registos neste período.' : 'Ainda sem sessões para este jogo.')}</p></div>`;
  return `<section class="band"><div class="wrap">${head}${gsel}<div class="sgrid">${list}<section class="sdet">${hero}${body}</section></div>${shelfSec()}</div></section>`;
}
