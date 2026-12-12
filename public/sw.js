const CACHE = 'yonca-v1'
self.addEventListener('install', (e) => e.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (
    e.request.method !== 'GET' ||
    u.origin !== location.origin ||
    !/^\/(art\/|icon|nunito)/.test(u.pathname)
  )
    return
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(e.request)
      const fresh = fetch(e.request).then((r) => {
        if (r.ok && !r.redirected && /^(image|font)/.test(r.headers.get('content-type') || ''))
          cache.put(e.request, r.clone())
        return r
      })
      if (hit) {
        fresh.catch(() => {})
        return hit
      }
      return fresh
    }),
  )
})
