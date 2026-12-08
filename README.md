# JobJam

AI-powered job search and application automation platform.

- Architecture and decisions: [`ARCHITECTURE.md`](ARCHITECTURE.md)
- Roadmap and status: [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md)
- Developer notes, current state, known issues: [`DEVELOPMENT.md`](DEVELOPMENT.md)

## Stack

pnpm monorepo · Node.js 24 · TypeScript 6 (strict) · NestJS 12 API + BullMQ worker ·
Next.js 16 (App Router, Tailwind 4, next-intl) · PostgreSQL 17 + Prisma 7 · Redis 8 · Vitest.

```text
apps/web        Next.js UI (ru default, en)
apps/api        NestJS HTTP API, /api/v1
apps/worker     BullMQ processors (no HTTP)
packages/shared     Zod contracts, error codes, queue names/payloads, enums
packages/database   Prisma schema, migrations, client, dev seed
packages/config     tsconfig / ESLint / Prettier presets
```

## Quick start

Requirements: Node.js 24 (`nvm use`), pnpm 11, Docker with Compose.

```bash
nvm use                      # Node 24 from .nvmrc
cp .env.example .env         # local dev values; never commit .env
docker compose up -d --wait  # PostgreSQL 17 + Redis 8 (healthy), ports bound to 127.0.0.1
pnpm install                 # also generates the Prisma client
pnpm db:migrate              # apply migrations to the dev database
pnpm db:seed                 # dev-only user demo@jobjam.local / $SEED_USER_PASSWORD
pnpm dev                     # api :4000, web :3000, worker, packages in watch mode
```

Open http://localhost:3000 — register or sign in with the seeded user.
API health: http://localhost:4000/api/v1/health.

If port 3000 is busy, run the web app on another port and allow that origin in the API:
`PORT=3100 pnpm --filter @jobjam/web dev` and `WEB_ORIGINS=http://localhost:3100` in `.env`.

## Commands

| Command                   | What it does                                                   |
| ------------------------- | -------------------------------------------------------------- |
| `pnpm dev`                | Build packages, then run all apps and package watchers         |
| `pnpm build`              | Build every package and app (topological order)                |
| `pnpm lint`               | ESLint (typescript-eslint strict, type-aware) in every package |
| `pnpm typecheck`          | `tsc --noEmit` in every package                                |
| `pnpm test`               | Unit + integration tests (need Docker infra and the test DB)   |
| `pnpm format`             | Prettier write (`format:check` to verify)                      |
| `pnpm db:migrate`         | `prisma migrate dev` (creates new migrations in development)   |
| `pnpm db:migrate:deploy`  | Apply existing migrations (CI / production)                    |
| `pnpm db:seed`            | Dev seed; refuses to run with `NODE_ENV=production`            |
| `pnpm db:studio`          | Prisma Studio                                                  |
| `pnpm infra:up` / `:down` | `docker compose up -d --wait` / `docker compose down`          |

Integration tests use the separate database from `TEST_DATABASE_URL` (`jobjam_test`, created by
`docker/postgres/init` on the first `docker compose up`) and truncate it; dev data is never touched.
