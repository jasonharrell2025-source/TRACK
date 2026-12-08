# Load tests

Target population: 7,000 riders. Planning assumptions (adjust once real traffic is measured):
- 10% of riders active in the app at peak (class change) → **700 concurrent sessions**
- **150 ride starts/min** peak, 1 location update / 5 s per active ride → ~300 ride-location requests/s at 1,500 active rides
- Pass criteria: p95 < 500 ms on reads, < 800 ms on `/rides/start` and `/rides/active/end`, error rate < 0.5%, no 5xx.

## Run
```
node qa/load/ride-flow.js --base $API_BASE --sessions 700 --duration 300 > qa/load/results/$(date +%F)-rc.json
```
Uses only Node 22 built-ins (no npm). Each virtual rider: login → service status → scooters → start ride → 10 location updates → end ride → transactions.

Results go in `qa/load/results/` named by date and candidate, and the summary line into `team/status.json` → `health.load_test`.
