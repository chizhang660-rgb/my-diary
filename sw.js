// Service Worker - 离线缓存
const CACHE_NAME = 'daily-journal-v1';

// 需要缓存的资源
const PRECACHE_URLS = [
  './daily-journal.html',
  './manifest.json',
  './icon-192.svg',
  './icon-512.svg'
];

// 安装：预缓存核心资源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// 激活：清理旧缓存
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// 请求拦截：缓存优先，网络回退
self.addEventListener('fetch', event => {
  // 跳过非 GET 请求
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      // 有缓存直接返回
      if (cached) return cached;

      // 无缓存则请求网络
      return fetch(event.request).then(response => {
        // 只缓存成功的响应
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, responseToCache);
        });

        return response;
      }).catch(() => {
        // 网络失败且无缓存时，返回离线页面
        // 对于 HTML 页面请求，返回缓存的主页
        if (event.request.headers.get('accept')?.includes('text/html')) {
          return caches.match('./daily-journal.html');
        }
        return new Response('离线模式 - 请连接网络后重试');
      });
    })
  );
});
