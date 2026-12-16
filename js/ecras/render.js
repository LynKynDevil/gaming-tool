/* Gaming Tool · Desenho do ecrã atual (render) e lista de ecrãs. */
/* ---------- vistas ---------- */
const VIEWS = ['hoje', 'fila', 'calendario', 'sessoes', 'estatisticas', 'ajuda', 'definicoes'];
const view = () => {
  const h = location.hash.slice(1);
  return VIEWS.includes(h) ? h : 'hoje';
};

function render(force) {
  const a = document.activeElement;
  if (!force && a && a.closest && a.closest('#view') && a.matches('input,textarea,select')) {
    pending = true;
    return;
  }
  pending = false;
  if (canRule()) {
    rotate(false);
    jkCheck();
  }
  const v = view();
  document.getElementById('nav').innerHTML = [
    ['hoje', 'Hoje'],
    ['fila', 'Fila'],
    ['calendario', 'Calendário'],
    ['sessoes', 'Sessões'],
    ['estatisticas', 'Estatísticas'],
    ['ajuda', 'Ajuda']
  ]
    .map(([k, l]) => `<a href="#${k}"${k === v ? ' aria-current="page"' : ''}>${tr(l)}</a>`)
    .join('');
  document.getElementById('lang').setAttribute('aria-label', tr('Língua'));
  document.getElementById('lang').innerHTML = ['pt', 'en']
    .map(
      l =>
        `<button type="button" data-a="lang" data-id="${l}" aria-pressed="${LANG === l}">${l.toUpperCase()}</button>`
    )
    .join('');
  const gr = document.getElementById('gear');
  gr.setAttribute('aria-label', tr('Definições'));
  gr.title = tr('Definições');
  if (v === 'definicoes') gr.setAttribute('aria-current', 'page');
  else gr.removeAttribute('aria-current');
  tmChip();
  const el = document.getElementById('view');
  if (mode === 'loading') {
    el.innerHTML = `<section class="band"><div class="wrap"><p class="mut">${tr('A carregar os teus jogos…')}</p></div></section>`;
    return;
  }
  const wh = document.getElementById('where');
  wh.innerHTML =
    mode === 'fb'
      ? `<span class="lbl">${tr('Dados na tua conta ({0}).', esc((fbUser && fbUser.email) || ''))}</span><a href="#definicoes">${tr('Definições')}</a>`
      : mode === 'gh'
        ? `<span class="lbl">${tr('Dados no GitHub, em {0}.', esc(gh.repo))}</span><a href="#definicoes">${tr('Definições')}</a>`
        : mode === 'file'
          ? `<span class="lbl">${tr('Dados em {0}, na pasta “{1}”.', FILE, esc(dir.name))}</span><a href="#definicoes">${tr('Definições')}</a>`
          : mode === 'local'
            ? `<span class="lbl">${tr('Dados só neste browser.')}</span><a href="#definicoes">${tr('Definições')}</a>`
            : '';
  document.body.classList.toggle('wide', v === 'hoje' && mode !== 'connect' && !!newsRail());
  document.body.classList.toggle(
    'auth',
    mode === 'connect' && isWeb() && authView === 'login' && v !== 'ajuda' && v !== 'definicoes'
  );
  if (v === 'ajuda') {
    el.innerHTML = vAjuda();
    return;
  }
  if (v === 'definicoes') {
    el.innerHTML = vDef();
    return;
  }
  if (mode === 'connect') {
    const lg = isWeb() && authView === 'login';
    el.innerHTML = lg ? loginView() : connectView();
    if (lg) fbStart();
    return;
  }
  const top = v === 'hoje' || v === 'fila' || v === 'sessoes' ? finBand() + sugBand() : '';
  el.innerHTML =
    idleBar() +
    (v === 'hoje' ? monthBand() + jkSaveBand() : '') +
    top +
    (v === 'fila'
      ? vFila()
      : v === 'calendario'
        ? vCal()
        : v === 'sessoes'
          ? vSes()
          : v === 'estatisticas'
            ? vStats()
            : vHoje());
  tmFill();
}
