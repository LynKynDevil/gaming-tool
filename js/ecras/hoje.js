/* Gaming Tool · Ecrã Hoje: adiantar, jogo principal, secundários, registo e edição de sessões. */
function advBox(cur, nx, t) {
  const today = sesList().filter(x => x.adv && x.date === t && ST.games[x.gameId]);
  const rows = today
    .map(a => {
      const g = ST.games[a.gameId];
      return sesEdit === a.id
        ? `<p style="margin:14px 0 0"><b>${esc(g.name)}</b> · ${tr('adiantado')}</p>` + sesForm(a)
        : `<div class="done adv"><b>⤴ ${esc(g.name)}</b><span>${tr('adiantado')}${a.min ? ' · ' + fmtMin(a.min) : ''} · ${tr('+1 joker')}</span>${editBtn(a)}<button class="ghost small" data-a="undo" data-id="${esc(a.id)}">${tr('Anular')}</button></div>`;
    })
    .join('');
  const opts = queue().filter(
    g => g.id !== cur.id && !ST.sessions[t + '_' + g.id] && advPending(g) < g.len - 1
  );
  if (!advMax() || advThisBlock() >= advMax() || !opts.length) return rows;
  const one = opts.length === 1 ? opts[0] : null;
  if (!advOpen)
    return (
      rows +
      `<button type="button" class="advlink" data-a="advopen">${one ? tr('Também joguei {0} hoje (adiantar)', esc(one.name)) : tr('Também joguei outro jogo da fila hoje (adiantar)')}</button>`
    );
  const g0 = one || opts[0];
  return (
    rows +
    `<form id="f-adv" class="sform"><p style="margin:12px 0 0">${tr('Conta para o próximo bloco desse jogo, que fica com menos um dia, e ganhas um joker.')}</p>
   ${one ? `<input type="hidden" id="v-g" value="${esc(one.id)}">` : `<div><label for="v-g">${tr('Jogo')}</label><select id="v-g">${opts.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></div>`}
   <div class="frow"><div><label for="v-min">${tr('Minutos')}</label><input id="v-min" type="number" min="0" inputmode="numeric" placeholder="30"></div><div><label for="v-prog">${tr('Progresso')}</label><input id="v-prog" value="${esc(g0.prog || '')}"></div></div>
   <label for="v-note">${tr('Nota de retoma')}</label><textarea id="v-note">${esc(g0.note || '')}</textarea>
   <div class="acts"><button class="pri" type="submit">${tr('Adiantar dia')}</button><button type="button" class="ghost" data-a="advopen">${tr('Cancelar')}</button></div></form>`
  );
}
function vHoje() {
  if (!games().length) return emptyState();
  const t = T(),
    cur = curGame(),
    p = pool();
  let main;
  if (!cur) {
    main = `<p class="kick">${tr('Jogo principal')}</p><h2 class="gname">${tr('Fila vazia')}</h2><p>${tr('Adiciona um jogo principal na fila para começar um bloco.')}</p><div class="acts"><a href="#fila"><button class="pri" type="button" tabindex="-1">${tr('Ir para a fila')}</button></a></div>`;
  } else {
    const done = blockDays(cur),
      s0 = ST.sessions[t + '_' + cur.id],
      s = s0 && !s0.adv ? s0 : null;
    const L = blen(cur),
      pips = Array.from({ length: L }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('');
    const over = done >= L;
    const q = queue(),
      nx = q.find(g => g.id !== cur.id);
    const extra = `<div class="oacts"><span>${tr('Outras ações')}</span><button type="button" class="lnk" data-a="finish" data-id="${esc(cur.id)}">${tr('Terminei o jogo')}</button>${nx ? `<button type="button" class="lnk" data-a="skip">${tr('Passar a vez para {0}', esc(nx.name))}</button>` : ''}</div>`;
    const tgo = TM()
      ? ''
      : `<button type="button" class="ghost" data-a="tstart" data-id="${esc(cur.id)}">▶ ${tr('Começar a jogar')}</button>`;
    main = `<div class="khead"><p class="kick" style="margin:0">${tr('Jogo principal · conta para a progressão')}</p><span>${tr('Dia {0} / {1}', dayNow(cur), L)}${over && s ? ' · ' + tr('concluído') : ''}</span></div>
    <h2 class="gname">${esc(cur.name)}</h2>${platChip(cur) ? `<div style="margin:-6px 0 14px">${platChip(cur)}</div>` : ''}
    <div class="pips" style="--n:${L}" aria-hidden="true">${pips}</div>
    ${TM() ? tmBox('main') : ''}
    ${cur.note || cur.prog ? `<div class="resume"><div><small>${tr('Progresso')}</small><p><b>${esc(cur.prog || '—')}</b></p></div><div><small>${tr('Onde ficaste')}</small><p>${esc(cur.note || '—')}</p></div></div>` : ''}
    ${
      s
        ? (sesEdit === s.id
            ? sesForm(s)
            : `<div class="done"><b>✓ ${tr('Jogado hoje')}</b><span>${s.min ? fmtMin(s.min) : ''}</span>${editBtn(s)}<button class="ghost small" data-a="undo" data-id="${esc(s.id)}">${tr('Anular')}</button></div>${tgo ? `<div class="acts">${tgo}</div>` : ''}`) +
          `
      ${over ? `<p>${tr('Amanhã passa para <b>{0}</b>.', esc(nx ? nx.name : cur.name))}</p>` : ''}${advBox(cur, nx, t)}${over ? jkExtBox(cur) : ''}`
        : `${done >= L - 1 ? jkExtBox(cur) : ''}<form id="f-main" data-id="${esc(cur.id)}" style="margin-top:16px">
      <div class="frow"><div><label for="m-min">${tr('Minutos')}</label><input id="m-min" type="number" min="0" inputmode="numeric" placeholder="90"></div>
      <div><label for="m-prog">${tr('Progresso')}</label><input id="m-prog" value="${esc(cur.prog || '')}" placeholder="${tr('Capítulo 3 · 40%')}"></div></div>
      <label for="m-note">${tr('Nota de retoma (onde ficaste, o que fazer a seguir)')}</label>
      <textarea id="m-note" placeholder="${tr('Ex.: parei antes do boss, ir ao ferreiro')}">${esc(cur.note || '')}</textarea>
      <div class="acts push"><button class="pri" type="submit">${tr('Joguei hoje')}</button>${tgo}</div></form>${extra}`
    }
    ${s ? extra : ''}`;
  }
  const sl = sesList()
    .filter(x => x.date === t && x.kind === 'secundario')
    .sort((a, b) => (a.at || 0) - (b.at || 0));
  const done2 = sl
    .map(ss => {
      const g = ST.games[ss.gameId];
      return sesEdit === ss.id
        ? `<p style="margin:12px 0 0"><b>${esc(g ? g.name : tr('Jogo removido'))}</b></p>` + sesForm(ss)
        : `<div class="done"><b>✓ ${esc(g ? g.name : tr('Jogo removido'))}</b><span>${ss.min ? fmtMin(ss.min) : ''}</span>${ss.note ? `<i class="dnote">“${esc(ss.note)}”</i>` : ''}${editBtn(ss)}<button class="ghost small" data-a="undo" data-id="${esc(ss.id)}">${tr('Anular')}</button></div>`;
    })
    .join('');
  const p2 = p.filter(g => !sl.some(x => x.gameId === g.id));
  let sec;
  if (p.length && !p2.length)
    sec =
      done2 +
      `<p class="mut" style="margin-top:12px">${tr('Já registaste todos os teus secundários hoje.')}</p>`;
  else if (!p.length)
    sec = `<p class="mut">${tr('Ainda não tens jogos secundários. Adiciona um na fila com o tipo “Secundário”.')}</p>`;
  else
    sec =
      done2 +
      (sl.length ? `<p class="kick2 sep"><span>${tr('Registar outro')}</span></p>` : '') +
      `<form id="f-sec"><label for="s-g">${tr('Jogo')}</label><select id="s-g">${p2.map(g => `<option value="${esc(g.id)}"${g.id === ST.cfg.secId ? ' selected' : ''}>${esc(g.name)}${platOf(g.plat) ? ' · ' + esc(platName(g.plat)) : ''}</option>`).join('')}</select>
    <div class="frow" style="margin-top:12px;grid-template-columns:minmax(0,1fr)"><div><label for="s-min">${tr('Minutos')}</label><input id="s-min" type="number" min="0" inputmode="numeric" placeholder="45"></div></div>
    <label for="s-note">${tr('Nota (opcional)')}</label><input id="s-note" placeholder="${tr('Ex.: base nova no deserto')}">
    <div class="acts push"><button type="submit" class="pri">${tr('Joguei hoje')}</button>${TM() ? '' : `<button type="button" class="ghost" data-a="tstart" data-id="sec">▶ ${tr('Começar a jogar')}</button>`}</div></form>`;
  const nb = nextBlocks();
  const hdl = cap(new Date().toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' }));
  const nm = (ST.cfg.userName || '').trim(),
    gt = nm ? tr(greet() + ', {0}', esc(nm)) : tr(greet());
  const dl0 = new Date().toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' });
  const tmr = TM(),
    tg = tmr && ST.games[tmr.gid];
  const st =
    tg && !tmr.pausedAt
      ? tr(
          'A jogar <b>{0}</b> desde as {1}',
          esc(tg.name),
          new Date(tmr.first || tmr.start).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' })
        )
      : !cur
        ? ''
        : ST.sessions[t + '_' + cur.id] && !ST.sessions[t + '_' + cur.id].adv
          ? tr('<b>{0}</b>: dia {1} de {2} feito', esc(cur.name), Math.min(blockDays(cur), cur.len), cur.len)
          : tr('Ainda não jogaste hoje · <b>{0}</b> espera por ti', esc(cur.name));
  const jc = k =>
    `<a class="jchip ${k}" href="#estatisticas" title="${tr('Jokers')}">${JK} ${tr(jokers() === 1 ? '{0} joker' : '{0} jokers', jokers())}</a>`;
  const out = `<section class="band"><div class="wrap"><div class="shead greet"><div><span class="sub">${tr('Hoje')} · ${dl0}</span><div class="gline"><h1>${gt}</h1>${jc('jm')}</div></div><span class="mut st">${st ? `<span>${st}</span>` : ''}${jc('jd')}</span></div>${pcHoje()}<div class="hgrid"><div class="mainp">${main}</div>
  <aside class="card"><h3>${tr('Jogo secundário')}</h3><p class="mut" style="margin-top:0">${tr('Só conta para as estatísticas, não para os blocos.')}</p>${tmBox('side')}${sec}</aside></div>${avHoje()}</div></section>
  ${nbHtml(nb)}`;
  const rail = newsRail();
  return rail ? `<div class="nlay"><div class="nmain">${out}</div>${rail}</div>` : out;
}

function sesForm(x) {
  const pr = x.kind === 'principal';
  return `<form class="sform" id="f-sedit" data-id="${esc(x.id)}">
    <div class="frow"${pr ? '' : ' style="grid-template-columns:minmax(0,1fr)"'}><div><label for="x-min">${tr('Minutos')}</label><input id="x-min" type="number" min="0" inputmode="numeric" value="${+x.min || ''}"></div>
    ${pr ? `<div><label for="x-prog">${tr('Progresso')}</label><input id="x-prog" value="${esc(x.prog || '')}" placeholder="${tr('Capítulo 3 · 40%')}"></div>` : ''}</div>
    <label for="x-note">${tr(pr ? 'Nota de retoma' : 'Nota (opcional)')}</label>${pr ? `<textarea id="x-note">${esc(x.note || '')}</textarea>` : `<input id="x-note" value="${esc(x.note || '')}">`}
    <div class="acts"><button class="pri" type="submit">${tr('Guardar')}</button><button type="button" class="ghost" data-a="sedit" data-id="">${tr('Cancelar')}</button></div>
  </form>`;
}

/* Próximos blocos: só os jogos que vêm a seguir, com a data prevista de início */
function nbHtml(nb) {
  if (!nb.length) return '';
  const fc = forecast(400),
    t = T(),
    start = id =>
      Object.keys(fc)
        .sort()
        .find(d => d > t && fc[d].id === id);
  const rest = nb.slice(1);
  const cards = rest
    .map((g, i) => {
      const d0 = start(g.id),
        ap = advPending(g);
      return `<div class="step"><span>${tr(i === 0 ? 'A seguir · {0} dias' : 'Depois · {0} dias', g.len)}${ap ? ' · ' + tr('{0} de {1} já feito', ap, g.len) : ''}</span><b>${esc(g.name)}</b>${platChip(g)}${d0 ? `<p class="when">${tr('Começa <b>{0}</b>', esc(fmtD(d0)))} <span>${tr('se jogares todos os dias')}</span></p>` : ''}<div class="pips" style="--n:${g.len}" aria-hidden="true">${Array.from({ length: g.len }, (_, k) => `<i class="${k < ap ? 'on' : ''}"></i>`).join('')}</div></div>`;
    })
    .join('');
  const hint =
    nb.length <= 2
      ? `<a class="step more" href="#fila"><b>${tr(nb.length === 1 ? 'Só tens 1 jogo no ciclo' : 'Só tens {0} jogos no ciclo', nb.length)}</b><span>${tr('Junta mais na Fila ou na lista Quero jogar.')}</span></a>`
      : '';
  return `<section class="band"><div class="wrap"><h2 style="font-size:34px">${tr('Próximos blocos')}</h2><p class="mut" style="margin:4px 0 0">${tr('Os dias só avançam quando jogas o principal. Cada jogo volta ao ciclo até o terminares.')}</p>
  <div class="steps">${cards}${hint}</div></div></section>`;
}
