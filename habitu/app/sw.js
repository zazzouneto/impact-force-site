/* Habitu — funciona sem internet. A página vem sempre da rede quando há ligação (atualizações imediatas). */
const CACHE='habitu-v1';
const SHELL=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  const sameApp=u.origin===location.origin&&u.pathname.startsWith('/habitu/app/');
  const lib=/^https:\/\/(www\.gstatic\.com\/firebasejs|cdn\.jsdelivr\.net\/npm\/qrcode-generator|fonts\.(googleapis|gstatic)\.com)\//.test(r.url);
  if(sameApp&&(r.mode==='navigate'||u.pathname.endsWith('/'))){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put('./',c));return res}).catch(()=>caches.match('./')));
  }else if(sameApp||lib){
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res})));
  }
});
