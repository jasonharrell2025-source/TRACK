# Feature flags (planned, read by backend from env `FLAGS=a,b,c`)

| Flag | Effect | Who flips it |
|------|--------|--------------|
| `maintenance` | every endpoint returns 503 `MAINTENANCE` with a rider-facing message; frontend shows the banner | on-call |
| `payments_off` | `/wallet/topup` returns 503 `PAYMENTS_DOWN`; rides can still end | on-call |
| `verification_off` | student code emails paused; government path still queues | on-call |
| `rides_off` | `/rides/start` returns 409 `SERVICE_CLOSED` with an ops message | admin or on-call |
