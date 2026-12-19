const CACHE_NAME = 'butuni-pwa-v4';
const PUBLIC_PAGES = ['/customer/login', '/customer/register', '/customer/tos',
  '/customer/privacy', '/customer/about', '/customer/contact'];
const ASSETS = ['/css/style.css', '/css/butuni.css', '/img/logo.png',
  '/img/pwa-icon.svg', '/img/keraton-buton.webp', '/manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // A signed-in request to /customer/login redirects to a private dashboard.
    // Populate the offline copy without cookies and never cache private pages.
    await Promise.allSettled([...ASSETS, ...PUBLIC_PAGES].map(async path => {
      const response = await fetch(path, {credentials:'omit', redirect:'error'});
      if (response.ok) await cache.put(path, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('butuni-pwa-') && k !== CACHE_NAME)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const navigation = request.mode === 'navigate' && url.pathname.startsWith('/customer/');
  if (!navigation && !ASSETS.includes(url.pathname)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(CACHE_NAME);
    const fallback = navigation && !PUBLIC_PAGES.includes(url.pathname) ? '/customer/login' : url.pathname;
    return (await cache.match(fallback)) || new Response('Tidak ada koneksi internet.', {status:503});
  }));
});
