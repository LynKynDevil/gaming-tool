/* Gaming Tool · Ecrã para ligar ao GitHub / pasta do PC e estado vazio. */
function connectView() {
  const user = /\.github\.io$/.test(location.hostname) ? location.hostname.split('.')[0] : '';
  const canFS = !!window.showDirectoryPicker && window.top === window;
  return `<section class="band hero"><div class="wrap"><div style="max-width:720px">
  <p class="kick">${tr('Onde ficam os teus dados')}</p>
  <h1>${tr('Liga ao GitHub')}</h1>
  <p>${tr('Os teus jogos e registos ficam no ficheiro <b>{0}</b>, num repositório <b>privado</b> teu. Só quem tem o token consegue ler ou gravar, por isso cada pessoa vê apenas os seus dados.', FILE)}</p>
  ${ghErr ? `<p style="background:var(--acc);color:#fff;padding:10px 14px;border-radius:4px;font-weight:600">${esc(ghErr)}</p>` : ''}
  <form id="f-gh" class="ghf">
    <div><label for="g-repo">${tr('Repositório de dados')}</label><input id="g-repo" required placeholder="${tr('utilizador')}/gaming-data" value="${esc(user ? user + '/gaming-data' : '')}" autocomplete="off"></div>
    <div><label for="g-tok">${tr('Token do GitHub')}</label><input id="g-tok" type="password" required placeholder="github_pat_…" autocomplete="off"></div>
    <div class="acts" style="margin-top:4px"><button class="pri" type="submit">${tr('Ligar')}</button>${canFS ? `<button type="button" class="ghost" data-a="${dirH ? 'connect' : 'repick'}">${tr('Usar uma pasta do PC')}</button>` : ''}</div>
  </form>
  <details class="ghhelp"><summary>${tr('Como criar o repositório e o token')}</summary><ol>
   <li>${tr('Em <a href="https://github.com/new" target="_blank" rel="noopener">github.com/new</a> cria um repositório chamado <b>gaming-data</b>, <b>Private</b>, com “Add a README file” ligado.')}</li>
   <li>${tr('Em <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Fine-grained tokens › Generate new token</a> dá-lhe um nome e uma validade longa (por exemplo 1 ano).')}</li>
   <li>${tr('Em Repository access escolhe <b>Only select repositories</b> e seleciona só o <b>gaming-data</b>.')}</li>
   <li>${tr('Em Permissions carrega em <b>Add permissions</b>, escolhe <b>Contents</b> e põe em <b>Read and write</b>. Se quiseres notícias, acrescenta também <b>Actions</b> em <b>Read and write</b>.')}</li>
   <li>${tr('Gera o token, copia-o e cola-o acima. Em cada dispositivo só precisas de o colar uma vez.')}</li>
  </ol></details>
  ${isWeb() ? `<p style="margin-top:18px"><button type="button" class="alink light" data-a="authview" data-id="login">${tr('Prefiro entrar com uma conta (email ou Google)')}</button></p>` : `<p style="margin-top:18px;color:#c9ccd1">${tr('Para entrar com uma conta (email ou Google), abre o site:')} <a href="${SITE}" style="color:#fff;font-weight:600">${SITE.replace('https://', '')}</a></p>`}
  </div></div></section>`;
}
function emptyState() {
  const ib = impBanner();
  return `${ib ? `<section class="band" style="padding-bottom:0"><div class="wrap">${ib}</div></section>` : ''}<section class="band hero"><div class="wrap"><div style="max-width:720px">
  <p class="kick">${tr('Ainda sem jogos')}</p>
  <h1>${tr('Monta a tua fila')}</h1>
  <p>${tr('Cada jogo principal fica 4 dias jogados em foco e depois passa a vez ao seguinte, até o terminares. O jogo secundário é para quando te apetece outra coisa e só conta para as estatísticas.')}</p>
  <div class="acts"><a href="#fila"><button class="pri" type="button" tabindex="-1">${tr('Adicionar jogos')}</button></a></div>
  <p class="kick" style="margin-top:22px">${tr('Ou começa com um exemplo:')}</p>
  <div class="chips"><button class="ghost" data-a="preset">${tr('Principais')}: ${PRESET.principal.join(', ')} · ${tr('Secundários')}: ${PRESET.secundario.join(', ')}</button></div>
  </div></div></section>`;
}
