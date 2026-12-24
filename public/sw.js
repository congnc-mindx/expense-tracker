// App shell only. Firestore keeps its own offline data; nothing private is cached here.
const CACHE = "zwhis-shell-v1";
const MAX_FILES = 60;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith("zwhis-shell-") && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

async function put(key, response) {
  const cache = await caches.open(CACHE);
  await cache.put(key, response);
  const keys = await cache.keys();
  const assets = keys.filter((item) => item.url.includes("/assets/"));
  for (const old of assets.slice(0, Math.max(0, assets.length - MAX_FILES))) await cache.delete(old);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (request.mode === "navigate") {
    // Always prefer the newest deploy; the saved page is only for being offline.
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) event.waitUntil(put(self.registration.scope, response.clone()));
      return response;
    }).catch(async () => (await caches.match(self.registration.scope)) || Response.error()));
    return;
  }
  // Built files carry a content hash in their name, so a cached copy is never stale.
  if (url.pathname.includes("/assets/") || /\.(png|svg|webmanifest)$/.test(url.pathname)) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((response) => {
      if (response.ok) event.waitUntil(put(request, response.clone()));
      return response;
    })));
  }
});
