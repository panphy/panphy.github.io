// The page: runs a game against three computer players, or follows one at a table with friends (remote.js), and shows it.
import { choose } from './bot.js';
import { createCast, guess, known, someFace } from './cast.js';
import { WHO } from './faces.js';
import { codeLine, inviteSheet, lobbySheet, messageSheet, whoSheet } from './friends.js';
import { ASCII, latinFont, letters, lettersOf } from './fonts.js';
import { DEFAULTS, act, actions, deal, eventsFor, nextHand, seatWind, startGame, view } from './game.js';
import { refused, tooCheap, waiting } from './help.js';
import { createHome } from './home.js';
import { throwDice } from './dice.js';
import { PACE, TURNS, opening, totalOf, turnTime, wallStart } from './open.js';
import { HAND, HEAP, PILE, WALLS, carried, clearing, drawnAt, firstOf, heapPose, layout, pile, setUp, wallEnd } from './layout.js';
import { MOODS } from './moods.js';
import { FRONTS, MAKES } from './patterns.js';
import { CODE, SERVER, openTable, sit } from './remote.js';
import { ruleChoices } from './rules.js';
import * as sound from './sound.js';
import * as music from './music.js';
import { createTalk } from './talk.js';
import { createWash } from './wash.js';
import { DIE, TILE, createTable } from './table3d.js';
import { FAAN_TABLE, count, crowdFace, dealerLine, english, everyLetter, faanCount, faanHow, faanName, faceName, playerName, roundName, setLanguage, setPeople, t, tileName, windName } from './text.js';
import { kindOf, parse, secureInt, seededInt } from './tiles.js';
import { choice, closeSheet, h, key, lacquer, onTornPaper, pictureOf, piece, sheet, tilePicture, tipped } from './ui.js';

const ME = 0; const SEATS = [0, 1, 2, 3];
const $ = (id) => document.getElementById(id);
const app = $('app'); const play = $('play'); const home = $('home');
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- kept on this device ----
const GAME = 'panphy-mahjong-game'; const SETTINGS = 'panphy-mahjong-settings';
const DAY = 'panphy-mahjong-day'; // the last page of the calendar shown
const PLAYER = 'panphy-mahjong-player'; const SEATED = 'panphy-mahjong-table'; // who this device is to the table server, and the code of the table it sits at
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* private browsing: play on without saving */ } };
const kept = read(SETTINGS) ?? {};
const settings = { language: 'zh', mood: 'auto', front: 'auto', tiles: 'auto', sound: true, music: true, oneTap: false, waits: true, count: true, byHand: false, sayings: true, name: '', face: null, cast: [null, null, null], limit: kept.pace === 'none' ? 'none' : 'slow', rules: {}, ...kept }; // `pace` was the limit's name while the quick one was usual, and everybody has it kept
settings.rules = { ...DEFAULTS, ...settings.rules };
if (!MOODS[settings.mood]) settings.mood = 'auto'; if (!MAKES.includes(settings.tiles)) settings.tiles = 'auto'; if (!FRONTS.includes(settings.front)) settings.front = 'auto'; // names from before
settings.cast = [0, 1, 2].map((i) => (known(settings.cast?.[i]) ? settings.cast[i] : null));
if (!known(settings.face)) { settings.face = someFace(settings.cast); write(SETTINGS, settings); } // a new player starts with any of them
const keepSettings = () => write(SETTINGS, settings);
setLanguage(settings.language); // before the calendar is printed
const keepGame = () => write(GAME, game && game.phase !== 'end' ? { version: 1, game, crowd, faces: chosen, pile: pile.get() } : null);
function savedGame() {
  const saved = read(GAME);
  return saved?.version === 1 && Array.isArray(saved.game?.scores) ? saved : null;
}

// ---- state ----
let table = null; let seen = null;
let game = null; // the whole game when it runs here
let crowd = 0; // which neighbors play in it: a seed for text.js
let chosen = []; // the faces chosen for it, null where it was left to chance
const someone = () => Math.floor(Math.random() * 1e9); let nextCrowd = someone();
const wanted = () => [settings.face, ...settings.cast];
let link = null; let parting = null; let room = null; let inviting = null; let lobby = null; // the connection to a table with friends, its last state shown, and its sheet before the start
let run = 0; // goes up when a game is left, which ends the loop that was playing it
const faceAt = (seat) => (seat === ME ? settings.face : crowdFace(seat) ?? faceOf(room.seats[seat]));
const faceOf = (friend) => (known(friend?.face) ? friend.face : guess(friend?.name));
const cast = createCast({ faceAt, still: calm });
const talk = createTalk({ app, layer: $('sayings'), button: $('talk'), cast, faceAt, still: calm, unit: () => table.unit, on: () => Boolean(link && settings.sayings), send: (word) => link.send({ type: 'say', word }) });
let lifted = null; let answer = null; let spots = []; let flowersShown = [[], [], [], []];

// ---- the screen ----
function inset() {
  const probe = $('inset') ?? document.body.appendChild(h('div', { id: 'inset' }));
  const s = getComputedStyle(probe);
  return Object.fromEntries(['top', 'right', 'bottom', 'left'].map((side) => [side, parseFloat(s[`padding-${side}`]) || 0]));
}
const touch = matchMedia('(pointer: coarse)');
let sized = ''; const sizeNow = () => JSON.stringify([innerWidth, innerHeight, app.offsetTop, devicePixelRatio, inset()]);
function resize() {
  sized = sizeNow();
  const room_ = innerHeight - app.offsetTop; const held = touch.matches && innerHeight > innerWidth; // held upright, the page only asks to be turned (style.css), and the table is ready for that
  const w = held ? innerHeight : innerWidth; const h_ = held ? innerWidth - app.offsetTop : Math.min(room_, innerWidth); // never taller than it is wide
  const keep = inset();
  for (const side of ['top', 'right', 'bottom', 'left']) app.style.setProperty(`--p${side[0]}`, `${keep[side]}px`);
  app.style.width = `${w}px`; app.style.height = `${h_}px`; app.style.translate = held ? '' : `0 ${Math.floor((room_ - h_) / 2)}px`;
  table?.resize(w, h_, keep); scene.fit();
  if (!table) return;
  const u = table.unit; setUp(table);
  Object.assign(play.style, { left: `${keep.left}px`, top: `${keep.top}px`, width: `${table.area.w * u}px`, height: `${table.area.h * u}px` });
  app.style.setProperty('--u', `${u}px`); play.classList.toggle('low', table.area.h < 440);
  document.body.style.setProperty('--sheet-u', `${Math.max(1, Math.min(1.35, u))}`);
  document.body.style.setProperty('--sheet-fit', `${Math.min(1.35, u)}`); // for the sheets that must show whole
  if (dealing) { rush = true; cut?.(); } else if (seen) show({ ms: 0 }); // nothing of a deal would be in its place any more, so it ends
}

// The moving part fades in over the still picture once it plays. If the device will not play it, the picture stays.
const scene = createHome({ home, room: $('room'), calendar: $('calendar'), choose: pickHome, seenDay: { get: () => read(DAY), set: (n) => write(DAY, n) } });
function stir() { scene.move(!home.hidden && !document.hidden, calm.matches); }
calm.addEventListener('change', stir);

// A table and a set of tiles for each game, by chance but the same whenever it is opened, and for everyone at a table with friends.
// On the start screen, those of the game to come, so that its tiles are here before it is.
function atRandom() {
  const random = seededInt(!seen ? savedGame()?.crowd ?? nextCrowd : link ? Number(link.code) * 4 + (seen.firstDealer + (room?.you ?? 0)) % 4 : crowd); const moods = Object.keys(MOODS);
  return [moods[random(moods.length)], MAKES[random(MAKES.length)], FRONTS[random(FRONTS.length)]];
}
function paintMood() {
  const [anyTable, anySet, anyFront] = atRandom();
  const name = settings.mood === 'auto' ? anyTable : settings.mood; const front = settings.front === 'auto' ? anyFront : settings.front; const tiles = settings.tiles === 'auto' ? anySet : settings.tiles;
  document.body.dataset.mood = name; document.body.dataset.tiles = tiles; document.body.dataset.front = front;
  document.body.classList.toggle('at-home', !home.hidden);
  const edge = home.hidden ? MOODS[name].table : '#7f9b8c'; document.querySelector('meta[name="theme-color"]').content = edge; document.documentElement.style.setProperty('--standalone-top-bg', edge);
  table?.setMood(name); table?.setTiles(tiles); table?.setFaces(['tiles', ...(front === FRONTS[0] ? [] : [front]), ...(english() ? ['en'] : [])].join('-'));
}

// Puts the tiles, name tags and hints where `state` (by default what the player sees now) has them.
function show({ state = seen, ms = 260, from = {}, reveal = state.phase === 'over' || state.phase === 'end' } = {}) {
  if (!state?.players || !table) return;
  const poses = layout(state, table, { lifted, reveal, refused: refused(state) });
  const time = calm.matches ? 0 : ms;
  for (const key of table.keys()) if (!poses.has(key) && !key.startsWith('f')) table.remove(key);
  for (const [key, pose] of poses) table.place(key, pose, { ms: time, from: from[key] ?? null, ...(from[key]?.move ?? {}) });
  spots = poses.hand ?? [];
  drawHand(state); drawSeats(state); drawRound(state); drawHint();
}

