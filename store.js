// 端末内の保存（IndexedDB）。記録は1件ずつ {id, k:種類, u:更新時刻, del?:1, ...}
export const recs = new Map();
let db;
const req = r => new Promise((ok, ng) => { r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
export async function openStore() {
  const o = indexedDB.open('tabi-packing-list', 1);
  o.onupgradeneeded = () => { o.result.createObjectStore('recs', { keyPath: 'id' }); o.result.createObjectStore('kv'); };
  db = await req(o);
  await reload();
  navigator.storage?.persist?.().catch(() => {});
}
export async function reload() {
  for (const r of await req(db.transaction('recs').objectStore('recs').getAll())) { const l = recs.get(r.id); if (!l || r.u > l.u) recs.set(r.id, r); }
}
let onError = () => {}, onChange = () => {};
export const hooks = f => { onError = f.error; onChange = f.change; };
function write(list) {
  const tx = db.transaction('recs', 'readwrite'), s = tx.objectStore('recs');
  list.forEach(r => s.put(r));
  tx.onabort = tx.onerror = () => onError(tx.error);
}
// 時計がずれた端末でも、手元の編集が必ず前の版より新しくなるようにする
const stamp = id => Math.max(Date.now(), (recs.get(id)?.u || 0) + 1);
export function put(...list) {
  const done = list.map(r => ({ ...r, u: stamp(r.id) }));
  done.forEach(r => recs.set(r.id, r)); write(done); onChange(); return done[0];
}
export function seed(list) { const l = list.map(r => ({ ...r, u: 1 })); l.forEach(r => recs.set(r.id, r)); write(l); onChange(); }
export function accept(list) { list.forEach(r => recs.set(r.id, r)); write(list); }
export const patch = (id, p) => put({ ...recs.get(id), ...p });
// 削除して、「元に戻す」用の関数を返す
export function remove(ids) {
  const old = ids.map(i => recs.get(i)).filter(r => r && !r.del);
  if (old.length) put(...old.map(r => ({ id: r.id, k: r.k, del: 1 })));
  return () => { if (old.length) put(...old); };
}
export const get = id => { const r = recs.get(id); return r && !r.del ? r : null; };
export const all = (k, f) => { const o = []; for (const r of recs.values()) if (r.k === k && !r.del && (!f || f(r))) o.push(r); return o.sort((a, b) => (a.o || 0) - (b.o || 0) || (a.id < b.id ? -1 : 1)); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const kvGet = k => req(db.transaction('kv').objectStore('kv').get(k));
export const kvSet = (k, v) => req(db.transaction('kv', 'readwrite').objectStore('kv').put(v, k));
