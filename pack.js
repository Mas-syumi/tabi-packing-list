// カバンに入るかの見積もり。画面に依存しない計算だけを置く。tests/pack.test.mjs で確かめる。
import { itemQty } from './logic.js';

// 名前から引く目安 [名前, 1つの体積L, 1つの重さg, 入れ先, 印]
// 入れ先: c=預け入れ / k=機内持ち込み / h=手回り品
// 印: w=着ていける（最初から1つは着ていく扱い） k=削る候補にしない l=現地でも買える o=なくても困りにくい b=預けられない電池 q=液体
const T = [
  [/レンタル$/, 0, 0, 'h', 'k'], [/スキーとポール|スキー板/, 30, 6000, 'c', ''], [/ストック/, 3, 500, 'c', ''], [/スキーブーツ|スノーボードブーツ/, 12, 3000, 'c', ''], [/スノーボード/, 30, 4000, 'c', ''], [/スキー用ジャケット/, 6, 1000, 'c', 'w'], [/スキー用パンツ/, 4, 800, 'c', ''], [/ゴーグル/, 1, 200, 'c', ''], [/リップ/, .02, 15, 'h', ''],
  [/^クラブ$/, 15, 5000, 'c', ''], [/^ドライバー$|^パター$/, 3, 500, 'c', ''], [/ゴルフバッグ/, 40, 3500, 'c', ''], [/ゴルフボール/, .3, 280, 'c', ''], [/ティー$/, .05, 30, 'c', ''], [/レトリバー/, .5, 300, 'c', ''], [/会員証/, .02, 10, 'h', 'k'],
  [/チューブ/, .2, 120, 'c', ''], [/補給食/, .3, 200, 'k', 'l'], [/自転車用の服装/, 1.5, 400, 'c', ''], [/マルチツール/, .1, 150, 'c', ''], [/空気入れ/, .5, 200, 'c', ''], [/自転車用端末/, .1, 100, 'k', 'b'],
  [/トレーニングウェア/, 1, 250, 'c', ''], [/トレーニングパンツ/, 1, 300, 'c', ''], [/シューズ/, 5, 700, 'c', ''], [/南京錠/, .05, 100, 'c', ''], [/ハイヒール|パンプス/, 3, 600, 'c', ''], [/イブニングバッグ/, .8, 300, 'c', 'o'],
  [/双眼鏡/, .6, 500, 'k', 'o'], [/レザーパンツ/, 2.5, 1200, 'c', 'w'], [/革ジャン/, 6, 1800, 'c', 'w'], [/ヘルメット/, 12, 1500, 'k', 'wk'], [/雨具|レインコート|カッパ/, 1, 400, 'c', ''], [/防水(ポーチ|ケース)/, .2, 80, 'c', ''],
  [/書類|^予約$/, .05, 30, 'h', 'k'], [/^GPS$/, .3, 200, 'k', 'b'], [/グローブ/, .4, 120, 'c', 'w'], [/延長コード/, .5, 250, 'c', ''], [/水着用/, .6, 200, 'c', ''], [/シーツ/, 1.5, 600, 'c', ''], [/トイレットペーパー/, 1, 120, 'c', 'l'],
  [/工具/, 4, 3000, 'c', ''], [/ナイフ/, .1, 100, 'c', ''], [/懐中電灯|ヘッドライト/, .3, 150, 'k', 'b'], [/救急箱/, 1.5, 500, 'c', ''], [/ライター|マッチ/, .02, 20, 'h', ''], [/贈り物|プレゼント/, 2, 700, 'c', ''], [/ビニール袋/, .1, 30, 'c', 'l'],
  [/充電式バッテリー|モバイルバッテリー/, .25, 250, 'k', 'kb'], [/デジカメの充電|カメラの充電/, .15, 80, 'k', 'k'], [/充電器|ケーブル/, .2, 100, 'k', 'k'],
  [/パソコン|ノートPC|^PC$/i, 1.8, 1400, 'k', 'kb'], [/タブレット|iPad/i, .5, 500, 'k', 'kb'], [/携帯電話|スマホ|iPhone/i, .1, 200, 'h', 'kb'],
  [/デジカメ/, .3, 250, 'h', 'b'], [/カメラ/, 1.2, 600, 'k', 'b'], [/ヘッドホン/, 1, 250, 'k', 'ob'], [/イヤホン/, .1, 50, 'h', 'b'],
  [/(^|[^イ])マスク/, .03, 4, 'k', ''], [/鍵/, .03, 50, 'h', 'k'], [/日程表|証明書|診断書|保険|ビザ|チケット/, .05, 30, 'h', 'k'], [/パスポート/, .05, 40, 'h', 'k'],
  [/旅行ガイド/, .5, 350, 'k', 'o'], [/^本$|文庫|雑誌/, .5, 300, 'k', 'o'], [/サングラス/, .3, 60, 'h', ''], [/メガネ|眼鏡/, .3, 80, 'h', 'k'], [/腕?時計/, .1, 60, 'h', 'wk'],
  [/^(?!.*水$).*(薬|ピル|サプリ|ビタミン)/, .1, 30, 'h', 'k'], [/(^|の|飲み)水$|飲みもの|ミネラルウォーター/, .5, 520, 'c', 'lq'], [/消毒/, .1, 80, 'h', 'q'], [/傘/, .5, 250, 'k', 'l'], [/生理用品|ナプキン/, .6, 100, 'c', 'l'],
  [/ハンドバッグ|サブバッグ/, 2.5, 500, 'c', 'o'], [/化粧(?!水)|メイク道具|ポーチ/, 1.5, 600, 'c', ''], [/財布/, .3, 200, 'h', 'k'], [/カード|ユーロ|現金/, .02, 20, 'h', 'k'], [/ジュエリー|アクセサリー/, .1, 50, 'h', 'o'],
  [/ペン$/, .02, 15, 'h', 'k'], [/コンセント|変換プラグ/, .15, 80, 'k', 'k'], [/そば|カップ麺|お菓子/, .5, 250, 'c', 'o'], [/の確認$/, 0, 0, 'h', 'k'],
  [/下着|パンツ$/, .15, 40, 'c', 'w'], [/靴下|タイツ|ストッキング/, .2, 50, 'c', 'w'], [/ハンカチ/, .05, 25, 'c', 'w'], [/ブラ(ジャー)?$/, .5, 80, 'c', 'w'], [/コート|ダウン/, 9, 1400, 'c', 'w'],
  [/セーター|ニット|トレーナー/, 3, 450, 'c', 'w'], [/ズボン|ジーンズ|デニム/, 1.8, 550, 'c', 'w'], [/シャツ|ブラウス|カットソー/, .9, 200, 'c', 'w'], [/パジャマ|部屋着/, 2, 400, 'c', ''],
  [/スカート/, 1.2, 300, 'c', 'o'], [/ドレス|ワンピース/, 1.5, 350, 'c', 'o'], [/スカーフ|マフラー|ストール/, 1, 200, 'c', 'w'], [/手袋/, .3, 80, 'c', 'w'], [/ベルト/, .3, 150, 'c', 'w'], [/靴|ブーツ|スニーカー/, 5, 800, 'c', 'w'], [/水着/, .4, 150, 'c', ''],
  [/香水/, .15, 150, 'c', 'oq'], [/コンタクト/, .3, 150, 'h', 'k'], [/洗浄液/, .4, 380, 'c', 'kq'], [/デオドラント|消臭/, .15, 100, 'c', 'lq'], [/ドライヤー|アイロン/, 1.8, 500, 'c', 'o'], [/ブラシ$/, .15, 40, 'c', ''],
  [/歯みがき|歯磨き/, .12, 100, 'c', 'lq'], [/爪きり|爪切り|ピンセット|はさみ|ハサミ/, .03, 30, 'c', ''], [/綿棒|コットン/, .25, 35, 'c', 'l'], [/シャンプー|コンディショナー|リンス|ボディソープ|洗剤/, .25, 250, 'c', 'lq'],
  [/モイスチャ|化粧水|乳液|クリーム|日焼け止め/, .18, 170, 'c', 'q'], [/メイク落とし|クレンジング/, .2, 200, 'c', 'lq'], [/バンドエイド|絆創膏/, .05, 15, 'h', ''], [/耳せん|耳栓/, .02, 5, 'h', ''], [/タオル/, 1, 200, 'c', ''],
  [/スリッパ|サンダル/, 1, 250, 'c', ''], [/ピロー|^枕$/, 2, 250, 'k', 'o'], [/アイマスク/, .1, 30, 'k', ''], [/ソックス/, .2, 60, 'k', 'w'], [/搭乗券|きっぷ|ICカード|免許証/, .02, 15, 'h', 'k'], [/上着|羽織り|カーディガン/, 1.5, 300, 'k', 'w'], [/手みやげ/, 2, 700, 'c', ''],
  [/名刺|筆記用具|資料/, .3, 150, 'k', 'k'], [/スーツ|きれいめの服/, 3, 900, 'c', ''], [/予備の電池/, .05, 60, 'k', 'kb'], [/メモリーカード/, .01, 5, 'h', 'k'], [/レンズ/, .8, 400, 'k', ''], [/三脚/, 1.5, 1000, 'c', 'o'], [/バッグ/, 1.5, 350, 'c', 'o'], [/帽子/, 1, 100, 'c', 'w'],
  [/テント/, 8, 2500, 'c', 'k'], [/寝袋/, 8, 1200, 'c', 'k'], [/スリーピングパッド/, 3, 500, 'c', ''], [/台所用品/, 4, 1200, 'c', ''], [/水筒/, .7, 250, 'k', ''], [/スプレー/, .3, 200, 'c', 'lq'],
];
export function estimate(item) {
  const r = T.find(x => x[0].test(item.name)), f = r ? r[4] : '';
  return { v: item.v ?? (r ? r[1] : .3), g: item.g ?? (r ? r[2] : 100), to: r ? r[3] : 'c', known: !!r || (item.v != null && item.g != null),
    wear: f.includes('w'), keep: f.includes('k'), local: f.includes('l'), opt: f.includes('o'), battery: f.includes('b'), bank: /バッテリー/.test(item.name), liquid: f.includes('q') };
}
export const KINDS = { c: '預け入れ', k: '機内持ち込み', h: '手回り品' };
const FILL = .85; // すき間なくは詰められないので、書いてある容量の85%を「きれいに入る量」とみなす
export const sides = b => (b.dims?.length === 3 && b.dims.every(x => x > 0) ? b.dims : null);
// 容量が書いていないカバンは外寸から。布の厚みや丸みのぶん2割引く
export const litres = b => b.vol || (sides(b) ? Math.round(b.dims.reduce((x, y) => x * y, 1) / 1000 * .8 * 10) / 10 : 0);
// 三辺合計は、キャスターを含む値が書いてあればそちらを使う
export const sum3 = b => b.sum || (sides(b) ? b.dims.reduce((x, y) => x + y, 0) : 0);
// 拡張すると、いちばん広い面の厚みが増えるとみなした三辺合計
export const sum3Max = b => { const d = sides(b); if (!d || !(b.volMax > b.vol)) return 0; const s = [...d].sort((x, y) => y - x); return Math.round(sum3(b) + (b.volMax - b.vol) * 1000 / (s[0] * s[1])); };