function drawRound(state) {
  if (!$('round').firstChild) $('round').append(h('span.slip'), h('span'));
  const [slip, cube] = $('round').children; cube.replaceWith(piece('span', 'pieces', `cube${state.round}`));
  onTornPaper(slip, table.unit, roundName(state.round), [h('b', roundName(state.round)), h('span', count(state.wallLeft ?? 0))]);
  spread();
}
// Along the top, a long name pushes what stands after it to the right.
// The gaps leave room for the portrait of whoever's turn it is, so nothing moves when it grows.
function spread() {
  const [, left, across, right] = $('seats').children; const slip = $('round'); if (!across) return;
  slip.style.left = `${left.offsetLeft + left.offsetWidth + 17 * table.unit}px`;
  // The flowers beside the name across the table close up, and then the name is cut short, before they would reach the plate on the right.
  const u = table.unit; const from = slip.offsetLeft + slip.offsetWidth + 17 * u; const count = across.lastChild.childElementCount; const plate = right.children[1]; const name = across.querySelector('.name');
  const room = () => { const w = across.offsetWidth; return (right.offsetLeft + plate.offsetLeft - Math.max(play.clientWidth / 2 + w / 2, from + w)) / u - 20; };
  name.style.maxWidth = ''; const short = (count ? 22 + 10 * count : 0) - room(); if (short > 0) name.style.maxWidth = `${Math.max(28 * u, name.offsetWidth - short * u)}px`;
  across.lastChild.style.setProperty('--room', Math.max(0, room()).toFixed(1)); across.style.left = `max(50%, ${from + across.offsetWidth / 2}px)`;
}
const absent = (seat) => { const person = room?.seats[seat]; return Boolean(person && (!person.here || person.asleep)); }; // the computer plays for them

let dealing = false; // the tiles are being washed: nobody has a hand to show yet
let grown = null; // whose portrait is the big one
function drawSeats(state) {
  const acting = state.phase === 'turn' || state.phase === 'flower' ? state.turn : null;
  cast.follow(state, SEATS.map(absent));
  const plates = SEATS.map((seat) => {
    const wind = state.phase === 'idle' ? null : seatWind(state, seat); const deals = seat === state.dealer; const score = state.scores[seat]; const out = absent(seat);
    return h(`div.seat.seat${seat}${acting === seat ? '.acting' : ''}`, cast.seat(seat),
      h(`div.tag${acting === seat ? '.now' : ''}${out ? '.out' : ''}`, out ? { title: t('out') } : null, acting === seat && seat !== ME ? clockBar() : null,
        wind === null ? null : piece('span', 'pieces', `wind${wind}${deals ? 'd' : ''}`, { role: 'img', 'aria-label': `${windName(wind)}${deals ? `, ${t('dealer')}` : ''}` }),
        h('span.name', playerName(seat)), h(`span.score${score < 0 ? '.minus' : ''}`, score > 0 ? `+${score}` : `${score}`.replace('-', '−'))),
      h('div.flowers', { style: `--n:${flowersShown[seat].length}` }, flowersShown[seat].map((f) => {
        const kind = kindOf(f);
        return h(`span.flower${(kind - 34) % 4 === wind ? '.own' : ''}`, { role: 'img', 'aria-label': tileName(kind), title: tileName(kind), style: `--i:${kind - 34}` });
      })));
  });
  const mine = acting === ME && spots.length ? clockBar() : null; // the player's own runs along the bottom of the tiles
  if (mine) { const end = spots.at(-1); mine.style.left = `calc(${spots[0].x} * var(--u))`; mine.style.width = `calc(${end.x + end.w - spots[0].x} * var(--u))`; }
  $('seats').replaceChildren(plates[0], plates[3], plates[2], plates[1], mine ?? '');
  if (acting !== grown) { grown = acting; if (acting !== null && !calm.matches) plates[acting].firstChild.animate({ scale: [.81, 1.05, 1] }, { duration: 260, easing: 'ease-out' }); }
  spread(); talk.follow();
}

// Invisible buttons lie over the player's tiles, so they work by touch, mouse, keyboard and screen reader.
function drawHand(state) {
  const box = $('hand');
  const buttons = new Map([...box.children].map((b) => [Number(b.dataset.tile), b]));
  const open = state.phase !== 'over' && state.phase !== 'end';
  const wanted = open ? spots : []; const stays = refused(state);
  for (const [tile, b] of buttons) if (!wanted.some((s) => s.tile === tile)) b.remove();
  wanted.forEach((s, i) => {
    const b = buttons.get(s.tile) ?? h('button', { data: { tile: s.tile } });
    b.style.setProperty('--x', s.x); b.style.setProperty('--w', s.w);
    b.setAttribute('aria-label', tileName(kindOf(s.tile))); b.setAttribute('aria-pressed', String(s.tile === lifted)); b.setAttribute('aria-disabled', String(stays.includes(s.tile)));
    if (box.children[i] !== b) box.insertBefore(b, box.children[i] ?? null);
  });
}

// Time running out: a bar over the last ten seconds, for whoever is thinking.
let clock = null;
function clockBar() {
  if (!clock) return null;
  return h('i.clock', { 'aria-hidden': 'true', style: `animation-duration:${clock.span}ms;animation-delay:${Math.round(clock.at - clock.span - performance.now())}ms` });
}
function setClock(state) {
  if (state?.left === null || state?.left === undefined) { clock = null; return; }
  const at = state.at + state.left;
  if (!clock || Math.abs(clock.at - at) > 400) clock = { at, span: Math.max(1000, Math.min(10000, at - performance.now())) };
}

const paused = () => t('paused')(link.asking.name, playerName(link.asking.by));
// Somebody wants to join: the game stands still, and the host answers on a slip of paper that lies over everything else.
function knock(mine, asking) {
  mine.asking = asking;
  const was = app.querySelector('.knock'); const mineToAnswer = asking?.by === ME;
  if (was && mineToAnswer && was.dataset.id === `${asking.id}`) return;
  was?.remove(); if (!mineToAnswer) return;
  const say = (yes) => ({ onclick: () => mine.send({ type: 'admit', id: asking.id, yes }) });
  const el = h('div.knock', { role: 'alertdialog', 'aria-label': t('knock')(asking.name), data: { id: asking.id } }); app.append(el); lettersOf([asking.name]);
  onTornPaper(el, parseFloat(getComputedStyle(el).fontSize) / 20, asking.name, [cast.portrait(faceOf(asking)), h('p', h('b', asking.name), t('knock')('')), key(t('turnAway'), say(false)), key(t('letIn'), { class: 'key yes', ...say(true) })]);
}

// One line that stays: the connection is lost, or the computer is playing for the player.
function notice() {
  const el = $('notice'); const me = room?.seats[ME];
  const text = !link || play.hidden ? '' : link.lost ? t('lost') : room && link.asking && link.asking.by !== ME ? paused() : me?.asleep ? t('asleep') : '';
  el.hidden = !text; if (text && el.textContent !== text) onTornPaper(el, table.unit, text, [text]);
}

function drawHint() {
  const el = $('hint'); const calls = $('calls'); calls.classList.remove('above');
  el.hidden = true;
  if (!settings.waits) cast.ready(false);
  if (!settings.waits || !seen?.players || !['turn', 'flower', 'claim'].includes(seen.phase)) return;
  const drawing = seen.mayDraw && seen.actions.length === 1; if (calls.children.length && !drawing) return; // the button to draw comes every turn, so the hint stays and the button goes above it
  const { hand } = seen.players[ME];
  const list = (hand.length % 3 === 1 ? waiting(seen, hand) : lifted === null ? [] : waiting(seen, hand.filter((x) => x !== lifted))).filter((w) => w.left); // one that is all on the table can never come
  cast.ready(list.length > 0);
  if (!list.length) return;
  el.hidden = false; calls.classList.toggle('above', Boolean(drawing));
  onTornPaper(el, table.unit, list.map((w) => w.kind).join(), [h('b', t('waiting')), ...list.map((w) => {
    const cheap = w.faan < seen.options.minFaan;
    return h(`span.wait${cheap ? '.poor' : ''}`, { title: `${tileName(w.kind)}, ${faanCount(w.faan)}` }, tilePicture(w.kind));
  }), list.some((w) => w.faan < seen.options.minFaan) ? h('i', t('tooCheap')) : '']);
}

function toast(text, kind = -1, ms = 1500) {
  const el = $('toast');
  el.hidden = false; onTornPaper(el, table.unit, text, [h('span', text), kind >= 0 ? tilePicture(kind) : '']);
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.hidden = true; }, ms);
}
function shout(seat, word) {
  const el = $('shout');
  el.className = `shout from${seat}${/in$/i.test(word) ? ' big' : ''}`;
  el.replaceChildren(piece('span', 'buttons', word));
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(shout.timer); shout.timer = setTimeout(() => { el.hidden = true; }, /in$/i.test(word) || word === 'draw' ? 1500 : 900);
  $('say').textContent = `${playerName(seat)}: ${t(word)}`;
}

// ---- moves, one after another ----
const handSpot = (seat) => { // where a tile leaves a player's hand from, or comes to it
  if (seat === ME) return table.heldPose(table.area.w / 2, table.area.h - HAND.y, HAND.w);
  const keys = table.keys().filter((k) => k.startsWith(`h${seat}-`));
  const pose = keys.length ? table.poseOf(keys[keys.length - 1]) : null;
  return pose ? { p: pose.p.clone(), q: pose.q.clone(), s: pose.s } : PILE();
};

