# Dentaflow

A single-clinic dental appointment booking system. Patients book and cancel
appointments online, the receptionist manages walk-in bookings and the daily
schedule, and each dentist sees their own schedule.

This implementation follows the requirements, use cases, business rules and
wireframes in [`docs/`](docs) (SRS, wireframes, diagrams), but uses a modern
web stack instead of the PHP/MySQL stack listed in the original SRS.

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) + TypeScript |
| UI | Tailwind CSS (mobile-first) |
| Database | PostgreSQL (Prisma Postgres) |
| ORM | Prisma 6.19 with the `@prisma/adapter-pg` driver adapter |
| Auth | Auth.js v5 (credentials, JWT sessions, bcryptjs hashing) |
| Hosting | Cloudflare Workers via `@opennextjs/cloudflare` |
| CI/CD | GitHub Actions |

> **Tech-decision note:** the SRS §1 lists PHP 8 / MySQL 8 / XAMPP. This repo
> intentionally implements the same requirements on Next.js + PostgreSQL,
> deployed to Cloudflare. All functional requirements, business rules and
> screens are preserved.

## Features

- Register (including BR-06: online registration links an existing walk-in
  patient by mobile number) and log in with **mobile number or email**.
- View free 30-minute slots per dentist and date (clinic open Sunday–Thursday,
  09:00–17:00).
- Book and cancel appointments; cancellation only changes the status, so the
  slot becomes free again.
- Receptionist view of all appointments by date, grouped by dentist, plus
  walk-in / phone booking (find patient by mobile or add a new one).
- Dentist view of their own booked appointments for a chosen date.

## Screens and routes

| Screen | Route | Role | Requirements |
| --- | --- | --- | --- |
| S01 Login | `/login` | All | FR-02 |
| S02 Register | `/register` | Patient | FR-01 |
| S03 My appointments | `/appointments` | Patient | FR-05, FR-06 |
| S04 Book appointment | `/book` | Patient | FR-03, FR-04 |
| S05 Appointments by date | `/reception` | Receptionist | FR-07, FR-09 |
| S06 New booking (walk-in) | `/reception/new` | Receptionist | FR-03, FR-08 |
| S07 My schedule | `/schedule` | Dentist | FR-10 |

## Business rules in the database

`prisma/migrations/20261125090100_constraints/migration.sql` enforces:

- A dentist's slot can be `BOOKED` only once, and a patient cannot hold two
  `BOOKED` appointments at the same date and time. Both use **partial unique
  indexes** (`WHERE status = 'BOOKED'`), so cancelled rows never block a slot.
  This satisfies NFR-04 (concurrent booking safety) better than a plain
  `SELECT … FOR UPDATE`.
- Only the 16 valid 30-minute start times (`09:00`…`16:30`) are allowed.
- Only Sunday–Thursday dates are allowed.

## Local development

### 1. Prerequisites

- Node.js 22+ (24 tested)
- A [Prisma Postgres](https://console.prisma.io) database (any PostgreSQL 14+
  works too). The app connects with the `pg` driver via `@prisma/adapter-pg`;
  use the direct `postgres://…` connection string.

### 2. Install and configure

```bash
npm install
cp .env.example .env
```

Set `DATABASE_URL` (Prisma Postgres direct `postgres://…` URL) and `AUTH_SECRET`
(generate one with `openssl rand -base64 32`).

### 3. Create the schema and seed data

```bash
npx prisma migrate deploy   # or: npm run db:migrate (dev, creates new migrations)
npm run db:seed
```

### 4. Run

```bash
npm run dev
```

Open http://localhost:3000.

### Demo accounts (after seeding)

Password for all accounts: `dentaflow123`

| Role | Login |
| --- | --- |
| Patient | `0500000201` |
| Receptionist | `0500000100` |
| Dentist (Dr. Alice) | `0500000001` |

There is also a walk-in patient with mobile `0500000299` and no password, to
demonstrate BR-06 (register with that mobile to link the existing appointments).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) |
| `npm run db:migrate` | Create/apply a dev migration |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:seed` | Seed services, staff and demo patients |
| `npm run db:studio` | Prisma Studio |
| `npm run cf:build` | Build the Cloudflare (OpenNext) bundle |
| `npm run cf:preview` | Preview the Worker locally |
| `npm run cf:deploy` | Deploy the Worker |

## Tests

- `tests/slots.test.ts` — slot generation, clinic days, timezone handling,
  past-slot detection.
- `tests/validation.test.ts` — input validation.
- `tests/booking-concurrency.test.ts` — optional integration test proving that
  two simultaneous bookings of the same slot cannot both succeed. Run it against
  a seeded database with:

  ```bash
  RUN_DB_TESTS=1 DATABASE_URL="postgres://…" npm test
  ```

## Deployment (GitHub + Cloudflare Workers)

### 1. Create the database

Create a Prisma Postgres database (choose a region close to your users) and copy
its `postgres://` connection string.

