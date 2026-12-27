import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, verdict, suggest, estimate, litres, sum3, sum3Max } from '../pack.js';
import { SEED_BAGS, SEED_CATS } from '../seeds.js';
const bags = SEED_BAGS.map((b, i) => ({ ...b, id: 'b' + i })), trip = { start: '2031-12-29', end: '2032-01-04', wash: 4, spare: 30 };
const it = (name, rule = 1, x = {}) => ({ id: name, name, rule, ...x });
test('カバンの容量と三辺', () => {
  assert.equal(litres(bags[0]), 90); assert.equal(sum3(bags[0]), 156); assert.ok(litres(bags[1]) > 12 && litres(bags[1]) < 14); assert.ok(sum3Max(bags[0]) === 159);
});
test('着ていく分は入れない・電池は預けない・指定を守る', () => {
  const p = plan([it('厚手のコート'), it('セーター', 3), it('充電式バッテリー'), it('本', 1, { bag: 'b0' })], trip, bags), at = n => p.rows.find(r => r.i.name === n);
  assert.equal(at('厚手のコート').packed, 0); assert.equal(at('セーター').v, 6); assert.equal(at('充電式バッテリー').at.bag.kind, 'k'); assert.equal(at('本').at.bag.id, 'b0');
  assert.equal(plan([it('充電式バッテリー')], trip, [bags[0]]).lost.length, 1);
});
test('入りきらない・空きが足りない・余裕がある', () => {
  const lv = v => verdict(plan([it('箱', 1, { v, g: 100, bag: 'b0' })], trip, bags)).level;
  assert.equal(lv(80), 'no'); assert.equal(lv(60), 'warn'); assert.equal(lv(20), 'ok');
  assert.equal(verdict(plan([it('石', 1, { v: 1, g: 30000, bag: 'b0' })], trip, bags)).heavy.length, 1);
});
test('削る案は大きい順で、大事なものは出さない', () => {
  const s = suggest(plan([it('シャンプー'), it('靴', 3), it('洗浄液'), it('ドレス')], trip, bags));
  assert.deepEqual(s.map(x => [x.r.i.name, x.act]), [['靴', 'less'], ['ドレス', 'leave'], ['シャンプー', 'local']]);
});
test('初期リストの候補には全部、大きさの目安がある', () => { const miss = SEED_CATS.flatMap(c => c.items).map(x => x[0]).filter(n => !estimate({ name: n }).known); assert.deepEqual(miss, []); });
test('香水と化粧水を飲み水と間違えない', () => { assert.equal(estimate({ name: '香水' }).v, .15); assert.equal(estimate({ name: '化粧水' }).v, .18); assert.equal(estimate({ name: 'アイマスク' }).g, 30); assert.equal(estimate({ name: 'マスク' }).g, 4); assert.equal(estimate({ name: '薬を飲む用の水' }).g, 520); });
test('1枚着て1枚入れるときも、1つ減らす案を出す', () => { const s = suggest(plan([it('セーター', 2)], trip, bags)); assert.deepEqual([s[0].act, s[0].v], ['less', 3]); });
test('パッカーの持ち物を足しても、消した・直した・自分で足したものは変わらない', async () => {
  const { packrRecords } = await import('../seeds.js');
  const recs = new Map([
    { id: 'cat-train', k: 'cat', u: 1 }, { id: 'cat-ship', k: 'cat', u: 5, del: 1 }, { id: 'cat-car', k: 'cat', u: 1 }, { id: 'cat-bus', k: 'cat', u: 1 },
    { id: 'x1', k: 'tpl', cat: 'cat-train', name: '本', rule: 3, off: 1, u: 99 }, { id: 'tpl-train-c0', k: 'tpl', cat: 'cat-train', name: 'きっぷ・ICカード', off: 1, u: 1 },
    { id: 'tpl-car-c0', k: 'tpl', cat: 'cat-car', name: '運転免許証', off: 1, u: 1 }, { id: 'tpl-bus-0', k: 'tpl', cat: 'cat-bus', name: '耳せん', off: 1, u: 1 },
  ].map(r => [r.id, r]));
  const out = packrRecords(recs), by = c => out.filter(r => r.cat === 'cat-' + c).map(r => r.name);
  assert.deepEqual(by('train'), ['水筒', '電車のチケット']); assert.equal(out.find(r => r.name === '電車のチケット').id, 'tpl-train-c0');
  assert.deepEqual(by('ship'), []); assert.equal(out.find(r => r.id === 'tpl-car-c0').off, 0); assert.ok(!by('bus').includes('耳せん'));
  assert.equal(by('camp').length, 17); assert.equal(by('cruise').length, 10); assert.equal(by('bike').length, 12);
  assert.deepEqual(['winter', 'golf', 'cycle', 'gym', 'dinner'].map(k => by(k).length), [20, 12, 12, 9, 5]);
  assert.deepEqual(['photo', 'work', 'pool', 'beach', 'hike', 'toilet'].map(k => by(k).length), [8, 7, 5, 10, 10, 4]);
  assert.deepEqual(['must', 'wear', 'abroad', 'fes', 'todo', 'baby'].map(k => by(k).length), [2, 3, 1, 12, 14, 30]);
  assert.ok(out.filter(r => r.cat === 'cat-toilet').every(r => r.off === 1));
  assert.equal(new Set(out.map(r => r.id)).size, out.length);
  assert.deepEqual(out.filter(r => r.k === 'tpl' && r.cat !== 'cat-todo' && !estimate(r).known).map(r => r.name), []);
  out.forEach(r => recs.set(r.id, r)); assert.equal(packrRecords(recs).length, 0);
});
