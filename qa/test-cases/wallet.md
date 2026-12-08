# Test cases — Wallet

| ID | Preconditions | Steps | Expected | Spec |
|----|---------------|-------|----------|------|
| WAL-01 | logged in | topup 500 | wallet +500; transaction `topup` +500 | Wallet |
| WAL-02 | logged in | topup 99 | 402 `PAYMENT_FAILED` | Wallet |
| WAL-03 | logged in | topup 50001 | 402 `PAYMENT_FAILED` | Wallet |
| WAL-04 | ride completed | list transactions | `ride` entry with negative amount equals receipt total, newest first | Wallet |
| WAL-05 | same `idempotency_key` sent twice | topup | charged once (v1.1) | Wallet |
