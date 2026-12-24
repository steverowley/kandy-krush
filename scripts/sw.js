/* global self, caches, fetch, URL, Request */
/* Keeps the Home Screen version playable offline. The build fills in the
   list of files (vite.config.ts), so every release makes a new worker. */
const FILES = __FILES__;
const CACHE = "dungeon";
const here = (f) => new URL(f, self.registration.scope).href;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      // Built files carry a hash in their name: only fetch the new ones.
      const wanted = [];
      for (const f of FILES)
        if (!f.startsWith("assets/") || !(await c.match(here(f))))
          wanted.push(new Request(here(f), { cache: "reload" }));
      await c.addAll(wanted);
      await self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      const keep = new Set(FILES.map(here));
      for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r);
      await self.clients.claim();
    }),
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(here("./"))) return;
  if (request.mode === "navigate") {
    // The newest release when online, the saved one when not.
    e.respondWith(
      fetch(request).catch(() => caches.match(here("index.html"))),
    );
    return;
  }
  e.respondWith(
    caches
      .match(request, { ignoreVary: true })
      .then((hit) => hit ?? fetch(request)),
  );
});
