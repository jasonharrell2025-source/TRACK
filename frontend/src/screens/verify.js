import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { Button, Field, Input, PhotoPick } from '../components/ui.js';
import { user, loadMe, toast, toastError, logout } from '../store.js';
import { navigate } from '../router.js';

export function VerifyScreen() {
  const u = user.value;
  const status = u?.verification?.status;
  const [method, setMethod] = useState(null);

  const header = html`
    <div class="page-head"><div><h1>Verify your ID</h1><p class="muted small">Required once before your first ride.</p></div>
      <button class="btn xs ghost" onClick=${() => { logout(); navigate('/login', true); }}>Log out</button></div>`;

  if (status === 'pending') return html`
    <div class="screen scroll">${header}
      <div class="page"><div class="card center" style="padding:36px 20px">
        <div style="font-size:52px">⏳</div><h2 class="mt">Under review</h2>
        <p class="muted mt">We're checking your ${u.verification.method === 'student_id' ? 'student ID' : 'government ID'}. This usually takes a few minutes.</p>
        <${Button} class="block mt-lg soft" onClick=${async () => { await loadMe(); if (user.value.verification.status === 'verified') navigate('/ride', true); else toast('Still under review'); }}>Check status<//>
      </div></div></div>`;

  if (status === 'rejected' && !method) return html`
    <div class="screen scroll">${header}
      <div class="page"><div class="card center" style="padding:36px 20px">
        <div style="font-size:52px">🚫</div><h2 class="mt">We couldn't verify you</h2>
        <p class="muted mt">${u.verification.reason || 'The document was unreadable or did not meet our requirements.'}</p>
        <${Button} class="block mt-lg" onClick=${() => setMethod('choose')}>Try again<//>
      </div></div></div>`;

  if (!method || method === 'choose') return html`
    <div class="screen scroll">${header}
      <div class="page">
        <p class="muted">Pick one. Both are private and reviewed securely.</p>
        <button class="card elevated" style="text-align:left" onClick=${() => setMethod('student')}>
          <div class="row"><div style="font-size:34px">🎓</div><div class="grow"><h3>Student ID</h3><p class="small muted">Verify with your school email and a photo of your student ID. Any age.</p></div><div class="muted">›</div></div>
        </button>
        <button class="card elevated" style="text-align:left" onClick=${() => setMethod('gov')}>
          <div class="row"><div style="font-size:34px">🪪</div><div class="grow"><h3>Government ID (18+)</h3><p class="small muted">Driver's license, passport or state ID. You must be 18 or older.</p></div><div class="muted">›</div></div>
        </button>
      </div></div>`;

  return html`<div class="screen scroll">${header}
    <div class="page">
      <button class="btn xs ghost" style="align-self:flex-start" onClick=${() => setMethod('choose')}>‹ Back</button>
      ${method === 'student' ? html`<${StudentFlow} />` : html`<${GovFlow} />`}
    </div></div>`;
}

function StudentFlow() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);

  const start = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api.studentStart({ school_email: email.trim() }); setDevCode(r.dev_code || null); setStep(2); toast('Code sent to your school email', 'success'); }
    catch (err) { toastError(err); } finally { setBusy(false); }
  };
  const confirm = async (e) => {
    e.preventDefault(); if (!photo) return toast('Add a photo of your student ID', 'error'); setBusy(true);
    try { const r = await api.studentConfirm({ school_email: email.trim(), code: code.trim(), id_photo_data_url: photo }); user.value = r.user; await loadMe().catch(() => {});
      if (r.user.verification.status === 'verified') { toast("You're verified. Let's ride!", 'success'); navigate('/ride', true); } }
    catch (err) { toastError(err); } finally { setBusy(false); }
  };
  if (step === 1) return html`<form class="col" onSubmit=${start}>
    <div class="card"><h3>Step 1 of 2 · School email</h3><p class="small muted mt">We'll send a 6-digit code to confirm you're a student.</p>
      <div class="mt"><${Field} label="School email"><${Input} type="email" required placeholder="you@university.edu" value=${email} onInput=${(e) => setEmail(e.target.value)} inputmode="email" /><//></div></div>
    <${Button} type="submit" class="block xl" loading=${busy}>Send code<//></form>`;
  return html`<form class="col" onSubmit=${confirm}>
    <div class="card"><h3>Step 2 of 2 · Confirm</h3><p class="small muted mt">Enter the code we sent to <b>${email}</b>.</p>
      ${devCode ? html`<div class="chip warn mt">Demo mode · your code is ${devCode}</div>` : null}
      <div class="mt"><${Input} class="code-input" inputmode="numeric" maxlength="6" placeholder="••••••" value=${code} onInput=${(e) => setCode(e.target.value.replace(/\D/g, ''))} required /></div></div>
    <div class="card"><h3>Photo of your student ID</h3><p class="small muted mt mb">Make sure your name and the school name are readable.</p><${PhotoPick} label="Student ID photo" value=${photo} onChange=${setPhoto} /></div>
    <${Button} type="submit" class="block xl" loading=${busy}>Verify<//></form>`;
}

function GovFlow() {
  const [dob, setDob] = useState('');
  const [photo, setPhoto] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [busy, setBusy] = useState(false);
  const age = dob ? Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600e3)) : null;
  const submit = async (e) => {
    e.preventDefault(); if (!photo) return toast('Add a photo of your ID', 'error'); setBusy(true);
    try { const r = await api.governmentVerify({ dob, id_photo_data_url: photo, selfie_data_url: selfie || undefined }); user.value = r.user; await loadMe().catch(() => {});
      if (r.user.verification.status === 'verified') { toast("You're verified. Let's ride!", 'success'); navigate('/ride', true); } }
    catch (err) { toastError(err); } finally { setBusy(false); }
  };
  return html`<form class="col" onSubmit=${submit}>
    <div class="card"><h3>Date of birth</h3><p class="small muted mt">You must be 18 or older to ride with a government ID.</p>
      <div class="mt"><${Input} type="date" required value=${dob} onInput=${(e) => setDob(e.target.value)} max=${new Date().toISOString().slice(0, 10)} /></div>
      ${age != null && age < 18 ? html`<div class="chip danger mt">You must be 18+. Students under 18 can use a Student ID instead.</div>` : null}</div>
    <div class="card"><h3>Photo of your ID</h3><p class="small muted mt mb">Driver's license, passport or state ID. Front side.</p><${PhotoPick} label="ID photo" value=${photo} onChange=${setPhoto} /></div>
    <div class="card"><h3>Selfie <span class="muted small">(optional)</span></h3><p class="small muted mt mb">Helps us match you to your ID faster.</p><${PhotoPick} label="Selfie" value=${selfie} onChange=${setSelfie} capture="user" /></div>
    <${Button} type="submit" class="block xl" loading=${busy} disabled=${age != null && age < 18}>Submit for verification<//></form>`;
}
