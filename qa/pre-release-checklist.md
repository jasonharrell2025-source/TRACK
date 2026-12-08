# Pre-release checklist

Release: ________  Candidate commit: ________  QA: ________  Date: ________

A release is **blocked** until every box is ticked. QA signs off by adding the release to `qa/releases.md` and `team/status.json` → `releases[]` with `qa_signoff: true`.

- [ ] Full regression checklist passed on the candidate (`qa/pr-log.md` entries for every PR in the release)
- [ ] No open P0 or P1 bugs in `team/status.json`
- [ ] `docs/api-spec.md` version matches what the backend serves; `mock-api.js` matches the spec
- [ ] Load test run on the candidate: p95 < 500 ms and error rate < 0.5% at 700 concurrent sessions (`qa/load/results/`)
- [ ] Backup taken immediately before deploy; last restore test < 7 days old
- [ ] Rollback procedure in `infra/deploy.md` rehearsed on staging this release
- [ ] Monitoring alerts fire on staging when the API is stopped (verified, not assumed)
- [ ] On-call for release day confirmed and has read the runbook
- [ ] Rider-facing changelog written (`frontend/CHANGELOG.md`)
- [ ] Owner notified of the release window
