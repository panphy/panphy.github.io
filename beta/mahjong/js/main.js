// The page: runs a game against three computer players and shows it on the table.
import { choose } from './bot.js';
import { DEFAULTS, act, actions, deal, eventsFor, newGame, nextHand, seatWind, view } from './game.js';
import { tooCheap, waiting } from './help.js';
import { PILE, layout } from './layout.js';
import { MOODS, ROUND_MOODS } from './moods.js';
import * as sound from './sound.js';
import { createTable } from './table3d.js';
import { FAAN_TABLE, count, dealerLine, english, faanCount, faanName, playerName, roundName, setLanguage, t, tileName, windName } from './text.js';
import { countKinds, kindOf } from './tiles.js';
import { brush, choice, h, pictureOf, closeSheet, sheet, tilePicture } from './ui.js';

const ME = 0; const SEATS = [0, 1, 2, 3];
const $ = (id) => document.getElementById(id);
const app = $('app'); const play = $('play'); const home = $('home');
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- kept on this device ----
const GAME = 'panphy-mahjong-game'; const SETTINGS = 'panphy-mahjong-settings';
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* private browsing: play on without saving */ } };
const settings = { language: 'zh', mood: 'auto', sound: true, oneTap: false, waits: true, rules: {}, ...read(SETTINGS) };
settings.rules = { ...DEFAULTS, ...settings.rules };
const keepSettings = () => write(SETTINGS, settings);
const keepGame = () => write(GAME, game && game.phase !== 'end' ? { version: 1, game, rain } : null);
function savedGame() {
  const saved = read(GAME);
  return saved?.version === 1 && Array.isArray(saved.game?.scores) ? saved : null;
}

// ---- state ----
let table = null; let game = null; let seen = null; let rain = false;
let run = 0; // goes up when a game is left, which ends the loop that was playing it
let lifted = null; let answer = null; let spots = []; let flowersShown = [[], [], [], []];

// ---- the screen ----
function inset() {
  const probe = $('inset') ?? document.body.appendChild(h('div', { id: 'inset' }));
  const s = getComputedStyle(probe);
  return Object.fromEntries(['top', 'right', 'bottom', 'left'].map((side) => [side, parseFloat(s[`padding-${side}`]) || 0]));
}
function resize() {
  const w = innerWidth; const h_ = innerHeight;
  const turned = h_ > w && w < 600; // an upright phone: the table lies on its side
  const edge = inset();
  const keep = turned ? { left: edge.top, right: edge.bottom, top: edge.right, bottom: edge.left } : edge;
  app.classList.toggle('turned', turned);
  for (const side of ['top', 'right', 'bottom', 'left']) app.style.setProperty(`--p${side[0]}`, `${keep[side]}px`);
  app.style.width = `${turned ? h_ : w}px`; app.style.height = `${turned ? w : h_}px`;
  table?.resize(turned ? h_ : w, turned ? w : h_, keep);
  if (!table) return;
  const u = table.unit;
  Object.assign(play.style, { left: `${keep.left}px`, top: `${keep.top}px`, width: `${table.area.w * u}px`, height: `${table.area.h * u}px` });
  app.style.setProperty('--u', `${u}px`);
  document.body.style.setProperty('--sheet-u', `${Math.max(1, Math.min(1.35, u))}`);
  if (seen) show({ ms: 0 });
}

// The moving part fades in over the still picture once it plays. If the device will not play it, the picture stays.
const motion = $('motion');
motion.addEventListener('playing', () => motion.classList.add('on'));
function stir() { if (home.hidden || calm.matches || document.hidden) motion.pause(); else motion.play().catch(() => {}); }
calm.addEventListener('change', () => { if (calm.matches) motion.classList.remove('on'); stir(); });

function mood() {
  if (settings.mood !== 'auto') return settings.mood;
  if (!game) return 'morning';
  if (game.phase === 'end') return 'photo';
  return rain ? 'rain' : ROUND_MOODS[game.round];
}
function paintMood() {
  const name = MOODS[mood()] ? mood() : 'morning';
  document.body.dataset.mood = name;
  document.body.classList.toggle('at-home', !home.hidden);
  document.querySelector('meta[name="theme-color"]').content = home.hidden ? MOODS[name].table : '#5a5372';
  table?.setMood(name);
}

