// Shows notifications, also when the app is closed. It stores nothing.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// The push itself is empty, so no name or text passes through anyone's servers.
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (open.some((c) => c.focused)) {
    // Apple switches notifications off for apps that stay silent on a push, so show one and take it away.
    if (!/iPhone|iPad|Macintosh.*Version\//.test(self.navigator.userAgent)) return;
    await self.registration.showNotification('You have a new message', { tag: 'dark', silent: true });
    for (const n of await self.registration.getNotifications({ tag: 'dark' })) n.close();
    return;
  }
  // If the open page has just shown one for this message, replace it without a second buzz.
  const twice = (await self.registration.getNotifications({ tag: 'dark' })).some((n) => Date.now() - n.timestamp < 20000);
  await self.registration.showNotification('You have a new message', { tag: 'dark', renotify: !twice, silent: twice, icon: 'img/icon-192.png', badge: 'img/badge.png', ...(twice ? {} : { vibrate: [80, 60, 80] }) });
})()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (open.length) return open[0].focus();
    return self.clients.openWindow('./');
  })());
});
