# infra/ — hosting, deploys, backups, monitoring (owner: Backend)

Nothing is provisioned yet. This folder holds the plan and, once the owner picks a host, the config.

## Environment variables (never committed)
| Name | Used by | Notes |
|------|---------|-------|
| `PORT` | backend | default 8080 |
| `DATABASE_URL` | backend | Postgres in prod, SQLite file in staging |
| `JWT_SECRET` | backend | rotate yearly |
| `PAYMENTS_KEY` | backend | payments provider secret |
| `EMAIL_KEY` | backend | verification-code sender |
| `APP_VERSION` | backend | set by deploy script, shown by `/health` |

## Files
- `deploy.md` — deploy + rollback procedure (on-call reads this)
- `flags.md` — feature flags (maintenance mode, payments-off, verification-off)
- `monitoring.md` — what is monitored and where alerts go
