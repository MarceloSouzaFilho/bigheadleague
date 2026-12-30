# Big Head League · Revisão da experiência de partida

[Comparação da bola](ball.png) · [Reação da torcida](crowd.gif)

## Direção da bola

A revisão comparou as referências oficiais de [Istambul 2023](https://www.uefa.com/uefachampionsleague/news/027f-1779a6e4c880-13c4840a9135-1000--official-2023-uefa-champions-league-final-ball-unveiled/) e [Londres 2024](https://www.uefa.com/uefachampionsleague/news/028a-1a2990520e18-e7082ad02f17-1000--adidas-unveils-the-official-2024-uefa-champions-league-final/). Da primeira veio a ideia de combinar azul e detalhes metálicos. A segunda sugeriu avaliar uma cor quente entre as estrelas. A 30 pixels, motivos internos complexos competiriam com a leitura da trajetória.

A proposta de miolo âmbar ficou menos distinta sobre branco no estudo de arte. A escolha conjunta foi um miolo índigo com acento dourado, painéis nas bordas e luz fixa no alto à esquerda. A prancha compara a grade antiga de 16 pixels ajustada ao diâmetro de jogo por arredondamento e a grade nova de 30 pixels. O detalhe superior é ampliado dez vezes. A faixa inferior mostra oito ângulos, primeiro a 3× e depois no tamanho lógico. Todos os elementos foram desenhados com código do jogo, sem símbolos oficiais.

Na primeira proposta, a 60 Hz e cerca de 1.131 px/s, o giro por quadro se aproximava de 72°, repetição aparente de uma estrela de cinco pontas. Após a crítica, a arte reduziu a velocidade angular visual em 2,5 vezes. A 1.200 px/s e 60 Hz o avanço teórico é de 0,533 rad por quadro antes da quantização. Abaixo de 60 Hz pode haver saltos de orientação. O giro ilustra o deslocamento horizontal e não modela a rotação física da bola.

## Testes independentes

Windows e Node 22.13.1. Executar `node --test tests/match.test.mjs` na raiz do jogo. Revisão inicial com prefixos SHA-256 1E62A116 em ball.js, 4A65EC7F em art.js e 4F31801D em scenery.js. Cinco casos aprovados.

| Cenário | Observação |
| --- | --- |
| Gols seguidos e reinício | Um de cada lado. Só os dois passos ativos consumiram tempo. Nova partida sem marcador residual durante a comemoração. |
| Último instante | Após 10.799 passos ativos, a bola cruzou a linha no último passo. Gol antes do apito final, nos dois lados, sem novo evento nos 240 passos seguintes. |
| Duração | Alteração isolada para 2 segundos em memória. A contagem de 3 segundos se manteve e o segundo jogo herdou os 2 segundos. |
| Bola | 64 orientações distintas com a mesma máscara, mantendo raio de 15 pixels e ocupação das quatro extremidades. |
| Torcida | Em Canvas simulado, reação mesmo ao receber gol e fim juntos, redução de atividade no fim e retorno à superfície estática. Reinício, menu e movimento reduzido cancelaram a reação. Após aquecimento, 100 comemorações reutilizaram as superfícies sem criar Canvas ou alterar a simulação. |

A regressão de partida, áudio e regras com `node --test tests/match.test.mjs tests/audio.test.mjs tests/qa.test.mjs tests/unit.test.mjs` passou em 22 de 22 casos.

## Como ler a demonstração

O GIF usa 32 quadros de 960 × 540 produzidos em Chrome pelo desenho do jogo, com Bolt e Ember, semente 123 e evento de gol controlado no segundo quadro. A reposição começa no quadro 30. O exemplo concentra a atenção na arena e dispensa a camada de menus e placar. A mudança de cor nos refletores decorre da paleta de 256 cores do GIF.

O intervalo entre quadros é de 50 ms. O primeiro e o último receberam 500 ms extras para facilitar a comparação, totalizando 2,6 s na demonstração. O intervalo de comemoração real permanece em 1,4 s. Os 32 quadros foram decodificados após a exportação.

Na faixa da arquibancada entre as linhas 280 e 389, houve 1.696 pixels diferentes da base ao disparar o gol, 45.932 após 300 ms e 2.431 ao final da sequência. Essa faixa inclui confetes e parte dos jogadores. A medida indica a intensidade da mudança visual, sem contar torcedores individuais. A volta à superfície estática foi confirmada separadamente pelos testes.

## Custo e som

Em Node com coleta explícita de lixo após cada jogo, a semente 0 serviu para aquecimento e as sementes 1 a 10 completaram partidas de 90 segundos. A cada quadro, dois passos da simulação e uma chamada de desenho com Canvas simulado. Para o primeiro passo i de cada par, movimento à direita quando i % 350 < 200, chute a cada 90 e salto a cada 136 passos. Nos 71.064 quadros medidos, tempos de CPU observados pelo relógio monotônico em ms de 0,047 na mediana, 0,099 no p95 e 0,300 no p99. A memória do heap após coleta variou de 7.024 a 7.064 KiB nas dez partidas. O ensaio não inclui o custo de pintar pixels, GPU e áudio, nem prova ausência de vazamentos.

A leitura dos WAVs tratados indicou 0,448 s no apito inicial e 1,087 s no final. A torcida dura 2 s, com cauda que atravessa os primeiros 0,6 s da contagem de reposição de bola. O chute tem 0,315 s e o travessão 0,993 s. A corrida dura 2,643 s por volta e mediu −37,5 dBFS RMS antes da mixagem, cerca de 14 dB abaixo do chute. O pico mais alto medido foi −3,5 dBFS no travessão. As medidas indicam folga nos arquivos individuais. A percepção simultânea em alto-falante de celular e a fadiga após jogos consecutivos requerem avaliação humana.

## Tratamento por evento

Os cinco MP3 fornecidos ficaram intactos em public/sounds-raw/. O guia encontrado chama-se sounds-guide.md. A decodificação pelo Web Audio e a edição em PCM produziram seis WAVs mono de 24 kHz e 16 bits, com 359.592 bytes ao todo. Cada recorte recebeu rampas suaves e ajuste pelo maior RMS em 50 ms, com teto de amplitude de 0,82. Os ganhos da última coluna são aplicados no jogo.

| MP3 de origem | Evento e WAV | Trecho em segundos | Entrada e saída em ms | Ganho |
| --- | --- | --- | --- | --- |
| REFEREE-WHISTLE-SOUND-EFFECT | Abertura, start | 1,226–1,674 | 4 / 35 | 0,72 |
| REFEREE-WHISTLE-SOUND-EFFECT | Fim, end | 2,068–3,155 | 5 / 42 | 0,76 |
| running-on-grass | Deslocamento no chão, run | 2,622–5,265 | 12 / 18 | 0,80 |
| soccer-call-bounces | Contato do chute, kick | 0,745–1,060 | 2 / 55 | 0,88 |
| soccer-goal-post | Travessão, bar | 1,062–2,055 | 2 / 225 | 0,77 |
| goal-crowd | Gol dos dois lados, goal | 3,000–5,000 | 25 / 700 | 0,78 |

As janelas do apito no guia se sobrepõem. O ataque isolado em 1,23 s abre o jogo e a sequência a partir de 2,08 s encerra. A reposição após gol fica sem apito. A análise encontrou três ataques na gravação de chute e um principal na trave. Ambos ficaram com um impacto por acionamento.

Uma interação habilita o contexto e inicia a decodificação. O jogo reutiliza os buffers. Há um loop compartilhado pelos atletas, com interrupção na pausa. Eventos iguais dentro de 55 ms são agrupados, com saída de 22 ms ao substituir uma fonte. O compressor comum tem limiar de −7 dB e razão de 10 para 1. Pulo, pouso e quique mantêm o som sintetizado. Se gol e fim coincidirem, ouvem-se torcida e apito, sem vinheta adicional.

## Integração

A branch feature/match-experience-polish partiu da main atualizada em 6619e12 e avançou até cb9f681 para incluir o jogo, ausente na main. O commit 04cfc62 concentra a implementação. Direção coordenou integração e edição dos MP3. Engenharia cuidou de tempo e áudio. Arte e testes colaboraram na bola e na comemoração. A partida usa config.match.duration também na ajuda. A IA usa intervalos de decisão e previsão, sem dependência dos antigos três minutos. O motor, as colisões e os atributos permaneceram intactos. O HTML preserva o catálogo offline anterior com dois ativos. A versão web mantém o catálogo versionado. As edições locais do painel ficaram fora do commit.

A suíte completa passou em 43 de 43 casos, incluindo servidor, editor, seleção, áudio, correspondência binária entre WAVs web e offline e bloqueio dos MP3 brutos no servidor local.

## Navegador e próximos testes

Chrome headless, Windows, HTTP local a 960 × 540. O placar abriu em 1:30, a pausa congelou o relógio e encerrou os passos, a retomada avançou a contagem e o reinício restaurou 0–0 e 1:30. Após um gol induzido para a captura, o jogo continuou em tempo real até 4–16 e 0:00, com apito final. Os 20 gols somaram 48 segundos de comemorações e reposições além dos 90 segundos ativos e da abertura de 3 segundos. O resultado com jogador parado serve para testar o relógio, sem avaliar dificuldade.

A instrumentação mediu 140,98 chamadas de quadro/s em jogo e 140,97 durante gols, p95 de 7,4 ms nos dois estados. O heap JavaScript após coleta foi de 2,29 MB antes do gol a 2,90 MB no resultado, incluindo os registros de quadros e áudio. As duas superfícies de arquibancada de 480 × 270 acrescentam aproximadamente 1 MiB de pixels RGBA. Os números de callbacks não medem apresentação física na tela.

No arquivo offline em Chrome com toque emulado a 844 × 390, a mesma sequência de pausa, retomada e reinício funcionou. O primeiro gol acionou o clipe de 2 s e exibiu 1–0. Depois da reposição, o teste posicionou a bola para marcar no último passo. O placar fechou em 2–0 com torcida e apito iniciados no mesmo quadro. As capturas confirmaram a leitura do placar e dos controles. O registro de Web Audio confirma o acionamento, sem medir latência dos alto-falantes.

Antes de publicar, confirmar direitos de distribuição dos MP3 fornecidos e ouvir três partidas seguidas em Android e Safari no iPhone, com e sem fone. Avaliar fadiga dos passos, destaque do chute e possível inversão aparente do giro em aparelhos de menor taxa de quadros. Verificar com jogadores se o tempo total agrada em partidas de muitos gols antes de propor outro ajuste.
