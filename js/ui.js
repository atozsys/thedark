// Small building blocks shared by every screen.
export const $ = (s) => document.querySelector(s);
// Everything a partner sends is placed as text, never as HTML.
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name);
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
export const lvl = (v) => Math.min(4, Math.max(0, Math.trunc(Number(v)) || 0));
let toastTimer;
export function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2600);
}
export const modal = $('#modal');
let onModalClose = null;
export const whenClosed = (f) => { onModalClose = f; };
// The browser's close event arrives late, so clean up right away and ignore it if a new sheet is already open.
export function dismiss() {
  if (modal.open) modal.close();
  modal.replaceChildren();
  const f = onModalClose; onModalClose = null; f?.();
}
modal.addEventListener('close', () => { if (!modal.open) dismiss(); });
modal.addEventListener('click', (e) => { if (e.target === modal) dismiss(); });
export function sheet(...kids) { dismiss(); modal.replaceChildren(...kids.flat().filter(Boolean)); modal.showModal(); }
export const closeBtn = (text = 'Close') => h('button.plain.wide', { onclick: () => dismiss() }, text);
export function confirmBox(title, text, yes, fn) {
  sheet(h('h2', {}, title), h('p', {}, text),
    h('div.row', {}, h('button.primary', { onclick: () => { dismiss(); fn(); } }, yes), h('button', { onclick: () => dismiss() }, 'Cancel')));
}
export const formData = (e) => { e.preventDefault(); return Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, String(v).trim()])); };
