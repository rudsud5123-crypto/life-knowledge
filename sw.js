/* 인생 지식 도감 — offline cache (network-first, cache fallback) */
const CACHE = "life-knowledge-v4.1";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./terms.js",
  "./culture.js",
  "./data-part1.js",
  "./data-part2.js",
  "./data-part3.js",
  "./data-part4.js",
  "./data-part5.js",
  "./data-part6.js",
  "./data-part7.js",
  "./data-part8.js",
  "./data-part9.js",
  "./data-terms.js",
  "./data-people.js",
  "./data-arts.js",
  "./data-idioms.js",
  "./data-curriculum.js",
  "./data-v4-a.js",
  "./data-v4-b.js",
  "./v4.js",
  "./manifest.json",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network first (always fresh when online); fall back to cache when offline.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => {
          if (hit) return hit;
          if (req.mode === "navigate") return caches.match("./index.html");
          return Response.error();
        })
      )
  );
});
