import test from 'node:test';
import assert from 'node:assert/strict';
import { calcQty, itemQty, tripDays, mergeRecs, parseItems, addDays, distanceKm } from '../logic.js';
const trip = { start: '2026-12-28', end: '2027-01-04', wash: 0 };
test('日数は年をまたいでも数えられる', () => { assert.equal(tripDays(trip), 8); assert.equal(addDays('2026-12-31', 1), '2027-01-01'); });
test('日数から個数を出す・洗濯・予備・最大', () => {
  assert.equal(calcQty(3, trip), 3);
  assert.equal(calcQty({ per: 1, wash: 1 }, trip), 8);
  assert.equal(calcQty({ per: 1, wash: 1 }, { ...trip, wash: 4 }), 4);
  assert.equal(calcQty({ per: 1, wash: 0 }, { ...trip, wash: 4 }), 8);
  assert.equal(calcQty({ per: 3, wash: 1, plus: 1 }, trip), 4);
  assert.equal(calcQty({ per: 1, max: 5 }, trip), 5);
  assert.equal(itemQty({ rule: { per: 1 }, q: 2 }, trip), 2);
});
test('合流は新しいほうを採り、削除も伝わる', () => {
  const l = new Map([['a', { id: 'a', k: 'i', u: 5, ok: 1 }], ['b', { id: 'b', k: 'i', u: 1 }]]);
  const r = mergeRecs(l, [{ id: 'a', k: 'i', u: 3 }, { id: 'b', k: 'i', u: 2, del: 1 }, { id: 'c', k: 'i', u: 1 }, null, { id: 1 }]);
  assert.deepEqual(r.take.map(x => x.id), ['b', 'c']); assert.equal(r.ahead, true);
  assert.equal(mergeRecs(new Map([['a', { id: 'a', k: 'i', u: 1 }]]), [{ id: 'a', k: 'i', u: 1 }]).ahead, false);
});
test('貼り付けた文章を読む', () => {
  const p = parseItems('了解です。\n# 服\n- 下着 1日1つ 洗濯\n- ズボン 3日に1つ＋予備1\n- セーター ×2\n- 靴下（7足）\n【現地で買うもの】\n・洗剤\nトイレ：歯ブラシ、綿棒３、香水');
  const f = n => p.find(x => x.name === n);
  assert.equal(f('下着').rule.per, 1); assert.equal(f('下着').cat, '服'); assert.equal(f('下着').rule.wash, 1);
  assert.deepEqual(f('ズボン').rule, { per: 3, plus: 1, max: 0, wash: 0 });
  assert.equal(f('セーター').rule, 2); assert.equal(f('靴下').rule, 7);
  assert.equal(f('洗剤').local, true); assert.equal(f('綿棒').rule, 3); assert.equal(f('香水').cat, 'トイレ');
});
test('東京〜ローマの距離', () => { const d = distanceKm({ lat: 35.68, lon: 139.76 }, { lat: 41.89, lon: 12.48 }); assert.ok(d > 9700 && d < 10000); });
test('＋−で数を変える', async () => {
  const { withQty, itemQty } = await import('../logic.js'), t = { start: '2026-12-29', end: '2027-01-04', wash: 4 };
  assert.deepEqual(withQty({ rule: 1 }, t, 2), { rule: 2, q: 0 });
  assert.deepEqual(withQty({ rule: 1 }, t, 0), { rule: 1, q: 0 });
  const s = { rule: { per: 1, plus: 0, max: 0, wash: 1 } };
  assert.equal(itemQty({ ...s, ...withQty(s, t, 5) }, t), 5);
  assert.deepEqual(withQty({ ...s, q: 5 }, t, 4), { q: 0 });
});

test('2台とも初期リストのままなら、選んだ跡のあるほうにそろう', () => {
  const m = l => new Map(l.map(r => [r.id, r])), live = { id: 'c', k: 'cat', u: 1 }, gone = { id: 'c', k: 'cat', u: 1, del: 1 }, on = { id: 't', k: 'tpl', off: 0, u: 1 }, off = { ...on, off: 1 };
  assert.deepEqual(mergeRecs(m([gone, on]), [live, off]).take, [live, off]);
  assert.deepEqual(mergeRecs(m([live, off]), [gone, on]), { take: [], ahead: true });
  assert.deepEqual(mergeRecs(m([live, off]), [live, off]), { take: [], ahead: false });
});

