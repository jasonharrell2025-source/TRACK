import { signal } from '@preact/signals';

const read = () => { const h = location.hash.replace(/^#\/?/, ''); return h ? '/' + h : '/'; };
export const route = signal(read());
window.addEventListener('hashchange', () => { route.value = read(); });
export function navigate(path, replace = false) {
  const h = '#' + path.replace(/^\//, '');
  if (replace) history.replaceState(null, '', h); else location.hash = h;
  route.value = read();
}
