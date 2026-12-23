/* Gaming Tool · Ecrã Fila: plataformas, edição de jogos, ciclo principal e secundários. */
const editBtn = x =>
  `<button class="ghost small" data-a="sedit" data-id="${esc(x.id)}">${tr('Editar registo')}</button>`;
const ICO = {
  mon: '<path d="M3 4h18v12H3z"/><path d="M8 20h8M12 16v4"/>',
  pad: '<path d="M7 8h10a4 4 0 0 1 4 4l.5 4a2.5 2.5 0 0 1-4.5 1.5L15.5 16h-7L7 17.5A2.5 2.5 0 0 1 2.5 16L3 12a4 4 0 0 1 4-4z"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r=".6"/><circle cx="17.5" cy="13.5" r=".6"/>',
  hand: '<rect x="2" y="6" width="20" height="12" rx="3"/><rect x="7" y="8.5" width="10" height="7" rx="1"/><path d="M4.5 11v2"/><circle cx="19.5" cy="12" r=".6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  dots: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>'
};
const PLAT = [
  ['pc', 'PC', 'mon'],
  ['ps5', 'PS5', 'pad'],
  ['ps4', 'PS4', 'pad'],
  ['xsx', 'Xbox Series', 'pad'],
  ['xone', 'Xbox One', 'pad'],
  ['switch', 'Switch', 'hand'],
  ['deck', 'Steam Deck', 'hand'],
  ['mobile', 'Telemóvel', 'phone'],
  ['other', 'Outra', 'dots']
];
const platOf = k => PLAT.find(x => x[0] === k);
const platName = k => {
  const x = platOf(k);
  return x ? tr(x[1]) : '';
};
const platIcon = (k, sz = 16) => {
  const x = platOf(k);
  return x
    ? `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICO[x[2]]}</svg>`
    : '';
};
const platChip = g =>
  g && platOf(g.plat) ? `<span class="plat">${platIcon(g.plat)}${esc(platName(g.plat))}</span>` : '';
