// Always ask the website for the newest version first; the saved copy is only for when there is no internet.
const C='21-sips',FILES=['./','style.css','sprites.js','rules.js','ui.js','net.js','peerjs.min.js','fonts/nunito.woff2','fonts/lilita.woff2','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request.url.split('#')[0],k)))}return r}).catch(()=>caches.match(e.request.url.split('#')[0],{ignoreSearch:true}).then(r=>r||Response.error())));
});