// What the player saw just before the last tile was drawn, so that a discard is seen to land first.
function withoutDraw(state, events) {
  const draw = events.find((e) => e.type === 'draw');
  const flowers = events.filter((e) => e.type === 'flowers').flatMap((e) => e.tiles);
  if (!draw && !flowers.length) return state;
  const copy = structuredClone(state);
  if (draw) {
    const p = copy.players[draw.seat];
    if (p.hand) p.hand = p.hand.filter((x) => x !== draw.tile);
    p.count--; copy.drawn = null;
  }
  const count = flowers.length + (draw ? 1 : 0);
  copy.wallLeft += count; copy.undone = (state.undone ?? 0) + count - (firstEnd(events) === 'front' ? 1 : 0);
  copy.phase = 'claim';
  return copy;
}
// A tile is drawn from the front of the wall. What replaces a flower or completes a kong comes from the back.
const firstEnd = (events) => (events.some((e) => e.type === 'kong') ? 'back' : events.some((e) => e.type === 'flowers') ? 'front' : events.find((e) => e.type === 'draw')?.end ?? 'front');
function takeOne(state, end) { const pose = wallEnd(end); state.wallLeft--; if (end === 'back') state.undone--; show({ state }); return pose; }

// `from`: where it was drawn, if not from the hand.
async function flyFlower(seat, tile, from = handSpot(seat)) {
  flowersShown[seat].push(tile);
  if (calm.matches) return;
  const id = run; const key = `f${tile}`;
  const at = [[150, table.area.h - 95], [table.area.w - 60, 50], [table.area.w / 2 + 240, 50], [60, 50]][seat];
  const middle = table.heldPose(table.area.w / 2, table.area.h / 2 - 30, 52, { face: kindOf(tile) });
  table.place(key, middle, { from: { ...from, face: kindOf(tile) }, ms: 220 });
  sound.flower(seat);
  await wait(430); if (id !== run) return;
  table.place(key, table.heldPose(at[0], at[1], 12, { face: kindOf(tile) }), { ms: 240 });
  await wait(250); if (id !== run) return;
  table.remove(key);
}

// `now` is what the player sees after `mine`, the events they may know of.
async function present(now, mine, id) {
  const over = mine.some((e) => e.type === 'over');
  const draw = mine.find((e) => e.type === 'draw');
  const first = mine[0];
  if (lifted !== null && !now.players[ME].hand?.includes(lifted)) lifted = null;
  const from = {};
  if (first.type === 'discard' && first.seat !== ME) from[`t${first.tile}`] = { ...handSpot(first.seat), move: { arc: .03, ms: 240 } };
  if (first.type === 'kongCall') { shout(first.seat, 'kong'); sound.call(first.seat, 4); if (first.added && first.seat !== ME) toast(t('kong'), first.kind); }
  for (const e of mine) if (e.type !== 'flowers') cast.event(e);
  for (const e of mine) {
    if (!['chow', 'pong', 'kong'].includes(e.type)) continue;
    if (e.from !== null) { shout(e.seat, e.type); sound.call(e.seat, e.type === 'kong' ? 4 : 3); }
    if (e.seat !== ME) for (const x of now.players[e.seat].melds[e.meld].tiles) if (x !== null && x !== e.tile) from[`t${x}`] = handSpot(e.seat);
  }
  const has = (type) => mine.some((e) => e.type === type);
  if ((has('kongCall') && !has('kong')) || (has('flowers') && !draw && !over)) now.undone = 1; // nothing has been drawn for it yet
  const before = withoutDraw(now, mine); let end = firstEnd(mine);
  seen = before; show({ from, reveal: false }); // `seen` is always what the table shows, so that a tap or a resize changes nothing else
  if (first.type === 'discard') { sound.discard(first.seat, calm.matches ? 0 : .13); $('say').textContent = `${playerName(first.seat)}: ${tileName(kindOf(first.tile))}`; }
  await wait(first.type === 'discard' ? 430 : first.type === 'draw' ? 0 : 620);
  if (id !== run) return;
  for (const e of mine) if (e.type === 'flowers') { cast.event(e); for (const tile of e.tiles) { const from = takeOne(before, end); end = 'back'; await flyFlower(e.seat, tile, from); if (id !== run) return; drawSeats(before); } }
  seen = now;
  if (draw) {
    const key = draw.tile === null ? `h${draw.seat}-${now.players[draw.seat].count - 1}` : `t${draw.tile}`;
    show({ from: { [key]: { ...wallEnd(end), move: { arc: .02, ms: 280 } } } });
    sound.draw(draw.seat);
    if (draw.seat === ME) { $('say').textContent = tileName(kindOf(draw.tile)); }
    await wait(draw.seat === ME ? 120 : 200); if (id !== run) return;
  }
  if (over) await handOver(id);
  else show();
}

async function handOver(id) {
  const { winners, from, tile } = seen.result;
  if (winners.length) {
    for (const w of winners) { shout(w.seat, from === null && tile !== null ? 'selfWin' : 'win'); }
    sound.slam(winners[0].seat); music.win();
  } else shout(ME, 'draw');
  cast.end(seen.result);
  await wait(500);
  if (id !== run) return;
  show({ ms: 420 });
  if (winners.length) for (const w of winners) sound.reveal(w.seat); else for (const s of SEATS) sound.reveal(s, .45);
  await wait(1300);
}

// The opening of a hand goes in parts: washing and building, the dice (before the first hand also those that choose the dealer), and the
// dealing. A tap ends the part that is showing. When the others at the table are past it (rush), all of it ends.
let hurry = false; let rush = false; let cut = null;
const hasten = () => { hurry = true; cut?.(); };
play.addEventListener('pointerdown', (e) => { if (!$('menu').contains(e.target) && !$('talk').contains(e.target)) hasten(); });
addEventListener('keydown', (e) => { if (!play.hidden && e.target === document.body && (e.key === 'Enter' || e.key === ' ')) hasten(); });
const pause = (ms) => (hurry || rush ? Promise.resolve() : new Promise((done) => { const end = () => { clearTimeout(timer); if (cut === end) cut = null; done(); }; const timer = setTimeout(end, ms); cut = end; }));
const nextFrame = () => new Promise(requestAnimationFrame);

async function washTiles(id) {
  const rub = sound.washing();
  if (calm.matches) { rub.loud(.7); await wait(1400); rub.stop(); return; }
  const wash = createWash({ w: TILE.w * HEAP.s + .0003, h: TILE.h * HEAP.s + .0003, box: HEAP.box, random: Math.random });
  const put = () => wash.tiles.forEach((t, i) => table.place(`w${i}`, heapPose(t, i), { ms: 0 }));
  put();
  let before = performance.now(); const start = before; let resting = false;
  while (performance.now() - start < PACE.wash && !hurry && !rush) {
    if (!resting && performance.now() - start > PACE.wash - 450) { resting = true; wash.rest(); }
    await nextFrame();
    if (id !== run) { rub.stop(); return; }
    const now = performance.now(); const steps = Math.min(3, Math.max(1, Math.round((now - before) / 16.7))); before = now;
    for (let k = 0; k < steps; k++) rub.bumps(wash.step(1 / 60), HEAP.box[1]);
    rub.loud(Math.min(1, wash.tiles.reduce((sum, t) => sum + Math.hypot(t.vx, t.vy), 0) / 8));
    put();
  }
  rub.stop();
  if (hurry || rush) return;
  // Everyone builds the wall in front of them from the tiles nearest to it, the lower row first. A tile keeps its face: on a slow
  // device one may still be turning over.
  const free = new Set(wash.tiles.keys());
  const sides = [0, 1, 2, 3].map((side) => WALLS.map((slot, i) => ({ slot, i })).filter(({ slot }) => slot.side === side).sort((a, b) => a.slot.up - b.slot.up));
  for (let n = 0; n < 36; n++) for (const side of sides) {
    const { slot } = side[n]; let best = -1; let least = Infinity;
    for (const i of free) { const t = wash.tiles[i]; const d = Math.hypot(t.x - slot.p.x, t.y - slot.p.y); if (d < least) { least = d; best = i; } }
    free.delete(best);
    table.place(`w${best}`, { ...slot, face: kindOf(best) }, slot.up ? { ms: 520, delay: 760 + (n % 18) * 12, arc: .03 } : { ms: 640, delay: (n % 18) * 8 });
  }
  sound.build();
  await pause(PACE.build);
}

// A number over a point of the table.
// In SVG, as only its outlines have round corners: others grow spikes.
function tally(n, p, whole = false) {
  const el = $('tally'); el.hidden = n === null; if (n === null) return;
  const at = table.project(p); el.innerHTML = `<b><span>${n}</span><svg><text class="shade" x="50%" y="50%">${n}</text><text x="50%" y="50%">${n}</text></svg></b>`; el.classList.toggle('whole', whole); el.style.left = `calc(${at.x} * var(--u))`; el.style.top = `calc(${at.y} * var(--u))`;
}
function clearTable() { for (const key of table.keys()) table.remove(key); table.setDice([]); tally(null); }

