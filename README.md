# TRACK Scooters

Campus scooter sharing for 7,000+ riders. Built and run by **Backbone**, the developer team (Frontend, Backend + DevOps, QA, shared on-call).

- `CLAUDE.md` — team rules, workspaces, branching, definition of done
- `.claude/agents/` — the four agents: `frontend`, `backend`, `qa`, `oncall`
- `frontend/` — the rider + admin app (Preact + htm, no build step), demo-mode mock API
- `backend/` — API server, database, auth, business logic (Node 22)
- `docs/api-spec.md` — the contract between Frontend and Backend
- `docs/runbooks/` — on-call runbooks; `team/on-call.md` — rotation
- `qa/` — test cases, regression and pre-release checklists, bug reports, load tests
- `infra/` — hosting, deploys, backups, monitoring
- `team/status.json` — status feed for the owner's dashboard (`scripts/sync-dashboard.sh`)

Run the frontend locally: `cd frontend && python3 -m http.server 8000`. Run backend tests: `cd backend && npm test`. Pre-PR check: `scripts/check.sh`.

The original 2025 prototype is archived in `archive/prototype-2025/`.
