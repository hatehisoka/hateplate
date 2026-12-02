// Кешує оболонку застосунку, щоб він відкривався миттєво і без мережі.
// Запити до /api/ завжди йдуть у мережу.
const CACHE = 'hateplate-v3';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'plate.js', 'fonts/spectral-cyrillic-500-normal.woff2', 'fonts/spectral-cyrillic-600-normal.woff2', 'fonts/spectral-cyrillic-400-italic.woff2', 'fonts/spectral-latin-500-normal.woff2', 'fonts/spectral-latin-600-normal.woff2', 'fonts/spectral-latin-400-italic.woff2', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // Спершу мережа (щоб оновлення приходили одразу), без мережі — кеш
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
