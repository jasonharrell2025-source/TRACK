# Runbook: backup and restore

Owner: Backend. On-call uses this only when data is lost or corrupt.

- Nightly full backup of the database at 03:00 campus time, kept 30 days. Weekly backups kept 1 year.
- Weekly restore test: restore the latest backup to a scratch database, run `backend/tests/smoke`, record the date in `team/status.json` → `health.last_restore_test`.

## Restore
1. Declare the incident (`team/status.json`, P0). Put the app in maintenance mode (`infra/flags.md`).
2. Identify the last good backup (before the corruption).
3. Restore to a **new** database. Never overwrite the live one.
4. Run smoke tests against the restored copy.
5. Point the API at the restored database. Restart. Verify Step 1 of `app-down.md`.
6. Riders who had active rides during the gap: end them at no charge (admin script `backend/scripts/void-rides.js`).
7. Tell the owner what data window was lost.
