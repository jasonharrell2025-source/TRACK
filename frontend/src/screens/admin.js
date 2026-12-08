import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../api.js';
import { Button, Field, Input, Sheet, Skeleton, Empty, Stat, Toggle } from '../components/ui.js';
import { MapView, drawGeofences, scooterIcon } from '../components/map.js';
import { service, geofences, campusCenter, loadFleet, loadService, toast, toastError } from '../store.js';
import { fmtMoney, fmtDateTime, fmtDayRange, fmtHour, fmtMinutes, fmtMiles, ZONE_LABEL, ZONE_STYLE } from '../util.js';

const TABS = [['overview', 'Overview'], ['fleet', 'Fleet'], ['zones', 'Zones'], ['schedule', 'Schedule'], ['verifications', 'ID checks'], ['rides', 'Rides']];

export function AdminScreen() {
  const [tab, setTab] = useState('overview');
  return html`
    <div class="screen scroll">
      <div class="page-head"><h1>Operations</h1><span class="chip neutral">Admin</span></div>
      <div class="admin-tabs mb">${TABS.map(([k, l]) => html`<button class=${tab === k ? 'on' : ''} onClick=${() => setTab(k)}>${l}</button>`)}</div>
      <div class="page" style="padding-top:4px">
        ${tab === 'overview' ? html`<${Overview} />` : tab === 'fleet' ? html`<${Fleet} />` : tab === 'zones' ? html`<${Zones} />` : tab === 'schedule' ? html`<${Schedule} />` : tab === 'verifications' ? html`<${Verifications} />` : html`<${Rides} />`}
      </div>
    </div>`;
}

function Overview() {
  const [o, setO] = useState(null);
  useEffect(() => { api.admin.overview().then(setO).catch(toastError); }, []);
  if (!o) return html`<div class="stats-grid">${[1, 2, 3, 4].map(() => html`<${Skeleton} h=${72} r=${14} />`)}</div>`;
  const svc = o.service;
  return html`
    <div class="stats-grid">
      <${Stat} v=${o.active_rides} k="Active rides" /><${Stat} v=${o.rides_today} k="Rides today" />
      <${Stat} v=${fmtMoney(o.revenue_today_cents)} k="Revenue today" /><${Stat} v=${o.riders_total} k="Riders" />
    </div>
    <div class="card"><h3>Fleet</h3><div class="row mt" style="flex-wrap:wrap">
      <span class="chip go">${o.scooters.available} available</span><span class="chip">${o.scooters.in_ride} riding</span><span class="chip warn">${o.scooters.maintenance} maintenance</span><span class="chip neutral">${o.scooters.offline} offline</span></div></div>
    <div class="card"><h3>Service right now</h3>
      <div class="row mt"><span class=${`chip ${svc.is_open_now ? 'go' : 'danger'}`}>${svc.is_open_now ? 'Open' : 'Closed'}</span><span class="chip neutral">${svc.mode}</span>${svc.hours ? html`<span class="small muted">${fmtHour(svc.hours.open)}–${fmtHour(svc.hours.close)}</span>` : null}</div>
      <p class="small muted mt">${svc.message}</p>${svc.rule ? html`<p class="tiny muted mt">Active rule: <b>${svc.rule.name}</b> · next change ${svc.next_change_at ? fmtDateTime(svc.next_change_at) : '—'}</p>` : null}</div>
    ${o.pending_verifications ? html`<div class="card row" style="background:#FFF4DE"><span style="font-size:24px">🪪</span><div class="grow"><b>${o.pending_verifications} ID check${o.pending_verifications > 1 ? 's' : ''} waiting</b><div class="small muted">Review them in the ID checks tab.</div></div></div>` : null}`;
}

