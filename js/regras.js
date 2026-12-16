/* Gaming Tool · Regras: fila, blocos, adiantar, jokers, rotação e previsão. */
/* ---------- regras ---------- */
const games = () => Object.values(ST.games);
const queue = () =>
  games()
    .filter(g => g.role === 'principal' && g.status === 'ativo')
    .sort((a, b) => a.order - b.order);
const pool = () =>
  games()
    .filter(g => g.role === 'secundario' && g.status === 'ativo')
    .sort((a, b) => a.order - b.order);
const PRESET = {
  principal: ['Call of Duty - Modern Warfare 4', 'Atomic Heart', 'Bioshock'],
  secundario: ['Dune Awakening', 'Fortnite', 'League of Legends']
};
const findName = n => games().find(g => g.name.trim().toLowerCase() === n.toLowerCase());
function idleBar() {
  if (ST.cfg.alert === false) return '';
  const ss = sesList().filter(x => x.at);
  if (!ss.length) return '';
  const last = ss.reduce((a, b) => (b.at > a.at ? b : a)),
    h = Math.floor((Date.now() - last.at) / 3.6e6);
  if (h < 24) return '';
  const g = ST.games[last.gameId],
    when = h >= 48 ? tr('{0} dias', Math.floor(h / 24)) : tr('{0} horas', h);
  return `<section class="band idle"><div class="wrap"><b>${tr('Já passaram {0} sem jogar.', when)}</b> <span>${tr('Último registo: {0}, {1}.', esc(g ? g.name : tr('jogo removido')), fmtD(last.date))}</span>${view() !== 'hoje' ? ' <a href="#hoje">' + tr('Ir para Hoje') + '</a>' : ''}</div></section>`;
}
const presetMissing = () => [...PRESET.principal, ...PRESET.secundario].some(n => !findName(n));
const presetBar = () =>
  presetMissing()
    ? `<section class="band" style="background:var(--soft);padding-block:16px"><div class="wrap" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between"><span><b>A tua lista:</b> ${PRESET.principal.map(esc).join(', ')} como principais; ${PRESET.secundario.map(esc).join(', ')} como secundários.</span><button class="pri" data-a="preset">Adicionar por esta ordem</button></div></section>`
    : '';
const sesList = () => Object.values(ST.sessions);
const curGame = () => {
  const g = ST.games[ST.cfg.currentId];
  return g && g.role === 'principal' && g.status === 'ativo' ? g : null;
};
function dayNow(g) {
  const d = blockDays(g),
    s = ST.sessions[T() + '_' + g.id];
  return Math.min(d + (s ? 0 : 1), blen(g));
}
function blockDays(g) {
  if (!g) return 0;
  const bs = ST.cfg.blockStart || '0000';
  return (
    sesList().filter(s => s.gameId === g.id && s.kind === 'principal' && !s.adv && s.date >= bs).length +
    (g.id === ST.cfg.currentId ? ST.cfg.carry || 0 : 0)
  );
}
/* adiantamentos: dias jogados do próximo jogo durante o bloco atual (contam para o bloco seguinte dele e valem um joker) */
const advMax = () => ST.cfg.advMax ?? 1;
const advPending = g => (g ? sesList().filter(x => x.adv && !x.advUsed && x.gameId === g.id).length : 0);
const advThisBlock = () => {
  const bs = ST.cfg.blockStart || '0000';
  return sesList().filter(x => x.adv && x.date >= bs && x.from === ST.cfg.currentId).length;
};
/* ---------- jokers: +1 ao adiantar (sessões adv) e a cada 7 dias seguidos; −1 para salvar a sequência ou estender o bloco ---------- */
const JK = '🃏';
const jkLog = () => (Array.isArray(ST.cfg.jkLog) ? ST.cfg.jkLog : []);
const jkSaved = () =>
  new Set(
    jkLog()
      .filter(x => x.why === 'save')
      .map(x => x.day)
  );
const jokers = () =>
  Math.max(0, sesList().filter(x => x.adv).length + jkLog().reduce((a, x) => a + (+x.s || 0), 0));
const jkEarned = () => sesList().filter(x => x.adv).length + jkLog().filter(x => x.s > 0).length,
  jkSpent = () => jkLog().filter(x => x.s < 0).length;
