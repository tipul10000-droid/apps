// Trip pages service worker (Oren 7.12.2026): only push notifications (trip reminders such as flight check-in). No caching.
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data.json(); } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "הטיול", {
    body: d.body || "", icon: "icon-180.png", tag: d.tag || "trip", lang: "he", dir: "rtl", data: { url: d.url || self.registration.scope }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.openWindow(url));
});
