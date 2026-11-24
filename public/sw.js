const CACHE_NAME = 'sathi-ai-shell-v4';
const OFFLINE_URL = '/offline.html';
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  '/manifest.webmanifest',
  '/sathi-logo.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.add(OFFLINE_URL).catch(() => undefined);
      await Promise.allSettled(
        PRECACHE_ASSETS.filter((asset) => asset !== OFFLINE_URL).map((asset) =>
          cache.add(asset)
        )
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

async function hasCachedAppBundle() {
  const cache = await caches.open(CACHE_NAME);
  const keys = await cache.keys();
  return keys.some((req) => {
    const pathname = new URL(req.url).pathname;
    return pathname.startsWith('/assets/') && pathname.endsWith('.js');
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never intercept cross-origin requests (Google AdSense, Google Sign-In, Google Fonts, external APIs)
  if (url.origin !== self.location.origin) return;

  // Never cache API, admin, or authentication routes
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/sathi-admin')) return;

  // Navigation requests: Network-first, fall back to cached SPA shell (only if JS bundle is cached) or offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, clone).catch(() => undefined);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedPage = await caches.match(request);
          const isStaticHtml = /\.(html)$/i.test(url.pathname) && url.pathname !== '/index.html';
          if (cachedPage && (isStaticHtml || (await hasCachedAppBundle()))) {
            return cachedPage;
          }
          if (!isStaticHtml && (await hasCachedAppBundle())) {
            const rootShell = await caches.match('/');
            if (rootShell) return rootShell;
          }
          const offlinePage = await caches.match(OFFLINE_URL);
          return offlinePage || Response.error();
        })
    );
    return;
  }

  // Immutable hashed Vite build assets: Cache-first with background network fill
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              const clone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, clone).catch(() => undefined);
              });
            }
            return networkResponse;
          })
          .catch(() => Response.error());
      })
    );
    return;
  }

  // Other same-origin static files (icons, manifest, static HTML): Network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, clone).catch(() => undefined);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        return cached || Response.error();
      })
  );
});
