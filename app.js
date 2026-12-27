import * as S from './store.js';
import * as Y from './sync.js';
import * as N from './net.js';
import { SEED_BAGS, OLD_BAG_NAMES, dropRecords, defaults } from './seeds.js';
import * as K from './pack.js';
import { tripDays, diffDays, todayIso, addDays, calcQty, itemQty, withQty, ruleText, distanceKm, parseItems, readLink, linkChanges } from './logic.js';

/* ---------- 小道具 ---------- */
const $ = s => document.querySelector(s);
function h(tag, at, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(3).filter(x => x != null && x !== false));
  return e;
}
const W = '日月火水木金土', wd = iso => W[new Date(iso + 'T00:00:00Z').getUTCDay()];
const md = iso => `${+iso.slice(5, 7)}/${+iso.slice(8)}`, mdw = iso => `${md(iso)}(${wd(iso)})`;
const stay = t => { const n = tripDays(t) - 1; return n ? `${n + 1}日（${n}泊）` : '日帰り'; };
const GROUPS = ['宿泊施設', '移動', '活動/アイテム', 'その他'];
// 洗濯する前提で4日分、を初期設定にする（設定で「しない」にすると wash: 0 が入る）
const settings = () => ({ wash: 4, ...S.get('settings') });
const setSettings = p => S.put({ ...settings(), id: 'settings', k: 'set', ...p });
let toastT;
function toast(msg, undo) {
  const t = $('#toast'); clearTimeout(toastT);
  t.replaceChildren(h('span', null, msg), undo ? h('button', { onclick: () => { undo(); t.className = ''; render(); } }, '元に戻す') : '');
  t.className = 'show'; (document.querySelector('dialog[open]') || document.body).append(t);
  toastT = setTimeout(() => { t.className = ''; }, undo ? 6000 : 3200);
}
function sheet(title, build) {
  const d = h('dialog', { 'aria-label': title });
  const close = () => d.close();
  d.append(h('div', { class: 'sh-head' }, h('h2', { tabindex: '-1', autofocus: true }, title), h('button', { class: 'x', 'aria-label': '閉じる', onclick: close }, '✕')), h('div', { class: 'sh-body' }, build(close)));
  d.addEventListener('close', () => { document.body.append($('#toast')); d.remove(); render(); });
  d.addEventListener('click', e => { if (e.target === d) close(); });
  document.body.append(d); d.showModal(); return d;
}
const ask = (msg, yes, fn) => sheet('確認', c => [h('p', null, msg), h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: c }, 'やめる'), h('button', { class: 'btn danger', onclick: () => { fn(); c(); } }, yes))]);
const field = (label, ...x) => h('label', { class: 'field' }, h('span', null, label), ...x);
function seg(opts, val, on) {
  const w = h('div', { class: 'seg' });
  for (const [v, t] of opts) w.append(h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: e => { [...w.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); on(v); } }, t));
  return w;
}
function stepper(val, min, on, label) {
  const o = h('output', null, val), set = d => { val = Math.min(99, Math.max(min, val + d)); o.textContent = val; on(val); };
  return h('span', { class: 'step', role: 'group', 'aria-label': label }, h('button', { type: 'button', 'aria-label': label + 'を減らす', onclick: () => set(-1) }, '−'), o, h('button', { type: 'button', 'aria-label': label + 'を増やす', onclick: () => set(1) }, '＋'));
}

/* 並べ替え：3本線をつまむか、行を長押し（マウスならそのまま上下にドラッグ）して運ぶ。キーボードは3本線で↑↓ */
let dragging = false;
function reorder(list, from, to) {
  if (from === to) return;
  const a = [...list], [m] = a.splice(from, 1); a.splice(to, 0, m);
  const p = a[to - 1]?.o ?? (a[to + 1]?.o ?? 0) - 2, n = a[to + 1]?.o ?? p + 2, o = (p + n) / 2;
  if (o > p && o < n) S.patch(m.id, { o }); else S.put(...a.map((r, i) => ({ ...r, o: i + 1 })));
}
// 見えている行 i を指に合わせて動かし、離したら drop(行き先) を呼ぶ
function carry(el, i, y, drop, snap) {
  const box0 = el.parentNode; if (snap) box0.classList.add('packing');
  const rows = [...el.parentNode.children].filter(x => x.dataset.sort != null), me = rows[i], y0 = scrollY;
  const box = rows.map(r => { const b = r.getBoundingClientRect(); return { top: b.top + y0, h: b.height }; });
  const start = snap ? box[i].top + box[i].h / 2 : y + y0, low = innerHeight - ($('.dock') ? 130 : 70); let cy = y, to = i;
  dragging = true; me.classList.add('drag'); el.parentNode.classList.add('sorting');
  const tick = () => {
    if (!dragging) return;
    if (cy < 130) scrollBy(0, -9); else if (cy > low) scrollBy(0, 9);
    const dy = cy + scrollY - start, mid = box[i].top + box[i].h / 2 + dy;
    to = box.filter((b, k) => k !== i && b.top + b.h / 2 < mid + (k > i ? box[i].h / 2 : -box[i].h / 2)).length;
    rows.forEach((r, k) => { r.style.transform = k === i ? `translateY(${dy}px) scale(1.02)` : k > i && k <= to ? `translateY(${-box[i].h}px)` : k < i && k >= to ? `translateY(${box[i].h}px)` : ''; });
    requestAnimationFrame(tick);
  };
  const mv = v => { cy = v.clientY; };
  const end = v => {
    dragging = false; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    // 離した直後の click で、項目の編集が開かないようにする
    const eat = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60);
    box0.classList.remove('packing', 'sorting'); me.classList.remove('drag'); rows.forEach(r => { r.style.transform = ''; });
    if (v.type === 'pointerup') drop(to); render(); snap?.();
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); tick();
}
const icGrip = () => { const s = document.createElement('span'); s.className = 'fold'; s.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'; return s; };
// shown = 今見えている並び、full = かくれている項目も含む並び。snap があればカテゴリごと運ぶ
const moveIn = (shown, full, i) => to => reorder(full, full.indexOf(shown[i]), full.indexOf(shown[to]));
function grip(row, shown, i, full = shown, snap) {
  const key = to => { if (to >= 0 && to < shown.length) { moveIn(shown, full, i)(to); render(); document.querySelector(`[data-grip="${shown[i].id}"]`)?.focus(); } };
  return h('button', { class: 'grip', 'data-grip': shown[i].id, title: 'つまんで上下に動かす', 'aria-label': `${shown[i].name}を並べ替え（上下キーでも動く）`,
    onkeydown: e => { if (e.key === 'ArrowUp') { e.preventDefault(); key(i - 1); } if (e.key === 'ArrowDown') { e.preventDefault(); key(i + 1); } },
    onpointerdown: e => { if (e.button || !e.isPrimary || dragging) return; e.preventDefault(); carry(row(), i, e.clientY, moveIn(shown, full, i), snap); } }, icGrip());
}
// 行のどこでも運べるようにする。指は長押し、マウスは上下に動かしたらすぐ
function hold(el, shown, i, full = shown, row = () => el, snap) {
  let timer, x, y;
  const off = () => { clearTimeout(timer); removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
  const go = () => { off(); if (el.isConnected && !dragging) carry(row(), i, y, moveIn(shown, full, i), snap); };
  const mv = e => { const ax = Math.abs(e.clientX - x), ay = Math.abs(e.clientY - y); if (Math.hypot(ax, ay) > 8) e.pointerType === 'mouse' && ay > ax ? go() : off(); };
  el.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary || dragging || view.q != null || e.target.closest('.qty,.grip,.swd')) return;
    x = e.clientX; y = e.clientY; off(); timer = setTimeout(go, 350);
    addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off);
  });
  el.addEventListener('touchmove', e => { if (dragging && e.cancelable) e.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', e => e.preventDefault());
  return el;
}
/* 左へスワイプで削除。少しなら「削除」が出て、大きく払うとそのまま消える */
let swiping = false, lateDraw = false, openRow = null;
function swipe(el, del) {
  let x, y, dx, on, base, pid;
  const set = (v, anim) => { el.style.transition = anim ? 'transform .18s' : ''; el.style.transform = v ? `translateX(${v}px)` : ''; };
  el.shut = () => { set(0, true); if (openRow === el) openRow = null; };
  el.append(h('button', { class: 'swd', tabindex: '-1', 'aria-hidden': 'true', onclick: del }, '削除')); el.classList.add('sw');
  const off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
  const mv = e => {
    if (e.pointerId !== pid) return;
    const ax = e.clientX - x, ay = e.clientY - y;
    if (!on) {
      if (dragging || (Math.abs(ay) > 10 && Math.abs(ay) >= Math.abs(ax)) || (ax > 10 && !base)) return off();
      if (Math.abs(ax) < 10) return;
      on = swiping = true;
    }
    dx = Math.min(0, base + ax); set(dx);
  };
  const end = e => {
    if (e.pointerId !== pid) return; off();
    if (!on && !base) return;
    const eat = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60);
    swiping = false; const late = lateDraw; lateDraw = false;
    if (on && e.type === 'pointerup' && dx < -el.offsetWidth * .55) { openRow = null; return del(); }
    if (on && e.type === 'pointerup' && dx < -44) { set(-88, true); openRow = el; } else el.shut();
    if (late) render();
  };
  el.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary || dragging || e.target.closest('.grip,.swd')) return;
    x = e.clientX; y = e.clientY; dx = 0; on = false; pid = e.pointerId; base = openRow === el ? -88 : 0; off();
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
  return el;
}
addEventListener('pointerdown', e => { if (openRow && !openRow.contains(e.target)) openRow.shut(); }, true);
const drop = (r, kids = []) => { const un = S.remove([r.id, ...kids.map(x => x.id)]); render(); alsoTrip([r], [], `「${r.name}」を消しました`, un, kids); };
// いちばん近い旅行（旅行中も含む）
const nearTrip = () => { const now = todayIso(); return S.all('trip', x => x.end >= now).sort((a, b) => (a.start < b.start ? -1 : 1))[0]; };
// 初期リストで消した・足したとき、いちばん近い旅行にも反映するか聞く。旅行に関係のないものなら聞かない
const some = l => (l.length > 3 ? `${l.slice(0, 2).map(x => `「${x}」`).join('')}ほか${l.length - 2}件` : l.map(x => `「${x}」`).join('')); // 多いときは2つだけ名前を出す
function alsoTrip(gone, added, msg, un, kids = []) { // kids: カテゴリといっしょに消した、初期リストの項目
  const t = nearTrip(), plain = () => { if (msg) toast(msg, un); }, ids = [], names = [], put = [], only = [], dup = [], own = []; const where = i => (i.local ? '現地で買う' : S.get(i.tc)?.name || '日本で用意');
  if (!t || [...gone, ...added].some(r => r.k !== 'tpl' && r.k !== 'cat')) return plain();
  const its = S.all('it', i => i.trip === t.id);
  for (const r of gone) {
    if (r.k === 'cat') { const c = S.get(`${t.id}:${r.id}`); if (!c) continue; const l = its.filter(i => i.tc === c.id && !i.local); ids.push(c.id, ...l.map(i => i.id)); only.push(...l.filter(i => !kids.some(x => x.id === i.src || (i.src && x.name === i.name && l.filter(j => j.name === i.name).length === 1))).map(i => i.name)); names.push(`「${c.name}」` + (l.length ? `と中の${l.length}件` : '')); continue; }
    const same = its.filter(i => i.src === r.id), byName = its.filter(i => i.name === r.name && (r.local ? i.local : !i.local && i.tc === `${t.id}:${r.cat}`)), l = same.length ? same : byName.length === 1 && !S.all('tpl', x => x.name === r.name && (r.local ? x.local : !x.local && x.cat === r.cat)).length ? byName : []; // 旅行で名前を変えていても見つける。手で足した同じ名前のものは、同じカテゴリに1件だけのとき
    own.push(...l.filter(i => !i.src).map(i => i.name)); ids.push(...l.map(i => i.id)); names.push(...l.map(i => ((r.local ? i.local : !i.local && i.tc === `${t.id}:${r.cat}`) ? '' : `「${where(i)}」の`) + `「${i.name}」`)); // 旅行で別の場所へ移していたら、その場所も書く
  }
  for (const c of added.filter(r => r.k === 'cat')) if (!S.get(`${t.id}:${c.id}`)) put.push({ id: `${t.id}:${c.id}`, k: 'tc', trip: t.id, cat: c.id, name: c.name, icon: c.icon, o: c.o });
  const has = new Set(its.map(i => i.name)), srcs = new Set(its.map(i => i.src)), end = {};
  for (const r of added.filter(r => r.k === 'tpl' && !r.off)) {
    const tc = r.local ? '' : `${t.id}:${r.cat}`; if (srcs.has(r.id) || (tc && !S.get(tc) && !put.some(p => p.id === tc))) continue;
    // 同じ名前の物がもうあるとき：同じ所なら足さない。別の所なら、1つずつ足すときだけ、どこにあるかを出して聞く
    if (has.has(r.name)) { const l = its.filter(i => i.name === r.name); if (added.some(x => x.k === 'cat') || put.some(p => p.k === 'it' && p.tc === tc && sameItem(p, r)) || l.some(i => (r.local ? i.local : !i.local && i.tc === tc))) continue; if (l.length && !dup.some(d => d[0] === r.name)) dup.push([r.name, `「${r.name}」は、${t.name}の${[...new Set(l.map(where))].map(x => `「${x}」`).join('')}にもうあります。`]); }
    has.add(r.name); end[tc] ??= nextO(its.filter(i => (r.local ? i.local : i.tc === tc && !i.local))); put.push({ ...fromTpl(t.id, tc, r), o: end[tc]++ });
  }
  if (!ids.length && !put.length) return plain();
  const n = put.filter(r => r.k === 'it'), del = ids.length > 0, tcs = put.filter(r => r.k === 'tc').map(c => `「${c.name}」`).join(''), what = del ? names.join('') : tcs ? tcs + (n.length ? `と中の${n.length}件` : '') : some(n.map(i => i.name));
  let yes = false; render(); // 後ろの画面にも、消した・足した結果を出しておく
  sheet(`${t.name}にも反映しますか？`, close => [h('p', null, del ? `${t.name}のリストからも、${what}を消しますか？` : `${t.name}のリストにも、${what}を足しますか？`), dup.slice(0, 3).map(x => h('p', null, x[1])), dup.length > 3 ? h('p', null, `${dup.slice(3).map(x => `「${x[0]}」`).join('')}も、${t.name}にもうあります。`) : '', only.length ? h('p', null, `この旅行だけに足した${only.map(x => `「${x}」`).join('')}も消えます。`) : '', own.length ? h('p', null, `${some(own)}は、${t.name}に直接足した物です。`) : '',
    h('div', { class: 'pair' }, h('button', { class: 'btn', onclick: close }, '初期リストだけ'), h('button', { class: 'btn main', onclick: () => { yes = true; close(); } }, del ? `${t.name}からも消す` : `${t.name}にも足す`))]).addEventListener('close', () => {
    if (!yes) plain();
    else {
      const back = del ? S.remove(ids) : (S.put(...put), () => S.remove(put.map(r => r.id))); render();
      toast(`初期リストと${t.name}${del ? 'から消しました' : 'に足しました'}`, () => { back(); un(); });
    }
    if (!del) document.querySelector('[data-add]')?.focus({ preventScroll: true });
  });
}
const sameItem = (a, b) => a.name === b.name && JSON.stringify(a.rule) === JSON.stringify(b.rule); // 名前も個数も同じ
const nextO = list => (list.length ? list[list.length - 1].o : 0) + 1;

