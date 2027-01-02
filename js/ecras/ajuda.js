/* Gaming Tool · Ecrã Ajuda: índice no topo e cartões agrupados pela ordem do menu. */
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
  /* [id, título, cartões [título, texto], extra antes dos cartões] */
  const groups = [
    [
      'comecar',
      'Começar · o ciclo de jogos',
      [
        [
          'Dias jogados, não dias de calendário',
          'O bloco só avança nos dias em que registas o jogo principal. Se num dia não jogares, o bloco não perde esse dia: continua quando voltares.'
        ]
      ],
      `<div class="cyc" style="margin-top:0"><div class="hsteps">${steps.map(([n, t, d]) => `<div><span class="num">${n}</span><b>${tr(t)}</b><p>${tr(d)}</p></div>`).join('')}</div></div>`
    ],
    [
      'hoje',
      'Hoje',
      [
        [
          'Joguei hoje',
          'Mostra o jogo principal do bloco, o dia em que estás e onde ficaste. Carrega em <b>Joguei hoje</b> no fim de cada sessão: regista os minutos, o progresso (ex.: “Missão 5 · 38%”) e uma nota de retoma. Se te enganares, usa <b>Editar registo</b> ou <b>Anular</b>.'
        ],
        [
          'Cronómetro',
          '<b>▶ Começar a jogar</b> está ao lado do “Joguei hoje”, no jogo principal e no secundário. O tempo continua a contar mesmo que feches a página ou mudes de dispositivo, e aparece no topo de todos os ecrãs. <b>Parar e registar</b> preenche os minutos; o tempo em pausa não conta. Se passar da meia-noite, o tempo reparte-se pelos dois dias: o de ontem fica logo registado e confirmas o de hoje.'
        ],
        [
          'Jogo secundário',
          'Para quando te apetece outra coisa, como Dune Awakening ou Fortnite. Podes ter até 5 ativos e registar vários por dia. Contam só para as estatísticas, nunca para os blocos.'
        ],
        [
          'Jogo avulso',
          'Jogaste um bocado de um jogo que não é principal nem secundário? Carrega em <b>+ Registar jogo avulso</b>, por baixo dos dois cartões. Escreve o nome (sugerimos avulsos, Quero jogar e terminados), os minutos e uma nota. Conta para as estatísticas, o calendário e as sessões, nunca para os blocos, e não ocupa vagas.'
        ],
        [
          'Outras ações',
          'Por baixo do jogo principal: <b>Terminei o jogo</b> tira-o do ciclo e passa ao seguinte. <b>Passar a vez</b> salta o resto do bloco sem terminar o jogo: ele volta mais tarde.'
        ],
        [
          'Adiantar um dia',
          'Se no mesmo dia também jogares outro jogo da fila principal, usa <b>Também joguei… (adiantar)</b>: esse dia conta para o próximo bloco desse jogo, que fica mais curto, e ganhas 1 joker.'
        ],
        [
          'Próximos blocos e notícias',
          'Por baixo vês os jogos seguintes e o dia em que cada um começa, se jogares todos os dias. As notícias mostram 1 por jogo; <b>+1 notícia</b> abre as restantes. Escolhe quantas queres por jogo nas Preferências (0 desliga).'
        ],
        [
          'Aviso de 24 horas',
          'Se passarem mais de 24 horas sem registares nenhum jogo, aparece um aviso no topo da página. Podes desligá-lo nas Definições.'
        ]
      ]
    ],
    [
      'jokers',
      'Jokers',
      [
        [
          'Como se ganham',
          '<b>+1</b> ao adiantar um dia de outro jogo da fila (no Hoje, “Também joguei…”). <b>+1</b> a cada 7 dias seguidos de jogo: 7, 14, 21…'
        ],
        [
          'Como se gastam',
          '<b>Salvar a sequência</b>: se ontem não jogaste, o Hoje oferece usar 1 joker para ontem contar nos dias seguidos. <b>Estender o bloco</b>: no último dia do bloco, +1 dia ao jogo principal (até 2 por bloco).'
        ],
        [
          'Onde os vês',
          'O saldo está ao lado da saudação no Hoje. O histórico (+1 / −1) aparece nas Estatísticas. Os dias salvos ficam marcados com 🃏 no Calendário. Um dia salvo conta para os dias seguidos, mas não para os blocos nem para as horas.'
        ]
      ]
    ],
    [
      'pc',
      'App do PC',
      [
        [
          'O que faz',
          'Uma app opcional para Windows que fica junto ao relógio, vê que jogos estão abertos e conta o tempo (sem contar o tempo parado). Só lê a lista de programas abertos: não mexe nos jogos nem no anti-cheat. Precisa da conta Gaming Tool.'
        ],
        [
          'Ligar o PC',
          'Em Definições › App do PC, descarrega a app e abre-a. Se o Windows mostrar “O Windows protegeu o seu PC”, carrega em <i>Mais informações › Executar mesmo assim</i>. A app mostra um código de 6 algarismos e abre o site com ele escrito: carrega em <b>Ligar</b>. Arranca sozinha com o Windows.'
        ],
        [
          'Rever o que foi detetado',
          'Nada entra sozinho. Quando o PC deteta sessões, aparece uma faixa no Hoje: <b>Rever</b> mostra cada sessão com o dia, as horas e o tempo ativo, e tu escolhes: pôr os minutos no registo, trocar os minutos de um registo, associar um programa desconhecido a um jogo, registá-lo como jogo avulso (com o nome que escolheres) ou ignorar. O executável de cada jogo também se muda em Fila › Editar. Uma sessão que passe da meia-noite aparece dividida, uma parte por dia.'
        ],
        [
          'Um jogo não foi detetado?',
          'A app reconhece os jogos com executável em Fila › Editar e os que estão em pastas de jogos (Steam, Epic, Games, Jogos…). Carrega no ícone junto ao relógio e em <b>Abrir o registo</b>: mostra os jogos detetados, as sessões ignoradas e os programas que a app viu e não reconheceu. Copia o nome do executável para Fila › Editar. O registo fica só no teu PC.'
        ]
      ]
    ],
    [
      'fila',
      'Fila',
      [
        [
          'Adicionar e ordenar',
          '<b>+ Adicionar jogo</b> abre o formulário (Esc fecha): principal ou secundário, plataforma e dias por bloco. O ciclo tem no máximo 5 jogos principais. Ordena-o com as setas: cada jogo mostra quando termina ou começa. <b>Editar</b> muda o nome, a plataforma, os dias, o estado ou põe um jogo a jogar já.'
        ],
        [
          'Secundários e terminados',
          'Os secundários mostram quando os jogaste pela última vez e as horas. Os terminados mostram a data, como acabaste, as horas e a nota; com mais de 3 aparece “Ver todos”.'
        ],
        [
          'Avulsos',
          'Os jogos registados como avulso ficam numa secção que abre e fecha, com a última vez e as horas. Podes passá-los a secundário ou a principal (até ao limite de 5) com o histórico todo, ou pô-los em Quero jogar. Quando acabares um, carrega em <b>Terminei o jogo</b> (aqui ou no Hoje) para o pores na prateleira.'
        ],
        [
          'Quero jogar',
          'Por baixo de tudo, guardas os jogos que queres jogar a seguir, com uma nota se quiseres. Usa <b>Pôr na fila</b> para os passar a principal ou secundário. Quando terminas um principal, sugerimos o primeiro da lista.'
        ]
      ]
    ],
    [
      'calendario',
      'Calendário',
      [
        [
          'Blocos e previsão',
          'Cada bloco é uma barra na cor do jogo: cheia nos dias jogados, tracejada nos dias previstos se jogares todos os dias. O ponto prateado é o secundário e o “–” marca um dia passado sem jogo.'
        ],
        [
          'Detalhe do dia',
          'Clica num dia para ver e editar os registos desse dia. No telemóvel, o ecrã desce sozinho até ao detalhe. Por baixo tens o resumo do mês: dias com jogo, blocos concluídos e horas.'
        ]
      ]
    ],
    [
      'sessoes',
      'Sessões',
      [
        [
          'Histórico por jogo',
          'Escolhe um jogo (no telemóvel, no seletor “Jogo”) para ver o tempo total, a média por sessão e cada sessão, agrupada por bloco (nos secundários, por mês). Podes editar aqui qualquer registo antigo.'
        ],
        [
          'Ficha de fim de jogo e prateleira',
          'Ao terminar um jogo abre uma ficha: dá-lhe uma nota de 1 a 10, diz se terminaste a história ou a 100% e escreve uma frase. A ficha aparece no topo do detalhe do jogo, com <b>Editar ficha</b>, e os terminados ficam na <b>Prateleira</b>, no fim do ecrã Sessões.'
        ]
      ]
    ],
    [
      'estatisticas',
      'Estatísticas',
      [
        [
          'Resumo',
          'Escolhe <b>Mês</b>, <b>Ano</b> ou <b>Sempre</b> (com as setas para mudar de mês ou de ano): horas jogadas, dias com jogo, dias seguidos e recorde, jogos terminados, jokers e dias e horas por jogo. Guarda-o como imagem para partilhar. Nos primeiros dias de cada mês, o Hoje mostra o resumo do mês anterior.'
        ],
        [
          'Atividade',
          'O mapa mostra as últimas 12 semanas: quanto mais vermelho, mais tempo jogaste. Ao lado estão os Jokers e a Prateleira resumida.'
        ]
      ]
    ],
    [
      'dados',
      'Conta e dados',
      [
        [
          'Os teus dados',
          'Escolhes onde ficam em Definições › Onde ficam os dados: na tua <b>conta</b> (email ou Google, guardada numa base de dados Firebase; cada conta só vê os seus jogos), num repositório privado teu no <b>GitHub</b> ou numa <b>pasta do PC</b>. Em qualquer caso tens <b>Exportar cópia</b> e <b>Importar cópia</b>; com conta, também podes <b>Sair</b> ou <b>apagar a conta e todos os dados</b>.'
        ],
        [
          'Língua e Definições',
          'Muda entre PT e EN no topo de qualquer ecrã ou no fim das Definições. A roda dentada abre as Definições: conta, preferências (o teu nome, dias por bloco, notícias, plataforma, aviso) e onde ficam os dados.'
        ]
      ]
    ]
  ];
  return `<section class="band"><div class="wrap">
  <div class="shead"><h1>${tr('Ajuda')}</h1><span class="mut">${tr('Como funciona a Gaming Tool')}</span></div>
  <nav class="hidx" aria-label="${tr('Índice da ajuda')}">${groups.map(([id, t]) => `<button type="button" data-a="hgo" data-id="${id}">${tr(t.split(' · ')[0])}</button>`).join('')}<button type="button" data-a="hgo" data-id="versoes">${tr('Versões')}</button></nav>
  ${groups
    .map(
      ([id, t, cards, extra]) =>
        `<section class="hgrp" id="h-${id}"><h2>${tr(t)}${id === 'jokers' ? ' ' + JK : ''}</h2>${extra || ''}<div class="hcards">${cards.map(([ct, d]) => `<div class="card"><h3>${tr(ct)}</h3><p>${tr(d)}</p></div>`).join('')}</div></section>`
    )
    .join('')}
  <section class="hgrp" id="h-versoes"><h2>${tr('Versões')}</h2><div class="hcards">${verCards()}</div></section>
  </div></section>`;
}
