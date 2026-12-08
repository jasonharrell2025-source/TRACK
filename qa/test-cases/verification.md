# Test cases — Verification

| ID | Preconditions | Steps | Expected | Spec |
|----|---------------|-------|----------|------|
| VER-01 | logged in | student start with `x@gmail.com` | 400 `NOT_SCHOOL_EMAIL` | Verification |
| VER-02 | logged in | student start with `.edu`, confirm with right code + photo | status `verified` | Verification |
| VER-03 | code sent | confirm with wrong code | 400 `BAD_CODE` | Verification |
| VER-04 | code sent 16 min ago | confirm | 400 `CODE_EXPIRED` | Verification |
| VER-05 | logged in | government with dob 17 years ago | 400 `BAD_DOB` | Verification |
| VER-06 | logged in | government with valid dob + photo | status `pending`; appears in admin pending list | Verification / Admin |
| VER-07 | admin, pending item | review `approve` | rider `verified`; `reject` with reason → `rejected`, reason shown to rider | Admin |
