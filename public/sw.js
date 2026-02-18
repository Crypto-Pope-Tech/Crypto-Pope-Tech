/**
 * Crypto Pope Service Worker
 * Implements multi-layer caching for PWA offline support.
 * 
 * Strategies:
 * - Cache-First: App shell (HTML, CSS, JS, icons, fonts)
 * - Stale-While-Revalidate: API data that updates occasionally
 * - Network-First: Real-time data with cache fallback
 */

const CACHE_VERSION = 'cryptopope-v2';
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const DATA_CACHE = `${CACHE_VERSION}-data`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

// App shell — cache-first
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/icon-192.png',
  '/icon-512.png',
  '/manifest.json',
];

// Patterns for routing strategies
const API_PATTERN = /\/rest\/v1\//;
const FUNCTIONS_PATTERN = /\/functions\/v1\//;
const IMAGE_PATTERN = /\.(png|jpg|jpeg|webp|svg|gif|ico)(\?.*)?$/i;
const FONT_PATTERN = /\.(woff2?|ttf|otf)(\?.*)?$/i;
const STATIC_PATTERN = /\.(js|css)(\?.*)?$/i;

// ─── Install ───
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

// ─── Activate — clean old caches ───
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== APP_SHELL_CACHE && k !== DATA_CACHE && k !== IMAGE_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// ─── Fetch — multi-strategy routing ───
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET
  if (request.method !== 'GET') return;

  // Skip chrome-extension and other non-http(s) schemes
  if (!url.protocol.startsWith('http')) return;

  // Strategy 1: Network-First for API/realtime data
  if (API_PATTERN.test(url.pathname) || FUNCTIONS_PATTERN.test(url.pathname)) {
    event.respondWith(networkFirst(request, DATA_CACHE, 5000));
    return;
  }

  // Strategy 2: Cache-First for images
  if (IMAGE_PATTERN.test(url.pathname)) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE));
    return;
  }

  // Strategy 3: Stale-While-Revalidate for fonts and static assets
  if (FONT_PATTERN.test(url.pathname) || STATIC_PATTERN.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, APP_SHELL_CACHE));
    return;
  }

  // Strategy 4: Cache-First for navigation (app shell)
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('/index.html', { cacheName: APP_SHELL_CACHE })
        .then((cached) => cached || fetch(request))
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Default: stale-while-revalidate
  event.respondWith(staleWhileRevalidate(request, APP_SHELL_CACHE));
});

// ─── Caching strategies ───

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('', { status: 408, statusText: 'Offline' });
  }
}

async function networkFirst(request, cacheName, timeout = 5000) {
  const cache = await caches.open(cacheName);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    const response = await fetch(request, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response(JSON.stringify({ error: 'offline', cached: false }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);

  return cached || fetchPromise;
}

// ─── Background sync for queued transactions ───
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-transactions') {
    event.waitUntil(syncQueuedTransactions());
  }
});

async function syncQueuedTransactions() {
  // Future: read from IndexedDB queue and replay to API
  console.log('[SW] Background sync triggered for transactions');
}

// ─── Push notifications ───
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  const title = data.title || 'Crypto Pope';
  const options = {
    body: data.body || 'You have a new notification',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: data.url || '/',
    vibrate: [100, 50, 100],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data || '/')
  );
});

// ─── Update notification ───
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
