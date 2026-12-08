import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../api.js';
import { Button, Sheet, Input, Stars, Toggle, useInterval, Stat } from '../components/ui.js';
import { MapView, Legend, drawGeofences, scooterIcon, userIcon } from '../components/map.js';
import { service, scooters, geofences, activeRide, campusCenter, position, demoGps, setDemoGps, setDemoPosition, nudgeDemo, loadFleet, loadService, loadMe, loadActiveRide, toast, toastError, user } from '../store.js';
import { fmtMoney, fmtDuration, fmtMiles, fmtHour, zonesAt, nearestHub, haversine, vibrate } from '../util.js';

const ERR = {
  NOT_VERIFIED: 'Verify your ID before riding.',
  SERVICE_CLOSED: 'Scooters are closed right now. Check the campus calendar for hours.',
  RIDE_IN_PROGRESS: 'You already have a ride going.',
  OUTSIDE_SERVICE_AREA: 'You are outside the campus service area.',
  NO_RIDE_ZONE: 'This is a no-riding zone. Walk the scooter out first.',
  SCOOTER_NOT_FOUND: 'No scooter with that code. Check the sticker and try again.',
  SCOOTER_UNAVAILABLE: 'That scooter is in use or needs service. Pick another.',
  INSUFFICIENT_FUNDS: 'Add at least $1 to your wallet to unlock.',
  NO_PARK_ZONE: 'You cannot end a ride here.',
};
const friendly = (e) => ERR[e?.code] || e?.error || 'Something went wrong';

