// Shows notifications, also when the app is closed. It stores nothing.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// The push itself is empty, so no name or text passes through anyone's servers.
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (open.some((c) => c.focused)) return;
  await self.registration.showNotification('The Dark', { body: 'Something new for you', tag: 'dark', renotify: true, icon: 'img/icon-192.png', badge: 'img/badge.png', vibrate: [80, 60, 80] });
})()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (open.length) return open[0].focus();
    return self.clients.openWindow('./');
  })());
});
