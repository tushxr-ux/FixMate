/* Minimal FixMate PWA Service Worker — enables standalone mobile app install */
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Pass-through network strategy keeps Vite HMR and live map APIs fresh
});
