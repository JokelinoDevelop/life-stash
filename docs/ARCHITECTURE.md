# LifeStash — Architecture

LifeStash is a private, online-first PWA for keeping everyday records and reminders. **Garage** is the first module; **Finances** (income, spending, invoices; see `docs/FINANCES-SPEC.md`) is the second; **Fitness** (trainings on a calendar, body weight; personal to each user) is the third.

## Goals

Open the app and quickly answer, per car:

- What has been done to this car?
- What is due next?
- How much have I driven?
- What have I spent?

## Stack (runs at €0/month)

| Layer | Choice |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, `vite-plugin-pwa` |
| Routing / data | TanStack Router (file-based), TanStack Query |
| Forms | TanStack Form, one Zod schema per form |
| UI | Tailwind CSS v4, shadcn/ui (+ registries when useful), lucide icons |
| i18n | i18next + react-i18next (English, Macedonian) |
| API | Hono on a single Cloudflare Worker |
| Database | Cloudflare D1 (SQLite) + Drizzle ORM |
| Auth | Email + password (PBKDF2) and/or passkeys (SimpleWebAuthn), recovery codes, DB-backed sessions |
| Photos | Backblaze B2 (private bucket, presigned URLs via `aws4fetch`) |
| Reminders | Worker cron trigger (daily) + Web Push (`@pushforge/builder`, VAPID) |
| Hosting | Worker static assets on `*.workers.dev` |
| Tooling | pnpm, oxlint + oxfmt via Ultracite, Vitest, TypeScript strict |

### Sign-in without an auth framework

Users sign in with email + password (works on any device, e.g. Linux PCs without passkeys) and/or passkeys, with one-time recovery codes as a fallback. Passwords are hashed with PBKDF2-SHA256 (100,000 iterations, the Workers maximum) via Web Crypto; five failed attempts lock password sign-in for 15 minutes. Hashing may occasionally exceed the free plan's 10 ms CPU budget, which only affects the rare sign-in request. Changing credentials needs the current password unless the session is less than 15 minutes old. Sessions are random 256-bit tokens in an `HttpOnly; Secure; SameSite=Lax` cookie; only their SHA-256 hash is stored. Recovery codes are high-entropy and stored as SHA-256 hashes.

**App lock** (Settings › Sign-in & security › Fingerprint to open) is per session, so per browser/device, and survives signing in again on that browser. With it on, a session quiet for 5 minutes is locked: `requireAuth` answers `423 locked` and `/api/auth/status` reports `locked`, so the SPA shows the lock screen instead of the app. Only `/api/auth/unlock/*` (behind `requireSession`) answer then: a passkey assertion with `userVerification: "required"` limited to the user's own passkeys (the phone's fingerprint, face or PIN prompt), or the password (same lockout as sign-in). Signing out is the last resort. The client also shows the lock at once when it comes back from the background after the idle time, but the server decides; activity is written at most once a minute and only while app lock is on.

There is no public sign-up. First-run setup works only while no user exists, and that first account is the **admin**. After that, only the admin can let people in, from Settings › People (`/api/admin/*`, guarded by `requireAdmin`): they create a one-time invite link (256-bit token, only its SHA-256 stored, valid 7 days) and decide there whether the person **joins the admin's household** or **gets a new one of their own**. The invitee opens `/invite/<token>`, sets their name, email and password (they can't choose the household), and is signed in. Claiming an invite is a single conditional `UPDATE`, so a link can't be used twice. The admin can also revoke invites, disable an account (its sessions end and `createSession` refuses it) and move someone into the admin's household later. With a recent sign-in, admins can permanently delete another account, active or disabled. One D1 batch removes personal data and the accepted invite, preserving shared records unless this was the last member. In that case it queues the household’s storage prefix for B2 deletion and removes the current household. The Worker attempts file cleanup after the response and retries outstanding deletes daily. It lists and removes all versions and delete markers under the exact household prefix, including uploads without metadata. A final sweep runs after signed upload URLs expire. The B2 key needs permission to list and delete files. The admin endpoints are the one place that reads across households on purpose.

## One project, one deploy

The Cloudflare Vite plugin runs the SPA and the Worker together in dev and builds them into one Worker that serves static assets and `/api/*`.

```
src/
├─ client/                 React SPA
│  ├─ app/                 shell, providers, i18n setup
│  ├─ routes/              TanStack file routes (thin: compose module components)
│  ├─ modules/garage/      Garage UI: components, forms (schema + mapper per form), queries
│  ├─ modules/settings/
│  ├─ components/ui/       shadcn components
│  ├─ i18n/                en/*.json, mk/*.json
│  └─ lib/                 api client, auth, push, photos, formatting
├─ worker/                 Cloudflare Worker
│  ├─ index.ts             exports { fetch: hono, scheduled: cron }
│  ├─ core/                auth, sessions, household context, B2, web push, errors
│  ├─ modules/garage/      <feature>/dto/<endpoint>.{request,response}.ts, routes, service
│  ├─ modules/settings/
│  └─ db/schema/           Drizzle tables per module
└─ shared/domain/          pure logic only (units, partial dates, money, reminder math)
```

