# frontend/ — Backbone Frontend workspace

The TRACK Scooters rider + admin app. Preact 10 + htm via importmap, Leaflet with local tiles, no build step.
Source of truth for the UI. Imported from the public demo artifact (TRACK Scooters Demo) on 2026-12-08.

- `index.html` — shell, importmap, `window.TRACK_TILES`, loads `mock-api.js` then `src/main.js`
- `src/api.js` — the only place that talks to the API. Uses `window.TRACK_API_BASE` when set, else `window.TRACK_MOCK`
- `src/store.js` — signals: user, stats, service, scooters, geofences, activeRide, GPS
- `src/screens/` — auth, verify, ride, rides, profile, admin
- `mock-api.js` — in-browser API matching `../docs/api-spec.md`

Run locally: `python3 -m http.server 8000` in this folder, open http://localhost:8000.
Publish the demo: the lead republishes the artifact from this folder (see `scripts/publish-demo.md`).