// A seat throws the dice. Gives back where they lie, and the clear felt they lie on.
async function throwFrom(seat, values, id) {
  $('toast').hidden = true; // it would lie over the dice
  const total = totalOf(values); const s = HEAP.s / .66; const size = DIE * s;
  const box = clearing(); const mid = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  const reach = [[0, -1], [1, 0], [0, 1], [-1, 0]][seat]; const from = [mid[0] + reach[0] * (box[1] - box[0]) * .36, mid[1] + reach[1] * (box[3] - box[2]) * .36];
  const { frames, knocks } = throwDice(values, { size, from, to: mid, box });
  const put = (frame) => table.setDice(frame.map((d) => ({ ...d, s }))); const last = frames.at(-1);
  const middle = last.reduce((sum, { p }) => sum + p[0] / 3, 0); const over = WALLS[0].p.clone(); const spot = over.clone();
  const seen = last.map(({ p }) => table.project(spot.fromArray(p))); const wide = Math.abs(table.project(spot.setX(spot.x + size)).x - seen[2].x); // the dice on the screen
  const names = plates(); let room = -Infinity; // the total stands close to the dice, but clear of them, the walls and the name plates
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 12; j++) {
    const at = table.project(spot.set(box[0] + size * 1.7 + (box[1] - box[0] - size * 3.4) * i / 24, box[2] + size * 1.2 + (box[3] - box[2] - size * 2.4) * j / 12, 0));
    const free = Math.min(1, ...seen.map((d) => Math.max(Math.abs(at.x - d.x) / (38 + wide * .75), Math.abs(at.y - d.y) / (26 + wide * .8))), ...names.map((d) => Math.max(Math.abs(at.x - d.x) / (38 + d.w), Math.abs(at.y - d.y) / (26 + d.h)))) - seen.reduce((sum, d) => sum + Math.hypot(at.x - d.x, at.y - d.y), 0) / 6000;
    if (free > room) { room = free; over.copy(spot); }
  }
  const start = performance.now();
  if (!calm.matches) while (!hurry && !rush) {
    const at = (performance.now() - start) / 1000; const frame = frames[Math.floor(at * 60)]; if (!frame) break;
    while (knocks[0]?.at <= at) sound.die(knocks.shift().hard, middle * 2);
    put(frame); await nextFrame(); if (id !== run) return null;
  }
  put(last); $('say').textContent = `${values.join(' + ')} = ${total}`;
  tally(total, over, true); await pause(calm.matches ? 1400 : Math.max(0, PACE.dice + PACE.look - (performance.now() - start)));
  return id === run ? { last, box, size } : null;
}

// Counting to the total of the dice. The numbers stand next to the tiles, on the inner side of a wall, or on the outer one where a die or a
// name plate is in the way of any of them. Where neither side is clear, each number stands in the nearest place that is.
// raise: lifts a tile of the walls, by its place in them.
const counting = () => !calm.matches && settings.count;
function beside(slots, { box, size, last }) {
  const point = WALLS[0].p.clone(); const at = (p) => table.project(p); const dice = last.map(({ p }) => at(point.fromArray(p)));
  const wide = Math.abs(at(point.setX(point.x + size)).x - dice[2].x); const names = plates();
  const clash = (p) => { // how deep a number there is in a die or a plate
    const n = at(p); return Math.max(0, ...dice.map((d) => Math.min(24 + wide * .6 - Math.abs(n.x - d.x), 19 + wide * .65 - Math.abs(n.y - d.y))), ...names.map((d) => Math.min(24 + d.w - Math.abs(n.x - d.x), 19 + d.h - Math.abs(n.y - d.y))));
  };
  const spot = ({ p, side }, off, along = 0) => {
    const within = (v, i, by) => Math.min(box[i + 1] - size * by, Math.max(box[i] + size * by, v)); const by = [off, -off, -off, off][side];
    return side % 2 ? p.clone().setX(p.x + by).setY(within(p.y + along, 2, .6)) : p.clone().setY(p.y + by).setX(within(p.x + along, 0, 1.1));
  };
  for (const off of [.03, -.03]) { const spots = slots.map((slot) => spot(slot, off)); if (!spots.some(clash)) return spots; }
  return slots.map((slot) => { const places = [0, .015, -.015, .03, -.03, .045, -.045, .06, -.06].flatMap((along) => [.03, .05, -.03].map((off) => spot(slot, off, along))); return places.find((p) => !clash(p)) ?? places.reduce((a, b) => (clash(b) < clash(a) ? b : a)); });
}
// The name plates and faces as the table's own places on the screen: the middle of each, and half its width and height.
function plates() {
  const { left, top } = play.getBoundingClientRect(); const u = table.unit;
  return [...$('seats').querySelectorAll('.tag, .face')].map((el) => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2 - left) / u, y: (r.top + r.height / 2 - top) / u, w: r.width / 2 / u, h: r.height / 2 / u }; });
}
const raise = (state, place, arc, ms) => table.hop(`w${(place - firstOf(state) + 144) % 144}`, { arc, ms });
async function countRound(state, from, total, felt, id) {
  const spots = SEATS.map((seat) => beside([WALLS[wallStart(seat) + 18]], felt)[0]);
  for (let n = 1; n <= total && !hurry && !rush; n++) {
    const seat = (from + n - 1) % 4; const wall = wallStart(seat); tally(n, spots[seat]); sound.counted(seat);
    for (let i = 0; i < 36; i++) raise(state, wall + i, .007, 230);
    await pause(PACE.wall); if (id !== run) return;
  }
}

// The dealer throws the dice, and the total is counted round the walls and then along one of them. Gives back where the dice lie.
async function openWall(state, id) {
  const { total, seat } = opening(state.dice, state.dealer); const felt = await throwFrom(state.dealer, state.dice, id); if (!felt) return null;
  if (counting()) {
    await countRound(state, state.dealer, total, felt, id); if (id !== run) return null;
    const wall = wallStart(seat); const spots = beside(Array.from({ length: total }, (_, n) => WALLS[wall + n * 2]), felt);
    for (let n = 1; n <= total && !hurry && !rush; n++) {
      const pair = wall + n * 2 - 2; tally(n, spots[n - 1]); sound.counted(WALLS[pair].side, .12); raise(state, pair, .012, 260); raise(state, pair + 1, .012, 260);
      await pause(PACE.pair); if (id !== run) return null;
    }
    await pause(PACE.stop); if (id !== run) return null;
  }
  tally(null);
  return felt.last;
}

// Before the first hand the dice choose the first dealer: the count round the table ends there.
async function chooseDealer(state, id) {
  const { seat, dice } = state.firstThrow; const felt = await throwFrom(seat, dice, id); if (!felt) return;
  if (counting()) await countRound(state, seat, totalOf(dice), felt, id);
}

async function dealHand(now, events, id) {
  flowersShown = [[], [], [], []]; pile.clear(); cast.start();
  lifted = null; dealing = true; spots = []; hurry = rush = false;
  seen = now;
  clearTable(); talk.clear();
  $('seats').replaceChildren(); $('round').replaceChildren(); $('hand').replaceChildren(); $('hint').hidden = true;
  paintMood();
  const say = (ms) => toast(dealerLine(seen.round, seen.dealer, seen.repeats), -1, ms);
  const choosing = Boolean(seen.firstThrow); if (!choosing) say(1900);
  await washTiles(id);
  if (id !== run) return;
  // The hands as they were dealt, before any flower was replaced; the player's own in no order yet.
  const dealt = structuredClone(seen); const mine = dealt.players[ME]; const later = events.flatMap((e) => (e.type === 'flowers' && e.seat === ME ? e.got : []));
  mine.hand = [...mine.hand, ...mine.flowers].filter((tile) => !later.includes(tile)).map((tile) => [Math.random(), tile]).sort((a, b) => a[0] - b[0]).map(([, tile]) => tile);
  for (const p of dealt.players) { dealt.wallLeft += p.flowers.length; p.flowers = []; }
  const poses = layout(dealt, table, {});
  clearTable(); for (let i = 0; i < 144; i++) table.place(`w${i}`, drawnAt(dealt, i), { ms: 0 });
  const names = (left) => { const state = { ...dealt, wallLeft: left }; drawSeats(state); drawRound(state); };
  if (choosing) {
    hurry = false; drawSeats({ ...dealt, phase: 'idle' }); await chooseDealer(dealt, id); if (id !== run) return;
    hurry = false; tally(null); table.setDice([]); names(144); say(PACE.mark); await pause(PACE.mark); if (id !== run) return;
  }
  names(144); hurry = false; const dice = dealt.dice ? await openWall(dealt, id) : null; if (id !== run) return;

  // Four tiles at a time are carried off together, held over the hand they go to, and set down in it.
  hurry = false; let left = 144; const given = [0, 0, 0, 0];
  for (const [i, { k, tiles }] of TURNS.entries()) {
    const seat = (dealt.dealer + k) % 4; const slots = tiles.map((n) => drawnAt(dealt, n)); const time = turnTime(i);
    const keys = tiles.map(() => { const n = given[seat]++; return seat === ME ? `t${mine.hand[n]}` : `h${seat}-${n}`; }); const goals = keys.map((key) => poses.get(key));
    const to = goals.reduce((sum, { p }) => sum.add(p), slots[0].p.clone().setScalar(0)).divideScalar(goals.length);
    if (seat === ME) to.copy(table.under(table.project(to).x, table.area.h - 112, .055)); else { const inward = [[0, 0], [-.03, 0], [0, -.03], [.03, 0]][seat]; to.x += inward[0]; to.y += inward[1]; to.z = .050; }
    const over = carried(slots, to, seat); let quick = calm.matches || hurry || rush;
    if (!quick) { tiles.forEach((n, j) => table.place(`w${n}`, over[j], { ms: time * .68, arc: .02, gentle: true })); await pause(time * .72); if (id !== run) return; quick = hurry || rush; }
    tiles.forEach((n, j) => { const from = quick ? slots[j] : table.poseOf(`w${n}`); table.place(keys[j], goals[j], { from: { p: from.p.clone(), q: from.q.clone(), s: from.s }, ms: calm.matches ? 0 : 250, arc: quick ? .035 : 0 }); table.remove(`w${n}`); });
    left -= tiles.length; if (!quick) { names(left); sound.deal([{ at: .17, seat, count: tiles.length }]); await pause(time * .28); if (id !== run) return; }
  }
  if (hurry || rush || calm.matches) { sound.deal(SEATS.map((seat) => ({ at: .18, seat, count: 2 }))); await wait(calm.matches ? 0 : 260); } else await pause(200);
  if (id !== run) return;
  // The dealer takes the dice away, and the player puts the new hand in order.
  dealing = false; seen = dealt; mine.hand.sort((a, b) => a - b); show({ ms: 400 });
  if (dice && !calm.matches) {
    const away = handSpot(dealt.dealer).p; const start = performance.now();
    for (let e = 0; e < 1;) { e = Math.min(1, (performance.now() - start) / 340); table.setDice(dice.map(({ p, q }) => ({ q, p: [p[0] + (away.x - p[0]) * e * e, p[1] + (away.y - p[1]) * e * e, p[2] + Math.sin(e * Math.PI / 2) * .04], s: HEAP.s / .66 * (1 - e ** 3) }))); await nextFrame(); if (id !== run) return; }
  }
  table.setDice([]); await wait(calm.matches ? 300 : 260); if (id !== run) return;
  dealt.undone = 0;
  for (const e of events) if (e.type === 'flowers') for (const [n, tile] of e.tiles.entries()) {
    const own = e.seat === ME; let at;
    if (own) { const { p, q, s } = table.poseOf(`t${tile}`); at = { p: p.clone(), q: q.clone(), s }; mine.hand = mine.hand.filter((x) => x !== tile); show(); }
    await flyFlower(e.seat, tile, at); if (id !== run) return;
    const from = takeOne(dealt, 'back');
    if (own) { mine.hand.push(e.got[n]); show({ from: calm.matches ? {} : { [`t${e.got[n]}`]: { ...from, move: { arc: .02, ms: 280 } } } }); sound.draw(ME); if (!calm.matches) await wait(300); } else if (!calm.matches) { table.place('f-new', handSpot(e.seat), { from, ms: 230, arc: .02 }); await wait(230); table.remove('f-new'); }
    if (id !== run) return;
  }
  seen = now; show();
}

