// Tiny service worker. It doesn't cache anything; it only exists so the page can
// tell a normal reload (page controlled by this worker) from a hard refresh
// (browser bypasses the worker) and lock itself on a hard refresh.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
