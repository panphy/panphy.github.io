/*
 * Deals the trails for src/pool.js: node tools/pool.mjs 36 > src/pool.js
 *
 * Each trail has twelve obstacles: four high ones spread along it, at most four low ones, one creek near the start, and
 * something moving in at least four. It crosses four of the six lands. Every obstacle and land is dealt about equally often. Drive the new trails with drive.mjs
 * afterward, and soften or drop the ones it cannot finish: a card is
 * [seed, { place: difficulty }, order, lands].
 */
import { KINDS, COUNT, MOVES, GULLY } from '../src/trail.js';
import { rating } from './drive.mjs';

const many = +process.argv[2] || 36, FIRST = +process.argv[4] || 201;
const WOOD = 0, CANYON = 1, SNOW = 2, LAVA = 3, BEACH = 4, GARDEN = 5;
/** what each land may lie next to, and which ones a trail may start in and have its creek in */
const NEXT = { [WOOD]: [CANYON, SNOW, LAVA, BEACH, GARDEN], [CANYON]: [WOOD, SNOW, LAVA, BEACH, GARDEN], [SNOW]: [WOOD, CANYON, LAVA], [LAVA]: [WOOD, CANYON, SNOW, BEACH], [BEACH]: [WOOD, CANYON, LAVA, GARDEN], [GARDEN]: [WOOD, CANYON, BEACH] }, MILD = [WOOD, CANYON, BEACH, GARDEN];
let seed = +process.argv[3] || 4242;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = list => list[random() * list.length | 0];
const kinds = Object.keys(KINDS), used = Object.fromEntries(kinds.map(k => [k, 0]));
const went = [0, 0, 0, 0, 0, 0], began = [0, 0, 0, 0, 0, 0];
let lands; const rate = (k, i) => rating({ k9: k, b: lands[i / 3 | 0] }), creek = k => KINDS[k].creek;

/** four lands in a row, favoring the ones seen least */
function route() {
  const rare = (list, n) => { const odds = list.map(b => 3 ** -(n[b] - Math.min(...list.map(q => n[q])))); let at = random() * odds.reduce((a, b) => a + b); return list[Math.max(0, odds.findIndex(o => (at -= o) < 0))]; };
  const way = [rare(MILD, began)]; while (way.length < 4) { const free = NEXT[way.at(-1)].filter(b => !way.includes(b) && (way.length > 1 || MILD.includes(b))); if (!free.length) return route(); way.push(rare(free, went)); }
  return way;
}

function deal() {
  const high = [1, 4, 7, 10].map(i => i + (random() * 3 | 0) - (i === 10 ? 1 : 0)), order = [];
  if (high.some((v, i) => i && v - high[i - 1] < 2)) return null;
  // the creek goes in first: crossed on its stones as a high one, or by raft
  const ford = used.ford <= used.raft, places = [1, 2, 3, 4, 5].filter(i => high.includes(i) === ford), wet = pick(places);
  for (let i = 0; i < COUNT; i++) {
    if (i === wet) { order.push(ford ? 'ford' : 'raft'); continue; }
    const free = kinds.filter(k => !order.includes(k) && (rate(k, i) === 'high') === high.includes(i) && !(GULLY.has(k) && GULLY.has(order[i - 1])) && !creek(k) && !(GULLY.has(k) && i + 1 === wet));
    if (!free.length) return null;
    const least = Math.min(...free.map(k => used[k])), odds = free.map(k => 1.5 ** (least - used[k])); // favor what has been dealt least
    let at = random() * odds.reduce((a, b) => a + b); order.push(free[Math.max(0, odds.findIndex(o => (at -= o) < 0))]);
  }
  const n = f => order.filter(f).length;
  return n(k => MOVES.has(k)) >= 4 && n(k => GULLY.has(k)) <= 3 && order.filter((k, i) => rate(k, i) === 'low').length <= 4 ? order : null;
}

const cards = [];
while (cards.length < many) { let order; lands = route(); for (let t = 0; !order; t++) { if (t > 300) { lands = route(); t = 0; } order = deal(); } order.forEach(k => used[k]++); lands.forEach(b => went[b]++); began[lands[0]]++; cards.push([FIRST + cards.length, {}, order, lands]); }
console.log(`// The trails a run can deal: a seed, how hard an obstacle is where that was changed (0 to 1), and the running order,
// and the lands it crosses (0 wood, 1 canyon, 2 snow, 3 lava, 4 beach, 5 garden). Each has four high obstacles, at most four low ones, and never starts with a high one: tools/drive.mjs --mix checks.
export default [\n${cards.map(c => '  ' + JSON.stringify(c)).join(',\n')},\n];`);
console.error('lands', went.join(' '), 'first', began.join(' '));
console.error(Object.entries(used).sort((a, b) => b[1] - a[1]).map(e => e.join(' ')).join(', '));