// ---- the player's choices ----
function askPlayer() {
  return new Promise((done) => {
    answer = (action) => { stopAsking(); done(action); };
    cast.ask(!link); remind();
    drawCalls(seen.actions);
    drawHint();
    if (seen.phase === 'turn' && seen.drawn !== null && tooCheap(seen)) toast(t('tooCheap'));
  });
}

// Someone who has done nothing for a while on their turn sees the edge of the screen breathe until they touch something, at a steady pace, and
// yellow turning to orange. It only reminds: the bar tells the time.
const YELLOW = [255, 200, 0]; const ORANGE = [255, 112, 0];
let nudge = 0; let breath = null;
function remind() {
  clearTimeout(nudge); breath?.cancel(); breath = null; $('nudge').hidden = true;
  if (answer) nudge = setTimeout(() => { $('nudge').hidden = false; $('nudge').classList.toggle('timed', Boolean(clock)); breathe(0); }, Math.min(8000, clock ? (clock.at - performance.now()) / 2 : Infinity));
}
function breathe(n) {
  $('nudge').style.setProperty('--glow', YELLOW.map((v, i) => Math.round(v + (ORANGE[i] - v) * Math.min(1, n / 4))).join(' ')); // orange from the fifth breath
  if (calm.matches) return;
  breath = $('nudge').animate({ opacity: [0, 1, 0] }, { duration: 2400, easing: 'ease-in-out' }); breath.onfinish = () => breathe(n + 1);
}
for (const touch of ['pointerdown', 'keydown']) addEventListener(touch, () => { if (answer) remind(); });

function stopAsking() {
  answer = null; remind(); $('calls').replaceChildren(); if (seen?.mayDraw) seen.mayDraw = false;
  if (!dealing && seen?.players?.[ME].hand.length % 3 === 1) drawHint(); // it stays between turns, and comes back where the buttons were
}

function drawCalls(list) {
  const box = $('calls');
  const kinds = [...new Set(list.map((a) => a.type))].filter((x) => x !== 'discard');
  const order = ['pass', 'chow', 'pong', 'kong', 'win', 'flowerWin'];
  const word = (type) => (type === 'win' && seen.phase === 'turn' ? 'selfWin' : type === 'pass' && seen.mayDraw ? 'take' : type); // drawing by hand, letting the tile go is taking the next one
  const button = (type, onclick) => lacquer(type === 'flowerWin' ? 'win' : word(type), t(word(type)), { onclick });
  const main = () => box.replaceChildren(seen.phase === 'claim' && kinds.length ? clockBar() ?? '' : '', ...order.filter((x) => kinds.includes(x)).map((type) => {
    const options = list.filter((a) => a.type === type);
    return button(type, () => { if (options.length === 1) answer(options[0]); else pick(type, options); });
  }));
  // Several ways to 上 or 槓: show each as its tiles.
  const pick = (type, options) => {
    if (seen.phase === 'claim') link?.send({ type: 'choosing', move: room.move }); // which gives more time
    box.replaceChildren(seen.phase === 'claim' ? clockBar() ?? '' : '', lacquer('back', t('back'), { onclick: main }), ...options.map((a) => {
      const tiles = type === 'chow' ? [...a.tiles, seen.last.tile].sort((x, y) => x - y).map(kindOf) : [a.kind];
      return h('button.tray', { 'aria-label': `${t(type)} ${tiles.map(tileName).join(' ')}`, onclick: () => answer(a) }, tiles.map((k) => tilePicture(k)));
    }));
    box.querySelector('.tray').focus({ preventScroll: true });
  };
  main();
}

const mayDiscard = (tile) => (answer && seen.phase === 'turn' ? seen.actions.find((a) => a.type === 'discard' && a.tile === tile) : null);
function lift(tile) {
  if (answer && refused(seen).includes(tile)) { const why = t(seen.players[ME].melds.at(-1).type === 'chow' ? 'afterChow' : 'afterPong'); toast(why, -1, 2600); $('say').textContent = why; }
  if (lifted === tile) return; lifted = tile; sound.lift(); show({ ms: 110 });
}
function throwTile(tile) { const action = mayDiscard(tile); if (action) { lifted = null; answer(action); } else if (answer && seen.phase === 'turn') { lift(tile); shake(tile); } }
function shake(tile) { $('hand').querySelector(`[data-tile="${tile}"]`)?.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 160); }