### Rules

- **Modules** own a folder on both sides, their own `/api/<module>/*` routes and their own tables.
- **Each endpoint has its own request DTO and response DTO** (one file each). DTOs are never shared between endpoints, and DB rows never leave the API without a response mapper.
- **Each form has its own schema** (`schema.ts`) and a `mapper.ts` that converts form values to the API request and API responses to form defaults. Client and server never share a schema.
- **Type safety across the boundary** comes from Hono RPC (`hc<AppType>`): the client infers request/response types from the backend DTOs, so a DTO change breaks the mapper at compile time.
- **`shared/domain`** holds only pure, tested functions used by both sides. No schemas.
- **Every query is scoped by `householdId`**, which middleware attaches after authenticating.
- **Storage units**: distance always in km, money as integer minor units plus an ISO currency. Conversion happens only at the UI edge.

## Finances module (controller → service → repository)

Finances is the first module built on the layered layout from `docs/IMPLEMENTATION-PLAN.md` §1.2:

```
src/worker/modules/finances/
├─ finances.controller.ts      mounts the sub-controllers under /api/finances
├─ finances.module.ts          builds repositories + services for one household
├─ finances.cron.ts            daily purge of soft-deleted records
├─ categories/ transactions/ clients/ invoices/ settings/ overview/
│  projects/ recurring/ export/ business-profile/
│                              <feature>.controller.ts · .service.ts · .repository.ts · dto/
├─ attachments/                counts files per finance record (files live in `photos`)
├─ notifications/              overdue-invoice push heads-ups (used by the cron)
└─ household/                  household preferences and the household-time-zone clock
```