const platOpts = sel =>
  PLAT.map(([k]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(platName(k))}</option>`).join(
    ''
  );
const STN = { ativo: 'Ativo', pausa: 'Em pausa', terminado: 'Terminado', abandonado: 'Abandonado' };
const stn = k => tr(STN[k]);
function editForm(g, cur) {
  return `<form class="edit${g.role !== 'principal' ? ' nolen' : ''}" id="f-edit" data-id="${esc(g.id)}">
    <div class="full"><label for="e-name">${tr('Nome')}</label><input id="e-name" value="${esc(g.name)}" required></div>
    <div><label for="e-role">${tr('Tipo')}</label><select id="e-role"><option value="principal"${g.role === 'principal' ? ' selected' : ''}>${tr('Principal (ciclo)')}</option><option value="secundario"${g.role === 'secundario' ? ' selected' : ''}>${tr('Secundário')}</option><option value="avulso"${g.role === 'avulso' ? ' selected' : ''}>${tr('Avulso')}</option></select></div>
    <div><label for="e-plat">${tr('Plataforma')}</label><select id="e-plat">${platOf(g.plat) ? '' : `<option value="" selected>—</option>`}${platOpts(g.plat)}</select></div>
    <div class="len"><label for="e-len">${tr('Dias por bloco')}</label><input id="e-len" type="number" min="1" max="30" value="${g.len}"></div>
    <div><label for="e-st">${tr('Estado')}</label><select id="e-st">${Object.keys(STN)
      .map(k => `<option value="${k}"${g.status === k ? ' selected' : ''}>${stn(k)}</option>`)
      .join('')}</select></div>
    <div class="full"><label for="e-prog">${tr('Progresso')}</label><input id="e-prog" value="${esc(g.prog || '')}"></div>
    <div class="full"><label for="e-note">${tr('Nota de retoma')}</label><textarea id="e-note">${esc(g.note || '')}</textarea></div>
    <div class="full">${pcExeField(g)}</div>
    <div class="full acts" style="margin-top:0"><button class="pri" type="submit">${tr('Guardar')}</button>
    ${g.role === 'principal' && g.status === 'ativo' && !(cur && cur.id === g.id) ? `<button type="button" data-a="now" data-id="${esc(g.id)}">${tr('Jogar este agora')}</button>` : ''}
    <button type="button" class="danger" data-a="del" data-id="${esc(g.id)}">${confirmDel === g.id ? tr('Confirmar: apagar jogo e registos') : tr('Apagar')}</button></div>
  </form>`;
}
let fAddOpen = false,
  finAll = false;
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && fAddOpen) {
    fAddOpen = false;
    render(true);
  }
});
/* datas previstas (se jogares todos os dias): fim do bloco atual e início dos seguintes */
function cycWhen(g, now, fc) {
  const t = T(),
    ds = Object.keys(fc).sort();
  if (now) {
    let end = '';
    for (const d of ds) {
      if (fc[d].id !== g.id) break;
      end = d;
    }
    return end ? tr('Termina <b>{0}</b> se jogares todos os dias', esc(fmtD(end))) : '';
  }
  const st = ds.find(d => d > t && fc[d].id === g.id);
  return st ? tr('Começa <b>{0}</b>', esc(fmtD(st))) : '';
}
function cycRow(g, i, cur, fc) {
  const now = cur && cur.id === g.id,
    ed = editing === g.id,
    d = now ? blockDays(g) : 0;
  const pips = now
    ? `<div class="pips" style="--n:${blen(g)}" aria-hidden="true">${Array.from({ length: blen(g) }, (_, k) => `<i class="${k < d ? 'on' : ''}"></i>`).join('')}</div>`
    : '';
  return `<div class="crow${now ? ' now' : ''}"><span class="num">${i + 1}</span>
  <div><span class="lbl">${now ? tr('Agora · dia {0} de {1}', dayNow(g), blen(g)) : tr(i === 1 ? 'A seguir · {0} dias' : 'Depois · {0} dias', g.len) + (g.prog ? ' · ' + esc(g.prog) : '')}</span><b>${esc(g.name)}</b>${platChip(g)}${now ? pips : ''}${fc && cycWhen(g, now, fc) ? `<span class="when">${cycWhen(g, now, fc)}</span>` : ''}</div>
  <div class="bt">${now ? '' : `<button class="small" data-a="up" data-id="${esc(g.id)}" aria-label="${tr('Subir')}">↑</button><button class="small" data-a="down" data-id="${esc(g.id)}" aria-label="${tr('Descer')}">↓</button>`}<button class="small" data-a="edit" data-id="${esc(g.id)}">${ed ? tr('Fechar') : tr('Editar')}</button></div>
  ${ed ? editForm(g, cur) : ''}</div>`;
}
function gCard(g, cur) {
  const ed = editing === g.id;
  return `<div class="gcard${ed ? ' open' : ''}" style="--c:${col(g)}"><div><b>${esc(g.name)}</b>${platChip(g)}<span class="mut" style="font-size:14px;display:block">${g.role === 'principal' ? tr('{0} dias por bloco', g.len) : secLine(g)}${g.status !== 'ativo' ? ' · ' + stn(g.status) : ''}${g.prog ? ' · ' + esc(g.prog) : ''}</span></div>
  <button class="small ghost" data-a="edit" data-id="${esc(g.id)}">${ed ? tr('Fechar') : tr('Editar')}</button>${ed ? editForm(g, cur) : ''}</div>`;
}

function secLine(g) {
  const s = gStats(g.id);
  if (!s.last) return tr('Ainda não jogado');
  const n = Math.round((pd(T()) - pd(s.last)) / 864e5);
  const w = n <= 0 ? tr('Jogado hoje') : n === 1 ? tr('Jogado ontem') : tr('Jogado há {0} dias', n);
  return w + (s.m ? ' · ' + tr('{0} no total', kMin(s.m)) : '');
}
function finSec(te, cur) {
  if (!te.length) return '';
  const all = te.slice().sort((a, b) => (b.done || '').localeCompare(a.done || '')),
    shown = finAll ? all : all.slice(0, 3);
  const rows = shown
    .map(g => {
      const s = gStats(g.id),
        ed = editing === g.id;
      const meta = [
        g.done ? tr('Terminado a <b>{0}</b>', esc(dShort(g.done))) : tr('Terminado'),
        g.how === '100' ? '100%' : g.how ? tr('História') : '',
        s.m ? tr('{0} jogadas', kMin(s.m)) : ''
      ]
        .filter(Boolean)
        .join(' · ');
      return `<div class="fin${ed ? ' open' : ''}" style="--c:${col(g)}"><i></i><div class="fi"><b>${esc(g.name)}</b><div class="fm">${platChip(g)}<span>${meta}</span></div></div><div class="fr">${g.rating ? `<em>${g.rating}<small>/10</small></em>` : ''}<button class="small ghost" data-a="edit" data-id="${esc(g.id)}">${ed ? tr('Fechar') : tr('Editar')}</button></div>${ed ? editForm(g, cur) : ''}</div>`;
    })
    .join('');
  return `<div class="sec-h"><h2>${tr('Terminados')} <span class="cnt">${te.length}</span></h2><a class="shlink" href="#sessoes">${tr('Ver a prateleira nas Sessões →')}</a></div><div class="fins">${rows}</div>${all.length > 3 ? `<button type="button" class="lnk2" data-a="finall">${finAll ? tr('Mostrar só os 3 mais recentes') : tr('Ver todos ({0})', all.length)}</button>` : ''}`;
}

function vFila() {
  const cur = curGame(),
    q = queue();
  const qs = cur ? [cur, ...q.filter(g => g.id !== cur.id)] : q;
  const by = s =>
    games()
      .filter(g => g.status === s)
      .sort((a, b) => a.name.localeCompare(b.name));
  const p = pool(),
    pa = by('pausa'),
    te = by('terminado'),
    ab = by('abandonado');
  const group = (t, arr, hint, cls) =>
    arr.length
      ? `<div class="sec-h"><h2>${t}</h2>${hint ? `<span class="mut">${hint}</span>` : ''}</div><div class="cards${cls ? ' ' + cls : ''}">${arr.map(g => gCard(g, cur)).join('')}</div>`
      : '';
  const fc = forecast(400);
  const loop =
    qs.length > 1
      ? `<div class="loop"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#ff4d44" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg><span>${tr('Depois de {0}, volta a {1}. Cada jogo fica no ciclo até o terminares.', esc(qs[qs.length - 1].name), esc(qs[0].name))}</span></div>`
      : '';
  return `<section class="band"><div class="wrap">
  <div class="fhead"><h1>${tr('Fila de jogos')}</h1>${fAddOpen ? '' : `<button type="button" class="pri" data-a="addopen">+ <span class="lg">${tr('Adicionar jogo')}</span><span class="sm">${tr('Adicionar')}</span></button>`}</div>
  ${
    fAddOpen
      ? `<section class="addp"><div class="sec-h" style="margin:0 0 4px"><h2>${tr('Adicionar jogo')}</h2><span class="mut">${tr('Esc fecha')}</span></div><form class="add" id="f-add">
    <div class="nm"><label for="a-name">${tr('Nome')}</label><input id="a-name" placeholder="${tr('Nome do jogo')}" required></div>
    <div><label for="a-role">${tr('Tipo')}</label><select id="a-role"><option value="principal">${tr('Principal (ciclo)')}</option><option value="secundario">${tr('Secundário')}</option></select></div>
    <div><label for="a-plat">${tr('Plataforma')}</label><select id="a-plat">${platOpts(ST.cfg.defPlat || 'pc')}</select></div>
    <div class="len"><label for="a-len">${tr('Dias por bloco')}</label><input id="a-len" type="number" min="1" max="30" value="${ST.cfg.defLen || 4}"></div>
    <div class="aacts"><button class="pri" type="submit">${tr('Adicionar à fila')}</button><button type="button" data-a="addopen">${tr('Cancelar')}</button></div>
  </form></section>`
      : ''
  }
  <div class="cyc"><div class="sec-h"><h2>${tr('Ciclo principal')} <span class="cnt${qs.length >= MAXMAIN ? ' full' : ''}">${qs.length}/${MAXMAIN}</span></h2><span class="mut">${tr('Ordena com as setas. O primeiro é o que estás a jogar.')}</span></div>
  ${qs.length ? qs.map((g, i) => cycRow(g, i, cur, fc)).join('') : `<p class="mut" style="margin:0">${tr('Sem jogos principais ativos. Adiciona um acima com o tipo “Principal”.')}</p>`}
  ${loop}</div>
  ${group(tr('Secundários') + ` <span class="cnt${p.length >= MAXSEC ? ' full' : ''}">${p.length}/${MAXSEC}</span>`, p, tr('Só contam para as estatísticas. Máximo {0} ativos.', MAXSEC), 'secl')}
  ${avFila(cur)}
  ${group(tr('Em pausa'), pa, tr('Fora do ciclo até voltares a pôr como ativo.'))}
  ${finSec(te, cur)}
  ${group(tr('Abandonados'), ab)}
  ${wishSec()}
  </div></section>`;
}

/* dia do bloco de cada sessão principal: conta as sessões seguidas do mesmo jogo */
