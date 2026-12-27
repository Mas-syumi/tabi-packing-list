// はじめて開いたときに見せる「初期リストの候補」。使うものだけを本人が選んで取り込む。
// 数量の書き方: 数字 = その個数 / {per:n} = n日に1つ / 2つめの 1 = 旅先で洗濯する（個数を減らしてよい）
const D = (per, wash = 0) => ({ per, plus: 0, max: 0, wash });
// items = 最初に選んでもらう候補 / cand = 無効のまま置いておく候補（初期リストで有効にするまで旅行には入らない）
export const SEED_CATS = [
  { key: 'must', g: '活動/アイテム', name: '必需品', icon: '🎒', on: 1, items: [['マスク', D(1, 0)], ['ヘッドホン'], ['充電式バッテリー'], ['携帯電話'], ['携帯電話の充電器'], ['家の鍵'], ['カメラ'], ['本'], ['旅行の日程表'], ['メガネ'], ['時計'], ['頭痛薬'], ['常備薬'], ['手の消毒液'], ['傘'], ['サングラス'], ['生理用品'], ['ハンドバッグ'], ['財布'], ['ジュエリー'], ['デジカメ'], ['デジカメの充電器']] },
  { key: 'hotel', g: '宿泊施設', name: 'ホテル', icon: '🏨', on: 0, items: [], cand: 'スリッパ、部屋着、加湿用品' },
  { key: 'camp', g: '宿泊施設', name: 'キャンプ', icon: '⛺', on: 0, items: [], cand: 'テント、寝袋、スリーピングパッド、枕、ヘッドライト、台所用品、ライター、救急箱、水筒、タオル、ビニール袋、虫よけスプレー' },
  { key: 'home', g: '宿泊施設', name: '友達/家族', icon: '👨‍👩‍👧', on: 0, items: [], cand: '手みやげ、バスタオル' },
  { key: 'plane', g: '移動', name: '飛行機', icon: '✈️', on: 0, items: [], cand: 'ネックピロー、アイマスク、耳せん、着圧ソックス、搭乗券、機内用の上着' },
  { key: 'train', g: '移動', name: '電車', icon: '🚃', on: 0, items: [], cand: 'きっぷ・ICカード、飲みもの' },
  { key: 'abroad', g: '活動/アイテム', name: '海外旅行', icon: '🌍', on: 0, items: [['パスポート'], ['ビザ'], ['医療保険カード・診断書'], ['旅行ガイド'], ['ペン'], ['電気コンセント'], ['渡航制限の確認'], ['予防接種証明書'], ['Revolut・Wiseカード'], ['ユーロ', 1, 'off'], ['年越しそば', 1, 'off']] },
  { key: 'wear', g: '活動/アイテム', name: '服', icon: '👕', on: 1, items: [['下着', D(1, 1)], ['靴下', D(1, 1)], ['ハンカチ', D(1, 1)], ['カジュアルなシャツ', { ...D(1), max: 6 }], ['ズボン', 3], ['セーター', D(4, 0)], ['ブラジャー', D(3)], ['パジャマ'], ['スカート'], ['ドレス'], ['厚手のコート'], ['スカーフ'], ['ベルト'], ['靴', 2]] },
  { key: 'toilet', g: '活動/アイテム', name: 'トイレ', icon: '🚿', on: 1, items: [['香水'], ['コンタクトレンズ'], ['洗浄液'], ['デオドラント・消臭'], ['ヘアブラシ'], ['歯みがき粉'], ['歯ブラシ'], ['爪きり'], ['ピンセット'], ['綿棒'], ['化粧品バッグ'], ['コンディショナー'], ['シャンプー'], ['モイスチャライザー'], ['メイク落とし'], ['コットンパッド'], ['バンドエイド']] },
  { key: 'bus', g: '移動', name: 'バス', icon: '🚌', on: 0, items: [['耳せん']] },
  { key: 'car', g: '移動', name: '車', icon: '🚗', on: 0, items: [], cand: '運転免許証、車の充電器、サングラス、酔い止め薬' },
  { key: 'ship', g: '移動', name: '船', icon: '🚢', on: 0, items: [], cand: '酔い止め薬、羽織りもの' },
  { key: 'work', g: '活動/アイテム', name: '仕事', icon: '💼', on: 0, items: [], cand: 'パソコン、パソコンの充電器、名刺、筆記用具、資料、スーツ' },
  { key: 'photo', g: '活動/アイテム', name: '写真', icon: '📷', on: 0, items: [], cand: 'カメラ、カメラの充電器、予備の電池、メモリーカード、レンズ、三脚' },
  { key: 'dinner', g: '活動/アイテム', name: 'ディナー', icon: '🍽️', on: 0, items: [], cand: 'きれいめの服、きれいめの靴、小さいバッグ、アクセサリー' },
  { key: 'beach', g: '活動/アイテム', name: 'ビーチ', icon: '🏝️', on: 0, items: [], cand: '水着、ビーチサンダル、日焼け止め、タオル、帽子、防水ケース' },
];
export const SEED_LOCAL = [['洗剤'], ['薬を飲む用の水']];
// カバンの登録候補。kind: c=預け入れ k=機内持ち込み h=手回り品 / vol・volMax=L / dims=cm / w・limit=kg
export const SEED_BAGS = [
  { name: 'SKYNAVIGATOR SK-0889-70', icon: '🧳', kind: 'c', vol: 90, volMax: 99, dims: [70, 40.5, 35], sum: 156, w: 5.7, limit: 23 },
  { name: 'SELENT ETHER PRO30', icon: '💼', kind: 'k', vol: 0, volMax: 0, dims: [30, 39, 14], w: 0.7, limit: 0 },
  { name: 'SELENT ETHER MIGHTY28', icon: '👜', kind: 'h', vol: 0, volMax: 0, dims: [28, 18, 13], w: 0.418, limit: 0 },
];
// 前の版で登録したカバンの名前。商品名に直すときに使う（自分で変えた名前には触らない）
export const OLD_BAG_NAMES = ['スーツケース 90L', 'ビジネスバッグ', 'ミニショルダー'];

