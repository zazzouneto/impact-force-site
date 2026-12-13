/* VitaPulse — funciona sem internet. As páginas e scripts vêm da rede quando há conexão
   (atualizações imediatas) e da cópia guardada quando não há. */
const CACHE = 'vitapulse-v8';
const SHELL = ['./', 'index.html', 'aluno.html', 'personal.html', 'css/app.css', 'js/data.js', 'js/figuras.js', 'js/exercicios.js', 'js/programas.js', 'js/nutricao.js', 'js/cloud.js', 'js/common.js', 'js/aluno.js', 'js/personal.js',
  'assets/kango.png', 'assets/aluno.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const meu = u.origin === location.origin && u.pathname.startsWith(new URL('./', self.registration.scope).pathname);
  const lib = /^https:\/\/(www\.gstatic\.com\/firebasejs|cdn\.jsdelivr\.net\/npm\/qrcode-generator)\//.test(r.url);
  if (meu) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || (r.mode === 'navigate' ? caches.match('index.html') : undefined))));
  } else if (lib) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; })));
  }
});
