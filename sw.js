// GESASSISTIDA - Service Worker - PWA - Fase 1
const CACHE_NAME = 'gesassistida-v5';
const ARQUIVOS = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/pws.js',
  './manifest.json',
  './gesassistida-512x512.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){ return cache.addAll(ARQUIVOS); }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE_NAME; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function(res){
      const copia = res.clone();
      if(res.status === 200 && e.request.url.startsWith(self.location.origin)){
        caches.open(CACHE_NAME).then(function(cache){ cache.put(e.request, copia); });
      }
      return res;
    }).catch(function(){
      return caches.match(e.request).then(function(cached){ return cached || caches.match('./index.html'); });
    })
  );
});