// パッカーの各カテゴリの中身。最初から有効（旅行でカテゴリを選ぶと入る）。「名前/4」= 4日に1つ
const PACKR = [
  ['camp', 3, '宿泊施設', 'キャンプ', '⛺', 'お菓子、スリーピングパッド、タオル、テント、トイレットペーパー、ビニール袋、ヘッドライト、ライター・マッチ、万能ナイフ、下着、台所用品、寝袋、懐中電灯、救急箱、枕、水筒、虫よけスプレー'],
  ['cruise', 3.2, '宿泊施設', 'クルーズ', '🛳️', 'グローブ、サングラス、双眼鏡、帽子、延長コード、日焼け止め、本、水着/4、水着用カバーアップ/3、酔い止めの薬'],
  ['second', 3.4, '宿泊施設', 'セカンドハウス', '🏠', '家の鍵、工具箱'],
  ['hotel', 2, '宿泊施設', 'ホテル', '🏨', '予約、水着/4、水着用カバーアップ/3'],
  ['rental', 3.6, '宿泊施設', 'レンタル', '🏘️', 'シーツ、タオル、トイレットペーパー'],
  ['home', 4, '宿泊施設', '友達/家族', '👨‍👩‍👧', '贈り物・プレゼント'],
  ['bike', 4.5, '移動', 'バイク', '🏍️', 'GPS、サングラス、バイクのグローブ、バイク関連書類、ブーツ、ヘルメット、レザーパンツ、耳せん、運転免許証、防水ポーチ、雨具、革ジャン'],
  ['bus', 10, '移動', 'バス', '🚌', 'アイマスク、ヘッドホン、本、耳せん、車酔いの薬'],
  ['ship', 12, '移動', '船', '🚢', '日焼け止め、船のチケット、酔い止めの薬'],
  ['car', 11, '移動', '車', '🚗', 'サングラス、水筒、車の鍵、車関係の書類、運転免許証'],
  ['train', 6, '移動', '電車', '🚃', '本、水筒、電車のチケット'],
  ['winter', 20, '活動/アイテム', 'ウィンタースポーツ', '❄️', 'サングラス、スカーフ、スキー・スノーボードのレンタル、スキーとポール、スキーブーツ、スキー用ジャケット、スキー用パンツ、スキー用帽子、スキー用手袋、ストック、スノーギアのレンタル、スノーゴーグル、スノーボード、スノーボードブーツ、ヘルメット、リップクリーム、冬用ブーツ、日焼け止め、裾の長い下着、長袖シャツ'],
  ['golf', 21, '活動/アイテム', 'ゴルフ', '⛳', 'クラブ、ゴルフシューズ、ゴルフティー、ゴルフバッグ、ゴルフボール、サングラス、ドライバー、パター、ボールレトリバー、会員証、傘、帽子'],
  ['cycle', 22, '活動/アイテム', 'サイクリング', '🚴', 'サングラス、交換用チューブ、日焼け止め、栄養補給食品、自転車の鍵、自転車用グローブ、自転車用の服装、自転車用ヘルメット、自転車用マルチツール、自転車用空気入れ、自転車用端末、防水ポーチ'],
  ['gym', 23, '活動/アイテム', 'ジム', '🏋️', 'スポーツタオル、スポーツブラ、デオドラント・消臭、トレーニングウェア、トレーニングシューズ・スポーツシューズ、トレーニングパンツ、ヘッドホン、南京錠、水筒'],
  ['dinner', 15, '活動/アイテム', 'ディナー', '🍽️', 'イブニングバッグ、ジュエリー、ドレス、ハイヒール、化粧品バッグ'],
  ['photo', 14, '活動/アイテム', '写真', '📷', 'カメラ、カメラケース、カメラのコンセント、バッテリー、メモリーカード、三脚、充電器・バッテリー、各種レンズ'],
  ['work', 13, '活動/アイテム', '仕事', '💼', 'ノートパソコン、ノートパソコン用の充電器、ペン、仕事用の携帯電話、仕事用の携帯電話の充電器、名刺、社員章'],
  ['pool', 16.5, '活動/アイテム', 'プール', '🏊', 'ゴーグル・水中眼鏡、サンダル・ビーチサンダル、ビーチタオル、水着/4、水着用カバーアップ/3'],
  ['beach', 16, '活動/アイテム', 'ビーチ', '🏝️', 'アフターサンケア、サングラス、サンダル・ビーチサンダル、ビーチタオル、ビーチバッグ、ビーチパラソル、帽子、日焼け止め、水着/4、水着用カバーアップ/3'],
  ['hike', 24, '活動/アイテム', 'ハイキング', '🥾', 'サングラス、バックパック、バンドエイド、双眼鏡、帽子、救急箱、日焼け止め、水筒、登山靴・ハイキングシューズ、虫よけスプレー'],
  // 本人のローマのリストが土台のカテゴリ。そこになかったものは、無効の候補として足す
  ['toilet', 9, '活動/アイテム', 'トイレ', '🚿', 'シャワージェル、ネイルポリッシュ、脱毛製品、除光液', 1],
  ['must', 1, '活動/アイテム', '必需品', '🎒', 'ビタミン、ヨーロッパの健康保険証', 1],
  ['wear', 8, '活動/アイテム', '服', '👕', '半ズボン、水着/4、薄手のジャケット', 1],
  ['abroad', 7, '活動/アイテム', '海外旅行', '🌍', '外国通貨・外貨', 1],
  ['fes', 25, '活動/アイテム', '音楽フェスティバル', '🎵', 'サングラス、セーター/3、ティッシュ、トレーニングシューズ・スポーツシューズ、パスポート・IDカード、バックパック、充電式バッテリー、変装、帽子、日焼け止め、耳せん、食事'],
  ['baby', 29, 'その他', '赤ちゃん', '👶', 'おしりふき、オムツ、おむつ替えシート、おむつ用バッグ、おもちゃ・玩具、くまのぬいぐるみ、チャイルドシート、ティッシュ、ナイトライト、ビニール袋、ベビーソープ、ベビーバス、ベビーフード、ベビーローション、健康管理の本、哺乳瓶＋乳首、手の消毒液、折りたたみ式ベビーカー、抱っこ紐、搾乳器、救急箱、毛布・ブランケット、水またはオレンジジュース、赤ちゃんの出生証明書・パスポート、赤ちゃんの帽子、赤ちゃんの服、赤ちゃんの靴、赤ちゃんの靴下、赤ちゃん用の日焼け止め、赤ちゃん用の解熱鎮痛剤'],
  ['todo', 30, 'その他', 'ToDoリスト', '✅', 'カメラのメモリーカードの容量確保、クレジット上限額の増額、ゴミ出し、サーモスタットの温度を下げる、スノーギアのレンタル、すべての窓を閉じる、パスポートの有効期限の確認、ホテルの予約、植物の水やり、水・ガスの元栓を閉める、渡航先を銀行に知らせる、重要な書類のスキャンとEメール、電源コンセントを抜く、飛行機の予約'],
];
// 前からあった候補のうち、同じ物を指すもの
const SAME = { '酔い止めの薬': '酔い止め薬', 'ライター・マッチ': 'ライター', '贈り物・プレゼント': '手みやげ', '電車のチケット': 'きっぷ・ICカード', 'イブニングバッグ': '小さいバッグ', 'ジュエリー': 'アクセサリー', 'ハイヒール': 'きれいめの靴',
  'カメラのコンセント': 'カメラの充電器', 'バッテリー': '予備の電池', '各種レンズ': 'レンズ', 'ノートパソコン': 'パソコン', 'ノートパソコン用の充電器': 'パソコンの充電器', 'ペン': '筆記用具', 'サンダル・ビーチサンダル': 'ビーチサンダル', 'ビーチタオル': 'タオル' };
