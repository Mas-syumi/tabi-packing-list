// 圏外でも開けるように、アプリ本体を端末に置く。中身を変えて公開するときは V を上げる
const P = 'tabi-packing-list-', V = P + 'v27';
const F = ['./', 'style.css', 'config.js', 'app.js', 'store.js', 'sync.js', 'net.js', 'logic.js', 'pack.js', 'seeds.js', 'manifest.json', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// 同じドメインにある他の自作アプリの保存には触らない
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(P) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// 部品の版がずれないよう、保存済みの一式を使う。新しい版は sw.js の更新で一式まとめて入れ替わる
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
