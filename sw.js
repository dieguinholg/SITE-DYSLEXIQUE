/* Service worker : site utilisable hors ligne. Changer V à chaque mise à jour. */
const V="artprompt-v13",F=["./","index.html","style.css","script.js","i18n.js","i18n-data.js","manifest.webmanifest","icon-192.png","icon-512.png","fonts/OpenDyslexic-Regular.woff2","fonts/OpenDyslexic-Bold.woff2"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request).then(r=>{
  const n=fetch(e.request).then(x=>{if(x.ok)c.put(e.request,x.clone());return x}).catch(()=>r);return r||n})))});