// Puts the tiles, name tags and hints where `state` (by default what the player sees now) has them.
function show({ state = seen, ms = 260, from = {}, reveal = state.phase === 'over' || state.phase === 'end' } = {}) {
  if (!state?.players || !table) return;
  const poses = layout(state, table, { lifted, reveal });
  const time = calm.matches ? 0 : ms;
  for (const key of table.keys()) if (!poses.has(key) && !key.startsWith('f')) table.remove(key);
  for (const [key, pose] of poses) table.place(key, pose, { ms: time, from: from[key] ?? null, ...(from[key]?.move ?? {}) });
  spots = poses.hand ?? [];
  drawHand(state); drawSeats(state); drawRound(state); drawHint();
}

function drawRound(state) {
  $('round').replaceChildren(h('b', roundName(state.round)), h('span', count(state.wallLeft ?? 0)));
}

function drawSeats(state) {
  const acting = state.phase === 'turn' || state.phase === 'flower' ? state.turn : null;
  $('seats').replaceChildren(...SEATS.map((seat) => {
    const wind = seatWind(state, seat); const score = state.scores[seat];
    return h(`div.seat.seat${seat}`,
      h(`div.tag${acting === seat ? '.now' : ''}`,
        h(`span.wind${seat === state.dealer ? '.dealer' : ''}`, { role: 'img', 'aria-label': `${windName(wind)}${seat === state.dealer ? `, ${t('dealer')}` : ''}` }, brush(`wind${wind}`)),
        h('span.name', playerName(seat)), h(`span.score${score < 0 ? '.minus' : ''}`, score > 0 ? `+${score}` : `${score}`.replace('-', '−'))),
      h('div.flowers', flowersShown[seat].map((f) => {
        const kind = kindOf(f);
        return h(`span.flower${(kind - 34) % 4 === wind ? '.own' : ''}${kind > 37 ? '.red' : ''}`, { title: tileName(kind) }, english() ? `${((kind - 34) % 4) + 1}` : tileName(kind));
      })));
  }));
}

// Invisible buttons lie over the player's tiles, so they work by touch, mouse, keyboard and screen reader.
function drawHand(state) {
  const box = $('hand');
  const buttons = new Map([...box.children].map((b) => [Number(b.dataset.tile), b]));
  const open = state.phase !== 'over' && state.phase !== 'end';
  const wanted = open ? spots : [];
  for (const [tile, b] of buttons) if (!wanted.some((s) => s.tile === tile)) b.remove();
  wanted.forEach((s, i) => {
    const b = buttons.get(s.tile) ?? h('button', { data: { tile: s.tile } });
    b.style.setProperty('--x', s.x); b.style.setProperty('--w', s.w);
    b.setAttribute('aria-label', tileName(kindOf(s.tile))); b.setAttribute('aria-pressed', String(s.tile === lifted));
    if (box.children[i] !== b) box.insertBefore(b, box.children[i] ?? null);
  });
}

function drawHint() {
  const el = $('hint');
  el.hidden = true;
  if (!settings.waits || !seen?.players || !['turn', 'claim'].includes(seen.phase) || $('calls').children.length) return;
  const { hand } = seen.players[ME];
  let list = [];
  if (hand.length % 3 === 1) list = waiting(seen, hand);
  else if (lifted !== null) list = waiting(seen, hand.filter((x) => x !== lifted));
  if (!list.length) return;
  el.hidden = false;
  el.replaceChildren(h('b', t('waiting')), ...list.map((w) => {
    const cheap = w.faan < seen.options.minFaan;
    return h(`span.wait${cheap || !w.left ? '.poor' : ''}`, { title: `${tileName(w.kind)}, ${faanCount(w.faan)}, ${count(w.left)}` }, tilePicture(w.kind), h('small', `${w.left}`));
  }), list.some((w) => w.faan < seen.options.minFaan) ? h('i', t('tooCheap')) : '');
}

