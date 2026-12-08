# JobJam — Architecture

AI-powered job search and application automation platform. This document records the
architectural decisions. Implementation status lives in `DEVELOPMENT.md`, the roadmap in
`IMPLEMENTATION_PLAN.md`.

## 1. Repository layout

pnpm workspace monorepo, no task runner on top (`pnpm -r` is enough at this size).

```text
jobjam/
  apps/
    web/        Next.js (App Router) — UI only, talks to api over HTTP
    api/        NestJS HTTP API — auth, CRUD, enqueues background jobs
    worker/     NestJS application context (no HTTP) — BullMQ processors
  packages/
    shared/     Zod schemas + inferred types = API contracts, enums, queue names/payloads
    database/   Prisma schema, migrations, generated client, seed, tenant-scoped helpers
    config/     Shared tsconfig / eslint / prettier presets, env schema helpers
    ui/         Design system (tokens, shadcn/ui-based primitives) — Phase 2
  docker-compose.yml   postgres + redis (+ api/web/worker images for prod-like runs)
```

Dependency direction: `apps/* → packages/*`; `packages/shared` depends on nothing internal;
`packages/database` may depend on `shared`. Apps never import each other.

## 2. Runtime and tooling

| Concern | Choice | Why |
|---|---|---|
| Node.js | 24 LTS (`.nvmrc`) | NestJS 12 and Next 16 need ≥ 20; 24 is current LTS |
| Package manager | pnpm (workspaces) | Requested; strict dependency isolation |
| Language | TypeScript 6.x, `strict` + `noUncheckedIndexedAccess`, no `any` | TS 7 (native port) is too fresh for Nest decorator metadata |
| Lint / format | ESLint (flat config, typescript-eslint strict) + Prettier | Requested |
| Tests | Vitest (unit + integration), Playwright for E2E later | One runner for all packages |

## 3. Backend (apps/api)

- **NestJS 12**, Express adapter. Global prefix `/api/v1`.
- **Modules by domain**: `auth`, `users`, `profiles`, `search-profiles`, `vacancies`,
  `applications`, `automation`, `integrations`, `ai`, `health`. Each module = controller
  (transport) → service (application logic) → Prisma (infrastructure). Pure domain logic
  (scoring, dedup keys, status transitions) lives in framework-free functions so it is unit-testable
  and reusable by the worker.
- **Validation**: Zod schemas from `@jobjam/shared` via a single `ZodValidationPipe`.
  The same schemas validate requests in the API and forms in the web app — one contract.
- **Errors**: one global exception filter → RFC 9457-style body
  `{ type, title, status, code, detail, errors?, requestId }`. Unknown errors are logged with
  stack and returned as a generic 500 — no internals leak.
- **Logging**: `nestjs-pino`, JSON in prod / pretty in dev, request id per request,
  redaction of `authorization`, `cookie`, `password`, `token`, `apiKey` paths.
- **Config**: env parsed once at boot with a Zod schema; app refuses to start on invalid env.
- **Rate limiting**: `@nestjs/throttler` (Redis storage in prod), stricter limits on auth routes:
  per client IP and, for credential endpoints, per (normalized email + client IP). There is
  deliberately no cross-IP per-email lock: it would let anyone keep a victim locked out.
- **Client IP** (input of every per-IP limit) must be real and unspoofable. The Next `/api/*`
  rewrite neither adds nor sanitizes `X-Forwarded-For`, so the API sees Next's socket and any
  client-sent header passes through. Production therefore requires a trusted reverse proxy in front
  of web and api that **overwrites** `X-Forwarded-For` with the real client address (e.g. nginx
  `proxy_set_header X-Forwarded-For $remote_addr;`), and `TRUST_PROXY` set to exactly that proxy
  (address or hop count). `TRUST_PROXY=true` (trust everyone) is rejected in production; without
  such a proxy keep `TRUST_PROXY=false` (spoofing impossible, limits shared by all clients).

### Authentication & sessions

- Email + password. Passwords hashed with **argon2id**.
- **Server-side sessions**: random 256-bit token in an `HttpOnly; Secure; SameSite=Lax`
  cookie; only its SHA-256 hash is stored in `Session`. Revocable, no JWT key management,
  logout-everywhere is trivial.
- **Session lifetime**: an idle timeout that slides with activity (`expiresAt`, 30 days) capped by
  an absolute maximum from sign-in (`absoluteExpiresAt`, 90 days). The cookie is issued once at
  sign-in and expires at the absolute deadline; it is never renewed. Validity is decided only on
  the server, so sliding works no matter which client makes the request — including server-side
  fetches from Next.js RSC, whose `Set-Cookie` never reaches the browser.
- `SESSION_COOKIE_SECURE=false` is rejected in production.
- CSRF: SameSite=Lax + `Origin` check on state-changing requests.
- OAuth (Google/GitHub) is added later as additional `Account` rows linked to `User`.
- Audit log (`AuditLog`) for sign-in, sign-out, password change, integration connect/disconnect,
  automation enable/disable, application submission.