/* ---------- 画面の切り替え ---------- */
const typed = new Map();
let page = '', view = { tab: 'home', left: false, lc: new Map(), q: null, shut: new Set() }, draft = null, wx = {};
// 残りだけ表示するか。カテゴリごとに選んであれば、そちらを使う（旅行全体で切り替えると、全部がそろう）
const leftOf = tc => view.lc.get(tc) ?? view.left, setLeft = v => { view.left = v; view.lc.clear(); render(); };
const go = p => { location.hash = p; };
let big = '';
function bar(title, back, ...right) {
  big = title; $('#app').classList.toggle('top', back == null); $('#bar').classList.toggle('home', back == null);
  $('#bar').replaceChildren(h('div', { class: 'in' }, back != null ? h('button', { class: 'ic', 'aria-label': '戻る', onclick: () => (typeof back === 'function' ? back() : go(back)) }, svgIc('back')) : '', h('span', { class: 'mini', 'aria-hidden': 'true' }, title), ...right));
  document.title = title === '旅行' ? '旅のパッキングリスト' : `${title}｜旅のパッキングリスト`;
}
const onScroll = () => $('#bar').classList.toggle('on', scrollY > 46);
// Googleのログインが切れて、同期が止まっているか
let shownNeed = false;
// ログインの画面へ移ると、端末に書けていない変更が消える。書き終えてから移る
async function login() {
  if (S.pending()) await S.flush();
  if (S.pending()) return toast('保存できていない変更があるので、まだログインできません。端末の空き容量を確かめてください');
  Y.login();
}
const needLogin = () => Y.configured() && Y.linked() && navigator.onLine && !Y.ready() && !syncing;
function syncBtn() {
  if (!Y.configured() || !Y.linked()) return '';
  const st = syncing ? '同期中…' : !navigator.onLine ? 'オフライン' : !Y.ready() ? '同期する' : syncErr ? '再同期' : Y.dirty() ? '未同期' : '同期済み';
  return h('button', { class: 'syncb' + (st === '同期済み' ? ' ok' : needLogin() || st === '再同期' ? ' bad' : ''), onclick: () => (Y.ready() ? doSync(true) : navigator.onLine ? login() : toast('つながったら同期できます。変更は端末に残っています')) }, st);
}
function render() {
  drawBadge();
  if (dragging) return; // 運んでいる途中は描き直さない（離したときに描き直す）
  if (swiping) { lateDraw = true; return; }
  if (document.querySelector('dialog[open]')) return;
  const [p, id] = location.hash.slice(1).split('/').filter(Boolean), key = location.hash, y = scrollY;
  const same = key === page; page = key;
  let body;
  if (p === 'trip' && S.get(id)) body = vTrip(S.get(id));
  else if (p === 'new' || p === 'edit') body = vForm(p === 'edit' ? S.get(id) : null, id);
  else if (p === 'pack' && S.get(id)) body = vPack(S.get(id));
  else if (p === 'bags') body = vBags(id);
  else if (p === 'master') body = vMaster(id);
  else if (p === 'settings') body = vSettings();
  else body = vHome();
  shownNeed = needLogin();
  if (!same) typed.clear(); else document.querySelectorAll('[data-add]').forEach(e => { e.value ? typed.set(e.dataset.add, e.value) : typed.delete(e.dataset.add); }); // 足す前の書きかけは、たたんでも残す
  const dets = () => [...document.querySelectorAll('#app details')], detKey = d => d.dataset.k || d.querySelector('summary').textContent.replace(/\d+/g, ''), opened = new Set(same ? dets().filter(d => d.open).map(detKey) : []); // 開いてある欄は、描き直しても開いたままにする
  const hi = () => { const e = $('.syncw'); return e ? e.offsetHeight + 12 : 0; }, was = hi();
  const warn = needLogin() && !['new', 'edit', 'settings'].includes(p) ? h('button', { class: 'syncw', onclick: login }, '同期が止まっています。「同期する」を押してね') : '';
  const unsaved = S.stuck() ? h('button', { class: 'syncw', onclick: () => S.flush() }, 'この端末に保存できていない変更があります。閉じずに、ここを押してください') : '';
  $('#app').replaceChildren(h('h1', { class: 'big' }, big), unsaved, warn, ...[body].flat(3).filter(Boolean)); if (view.q != null) filter();
  typed.forEach((v, k) => { const e = [...document.querySelectorAll('[data-add]')].find(x => x.dataset.add === k); if (e) e.value = v; });
  dets().forEach(d => { if (opened.has(detKey(d))) d.open = true; });
  showWx(); // 天気の高さが決まってから位置を合わせる。あとから入ると、そのぶん画面がずれる
  scrollTo(0, same ? y + (y > 46 ? hi() - was : 0) : 0); onScroll();
}

// アイコンの右上に、いちばん近い旅行の「日本で用意」の残りを出す。旅行が終われば消える。
// iPhoneはホーム画面に置いたアプリだけで、通知の許可がいる。数が変わるのはアプリを開いているあいだ
const isIOS = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // iPadはMacと名乗ることがある
let badge = null;
function drawBadge() {
  if (!navigator.setAppBadge) return;
  if (!isIOS) { if (badge == null) { badge = 0; navigator.clearAppBadge().catch(() => {}); } return; } // 数字はiPhone・iPadだけ。PCでは、前に付いた数字も消す
  const t = nearTrip(), [d, n] = t ? progress(t) : [0, 0];
  if (badge === n - d) return;
  badge = n - d; navigator.setAppBadge(badge).catch(() => { badge = null; });
}
function badgeBox() {
  if (!isIOS) return '';
  const st = !navigator.setAppBadge || !window.Notification ? 'no' : Notification.permission;
  if (st === 'granted') return ''; // もう出ているので、案内はいらない
  return h('section', { class: 'card pad set' }, h('h3', null, 'アイコンの数字'),
    st === 'no' ? h('p', null, 'Safariの共有ボタンから「ホーム画面に追加」し、そのアイコンから開くと、残りの数を出せます。')
      : st === 'denied' ? h('p', null, 'iPhoneの「設定」→「通知」→「旅のパッキング」で通知を許可すると、残りの数が出ます。')
          : h('button', { class: 'btn wide main', onclick: async () => { await Notification.requestPermission(); badge = null; drawBadge(); render(); } }, '残りの数をアイコンに出す'));
}

// 見ている持ち物の位置を動かさずに描き直す
function still() {
  const at = () => [...document.querySelectorAll('[data-chk]')], el = scrollY > 46 && at().find(e => e.getBoundingClientRect().top > 120), id = el && el.dataset.chk, top = el && el.getBoundingClientRect().top;
  render(); const now = id && at().find(e => e.dataset.chk === id); if (now) scrollBy(0, now.getBoundingClientRect().top - top);
}

/* ---------- はじめて ---------- */
// はじめて開いたら初期リストを全部入れておく。編集時刻をいちばん古くしてあるので、同期すれば別の端末での編集が勝つ
const addPackr = () => {
  if ([...S.recs.values()].some(r => r.k === 'cat')) return;
  S.accept([...defaults().values()]); S.accept(dropRecords(S.recs)); Y.markDirty();
};

/* ---------- 1. 旅行の一覧 ---------- */
const hue = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
function cover(t) {
  const p = S.get('photo-' + t.id);
  return p?.data ? h('img', { class: 'cover', src: p.data, alt: '' }) : h('div', { class: 'cover none', style: `--h:${hue(t.name)}` }, '🧳');
}
const progress = t => { const a = S.all('it', i => i.trip === t.id && !i.local); return [a.filter(i => i.done).length, a.length]; };
// 出発地は旅行ごとに変えられる。決めていなければ設定のもの
const homeOf = t => (t?.home !== undefined ? t.home : settings().home) || null;
const km = t => { const b = homeOf(t); return b?.lat != null && t.lat != null ? distanceKm(b, t) : null; };
function when(t) {
  const now = todayIso(), d = diffDays(now, t.start);
  return d > 0 ? `あと${d}日` : now <= t.end ? '旅行中' : '';
}
function vHome() {
  bar('旅行', null, h('span', { class: 'sp' }), syncBtn(), h('button', { class: 'ic', 'aria-label': '設定', onclick: () => go('settings') }, svgIc('gear')));
  const trips = S.all('trip'), now = todayIso();
  const up = trips.filter(t => t.end >= now).sort((a, b) => (a.start < b.start ? -1 : 1)), old = trips.filter(t => t.end < now).sort((a, b) => (a.start < b.start ? 1 : -1));
  const card = t => {
    const [d, n] = progress(t), dist = km(t), w = when(t);
    const cs = S.all('tc', x => x.trip === t.id), ymd = s => s.replaceAll('-', '/');
    return h('div', { class: 'trip' }, h('a', { href: '#trip/' + t.id }, h('div', { class: 'ph' }, cover(t), w ? h('em', null, w) : '', h('b', null, t.name + 'への旅')),
      h('div', { class: 'meta' }, h('div', null, h('span', null, `${ymd(t.start)}〜${ymd(t.end)}`), h('small', null, [dist != null && `${dist} km`, n > 0 && `準備 ${d} / ${n}`].filter(Boolean).join('　'))), cs.length ? h('span', { class: 'ics', 'aria-hidden': 'true' }, cs.slice(0, 3).map(c => h('i', null, c.icon)), cs.length > 3 ? `+${cs.length - 3}` : '') : '')),
      h('button', { class: 'more', 'aria-label': `${t.name}のメニュー`, onclick: () => tripMenu(t) }, svgIc('dots')));
  };
  return [
    h('div', { class: 'pair' }, h('button', { class: 'btn main', onclick: () => { draft = null; go('new'); } }, '旅行の追加'), h('button', { class: 'btn line', onclick: () => go('master') }, '初期リストの編集')),
    trips.length ? '' : [h('p', { class: 'empty' }, '「旅行の追加」で行き先と日程を入れ、アクティビティを選ぶと、持ち物のリストができます。いらない物は左にスワイプで消せます。'),
      h('section', { class: 'card pad' }, h('h3', null, 'もう別の端末で使っているとき'), Y.configured() ? h('button', { class: 'btn main wide', onclick: () => (Y.ready() ? doSync(true) : login()) }, 'Googleドライブから読み込む') : '', h('button', { class: 'btn wide', onclick: importFile }, 'バックアップファイルから読み込む'))],
    up.length ? [h('h2', { class: 'sec' }, '次の旅行'), h('div', { class: 'grid' }, up.map(card))] : '',
    old.length ? [h('h2', { class: 'sec' }, '前回の旅行'), h('div', { class: 'grid' }, old.map(card))] : ''];
}
function tripMenu(t) {
  const here = location.hash === '#trip/' + t.id;
  sheet(t.name, c => {
    const b = (x, f, k = '') => h('button', { class: 'btn wide ' + k, onclick: () => { c(); f(); } }, x);
    return [h('p', { class: 'note' }, [`${mdw(t.start)}〜${mdw(t.end)}`, stay(t), t.wash ? `洗濯して${t.wash}日分` : ''].filter(Boolean).join('・')),
      here ? b(view.left ? '完了も表示する' : '残りだけ表示する', () => setLeft(!view.left)) : '',
      b('旅行を直す', () => { draft = null; go('edit/' + t.id); }),
      b('この旅行を消す', () => {
        const un = S.remove([t.id, ...[...S.recs.values()].filter(r => r.trip === t.id).map(r => r.id)]); go(''); render(); toast(`「${t.name}」を消しました`, un);
      }, 'danger')];
  });
}
const savePhoto = (t, data, file = '') => { S.put({ id: 'photo-' + t.id, k: 'photo', trip: t.id, data, file }); render(); };
const photoRow = t => { const p = S.get('photo-' + t.id); return h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => pickPhoto(t) }, '写真を選ぶ'), p?.file ? h('a', { class: 'note', href: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.file), target: '_blank', rel: 'noopener' }, '写真の出典') : ''); };
function pickPhoto(t) {
  const f = h('input', { type: 'file', accept: 'image/*' });
  f.onchange = async () => { try { if (f.files[0]) savePhoto(t, await N.shrink(f.files[0])); } catch { toast('この写真は読み込めませんでした'); } };
  f.click();
}

