# Etapa 08 — Segurança, testes e qualidade de código

## Objetivo

Fortalecer a segurança e a confiabilidade do RankFlow, mantendo a arquitetura React Native + Expo + TypeScript e o backend FastAPI.

## 1. Informações sensíveis e proteção

| Informação | Local de uso | Proteção |
|---|---|---|
| JWT de sessão | Builds nativos Android/iOS | Expo SecureStore (Keychain/Keystore); removido no logout |
| Token FCM do dispositivo | Builds nativos Android/iOS | Expo SecureStore; enviado apenas ao backend autenticado |
| Senha da conta | Backend | Nunca persistida em texto puro; hash scrypt com salt aleatório e comparação em tempo constante |
| JWT_SECRET e SESSION_SECRET | Backend | Variáveis de ambiente; produção exige pelo menos 32 caracteres |
| Senha PostgreSQL | Docker Compose | Variável POSTGRES_PASSWORD, sem senha padrão embutida no Compose |
| Credenciais OAuth Codeforces | Backend | Variáveis de ambiente; client ID e secret precisam ser configurados juntos |
| Conta de serviço Firebase | Backend | Arquivo JSON fora do Git, montado em /run/secrets somente leitura |
| Configuração Firebase Android/iOS | Build nativo | Arquivos locais ignorados pelo Git; não contêm a chave privada da conta de serviço |
| URL da API | Aplicativo | EXPO_PUBLIC_API_URL; não é segredo, mas builds de produção exigem HTTPS |

O .gitignore mantém fora do repositório .env, backend/.env, arquivos Firebase de configuração nativa, JSON de conta de serviço e uploads.

## 2. Comunicação segura

Os serviços mobile importam a URL de uma única fonte: src/config/api.ts. Em desenvolvimento local, HTTP para localhost é permitido. Em produção, a configuração falha ao iniciar se a URL estiver ausente ou não usar HTTPS. Credenciais embutidas na URL são rejeitadas.

O backend adiciona HTTPSRedirectMiddleware e cookies de sessão secure quando APP_ENV=production. A implantação de produção deve ficar atrás de um proxy TLS válido e definir PUBLIC_API_URL, CORS_ORIGINS e CODEFORCES_CALLBACK_URL com HTTPS. A API externa Codeforces já é consultada por HTTPS.

A configuração de produção também rejeita:
- JWT_SECRET ou SESSION_SECRET com menos de 32 caracteres;
- URL pública da API sem HTTPS;
- CORS com origem curinga ou origem não HTTPS;
- credenciais padrão de banco de dados;
- configuração parcial das credenciais OAuth.

HTTP local é uma exceção de desenvolvimento, não uma configuração de produção.

## 3. Tokens e credenciais

- JWT de autenticação em builds nativos: armazenado no Expo SecureStore, com acessibilidade WHEN_UNLOCKED_THIS_DEVICE_ONLY.
- JWT no Expo Go/Web: AsyncStorage é usado somente como alternativa temporária para desenvolvimento e testes; não oferece a mesma proteção do Keychain/Keystore.
- Token FCM: armazenado no Expo SecureStore e sincronizado com backend usando JWT; o fluxo requer Development Build Android/iOS.
- Tokens FCM não são impressos em logs.
- Senhas são transformadas por scrypt com salt aleatório e verificadas usando hmac.compare_digest.
- Chaves privadas Firebase ficam exclusivamente no backend; não são empacotadas no aplicativo.
- Variáveis públicas EXPO_PUBLIC_* podem ser incorporadas ao bundle mobile; portanto, nunca devem conter segredos.

## 4. Testes automatizados

A estratégia segue a pirâmide apresentada na Aula 22: testes de unidade para lógica isolada e testes de componentes para comportamento de interface. Os casos seguem Arrange, Act e Assert, usam mocks para não depender de rede/serviços externos e verificam comportamentos observáveis.

### Testes mobile (Jest + React Native Testing Library)