function toast(text, kind = -1, ms = 1500) {
  const el = $('toast');
  el.replaceChildren(h('span', text), kind >= 0 ? tilePicture(kind) : '');
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.hidden = true; }, ms);
}
function shout(seat, word) {
  const el = $('shout');
  el.className = `shout from${seat}${/in$/i.test(word) ? ' big' : ''}`;
  el.replaceChildren(english() ? h('span', t(word)) : brush(word));
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(shout.timer); shout.timer = setTimeout(() => { el.hidden = true; }, /in$/i.test(word) || word === 'draw' ? 1500 : 900);
  $('say').textContent = `${playerName(seat)}: ${t(word)}`;
}

// ---- moves, one after another ----
const handSpot = (seat) => { // where a tile leaves another player's hand from
  const keys = table.keys().filter((k) => k.startsWith(`h${seat}-`));
  const pose = keys.length ? table.poseOf(keys[keys.length - 1]) : null;
  return pose ? { p: pose.p.clone(), q: pose.q.clone(), s: pose.s } : PILE();
};

// What the player saw just before the last tile was drawn, so that a discard is seen to land first.
function withoutDraw(state, events) {
  const draw = events.find((e) => e.type === 'draw');
  const flowers = events.filter((e) => e.type === 'flowers' && !e.got.length).flatMap((e) => e.tiles);
  if (!draw && !flowers.length) return state;
  const copy = structuredClone(state);
  if (draw) {
    const p = copy.players[draw.seat];
    if (p.hand) p.hand = p.hand.filter((x) => x !== draw.tile);
    p.count--; copy.drawn = null;
  }
  copy.wallLeft += flowers.length + (draw ? 1 : 0);
  copy.phase = 'claim';
  return copy;
}

async function flyFlower(seat, tile) {
  flowersShown[seat].push(tile);
  if (calm.matches) return;
  const key = `f${tile}`;
  const at = [[150, table.area.h - 95], [table.area.w - 60, 50], [table.area.w / 2 + 240, 50], [60, 50]][seat];
  const middle = table.heldPose(table.area.w / 2, table.area.h / 2 - 30, 52, { face: kindOf(tile) });
  table.place(key, middle, { from: { ...PILE(), face: kindOf(tile) }, ms: 220 });
  sound.click();
  await wait(430);
  table.place(key, table.heldPose(at[0], at[1], 12, { face: kindOf(tile) }), { ms: 240 });
  await wait(250);
  table.remove(key);
}

async function present(events, id) {
  const now = view(game, ME);
  const mine = eventsFor(events, ME);
  const over = mine.some((e) => e.type === 'over');
  const draw = mine.find((e) => e.type === 'draw');
  const first = mine[0];
  if (lifted !== null && !now.players[ME].hand?.includes(lifted)) lifted = null;
  const from = {};
  if (first.type === 'discard' && first.seat !== ME) from[`t${first.tile}`] = { ...handSpot(first.seat), move: { arc: .03, ms: 240 } };
  if (first.type === 'kongCall') { shout(first.seat, 'kong'); sound.callSound(); if (first.added && first.seat !== ME) toast(t('kong'), first.kind); }
  for (const e of mine) {
    if (!['chow', 'pong', 'kong'].includes(e.type)) continue;
    if (e.from !== null) { shout(e.seat, e.type); sound.callSound(); }
    if (e.seat !== ME) for (const x of now.players[e.seat].melds[e.meld].tiles) if (x !== null && x !== e.tile) from[`t${x}`] = handSpot(e.seat);
  }
  seen = now;
  const before = withoutDraw(now, mine);
  show({ state: before, from, reveal: false });
  if (first.type === 'discard') { setTimeout(() => sound.clack(first.seat === ME ? 1.1 : .8), calm.matches ? 0 : 170); $('say').textContent = `${playerName(first.seat)}: ${tileName(kindOf(first.tile))}`; }
  await wait(first.type === 'discard' ? 430 : first.type === 'draw' ? 0 : 620);
  if (id !== run) return;
  for (const e of mine) if (e.type === 'flowers') for (const tile of e.tiles) { await flyFlower(e.seat, tile); if (id !== run) return; drawSeats(before); }
  if (draw) {
    const key = draw.tile === null ? `h${draw.seat}-${now.players[draw.seat].count - 1}` : `t${draw.tile}`;
    show({ from: { [key]: PILE() } });
    if (draw.seat === ME) { sound.click(); $('say').textContent = tileName(kindOf(draw.tile)); }
    await wait(draw.seat === ME ? 120 : 200);
  }
  if (over) await handOver(id);
  else show();
}

