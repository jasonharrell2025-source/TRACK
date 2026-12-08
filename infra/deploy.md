# Deploy and rollback

Precondition: QA sign-off in `qa/releases.md` for this candidate. No sign-off, no deploy.

## Deploy
1. Tag the candidate `v<version>`; set `APP_VERSION`.
2. Take a DB backup (`docs/runbooks/backup-restore.md`).
3. Run migrations (forward only; each is reversible).
4. Deploy backend; wait for `GET /health` to return the new `version`.
5. Publish the frontend (the lead republishes the demo artifact / the static host from `frontend/`).
6. Smoke: Step 1 of `docs/runbooks/app-down.md`.
7. Log it below.

## Rollback (< 5 minutes)
1. Redeploy the previous tag; confirm `/health` shows the old version.
2. If a migration must be undone, run its down step. If data was written by the new version that the old one can't read, stop and page Backend.
3. Log it below with the reason.

## Log
| Date | Version | Who | Result |
|------|---------|-----|--------|