/* ---------- 2. 新しい旅行 / 編集 / コピー ---------- */
function vForm(trip, id) {
  const src = !trip && id ? S.get(id) : null, base = trip || src;
  if (!draft || draft.key !== location.hash) {
    const start = trip ? trip.start : '', cats = base ? S.all('tc', x => x.trip === base.id).map(x => x.cat) : S.all('cat', c => c.on).map(c => c.id);
    draft = { key: location.hash, home: homeOf(trip), name: base?.name || '', lat: base?.lat, lon: base?.lon, place: base?.place || '', start, end: trip ? trip.end : '', wash: base ? base.wash || 0 : settings().wash || 0, cats: new Set(cats), from: src?.id || '', step: 1, bags: new Set(base ? base.bags || [] : S.all('bag').map(b => b.id)) };
  }
  const d = draft;
  bar(d.step === 2 ? 'アクティビティの選択' : trip ? '旅行を直す' : '新しい旅行', d.step === 2 ? () => { d.step = 1; page = ''; render(); } : trip ? 'trip/' + trip.id : '');
  const nights = h('p', { class: 'nights' }), save = h('button', { class: 'btn main', onclick: () => saveTrip(trip) }, trip ? '保存する' : '旅行の作成'), next = h('button', { class: 'btn main', onclick: () => { d.step = 2; page = ''; render(); } }, 'アクティビティの選択');
  const dw = i => h('div', { class: 'datew' }, i); // iPhoneは日付が空だと何も出ないので、案内を重ねる
  const ok = () => {
    for (const i of [sD, eD]) i.parentNode?.classList.toggle('no', !i.value);
    const good = d.start && d.end && d.end >= d.start;
    nights.textContent = good ? stay(d) + (diffDays(d.start, d.end) > 365 ? '（日付を確かめてください）' : '') : d.start && d.end ? '帰る日が出発日より前になっています' : '';
    next.disabled = !(good && d.name.trim()); drawList();
  };
  const sD = h('input', { type: 'date', value: d.start, oninput: e => { d.start = e.target.value; if (d.start && (!d.end || d.end < d.start)) { d.end = d.start; eD.value = d.end; } ok(); } });
  const eD = h('input', { type: 'date', value: d.end, oninput: e => { d.end = e.target.value; ok(); } });
  const place = placeInput(d.name, d.place, p => { Object.assign(d, p); ok(); });
  const from = placeInput(d.home?.name || '', '', p => { d.home = homeRec(p); }, '出発地', '例：東京', '候補を選ぶと、旅行先までの距離が出ます');
  // 洗濯するもの：この旅行だけの選択。最初の印は初期リスト（コピー元があればその旅行）の設定から
  const cand = (base ? S.all('it', i => i.trip === base.id && !i.local) : S.all('tpl', t => !t.off && !t.local && S.get(t.cat))).filter(i => typeof i.rule === 'object');
  d.ws ||= new Set(cand.filter(i => i.rule.wash).map(i => i.id));
  const washN = h('span', null), washL = h('div', { class: 'field' });
  // 普段はたたんでおき、選んであるものだけ見せる。同じ名前は1つにまとめ、選んだカテゴリの中の、洗えるものだけを出す
  const byName = new Map(); let washOpen = false;
  for (const i of cand) if (!/マスク/.test(i.name) && d.cats.has(base ? S.get(i.tc)?.cat : i.cat)) byName.set(i.name, [...(byName.get(i.name) || []), i]);
  const drawList = () => {
    if (!d.wash || !byName.size) return washL.replaceChildren();
    const sum = h('span', { class: 'washn' }), tell = () => { sum.textContent = [...byName].filter(([, l]) => d.ws.has(l[0].id)).map(([n]) => n).join('・') || 'なし'; }; tell();
    washL.replaceChildren(h('details', { class: 'washd', open: washOpen, ontoggle: e => { washOpen = e.currentTarget.open; } }, h('summary', null, h('span', null, '洗うもの'), sum), h('div', { class: 'chips' }, [...byName].map(([name, l]) => {
      const i = l[0], n = h('small'), say = () => { n.textContent = d.start && d.end >= d.start ? itemQty({ rule: { ...i.rule, wash: d.ws.has(i.id) ? 1 : 0 }, q: trip ? i.q : 0 }, d) + '個' : ''; }; say();
      return h('label', { class: 'chip' }, h('input', { type: 'checkbox', checked: d.ws.has(i.id), onchange: e => { l.forEach(x => (e.target.checked ? d.ws.add(x.id) : d.ws.delete(x.id))); say(); tell(); } }), h('span', null, name, n));
    }))));
  };
  const drawWash = () => { washN.replaceChildren(...(d.wash ? [stepper(d.wash, 1, v => { d.wash = v; drawList(); }, '用意する日数'), ' 日分を用意'] : [])); drawList(); };
  drawWash();
  const cats = S.all('cat'), extra = base ? S.all('tc', x => x.trip === base.id && !S.get(x.cat)) : [];
  const chip = (cid, icon, name, n) => h('label', { class: 'cat' }, h('input', { type: 'checkbox', checked: d.cats.has(cid), onchange: e => { e.target.checked ? d.cats.add(cid) : d.cats.delete(cid); } }), h('span', null, h('i', null, icon), h('b', null, name), h('small', null, n)));
  const count = c => (src || trip) && S.get(`${base.id}:${c.id}`) ? S.all('it', i => i.trip === base.id && i.tc === `${base.id}:${c.id}`).length : S.all('tpl', t => t.cat === c.id && !t.local && !t.off).length;
  const groups = [...new Set([...GROUPS, ...cats.map(c => c.g)])].filter(g => cats.some(c => c.g === g));
  const olds = S.all('trip').sort((a, b) => (a.start < b.start ? 1 : -1));
  if (d.step === 1) { setTimeout(ok); return [h('section', { class: 'plain' },
    place, from, h('div', { class: 'two' }, field('出発日', dw(sD)), field('帰る日', dw(eD))), nights,
    h('div', { class: 'field' }, h('span', null, '洗濯'), h('div', { class: 'row' }, seg([[0, 'しない'], [1, 'する']], d.wash ? 1 : 0, v => { d.wash = v ? settings().wash || 4 : 0; drawWash(); }), washN)), washL,
    !trip && olds.length ? field('もとにするリスト', h('select', { onchange: e => { const keep = draft; go(e.target.value ? 'new/' + e.target.value : 'new'); const b = S.get(e.target.value); if (keep.name) draft = { ...keep, ws: null, from: b?.id || '', key: '#' + (b ? 'new/' + b.id : 'new'), wash: b ? b.wash || 0 : keep.wash, cats: new Set(b ? S.all('tc', x => x.trip === b.id).map(x => x.cat) : S.all('cat', c => c.on).map(c => c.id)) }; } }, h('option', { value: '' }, '初期リスト'), olds.map(t => h('option', { value: t.id, selected: src?.id === t.id }, `${t.name}（${t.start.slice(0, 4)}年${md(t.start)}）のコピー`)))) : ''), trip ? photoRow(trip) : '', h('div', { class: 'stick' }, next)]; }
  return [groups.map(g => h('section', { class: 'plain' }, h('h2', null, g), h('div', { class: 'cats' }, cats.filter(c => c.g === g).map(c => chip(c.id, c.icon, c.name, count(c) + '件'))))),
    extra.length ? h('section', { class: 'plain' }, h('h2', null, 'この旅行だけのカテゴリ'), h('div', { class: 'cats' }, extra.map(x => chip(x.cat, x.icon, x.name, '')))) : '',
    S.all('bag').length ? h('section', { class: 'plain' }, h('h2', null, '持っていくカバン'), h('div', { class: 'cats one' }, S.all('bag').map(b => bagChip(b, d.bags)))) : '',
    trip ? h('p', { class: 'note' }, 'カテゴリを外すと、この旅行のその持ち物も消えます。') : '',
    h('div', { class: 'stick' }, save)];
}
const homeRec = p => (p.name ? { name: p.name, lat: p.lat ?? null, lon: p.lon ?? null } : null);
function placeInput(name, sub, on, label = '目的地', hint = 'どこに行きますか？', tip = '候補を選ぶと、天気・距離・写真が出ます') {
  const list = h('div', { class: 'sug' }), info = h('small', null, sub), inp = h('input', { type: 'text', value: name, placeholder: hint, autocomplete: 'off', enterkeyhint: 'search' });
  let t, ac;
  inp.oninput = () => {
    clearTimeout(t); ac?.abort(); const q = inp.value.trim(); info.textContent = ''; list.replaceChildren();
    on({ name: q, lat: null, lon: null, place: '', img: '', file: '' }); if (!q) return;
    t = setTimeout(async () => {
      ac = new AbortController(); const sig = ac.signal; info.textContent = '探しています…';
      try {
        const r = await N.searchPlaces(q, sig); if (sig.aborted) return;
        info.textContent = r.length ? tip : '見つかりません。このままでも使えます';
        list.replaceChildren(...r.map(p => h('button', { type: 'button', onclick: () => {
          const nm = p.name.startsWith(q) && /^(市|町|村|県|都|府|特別市)?$/.test(p.name.slice(q.length)) ? q : p.name;
          inp.value = nm; list.replaceChildren(); info.textContent = `📍 ${p.name}${p.sub ? '（' + p.sub + '）' : ''}`;
          on({ name: nm, lat: p.lat, lon: p.lon, place: info.textContent, img: p.img || '', file: p.file || '', title: p.name });
        } }, h('b', null, p.name), h('small', null, p.sub))));
      } catch { if (!sig.aborted) info.textContent = navigator.onLine ? '地名を調べられませんでした。このままでも作れます' : 'オフラインです。地名はあとで選び直せます'; }
    }, 350);
  };
  return h('div', { class: 'field' }, h('span', null, label), inp, info, list);
}
// 旅行で名前を変えたものが同じidで残っていたら、上書きしないよう別のidにする
function fromTpl(trip, tc, t) { const id = `${trip}:${t.id}`; return { id: S.get(id) ? S.uid() : id, k: 'it', trip, tc, name: t.name, rule: t.rule, local: t.local ? 1 : 0, done: 0, src: t.id, o: t.o, ...(t.v != null ? { v: t.v } : {}), ...(t.g != null ? { g: t.g } : {}) }; }
async function saveTrip(old) {
  const d = draft, wash = i => (typeof i.rule === 'object' ? { ...i.rule, wash: d.ws.has(i.id) ? 1 : 0 } : i.rule), id = old?.id || S.uid(), src = d.from && S.get(d.from), out = [];
  out.push({ ...(old || {}), id, k: 'trip', name: d.name.trim(), home: d.home || null, place: d.place, lat: d.lat ?? null, lon: d.lon ?? null, start: d.start, end: d.end, wash: d.wash, bags: [...d.bags], spare: (old || src)?.spare ?? 30, o: 0 });
  const base0 = old || src; // 編集・コピーで足したカテゴリは選択欄に出ていないので、初期リストの設定のまま
  if (old) for (const i of S.all('it', i => i.trip === id && !i.local && typeof i.rule === 'object')) if (!!i.rule.wash !== d.ws.has(i.id)) out.push({ ...i, rule: wash(i) });
  const had = old ? S.all('tc', x => x.trip === id) : [], kill = [];
  for (const x of had) if (!d.cats.has(x.cat)) kill.push(x.id, ...S.all('it', i => i.tc === x.id && !i.local).map(i => i.id));
  const names = new Set(old ? S.all('it', i => i.trip === id && !i.local && !kill.includes(i.id)).map(i => i.name) : []);
  const order = [...d.cats].sort((x, y) => !!S.get(`${src?.id}:${y}`) - !!S.get(`${src?.id}:${x}`) || (S.get(y)?.on || 0) - (S.get(x)?.on || 0) || (S.get(x)?.o || 0) - (S.get(y)?.o || 0));
  for (const cid of order) {
    const tcid = `${id}:${cid}`; if (had.some(x => x.id === tcid)) continue;
    const from = src && S.get(`${src.id}:${cid}`), c = from || S.get(cid); if (!c) continue;
    out.push({ id: tcid, k: 'tc', trip: id, cat: cid, name: c.name, icon: c.icon, o: c.o });
    if (from) for (const i of S.all('it', i => i.tc === from.id && !i.local)) names.add(i.name), out.push({ ...i, rule: wash(i), id: S.uid() + out.length, trip: id, tc: tcid, done: 0, q: 0 });
    else for (const t of S.all('tpl', t => t.cat === cid && !t.local && !t.off)) if (!names.has(t.name)) names.add(t.name), out.push(fromTpl(id, tcid, base0 ? t : { ...t, rule: wash(t) }));
  }
  if (!old) {
    if (src) for (const i of S.all('it', i => i.trip === src.id && i.local)) out.push({ ...i, id: S.uid() + out.length, trip: id, tc: '', done: 0, q: 0 });
    else for (const t of S.all('tpl', t => t.local && !t.off)) out.push(fromTpl(id, '', t));
  }
  S.put(...out); const undo = kill.length ? S.remove(kill) : null;
  draft = null; delete wx[id]; go('trip/' + id); if (undo) toast('外したカテゴリの持ち物を消しました', undo);
  const oldPhoto = src && src.name === d.name && S.get('photo-' + src.id);
  if (oldPhoto && !d.img) savePhoto({ id }, oldPhoto.data, oldPhoto.file);
  else if (d.lat != null && (d.img || !S.get('photo-' + id)) && !(old && !d.img)) {
    try { let p = d.img ? d : await N.pageImage(d.title || d.name); if (p) savePhoto({ id }, await N.fetchPhoto(p.img), p.file); } catch { /* 写真は飾りなので、取れなければ色だけの表紙のまま */ }
  }
}

