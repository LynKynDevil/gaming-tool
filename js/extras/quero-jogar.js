/* Gaming Tool · Lista Quero jogar (cfg.wish) e sugestão ao terminar. */
/* ---------- quero jogar (cfg.wish) ---------- */
let wPick = null,
  sugFor = null;
const wish = () => (Array.isArray(ST.cfg.wish) ? ST.cfg.wish : []);
function wishSec() {
  const w = wish();
  return `<section class="card wishc"><div class="sec-h" style="margin:0"><h2>${tr('Quero jogar')}</h2><span class="mut">${tr('Fica à espera fora da fila')}${w.length ? ' · ' + tr(w.length === 1 ? '{0} jogo' : '{0} jogos', w.length) : ''}</span></div>
  <form id="f-wish" class="wadd"><input id="w-name" placeholder="${tr('Nome do jogo')}" aria-label="${tr('Nome do jogo')}" required><select id="w-plat" aria-label="${tr('Plataforma')}">${platOpts(ST.cfg.defPlat || 'pc')}</select><input id="w-note" placeholder="${tr('Nota (opcional)')}" aria-label="${tr('Nota (opcional)')}"><button class="pri" type="submit">${tr('Adicionar')}</button></form>
  ${
    w.length
      ? w
          .map(
            (
              x,
              i
            ) => `<div class="wrow"><b class="n">${i + 1}</b><div><b>${esc(x.name)}</b><span class="mut">${[platName(x.plat), x.at ? tr('adicionado a {0}', dShort(x.at)) : ''].filter(Boolean).join(' · ')}</span>${x.note ? `<span class="q">“${esc(x.note)}”</span>` : ''}</div>
  <div class="wb">${
    wPick === x.id
      ? `<span class="mut">${tr('Entra como')}</span><button type="button" class="small pri" data-a="wput" data-id="${esc(x.id)}|principal">${tr('Principal')}</button><button type="button" class="small" data-a="wput" data-id="${esc(x.id)}|secundario">${tr('Secundário')}</button><button type="button" class="small ghost" data-a="wpick" data-id="">${tr('Cancelar')}</button>`
      : `<button type="button" class="small" data-a="wmove" data-id="${esc(x.id)}|-1" aria-label="${tr('Subir')}"${i ? '' : ' disabled'}>↑</button><button type="button" class="small" data-a="wmove" data-id="${esc(x.id)}|1" aria-label="${tr('Descer')}"${i < w.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="small" data-a="wpick" data-id="${esc(x.id)}">${tr('Pôr na fila')}</button><button type="button" class="small" data-a="wdel" data-id="${esc(x.id)}" aria-label="${tr('Remover {0}', esc(x.name))}">✕</button>`
  }</div></div>`
          )
          .join('')
      : `<p class="mut" style="margin:0">${tr('Guarda aqui os jogos que queres jogar a seguir. Quando terminares um principal, sugerimos o primeiro da lista.')}</p>`
  }</section>`;
}
function sugBand() {
  const w = wish();
  if (!sugFor || !w.length || finOpen) return '';
  const x = w[0];
  return `<section class="band" style="padding-bottom:0"><div class="wrap"><div class="sugb"><span class="k">${tr('Quero jogar')}</span><h2>${tr('Terminaste {0}. Puxar o próximo da lista?', esc(sugFor))}</h2><p>${tr('O primeiro do <b>Quero jogar</b> é <b>{0}</b>{1}. Entra no fim da fila principal.', esc(x.name), x.plat && platName(x.plat) ? ' (' + esc(platName(x.plat)) + ')' : '')}</p>
  <div class="acts"><button type="button" class="pri" data-a="wput" data-id="${esc(x.id)}|principal">${tr('Pôr na fila')}</button><button type="button" class="ghost" data-a="sugother">${tr('Escolher outro')}</button><button type="button" class="ghost" data-a="sugno">${tr('Agora não')}</button></div></div></div></section>`;
}
