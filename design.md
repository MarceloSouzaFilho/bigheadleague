# Big Head League · desenho técnico

## Decisões de jogo

Arcade lateral de uma arena. Ler o arco da bola, decidir entre proteger a meta e adiantar o salto, acertar o chute ou recuperar a posição. A escolha custa tempo no ar e intervalo até o próximo chute. Os dois atletas usam as mesmas regras, com valores definidos pelos [atributos individuais](characters.md). A linha de gol só vale quando a bola inteira passa sob a barra. Um gol no último passo entra no placar antes do resultado. O evento final prevalece sobre a celebração. Aos 90 segundos, 2–1, 0–1 e 1–1 levam respectivamente a Victory, Defeat e Draw. Todos oferecem revanche e saída.

## Organização

- public/main.js integra RAF, telas, relógio visual, foco, pausa, reinício e efeitos. Acumula até 100 ms de atraso por quadro e descarta o excesso para evitar rajadas após travamentos. Em máquinas lentas o relógio simulado pode atrasar. O DOM expõe botões e placar. words.js concentra rótulos em inglês e type.js desenha letras de grade 5×7. Para traduzir, adaptar o alfabeto e comprimentos.
- input.js associa teclas e ponteiros por ID. ai.js emite os mesmos quatro comandos. A IA estima arco balístico curto sem rebotes, aplica erro com gerador determinístico e alterna ataque, recuperação, defesa, interceptação, salto e chute.
- engine.js cria partidas por semente e avança countdown → playing → goal → countdown ou ended, emitindo eventos de impacto e fase. entities.js recria bola, jogadores e memória de IA em cada saída de bola. A pausa suspende os passos. Apenas os IDs da seleção são lembrados no navegador quando permitido.
- physics.js integra jogadores, separa os corpos, resolve o impulso frontal uma vez, move a bola em subpassos, corrige penetração, restitui velocidade normal relativa, limita velocidade e valida gols. Cada subpasso percorre até um terço do raio por integração. Não há resolução contínua exata.
- scenery.js armazena cenário em Canvas. sprites.js anima poses a partir de movimento, chute e resultado. art.js compõe em 960×540 e remove partículas expiradas. ball.js desenha a bola em 64 orientações. A arquibancada reage durante a comemoração. audio.js combina seis amostras pré-carregadas após interação e limita síntese local a 12 vozes iniciadas por gesto. Redução de movimento suprime partículas e animação decorativa.
- O servidor local injeta debug.js só com --debug. O arquivo HTML único inclui os módulos públicos em um mapa de importação embutido. Hospedagem usa os arquivos versionados de public, excluindo sounds-raw/. Veja a [revisão da partida](match/review.md).

## Ajustes em public/config.js

O eixo y cresce para baixo. Comprimentos são pixels lógicos, tempos em segundos, velocidade em px/s e aceleração em px/s². Massa relativa. Reinicie após editar. Não altere dt sem repetir os testes de cadência.

| Grupo | Efeito |
|---|---|
| match | duration conta só jogo ativo. countdown vale no início, restartCountdown após goalCelebrationDuration. |
| arena | width, floor, goalDepth, barY e barRadius definem limites. spawnX e dropY definem reinício. Mudanças de geometria exigem sincronizar arte. |
| player | moveSpeed, acceleration e deceleration regulam corrida. airControl multiplica aceleração no ar. jumpForce²/(2×gravity) estima altura de 128 px. mass controla transferência de impulso. head/body Radius e Offset representam colisores a partir dos pés. stats aplica os multiplicadores individuais sobre as bases. |
| player.kick | kickOffset e kickRange definem um semicírculo frontal de 65 px. kickForce dividido pela massa da bola gera velocidade. kickLift eleva a trajetória. kickWindow de 0,115 s dentro de kickDuration de 0,19 s. kickCooldown de 0,34 s entre tentativas. |
| ball | radius, mass, gravity e maxSpeed regulam trajetória. restitution, headBounce e bodyBounce modulam rebote. groundFriction e airResistance são taxas por segundo. stopBounce e soundThreshold são limiares de velocidade. roofPush acelera saída de cima da rede, squeezeLift e contestSpeed desfazem disputas. |
| ai | reactionTime e decisionInterval controlam atraso e frequência. predictionTime limita previsão. positioningError, defendX, jumpDistance, jumpHeight e tolerance são distâncias ou coordenadas. aggression e kickAccuracy são probabilidades entre 0 e 1. Para outras dificuldades, trocar o conjunto inteiro mantendo a interface de comandos. |

Para comparar versões use as mesmas sementes e estratégias de tests/qa.test.mjs. Priorize tempo entre gols, equilíbrio entre avançar e defender, fluidez e opinião de iniciantes antes de mudar dificuldade. Não extrapole vitórias de bots para pessoas.