// Tap to lift, tap again or flick upwards to discard.
{
  const box = $('hand');
  let down = null;
  const local = (e) => ({ x: e.clientX, y: e.clientY });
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

// ---- playing against the computer ----
function toTable() {
  home.hidden = true; play.hidden = false; music.goTo('table');
  cast.start(); stir(); resize(); paintMood(); notice(); keepAwake();
}

// The neighbors of this game take their seats. If the player has since taken the face of one of them, somebody else sits there.
function seatCrowd() {
  setPeople(null, crowd, chosen);
  if (![1, 2, 3].some((s) => crowdFace(s) === settings.face)) return;
  chosen = [settings.face, ...[1, 2, 3].map((s) => (chosen[s] === settings.face ? null : chosen[s] ?? null))]; setPeople(null, crowd, chosen); keepGame();
}

async function playOn() {
  const id = ++run;
  clock = null; room = null; dealing = false; seatCrowd();
  toTable();
  if (game.players) { seen = view(game, ME); flowersShown = game.players.map((p) => [...p.flowers]); paintMood(); show({ ms: 0 }); }
  while (id === run) {
    if (game.phase === 'idle') { const events = deal(game); await dealHand(view(game, ME), eventsFor(events, ME), id); if (id === run) keepGame(); continue; }
    if (game.phase === 'over') {
      await results();
      if (id !== run) return;
      nextHand(game); keepGame();
      continue;
    }
    if (game.phase === 'end') { seen = view(game, ME); write(GAME, null); finalScores(); return; }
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
    if (events.length) await present(view(game, ME), eventsFor(events, ME), id);
  }
}

// The table that 繼續上局 goes back to: where this device has a seat, or had one when its player left during the game.
function tableKept() { const kept = read(SEATED); return CODE.test(kept?.code) && !(kept.left && Date.now() - kept.left > 3 * 3600000) ? kept : null; }

// Playing alone after all: the seat at a table with friends stays kept for a while, but this page no longer goes back to it.
function hangUp() { if (!link) return; link.close(); link = null; lobby = null; write(SEATED, null); $('homeNote').replaceChildren(); }

function begin() {
  hangUp(); write(SEATED, null);
  game = startGame(settings.rules, secureInt(4)); crowd = nextCrowd; nextCrowd = someone(); chosen = wanted();
  seen = null; clearTable();
  keepGame(); playOn();
}

function giveUpSeat() { if (!link) return; parting = link; link.leave(); if (link.sat) write(SEATED, room?.stage === 'play' ? { code: link.code, left: Date.now() } : null); knock(link, null); link = null; }
function leave() { giveUpSeat(); toHome(); }

// Clears the table and goes back to the start screen, whatever was going on.
function toHome() {
  run++; talk.clear(); stopAsking(); lifted = null; sound.hush(); paper?.close(); clock = null;
  clearTable();
  game = null; seen = null; room = null;
  $('toast').hidden = true; $('shout').hidden = true;
  for (const name of ['seats', 'round', 'hand']) $(name).replaceChildren();
  play.hidden = true; home.hidden = false; dealing = false; scene.clean(); music.goTo('home');
  notice(); paintMood(); drawHome(); stir(); if (!link) letSleep();
}

// ---- at a table with friends ----
function me() {
  let { key } = read(PLAYER) ?? {};
  if (!/^[\w-]{16,64}$/.test(key ?? '')) {
    key = [...crypto.getRandomValues(new Uint8Array(18))].map((n) => n.toString(16).padStart(2, '0')).join('');
    write(PLAYER, { key });
  }
  return key;
}

// `back`: to a seat this device already has, such as after the page was loaded again. `again`: with 繼續上局.
function sitDown(code, { back = false, opened = false, again = false, say = (text) => $('homeNote').replaceChildren(text) } = {}) {
  link?.close(); if (parting?.code === code) parting.close(); // or its goodbye would end this one
  const id = ++run; const key = me();
  game = null;
  const mine = link = sit({
    code, key, name: settings.name, face: () => settings.face, back,
    waits: () => say(t('waitHost')),
    came: (state) => { if (mine.asking || state.asking) { knock(mine, state.asking); notice(); } if (state.move !== room?.move) { rush = true; cut?.(); } }, // the others are past the deal
    said: ({ seat, word }) => { if (mine === link && !play.hidden && talk.show(seat, word)) $('say').textContent = `${playerName(seat)}: ${t(`say_${word}`)}`; },
    lost: (yes) => { mine.lost = yes; if (yes) { stopAsking(); mine.sent = null; } else mine.send({ type: 'hand', hand: settings.byHand }); notice(); paper?.refresh(); lobby?.lost(yes); }, // a move on its way then may never have arrived
    ended: (why) => {
      if (!['replaced', 'offline', 'noAnswer', 'later'].includes(why) && read(SEATED)?.code === code) write(SEATED, null);
      knock(mine, null); link = null; lobby = null; $('homeNote').replaceChildren();
      if (play.hidden) { run++; room = null; letSleep(); drawHome(); } else toHome();
      if (why !== 'none') messageSheet(app, t(`why_${why}`, 'why_offline'));
      else if (mine.sat || again) messageSheet(app, t('why_closed'));
      else if (!back) messageSheet(app, t('why_none')); // otherwise the game ended while this page was closed
    }
  });
  mine.kept = back || again; $('homeNote').replaceChildren(mine.kept ? t('connecting') : '');
  follow(mine, id, opened);
}

async function follow(mine, id, opened) {
  let shown = null; let first = true;
  while (id === run) {
    const state = await mine.next();
    if (id !== run) return;
    if (first) {
      first = false; mine.sat = true; $('homeNote').replaceChildren(); write(SEATED, { code: mine.code }); keepAwake();
      mine.send({ type: 'hand', hand: settings.byHand }); // the server says nothing when it knows
      if (opened) mine.send({ type: 'options', options: { ...settings.rules, pace: settings.limit } });
    }
    const news = state.move !== shown; const next = shown !== null && state.move === shown + 1;
    room = state; setPeople(state.names, mine.code); lettersOf(state.names); setClock(state);
    if (state.stage === 'lobby') {
      if (!play.hidden) toLobby();
      shown = state.move; mine.sent = null;
      lobby ??= lobbySheet(app, { send: mine.send, leave: () => { lobby.close(); lobby = null; leave(); }, portrait: sitter, byHand: byHand(mine.send), changed: ({ pace = settings.limit, ...rules }) => { settings.limit = pace; Object.assign(settings.rules, rules); keepSettings(); } });
      lobby.draw(state);
      continue;
    }
    if (lobby) { lobby.close(); lobby = null; }
    if (play.hidden) { closeSheet(); toTable(); }
    if (news) { stopAsking(); paper?.close(); mine.sent = null; }
    shown = state.move;
    if (news) {
      const { events } = state;
      if (events[0]?.type === 'deal' && !mine.waiting()) await dealHand(state.seen, events, id);
      else if (events.length && next && seen && mine.waiting() < 3 && !document.hidden) await present(state.seen, events, id);
      else {
        seen = state.seen; flowersShown = seen.players.map((p) => [...p.flowers]);
        if (lifted !== null && !seen.players[ME].hand.includes(lifted)) lifted = null;
        paintMood(); show({ ms: 0 });
      }
      if (id !== run) return;
      drawSeats(seen);
    } else { seen = state.seen; drawSeats(seen); if (!paper) drawHint(); const bar = clockBar(); if (bar) $('calls').querySelector('.clock')?.replaceWith(bar); }
    notice(); if (inviting?.open()) inviting.draw(state);
    if (state.stage === 'end') { if (paper) paper.refresh(); else finalScores(); } else if (seen.phase === 'over') { if (paper) paper.refresh(); else results(); } else if (state.asking) { stopAsking(); mine.sent = null; } else if (seen.actions.length) { // a move on its way as the game stopped was not made
      // Nothing is asked of a player the computer is standing in for, nor twice of one whose answer is on its way.
      if (state.seats[ME].asleep) stopAsking();
      else if (!answer && mine.sent !== state.move && !mine.waiting() && !mine.lost) {
        askPlayer().then((action) => { if (mine.send({ type: 'act', move: state.move, action })) mine.sent = state.move; });
      }
    } else stopAsking();
  }
}

// The same people again, before another game.
function toLobby() {
  talk.clear(); paper?.close(); closeSheet(); stopAsking(); lifted = null; seen = null; clock = null;
  clearTable();
  play.hidden = true; home.hidden = false; dealing = false; scene.clean(); music.goTo('home'); notice(); paintMood(); drawHome(); stir();
}

for (const touch of ['pointerdown', 'keydown']) addEventListener(touch, () => { if (link && room?.seats[ME]?.asleep) link.send({ type: 'here' }); });

let asked = 0;
const sitter = (friend, mine) => cast.portrait(mine ? settings.face : faceOf(friend));
function who(joining, code = '', typed = settings.name) {
  whoSheet(app, {
    joining, code, name: typed, face: (now) => faceButton(ME, () => { const { name, code: number } = now(); who(joining, number, name); }),
    back: () => { asked++; if (link && !link.kept) { run++; giveUpSeat(); letSleep(); } closeSheet(); }, // a seat kept from before is not this sheet's to give up
    go: async ({ name, code, say }) => {
      settings.name = name; keepSettings();
      if (joining) { sitDown(code, { say }); return; }
      const mine = ++asked; const reply = await openTable();
      if (mine !== asked) return; // gone back in the meantime
      if (reply.code) sitDown(reply.code, { opened: true }); else messageSheet(app, t(`why_${reply.why}`));
    }
  });
}

// ---- results ----
const signed = (n) => (n > 0 ? `+${n}` : `${n}`.replace('-', english() ? '−' : '–')); // on paper: the Chinese handwriting has no minus sign, but this dash
const scoreRows = (change) => h('table.scores',
  h('thead', h('tr', h('td'), h('th', { scope: 'col' }, t('thisHand')), h('th', { scope: 'col' }, t('total')))),
  h('tbody', SEATS.map((s) => h('tr', h('th', { scope: 'row' }, h(`i.ring${s === seen.dealer ? '.dealer' : ''}`, { role: 'img', 'aria-label': `${windName(seatWind(seen, s))}${s === seen.dealer ? `, ${t('dealer')}` : ''}` }, windName(seatWind(seen, s))[0]), h('span.name', playerName(s))),
    h(`td${change[s] < 0 ? '.minus' : change[s] > 0 ? '.plus' : ''}`, change[s] ? signed(change[s]) : '0'), h(`td${seen.scores[s] < 0 ? '.minus' : ''}`, signed(seen.scores[s]))))));

// A ring drawn round the winning tile in red pencil.
const ring = () => { const el = h('span.pen', { 'aria-hidden': 'true' }); el.innerHTML = '<svg viewBox="0 0 100 120" preserveAspectRatio="none"><path d="M80 14C58 1 24 4 11 34-1 66 10 104 42 113c32 8 53-20 51-57C92 26 72 6 44 9 36 10 30 13 25 17"/></svg>'; return el; };
function winnerBlock(w) {
  const p = seen.players[w.seat]; const { tile, from } = seen.result;
  const rest = p.hand.slice(); if (from === null && tile !== null && !w.items.some(([k]) => /Flowers$/.test(k) && k !== 'noFlowers')) rest.splice(rest.indexOf(tile), 1);
  const flowerWin = tile === null && w.items.some(([k]) => k === 'sevenFlowers' || k === 'eightFlowers');
  return h('div.winner',
    h('div.top', h('h2', cast.portrait(faceAt(w.seat), 'win'), h('span.name', playerName(w.seat)), h('b', english() ? (w.seat === ME ? 'win!' : 'wins!') : `${from === null && !flowerWin ? t('selfWin') : t('win')}！`), from === null ? null : h('small', english() ? 'from ' : '', h('span.name', english() && from === ME ? 'you' : playerName(from)), english() ? '' : '出銃', cast.portrait(faceAt(from), 'cry'))),
      p.flowers.length ? h('span.set.small', p.flowers.map((x) => pictureOf(x))) : null),
    h(`div.shown${p.melds.flatMap((m) => m.tiles).length + rest.length > 15 ? '.full' : ''}`, p.melds.map((m) => h('span.set', m.tiles.map((x) => pictureOf(x)))), h('span.set', rest.map((x) => pictureOf(x))),
      tile === null ? null : h('span.set.won', pictureOf(tile), ring())),
    h('div.reckoning', h(`ul.faan${w.items.length > 5 ? '.long' : ''}`, w.items.map(([key, n]) => h('li', h('span', faanName(key)), h('b', w.limit && n >= 10 ? t('limit') : faanCount(n))))),
      h('p.sum', h('b', w.limit ? `${t('limit')} (${faanCount(10)})` : faanCount(w.faan)), h('span', `+${w.points}`))));
}

// The score sheet lies on the bare table, with things from the table around it.
const desk = (on) => { talk.shut(); cast.cover(on); table.bare(on); play.classList.toggle('under', on); };
const around = () => ['mug', 'pencil', 'fruita', 'fruitb', 'diea', 'dieb'].map((name) => { const el = piece('span', 'props', name, { 'aria-hidden': 'true' }); el.classList.add(name); return el; });

// What lies on the desk now: close() takes it away, refresh() is for news from the table server.
let paper = null;

// Resolves when the player goes on. At a table with friends it says so to the others, and waits for them.
function results() {
  return new Promise((done) => {
    const { winners, change, from, tile } = seen.result; const state = seen;
    const last = nextHand(structuredClone(seen)).phase === 'end';
    let away = null; let panel = null; const feet = h('div.feet');
    const put = () => { panel?.close(true); panel = null; desk(false); };
    const go = () => lacquer(last ? 'finish' : 'next', last ? t('finish') : t('next'), { data: { first: '' }, onclick: () => { if (link) link.send({ type: 'ready', move: room.move }); else { self.close(); done(); } } });
    const back = () => { const el = lacquer('result', t('result'), { onclick: open }); el.classList.add('peek'); return el; };
    const look = () => lacquer('table', t('table'), { onclick: () => { put(); away = back(); play.append(away); } });
    const fill = () => {
      if (away) { const el = back(); away.replaceWith(el); away = el; } // the language may have changed
      if (link?.lost) { feet.replaceChildren(h('p.hold.whole', { role: 'status' }, t('lost')), look()); return; }
      if (link?.asking) { feet.replaceChildren(h('p.hold.whole', { role: 'status' }, link.asking.by === ME ? '' : paused()), look()); return; }
      const late = link ? SEATS.filter((s) => { const p = room.seats[s]; return p && p.here && !p.asleep && !p.ready; }) : [];
      const waits = link && room.seats[ME].ready;
      feet.replaceChildren(waits ? h('p.hold', { role: 'status' }, late.length ? t('waitNext')(late.map(playerName)) : '') : '', look(), waits ? '' : h('span.timed', go(), clockBar()));
    };
    const open = () => {
      away?.remove(); away = null; desk(true); fill();
      panel = sheet(app, [winners.length ? winners.map(winnerBlock) : h('div.winner', h('div.top', h('h2', h('b', t('draw'))))), h(`div.tally${[...change, ...state.scores].some((n) => Math.abs(n) > 999) ? '.thousands' : ''}`, scoreRows(change)), h(`span.stamp${!winners.length ? '.none' : from === null && tile !== null ? '.self' : ''}`, { 'aria-hidden': 'true' })],
        { label: t('result'), name: `.desk${winners.length > 1 ? '.many' : ''}`, stay: true, around: around(), buttons: [feet] }); talk.onSheet(panel);
    };
    const self = paper = { close: () => { away?.remove(); if (panel) put(); if (paper === self) paper = null; }, refresh: fill };
    open();
  });
}

function finalScores() {
  paintMood(); desk(true);
  const { scores } = seen;
  const order = SEATS.slice().sort((a, b) => scores[b] - scores[a]);
  const top = Math.max(...scores.map(Math.abs), 1); const feet = h('div.feet');
  const fill = () => {
    const lost = Boolean(link?.lost); const mayStart = !link || room.host === ME && !lost;
    feet.replaceChildren(mayStart ? '' : h(`p.hold${lost ? '.whole' : ''}`, { role: 'status' }, lost ? t('lost') : t('waitStart')(playerName(room.host))), lacquer('leave', t('leave'), { onclick: goHome }),
      mayStart ? lacquer('again', t('again'), { data: { first: '' }, onclick: () => { if (link) link.send({ type: 'again' }); else { self.close(); begin(); } } }) : '');
  };
  const goHome = () => { self.close(); leave(); };
  const self = paper = { close: () => { panel.close(true); desk(false); if (paper === self) paper = null; }, refresh: fill };
  fill();
  const panel = sheet(app, h('div.final', h('h2', h('b', t('finalScores'))),
    h('ol', order.map((s) => h(`li${s === ME ? '.me' : ''}`, cast.portrait(faceAt(s), s === order[0] ? 'win' : s === order[3] ? 'cry' : scores[s] < 0 ? 'lose' : 'smug'), h('span.name', playerName(s)), h('span.bar', h('i', { style: `width:${Math.abs(scores[s]) / top * 100}%`, class: scores[s] < 0 ? 'minus' : '' })), h(`b${scores[s] < 0 ? '.minus' : ''}`, signed(scores[s])))))),
  { label: t('finalScores'), name: '.desk', stay: true, around: around(), buttons: [feet] }); talk.onSheet(panel);
}

// ---- menus ----
function faanSheet(back) {
  sheet(app, [h('h2', t('faanTable')), h('div.faan-table', FAAN_TABLE.map(([n, keys]) => h('div', h('b', n === 10 ? t('limit') : faanCount(n)), h('span', keys.map(faanWord)))))], { label: t('faanTable'), buttons: [lacquer('back', t('back'), { data: { first: '' }, onclick: back })] });
}
// A kind of hand, which says how to make it: under the mouse, at a tap, or with the keyboard on it.
function faanWord(key) {
  const [words, example] = faanHow(key);
  return tipped(h('button.how', faanName(key)), () => [h('p', words), example ? h('div.example', example.split(' ').map((set) => h('span', parse(set).map((kind) => tilePicture(kind))))) : null]);
}
// A portrait to press, with the name under it when there is one, and the sheet it opens. `back` draws the sheet it is on again.
let pleased = null; // who has just been given a new face
function faceButton(seat, back, name = null) {
  const picture = cast.portrait(seat === ME ? settings.face : faceAt(seat)); if (pleased === seat) { pleased = null; picture.react('win', 1.5); }
  return h('button.sitter', { 'aria-label': [t('face'), name, faceName(faceAt(seat))].filter(Boolean).join(', '), data: { seat }, onclick: () => pickFace(seat, back) }, picture, name ? h('span', name) : null);
}
function pickFace(seat, back) {
  const now = seat === ME ? settings.face : settings.cast[seat - 1];
  const done = (moved) => { back(); app.querySelector(`.sheet [data-seat="${seat}"]`)?.focus({ preventScroll: true }); if (moved) keepSettings(); };
  const take = (face) => {
    // Two people never have the same face: whoever had it before gets one by chance.
    if (face) settings.cast = settings.cast.map((other, i) => (other === face && i !== seat - 1 ? null : other));
    if (seat === ME) { settings.face = face; link?.send({ type: 'face', face }); if (game) seatCrowd(); if (seen && !dealing) { drawSeats(seen); drawRound(seen); } } else { if (!face && !now) nextCrowd = someone(); settings.cast[seat - 1] = face; }
    pleased = seat; done(true);
  };
  const option = (face) => { const picture = face ? cast.portrait(face) : h('span.face.any', { 'aria-hidden': 'true' }, '？'); const name = face ? faceName(face) : t('random');
    return h('button.sitter', { 'aria-label': name, title: name, 'aria-pressed': `${face === now}`, onclick: () => take(face), onpointerenter: () => picture.react?.('smug', 1.2) }, picture, face ? null : h('span', name)); };
  sheet(app, [h('h2', t('pickFace')), h('div.cast.all', seat === ME ? null : option(null), WHO.map(option))], { label: t('pickFace'), name: '.faces', buttons: [lacquer('back', t('back'), { onclick: () => done(false) })] });
  app.querySelector('.cast.all [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
}
// How this player draws at a table with friends, asked before the game and changed in the settings.
const byHand = (send) => () => choice(t('drawing'), [{ value: false, label: t('drawAuto') }, { value: true, label: t('drawHand') }], settings.byHand, (value) => { settings.byHand = value; keepSettings(); send({ type: 'hand', hand: value }); });
const tileFront = (front) => { const el = tilePicture(18); el.dataset.front = front; el.setAttribute('aria-hidden', 'true'); return el; };
const tileBack = (set) => { const el = tilePicture(-1); el.dataset.tiles = set; el.setAttribute('aria-hidden', 'true'); return el; };
function settingsSheet(back) {
  const set = (key, after = () => {}) => (value) => { settings[key] = value; keepSettings(); after(); };
  sheet(app, [h('h2', t('settings')),
    h('div.setting', h('span.setting-name', t('face')), h('div.cast', faceButton(ME, () => settingsSheet(back)))),
    choice(t('mood'), ['auto', ...Object.keys(MOODS)].map((m) => ({ value: m, label: t(m === 'auto' ? 'random' : m) })), settings.mood, set('mood', paintMood)),
    choice(t('front'), [{ value: 'auto', label: t('random') }, ...FRONTS.map((f) => ({ value: f, label: [tileFront(f), t(f)] }))], settings.front, set('front', paintMood)),
    choice(t('tiles'), [{ value: 'auto', label: t('random') }, ...MAKES.map((m) => ({ value: m, label: [tileBack(m), t(m)] }))], settings.tiles, set('tiles', paintMood)),
    link ? byHand(link.send)() : null,
    link ? choice(t('sayings'), [{ value: true, label: t('on') }, { value: false, label: t('off') }], settings.sayings, set('sayings', () => talk.follow())) : null,
    choice(t('tap'), [{ value: false, label: t('twoTaps') }, { value: true, label: t('oneTap') }], settings.oneTap, set('oneTap')),
    choice(t('showWaits'), [{ value: true, label: t('on') }, { value: false, label: t('off') }], settings.waits, set('waits', drawHint)),
    choice(t('count'), [{ value: true, label: t('on') }, { value: false, label: t('off') }], settings.count, set('count')),
    choice(t('sound'), [{ value: true, label: t('on') }, { value: false, label: t('off') }], settings.sound, set('sound', () => { sound.setSound(settings.sound); wakeSound(); })),
    choice(t('music'), [{ value: true, label: t('on') }, { value: false, label: t('off') }], settings.music, set('music', () => { music.setMusic(settings.music); wakeSound(); }))], { label: t('settings'), buttons: [lacquer('back', t('back'), { onclick: back })] });
}
function rulesSheet() {
  setPeople(null, nextCrowd, wanted());
  const panel = sheet(app, [h('h2', t('rules')), savedGame() ? h('p.warn', t('confirmNew')) : null,
    h('div.setting', h('span.setting-name', t('players')), h('div.cast', SEATS.map((s) => faceButton(s, rulesSheet, playerName(s))))),
    ruleChoices(settings.rules, keepSettings)],
  { label: t('rules'), buttons: [lacquer('back', t('back'), { onclick: () => panel.close() }), lacquer('deal', t('deal'), { data: { first: '' }, onclick: () => { panel.close(true); begin(); } })] });
}
// Goes over to the other language. On the start screen it is a tile with 文 and A on it, standing on the table in the picture; in the menu, a button like the rest.
const languageSwitch = (after) => ({ 'aria-label': english() ? '中文' : 'English', title: english() ? '中文' : 'English', lang: english() ? 'zh-Hant-HK' : 'en', onclick: () => { settings.language = english() ? 'zh' : 'en'; keepSettings(); speak(); after(); } });
// Fills the whole screen, or goes back. Only where the browser can: iPhones do it from the home screen instead.
const nameFull = (el) => { el.classList.toggle('filled', Boolean(document.fullscreenElement)); const name = t(document.fullscreenElement ? 'full_off' : 'full_on'); el.setAttribute('aria-label', name); el.title = name; return el; };
const switchFull = { onclick: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); } };
function fullButton() {
  if (!document.fullscreenEnabled) return null;
  const el = h('button.wide', switchFull);
  el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="more" d="M3.2 8.8 3.4 3.5 8.9 3.2M15.2 3.4 20.6 3.2 20.8 8.7M20.7 15.1 20.5 20.7 15.1 20.6M8.8 20.8 3.3 20.5 3.4 15.2"/><path class="less" d="M8.8 3.3 8.9 8.7 3.3 8.9M15.2 3.2 15.1 8.8 20.7 8.8M20.8 15.2 15.2 15.1 15.3 20.7M3.2 15.1 8.8 15.2 8.7 20.8"/></svg>';
  return nameFull(el);
}
// The menu's last two choices share the room of one; where there is no full screen, the language has it all.
function menuPair() {
  const language = (name) => { const el = piece('button', 'small', name, languageSwitch(() => { menuSheet(); app.querySelector('.sheet .tongue').focus({ preventScroll: true }); })); el.classList.add('tongue'); return el; };
  if (!document.fullscreenEnabled) return language('languageWide');
  const full = piece('button', 'small', 'full', switchFull); full.classList.add('fills'); return h('div.pair', language('language'), nameFull(full));
}
document.addEventListener('fullscreenchange', () => document.querySelectorAll('.wide, .fills').forEach(nameFull));
function menuSheet() {
  const panel = sheet(app, link ? codeLine(link.code, 'p.at-table') : [], { label: t('menu'), name: link ? '.narrow.pairs' : '.narrow', buttons: [
    lacquer('play', t('play'), { data: { first: '' }, onclick: () => panel.close() }), link && room ? lacquer('invite', t('invite'), { onclick: () => { inviting = inviteSheet(app, { code: link.code, table: room.table, portrait: sitter, remove: (seat) => link?.send({ type: 'remove', seat }), back: menuSheet }); } }) : null, lacquer('faanTable', t('faanTable'), { onclick: () => faanSheet(menuSheet) }),
    lacquer('settings', t('settings'), { onclick: () => settingsSheet(menuSheet) }), menuPair(), lacquer('leave', t('leave'), { onclick: () => { panel.close(true); leave(); } })] });
}
$('menu').addEventListener('click', menuSheet);

