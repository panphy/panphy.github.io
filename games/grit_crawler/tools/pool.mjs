/*
 * Deals the trails for src/pool.js: node tools/pool.mjs 36 > src/pool.js
 *
 * Each trail has twelve obstacles: three high ones spread along it, at most four low ones, one creek near the start, and
 * something moving in at least five. Every obstacle is dealt about equally often. Drive the new trails with drive.mjs
 * afterward, and soften or drop the ones it cannot finish: a card is [seed, { place: difficulty }, order].
 */
import { KINDS, COUNT, MOVES, GULLY } from '../src/trail.js';
import { rating } from './drive.mjs';

const many = +process.argv[2] || 36, SNOWY = 9; // the last three places are in the snow
let seed = +process.argv[3] || 4242;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = list => list[random() * list.length | 0];
const kinds = Object.keys(KINDS), used = Object.fromEntries(kinds.map(k => [k, 0]));
const rate = (k, i) => rating({ k9: k, b: i >= SNOWY ? 2 : 0 }), creek = k => KINDS[k].creek;

function deal() {
  const high = [1 + (random() * 3 | 0), 5 + (random() * 3 | 0), 9 + (random() * 3 | 0)], order = [];
  if (high[1] - high[0] < 2 || high[2] - high[1] < 2) return null;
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
  return n(k => MOVES.has(k)) >= 5 && n(k => GULLY.has(k)) <= 3 && order.filter((k, i) => rate(k, i) === 'low').length <= 4 ? order : null;
}

const cards = [];
while (cards.length < many) { let order; while (!order) order = deal(); order.forEach(k => used[k]++); cards.push([101 + cards.length, {}, order]); }
console.log(`// The trails a run can deal: a seed, how hard an obstacle is where that was changed (0 to 1), and the running order.
// Each has three high obstacles, at most four low ones, and never starts with a high one: tools/drive.mjs --mix checks.
export default [\n${cards.map(c => '  ' + JSON.stringify(c)).join(',\n')},\n];`);
console.error(Object.entries(used).sort((a, b) => b[1] - a[1]).map(e => e.join(' ')).join(', '));