/* ---------- 3. リスト ---------- */
async function loadWx(t) {
  const key = [t.lat, t.lon, t.start, t.end].join(), c = wx[t.id];
  if (c?.busy === key || (c?.key === key && Date.now() - c.at < 3 * 36e5)) return;
  if (!c) { const s = await S.kvGet('wx-' + t.id); if (s?.key === key) { wx[t.id] = s; drawWx(t); if (Date.now() - s.at < 3 * 36e5) return; } }
  if (!navigator.onLine) { wx[t.id] ||= { key: '', at: 0, off: 1 }; return drawWx(t); }
  const keep = wx[t.id]; wx[t.id] = { ...keep, busy: key };
  try { const w = await N.weather(t); wx[t.id] = { key, at: Date.now(), ...w }; S.kvSet('wx-' + t.id, wx[t.id]); }
  catch { wx[t.id] = { ...keep, key: keep?.key || '', at: 0, err: 1 }; setTimeout(() => { if (wx[t.id]?.err) delete wx[t.id].err; }, 6e4); }
  drawWx(t);
}
function showWx() { const el = $('#wx'); if (!el) return; const t = S.get(el.dataset.id); drawWx(t); if (t.lat != null && t.end >= todayIso()) loadWx(t); }
function drawWx(t) {
  const el = $('#wx'); if (!el || el.dataset.id !== t.id) return;
  const c = wx[t.id], key = [t.lat, t.lon, t.start, t.end].join();
  if (t.lat == null) { el.hidden = true; return; }
  if (t.end < todayIso()) return el.replaceChildren();
  if (!c?.days || c.key !== key) return el.replaceChildren(h('p', { class: 'note' }, c?.off ? '天気はつながったときに出ます。' : c?.err ? '天気を取れませんでした。' : '天気を調べています…'));
  const past = c.days.find(d => d.past), at = new Date(c.at), r = Math.round, stamp = `${at.getMonth() + 1}/${at.getDate()} ${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`;
  const col = (top, icon, name, side, foot, cls = '') => h('div', { class: 'day' + cls }, h('b', null, top), h('div', null, h('i', { role: 'img', 'aria-label': name }, icon), side), h('span', null, foot));
  el.replaceChildren(h('div', { class: 'days', tabindex: 0, role: 'group', 'aria-label': '現地の天気' }, c.now ? col('現地の天気', N.wIcon(c.now.code), N.wName(c.now.code), h('strong', null, r(c.now.t) + '°C'), `${r(c.now.min)}°C | ${r(c.now.max)}°C`) : '',
    c.days.map(d => col(mdw(d.date), N.wIcon(d.code), N.wName(d.code), d.rain == null || (d.past ? d.rain < 1 : d.rain < 10) ? '' : h('small', null, '雨', h('br'), d.past ? r(d.rain) + 'mm' : d.rain + '%'), `${r(d.min)}°C | ${r(d.max)}°C`, d.past ? ' past' : ''))),
    past || Date.now() - c.at > 432e5 ? h('p', { class: 'note' }, past ? `点線の日は予報がまだないので、${past.past}年の同じ日の実績です。` : '', Date.now() - c.at > 432e5 ? `${stamp}の予報です。` : '') : '');
  $('#wxn')?.replaceChildren('天気：', h('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener' }, 'Open-Meteo'));
}
function vTrip(t) {
  const ids = S.all('tc', x => x.trip === t.id).map(c => c.id), allShut = ids.length > 0 && ids.every(i => view.shut.has(i));
  bar(t.name, '', syncBtn(), h('div', { class: 'grp' }, h('button', { class: 'ic', 'data-foldall': '', 'aria-label': allShut ? 'カテゴリを全部ひらく' : 'カテゴリを全部たたむ', onclick: () => { ids.forEach(i => (allShut ? view.shut.delete(i) : view.shut.add(i))); render(); } }, icFold(allShut)), h('button', { class: 'ic', 'aria-label': '旅行のメニュー', onclick: () => tripMenu(t) }, svgIc('dots')), h('button', { class: 'ic', 'aria-label': '持ち物をさがす', 'aria-pressed': String(view.q != null), onclick: () => { view.q = view.q == null ? '' : null; render(); $('#q')?.focus(); } }, icSearch())));
  const items = S.all('it', i => i.trip === t.id), home = items.filter(i => !i.local), loc = items.filter(i => i.local), dn = a => a.filter(i => i.done).length;
  const local = view.tab === 'local';
  // 数：1なら＋だけ、2つ以上は数字だけ。押すと − 数 ＋ が開く。真ん中の数か、ほかを触ると閉じ、4秒さわらなくても閉じる
  const qty = id => {
    const box = h('div', { role: 'group' });
    const draw = focus => {
      const i = S.get(id), q = itemQty(i, t), on = view.qty === id, set = (d, k) => { S.patch(id, withQty(S.get(id), t, q + d)); draw(k); };
      box.className = 'qty' + (on ? ' open' : ''); box.setAttribute('aria-label', i.name + 'の数');
      box.replaceChildren(...(on ? [h('button', { 'aria-label': `${i.name}を減らす`, disabled: q <= 1, onclick: () => set(-1, 0) }, '−'), h('output', { onclick: () => box.fold() }, q), h('button', { 'aria-label': `${i.name}を増やす`, disabled: q >= 99, onclick: () => set(1, 2) }, '＋')]
        : [h('button', { class: q > 1 ? 'qn' : 'q1', 'aria-label': `${i.name}は${q}個。数を変える`, onclick: () => { view.qty = id; draw(2); } }, q > 1 ? q : '＋')]));
      clearTimeout(qtyT); if (on) qtyT = setTimeout(() => document.querySelector('.qty.open')?.fold(), 4000);
      if (focus != null) (box.children[focus].disabled ? box.children[2 - focus] : box.children[focus]).focus({ preventScroll: true });
    };
    box.fold = () => { view.qty = null; draw(); }; draw(); return box;
  };
  const row = (i, list, n, full) => {
    let el;
    el = h('div', { class: 'item' + (i.done ? ' done' : ''), 'data-sort': '', 'data-n': i.name, 'data-left': !!i.done && leftOf(i.local ? '' : i.tc) },
      h('button', { class: 'chk', role: 'checkbox', 'aria-checked': String(!!i.done), 'aria-label': i.name, 'data-chk': i.id, onclick: () => { S.patch(i.id, { done: i.done ? 0 : 1 }); render(); if (leftOf(i.local ? '' : i.tc) && !i.done) toast(`「${i.name}」をチェックしました`, () => S.patch(i.id, { done: 0 })); document.querySelector(`[data-chk="${i.id}"]`)?.focus({ preventScroll: true }); } }, h('span', null, '✓')),
      h('button', { class: 'nm', onclick: () => itemSheet(i, t) }, h('span', null, i.name)), isTodo(i) ? '' : qty(i.id), view.q != null ? '' : grip(() => el, list, n, full));
    hold(el, list, n, full); return swipe(el, () => drop(i));
  };
  const show = (a, tc = '') => (leftOf(tc) && view.q == null ? a.filter(i => !i.done) : a);
  const add = (tc, isLocal) => {
    const inp = h('input', { type: 'text', placeholder: '持ち物の追加…', 'aria-label': '項目を足す', enterkeyhint: 'done', 'data-add': tc || 'local' });
    return h('form', { class: 'add', onsubmit: e => {
      e.preventDefault(); const got = parseItems(inp.value); if (!got.length) return; inp.value = '';
      const list = S.all('it', i => i.trip === t.id && !!i.local === isLocal && (isLocal || i.tc === tc)); let o = nextO(list);
      S.put(...got.map(g => ({ id: S.uid(), k: 'it', trip: t.id, tc, name: g.name, rule: g.rule, local: isLocal ? 1 : 0, done: 0, o: o++ }))); render(); document.querySelector(`[data-add="${tc || 'local'}"]`)?.focus({ preventScroll: true });
    } }, plus(inp), inp, h('button', { class: 'btn', type: 'submit' }, '足す'));
  };
  const tcs = S.all('tc', x => x.trip === t.id);
  return [
    h('div', { id: 'wx', 'data-id': t.id }),
    view.q != null ? h('input', { type: 'text', id: 'q', value: view.q, placeholder: '持ち物をさがす', 'aria-label': '持ち物をさがす', oninput: e => { view.q = e.target.value; filter(); } }) : '',
    view.left ? h('div', { class: 'tools' }, h('button', { 'aria-pressed': 'true', onclick: () => setLeft(false) }, '残りだけ表示中　✕')) : '',
    local ? h('section', { class: 'sect' }, h('div', { class: 'cath' }, h('i', null, '🛒'), h('h2', null, '現地で買うもの'), h('span', { class: 'cnt' }, `${dn(loc)} / ${loc.length}`)), h('div', { class: 'rows' }, show(loc).map((i, n, a) => row(i, a, n, loc))), add('', true))
      : tcs.map((c, k) => {
        const a = home.filter(i => i.tc === c.id), s = show(a, c.id), shut = view.shut.has(c.id), hid = leftOf(c.id) ? dn(a) : 0;
        let sec; const back = () => { const e = document.querySelector(`[data-tc="${c.id}"]`); if (e) scrollBy(0, e.getBoundingClientRect().top - 130); };
        sec = h('section', { class: 'sect', 'data-sort': '', 'data-tc': c.id, 'data-shut': shut }, hold(h('div', { class: 'cath' }, h('i', null, c.icon), h('h2', null, c.name), h('span', { class: 'cnt' + (a.length && dn(a) === a.length ? ' full' : '') }, `${dn(a)} / ${a.length}`), h('button', { class: 'ic', 'aria-label': `${c.name}のメニュー`, onclick: () => tcMenu(c, a, t) }, svgIc('dots')), h('button', { class: 'ic', 'aria-label': c.name, 'aria-expanded': String(!shut), onclick: () => { shut ? view.shut.delete(c.id) : view.shut.add(c.id); render(); } }, chev(!shut)), view.q != null ? '' : grip(() => sec, tcs, k, tcs, back)), tcs, k, tcs, () => sec, back),
          shut && view.q == null ? '' : [h('div', { class: 'rows' }, s.map((i, n) => row(i, s, n, a))), view.lc.get(c.id) && hid ? h('button', { class: 'showdone', onclick: () => { view.lc.set(c.id, false); render(); } }, `完了の${hid}件を表示する`) : '', add(c.id, false)]); return sec;
      }),
    !local ? h('button', { class: 'btn line wide', onclick: () => addSheet(t) }, '＋ アクティビティの追加') : '', local ? '' : packCard(t),
    h('p', { class: 'note', id: 'wxn' }),
    h('div', { class: 'dock', role: 'group', 'aria-label': 'どこで用意するか' }, [['home', '🧳 日本で用意', home], ['local', '🛒 現地で買う', loc]].map(([v, x, a]) => h('button', { class: v, 'aria-pressed': String(view.tab === v), onclick: () => { view.tab = v; page = ''; render(); } }, x, h('small', null, `${dn(a)} / ${a.length}`))))];
}
let qtyT;
const icFold = shut => { const s = document.createElement('span'); s.className = 'fold'; s.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16"/><path d="${shut ? 'M12 8V2m-3 3 3-3 3 3M12 16v6m-3-3 3 3 3-3' : 'M12 2v6m-3-3 3 3 3-3M12 22v-6m-3 3 3-3 3 3'}"/></svg>`; return s; };
// 丸いボタンの記号。文字だと、iPhoneで真ん中からずれるので図形にする
const ICONS = {
  back: '<path d="M14.5 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  dots: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/><circle cx="12" cy="12" r="6.6"/>',
};
const svgIc = k => { const s = document.createElement('span'); s.className = 'fold'; s.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`; return s; };
// 右向きは、開くか別の画面へ進む印。その場で開いているあいだは下を向く
const chev = open => h('span', { class: 'chev' + (open ? ' dn' : ''), 'aria-hidden': 'true' });
// 追加の欄の左の「＋」。文字があれば足し、なければ書き始める
const plus = inp => h('button', { class: 'plus', type: 'submit', 'aria-label': '持ち物を追加', onclick: e => { if (!inp.value.trim()) { e.preventDefault(); inp.focus(); } } }, '＋');
const icSearch = () => { const s = document.createElement('span'); s.className = 'mag'; return s; };
// 検索中は、たたんだカテゴリの中も、隠している完了した物も探す。文字が空のあいだは、ふだんの見え方に合わせる
const filter = () => {
  const q = (view.q || '').trim().toLowerCase();
  document.querySelectorAll('.item[data-n]').forEach(e => { e.hidden = q ? !e.dataset.n.toLowerCase().includes(q) : e.dataset.left != null; });
  const all = $('[data-foldall]'); if (all) all.hidden = !!q;
  document.querySelectorAll('.sect').forEach(s => {
    s.hidden = !!q && !s.querySelector('.item:not([hidden])');
    s.querySelectorAll('.cath [aria-expanded]').forEach(e => { e.hidden = !!q; }); // 見つけた物はたためないので、「＞」は出さない
    s.querySelectorAll(':scope>:not(.cath)').forEach(e => { e.hidden = q ? e.matches('.showdone') : s.dataset.shut != null; });
  });
};
function tcMenu(c, items, t) {
  sheet(`${c.icon} ${c.name}`, close => {
    const all = items.length && items.every(i => i.done);
    const b = (x, f, k = '') => h('button', { class: 'btn wide ' + k, onclick: () => { f(); close(); } }, x);
    const have = new Set(S.all('it', i => i.trip === t.id).map(i => i.name)), more = S.all('tpl', x => x.cat === c.cat && !x.local && !have.has(x.name));
    return [more.length ? h('div', { class: 'field' }, h('span', null, '候補から足す（この旅行だけ）'), h('div', { class: 'chips' }, more.map(x => h('button', { class: 'btn', onclick: e => { S.put({ ...fromTpl(t.id, c.id, x), o: nextO(S.all('it', i => i.tc === c.id)) }); e.currentTarget.remove(); } }, '＋ ' + x.name)))) : '',
      items.length ? b(leftOf(c.id) ? '完了も表示する' : '残りだけ表示する', () => { view.lc.set(c.id, !leftOf(c.id)); render(); }) : '',
      items.length ? b(all ? '全部のチェックを外す' : '全部チェックする', () => S.put(...items.map(i => ({ ...i, done: all ? 0 : 1 })))) : '',
      b('この旅行から消す', () => { const un = S.remove([c.id, ...items.map(i => i.id)]); setTimeout(() => toast(`「${c.name}」を消しました`, un)); }, 'danger')];
  });
}
/* 数量のルールの入力欄 */
function ruleInput(rule, trip, on) {
  let r = typeof rule === 'object' && rule ? { ...rule } : null, n = r ? 1 : Number(rule) || 1;
  const box = h('div', { class: 'rule' }), eg = h('p', { class: 'note' });
  const say = () => { on(r ? { ...r } : n); eg.textContent = r ? (trip ? `この旅行（${tripDays(trip)}日${trip.wash ? `・洗濯して${trip.wash}日分` : ''}）では ${calcQty(r, trip)}個` : `例：7泊8日なら ${calcQty(r, { start: '2027-01-01', end: '2027-01-08', wash: 0 })}個、洗濯して4日分なら ${calcQty(r, { start: '2027-01-01', end: '2027-01-08', wash: 4 })}個`) : ''; };
  const draw = () => {
    box.replaceChildren(...(r ? [h('div', { class: 'row' }, stepper(r.per, 1, v => { r.per = v; say(); }, '日数'), '日に1つ'), h('div', { class: 'row' }, '予備', stepper(r.plus || 0, 0, v => { r.plus = v; say(); }, '予備'), '最大', stepper(r.max || 0, 0, v => { r.max = v; say(); }, '最大の個数'), h('small', null, '0は上限なし')),
      h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: !!r.wash, onchange: e => { r.wash = e.target.checked ? 1 : 0; say(); } }), '旅先で洗濯する')] : [stepper(n, 1, v => { n = v; say(); }, '個数')]), eg); say();
  };
  draw();
  return h('div', { class: 'field' }, h('span', null, '数'), seg([[0, '決まった数'], [1, '日数から計算']], r ? 1 : 0, v => { r = v ? { per: 1, plus: 0, max: 0, wash: 0 } : null; draw(); }), box);
}
function itemSheet(i, t) {
  // t があれば旅行の項目、なければ初期リストの項目。旅行の側からは初期リストに触らない
  i = S.get(i.id) || i; // 一覧を描いたあとに数が変わっていることがある
  const p = { name: i.name, rule: i.rule, local: i.local ? 1 : 0, q: i.q || 0 }, catKey = t ? 'tc' : 'cat'; p[catKey] = i[catKey] || '';
  const cats = t ? S.all('tc', x => x.trip === t.id) : S.all('cat');
  sheet(t ? '持ち物を直す' : '初期リストの項目を直す', close => {
    const catF = field('カテゴリ', h('select', { onchange: e => { p[catKey] = e.target.value; } }, cats.map(c => h('option', { value: c.id, selected: c.id === p[catKey] }, `${c.icon} ${c.name}`)))); catF.hidden = !!p.local;
    const manual = h('div'), drawQ = () => manual.replaceChildren(...(t && typeof p.rule === 'object' ? [h('div', { class: 'field' }, h('span', null, 'この旅行だけ数を変える'), h('div', { class: 'row' }, seg([[0, '計算どおり'], [1, '自分で決める']], p.q ? 1 : 0, v => { p.q = v ? calcQty(p.rule, t) : 0; drawQ(); }), p.q ? stepper(p.q, 1, v => { p.q = v; }, '個数') : ''))] : []));
    const rule = ruleInput(p.rule, t, r => { const was = typeof p.rule; p.rule = r; if (typeof r !== 'object') p.q = 0; if (was !== typeof r) drawQ(); }); drawQ();
    const size = sizeInput(i, t, p), p0 = structuredClone(p);
    const save = () => {
      p.name = p.name.trim(); if (!p.name) return toast('名前を入れてください');
      if (!p.local && !p[catKey]) p[catKey] = cats[0]?.id || '';
      const moved = !!p.local !== !!i.local || p[catKey] !== (i[catKey] || '');
      const now = S.get(i.id), ch = Object.fromEntries(Object.entries(p).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(p0[k]))); // 直した所だけ書く。開いているあいだに同期で届いた変更を消さない
      const base = now && !now.del ? now : i, out = [{ ...base, ...ch, o: moved ? nextO(S.all(i.k, x => (!t || x.trip === t.id) && !!x.local === !!p.local && (p.local || x[catKey] === p[catKey]))) : base.o }];
      S.put(...out); close();
    };
    const del = ids => { const un = S.remove(ids); close(); alsoTrip([i], [], `「${i.name}」を消しました`, un); };
    return [field('名前', h('input', { type: 'text', value: p.name, oninput: e => { p.name = e.target.value; } })), h('div', { class: 'field' }, h('span', null, 'どこで用意するか'), seg([[0, '日本で用意'], [1, '現地で買う']], p.local, v => { p.local = v; catF.hidden = !!v; })), catF, rule, manual, size,
      h('button', { class: 'btn main wide', onclick: save }, '保存する'), t ? '' : h('button', { class: 'btn danger wide', onclick: () => del([i.id]) }, '初期リストから消す')];
  });
}
function addSheet(t) {
  const cats = S.all('cat', c => !S.get(`${t.id}:${c.id}`)), pick = new Set(), names = new Set(S.all('it', i => i.trip === t.id && !i.local).map(i => i.name)), tpls = c => S.all('tpl', x => x.cat === c.id && !x.local && !x.off);
  sheet('アクティビティの追加', close => {
    const save = h('button', { class: 'btn main wide', disabled: true, onclick: () => {
      const out = [];
      for (const c of cats) if (pick.has(c.id)) { const tc = `${t.id}:${c.id}`; out.push({ id: tc, k: 'tc', trip: t.id, cat: c.id, name: c.name, icon: c.icon, o: c.o }); for (const x of tpls(c)) if (!names.has(x.name)) names.add(x.name), out.push(fromTpl(t.id, tc, x)); }
      S.put(...out); close(); render(); toast(`${cats.filter(c => pick.has(c.id)).map(c => c.name).join('・')}を足しました`, () => { S.remove(out.map(r => r.id)); render(); });
    } }, '追加する');
    return [GROUPS.concat([...new Set(cats.map(c => c.g))].filter(g => !GROUPS.includes(g))).filter(g => cats.some(c => c.g === g)).map(g => h('section', { class: 'plain' }, h('h2', null, g), h('div', { class: 'cats' }, cats.filter(c => c.g === g).map(c => h('label', { class: 'cat' }, h('input', { type: 'checkbox', onchange: e => { e.target.checked ? pick.add(c.id) : pick.delete(c.id); save.disabled = !pick.size; save.textContent = pick.size ? `${pick.size}つ追加する` : '追加する'; } }), h('span', null, h('i', null, c.icon), h('b', null, c.name), h('small', null, tpls(c).filter(x => !names.has(x.name)).length + '件'))))))),
      h('button', { class: 'btn wide', onclick: () => { close(); catSheet(null, t); } }, '一覧にないものを自分で作る'), h('button', { class: 'btn wide', onclick: () => { close(); pasteSheet(t); } }, 'Claudeの返事を貼り付けて足す'), h('div', { class: 'stick' }, save)];
  });
}
function catSheet(c, trip) {
  const p = { name: c?.name || '', icon: c?.icon || '📦', g: c?.g || '活動/アイテム', on: c?.on || 0 };
  sheet(c ? 'カテゴリを直す' : trip ? '自分で作る' : 'カテゴリを足す', close => {
    return [h('div', { class: 'two' }, field('名前', h('input', { type: 'text', value: p.name, oninput: e => { p.name = e.target.value; } })), field('絵文字', h('input', { type: 'text', value: p.icon, maxlength: 8, oninput: e => { p.icon = e.target.value; } }))),
      trip ? '' : field('グループ', h('select', { onchange: e => { p.g = e.target.value; } }, GROUPS.map(g => h('option', { value: g, selected: g === p.g }, g)))),
      trip ? '' : h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: !!p.on, onchange: e => { p.on = e.target.checked ? 1 : 0; } }), '新しい旅行で最初から選んでおく'),
      h('button', { class: 'btn main wide', onclick: () => {
        p.name = p.name.trim(); if (!p.name) return toast('名前を入れてください'); p.icon = p.icon.trim() || '📦';
        const id = c?.id || S.uid(), up = k => nextO(S.all(k, x => (x.cat || x.id) !== 'cat-todo' && (k === 'cat' || x.trip === trip.id))), o = c?.o ?? up('cat'), out = []; // ToDo はいちばん下のまま
        if (!trip) out.push({ ...(c || {}), ...p, id, k: 'cat', o });
        if (trip) out.push({ id: `${trip.id}:${id}`, k: 'tc', trip: trip.id, cat: id, name: p.name, icon: p.icon, o: Math.max(o, up('tc')) });
        S.put(...out); close(); if (!c && !trip) alsoTrip([], out, '', () => S.remove([id]));
      } }, '保存する'),
      c ? h('button', { class: 'btn danger wide', onclick: () => { const kids = S.all('tpl', t => t.cat === c.id && !t.local), un = S.remove([c.id, ...kids.map(t => t.id)]); close(); alsoTrip([c], [], `「${c.name}」と中の項目を消しました`, un, kids); } }, 'カテゴリと中の項目を消す') : '',
      c ? h('p', { class: 'note' }, '名前や絵文字を変えても、作成済みの旅行は変わりません。') : ''];
  });
}

/* ---------- まとめて足す（Claude連携） ---------- */
const FORMAT = '書き方：\n・カテゴリは「# 服」のように#で始める\n・項目は1行に1つ「- 名前」\n・個数は「- 靴 ×2」、日数で増えるものは「- 下着 1日1つ」「- ズボン 3日に1つ」、旅先で洗濯するものは最後に「洗濯」を付けて「- 靴下 1日1つ 洗濯」\n・旅先で買うものは「# 現地で買うもの」の下に書く\n・リスト以外の説明は書かない';
function listText(t) {
  const cs = t ? S.all('tc', x => x.trip === t.id) : S.all('cat'), its = t ? S.all('it', i => i.trip === t.id) : S.all('tpl', i => !i.off), k = t ? 'tc' : 'cat';
  const l = i => `- ${i.name}${typeof i.rule === 'object' ? ' ' + (i.rule.per > 1 ? `${i.rule.per}日に1つ` : '1日1つ') + (i.rule.plus ? `＋予備${i.rule.plus}` : '') + (i.rule.wash ? ' 洗濯' : '') : i.rule > 1 ? ` ×${i.rule}` : ''}`;
  return [...cs.map(c => [`# ${c.name}`, ...its.filter(i => !i.local && i[k] === c.id).map(l)].join('\n')), ['# 現地で買うもの', ...its.filter(i => i.local).map(l)].join('\n')].join('\n\n');
}
async function copy(text, msg) { try { await navigator.clipboard.writeText(text); toast(msg); } catch { sheet('コピーしてください', () => h('textarea', { rows: 12, readonly: true, onfocus: e => e.target.select() }, text)); } }
// 変更の入ったリンクで開いたとき。必ず中身を見せて、押されてから入れる
function openLink() {
  const [p, id, act, data] = location.hash.slice(1).split('/'); if (p !== 'trip' || act !== 'add') return;
  const t = S.get(id), o = readLink(data || ''); history.replaceState(null, '', location.pathname + (t ? '#trip/' + id : '')); page = ''; render();
  if (!t) return toast('この端末にその旅行がまだありません。先に同期してから、もう一度リンクを開いてください');
  if (!o) return toast('リンクが途中で切れているようです');
  const c = linkChanges(S.recs, t, o, () => S.uid()); if (!c.text.length) return toast('このリンクの変更は、もう入っています');
  sheet(`${t.name}に入れる変更`, close => [h('ul', { class: 'chg' }, c.text.map(x => h('li', null, x))), h('div', { class: 'stick' }, h('button', { class: 'btn main wide', onclick: () => {
    const old = c.put.map(r => S.get(r.id)).filter(Boolean), add = c.put.filter(r => !S.get(r.id)).map(r => r.id);
    S.put(...c.put); close(); render(); toast(`${c.text.length}件を入れました`, () => { S.remove(add); if (old.length) S.put(...old); render(); });
  } }, `${c.text.length}件を入れる`))]);
}
function pasteSheet(t) {
  sheet(t ? 'まとめて足す' : '初期リストにまとめて足す', close => {
    const key = t ? 'tc' : 'cat', kind = t ? 'it' : 'tpl', ta = h('textarea', { rows: 7, placeholder: '# 服\n- 下着 1日1つ\n- セーター ×2\n\n# 現地で買うもの\n- 洗剤', 'aria-label': '貼り付ける文章' }), pv = h('div'), btn = h('button', { class: 'btn main wide', disabled: true }, '足す');
    let got = [];
    const cats = () => (t ? S.all('tc', x => x.trip === t.id) : S.all('cat')), exist = () => S.all(kind, i => !t || i.trip === t.id);
    const count = () => { const n = got.filter(g => g.on).length; btn.disabled = !n; btn.textContent = n ? `${n}件を足す` : '足す'; };
    ta.oninput = () => {
      const ex = exist(), seen = new Set(); got = parseItems(ta.value).map(g => { const dup = ex.some(i => i.name === g.name) || seen.has(g.name); seen.add(g.name); return { ...g, dup, on: !dup }; });
      const heads = [...new Set(got.map(g => (g.local ? '🛒 現地で買うもの' : g.cat || 'その他')))];
      pv.replaceChildren(...heads.map(hd => h('div', null, h('h3', null, hd), h('div', { class: 'chips' }, got.filter(g => (g.local ? '🛒 現地で買うもの' : g.cat || 'その他') === hd).map(g => h('label', { class: 'chip' }, h('input', { type: 'checkbox', checked: g.on, onchange: e => { g.on = e.target.checked; count(); } }), h('span', null, g.name, h('small', null, [ruleText(g.rule), g.dup && 'もうあります'].filter(Boolean).join('・')))))))));
      count();
    };
    btn.onclick = () => {
      const out = [], made = {}; let k = Date.now() / 1e6;
      const catId = name => {
        name ||= 'その他'; const c = cats().find(c => c.name === name) || made[name]; if (c) return c.id;
        const m = S.all('cat').find(c => c.name === name), cid = m?.id || S.uid() + out.length, base = { name, icon: m?.icon || '📦', o: Math.max(nextO(cats()), nextO(S.all('cat'))) + Object.keys(made).length };
        made[name] = t ? { id: `${t.id}:${cid}`, k: 'tc', trip: t.id, cat: cid, ...base } : { id: cid, k: 'cat', g: '活動/アイテム', on: 0, ...base };
        out.push(made[name]); return made[name].id;
      };
      const last = Math.max(0, ...exist().map(i => i.o || 0));
      got.filter(g => g.on).forEach((g, n) => out.push({ id: S.uid() + n, k: kind, ...(t ? { trip: t.id, done: 0 } : {}), [key]: g.local ? '' : catId(g.cat), name: g.name, rule: g.rule, local: g.local ? 1 : 0, o: last + 1 + n }));
      const n = got.filter(g => g.on).length; S.put(...out); close(); const msg = `${n}件を足しました`, un = () => S.remove(out.map(r => r.id)); if (t) toast(msg, un); else alsoTrip([], out, msg, un);
    };
    const about = t ? `${t.name}、${t.start}〜${t.end}（${stay(t)}${t.wash ? `、洗濯して${t.wash}日分で回す` : ''}）` : '';
    return [h('p', null, 'Claudeとの会話で決まったものを、ここに貼り付けて足せます。'),
      h('button', { class: 'btn wide', onclick: () => copy(`${t ? `旅行：${about}\n` : ''}ここまでの会話で決まった持ち物のうち、下の「今のリスト」にないものだけを、次の書き方で出してください。\n\n${FORMAT}\n\n今のリスト：\n${listText(t)}`, 'コピーしました。Claudeのチャットに貼ってください') }, '① Claudeへの頼み方をコピー'), field('② Claudeの返事を貼り付け', ta), pv, btn];
  });
}

/* ---------- カバン ---------- */
const L1 = x => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10), kg = g => (g / 1000).toFixed(1);
const tripBags = t => (t.bags || []).map(S.get).filter(Boolean);
// ToDo は荷物ではないので、カバンの計算にも個数にも入れない
const isTodo = i => /:cat-todo$/.test(i.tc || '');
const tripPlan = t => K.plan(S.all('it', i => i.trip === t.id && !i.local && !isTodo(i)), t, tripBags(t));
const bagSub = b => `${K.KINDS[b.kind]}・${b.vol ? '' : '約'}${L1(K.litres(b))}L`;
const bagChip = (b, set, on) => h('label', { class: 'cat' }, h('input', { type: 'checkbox', checked: set.has(b.id), onchange: e => { e.target.checked ? set.add(b.id) : set.delete(b.id); on?.(); } }), h('span', null, h('i', null, b.icon), h('b', null, b.name), h('small', null, bagSub(b))));
const numIn = (val, ph, on, step = 'any') => h('input', { type: 'number', inputmode: 'decimal', min: 0, step, value: val || val === 0 ? val : '', placeholder: ph, oninput: e => on(e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0)) });
function sizeInput(i, t, p) {
  const e = K.estimate(i), d = K.estimate({ name: i.name }); Object.assign(p, { v: i.v, g: i.g }); if (t) Object.assign(p, { bag: i.bag || '', worn: i.worn ?? undefined });
  const worn0 = Math.min(i.worn ?? (e.wear ? 1 : 0), t ? itemQty(i, t) : 1);
  return h('details', { class: 'more-in' }, h('summary', null, 'カバンに入れるとき'), h('div', { class: 'two' }, field('1つの大きさ（L）', numIn(i.v, '目安 ' + d.v, x => { p.v = x; })), field('1つの重さ（g）', numIn(i.g, '目安 ' + d.g, x => { p.g = x; }))),
    h('small', null, '1Lは牛乳パック1本分。空のままなら目安で計算します。'),
    t ? [field('入れるカバン', h('select', { onchange: x => { p.bag = x.target.value; } }, h('option', { value: '' }, 'おまかせ'), tripBags(t).map(b => h('option', { value: b.id, selected: b.id === i.bag }, b.name)))),
      h('div', { class: 'field' }, h('span', null, '着ていく・身につける数'), stepper(worn0, 0, v => { p.worn = v; }, '着ていく数'))] : '');
}
function packCard(t) {
  if (!tripBags(t).length) return h('button', { class: 'bagcard', onclick: () => go('pack/' + t.id) }, h('i', null, '🧳'), h('span', null, h('b', null, 'カバンを選ぶ'), h('small', null, '全部入るか、何を削るかを見られます')), chev());
  const p = tripPlan(t), v = K.verdict(p);
  return h('button', { class: 'bagcard ' + v.level, onclick: () => go('pack/' + t.id) }, h('i', null, '🧳'), h('span', null, h('b', null, headline(v, p)), h('small', null, `お土産に使える空き 約${L1(v.free)}L`)), chev());
}
const headline = (v, p) => (v.over.length ? `入りきりません（約${L1(v.over.reduce((s, o) => s + o.used - o.cap, 0))}L 多い）` : p.lost.length ? '入れるカバンがないものがあります' : v.heavy.length ? `重さがこえます（${kg(v.heavy.reduce((s, o) => s + o.g - o.bag.limit * 1000, 0))}kg 多い）` : v.tight.length ? `入りますが、空きが目標より約${L1(v.tight.reduce((s, o) => s + o.used - o.target, 0))}L 少ないです` : 'きれいに入る見込みです');
const ACT = {
  wear: ['着ていく', r => ({ worn: (r.i.worn ?? 0) + 1 })], local: ['現地で買う', () => ({ local: 1 })],
  less: ['1つ減らす', r => (typeof r.i.rule === 'object' ? { q: r.n - 1 } : { rule: r.n - 1 })], leave: ['置いていく', null],
};
function vPack(t) {
  bar('カバン', 'trip/' + t.id, syncBtn());
  const bags = S.all('bag'), sel = new Set((t.bags || []).filter(S.get));
  const save = p => { S.patch(t.id, p); render(); };
  const head = h('p', { class: 'sub' }, `${t.name}・${stay(t)}`);
  if (!bags.length) return [head, h('p', { class: 'empty' }, '持っていくカバンを登録すると、持ち物が入るかを見積もれます。'), h('button', { class: 'btn main wide', onclick: () => go('bags/' + t.id) }, 'カバンを登録する')];
  const choose = h('section', { class: 'plain' }, h('div', { class: 'cats one' }, bags.map(b => bagChip(b, sel, () => save({ bags: bags.map(b => b.id).filter(i => sel.has(i)) })))), h('button', { class: 'btn', onclick: () => go('bags/' + t.id) }, 'カバンを登録・直す'));
  if (!sel.size) return [head, choose, h('p', { class: 'empty' }, '今回持っていくカバンを選んでください。')];
  const p = tripPlan(t), v = K.verdict(p), sug = K.suggest(p), liquid = p.rows.filter(r => r.e.liquid && r.packed && r.at && r.at.bag.kind !== 'c'), spare = t.spare ?? 30;
  const apply = s => { const old = s.r.i, [label, fn] = ACT[s.act]; const un = fn ? (S.put({ ...old, ...fn(s.r) }), () => S.put(old)) : S.remove([old.id]); render(); toast(`「${old.name}」：${label}`, un); };
  const one = o => {
    const b = o.bag, pc = Math.round(o.used / o.cap * 100) || 0, big = K.sum3Max(b), over = o.used > o.cap + .05, bank = o.rows.filter(r => r.e.bank && b.kind === 'c');
    return h('section', { class: 'card pad' }, h('div', { class: 'bagh' }, h('i', null, b.icon), h('div', null, h('h3', null, b.name), h('small', null, bagSub(b) + (K.sum3(b) && b.kind === 'c' ? `・三辺${K.sum3(b)}cm` : ''))), h('b', null, pc + '%')),
      h('div', { class: 'meter' + (over ? ' no' : o.used > o.target + .05 ? ' warn' : ''), role: 'img', 'aria-label': `${pc}%使う` }, h('div', { style: `width:${Math.min(100, pc)}%` }), b.kind === 'c' && spare ? h('s', { style: `left:${100 - spare}%` }) : ''),
      h('p', null, `約${L1(o.used)}L ／ きれいに入る量 ${L1(o.cap)}L`, h('br'), `カバンごと約${kg(o.g)}kg`, b.limit ? (o.g > b.limit * 1000 ? h('span', { class: 'err' }, `（上限${b.limit}kgを超えます）`) : `（上限${b.limit}kgまで あと${kg(b.limit * 1000 - o.g)}kg）`) : ''),
      bank.length ? h('p', { class: 'err' }, `${bank.map(r => r.i.name).join('・')}は預けられません。機内に持ち込むカバンへ移してください。`) : '',
      b.kind === 'c' && big > 158 ? h('p', { class: 'note' }, `拡張すると三辺合計が約${big}cmになりそうです。158cmまでの航空会社が多いので、帰りに広げる前に確かめてください。`) : '',
      h('details', { 'data-k': 'bag-' + b.id }, h('summary', null, `中身 ${o.rows.length}件`), h('div', null, o.rows.sort((x, y) => y.v - x.v).map(r => h('button', { class: 'inrow', onclick: () => itemSheet(r.i, t) }, h('span', null, r.i.name + (r.packed > 1 ? ` ×${r.packed}` : '')), h('small', null, `${r.e.known ? '' : '？'}${L1(r.v)}L・${Math.round(r.g)}g`))))));
  };
  return [head,
    h('section', { class: 'card pad verdict ' + v.level, role: 'status' }, h('h2', null, headline(v, p)), h('p', null, `お土産に使える空きは 約${L1(v.free)}L`, v.kg != null ? `、重さはあと約${v.kg.toFixed(1)}kg` : '', '。', v.extra ? `カバンを拡張すれば、さらに約${L1(v.extra)}L。` : ''), h('small', null, 'カバンの容量の85%を「きれいに入る量」とした見積もりです。')),
    h('section', { class: 'plain' }, h('h2', null, '持っていくカバン'), choose, h('div', { class: 'field' }, h('span', null, '行きに空けておく割合（預けるカバン）'), h('div', { class: 'row' }, seg([[0, '0%'], [20, '20%'], [30, '30%'], [40, '40%'], [50, '50%']], spare, x => save({ spare: x }))))),
    p.bags.map(one),
    p.lost.length ? h('p', { class: 'err' }, `入れるカバンがないもの：${p.lost.map(r => r.i.name).join('、')}`) : '',
    liquid.length ? h('p', { class: 'note' }, `機内に持ち込む液体：${liquid.map(r => r.i.name).join('、')}。国際線では100ml以下の容器で、1Lの透明な袋に入る分だけです。`) : '',
    sug.length ? h('section', { class: 'card pad' }, h('h3', null, v.level === 'ok' ? 'もっと空けるなら' : '削るならこのあたり'), h('div', null, sug.map(s => h('div', { class: 'sugrow' }, h('span', null, h('b', null, s.r.i.name + (s.r.n > 1 ? ` ×${s.r.n}` : '')), h('small', null, `約${L1(s.v)}L・${Math.round(s.g)}g 空く`)), h('button', { class: 'btn', onclick: () => apply(s) }, ACT[s.act][0])))), h('small', null, 'チェックを付けた（もう入れた）ものは出しません。')) : '',
    h('button', { class: 'btn main wide', onclick: () => copy(packText(t, p, v), 'コピーしました。Claudeのチャットに貼ってください') }, 'Claudeに相談する文章をコピー'),
    h('details', { class: 'card pad' }, h('summary', null, `着ていくのでカバンに入れない物 ${p.worn.length}件`), h('p', null, p.worn.map(r => r.i.name).join('、') || 'なし')),
    p.unknown.length ? h('section', { class: 'card pad' }, h('h3', null, '大きさがわからないもの'), h('p', { class: 'note' }, '仮に0.3L・100gで計算しています。大きいものは、タップして入れてください。'), h('div', { class: 'chips' }, p.unknown.map(r => h('button', { class: 'btn', onclick: () => itemSheet(r.i, t) }, r.i.name)))) : ''];
}
function packText(t, p, v) {
  const row = r => `- ${r.i.name}${r.packed > 1 ? ` ×${r.packed}` : ''}（約${L1(r.v)}L・${Math.round(r.g)}g${r.e.known ? '' : '・大きさ不明'}）`, wx1 = wx[t.id]?.days;
  return [`${t.name}への旅行（${t.start}〜${t.end}、${stay(t)}${t.wash ? `、洗濯して${t.wash}日分で回す` : ''}）の荷物を一緒に考えてください。`,
    `お土産を持って帰りたいので、預けるカバンは行きに${t.spare ?? 30}%空けておきたいです。`, wx1?.length ? `現地の気温：${Math.round(Math.min(...wx1.map(d => d.min)))}〜${Math.round(Math.max(...wx1.map(d => d.max)))}℃` : '',
    `今の見積もり：${headline(v, p)}。お土産に使える空きは約${L1(v.free)}L${v.kg != null ? `・${v.kg.toFixed(1)}kg` : ''}。`,
    ...p.bags.map(o => `\n## ${o.bag.name}（${bagSub(o.bag)}${K.sides(o.bag) ? `・${o.bag.dims.join('×')}cm` : ''}）\n約${L1(o.used)}L / きれいに入る量${L1(o.cap)}L、カバンごと約${kg(o.g)}kg${o.bag.limit ? ` / 上限${o.bag.limit}kg` : ''}\n${o.rows.map(row).join('\n')}`),
    `\n## 着ていく・身につける\n${p.worn.map(r => '- ' + r.i.name).join('\n')}`, `\n## 現地で買う\n${S.all('it', i => i.trip === t.id && i.local).map(i => '- ' + i.name).join('\n')}`,
    '\n教えてほしいこと：\n1. 削る・減らす・着ていく・現地で買うとよいものを、理由つきで優先順に\n2. 足りないもの、重なっているもの\n3. どのカバンのどこに何を入れるか\n大きさは目安なので、おかしいものがあれば指摘してください。'].filter(Boolean).join('\n');
}
function vBags(back) {
  bar('カバンの登録', back ? 'pack/' + back : 'settings');
  const bags = S.all('bag'), add = l => { S.put(...l); const t = back && S.get(back); if (t) S.patch(t.id, { bags: [...new Set([...(t.bags || []), ...l.map(b => b.id)])] }); render(); };
  const cand = SEED_BAGS.map((b, i) => ({ ...b, id: 'bag-seed-' + i, k: 'bag', o: i + 1 })).filter(b => !S.get(b.id));
  return [bags.map(b => h('button', { class: 'bagcard', onclick: () => bagSheet(b) }, h('i', null, b.icon), h('span', null, h('b', null, b.name), h('small', null, bagSub(b) + (b.w ? `・${b.w}kg` : ''))), '✎')),
    h('button', { class: 'btn main wide', onclick: () => bagSheet(null, add) }, '＋ カバンを登録する'),
    cand.length ? h('section', { class: 'card pad' }, h('h3', null, '候補から登録'), h('div', null, cand.map(b => h('div', { class: 'sugrow' }, h('span', null, h('b', null, b.name), h('small', null, bagSub(b))), h('button', { class: 'btn', onclick: () => add([b]) }, '登録')))), cand.length > 1 ? h('button', { class: 'btn', onclick: () => add(cand) }, 'まとめて登録') : '') : ''];
}
function bagSheet(b, add) {
  const p = { name: '', icon: '👜', kind: 'c', vol: 0, volMax: 0, dims: [0, 0, 0], sum: 0, w: 0, limit: 23, ...(b || {}) }; p.dims = [...(p.dims || [0, 0, 0])];
  sheet(b ? 'カバンを直す' : 'カバンを登録する', close => {
    const lim = numIn(p.limit, 'なし', x => { p.limit = x || 0; });
    return [h('div', { class: 'two' }, field('名前', h('input', { type: 'text', value: p.name, oninput: e => { p.name = e.target.value; } })), field('絵文字', h('input', { type: 'text', value: p.icon, maxlength: 8, oninput: e => { p.icon = e.target.value; } }))),
      h('div', { class: 'field' }, h('span', null, '使い方'), seg(Object.entries(K.KINDS), p.kind, v => { p.kind = v; if (!b) { p.limit = v === 'c' ? 23 : 0; lim.value = p.limit || ''; } })),
      h('div', { class: 'two' }, field('容量（L）', numIn(p.vol, 'わからなければ空', x => { p.vol = x || 0; })), field('拡張したときの容量（L）', numIn(p.volMax, 'なし', x => { p.volMax = x || 0; }))),
      h('div', { class: 'field' }, h('span', null, '大きさ（cm）'), h('div', { class: 'three' }, ['縦', '横', '厚み'].map((n, k) => { const x = numIn(p.dims[k], n, v => { p.dims[k] = v || 0; }); x.setAttribute('aria-label', n); return x; }))),
      field('三辺合計（cm・キャスターも含む）', numIn(p.sum, '空なら縦横厚みの合計', x => { p.sum = x || 0; })),
      h('div', { class: 'two' }, field('カバンの重さ（kg）', numIn(p.w, '0', x => { p.w = x || 0; })), field('重さの上限（kg・中身ごと）', lim)), h('small', null, '上限は航空会社や運賃で違います。予約の画面で確かめて入れてください。'),
      h('button', { class: 'btn main wide', onclick: () => {
        p.name = p.name.trim(); if (!p.name) return toast('名前を入れてください'); if (!K.litres(p)) return toast('容量か、縦・横・厚みを入れてください'); p.icon = p.icon.trim() || '👜';
        const r = { ...p, id: b?.id || S.uid(), k: 'bag', o: b?.o ?? nextO(S.all('bag')) }; b ? S.put(r) : add([r]); close();
      } }, '保存する'), b ? h('button', { class: 'btn danger wide', onclick: () => { const un = S.remove([b.id]); close(); toast(`「${b.name}」を消しました`, un); } }, 'このカバンを消す') : ''];
  });
}

