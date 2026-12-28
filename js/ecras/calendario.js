/* Gaming Tool · Ecrã Calendário. */
function playedIdx() {
  const out = {};
  let last = null,
    n = 0,
    len = 4;
  const adv = {},
    ls = {};
  for (const x of sesList()
    .filter(x => x.kind === 'principal')
    .sort((a, b) => a.date.localeCompare(b.date))) {
    const g = ST.games[x.gameId];
    if (x.adv) {
      adv[x.gameId] = (adv[x.gameId] || 0) + 1;
      continue;
    }
    if (x.gameId === last) n = n + 1;
    else {
      n = 1 + (adv[x.gameId] || 0);
      adv[x.gameId] = 0;
      len = (g ? g.len : 4) + extBetween(x.gameId, ls[x.gameId] || '', x.date);
      ls[x.gameId] = x.date;
    }
    last = x.gameId;
    out[x.date] = { id: x.gameId, n: ((n - 1) % len) + 1, len, s: x };
  }
  return out;
}
function vCal() {
  const t = T();
  if (!calM) {
    const d = new Date();
    calM = new Date(d.getFullYear(), d.getMonth(), 1);
  }
  if (!selDay) selDay = t;
  const y = calM.getFullYear(),
    m = calM.getMonth();
  const first = new Date(y, m, 1),
    off = (first.getDay() + 6) % 7,
    start = new Date(y, m, 1 - off);
  const fc = forecast(90),
    pl = playedIdx();
  const byDate = {};
  for (const x of sesList()) (byDate[x.date] = byDate[x.date] || []).push(x);
  const info = k =>
    pl[k] ? { ...pl[k], played: true } : k >= t && fc[k] ? { ...fc[k], played: false } : null;
  const f0 = sesList()
      .map(x => x.date)
      .sort()[0],
    seen = new Set(),
    weeks = [];
  let anyMiss = false;
  for (let w = 0; w < 6; w++) {
    const days = [];
    for (let c = 0; c < 7; c++) {
      const d = new Date(start);
      d.setDate(start.getDate() + w * 7 + c);
      days.push(d);
    }
    if (w >= 4 && days[0].getMonth() !== m) break;
    let cells = '',
      bars = '';
    days.forEach((d, c) => {
      const k = ymd(d),
        out = d.getMonth() !== m,
        secs = (byDate[k] || []).filter(
          x => (x.kind === 'secundario' || x.kind === 'avulso' || x.adv) && ST.games[x.gameId]
        ),
        sg = secs.length && ST.games[secs[0].gameId];
      const jkd = jkSaved().has(k),
        miss = f0 && k > f0 && k < t && !(byDate[k] || []).length && !jkd;
      if (miss) anyMiss = true;
      cells += `${jkd ? `<span class="cjk" style="grid-column:${c + 1}" title="${tr('Dia salvo com joker')}">${JK}</span>` : ''}<button class="cday${out ? ' out' : ''}${k === t ? ' today' : ''}${k === selDay ? ' sel' : ''}${jkd ? ' jk' : ''}" style="grid-column:${c + 1}" data-a="day" data-id="${k}" aria-label="${fmtD(k)}"></button><span class="cnum" style="grid-column:${c + 1}">${d.getDate()}${k === t ? '<span class="hj"> · ' + tr('hoje') + '</span>' : ''}</span>${miss ? `<span class="cmiss" style="grid-column:${c + 1}" title="${tr('Dia sem jogo')}">–</span>` : ''}${sg ? `<span class="csec" style="grid-column:${c + 1}"><i></i>${esc(sg.name)}${secs.length > 1 ? ' +' + (secs.length - 1) : ''}</span>` : ''}`;
    });
    for (let c = 0; c < 7;) {
      const a = info(ymd(days[c]));
      if (!a || !ST.games[a.id]) {
        c++;
        continue;
      }
      let e = c;
      while (e + 1 < 7) {
        const b = info(ymd(days[e + 1]));
        if (b && b.id === a.id && b.played === a.played && b.n === info(ymd(days[e])).n + 1) e++;
        else break;
      }
      const g = ST.games[a.id],
        nEnd = info(ymd(days[e])).n;
      seen.add(g.id);
      bars += `<div class="cbar${a.played ? '' : ' fut'}" style="grid-column:${c + 1} / span ${e - c + 1};--c:${col(g)}"><b>${esc(g.name)}</b> · ${a.n === nEnd ? tr('dia {0}', a.n) : tr('dias {0}–{1}', a.n, nEnd)}</div>`;
      c = e + 1;
    }
    weeks.push(`<div class="cweek">${cells}${bars}</div>`);
  }
  /* detalhe do dia */
  const ss = (byDate[selDay] || []).slice().sort((a, b) => (a.kind < b.kind ? -1 : 1)),
    pi = pl[selDay],
    fi = selDay >= t ? fc[selDay] : null;
  let det = ss
    .map(x => {
      const g = ST.games[x.gameId];
      const pr = x.kind === 'principal';
      return `<div class="dcard${pr ? ' pr' : ''}"><span class="lbl">${x.adv ? tr('Adiantado · conta para o próximo bloco') : pr ? tr('Principal · dia {0} de {1}', pi ? pi.n : '?', pi && pi.len ? pi.len : g ? g.len : '?') : tr(x.kind === 'avulso' ? 'Avulso' : 'Secundário')}${x.min ? ' · ' + fmtMin(x.min) : ''}</span><b>${esc(g ? g.name : tr('Jogo removido'))}</b>${platChip(g)}${sesEdit === x.id ? sesForm(x) : `${x.prog ? `<span>${esc(x.prog)}</span>` : ''}${x.note ? `<span class="mut">${esc(x.note)}</span>` : ''}<div class="acts" style="margin-top:6px">${editBtn(x)}</div>`}</div>`;
    })
    .join('');
  if (!ss.length)
    det =
      fi && ST.games[fi.id]
        ? `<p class="mut" style="margin:0">${tr('Previsto: <b>{0}</b>, dia {1} de {2}, se jogares todos os dias até lá.', esc(ST.games[fi.id].name), fi.n, fi.len || ST.games[fi.id].len)}</p>`
        : `<p class="mut" style="margin:0">${tr('Nada registado neste dia.')}</p>`;
  /* resumo do mês */
  const pre = y + '-' + pad(m + 1) + '-',
    ms = sesList().filter(x => x.date.startsWith(pre));
  const mDays = new Set(ms.map(x => x.date)).size;
  const mBlocks = Object.entries(pl).filter(
    ([k, v]) => k.startsWith(pre) && ST.games[v.id] && v.n === (v.len || ST.games[v.id].len)
  ).length;
  const cnt = {},
    cmin = {};
  for (const x of ms) {
    cnt[x.gameId] = (cnt[x.gameId] || 0) + 1;
    cmin[x.gameId] = (cmin[x.gameId] || 0) + (+x.min || 0);
  }
  const mMin = ms.reduce((a, x) => a + (+x.min || 0), 0);
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0],
    tg = top && ST.games[top[0]];
  const mn = cap(first.toLocaleDateString(LOC, { month: 'long', year: 'numeric' }));
  const sdl = cap(pd(selDay).toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' }));
  return `<section class="band"><div class="wrap">
  <div class="calnav"><h1>${mn}</h1><button class="small" data-a="mprev" aria-label="${tr('Mês anterior')}">←</button><button class="small" data-a="mtoday">${tr('Hoje')}</button><button class="small" data-a="mnext" aria-label="${tr('Mês seguinte')}">→</button></div>
  <div class="cgrid">
  <section class="cal"><div class="cdow">${[0, 1, 2, 3, 4, 5, 6].map(i => `<span><b class="wl">${wdName(i, 'short')}</b><b class="wn">${wdName(i, 'narrow')}</b></span>`).join('')}</div>${weeks.join('')}
  <div class="legend">${[...seen]
    .map(id => {
      const g = ST.games[id];
      return `<span><i style="background:${col(g)}"></i>${esc(g.name)}</span>`;
    })
    .join(
      ''
    )}<span><i class="dash"></i>${tr('Previsto se jogares todos os dias')}</span><span><i class="dot"></i>${tr('Secundário ou avulso')}</span>${anyMiss ? `<span><b class="lmiss">–</b>${tr('Dia sem jogo')}</span>` : ''}</div></section>
  <aside class="card cside"><div><span class="lbl" style="color:#a80000">${tr('Dia selecionado')}</span><h2>${sdl}</h2></div>${det}
  <div class="msum"><span class="lbl">${tr('Este mês')}</span><div><div><b>${mDays}</b><span>${tr('dias com jogo')}</span></div><div><b>${mBlocks}</b><span>${tr(mBlocks === 1 ? 'bloco concluído' : 'blocos concluídos')}</span></div><div><b>${mMin ? kMin(mMin) : '0'}</b><span>${tr('jogadas')}</span></div>${tg ? `<div class="top"><b>${esc(tg.name)}</b><span>${tr(cnt[top[0]] === 1 ? 'o mais jogado · {0} dia' : 'o mais jogado · {0} dias', cnt[top[0]])}${cmin[top[0]] ? ' · ' + kMin(cmin[top[0]]) : ''}</span></div>` : ''}</div></div></aside>
  </div></div></section>`;
}
