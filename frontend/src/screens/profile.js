import { html } from 'htm/preact';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../api.js';
import { Button, Field, Input, Sheet, Skeleton, Empty } from '../components/ui.js';
import { user, stats, service, loadMe, logout, toast, toastError } from '../store.js';
import { navigate } from '../router.js';
import { fmtMoney, fmtDateTime, fmtDayRange, fmtHour, initials, fileToDataUrl, metersToMiles } from '../util.js';

export function ProfileScreen() {
  const u = user.value; const s = stats.value; const svc = service.value;
  const [sheet, setSheet] = useState(null); // 'edit' | 'funds' | 'tx' | 'calendar'
  const [tx, setTx] = useState(null);
  const [cal, setCal] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadMe().catch(() => {}); }, []);

  const onAvatar = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { const r = await api.updateMe({ avatar_data_url: await fileToDataUrl(f, 400) }); user.value = r.user; toast('Photo updated', 'success'); } catch (err) { toastError(err); }
  };
  const topup = async (cents) => {
    setBusy(true);
    try { const r = await api.topup({ amount_cents: cents }); user.value = r.user; toast(`Added ${fmtMoney(cents)}`, 'success'); setSheet(null); } catch (err) { toastError(err); } finally { setBusy(false); }
  };
  const openTx = async () => { setSheet('tx'); setTx(null); try { setTx(await api.transactions()); } catch (e) { toastError(e); setTx([]); } };
  const openCal = async () => { setSheet('calendar'); setCal(null); try { setCal(await api.upcoming()); } catch (e) { toastError(e); setCal([]); } };
  const v = u?.verification || {};
  const vChip = v.status === 'verified' ? html`<span class="chip go">✓ Verified · ${v.method === 'student_id' ? 'Student' : '18+'}</span>`
    : v.status === 'pending' ? html`<span class="chip warn">Verification pending</span>` : html`<span class="chip danger">Not verified</span>`;

  if (!u) return null;
  return html`
    <div class="screen scroll">
      <div class="page-head"><h1>Profile</h1><button class="icon-btn" onClick=${() => setSheet('edit')} aria-label="Edit">✎</button></div>
      <div class="page">
        <div class="card row">
          <div class="avatar">${u.avatar_url ? html`<img src=${u.avatar_url} alt="" />` : initials(u.name)}<input type="file" accept="image/*" onChange=${onAvatar} title="Change photo" /></div>
          <div class="grow"><h2>${u.name}</h2><div class="small muted">${u.email}</div>${u.school ? html`<div class="small muted">${u.school}</div>` : null}<div class="mt">${vChip}</div></div>
        </div>
        ${v.status !== 'verified' ? html`<${Button} class="block" onClick=${() => navigate('/verify')}>Verify to start riding<//>` : null}

        <div class="card" style="background:linear-gradient(135deg,#5B3DF5,#7B61FF);color:#fff">
          <div class="row between"><div><div class="small" style="opacity:.8">Wallet balance</div><div style="font-size:34px;font-weight:800;letter-spacing:-.02em">${fmtMoney(u.wallet_cents)}</div></div>
            <${Button} class="sm" style="background:#fff;color:#5B3DF5" onClick=${() => setSheet('funds')}>Add funds<//></div>
          <button class="small mt" style="color:#fff;opacity:.9;text-decoration:underline" onClick=${openTx}>Transaction history ›</button>
        </div>

        <div class="card">
          <h3>Pricing</h3>
          <div class="row between mt"><span class="muted">Unlock fee</span><b>${fmtMoney(svc?.pricing?.unlock_cents ?? 100)}</b></div>
          <div class="row between mt"><span class="muted">Per minute</span><b>${fmtMoney(svc?.pricing?.per_minute_cents ?? 35)}</b></div>
          <div class="tiny muted mt">All-inclusive. Taxes and fees are built in. No surprises.</div>
        </div>

        ${s ? html`<div class="card"><h3>Lifetime</h3>
          <div class="row between mt"><span class="muted">Rides</span><b>${s.rides}</b></div>
          <div class="row between mt"><span class="muted">Miles</span><b>${metersToMiles(s.distance_m).toFixed(1)}</b></div>
          <div class="row between mt"><span class="muted">Spent</span><b>${fmtMoney(s.spent_cents)}</b></div></div>` : null}

        <button class="card row" style="text-align:left" onClick=${openCal}>
          <div style="font-size:26px">📅</div><div class="grow"><h3>Campus calendar</h3><div class="small muted">${svc?.message || 'Hours and seasonal changes'}</div></div><div class="muted">›</div>
        </button>

        <${Button} class="block ghost danger-text" onClick=${() => { logout(); navigate('/login', true); }}>Log out<//>
        <p class="tiny muted center">TRACK Scooters · v1.0 · ${svc?.campus?.name || ''}</p>
      </div>

      <${Sheet} open=${sheet === 'edit'} onClose=${() => setSheet(null)}><${EditProfile} onDone=${() => setSheet(null)} /><//>
      <${Sheet} open=${sheet === 'funds'} onClose=${() => setSheet(null)}>
        <h2>Add funds</h2><p class="muted small mt">Demo wallet. Card payments connect through the payment provider in production.</p>
        <div class="grid2 mt-lg" style="grid-template-columns:1fr 1fr 1fr">${[500, 1000, 2000].map((c) => html`<${Button} class="ghost" loading=${busy} onClick=${() => topup(c)}>${fmtMoney(c)}<//>`)}</div>
      <//>
      <${Sheet} open=${sheet === 'tx'} onClose=${() => setSheet(null)}>
        <h2>Transactions</h2>
        ${tx === null ? html`<div class="list mt">${[1, 2, 3].map(() => html`<${Skeleton} h=${54} />`)}</div>`
        : tx.length === 0 ? html`<${Empty} icon="💳" title="No transactions yet" />`
        : html`<div class="list mt">${tx.map((t) => html`<div class="list-item"><div style="font-size:22px">${t.kind === 'topup' ? '➕' : '🛴'}</div><div class="grow"><div class="bold">${t.kind === 'topup' ? 'Added funds' : 'Ride'}</div><div class="tiny muted">${fmtDateTime(t.created_at)}</div></div><div class="bold" style=${t.amount_cents < 0 ? '' : 'color:#0a7a56'}>${t.amount_cents > 0 ? '+' : ''}${fmtMoney(t.amount_cents)}</div></div>`)}</div>`}
      <//>
      <${Sheet} open=${sheet === 'calendar'} onClose=${() => setSheet(null)}>
        <h2>Campus calendar</h2><p class="muted small mt">Service hours change with the academic year. Here's what's coming up.</p>
        ${svc ? html`<div class=${`banner mt ${svc.mode}`}><span class="ico">${svc.mode === 'closed' ? '🌙' : svc.mode === 'limited' ? '⚠️' : '✅'}</span><div class="grow"><div class="bold">${svc.mode === 'closed' ? 'Service paused' : svc.is_open_now ? 'Open now' : 'Closed right now'}</div><div class="small">${svc.message}${svc.hours ? ` · ${fmtHour(svc.hours.open)}–${fmtHour(svc.hours.close)}` : ''}</div></div></div>` : null}
        ${cal === null ? html`<div class="list mt">${[1, 2].map(() => html`<${Skeleton} h=${60} />`)}</div>`
        : cal.length === 0 ? html`<${Empty} icon="📅" title="Nothing scheduled" />`
        : html`<div class="list mt">${cal.map((r) => html`<div class="list-item"><div style="font-size:22px">${r.mode === 'closed' ? '🌙' : r.mode === 'limited' ? '⚠️' : '🛴'}</div><div class="grow"><div class="bold">${r.name}</div><div class="tiny muted">${fmtDayRange(r.start_date, r.end_date)}${r.hours ? ` · ${fmtHour(r.hours.open)}–${fmtHour(r.hours.close)}` : ''}</div>${r.message ? html`<div class="small mt" style="margin-top:4px">${r.message}</div>` : null}</div><span class=${`chip ${r.mode === 'closed' ? 'danger' : r.mode === 'limited' ? 'warn' : 'go'}`}>${r.mode}</span></div>`)}</div>`}
      <//>
    </div>`;
}

function EditProfile({ onDone }) {
  const u = user.value;
  const [f, setF] = useState({ name: u.name || '', phone: u.phone || '', school: u.school || '' });
  const [busy, setBusy] = useState(false);
  const save = async (e) => { e.preventDefault(); setBusy(true); try { const r = await api.updateMe(f); user.value = r.user; toast('Saved', 'success'); onDone(); } catch (err) { toastError(err); } finally { setBusy(false); } };
  return html`<form class="col" onSubmit=${save}><h2>Edit profile</h2>
    <${Field} label="Name"><${Input} value=${f.name} onInput=${(e) => setF({ ...f, name: e.target.value })} required /><//>
    <${Field} label="Phone"><${Input} value=${f.phone} onInput=${(e) => setF({ ...f, phone: e.target.value })} type="tel" /><//>
    <${Field} label="School"><${Input} value=${f.school} onInput=${(e) => setF({ ...f, school: e.target.value })} placeholder="State University" /><//>
    <${Button} type="submit" class="block" loading=${busy}>Save<//></form>`;
}
