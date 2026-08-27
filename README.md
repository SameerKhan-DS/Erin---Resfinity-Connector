# SOL-POC

A full-stack POC with two things living side by side:

- **SOL Platform** (`/` — the default landing page) — the current focus: an ingestion/projection pipeline that pulls real villa data from ERIN into a canonical Postgres model, and serves it back out to authenticated consumers (Solmar, Resfinity) in multiple formats. See `plan.md` for the phase-by-phase build log and `learning.md` for a deep technical walkthrough (architecture, patterns, DB internals, gotchas).
- **The legacy app** (`/legacy/*`) — the original generic-supplier-connector POC this project started as (Dashboard search, dummy booking flow, Erin Archive). Still fully functional, just no longer the default view — reachable via the Sidebar's "Show legacy app" toggle.

See `architecture.md` for the original brief.

## Prerequisites

- **Node.js 18+** (built and run on v24.12.0; the codebase uses global `fetch`, no polyfill)
- **Docker** (Postgres runs in a container — nothing to install locally for the DB itself)
- Real **ERIN API credentials** (base URL + API key) if you want to actually ingest live data — see below. Without them, the app still runs, but the SOL Platform's database starts empty.

## Setup — first time only

**1. Start Postgres** (from the repo root):
```
docker compose up -d
```
Brings up Postgres 16 on `localhost:5432` (user/pass/db all `sol` by default) and Adminer (a DB browser UI) at `localhost:8081`.

**2. Configure environment variables:**
```
cd BE
cp .env.example .env
```
Then fill in `BE/.env`:
- `ERIN_BASE_URL`, `ERIN_API_KEY` — **required, no fallback.** Real live ERIN credentials. Without these, the ERIN source connector throws on startup of any ingestion call — get real values from whoever owns the ERIN integration.
- `DATABASE_URL` — already correct as-is if you didn't change the Postgres defaults in step 1.
- `SOL_INTERNAL_ADMIN_TOKEN` — any random string you generate yourself (e.g. `openssl rand -hex 24`). This is what lets the SOL Platform admin UI's own testing tools (the Projection tab's Sandbox mode, etc.) bypass real consumer auth — **must match exactly** what you put in `FE/.env` below.

```
cd ../FE
cp .env.example .env
```
Fill in `FE/.env`:
- `VITE_SOL_INTERNAL_ADMIN_TOKEN` — same exact value as `BE/.env`'s `SOL_INTERNAL_ADMIN_TOKEN`.

**3. Install dependencies and set up the database schema:**
```
cd ../BE
npm install
npx prisma generate
npx prisma migrate deploy
```
`migrate deploy` applies all existing migrations non-interactively (creates every table — Property, Pricing, Availability, Consumer, IngestionRun, etc.). Nothing seeds real property data yet — that only happens once you actually trigger an ingestion (see "First run" below).

```
cd ../FE
npm install
```

## Running it day-to-day

Postgres needs to already be up (`docker compose up -d`, only needs re-running if you'd previously stopped it — `docker compose ps` to check).

**Backend** (Express + Prisma, port 4000, auto-restarts on file changes via nodemon):
```
cd BE
npm run dev
```

**Frontend** (Vite/React, port 5173, proxies `/api` to the backend):
```
cd FE
npm run dev
```

Open **http://localhost:5173** — lands on SOL Platform by default.

## First run — getting real data in

A fresh database has zero properties. The known source/consumer connector rows (ERIN, canonical/resfinity formats) seed themselves automatically on backend startup — but actual `Property`/`Pricing`/`Availability` rows only exist once you run a real ingestion:

1. Go to the **Ingestion** tab (SOL Platform's default tab).
2. Pick "Search" (the bulk operation), set dates, submit — this hits the *real* live ERIN API (needs valid credentials from step 2 above) and populates the DB with real villas.
3. To get real availability/pricing depth on a specific property: copy a `stockItemId` from the search result, run "Detail Pricing" and/or "Blackout Dates" against it.

Two real consumer identities (Solmar, Resfinity) are seeded automatically at backend startup too — their plaintext secrets are logged to the **backend terminal output** exactly once, at the moment they're first created. If you need a consumer's secret later and didn't capture it then, rotate it from the **Consumers** page instead (also a one-time reveal) — there is no way to retrieve a previously-issued secret; it's a one-way bcrypt hash in the DB, by design.

## What's inside

**SOL Platform** (`/`, `/connectors`, `/consumers`):
- **Ingestion** — trigger real ERIN operations (search / detail pricing / blackout dates) and see the resulting `IngestionRun`.
- **Monitoring** — every ingestion and projection request, filterable, with a full stage-by-stage audit trail per `correlationId`.
- **Projection** — query the consumer-facing read API directly, either as the internal admin bypass or as a real consumer over genuine HTTP Basic Auth (Sandbox mode), with a request preview showing exactly what's sent.
- **Connectors** (`/connectors`) — enable/disable SOL's real source connectors (today: just ERIN).
- **Consumers** (`/consumers`) — manage real external consumer identities: create, rotate secrets (one-time reveal), set default output format.

**Legacy app** (`/legacy/*`, reachable via the Sidebar's "Show legacy app" toggle):
- Dashboard search across mock/legacy supplier connectors, a dummy 4-step booking flow, booking status lookup, call logs, the old Configuration page, and the Erin Archive (raw-response capture + Resfinity XML conversion).

## Where to go deeper

- **`plan.md`** — the phase-by-phase build log for SOL Platform: what was built, what was tested, what broke and how it got fixed, and a Go-Live Risk Register covering what would need attention before real production traffic.
- **`learning.md`** — a from-the-ground-up technical walkthrough: architecture diagrams, why each pattern was chosen, DB/Prisma internals, real external-API gotchas, and the performance investigation that took p50 latency from ~4.8s to ~450ms.
