// Shows phone notifications. The push itself carries no text, so the newest one is read from the server.
const home = self.registration.scope;

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let notice;
      try {
        // Newest first. It may already be marked as read by a screen that is open.
        [notice] = await (await fetch(new URL("api/notifications", home), { credentials: "include" })).json();
      } catch {
        // Not signed in or no network: a plain message is still better than none.
      }
      await self.registration.showNotification("LabourSathi", {
        body: notice?.body ?? "You have a new update.",
        icon: new URL("icon-192.png", home).href,
        tag: notice ? `notice-${notice.id}` : "notice",
        data: { url: new URL((notice?.link || "/notifications").replace(/^\//, ""), home).href },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.url));
});
