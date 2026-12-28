/* Gaming Tool · Ecrã Definições (conta, dados, preferências, onde ficam os dados). */
function vDef() {
  const saved = ST.cfg._saved
    ? new Date(ST.cfg._saved).toLocaleString(LOC, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';
  const gico =
    '<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" fill="#111214"><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z"/></svg>';
  const imp = `<label class="imp"><span class="btnl">${tr('Importar cópia')}</span><input type="file" id="imp" accept=".json,application/json" hidden></label>`;
  let status, btns;
  const nstat = wkOn()
    ? `<div class="nstat"><b>${tr('Notícias')}</b> · ${NEWS && NEWS.checked ? tr('automáticas (Bing Notícias e Google News), verificadas {0}', ago(Date.parse(NEWS.checked) / 1000)) : tr('automáticas (Bing Notícias e Google News)')}<div class="acts" style="margin-top:8px"><button type="button" data-a="wknow">${tr('Atualizar notícias agora')}</button></div></div>`
    : !((mode === 'gh' || mode === 'fb') && gh)
      ? ''
      : `<div class="nstat"><b>${tr('Notícias')}</b> · ${NEWS ? tr('ativas, verificadas {0}', NEWS.checked || NEWS.updated ? ago(Date.parse(NEWS.checked || NEWS.updated) / 1000) : '—') : NEWS === null ? tr('por ativar') : '…'}
   <details${NEWS === null ? ' open' : ''}><summary>${tr('Como ativar as notícias')}</summary><ol>
    <li>${tr('No repositório <b>{0}</b>, carrega em <b>Add file › Create new file</b>.', esc(gh.repo))}</li>
    <li>${tr('No nome do ficheiro escreve <code>.github/workflows/gaming-news.yml</code>.')}</li>
    <li>${tr('Carrega no botão abaixo para copiar o conteúdo, cola-o no GitHub e carrega em <b>Commit changes</b>.')}</li>
    <li>${tr('Vai a <b>Actions › Gaming Tool news › Run workflow</b> para ir buscar as primeiras notícias. Depois atualiza sozinho de 6 em 6 horas.')}</li>
   </ol><button type="button" data-a="copyyml">${tr('Copiar ficheiro da tarefa')}</button></details>
   ${
     NEWS
       ? `<div class="acts" style="margin-top:8px"><button type="button" data-a="newskick">${tr('Atualizar notícias agora')}</button></div>
   <p class="nmut" style="color:var(--mut);margin-top:8px">${kickState === 'noperm' ? '<b style="color:#a80000">' + tr('Falta uma permissão no token.') + '</b> ' : ''}${tr('Para a página pedir atualizações sozinha quando as notícias têm mais de 6 horas, edita o token no GitHub e acrescenta <b>Actions: Read and write</b> (só no repositório de dados).')}</p>`
       : ''
   }</div>`;
  if (mode === 'fb' && fbUser) {
    const pv = (fbUser.providerData && fbUser.providerData[0] && fbUser.providerData[0].providerId) || '';
    const ct =
      fbUser.metadata && fbUser.metadata.creationTime
        ? new Date(fbUser.metadata.creationTime).toLocaleDateString(LOC, {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          })
        : '';
    status =
      `<div class="dstat"><span class="av" aria-hidden="true">${esc(((ST.cfg.userName || fbUser.email || '?')[0] || '?').toUpperCase())}</span><div><b>${esc(fbUser.email || '')}</b><span>${tr(pv === 'google.com' ? 'Entraste com Google' : 'Entraste com email')}${ct ? ' · ' + tr('conta criada a {0}', ct) : ''}${saved ? ' · ' + tr('última gravação {0}', saved) : ''}</span></div><button type="button" data-a="fbout">${tr('Sair')}</button></div>` +
      (gh
        ? `<p class="mut" style="margin:0;font-size:15px">${tr('GitHub ligado só para as notícias ({0}).', esc(gh.repo))} <button type="button" class="alink" data-a="ghoff">${tr('Desligar')}</button></p>`
        : '');
    btns = `<button type="button" data-a="export">${tr('Exportar cópia')}</button>${imp}`;
  } else if (mode === 'gh') {
    status = `<div class="dstat">${gico}<div><b>${tr('Ligado ao GitHub')}</b><span>${esc(gh.repo)}${saved ? ' · ' + tr('última gravação {0}', saved) : ''}</span></div><a href="https://github.com/${esc(gh.repo)}/commits/HEAD/${FILE}" target="_blank" rel="noopener">${tr('Ver histórico')}</a></div>`;
    btns = `<button type="button" data-a="export">${tr('Exportar cópia')}</button>${imp}<span style="flex:1"></span><button type="button" class="danger" data-a="logout">${tr('Sair deste browser')}</button>`;
  } else if (mode === 'file') {
    status = `<div class="dstat"><div><b>${tr('Pasta do PC')}</b><span>${tr('Dados em {0}, na pasta “{1}”.', FILE, esc(dir.name))}</span></div></div>`;
    btns = `<button type="button" data-a="export">${tr('Exportar cópia')}</button>${imp}<span style="flex:1"></span><button type="button" data-a="repick">${tr('Mudar de pasta')}</button>`;
  } else if (mode === 'local') {
    status = `<div class="dstat"><div><b>${tr('Só neste browser')}</b><span>${tr('Os dados não saem deste browser. Faz cópias de segurança.')}</span></div></div>`;
    btns = `<button type="button" data-a="export">${tr('Exportar cópia')}</button>${imp}`;
  } else {
    status = `<div class="dstat"><div><b>${tr('Ainda não ligado')}</b><span>${tr('Liga ao GitHub para guardares os teus jogos.')}</span></div><a href="#hoje">${tr('Ligar agora')}</a></div>`;
    btns = '';
  }
  const impBox = impPend
    ? `<div class="ddel" role="alert"><div><b>${tr('Substituir os teus dados por esta cópia?')}</b><span>${tr('A cópia tem {0} jogos e {1} sessões. Agora tens {2} jogos e {3} sessões, que deixam de existir: exporta uma cópia antes se os quiseres guardar.', Object.keys(impPend.games).length, Object.keys(impPend.sessions).length, games().length, sesList().length)}</span></div><button type="button" class="danger" data-a="impyes">${tr('Substituir')}</button><button type="button" data-a="impcancel">${tr('Cancelar')}</button></div>`
    : '';
  const on = ST.cfg.alert !== false,
    dl = ST.cfg.defLen || 4,
    ready = mode !== 'connect';
  return `<section class="band"><div class="wrap">
  <div class="shead"><h1>${tr('Definições')}</h1><span class="mut">${tr('Ajusta a Gaming Tool ao teu jeito')}</span></div>${impBanner()}
  <div class="sgrid">
   <section class="card dpanel"><h2>${tr(mode === 'fb' ? 'Conta' : 'Dados')}</h2>${status}${nstat}${btns ? `<p class="mut" style="margin:0">${tr('Faz uma cópia de segurança de vez em quando ou passa os dados para outra conta.')}</p><div class="dbtns">${btns}</div>${impBox}` : ''}${mode === 'fb' ? `<div class="ddel"><div><b>${tr('Apagar conta e todos os dados')}</b><span>${tr('Apaga os teus jogos, sessões e a conta. Não dá para desfazer: exporta uma cópia antes.')}</span></div>${delStep ? `<button type="button" class="danger" data-a="delacc">${tr('Confirmar: apagar tudo')}</button><button type="button" data-a="delno">${tr('Cancelar')}</button>` : `<button type="button" class="danger" data-a="delacc">${tr('Apagar conta…')}</button>`}</div>` : ''}</section>
   <section class="card ppanel"><h2>${tr('Preferências')}</h2>
    <div class="prow"><div><b>${tr('O teu nome')}</b><span>${tr('Para a saudação no ecrã Hoje')}</span></div><input id="p-name" type="text" autocomplete="given-name" value="${esc(ST.cfg.userName || '')}" placeholder="${tr('O teu nome')}" style="width:180px"${ready ? '' : ' disabled'}></div>
    <div class="prow"><div><b>${tr('Dias por bloco')}</b><span>${tr('Valor inicial para jogos novos')}</span></div><div class="stepper"><button type="button" data-a="deflen" data-id="-1" aria-label="${tr('Menos')}"${ready ? '' : ' disabled'}>−</button><output>${dl}</output><button type="button" data-a="deflen" data-id="1" aria-label="${tr('Mais')}"${ready ? '' : ' disabled'}>+</button></div></div>
    <div class="prow"><div><b>${tr('Dias adiantados por bloco')}</b><span>${tr('De jogos da fila, cada um vale um joker (0 desliga)')}</span></div><div class="stepper"><button type="button" data-a="advmax" data-id="-1" aria-label="${tr('Menos')}"${ready ? '' : ' disabled'}>−</button><output>${advMax()}</output><button type="button" data-a="advmax" data-id="1" aria-label="${tr('Mais')}"${ready ? '' : ' disabled'}>+</button></div></div>
    <div class="prow"><div><b>${tr('Notícias por jogo')}</b><span>${tr('0 desliga as notícias')}</span></div><div class="stepper"><button type="button" data-a="newsn" data-id="-1" aria-label="${tr('Menos')}"${ready ? '' : ' disabled'}>−</button><output>${newsN()}</output><button type="button" data-a="newsn" data-id="1" aria-label="${tr('Mais')}"${ready ? '' : ' disabled'}>+</button></div></div>
    <div class="prow"><div><b>${tr('Plataforma por defeito')}</b><span>${tr('Usada ao adicionar jogos novos')}</span></div><select id="p-plat" style="width:auto"${ready ? '' : ' disabled'}>${platOpts(ST.cfg.defPlat || 'pc')}</select></div>
    <div class="prow"><div><b>${tr('Aviso de 24 horas')}</b><span>${tr('Avisa no topo se passar um dia sem jogar')}</span></div><button type="button" class="sw" role="switch" aria-checked="${on}" aria-label="${tr('Aviso de 24 horas')}" data-a="alert"${ready ? '' : ' disabled'}><i></i></button></div>
   </section>
  </div>${wherePanel()}${pcCard()}
  <section class="card lrow"><h2>${tr('Língua')}</h2><div class="lseg" role="group" aria-label="${tr('Língua')}">${[
    ['pt', 'PT · Português'],
    ['en', 'EN · English']
  ]
    .map(
      ([l, n]) =>
        `<button type="button" data-a="lang" data-id="${l}" aria-pressed="${LANG === l}">${n}</button>`
    )
    .join(
      ''
    )}</div><span class="mut">${tr('Muda o texto da ferramenta e o formato das datas. Os nomes dos jogos e as tuas notas ficam como os escreveste. Também está no topo de cada ecrã.')}</span></section></div></section>`;
}
function wherePanel() {
  if (mode === 'connect' || mode === 'loading') return '';
  const canFS = !!window.showDirectoryPicker && window.top === window;
  const o = (k, t, d) =>
    `<button type="button" class="wopt" data-a="store" data-id="${k}" aria-pressed="${mode === k}"><i></i><span><b>${tr(t)}</b><span>${tr(d)}</span></span></button>`;
  return `<section class="card wpanel"><h2>${tr('Onde ficam os dados')}</h2><div class="wopts">${isWeb() ? o('fb', 'Conta Gaming Tool', 'Email ou Google. O mais simples, funciona em qualquer lado.') : ''}${o('gh', 'O meu GitHub', 'Repositório privado teu, com token. Notícias pela tua tarefa.')}${canFS ? o('file', 'Pasta do PC', 'Ficheiro no teu computador. Só Chrome/Edge, só nesse PC.') : ''}</div><p class="mut" style="margin:0;font-size:15px">${tr('Ao mudar, copiamos os teus jogos para o novo sítio se ele estiver vazio.')}</p></section>`;
}
