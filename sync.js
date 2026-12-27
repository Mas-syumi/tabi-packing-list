// Googleドライブとの同期。サーバーを持たないので、ログインの有効時間は約1時間。
// 切れているあいだの変更は端末に残り、次に同期したときに合流する。
import { recs, accept } from './store.js';
import { mergeRecs } from './logic.js';
const FILE = 'tabi-packing-list.json', KEY = 'tabi-packing-', AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const ls = { get: k => localStorage.getItem(KEY + k), set: (k, v) => localStorage.setItem(KEY + k, v), del: k => localStorage.removeItem(KEY + k) };
export const configured = () => !!window.GOOGLE_CLIENT_ID;
export const linked = () => ls.get('linked') === '1';
export const dirty = () => ls.get('dirty') === '1';
export const markDirty = () => ls.set('dirty', '1');
export const lastSync = () => Number(ls.get('last')) || 0;
const token = () => (Number(ls.get('exp')) > Date.now() + 60e3 ? ls.get('token') : null);
export const ready = () => !!token() && navigator.onLine;
export function login() {
  const state = crypto.randomUUID(); ls.set('state', state); ls.set('back', location.hash);
  location.href = AUTH + '?' + new URLSearchParams({ client_id: window.GOOGLE_CLIENT_ID, redirect_uri: location.origin + location.pathname.replace(/index\.html$/, ''), response_type: 'token', scope: 'https://www.googleapis.com/auth/drive.file', state });
}
// Googleの画面から戻ってきたときの受け取り。戻り値: null=無関係 / 'ok' / エラーの札
export function receive() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('access_token') && !p.has('error')) return null;
  const good = p.get('state') && p.get('state') === ls.get('state');
  history.replaceState(null, '', location.pathname + (ls.get('back') || '')); ls.del('state'); ls.del('back');
  if (!good) return 'state';
  if (p.has('error')) return p.get('error');
  ls.set('token', p.get('access_token')); ls.set('exp', Date.now() + Number(p.get('expires_in') || 0) * 1000); ls.set('linked', '1');
  return 'ok';
}
export function unlink() { ['token', 'exp', 'linked', 'last'].forEach(ls.del); }
async function api(url, opt = {}) {
  const r = await fetch('https://www.googleapis.com/' + url, { ...opt, cache: 'no-store', headers: { ...opt.headers, Authorization: 'Bearer ' + token() } });
  if (r.status === 401) { ls.del('token'); ls.del('exp'); }
  if (!r.ok) throw new Error('Googleドライブの応答 ' + r.status);
  return r;
}
export const dump = () => JSON.stringify({ app: 'tabi-packing-list', v: 1, savedAt: new Date().toISOString(), recs: [...recs.values()] });
export function parseDump(text) { const d = JSON.parse(text); if (d?.app !== 'tabi-packing-list' || !Array.isArray(d.recs)) throw new Error('このアプリのデータではありません'); return d.recs; }
export function absorb(list) { const m = mergeRecs(recs, list); if (m.take.length) accept(m.take); return m; }
let running = null;
export const sync = () => (running ||= run().finally(() => { running = null; }));
async function run() {
  if (!ready()) return { ok: false };
  const q = new URLSearchParams({ q: `name='${FILE}' and trashed=false`, orderBy: 'createdTime', fields: 'files(id)' });
  const files = (await (await api('drive/v3/files?' + q)).json()).files || [];
  let remote = [];
  // 2台で同時に初回同期するとファイルが2つできうるので、全部読んで合流し、いちばん古いものに書く
  for (const f of files) {
    const text = await (await api(`drive/v3/files/${f.id}?alt=media`)).text();
    if (text.trim()) remote = remote.concat(parseDump(text)); // 作った直後に通信が切れると、空のファイルが残る
  }
  const { take, ahead } = absorb(remote), wrote = ahead || !files.length;
  if (wrote) {
    ls.set('dirty', '0'); // 送信中に編集されたら、また '1' になる
    try {
      let id = files[0]?.id;
      const headers = { 'Content-Type': 'application/json' };
      if (!id) id = (await (await api('drive/v3/files?fields=id', { method: 'POST', headers, body: JSON.stringify({ name: FILE, mimeType: 'application/json' }) })).json()).id;
      await api(`upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers, body: dump() });
    } catch (e) { markDirty(); throw e; }
  } else ls.set('dirty', '0');
  ls.set('last', Date.now());
  return { ok: true, changed: take.length, wrote };
}
