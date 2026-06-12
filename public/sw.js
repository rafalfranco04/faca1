const CACHE_NAME = 'focapos-cache-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/registro.html',
  '/admin.html',
  '/caja.html',
  '/src/style.css',
  '/src/app.js',
  '/db-local.js',
  '/supabase-client.js',
  '/manifest.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  // Ignorar peticiones a Supabase u otros servicios externos
  if (e.request.url.includes('supabase.co') || e.request.url.includes('chrome-extension')) {
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        // Guardar copia actualizada en caché si es una respuesta válida
        if (res && res.status === 200 && res.type === 'basic') {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(e.request, resClone);
          });
        }
        return res;
      })
      .catch(async () => {
        const cachedRes = await caches.match(e.request);
        if (cachedRes) return cachedRes;
        
        // Si no está en caché y es navegación HTML, retornar index.html como fallback
        if (e.request.headers.get('accept') && e.request.headers.get('accept').includes('text/html')) {
          return caches.match('/index.html');
        }
        
        // Retornar una respuesta vacía o error amigable en lugar de fallar
        return new Response('Network error and no cache available', {
          status: 408,
          headers: { 'Content-Type': 'text/plain' }
        });
      })
  );
});