async function handOver(id) {
  const { winners } = game.result;
  if (winners.length) {
    for (const w of winners) { shout(w.seat, game.result.from === null && game.result.tile !== null ? 'selfWin' : 'win'); }
    sound.clack(1.4);
    if (winners.some((w) => w.seat === ME)) sound.winSound(); else if (game.result.change[ME] < 0) sound.loseSound();
  } else shout(ME, 'draw');
  await wait(500);
  if (id !== run) return;
  seen = view(game, ME);
  show({ ms: 420 });
  await wait(1300);
}

async function dealHand(id) {
  const events = deal(game);
  flowersShown = [[], [], [], []];
  lifted = null;
  seen = view(game, ME);
  for (const key of table.keys()) table.remove(key);
  paintMood();
  sound.shuffle(1.1);
  toast(dealerLine(game.round, game.dealer, game.repeats), -1, 1900);
  const poses = layout(seen, table, {});
  let i = 0;
  const from = {};
  for (const key of poses.keys()) from[key] = { ...PILE(), move: { delay: calm.matches ? 0 : 250 + (i++) * 16, arc: .02 } };
  show({ from, ms: 260 });
  await wait(calm.matches ? 300 : 1350);
  for (const e of events) if (e.type === 'flowers') for (const tile of e.tiles) { if (id !== run) return; await flyFlower(e.seat, tile); drawSeats(seen); }
}

// ---- the player's choices ----
function askPlayer() {
  return new Promise((done) => {
    answer = (action) => { answer = null; $('calls').replaceChildren(); $('hint').hidden = true; done(action); };
    drawCalls(actions(game, ME));
    drawHint();
    if (seen.phase === 'turn' && seen.drawn !== null && tooCheap(seen)) toast(t('tooCheap'));
  });
}

function drawCalls(list) {
  const box = $('calls');
  const kinds = [...new Set(list.map((a) => a.type))].filter((x) => x !== 'discard');
  const order = ['pass', 'chow', 'pong', 'kong', 'win', 'flowerWin'];
  const word = (type) => (type === 'win' && seen.phase === 'turn' ? 'selfWin' : type);
  const button = (type, onclick) => h(`button.call.${type === 'flowerWin' ? 'win' : type}`, { 'aria-label': t(word(type)), onclick }, english() ? h('span', t(word(type))) : brush(word(type)));
  const main = () => box.replaceChildren(...order.filter((x) => kinds.includes(x)).map((type) => {
    const options = list.filter((a) => a.type === type);
    return button(type, () => { if (options.length === 1) answer(options[0]); else pick(type, options); });
  }));
  // Several ways to 上 or 槓: show each as its tiles.
  const pick = (type, options) => {
    box.replaceChildren(button('pass', main), ...options.map((a) => {
      const tiles = type === 'chow' ? [...a.tiles, seen.last.tile].sort((x, y) => x - y).map(kindOf) : [a.kind];
      return h('button.call.set', { 'aria-label': `${t(type)} ${tiles.map(tileName).join(' ')}`, onclick: () => answer(a) }, tiles.map((k) => tilePicture(k)));
    }));
    box.children[1].focus({ preventScroll: true });
  };
  main();
}

const mayDiscard = (tile) => (answer && seen.phase === 'turn' ? actions(game, ME).find((a) => a.type === 'discard' && a.tile === tile) : null);
function lift(tile) { if (lifted === tile) return; lifted = tile; sound.click(); show({ ms: 110 }); }
function throwTile(tile) { const action = mayDiscard(tile); if (action) { lifted = null; answer(action); } else if (answer && seen.phase === 'turn') { lift(tile); shake(tile); } }
function shake(tile) { $('hand').querySelector(`[data-tile="${tile}"]`)?.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 160); }

