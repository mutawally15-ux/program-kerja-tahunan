/* Service worker: hanya menyimpan aset tampilan. Data dari server TIDAK pernah disimpan di sini.
   Setiap kali tampilan diperbarui, naikkan VERSI (dan ?v= di index.html). */
const VERSI = '1.0.0', NAMA = 'pkt-' + VERSI, V = '?v=' + VERSI;
const ASET = ['./', 'css/style.css' + V, 'js/ikon.js' + V, 'js/aturan.js' + V, 'js/inti.js' + V, 'js/ui.js' + V, 'js/halaman.js' + V, 'js/kelola.js' + V, 'js/app.js' + V, 'font/plus-jakarta-sans-latin.woff2', 'font/plus-jakarta-sans-latin-ext.woff2', 'ikon/ikon-192.png', 'manifest.webmanifest'];

self.addEventListener('install', e => e.waitUntil(caches.open(NAMA).then(c => c.addAll(ASET)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pkt-') && n !== NAMA).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // halaman & alamat server: ambil yang terbaru, pakai simpanan bila tidak ada jaringan
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/js/config.js')) {
    const kunci = e.request.mode === 'navigate' ? './' : e.request;
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(NAMA).then(c => c.put(kunci, s)); } return r; }).catch(() => caches.match(kunci)));
    return;
  }
  e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(NAMA).then(c => c.put(e.request, s)); } return r; })));
});
