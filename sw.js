// BharLab Service Worker
var CACHE = 'bharlab-v1';

// Core assets to cache on install
var PRECACHE = [
  '/',
  '/index.html',
  '/dashboard.html',
  '/worker-dashboard.html',
  '/login.html',
  '/signup.html',
  '/worker-login.html',
  '/worker-register.html',
  '/faq.html',
  '/auth.js',
  '/offline.js',
  '/onboarding.js',
  '/style/style.css',
  '/style/policy.css',
  '/images/logo.png',
  '/manifest.json'
];

// ── Install: precache core assets ─────────────────────────────────────────
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

// ── Activate: clean old caches ────────────────────────────────────────────
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// ── Fetch: cache-first for assets, network-first for HTML ─────────────────
self.addEventListener('fetch', function (e) {
  var req = e.request;

  // Only handle GET, same-origin or CDN
  if (req.method !== 'GET') return;

  // Skip chrome-extension and non-http
  if (!req.url.startsWith('http')) return;

  var isHTML = req.headers.get('accept') && req.headers.get('accept').includes('text/html');

  if (isHTML) {
    // Network-first for HTML pages
    e.respondWith(
      fetch(req).then(function (res) {
        var clone = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, clone); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('/index.html');
        });
      })
    );
  } else {
    // Cache-first for static assets (CSS, JS, images)
    e.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var clone = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, clone); });
          }
          return res;
        }).catch(function () { return cached; });
      })
    );
  }
});
