/* The day in Hong Kong: solar and lunar date, stems and branches, solar term, and whether it is a general holiday. */
export const ZONE = 'Asia/Hong_Kong';
const STEMS = '甲乙丙丁戊己庚辛壬癸'; const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'; const ANIMALS = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
const TERMS = ['春分', '清明', '穀雨', '立夏', '小滿', '芒種', '夏至', '小暑', '大暑', '立秋', '處暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '驚蟄'];
// A day is its number since 1 January 1970, as the calendar in Hong Kong counts.
const parts = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, year: 'numeric', month: 'numeric', day: 'numeric' });
export const today = (now = Date.now()) => { const p = Object.fromEntries(parts.formatToParts(now).map((q) => [q.type, +q.value])); return Date.UTC(p.year, p.month - 1, p.day) / 864e5; };
export const day = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;
export const untilMidnight = (now = Date.now()) => 864e5 - (now + 288e5) % 864e5;
const solar = (n) => { const d = new Date(n * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), week: d.getUTCDay() }; };
// The moment of new moon number k (0 = January 2000), in days since 1970, Universal Time (Meeus, chapter 49).
function newMoon(k) {
  const T = k / 1236.85; const r = Math.PI / 180; const E = 1 - .002516 * T - .0000074 * T * T; const s = (x) => Math.sin(x * r);
  const M = 2.5534 + 29.1053567 * k - .0000014 * T * T; const N = 201.5643 + 385.81693528 * k + .0107582 * T * T; const F = 160.7108 + 390.67050284 * k - .0016118 * T * T; const O = 124.7746 - 1.56375588 * k + .0020672 * T * T;
  const j = 2451550.09766 + 29.530588861 * k + .00015437 * T * T - .4072 * s(N) + .17241 * E * s(M) + .01608 * s(2 * N) + .01039 * s(2 * F) + .00739 * E * s(N - M) - .00514 * E * s(N + M) + .00208 * E * E * s(2 * M) - .00111 * s(N - 2 * F) - .00057 * s(N + 2 * F) + .00056 * E * s(2 * N + M) - .00042 * s(3 * N) + .00042 * E * s(M + 2 * F) + .00038 * E * s(M - 2 * F) - .00024 * E * s(2 * N - M) - .00017 * s(O) - .00007 * s(N + 2 * M) + .00004 * s(2 * N - 2 * F) + .00004 * s(3 * M) + .00003 * s(N + M - 2 * F) + .00003 * s(2 * N + 2 * F) - .00003 * s(N + M + 2 * F) + .00003 * s(N - M + 2 * F) - .00002 * s(N - M - 2 * F) - .00002 * s(3 * N + M) + .00002 * s(4 * N)
    + .000325 * s(299.77 + .107408 * k - .009173 * T * T) + .000165 * s(251.88 + .016321 * k) + .000164 * s(251.83 + 26.651886 * k) + .000126 * s(349.42 + 36.412478 * k) + .00011 * s(84.66 + 18.206239 * k);
  return j - 2440587.5 - 70 / 86400;
}
const firstDay = (k) => Math.floor(newMoon(k) + 1 / 3); // the day in Hong Kong
const solstice = (y) => { let n = day(y, 12, 19); while (term(n) !== '冬至') n++; return n; };
const monthAt = (n) => { let k = Math.round((n - 10962) / 29.530588861) + 1; while (firstDay(k) > n) k--; return k; };
const zhong = (k) => { for (let n = firstDay(k); n < firstDay(k + 1); n++) if (slot(n + 1) !== slot(n) && slot(n + 1) % 2 === 0) return true; return false; };
// The months from the one that holds the winter solstice of year y - 1 up to the next such month; of thirteen, the first without a principal term is the leap month.
const books = new Map();
function book(y) {
  if (books.has(y)) return books.get(y);
  const a = monthAt(solstice(y - 1)); const b = monthAt(solstice(y)); const out = []; let m = 11; let free = b - a === 13;
  for (let k = a; k < b; k++) { let leap = false; if (k > a) { if (free && !zhong(k)) { leap = true; free = false; } else m = m % 12 + 1; } out.push({ start: firstDay(k), days: firstDay(k + 1) - firstDay(k), m, leap, y: k - a < 3 && m > 10 ? y - 1 : y }); }
  books.set(y, out); return out;
}
function lunar(n) {
  const y = solar(n).y; const all = [...book(y), ...book(y + 1)]; const q = all.findLast((p) => p.start <= n);
  return { y: q.y, m: q.m, leap: q.leap, d: n - q.start + 1, days: q.days };
}
// How far the sun has gone round, in degrees, good to about a hundredth.
function sun(t) {
  const c = (t / 864e5 + 2440587.5 - 2451545) / 36525; const r = Math.PI / 180; const g = (357.52911 + 35999.05029 * c) * r; const o = (125.04 - 1934.136 * c) * r;
  const l = 280.46646 + 36000.76983 * c + (1.914602 - .004817 * c) * Math.sin(g) + .019993 * Math.sin(2 * g) + .000289 * Math.sin(3 * g) - .00569 - .00478 * Math.sin(o);
  return ((l % 360) + 360) % 360;
}
const slot = (n) => Math.floor(sun(n * 864e5 - 288e5) / 15); // at midnight in Hong Kong
export const term = (n) => (slot(n + 1) !== slot(n) ? TERMS[slot(n + 1)] : null);
function easter(y) {
  const a = y % 19; const b = Math.floor(y / 100); const c = y % 100; const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30; const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7; const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const k = h + l - 7 * m + 114; return day(y, Math.floor(k / 31), k % 31 + 1);
}
// The general holidays of a year. One that falls on a Sunday or on another holiday moves to the next free day.
const years = new Map();
export function holidays(y) {
  if (years.has(y)) return years.get(y);
  const out = new Map(); const first = day(y, 1, 1); const find = (m, d) => book(y).find((q) => q.m === m && q.y === y && !q.leap).start + d - 1;
  let ching = day(y, 4, 3); while (term(ching) !== '清明') ching++;
  const e = easter(y); const newYear = find(1, 1); const list = [[first, '元旦'], [newYear, '年初一'], [newYear + 1, '年初二'], [newYear + 2, '年初三'], [ching, '清明節'], [e - 2, '耶穌受難節'], [e - 1, '受難節翌日'], [e + 1, '復活節'], [day(y, 5, 1), '勞動節'], [find(4, 8), '佛誕'], [find(5, 5), '端午節'], [day(y, 7, 1), '回歸紀念日'], [find(8, 15) + 1, '中秋節翌日'], [day(y, 10, 1), '國慶日'], [find(9, 9), '重陽節'], [day(y, 12, 25), '聖誕節'], [day(y, 12, 26), '聖誕節翌日']];
  const sunday = (n) => solar(n).week === 0; const late = [];
  for (const [n, name] of list) if (sunday(n) || out.has(n)) late.push([n, name]); else out.set(n, name);
  for (const [n, name] of late) { let k = n; while (sunday(k) || out.has(k)) k++; out.set(k, name === '年初一' || name === '年初二' || name === '年初三' ? '年初四' : name === '中秋節翌日' ? '中秋節後第二日' : /翌日$/.test(name) ? name : `${name}翌日`); if (sunday(n) && !out.has(n)) out.set(n, name); }
  years.set(y, out); return out;
}
const DIGITS = '一二三四五六七八九十'; const MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const lunarDay = (d) => (d <= 10 ? `初${DIGITS[d - 1]}` : d < 20 ? `十${DIGITS[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${DIGITS[d - 21]}` : '三十');
export function almanac(n) {
  const s = solar(n); const l = lunar(n);
  const long = l.days === 30; const k = ((n + 17) % 60 + 60) % 60; const yk = ((l.y - 4) % 60 + 60) % 60; const name = holidays(s.y).get(n) ?? null; let next = n + 1; while (!term(next)) next++;
  return { n, ...s, lunar: l, monthEn: ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][s.m - 1], monthZh: `${MONTHS[s.m - 1].replace('正', '一')}`, weekEn: ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][s.week], weekZh: `星期${'日一二三四五六'[s.week]}`,
    lunarYear: STEMS[yk % 10] + BRANCHES[yk % 12], animal: ANIMALS[yk % 12], lunarMonth: `${l.leap ? '閏' : ''}${MONTHS[l.m - 1]}${long ? '大' : '小'}`, lunarDay: lunarDay(l.d), pillar: STEMS[k % 10] + BRANCHES[k % 12], clash: `${ANIMALS[k % 12]}日沖${ANIMALS[(k + 6) % 12]}`, term: term(n), nextTerm: { name: term(next), in: next - n }, holiday: name, red: s.week === 0 || name !== null };
}
