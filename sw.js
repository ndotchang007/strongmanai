/*
 * The app and its service worker moved to app.strongmanai.com. Browsers that installed the
 * old worker here would keep serving cached copies of these pages, so this one replaces it,
 * clears its caches and removes itself. Keep this file until old visitors have come back.
 */
self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k.indexOf('strongman-') === 0; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.registration.unregister(); })
      .then(function () { return self.clients.matchAll({ type: 'window' }); })
      .then(function (tabs) { tabs.forEach(function (tab) { tab.navigate(tab.url); }); })
  );
});
