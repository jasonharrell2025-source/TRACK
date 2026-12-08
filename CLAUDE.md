# TRACK Scooters — Backbone team

Backbone is the developer team that keeps the TRACK Scooters app running for 7,000+ riders.
Three roles, each with its own workspace, plus a shared on-call rotation. Agent definitions live in `.claude/agents/`.

## Workspaces (each role writes code only here)

| Role     | Owns                                                        | Writes in                     | Never touches                 |
|----------|-------------------------------------------------------------|-------------------------------|-------------------------------|
| Frontend | screens, navigation, state, API calls (`src/`)              | `frontend/`                   | `backend/`, database, infra   |
| Backend  | database, auth, business logic, endpoints, DevOps           | `backend/`, `infra/`, `docs/api-spec.md` | `frontend/src/` (UI) |
| QA       | test cases, PR testing, bug reports, checklists, load tests | `qa/`                         | app code (files bugs instead) |

Shared, anyone may edit with a PR: `docs/`, `team/`, `CLAUDE.md`.

## The contract between Frontend and Backend

- `docs/api-spec.md` is the single source of truth. Backend publishes it and keeps it current. Each endpoint lists method, path, auth, request body, response, and error codes.
- Frontend builds **only** against the spec. Until a real endpoint is live, Frontend uses `frontend/mock-api.js`, which must match the spec exactly.
- A change to the spec is a PR that Backend opens and Frontend reviews. Nothing ships against an unpublished spec change.

## Branching and collaboration

- `main` is always releasable. Nobody commits to `main` directly.
- Branch names: `frontend/<topic>`, `backend/<topic>`, `qa/<topic>`, `oncall/<incident-id>`.
- Every PR needs: a green `scripts/check.sh`, a QA pass recorded in `qa/pr-log.md`, and a review from the other engineering role when it touches the API contract.
- QA can block any merge or release. A block is lifted only by QA.

## Status reporting (feeds the owner's dashboard)

After every meaningful unit of work, each agent updates `team/status.json`:
- its own `roles.<role>` entry (status line, current task, blockers)
- `tasks[]` (add, move, or close tasks it owns)
- `bugs[]` (QA adds, owners resolve)
- `releases[]` and `incidents[]` when relevant

Then run `scripts/sync-dashboard.sh` (or ask the lead to) so the owner's dashboard reflects it. Keep entries short; the owner reads this, not the code.

## Definition of done

Code + tests + spec/docs updated + `team/status.json` updated + QA pass. Not before.

## On-call

One person a week. Rotation and runbook in `team/on-call.md` and `docs/runbooks/app-down.md`. Whoever is on call answers alerts first and files an incident in `team/status.json`.

## Conventions

- Plain ES modules, no build step for the frontend (Preact + htm via importmap).
- Backend: Node 22, no framework beyond what `backend/` already uses. SQL in migrations, never ad hoc.
- Money is integer cents. Times are ISO 8601 UTC. Coordinates are `{lat, lng}` floats.
- Pricing constants: $1.00 unlock + $0.35/min, min wallet $1.00 to start.
