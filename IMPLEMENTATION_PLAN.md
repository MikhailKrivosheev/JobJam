# JobJam — Implementation Plan

Status legend: ✅ done & tested · 🟡 implemented, not fully tested · 🧪 mocked ·
⛔ blocked by external dependency · ⬜ not started.

## Phase 0 — Repository discovery ✅

Empty repository. Decisions recorded in `ARCHITECTURE.md`.

## Phase 1 — Foundation ✅

1. Monorepo: pnpm workspace, shared tsconfig/eslint/prettier, `.nvmrc`, root scripts.
2. `docker-compose.yml`: PostgreSQL 17 + Redis 8 for local development; `.env.example`.
3. `packages/shared`: env/contract Zod schemas, error codes, queue names.
4. `packages/database`: full Prisma schema of core entities, first migration, client export,
   tenant-scoped helpers, dev seed.
5. `apps/api`: config validation, pino logging with redaction, global error filter,
   Zod pipe, health check (db + redis), auth (register / login / logout / me / sessions),
   user profile read/update, rate limiting on auth, audit log.
6. `apps/worker`: Nest application context, BullMQ connection, queue registry, one
   `notifications` processor as a smoke test.
7. `apps/web`: Next.js skeleton (Tailwind 4, dark theme tokens), API client, login/register
   pages wired to the real API, protected app shell placeholder.
8. Tests: unit (password hashing, session tokens, error filter), integration (auth flow, IDOR
   on profile), against real Postgres/Redis.

Done 2026-11-23: all items above implemented and tested (details, deviations and known issues in
`DEVELOPMENT.md`).

## Phase 2 — Design system and frontend shell ✅

Tokens, typography, shadcn/ui primitives restyled (Button, Input, Select, Dialog, Table, Badge,
Card, Tabs, Switch, Slider, Tooltip, Skeleton), Sidebar + layout, chart components, empty /
loading / error states. Pages: Overview, Vacancies, Applications (Board/Table), Auto Apply,
Search Profiles, Integrations, Settings — on dev fixtures clearly separated from real data.

- Part 1 ✅ (2026-12-07): design system (`apps/web/src/shared/ui`, `/dev/ui`), app shell
  (sidebar, mobile drawer, user menu), placeholder sections, Settings on the real API; checked in
  the browser at 375 / 768 / 1024 / 1440. Details in `DEVELOPMENT.md`.
- Part 2 ✅ (2026-12-08): shared vacancy / overview contracts, dev fixtures behind a data-source
  seam (absent from production builds), Overview, Vacancies, vacancy details sheet; checked in the
  browser at 375 / 768 / 1024 / 1440, ru and en.
- Part 3 ✅ (2026-12-08): Applications (board with all 10 statuses, table, details with history and
  notes), Auto Apply (mode, rules, sources, activity log), Search Profiles (CRUD, pause / resume),
  Integrations (planned capabilities only); checked in the browser at 1440 / 375, ru and en. Data is
  dev fixtures except Settings; production builds show empty states. Application statuses are one
  list in shared and Prisma (migration `application_pipeline_statuses`).

## Phase 3 — Vacancy engine ⬜

Source adapter contract, mock adapter, HeadHunter adapter (official API, read-only search first),
normalization, search profiles CRUD + scheduling, dedup, vacancy feed API with filters /
sorting / cursor pagination, save / ignore / interesting. Save = an application in status `saved`
(ARCHITECTURE §9); drop the `SavedVacancy` table in the same change that ships the save API.

## Phase 4 — AI ⬜

CV upload (PDF/DOCX, safe storage), parsing → structured profile with manual edit, resume
versions, AI provider abstraction, vacancy fact extraction, deterministic scoring + explanation,
cover letter generation with tone presets, cost tracking.

## Phase 5 — Applications CRM ⬜

Applications API, Kanban + table, status history (manual vs verified), notes, submitted letter
snapshot. Undo of a status change as a server-side revert of the latest change (ARCHITECTURE §9).
If the save API was not shipped in Phase 3, it ships here and drops `SavedVacancy`.

## Phase 6 — Auto Apply ⬜

Modes manual / assisted / automatic, rules, daily limits in DB transaction, duplicate guard,
automation log, mock-adapter end-to-end, real submissions only after explicit authorization.

## Phase 7 — More sources ⬜

Habr Career, Telegram channels, RSS / Greenhouse / Lever / Ashby (public job board APIs).

## Phase 8 — Production readiness ⬜

Security & performance review, E2E (Playwright), deployment docs, backups, monitoring.
Deployment: a trusted reverse proxy (nginx / Caddy / load balancer) in front of web and api that
routes `/api/*` to the API and overwrites `X-Forwarded-For` with `$remote_addr`; `TRUST_PROXY`
set to exactly that proxy (ARCHITECTURE §3, §8). Mitigations for distributed brute force on one
account (CAPTCHA / progressive delay / sign-in notifications). Server-side calls from Next to
the API all come from one IP: rate-limit authenticated requests per session, not per IP.

## Product priority (2026-11-24)

First goal: a working personal tool for the owner's own job search (real sources, AI matching,
letters, assisted/automatic applications). Billing, plans and subscriptions are out of scope
until explicitly requested; the `Subscription` table stays unused.

## Prioritized TODO

1. Phase 3 — vacancy engine (next).
2. Email verification and password reset.
3. Redis-backed rate limiting; expired session cleanup.
