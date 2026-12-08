export const fmtMoney = (cents) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((cents || 0) / 100);
export const fmtDuration = (s) => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60), r = s % 60; const h = Math.floor(m / 60); return h ? `${h}:${String(m % 60).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`; };
export const fmtMinutes = (s) => { const m = s > 0 ? Math.max(1, Math.ceil(s / 60)) : 0; return m === 1 ? '1 min' : `${m} min`; };
export const metersToMiles = (m) => (m || 0) / 1609.344;
export const fmtMiles = (m) => `${metersToMiles(m).toFixed(metersToMiles(m) < 10 ? 2 : 1)} mi`;
export const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
export const fmtTime = (iso) => iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
export const fmtDateTime = (iso) => iso ? `${fmtDate(iso)} · ${fmtTime(iso)}` : '';
export const fmtDayRange = (a, b) => { const o = { month: 'short', day: 'numeric' }; const da = new Date(a + 'T00:00:00'), db = new Date(b + 'T00:00:00'); return `${da.toLocaleDateString('en-US', o)} – ${db.toLocaleDateString('en-US', o)}`; };
export const fmtHour = (hhmm) => { if (!hhmm) return ''; const [h, m] = hhmm.split(':').map(Number); const d = new Date(); d.setHours(h, m, 0, 0); return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: m ? '2-digit' : undefined }); };

export function haversine(a, b) {
  const R = 6371000, toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
export function pointInPolygon(pt, poly) {
  // pt {lat,lng}, poly [[lat,lng],...]
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i], [yj, xj] = poly[j];
    const intersect = yi > pt.lat !== yj > pt.lat && pt.lng < ((xj - xi) * (pt.lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
export function zonesAt(pt, geofences) {
  const zones = (geofences || []).filter((g) => g.active !== false && pointInPolygon(pt, g.polygon));
  const inService = zones.some((z) => z.type === 'service_area');
  const noRide = zones.find((z) => z.type === 'no_ride');
  const noPark = zones.find((z) => z.type === 'no_park');
  const slow = zones.find((z) => z.type === 'slow');
  const hub = zones.find((z) => z.type === 'parking_hub');
  return { zones, inService, noRide, noPark, slow, hub, canRide: inService && !noRide, canPark: inService && !noPark };
}
export function polygonCenter(poly) {
  const n = poly.length || 1;
  return { lat: poly.reduce((s, p) => s + p[0], 0) / n, lng: poly.reduce((s, p) => s + p[1], 0) / n };
}
export function nearestHub(pt, geofences) {
  let best = null, bd = Infinity;
  for (const g of geofences || []) {
    if (g.type !== 'parking_hub' || g.active === false) continue;
    const d = haversine(pt, polygonCenter(g.polygon));
    if (d < bd) { bd = d; best = g; }
  }
  return best ? { hub: best, distance_m: bd } : null;
}
export const ZONE_STYLE = {
  service_area: { color: '#5B3DF5', weight: 2.5, dashArray: '8 8', fill: false, label: 'Service area' },
  no_ride: { color: '#FF4D5E', weight: 1.5, fillColor: '#FF4D5E', fillOpacity: 0.25, label: 'No riding' },
  no_park: { color: '#F97316', weight: 1.5, fillColor: '#F97316', fillOpacity: 0.28, label: 'No parking' },
  slow: { color: '#FFB020', weight: 1.5, fillColor: '#FFB020', fillOpacity: 0.22, label: 'Slow zone' },
  parking_hub: { color: '#00B377', weight: 2, fillColor: '#00D68F', fillOpacity: 0.35, label: 'Parking hub' },
};
export const ZONE_LABEL = Object.fromEntries(Object.entries(ZONE_STYLE).map(([k, v]) => [k, v.label]));

export function fileToDataUrl(file, max = 800) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    img.src = url;
  });
}
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
export const vibrate = (ms = 10) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
