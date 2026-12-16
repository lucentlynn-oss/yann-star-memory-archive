/* Only the application shell is cached. IndexedDB and backup files are untouched. */
const PREFIX = 'yan-star-shell-';
const VERSION = PREFIX + '0.1.2-review.5';
const SHELL = ['./', './index.html', './sw.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const urls = new Set(SHELL.map(path => new URL(path, self.registration.scope).href));
const home = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache =>
    cache.addAll(SHELL.map(path => new Request(new URL(path, self.registration.scope), {
      cache: 'reload', redirect: 'error'
    })))
  ));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== VERSION).map(key => caches.delete(key)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const key = new URL(request.url);
  if(key.searchParams.has('yan-check') && request.cache==='no-store') return;
  key.search = '';
  key.hash = '';
  if (!urls.has(key.href)) return;
  // Always serve one installed shell version, including when packing the shell for backup.
  event.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(key.href);
    if (hit) return hit;
    if (request.mode === 'navigate') {
      const fallback = await cache.match(home);
      if (fallback) return fallback;
    }
    return fetch(request);
  }));
});
