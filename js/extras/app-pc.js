/* Gaming Tool · App do PC: ligar o PC à conta com um código, rever as sessões detetadas
   (nada entra sozinho) e o executável de cada jogo. Só funciona com a conta Gaming Tool. */
const PC_DL = 'https://github.com/lynkyndevil/gaming-tool/releases/latest/download/GamingToolPC.exe';
/* última versão da app: igual a "version" em pc/main.go */
const PC_VER = '1.0.3';
const verOld = v => {
  const a = String(v || '0').split('.'),
    b = PC_VER.split('.');
  for (let i = 0; i < 3; i++) if ((+a[i] || 0) !== (+b[i] || 0)) return (+a[i] || 0) < (+b[i] || 0);
  return false;
};
let pcDevs = [],
  pcInbox = [],
  pcOpen = false,
  pcErr = '',
  pcBusy = false,
  pcMore = false,
  pcAssoc = {},
  pcUnsub = [],
  pcPushT = null;
/* código vindo da app (o site abre com ?pc=123456#definicoes) */
let pcCode = (() => {
  try {
    const u = new URL(location.href),
      c = (u.searchParams.get('pc') || '').replace(/\D/g, '').slice(0, 6);
    if (c) {
      u.searchParams.delete('pc');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
    return c;
  } catch (e) {
    return '';
  }
})();

const pcOn = () => mode === 'fb' && !!fbUser && !!(FB && FB.devWatch);
function pcStart(uid) {
  pcStop();
  if (!FB || !FB.devWatch) return;
  pcUnsub = [
    FB.devWatch(uid, l => {
      pcDevs = l.sort((a, b) => (a.linked || 0) - (b.linked || 0));
      render();
    }),
    FB.inboxWatch(uid, l => {
      pcInbox = l;
      if (!l.length) pcOpen = false;
      render();
    })
  ];
}
function pcStop() {
  pcUnsub.forEach(f => {
    try {
      f();
    } catch (e) {}
  });
  pcUnsub = [];
  pcDevs = [];
  pcInbox = [];
  pcOpen = false;
}

/* o que a app precisa de saber: executáveis dos jogos, programas ignorados, mínimo e tempo parado */
function pcSettings() {
  return {
    who: ST.cfg.userName || '',
    exes: games()
      .filter(g => g.exe)
      .map(g => g.exe.toLowerCase() + '|' + g.name),
    ign: ST.cfg.pcIgn || [],
    min: ST.cfg.pcMin || 5,
    idle: ST.cfg.pcIdle !== false
  };
}
function pcPush() {
  if (!pcOn() || !pcDevs.length) return;
  clearTimeout(pcPushT);
  pcPushT = setTimeout(() => {
    const d = pcSettings();
    pcDevs.forEach(x => FB.devSet(fbUser.uid, x.id, d, true).catch(() => {}));
  }, 400);
}
async function pcLink(code) {
  code = (code || '').replace(/\D/g, '');
  pcErr = '';
  if (code.length !== 6) {
    pcErr = tr('O código tem 6 algarismos.');
    return render(true);
  }
  pcBusy = true;
  render(true);
  try {
    const p = await FB.pairGet(code);
    if (!p || p.uid) throw new Error(tr('Código não encontrado ou já usado. Vê o código na app do PC.'));
    const age = Date.now() - (p.created && p.created.toMillis ? p.created.toMillis() : 0);
    if (age > 10 * 60 * 1000) throw new Error(tr('O código expirou. A app mostra um novo daqui a pouco.'));
    await FB.devNew(fbUser.uid, p.app, { name: p.name || 'PC', ...pcSettings() });
    await FB.pairClaim(code, fbUser.uid);
    pcCode = '';
    toast(tr('PC ligado: {0}', p.name || 'PC'));
  } catch (e) {
    pcErr = (e && e.message) || String(e);
    if (/permission/i.test(pcErr))
      pcErr = tr(
        'Não consegui ligar. Confirma o código ou atualiza as regras do Firebase (ver Ajuda › App do PC).'
      );
  }
  pcBusy = false;
  render(true);
}

/* ---------- Hoje: faixa e lista para rever ---------- */
const pcGame = exe => games().find(g => g.exe && g.exe.toLowerCase() === (exe || '').toLowerCase());
function pcDay(d) {
  const t = T();
  if (d === t) return tr('Hoje, {0}', fmtD(d));
  if (d === addD(t, -1)) return tr('Ontem, {0}', fmtD(d));
  return fmtD(d);
}
function pcAdvOk(g, t) {
  const cur = curGame();
  return (
    cur &&
    g.id !== cur.id &&
    queue().some(x => x.id === g.id) &&
    !ST.sessions[t + '_' + g.id] &&
    advMax() &&
    advThisBlock() < advMax() &&
    advPending(g) < g.len - 1
  );
}
function pcItem(x) {
  const t = T(),
    g = pcGame(x.exe),
    m = +x.active || 0,
    mm = fmtMin(m),
    id = esc(x.id),
    B = (a, label, cls = '') =>
      `<button type="button" class="${cls || 'ghost'} small" data-a="${a}" data-id="${id}">${label}</button>`,
    pill = (txt, c = '') => `<span class="pcp${c ? ' ' + c : ''}">${txt}</span>`;
  let state = '',
    acts = '',
    note = '';
  if (!g) {
    state = pill(tr('Não está na tua lista'));
    const opts = games()
      .filter(y => y.status !== 'terminado' && y.status !== 'abandonado')
      .sort((a, b) => a.name.localeCompare(b.name));
    acts = `<select class="pcsel" data-id="${id}" aria-label="${tr('Escolher jogo')}"><option value="">${tr('Escolher jogo…')}</option>${opts.map(y => `<option value="${esc(y.id)}"${pcAssoc[x.id] === y.id ? ' selected' : ''}>${esc(y.name)}</option>`).join('')}</select>${B('pcassoc', tr('Associar e rever'))}</div><div class="pca pcav"><input class="pcavn" data-id="${id}" value="${esc(pcAvName[x.id] ?? avNameFromExe(x.exe))}" aria-label="${tr('Nome do jogo avulso')}">${B('pcavulso', tr('Registar como avulso ({0})', mm), 'pri')}</div><div class="pca">${B('pcign', tr('Ignorar este programa sempre'))}${B('pcdel', tr('Ignorar'))}`;
    note = tr(
      'Associar grava o executável no jogo, para a próxima vez ser reconhecido. Avulso: um jogo fora do ciclo e dos secundários, conta só para as estatísticas.'
    );
  } else {
    const s = ST.sessions[x.day + '_' + g.id],
      cur = curGame(),
      fin = g.status === 'terminado' || g.status === 'abandonado';
    if (fin) {
      state = pill(tr('Jogo {0}', stn(g.status).toLowerCase()));
      acts = B('pcdel', tr('Ignorar'));
    } else if (s) {
      state = pill(tr('Já registado: {0}', fmtMin(+s.min || 0)));
      const was = +s.min || 0;
      acts =
        B('pcadd', tr('Somar: {0} + {1} = {2}', fmtMin(was), mm, fmtMin(was + m)), 'pri') +
        (was !== m ? B('pcswap', tr('Trocar {0} por {1}', fmtMin(was), mm)) : '') +
        B('pcdel', tr('Manter {0}', fmtMin(was)));
      note = tr('Somar se jogaste mais vezes nesse dia; trocar se o registo estava errado.');
    } else if (g.role === 'avulso') {
      state = pill(tr('Avulso · sem registo nesse dia'));
      acts =
        B(
          'pcmake',
          tr(x.day === t ? 'Criar registo de hoje com {1}' : 'Criar registo de {0} com {1}', fmtD(x.day), mm),
          'pri'
        ) + B('pcdel', tr('Ignorar'));
      note = tr('Conta para as estatísticas, não para os blocos.');
    } else if (x.day === t) {
      if (g.role === 'principal' && cur && cur.id === g.id) {
        state = pill(tr('Principal · ainda sem registo hoje'), 'r');
        acts = B('pcfill', tr('Pôr {0} no registo de hoje', mm), 'pri') + B('pcdel', tr('Ignorar'));
        note = tr(
          'Preenche os minutos no cartão do principal. Escreves o progresso e a nota e carregas em “Joguei hoje”.'
        );
      } else if (g.role === 'principal' && pcAdvOk(g, t)) {
        state = pill(tr('Principal da fila · não é o do bloco'));
        acts = B('pcadv', tr('Pôr {0} em “Também joguei” (adiantar)', mm), 'pri') + B('pcdel', tr('Ignorar'));
      } else if (g.role === 'secundario' && g.status === 'ativo') {
        state = pill(tr('Secundário'));
        acts = B('pcfill', tr('Pôr {0} no registo do secundário', mm), 'pri') + B('pcdel', tr('Ignorar'));
      } else {
        state = pill(g.role === 'principal' ? tr('Principal fora do bloco') : stn(g.status));
        acts = B('pcdel', tr('Ignorar'));
        note = tr('Este jogo não pode ser registado hoje a partir daqui.');
      }
    } else if (g.role === 'secundario') {
      state = pill(tr('Secundário · sem registo nesse dia'));
      acts =
        B('pcmake', tr('Criar registo de {0} com {1}', fmtD(x.day), mm), 'pri') + B('pcdel', tr('Ignorar'));
    } else if (cur && cur.id === g.id && x.day === addD(t, -1)) {
      state = pill(tr('Principal · ontem sem registo'), 'r');
      acts = B('pcmake', tr('Criar registo de ontem com {0}', mm), 'pri') + B('pcdel', tr('Ignorar'));
      note = tr('Conta como um dia jogado do bloco, como se o tivesses registado ontem.');
    } else {
      state = pill(tr('Principal · dia passado'));
      acts = B('pcdel', tr('Ignorar'));
      note = tr('Dias passados do principal só se registam no próprio dia ou no dia seguinte.');
    }
  }
  const nm = g ? g.name : tr('Programa desconhecido');
  return `<div class="pci" style="--c:${g ? col(g) : '#8a8e95'}"><i></i><div class="pcb"><div class="pch"><b>${esc(nm)}</b>${state}</div>
  <span class="pcw"><b>${pcDay(x.day)}</b> · ${esc(x.start || '')} – ${esc(x.end || '')}</span>
  <span class="pcm">${tr('Ativo')} <b>${mm}</b> · ${tr('parado {0} (não conta)', fmtMin(+x.idle || 0))} · <code>${esc(x.exe)}</code></span>${note ? `<span class="pcm">${note}</span>` : ''}
  <div class="pca">${acts}</div></div><strong>${mm}</strong></div>`;
}
function pcHoje() {
  if (!pcOn() || !pcInbox.length) return '';
  const l = pcInbox.slice().sort((a, b) => (b.day + b.start).localeCompare(a.day + a.start));
  const names = l
    .slice(0, 2)
    .map(x => {
      const g = pcGame(x.exe);
      return `${esc(g ? g.name : x.exe)} ${fmtMin(+x.active || 0)}${x.day === T() ? ' ' + tr('hoje') : ''}`;
    })
    .join(' · ');
  const banner = `<div class="pcban"><span><b>🖥 ${tr(l.length === 1 ? 'O PC detetou 1 sessão' : 'O PC detetou {0} sessões', l.length)}</b> <span>${names}${l.length > 2 ? ' · +' + (l.length - 2) : ''}</span></span><button type="button" class="pri" data-a="pcopen" aria-expanded="${pcOpen}">${pcOpen ? tr('Fechar') : tr('Rever')}</button></div>`;
  if (!pcOpen) return banner;
  const dev = pcDevs[0];
  return (
    banner +
    `<section class="card pcrev"><div class="sec-h" style="margin:0"><div><h2>${tr('Detetado no PC')} <span class="cnt full">${tr('{0} por rever', l.length)}</span></h2><span class="mut">${tr('Nada entra sozinho: escolhe o que fazer com cada sessão. As que ignorares não voltam a aparecer.')}</span></div>${dev ? `<span class="mut">${esc(dev.name || 'PC')}${dev.seen ? ' · ' + tr('ativo {0}', pcAgo(dev.seen)) : ''}</span>` : ''}</div>
  ${l.map(pcItem).join('')}
  <div class="pcf"><span class="mut">${tr('Sessões com menos de {0} minutos não aparecem (muda nas Definições).', ST.cfg.pcMin || 5)}</span><button type="button" class="ghost small" data-a="pcall">${tr('Ignorar todas')}</button></div></section>`
  );
}
function pcAgo(ms) {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return tr('agora');
  if (m < 60) return tr('há {0} min', m);
  if (m < 48 * 60) return tr('há {0} h', Math.round(m / 60));
  return tr('há {0} dias', Math.round(m / 1440));
}

/* ---------- Definições ---------- */
function pcCard() {
  const head = (st, cls) =>
    `<div class="sec-h" style="margin:0"><h2>${tr('App do PC')}</h2><span class="pcp${cls ? ' ' + cls : ''}">${st}</span></div>`;
  if (!(mode === 'fb' && fbUser))
    return `<section class="card pccard">${head(tr('Opcional · só Windows'))}<p class="mut">${tr('Deteta os jogos abertos no PC e quanto tempo jogaste, para reveres no Hoje. Precisa da conta Gaming Tool: escolhe “Conta Gaming Tool” em Onde ficam os dados.')}</p></section>`;
  const form = `<form id="f-pc" class="pclink"><div><label for="pc-code">${tr('Código da app')}</label><input id="pc-code" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" value="${esc(pcCode ? pcCode.slice(0, 3) + ' ' + pcCode.slice(3) : '')}"></div><button class="pri" type="submit"${pcBusy ? ' disabled' : ''}>${pcBusy ? tr('A ligar…') : tr('Ligar')}</button></form>${pcErr ? `<p class="err">${esc(pcErr)}</p>` : ''}`;
  if (!pcDevs.length || pcMore) {
    return `<section class="card pccard">${head(tr('Opcional · só Windows'))}
  <p class="mut">${tr('Deteta os jogos abertos no PC e quanto tempo jogaste. Só lê a lista de programas abertos (não mexe nos jogos nem no anti-cheat). Nada é registado sem rever no Hoje.')}</p>
  <ol class="pcsteps"><li>${tr('<b>Descarrega e abre</b> a app (Windows 10/11). O Windows pode mostrar “O Windows protegeu o seu PC”: carrega em <i>Mais informações › Executar mesmo assim</i>.')}</li><li>${tr('A app mostra um <b>código de 6 algarismos</b> e abre este ecrã com o código já escrito.')}</li><li>${tr('Carrega em <b>Ligar</b>.')}</li></ol>
  <div class="pcdl"><a class="pcbtn pri" href="${PC_DL}" rel="noopener">⬇ ${tr('Descarregar a app do PC')}</a>${form}</div>
  ${pcMore ? `<button type="button" class="ghost small" data-a="pcmore">${tr('Cancelar')}</button>` : ''}
  <p class="mut small">${tr('A app fica ligada só à tua conta e só pode enviar sessões para rever. O código está no GitHub (gaming-tool › pasta pc).')}</p></section>`;
  }
  const devs = pcDevs
    .map(
      d =>
        `<div class="pcdev"><div><b>🖥 ${esc(d.name || 'PC')}</b><span class="mut">${[d.linked ? tr('ligada a {0}', fmtD(ymd(new Date(d.linked)))) : '', d.seen ? tr('último contacto {0}', pcAgo(d.seen)) : tr('ainda sem contacto'), d.version ? 'v' + esc(d.version) : ''].filter(Boolean).join(' · ')}</span>${d.now && d.now.name ? `<span class="pcnow">${tr('A jogar: {0} desde as {1}', esc(d.now.name), esc(d.now.since || ''))}</span>` : ''}</div><button type="button" class="ghost small" data-a="pcunlink" data-id="${esc(d.id)}">${tr('Desligar')}</button></div>`
    )
    .join('');
  const ign = ST.cfg.pcIgn || [];
  return `<section class="card pccard">${head(tr('Ligada'), 'ok')}${devs}
  <div class="prow"><div><b>${tr('Mostrar sessões a partir de')}</b><span>${tr('Mais curtas são ignoradas')}</span></div><div class="stepper"><button type="button" data-a="pcmin" data-id="-1" aria-label="${tr('Menos')}">−</button><output>${ST.cfg.pcMin || 5} min</output><button type="button" data-a="pcmin" data-id="1" aria-label="${tr('Mais')}">+</button></div></div>
  <div class="prow"><div><b>${tr('Não contar tempo parado')}</b><span>${tr('Sem teclado, rato ou comando durante 10 min')}</span></div><button type="button" class="sw" role="switch" aria-checked="${ST.cfg.pcIdle !== false}" aria-label="${tr('Não contar tempo parado')}" data-a="pcidle"><i></i></button></div>
  <div class="prow"><div><b>${tr('Programas ignorados')}</b><span>${ign.length ? ign.map(x => `<span class="pcig">${esc(x)} <button type="button" data-a="pcunign" data-id="${esc(x)}" aria-label="${tr('Voltar a detetar')}">✕</button></span>`).join(' ') : tr('Nenhum')}</span></div></div>
  <div class="acts"><a class="pcbtn" href="${PC_DL}" rel="noopener">⬇ ${tr('Versão mais recente')}</a><button type="button" class="ghost" data-a="pcmore">${tr('Ligar outro PC')}</button></div></section>`;
}

/* ---------- Ajuda › Versões ---------- */
function verCards() {
  const app = pcOn() && pcDevs.length
    ? pcDevs
        .map(
          d =>
            `<p><b>${esc(d.name || 'PC')}</b>: ${d.version ? esc(d.version) : tr('ainda sem contacto')}${d.version ? ' · ' + (verOld(d.version) ? `<b>${tr('há uma versão nova: {0}', PC_VER)}</b> · <a href="${PC_DL}" rel="noopener">${tr('Descarregar')}</a>` : tr('atualizada')) : ''}</p>`
        )
        .join('')
    : `<p>${tr('Nenhum PC ligado. Versão mais recente: {0}.', PC_VER)}</p>`;
  return `<div class="card"><h3>${tr('Site')}</h3><p>${SITE_VER}</p></div><div class="card"><h3>${tr('App do PC')}</h3>${app}</div>`;
}

/* ---------- Fila › Editar: executável do jogo ---------- */
function pcExeField(g) {
  const open = [...new Set(pcDevs.flatMap(d => d.open || []))];
  const show = pcOn() && (pcDevs.length || g.exe);
  if (!show && !g.exe) return `<input type="hidden" id="e-exe" value="">`;
  return `<div class="pcexe"><label for="e-exe">${tr('Executável no PC')} <span class="mut">${tr('(para a app do PC reconhecer o jogo)')}</span></label><input id="e-exe" value="${esc(g.exe || '')}" placeholder="ex.: AtomicHeart-Win64-Shipping.exe" autocomplete="off">${open.length ? `<div class="pcopen"><span>${tr('Abertos agora no PC:')}</span>${open.map(x => `<button type="button" data-a="pcexe" data-id="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}</div>`;
}