// The choices on the calendar.
function pickHome(name) {
  if (name === 'resume') {
    const kept = tableKept();
    if (kept && !link) { sitDown(kept.code, { back: !kept.left, again: true }); return; }
    if (link && !link.lost) return; // on the way back already
    const saved = savedGame(); if (saved) { hangUp(); game = saved.game; crowd = saved.crowd ?? someone(); chosen = (saved.faces ?? []).map((face) => (known(face) ? face : null)); pile.set(saved.pile); playOn(); } else scene.clean();
  }
  else if (name === 'alone') rulesSheet();
  else if (name === 'faanTable') faanSheet(closeSheet);
  else if (name === 'settings') settingsSheet(closeSheet);
  else if (SERVER) who(name === 'join'); else messageSheet(app, t('why_offline'));
}
function drawHome() {
  scene.draw({ saved: Boolean(tableKept() || savedGame()), live: Boolean(table) });
  if (SERVER) Object.assign(new Image(), { fetchPriority: 'low', src: `mahjong/img/friends${english() ? '-en' : ''}.webp` }); // ready for the sheets behind 開枱 and 戥腳
  $('language').replaceChildren(h('button.language', languageSwitch(() => home.querySelector('.language').focus({ preventScroll: true }))), fullButton() ?? []);
}

