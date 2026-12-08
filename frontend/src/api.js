import { navigate } from './router.js';

const TOKEN_KEY = 'track.token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (window.TRACK_MOCK) {
    const r = await window.TRACK_MOCK.handle(method, path, body, token);
    if (r.status >= 400) {
      if (r.status === 401 && getToken()) { setToken(null); navigate('/login'); }
      throw { status: r.status, code: r.data?.code || 'ERROR', error: r.data?.error || `Request failed (${r.status})` };
    }
    return r.data;
  }
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) {
    throw { status: 0, code: 'NETWORK', error: 'Cannot reach the TRACK server.' };
  }
  let data = null;
  const text = await res.text();
  try { data = text ? JSON.parse(text) : null; } catch { data = { error: text }; }
  if (!res.ok) {
    if (res.status === 401 && getToken()) { setToken(null); navigate('/login'); }
    throw { status: res.status, code: data?.code || 'ERROR', error: data?.error || `Request failed (${res.status})` };
  }
  return data;
}
export const api = {
  signup: (b) => request('/auth/signup', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),
  me: () => request('/me'),
  updateMe: (b) => request('/me', { method: 'PATCH', body: b }),
  studentStart: (b) => request('/verification/student/start', { method: 'POST', body: b }),
  studentConfirm: (b) => request('/verification/student/confirm', { method: 'POST', body: b }),
  governmentVerify: (b) => request('/verification/government', { method: 'POST', body: b }),
  serviceStatus: () => request('/service/status'),
  upcoming: () => request('/schedule/upcoming'),
  scooters: () => request('/scooters'),
  scooter: (code) => request(`/scooters/${encodeURIComponent(code)}`),
  geofences: () => request('/geofences'),
  checkZone: (b) => request('/geofences/check', { method: 'POST', body: b }),
  startRide: (b) => request('/rides/start', { method: 'POST', body: b }),
  activeRide: () => request('/rides/active'),
  rideLocation: (b) => request('/rides/active/location', { method: 'POST', body: b }),
  endRide: (b) => request('/rides/active/end', { method: 'POST', body: b }),
  rides: () => request('/rides'),
  rateRide: (id, b) => request(`/rides/${id}/rate`, { method: 'POST', body: b }),
  topup: (b) => request('/wallet/topup', { method: 'POST', body: b }),
  transactions: () => request('/wallet/transactions'),
  admin: {
    overview: () => request('/admin/overview'),
    scooters: () => request('/admin/scooters'),
    addScooter: (b) => request('/admin/scooters', { method: 'POST', body: b }),
    patchScooter: (id, b) => request(`/admin/scooters/${id}`, { method: 'PATCH', body: b }),
    deleteScooter: (id) => request(`/admin/scooters/${id}`, { method: 'DELETE' }),
    addGeofence: (b) => request('/admin/geofences', { method: 'POST', body: b }),
    putGeofence: (id, b) => request(`/admin/geofences/${id}`, { method: 'PUT', body: b }),
    deleteGeofence: (id) => request(`/admin/geofences/${id}`, { method: 'DELETE' }),
    schedule: () => request('/admin/schedule'),
    addRule: (b) => request('/admin/schedule', { method: 'POST', body: b }),
    putRule: (id, b) => request(`/admin/schedule/${id}`, { method: 'PUT', body: b }),
    deleteRule: (id) => request(`/admin/schedule/${id}`, { method: 'DELETE' }),
    verifications: (status = 'pending') => request(`/admin/verifications?status=${status}`),
    review: (id, b) => request(`/admin/verifications/${id}/review`, { method: 'POST', body: b }),
    rides: (limit = 50) => request(`/admin/rides?limit=${limit}`),
    riders: () => request('/admin/riders'),
  },
};
