# Monitoring (owner: Backend; alerts go to this week's on-call)

| Check | Rule | Alert |
|-------|------|-------|
| Uptime | `GET /health` from 2 regions every 60 s | 2 consecutive failures → page |
| Service status | `GET /service/status` returns 200 and JSON | 3 failures → page |
| Error rate | 5xx / all > 1% over 5 min | page |
| Latency | p95 > 800 ms over 10 min | warn; > 1.5 s → page |
| Ride starts | 0 starts for 30 min during open hours | warn (may be a schedule rule) |
| DB | connections > 80% pool, disk > 85% | page |
| Backups | nightly job missing by 04:00 | warn Backend |

Status of this setup is tracked in `team/status.json` → `health.monitoring`.
