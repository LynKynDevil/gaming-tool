/* Gaming Tool · Jogo avulso: jogos fora do ciclo e dos secundários.
   As sessões contam para as estatísticas (horas, dias, calendário, sessões), não para os blocos,
   e os avulsos não ocupam vagas (nem nos 5 principais, nem nos 5 secundários). */
let avOpen = false,
  avFilaOpen = false;
const pcAvName = {};
document.addEventListener('input', e => {
  const t = e.target;
  if (t.classList && t.classList.contains('pcavn')) pcAvName[t.dataset.id] = t.value;
});
const avulsos = () =>
  games()
    .filter(g => g.role === 'avulso' && g.status === 'ativo')
    .sort(
      (a, b) =>
        (gStats(b.id).last || '').localeCompare(gStats(a.id).last || '') || a.name.localeCompare(b.name)
    );
const avFind = name => {
  const n = (name || '').trim().toLowerCase();
  return n ? games().find(g => g.name.trim().toLowerCase() === n) : null;
};
/* nome a partir do executável: "Cyberpunk2077.exe" → "Cyberpunk2077", "hades-win64-shipping.exe" → "Hades" */
function avNameFromExe(exe) {
  let n = (exe || '').replace(/\.exe$/i, '');
  n = n.replace(/[-_ ]?(win64|win32|x64|x86|shipping|launcher|dx11|dx12|game|client)\b/gi, '');
  n = n.replace(/[-_.]+/g, ' ').trim();
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : exe;
}
/* devolve o jogo onde registar um avulso com este nome; cria-o se não existir */
function avEnsure(name, plat) {
  name = (name || '').trim();
  if (!name) {
    toast(tr('Escreve o nome do jogo.'));
    return null;
  }
  const g = avFind(name);
  if (g) {
    if (g.status === 'ativo' && (g.role === 'principal' || g.role === 'secundario')) {
      toast(
        tr(
          g.role === 'principal'
            ? '{0} está no ciclo principal: regista no cartão do principal ou em “Também joguei”.'
            : '{0} é um jogo secundário: regista no cartão do secundário.',
          g.name
        )
      );
      return null;
    }
    /* um terminado continua na prateleira: voltar a jogá-lo não o tira de lá */
    if (g.role === 'avulso' && g.status !== 'ativo' && g.status !== 'terminado') saveGame({ ...g, status: 'ativo' });
    return ST.games[g.id];
  }
  const id = uid(),
    all = games();
  saveGame({
    id,
    kind: 'game',
    name,
    role: 'avulso',
    len: ST.cfg.defLen || 4,
    status: 'ativo',
    order: (all.length ? Math.max(...all.map(x => x.order || 0)) : 0) + 1,
    color: all.length % PAL.length,
    note: '',
    prog: '',
    plat: plat || ST.cfg.defPlat || 'pc',
    created: T()
  });
  return ST.games[id];
}
function avLog(g, min, note, day) {
  day = day || T();
  const id = day + '_' + g.id,
    s = ST.sessions[id];
  saveSes({
    id,
    date: day,
    gameId: g.id,
    kind: 'avulso',
    min: (s ? +s.min || 0 : 0) + (+min || 0),
    note: [s && s.note, (note || '').trim()].filter(Boolean).join(' · '),
    at: s ? s.at : Date.now()
  });
  return !!s;
}

/* botão "Terminei o jogo": abre a ficha de fim de jogo, como nos principais.
   Não aparece com o cronómetro desse jogo a contar, para não se perder o tempo por registar. */
const avFinBtn = g =>
  g && g.role === 'avulso' && g.status === 'ativo' && !(TM() && TM().gid === g.id)
    ? `<button type="button" class="ghost small" data-a="finish" data-id="${esc(g.id)}">${tr('Terminei o jogo')}</button>`
    : '';

