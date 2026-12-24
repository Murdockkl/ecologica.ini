# ECOlógica — versão para Vercel

Adaptação do projeto **2025 ECOLOGICA FINAL**, mantendo o HTML, as imagens utilizadas, as
folhas de estilo e o comportamento das páginas originais. O servidor PHP foi
portado para Node.js/Express, com templates EJS e MySQL, sem introduzir um
framework de interface nem redesenhar o site. Os URLs originais terminados em
`.php` continuam válidos; são rotas Express, não scripts PHP.

## 1. Publicar no Vercel

1. Extraia o ZIP. No GitHub, crie um repositório e envie o **conteúdo** da
   pasta `ecologica-vercel` (o `package.json` deve ficar na raiz do repositório).
2. No Vercel, escolha **Add New → Project** e importe o repositório.
3. Se solicitado, selecione o preset **Express**. Use a raiz do projeto onde
   estão `app.js`, `package.json` e `vercel.json`.
4. Mantenha a configuração fornecida no `vercel.json`: o Vercel instala as
   dependências com `npm ci --include=dev`, e o script de pós-instalação prepara
   `public/vendor/` automaticamente. Não defina pasta de saída `dist`.
   O servidor Express e a pasta `public/` são detectados automaticamente.
5. Clique em **Deploy**.

Sem `MYSQL_URL`, o site funciona em **prévia somente leitura**, carregando as
16 notícias originais, o carrossel, as páginas informativas e a pesquisa.
Login, cadastro e administração exigem o banco configurado. Não é necessário
criar outro deploy apenas para visualizar o layout.

## 2. Ativar todas as funções (MySQL)

O Vercel hospeda a aplicação, mas não cria um servidor MySQL para este projeto.
Use um provedor externo de MySQL/MariaDB acessível pelas Vercel Functions.
O banco deve ter capacidade para armazenar imagens binárias de até 3,5 MB.

### Banco novo (recomendado)

1. Crie um banco vazio chamado `ecologica` (ou use o nome escolhido).
2. Importe `database/ecologica.sql` para esse banco através do painel/cliente
   MySQL. O arquivo contém as tabelas, os perfis, os relacionamentos e todas
   as 16 notícias iniciais. **Não contém as antigas contas de usuário**.
3. Em **Settings → Environment Variables** do Vercel, adicione:
   - `MYSQL_URL`: a conexão fornecida pelo provedor. Formato:
     `mysql://USUARIO:SENHA@HOST:3306/ecologica`.
     Codifique caracteres especiais da senha na URL (por exemplo, @ = %40).
   - `MYSQL_SSL`: `true` (padrão). Use TLS em produção.
   - `MYSQL_SSL_CA`: opcional, certificado CA PEM do provedor, se necessário.
4. Faça um novo deploy para aplicar as variáveis.
5. Cadastre a sua conta em `/cadastro.html`. Para promovê-la a administrador,
   execute a consulta abaixo no painel **privado** do seu banco, substituindo
   o exemplo pelo e-mail da conta que acabou de criar:

   ```sql
   UPDATE usuarios SET fkPerfil = 1 WHERE email = 'seu-email@exemplo.com';
   ```

   Também é possível executar `npm run admin -- seu-email@exemplo.com`
   localmente com as variáveis do banco configuradas.
6. Entre com a conta promovida. O menu de usuário mostrará Postar e Editar.

### Se quiser aproveitar um banco MySQL existente

Faça backup antes. Não importe o arquivo de instalação anterior sobre as suas
tabelas existentes. Importe o dump original **em particular**, ou use o banco
já existente, e execute `database/migrar-existente.sql` uma única vez para
adicionar armazenamento permanente de imagens e sessões. Mantenha no
`public/uploads/` as imagens dos registros antigos. A migração não apaga as
contas existentes. Caso as senhas antigas tenham sido expostas, altere-as.

## 3. Executar localmente

Requisitos: Node.js 24 e npm.

```sh
npm ci
npm start
```

O comando `npm ci` também gera `public/vendor/` e
`src/generated/sanitize-html.cjs` automaticamente para assegurar a
compatibilidade com o runtime do Vercel.
Não envie essas pastas geradas nem `node_modules/` ao GitHub. Caso precise regenerar
os recursos sem reinstalar dependências, execute `npm run build`.

