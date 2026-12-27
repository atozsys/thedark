// Notifications while the page is in the background. There is no server, so
// nothing can arrive once the browser has fully closed the page.
const worker = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js').catch(() => null) : Promise.resolve(null);
export const supported = 'Notification' in window && 'serviceWorker' in navigator;
export const allowed = () => supported && Notification.permission === 'granted';
export const refused = () => supported && Notification.permission === 'denied';
export const ask = async () => supported && (await Notification.requestPermission()) === 'granted';

// Lock screens are public: never the name or the words.
export async function notify(body) {
  if (!document.hidden || !allowed()) return;
  const reg = await worker;
  if (reg) (await navigator.serviceWorker.ready).showNotification('The Dark', { body, tag: 'dark', renotify: true, icon: 'img/icon-192.png', badge: 'img/badge.png', vibrate: [80, 60, 80] });
}
export async function clear() {
  const reg = supported && await worker;
  if (reg) for (const n of await reg.getNotifications()) n.close();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) clear(); });
