'use strict';

const CACHE_NAME = 'mensagens-para-o-mundo-v177';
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
  if (url.origin !== self.location.origin || url.pathname.endsWith('.mp3')) return;

  if (request.mode === 'navigate') {
    const root = new URL('./',self.registration.scope);
    if (![root.pathname,root.pathname+'index.html'].includes(url.pathname)) return;
    // Abre na hora com a cópia guardada; a atualização vem pela rede em segundo plano.
    const versao=t=>((t||'').match(/\(PWA v\d+\)/)||[''])[0];
    const atualizar=(async()=>{
      const cache=await caches.open(CACHE_NAME);
      const antigo=await cache.match('./index.html');
      const res=await fetch(request,{cache:'no-cache'});
      if(!res.ok || res.redirected || !(res.headers.get('content-type')||'').includes('text/html')) return res;
      const novoTxt=await res.clone().text();
      const antigoTxt=antigo?await antigo.text():'';
      await cache.put('./index.html',res.clone()).catch(()=>{});
      if(antigo && versao(novoTxt)!==versao(antigoTxt)){
        const cl=await self.clients.matchAll({type:'window'});
        cl.forEach(c=>c.postMessage({type:'nova-versao'}));
      }
      return res;
    })();
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      const guardado=await cache.match('./index.html');
      if(guardado){ event.waitUntil(atualizar.catch(()=>{})); return guardado; }
      try { return await atualizar; } catch { return Response.error(); }
    })());
    return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>(await cache.match(request))||fetch(request)));
});
