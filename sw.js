// Pump: funciona sin cobertura. El código se actualiza solo (red primero); las fotos se guardan en el móvil.
const V='pump-v1', SHELL=['./','index.html','app.js','store.js','config.js','exercises.json','manifest.json','icon-192.png'];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).catch(()=>{})); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET' || u.origin!==location.origin) return;   // los datos (Google) nunca se cachean aquí
  if(u.pathname.includes('/img/')){
    e.respondWith(caches.open(V).then(async c=>{ const hit=await c.match(e.request); if(hit) return hit; const r=await fetch(e.request); if(r.ok) c.put(e.request,r.clone()); return r; }));
    return;
  }
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok){ const cp=r.clone(); caches.open(V).then(c=>c.put(e.request,cp)); } return r; }).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