### 2. Push to GitHub

```bash
git init
git add .
git commit -m "Initial Dentaflow implementation"
git branch -M main
git remote add origin https://github.com/<you>/dentaflow.git
git push -u origin main
```

### 3. Apply migrations

```bash
DATABASE_URL="postgres://…" npx prisma migrate deploy
DATABASE_URL="postgres://…" npm run db:seed
```

### 4. Configure GitHub Actions secrets

In the repository settings add:

| Secret | Value |
| --- | --- |
| `DATABASE_URL` | Prisma Postgres connection string |
| `AUTH_SECRET` | Long random string |
| `CLOUDFLARE_API_TOKEN` | Token with the *Edit Cloudflare Workers* permission |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID |

On every push to `main`, `.github/workflows/deploy.yml` runs:

1. `verify` — install, generate Prisma client, lint, typecheck, tests, build.
2. `migrate` — `prisma migrate deploy` against the production database.
3. `deploy` — build the OpenNext bundle, deploy the Worker with Wrangler, and
   push the `DATABASE_URL` / `AUTH_SECRET` runtime secrets.

### 5. Manual deploy (optional)

```bash
npx wrangler login
npm run cf:build
npx wrangler secret put DATABASE_URL
npx wrangler secret put AUTH_SECRET
npm run cf:deploy
```

The Worker uses the `nodejs_compat` flag and connects through **Cloudflare
Hyperdrive** (the `HYPERDRIVE` binding in `wrangler.jsonc`), which pools
connections at the edge. `@opennextjs/cloudflare` patches the generated Prisma
client for Workers at build time. Hyperdrive query caching is **disabled** so
booking and slot data are always fresh.

Create the Hyperdrive config once (use your Prisma Postgres direct URL):

```bash
npx wrangler hyperdrive create dentaflow-db \
  --connection-string="postgres://…?sslmode=require" \
  --caching-disabled --binding HYPERDRIVE --update-config
```

> **Performance:** DB-backed pages render in roughly 130–175 ms median when
> warm. Prisma uses one client per request (Workers must not reuse a database
> connection across requests) and Hyperdrive pools connections at the edge;
> relations are loaded with JOINs. The first request after idle can be slower
> because Prisma Postgres scales to zero; add a keep-warm ping if that matters.
>
> **Bundle size:** production builds use webpack (`next build`) and are deployed
> with `wrangler deploy --minify`, which keeps the Worker script at roughly
> 2.1 MiB gzipped — under Cloudflare's 3 MiB free-tier limit. If the app grows
> past that, the Workers Paid plan allows up to 10 MiB.
>
> **Prisma version:** Prisma is pinned to `6.19.0` (client, CLI and
> `@prisma/adapter-pg` kept in lockstep). Prisma 7's query compiler compiles
> WebAssembly at runtime, which Cloudflare Workers forbids; 6.19 is patched by
> OpenNext at build time and works on Workers.

## Project structure

```
src/
  app/            route groups for auth, patient, reception and dentist screens
  actions/        server actions (auth, booking, patients)
  components/     Tailwind UI components and forms
  lib/            auth, Prisma client, slot engine, validation, helpers
prisma/
  schema.prisma   data model (User, Dentist, Service, Appointment)
  migrations/     SQL migrations incl. business-rule constraints
  seed.ts         demo data
tests/            Vitest unit + optional DB concurrency tests
docs/             original SRS, wireframes and diagrams
```

## Requirement traceability

| FR | Where |
| --- | --- |
| FR-01 Register (BR-06) | `src/actions/auth.ts` (`registerAction`), `/register` |
| FR-02 Login/logout/redirect | `src/lib/auth.ts`, `src/middleware.ts` |
| FR-03 Free slots | `src/actions/booking.ts` (`getFreeSlotsAction`), `src/components/SlotGrid.tsx` |
| FR-04 Book | `src/actions/booking.ts` (`bookAppointmentAction`) |
| FR-05 My appointments | `/appointments` |
| FR-06 Cancel own | `cancelAppointmentAction` |
| FR-07 Appointments by date | `/reception` |
| FR-08 Walk-in booking | `createWalkInAction`, `findPatientAction`, `/reception/new` |
| FR-09 Cancel any | `cancelAppointmentAction` |
| FR-10 Dentist schedule | `/schedule` |