// recs（id → 記録。消した印も含む）に足りないものを返す。消した・直した・自分で足したものには触らない。
// u を小さくしてあるので、同期しても本人の編集がいつも勝つ
export function packrRecords(recs) {
  const out = [];
  for (const [key, o, g, name, icon, list, off = 0] of PACKR) {
    const cat = 'cat-' + key, c = recs.get(cat), mark = 'seed-packr-' + key; // カテゴリごとに一度だけ足す
    if (recs.has(mark)) continue;
    out.push({ id: mark, k: 'mark', u: 1 });
    if (c?.del) continue;
    if (!c) out.push({ id: cat, k: 'cat', g, name, icon, on: 0, o, u: 1 });
    const mine = [...recs.values()].filter(r => r.k === 'tpl' && !r.del && r.cat === cat && !r.local);
    list.split('、').forEach((x, i) => {
      const [n, per] = x.split('/'), id = `tpl-${key}-p${i}`, rule = per ? D(+per) : 1;
      if (recs.has(id)) return;
      const same = mine.find(r => r.name === n) || mine.find(r => r.name === SAME[n] && r.u === 1);
      if (!same) out.push({ id, k: 'tpl', cat, name: n, rule, off, o: 20 + i, u: 1 });
      else if (same.off && same.u === 1 && /-c\d+$/.test(same.id)) out.push({ ...same, name: n, rule, off, o: 20 + i, u: 2 });
    });
  }
  return out;
}
// 初期リストの全部（id → 記録）。最初の画面と、消したカテゴリを戻すときに使う
export function defaults() {
  const m = new Map(), add = r => m.set(r.id, { ...r, u: 1 });
  SEED_CATS.forEach((c, n) => {
    add({ id: 'cat-' + c.key, k: 'cat', g: c.g, name: c.name, icon: c.icon, on: c.on, o: n + 1 });
    c.items.forEach((x, i) => add({ id: `tpl-${c.key}-${i}`, k: 'tpl', cat: 'cat-' + c.key, name: x[0], rule: x[1] ?? 1, off: x[2] ? 1 : 0, o: i + 1 }));
    (c.cand || '').split('、').filter(Boolean).forEach((x, i) => add({ id: `tpl-${c.key}-c${i}`, k: 'tpl', cat: 'cat-' + c.key, name: x, rule: 1, off: 1, o: 50 + i }));
  });
  SEED_LOCAL.forEach((x, i) => add({ id: `tpl-local-${i}`, k: 'tpl', cat: '', local: 1, name: x[0], rule: 1, off: 0, o: i + 1 }));
  packrRecords(m).forEach(r => m.set(r.id, r));
  tuneRecords(m, true).forEach(r => r.k !== 'mark' && m.set(r.id, { ...r, u: 1 }));
  nameRecords(m).forEach(r => m.set(r.id, { ...r, u: 1 }));
  splitRecords(m, true).forEach(r => r.k !== 'mark' && m.set(r.id, { ...r, u: 1 }));
  reviseRecords(m, true).forEach(r => r.k !== 'mark' && m.set(r.id, { ...r, u: 1 }));
  orderRecords(m, true).forEach(r => r.k !== 'mark' && m.set(r.id, { ...r, u: 1 }));
  localRecords(m, true).forEach(r => r.k !== 'mark' && m.set(r.id, { ...r, u: 1 }));
  return m;
}
// 分かりにくい名前を直す。ホテルの「予約」は予約確認書のこと
export const nameRecords = recs => [...recs.values()].filter(r => !r.del && r.name === '予約' && (r.k === 'tpl' || r.k === 'it')).map(r => ({ ...r, name: '予約確認書', u: r.u + 1 }));
// 「必需品」を3つに分ける（2026-12-27）。身につけるもの・携帯品（持ち歩くバッグ）・必需品（トランク）。
// 一度だけ。どれにも当たらないものは、なくすと困るので携帯品へ。旅行がまだない端末では印を付けない（tuneRecords と同じ理由）
const SPLIT_AT = 1798349348862, SPLIT = [['cat-body', '身につけるもの', '⌚', -.7], ['cat-carry', '携帯品', '👜', -.4]];
const splitTo = n => (/充電器|傘|エコバッグ|グッズ/.test(n) ? null : /メガネ|時計|Watch|サングラス|マスク|ジュエリー/.test(n) ? 'cat-body' : 'cat-carry');
export function splitRecords(recs, first = [...recs.values()].some(r => r.k === 'trip' && !r.del)) {
  if (!first || recs.has('seed-split-1')) return [];
  const out = [{ id: 'seed-split-1', k: 'mark', u: SPLIT_AT }], live = [...recs.values()].filter(r => !r.del), must = recs.get('cat-must');
  const put = r => out.push({ ...r, u: Math.max(SPLIT_AT, (recs.get(r.id)?.u || 0) + 1) }), face = c => ({ ...c, icon: c.icon === '🎒' ? '🧳' : c.icon });
  if (must && !must.del) {
    put(face(must)); SPLIT.forEach(([id, name, icon, d]) => put({ ...must, id, name, icon, o: must.o + d }));
    live.filter(r => r.k === 'tpl' && r.cat === 'cat-must' && !r.local && !/^tpl-must-r/.test(r.id) && splitTo(r.name)).forEach(r => put({ ...r, cat: splitTo(r.name) }));
  }
  for (const tc of live.filter(r => r.k === 'tc' && r.cat === 'cat-must')) {
    const mine = live.filter(r => r.k === 'it' && r.tc === tc.id && !r.local); put(face(tc));
    for (const [cat, name, icon, d] of SPLIT) { const l = mine.filter(r => splitTo(r.name) === cat), id = tc.trip + ':' + cat; if (l.length) put({ ...tc, id, cat, name, icon, o: tc.o + d }); l.forEach(r => put({ ...r, tc: id })); }
  }
  return out;
}
// 1カテゴリずつ決めた中身（2026-12-27）。「新しい名前<前の名前」、@ は別のカテゴリから移すもの。ここにない物は外す
const LISTS = {
  body: 'スマートウォッチ<時計、メガネ、アクセサリー<ジュエリー',
  carry: '携帯電話、財布、家の鍵、旅行の日程表、モバイルバッテリー<充電式バッテリー、充電ケーブル、イヤホン<ヘッドホン、デジカメ、常備薬、ばんそうこう<@toilet:バンドエイド、手の消毒液、ティッシュ・ウェットティッシュ、マスク<@body:マスク、生理用品、筆記用具<@abroad:ペン、折りたたみ傘<傘<@must:傘、ガイドブック<@abroad:旅行ガイド',
  must: '携帯電話の充電器、スマートウォッチの充電器、デジカメの充電器、電源タップ、圧縮袋、ビニール袋',
  hotel: '予約確認書', rental: 'タオル', home: '手みやげ<贈り物・プレゼント、バスタオル',
  plane: '搭乗券、アイマスク、耳せん', train: '電車のチケット', bus: 'バスのチケット、車酔いの薬',
  car: '運転免許証、車の鍵、ETCカード、ガソリン用のカード、車内用の充電器<車の充電器、車酔いの薬<酔い止め薬',
  abroad: 'パスポート、Revolut・Wiseカード、クレジットカード、クレジットカード（予備）、現地の現金<ユーロ、海外旅行保険の証書、パスポートのコピー、ビザ、変換プラグ、eSIM・海外用の通信',
  wear: '下着、靴下、ハンカチ、ブラジャー、キャミソール、ズボン、セーター、シャツ<カジュアルなシャツ、スカート、パジャマ、ダウンジャケット<厚手のコート、マフラー<スカーフ、手袋、ベルト、靴',
  toilet: '歯ブラシ、歯みがき粉、フロス、シャンプー、コンディショナー、ボディソープ<シャワージェル、ヘアブラシ、コンタクトレンズ、コンタクトの洗浄液<洗浄液、コンタクトの装着液、基礎化粧品<モイスチャライザー、メイク落とし、化粧ポーチ<化粧品バッグ、綿棒、コットン<コットンパッド、日焼け止め、リップクリーム、香水、制汗剤<デオドラント・消臭、爪きり、液体用の透明袋、薬（予備）、生理用品（予備）',
  work: 'ノートパソコン、ノートパソコンの充電器<ノートパソコン用の充電器、仕事用の携帯電話、仕事用の携帯電話の充電器、名刺、資料、スーツ',
  photo: 'カメラ、カメラの充電器<カメラのコンセント',
  dinner: 'きれいめの服、きれいめの靴<ハイヒール、小さいバッグ<イブニングバッグ、アクセサリー<ジュエリー',
  todo: '飛行機の予約、ホテルの予約、パスポートの有効期限の確認、渡航制限の確認<@abroad:渡航制限の確認、クレジット上限額の増額、渡航先を銀行に知らせる、現地通貨の準備、オンラインチェックイン、ゴミ出し、冷蔵庫の整理、植物の水やり、すべての窓を閉じる、水・ガスの元栓を閉める、電源コンセントを抜く、ホームセキュリティのセット',
};
const REV_AT = 1798350455125, REV_SKIP = ['シャツ', 'スカート', 'ビザ']; // 作成済みの旅行には足さないもの
// 一度だけ。旅行の中で足したもの（初期リストから来ていないもの）と、チェックずみのものは残す
export function reviseRecords(recs, first = [...recs.values()].some(r => r.k === 'trip' && !r.del)) {
  if (!first || recs.has('seed-revise-1')) return [];
  const out = new Map([['seed-revise-1', { id: 'seed-revise-1', k: 'mark', u: REV_AT }]]), live = [...recs.values()].filter(r => !r.del), was = new Map(live.map(r => [r.id, r]));
  const put = r => out.set(r.id, { ...r, u: Math.max(REV_AT, (recs.get(r.id)?.u || 0) + 1) }), kill = r => put({ id: r.id, k: r.k, del: 1 }), on = key => was.has('cat-' + key);
  const pool = live.filter(r => r.k === 'tpl' && !r.local), used = new Map(), added = [], from = new Map();
  for (const [key, list] of Object.entries(LISTS)) if (on(key)) L(list).forEach((x, i) => {
    const [name, ...old] = x.split('<'), cat = 'cat-' + key;
    const names = [[key, name], ...old.map(n => (n[0] === '@' ? n.slice(1).split(':') : [key, n]))], hit = names.map(([k, n]) => pool.find(r => !used.has(r.id) && r.cat === 'cat-' + k && r.name === n)).find(Boolean);
    const r = { ...(hit || { id: `tpl-${key}-r${i}`, k: 'tpl', rule: name === 'キャミソール' ? D(1, 1) : 1 }), cat, name, off: 0, o: i + 1 };
    if (!hit && (recs.has(r.id) || live.some(q => q.k === 'tpl' && q.local && q.name === name))) return; // 現地で買うものにもうあれば足さない
    used.set(r.id, r); from.set(r.id, names); added.push(r); put(r);
  });
  // 自分で足した初期リストの項目（番号の付き方が違う）には触らない
  pool.filter(r => !used.has(r.id) && /^tpl-/.test(r.id) && LISTS[r.cat.slice(4)]).forEach(kill);
  live.filter(r => (r.k === 'cat' || r.k === 'tc') && r.name === 'トイレ').forEach(r => put({ ...r, name: '洗面用具' }));
  for (const t of live.filter(r => r.k === 'trip')) {
    const its = live.filter(r => r.k === 'it' && r.trip === t.id && !r.local), tc = cat => `${t.id}:${cat}`, names = new Set(), last = {}, keep = r => { names.add(r.name); last[r.tc] = Math.max(last[r.tc] || 0, r.o || 0); };
    for (const r of its) {
      const old = was.get(r.src), now = used.get(r.src);
      if (!now) { const name = r.name.replace(/^\S+ ?Watchの充電器$/, 'スマートウォッチの充電器'), gone = old && LISTS[old.cat.slice(4)] && /^tpl-/.test(old.id) && !r.done && r.name !== '年越しそば'; if (gone) kill(r); else { if (name !== r.name) put({ ...r, name }); keep({ ...r, name }); } continue; }
      const base = r.name.replace(/（[^）]*）$/, ''), src = from.get(r.src), same = [old.name, ...src.map(x => x[1])].some(n => n === r.name || n === base) || (now.name === 'スマートウォッチ' && /Watch/.test(r.name));
      const to = was.has(tc(now.cat)) && [old.cat, ...src.map(x => 'cat-' + x[0])].some(c => tc(c) === r.tc) ? tc(now.cat) : r.tc, n = { ...r, name: same ? now.name : r.name, tc: to };
      if (n.name !== r.name || n.tc !== r.tc) { if (n.tc !== r.tc) n.o = 100 + now.o; put(n); } keep(n);
    }
    const srcs = new Set(its.map(r => r.src));
    for (const x of added) if (was.has(tc(x.cat)) && !srcs.has(x.id) && !names.has(x.name) && !REV_SKIP.includes(x.name)) { const id = `${t.id}:${x.id}`, k = tc(x.cat); names.add(x.name); if (!was.has(id)) put({ id, k: 'it', trip: t.id, tc: k, name: x.name, rule: x.rule, local: 0, done: 0, src: x.id, o: last[k] = (last[k] || 0) + 1 }); }
  }
  return [...out.values()];
}
// 旅行の持ち物の名前から、メモのカッコ書きを外す（「（予備）」のように物を見分けるものは残す）。財布は新しいものと2つ持つ。一度だけ
const TIDY_AT = 1798350777274;
export function tidyRecords(recs) {
  const its = [...recs.values()].filter(r => r.k === 'it' && !r.del); if (!its.length || recs.has('seed-tidy-1')) return [];
  const out = [{ id: 'seed-tidy-1', k: 'mark', u: TIDY_AT }], up = r => Math.max(TIDY_AT, r.u + 1);
  for (const r of its) {
    const name = r.name.replace(/（[^）]*(届いたら|入れる)）$/, ''); if (name !== r.name) out.push({ ...r, name, u: up(r) });
    if (name === '新しい財布' && !its.some(x => x.trip === r.trip && x.name === '財布')) out.push({ ...r, id: r.trip + ':wallet', name: '財布', src: '', done: 0, o: r.o + .5, u: TIDY_AT });
  }
  return out;
}
// カテゴリの標準の並び（いつも使う順。2026-12-27）。初期リストも作成済みの旅行も一度だけそろえる。ToDo はいちばん下、自分で足したカテゴリはその手前
const ORDER_AT = 1798350906512, ORDER = ['body', 'carry', 'must', 'wear', 'toilet', 'abroad', 'plane', 'train', 'bus', 'car', 'hotel', 'rental', 'home', 'work', 'photo', 'dinner'].map(k => 'cat-' + k);
export function orderRecords(recs, first = [...recs.values()].some(r => r.k === 'trip' && !r.del)) {
  if (!first || recs.has('seed-order-1')) return [];
  const at = r => { const c = r.k === 'cat' ? r.id : r.cat, n = ORDER.indexOf(c); return c === 'cat-todo' ? 1000 : n < 0 ? 100 + (r.o || 0) : n + 1; };
  return [{ id: 'seed-order-1', k: 'mark', u: ORDER_AT }, ...[...recs.values()].filter(r => !r.del && (r.k === 'cat' || r.k === 'tc') && r.o !== at(r)).map(r => ({ ...r, o: at(r), u: Math.max(ORDER_AT, r.u + 1) }))];
}
// 今の旅から、ほかの物と一緒に持つので数えなくてよいものを外す。一度だけ（あとで自分で足したものは消さない）
const TRIM_AT = 1798351081831;
export function trimRecords(recs) {
  if (recs.has('seed-trim-1') || !recs.has(TUNE_TRIP)) return [];
  const gone = [...recs.values()].filter(r => r.k === 'it' && !r.del && r.trip === TUNE_TRIP && ['カメラケース', 'microSDカード', 'スマートトラッカー'].includes(r.name));
  return [{ id: 'seed-trim-1', k: 'mark', u: TRIM_AT }, ...gone.map(r => ({ id: r.id, k: r.k, del: 1, u: Math.max(TRIM_AT, r.u + 1) }))];
}
// 今の旅の静電気対策グッズを「身につけるもの」のいちばん下へ移す。一度だけ
const WEAR_AT = 1798351154663;
export function wearRecords(recs) {
  const tc = TUNE_TRIP + ':cat-body', to = recs.get(tc);
  if (recs.has('seed-wear-1') || !to || to.del) return [];
  const its = [...recs.values()].filter(r => r.k === 'it' && !r.del && r.trip === TUNE_TRIP), end = Math.max(0, ...its.filter(r => r.tc === tc).map(r => r.o || 0));
  return [{ id: 'seed-wear-1', k: 'mark', u: WEAR_AT }, ...its.filter(r => r.name === '静電気対策グッズ' && r.tc !== tc).map((r, i) => ({ ...r, tc, o: end + 1 + i, u: Math.max(WEAR_AT, r.u + 1) }))];
}
// 「厚手のコート」を「ダウンジャケット」にし、頭痛薬は常備薬にまとめる（初期リストも旅行も）。一度だけ
const DOWN_AT = 1798351184682;
export function downRecords(recs) {
  const all = [...recs.values()].filter(r => !r.del);
  if (recs.has('seed-down-1') || !all.some(r => r.k === 'trip')) return [];
  return [{ id: 'seed-down-1', k: 'mark', u: DOWN_AT }, ...all.filter(r => (r.k === 'it' || r.k === 'tpl') && r.name === '厚手のコート').map(r => ({ ...r, name: 'ダウンジャケット', u: Math.max(DOWN_AT, r.u + 1) })),
    ...all.filter(r => (r.k === 'it' || r.k === 'tpl') && r.name === '頭痛薬' && all.some(x => x.k === r.k && x.trip === r.trip && x.name === '常備薬')).map(r => ({ id: r.id, k: r.k, del: 1, u: Math.max(DOWN_AT, r.u + 1) }))];
}
// 今の旅の電車とバスから、見直しで「いらない」と決めたものを外す。一度だけ（飛行機の耳せんは残す）
const RIDE_AT = 1798351288713;
export function rideRecords(recs) {
  if (recs.has('seed-ride-1') || !recs.has(TUNE_TRIP)) return [];
  const no = { [TUNE_TRIP + ':cat-train']: ['本', '水筒'], [TUNE_TRIP + ':cat-bus']: ['耳せん'] };
  return [{ id: 'seed-ride-1', k: 'mark', u: RIDE_AT }, ...[...recs.values()].filter(r => r.k === 'it' && !r.del && no[r.tc]?.includes(r.name)).map(r => ({ id: r.id, k: r.k, del: 1, u: Math.max(RIDE_AT, r.u + 1) }))];
}
// シャンプー類は現地で買うのを基本にする（初期リストも旅行も）。一度だけ。もう用意した（チェック済みの）ものは動かさない
const LOCAL_AT = 1798351406405;
export function localRecords(recs, first = [...recs.values()].some(r => r.k === 'trip' && !r.del)) {
  if (!first || recs.has('seed-local-1')) return [];
  const all = [...recs.values()].filter(r => !r.del && (r.k === 'tpl' || r.k === 'it')), out = [{ id: 'seed-local-1', k: 'mark', u: LOCAL_AT }], end = {}, key = r => r.trip || '';
  for (const r of all) if (r.local) end[key(r)] = Math.max(end[key(r)] || 0, r.o || 0);
  for (const name of ['シャンプー', 'コンディショナー', 'ボディソープ']) for (const r of all) if (r.name === name && !r.local && !r.done && (r.cat || r.tc.split(':')[1]) === 'cat-toilet')
    out.push({ ...r, local: 1, [r.k === 'tpl' ? 'cat' : 'tc']: '', o: end[key(r)] = (end[key(r)] || 0) + 1, u: Math.max(LOCAL_AT, r.u + 1) });
  return out;
}
// 「傘」を「折りたたみ傘」にする（初期リストも旅行も）。一度だけ
const FOLD_AT = 1798351596272;
export function foldRecords(recs) {
  const all = [...recs.values()].filter(r => !r.del);
  if (recs.has('seed-fold-1') || !all.some(r => r.k === 'trip')) return [];
  return [{ id: 'seed-fold-1', k: 'mark', u: FOLD_AT }, ...all.filter(r => (r.k === 'it' || r.k === 'tpl') && r.name === '傘').map(r => ({ ...r, name: '折りたたみ傘', u: Math.max(FOLD_AT, r.u + 1) }))];
}
// 今の旅で自分で足した1件を、携帯品から洗面用具の「薬（予備）」のすぐ下へ移す。一度だけ
const TRUNK_AT = 1798351720917, TRUNK_ITEM = 'my5d5wdj4pqmlt';
export function trunkRecords(recs) {
  const r = recs.get(TRUNK_ITEM), tc = TUNE_TRIP + ':cat-toilet', to = recs.get(tc);
  if (recs.has('seed-trunk-1') || !r || !to || to.del) return [];
  const mark = { id: 'seed-trunk-1', k: 'mark', u: TRUNK_AT }; if (r.del || r.tc === tc) return [mark];
  const its = [...recs.values()].filter(x => x.k === 'it' && !x.del && x.tc === tc).sort((a, b) => (a.o || 0) - (b.o || 0)), n = its.findIndex(x => x.name === '薬（予備）'), at = n < 0 ? its.length - 1 : n, p = its[at]?.o || 0;
  const bag = (recs.get(TUNE_TRIP)?.bags || []).map(id => recs.get(id)).find(b => b && !b.del && b.kind === 'c'); // 預けるカバンに入れる
  return [mark, { ...r, tc, ...(bag ? { bag: bag.id } : {}), o: its[at + 1] ? (p + its[at + 1].o) / 2 : p + 1, u: Math.max(TRUNK_AT, r.u + 1) }];
}
// 使わないと決めたカテゴリ（2026-12-27）。DROP_AT より前の記録だけを消すので、「消したカテゴリを戻す」で戻したものはそのまま残る
const DROP = ['camp', 'cruise', 'second', 'bike', 'ship', 'beach', 'pool', 'winter', 'golf', 'cycle', 'gym', 'hike', 'fes', 'baby'].map(k => 'cat-' + k), DROP_AT = 1798345775444;
export function dropRecords(recs) {
  const cats = new Set(DROP.filter(id => { const c = recs.get(id); return c && !c.del && c.u < DROP_AT; }));
  return [...recs.values()].filter(r => !r.del && (cats.has(r.id) || (r.k === 'tpl' && !r.local && cats.has(r.cat)))).map(r => ({ id: r.id, k: r.k, del: 1, u: Math.max(DROP_AT, r.u + 1) }));
}
// 中身の見直し（2026-12-27）。off = 候補に下げる / del = 消す / on = 候補から上げる・なければ足す
const TUNE_AT = 1798346098288, TUNE_TRIP = 'my5aq0zj38swnf', L = s => s.split('、').filter(Boolean);
const TUNE = {
  must: { off: 'カメラ、本、ハンドバッグ、ジュエリー', on: '充電ケーブル、ティッシュ・ウェットティッシュ、エコバッグ' },
  hotel: { off: '水着、水着用カバーアップ', on: 'スリッパ、部屋着' },
  plane: { on: '搭乗券、ネックピロー、アイマスク、耳せん、着圧ソックス、機内用の上着' },
  abroad: { off: '予防接種証明書、ビザ、旅行ガイド', on: 'クレジットカード、クレジットカード（予備）、海外旅行保険の証書、パスポートのコピー、eSIM・海外用の通信、ユーロ', name: { '電気コンセント': '変換プラグ' } },
  wear: { off: 'カジュアルなシャツ、スカート、ドレス', on: 'あたたかい肌着、手袋、ニット帽' },
  toilet: { del: '除光液、脱毛製品、ネイルポリッシュ', on: '日焼け止め、リップクリーム、液体用の透明袋、洗濯ネット、小さい物干し' },
  photo: { off: 'カメラのコンセント、三脚、各種レンズ' },
  todo: { off: 'スノーギアのレンタル、サーモスタットの温度を下げる', on: 'オンラインチェックイン、冷蔵庫の整理' },
};
const tuneRule = n => (n === 'あたたかい肌着' ? D(1, 1) : 1);
// 一度だけ。消したカテゴリや、この見直しより後に直したものには触らない
// 旅行がまだない端末（はじめて開いた・同期する前）では印を付けない。先に印だけが同期されると、ほかの端末で見直しが止まるため
export function tuneRecords(recs, first = [...recs.values()].some(r => r.k === 'trip' && !r.del)) {
  if (!first || recs.get('seed-tune-1')?.u >= TUNE_AT + 1) return [];
  const out = [{ id: 'seed-tune-1', k: 'mark', u: TUNE_AT + 1 }], m = new Map(recs), all = f => [...m.values()].filter(r => !r.del && f(r)).sort((a, b) => (a.o || 0) - (b.o || 0));
  const set = r => { const old = m.get(r.id); if (old && old.u >= TUNE_AT) return; const n = { ...r, u: TUNE_AT }; m.set(r.id, n); out.push(n); }, kill = r => set({ id: r.id, k: r.k, del: 1 });
  for (const [key, t] of Object.entries(TUNE)) {
    const cat = 'cat-' + key; if (!m.has(cat) || m.get(cat).del) continue;
    const list = all(r => r.k === 'tpl' && r.cat === cat && !r.local), by = n => list.find(r => r.name === n); let o = Math.max(0, ...list.filter(r => !r.off).map(r => r.o || 0));
    L(t.off || '').forEach(n => by(n) && set({ ...by(n), off: 1 }));
    L(t.del || '').forEach(n => by(n) && kill(by(n)));
    for (const [x, y] of Object.entries(t.name || {})) if (by(x) && !by(y)) set({ ...by(x), name: y });
    L(t.on || '').forEach((n, i) => { const r = by(n); if (r) { if (r.off) set({ ...r, off: 0, o: ++o }); } else set({ id: `tpl-${key}-t${i}`, k: 'tpl', cat, name: n, rule: tuneRule(n), off: 0, o: ++o }); });
  }
  const trip = m.get(TUNE_TRIP); if (!trip || trip.del) return out;
  // 今の旅にも同じ見直しをする。チェックずみのものは消さない
  const T = TUNE_TRIP, names = () => new Set(all(r => r.k === 'it' && r.trip === T && !r.local).map(r => r.name));
  for (const key of ['must', 'wear', 'toilet', 'abroad', 'plane', 'hotel']) {
    const cat = 'cat-' + key, tc = `${T}:${cat}`, c = m.get(cat), t = TUNE[key]; if (m.get(tc)?.del) continue;
    if (!m.has(tc)) { if (!c || c.del) continue; set({ id: tc, k: 'tc', trip: T, cat, name: c.name, icon: c.icon, o: c.o }); }
    const mine = all(r => r.k === 'it' && r.tc === tc && !r.local);
    mine.filter(r => !r.done && L([t.off, t.del].filter(Boolean).join('、')).includes(r.name)).forEach(kill);
    mine.filter(r => t.name?.[r.name]).forEach(r => set({ ...r, name: t.name[r.name] }));
    let o = Math.max(0, ...mine.map(r => r.o || 0)); const have = names();
    const want = mine.length ? L(t.on || '').map(n => all(r => r.k === 'tpl' && r.cat === cat && r.name === n)[0]).filter(Boolean) : all(r => r.k === 'tpl' && r.cat === cat && !r.local && !r.off);
    if (key === 'abroad') want.push(...all(r => r.k === 'tpl' && r.cat === cat && r.name === '年越しそば'));
    for (const r of want) if (!have.has(r.name)) have.add(r.name), set({ id: `${T}:${r.id}`, k: 'it', trip: T, tc, name: r.name, rule: r.rule, local: 0, done: 0, src: r.id, o: ++o });
  }
  return out;
}
