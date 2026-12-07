# RankFlow

Aplicativo mobile para programação competitiva, desenvolvido com React Native, Expo, Expo Router e TypeScript. O projeto integra dados públicos do Codeforces por meio de um backend próprio.

## Funcionalidades

- Acompanhamento de rating atual e máximo.
- Histórico de contests e evolução de rating.
- Estatísticas de problemas resolvidos por tag.
- Cadastro local de amigos por handle público do Codeforces.
- Ranking dos amigos por rating e, em caso de empate, problemas resolvidos.
- Placar separado para sessões de treino criadas no RankFlow.
- Criação e agendamento de treinos personalizados.
- Estado global compartilhado entre telas via React Context API.
- Foto de perfil selecionada na galeria e sincronizada com a conta.
- Notificações push FCM para lembrar o início de treinos agendados.
- Compartilhamento nativo de resultados em texto/link ou card PNG.

## Tecnologias

- Mobile: React Native, Expo e TypeScript.
- Backend: Python, FastAPI, SQLAlchemy e HTTPX.
- Banco de dados: PostgreSQL 16.
- Serviço externo: API pública do Codeforces.
- Estado não sensível: AsyncStorage e React Context API.
- Token JWT: Expo SecureStore (Keychain/Keystore) em builds nativos; AsyncStorage apenas para desenvolvimento no Expo Go/Web.
- Recursos nativos: Expo Image Picker, React Native Firebase Messaging, React Native Share, Expo Sharing e View Shot.
- Docker Compose para execução local.

## Estrutura

```text
RankFlow/
├── backend/       # API FastAPI e integração Codeforces
├── src/           # Aplicativo React Native
├── docs/          # Documentação por etapa
├── docker-compose.yml
└── package.json
```

## Executar o backend

1. Copie o arquivo de exemplo:
   ```bash
   cp backend/.env.example backend/.env
   ```
   No PowerShell:
   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```
2. Preencha os segredos exigidos no arquivo local `backend/.env`. Não versione esse arquivo.
3. Inicie os serviços:
   ```bash
   docker compose up --build
   ```
4. Verifique:
   - API: http://localhost:8000/health
   - Swagger: http://localhost:8000/docs

## Executar o aplicativo mobile

1. Instale as dependências na raiz:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env` na raiz e configure `EXPO_PUBLIC_API_URL` com a URL acessível do backend. Para simulador no mesmo computador, use `http://localhost:8000`. Em dispositivo físico, use o IP local do computador.
3. Para funcionalidades FCM, configure primeiro o Firebase conforme [Etapa 07](docs/etapa-07.md) e gere um development build (o Expo Go não inclui os módulos nativos do Firebase):
   ```bash
   npx expo prebuild --clean
   npx expo run:android
   npx expo start --dev-client
   ```
   Para testar telas e fluxos compatíveis no Expo Go, inicie explicitamente com `npx expo start --go --clear`. O Expo Go usa AsyncStorage para o JWT apenas durante desenvolvimento; o FCM e o compartilhamento de card PNG exigem Development Build.

## Builds Android com EAS

O projeto possui perfis EAS para desenvolvimento, teste interno e produção. O identificador Android é `com.rankflow.app`.

1. Instale o EAS CLI e entre na sua conta Expo:
   ```bash
   npm install --global eas-cli
   eas login
   ```
2. Na primeira configuração, vincule o repositório a um projeto da sua conta Expo:
   ```bash
   eas init
   ```
   Se o projeto RankFlow já existir no Expo, escolha vinculá-lo; caso contrário, crie um projeto novo. O comando grava `extra.eas.projectId` no `app.json`.
3. Com o arquivo Firebase Android disponível localmente como `google-services.json`, envie-o ao ambiente EAS como variável do tipo arquivo (não o versione no Git):
   ```bash
   eas env:set --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment development --environment preview --environment production --visibility secret
   ```
   O arquivo precisa corresponder ao aplicativo Android `com.rankflow.app`.
4. Para builds de teste e produção, cadastre a URL HTTPS pública do backend:
   ```bash
   eas env:set --name EXPO_PUBLIC_API_URL --value https://SEU_BACKEND --environment preview --environment production --visibility plaintext
   ```
   Substitua `https://SEU_BACKEND` pela URL real da API. Não use `localhost` em builds instaladas em outros dispositivos. No perfil de desenvolvimento, configure a URL local acessível pelo celular no `.env`.
