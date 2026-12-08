# Test cases — Rides

| ID | Preconditions | Steps | Expected | Spec |
|----|---------------|-------|----------|------|
| RIDE-01 | verified rider, wallet ≥ $1, service open, scooter `available` inside service area | POST `/rides/start` with scooter code and rider position | 200, ride `active`, scooter becomes `in_ride`, `unlock_cents: 100` | Rides |
| RIDE-02 | as RIDE-01 but wallet $0.99 | start ride | 402 `INSUFFICIENT_FUNDS`; UI offers top-up | Rides |
| RIDE-03 | unverified rider | start ride | 403 `NOT_VERIFIED`; UI routes to Verify | Rides |
| RIDE-04 | service `closed` by schedule | start ride | 409 `SERVICE_CLOSED` with the rule's message | Rides |
| RIDE-05 | rider already has active ride | start another | 409 `RIDE_IN_PROGRESS` | Rides |
| RIDE-06 | position outside service polygon | start ride | 400 `OUTSIDE_SERVICE_AREA` | Rides |
| RIDE-07 | active ride | POST location inside slow zone | `zone.speed_limit_kmh` set, UI shows slow-zone banner | ZoneCheck |
| RIDE-08 | active ride, position in parking hub | end ride | 200, `status: completed`, receipt `total = 100 + ceil(s/60)*35`, wallet reduced, scooter `available` at end position | Rides |
| RIDE-09 | active ride, position in `no_park` zone | end ride | 400 `NO_PARK_ZONE`, error names nearest hub and distance | Rides |
| RIDE-10 | active ride, 30 s elapsed | end ride | charged for 1 minute (minimum) → $1.35 | Pricing rule |
| RIDE-11 | completed ride | rate 5 with comment | 200, rating stored; rate 0 → 400 `BAD_RATING` | Rides |
| RIDE-12 | 2 riders, same scooter | both start within 1 s | exactly one 200, the other 409 `SCOOTER_UNAVAILABLE` (race test, backend) | Rides |
