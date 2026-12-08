# Backbone on-call rotation

One person a week, Monday 09:00 to Monday 09:00 campus time. The on-call answers every alert first and follows `docs/runbooks/app-down.md`. Everyone takes a turn; nobody takes two in a row.

current_week: 2026-12-07 → backend

| Week starting | On call  |
|---------------|----------|
| 2026-12-07    | backend  |
| 2026-12-14    | frontend |
| 2026-12-21    | qa       |
| 2026-12-28    | backend  |
| 2027-01-04    | frontend |
| 2027-01-11    | qa       |

## Handover (every Monday, 10 minutes)
1. Outgoing: list open incidents and anything flaky in `team/status.json` → `roles.oncall.notes`.
2. Incoming: confirm alert routing points at them, open the runbook once, acknowledge.
3. Rotate this table and `current_week`.

## Escalation
- Rider-facing outage > 15 min without mitigation → page Backend.
- Payments or data loss → page Backend **and** tell the owner immediately.
- Frontend-only breakage (app loads but a screen errors) → page Frontend.
