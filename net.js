// 地名・写真（日本語Wikipedia）と天気（Open-Meteo）。どちらも登録不要。送るのは地名と座標・日付だけ
import { addDays, diffDays, todayIso } from './logic.js';
const j = async (u, sig) => { const r = await fetch(u, { signal: sig }); if (!r.ok) throw new Error(r.status); return r.json(); };
const NOISE = /事件|事故|災害|企業|事業者|会社|一覧|選手|球場|大学|高等学校|系列局|放送局/;
export async function searchPlaces(name, sig) {
  const w = 'https://ja.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', generator: 'prefixsearch', gpssearch: name, gpslimit: 10, prop: 'coordinates|description|pageimages', colimit: 'max', piprop: 'thumbnail|name', pithumbsize: 960, pilimit: 'max', redirects: 1, format: 'json', origin: '*' });
  const m = 'https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ count: 4, language: 'ja', name });
  const [a, b] = await Promise.allSettled([j(w, sig), j(m, sig)]);
  if (a.status === 'rejected' && b.status === 'rejected') throw a.reason;
  const out = Object.values(a.value?.query?.pages || {}).filter(p => p.coordinates && !NOISE.test(p.title + (p.description || ''))).sort((x, y) => x.index - y.index)
    .map(p => ({ name: p.title.replace(/ \(.+\)$/, ''), sub: p.description || '', lat: p.coordinates[0].lat, lon: p.coordinates[0].lon, img: p.thumbnail?.source, file: p.pageimage }));
  for (const p of b.value?.results || []) if (!out.some(o => Math.abs(o.lat - p.latitude) < .3 && Math.abs(o.lon - p.longitude) < .3)) out.push({ name: p.name, sub: [p.country, p.admin1].filter(Boolean).join('・'), lat: p.latitude, lon: p.longitude });
  return out.slice(0, 7);
}
export async function pageImage(title) {
  const d = await j('https://ja.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', titles: title, prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: 960, redirects: 1, format: 'json', origin: '*' }));
  const p = Object.values(d.query?.pages || {})[0]; return p?.thumbnail ? { img: p.thumbnail.source, file: p.pageimage } : null;
}
export async function shrink(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const s = Math.min(1, 800 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .72);
  } finally { URL.revokeObjectURL(url); }
}
export const fetchPhoto = async url => shrink(await (await fetch(url)).blob());

const rows = (d, rain, extra) => d.time.map((date, i) => ({ date, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], rain: d[rain][i], ...extra })).filter(r => r.max != null && r.min != null);
// 予報が出るのは約2週間先まで。それより先の日は、過去の同じ日付の実績を目安として返す（past に年が入る）
export async function weather(trip) {
  const today = todayIso(), from = trip.start > today ? trip.start : today, end = diffDays(from, trip.end) > 29 ? addDays(from, 29) : trip.end;
  if (end < from) return { days: [] };
  const base = d => new URLSearchParams({ latitude: trip.lat, longitude: trip.lon, timezone: 'auto', ...d });
  const cur = await j('https://api.open-meteo.com/v1/forecast?' + base({ current: 'temperature_2m,weather_code', daily: 'temperature_2m_max,temperature_2m_min', forecast_days: 1 }));
  const now = { t: cur.current.temperature_2m, code: cur.current.weather_code, max: cur.daily.temperature_2m_max[0], min: cur.daily.temperature_2m_min[0] };
  const lim = addDays(today, 14); let out = [];
  if (from <= lim) out = rows((await j('https://api.open-meteo.com/v1/forecast?' + base({ daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max', start_date: from, end_date: end < lim ? end : lim }))).daily, 'precipitation_probability_max');
  const next = out.length ? addDays(out[out.length - 1].date, 1) : from;
  if (next <= end) {
    const back = (iso, n) => addDays(`${+iso.slice(0, 4) - n}-${iso.slice(5, 7)}-01`, +iso.slice(8) - 1);
    let n = 1; while (back(end, n) > addDays(today, -8)) n++;
    const s = back(next, n);
    const past = rows((await j('https://archive-api.open-meteo.com/v1/archive?' + base({ daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum', start_date: s, end_date: back(end, n) }))).daily, 'precipitation_sum');
    out = out.concat(past.map(r => ({ ...r, past: +r.date.slice(0, 4), date: addDays(next, diffDays(s, r.date)) })).filter(r => r.date <= end));
  }
  return { now, days: out };
}
export const wIcon = c => c === 0 ? '☀️' : c <= 2 ? '🌤️' : c === 3 ? '☁️' : c <= 48 ? '☁️' : c <= 67 || (c >= 80 && c <= 82) ? '🌧️' : c <= 77 || c <= 86 ? '🌨️' : '⛈️';
export const wName = c => c === 0 ? '快晴' : c <= 2 ? '晴れ' : c === 3 ? 'くもり' : c <= 48 ? '霧' : c <= 67 || (c >= 80 && c <= 82) ? '雨' : c <= 77 || c <= 86 ? '雪' : '雷雨';
