// The start screen: a room with a television and a swinging fan, and the choices on a Hong Kong tear-off calendar floating over it.
// Sizes are in base pixels: --u is one of the room's (a picture of 844 × 800) and --v one of the calendar's (330 × 390).
import { almanac, day, today, untilMidnight } from './almanac.js';
import { paper } from './paper.js';
import { PAGE, choices, fontsFor, paperReady, printed, spoken } from './print.js';
import { h } from './ui.js';

const ROOM = { w: 844, h: 800, top: 205 }; // everything that matters is within the 390 below `top`
const PAD = { w: 330, h: 390, left: 12, right: 318, x: 29, y: 24.5 }; // the red card's edges, and where the page lies on it
const TV = { x: 70, y: 18, w: 160, h: 142, k: 2, cx: 148.4, cy: 89 }; const FAN = { x: 262, y: 0, w: 144, h: 146, k: 1.5, turns: 33 }; const TAU = Math.PI * 2;
const img = (src, v = '') => { const i = new Image(); i.src = `mahjong/img/home/${src}.webp${v}`; i.alt = ''; i.draggable = false; return i; };
const swing = (t) => .5 - .5 * Math.cos(t * TAU / 11); // where the fan's head points: 0 the television, 1 the calendar

/* room, calendar: the elements to fill. choose(name): called when a choice is pressed. seenDay: { get, set }, the last day shown on this device. */
export function createHome({ home, room, calendar, choose, seenDay }) {
  const place = (el, r) => { for (const [p, v] of [['left', r.x], ['top', r.y + ROOM.top], ['width', r.w], ['height', r.h]]) el.style[p] = `calc(${v} * var(--u))`; el.width = r.w * r.k; el.height = r.h * r.k; return el; };
  const wall = img('room'); wall.className = 'wall'; wall.fetchPriority = 'high'; const tv = place(h('canvas'), TV); const fan = place(h('canvas'), FAN); room.replaceChildren(wall, fan, tv);
  const back = h('img.leaves.back', { alt: '', draggable: 'false' }); const film = h('canvas.film'); const front = h('img.leaves', { alt: '', draggable: 'false' }); const spots = h('div.spots'); const date = h('p.unseen'); calendar.replaceChildren(back, film, front, date, spots);
  const boat = img('tv'); const head = img('fan', '?v=2'); const c = tv.getContext('2d'); const f = fan.getContext('2d'); let ready = false;
  Promise.all([boat.decode(), head.decode()]).then(() => { ready = true; television(3); blow(3); }).catch(() => {});

  let sheets = null; let flat = null; const start = () => { sheets = flat ? null : paper(film); if (!sheets) flat ??= film.getContext('2d'); }; start();
  film.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sheets = null; top = null; under = null; falling.length = 0; });
  film.addEventListener('webglcontextrestored', () => { start(); fit(); });

  // ---- size ----
  let at = { x: 0, y: 0, v: 1 }; let fine = 1; let wide = 1; let high = 1;
  function fit() {
    wide = home.clientWidth; high = home.clientHeight; if (!wide || !high) return; const edge = parseFloat(getComputedStyle(home).getPropertyValue('--pr')) || 0;
    const tall = wide < high * 1.15; // a nearly square window: the calendar is over the wall, above the title
    const u = Math.max(wide / ROOM.w, high / ROOM.h); const spare = high - 390 * u; const top_ = tall ? Math.min(0, (high - ROOM.h * u) / 2) : Math.min(0, Math.max(high - ROOM.h * u, spare * (spare < 0 ? .75 : .5) - ROOM.top * u));
    const lid = (parseFloat(getComputedStyle(home).getPropertyValue('--pt')) || 0) + 10; const v = tall ? Math.min((top_ + 446 * u - lid) / PAD.h, wide * .62 / 306) : Math.min(high * .96 / PAD.h, wide * .345 / 306);
    at = { v, x: wide - Math.max(wide * .033, edge + 8) - PAD.right * v, y: tall ? lid + (top_ + 446 * u - lid - PAD.h * v) / 2 : (high - PAD.h * v) / 2 };
    for (const [k, n] of [['--u', u], ['--v', v], ['--x', at.x], ['--y', at.y], ['--top', top_]]) home.style.setProperty(k, `${n}px`);
    const k = Math.min(devicePixelRatio || 1, 3, Math.sqrt(4.5e6 / (wide * high))); film.width = Math.round(wide * k); film.height = Math.round(high * k); fine = v * k; sheets?.stage(wide / v, high / v); print();
  }

  // ---- the page ----
  let shown = null; let wanted = null; let saved = false; let live = false; let pen = null; let over = null; let clock = 0; let going = 0; let still = false; let top = null; let under = null; const falling = [];
  const last = (n) => { const a = almanac(n); return a.m === 12 && a.d === 31; };
  const level = (n) => { const { y } = almanac(n); const end = day(y, 12, 31); return String(Math.ceil(12 * (end - n) / (end - day(y, 1, 1)))).padStart(2, '0'); }; // the pad is thinner as the year goes
  function print() {
    if (shown === null) return; const page = printed(shown, fine, { saved, pen, over });
    if (sheets) { top = sheets.load(page, top ?? undefined); if (last(shown)) { if (under) sheets.drop(under); under = null; } else under = sheets.load(printed(shown + 1, fine, { saved }), under ?? undefined); }
    else if (flat) { const k = film.width / wide; flat.clearRect(0, 0, film.width, film.height); flat.drawImage(page, (at.x + PAD.x * at.v) * k, (at.y + PAD.y * at.v) * k); }
    if (!going) flutter(clock, 0);
  }
  async function turn(n) { // to a day, tearing off the page that is there
    wanted = n; const l = level(n); const pictures = [img(`base${l}`), img(`top${l}`)]; const fonts = fontsFor(n, saved);
    await Promise.race([Promise.all([paperReady, fonts, ...pictures.map((i) => i.decode().catch(() => {}))]), new Promise((done) => { setTimeout(done, 2500); })]); if (wanted !== n) return; const old = shown; shown = n;
    back.src = pictures[0].src; front.src = pictures[1].src; date.textContent = spoken(n); pen = null;
    if (old !== null && top && going) { falling.push({ tex: top, from: clock, way: falling.length % 2 ? 1 : -1 }); top = null; }
    print(); calendar.classList.add('on'); fontsFor(n, saved).then(() => { if (shown === n) print(); }); if (n === today()) seenDay.set(n);
  }
  let timer = 0; const midnight = () => { clearTimeout(timer); timer = setTimeout(() => { check(); midnight(); }, untilMidnight() + 500); };
  function check() { const n = today(); if (!holding && wanted !== n && !home.hidden) turn(n); }
  const n0 = today(); const before = seenDay.get(); const opening = Number.isInteger(before) && before < n0 && !matchMedia('(prefers-reduced-motion: reduce)').matches; // the first look at a new day tears off yesterday's page
  let holding = opening; turn(opening ? n0 - 1 : n0).then(() => { if (opening) setTimeout(() => { holding = false; check(); }, 900); }); midnight();

  // ---- movement ----
  let air = 0;
  function flutter(t, breeze) {
    clock = t; if (!sheets) return; sheets.clear(); if (!top) return; air += (breeze - air) * .06; const puff = air * (.72 + .28 * Math.sin(t * 2.3) * Math.sin(t * .9 + 1)); const spot = { x: at.x / at.v + PAD.x, y: at.y / at.v + PAD.y, ...PAGE };
    if (pen && pen.on < 1) { pen.on = Math.min(1, pen.on + .08); sheets.load(printed(shown, fine, { saved, pen, over }), top); }
    if (under) sheets.draw(under, { ...spot, x: spot.x - .8, y: spot.y + .8, bend: .02 + .05 * puff, rest: .4, t: t - .22, wind: .02 + .22 * puff, shadow: .8 });
    sheets.draw(top, { ...spot, bend: .03 + .15 * puff, rest: 1, t, wind: .06 + .80 * puff });
    for (const p of [...falling]) { // peeled up from the bottom, torn off, then carried away
      const s = t - p.from; if (s > 2.4) { sheets.drop(p.tex); falling.splice(falling.indexOf(p), 1); continue; }
      const up = Math.min(1, s / .42); const e = up * up * (3 - 2 * up); const d = Math.max(0, s - .36);
      sheets.draw(p.tex, { ...spot, torn: s > .3, bend: d ? 1.45 * Math.exp(-d * 2.2) + .55 * Math.sin(d * 5.2) : .05 + 1.4 * e, rest: 1 - e * .6, t: t * 1.2, wind: .3 + .9 * Math.min(1, d * 2), turn: p.way * (.07 * e + .41 * d * d), move: [p.way * (10 * e + 95 * d + 40 * Math.sin(d * 3)), 60 * d + 270 * d * d - 26 * Math.sin(Math.min(1, d * 2.5) * 3.14)], shadow: d ? .55 : 1 });
    }
  }
  function television(t) { // forty pictures, each melting into the next, inside the painted glass
    const q = (t * 7.5) % 40; const i = Math.floor(q); const cell = (k) => [(k % 8) * 210, Math.floor(k / 8) * 195, 210, 195, -63.5, -59, 127, 118]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, tv.width, tv.height);
    c.setTransform(TV.k, 0, .065 * TV.k, TV.k, (TV.cx - TV.x) * TV.k, (TV.cy - TV.y) * TV.k); c.globalAlpha = 1; c.drawImage(boat, ...cell(i)); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = q - i; c.drawImage(boat, ...cell((i + 1) % 40)); c.globalAlpha = .05 + .03 * Math.sin(t * 23) * Math.sin(t * 7.1); c.fillStyle = '#dff'; c.fillRect(-80, -80, 160, 160); c.globalCompositeOperation = 'source-over';
  }
  function blow(t) { // the head at each angle in columns, the blades turned in rows
    const q = swing(t) * (FAN.turns - 1); const i = Math.min(FAN.turns - 2, Math.floor(q)); const row = Math.floor(t * 15) % 3; const { width: w, height } = fan;
    f.globalCompositeOperation = 'copy'; f.globalAlpha = 1; f.drawImage(head, i * w, row * height, w, height, 0, 0, w, height); f.globalCompositeOperation = 'source-atop'; f.globalAlpha = q - i; f.drawImage(head, (i + 1) * w, row * height, w, height, 0, 0, w, height);
  }
  let drawn = 0; let fluttered = 0;
  function step(ms) {
    going = requestAnimationFrame(step); const t = ms / 1000 + 3; const due = ms - drawn > 32; if (due) { drawn = ms; if (ready) { television(t); blow(t); } }
    const x = Math.min(1, Math.max(0, (swing(t - .35) - .5) / .42)); if (due || falling.length || pen?.on < 1 || ms - fluttered > 15 && Math.max(air, x) > .02) if (!home.inert || falling.length || pen?.on < 1) { fluttered = ms; flutter(t, x * x * (3 - 2 * x)); } // thirty pictures a second while the paper hangs still, sixty at most, and none under an open sheet
  }

  new MutationObserver(() => { if (!home.inert && pen) clean(); }).observe(home, { attributeFilter: ['inert'] }); // as the sheet that it opened closes
  return {
    fit,
    /* The choices: with or without a game to go on with, in the language of the moment. */
    draw(state) {
      ({ saved, live } = state); const n = shown;
      over = null; const up = (y) => 15 * (y / PAGE.h) ** 2; // the paper curls up toward its lower edge, and the choices with it
      spots.replaceChildren(...Object.entries(choices(saved)).map(([name, [word, x, y, w, h_]]) => h(`button.spot.${name}`, { 'aria-label': word, disabled: !live, style: `--l:${x};--t:${y - up(y)};--w:${w};--h:${h_ - up(y + h_) + up(y)}`, onclick: () => press(name), onpointerenter: (e) => { if (e.pointerType !== 'touch' && live) point(name); }, onpointerleave: () => { if (over === name) point(null); } })));
      if (n !== null) { date.textContent = spoken(n); fontsFor(n, saved).then(() => { if (shown === n) print(); }); }
    },
    /* Runs only while the start screen is to be seen. */
    move(on, calm) {
      still = calm; const run = on && !calm; if (run && !going) going = requestAnimationFrame(step); else if (!run && going) { cancelAnimationFrame(going); going = 0; for (const p of falling.splice(0)) sheets?.drop(p.tex); flutter(clock, 0); }
      if (on) { if (home.clientWidth !== wide || home.clientHeight !== high) fit(); check(); midnight(); }
    },
    clean
  };

  function clean() { if (pen || over) { pen = over = null; print(); } } // rubs the circle out
  function point(name) { if (over !== name) { over = name; if (!pen) print(); } }
  // A pen circles the choice, then it opens.
  function press(name) {
    pen = { name, on: still || !sheets ? 1 : 0 }; if (pen.on) { print(); choose(name); } else setTimeout(() => choose(name), 240);
  }
}
