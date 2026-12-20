'use strict';

const CACHE_NAME = 'mensagens-para-o-mundo-v159';
const APP_SHELL = [
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('mensagens-para-o-mundo-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const root = new URL('./',self.registration.scope);
    if (![root.pathname,root.pathname+'index.html'].includes(url.pathname)) return;
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      try {
        const res=await fetch(request);
        if(res.ok && !res.redirected && (res.headers.get('content-type')||'').includes('text/html')){
          await cache.put('./index.html',res.clone()).catch(()=>{});
        }
        if(res.ok) return res;
        return (await cache.match('./index.html')) || res;
      } catch {
        return (await cache.match('./index.html')) || Response.error();
      }
    })());
    return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>(await cache.match(request))||fetch(request)));
});