5. Gere a build desejada:
   ```bash
   # Development Client (.apk para desenvolvimento com Metro)
   eas build --platform android --profile development

   # Preview (.apk instalável para testes)
   eas build --platform android --profile preview

   # Produção (.aab para Google Play)
   eas build --platform android --profile production
   ```

O arquivo `app.config.js` lê `GOOGLE_SERVICES_JSON` no EAS e mantém o caminho local como fallback. Para iOS, disponibilize também o `GoogleService-Info.plist` como variável de arquivo `GOOGLE_SERVICES_PLIST` antes de gerar a build iOS. Os arquivos Firebase, chaves e variáveis locais permanecem fora do Git.

## Integração Codeforces

O aplicativo chama o backend RankFlow por HTTP. O backend consulta a base `https://codeforces.com/api` usando os métodos públicos:

- `GET /user.info?handles={handle}`
- `GET /user.rating?handle={handle}`
- `GET /user.status?handle={handle}&from=1&count=1000`

Endpoints internos:
- `GET /api/codeforces/users/{handle}`
- `GET /api/codeforces/users/{handle}/rating`
- `GET /api/codeforces/users/{handle}/submissions?count=1000`

As telas Início, Estatísticas, Amigos e Placar usam esses dados. O número de problemas resolvidos é calculado a partir das até 1000 submissões mais recentes, contando problemas distintos com veredito `OK`. Portanto, o valor representa a amostra consultada, não necessariamente o total histórico completo.

Na tela Amigos, o usuário cadastra handles manualmente. A lista fica persistida localmente via AsyncStorage. O ranking é ordenado por rating decrescente e, em caso de empate, por problemas resolvidos. O placar de treinos RankFlow permanece separado.

## Qualidade e testes — Etapa 08

### Aplicativo mobile

Na raiz do projeto:

```bash
npm install
npm test
npm run lint
```

- `npm test`: verifica TypeScript e executa Jest com relatório de cobertura.
- O Jest exige pelo menos 70% em branches, funções, linhas e statements para os módulos determinísticos `forms.ts` e `friends.ts`.
- `npm run lint`: executa a análise estática TypeScript e Ruff no módulo de segurança do backend e seus testes.

O relatório HTML de cobertura é gerado em `coverage/lcov-report/index.html`.

### Backend

```bash
python -m pip install -r backend/requirements-dev.txt
npm run test:backend
npm run lint:python
```

Os testes de unidade do backend cobrem hashing de senha e validações de configuração de produção.

A configuração de produção rejeita segredos JWT/sessão curtos, URL pública sem HTTPS, CORS com origem curinga/não HTTPS e credenciais padrão de banco. Em desenvolvimento local, HTTP para localhost continua permitido.

### Configuração segura

- Copie `.env.example` para `.env` na raiz e configure `POSTGRES_PASSWORD`.
- Copie `backend/.env.example` para `backend/.env` e defina segredos JWT/sessão aleatórios com pelo menos 32 caracteres.
- Para builds de produção, configure `EXPO_PUBLIC_API_URL` com HTTPS.
- Nunca versione `.env`, chaves Firebase ou arquivos de conta de serviço.
- JWT: SecureStore em builds nativos; no Expo Go/Web de desenvolvimento, AsyncStorage como alternativa temporária. Token FCM: SecureStore em builds nativos. Dados não sensíveis permanecem no AsyncStorage.

## Documentação

- [Proposta do projeto](docs/proposta.md)
- [Etapa 03 — UX e navegação](docs/etapa-03.md)
- [Etapa 04 — Persistência local](docs/etapa-04.md)
- [Etapa 06 — Integração com API externa](docs/etapa-06.md)
- [Etapa 07 — Estado global e recursos nativos](docs/etapa-07.md)
- [Etapa 08 — Segurança, testes e qualidade](docs/etapa-08.md)

## Estado atual

A integração de consulta Codeforces está conectada às telas principais. A Etapa 07 adiciona galeria sincronizada, perfil público, FCM e compartilhamento nativo. A execução dessas integrações exige configurar as credenciais do Firebase e gerar um development build; os arquivos de credenciais não são versionados. A lista de amigos continua armazenada localmente nesta versão.
