# Big Head League · Character Studio

## Criar o primeiro atleta

1. Na pasta que contém package.json, use Node 22.13.1 e execute `node server.js --admin`. Não há instalação de pacotes. Mantenha uma única instância aberta.
2. Acesse [Character Studio](http://127.0.0.1:4175/admin/characters). Escolha **New character** para começar do zero ou **Duplicate** para alterar uma cópia inativa. O registro só é gravado ao salvar.
3. Informe o nome, escolha corpo, cabeça, cabelo, olhos, barba e uniforme. Clique na amostra de cor para abrir o seletor nativo ou informe um valor como `#317BFF`. A apresentação das cores sugeridas depende do navegador.
4. Use o menu abaixo do preview para conferir Idle, Run, Jump, Kick e Celebration. **Flip** inverte a direção. Os sliders alteram atributos, com a soma ao lado de Attributes. Os movimentos do preview demonstram poses, a física é aplicada em partida.
5. Marque **Active in game**, clique em **Save character** e abra **Play game**. A seleção aberta no servidor local acompanha as gravações automaticamente. No jogo escolha Play, selecione e confirme cada lado, depois Start Match. As setas navegam e Enter confirma. Back ou Esc voltam uma etapa. Random sorteia apenas ativos.
6. Use **Deactivate** para retirar o atleta da seleção. **Delete** pede confirmação e remove o registro do catálogo, mantendo peças compartilhadas. **Export** baixa a última versão salva. **Import** verifica um JSON completo e, se confirmado, substitui o catálogo inteiro. Para recuperar a versão anterior, copie characters.json.bak para um arquivo com extensão .json antes de importar.
7. Pare o serviço com Ctrl+C. Para atualizar o HTML único execute `node offline.js`. Rode `node --test tests/*.test.mjs`, revise a diferença em public/characters.json no repositório do produto e versione o JSON aprovado antes de distribuir. Para hospedagem estática use apenas os arquivos versionados de **public/**, incluindo sounds/ e excluindo sounds-raw/. Não inclua os backups, o servidor, o editor ou o painel de desenvolvimento.

## Persistência e recuperação

O painel avisa as abas da mesma origem após cada gravação. O jogo consulta o catálogo ao recuperar foco e verifica a versão a cada 1,5 s enquanto visível em localhost ou 127.0.0.1. Isso cobre portas diferentes que servem a mesma pasta. Escolhas válidas permanecem na tela. Se um atleta confirmado sair da lista, confirme novamente a partir daquele lado. Com zero ativos, a seleção volta a funcionar quando um personagem é ativado. Partidas iniciadas usam uma cópia até o fim. O arquivo HTML offline e sites publicados não se conectam ao editor local.

A fonte oficial é [public/characters.json](public/characters.json). A aplicação estática usa GET via repository.js. O HTML único carrega uma fotografia dos dois JSONs incluída na geração. Nenhum deles precisa do serviço administrativo. Todo dado publicado, inclusive de inativos, pode ser lido. Não armazene dados privados. localStorage lembra apenas os dois IDs por origem, quando permitido. ID indisponível é substituído na próxima carga. Um único ativo pode enfrentar a si mesmo, com uniforme alternativo da CPU calculado em cópia. Com zero ativos, o botão Play fica indisponível.

O serviço de escrita é um processo local sem login vinculado a 127.0.0.1. Não o exponha na rede. O PUT aceita até 1 MiB, exige mesma origem, JSON e If-Match correspondente ao ETag lido. O servidor valida o objeto inteiro, salva um backup rotativo da versão anterior na raiz do projeto e troca o JSON por renomeação. Se outra aba salvar primeiro, anote seus ajustes antes de recarregar. O controle de concorrência é por processo. Não edite o arquivo externamente durante uma gravação. Se o JSON oficial estiver ilegível, interrompa o serviço, preserve o arquivo com problema e restaure uma cópia válida antes de reabrir o painel.

## Contrato v1

O objeto contém schemaVersion igual a 1 e characters, um array. Veja os registros completos no JSON oficial. O contrato estrito de [catalog.js](public/catalog.js) rejeita a carga inteira em caso de campo inválido, duplicidade ou versão incompatível. A tela inicial informa o problema sem iniciar uma partida.

| Campo | Regra |
|---|---|
| id | Até 64 caracteres ASCII alfanuméricos, hífen ou sublinhado, começando por letra ou número. Único, gerado uma vez no editor e somente leitura. A importação substitui registros e pode trocar IDs. |
| name | Até 24 unidades UTF-16, pelo menos uma letra ou número. Aceita acentos, espaços internos, ponto, apóstrofo, hífen e sublinhado. |
| active | Booleano, controla a disponibilidade de ambos os lados. |
| appearance | body, head, uniform, hair, beard, eyes referenciam IDs dentro de cada categoria de [components.json](public/components.json). As nove cores skinColor, eyeColor, hairColor, beardColor, primaryColor, secondaryColor, shortsColor, socksColor e bootsColor usam #RRGGBB. |
| attributes | speed, kick e jump inteiros de 1 a 10. Total informativo, sem teto adicional. Um teto futuro pode ser validado na mesma função usada pelo editor e servidor. |

## Ajustes

Em [config.js](public/config.js), attributes define multiplicadores mínimo e máximo. A interpolação linear é separada nos trechos 1–5 e 5–10. O nível 5 aplica o fator 1 exato.

| Grandeza em px/s | 1 | 5 | 10 |
|---|---:|---:|---:|
| Velocidade máxima | 252 | 315 | 378 |
| Impulso base de chute para massa 1 | 686,4 | 780 | 873,6 |
| Velocidade inicial de salto | 548,25 | 645 | 741,75 |

A altura depende do quadrado da velocidade de salto. A IA consulta a velocidade e a altura alcançável do seu atleta. O limite de velocidade da bola e as caixas de colisão permanecem iguais. engine.js recebe a dupla resolvida por createGame(seed, pair) e preserva os atletas após gols. A revanche recria a partida com os mesmos IDs.

## Adicionar uma peça

Para criar um atleta basta usar o painel. Para acrescentar uma peça inédita, crie um ID estável na categoria de components.json e implemente seu desenho em [sprites.js](public/sprites.js). Por exemplo, para outro corte de cabelo, desenhe a parte traseira antes do corpo, aplique o deslocamento bob e desenhe a franja após o rosto. Use a paleta do registro, pinceladas retangulares inteiras e a origem entre as chuteiras. O eixo vertical cresce para baixo. O desenho olha para a direita e player aplica a inversão. Mantenha o quadro de 48 × 64, incluindo o salto visual do preview. Nenhuma alteração no CRUD é necessária para novas opções das categorias atuais. Não renomeie IDs em uso sem migrar os registros.

Repita os testes e compare os dois sentidos, diferentes tons de pele e uniformes, salto, chute, comemoração e derrota. O teste de raster detecta estilos indistinguíveis e pixels fora do quadro. Ao adicionar uma categoria inteira, altere também o contrato e planeje a migração da versão.

Ao abrir admin/index.html diretamente, a página exibe instruções e o link local. Com o processo administrativo em execução, /admin/index.html e /admin/characters abrem o mesmo editor.