// Tap to lift, tap again or flick upwards to discard.
{
  const box = $('hand');
  let down = null;
  const local = (e) => (app.classList.contains('turned') ? { x: e.clientY, y: -e.clientX } : { x: e.clientX, y: e.clientY });
  box.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || e.button) return;
    const tile = Number(b.dataset.tile);
    down = { id: e.pointerId, tile, ...local(e), was: lifted === tile };
    if (!settings.oneTap) lift(tile);
  });
  box.addEventListener('pointermove', (e) => {
    if (down?.id !== e.pointerId || down.gone || down.up) return;
    const at = local(e);
    if (down.y - at.y > 34 * table.unit && mayDiscard(down.tile)) { down.gone = true; throwTile(down.tile); }
  });
  addEventListener('pointerup', (e) => { if (down?.id === e.pointerId) down.up = true; }); // the click comes later and still needs the rest
  addEventListener('pointercancel', () => { down = null; });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const tile = Number(b.dataset.tile);
    if (e.detail && down?.gone) return;
    if (settings.oneTap || (e.detail ? down?.was : lifted === tile)) { if (mayDiscard(tile) || settings.oneTap) throwTile(tile); else { lifted = null; show({ ms: 110 }); } } else lift(tile);
  });
  box.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const list = [...box.children]; const next = list[list.indexOf(document.activeElement) + step];
    if (next) { next.focus(); lift(Number(next.dataset.tile)); }
  });
}

// ---- playing ----
async function playOn() {
  const id = ++run;
  home.hidden = true; play.hidden = false;
  stir(); resize(); paintMood();
  if (game.players) { seen = view(game, ME); flowersShown = game.players.map((p) => [...p.flowers]); show({ ms: 0 }); }
  while (id === run) {
    if (game.phase === 'idle') { await dealHand(id); if (id === run) keepGame(); continue; }
    if (game.phase === 'over') {
      await results(id);
      if (id !== run) return;
      nextHand(game); rain = game.repeats === 0 && Math.random() < .08; keepGame();
      continue;
    }
    if (game.phase === 'end') { finalScores(); return; }
    const asked = SEATS.filter((s) => actions(game, s).length);
    const bot = asked.find((s) => s !== ME);
    let seat = ME; let action;
    if (bot === undefined) action = await askPlayer();
    else {
      seat = bot;
      const start = performance.now();
      action = choose(view(game, bot));
      if (game.phase !== 'claim') await wait(Math.max(0, 420 + Math.random() * 380 - (performance.now() - start)));
    }
    if (id !== run) return;
    const events = act(game, seat, action);
    keepGame();
    if (events.length) await present(events, id);
  }
}

function begin() {
  game = newGame(settings.rules, Math.floor(Math.random() * 4));
  rain = false; seen = null; for (const key of table.keys()) table.remove(key);
  keepGame(); playOn();
}

function leave() {
  run++; answer = null; lifted = null;
  $('calls').replaceChildren(); $('hint').hidden = true;
  for (const key of table.keys()) table.remove(key);
  game = null; seen = null;
  play.hidden = true; home.hidden = false;
  paintMood(); drawHome(); stir();
}

// ---- results ----
const signed = (n) => (n > 0 ? `+${n}` : `${n}`.replace('-', '−'));
const scoreRows = (change) => h('table.scores',
  h('thead', h('tr', h('td'), h('th', { scope: 'col' }, t('thisHand')), h('th', { scope: 'col' }, t('total')))),
  h('tbody', SEATS.map((s) => h('tr', h('th', { scope: 'row' }, h(`span.wind${s === game.dealer ? '.dealer' : ''}`, brush(`wind${seatWind(game, s)}`)), playerName(s)),
    h(`td${change[s] < 0 ? '.minus' : change[s] > 0 ? '.plus' : ''}`, change[s] ? signed(change[s]) : '0'), h(`td${game.scores[s] < 0 ? '.minus' : ''}`, signed(game.scores[s]))))));

function winnerBlock(w) {
  const p = game.players[w.seat]; const { tile, from } = game.result;
  const rest = p.hand.slice(); if (from === null && tile !== null && !w.items.some(([k]) => /Flowers$/.test(k) && k !== 'noFlowers')) rest.splice(rest.indexOf(tile), 1);
  const flowerWin = tile === null && w.items.some(([k]) => k === 'sevenFlowers' || k === 'eightFlowers');
  return h('div.winner',
    h('h2', h('span', playerName(w.seat)), h('b', from === null && !flowerWin ? t('selfWin') : t('win')), from === null ? null : h('small', `${english() ? 'from ' : ''}${playerName(from)}${english() ? '' : '出銃'}`)),
    h('div.shown', p.melds.map((m) => h('span.set', m.tiles.map((x) => pictureOf(x)))), h('span.set', rest.map((x) => pictureOf(x))),
      tile === null ? null : h('span.set.won', pictureOf(tile)), p.flowers.length ? h('span.set.small', p.flowers.map((x) => pictureOf(x))) : null),
    h('ul.faan', w.items.map(([key, n]) => h('li', h('span', faanName(key)), h('b', w.limit && n >= 10 ? t('limit') : faanCount(n))))),
    h('p.sum', h('b', w.limit ? `${t('limit')} (${faanCount(10)})` : faanCount(w.faan)), h('span', `+${w.points}`)));
}

