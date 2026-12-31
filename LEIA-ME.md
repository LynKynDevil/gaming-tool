# Gaming Tool — como está organizado o código

Site: https://lynkyndevil.github.io/gaming-tool/

A página é HTML, CSS e JavaScript simples, sem instalar nada. Abre-se com duplo clique no `index.html`
(sem login, só GitHub ou pasta do PC) ou pelo site (com conta Google/email).

## Ficheiros

| Ficheiro | O que tem |
|---|---|
| `index.html` | Estrutura da página (cabeçalho, zonas de conteúdo, rodapé) e a lista de scripts, **por ordem** |
| `css/estilos.css` | Todo o visual: cores, letras, cartões, ecrãs, telemóvel |
| `js/i18n-en.js` | Traduções inglesas: `'texto em português': 'texto em inglês'` |
| `js/base.js` | Estado (`ST`), cores dos jogos, datas, língua (`tr()`), mensagens, `persist()` |
| `js/dados-github.js` | Ler e gravar o `gaming-data.json` num repositório GitHub privado |
| `js/dados-conta.js` | Conta Firebase (login, `users/{uid}`), ecrã de entrada, importação do GitHub, saudação |
| `js/noticias.js` | Notícias: `news.json` da tarefa do GitHub ou o estafeta Cloudflare (`NEWS_WK`) |
| `js/dados.js` | Guardar jogos/sessões/definições, pasta do PC, exportar e importar |
| `js/regras.js` | Fila, blocos, adiantar, jokers, rotação e previsão |
| `js/ecras/render.js` | Lista de ecrãs e a função `render()` que desenha o ecrã atual |
| `js/ecras/hoje.js` | Hoje (jogo principal, secundários, adiantar, editar registos) |
| `js/ecras/fila.js` | Fila (ciclo, secundários, editar jogos, plataformas) |
| `js/ecras/calendario.js` | Calendário |
| `js/ecras/sessoes.js` | Sessões (histórico jogo a jogo) |
| `js/ecras/estatisticas.js` | Estatísticas |
| `js/ecras/definicoes.js` | Definições |
| `js/ecras/ajuda.js` | Ajuda (textos dos cartões) |
| `js/ecras/ligar.js` | Ligar ao GitHub / pasta do PC e ecrã sem jogos |
| `js/extras/cronometro.js` | Cronómetro |
| `js/extras/quero-jogar.js` | Lista "Quero jogar" |
| `js/extras/prateleira.js` | Ficha de fim de jogo e prateleira |
| `js/extras/resumo.js` | Resumo do mês/ano |
| `js/extras/app-pc.js` | App do PC no site: ligar pelo código, rever sessões detetadas, executável por jogo |
| `js/acoes.js` | O que cada botão faz (`act.nome`, ligado por `data-a="nome"`), formulários e eventos |
| `js/arranque.js` | Arranque: decide onde estão os dados e abre a página |

## Regras para mexer

- **A ordem dos scripts no `index.html` conta.** Cada ficheiro pode usar o que os anteriores definem.
  Funções podem ser chamadas de qualquer ficheiro, desde que só sejam chamadas depois de a página carregar.
- **Botões**: um botão com `data-a="xpto"` chama `act.xpto` em `js/acoes.js`. O `data-id` chega como argumento.
- **Textos**: escreve sempre em português dentro de `tr('...')`. Para ter inglês, acrescenta a mesma frase
  em `js/i18n-en.js`. Se faltar, aparece em português.
- **Dados**: muda-se o estado com `saveGame`, `saveSes`, `saveCfg` (em `js/dados.js`); eles gravam sozinhos.
- Depois de mexer, abre o `index.html` no browser e vê a consola (F12) para erros.

## Publicar

Antes de publicar, muda `SITE_VER` em `js/base.js` para a data do dia (aparece na Ajuda › Versões).
Com o GitHub Desktop: **Commit to main** e depois **Push origin**. Passados 1–2 minutos, Ctrl+F5 no site.

## App do PC (pasta `pc/`)

App para Windows, em Go sem bibliotecas externas, que deteta os jogos abertos e envia as sessões para
a caixa **Detetado no PC** do site. Nada é registado sem a pessoa rever no Hoje.

- `pc/main.go` (vigia, ligação, envio, menu), `pc/fire.go` (Firebase por REST), `pc/win.go` (Windows),
  `pc/tray.go` (ícone junto ao relógio), `pc/log.go` (registo em `%APPDATA%\GamingToolPC\log.txt`), `pc/icons/` (ícones).
- **Gerar o .exe:** basta fazer Push com alterações em `pc/`. A tarefa `.github/workflows/app-pc.yml`
  compila e põe `GamingToolPC.exe` nas Releases. Para uma versão nova, muda `version` em `pc/main.go` e `PC_VER` em `js/extras/app-pc.js` (tem de ser igual).
- **Firebase (uma vez):** em Authentication › Sign-in method, ativa **Anónimo** (é a conta da app).
  Em Firestore Database › Regras, cola o conteúdo de `firebase/firestore.rules` e carrega em Publicar.
- Dados no Firestore: `pair/{código}` (ligação, 10 min), `users/{uid}/devices/{app}` (PC ligado e as
  suas definições) e `users/{uid}/inbox/{id}` (sessões por rever).
