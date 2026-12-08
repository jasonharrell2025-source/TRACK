# Runbook: "The app is down"

Who: whoever is on call this week (`team/on-call.md`). Time budget: 15 minutes to mitigation. Write the incident entry in `team/status.json` **first** (status `investigating`).

## Step 1 — Is it really down? (2 min)
- Open the app in a private window. Can you load the map? Sign in with the test rider? Start a demo ride?
- `curl -s $API_BASE/service/status` — expect HTTP 200 with `is_open_now`.
- Check the uptime monitor and the error-rate panel. One region or everyone?
- If only you see it: check your network, then close the incident as `false_alarm`.

## Step 2 — Did we just deploy? (2 min)
- Look at the last deploy time in `infra/deploy.md` log / the deploy history.
- If a deploy happened in the last 2 hours → **roll back now** (`infra/deploy.md` → Rollback). Confirm Step 1 passes. Root-cause later.

## Step 3 — Is the API process up? (3 min)
- Check the process / container status on the host. Restart it once if it's dead.
- Read the last 200 log lines. Look for `ECONNREFUSED` (database), `EADDRINUSE`, out-of-memory, or a stack trace repeating.

## Step 4 — Is the database reachable? (3 min)
- From the API host, open a DB connection and run `SELECT 1`.
- Connections exhausted? Restart the API (releases the pool). Disk full? Free space, then restart DB.
- Data corrupt or lost → go to `backup-restore.md`. Do not improvise.

## Step 5 — Is it a dependency? (2 min)
- Payments provider status page, map tile host, email provider for verification codes.
- If a dependency is down: enable the matching feature flag (`infra/flags.md`) so riders see a clear message instead of an error, and tell the owner.

## Step 6 — Scheduler says closed? (1 min)
- `GET /service/status` says `mode: "closed"` during a time it should be open → a schedule rule is wrong. Fix in Admin → Schedule. This is a common "it's down" report on the first day of a semester.

## Step 7 — Still down
- Page the Backend engineer. Post a status message for riders. Keep the incident entry updated every 15 minutes.

## After mitigation
- Set the incident to `mitigated`, then `resolved` when the root cause is fixed.
- Write `docs/runbooks/incidents/INC-<n>.md`: timeline, cause, fix, what would have caught it sooner.
- File the follow-ups: a fix task for the owning role and a regression test request for QA.