function results(id) {
  return new Promise((done) => {
    const { winners, change } = game.result;
    const last = nextHand(structuredClone(game)).phase === 'end';
    let away = null;
    const open = () => {
      away?.remove(); away = null;
      const go = h('button.big', { data: { first: '' }, onclick: () => { panel.close(true); done(); } }, last ? t('finish') : t('next'));
      const panel = sheet(app, [
        h('div.result', h('div.result-main', winners.length ? winners.map(winnerBlock) : h('div.winner', h('h2', h('b', t('draw'))))),
          h('div.result-side', scoreRows(change), go, h('button.plain', { onclick: () => { panel.close(true); away = h('button.call.peek', { onclick: open }, t('result')); play.append(away); } }, t('table'))))
      ], { label: t('result'), name: '.wide', stay: true });
    };
    results.cancel = () => { away?.remove(); };
    if (id === run) open();
  });
}

function finalScores() {
  paintMood(); write(GAME, null);
  const order = SEATS.slice().sort((a, b) => game.scores[b] - game.scores[a]);
  const top = Math.max(...game.scores.map(Math.abs), 1);
  const panel = sheet(app, h('div.final', h('h2', t('finalScores')),
    h('ol', order.map((s) => h(`li${s === ME ? '.me' : ''}`, h('span.name', playerName(s)), h('span.bar', h('i', { style: `width:${Math.abs(game.scores[s]) / top * 100}%`, class: game.scores[s] < 0 ? 'minus' : '' })), h('b', signed(game.scores[s]))))),
    h('div.row', h('button.big', { data: { first: '' }, onclick: () => { panel.close(true); begin(); } }, t('again')), h('button.plain', { onclick: () => { panel.close(true); leave(); } }, t('leave')))),
  { label: t('finalScores'), stay: true });
}

