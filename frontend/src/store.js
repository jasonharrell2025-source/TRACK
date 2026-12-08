import { signal, computed } from '@preact/signals';
import { api, getToken, setToken } from './api.js';
import { haversine, zonesAt, nearestHub } from './util.js';

export const user = signal(null);
export const stats = signal(null);
export const service = signal(null);
export const scooters = signal([]);
export const geofences = signal([]);
export const activeRide = signal(null);
export const toasts = signal([]);
export const booted = signal(false);
export const isAdmin = computed(() => user.value?.role === 'admin');
export const isVerified = computed(() => user.value?.verification?.status === 'verified');
// Campus center: middle of the service-area zone when one exists, else the configured center.
export const campusCenter = computed(() => {
  const area = geofences.value.find((g) => g.type === 'service_area' && g.active !== false);
  if (area && area.polygon.length) {
    const n = area.polygon.length;
    return { lat: area.polygon.reduce((a, p) => a + p[0], 0) / n, lng: area.polygon.reduce((a, p) => a + p[1], 0) / n };
  }
  return service.value?.campus?.center || null;
});

// --- toasts
let toastId = 0;
export function toast(message, kind = 'info', ms = 3200) {
  const id = ++toastId;
  toasts.value = [...toasts.value, { id, message, kind }];
  setTimeout(() => { toasts.value = toasts.value.filter((t) => t.id !== id); }, ms);
}
export const toastError = (e) => toast(e?.error || e?.message || 'Something went wrong', 'error');

// --- GPS (real or demo)
const DEMO_KEY = 'track.demoPos';
export const demoGps = signal(sessionStorage.getItem('track.demoGps') === '1');
export const position = signal(null); // {lat,lng,accuracy?}
export const gpsState = signal('idle'); // idle | watching | denied | unavailable
let watchId = null;

export function setDemoGps(on) {
  demoGps.value = on;
  sessionStorage.setItem('track.demoGps', on ? '1' : '0');
  if (on) {
    stopWatch();
    let saved = sessionStorage.getItem(DEMO_KEY);
    const c = campusCenter.value;
    // Forget a remembered demo position that is nowhere near this campus (e.g. the campus moved).
    if (saved && c && haversine(JSON.parse(saved), c) > 20000) { sessionStorage.removeItem(DEMO_KEY); saved = null; }
    let p = saved ? JSON.parse(saved) : c ? { lat: c.lat, lng: c.lng } : position.value;
    if (p && !saved) {
      // Start demo riders somewhere they can actually unlock: nearest parking hub if the center is in a restricted zone.
      const z = zonesAt(p, geofences.value);
      const hub = nearestHub(p, geofences.value);
      if ((z.noRide || z.noPark || !z.inService) && hub) { const poly = hub.hub.polygon; p = { lat: poly.reduce((a, q) => a + q[0], 0) / poly.length, lng: poly.reduce((a, q) => a + q[1], 0) / poly.length }; }
    }
    position.value = p ? { ...p, demo: true } : null;
  } else startWatch();
}
export function setDemoPosition(p) {
  position.value = { lat: p.lat, lng: p.lng, demo: true };
  sessionStorage.setItem(DEMO_KEY, JSON.stringify(position.value));
}
export function nudgeDemo(dLat, dLng) {
  const p = position.value || campusCenter.value; if (!p) return;
  setDemoPosition({ lat: p.lat + dLat, lng: p.lng + dLng });
}
function stopWatch() { if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId); watchId = null; }
export function startWatch() {
  if (!navigator.geolocation) { gpsState.value = 'unavailable'; setDemoGps(true); return; }
  gpsState.value = 'watching';
  stopWatch();
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      if (demoGps.value) return;
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
      const c = campusCenter.value;
      if (c && haversine(p, c) > 20000) { gpsState.value = 'far'; setDemoGps(true); toast('You are far from campus. Using demo GPS.', 'info'); return; }
      position.value = p;
    },
    (err) => { gpsState.value = err.code === 1 ? 'denied' : 'unavailable'; if (!demoGps.value) { setDemoGps(true); } },
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 8000 }
  );
}
export function initGps() {
  if (demoGps.value) setDemoGps(true); else startWatch();
}

// --- loaders
export async function loadMe() {
  const r = await api.me();
  user.value = r.user; stats.value = r.stats;
  return r;
}
export async function loadService() { service.value = await api.serviceStatus(); return service.value; }
export async function loadFleet() {
  const [s, g] = await Promise.all([api.scooters(), api.geofences()]);
  scooters.value = s; geofences.value = g;
}
export async function loadActiveRide() { const r = await api.activeRide(); activeRide.value = r.ride || null; return activeRide.value; }

export async function boot() {
  try { await loadService(); } catch (e) { /* server may be down; screens handle */ }
  if (getToken()) {
    try { await loadMe(); await Promise.all([loadFleet(), loadActiveRide()]); } catch (e) { if (e.status !== 401) toastError(e); }
  }
  initGps();
  booted.value = true;
}
export function logout() {
  setToken(null); user.value = null; stats.value = null; activeRide.value = null;
}
