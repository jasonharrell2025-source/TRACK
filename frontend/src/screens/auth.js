import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import { api, setToken } from '../api.js';
import { Button, Field, Input } from '../components/ui.js';
import { user, loadMe, loadFleet, loadActiveRide, toastError, service } from '../store.js';
import { navigate } from '../router.js';
import { fmtMoney } from '../util.js';

export function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', name: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const pricing = service.value?.pricing;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = mode === 'login'
        ? await api.login({ email: form.email.trim(), password: form.password })
        : await api.signup({ email: form.email.trim(), password: form.password, name: form.name.trim(), phone: form.phone.trim() || undefined });
      setToken(r.token); user.value = r.user;
      await loadMe(); await Promise.all([loadFleet(), loadActiveRide().catch(() => {})]);
      navigate(r.user.verification?.status === 'verified' ? '/ride' : '/verify', true);
    } catch (err) { toastError(err); } finally { setBusy(false); }
  };
  const fillDemo = (email) => setForm({ ...form, email, password: 'track1234' });

  return html`
    <div class="screen scroll" style="padding-bottom:24px">
      <div class="hero">
        <div class="logo">T</div>
        <h1>TRACK</h1>
        <p class="muted mt">Campus scooters, unlocked in seconds.</p>
        <div class="mt row" style="justify-content:center;gap:14px">
          <span class="chip">${fmtMoney(pricing?.unlock_cents ?? 100)} to unlock</span>
          <span class="chip go">${fmtMoney(pricing?.per_minute_cents ?? 35)}/min · all-in</span>
        </div>
      </div>
      <form class="page" onSubmit=${submit}>
        <div class="segment">
          <button type="button" class=${mode === 'login' ? 'on' : ''} onClick=${() => setMode('login')}>Log in</button>
          <button type="button" class=${mode === 'signup' ? 'on' : ''} onClick=${() => setMode('signup')}>Sign up</button>
        </div>
        ${mode === 'signup' ? html`
          <${Field} label="Full name"><${Input} value=${form.name} onInput=${set('name')} placeholder="Jordan Lee" required autocomplete="name" /><//>
          <${Field} label="Phone (optional)"><${Input} value=${form.phone} onInput=${set('phone')} placeholder="(555) 123-4567" type="tel" autocomplete="tel" /><//>` : null}
        <${Field} label="Email"><${Input} value=${form.email} onInput=${set('email')} placeholder="you@school.edu" type="email" required autocomplete="email" inputmode="email" /><//>
        <${Field} label="Password"><${Input} value=${form.password} onInput=${set('password')} placeholder="At least 8 characters" type="password" required minlength="8" autocomplete=${mode === 'login' ? 'current-password' : 'new-password'} /><//>
        <${Button} type="submit" class="block xl" loading=${busy}>${mode === 'login' ? 'Log in' : 'Create account'}<//>
        <p class="tiny muted center">By continuing you agree to the TRACK rider terms. Riders must be 18+ or hold a valid student ID.</p>
        <div class="card soft">
          <div class="small bold">Demo accounts</div>
          <div class="row mt" style="flex-wrap:wrap">
            <button type="button" class="btn xs ghost" onClick=${() => fillDemo('rider@track.demo')}>rider@track.demo</button>
            <button type="button" class="btn xs ghost" onClick=${() => fillDemo('admin@track.demo')}>admin@track.demo</button>
          </div>
          <div class="tiny muted mt">Password: track1234</div>
        </div>
      </form>
    </div>`;
}
