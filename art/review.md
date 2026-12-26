# Big Head League · Revisão dos personagens

## Segunda rodada · Expressão e movimento

[Comparação animada com f882890](idle.gif) · [Sequência dos quatro gestos](motion.png)

O GIF de 800 × 576 coloca a versão anterior à esquerda e a revisão à direita. As duas colunas usam o mesmo tempo, sem a defasagem entre jogadores do menu. A duração de 4,15 s permite ver uma ocorrência de cada gesto. A cada repetição, o comparativo reinicia os dois relógios. Foram decodificados 64 quadros, incluindo a consolidação de quadros idênticos em intervalos de 50 ms. A prancha reúne 24 poses a 3× com o instante indicado em milissegundos. As duas peças usam exclusivamente os desenhos e a tipografia do jogo.

### Referência e crítica

A pesquisa de MapleStory passou pela [folha de poses de Kino](https://www.spriters-resource.com/pc_computer/maplestory/asset/22057/), pela [discussão sobre expressões no fórum da Nexon](https://forums.maplestory.nexon.net/discussion/20198/map-and-d-to-f4-instead-of-f3) e pelo [guia de estados de MapleStory Worlds](https://maplestoryworlds-creators.nexon.com/en/docs/?postId=686). O aspecto útil para o futebol foi comunicar intenção com uma mudança curta de expressão sem deslocar os pés. Uma boca isolada pode parecer confiante ou triste. O olhar e a postura ajudam a resolver a ambiguidade.

No primeiro estudo, Bolt levantava o braço em ângulo reto e a boca tocava o contorno do rosto. A mão de Ember parecia separada da manga. A revisão inclinou os antebraços, reduziu o sorriso e abriu espaço para a boca de Jade no suspiro. Nas capturas do menu, a piscadela de Bolt e a guarda de Ember distinguem os jogadores mesmo com os braços erguidos ao mesmo tempo. O punho é a pista mais visível em tamanho reduzido. A movimentação das pontas do cabelo funciona como detalhe secundário.

### Revalidação

Com sprites.js 8B5C59A5, o comando de testes da primeira rodada passou em 32 de 32 casos. Os três novos testes em art.test.mjs verificam o fechamento de um ou dois olhos e a interrupção da piscadela por corrida, salto ou chute, a estabilidade das chuteiras por 4,5 s em oito estilos a 30 e 60 Hz e a mudança do perfil das pontas em quatro cortes. O teste de limites revelou um pixel fora da borda esquerda durante a inclinação de Bolt. A arte corrigiu a amplitude e a repetição passou sem alterar a expectativa.

O relógio de cada personagem e a aparência determinam o gesto. Personagens do mesmo estilo podem compartilhar o gesto e ter ritmos diferentes. A simulação das cadências verifica poses coincidentes, sem medir o desempenho de um dispositivo físico.

## Primeira rodada · Forma e acabamento

[Comparação com a base 191f4eb](comparison.png) · [Prancha de componentes](showcase.png) · [Guia visual](guide.md)

Os dois PNGs são composições originais da tipografia e do desenho por código do próprio jogo. A comparação repete o repouso em 0,15 s, com pivô nos pés, ampliação inteira de 6×, escala nativa e silhueta monocromática. A segunda prancha mostra Bolt e Ember com duas combinações fictícias para explorar outras paletas. Jade e Rush são rótulos da prancha e não alteram o catálogo. Cada linha de componentes varia uma escolha por vez.

## Pesquisa e decisões

- [River City Girls, WayForward](https://wayforward.com/games/river-city-girls/) aproxima combate em pixels e expressividade de anime. A pergunta para este jogo foi como sugerir uma atitude sem depender de um retrato ampliado. Priorizamos inclinação das sobrancelhas, brilho da íris e direção da franja.
- [Metal Slug, SNK](https://www.snk-corp.co.jp/us/anniversary/metalslug30th/) destaca o humor nos gestos dos personagens. Aqui observamos as mãos e a distância entre as chuteiras para avaliar se a ação continua clara quando o rosto é pequeno.
- [Pixel Art Tutorials, Saint11](https://saint11.org/blog/pixel-art-tutorials/) reúne estudos de retrato, repouso e corrida. Adaptamos a ideia de verificar cada gesto na grade nativa, observando a estabilidade do olhar durante a oscilação do tronco.

A pesquisa orientou critérios de desenho. Nenhuma imagem de terceiros entrou nas pranchas ou no jogo.

## Crítica e refinamento

Na base, as pupilas retangulares e os sorrisos quase idênticos deixavam a cor do uniforme fazer boa parte do trabalho. A direção de arte e a revisão compararam duas propostas de proporção, uma arredondada de olhos maiores e outra de maxilar angular com mais espaço para a camisa. O estudo híbrido manteve a grade de 48 × 64. No primeiro desenho, as pontas de Bolt formavam uma coroa regular e o cabelo engolia parte das sobrancelhas. Em voo, algumas pontas se confundiam com a arquibancada. Os cachos de Ember repetiam o mesmo reflexo e três cortes curtos pareciam quase iguais.

A segunda versão deslocou as pontas para trás, abriu espaço na testa e variou os brilhos. O cabelo curto agora acompanha o crânio, o médio tem franja central e o penteado lateral desenha uma diagonal longa. A gola, o polegar e o recorte das chuteiras tornam o gesto mais claro. O cavanhaque ainda fica próximo do nariz na expressão relaxada, mas a ponta no queixo distingue o conjunto do bigode.

## Parecer conjunto de arte e QA

| Critério | Avaliação da revisão final |
| --- | --- |
| Personalidade | Sim. Bolt sorri mostrando os dentes e Ember mantém um sorriso fechado, mais contido. |
| Influência de anime | Sim. Olho distante menor, reflexos separados da esclera e franja em mechas reforçam a perspectiva. |
| Acabamento | Sim. Cabeça, uniforme e chuteiras têm uma hierarquia de luz coerente. A leitura do gesto vem antes dos detalhes internos. |
| Diferenças de estilo | Sim. Oito cabelos, cinco olhos, seis escolhas de barba e quatro uniformes variam a geometria mantendo as mesmas cores na comparação. |
| Consistência | Sim. Mesmo pivô, peso de contorno e altura do olhar nas diferentes combinações. |
| Tela pequena | Sim nas capturas. Cachos, faixa e pontas continuam distinguíveis. O desenho fino de barba perde definição durante o salto. |
| Modularidade | Sim. A íris continua visível nas combinações testadas. Cores de luminância muito próxima ainda podem ocultar divisões da camisa. |
| Evolução | Sim. A diferença de silhueta permanece visível mesmo ao remover todas as cores. A escala lógica da partida foi preservada. |

## Evidências e limites

Revisão de sprites.js com SHA-256 iniciado em 55D85C62. Na raiz do jogo, Node 22.13.1 em Windows, 29 de 29 testes passaram neste recorte.

```sh
node --test tests/art.test.mjs tests/characters.test.mjs tests/qa.test.mjs tests/attributes.test.mjs tests/unit.test.mjs
```

O teste novo rasterizou os 3.840 arranjos de componentes em repouso nos dois sentidos, com paleta controlada. Verificou a presença da cor de olhos e igualdade pixel a pixel após desfazer o espelhamento. Outros 192 pares cobriram corrida, salto, chute aéreo e aterrissagem. A suíte de personagens complementou a verificação com cores independentes, limites da célula, comemoração, vitória e derrota. São amostras de movimento, sem varredura de todas as cores possíveis.

As capturas de Chrome incluíram seleção em 390 × 844 e 844 × 390, jogo em 844 × 390 e 960 × 540 e editor com uniforme verde, cabelo lateral e cavanhaque. O desenho continuou identificável em poses de corrida e salto sobre a torcida. A integração mediu 240 intervalos entre quadros com mediana de 7,1 ms e p95 de 7,4 ms tanto na base quanto na versão final. Esses dados de Chrome sem interface não medem desempenho em telefone físico.

Próxima avaliação sugerida em aparelho real com brilho reduzido. Comparar a identificação dos dois atacantes em lances rápidos e testar se uma camisa com tons próximos precisa de reforço de contraste. O parecer visual é interno e aguarda avaliação do responsável pelo produto.
