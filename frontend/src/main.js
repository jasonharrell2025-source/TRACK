import { html, render } from 'htm/preact';
import { useEffect } from 'preact/hooks';
import { route, navigate } from './router.js';
import { booted, boot, user, isAdmin, isVerified, activeRide } from './store.js';
import { Toasts } from './components/ui.js';
import { AuthScreen } from './screens/auth.js';
import { VerifyScreen } from './screens/verify.js';
import { RideScreen } from './screens/ride.js';
import { RidesScreen } from './screens/rides.js';
import { ProfileScreen } from './screens/profile.js';
import { AdminScreen } from './screens/admin.js';
import { vibrate } from './util.js';

const TABS = [
  { path: '/ride', label: 'Ride', ico: '🛴' },
  { path: '/rides', label: 'Rides', ico: '🧭' },
  { path: '/profile', label: 'Profile', ico: '👤' },
];

function TabBar() {
  const tabs = isAdmin.value ? [...TABS, { path: '/admin', label: 'Admin', ico: '⚙️' }] : TABS;
  const r = route.value;
  return html`<nav class="tabbar">${tabs.map((t) => html`<button class=${r.startsWith(t.path) ? 'on' : ''} onClick=${() => { vibrate(6); navigate(t.path); }}><span class="ico">${t.ico}</span>${t.label}</button>`)}</nav>`;
}

function App() {
  useEffect(() => { boot(); }, []);
  const r = route.value;
  if (!booted.value) return html`<div class="boot"><div class="boot-logo">T</div><div class="boot-text">TRACK</div></div>`;

  // guards
  if (!user.value) { if (r !== '/login') navigate('/login', true); return html`<${AuthScreen} /><${Toasts} />`; }
  if (r === '/login' || r === '/') { navigate(isVerified.value ? '/ride' : '/verify', true); return null; }
  if (!isVerified.value && r !== '/verify' && r !== '/profile' && !(isAdmin.value && r === '/admin')) { navigate('/verify', true); return null; }
  if (r === '/admin' && !isAdmin.value) { navigate('/ride', true); return null; }

  const screen = r === '/verify' ? html`<${VerifyScreen} />` : r === '/rides' ? html`<${RidesScreen} />` : r === '/profile' ? html`<${ProfileScreen} />` : r === '/admin' ? html`<${AdminScreen} />` : html`<${RideScreen} />`;
  const hideTabs = r === '/verify' || (r === '/ride' && !!activeRide.value);
  return html`${screen}${hideTabs ? null : html`<${TabBar} />`}<${Toasts} />`;
}

render(html`<${App} />`, document.getElementById('app'));

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
