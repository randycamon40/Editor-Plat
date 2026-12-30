// ==========================================================================
// Service Worker — Plat Nomor App
// [STRIPPED 74 bytes]
// Aturan update:
//   • Bump CACHE_VERSION setiap kali update: FE.ttf, icon-*.png,
//     manifest.webmanifest, atau library CDN (xlsx, jszip, localforage).
//   • File HTML (index.html) TIDAK perlu
//     bump — pakai strategi network-first, jadi update langsung kelihatan.
//   • firebase.json TIDAK boleh di-cache — selalu network-only.
// ==========================================================================

const CACHE_VERSION = 'plat-app-v23';

// Aset same-origin yang di-pre-cache saat install
const PRECACHE = [
  './',
  './index.html',
  './css/style.css',
  './css/persona-5.css',
  './css/naruto.css',
  './css/uchiha.css',
  './css/tema-umum.css',
  './css/tema-bg.css',
  './js/tema-bg.js',
  './css/chibi-atur.css',
  './js/tema-logo.js',
  './manifest.webmanifest',
  './assets/font/FE.ttf',
  './assets/icon/icon-192.png',
  './assets/icon/icon-512.png',
  './js/vendor/xlsx.full.min.js',
  './js/vendor/jszip.min.js',
  './js/vendor/localforage.min.js'
];

// ===== Install: pre-cache + langsung aktif =====
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

// ===== Activate: hapus cache versi lama + ambil alih tab =====
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ===== Fetch: strategi per jenis request =====
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 0) Config Firebase + API Firebase → network-only, jangan pernah di-cache
  if ((url.origin === self.location.origin && url.pathname.endsWith('/firebase.json')) ||
      url.hostname === 'firestore.googleapis.com' ||
      url.hostname === 'identitytoolkit.googleapis.com' ||
      url.hostname === 'securetoken.googleapis.com' ||
      url.hostname === 'firebaseinstallations.googleapis.com' ||
      url.hostname.endsWith('.firebaseio.com')) {
    e.respondWith(fetch(req));
    return;
  }

  // 1) HTML / navigasi → network-first, fallback cache
  //    (update HTML langsung kelihatan; offline tetap bisa buka)
  if (req.mode === 'navigate' ||
      (url.origin === self.location.origin && url.pathname.endsWith('.html'))) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_VERSION)
            .then((c) => c.put(req, clone))
            .catch(() => {});
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || caches.match('./index.html'))
        )
    );
    return;
  }

  // 1b) JS/CSS aplikasi sendiri → network-first, fallback cache
  //     (update langsung kepakai; offline tetap bisa buka)
  if (url.origin === self.location.origin &&
      /\.(js|css)$/.test(url.pathname) &&
      !url.pathname.includes('/js/vendor/')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_VERSION)
            .then((c) => c.put(req, clone))
            .catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // 2) Semua aset lain (font, icon, JS, CSS, CDN, Google Fonts)
  //    → cache-first, fallback network, lalu runtime-cache
  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        // Cache response valid (200) + opaque (CDN no-cors)
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const clone = res.clone();
          caches.open(CACHE_VERSION)
            .then((c) => c.put(req, clone))
            .catch(() => {});
        }
        return res;
      });
    })
  );
});
