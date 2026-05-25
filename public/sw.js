const CACHE_NAME = "project-z-cache-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html"
];

// Install Event - Pre-cache the main application shells
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[Service Worker] Pre-caching core application shell");
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event - Clean up any outdated caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("[Service Worker] Deleting obsolete cache:", key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Handle asset requests with Stale-While-Revalidate strategy
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Skip API queries — they are resolved in React using offline localStorage memory
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Handle local dev files and static production build assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch fresh copy in the background to keep the cache updated
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, networkResponse);
              });
            }
          })
          .catch(() => {
            // Ignore error - we are offline, cachedResponse is sufficient
          });

        return cachedResponse;
      }

      // If not cached, fetch from network and save to cache
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== "basic") {
          return networkResponse;
        }

        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Fallback to offline index.html if network is unreachable
        if (event.request.mode === "navigate") {
          return caches.match("/");
        }
      });
    })
  );
});
