# Test cases — Auth

| ID | Preconditions | Steps | Expected | Spec |
|----|---------------|-------|----------|------|
| AUTH-01 | new email | signup with 8-char password | 200 token + user, role `rider`, `verification.status: unverified`, wallet 0 | Auth |
| AUTH-02 | — | signup with 7-char password | 400 `WEAK_PASSWORD` | Auth |
| AUTH-03 | email exists | signup again | 409 `EMAIL_TAKEN` | Auth |
| AUTH-04 | — | signup with `not-an-email` | 400 `BAD_EMAIL` | Auth |
| AUTH-05 | user exists | login wrong password | 401 `BAD_CREDENTIALS`; no token stored | Auth |
| AUTH-06 | logged in | reload page | still logged in; `GET /me` 200 | Auth |
| AUTH-07 | logged in | logout | token removed; `GET /me` 401 | Auth |
| AUTH-08 | — | 11 logins in 1 min from one IP | 11th → 429 `RATE_LIMITED` (v1.1) | Conventions |