test('使わないカテゴリは中の項目ごと消え、戻したものは消えない', async () => {
  const { defaults: D, dropRecords } = await import('../seeds.js'), m = D();
  const run = () => { const d = dropRecords(m); d.forEach(r => m.set(r.id, r)); return d; };
  const n = () => [...m.values()].filter(r => r.k === 'cat' && !r.del).length;
  assert.equal(n(), 31); assert.ok(run().length > 14); assert.equal(n(), 17); assert.equal(run().length, 0);
  assert.ok([...m.values()].filter(r => r.k === 'tpl' && !r.del && !r.local).every(r => !m.get(r.cat).del));
  D().forEach(r => { if (r.id === 'cat-baby' || r.cat === 'cat-baby') m.set(r.id, { ...r, u: Date.now() + 1e6 }); });
  assert.equal(run().length, 0); assert.equal(n(), 18);
});
test('はじめて開いた端末が先に同期しても、旅の見直しは止まらない', async () => {
  const { defaults: D, tuneRecords } = await import('../seeds.js'), m = D(), T = 'my5aq0zj38swnf', tc = T + ':cat-wear';
  [{ id: T, k: 'trip' }, { id: tc, k: 'tc', trip: T, cat: 'cat-wear' }, { id: 'a', k: 'it', trip: T, tc, name: 'ドレス' }, { id: 'b', k: 'it', trip: T, tc, name: 'スカート', done: 1 }].forEach(r => m.set(r.id, { ...r, u: 5 }));
  m.set('seed-tune-1', { id: 'seed-tune-1', k: 'mark', u: 1 });
  tuneRecords(m).forEach(r => m.set(r.id, r)); const has = n => [...m.values()].some(r => r.k === 'it' && !r.del && r.name === n);
  assert.ok(!has('ドレス') && has('スカート') && has('パスポート') && has('ニット帽')); assert.equal(tuneRecords(m).length, 0);
});
test('中身の見直しは一度だけで、後から直したものには触らない', async () => {
  const { defaults: D, tuneRecords } = await import('../seeds.js'), { estimate } = await import('../pack.js'), m = D();
  assert.equal(tuneRecords(m).length, 0);
  const on = c => [...m.values()].filter(r => r.k === 'tpl' && r.cat === c && !r.off && !r.del).map(r => r.name);
  assert.equal(on('cat-plane').length, 3); assert.ok(!on('cat-wear').includes('ドレス')); assert.ok(on('cat-abroad').includes('変換プラグ'));
  assert.deepEqual([...m.values()].filter(r => r.k === 'tpl' && !r.del && r.cat !== 'cat-todo' && !estimate(r).known).map(r => r.name), []);
  assert.ok(!m.has('seed-tune-1')); const x = [...m.values()].find(r => r.name === 'シャツ'); m.set(x.id, { ...x, name: 'カジュアルなシャツ', off: 0, u: Date.now() + 1e9 });
  assert.ok(!tuneRecords(m, true).some(r => r.id === x.id));
});

