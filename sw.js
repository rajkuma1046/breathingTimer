const CACHE_NAME = 'breathetimer-v6';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './faq.html',
  './about-us.html',
  './contact.html',
  './privacy-policy.html',
  './terms.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './favicon.png',
  './sitemap.xml',
  './robots.txt'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        const url = new URL(event.request.url);
        if (!url.pathname.endsWith('.html') && !url.pathname.endsWith('/')) {
          return caches.match(url.pathname + '.html');
        }
        return caches.match('./index.html');
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});
