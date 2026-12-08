import { html } from 'htm/preact';
import { useEffect, useRef } from 'preact/hooks';
import { ZONE_STYLE, ZONE_LABEL } from '../util.js';

const TILE = window.TRACK_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export function createMap(el, center, zoom) {
  const map = L.map(el, { zoomControl: false, attributionControl: true, tap: false });
  L.tileLayer(TILE, { attribution: ATTR, maxZoom: window.TRACK_TILES_MAX_ZOOM || 19 }).addTo(map);
  map.setView([center.lat, center.lng], zoom || 16);
  return map;
}

export function drawGeofences(layerGroup, geofences, { onClick } = {}) {
  layerGroup.clearLayers();
  for (const g of geofences || []) {
    if (g.active === false) continue;
    const st = ZONE_STYLE[g.type] || ZONE_STYLE.slow;
    const poly = L.polygon(g.polygon, { ...st, interactive: !!onClick });
    poly.bindTooltip(`${g.name} · ${ZONE_LABEL[g.type] || g.type}`, { sticky: true, direction: 'top' });
    if (onClick) poly.on('click', () => onClick(g));
    poly.addTo(layerGroup);
  }
}

export function scooterIcon(s) {
  const low = s.battery < 25, busy = s.status !== 'available';
  return L.divIcon({ className: '', html: `<div class="scooter-marker ${low ? 'low' : ''} ${busy ? 'busy' : ''}"><span>${s.battery}%</span></div>`, iconSize: [38, 38], iconAnchor: [19, 38] });
}
export function userIcon(demo) {
  return L.divIcon({ className: '', html: `<div class="user-dot ${demo ? 'demo' : ''}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
}

// Generic map container; children handle layers via onReady(map)
export function MapView({ center, zoom = 16, onReady, class: cls = 'map' }) {
  const ref = useRef(null), mapRef = useRef(null);
  useEffect(() => {
    if (!ref.current || mapRef.current || !center) return;
    const map = createMap(ref.current, center, zoom);
    mapRef.current = map;
    onReady && onReady(map);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(ref.current);
    return () => { ro.disconnect(); map.remove(); mapRef.current = null; };
  }, [!!center]);
  return html`<div class=${cls} ref=${ref}></div>`;
}

export const Legend = () => html`
  <div class="legend">
    ${Object.entries(ZONE_STYLE).map(([k, s]) => html`<div><i style=${`background:${s.fill === false ? 'transparent' : s.fillColor};border:2px ${s.dashArray ? 'dashed' : 'solid'} ${s.color}`}></i>${s.label}</div>`)}
    <div><i style="background:#5B3DF5;border-radius:50%"></i>Scooter</div>
  </div>`;