Abra `http://localhost:3000`. Para habilitar MySQL localmente, copie
`.env.example` para `.env` e preencha `MYSQL_URL`. Para um servidor MySQL
local sem TLS, use `MYSQL_SSL=false` **somente no desenvolvimento**.

```sh
npm test
```

## Estrutura

```text
ecologica-vercel/
├── app.js                  # Servidor e rotas Express
├── package.json
├── package-lock.json
├── vercel.json             # Preset Express
├── .env.example            # Somente placeholders
├── .gitignore
├── public/                 # HTML, CSS, JS, imagens e logos originais
│   ├── login.html
│   ├── cadastro.html
│   ├── home.css
│   ├── uploads/            # Imagens das 16 notícias originais
│   ├── vendor/             # Gerada pelo npm, não versionada
│   └── ...
├── src/
│   ├── views/              # Um template por página (HTML/EJS em módulos JS)
│   ├── templates.js
│   ├── render.js           # Renderização e proteção de conteúdo
│   ├── seed.js             # Notícias originais para modo de prévia
│   └── storage.js          # Consultas e persistência MySQL
├── database/
│   ├── ecologica.sql       # Instalação em banco vazio, sem usuários antigos
│   └── migrar-existente.sql
├── scripts/
│   ├── start.js
│   ├── admin.js
│   ├── vendor.js          # Prepara os arquivos públicos das dependências
│   └── sanitizer.js       # Empacota a sanitização para o runtime do Vercel
└── tests/
    └── site.test.js
```

## Notas sobre a adaptação

- As cinco folhas de estilo CSS mantêm as regras originais (apenas o caminho
  da fonte Poppins foi atualizado). Os arquivos de imagem utilizados são idênticos aos
  originais; as páginas reutilizam o HTML e as classes originais. As pastas
  antigas `img_home/` e `img_noticia/` foram removidas, pois suas 17 imagens
  não são referenciadas por nenhuma página ou notícia inicial.
- A lógica do CRUD, a busca, os perfis, o login e o cadastro foram mantidos
  em Node.js. Pequenos scripts que procuravam elementos inexistentes foram
  removidos e o editor de texto possui fallback para textarea.
- Em vez de escrever no disco temporário do Vercel, novas imagens são
  armazenadas no próprio MySQL (JPEG, PNG, GIF ou WebP, até 3,5 MB).
  A exclusão de uma notícia também exclui sua imagem binária. Imagens
  originais publicadas no repositório permanecem como arquivos estáticos.
- As sessões ficam no MySQL, não na memória de uma função serverless.
  Consultas parametrizadas, controle de perfil e filtragem do HTML das notícias
  foram incluídos para evitar exposição ou uso indevido do sistema.
- O arquivo de senhas e os registros antigos de usuários foram excluídos
  desta cópia para que possam permanecer privados. Nunca coloque a senha
  do banco ou arquivos `.env` no GitHub.
- As bibliotecas de ícones, fonte, carrossel e editor são instaladas pelo npm
  em versões fixas e seus recursos necessários são preparados em
  `public/vendor/` para funcionar sem depender de CDNs. Não é necessário
  armazenar as bibliotecas no repositório. O CKEditor 4.20.1
  é a versão legada original, mantida para preservar a interface; recomenda-se
  avaliar uma atualização do editor antes de usar o painel em produção.
- Os testes locais verificam rotas, dados iniciais, pesquisa e CRUD; usam
  um banco em memória para simular as consultas SQL. A conexão com um servidor
  MySQL real e o deploy efetivo no Vercel ainda precisam ser verificados
  com as credenciais/conta do proprietário.

Documentação oficial: https://vercel.com/docs/frameworks/backend/express

### Verificação realizada

- Todos os testes automatizados passaram.
- As páginas públicas e as imagens foram verificadas em Chromium, sem erros de
  JavaScript ou recursos ausentes; o carrossel inicializou corretamente.
- O editor de publicação também foi verificado no navegador com uma conta de
  administração simulada.

### Compatibilidade com o ambiente Vercel

O sanitizador HTML fica empacotado em CommonJS durante a instalação, evitando
o erro ERR_REQUIRE_ESM com a dependência htmlparser2.
Use `npm run test:runtime` para rodar os testes com o carregamento de módulos
ESM por require() desativado, reproduzindo a restrição do runtime.
