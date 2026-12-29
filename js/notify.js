// Notifications. While the page is open in the background it shows them itself;
// once it is closed, sw.js shows them when a push arrives.
const QUIET = 'dark.quiet'; // turned off on this device
const worker = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js').catch(() => null) : Promise.resolve(null);
export const supported = 'Notification' in window && 'serviceWorker' in navigator;
export const quiet = () => localStorage.getItem(QUIET) === '1';
export const allowed = () => supported && Notification.permission === 'granted' && !quiet();
export const refused = () => supported && Notification.permission === 'denied';
export async function on() {
  if (!supported || (await Notification.requestPermission()) !== 'granted') return false;
  localStorage.removeItem(QUIET);
  return true;
}
export async function off() {
  localStorage.setItem(QUIET, '1');
  try { await (await (await navigator.serviceWorker.ready).pushManager?.getSubscription())?.unsubscribe(); } catch { /* the setting alone is enough while the page is open */ }
}
const LOOK = { tag: 'dark', renotify: true, icon: 'img/icon-192.png', badge: 'img/badge.png', vibrate: [80, 60, 80] };
// Lock screens are public: never a name or the words. The phone adds the app's name itself.
export async function notify(text = 'You have a new message') {
  if (!document.hidden || !allowed() || !(await worker)) return;
  const reg = await navigator.serviceWorker.ready;
  // The push for the same message may have been faster. One buzz is enough.
  if ((await reg.getNotifications({ tag: 'dark' })).some((n) => Date.now() - n.timestamp < 20000)) return;
  if (document.hidden) reg.showNotification(text, LOOK);
}
export async function test() { if (await worker) await (await navigator.serviceWorker.ready).showNotification('You have a new message', LOOK); }
export async function clear() {
  const reg = supported && await worker;
  if (reg) for (const n of await reg.getNotifications()) n.close();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) clear(); });