/* ---------- 初期リスト ---------- */
function vMaster(id) {
  const tpls = x => S.all('tpl', t => (x === 'local' ? t.local : t.cat === x && !t.local)), cats = S.all('cat');
  if (id === 'local' || S.get(id)) return vMasterCat(id, tpls(id));
  bar('初期リストの編集', '', syncBtn(), h('button', { class: 'ic', 'aria-label': 'カテゴリを足す', onclick: () => catSheet(null) }, svgIc('plus')));
  const line = (x, icon, name, sub, l, n) => { const a = tpls(x), on = a.filter(t => !t.off).length; const el = h('div', { class: 'mrow', 'data-sort': '' }, h('button', { class: 'nm', onclick: () => go('master/' + x) }, h('i', null, icon), h('span', null, h('b', null, name), h('small', null, `${on}件${a.length > on ? `（ほかに候補${a.length - on}件）` : ''}${sub}`))), x === 'local' ? '' : h('button', { class: 'ic', 'aria-label': `${name}のメニュー`, onclick: () => catSheet(S.get(x)) }, svgIc('dots')), chev(), l ? grip(() => el, l, n, cats) : ''); return x === 'local' ? el : swipe(hold(el, l, n, cats), () => drop(S.get(x), a)); };
  const off = S.all('tpl', x => x.off && !x.local && S.get(x.cat));
  const gone = () => [...defaults().values()].filter(r => r.k === 'cat' && !S.get(r.id));
  return [
    off.length ? h('button', { class: 'btn line wide', onclick: () => { S.put(...off.map(x => ({ ...x, off: 0 }))); render(); toast(`候補${off.length}件を入れました`, () => { S.put(...off); render(); }); } }, `候補も全部入れる（${off.length}件）`) : '',
    h('div', { class: 'card rows' }, cats.map((c, n, l) => line(c.id, c.icon, c.name, c.on ? '・いつも選ぶ' : '', l, n))),
    h('div', { class: 'card' }, line('local', '🛒', '現地で買うもの', '')),
    gone().length ? h('button', { class: 'btn line wide', onclick: () => backSheet(gone()) }, '消したカテゴリを戻す') : '',
    h('button', { class: 'btn line wide', onclick: () => pasteSheet(null) }, 'まとめて足す')];
}
function backSheet(list) {
  sheet('消したカテゴリを戻す', close => [h('p', null, '選ぶと、最初の持ち物といっしょに戻ります。'), h('div', { class: 'chips' }, list.map(c => h('button', { class: 'btn', onclick: () => {
    const out = [...defaults().values()].filter(r => r.id === c.id || (r.k === 'tpl' && r.cat === c.id && !S.get(r.id)));
    S.put(...out); close(); alsoTrip([], out, `「${c.name}」を戻しました`, () => S.remove(out.map(r => r.id)));
  } }, `${c.icon} ${c.name}`)))]);
}
function vMasterCat(id, list) {
  const c = S.get(id), isL = id === 'local';
  bar(isL ? '現地で買うもの' : `${c.icon} ${c.name}`, 'master', syncBtn(), isL ? '' : h('button', { class: 'syncb ok', onclick: () => catSheet(c) }, '編集'));
  const row = (i, n) => { const el = h('div', { class: 'item' + (i.off ? ' off' : ''), 'data-sort': '' },
    h('button', { class: 'chk', role: 'checkbox', 'aria-checked': String(!i.off), 'aria-label': i.name + 'を有効にする', 'data-chk': i.id, onclick: () => { S.patch(i.id, { off: i.off ? 0 : 1 }); render(); document.querySelector(`[data-chk="${i.id}"]`)?.focus({ preventScroll: true }); } }, h('span', null, '✓')),
    h('button', { class: 'nm', onclick: () => itemSheet(i) }, h('span', null, i.name), h('small', null, ruleText(i.rule))),
    grip(() => el, list, n)); return swipe(hold(el, list, n), () => drop(i)); };
  const inp = h('input', { type: 'text', placeholder: '持ち物の追加…', 'aria-label': '持ち物の追加', enterkeyhint: 'done', 'data-add': id });
  return [h('section', { class: 'sect' }, h('div', { class: 'rows' }, list.map(row)), h('form', { class: 'add', onsubmit: e => {
    e.preventDefault(); const got = parseItems(inp.value); if (!got.length) return; inp.value = ''; let o = nextO(list);
    const out = got.filter((g, i) => got.findIndex(x => sameItem(x, g)) === i).map(g => ({ id: S.uid(), k: 'tpl', cat: isL ? '' : id, name: g.name, rule: g.rule, local: isL ? 1 : 0, o: o++ }));
    S.put(...out); render(); document.querySelector('[data-add]')?.focus({ preventScroll: true }); alsoTrip([], out, '', () => S.remove(out.map(r => r.id)));
  } }, plus(inp), inp, h('button', { class: 'btn', type: 'submit' }, '足す'))),
    h('p', { class: 'note' }, '左にスワイプすると消せます。丸をタップすると、有効・無効が切り替わります。無効のものは候補として残り、旅行には入りません。名前をタップすると、直したり消したりできます。消す・足すときは、直近の旅行にも反映するか聞きます。')];
}