const ORDER = { c: 'ckh', k: 'khc', h: 'hkc' };
export function plan(items, trip, bags) {
  const spare = (trip.spare ?? 30) / 100;
  const out = bags.map(b => { const cap = litres(b) * FILL; return { bag: b, cap, target: b.kind === 'c' ? cap * (1 - spare) : cap, used: 0, g: (b.w || 0) * 1000, rows: [] }; });
  const rows = items.map(i => { const e = estimate(i), n = itemQty(i, trip), worn = Math.min(n, i.worn ?? (e.wear ? 1 : 0)); return { i, e, n, worn, packed: n - worn, v: (n - worn) * e.v, g: (n - worn) * e.g }; });
  const lost = [], fixed = r => out.find(o => o.bag.id === r.i.bag);
  const put = (o, r) => { o.used += r.v; o.g += r.g; o.rows.push(r); r.at = o; };
  const live = rows.filter(r => r.packed > 0);
  for (const r of live) if (fixed(r)) put(fixed(r), r);
  // 自分で入れ先を決めていないものは、手元に置くべきものから順に、空いているところへ
  for (const r of live.filter(r => !fixed(r)).sort((a, b) => (b.e.keep - a.e.keep) || a.v - b.v)) {
    const c = [...ORDER[r.e.to]].filter(k => !(k === 'c' && r.e.bank)).flatMap(k => out.filter(o => o.bag.kind === k));
    const o = c.find(o => o.used + r.v <= o.cap) || c[0];
    o ? put(o, r) : lost.push(r);
  }
  return { bags: out, rows, lost, worn: rows.filter(r => r.worn > 0), unknown: rows.filter(r => !r.e.known) };
}
export function verdict(p) {
  const over = p.bags.filter(o => o.used > o.cap + .05), heavy = p.bags.filter(o => o.bag.limit && o.g > o.bag.limit * 1000), tight = p.bags.filter(o => !over.includes(o) && o.used > o.target + .05);
  const c = p.bags.filter(o => o.bag.kind === 'c'), free = c.reduce((s, o) => s + Math.max(0, o.cap - o.used), 0);
  return { level: over.length || p.lost.length ? 'no' : heavy.length || tight.length ? 'warn' : 'ok', over, heavy, tight, free,
    extra: c.reduce((s, o) => s + Math.max(0, (o.bag.volMax || 0) - (o.bag.vol || 0)) * FILL, 0), kg: c.length && c.every(o => o.bag.limit) ? c.reduce((s, o) => s + Math.max(0, o.bag.limit - o.g / 1000), 0) : null };
}
// 削る候補。1つの持ち物につき、いちばん無理のない案を1つだけ。空く量の大きい順
export function suggest(p) {
  const v = verdict(p), bad = [...new Set([...v.over, ...v.heavy, ...v.tight])], from = bad.length ? bad : p.bags.filter(o => o.bag.kind === 'c'), out = [];
  for (const o of from) for (const r of o.rows) {
    const { e } = r; if (r.i.done || (e.keep && r.n < 2)) continue;
    const act = e.wear && !r.worn ? 'wear' : e.local ? 'local' : r.n > 1 ? 'less' : e.opt ? 'leave' : ''; if (!act) continue;
    const n = act === 'local' || act === 'leave' ? r.packed : 1;
    out.push({ r, act, v: e.v * n, g: e.g * n });
  }
  const heavy = v.heavy.length && !v.over.length && !v.tight.length;
  return out.filter(s => s.v >= .2 || s.g >= 150).sort((a, b) => (heavy ? b.g - a.g : b.v - a.v)).slice(0, 7);
}
