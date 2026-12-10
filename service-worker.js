const CACHE_NAME = "projex-shell-v1";
const APP_PREFIX = "/PROJEX/";
const APP_SHELL = [
  "/PROJEX/",
  "/PROJEX/index.html",
  "/PROJEX/manifest.webmanifest",
  "/PROJEX/icons/icon-192.png",
  "/PROJEX/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("projex-shell-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Cache only same-origin static app files. Never cache Supabase/API/auth requests.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(APP_PREFIX) ||
    url.pathname.includes("/auth/") ||
    url.pathname.includes("/rest/") ||
    url.pathname.includes("/storage/") ||
    url.pathname.includes("/functions/")
  ) return;

  event.respondWith(
    fetch(request).then((response) => {
      if (response && response.ok && response.type === "basic") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") {
        return caches.match("/PROJEX/index.html");
      }
      return new Response("أنت غير متصل بالإنترنت.", {
        status: 503,
        headers: {"Content-Type": "text/plain; charset=utf-8"}
      });
    })
  );
});