/* ---------- 設定・同期 ---------- */
let syncing = false, syncErr = '', syncT;
let checkT;
async function doSync(loud, quiet) {
  if (syncing || !Y.ready()) return; syncing = true; if (!quiet) render(); const was = syncErr; let fresh = !quiet;
  // 書いた直後に、もう1台が古い内容で上書きすることがある。少し待って見に行き、消えていたら入れ直す（同時にならないよう、待ち時間は端末ごとにずらす）
  try { const r = await Y.sync(); syncErr = ''; if (r.changed) fresh = true; clearTimeout(checkT); if (r.wrote) checkT = setTimeout(() => (busyTyping() ? later() : doSync(false, true)), 5000 + Math.random() * 5000); if (loud && r.ok) toast('同期しました'); } catch (e) { syncErr = e.message; if (loud) toast('同期できませんでした。変更は端末に残っています'); }
  syncing = false; if ((fresh || syncErr !== was) && !busyTyping()) render(); // 見に行っただけで何も変わらなければ、描き直さない
  if (!syncErr && Y.dirty()) later(); // 同期しているあいだの変更を送る
}
const busyTyping = () => dragging || swiping || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && (document.activeElement.value || /^#(new|edit)/.test(location.hash));
const later = () => { clearTimeout(syncT); syncT = setTimeout(() => (busyTyping() ? later() : doSync()), 3000); };
function importFile() {
  const f = h('input', { type: 'file', accept: '.json,application/json' });
  f.onchange = async () => { try { const m = Y.absorb(Y.parseDump(await f.files[0].text())); Y.markDirty(); later(); render(); toast(`${m.take.length}件の記録を取り込みました`); } catch (e) { toast('読み込めませんでした：' + e.message); } };
  f.click();
}
// いま使っている sw.js 自身に、必要なファイルが全部そろっているかを聞く
function offline() {
  const c = navigator.serviceWorker?.controller; if (!c) return Promise.resolve('オフラインの準備中です。少し待って開き直してください');
  return new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = e => ok(`アプリの版：${e.data.v}・${e.data.ok ? 'オフラインで開けます' : 'オフラインの準備ができていません。電波のある所で、この画面を開き直してください'}`); setTimeout(() => ok('オフラインの準備を確かめられませんでした。開き直してください'), 15000); c.postMessage('ready', [ch.port2]); });
}
function vSettings() {
  bar('設定', '');
  const ver = h('p', { class: 'note' }); offline().then(x => { ver.textContent = x; });
  const s = settings(), last = Y.lastSync(), washBox = h('span'), dw = () => washBox.replaceChildren(...(settings().wash ? [stepper(settings().wash, 1, v => setSettings({ wash: v }), '用意する日数'), ' 日分を用意'] : [])); dw();
  const when = last ? new Date(last).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'まだ', btn = (x, f, k = '') => h('button', { class: 'btn wide ' + k, onclick: f }, x);
  const bk = () => [btn('バックアップを保存', () => { const a = h('a', { href: URL.createObjectURL(new Blob([Y.dump()], { type: 'application/json' })), download: `旅のパッキングリスト-${todayIso()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }), btn('バックアップを取り込む', importFile), h('p', { class: 'note' }, '今のデータに合流します。消した物は戻りません。')];
  const link = !Y.configured() ? h('p', null, 'Googleドライブとつなぐ準備がまだです。手順はREADME.mdにあります。それまでは下のバックアップで移せます。')
    : !Y.linked() ? [h('p', null, '自分のGoogleドライブに置いたファイル1つで、スマホとPCのデータをそろえます。このアプリが作ったファイル以外は見えません。'), btn('Googleドライブとつなぐ', login, 'main')]
      : [Y.ready() || !navigator.onLine ? h('p', null, navigator.onLine ? `自動で同期しています（最後：${when}）` : `オフラインです。つながったら同期します（最後：${when}）`) : [h('p', null, `Googleのログインが切れたので、同期が止まっています（最後：${when}）`), btn('ログインして同期を再開', login, 'main')], syncErr ? h('p', { class: 'err' }, syncErr) : '',
        h('details', null, h('summary', null, '同期の操作'), Y.ready() ? btn('今すぐ同期', () => doSync(true)) : '', bk(), btn('この端末の同期をやめる', () => { Y.unlink(); render(); toast('この端末の同期をやめました。データは残っています'); }))];
  return [h('section', { class: 'card pad set' }, h('h3', null, '同期'), link, Y.configured() && Y.linked() ? '' : h('details', null, h('summary', null, 'バックアップ'), bk())),
  h('section', { class: 'card pad set' }, h('h3', null, '画面の色'), seg([['', '自動'], ['light', 'ライト'], ['dark', 'ダーク']], window.theme(), v => window.theme(v))),
  h('details', { class: 'card set' }, h('summary', null, '新しい旅行のとき'), h('div', { class: 'in' }, h('div', { class: 'field' }, h('span', null, '洗濯'), h('div', { class: 'row' }, seg([[0, 'しない'], [1, 'する']], s.wash ? 1 : 0, v => { setSettings({ wash: v ? 4 : 0 }); dw(); }), washBox)),
    placeInput(s.home?.name || '', '', p => setSettings({ home: homeRec(p) }), '出発地', '例：東京', '候補を選ぶと、旅行先までの距離が出ます'))),
  badgeBox(),
  h('section', { class: 'card rows1' }, h('button', { class: 'setrow', onclick: () => go('bags') }, 'カバンの登録・変更', chev())),
  h('p', { class: 'note' }, '天気：Open-Meteo（CC BY 4.0）', h('br'), '地名と写真：Wikipedia / Wikimedia Commons'), ver];
}

/* ---------- 新しい版 ---------- */
// iPhoneのホーム画面のアプリは前の画面のまま再開するので、戻ってきたときにも新しい版を見に行く。
// 切りかわったら読み直す。ただし書きかけや操作の途中は待つ
const canReload = () => !S.pending() && /^#?$|^#(trip|master)/.test(location.hash) && !dragging && !swiping && !document.querySelector('dialog[open], .show')
  && ![...document.querySelectorAll('#app input:not([type=checkbox]), #app textarea')].some(e => e.value !== e.defaultValue);
function watchVersion() {
  const sw = navigator.serviceWorker; if (!sw) return;
  let had = !!sw.controller, timer;
  sw.addEventListener('controllerchange', () => { if (!had) { had = true; return; } timer ||= setInterval(() => { if (canReload()) { clearInterval(timer); location.reload(); } }, 500); });
  sw.register('sw.js').then(reg => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); })).catch(() => {});
}

/* ---------- 起動 ---------- */
(async () => {
  const back = Y.receive();
  try { await S.openStore(); } catch { $('#app').textContent = 'この端末に保存できないため開けません。プライベートブラウズを切って開き直してください。'; return; }
  S.hooks({ error: () => { toast('保存できませんでした。端末の空き容量を確かめてください'); if (!busyTyping()) still(); }, saved: () => { if (!busyTyping()) still(); }, change: () => { Y.markDirty(); later(); drawBadge(); } });
  addPackr();
  SEED_BAGS.forEach((b, i) => { const r = S.get('bag-seed-' + i); if (r?.name === OLD_BAG_NAMES[i]) S.patch(r.id, { name: b.name }); });
  addEventListener('hashchange', () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); view.q = null; view.qty = null; if (!location.hash.startsWith('#trip')) view.tab = 'home'; render(); openLink(); });
  // iPhoneは何もない所のタップで click が来ないので、触れた時点で閉じる。名前に触れたときは閉じるだけにして、編集は開かない
  let shutAt = 0;
  addEventListener('pointerdown', e => { const o = document.querySelector('.qty.open'); if (o && !o.contains(e.target)) { o.fold(); shutAt = e.target.closest?.('.item .nm') ? Date.now() : 0; } else shutAt = 0; }, true);
  addEventListener('click', e => { if (Date.now() - shutAt < 700 && e.target.closest?.('.item .nm')) { e.stopPropagation(); e.preventDefault(); } shutAt = 0; }, true);
  addEventListener('scroll', onScroll, { passive: true });
  setInterval(() => { if (shownNeed !== needLogin() && !busyTyping() && !document.querySelector('dialog[open]')) still(); }, 15000); // 開いたままログインが切れたときにも知らせる
  addEventListener('online', () => { for (const k in wx) if (!wx[k].days) delete wx[k]; doSync(); if (!busyTyping()) render(); }); addEventListener('offline', () => { if (!busyTyping()) render(); });
  document.addEventListener('visibilitychange', async () => { if (document.hidden) return; await S.reload().catch(() => {}); if (!busyTyping()) render(); if (Date.now() - Y.lastSync() > 6e4) doSync(); });
  render(); openLink();
  if (back && back !== 'ok') toast(back === 'access_denied' ? 'Googleドライブとつなぐのをやめました' : 'Googleのログインを確認できませんでした。もう一度お試しください');
  doSync(back === 'ok').then(() => { if (back === 'ok' && !syncErr && !S.all('trip').length) toast('つながりましたが、旅行のデータがまだありません。使っている端末でも「Googleドライブとつなぐ」を押してください'); });
  watchVersion();
})();