function Fleet() {
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const [adding, setAdding] = useState(false);
  const [newPt, setNewPt] = useState(null);
  const [newCode, setNewCode] = useState('');
  const mapRef = useRef(null); const lg = useRef(null); const pin = useRef(null);
  const load = () => api.admin.scooters().then(setList).catch(toastError);
  useEffect(load, []);
  const onMap = (map) => {
    mapRef.current = map; lg.current = L.layerGroup().addTo(map);
    const zl = L.layerGroup().addTo(map); drawGeofences(zl, geofences.value);
    map.on('click', (e) => { if (!adding) return; setNewPt({ lat: e.latlng.lat, lng: e.latlng.lng }); if (pin.current) pin.current.setLatLng(e.latlng); else pin.current = L.marker(e.latlng).addTo(map); });
  };
  useEffect(() => { if (!lg.current || !list) return; lg.current.clearLayers(); for (const s of list) { if (s.status === 'offline') continue; L.marker([s.lat, s.lng], { icon: scooterIcon(s) }).on('click', () => setEdit(s)).addTo(lg.current); } }, [list]);
  useEffect(() => { const m = mapRef.current; if (!m) return; const h = (e) => { if (!adding) return; setNewPt({ lat: e.latlng.lat, lng: e.latlng.lng }); if (pin.current) pin.current.setLatLng(e.latlng); else pin.current = L.marker(e.latlng).addTo(m); }; m.off('click'); m.on('click', h); }, [adding]);
  const save = async (patch) => { try { await api.admin.patchScooter(edit.id, patch); toast('Saved', 'success'); setEdit(null); await load(); loadFleet().catch(() => {}); } catch (e) { toastError(e); } };
  const del = async () => { if (!confirm(`Remove scooter #${edit.code}?`)) return; try { await api.admin.deleteScooter(edit.id); setEdit(null); await load(); loadFleet().catch(() => {}); } catch (e) { toastError(e); } };
  const add = async () => { if (!newPt || !newCode.trim()) return toast('Tap the map and enter a code', 'error'); try { await api.admin.addScooter({ code: newCode.trim().toUpperCase(), lat: newPt.lat, lng: newPt.lng, battery: 100 }); toast('Scooter added', 'success'); setAdding(false); setNewPt(null); setNewCode(''); pin.current?.remove(); pin.current = null; await load(); loadFleet().catch(() => {}); } catch (e) { toastError(e); } };
  const c = service.value?.campus;
  return html`
    <div class="admin-map"><${MapView} center=${campusCenter.value || c?.center} zoom=${c?.zoom || 15} onReady=${onMap} /></div>
    ${adding ? html`<div class="card soft"><div class="bold">${newPt ? `Pinned ${newPt.lat.toFixed(5)}, ${newPt.lng.toFixed(5)}` : 'Tap the map to place the scooter'}</div>
      <div class="row mt"><${Input} placeholder="Code e.g. TRK021" value=${newCode} onInput=${(e) => setNewCode(e.target.value.toUpperCase())} /><${Button} class="go" onClick=${add}>Add<//><${Button} class="ghost" onClick=${() => { setAdding(false); pin.current?.remove(); pin.current = null; }}>✕<//></div></div>`
    : html`<${Button} class="block soft" onClick=${() => setAdding(true)}>+ Add scooter<//>`}
    ${list === null ? html`<${Skeleton} h=${200} />` : html`<div class="card"><table class="tbl"><tbody>${list.map((s) => html`<tr onClick=${() => setEdit(s)} style="cursor:pointer"><td><b>#${s.code}</b></td><td>${s.battery}%</td><td><span class=${`chip ${s.status === 'available' ? 'go' : s.status === 'in_ride' ? '' : s.status === 'maintenance' ? 'warn' : 'neutral'}`} style="padding:3px 9px;font-size:12px">${s.status.replace('_', ' ')}</span></td><td class="muted">›</td></tr>`)}</tbody></table></div>`}
    <${Sheet} open=${!!edit} onClose=${() => setEdit(null)}>${edit ? html`<${ScooterEdit} s=${edit} onSave=${save} onDelete=${del} />` : null}<//>`;
}
function ScooterEdit({ s, onSave, onDelete }) {
  const [f, setF] = useState({ status: s.status, battery: s.battery });
  return html`<div class="col"><h2>Scooter #${s.code}</h2><p class="small muted">${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}</p>
    <${Field} label="Status"><select class="input" value=${f.status} onChange=${(e) => setF({ ...f, status: e.target.value })}>${['available', 'maintenance', 'offline', 'in_ride'].map((v) => html`<option value=${v}>${v}</option>`)}</select><//>
    <${Field} label=${`Battery · ${f.battery}%`}><input type="range" min="0" max="100" value=${f.battery} onInput=${(e) => setF({ ...f, battery: +e.target.value })} style="width:100%" /><//>
    <${Button} class="block" onClick=${() => onSave(f)}>Save<//><${Button} class="block ghost" onClick=${onDelete} style="color:#FF4D5E">Remove scooter<//></div>`;
}

