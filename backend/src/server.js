// Backbone backend scaffold. Implements GET /health and GET /service/status per docs/api-spec.md.
import http from 'node:http';
import { PRICING } from './pricing.js';

const CAMPUS = { name: 'TRACK Campus', center: { lat: 34.78215, lng: -86.5721 }, zoom: 16 };
const DEFAULT_HOURS = { open: '06:00', close: '23:00' };
const startedAt = Date.now();

function withinHours(h, d = new Date()) { const n = d.getHours() * 60 + d.getMinutes(); const [oh, om] = h.open.split(':').map(Number), [ch, cm] = h.close.split(':').map(Number); return n >= oh * 60 + om && n <= ch * 60 + cm; }
export function serviceStatus(now = new Date()) {
  const open = withinHours(DEFAULT_HOURS, now);
  return { is_open_now: open, mode: 'open', hours: DEFAULT_HOURS, message: open ? 'Scooters available 6 AM to 11 PM.' : 'Scooters are closed for the night. Back at 6 AM.', rule: null, pricing: PRICING, campus: CAMPUS };
}
const json = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
export const handler = (req, res) => {
  const path = req.url.split('?')[0];
  if (req.method === 'GET' && path === '/health') return json(res, 200, { ok: true, uptime_s: Math.round((Date.now() - startedAt) / 1000), version: process.env.APP_VERSION || 'dev' });
  if (req.method === 'GET' && path === '/service/status') return json(res, 200, serviceStatus());
  return json(res, 404, { code: 'NOT_FOUND', error: 'No such endpoint.' });
};
if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  const port = +(process.env.PORT || 8080);
  http.createServer(handler).listen(port, () => console.log(`TRACK backend on :${port}`));
}
