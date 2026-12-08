# Regression checklist (run before every merge to main)

Tick with the PR number. All P0 items must pass for a hotfix; all items for a normal merge.

## P0 — rider can ride and pay
- [ ] App boots with no console errors (fresh profile, demo mode)
- [ ] Sign up → verify (student .edu path) → wallet top-up $5 → start ride → end ride in a hub → receipt shows $1.00 + $0.35 × minutes
- [ ] Ride cannot start when wallet < $1.00 (`INSUFFICIENT_FUNDS` shown clearly)
- [ ] Ride cannot start when service is closed (`SERVICE_CLOSED` message is the schedule message)
- [ ] Ride cannot end outside service area or in a no-park zone; nearest hub is named
- [ ] Only one active ride per rider (`RIDE_IN_PROGRESS`)
- [ ] Login with wrong password shows `BAD_CREDENTIALS`, not a crash
- [ ] Token survives reload; logout clears it

## P1 — core flows
- [ ] Map loads local tiles at zoom 15–17; scooter markers show battery
- [ ] Slow zone warning appears when the demo GPS enters Meridian Street N
- [ ] Government ID path lands in `pending`; admin approve → rider is `verified`
- [ ] Rides list shows newest first; rating 1–5 saves; 0 or 6 is rejected
- [ ] Transactions list matches top-ups and ride charges
- [ ] Admin: overview counts match fleet; add/patch/delete scooter; add/edit/delete zone; add/edit/delete schedule rule
- [ ] Non-admin hitting `/admin` gets redirected, API returns `FORBIDDEN`

## P2 — polish
- [ ] 360px width: no horizontal scroll, tap targets ≥ 44px
- [ ] Offline: clear banner, no infinite spinner
- [ ] Times shown in local zone; money shown with two decimals
