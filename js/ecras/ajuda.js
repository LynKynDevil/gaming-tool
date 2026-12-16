/* Gaming Tool · Ecrã Ajuda. */
function vAjuda() {
  const steps = [
    ['1', 'Escolhes a ordem', 'Pões os jogos principais na Fila pela ordem em que os queres jogar.'],
    [
      '2',
      'Jogas um bloco',
      'O primeiro da fila é o teu jogo durante 4 dias jogados (podes mudar o número por jogo).'
    ],
    ['3', 'Passa ao seguinte', 'Ao fim do bloco, o jogo vai para o fim da fila e entra o próximo.'],
    ['4', 'Volta ao início', 'Cada jogo regressa ao ciclo até o marcares como terminado.']
  ];
  const cards = [
    [
      'Hoje',
      'Mostra o jogo principal do bloco, o dia em que estás e a nota de onde ficaste. Carrega em <b>Joguei hoje</b> no fim de cada sessão: podes registar os minutos, o progresso (ex.: “Missão 5 · 38%”) e uma nota de retoma para te lembrares do que fazer a seguir. Se jogares mais tarde ou te enganares, usa <b>Editar registo</b> ou <b>Anular</b>.'
    ],
    [
      'Cronómetro',
      'No Hoje, carrega em <b>Começar a jogar</b> (escolhe o jogo se tiveres secundários). O tempo continua a contar mesmo que feches a página ou mudes de dispositivo, e aparece no topo de todos os ecrãs. <b>Parar e registar</b> preenche os minutos do registo do dia; o tempo em pausa não conta.'
    ],
    [
      'Dias jogados, não dias de calendário',
      'O bloco só avança nos dias em que registas o jogo principal. Se num dia não jogares, o bloco não perde esse dia: continua quando voltares.'
    ],
    [
      'Jogo secundário',
      'Para quando te apetece outra coisa, como Dune Awakening ou Fortnite. Podes ter até 5 ativos e registar vários por dia no cartão da direita. Contam só para as estatísticas, nunca para os blocos.'
    ],
    [
      'Adiantar e jokers',
      'Se no mesmo dia também jogares outro jogo da fila principal, usa <b>Também joguei… (adiantar)</b> no ecrã Hoje: esse dia conta para o próximo bloco desse jogo, que fica mais curto, e ganhas 1 joker. Ganhas também 1 joker a cada 7 dias seguidos de jogo. Os jokers gastam-se para <b>salvar a sequência</b> quando falhaste o dia de ontem, ou para <b>estender o bloco</b> do jogo principal em 1 dia (até 2 por bloco). O saldo está no Hoje e o histórico nas Estatísticas.'
    ],
    [
      'Terminei o jogo e Passar já',
      '<b>Terminei o jogo</b> tira-o do ciclo e passa ao seguinte. <b>Passar já para…</b> salta o resto do bloco sem terminar o jogo: ele volta mais tarde.'
    ],
    [
      'Fila',
      'Adiciona jogos (principal ou secundário), muda a ordem com as setas e usa <b>Editar</b> para mudar o nome, a plataforma, os dias por bloco, o estado (ativo, em pausa, terminado, abandonado) ou para jogar um jogo já.'
    ],
    [
      'Quero jogar',
      'Na Fila, por baixo de tudo, guardas os jogos que queres jogar a seguir, com uma nota se quiseres. Ordena-os com as setas e usa <b>Pôr na fila</b> para os passar a principal ou secundário. Quando terminas um principal, sugerimos o primeiro da lista.'
    ],
    [
      'Calendário',
      'Cada bloco aparece como uma barra na cor do jogo: cheia nos dias jogados, tracejada nos dias previstos se jogares todos os dias. O ponto prateado é o secundário. Clica num dia para ver o detalhe e editar os registos desse dia.'
    ],
    [
      'Sessões',
      'Todo o histórico, jogo a jogo. Escolhe um jogo para ver o tempo total, a média por sessão e cada sessão registada, agrupada por bloco (nos secundários, por mês). O contador no topo soma todas as sessões. Também podes editar aqui qualquer registo antigo.'
    ],
    [
      'Ficha de fim de jogo e prateleira',
      'Ao terminar um jogo abre uma ficha com o tempo total, os blocos e as sessões: dá-lhe uma nota de 1 a 10, diz se terminaste a história ou a 100% e escreve uma frase. Os terminados ficam na <b>Prateleira</b>, no topo do ecrã Sessões; clica num para corrigir a ficha.'
    ],
    [
      'Estatísticas',
      'Dias com jogo, dias seguidos e recorde, horas e jogos terminados, por período. O mapa de atividade mostra as últimas 12 semanas: quanto mais vermelho, mais tempo jogaste.'
    ],
    [
      'Resumo do mês e do ano',
      'No topo das Estatísticas: horas, dias com jogo, recorde de dias seguidos, jogos terminados, horas por jogo e o jogo do mês (ou do ano). Muda de mês com as setas e guarda-o como imagem para partilhar. Nos primeiros dias de cada mês, o Hoje mostra o resumo do mês anterior.'
    ],
    [
      'Aviso de 24 horas',
      'Se passarem mais de 24 horas sem registares nenhum jogo, aparece um aviso no topo da página. Podes desligá-lo nas Definições.'
    ],
    [
      'Notícias',
      'Em ecrãs largos aparece uma coluna com as notícias mais recentes dos teus jogos ativos; em ecrãs menores fica no fim do ecrã Hoje. Com conta aparecem sozinhas; com GitHub, ativa-as em Definições › Dados. Escolhe quantas queres por jogo nas Preferências (0 desliga).'
    ],
    [
      'Língua e Definições',
      'Muda entre PT e EN no topo de qualquer ecrã. A roda dentada abre as Definições: língua, dados e preferências como os dias por bloco para jogos novos.'
    ],
    [
      'Os teus dados',
      'Escolhes onde ficam em Definições › Onde ficam os dados: na tua <b>conta</b> (email ou Google, guardada numa base de dados Firebase, cada conta só vê os seus jogos), num repositório privado teu no <b>GitHub</b> ou numa <b>pasta do PC</b>. Em qualquer caso tens <b>Exportar cópia</b> e <b>Importar cópia</b>; com conta, também podes <b>Sair</b> ou <b>apagar a conta e todos os dados</b>.'
    ]
  ];
  return `<section class="band"><div class="wrap">
  <div class="shead"><h1>${tr('Ajuda')}</h1><span class="mut">${tr('Como funciona a Gaming Tool')}</span></div>
  <div class="cyc"><div class="sec-h" style="margin:0 0 6px"><h2>${tr('O ciclo de jogos')}</h2><span class="mut">${tr('A ideia: foco num jogo de cada vez, sem largar nenhum.')}</span></div>
  <div class="hsteps">${steps.map(([n, t, d]) => `<div><span class="num">${n}</span><b>${tr(t)}</b><p>${tr(d)}</p></div>`).join('')}</div></div>
  <div class="hcards">${cards.map(([t, d]) => `<div class="card"><h3>${tr(t)}</h3><p>${tr(d)}</p></div>`).join('')}</div>
  </div></section>`;
}