- `core/container.ts` is the per-request composition root: `requireAuth` stores a `Container` on `c.var.container`, and `container.finances` lazily builds the module. Garage still uses its older route/service files.
- Controllers validate the DTO, call one service method and map the result to the response DTO; they never import Drizzle. Services hold the rules, take repositories by constructor and never import Hono. Repositories are constructed with `(db, householdId)` and scope every query.
- Business errors use typed codes (`finances.category_in_use`, `finances.invoice_number_taken`, …) via `domainError(code, { field })`; the client translates them (`finances:errors.*`) and shows field errors on the matching input.
- Deletes are soft (`deleted_at`) so the Undo toast can call `POST …/:id/restore`.
- Invoices (F4): `InvoicesService` holds the write rules; `InvoiceReads` (list, detail, document), `InvoiceIssuing` (numbers, frozen snapshots) and `InvoicePayments` (mark paid / unpaid) sit beside it. Invoice PDFs are drawn in the browser with `@react-pdf/renderer` (`client/modules/finances/invoice-pdf`, Inter TTF with Cyrillic), loaded with `import()` only when previewing, issuing or downloading, and kept out of the service-worker precache. The same component draws the editor's live preview and the issued PDF, which is uploaded through the photos pipeline as a `generated` attachment.
- `GET /finances/export.csv?year=&type=transactions|invoices` returns a UTF-8 CSV (with BOM) as a download; it is linked directly rather than called through the RPC client.
- `GET /finances/overview` is one request for the overview page. Its "Car costs" line comes from Garage's spending service through `overview/garage-costs.ts` (service → service, read only), so car costs are never copied into the ledger.
- Tests: services with in-memory fakes; controllers through `app.request()` against a real SQLite database (`src/worker/test/sqlite-d1.ts`, Node's built-in `node:sqlite` behind a D1 shim with all migrations applied), including household isolation.

On the client, Finances lives in `src/client/modules/finances` (queries, mutations via `useAppMutation`, one schema + mapper per form) and opens its dialogs from the URL (`?dialog=transaction|category`, `id`, `entryKind`, `duplicate`) through `FinanceDialogHost`, next to Garage's host. The sidebar starts with **Today** (`/`, everything that needs action across modules), then Garage, Finances and Fitness as always-open module groups; phones get Today / Garage / Finances / Fitness / Settings.

## Fitness module (per user)

Fitness follows the Finances layout (controller → service → repository, one DTO pair per endpoint, typed `fitness.*` errors), with one difference: it is **personal**, not shared by the household.

```
src/worker/modules/fitness/
├─ fitness.controller.ts      mounts the sub-controllers under /api/fitness
├─ fitness.module.ts          builds repositories + services for one user
├─ fitness.cron.ts            the morning "Today: Leg day" push
├─ trainings/                 templates + weekly schedules (list, create, update incl. weekdays, archive, restore)
├─ sessions/                  GET /calendar, GET /occurrence, PUT /occurrence, GET /last-note, CRUD; calendar.ts merges rules and rows
├─ weight/                    list (range), upsert by date, delete
├─ overview/                  week count, streak, today's sessions, latest weight and 7/30-day change in one request
├─ settings/                  the training-reminders switch (on `user_preferences`)
├─ notifications/             DayRemindersService (used by the cron)
└─ user/                      the user's own preferences and time-zone clock
```

- `ContainerDeps` carries an optional `userId` (set by `requireAuth`); `container.fitness` refuses to build without one, so per-household crons keep working untouched. Fitness repositories are constructed with `(db, householdId, userId)` and filter on both; inserts take both from the constructor. Controller tests check isolation between two users of the same household and between households.
- "Today" and "missed" follow the **user's** time zone (`user/clock.ts`), not the household's first member.
- `fitness.cron.ts` (same daily trigger, 06:00 UTC) builds one container per user who has active trainings and `fitness_reminders` on, and sends at most one push (`sendPushToUser`, tag `fitness-YYYY-MM-DD`) listing today's planned trainings. `core/push.ts` shares the send-and-prune code between `sendPushToHousehold` and `sendPushToUser`.

On the client, Fitness lives in `src/client/modules/fitness` and opens its dialogs from the URL (`?dialog=training|session|weight`, `id`, `schedule` + `date` for a weekly occurrence, `date` for a new session or weigh-in) through `FitnessDialogHost`. Pages: `/fitness` (week summary; a month calendar via `Calendar variant="month"`: status dots on phones, a full-width grid listing each day's sessions by name on desktop; the chosen day's sessions with Skip / Done buttons (phones: a check circle and swipe; Undo in the toast and on done rows) quick-add chips (one per training: logged as done today or earlier, planned ahead; "Other…" opens the dialog; double-clicking a day opens it too) and, on wide screens, "Coming up" beside the calendar. Every change from a row or chip asks to confirm first), `/fitness/trainings`, `/fitness/weight` (line chart, entries). Today lists today's trainings; Settings › Notifications has the "Training reminders" switch. Phones get a fifth tab (Today / Garage / Finances / Fitness / Settings).

## Reminders and notifications

- A reminder is due by date, by odometer, or by whichever comes first; it may recur by months and/or km.
- Status: `overdue` (past date or odometer reached), `due-soon` (within 7 days or 1,000 km), `upcoming`.
- **Finances** (`finances.cron.ts`, same daily trigger): one push per invoice the day after it becomes overdue (`overdue_notified_at`; skipped when "Remind me about overdue invoices" is off), tapping opens Mark paid; then purges soft-deleted finance records past the 7-day undo window, with their files.
- **Fitness** (`fitness.cron.ts`, same daily trigger): one push per user in the morning listing today's planned trainings ("Today: Leg day"); off when "Training reminders" is off.
- **One heads-up per reminder** (`notified_at`): the daily cron notifies date reminders 7 days ahead; logging an odometer reading checks km reminders immediately.
- **Odometer nudge**: if no reading has been logged for N weeks (setting, default 4, 0 = off), the cron sends one nudge per car per period.
- Completing a service reminder opens a prefilled service visit; saving it completes the reminder and schedules the next one when an interval is set. Insurance/registration reminders open a prefilled expense instead.

## Photos and documents

The Worker signs short-lived S3 URLs for Backblaze B2. The browser compresses photos (max 1600 px, WebP/JPEG ~0.8) and uploads directly; PDFs (invoices, receipts) go up unchanged, up to 10 MB. Views use 1-hour presigned GET URLs; PDFs are signed with `response-content-disposition: inline` and their original file name so they open in a new tab. If B2 is not configured, photo and attachment controls are hidden.

Locally the same code talks to [Garage](https://garagehq.deuxfleurs.fr/) (`docker-compose.yml`, `dev/garage/garage.toml`): `pnpm storage:up` starts it and `pnpm storage:setup` (`scripts/garage-setup.ts`) creates the bucket, key and CORS rule and fills `.dev.vars`. URLs are path-style (`endpoint/bucket/key`), which both B2 and Garage accept.

## Configuration

`wrangler.jsonc` holds bindings (D1, assets, cron). Secrets (`wrangler secret put`):

| Secret              | Purpose                                          |
| ------------------- | ------------------------------------------------ |
| `B2_ENDPOINT`       | e.g. `https://s3.eu-central-003.backblazeb2.com` |
| `B2_REGION`         | e.g. `eu-central-003`                            |
| `B2_BUCKET`         | bucket name                                      |
| `B2_KEY_ID`         | application key id (bucket-scoped)               |
| `B2_APP_KEY`        | application key                                  |
| `VAPID_PUBLIC_KEY`  | Web Push public key                              |
| `VAPID_PRIVATE_JWK` | Web Push private key (JWK JSON)                  |
| `VAPID_SUBJECT`     | `mailto:` contact for push services              |

For local dev put them in `.dev.vars` (git-ignored). See `README.md` for setup steps.

## Not in v1

Offline mode, family sharing UI, OCR, mileage-based due-date prediction.
