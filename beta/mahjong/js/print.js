// Prints one day of the start screen's calendar on a sheet of paper, 272 × 336 of its own pixels.
import { almanac } from './almanac.js';
import { ANIMAL, BAD, DAYS, DONT, GOOD, JOKES, holidayName } from './jokes.js';
import { english, t } from './text.js';

export const PAGE = { w: 272, h: 336 };
const HEI = '"Chiron Hei HK","PingFang HK","Microsoft JhengHei",sans-serif'; const SONG = '"Noto Serif HK","Songti TC",serif';
const DIGIT = 'Archivo,"Arial Black",sans-serif'; const LATIN = 'Besley,Georgia,serif';
const pick = (list, n) => list[((n * 7) % list.length + list.length) % list.length];

// Where the choices under 宜 are, as { name: [word, x, y, w, h] }.
export function choices(saved) {
  const X = 45; const Y = 151; const W = 171; const H = 95; const out = {}; const names = [...(saved ? ['resume'] : []), 'alone', 'open', 'join'];
  if (!english()) names.forEach((name, i) => { out[name] = [t(name), X + i * W / names.length, Y, W / names.length, H]; });
  else if (saved) names.forEach((name, i) => { out[name] = [t(name), X + (i % 2) * W / 2, Y + (i > 1) * H / 2, W / 2, H / 2]; });
  else { out.alone = [t('alone'), X, Y, W, H / 2]; out.open = [t('open'), X, Y + H / 2, W / 2, H / 2]; out.join = [t('join'), X + W / 2, Y + H / 2, W / 2, H / 2]; }
  out.faanTable = [t('faanTable'), X, Y + H, W / 2, 40]; out.settings = [t('settings'), X + W / 2, Y + H, W / 2, 40];
  return out;
}

export function spoken(n) { // the day in words, for screen readers
  const a = almanac(n);
  if (!english()) return `${a.y}年${a.m}月${a.d}日 ${a.weekZh}${a.holiday ? `，${a.holiday}` : ''}`;
  const name = (s) => s[0] + s.slice(1).toLowerCase(); return `${name(a.weekEn)}, ${name(a.monthEn)} ${a.d}, ${a.y}${a.holiday ? `, ${holidayName(a.holiday)}` : ''}`;
}

const picture = (src) => new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = `mahjong/img/home/${src}.webp`; });
let stock = [null, null]; export const paperReady = Promise.all([picture('sheet'), picture('ink')]).then((r) => { stock = r; });
// The letters of one day only: a whole Chinese font is large.
export function fontsFor(n, saved) {
  const a = almanac(n); const L = english() ? 1 : 0; const words = Object.values(choices(saved)).map((c) => c[0]).join('');
  const all = [words, a.monthZh, a.weekZh, a.lunarYear, a.lunarMonth, a.lunarDay, a.clash, a.holiday, a.term, '年宜忌吉衰位', (DAYS[a.holiday] ?? pick(JOKES, a.n))[L], pick(DONT, a.n)[L], pick(GOOD, a.n)[L], pick(BAD, a.n)[L], 'Best Worst day'].join('');
  return Promise.all([['900 20px "Chiron Hei HK"', all], ['600 20px "Chiron Hei HK"', all], ['900 20px "Noto Serif HK"', `宜忌${a.animal}`], ['800 20px Archivo', '0'], ['800 20px Besley', 'A']].map(([f, s]) => document.fonts.load(f, s).catch(() => {})));
}

