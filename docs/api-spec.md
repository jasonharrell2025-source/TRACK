# TRACK Scooters API — spec v1.0.0

Owner: **Backend**. Frontend builds only against this document. `frontend/mock-api.js` mirrors it.
Change procedure: PR that edits this file first, bumps the version, and is reviewed by Frontend. Then code.

## Conventions
- Base URL: `${API_BASE}` (frontend reads `window.TRACK_API_BASE`; unset → `window.TRACK_MOCK`).
- JSON in, JSON out. `Content-Type: application/json`.
- Auth: `Authorization: Bearer <token>` from `/auth/login` or `/auth/signup`.
- Money: integer cents, `currency: "USD"`. Times: ISO 8601 UTC. Coordinates: `lat`, `lng` floats (WGS84).
- Every error: `{ "code": "SCREAMING_SNAKE", "error": "Human-readable sentence" }` with the HTTP status shown below.
- Common errors any authenticated endpoint can return: `401 UNAUTHORIZED` (no/invalid token), `400 MISSING_FIELDS` (`error` lists the fields), `500 SERVER_ERROR`.
- Admin endpoints additionally return `403 FORBIDDEN` for non-admins.
- Rate limits (planned, v1.1): `/auth/*` 10/min per IP, `/rides/start` 5/min per user. Returns `429 RATE_LIMITED`.
- Pagination (planned, v1.1): list endpoints accept `?limit=&cursor=` and return `{ items, next_cursor }`. v1.0 returns bare arrays.

## Shapes
- `User`: `{ id, email, name, phone?, school?, avatar_url?, role: "rider"|"admin", verification: { status: "unverified"|"pending"|"verified"|"rejected", method?: "student"|"government", reason? }, wallet_cents, created_at }`
- `Stats`: `{ rides, minutes, distance_m, spent_cents }`
- `Scooter`: `{ id, code, lat, lng, battery (0-100), status: "available"|"in_ride"|"maintenance"|"offline", updated_at }`
- `Ride`: `{ id, scooter_code, status: "active"|"completed", started_at, ended_at?, duration_s, distance_m, unlock_cents, per_minute_cents, cost_cents, start: {lat,lng}, end?: {lat,lng}, path: [[lat,lng],...], rating?, comment?, warning? }`
- `Zone`: `{ id, name, type: "service_area"|"no_ride"|"no_park"|"slow"|"parking_hub", description?, polygon: [[lat,lng],...] (≥3), active: bool, speed_limit_kmh? }`
- `ZoneCheck`: `{ in_service_area, zones: [{id,name,type}], can_ride, can_park, speed_limit_kmh?, in_parking_hub, nearest_hub?: {id,name,distance_m}, warning? }`
- `ScheduleRule`: `{ id, name, kind: "semester"|"break"|"holiday"|"event", start_date, end_date (YYYY-MM-DD), recurring_yearly, mode: "open"|"limited"|"closed", hours?: {open:"HH:MM", close:"HH:MM"}, priority, message }`
- `ServiceStatus`: `{ is_open_now, mode, hours?, message, rule?: ScheduleRule, pricing: { unlock_cents: 100, per_minute_cents: 35, currency, tax_inclusive, min_wallet_cents_to_start: 100 }, campus: { name, center:{lat,lng}, zoom } }`
- `Transaction`: `{ id, kind: "topup"|"ride", amount_cents (signed), ride_id?, created_at }`

## Auth
| Method | Path | Auth | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/auth/signup` | none | `{ email, password (≥8), name }` | `{ token, user: User }` | 400 `BAD_EMAIL`, 400 `WEAK_PASSWORD`, 409 `EMAIL_TAKEN` |
| POST | `/auth/login` | none | `{ email, password }` | `{ token, user }` | 401 `BAD_CREDENTIALS` |
| GET | `/me` | user | — | `{ user, stats: Stats }` | — |
| PATCH | `/me` | user | `{ name?, phone?, school?, avatar_data_url? }` | `{ user }` | — |

## Verification
| Method | Path | Auth | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/verification/student/start` | user | `{ school_email }` (.edu) | `{ sent: true, expires_in_s: 900 }` | 400 `NOT_SCHOOL_EMAIL` |
| POST | `/verification/student/confirm` | user | `{ school_email, code, id_photo_data_url }` | `{ user }` (status → `verified`) | 400 `BAD_CODE`, 400 `CODE_EXPIRED` |
| POST | `/verification/government` | user | `{ dob (YYYY-MM-DD), id_photo_data_url }` | `{ user }` (status → `pending`; admin reviews) | 400 `BAD_DOB` (invalid or under 18) |

