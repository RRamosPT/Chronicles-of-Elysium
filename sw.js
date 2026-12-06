const CACHE_NAME = 'elysium-v198';   // subido a cada deploy: forca o despejo das caches antigas
const CORE_ASSETS = [
  './',
  './manifest.json',
  './favicon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// v073g: o jogo (HTML/manifest/ícones) fica sempre atualizado — verifica a REDE primeiro,
// só usa a cache se estiveres offline. Antes era cache-first para tudo, o que fazia com
// que um deploy novo nunca aparecesse (a página ficava presa na versão da primeira visita).
// Só o áudio (pesado, quase nunca muda) continua cache-first, para tocar instantaneamente.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const isAudio = e.request.url.indexOf('/audio/') !== -1;

  if (isAudio) {
    e.respondWith(
      caches.match(e.request).then((cached) => {
        if (cached) return cached;
        return fetch(e.request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