// ---- menus ----
function faanSheet(back) {
  sheet(app, [h('h2', t('faanTable')), h('div.faan-table', FAAN_TABLE.map(([n, keys]) => h('div', h('b', n === 10 ? t('limit') : faanCount(n)), h('span', keys.map((k) => h('i', faanName(k))))))), h('div.row.stick', h('button.plain', { onclick: back }, t('back')))], { label: t('faanTable') });
}
function settingsSheet(back) {
  const set = (key, after = () => {}) => (value) => { settings[key] = value; keepSettings(); after(); };
  sheet(app, [h('h2', t('settings')),
    choice(t('language'), [{ value: 'zh', label: '繁體中文' }, { value: 'en', label: 'English' }], settings.language, set('language', () => { speak(); settingsSheet(back); })),
    choice(t('mood'), ['auto', ...Object.keys(MOODS)].map((m) => ({ value: m, label: t(m) })), settings.mood, set('mood', paintMood)),
    choice(t('tap'), [{ value: false, label: t('twoTaps') }, { value: true, label: t('oneTap') }], settings.oneTap, set('oneTap')),
    choice(t('showWaits'), [{ value: true, label: t('on') }, { value: false, label: t('off') }], settings.waits, set('waits', drawHint)),
    choice(t('sound'), [{ value: true, label: t('on') }, { value: false, label: t('off') }], settings.sound, set('sound', () => sound.setSound(settings.sound))),
    h('div.row.stick', h('button.plain', { onclick: back }, t('back')))], { label: t('settings') });
}
function rulesSheet() {
  const r = settings.rules;
  const rule = (key) => (value) => { r[key] = value; keepSettings(); };
  const yes = (note) => [{ value: true, label: t('on'), note }, { value: false, label: t('off') }];
  const panel = sheet(app, [h('h2', t('rules')), savedGame() ? h('p.warn', t('confirmNew')) : null,
    choice(t('rounds'), [1, 2, 4].map((n) => ({ value: n, label: t(`rounds${n}`) })), r.rounds, rule('rounds')),
    choice(t('minFaan'), [{ value: 3, label: t('faan3') }, { value: 1, label: t('faan1') }], r.minFaan, rule('minFaan')),
    choice(t('payment'), [{ value: 'full', label: t('full'), note: t('fullNote') }, { value: 'half', label: t('half'), note: t('halfNote') }], r.payment, rule('payment')),
    choice(t('multipleWins'), [{ value: false, label: t('single'), note: t('singleNote') }, { value: true, label: t('several'), note: t('severalNote') }], r.multipleWins, rule('multipleWins')),
    choice(t('dealerStaysOnDraw'), [{ value: false, label: t('passes') }, { value: true, label: t('stays') }], r.dealerStaysOnDraw, rule('dealerStaysOnDraw')),
    choice(t('liability'), yes(t('liabilityNote')), r.liability, rule('liability')),
    choice(t('flowerWins'), yes(t('flowerWinsNote')), r.flowerWins, rule('flowerWins')),
    h('div.row.stick', h('button.plain', { onclick: () => panel.close() }, t('back')), h('button.big', { data: { first: '' }, onclick: () => { panel.close(true); begin(); } }, t('deal')))], { label: t('rules') });
}
function menuSheet() {
  const panel = sheet(app, h('div.menu-list',
    h('button.big', { data: { first: '' }, onclick: () => panel.close() }, t('play')),
    h('button.plain', { onclick: () => faanSheet(menuSheet) }, t('faanTable')),
    h('button.plain', { onclick: () => settingsSheet(menuSheet) }, t('settings')),
    h('button.plain', { onclick: () => { panel.close(true); results.cancel?.(); leave(); } }, t('leave'))), { label: t('menu'), name: '.narrow' });
}
$('menu').addEventListener('click', menuSheet);

// The buttons are painted in the picture: real ones lie over them, with the words repainted where they differ.
function drawHome() {
  const saved = savedGame(); const en = english();
  const spot = (name, word, onclick, picture) => h(`button.spot.${name}`, { 'aria-label': t(word), onclick, disabled: !table }, picture ? h('img', { src: `mahjong/img/${picture}.webp`, alt: '', draggable: 'false' }) : null);
  $('homeButtons').replaceChildren(
    spot('start', 'start', rulesSheet, en ? 'start-en' : ''),
    saved ? spot('resume', 'resume', () => { game = saved.game; rain = Boolean(saved.rain); playOn(); }, en ? 'resume-en' : '') : h('img.spot.resume', { src: 'mahjong/img/resume-none.webp', alt: '', draggable: 'false' }),
    spot('faans', 'faanTable', () => faanSheet(closeSheet), en ? 'faans-en' : ''), spot('options', 'settings', () => settingsSheet(closeSheet), en ? 'options-en' : ''));
}

function speak() {
  setLanguage(settings.language);
  document.documentElement.lang = settings.language === 'en' ? 'en' : 'zh-Hant-HK';
  $('hand').setAttribute('aria-label', t('hand')); $('menu').setAttribute('aria-label', t('menu'));
  if (home.hidden) { if (seen) show({ ms: 0 }); if (answer) drawCalls(actions(game, ME)); } else drawHome();
}

// ---- start ----
speak(); sound.setSound(settings.sound);
addEventListener('pointerdown', sound.wakeSound); addEventListener('keydown', sound.wakeSound);
document.addEventListener('visibilitychange', () => { stir(); if (document.visibilityState === 'visible') { sound.wakeSound(); table?.wake(); keepAwake(); } });
let lock = null;
async function keepAwake() { if (play.hidden || (lock && !lock.released)) return; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not offered here */ } }
play.addEventListener('pointerdown', keepAwake);
try {
  table = createTable($('table'));
  addEventListener('resize', resize); visualViewport?.addEventListener('resize', resize);
  resize(); paintMood(); drawHome(); stir(); $('homeNote').replaceChildren();
} catch (error) {
  console.error(error);
  resize(); stir();
  $('homeNote').replaceChildren(h('p', t('failed')), h('button.big', { onclick: () => location.reload() }, t('retry')));
}