/* ---------- Hoje ---------- */
function avHoje() {
  const t = T(),
    tmr = TM(),
    tg = tmr && ST.games[tmr.gid],
    pre = tmPre && ST.games[tmPre.gid];
  const sl = sesList()
    .filter(x => x.date === t && x.kind === 'avulso')
    .sort((a, b) => (a.at || 0) - (b.at || 0));
  /* tempo do cronómetro por registar: mantém o cartão aberto até a pessoa registar ou fechar */
  if (pre && pre.role === 'avulso') avOpen = true;
  const open =
    avOpen ||
    sl.length ||
    (tg && tg.role === 'avulso') ||
    (sesEdit && sl.some(x => x.id === sesEdit));
  if (!open)
    return `<section class="avban"><div><b>${tr('Jogaste outra coisa?')}</b><span class="mut">${tr('Um jogo fora do ciclo e dos secundários. Conta para as estatísticas, não para os blocos.')}</span></div><button type="button" class="ghost" data-a="avopen">+ ${tr('Registar jogo avulso')}</button></section>`;
  const done = sl
    .map(ss => {
      const g = ST.games[ss.gameId];
      return sesEdit === ss.id
        ? `<p style="margin:12px 0 0"><b>${esc(g ? g.name : tr('Jogo removido'))}</b></p>` + sesForm(ss)
        : `<div class="done"><b>✓ ${esc(g ? g.name : tr('Jogo removido'))}</b><span>${ss.min ? fmtMin(ss.min) : ''}</span>${ss.note ? `<i class="dnote">“${esc(ss.note)}”</i>` : ''}<div class="avd">${editBtn(ss)}${avFinBtn(g)}<button class="ghost small" data-a="undo" data-id="${esc(ss.id)}">${tr('Anular')}</button></div></div>`;
    })
    .join('');
  /* sugestões: avulsos, Quero jogar e terminados (sem repetir nomes) */
  const seen = new Set(),
    sug = [];
  const add = (n, lbl) => {
    const k = (n || '').trim().toLowerCase();
    if (k && !seen.has(k)) {
      seen.add(k);
      sug.push([n, lbl]);
    }
  };
  avulsos().forEach(g => add(g.name, tr('avulso')));
  wish().forEach(x => add(x.name, tr('Quero jogar')));
  games()
    .filter(
      g =>
        g.status === 'terminado' || g.status === 'abandonado' || (g.role === 'avulso' && g.status !== 'ativo')
    )
    .forEach(g => add(g.name, stn(g.status)));
  const timing = tg && tg.role === 'avulso';
  return `<section class="card avp"><div class="sec-h" style="margin:0"><div><h2>${tr('Jogo avulso')}</h2><span class="mut">${tr('Conta para as estatísticas, não para os blocos. Não ocupa vagas.')}</span></div>${sl.length || timing ? '' : `<button type="button" class="ghost small" data-a="avopen">${tr('Fechar')}</button>`}</div>
  ${tmBox('av')}${done}
  ${sl.length ? `<p class="kick2 sep"><span>${tr('Registar outro')}</span></p>` : ''}
  <form id="f-av"><div class="avrow">
    <div><label for="av-name">${tr('Jogo')}</label><input id="av-name" list="av-list" autocomplete="off" placeholder="${tr('Nome do jogo')}"><datalist id="av-list">${sug.map(([n, l]) => `<option value="${esc(n)}">${esc(l)}</option>`).join('')}</datalist></div>
    <div><label for="av-plat">${tr('Plataforma')}</label><select id="av-plat">${platOpts(ST.cfg.defPlat || 'pc')}</select></div>
    <div><label for="av-min">${tr('Minutos')}</label><input id="av-min" type="number" min="0" inputmode="numeric" placeholder="45"></div>
    <div><label for="av-note">${tr('Nota (opcional)')}</label><input id="av-note" placeholder="${tr('Ex.: só experimentar')}"></div>
  </div>
  <div class="acts"><button type="submit" class="pri">${tr('Joguei hoje')}</button>${tmr ? '' : `<button type="button" class="ghost" data-a="tstartav">▶ ${tr('Começar a jogar')}</button>`}</div></form></section>`;
}

/* ---------- Fila ---------- */
function avFila(cur) {
  const l = avulsos();
  if (!l.length) return '';
  const rows = l
    .map(g => {
      const ed = editing === g.id;
      return `<div class="avg${ed ? ' open' : ''}" style="--c:${col(g)}"><div><b>${esc(g.name)}</b>${platChip(g)}<span class="mut">${secLine(g)}</span></div><div class="avb">${avFinBtn(g)}<button type="button" class="ghost small" data-a="avrole" data-id="${esc(g.id)}|secundario">${tr('Passar a secundário')}</button><button type="button" class="ghost small" data-a="avrole" data-id="${esc(g.id)}|principal">${tr('Passar a principal')}</button><button type="button" class="ghost small" data-a="avwish" data-id="${esc(g.id)}">${tr('Pôr em Quero jogar')}</button><button type="button" class="ghost small" data-a="edit" data-id="${esc(g.id)}">${ed ? tr('Fechar') : tr('Editar')}</button></div>${ed ? editForm(g, cur) : ''}</div>`;
    })
    .join('');
  return `<section class="card avfila"><button type="button" class="avh" data-a="avfila" aria-expanded="${avFilaOpen}"><h2>${avFilaOpen ? '▾' : '▸'} ${tr('Avulsos')} <span class="cnt">${l.length}</span></h2><span class="mut">${tr('Jogos fora do ciclo e dos secundários. Não ocupam vagas.')}</span></button>${avFilaOpen ? rows : ''}</section>`;
}
