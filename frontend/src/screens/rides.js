import { html } from 'htm/preact';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../api.js';
import { Stat, Skeleton, Empty, Sheet, Button } from '../components/ui.js';
import { stats, loadMe, toastError } from '../store.js';
import { fmtMoney, fmtMinutes, fmtMiles, fmtDateTime, fmtDuration, metersToMiles } from '../util.js';

export function RidesScreen() {
  const [rides, setRides] = useState(null);
  const [sel, setSel] = useState(null);
  useEffect(() => { api.rides().then(setRides).catch(toastError); loadMe().catch(() => {}); }, []);
  const s = stats.value;
  return html`
    <div class="screen scroll">
      <div class="page-head"><h1>Your rides</h1></div>
      <div class="page">
        <div class="stats-grid">
          <${Stat} v=${s ? s.rides : '–'} k="Total rides" />
          <${Stat} v=${s ? Math.round(s.minutes) : '–'} k="Minutes ridden" />
          <${Stat} v=${s ? metersToMiles(s.distance_m).toFixed(1) : '–'} k="Miles" />
          <${Stat} v=${s ? `${(s.co2_saved_g / 1000).toFixed(1)} kg` : '–'} k="CO₂ saved" />
        </div>
        ${s ? html`<div class="row small muted" style="justify-content:space-between;padding:0 4px"><span>${s.this_month_rides} rides this month</span><span>${fmtMoney(s.spent_cents)} spent all-time</span></div>` : null}
        <h3 class="mt">History</h3>
        ${rides === null ? html`<div class="list">${[1, 2, 3].map(() => html`<${Skeleton} h=${74} r=${14} />`)}</div>`
        : rides.length === 0 ? html`<${Empty} title="No rides yet" text="Unlock a scooter from the Ride tab and your trips will show up here." />`
        : html`<div class="list">${rides.map((r) => html`
          <button class="list-item" style="text-align:left" onClick=${() => setSel(r)}>
            <div style="font-size:26px">🛴</div>
            <div class="grow"><div class="bold">${fmtMinutes(r.duration_s)} · ${fmtMiles(r.distance_m)}</div><div class="small muted">${fmtDateTime(r.started_at)} · ${r.scooter_code ? '#' + r.scooter_code : ''}</div></div>
            <div style="text-align:right"><div class="bold">${fmtMoney(r.cost_cents)}</div>${r.rating ? html`<div class="tiny" style="color:#FFB020">${'★'.repeat(r.rating)}</div>` : html`<div class="tiny muted">${r.status}</div>`}</div>
          </button>`)}</div>`}
      </div>
      <${Sheet} open=${!!sel} onClose=${() => setSel(null)}>${sel ? html`<${RideDetail} ride=${sel} onClose=${() => setSel(null)} />` : null}<//>
    </div>`;
}

function RideDetail({ ride: r, onClose }) {
  const mins = Math.ceil(r.duration_s / 60);
  return html`
    <div class="col">
      <div class="row between"><h2>Ride ${r.scooter_code ? '#' + r.scooter_code : ''}</h2><span class="chip neutral">${fmtDateTime(r.started_at)}</span></div>
      <div class="stats-grid"><${Stat} v=${fmtDuration(r.duration_s)} k="Duration" /><${Stat} v=${fmtMiles(r.distance_m)} k="Distance" /></div>
      <div class="card">
        <div class="receipt-row"><span>Unlock fee</span><span>${fmtMoney(r.unlock_fee_cents)}</span></div>
        <div class="receipt-row"><span>${mins} min × ${fmtMoney(r.per_minute_cents)}</span><span>${fmtMoney(mins * r.per_minute_cents)}</span></div>
        <div class="receipt-row"><span>Total (tax included)</span><span>${fmtMoney(r.cost_cents)}</span></div>
      </div>
      ${r.rating ? html`<div class="center" style="color:#FFB020;font-size:22px">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>` : null}
      ${r.comment ? html`<p class="small muted center">“${r.comment}”</p>` : null}
      <${Button} class="block ghost" onClick=${onClose}>Close<//>
    </div>`;
}
