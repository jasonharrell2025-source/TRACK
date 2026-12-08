# Publishing the demo artifact from frontend/

The public demo (TRACK Scooters Demo, https://claude.ai/artifact/UNf6skDywUkht5Xyi5U9bH) is published from `frontend/`.
Only the lead republishes it, after QA sign-off, with `publish_files` in patch mode: `index.html`, `mock-api.js`, `src/**`, `assets/**`. Tiles only change if the campus map changes.
The artifact is public, so every republish passes `shared_live: "public"` and the artifact's current title.
