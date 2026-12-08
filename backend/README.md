# backend/ — Backbone Backend + DevOps workspace

Owner: Backend. Implements `../docs/api-spec.md`. The spec changes first, then this code.

## Stack (v1)
- Node 22, built-in `node:http` + `node:test`, no framework. SQLite via `node:sqlite` for staging; Postgres in prod (same SQL, migrations in `migrations/`).
- `src/server.js` — HTTP server, router, JSON errors `{code, error}`
- `src/pricing.js` — `$1.00 unlock + $0.35/min`, min 1 minute (shared constants, tested)
- `tests/` — one test file per spec section, run with `node --test backend/tests`

## Status
Scaffold only. `GET /health` and `GET /service/status` are implemented so monitoring and the on-call runbook have something to check. Everything else is the Backend agent's backlog (see `team/status.json`).

## Run
```
node backend/src/server.js          # http://localhost:8080
node --test backend/tests/*.test.js
```
