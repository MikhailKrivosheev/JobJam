# JobJam — Development Log

Quick start and commands: [`README.md`](README.md). Architecture: [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Current state

Phase 1 (Foundation) is implemented and verified locally (2026-11-23). Phase 2 (design system and
frontend shell) is next.

## Completed work (Phase 1)

| Area                | What exists                                                                                                       | Status |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- | ------ |
| Monorepo            | pnpm workspace, Node 24, TS 6 strict, ESLint 10 flat config (type-aware strict), Prettier, root scripts           | ✅     |
| Infra               | `docker-compose.yml`: postgres:17-alpine + redis:8-alpine, healthchecks, named volumes, `127.0.0.1` ports         | ✅     |
| `packages/shared`   | Zod contracts (auth, profile, sessions, health, problem details), `ErrorCode`, queue names + payloads, enums      | ✅     |
| `packages/database` | Prisma 7 schema with all §9 entities (28 models), `init` migration, `createPrismaClient`, `ownedBy`, dev seed     | ✅     |
| `apps/api`          | Env validation, pino + request id + redaction, problem+json filter, Zod pipe, Helmet, CORS, health, auth, profile | ✅     |
| `apps/worker`       | Nest application context, queue registry (9 queues, default job options), `notifications` processor, shutdown     | ✅     |
| `apps/web`          | Next 16 + Tailwind 4 tokens + next-intl (ru/en), `/login`, `/register`, protected `/`, logout, locale switcher    | ✅     |

### API endpoints (`/api/v1`)

| Method & path               | Auth    | Notes                                                                       |
| --------------------------- | ------- | --------------------------------------------------------------------------- |
| `GET /health`               | public  | `{ status, checks: { database, redis } }`, 503 when a dependency is down    |
| `POST /auth/register`       | public  | auth rate limit; creates user + profile + session cookie; 409 `EMAIL_TAKEN` |
| `POST /auth/login`          | public  | auth rate limit; generic 401 `INVALID_CREDENTIALS`                          |
| `POST /auth/logout`         | session | revokes current session, clears cookie                                      |
| `GET /auth/me`              | session | current user                                                                |
| `GET /auth/sessions`        | session | active sessions of the current user (`current` flag)                        |
| `DELETE /auth/sessions/:id` | session | own sessions only; foreign/unknown id → 404                                 |
| `GET /me/profile`           | session | profile of the session user                                                 |
| `PATCH /me/profile`         | session | `name`, `headline`, `location`, `about`, `locale`, `timezone`; strict body  |

### Security mechanics

- Passwords: argon2id (`@node-rs/argon2`, m=19456 KiB, t=2, p=1). Unknown emails are verified
  against a dummy hash so timing does not reveal accounts.
- Sessions: 256-bit random token in cookie `jj_session` (`HttpOnly`, `SameSite=Lax`, `Secure` from
  env, `false` rejected in production); only the SHA-256 hash is stored.
- Session lifetime (ARCHITECTURE §3): idle timeout `SESSION_IDLE_DAYS` (30) slides with activity,
  persisted at most once per hour, and is capped by `SESSION_MAX_LIFETIME_DAYS` (90) from sign-in.
  The cookie is set once at sign-in with `Expires` = absolute deadline and never renewed, so the
  sliding behaviour does not depend on a `Set-Cookie` reaching the browser. Expired or revoked
  sessions get 401 and a cookie-clearing `Set-Cookie`.
- CSRF: SameSite=Lax + `OriginGuard` — unsafe methods with a foreign `Origin` get 403
  `ORIGIN_NOT_ALLOWED`; requests without `Origin` (non-browser clients) are allowed.
- Global guards in order: throttler → origin → session (`@Public()` opts out).
- Rate limits (in memory, `@nestjs/throttler`): per client IP `THROTTLE_DEFAULT_LIMIT`/min
  everywhere and `THROTTLE_AUTH_LIMIT`/min on credential routes; per (normalized email + client IP)
  `THROTTLE_ACCOUNT_IP_LIMIT`/15 min on credential routes. `@AuthThrottle()` works on a handler or
  a whole controller.
- Client IP: `TRUST_PROXY=false` by default, so a client-sent `X-Forwarded-For` is ignored (tested);
  `TRUST_PROXY=true` is rejected in production. Real per-client IPs need the trusted front proxy
  from ARCHITECTURE §3/§8 (Phase 8).
- Errors: RFC 9457 problem+json `{ type, title, status, code, detail?, errors?, requestId }`;
  unknown errors → generic 500, stack only in logs. Prisma P2002 → 409, P2025 → 404.
- Logs: request id (honours a sane `x-request-id`, echoed back), minimal req/res serializers.
  One redaction list (`@jobjam/config/logging`) for api and worker: auth headers, cookies,
  passwords, tokens, API keys up to two levels deep.
- Web pages: `X-Frame-Options: DENY` + `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy` (not on `/api/*`, which carries the API's Helmet headers).
- Dev seed (`prisma/seed-guard.ts`): refused with `NODE_ENV=production`, and refused for a
  non-loopback database host unless `ALLOW_DEV_SEED=true`.
- Audit log: `auth.register`, `auth.login`, `auth.login_failed`, `auth.logout`,
  `auth.session_revoked`, `profile.updated` (field names only, no values).

### How packages are consumed

`@jobjam/shared` and `@jobjam/database` are built with `tsc` to `dist/` (ESM, `.d.ts`) and consumed
through package `exports`. One format works for Nest 12 (ESM), Next 16 and Vitest. Consequence:
packages must be built before apps are type-checked or run — root `dev`, `lint`, `typecheck` and
`test` run `pnpm build:packages` first; `pnpm dev` also runs `tsc --watch` for them.

The Prisma client is generated into `packages/database/src/generated` (git-ignored) by
`postinstall` and by `build`.

## Tests performed (2026-11-23)

Automated (`pnpm test`, real PostgreSQL + Redis from Docker, separate `jobjam_test` DB):

- `packages/shared` — 4 tests: email normalization and message keys, timezone validation, strict
  profile updates, payload schema for every queue.
- `packages/database` — 14 tests: every Prisma enum equals its `@jobjam/shared` counterpart
  (runtime + type level); dev seed guard (production, non-loopback host, `ALLOW_DEV_SEED`).
- `apps/api` unit — password hashing (argon2id prefix, salt, dummy), session tokens, problem
  mapping (AppException, Nest, throttler, Prisma, unknown), Zod pipe, env validation (production
  `SESSION_COOKIE_SECURE=false` rejected, idle ≤ max lifetime), `@AuthThrottle()` on class and
  handler, account key normalization.
- `apps/api` integration — health; register → me → logout → login → me with audit trail; only the
  token hash is stored; same 401 for wrong password and unknown email; 400 with field errors;
  malformed JSON → problem+json 400; duplicate email → 409; 401 without/with forged cookie;
  foreign Origin → 403; list/revoke own sessions; **IDOR**: user B cannot list or revoke user A's
  session (404); session id validation; auth rate limit → 429 `RATE_LIMITED`; profile read/update
  scoped to the session user, unknown fields (`userId`, `email`) rejected, timezone/locale/empty
  update validation, 401 without session; email + IP throttle (one IP hammering one email gets
  429, the same IP can still try other accounts, the owner signs in from another IP meanwhile);
  with `TRUST_PROXY=false` spoofed `X-Forwarded-For` values share one per-IP bucket;
  session lifetime: cookie `Expires` = absolute deadline, an active user signed in 45 days ago
  stays signed in with no new cookie, idle expiry never passes the absolute deadline, absolute
  and idle expiry → 401 with a cleared cookie. Total `pnpm test`: 67 tests.
- `apps/worker` — log redaction of secrets (top level and nested job data); all 9 queues
  registered with default options (incl. bounded failed-job retention); notification job
  processed end-to-end into the DB; invalid payload fails once without retries; enqueue validates.

Manual:

- `curl` against the API and through the Next proxy: register/login/me/sessions/logout, foreign
  Origin, bad JSON, request id echo, `passwordHash` never in responses.
- Browser (T3 preview): register form (client validation messages, success redirect), protected
  home, RU → EN switch (cookie + `User.locale` updated), logout, wrong-password message, login.
- Worker: real process picked up a job enqueued from outside; SIGTERM → workers, queues, Redis and
  Prisma closed, "Worker stopped (SIGTERM)" logged.

## Decisions / deviations

- **NestJS 12.4.0** instead of 12.5.x: 12.5/12.6 were published less than 14 days ago.
- **BullMQ 6.7.2**, **ioredis 5.11.1** (BullMQ peer `>=5`; ioredis 6 has no patch releases yet).
- **ESLint 10** with `eslint-config-next` 16.4.5: its plugins (react, import, jsx-a11y) still
  declare ESLint ≤ 9 as peer. Lint runs correctly; pnpm reports the peer mismatch as a warning.
- **No explicit argon2 `algorithm`**: `@node-rs/argon2` exposes `Algorithm` as an ambient const
  enum, unusable with `isolatedModules`. argon2id is the library default; a unit test asserts the
  `$argon2id$` prefix so a default change fails CI.
- **Root `db:seed` builds the packages first**: the seed imports `@jobjam/shared` from `dist/`,
  which does not exist right after a clean install.
- **Explicit `@Inject()` everywhere** in Nest: DI does not depend on `emitDecoratorMetadata`, so
  tests run on Vitest's default transformer without SWC.
- **API/worker dev mode**: `tsc --watch` + `node --watch` (esbuild/tsx do not emit decorator
  metadata; avoids adding `@nestjs/cli`).
- **API/worker builds are incremental** (`dist/.tsbuildinfo`) so the dev watcher does not re-emit
  `dist/` on start; otherwise `node --watch` restarted both services right after boot.
- **Dev logging** uses `pino-pretty` as a synchronous stream, not a transport: the transport thread
  dropped the last log lines on SIGTERM.
- **pnpm 11 policies** in `pnpm-workspace.yaml`: `minimumReleaseAge: 20160` (14 days) and an
  explicit `allowBuilds` list (Prisma engines, esbuild; native helpers with prebuilt binaries off).
- **Next.js `agentRules: false`**: `next dev` otherwise writes an `AGENTS.md` into the app folder.
- **`ARCHITECTURE.md` is in `.prettierignore`** to avoid reformatting the hand-aligned record as a
  side effect.
- Test DB guard: integration tests refuse a `TEST_DATABASE_URL` whose database name lacks "test".
- **Session cookie is not renewed** (review finding #1): sliding expiry lives on the server; the
  cookie lasts until the absolute deadline. Chosen over re-sending `Set-Cookie` (lost on RSC
  fetches) and over a Next middleware calling the API on every navigation.
- **Same-origin `/api/*` in production too** (ARCHITECTURE §8), but behind a trusted reverse proxy
  that routes `/api/*` to the API and overwrites `X-Forwarded-For` (re-review R2): the Next rewrite
  neither adds nor sanitizes that header, so it alone is dev-only.
- **Account throttling is keyed by email + client IP** (re-review R1). The earlier cross-IP
  per-email limit let anyone keep a victim locked out indefinitely (~11 requests per 15 minutes
  from one IP), so it was replaced; an attacker can only lock out their own IP for that email.
- **Failed BullMQ jobs** are kept 30 days / 10k per queue, not forever.
- **Data rules** (ARCHITECTURE §9): `timestamptz` everywhere; composite owner FKs for
  `ResumeVersion` and `ApplicationStatusHistory`; service-level owner checks for optional `SetNull`
  references; unique constraints include soft-deleted rows (restore `Application`, anonymize
  `User.email` on deletion); `Vacancy.dedupKey` is unique; `AutomationLog.vacancyId` added.
- **Prisma/shared enum parity** is tested in `packages/database/test/enums.test.ts` (runtime and
  type level).

## Known issues / limitations

- `jobjam_test` is created by the Postgres init script only on a **fresh volume**. With an older
  volume: `docker compose exec postgres createdb -U jobjam jobjam_test`.
- Throttler storage is in-memory (per API instance). Use Redis storage before running several API
  instances.
- Registration reveals whether an email exists (409 `EMAIL_TAKEN`); login does not. Closing this
  needs email verification (see TODO).
- Requests without an `Origin` header pass the Origin check by design (non-browser clients).
- The locale is taken from the cookie only; after signing in on a new device the cookie is not yet
  synced from `User.locale`.
- Test env setup is duplicated in `apps/api/test` and `apps/worker/test` (small; can move to a
  shared test helper).
- Right after `pnpm dev` the web app is ready ~2 s before the API; requests to `/` in that window
  render the error page ("Try again") because the session check cannot reach the API.
- The worker is not yet started by Docker Compose; images for api/web/worker are Phase 8.
- **Per-IP limits are effectively per-site behind the Next rewrite** until the Phase 8 front proxy
  exists: with `TRUST_PROXY=false` every browser request reaches the API from Next's address, so
  the `default`, `auth` and email + IP limits are shared by all users (spoofing is not possible).
- **Known risk (Phase 8): distributed brute force against a single account.** Many IPs, each
  under its per-IP and email+IP limits, can still try passwords for one account. Mitigation to
  add: CAPTCHA after failures, progressive delay counted on failed attempts only, sign-in
  notifications.
- Open minor review findings (Phase 1 review, kept for later):
  - login is not wrapped in a transaction and does not revoke a session from an existing cookie
    (register is transactional);
  - `AuditLog.userAgent` is not truncated (Session truncates to 512 chars) — normalize in
    `requestMeta()`;
  - `Notification` has no idempotency key; a retried job after a successful insert duplicates it;
  - queue registry / `enqueue` live in `apps/worker`; move to a package before the API enqueues
    (Phase 3);
  - the health probe does not log why a dependency is down;
  - locale switcher error is shown by colour only, and the cookie can change while the profile
    PATCH fails;
  - logout with an already expired session shows an error instead of redirecting to `/login`;
  - env schema helpers (`NODE_ENV`, `LOG_LEVEL`, `loadConfig`) are duplicated in api and worker;
  - `ownedBy()` is exported but unused; `ARGON2ID_PARAMS` lives in `@jobjam/shared` (server-only);
    `common.loading` message is unused; the `API_URL` default is defined twice in the web app;
  - `IMPLEMENTATION_PLAN.md` got blank lines after headings from Prettier (whitespace only).

## Next tasks

1. Phase 2 — design system (`packages/ui`, shadcn/ui primitives on the tokens), sidebar shell,
   pages on dev fixtures.
2. Sync the locale cookie from `User.locale` after login.

## Prioritized TODO

1. Phase 2 design system and app shell.
2. Email verification and password reset (then make register non-enumerating).
3. Redis-backed throttler storage (per-IP and email + IP limits shared across instances);
   session cleanup job for expired/revoked sessions.
4. OAuth (Google/GitHub) via `Account`.
5. Docker images for api/web/worker; CI pipeline running lint, typecheck, tests, build.