export function RideScreen() {
  const svc = service.value;
  const ride = activeRide.value;
  const [sheet, setSheet] = useState(null); // scan | scooter | receipt | endError
  const [sel, setSel] = useState(null);
  const [legend, setLegend] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [endErr, setEndErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [zone, setZone] = useState(null);
  const [follow, setFollow] = useState(true);
  const mapRef = useRef(null), layers = useRef({});
  const headingRef = useRef(Math.random() * Math.PI * 2);
  const localPath = useRef([]);

  // --- map wiring
  const onMapReady = (map) => {
    mapRef.current = map;
    layers.current.zones = L.layerGroup().addTo(map);
    layers.current.scooters = L.layerGroup().addTo(map);
    layers.current.path = L.polyline([], { color: '#5B3DF5', weight: 5, opacity: .9, lineJoin: 'round' }).addTo(map);
    map.on('dragstart', () => setFollow(false));
    drawGeofences(layers.current.zones, geofences.value);
    drawScooters();
    placeUser();
    if (position.value) map.setView([position.value.lat, position.value.lng], svc?.campus?.zoom || 16);
  };
  const drawScooters = () => {
    const g = layers.current.scooters; if (!g) return; g.clearLayers();
    if (activeRide.value) return;
    for (const s of scooters.value) {
      const m = L.marker([s.lat, s.lng], { icon: scooterIcon(s) });
      m.on('click', () => { vibrate(8); setSel(s); setSheet('scooter'); });
      m.addTo(g);
    }
  };
  const placeUser = () => {
    const map = mapRef.current, p = position.value; if (!map || !p) return;
    if (!layers.current.user) {
      const mk = L.marker([p.lat, p.lng], { icon: userIcon(demoGps.value), draggable: demoGps.value, zIndexOffset: 1000 }).addTo(map);
      mk.on('dragend', () => { const ll = mk.getLatLng(); setDemoPosition({ lat: ll.lat, lng: ll.lng }); });
      layers.current.user = mk;
    } else {
      layers.current.user.setLatLng([p.lat, p.lng]);
      layers.current.user.setIcon(userIcon(demoGps.value));
      if (demoGps.value) layers.current.user.dragging?.enable(); else layers.current.user.dragging?.disable();
    }
    if (follow && activeRide.value) map.panTo([p.lat, p.lng], { animate: true, duration: .5 });
  };
  useEffect(() => { if (layers.current.zones) drawGeofences(layers.current.zones, geofences.value); }, [geofences.value]);
  useEffect(drawScooters, [scooters.value, !!ride]);
  useEffect(placeUser, [position.value, demoGps.value]);
  useEffect(() => { if (layers.current.path) layers.current.path.setLatLngs(ride ? [...(ride.path || []), ...localPath.current] : []); }, [ride?.id, position.value]);

  // --- refresh data
  useInterval(() => { loadService().catch(() => {}); if (!activeRide.value) loadFleet().catch(() => {}); }, 30000, []);

  // --- active ride loop
  const elapsed = useElapsed(ride);
  useInterval(async () => {
    if (!activeRide.value || !position.value) return;
    try {
      const r = await api.rideLocation({ lat: position.value.lat, lng: position.value.lng });
      activeRide.value = r.ride; setZone(r.zone); localPath.current = [];
    } catch (e) { if (e.status === 404 || e.code === 'NO_ACTIVE_RIDE') loadActiveRide().catch(() => {}); }
  }, ride ? 4000 : 0, [ride?.id]);
  // demo drift while riding
  useInterval(() => {
    if (!demoGps.value || !activeRide.value || !position.value) return;
    const localZ = zonesAt(position.value, geofences.value);
    if (localZ.noRide) return; // scooter stops in no-ride zones
    headingRef.current += (Math.random() - .5) * .25;
    const speed = localZ.slow ? 1.2 : 3; // m per tick (~4-11 km/h)
    const dLat = (speed * Math.cos(headingRef.current)) / 111320;
    const dLng = (speed * Math.sin(headingRef.current)) / (111320 * Math.cos((position.value.lat * Math.PI) / 180));
    const next = { lat: position.value.lat + dLat, lng: position.value.lng + dLng };
    if (!zonesAt(next, geofences.value).inService) { headingRef.current += Math.PI; return; } // bounce at boundary
    localPath.current.push([next.lat, next.lng]);
    setDemoPosition(next);
  }, ride && demoGps.value ? 1000 : 0, [ride?.id, demoGps.value]);
  useEffect(() => { if (ride) setFollow(true); }, [ride?.id]);

  const localZone = position.value ? zonesAt(position.value, geofences.value) : null;

  // --- actions
  const startRide = async (code) => {
    if (!position.value) return toast('Waiting for your location…', 'error');
    setBusy(true);
    try {
      const r = await api.startRide({ scooter_code: code, lat: position.value.lat, lng: position.value.lng });
      activeRide.value = r.ride; localPath.current = []; setSheet(null); setSel(null); vibrate(30);
      toast('Unlocked. Ride safe!', 'success');
    } catch (e) {
      toastError({ error: friendly(e) });
      if (e.code === 'NOT_VERIFIED') location.hash = 'verify';
    } finally { setBusy(false); }
  };
  const endRide = async () => {
    if (!position.value) return;
    setBusy(true);
    try {
      const r = await api.endRide({ lat: position.value.lat, lng: position.value.lng });
      setReceipt({ ...r.receipt, ride: r.ride }); activeRide.value = null; setZone(null); localPath.current = []; setSheet('receipt'); vibrate([20, 40, 20]);
      loadMe().catch(() => {}); loadFleet().catch(() => {});
    } catch (e) {
      if (e.code === 'NO_PARK_ZONE' || e.code === 'OUTSIDE_SERVICE_AREA') { setEndErr(e); setSheet('endError'); }
      else toastError({ error: friendly(e) });
    } finally { setBusy(false); }
  };
  const recenter = () => { const p = position.value || campusCenter.value; if (p && mapRef.current) { mapRef.current.setView([p.lat, p.lng], 17, { animate: true }); setFollow(true); } };
  const nearHub = position.value ? nearestHub(position.value, geofences.value) : null;
  const hubs = geofences.value.filter((g) => g.type === 'parking_hub');

  return html`
    <div class=${`screen ${ride ? 'riding' : ''}`} style=${ride ? '--tabbar:0px' : ''}>
      <div class="map-wrap">
        <${MapView} center=${campusCenter.value || svc?.campus?.center || { lat: 0, lng: 0 }} zoom=${svc?.campus?.zoom || 16} onReady=${onMapReady} />

        <div class="map-overlay-top">
          ${!ride ? html`<${ServiceBanner} svc=${svc} />` : html`<${RideHud} ride=${ride} elapsed=${elapsed} zone=${zone} localZone=${localZone} />`}
          <div class="map-fabs">
            <button class="icon-btn" onClick=${() => setLegend(!legend)} aria-label="Legend" title="Legend">${legend ? '✕' : '▦'}</button>
            <button class="icon-btn" onClick=${recenter} aria-label="Recenter">◎</button>
            <button class="icon-btn" style=${demoGps.value ? 'background:#E3FBF2' : ''} onClick=${() => setDemoGps(!demoGps.value)} title="Toggle demo GPS" aria-label="Toggle demo GPS">${demoGps.value ? '🎮' : '📡'}</button>
          </div>
          ${legend ? html`<${Legend} />` : null}
        </div>

        <div class="map-overlay-bottom">
          ${demoGps.value ? html`<div class="row between" style="align-items:flex-end">
            <div class="chip neutral" style="background:rgba(255,255,255,.9)">Demo GPS · drag the green dot or steer</div>
            <div class="dpad">
              <button class="c"></button><button onClick=${() => steer(0)}>▲</button><button class="c"></button>
              <button onClick=${() => steer(-Math.PI / 2)}>◀</button><button class="c">${ride ? 'ride' : 'move'}</button><button onClick=${() => steer(Math.PI / 2)}>▶</button>
              <button class="c"></button><button onClick=${() => steer(Math.PI)}>▼</button><button class="c"></button>
            </div></div>` : null}
          ${!ride ? html`
            <${Button} class="go xl block" onClick=${() => { setSheet('scan'); }} disabled=${svc && !svc.is_open_now}>
              <span style="font-size:22px">▣</span> ${svc && !svc.is_open_now ? 'Service closed' : 'Scan to ride'}<//>`
          : html`
            <${Button} class="danger xl block" loading=${busy} onClick=${endRide}>End ride<//>`}
        </div>
      </div>

      <${Sheet} open=${sheet === 'scan'} onClose=${() => setSheet(null)}><${ScanSheet} onCode=${startRide} busy=${busy} /><//>
      <${Sheet} open=${sheet === 'scooter'} onClose=${() => setSheet(null)}>${sel ? html`<${ScooterSheet} s=${sel} svc=${svc} pos=${position.value} busy=${busy} onUnlock=${() => startRide(sel.code)} />` : null}<//>
      <${Sheet} open=${sheet === 'receipt'} dismissable=${false}>${receipt ? html`<${ReceiptSheet} r=${receipt} onDone=${() => { setSheet(null); setReceipt(null); }} />` : null}<//>
      <${Sheet} open=${sheet === 'endError'} onClose=${() => setSheet(null)}>
        <div class="center"><div style="font-size:48px">${endErr?.code === 'NO_PARK_ZONE' ? '🚫' : '🗺️'}</div>
          <h2 class="mt">${endErr?.code === 'NO_PARK_ZONE' ? "Can't park here" : 'Outside the service area'}</h2>
          <p class="muted mt">${endErr?.code === 'NO_PARK_ZONE' ? `${localZone?.noPark?.name ? localZone.noPark.name + ' is a no-parking zone.' : 'This spot is a no-parking zone.'} Move a little further and try again.` : 'Ride back inside the campus boundary to end your trip.'}</p>
          ${nearHub ? html`<div class="card soft mt-lg row" style="text-align:left"><div style="font-size:26px">🅿️</div><div class="grow"><div class="bold">Nearest hub: ${nearHub.hub.name}</div><div class="small muted">${fmtMiles(nearHub.distance_m)} away · parking hubs are always allowed</div></div></div>` : null}
          <${Button} class="block mt-lg" onClick=${() => setSheet(null)}>Got it<//></div>
      <//>
    </div>`;

  function steer(rel) {
    // rel: angle relative to north; set heading and nudge ~8m
    headingRef.current = rel;
    const p = position.value; if (!p) return;
    const d = 8;
    const dLat = (d * Math.cos(rel)) / 111320, dLng = (d * Math.sin(rel)) / (111320 * Math.cos((p.lat * Math.PI) / 180));
    if (activeRide.value) localPath.current.push([p.lat + dLat, p.lng + dLng]);
    nudgeDemo(dLat, dLng);
  }
}

function useElapsed(ride) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!ride) { setT(0); return; }
    const start = new Date(ride.started_at).getTime();
    const tick = () => setT(Math.max(0, (Date.now() - start) / 1000));
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, [ride?.id]);
  return t;
}

function ServiceBanner({ svc }) {
  if (!svc) return html`<div class="banner"><span class="ico">🛴</span><div class="grow"><div class="bold">Connecting…</div></div></div>`;
  const closed = !svc.is_open_now;
  const ico = closed ? '🌙' : svc.mode === 'limited' ? '⚠️' : '🛴';
  const title = closed ? (svc.mode === 'closed' ? 'Service paused' : 'Closed right now') : svc.mode === 'limited' ? 'Limited service' : 'Open now';
  return html`<div class=${`banner ${closed ? 'closed' : svc.mode}`}><span class="ico">${ico}</span>
    <div class="grow"><div class="bold">${title}${svc.hours ? html`<span class="small" style="font-weight:600;opacity:.75"> · ${fmtHour(svc.hours.open)}–${fmtHour(svc.hours.close)}</span>` : null}</div>
      <div class="small" style="opacity:.85">${svc.message}</div></div>
    <span class="chip go" style="flex:none">${fmtMoney(svc.pricing.unlock_cents)} + ${fmtMoney(svc.pricing.per_minute_cents)}/min</span></div>`;
}

function RideHud({ ride, elapsed, zone, localZone }) {
  const local = ride.unlock_fee_cents + Math.ceil(Math.max(elapsed, 1) / 60) * ride.per_minute_cents;
  const cost = Math.max(local, ride.current_cost_cents || 0);
  const z = zone || (localZone ? { in_service_area: localZone.inService, zones: localZone.zones, speed_limit_kmh: localZone.noRide ? 0 : localZone.slow?.speed_limit_kmh ?? null } : null);
  const noRide = z && z.zones?.some((x) => x.type === 'no_ride');
  const noPark = z && z.zones?.some((x) => x.type === 'no_park');
  const slow = z && z.zones?.some((x) => x.type === 'slow');
  const hub = z && z.zones?.some((x) => x.type === 'parking_hub');
  return html`
    <div class="ride-hud">
      <div class="row between"><div><div class="tiny muted bold">RIDING · #${ride.scooter_code}</div><div class="big">${fmtDuration(elapsed)}</div></div>
        <div style="text-align:right"><div class="tiny muted bold">COST SO FAR</div><div class="big" style="color:#5B3DF5">${fmtMoney(cost)}</div></div></div>
      <div class="row between mt"><span class="tiny muted">${fmtMoney(ride.unlock_fee_cents)} unlock + ${fmtMoney(ride.per_minute_cents)}/min</span><span class="tiny muted">${fmtMiles((ride.distance_m || 0))}</span></div>
    </div>
    ${z && !z.in_service_area ? html`<div class="zone-alert danger">🗺️ You left the service area. Head back to campus.</div>` : null}
    ${noRide ? html`<div class="zone-alert danger">🚶 No-riding zone. Scooter slowing to a stop. Walk it out.</div>` : null}
    ${slow && !noRide ? html`<div class="zone-alert warn">🐢 Slow zone · limited to ${Math.round((z.speed_limit_kmh ?? 8) / 1.609344)} mph</div>` : null}
    ${noPark ? html`<div class="zone-alert warn">🚫 No-parking zone. You can't end your ride here.</div>` : null}
    ${hub ? html`<div class="zone-alert" style="background:#00D68F;color:#062a1f">🅿️ Parking hub. Perfect spot to end your ride.</div>` : null}
    ${zone?.warning && !noRide && !noPark && !slow ? html`<div class="zone-alert warn">${zone.warning}</div>` : null}`;
}

function ScanSheet({ onCode, busy }) {
  const [code, setCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null); const streamRef = useRef(null); const rafRef = useRef(0);
  const hasQr = typeof window.BarcodeDetector !== 'undefined' && navigator.mediaDevices?.getUserMedia;
  const stop = () => { cancelAnimationFrame(rafRef.current); streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; setScanning(false); };
  useEffect(() => stop, []);
  const scan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream; setScanning(true);
      await new Promise((r) => setTimeout(r, 50));
      videoRef.current.srcObject = stream; await videoRef.current.play();
      const det = new BarcodeDetector({ formats: ['qr_code'] });
      const loop = async () => {
        if (!streamRef.current) return;
        try { const codes = await det.detect(videoRef.current); if (codes.length) { const raw = codes[0].rawValue || ''; const c = raw.split('/').pop().replace(/\W/g, '').toUpperCase(); stop(); setCode(c); onCode(c); return; } } catch {}
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch (e) { toast('Camera unavailable. Enter the code instead.', 'error'); stop(); }
  };
  const nearby = scooters.value.filter((s) => s.status === 'available').slice(0, 4);
  return html`
    <div class="col">
      <h2>Unlock a scooter</h2>
      ${scanning ? html`<div style="border-radius:16px;overflow:hidden;background:#000;aspect-ratio:1"><video ref=${videoRef} playsinline muted style="width:100%;height:100%;object-fit:cover"></video></div><${Button} class="ghost block" onClick=${stop}>Cancel scan<//>`
      : html`
        ${hasQr ? html`<${Button} class="block xl" onClick=${scan}><span style="font-size:22px">▣</span> Scan QR code<//>` : null}
        <form class="row" onSubmit=${(e) => { e.preventDefault(); if (code.trim()) onCode(code.trim().toUpperCase()); }}>
          <${Input} class="code-input grow" placeholder="CODE" value=${code} onInput=${(e) => setCode(e.target.value.toUpperCase())} maxlength="8" autocapitalize="characters" autocomplete="off" />
          <${Button} type="submit" class="go" loading=${busy} disabled=${!code.trim()}>Unlock<//>
        </form>
        <p class="tiny muted center">The code is printed under the QR sticker on the handlebar.</p>
        ${nearby.length ? html`<div class="divider"></div><div class="small bold muted">Nearby scooters</div>
          <div class="row" style="flex-wrap:wrap">${nearby.map((s) => html`<button class="btn sm ghost" onClick=${() => setCode(s.code)}>#${s.code} · ${s.battery}%</button>`)}</div>` : null}`}
    </div>`;
}

function ScooterSheet({ s, svc, pos, busy, onUnlock }) {
  const dist = pos ? haversine(pos, s) : null;
  const avail = s.status === 'available';
  return html`
    <div class="col">
      <div class="row between"><h2>Scooter #${s.code}</h2><span class=${`chip ${avail ? 'go' : 'neutral'}`}>${avail ? 'Available' : s.status.replace('_', ' ')}</span></div>
      <div class="stats-grid" style="grid-template-columns:1fr 1fr 1fr">
        <${Stat} v=${`${s.battery}%`} k="Battery" />
        <${Stat} v=${`${(s.range_km * 0.621).toFixed(0)} mi`} k="Range" />
        <${Stat} v=${dist != null ? fmtMiles(dist) : '–'} k="Away" />
      </div>
      <div class="card soft row between"><div><div class="bold">${fmtMoney(svc?.pricing?.unlock_cents ?? 100)} to unlock + ${fmtMoney(svc?.pricing?.per_minute_cents ?? 35)}/min</div><div class="small muted">All-in. Taxes included.</div></div><span style="font-size:28px">🛴</span></div>
      ${s.battery < 15 ? html`<div class="chip warn">Low battery. Short trips only.</div>` : null}
      <${Button} class="go xl block" loading=${busy} disabled=${!avail || (svc && !svc.is_open_now)} onClick=${onUnlock}>${svc && !svc.is_open_now ? 'Service closed' : 'Unlock'}<//>
    </div>`;
}

function ReceiptSheet({ r, onDone }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const ride = r.ride;
  const submit = async () => {
    if (!stars) return onDone();
    setBusy(true);
    try { await api.rateRide(ride.id, { rating: stars, comment: comment.trim() || undefined }); toast('Thanks for the feedback!', 'success'); } catch (e) { toastError(e); } finally { setBusy(false); onDone(); }
  };
  return html`
    <div class="col">
      <div class="center"><div style="font-size:44px">🎉</div><h2>Ride complete</h2><p class="muted small">${fmtDuration(ride.duration_s)} · ${fmtMiles(ride.distance_m)}</p></div>
      <div class="card">
        <div class="receipt-row"><span>Unlock fee</span><span>${fmtMoney(r.unlock_fee_cents)}</span></div>
        <div class="receipt-row"><span>${r.minutes} min × ${fmtMoney(r.per_minute_cents)}</span><span>${fmtMoney(r.ride_cents)}</span></div>
        <div class="receipt-row"><span>Total · tax included</span><span>${fmtMoney(r.total_cents)}</span></div>
      </div>
      <div class="small muted center">Wallet balance: <b>${fmtMoney(r.wallet_cents_after)}</b></div>
      <div class="divider"></div>
      <div class="center bold">How was your ride?</div>
      <${Stars} value=${stars} onChange=${setStars} />
      ${stars ? html`<${Input} placeholder="Anything to add? (optional)" value=${comment} onInput=${(e) => setComment(e.target.value)} />` : null}
      <${Button} class="block xl" loading=${busy} onClick=${submit}>${stars ? 'Submit rating' : 'Done'}<//>
    </div>`;
}