## Public
| Method | Path | Auth | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/service/status` | none | — | `ServiceStatus` | — |
| GET | `/schedule/upcoming` | none | — | `[ScheduleRule]` (next 90 days) | — |
| GET | `/scooters` | none | — | `[Scooter]` (available + in_ride only) | — |
| GET | `/scooters/:code` | none | — | `Scooter` | 404 `SCOOTER_NOT_FOUND` |
| GET | `/geofences` | none | — | `[Zone]` (active only) | — |
| POST | `/geofences/check` | none | `{ lat, lng }` | `ZoneCheck` | 400 `BAD_COORDINATE` |

## Rides
| Method | Path | Auth | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/rides/start` | verified user | `{ scooter_code, lat, lng }` | `{ ride: Ride, user }` | 403 `NOT_VERIFIED`, 409 `SERVICE_CLOSED`, 409 `RIDE_IN_PROGRESS`, 404 `SCOOTER_NOT_FOUND`, 409 `SCOOTER_UNAVAILABLE`, 400 `OUTSIDE_SERVICE_AREA`, 400 `NO_RIDE_ZONE`, 402 `INSUFFICIENT_FUNDS` (wallet < 100) |
| GET | `/rides/active` | user | — | `{ ride: Ride\|null }` | — |
| POST | `/rides/active/location` | user | `{ lat, lng }` | `{ ride, zone: ZoneCheck }` | 404 `NO_ACTIVE_RIDE`, 400 `BAD_COORDINATE` |
| POST | `/rides/active/end` | user | `{ lat, lng }` | `{ ride (completed), user, receipt: { unlock_cents, minutes, per_minute_cents, total_cents } }` | 404 `NO_ACTIVE_RIDE`, 400 `OUTSIDE_SERVICE_AREA`, 400 `NO_PARK_ZONE` (error text names nearest hub) |
| GET | `/rides` | user | — | `[Ride]` newest first | — |
| POST | `/rides/:id/rate` | user | `{ rating 1-5, comment? (≤500) }` | `{ ride }` | 400 `BAD_RATING`, 404 `NOT_FOUND` |

Pricing rule: `cost_cents = unlock_cents + ceil(duration_s / 60) × per_minute_cents`, minimum 1 minute. Charged on end; wallet may go negative only by one ride.

## Wallet
| Method | Path | Auth | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/wallet/topup` | user | `{ amount_cents (100–50000), idempotency_key? }` | `{ user, payment: { id, amount_cents, status: "succeeded" } }` | 402 `PAYMENT_FAILED` |
| GET | `/wallet/transactions` | user | — | `[Transaction]` newest first | — |

## Admin (role = admin)
| Method | Path | Request | Response | Errors |
|---|---|---|---|---|
| GET | `/admin/overview` | — | `{ active_rides, rides_today, revenue_today_cents, riders_total, riders_verified, pending_verifications, fleet: { available, in_ride, maintenance, offline }, low_battery }` | — |
| GET | `/admin/scooters` | — | `[Scooter]` all statuses | — |
| POST | `/admin/scooters` | `{ code, lat, lng, battery?, status? }` | `Scooter` | 409 `CODE_TAKEN`, 400 `BAD_COORDINATE` |
| PATCH | `/admin/scooters/:id` | `{ status?, battery?, lat?, lng? }` | `Scooter` | 404 `NOT_FOUND`, 400 `BAD_STATUS` |
| DELETE | `/admin/scooters/:id` | — | `{ ok: true }` | — |
| GET | `/admin/geofences` | — | `[Zone]` incl. inactive | — |
| POST | `/admin/geofences` | `Zone` without id | `Zone` | 400 `BAD_TYPE`, 400 `BAD_POLYGON` |
| PUT | `/admin/geofences/:id` | `Zone` without id | `Zone` | 404 `NOT_FOUND`, 400 `BAD_TYPE`, 400 `BAD_POLYGON` |
| DELETE | `/admin/geofences/:id` | — | `{ ok: true }` | — |
| GET | `/admin/schedule` | — | `[ScheduleRule]` by priority | — |
| POST | `/admin/schedule` | `ScheduleRule` without id | `ScheduleRule` | 400 `BAD_MODE` |
| PUT | `/admin/schedule/:id` | `ScheduleRule` without id | `ScheduleRule` | 404 `NOT_FOUND`, 400 `BAD_MODE` |
| DELETE | `/admin/schedule/:id` | — | `{ ok: true }` | — |
| GET | `/admin/verifications?status=pending` | — | `[{ id, user:{id,name,email}, method, status, dob?, id_photo_data_url, created_at }]` | — |
| POST | `/admin/verifications/:id/review` | `{ decision: "approve"\|"reject", reason? }` | `{ verification }` | 404 `NOT_FOUND`, 400 `BAD_DECISION` |
| GET | `/admin/rides?limit=100` | — | `[Ride & { user:{id,name,email} }]` (max 500) | — |
| GET | `/admin/riders` | — | `[User & { stats }]` | — |

## Changelog
- 1.0.0 — Published from the demo's mock API. Planned for 1.1: rate limits, pagination, idempotency keys on `/wallet/topup` and `/rides/active/end`, `GET /health` for monitoring.
