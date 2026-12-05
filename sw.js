/* DueDue service worker — network-first.
   Always fetches the newest files from the network; the cache is only a
   fallback for offline, so committed updates show up on the next load.
   index.html loads style.css/app.js with a ?v= version query (cache
   busting), so cache lookups ignore the query string: after a version
   bump the new URL still finds the freshly cached file. */

const CACHE_NAME = "duedue-v28";
const APP_SHELL = [
  "index.html",
  "style.css?v=28.1",
  "app.js?v=28.1",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-192.png",
  "icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

// cache.match ignoring the ?v= query so any version of a file can serve
// as the offline fallback
function matchIgnoringQuery(req) {
  return caches.open(CACHE_NAME).then((cache) =>
    cache.match(req, { ignoreSearch: true })
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Only same-origin files get network-first + offline fallback.
  // Cross-origin requests (Google Fonts, API calls) go straight through.
  if (new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return response;
      })
      .catch(() =>
        req.mode === "navigate"
          ? matchIgnoringQuery(new Request("index.html"))
          : matchIgnoringQuery(req)
              .then((cached) => cached || Response.error())
      )
  );
});
