/* KilligGrad admin service worker: shows push notifications (lib/push.ts) and opens the right admin page on tap.
   Registered by the bell in the admin menu with scope /admin. It has no fetch handler: pages load as usual. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { title: e.data ? e.data.text() : "" };
  }
  const url = typeof d.url === "string" && d.url.startsWith("/admin") ? d.url : "/admin";
  e.waitUntil(
    self.registration.showNotification(d.title || "KilligGrad", {
      body: d.body || "",
      tag: d.tag || undefined,
      renotify: !!d.tag,
      icon: "/icon.png",
      badge: "/icon.png",
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/admin";
  e.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const tab = all.find((c) => new URL(c.url).pathname.startsWith("/admin"));
      if (tab) {
        await tab.focus();
        return tab.navigate ? tab.navigate(url).catch(() => {}) : undefined;
      }
      return self.clients.openWindow(url);
    })(),
  );
});
