/* 拾光AI：离线缓存。页面走网络优先，静态资源走缓存优先并在后台更新。 */
const CACHE = 'shiguang-ai-v231';
const ASSETS = [
  './', './index.html', './history.html', './assistant.html', './review.html',
  './files.html', './settings.html', './insights.html', './annual.html',
  './styles.css?v=26', './mock.js?v=26', './api.js?v=21', './components.js?v=31',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './assets/shiguang-mark.svg', './assets/memory-constellation.jpg', './assets/library-empty.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(hit => {
      const network = fetch(request)
        .then(response => {
          if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
          return response;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});

// 供设置页查询当前缓存版本，用于检查更新。
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'GET_VERSION' && event.ports[0]) event.ports[0].postMessage(CACHE);
});
