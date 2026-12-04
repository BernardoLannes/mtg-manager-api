# 🃏 MTG Manager API

![CI Workflow](https://img.shields.io/github/actions/workflow/status/BernardoLannes/mtg-manager-api/ci.yml?branch=main)
![License](https://img.shields.io/badge/license-MIT-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![Node.js](https://img.shields.io/badge/Node.js-20+-green)

API RESTful moderna para gerenciamento de coleções de cartas, Planeswalkers (Jogadores) e construção de decks de **Magic: The Gathering**, desenvolvida com **Clean Architecture**, **Segurança OWASP/JWT/RBAC**, **Testes Automatizados** e **CI/CD**.

🔗 **Dashboard Web Interativo:** `/`  
📖 **Documentação Swagger (OpenAPI 3.0):** `/api/docs`  
💚 **Health Check:** `/api/v1/health`

---

## 🛠️ Tecnologias Utilizadas

- **Runtime & Linguagem:** Node.js (v20+) & TypeScript (`strict mode`) com path aliases (`@domain/*`, `@application/*`, `@infrastructure/*`, `@main/*`)
- **Framework HTTP:** Fastify 5 + Swagger/OpenAPI 3.0 (`@fastify/swagger`, `@fastify/swagger-ui`)
- **Arquitetura:** Clean Architecture (`Domain`, `Application`, `Infrastructure`, `Main`)
- **Banco de Dados & ORM:** PostgreSQL 16 + Prisma ORM (com repositório `InMemory` intercambiável via Factory)
- **Validação:** Zod (payloads HTTP + validação estrita de `.env` no startup)
- **Integração Externa:** Scryfall API (`IScryfallGateway` + `ScryfallProvider`)
- **Segurança (OWASP):** JWT (Access & Refresh Tokens), `bcryptjs`, `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`, RBAC (`PLAYER` / `ADMIN`) e serialização segura sem vazamento de `passwordHash`
- **Testes Automatizados:** Vitest + Supertest (Unitários + E2E)
- **DevOps & Cloud:** Docker Multi-Stage Build (non-root), Docker Compose, GitHub Actions (CI) e Blueprint Render (`render.yaml`)

---

## 🏛️ Arquitetura (Clean Architecture)

```text
src/
├── domain/           # Entidades (Card, Player), Regras de Deck MTG, Interfaces e Erros de Domínio
├── application/      # Casos de Uso (Auth, Cards, Players, Decks, Scryfall) e DTOs/Mappers seguros
├── infrastructure/   # Prisma Repositories, InMemory Repositories, ScryfallProvider, Bcrypt & JWT
└── main/             # Fastify App, Validação de Env (Zod), Middlewares JWT/RBAC, Controllers, Rotas e Factories
tests/
├── unit/             # Testes unitários isolados dos Casos de Uso e validação de env
└── e2e/              # Testes de integração/E2E HTTP com Supertest
```

### Regras de Domínio (Magic: The Gathering)
- Limite máximo de **60 cartas** no deck ativo (`DeckLimitExceededError` — `422`).
- Limite máximo de **4 cópias** de cada carta não-terreno básico (`MaxCardCopiesExceededError` — `422`).
- **Terrenos Básicos** (*Plains, Island, Swamp, Mountain, Forest, Wastes*) podem exceder 4 cópias.

---

## 🔐 Endpoints Principais (`/api/v1`)

### Autenticação & Segurança (Entrega 3)
| Método | Rota | Autenticação | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Pública | Cadastro de jogador com senha criptografada (`bcrypt`) |
| `POST` | `/api/v1/auth/login` | Pública | Autenticação e emissão de `accessToken` (Bearer) e `refreshToken` |
| `POST` | `/api/v1/auth/refresh` | Pública | Renovação do par de tokens usando `refreshToken` |
| `GET` | `/api/v1/me/deck` | **JWT** | Consulta o deck do jogador autenticado |
| `POST` | `/api/v1/me/deck/cards` | **JWT** | Adiciona carta ao deck do jogador autenticado (ID extraído do JWT) |
| `DELETE` | `/api/v1/me/deck/cards/:cardId` | **JWT** | Remove carta do próprio deck (apenas o dono autenticado) |
| `PATCH` | `/api/v1/players/:id/role` | **JWT + RBAC (`ADMIN`)** | Altera o perfil de acesso (`PLAYER` / `ADMIN`) |

### Catálogo, Jogadores & Scryfall (Entregas 1 e 2)
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/v1/cards` | Lista cartas com filtros (`name`, `type`, `color`, `rarity`, `set`) |
| `GET` | `/api/v1/cards/:id` | Busca carta por UUID |
| `POST` | `/api/v1/cards` | Cadastra nova carta no catálogo |
| `PUT` | `/api/v1/cards/:id` | Atualiza carta existente |
| `DELETE` | `/api/v1/cards/:id` | Remove carta do catálogo |
| `GET` | `/api/v1/scryfall/search?name=...` | Busca dados oficiais direto na API do Scryfall |
| `GET` | `/api/v1/players` | Lista todos os jogadores cadastrados |
| `POST` | `/api/v1/players` | Cria jogador |
| `GET` | `/api/v1/players/:playerId/deck` | Lista o deck de um jogador |
| `POST` | `/api/v1/players/:playerId/deck/cards` | Adiciona carta ao deck validando regras MTG |

---

## 🚀 Como Executar o Projeto Localmente

### Pré-requisitos
- Docker e Docker Compose instalados (ou Node.js 20+ para execução local)

```bash
# 1. Clone o repositório
git clone https://github.com/BernardoLannes/mtg-manager-api.git

# 2. Acesse a pasta
cd mtg-manager-api

# 3. Configure as variáveis de ambiente
cp .env.example .env

# 4. Suba a API + PostgreSQL via Docker Compose (multi-stage build)
docker compose up -d --build

# 5. Execute os testes automatizados (Unitários + E2E)
npm run test
```

### Scripts Disponíveis
```bash
npm run dev            # Servidor local com hot-reload
npm run lint           # Verificação ESLint + Prettier
npm run typecheck      # Checagem estrita de tipos TypeScript
npm run test           # Executa testes unitários e E2E (Vitest + Supertest)
npm run test:coverage  # Relatório de cobertura de testes
npm run build          # Compila para produção em dist/
```

---

## ☁️ Deploy em Nuvem (Render / Neon / CasaOS)

### Opção 1: Deploy em 1 clique no Render (com PostgreSQL gerenciado)
O projeto inclui o Blueprint [`render.yaml`](./render.yaml) pronto para produção:
1. Acesse [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**.
2. Conecte o repositório `BernardoLannes/mtg-manager-api`.
3. O Render provisionará automaticamente o banco **PostgreSQL** (`mtg-manager-db`), gerará `JWT_SECRET` / `JWT_REFRESH_SECRET` aleatórios e fará o build do `Dockerfile` multi-stage.
4. Após o deploy, acesse:
   - API Health: `https://<sua-url>.onrender.com/api/v1/health`
   - Swagger UI: `https://<sua-url>.onrender.com/api/docs`
   - Web Dashboard: `https://<sua-url>.onrender.com/`

### Opção 2: Banco Externo (Neon / Supabase) + Fly.io ou Railway
Basta configurar as variáveis `USE_PRISMA=true`, `DATABASE_URL=<connection-string-neon-ou-supabase>`, `JWT_SECRET` e `JWT_REFRESH_SECRET` no painel do provedor — o container executará `npx prisma db push` automaticamente no startup.

### Opção 3: Self-Hosted (CasaOS + Tailscale)
O `docker-compose.yml` inclui metadados `x-casaos` e expõe a aplicação na porta `3030` (`http://<TAILSCALE-IP>:3030`).
