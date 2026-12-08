#!/usr/bin/env node
// Backbone QA load test — virtual riders running the full ride flow. Node 22, no dependencies.
// Usage: node qa/load/ride-flow.js --base http://localhost:8080 --sessions 700 --duration 300 [--ramp 60]
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []));
const BASE = args.base || process.env.API_BASE;
const SESSIONS = +(args.sessions || 50), DURATION = +(args.duration || 60) * 1000, RAMP = +(args.ramp || 30) * 1000;
if (!BASE) { console.error('--base or API_BASE required'); process.exit(2); }

const lat = [], errors = {}, byPath = {};
let requests = 0, failures = 0;
async function call(method, path, body, token) {
  const t0 = performance.now();
  try {
    const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const ms = performance.now() - t0; lat.push(ms); requests++;
    (byPath[path.replace(/\/[a-z]+_[0-9a-f]+/g, '/:id')] ||= []).push(ms);
    const data = await r.json().catch(() => ({}));
    if (r.status >= 500) { failures++; errors[data.code || r.status] = (errors[data.code || r.status] || 0) + 1; }
    return { status: r.status, data };
  } catch (e) { requests++; failures++; errors[e.code || 'NETWORK'] = (errors[e.code || 'NETWORK'] || 0) + 1; return { status: 0, data: {} }; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = (p) => ({ lat: p.lat + (Math.random() - 0.5) * 0.001, lng: p.lng + (Math.random() - 0.5) * 0.001 });

async function rider(i, stopAt) {
  const email = `load${i}@load.test`, password = 'loadtest1';
  let auth = await call('POST', '/auth/login', { email, password });
  if (auth.status !== 200) auth = await call('POST', '/auth/signup', { email, password, name: 'Load ' + i });
  const token = auth.data.token; if (!token) return;
  while (Date.now() < stopAt) {
    const svc = await call('GET', '/service/status', null, token);
    const center = svc.data?.campus?.center || { lat: 34.78215, lng: -86.5721 };
    const sc = await call('GET', '/scooters', null, token);
    const pick = (sc.data || []).find((s) => s.status === 'available');
    if (pick) {
      const p = { lat: pick.lat, lng: pick.lng };
      const started = await call('POST', '/rides/start', { scooter_code: pick.code, ...p }, token);
      if (started.status === 200) {
        for (let k = 0; k < 10 && Date.now() < stopAt; k++) { await sleep(500); await call('POST', '/rides/active/location', jitter(p), token); }
        await call('POST', '/rides/active/end', { ...p }, token);
      }
    }
    await call('GET', '/wallet/transactions', null, token);
    await sleep(1000 + Math.random() * 2000);
  }
}
(async () => {
  const stopAt = Date.now() + DURATION;
  const riders = [];
  for (let i = 0; i < SESSIONS; i++) { riders.push(rider(i, stopAt)); await sleep(RAMP / SESSIONS); }
  await Promise.all(riders);
  const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.floor((s.length - 1) * p)].toFixed(1) : null; };
  const out = { base: BASE, sessions: SESSIONS, duration_s: DURATION / 1000, requests, failures, error_rate: +(failures / Math.max(1, requests)).toFixed(4), p50_ms: pct(lat, 0.5), p95_ms: pct(lat, 0.95), p99_ms: pct(lat, 0.99), errors, paths: Object.fromEntries(Object.entries(byPath).map(([k, v]) => [k, { n: v.length, p95_ms: pct(v, 0.95) }])), pass: pct(lat, 0.95) < 500 && failures / Math.max(1, requests) < 0.005, at: new Date().toISOString() };
  console.log(JSON.stringify(out, null, 2));
  process.exit(out.pass ? 0 : 1);
})();
