# Resfinity POC — Generic Supplier Connector Framework

A full-stack POC: a React admin/search UI (`FE/`) backed by a Node.js/Express
service (`BE/`) that fans a search out to multiple supplier connectors,
normalizes their responses into one canonical hotel model, aggregates/dedupes
them, and returns a unified response. Includes a dummy booking flow, an
admin-controlled connector on/off switch, and an Erin-response archive layer
that captures every raw Erin response locally and can convert it to
Resfinity's XML format (actually pushing it upstream is a later iteration).

See `architecture.md` for the original brief and `.claude/plans/` for the
detailed implementation plan this was built from.

## Running it

Two independent apps, run each in its own terminal.

**Backend** (Express, port 4000):
```
cd BE
npm install
npm run dev
```

**Frontend** (Vite/React, port 5173, proxies `/api` to the backend):
```
cd FE
npm install
npm run dev
```

Then open http://localhost:5173.

## What's inside

- **Dashboard** — run a search and see the live 5-stage pipeline: raw Erin
  (JSON) / raw Resfinity (XML) / canonical model / aggregated result / unified
  response — all real data from the current request, not static mock text.
- **Create Booking** — dummy 4-step booking flow (review → guest info →
  confirm → complete), generates a `DUMMY######` booking reference.
- **Booking Status** — look up or cancel a booking.
- **Logs** — recent connector calls (supplier, duration, success/error).
- **Configuration** — enable/disable connectors used by search. Persisted to
  `BE/src/config/connectors.json`.
- **Erin Archive** — every raw Erin response is saved automatically (lowdb,
  `BE/data/erin-archive.json`). Convert a record to Resfinity's XML shape;
  pushing it to Resfinity is a stubbed `501` for now (explicitly out of scope
  until the real push API integration).

## Architecture notes

- **Connector Factory + Registry** (`BE/src/connectors/`): connector *types*
  (Erin, Resfinity, and future suppliers) are registered once with a common
  interface (`format`, `fetch`, `transform`). The orchestrator only talks to
  the factory, never to a specific connector — adding a new supplier later is
  a new definition file + a config entry, no orchestrator changes.
- **Mock data** (`BE/src/mock/`): both `erin.json` and `resfinity.xml` use the
  hotel domain shown in the architecture diagrams, small and deliberately
  overlapping (some hotels offered by both suppliers at different prices, some
  exclusive to one) so the dedupe/best-price logic in
  `BE/src/aggregation/aggregate.js` has something real to demonstrate.
- **Local storage**: lowdb (JSON files) for the Erin archive, dummy bookings,
  and call logs — kept in `BE/data/` (gitignored).
