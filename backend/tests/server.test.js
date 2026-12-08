import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { handler } from '../src/server.js';
const get = (srv, p) => new Promise((ok) => http.get({ port: srv.address().port, path: p }, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => ok({ status: r.statusCode, data: JSON.parse(b) })); }));
test('health and service status match the spec', async () => {
  const srv = http.createServer(handler).listen(0); await new Promise((r) => srv.on('listening', r));
  const h = await get(srv, '/health'); assert.equal(h.status, 200); assert.equal(h.data.ok, true);
  const s = await get(srv, '/service/status'); assert.equal(s.status, 200);
  assert.equal(s.data.pricing.unlock_cents, 100); assert.equal(s.data.pricing.per_minute_cents, 35); assert.equal(typeof s.data.is_open_now, 'boolean');
  const nf = await get(srv, '/nope'); assert.equal(nf.status, 404); assert.equal(nf.data.code, 'NOT_FOUND');
  srv.close();
});
