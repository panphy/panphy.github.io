// Winning hands, faan (番) and what they are worth. The rules are listed in the README.
import { EAST, FLOWER, KINDS, RED, countKinds, flowerWind, isHonor, isTerminal, suitOf } from './tiles.js';

export const LIMIT = 10;
// What one player pays when the winner draws the tile, by faan (半辣上). A discarder pays twice this.
const POINTS = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128];
export const pointsFor = (faan) => POINTS[Math.min(faan, LIMIT)];

// Every way to split the counts into sets and one pair: [{ pair, sets: [{ type: 'chow' | 'pong', kind }] }].
export function splits(counts, setsNeeded) {
  const found = [];
  const c = counts.slice();
  const sets = [];
  const walk = (from, pair) => {
    let k = from;
    while (k < KINDS && !c[k]) k++;
    if (k === KINDS) {
      if (pair >= 0 && sets.length === setsNeeded) found.push({ pair, sets: sets.slice() });
      return;
    }
    if (c[k] >= 3 && sets.length < setsNeeded) {
      c[k] -= 3; sets.push({ type: 'pong', kind: k });
      walk(k, pair);
      sets.pop(); c[k] += 3;
    }
    if (c[k] >= 2 && pair < 0) {
      c[k] -= 2;
      walk(k, k);
      c[k] += 2;
    }
    if (k < EAST && k % 9 < 7 && c[k + 1] && c[k + 2] && sets.length < setsNeeded) {
      c[k]--; c[k + 1]--; c[k + 2]--; sets.push({ type: 'chow', kind: k });
      walk(k, pair);
      sets.pop(); c[k]++; c[k + 1]++; c[k + 2]++;
    }
  };
  walk(0, -1);
  return found;
}

const isOrphan = (kind) => isHonor(kind) || isTerminal(kind);
export function isThirteenOrphans(counts) {
  let pairs = 0;
  for (let k = 0; k < KINDS; k++) {
    if (!isOrphan(k)) { if (counts[k]) return false; continue; }
    if (!counts[k] || counts[k] > 2) return false;
    if (counts[k] === 2) pairs++;
  }
  return pairs === 1;
}

export const isWinningShape = (counts, meldCount) =>
  (meldCount === 0 && isThirteenOrphans(counts)) || splits(counts, 4 - meldCount).length > 0;

// The kinds that would complete a hand one tile short, whatever its faan.
export function waits(kinds, meldCount) {
  const counts = countKinds(kinds);
  const found = [];
  for (let k = 0; k < KINDS; k++) {
    if (counts[k] === 4) continue;
    counts[k]++;
    if (isWinningShape(counts, meldCount)) found.push(k);
    counts[k]--;
  }
  return found;
}

const NINE_GATES = [3, 1, 1, 1, 1, 1, 1, 1, 3];
function isNineGates(counts, win) {
  const suit = suitOf(counts.findIndex((n) => n > 0));
  if (suit === 3) return false;
  const own = counts.slice(suit * 9, suit * 9 + 9);
  if (own.reduce((a, b) => a + b, 0) !== 14 || own.some((n, i) => n < NINE_GATES[i])) return false;
  // On a discard, the hand must have been waiting for all nine.
  return win.self || own.every((n, i) => n - (win.kind === suit * 9 + i ? 1 : 0) === NINE_GATES[i]);
}

function flowerFaan(flowers, seatWind) {
  if (!flowers.length) return [['noFlowers', 1]];
  const items = [];
  const own = flowers.filter((f) => flowerWind(f) === seatWind).length;
  if (own) items.push(['ownFlower', own]);
  for (const first of [FLOWER, FLOWER + 4]) {
    if ([0, 1, 2, 3].every((i) => flowers.includes(first + i))) items.push(['flowerSet', 1]);
  }
  return items;
}

const limitHand = (...keys) => ({ faan: LIMIT, items: keys.map((key) => [key, LIMIT]), limit: true });

/* The faan of a finished hand, or null when its tiles do not win.
     hand: kinds held, with the winning tile. melds: [{ type: 'chow' | 'pong' | 'kong', kind }],
     a chow's kind being its lowest tile. flowers: flower kinds. seatWind, roundWind: 0 東 … 3 北.
     win: { kind, self, robbed, lastTile, kongs, first }. kongs counts the kongs just made in a row before
     this draw; first is 'heaven' or 'earth' for a win on the opening tiles.
   Returns { faan, items: [[key, faan]], limit }. Of several readings, the best counts. */
