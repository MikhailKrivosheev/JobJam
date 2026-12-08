# JobJam — Development Log

Quick start and commands: [`README.md`](README.md). Architecture: [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Current state

Phase 1 (Foundation) is implemented and verified locally (2026-11-23). Phase 2 Part 1 (design
system, app shell, Settings on the real API) is implemented and checked in the browser against the
API (2026-12-07). Phase 2 Part 2 (shared contracts, dev fixtures, Overview, Vacancies, vacancy
details) is implemented and checked in the browser (2026-12-08). Part 3 (Applications, Auto Apply,
Search Profiles, Integrations) is implemented and checked in the browser (2026-12-08), so every
Phase 2 page exists; all of them except Settings run on dev fixtures until Phases 3–6. The final
Phase 2 fix round (2026-12-08) made "saved" one thing with the board's "Saved" column (review T2)
and closed review notes П1–П3 and the remaining focus losses.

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

## Phase 2 Part 1 — design system, app shell, Settings (2026-12-07)

| Area       | What exists                                                                                                                                                                                                                                                                                                                                                                      | Status |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Tokens     | `globals.css`: semantic CSS variables on `:root` (dark values) mapped in `@theme inline`; compact type scale 12/13/14/16/20/24/28; radii `mark` / `item` / `control` / `card`; `danger-solid`, `on-danger`, `thumb`; overlay shadow; animations; `focus-ring` utility                                                                                                            | ✅     |
| Primitives | `src/shared/ui`: Button, IconButton, Input, SearchInput, Textarea, Label, FormField, Select, DropdownMenu, Checkbox, Switch, Slider, Tabs (underline / segmented), Badge, StatusDot, Card, StatCard, Table, Dialog, ConfirmDialog, Sheet, Tooltip, Skeleton, Avatar, CompanyLogo, Progress, Separator, EmptyState, ErrorState, Toaster, DisabledFeature, PageHeader, Logo, Alert | ✅     |
| `/dev/ui`  | Every primitive and state; `notFound()` in production builds (checked: 404 on `next start`)                                                                                                                                                                                                                                                                                      | ✅     |
| App shell  | Sidebar (280 px, 7 sections, active state, user menu: settings / language / sign out), top bar + left drawer under `lg`, skip link                                                                                                                                                                                                                                               | ✅     |
| Sections   | `/vacancies`, `/applications`, `/auto-apply`, `/search-profiles`, `/integrations`, `/` — PageHeader + "in progress" placeholder                                                                                                                                                                                                                                                  | ✅     |
| Settings   | Tabs Profile / Security. Profile form (`PATCH /me/profile`, only changed fields, server field errors, toast), interface language (profile + cookie), active sessions with revoke and confirm (current session = sign out)                                                                                                                                                        | ✅     |
| Auth pages | Restyled with FormField / Input                                                                                                                                                                                                                                                                                                                                                  | ✅     |

Tests: `apps/web` now runs Vitest (`pnpm --filter @jobjam/web test`): nav active matching,
initials and the logo color index, profile form mapping (blank → `null`, changed fields only,
shared error keys), time zone options, user-agent parsing and session ordering — 22 tests.

Decisions:

- Design system lives in `apps/web/src/shared/ui` (plan), not in a separate `packages/ui`
  (ARCHITECTURE §1): only the web app uses it.
- New web dependencies: `radix-ui` 1.8.1, `class-variance-authority` 0.7.1, `clsx` 2.1.1,
  `tailwind-merge` 3.7.0, `lucide-react` 1.71.0, `sonner` 2.0.8; dev: `vitest` 5.1.0. No
  `tw-animate-css`: the few animations are keyframes in `globals.css`.
- Not-yet-implemented actions use `DisabledFeature`: the control gets `aria-disabled` (not
  `disabled`), so it stays focusable, its click is cancelled, and the reason "Будет доступно позже"
  / "Available later" is both its tooltip and its accessible description.
- Any `UNAUTHENTICATED` answer to a query or mutation clears the query cache and goes to `/login`
  once (`SignedOutRedirect`), including sign-out with an already expired session. Queries are
  not retried on 4xx; other failures are retried once.
- Contrast: filled destructive buttons use `danger-solid` (#c62f2f, white text 5.4:1); `danger`
  (#f04f4f) is only for text on dark surfaces. Company-logo fallbacks use tinted backgrounds with
  colored letters instead of white on saturated colors.
- Light-theme readiness: components use only token colors and radii; the active theme comes from
  `shared/config/theme.ts` (`data-theme` on `<html>`, Toaster theme).
- Dialogs without a Radix trigger (`ConfirmDialog`) take `returnFocusTo`; the session list
  returns focus to the "Revoke" button, or to the card title when that row is gone. The mobile
  drawer opens through `SheetTrigger`, so focus returns to the burger; on open it focuses the
  current nav item (Radix would otherwise skip all links and land on the user menu).
- The profile form keeps unsaved edits when the profile changes elsewhere (e.g. a language
  switch): it resets with `keepDirtyValues`.
- Inputs and selects use 16 px text below `sm` so iOS Safari does not zoom in on focus.
- `useLocaleSwitch` and its server action live in `shared/i18n` (used by the locale switcher, the
  language card and the user menu; features do not import each other).
- The locale switch now saves the profile first and sets the cookie after it, so a failed PATCH
  no longer leaves them out of sync; errors are shown as a toast (text, not just colour).
- `PROFILE_TEXT_LIMITS` is exported from `@jobjam/shared` for the "About" character counter.
- No "Pro Plan" card or upgrade button (product decision: no billing for now).

Known issues (Part 1):

- Resolved: the "4 Issues" badge of the Next dev overlay on `/dev/ui` (review T4/П2) were next-intl
  `MISSING_FORMAT: percent` errors from `format.number(x, 'percent')`; fixed in Part 1 by passing
  `{ style: 'percent' }`. A clean `next dev` run in Part 2 showed no issues on `/` and `/vacancies`.
- No "sign out everywhere" button: the API has no bulk endpoint; sessions are revoked one by one.
- Time zone select: typing finds a zone only by the start of its name (`Europe/Mos…`), not by a
  city in the middle; a searchable combobox can replace it in Part 2–3.
- Sidebar proportions were measured against the mockup at 1440 px: mockup ≈ 283 px sidebar,
  45 px nav items with a 50 px pitch; ours 280 px, 44 px items, 48 px pitch (slightly denser on
  purpose). Comparison: `compare-overview-1440.png` in the task folder.

## Phase 2 Part 2 — contracts, dev fixtures, Overview, Vacancies (2026-12-08)

| Area            | What exists                                                                                                                                                                                                                                                                                                                 | Status |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Contracts       | `@jobjam/shared`: `vacancy.ts` (list item, details, `VacancyMatch`, list query, cursor page with tab counts, user state + `applyVacancyUserStateUpdate`), `overview.ts` (stats, activity, source shares, agent status, automation activity), `pagination.ts`                                                                | ✅     |
| Data seam       | `entities/{vacancy,overview}/api/source.ts`: fixtures in development, an empty source in production (dynamic import behind `NODE_ENV`, dropped from production bundles — checked)                                                                                                                                           | ✅     |
| Fixtures        | `src/shared/fixtures/`: 40 vacancies (ru/en, hh / habr / telegram / greenhouse / lever / ashby, two-source merges, RUB/USD/EUR, hour/month/year, scores 45–92, no-salary and no-analysis cases), overview stats, activity, sources, automation log; 300–600 ms latency; output validated with the shared schemas            | ✅     |
| Overview `/`    | Greeting + agent pill (→ Auto Apply), 4 stat cards, extra metrics strip (awaiting / offers / rejections / conversion), activity area chart (7/30/90 days), sources donut, recent vacancies (→ details), agent activity                                                                                                      | ✅     |
| Vacancies       | Tabs with counts, debounced search, sort, filters sheet (source, format, employment, salary + currency, min match, skills), 3/2/1-column grid, load more; everything in the URL                                                                                                                                             | ✅     |
| Vacancy details | Sheet at `?vacancy=<id>`: facts, AI analysis (score ring, sub-scores, matched / missing skills, strengths, concerns, recommendation), description as plain text, requirements, responsibilities, conditions, languages, sources, company; save / interesting / hide / open original; letter and apply are `DisabledFeature` | ✅     |
| States          | Skeleton / empty / error with retry for every widget; dev-only `?state=loading\|empty\|error`                                                                                                                                                                                                                               | ✅     |
| Charts          | Recharts 3.11.0 through `shared/ui/chart.tsx` (shadcn wrapper, token colors), `ScoreRing` (plain SVG)                                                                                                                                                                                                                       | ✅     |

Tests: `apps/web` 16 files / 56 tests (fixtures parse, filtering / sorting / cursor pagination, URL
filter parsing, optimistic page patch, the mutation cache lookup with a details entry in the cache,
safe URLs, salary formatting, relative time per locale, score bands, source slices, widget state);
`packages/shared` 2 files / 12 tests.

Decisions:

- `VacancyMatch.recommendation` is `strong_match | possible_match | poor_match`, as in the master
  prompt; the UI labels are "Стоит откликнуться / Можно рассмотреть / Лучше пропустить".
- Data comes through one seam per entity. Production builds use an empty source and show empty
  states until the real APIs land (Phases 3–6).
- Save, ignore and "interesting" live in memory: they survive client navigation and reset on reload.
  Saving and ignoring exclude each other; "ignore" shows an Undo toast. Updates are optimistic in
  every cached list (cards leave a tab at once, tab counts and totals shift), then lists are
  refetched. Marks of one vacancy run one after another (TanStack mutation `scope` per vacancy id).
- When a card leaves the open tab (hide, unsave on "Saved", restore on "Hidden"), focus moves to the
  next card's title, else the previous one, else the tab panel.
- External data is never trusted at render time: links are rendered only for http(s) URLs, logos only
  for same-origin paths or http(s) (the contract allows https logos only), `?vacancy=` must be a
  UUID.
- `ScoreRing` is plain SVG, so `/vacancies` does not load Recharts (only `/` and `/dev/ui` do;
  checked in the build's client reference manifests).
- Filters, search, tab, sort and the open vacancy are kept in the URL through native
  `history.pushState` / `replaceState` (Next syncs `useSearchParams`, no server round trip). Search
  replaces history; other changes push. Closing a vacancy opened from the list goes Back.
- Salary comparisons in fixtures use fixed rates (USD 90, EUR 98 RUB) and convert hour / year to a
  month; the real API owns this later.
- Relative time: English uses the `narrow` style ("2h ago"), Russian `short` ("2 ч назад"), because
  CLDR's Russian `narrow` is "-2 ч".
- `en.json` is type-checked against `ru.json` (`satisfies` in `src/i18n/request.ts`): a missing
  English key fails `typecheck`.
- Blocks not in the mockup, designed in its language: extra metrics strip under the stat cards,
  agent activity card (modeled on "Recent Automation Activity" from the Auto Apply screen), the
  filters sheet, the vacancy details sheet, a card menu (details / interesting / hide), "interesting"
  and application-status badges on cards, a legend on the activity chart.
- The mockup's split "Filters ▾" button has no defined second action; a single "Filters" button with
  an active-filter count is used, and sorting is a separate select.

Type sizes measured on the mockup (1440 px). Two methods: cap height of capitals and text width
re-measured in Inter with canvas. The mockup is not consistent between screens.

| Element                       | Cap height | Width       | Used                         |
| ----------------------------- | ---------- | ----------- | ---------------------------- |
| Navigation item               | ≈ 16–19    | 15.0        | 15 (new `text-md`)           |
| Page title (Overview)         | ≈ 27       | 23.2        | 24                           |
| Page title (Vacancies)        | ≈ 24       | 21.2        | 24                           |
| Page subtitle                 | ≈ 16       | 14.6        | 15                           |
| Stat value                    | ≈ 35       | 31–32       | 32 (new `text-4xl`)          |
| Stat label / delta line       | —          | 13.9 / 14.9 | 14                           |
| Card title                    | —          | 16          | 16 (`CardTitle` → `text-lg`) |
| Vacancy title in rows / cards | —          | 15.5 / 14.5 | 15                           |

Layout at 1440 px vs mockup: stat cards 260×150 at y 138 (mockup ≈ 256×158 at y ≈ 143), activity /
sources cards 596 / 476 px wide (≈ 589 / 473), vacancy cards 352 px wide with 16 px gaps (≈ 360 /
17). Comparisons: `compare-overview-1440.png`, `compare-vacancies-1440.png` in the task folder.

Known issues (Part 2):

- Company logos are letter fallbacks: fixtures have no logo images (no external hosts).
- Source links in fixtures point to real job boards with made-up ids (they open a 404 there).
- AI analysis texts in fixtures are in the vacancy's language, not in the interface language.
- The Next dev overlay may show a stale hydration warning after quick successive edits of a
  server-rendered component; it disappears after restarting `next dev` (checked: no issues on a
  clean start).

## Phase 2 Part 3 — Applications, Auto Apply, Search Profiles, Integrations (2026-12-08)

| Area            | What exists                                                                                                                                                                                                                                                                          | Status |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Contracts       | `@jobjam/shared`: `application.ts` (list item, details with history / notes / submitted letter, list query, status change + note input, `applyApplicationStatusChange`), `automation.ts` (settings, rules, update, log page, status), `search-profile.ts`, `integration.ts`          | ✅     |
| Applications    | `/applications`: Board (all 10 statuses of master prompt §4.8, horizontal scroll inside the board), Table (sortable, `aria-sort`), search, source filter, view / sort / open card in the URL; details sheet `?application=<id>` with status change, history, notes, submitted letter | ✅     |
| Auto Apply      | `/auto-apply`: master switch card, mode (manual / assisted / automatic, confirm before automatic), rules form (RHF + shared Zod, dirty / reset / save), sources toggles, recent activity + full log sheet with kind filter                                                           | ✅     |
| Search Profiles | `/search-profiles`: cards with status, summary, sources; create / edit sheet with every §4.4 field (chips inputs, salary range validation), pause / resume, delete with confirm                                                                                                      | ✅     |
| Integrations    | `/integrations`: catalog of 3 initial + 6 future sources, planned capabilities, notes, "Connect" is `DisabledFeature`; never claims a source works                                                                                                                                   | ✅     |
| New primitives  | `ChipsInput`, `CheckboxGroup` (moved out of the filters sheet), `RadioCards`, `DebouncedSearch` (moved out of Vacancies), `Switch size="lg"`, `PageHeader actionsClassName`; `SourceMark` (letter marks, no third-party logos)                                                       | ✅     |

Tests: `apps/web` 26 files / 92 tests (adds board grouping and counts, table sorting, applications
URL state, rules form and search-profile form mapping, automatic-mode authorization, fixtures of
applications / automation log / search profiles, integration catalog honesty, chips input, leave
focus incl. a failed mark, future-time clamp); `packages/shared` 3 files / 24 tests (status change
with history entry, schemas of automation settings, search profiles, integrations).

Decisions:

- **One application status list, in the UI and the database** (review K1). Migration
  `20261207185259_application_pipeline_statuses`: Prisma `ApplicationStatus` is now the 10 statuses
  of master prompt §4.8 (`discovered … withdrawn`), the old submission values moved to a new nullable
  `Application.submissionState` enum (`draft, queued, submitted, failed`), the default status is
  `discovered`. `@jobjam/shared` has a single `APPLICATION_STATUSES` (+ `SUBMISSION_STATES`);
  `VacancyListItem.applicationStatus` uses it ("Discovered" is not shown as a badge on vacancy cards).
  The dev DB had no application rows; `prisma migrate dev` refuses to run in a non-interactive shell,
  so the SQL was generated with `prisma migrate diff --from-config-datasource --to-schema` and applied
  with `prisma migrate deploy`.
- "Saved" on a vacancy and the "Saved" board column are one thing (user decision T2, see the fix
  round below and ARCHITECTURE §9).
- A manual status change may move a card to any other status (the user corrects their own CRM), never
  to the same one; it writes a `manual` history entry, keeps the first `appliedAt`, and suggests the
  next step by status (`applyApplicationStatusChange`, shared so the API can reuse it). Marking an
  application as sent by hand sets `mode: manual` ("Marked as sent by you"): the agent is never
  credited with a submission it did not make. `mode` is null until the application is sent.
- The board shows every column, in §4.8 order, but opens scrolled to "Applied", so at 1440 px the
  mockup's Applied / Viewed / Responded / Interview are in view; a "← 3 columns" button (and a fade)
  shows that more columns are to the left. The initial scroll runs once and only while the board is
  unscrolled, so it never fights the user.
  Columns are 264 px like the mockup. No "Add card" (it would need a vacancy picker) and no drag and
  drop (Phase 5): cards move through a "Move to…" menu, and focus follows the moved card.
- Board cards: in Russian the status line and "Совпадение 92 %" do not fit side by side in 216 px, so
  the match drops to a second line on the right; English fits on one line like the mockup. Only the
  verified marker is shown on cards; the table and the details also mark agent-set statuses.
- Table: salary is not sortable (ranges in different currencies and periods need the API's exchange
  rates); empty values sort last in both directions.
- Applications are built from the vacancy fixtures, so "Open vacancy" in the details leads to the real
  vacancy card, and status changes update the vacancy badge (`['vacancies']` is invalidated).
- Auto Apply: the master switch, the mode and the source toggles apply at once (optimistic, toast on
  failure); the rules are a form with Save / Discard. Turning on automatic submissions (mode
  automatic while enabled, or enabling while in automatic mode) needs a confirm dialog
  (`needsAuthorization`). List rules open a dialog editor, as the mockup's "value ›" rows suggest.
- The Overview agent pill and "agent activity" now read the same automation fixtures as Auto Apply,
  so switching the agent off on Auto Apply shows "Agent off" on Overview.
- Honest UI: the Sources card always says that no platform is connected and that the agent will
  not send applications until one is; a source whose planned capabilities do not include applying
  (Habr Career, Telegram) has a disabled toggle and the visible reason "does not support applying"; Integrations has a notice that integrations do not work yet,
  capabilities are labeled "Planned", and "Connect" is disabled with "Available later".
- The integration catalog is product data, not demo data: it lives in
  `entities/integration/model/catalog.ts` and ships in production too (all sources not connected or
  coming soon). `linkedin` and `indeed` were added to `SOURCE_KEYS`.
- Production builds: applications and search profiles show empty states, Auto Apply shows "not
  available yet" (settings source answers NOT_FOUND); fixture modules are absent from the bundle and
  Recharts is not loaded on the four new routes (checked in the client reference manifests).
- Edit / delete of a search profile open dialogs owned by the list, so they outlive the card; after
  delete focus moves to the nearest card, after edit back to the card.

- Submitted cover letters carry `origin` (`ai_generated | user_written | ai_edited_by_user`) and show
  it as a badge with "This is the letter as it was sent".
- Consent for automatic submissions: `AutomationSettings.automaticAuthorizedAt`, set by the server
  (the fixture) when automatic sending gets turned on; clients cannot send it. `needsAuthorization`
  lives in `@jobjam/shared` so the API can enforce it in Phase 6.
- Focus (review Д1): a loading or `aria-disabled` `Button` stays focusable and ignores activation
  instead of using native `disabled` (which sends focus to `<body>`); this also covers Settings and the
  auth forms. Form buttons with nothing to save are `aria-disabled`. Removing a chip focuses the next
  chip or the field; a full chips field is read-only, not disabled; moving a table row keeps focus on
  its menu button; the status select is not disabled while a change is saved.
- Unsaved search-profile edits: Esc, a click outside, the close button and "Cancel" ask "Close without
  saving?" ("Keep editing" / "Discard"); without changes the sheet closes at once.

Carry-overs from the Part 2 review:

- Н2: `isSafeImageSrc` rejects `/\host` paths (+ test).
- Н3: a failed save / ignore cancels the pending focus move (`onStay` → `cancelLeave`, + test).
- Н4: stat card labels wrap instead of truncating and the icon is hidden below `sm`
  ("Собеседования" is whole at 375 px, checked in the browser).
- Н1: hiding a vacancy from the open details sheet now returns focus to the nearest card on close.

Blocks not in the mockup, designed in its language: the board columns beyond the four of the mockup
and their empty placeholder, the card "…" menu, the table view, the application details sheet, the
Auto Apply mode card, today's count in the master switch card, the source rows' connection status,
the rule editor dialogs, the full activity log sheet, the Search Profiles page and form, the
Integrations page.

Measurements at 1440 px (mockup quadrant scaled to 1440): board columns 264 px wide with 14 px gaps
(mockup ≈ 264 / 14), cards 242 px wide (≈ 242), 92–112 px tall (≈ 122: the mockup's cards have more
inner spacing); Auto Apply columns 493 / 579 px (≈ 501 / 588), master switch card 343–451 × 72 px
(≈ 333 × 74, wider in Russian). Comparisons: `screens/part3/compare-applications-1440.png`,
`compare-applications-1440-en.png`, `compare-auto-apply-1440.png` in the task folder.

Known issues (Part 3):

- The fixture "today" count of Auto Apply depends on the local time of day (log items are a few hours
  old), so it may read "0 of 10" right after midnight.
- Fixture texts (notes, cover letters) are in the vacancy's language, not the interface language.

## Phase 2 fix round — one "Saved", undo, focus (2026-12-08)

- **"Saved" = the application in status `saved`** (user decision T2). In the dev fixtures one
  in-memory source serves both pages: `userState.saved` and the vacancy's badge are derived from its
  application on every read. Saving a vacancy adds a card to "Saved" (or moves a "Discovered" card
  there); unsaving removes it while it is still in "Saved". A vacancy whose application went further
  is "in progress": its bookmark is `aria-disabled` with the reason ("The application is already in
  progress: «Applied». Change its status on the applications board."), and it is not in the "Saved"
  tab, so the tab count always equals the column count (2 = 2 in the fixtures; vacancy 5 lost its
  separate `saved` mark, rows no longer carry `saved` at all). Save and unsave show a toast with
  "Undo"; undo brings back the very same card (history and notes included). Both pages share the
  TanStack Query cache: a vacancy mark invalidates `['applications']`, a status change
  `['vacancies']`. The "Saved" badge is no longer shown on vacancy cards (the bookmark says it).
- `SavedVacancy` is not dropped yet (destructive); it goes with the first real save API, see
  IMPLEMENTATION_PLAN Phase 3 / 5. `VacancyUserState.saved` stays as a derived field.
- **Undo on the board (П1)** reverts the move instead of making another one: the fixture keeps the
  card from before each change and `revertApplicationStatusChange` (shared) restores it — status,
  `appliedAt`, `mode`, `submissionState`, next step, history; notes written since stay. Only the
  latest change can be undone (otherwise 409 CONFLICT). "Saved" → "Applied" → "Undo" shows
  "No application yet" again (checked in the browser).
- **П2:** the "‹ N" hidden-columns counter is also recomputed by a `ResizeObserver` on the board.
- **П3:** migration `20261207223914_application_mode_nullable` — `Application.mode` is nullable
  without a default (`DROP NOT NULL`, `DROP DEFAULT`), matching the contract; nothing wrote to it.
  Generated with `prisma migrate diff`, applied with `prisma migrate deploy`.
- **Focus:** "Reset" in the filters sheet, the RU/EN buttons on the sign-in pages and the language
  select in Settings no longer become natively `disabled` while busy (`aria-disabled` / a guard), so
  focus stays on them (checked with `document.activeElement` in the browser).

Tests: `packages/shared` 32 (adds revert and "saved" derivation), `apps/web` 27 files / 101 (adds
the fixture source: saved tab = "Saved" column, save / unsave / undo, in-progress untouched,
undo of a mistaken "applied", double undo → conflict).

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
  - env schema helpers (`NODE_ENV`, `LOG_LEVEL`, `loadConfig`) are duplicated in api and worker;
  - `ownedBy()` is exported but unused; `ARGON2ID_PARAMS` lives in `@jobjam/shared` (server-only);
    the `API_URL` default is defined twice in the web app;
  - `IMPLEMENTATION_PLAN.md` got blank lines after headings from Prettier (whitespace only).

## Next tasks

1. Phase 3 — vacancy engine (HeadHunter adapter, search profiles API, vacancy feed API).
2. Drop `SavedVacancy` together with the first real save API (Phase 3 or 5).
3. Sync the locale cookie from `User.locale` after login.

## Prioritized TODO

1. Phase 3 (vacancy engine) and the real APIs behind the Phase 2 pages.
2. Email verification and password reset (then make register non-enumerating).
3. Redis-backed throttler storage (per-IP and email + IP limits shared across instances);
   session cleanup job for expired/revoked sessions.
4. OAuth (Google/GitHub) via `Account`.
5. Docker images for api/web/worker; CI pipeline running lint, typecheck, tests, build.