| Arquivo | Módulo testado | Cobertura de comportamento |
|---|---|---|
| tests/forms.test.tsx | src/services/forms.ts | e-mail, validação de perfil e cadastro |
| tests/api-config.test.ts | src/config/api.ts | HTTP local, HTTPS, URL inválida, URL ausente em produção e credenciais embutidas |
| tests/friends.test.ts | src/services/friends.ts | sucesso parcial, falha total e mensagens de erro |
| tests/accessible-pressable.test.tsx | src/components/AccessiblePressable.tsx | renderização acessível, acionamento e estado disabled |

O Jest coleta cobertura de src/services/forms.ts e src/services/friends.ts e impõe limite mínimo de 70% para branches, funções, linhas e statements. O limiar está automatizado: se a execução ficar abaixo dele, npm test falha. A cobertura é deliberadamente delimitada aos módulos de lógica de negócio determinística, sem inflar a métrica com telas ou código gerado.

### Testes backend (unittest)

Arquivo: backend/tests/test_security.py.

Casos:
- hash scrypt diferente para a mesma senha por causa do salt;
- validação da senha correta e rejeição de senha incorreta;
- rejeição segura de hash ausente/malformado;
- rejeição de segredo curto em produção;
- rejeição de API HTTP em produção;
- manutenção da exceção HTTP local em desenvolvimento.

## 5. Análise estática e qualidade

- TypeScript: tsc --noEmit, executado por npm run typecheck e também dentro de npm test.
- Ruff: análise estática Python com regras E4, E7, E9 e F, configurada em pyproject.toml.
- Organização: src/config/api.ts centraliza a URL da API; backend/app/security.py isola hashing de senha e validações de configuração; serviços de domínio seguem separados por funcionalidade.
- Responsabilidades: autenticação HTTP continua em backend/app/auth.py; primitivas de segurança ficam em backend/app/security.py; configuração fica em backend/app/core.py.

## 6. Como executar

### Mobile — raiz do repositório

```bash
npm install
npm test
npm run lint
```

O Jest imprime cobertura no terminal e gera:
- coverage/lcov.info
- coverage/lcov-report/index.html

### Backend — raiz do repositório

```bash
python -m pip install -r backend/requirements-dev.txt
npm run test:backend
npm run lint:python
```

### Variáveis locais

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Preencha os valores locais antes de executar Docker Compose. O arquivo .env da raiz precisa conter POSTGRES_PASSWORD; backend/.env precisa conter DATABASE_URL, JWT_SECRET e SESSION_SECRET. Não reutilize os valores de exemplo em produção.

Para builds de produção, defina EXPO_PUBLIC_API_URL com a URL HTTPS pública do backend e APP_ENV=production no backend. Use segredos aleatórios com pelo menos 32 caracteres e origens CORS HTTPS explícitas.

## 7. Resultados de execução

A configuração de testes e os casos foram adicionados ao repositório. Os resultados numéricos de cobertura e a confirmação de execução precisam ser preenchidos após executar os comandos acima no ambiente do projeto; não são declarados aqui como aprovados porque não foram executados neste ambiente.

Registre na entrega:
- saída de npm test (quantidade de testes aprovados e percentuais de cobertura);
- saída de npm run lint;
- saída de npm run test:backend;
- saída de npm run lint:python.

O Jest bloqueia a suíte mobile caso a cobertura dos módulos selecionados fique abaixo de 70%.

## 8. Referências às aulas

- Aula 21 — Notificações Push e Tarefas em Segundo Plano: preserva o fluxo FCM existente do RankFlow. A aula diferencia Push (gatilho externo e reativo) de Background Fetch (oportunista, agendado pelo sistema operacional); a Etapa 08 não substitui o lembrete push existente por polling.
- Aula 22 — Testes Automatizados em Mobile: adota testes unitários e de componentes, Arrange/Act/Assert, isolamento de serviços externos com mocks e medição de branches, funções, linhas e statements.

## 9. Arquivos principais

- src/config/api.ts
- src/services/auth.ts
- src/services/codeforcesApi.ts
- src/services/profileApi.ts
- src/services/pushNotifications.ts
- backend/app/security.py
- backend/app/auth.py
- backend/app/core.py
- backend/tests/test_security.py
- tests/forms.test.tsx
- tests/api-config.test.ts
- tests/friends.test.ts
- tests/accessible-pressable.test.tsx
- jest.config.cjs
- pyproject.toml
- backend/requirements-dev.txt
- docker-compose.yml