const playDays = () => {
  const d = new Set(sesList().map(x => x.date));
  for (const k of jkSaved()) d.add(k);
  return d;
};
function streakAt(d, days) {
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addD(d, -1);
  }
  return n;
}
const extNow = () => (ST.cfg.currentId ? +ST.cfg.ext || 0 : 0);
const blen = g => (g ? g.len + (g.id === ST.cfg.currentId ? extNow() : 0) : 4);
/* dias extra de jokers usados num bloco: entradas 'ext' do jogo com início de bloco (bs) entre o bloco anterior e este */
function extBetween(gid, from, to) {
  return jkLog().filter(x => x.why === 'ext' && x.gid === gid && x.bs > from && x.bs <= to).length;
}
function jkCheck() {
  if (!ST.cfg.jkFrom) {
    saveCfg({ jkFrom: T() });
    return;
  }
  const t = T(),
    days = playDays(),
    d0 = days.has(t) ? t : addD(t, -1),
    L = streakAt(d0, days);
  if (L >= 7 && L % 7 === 0 && d0 >= ST.cfg.jkFrom && !jkLog().some(x => x.why === 'streak' && x.date === d0))
    saveCfg({ jkLog: [...jkLog(), { s: 1, why: 'streak', date: d0, n: L }] });
}
function jkSaveBand() {
  const t = T(),
    y = addD(t, -1),
    days = playDays();
  if (days.has(y) || !days.has(addD(y, -1)) || ST.cfg.jkNo === y) return '';
  const L = streakAt(addD(y, -1), days);
  if (L < 2) return '';
  if (jokers() < 1) return '';
  return `<section class="band" style="padding-bottom:0"><div class="wrap"><div class="jsave"><div><span class="k">${JK} ${tr('Salvar a sequência')}</span><h2>${tr('Ontem não jogaste. A tua sequência de {0} dias ia acabar.', L)}</h2><p>${tr('Gasta 1 joker e ontem conta como dia de jogo para os dias seguidos. Não conta para os blocos nem para as horas.')}</p></div>
  <div class="acts"><button type="button" class="pri" data-a="jksave" data-id="${y}">${tr('Usar 1 joker')}</button><button type="button" class="ghost" data-a="jkno" data-id="${y}">${tr('Deixar acabar')}</button></div></div></div></section>`;
}
function jkExtBox(cur) {
  if (!cur) return '';
  const used = jkLog().filter(x => x.why === 'ext' && x.gid === cur.id && x.bs === ST.cfg.blockStart).length;
  if (used >= 2 || jokers() < 1)
    return used
      ? `<p class="mut" style="margin:12px 0 0;font-size:15px;color:#a3a7ae">${JK} ${tr(used === 1 ? 'Bloco estendido em {0} dia com joker.' : 'Bloco estendido em {0} dias com jokers.', used)}</p>`
      : '';
  return `<div class="jext"><div><b>${tr('Estás a gostar? Fica mais um dia.')}</b><span>${tr('Estende este bloco de {0} para {1} dias. Máximo 2 dias extra por bloco.', blen(cur), blen(cur) + 1)}</span></div><button type="button" class="ghost" data-a="jkext" data-id="${esc(cur.id)}">${JK} ${tr('+1 dia · 1 joker')}</button></div>`;
}
function jkCard() {
  const adv = sesList()
    .filter(x => x.adv)
    .map(x => ({
      s: 1,
      date: x.date,
      txt: tr('Adiantaste {0}', ST.games[x.gameId] ? ST.games[x.gameId].name : tr('jogo removido'))
    }));
  const lg = jkLog().map(x => ({
    s: x.s,
    date: x.date,
    txt:
      x.why === 'streak'
        ? tr('{0} dias seguidos', x.n)
        : x.why === 'save'
          ? tr('Salvaste a sequência ({0})', dShort(x.day))
          : tr('Estendeste {0} para mais 1 dia', ST.games[x.gid] ? ST.games[x.gid].name : tr('jogo removido'))
  }));
  const all = [...adv, ...lg].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  return `<section class="card jkcard"><div class="jh"><h2>${tr('Jokers')}</h2><b>${JK} ${jokers()}</b></div><span class="mut" style="font-size:15px">${tr('{0} ganhos · {1} gastos', jkEarned(), jkSpent())}</span>
  ${all.length ? all.map(x => `<div class="jrow"><b class="${x.s > 0 ? 'p' : 'm'}">${x.s > 0 ? '+1' : '−1'}</b><span>${dShort(x.date)}</span><em>${esc(x.txt)}</em></div>`).join('') : `<p class="mut" style="margin:0">${tr('Ganhas jokers ao adiantar um dia de outro jogo da fila e a cada 7 dias seguidos de jogo.')}</p>`}</section>`;
}
function startBlock(id, t) {
  const g = ST.games[id];
  const pend = sesList().filter(x => x.adv && !x.advUsed && x.gameId === id);
  for (const x of pend) saveSes({ ...x, advUsed: true });
  saveCfg({ currentId: id, blockStart: t, carry: Math.min(pend.length, g ? g.len : 4), ext: 0 });
}

function rotate(force) {
  const q = queue(),
    t = T();
  if (!q.length) {
    if (ST.cfg.currentId) saveCfg({ currentId: null, blockStart: null });
    return;
  }
  const cur = curGame();
  if (!cur) {
    startBlock(q[0].id, t);
    return;
  }
  const done = blockDays(cur),
    today = !!ST.sessions[t + '_' + cur.id];
  if (force || (done >= blen(cur) && !today)) {
    if (q.length > 1) {
      const max = Math.max(...q.map(g => g.order));
      saveGame({ ...cur, order: max + 1 });
      const next = q.find(g => g.id !== cur.id);
      startBlock(next.id, t);
    } else if (done >= blen(cur)) {
      saveCfg({ blockStart: t, carry: 0, ext: 0 });
    }
  }
}
function canRule() {
  return mode === 'local' || mode === 'file' || mode === 'gh' || mode === 'fb';
}

/* previsão: data -> jogo principal, assumindo que jogas todos os dias */
function forecast(days) {
  const out = {},
    cur = curGame();
  if (!cur) return out;
  const t = T();
  let d = ST.sessions[t + '_' + cur.id] ? addD(t, 1) : t;
  let rem = Math.max(blen(cur) - blockDays(cur), 0),
    L = blen(cur);
  const others = queue().filter(g => g.id !== cur.id);
  const order = [cur, ...others],
    seen = new Set([cur.id]);
  let i = 0,
    guard = 0;
  while (guard++ < days) {
    if (rem <= 0) {
      i = (i + 1) % order.length;
      L = order[i].len;
      rem = L - (seen.has(order[i].id) ? 0 : advPending(order[i]));
      seen.add(order[i].id);
    }
    out[d] = { id: order[i].id, n: L - rem + 1, len: L };
    d = addD(d, 1);
    rem--;
  }
  return out;
}
function nextBlocks() {
  const cur = curGame();
  if (!cur) return [];
  return [cur, ...queue().filter(g => g.id !== cur.id)];
}