function Zones() {
  const [edit, setEdit] = useState(null); // {id?, name, type, polygon, speed_limit_kmh, description, active}
  const [drawing, setDrawing] = useState(false);
  const mapRef = useRef(null); const zl = useRef(null); const draft = useRef(null); const pts = useRef([]);
  const c = service.value?.campus;
  const redraw = () => { if (zl.current) drawGeofences(zl.current, geofences.value, { onClick: (g) => { if (!drawing) setEdit({ ...g }); } }); };
  const onMap = (map) => { mapRef.current = map; zl.current = L.layerGroup().addTo(map); draft.current = L.polygon([], { color: '#0E1224', weight: 2, dashArray: '4 4', fillOpacity: .15 }).addTo(map); redraw(); };
  useEffect(redraw, [geofences.value, drawing]);
  useEffect(() => {
    const m = mapRef.current; if (!m) return;
    const h = (e) => { if (!drawing) return; pts.current = [...pts.current, [e.latlng.lat, e.latlng.lng]]; draft.current.setLatLngs(pts.current); setEdit((ed) => ({ ...(ed || blank()), polygon: pts.current })); };
    m.on('click', h); return () => m.off('click', h);
  }, [drawing]);
  const blank = () => ({ name: '', type: 'no_ride', polygon: [], speed_limit_kmh: null, description: '', active: true });
  const startDraw = (base) => { pts.current = base?.polygon ? [...base.polygon] : []; draft.current?.setLatLngs(pts.current); setEdit(base ? { ...base } : blank()); setDrawing(true); };
  const undo = () => { pts.current = pts.current.slice(0, -1); draft.current.setLatLngs(pts.current); setEdit((ed) => ({ ...ed, polygon: pts.current })); };
  const cancel = () => { setDrawing(false); pts.current = []; draft.current?.setLatLngs([]); setEdit(null); };
  const save = async () => {
    const e = edit; if (!e.name.trim()) return toast('Give the zone a name', 'error'); if ((e.polygon || []).length < 3) return toast('Tap at least 3 points on the map', 'error');
    const body = { name: e.name.trim(), type: e.type, polygon: e.polygon, active: e.active !== false, speed_limit_kmh: e.type === 'slow' ? (e.speed_limit_kmh ?? 8.05) : e.type === 'no_ride' ? 0 : null, description: e.description || '' };
    try { if (e.id) await api.admin.putGeofence(e.id, body); else await api.admin.addGeofence(body); toast('Zone saved', 'success'); cancel(); await loadFleet(); } catch (err) { toastError(err); }
  };
  const del = async () => { if (!confirm(`Delete zone "${edit.name}"?`)) return; try { await api.admin.deleteGeofence(edit.id); toast('Deleted'); cancel(); await loadFleet(); } catch (err) { toastError(err); } };
  return html`
    <div class="admin-map"><${MapView} center=${campusCenter.value || c?.center} zoom=${c?.zoom || 15} onReady=${onMap} /></div>
    ${drawing ? html`<div class="card soft"><div class="row between"><b>${edit?.polygon?.length || 0} points · tap the map to add</b><div class="row"><${Button} class="xs ghost" onClick=${undo}>Undo<//><${Button} class="xs ghost" onClick=${cancel}>Cancel<//></div></div>
      <div class="col mt">
        <${Field} label="Name"><${Input} value=${edit.name} onInput=${(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Main Quad" /><//>
        <div class="grid2"><${Field} label="Type"><select class="input" value=${edit.type} onChange=${(e) => setEdit({ ...edit, type: e.target.value })}>${Object.keys(ZONE_LABEL).map((k) => html`<option value=${k}>${ZONE_LABEL[k]}</option>`)}</select><//>
          ${edit.type === 'slow' ? html`<${Field} label="Speed limit (mph)"><${Input} type="number" value=${Math.round((edit.speed_limit_kmh ?? 8) / 1.609344)} onInput=${(e) => setEdit({ ...edit, speed_limit_kmh: +e.target.value * 1.609344 })} /><//>` : html`<${Field} label="Active"><div style="padding-top:8px"><${Toggle} on=${edit.active !== false} onChange=${(v) => setEdit({ ...edit, active: v })} /></div><//>`}</div>
        <${Field} label="Rider message"><${Input} value=${edit.description} onInput=${(e) => setEdit({ ...edit, description: e.target.value })} placeholder="Pedestrian zone. Walk your scooter." /><//>
        <${Button} class="block go" onClick=${save}>Save zone<//></div></div>`
    : html`<${Button} class="block soft" onClick=${() => startDraw(null)}>+ Draw a new zone<//>
      <p class="tiny muted">Tap a zone on the map or in the list to edit it. Coordinates can also be pasted into <code>server/data/geofences.json</code>.</p>
      <div class="list">${geofences.value.map((g) => html`<button class="list-item" style="text-align:left" onClick=${() => setEdit({ ...g })}><i style=${`width:14px;height:14px;border-radius:4px;background:${ZONE_STYLE[g.type]?.fillColor || 'transparent'};border:2px solid ${ZONE_STYLE[g.type]?.color}`}></i><div class="grow"><b>${g.name}</b><div class="tiny muted">${ZONE_LABEL[g.type]} · ${g.polygon.length} points${g.active === false ? ' · inactive' : ''}</div></div><span class="muted">›</span></button>`)}</div>`}
    <${Sheet} open=${!!edit && !drawing} onClose=${() => setEdit(null)}>${edit && !drawing ? html`<div class="col"><div class="row between"><h2>${edit.name}</h2><span class="chip neutral">${ZONE_LABEL[edit.type]}</span></div>
      <p class="small muted">${edit.description || 'No rider message.'}</p><p class="tiny muted">${edit.polygon.length} points${edit.speed_limit_kmh != null ? ` · ${Math.round(edit.speed_limit_kmh / 1.609344)} mph` : ''}</p>
      <div class="row"><${Button} class="grow" onClick=${() => startDraw(edit)}>Edit shape & details<//><${Button} class="ghost" onClick=${async () => { try { await api.admin.putGeofence(edit.id, { ...edit, active: edit.active === false }); toast(edit.active === false ? 'Zone activated' : 'Zone deactivated'); setEdit(null); await loadFleet(); } catch (e) { toastError(e); } }}>${edit.active === false ? 'Activate' : 'Deactivate'}<//></div>
      <${Button} class="block ghost" style="color:#FF4D5E" onClick=${del}>Delete zone<//></div>` : null}<//>`;
}

function Schedule() {
  const [rules, setRules] = useState(null);
  const [edit, setEdit] = useState(null);
  const load = () => api.admin.schedule().then((r) => setRules(r.sort((a, b) => a.start_date.localeCompare(b.start_date)))).catch(toastError);
  useEffect(load, []);
  const blank = { name: '', kind: 'event', start_date: new Date().toISOString().slice(0, 10), end_date: new Date().toISOString().slice(0, 10), recurring_yearly: true, mode: 'open', hours: { open: '06:00', close: '23:00' }, message: '', priority: 20 };
  const save = async (e) => {
    e.preventDefault(); const r = { ...edit, hours: edit.mode === 'closed' ? null : edit.hours, priority: +edit.priority };
    try { if (r.id) await api.admin.putRule(r.id, r); else await api.admin.addRule(r); toast('Schedule saved', 'success'); setEdit(null); await load(); loadService().catch(() => {}); } catch (err) { toastError(err); }
  };
  const del = async () => { if (!confirm(`Delete "${edit.name}"?`)) return; try { await api.admin.deleteRule(edit.id); setEdit(null); await load(); loadService().catch(() => {}); } catch (err) { toastError(err); } };
  const svc = service.value;
  return html`
    <div class="card soft"><div class="small bold">How automation works</div><p class="small muted mt">Every minute the server picks the highest-priority rule covering today and applies its mode and hours. Riders see the message as a banner and can't unlock outside hours. Recurring rules roll over each year automatically.</p>${svc?.rule ? html`<div class="mt chip">Active now: ${svc.rule.name}</div>` : null}</div>
    <${Button} class="block soft" onClick=${() => setEdit({ ...blank })}>+ Add rule<//>
    ${rules === null ? html`<${Skeleton} h=${200} />` : rules.length === 0 ? html`<${Empty} icon="📅" title="No rules yet" />` : html`<div class="list">${rules.map((r) => html`<button class="list-item" style="text-align:left" onClick=${() => setEdit({ ...r, hours: r.hours || { open: '06:00', close: '23:00' } })}>
      <div style="font-size:22px">${r.mode === 'closed' ? '🌙' : r.mode === 'limited' ? '⚠️' : '🛴'}</div>
      <div class="grow"><b>${r.name}</b> <span class="tiny muted">· ${r.kind} · p${r.priority}</span><div class="tiny muted">${fmtDayRange(r.start_date, r.end_date)}${r.recurring_yearly ? ' · yearly' : ''}${r.hours ? ` · ${fmtHour(r.hours.open)}–${fmtHour(r.hours.close)}` : ''}</div></div>
      <span class=${`chip ${r.mode === 'closed' ? 'danger' : r.mode === 'limited' ? 'warn' : 'go'}`} style="padding:3px 9px;font-size:12px">${r.mode}</span></button>`)}</div>`}
    <${Sheet} open=${!!edit} onClose=${() => setEdit(null)}>${edit ? html`<form class="col" onSubmit=${save}><h2>${edit.id ? 'Edit rule' : 'New rule'}</h2>
      <${Field} label="Name"><${Input} required value=${edit.name} onInput=${(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Winter break" /><//>
      <div class="grid2"><${Field} label="Kind"><select class="input" value=${edit.kind} onChange=${(e) => setEdit({ ...edit, kind: e.target.value })}>${['semester', 'break', 'holiday', 'event', 'daily'].map((k) => html`<option value=${k}>${k}</option>`)}</select><//>
        <${Field} label="Mode"><select class="input" value=${edit.mode} onChange=${(e) => setEdit({ ...edit, mode: e.target.value })}>${['open', 'limited', 'closed'].map((k) => html`<option value=${k}>${k}</option>`)}</select><//></div>
      <div class="grid2"><${Field} label="Starts"><${Input} type="date" required value=${edit.start_date} onInput=${(e) => setEdit({ ...edit, start_date: e.target.value })} /><//><${Field} label="Ends"><${Input} type="date" required value=${edit.end_date} onInput=${(e) => setEdit({ ...edit, end_date: e.target.value })} /><//></div>
      ${edit.mode !== 'closed' ? html`<div class="grid2"><${Field} label="Opens"><${Input} type="time" value=${edit.hours.open} onInput=${(e) => setEdit({ ...edit, hours: { ...edit.hours, open: e.target.value } })} /><//><${Field} label="Closes"><${Input} type="time" value=${edit.hours.close} onInput=${(e) => setEdit({ ...edit, hours: { ...edit.hours, close: e.target.value } })} /><//></div>` : null}
      <${Field} label="Rider message"><${Input} value=${edit.message} onInput=${(e) => setEdit({ ...edit, message: e.target.value })} placeholder="Shown in the app banner" /><//>
      <div class="grid2"><${Field} label="Priority (higher wins)"><${Input} type="number" value=${edit.priority} onInput=${(e) => setEdit({ ...edit, priority: e.target.value })} /><//><${Field} label="Repeat every year"><div style="padding-top:8px"><${Toggle} on=${!!edit.recurring_yearly} onChange=${(v) => setEdit({ ...edit, recurring_yearly: v })} /></div><//></div>
      <${Button} type="submit" class="block">Save rule<//>${edit.id ? html`<${Button} class="block ghost" style="color:#FF4D5E" onClick=${del}>Delete rule<//>` : null}</form>` : null}<//>`;
}

function Verifications() {
  const [status, setStatus] = useState('pending');
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const load = () => { setList(null); api.admin.verifications(status).then(setList).catch((e) => { toastError(e); setList([]); }); };
  useEffect(load, [status]);
  const review = async (decision) => { const reason = decision === 'reject' ? (prompt('Reason for rejection (shown to the rider):') ?? '') : undefined; try { await api.admin.review(sel.id, { decision, reason }); toast(decision === 'approve' ? 'Approved' : 'Rejected', 'success'); setSel(null); load(); } catch (e) { toastError(e); } };
  return html`
    <div class="segment">${['pending', 'verified', 'rejected'].map((s) => html`<button class=${status === s ? 'on' : ''} onClick=${() => setStatus(s)}>${s}</button>`)}</div>
    ${list === null ? html`<${Skeleton} h=${160} />` : list.length === 0 ? html`<${Empty} icon="🪪" title=${`No ${status} checks`} />` : html`<div class="list">${list.map((v) => html`<button class="list-item" style="text-align:left" onClick=${() => setSel(v)}>
      <div style="font-size:24px">${v.method === 'student_id' ? '🎓' : '🪪'}</div><div class="grow"><b>${v.user?.name}</b><div class="tiny muted">${v.user?.email} · ${v.method === 'student_id' ? `student · ${v.school_email || ''}` : `gov ID · DOB ${v.dob || '?'}`}</div><div class="tiny muted">${fmtDateTime(v.created_at)}</div></div><span class="muted">›</span></button>`)}</div>`}
    <${Sheet} open=${!!sel} onClose=${() => setSel(null)}>${sel ? html`<div class="col"><h2>${sel.user?.name}</h2><p class="small muted">${sel.user?.email}${sel.school_email ? ` · ${sel.school_email}` : ''}${sel.dob ? ` · born ${sel.dob}` : ''}</p>
      ${sel.doc_url ? html`<img src=${sel.doc_url} alt="ID document" style="width:100%;border-radius:14px;max-height:320px;object-fit:contain;background:#eee" />` : html`<div class="card center muted">No document image</div>`}
      ${status === 'pending' ? html`<div class="row"><${Button} class="go grow" onClick=${() => review('approve')}>Approve<//><${Button} class="danger grow" onClick=${() => review('reject')}>Reject<//></div>` : html`<span class=${`chip ${status === 'verified' ? 'go' : 'danger'}`}>${status}</span>`}</div>` : null}<//>`;
}

function Rides() {
  const [list, setList] = useState(null);
  useEffect(() => { api.admin.rides(50).then(setList).catch((e) => { toastError(e); setList([]); }); }, []);
  if (list === null) return html`<${Skeleton} h=${200} />`;
  if (!list.length) return html`<${Empty} title="No rides yet" />`;
  return html`<div class="list">${list.map((r) => html`<div class="list-item"><div style="font-size:22px">${r.status === 'active' ? '🟢' : '🛴'}</div><div class="grow"><b>${r.user?.name || 'Rider'}</b> <span class="tiny muted">#${r.scooter_code}</span><div class="tiny muted">${fmtDateTime(r.started_at)} · ${fmtMinutes(r.duration_s || r.elapsed_s)} · ${fmtMiles(r.distance_m)}</div></div><div class="bold">${fmtMoney(r.status === 'active' ? r.current_cost_cents : r.cost_cents)}</div></div>`)}</div>`;
}