test('リンクの変更は一度だけ入り、チェックはそのまま残る', async () => {
  const { packLink, readLink, linkChanges } = await import('../logic.js'), t = { id: 't', k: 'trip', start: '2026-12-29', end: '2027-01-04', wash: 4 };
  const m = new Map([t, { id: 'cat-bus', k: 'cat', name: 'バス', icon: '🚌', o: 10 }, { id: 'tc', k: 'tc', trip: 't', name: '服' }, { id: 'a', k: 'it', trip: 't', tc: 'tc', name: 'セーター', rule: { per: 4 }, done: 1 }].map(r => [r.id, r]));
  let n = 0; const o = readLink(packLink({ r: [['セーター', '冬のセーター']], q: [['冬のセーター', 5]], a: [['バス', '耳せん'], ['ない', 'x'], ['バス', 3]] })), go = () => linkChanges(m, t, o, () => 'n' + n++), c = go();
  assert.equal(c.text.length, 3); c.put.forEach(r => m.set(r.id, r)); assert.equal(itemQty(m.get('a'), t), 5); assert.equal(m.get('a').done, 1); assert.equal(m.get('n0').tc, 't:cat-bus');
  assert.equal(go().text.length, 0); assert.equal(readLink('壊れた'), null); assert.deepEqual(readLink(packLink({ a: 'x' })).a, []);
});
test('ホテルの「予約」を「予約確認書」に直し、直したあとは何もしない', async () => {
  const { defaults: D, nameRecords, packrRecords } = await import('../seeds.js'), m = D(), names = () => [...m.values()].filter(r => !r.del).map(r => r.name);
  assert.ok(names().includes('予約確認書') && !names().includes('予約'));
  m.set('x', { id: 'x', k: 'it', name: '予約', done: 1, u: 9 }); const l = nameRecords(m); assert.deepEqual(l, [{ id: 'x', k: 'it', name: '予約確認書', done: 1, u: 10 }]);
  l.forEach(r => m.set(r.id, r)); assert.equal(nameRecords(m).length, 0); assert.ok(!packrRecords(m).some(r => r.name === '予約'));
});
test('必需品を3つに分けるのは一度だけで、チェックや数は変えない', async () => {
  const { defaults: D, splitRecords, packrRecords } = await import('../seeds.js'), m = D(), cat = n => [...m.values()].find(r => r.k === 'tpl' && !r.del && r.name === n)?.cat;
  assert.deepEqual(['メガネ', '財布', '常備薬', '携帯電話の充電器', '折りたたみ傘'].map(cat), ['cat-body', 'cat-carry', 'cat-carry', 'cat-must', 'cat-carry']);
  assert.equal(splitRecords(new Map(m)).length, 0);
  const T = 't1', tc = T + ':cat-must', r = new Map([{ id: T, k: 'trip' }, { id: tc, k: 'tc', trip: T, cat: 'cat-must', name: '必需品', icon: '🎒', o: 1 }, { id: 'a', k: 'it', trip: T, tc, name: '時計', done: 1, rule: 1 }, { id: 'b', k: 'it', trip: T, tc, name: '時計の充電器', rule: 2 }].map(x => [x.id, { ...x, u: 9e12 }]));
  splitRecords(r).forEach(x => r.set(x.id, x));
  assert.equal(r.get('a').tc, T + ':cat-body'); assert.equal(r.get('a').done, 1); assert.equal(r.get('b').tc, tc); assert.ok(!r.has(T + ':cat-carry')); assert.equal(splitRecords(r).length, 0);
});
test('決めた中身への見直しは、旅行だけの物とチェックずみの物を残し、一度だけ', async () => {
  const { reviseRecords } = await import('../seeds.js'), T = 't1', c = k => 'cat-' + k, tc = k => T + ':cat-' + k;
  const r = new Map([{ id: T, k: 'trip' }, ...['body', 'carry', 'toilet'].flatMap(k => [{ id: c(k), k: 'cat', name: k === 'toilet' ? 'トイレ' : k }, { id: tc(k), k: 'tc', trip: T, cat: c(k), name: k === 'toilet' ? 'トイレ' : k }]),
    { id: 'tpl-1', k: 'tpl', cat: c('body'), name: '時計' }, { id: 'tpl-2', k: 'tpl', cat: c('body'), name: 'マスク' }, { id: 'tpl-3', k: 'tpl', cat: c('body'), name: 'サングラス' }, { id: 'tpl-4', k: 'tpl', cat: c('toilet'), name: 'ピンセット' }, { id: 'mine', k: 'tpl', cat: c('body'), name: '自分の物' },
    ...[['a', 'body', 'ABC Watch 9', 'tpl-1'], ['b', 'body', 'マスク', 'tpl-2'], ['c', 'body', 'サングラス', 'tpl-3'], ['d', 'toilet', 'ピンセット', 'tpl-4', 1], ['e', 'body', '旅だけの物']].map(([id, k, name, src, done = 0]) => ({ id, k: 'it', trip: T, tc: tc(k), name, src, done, rule: 1 }))].map(x => [x.id, { ...x, u: 5 }]));
  reviseRecords(r).forEach(x => r.set(x.id, x)); const g = id => r.get(id);
  assert.equal(g('a').name, 'スマートウォッチ'); assert.equal(g('b').tc, tc('carry')); assert.ok(g('c').del); assert.ok(!g('d').del && g('d').done); assert.equal(g('e').u, 5); assert.equal(g('mine').u, 5);
  assert.equal(g(tc('toilet')).name, '洗面用具'); assert.ok([...r.values()].some(x => x.k === 'it' && x.name === 'フロス')); assert.equal(reviseRecords(r).length, 0);
});
test('メモのカッコだけを外し、財布を2つにするのは一度だけ', async () => {
  const { tidyRecords } = await import('../seeds.js'), r = new Map([['a', '新しい財布（明日届いたら）'], ['b', 'クレジットカード（予備）'], ['c', 'タグ（財布に入れる）']].map(([id, name]) => [id, { id, k: 'it', trip: 't', tc: 't:x', name, o: 1, u: 5 }]));
  tidyRecords(r).forEach(x => r.set(x.id, x));
  assert.deepEqual([...r.values()].filter(x => x.k === 'it').map(x => x.name), ['新しい財布', 'クレジットカード（予備）', 'タグ', '財布']); assert.equal(tidyRecords(r).length, 0);
});
test('カテゴリを標準の並びにそろえるのは一度だけで、ToDoは下、自分のカテゴリはその手前', async () => {
  const { defaults: D, orderRecords, dropRecords } = await import('../seeds.js'), m = D(); dropRecords(m).forEach(r => m.set(r.id, r));
  const names = [...m.values()].filter(r => r.k === 'cat' && !r.del).sort((a, b) => a.o - b.o).map(r => r.name);
  assert.deepEqual(names, ['身につけるもの', '携帯品', '必需品', '服', '洗面用具', '海外旅行', '飛行機', '電車', 'バス', '車', 'ホテル', 'レンタル', '友達/家族', '仕事', '写真', 'ディナー', 'ToDoリスト']);
  const r = new Map([['cat-todo', 1], ['x', 2], ['cat-wear', 3]].map(([c, o]) => ['t:' + c, { id: 't:' + c, k: 'tc', trip: 't', cat: c, o, u: 5 }])); r.set('t', { id: 't', k: 'trip', u: 5 });
  orderRecords(r).forEach(x => r.set(x.id, x)); assert.deepEqual([...r.values()].filter(x => x.k === 'tc').sort((a, b) => a.o - b.o).map(x => x.cat), ['cat-wear', 'x', 'cat-todo']); assert.equal(orderRecords(r).length, 0);
});
test('厚手のコートは、初期リストも旅行もダウンジャケットになる', async () => {
  const { defaults: D, downRecords } = await import('../seeds.js'), n = m => [...m.values()].filter(r => !r.del && /コート|ダウン/.test(r.name || '')).map(r => r.name);
  assert.deepEqual(n(D()), ['ダウンジャケット']);
  const r = new Map([{ id: 't', k: 'trip', u: 5 }, { id: 'a', k: 'it', trip: 't', name: '厚手のコート', done: 1, u: 5 }, { id: 'b', k: 'tpl', name: '厚手のコート', u: 1 }].map(x => [x.id, x]));
  downRecords(r).forEach(x => r.set(x.id, x)); assert.deepEqual(n(r), ['ダウンジャケット', 'ダウンジャケット']); assert.equal(r.get('a').done, 1); assert.equal(downRecords(r).length, 0);
});
test('頭痛薬は常備薬にまとめる（常備薬がない旅行では残す）', async () => {
  const { defaults: D, downRecords } = await import('../seeds.js'); assert.ok(![...D().values()].some(r => !r.del && r.name === '頭痛薬')); assert.ok([...D().values()].some(r => !r.del && r.name === '常備薬'));
  const r = new Map([['t', 'trip'], ['a', 'it', 't', '頭痛薬'], ['b', 'it', 't', '常備薬'], ['c', 'it', 's', '頭痛薬']].map(([id, k, trip, name]) => [id, { id, k, trip, name, u: 5 }]));
  downRecords(r).forEach(x => r.set(x.id, x)); assert.deepEqual([...r.values()].filter(x => x.k === 'it' && !x.del).map(x => x.id), ['b', 'c']);
});
test('シャンプー類は初期リストも旅行も現地で買うものへ移り、用意済みは動かない', async () => {
  const { defaults: D, localRecords } = await import('../seeds.js'), loc = m => [...m.values()].filter(r => !r.del && r.local).sort((a, b) => a.o - b.o).map(r => r.name);
  assert.deepEqual(loc(D()), ['洗剤', '薬を飲む用の水', 'シャンプー', 'コンディショナー', 'ボディソープ']);
  const it = (id, name, done, local = 0) => ({ id, k: 'it', trip: 't', tc: local ? '' : 't:cat-toilet', name, done, local, o: 1, u: 5 }), r = new Map([{ id: 't', k: 'trip', u: 5 }, it('a', 'シャンプー', 0), it('b', 'ボディソープ', 1), it('c', '洗剤', 0, 1)].map(x => [x.id, x]));
  localRecords(r).forEach(x => r.set(x.id, x)); assert.deepEqual(loc(r), ['洗剤', 'シャンプー']); assert.equal(r.get('a').tc, ''); assert.equal(localRecords(r).length, 0);
});
test('自分で足した1件を洗面用具の薬（予備）の下へ移し、預けるカバンに入れる', async () => {
  const { trunkRecords } = await import('../seeds.js'), T = 'my5aq0zj38swnf', tc = T + ':cat-toilet', X = 'my5d5wdj4pqmlt';
  const it = (id, name, o, c = tc) => ({ id, k: 'it', trip: T, tc: c, name, o, done: 0, u: 5 }), r = new Map([{ id: T, k: 'trip', bags: ['h', 'c'], u: 5 }, { id: 'h', k: 'bag', kind: 'h' }, { id: 'c', k: 'bag', kind: 'c' }, { id: tc, k: 'tc', trip: T, cat: 'cat-toilet', u: 5 }, it('a', '薬（予備）', 1), it('b', '生理用品（予備）', 2), { ...it(X, '足した物', 9, T + ':cat-carry'), done: 1 }].map(x => [x.id, x]));
  trunkRecords(r).forEach(x => r.set(x.id, x)); assert.deepEqual([...r.values()].filter(x => x.tc === tc && x.k === 'it').sort((p, q) => p.o - q.o).map(x => x.id), ['a', X, 'b']); assert.equal(r.get(X).bag, 'c'); assert.equal(r.get(X).done, 1); assert.equal(trunkRecords(r).length, 0);
});
