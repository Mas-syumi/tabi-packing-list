// 圏外でも開けるように、アプリ本体を端末に置く。中身を変えて公開するときは V を上げる
const P = 'tabi-packing-list-', V = P + 'v68';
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
// 設定画面からの問い合わせ：一式がそろっているか。欠けていたら、その場で取り直す
const full = c => Promise.all(F.map(u => c.match(u))).then(l => l.every(Boolean));
self.addEventListener('message', e => {
  const p = e.ports[0]; if (e.data !== 'ready' || !p) return;
  e.waitUntil(caches.open(V).then(async c => (await full(c)) || (await c.addAll(F.map(u => new Request(u, { cache: 'reload' }))), full(c))).catch(() => false).then(ok => p.postMessage({ v: V.slice(P.length), ok })));
});