function speak() {
  setLanguage(settings.language);
  document.documentElement.lang = settings.language === 'en' ? 'en' : 'zh-Hant-HK'; paintMood();
  $('hand').setAttribute('aria-label', t('hand')); $('menu').setAttribute('aria-label', t('menu')); $('menu').replaceChildren(piece('span', 'small', 'calendar'));
  if (home.hidden) { if (seen && !dealing) show({ ms: 0 }); if (answer) drawCalls(seen.actions); notice(); paper?.refresh(); } else drawHome();
}

// ---- start ----
letters('Chiron GoRound TC', everyLetter() + ASCII); lettersOf([settings.name]); latinFont('600 20px Caveat'); document.fonts.load('20px "Mahjong Hand"', everyLetter()).catch(() => {}); // ready before the first name tag
resize(); speak(); stir(); sound.setSound(settings.sound); music.setMusic(settings.music);
for (const [type, by] of [['pointerdown', true], ['keydown', false]]) addEventListener(type, () => document.documentElement.classList.toggle('by-hand', by), true);
const wakeSound = () => { if (settings.sound || settings.music) sound.wakeSound(); else sound.restSound(); };
// Nothing moves the page itself, on an iPhone least of all: only a long sheet scrolls, and a keyboard that pushed the page up puts it back.
addEventListener('touchmove', (e) => { const page = e.target.closest?.('.page, input'); if (e.cancelable && !(page && page.scrollHeight > page.clientHeight)) e.preventDefault(); }, { passive: false });
const settle = () => { if ((scrollX || scrollY) && !document.activeElement?.matches('input')) scrollTo(0, 0); };
for (const moved of ['focusout', 'scroll', 'resize']) addEventListener(moved, () => setTimeout(settle, 60));
for (const touch of ['pointerdown', 'click', 'keydown']) addEventListener(touch, wakeSound); // a finger counts only once it is lifted
document.addEventListener('visibilitychange', () => { stir(); if (document.visibilityState === 'visible') { wakeSound(); table?.wake(); keepAwake(); } else sound.restSound(); });
let lock = null; let locking = false; const mayStayOn = () => !play.hidden || Boolean(link);
async function keepAwake() {
  if (!mayStayOn() || locking || (lock && !lock.released)) return;
  locking = true; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not offered here */ } locking = false; if (!mayStayOn()) letSleep();
}
function letSleep() { lock?.release()?.catch(() => {}); lock = null; }
play.addEventListener('pointerdown', keepAwake);
try {
  table = createTable($('table'), { onFail: () => sheet(app, h('p.message', t('failed')), { label: t('failed'), name: '.narrow', stay: true, buttons: [lacquer('retry', t('retry'), { onclick: () => location.reload() })] }) });
  const resized = () => { if (sizeNow() !== sized) resize(); }; addEventListener('resize', resized); visualViewport?.addEventListener('resize', resized);
  resize(); paintMood(); drawHome(); stir(); $('homeNote').replaceChildren();
  if (SERVER) {
    const kept = tableKept(); const seat = kept && !kept.left ? kept.code : null; const asked = new URLSearchParams(location.search).get('table')?.match(CODE)?.[0]; // from a friend's link
    if (location.search) history.replaceState(null, '', location.pathname);
    if (seat && (!asked || asked === seat)) sitDown(seat, { back: true }); // the page was loaded again during a game
    else if (asked) who(true, asked);
  }
} catch (error) {
  console.error(error);
  resize(); stir();
  $('homeNote').replaceChildren(h('p', t('failed')), lacquer('retry', t('retry'), { onclick: () => location.reload() }));
}
