# Big Head League · Prévia privada do editor

Use Node 22, npm ci, npm test e npm run build. A saída dist contém apenas os arquivos do jogo. A função api/gateway.js é necessária para o catálogo. Não sirva a raiz do repositório. O editor local de desenvolvimento iniciado com npm run admin continua exclusivo do loopback, sem OAuth. Nunca o exponha por túnel.

## Configuração por ambiente

1. Escolha a URL HTTPS estável do ambiente. Configure APP_ORIGIN com essa origem, sem barra final. Registre um OAuth App no GitHub com o retorno exato em /admin/callback nessa origem. Separe os aplicativos de prévia e produção.
2. Configure GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, ADMIN_GITHUB_ID (ID numérico do proprietário) e SESSION_SECRET (pelo menos 32 bytes aleatórios em base64url) no servidor. Não grave credenciais no Git. Use um segredo exclusivo por ambiente. Rodá-lo invalida sessões.
3. Conecte uma loja Vercel Blob privada por ambiente, com BLOB_STORE_ID e autenticação OIDC do ambiente Vercel, sem token permanente adicional. Nunca compartilhe armazenamento ou credenciais de produção com previews. O catálogo inicial é public/characters.json. O primeiro salvamento cria roster/current.json com current e previous em uma única gravação. A API pública filtra inativos.
4. Verifique /characters.json, /admin/characters, /admin/index.html, /admin/editor.js, /admin/editor.css, /admin/catalog e /admin/logout. Teste sem sessão, outra conta e proprietário. Confirme salvar, recarregar, conflito entre abas, logout e atualização do jogo. O cookie dura uma hora. Logout remove o cookie local. O acesso depende do ID configurado em cada requisição.
5. Exporte o catálogo antes de mudanças. Para restaurar, importe o JSON exportado pelo editor ou use o objeto previous da cópia privada. Reverter o deploy não reverte dados. Em incidente, desabilite o acesso administrativo, troque os segredos e volte à última implantação validada. Na primeira publicação sem versão anterior, retire a implantação do ar.

O login usa OAuth com PKCE e verificação da identidade no servidor. Não há cadastro, senha local ou sessão pública de jogadores. O multiplayer exigirá regras de autorização próprias. Para publicar, confirme licenças, limites gratuitos e a aprovação do responsável.
