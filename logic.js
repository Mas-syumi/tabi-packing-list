// 画面に依存しない計算。tests/logic.test.mjs で確かめる。
const DAY = 864e5;
export const toMs = iso => Date.parse(iso + 'T00:00:00Z');
export const addDays = (iso, n) => new Date(toMs(iso) + n * DAY).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
export const tripDays = t => (t.start && t.end ? Math.max(1, diffDays(t.start, t.end) + 1) : 1);
export const todayIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// rule: 数字 = 固定 / {per, plus, max, wash} = 日数から計算。trip.wash は「洗濯して何日分で回すか」（0 = 洗濯しない）
export function calcQty(rule, trip) {
  if (typeof rule !== 'object' || !rule) return Math.max(1, Number(rule) || 1);
  let days = tripDays(trip);
  if (rule.wash && trip.wash > 0) days = Math.min(days, trip.wash);
  let n = Math.ceil(days / Math.max(1, rule.per || 1));
  if (rule.max > 0) n = Math.min(n, rule.max);
  return Math.max(1, n + (Number(rule.plus) || 0));
}
export const itemQty = (item, trip) => (item.q > 0 ? item.q : calcQty(item.rule, trip));
// リストの＋−で数を変える。日数から計算する項目は、この旅行だけの数 q にする（計算と同じ数に戻れば計算どおり）
export function withQty(item, trip, n) {
  n = Math.min(99, Math.max(1, n));
  if (typeof item.rule !== 'object' || !item.rule) return { rule: n, q: 0 };
  return { q: n === calcQty(item.rule, trip) ? 0 : n };
}
export function ruleText(rule) {
  if (typeof rule !== 'object' || !rule) return Number(rule) > 1 ? `${rule}個` : '';
  return (rule.per > 1 ? `${rule.per}日に1つ` : '1日1つ') + (rule.plus > 0 ? `＋予備${rule.plus}` : '') + (rule.max > 0 ? `・最大${rule.max}` : '');
}

// 端末間の合流：記録1件ごとに、更新時刻 u の新しいほうを採る。削除も del:1 の記録として残すので復活しない
// 同じ時刻（どちらも初期リストのまま）のときは、本人が選んだ跡のあるほうを採る：無効 > 有効 > 選ばなかったカテゴリ
const rank = r => (r.del ? 0 : r.off ? 2 : 1), newer = (a, b) => a.u > b.u || (a.u === b.u && rank(a) > rank(b));
export function mergeRecs(local, remote) {
  const take = [], seen = new Map();
  for (const r of remote) {
    if (!r || typeof r.id !== 'string' || typeof r.k !== 'string' || !Number.isFinite(r.u)) continue;
    const s = seen.get(r.id);
    if (!s || newer(r, s)) seen.set(r.id, r);
  }
  for (const r of seen.values()) { const l = local.get(r.id); if (!l || newer(r, l)) take.push(r); }
  let ahead = false;
  for (const l of local.values()) { const r = seen.get(l.id); if (!r || newer(l, r)) { ahead = true; break; } }
  return { take, ahead };
}

export function distanceKm(a, b) {
  const R = Math.PI / 180, s = Math.sin, c = Math.cos;
  const x = s((b.lat - a.lat) * R / 2) ** 2 + c(a.lat * R) * c(b.lat * R) * s((b.lon - a.lon) * R / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.min(1, Math.sqrt(x))));
}

const half = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/　/g, ' ');
const LOCAL_RE = /^現地(で|調達)/;
function parseItem(raw) {
  let s = half(raw).trim().replace(/^(?:[-*・•●○□☐✓✔]|\d+[.)、]\s)\s*(?:\[[ xX]?\]\s*)?/, '').trim();
  if (!s) return null;
  let rule = 1, m, wash = 0;
  if ((m = s.match(/^(.+?日.+?)[\s・\/(（]+洗濯(?:する)?[)）]?$/))) { wash = 1; s = m[1]; }
  if ((m = s.match(/^(.+?)[\s/／:：(（]+(?:(\d+)日に|1日|毎日|日数分)\s*(?:1?[つ個枚着足本]|1)?\s*(?:[+＋]\s*(?:予備)?\s*(\d+))?\s*[)）]?$/))) {
    rule = { per: Math.max(1, Number(m[2]) || 1), plus: Number(m[3]) || 0, max: 0, wash }; s = m[1];
  } else if ((m = s.match(/^(.+?)\s*(?:[x×✕*]\s*(\d{1,2})|[(（]\s*(\d{1,2})\s*[つ個枚着足本]?\s*[)）]|\s(\d{1,2})\s*[つ個枚着足本]?|(\d{1,2})\s*[つ個枚着足本]?)$/i))) {
    rule = Math.max(1, Number(m[2] || m[3] || m[4] || m[5])); s = m[1];
  }
  s = s.replace(/[\s/／:：]+$/, '').trim();
  return s ? { name: s.slice(0, 80), rule } : null;
}
// Claudeの返事やメモから項目を読み取る。「# 服」「【服】」「服：」が見出し、「服：靴2、ベルト」の1行書きも可
export function parseItems(text) {
  const out = []; let cat = '';
  const push = raw => { const it = parseItem(raw); if (it) out.push({ ...it, cat: LOCAL_RE.test(cat) ? '' : cat, local: LOCAL_RE.test(cat) }); };
  for (const line0 of String(text).split(/\r?\n/)) {
    const line = line0.trim().replace(/\*\*/g, '');
    if (!line || /^(```|---)/.test(line) || /。$/.test(line)) continue; // 「。」で終わる行は会話文とみなす
    let m;
    if ((m = line.match(/^#+\s*(.+)$/)) || (m = line.match(/^【(.+?)】$/)) || (m = line.match(/^([^:：]+)[:：]$/))) { cat = m[1].replace(/^[-*・]\s*/, '').replace(/[:：]$/, '').trim(); continue; }
    if ((m = line.match(/^(?:[-*・]\s*)?([^:：、]{1,20})[:：]\s*(.+、.+)$/))) { cat = m[1].trim(); m[2].split('、').forEach(push); continue; }
    if (line.includes('、')) line.split('、').forEach(push); else push(line);
  }
  return out;
}
