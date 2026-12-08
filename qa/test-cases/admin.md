# Test cases — Admin

| ID | Preconditions | Steps | Expected | Spec |
|----|---------------|-------|----------|------|
| ADM-01 | rider token | GET `/admin/overview` | 403 `FORBIDDEN`; UI hides Admin tab | Admin |
| ADM-02 | admin | add scooter with existing code | 409 `CODE_TAKEN` | Admin |
| ADM-03 | admin | patch scooter status `broken` | 400 `BAD_STATUS` | Admin |
| ADM-04 | admin | add zone with 2 points | 400 `BAD_POLYGON` | Admin |
| ADM-05 | admin | add schedule rule mode `closed` for today, priority 99 | `/service/status` → `is_open_now: false`, rider sees message | Admin / Public |
| ADM-06 | admin | overview after 1 ride today | `rides_today` 1, `revenue_today_cents` equals receipt | Admin |
