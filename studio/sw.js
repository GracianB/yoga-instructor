const CACHE='yoga-studio-v5-lucario-2';
const ASSETS=['./','./index.html','./styles.css','./app.js','./lotus-v3.js','./lotus-v4.js','./v5/flow-review.css','./v5/atlas-ui.mjs','./v5/domain/sequence-analysis.mjs','./v5/domain/class-builder.mjs','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET')return;event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));return response}).catch(()=>caches.match('./index.html'))))});
