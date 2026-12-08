import { html } from 'htm/preact';
import { useEffect, useState } from 'preact/hooks';
import { toasts } from '../store.js';
import { fileToDataUrl, vibrate } from '../util.js';

export const Button = ({ class: cls = '', onClick, children, disabled, loading, type = 'button', ...rest }) => html`
  <button type=${type} class=${`btn ${cls}`} disabled=${disabled || loading} onClick=${(e) => { vibrate(8); onClick && onClick(e); }} ...${rest}>
    ${loading ? html`<span class="spinner"></span>` : null}${children}
  </button>`;

export const Field = ({ label, children }) => html`<div class="field">${label ? html`<label>${label}</label>` : null}${children}</div>`;

export const Input = (props) => html`<input class=${`input ${props.class || ''}`} ...${props} />`;

export const Sheet = ({ open, onClose, children, dismissable = true }) => {
  if (!open) return null;
  return html`
    <div class="sheet-backdrop" onClick=${() => dismissable && onClose && onClose()}></div>
    <div class="sheet" role="dialog">
      <div class="grab"></div>
      ${children}
    </div>`;
};

export const Toasts = () => html`
  <div class="toasts">${toasts.value.map((t) => html`<div key=${t.id} class=${`toast ${t.kind}`}>${t.message}</div>`)}</div>`;

export const Skeleton = ({ h = 16, w = '100%', r }) => html`<div class="sk" style=${`height:${h}px;width:${w};${r ? `border-radius:${r}px` : ''}`}></div>`;

export const Empty = ({ icon = '🛴', title, text }) => html`
  <div class="empty"><div class="ico">${icon}</div><h3>${title}</h3>${text ? html`<p class="small mt">${text}</p>` : null}</div>`;

export const Chip = ({ kind = '', children }) => html`<span class=${`chip ${kind}`}>${children}</span>`;

export const Toggle = ({ on, onChange }) => html`<button class=${`toggle ${on ? 'on' : ''}`} onClick=${() => { vibrate(8); onChange(!on); }} aria-pressed=${on}></button>`;

export const Segment = ({ options, value, onChange }) => html`
  <div class="segment">${options.map((o) => html`<button class=${value === o.value ? 'on' : ''} onClick=${() => { vibrate(6); onChange(o.value); }}>${o.label}</button>`)}</div>`;

export function PhotoPick({ label, value, onChange, capture = 'environment' }) {
  const [busy, setBusy] = useState(false);
  const onFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true);
    try { onChange(await fileToDataUrl(f, 800)); } catch { onChange(null); } finally { setBusy(false); }
  };
  return html`
    <div class="photo-pick">
      ${value ? html`<img src=${value} alt="" />` : html`<div style="font-size:28px">📷</div><div class="small bold">${busy ? 'Processing…' : label}</div><div class="tiny">Tap to take or choose a photo</div>`}
      <input type="file" accept="image/*" capture=${capture} onChange=${onFile} />
    </div>`;
}

export const Stars = ({ value, onChange }) => html`
  <div class="stars">${[1, 2, 3, 4, 5].map((n) => html`<button class=${n <= value ? 'on' : ''} onClick=${() => { vibrate(6); onChange(n); }}>★</button>`)}</div>`;

export const Stat = ({ v, k }) => html`<div class="pill-stat"><div class="v">${v}</div><div class="k">${k}</div></div>`;

export function useInterval(fn, ms, deps = []) {
  useEffect(() => { if (!ms) return; const id = setInterval(fn, ms); return () => clearInterval(id); }, deps);
}
