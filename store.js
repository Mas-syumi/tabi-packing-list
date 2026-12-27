// 端末内の保存（IndexedDB）。記録は1件ずつ {id, k:種類, u:更新時刻, del?:1, ...}
export const recs = new Map();
let db;
const unsaved = new Map(); let failed = false; // まだ端末に書けていない記録
const req = r => new Promise((ok, ng) => { r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
async function connect() {
  const o = indexedDB.open('tabi-packing-list', 1);
  o.onupgradeneeded = () => { o.result.createObjectStore('recs', { keyPath: 'id' }); o.result.createObjectStore('kv'); };
  db = await req(o); db.onversionchange = () => db.close();
}
export async function openStore() {
  await connect(); await reload();
  navigator.storage?.persist?.().catch(() => {});
}
const readAll = () => req(db.transaction('recs').objectStore('recs').getAll());
export async function reload() {
  let l; try { l = await readAll(); } catch { await connect(); l = await readAll(); } // iPhoneは裏にいるあいだに接続を切ることがある
  flush();
  for (const r of l) { const l = recs.get(r.id); if (!l || r.u > l.u) recs.set(r.id, r); }
}
let onError = () => {}, onChange = () => {}, onSaved = () => {};
export const hooks = f => { onError = f.error; onChange = f.change; onSaved = f.saved || onSaved; };
function write(list) { list.forEach(r => unsaved.set(r.id, r)); flush(); }
const save = l => new Promise((ok, ng) => {
  const tx = db.transaction('recs', 'readwrite'), s = tx.objectStore('recs');
  tx.oncomplete = () => { l.forEach(r => { if (unsaved.get(r.id) === r) unsaved.delete(r.id); }); ok(); }; tx.onabort = () => ng(tx.error);
  // 端末にもっと新しい記録があるとき（別のタブで直したなど）は、上書きしない
  try { l.forEach(r => { s.get(r.id).onsuccess = e => { if (!(e.target.result?.u > r.u)) s.put(r); }; }); } catch (e) { tx.oncomplete = null; ng(e); tx.abort(); } // 途中で失敗したら、書けた分も含めて取り消す
});
// 書けなかったら、つなぎ直して1件ずつやり直す。それでも残ったものは持っておき、次に書くときや画面に戻ったときにまた試す
export async function flush() {
  const l = [...unsaved.values()]; if (!l.length) return;
  try { await save(l); } catch {
    try { await connect(); } catch { /* 下の1件ずつも失敗し、知らせが出る */ }
    for (const r of l) if (unsaved.get(r.id) === r) try { await save([r]); } catch { /* unsaved に残る */ }
    if (l.some(r => unsaved.get(r.id) === r)) { failed = true; onError(); return; }
  }
  if (failed && !unsaved.size) { failed = false; onSaved(); }
}
export const stuck = () => failed;
export const pending = () => unsaved.size > 0; // 書いている途中のものも含む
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