### Tenant isolation

Every user-owned table has `userId`. Services never query by bare `id`: they use
`where: { id, userId }` (helpers in `packages/database`), so a foreign id yields 404,
not someone else's data (IDOR protection). Covered by integration tests per module.

## 4. Background processing (apps/worker)

- **BullMQ 6 on Redis**. Queues (names and payload schemas in `@jobjam/shared`):
  `vacancy-discovery`, `source-sync`, `vacancy-normalize`, `vacancy-dedup`, `ai-analysis`,
  `cover-letter`, `application-submit`, `application-status-sync`, `notifications`.
- Defaults: 5 attempts, exponential backoff, `removeOnComplete` with retention, failed jobs kept
  for 30 days / 10k per queue (dead-letter = failed set + durable `AutomationLog` record; Redis runs
  with `noeviction`, so nothing in it may grow unbounded).
- **Idempotency**: deterministic `jobId` (e.g. `submit:{userId}:{vacancyId}`) + DB unique
  constraints (`Application(userId, vacancyId)`) as the final guard.
- **Per-user fairness**: per-source rate limiters; daily application limits enforced in the
  DB transaction that creates the application, not only in the queue.
- Scheduled searches: BullMQ job schedulers keyed by `searchProfileId`.
- The API only enqueues; HTTP requests never wait for long operations.

## 5. Job sources (integrations)

```ts
interface JobSourceAdapter {
  readonly key: SourceKey;                     // 'hh' | 'habr' | 'telegram' | 'mock' ...
  readonly capabilities: {
    search: true;
    getJob: boolean;
    apply: 'api' | 'none';                     // never browser automation / CAPTCHA bypass
    statusSync: boolean;
    requiresUserAuth: boolean;
  };
  search(filters: SearchFilters, ctx: SourceContext): Promise<RawJob[]>;
  getJob?(externalId: string, ctx: SourceContext): Promise<RawJob | null>;
  apply?(input: ApplyInput, ctx: SourceContext): Promise<ApplyResult>;
  getApplicationStatus?(externalId: string, ctx: SourceContext): Promise<ExternalStatus>;
}
```

- Each adapter validates external responses with Zod and maps them to `NormalizedVacancy`.
- Capabilities drive the UI: a source without `apply: 'api'` only offers manual/assisted flow.
- Integration tokens are encrypted at rest (AES-256-GCM, key from env, key-id stored per row).
- Before each adapter: official docs, auth, rate limits and ToS are documented in
  `docs/integrations/<source>.md`. A `mock` adapter exists for development and tests only.

## 6. Vacancies and deduplication

- `Vacancy` is the canonical (deduplicated) opportunity; `VacancySource` is one sighting on one
  platform (`source`, `externalId`, `url`, raw payload) with `@@unique([source, externalId])`.
- Dedup key: normalized company + normalized title + location bucket (+ salary bucket), with a
  fuzzy fallback (trigram similarity in Postgres) inside a recent time window. The exact key is
  `@unique`, so concurrent normalize jobs upsert instead of creating twins; the fuzzy step is
  best-effort and merges afterwards.
- Vacancies are global (shared between users); user-specific state lives in `VacancyMatch`,
  `IgnoredVacancy`, `Application` ("saved" is an application, see §9; `SavedVacancy` is legacy).

## 7. AI engine

- One `ai` module (used by worker, rarely by api) behind an `AiProvider` interface
  (`generateStructured(schema, prompt)`, `generateText`). OpenAI first; swapping providers does not
  touch business logic.
- **Matching is deterministic first**: sub-scores (skills, experience, salary, location, language,
  title) are computed by code with fixed weights; the LLM only extracts structured facts
  (requirements, skills, seniority, languages) and writes the explanation. The overall percentage
  is never invented by the model.
- Cache key = hash(vacancy content version, profile version, model, prompt version).
- Every response is schema-validated; retries with backoff; token usage and cost stored in
  `AiUsage`.
- Prompt-injection hygiene: vacancy text is passed as quoted data in a separate message, never
  concatenated into system instructions; outputs are validated, never executed.
- Generated letters are grounded only in profile/CV facts; the prompt forbids inventing facts and
  a post-check flags skills/companies absent from the profile.

## 8. Frontend (apps/web)

- Next.js 16 App Router, React 19, Tailwind CSS 4, shadcn/ui, Lucide, TanStack Query,
  React Hook Form + Zod (schemas from `@jobjam/shared`), Zustand only for cross-page client state.
- Feature-Sliced-inspired structure inside `src/`: `app/` (routes), `widgets/`, `features/`,
  `entities/`, `shared/` (api client, ui re-exports, lib).
