# Big Head League · Guia visual dos personagens

## Direção

A graça do duelo começa antes do apito. Bolt mostra os dentes e projeta as mechas para trás. Ember mantém o sorriso fechado sob uma faixa e uma coroa de cachos. A leitura vem da silhueta e do olhar, mesmo se o uniforme mudar.

A exploração combinou duas propostas. A primeira privilegiava volumes arredondados, olhos grandes e uma cabeça ocupando cerca de 70% da altura. A segunda previa uma mandíbula angular, rosto um pouco menor, recortes de luz e mais espaço para o uniforme. O estudo híbrido preservou os olhos da primeira e os planos de luz da segunda. A grade original oferece espaço para a expressão sem exigir outra escala ou outro ponto de contato com a bola.

## Referências e decisões

| Estudo | Aplicação original |
| --- | --- |
| [River City Girls, galeria do estúdio](https://wayforward.com/games/river-city-girls/) e [cena de combate](https://www.washingtonpost.com/video-games/reviews/river-city-girls-review/) | Distribuir o peso da franja de maneira assimétrica e manter os punhos legíveis diante do cenário. |
| [Pixel Art Class, Introduction to Portraits](https://www.youtube.com/watch?v=3PQdx3o7gJA) | Pensar o penteado como massas de cabelo. Desenhar os reflexos depois de definir o rosto e sua silhueta. |
| [Saint11, tutoriais de pixel art](https://saint11.org/blog/pixel-art-tutorials/) | Explorar pequenas mudanças de pose na espera e manter uma âncora comum entre quadros. |
| [Metal Slug, galeria comemorativa](https://www.snk-corp.co.jp/us/anniversary/metalslug30th/) | Priorizar gesto claro de braços e pernas, mesmo em uma figura compacta. |

Os dois últimos estudos vieram da revisão conjunta. Os desenhos são originais, definidos por código em [sprites.js](../public/sprites.js). Nenhum recurso gráfico dessas obras entra no jogo.

## Construção

- A célula do preview mede 48 × 64 pixels. Em repouso, o pivô fica em (24, 62), entre as chuteiras. No espaço local do desenho, o topo equivale à linha 0 e os pés à linha 52. O espaço acima acomoda pulos e comemorações.
- A cabeça com cabelo ocupa até 36 das 52 linhas visíveis. Os olhos começam nas colunas 16 e 30, com larguras de 12 e 8 pixels. Deixe uma faixa de pele entre a franja e o arco da sobrancelha. A mecha central pode descer entre os olhos.
- O contorno ameixa `#191433` delimita a silhueta. O branco quente `#fffaf0` marca a esclera e os cadarços. A pupila recebe um reflexo branco de 2 × 2 pixels e uma luz fria inferior. A pele mistura a cor escolhida com `#9a2344` na sombra e `#fff4c2` na luz.
- O cabelo usa a base configurada, sombra ameixa, luz violeta e pequenos recortes quentes. Evite clarear todos os cachos igualmente. A cor da íris, da barba, do calção, das meias e das chuteiras continua independente. Use cores de uniforme com luminâncias diferentes para preservar o desenho ao reduzir.
- Pinte a massa traseira do cabelo longo, pernas e chuteiras, calção, camisa, braços, mãos, rosto, olhos, barba, boca e cabelo frontal nessa ordem. O espelhamento ocorre no conjunto. O cabelo frontal acompanha a oscilação do rosto. O traseiro fica atrás dos ombros.

## Componentes e movimento

O [catálogo](../public/components.json) mantém os identificadores anteriores. Há oito silhuetas de cabelo, cinco olhares, seis opções de barba incluindo rosto liso, dois corpos e dois formatos de cabeça. As quatro camisas usam códigos gráficos diferentes.

| ID | Forma |
| --- | --- |
| `stripes` | Duas faixas verticais e luz central |
| `sash` | Faixa diagonal do quadril ao ombro |
| `hoops` | Duas faixas horizontais |
| `split` | Metades contrastantes e pequeno emblema |

O gesto é calculado pelo tempo e pelo estado da partida. A corrida troca entre seis poses a 14 quadros por segundo. A espera desloca o tronco um pixel e inclui uma piscada. O chute estende a perna da frente. A queda levanta os braços. A comemoração e a vitória usam amplitudes diferentes. A derrota abaixa o rosto e as mãos. O desenho não altera colisões.

Para acrescentar um estilo, desenhe primeiro sua silhueta em coordenadas inteiras. Use retângulos ou uma máscara fixa de vértices em `paint`. A função guarda somente os trechos horizontais de cada máscara, sem multiplicar arquivos por cor ou personagem. Adicione o identificador no catálogo e confira a opção no editor. Compare as duas direções e verifique os extremos de movimento. Na pasta do jogo execute `node --test tests/characters.test.mjs`.

## Refinamento

No primeiro estudo, as pontas do cabelo se confundiam com a torcida, as sobrancelhas tocavam a franja e os dois rostos tinham o mesmo sorriso. A revisão separou as áreas de pele, deslocou mechas, variou a luz dos cachos e recuou o olho distante. A gola em V, o polegar e a separação entre calção e meias reforçam a pose. O corte curto ficou rente à cabeça e o penteado lateral ganhou uma ponta elevada.

Em telas pequenas, a barba curta e o cavanhaque perdem parte dos detalhes. Cores quase iguais reduzem o contraste entre as peças. A seleção de cores é livre. Antes de ampliar o catálogo, vale comparar novas opções no gramado e em um aparelho físico com brilho baixo.

## Segunda rodada · Expressão e movimento

Na [comparação de expressões de MapleStory](https://www.inven.co.kr/board/maple/2299/9060425), os mesmos traços permitem ler emoções diferentes. A [descrição técnica de um cliente independente](https://deepwiki.com/ryantpayton/MapleStory-Client/5.1-character-system) separa postura e expressão. A [discussão sobre sorrisos](https://forums.maplestory.nexon.net/discussion/20198/map-and-d-to-f4-instead-of-f3) motivou o teste do canto da boca junto à sobrancelha. Aqui, todos os desenhos e tempos são próprios.

### Direção de atuação

| Perfil | Gesto e sinal | Instante de referência |
| --- | --- | --- |
| Bolt | Abre o sorriso, ergue o punho de trás e fecha só o olho próximo por 210 ms | 1,10 s de um ciclo de 4,02 s |
| Ember | Assume a guarda com punhos em alturas diferentes e levanta uma sobrancelha ao sorrir de lado | 1,60 s de um ciclo de 4,11 s |
| Intenso | Cerra os dois punhos, aperta as sobrancelhas e grita | Do meio ao fim do primeiro segundo |
| Tranquilo | Solta os braços e expira com olhos fechados e lábios arredondados | Do meio ao fim do primeiro segundo |

O perfil usa os estilos já cadastrados. Espetado e cacheado priorizam piscadela e guarda. Depois vêm olhar bravo ou moicano para o grito, olhar relaxado ou cabelo longo para o suspiro. Nos demais casos o identificador escolhe um dos quatro gestos. O identificador também modula respiração, duração e início do gesto. Atletas podem compartilhar uma família de poses. O tempo local começa neutro e a ação da partida interrompe o gesto imediatamente. O chute ganha uma boca aberta, a vitória arqueia os olhos e a derrota mostra lágrimas.

### Movimento secundário

Antes da pose, o tronco prepara o movimento em sentido contrário. As pontas invertem a direção 130 ms depois do início do gesto e ainda oscilam após a volta do punho. A simulação visual usa o tempo absoluto recebido pelo desenho. A mesma postura pode ser inspecionada sem reproduzir os quadros anteriores.

O penteado é desenhado em faixas de um pixel com desvio horizontal de até dois pixels. A raiz frontal permanece presa a partir da linha 13, ou 15 no corte curto. A massa traseira longa ganha mobilidade abaixo da linha 21. A faixa dos cachos continua alinhada à testa. O movimento responde à corrida, à subida, à queda e ao chute. O cabelo curto se move menos que as pontas longas.

Na revisão, os cotovelos retos deram lugar a mangas inclinadas com punhos em primeiro plano. O sorriso foi encurtado para preservar a linha da mandíbula. Uma varredura da espera detectou um pixel fora da célula no cabelo espetado. Após ajustar o limite da raiz, 20.400 desenhos ficaram dentro da grade, combinando oito cabelos, cinco olhares, duas direções e 255 instantes a 60 Hz. Esse ensaio verifica os limites do desenho e não mede a taxa de quadros de um dispositivo.
