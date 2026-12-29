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
// Levels are 1, 2 and 4. Chats and settings saved when there were five still say 0 or 3.
export const lvl = (v) => { const n = Math.trunc(Number(v)) || 0; return n >= 3 ? 4 : n === 2 ? 2 : 1; };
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

// Simple line icons, drawn here so they look the same on every phone.
const ICONS = {
  back: 'M15 5l-7 7 7 7', bell: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  dots: 'M12 5v.01M12 12v.01M12 19v.01', smile: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5v.01M15 9.5v.01', clip: 'M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7',
  bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  send: 'M4 12l16-8-6 16-3-7z', stop: 'M7 7h10v10H7z', get: 'M12 3v12M7 10l5 5 5-5M4 20h16', down: 'M7 10l5 5 5-5',
};
export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', 'aria-hidden': 'true', class: `ico ico-${name}` })) s.setAttribute(k, v);
  p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
}

// Drops in from the top and can be tapped to go to what it is about.
let bannerTimer;
export function banner(text, fn, action = 'Open') {
  document.querySelector('.banner')?.remove();
  clearTimeout(bannerTimer);
  const go = () => { b.remove(); fn(); };
  const b = h('div.banner', { role: 'status' }, h('span', { onclick: go }, text), h('button', { onclick: go }, action), h('button.plain', { 'aria-label': 'Dismiss', onclick: () => b.remove() }, '✕'));
  document.body.append(b);
  bannerTimer = setTimeout(() => b.remove(), 9000);
}