- The browser always calls the API same-origin at `/api/v1` with `credentials: 'include'`, so the
  session cookie stays first-party and no CORS is needed. In development Next rewrites `/api/*` to
  `API_URL`. **Production requires a trusted reverse proxy** (nginx / Caddy / load balancer) in
  front of web and api that routes `/api/*` straight to the API and overwrites `X-Forwarded-For`
  with the real client address (see §3, client IP). Using only the Next rewrite in production is not
  allowed: the API would not get real, unspoofable client IPs. Server components call `API_URL`
  directly and forward the browser's cookies.
- Pages get baseline security headers from Next (`X-Frame-Options: DENY` / `frame-ancestors
  'none'`, `nosniff`, `Referrer-Policy`); full CSP is Phase 8.
- **i18n**: `next-intl`, Russian is the default locale, English is switchable. Locale is kept in
  a cookie (+ `User.locale`), not in the URL — the app lives behind auth. No user-facing string is
  hard-coded in components; messages live in `apps/web/messages/{ru,en}.json`. The API returns
  stable error `code`s, the web app translates them.
- Dark-first design system based on `docs/design-reference.png`: bg `#171717`, sidebar
  `#141414`, border `#303030`, primary `#792EFF`, secondary `#00CFA6`.

## 9. Data model (core)

`User`, `Session`, `Account` (OAuth), `UserProfile`, `Resume`, `ResumeVersion`, `Experience`,
`Education`, `Skill`, `UserSkill`, `Integration`, `SearchProfile`, `JobSource`, `Vacancy`,
`VacancySource`, `VacancySkill`, `VacancyMatch`, `SavedVacancy`, `IgnoredVacancy`, `Application`,
`ApplicationStatusHistory`, `CoverLetter`, `AutomationSettings`, `AutomationLog`, `Notification`,
`Subscription`, `AuditLog`, `AiUsage`.

UUID v7 primary keys, `createdAt/updatedAt`, soft delete (`deletedAt`) on user-authored content
(profiles, resumes, search profiles, applications), indexes on all foreign keys and feed filters.
All timestamps are `timestamptz` (stored in UTC, safe for per-user time-zone arithmetic in SQL).

- **Owner consistency**: a child row's `userId` must equal its parent's. Enforced by composite
  foreign keys `(parentId, userId) → (id, userId)` where the relation cascades
  (`ResumeVersion → Resume`, `ApplicationStatusHistory → Application`). Optional `SetNull`
  references cannot be composite (it would null `userId`), so for `Application.resumeId`,
  `Application.coverLetterId`, `VacancyMatch.searchProfileId`, `AutomationLog.applicationId` the
  service must load the referenced row with `{ id, userId }` before writing, and each module gets an
  integration test that a foreign id is rejected.
- **Application status vs. submission**: `Application.status` is the CRM pipeline of master
  prompt §4.8 — `discovered, saved, ready_to_apply, applied, viewed, responded, interview, offer,
  rejected, withdrawn` (one list, `APPLICATION_STATUSES` in `@jobjam/shared`, the same Prisma enum).
  How far the sending itself got is a separate nullable `Application.submissionState`
  (`draft, queued, submitted, failed`); it is not a board column. `Application.mode` says who sent
  it; a status set by hand to "applied" records the user, never the agent. Shared ↔ Prisma enum
  parity and seeded `JobSource.key` ⊂ `SOURCE_KEYS` are covered by tests.
  `Application.mode` is nullable without a default: null until the application is sent.
- **"Saved" is an application in status `saved`** (decision 2026-12-08, review T2). Saving a
  vacancy creates its application in `saved` (or moves one from `discovered`); unsaving removes it
  only while it is still in `saved`. Past `saved` the application is "in progress": save / unsave do
  not touch it and the vacancy is not in the "Saved" tab, so that tab and the board's "Saved" column
  always list the same vacancies. `VacancyUserState.saved` stays in the API as a derived field
  (`savedFromApplication`). The `SavedVacancy` table is redundant and is dropped together with the
  first real save API (Phase 3, or Phase 5 if saving ships with the applications API); until then
  nothing writes to it.
- **Undo of a status change** reverts that exact change (`revertApplicationStatusChange`): every
  field comes back from before it (status, `appliedAt`, `mode`, `submissionState`, next step) and
  its history entry is removed; only the latest change can be undone. The API keeps what it needs
  to restore (Phase 5).
- **Soft delete vs. unique constraints**: unique constraints cover soft-deleted rows too.
  `Application(userId, vacancyId)` — re-applying restores the existing row (clears `deletedAt`)
  instead of inserting. `User.email` — deleting an account anonymizes the email
  (e.g. `deleted+{id}@invalid`) in the same transaction as setting `deletedAt`, which frees the
  address.

## 10. Security checklist (applies to every phase)

Argon2id passwords · hashed session tokens · HttpOnly cookies · Zod validation on every input ·
tenant-scoped queries · rate limiting · upload limits (type sniffing, size cap, stored outside web
root) · encrypted integration tokens · log redaction · secrets only from env · audit log ·
external content treated as untrusted (including for the LLM).