// k: screen pixels to one of the page's. pen: { name, on } circles a choice, `on` running from 0 to 1. over: the choice under the mouse, circled in gray until it is pressed.
export function printed(n, k, { saved = false, pen = null, over = null } = {}) {
  const a = almanac(n); const en = english(); const L = en ? 1 : 0; const spots = choices(saved);
  const make = () => { const el = document.createElement('canvas'); el.width = Math.round(PAGE.w * k); el.height = Math.round(PAGE.h * k); const g = el.getContext('2d'); g.scale(el.width / PAGE.w, el.height / PAGE.h); return [el, g]; };
  const [ink, g] = make(); const tone = a.red ? '#c4241e' : '#127339';
  const paint = (bare) => { g.globalCompositeOperation = bare ? 'destination-out' : 'source-over'; g.fillStyle = tone; }; // bare: letters left in the color of the paper
  const text = (s, x, y, font, gap = 0, align = 0) => { g.font = font; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const letters = [...s]; const wide = letters.map((c) => g.measureText(c).width + gap); let at = x - wide.reduce((p, q) => p + q, -gap) * (align + 1) / 2; letters.forEach((c, i) => { g.fillText(c, at, y); at += wide[i]; }); };
  const fitted = (s, x, y, room, weight, size, face = HEI) => { g.font = `${weight} ${size}px ${face}`; const w = g.measureText(s).width; g.font = `${weight} ${Math.min(size, size * room / w)}px ${face}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
  const column = (s, x, mid, size, pitch, weight = 900, face = HEI) => { g.font = `${weight} ${size}px ${face}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const letters = [...s]; letters.forEach((c, i) => g.fillText(c, x, mid + (i - (letters.length - 1) / 2) * pitch + size * .365)); };
  const lines = (words, x, mid, room, size, pitch, weight, face) => words.forEach((s, i) => fitted(s, x, mid + (i - (words.length - 1) / 2) * pitch + size * .35, room, weight, size, face));
  const box = (x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

  paint(0); text(String(a.y), 11, 33, `800 13px ${DIGIT}`, .3, -1); text(a.monthEn, 136, 33, `800 13px ${DIGIT}`, .3); text(a.monthZh, 260, 33.4, `900 13px ${HEI}`, .3, 1); text(String(a.d), 134, 107, `800 96px ${DIGIT}`, -3.3);
  const name = a.holiday ?? a.term; if (name) { const z = name.length > 5 ? 9 : name.length > 3 ? 11.5 : 15; const p = z * 1.13; const h = name.length * p + 8; box(262 - z - 7, 75 - h / 2, z + 7, h, 3); paint(1); column(name, 262 - (z + 7) / 2, 75, z, p); paint(0); }
  box(8, 114, 255, 37, [5, 5, 0, 0]); paint(1); text(a.weekEn, 64, 126.4, `800 10.6px ${LATIN}`, .6); text(a.weekZh, 64, 145.2, `900 18.6px ${HEI}`, 2.2); text(`${a.lunarYear}年`, 180, 126.2, `600 10.4px ${HEI}`, .3); text(a.lunarMonth, 233, 126.2, `600 10.4px ${HEI}`, .3); text(a.lunarDay, 208, 145.2, `900 18.6px ${HEI}`, 3);
  g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.arc(136, 132.6, 13.2, 0, 7); g.stroke(); column(a.animal, 136, 132.2, 17, 0, 900, SONG);
  paint(0); box(8, 151, 37, 135); paint(1); if (en) fitted('DO', 26.5, 224, 29, 800, 19, LATIN); else column('宜', 26.5, 218, 27, 0, 900, SONG); paint(0);
  g.strokeStyle = tone; g.lineWidth = 1.6; g.strokeRect(8.8, 151, 253.4, 173.5); g.lineWidth = 1.1; g.beginPath();
  for (const [x1, y1, x2, y2] of [[216, 151, 216, 286], [8, 286, 263, 286], [8, 304.5, 263, 304.5], [102, 286, 102, 304.5], [159, 286, 159, 304.5]]) { g.moveTo(x1, y1); g.lineTo(x2, y2); }
  for (const [, x, y, w, h] of Object.values(spots)) { if (x + w < 215) { g.moveTo(x + w, y); g.lineTo(x + w, y + h); } if (y + h < 285) { g.moveTo(x, y + h); g.lineTo(x + w, y + h); } } g.stroke();
  for (const [word, x, y, w, h] of Object.values(spots)) {
    if (!en && h > 50) { const n_ = [...word].length; const size = n_ > 3 ? 21.5 : w < 50 ? 25 : 27.5; column(word, x + w / 2, y + h / 2, size, n_ > 3 ? 22.6 : n_ > 2 ? size * 1.08 : 37); }
    else if (!en) text(word, x + w / 2, y + h / 2 + 6.6, `900 18px ${HEI}`, 2);
    else if (w > 100) fitted(word, x + w / 2, y + h / 2 + 8, w - 16, 900, 23);
    else { const s = word.split(' '); lines(s.length > 2 ? [s.slice(0, 2).join(' '), s.slice(2).join(' ')] : h < 45 || s.length < 2 ? [word] : s, x + w / 2, y + h / 2, w - 10, s.length > 1 && h > 45 ? 16.5 : 15.5, 18, 900); }
  }
  if (en) { fitted('DON’T', 239.5, 176, 40, 800, 15, LATIN); lines(pick(DONT, a.n)[1].split(' '), 239.5, 228, 41, 11.5, 15, 600); } else { column('忌', 239.5, 170, 26, 0, 900, SONG); column(pick(DONT, a.n)[0], 239.5, 234, 13.4, 18, 600); }
  const pair = (b, s, x, room) => { let size = 10.8; const wide = () => { g.font = `900 ${size}px ${HEI}`; const w1 = g.measureText(b).width; g.font = `600 ${size}px ${HEI}`; return [w1, w1 + 3.5 + g.measureText(s).width]; }; size *= Math.min(1, room / wide()[1]); const [w1, w] = wide(); text(b, x - w / 2, 299, `900 ${size}px ${HEI}`, 0, -1); text(s, x - w / 2 + w1 + 3.5, 299, `600 ${size}px ${HEI}`, 0, -1); };
  pair(en ? 'Best' : '吉位', pick(GOOD, a.n)[L], 55.5, 86); fitted(en ? `${ANIMAL[a.clash[0]]} day` : a.clash, 130.5, 299, 52, 600, 10); pair(en ? 'Worst' : '衰位', pick(BAD, a.n)[L], 211, 96);
  fitted(DAYS[a.holiday]?.[L] ?? (en && a.holiday ? holidayName(a.holiday) : pick(JOKES, a.n)[L]), 135.5, 319, 244, 900, 12.8);
  if (stock[1]) { g.globalCompositeOperation = 'destination-out'; g.drawImage(stock[1], 0, 0, PAGE.w, PAGE.h); } // the ink never covers evenly

  const [page, p] = make(); p.fillStyle = '#f3f0e6'; p.fillRect(0, 0, PAGE.w, PAGE.h); if (stock[0]) p.drawImage(stock[0], 0, 0, PAGE.w, PAGE.h);
  p.globalAlpha = .07; p.fillStyle = tone; p.font = `800 96px ${DIGIT}`; p.textAlign = 'center'; p.fillText(String(almanac(n + 1).d), 139, 110); // tomorrow shows through the thin paper
  p.globalAlpha = .93; p.globalCompositeOperation = 'multiply'; p.drawImage(ink, 0, 0, PAGE.w, PAGE.h); p.globalAlpha = 1;
  for (const [name, from, to, color] of [[over, over === pen?.name ? pen.on : 0, 1, '#77787c'], [pen?.name, 0, pen?.on, '#2a4796']]) { // the blue takes the place of the gray as it goes round
    if (!spots[name] || from >= to) continue; const [, x, y, w, h] = spots[name]; const full = (c) => (h > w ? Math.sign(c) * Math.abs(c) ** .7 : c); // squarer round a tall word
    p.strokeStyle = color; p.lineWidth = 2.6; p.lineCap = 'round'; p.beginPath();
    for (let i = Math.floor(60 * from); i <= 60 * to; i++) { const s = i / 60; const q = -1.1 - s * 6.9; const r = 1 + .05 * Math.sin(s * 9) - s * .05; const X = x + w / 2 + full(Math.cos(q)) * (w / 2 - 3.5) * r; const Y = y + h / 2 + full(Math.sin(q)) * (h / 2 - 3) * r; p.lineTo(X, Y); } p.stroke();
  }
  return page;
}