export function scoreHand({ hand, melds = [], flowers = [], seatWind, roundWind, win }) {
  const counts = countKinds(hand);
  const orphans = melds.length === 0 && isThirteenOrphans(counts);
  const readings = splits(counts, 4 - melds.length);
  if (!orphans && !readings.length) return null;

  const limits = [];
  if (win.first) limits.push(win.first);
  if (orphans) limits.push('thirteenOrphans');
  if (!melds.length && !orphans && isNineGates(counts, win)) limits.push('nineGates');
  const all = [...hand, ...melds.flatMap((m) => (m.type === 'chow' ? [m.kind, m.kind + 1, m.kind + 2] : [m.kind]))];
  const suits = new Set(all.filter((k) => !isHonor(k)).map(suitOf));
  const honors = all.some(isHonor);
  if (!orphans && !suits.size) limits.push('allHonors');
  if (!orphans && all.every(isTerminal)) limits.push('allTerminals');
  if (melds.length === 4 && melds.every((m) => m.type === 'kong')) limits.push('fourKongs');
  if (win.self && win.kongs >= 2) limits.push('doubleKongDraw');

  let best = null;
  for (const { pair, sets } of readings) {
    const every = [...sets, ...melds];
    const pongs = every.filter((s) => s.type !== 'chow').map((s) => s.kind);
    const winds = pongs.filter((k) => k >= EAST && k < RED);
    const dragons = pongs.filter((k) => k >= RED);
    const own = limits.slice();
    if (winds.length === 4) own.push('bigWinds');
    if (winds.length === 3 && pair >= EAST && pair < RED) own.push('smallWinds');
    if (!melds.length && pongs.length === 4 && (win.self || pair === win.kind)) own.push('hiddenPongs');
    const items = [];
    const add = (key, faan) => items.push([key, faan]);
    if (suits.size === 1) { if (honors) add('halfFlush', 3); else add('fullFlush', 7); }
    if (pongs.length === 4) {
      add('allPongs', 3);
      if (all.every(isOrphan)) add('mixedTerminals', 1);
    }
    if (pongs.length === 0) add('allChows', 1);
    if (dragons.length === 3) add('bigDragons', 8);
    else if (dragons.length === 2 && pair >= RED) add('smallDragons', 5);
    else for (const k of dragons) add(['red', 'green', 'white'][k - RED], 1);
    if (winds.includes(EAST + seatWind)) add('seatWind', 1);
    if (winds.includes(EAST + roundWind)) add('roundWind', 1);
    if (win.self) {
      if (win.kongs) add('kongDraw', 2);
      else add('selfDraw', 1);
      if (win.lastTile) add('lastTile', 1);
    }
    if (win.robbed) add('robKong', 1);
    items.push(...flowerFaan(flowers, seatWind));
    const faan = items.reduce((sum, [, n]) => sum + n, 0);
    const reading = own.length ? limitHand(...own) : { faan: Math.min(faan, LIMIT), items, limit: faan >= LIMIT };
    if (!best || reading.faan > best.faan || (reading.faan === best.faan && own.length && !best.fixed)) {
      best = { ...reading, fixed: own.length > 0 };
    }
  }
  if (!best) return limitHand(...limits);
  delete best.fixed;
  return best;
}

// 花糊: seven flowers, or all eight. Always paid as a self-draw, without a faan for it. The last flower may add 海底撈月 or
// 槓上開花, which is one faan here, or be the 槓上槓 limit.
export function scoreFlowers(count, { lastTile = false, kongs = 0 } = {}) {
  if (count >= 8) return limitHand('eightFlowers');
  const items = [['sevenFlowers', 3]];
  if (kongs >= 2) return { faan: LIMIT, items: [...items, ['doubleKongDraw', LIMIT]], limit: true };
  if (kongs) items.push(['kongDraw', 1]);
  if (lastTile) items.push(['lastTile', 1]);
  return { faan: items.reduce((sum, [, n]) => sum + n, 0), items, limit: false };
}
