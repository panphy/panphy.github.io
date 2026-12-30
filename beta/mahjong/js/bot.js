/* The computer player. It is given view(game, seat), so it knows only what a person in that seat would.
   choose(seen) returns one of seen.actions.

   It follows several plans at once (any hand, one suit with or without honors, all pongs, 十三么), counts
   how many tiles each still needs, and weighs that against the faan the plan is likely to reach, so it
   does not end up with a hand too cheap to win. */
import { EAST, KINDS, RED, countKinds, isHonor, isTerminal, kindOf, flowerWind, rankOf, suitOf } from './tiles.js';

// ---- how far a hand is from winning ----

// For one suit's nine counts (or the seven honors): the most two-tile parts that fit beside each number of
// sets, without and with a pair set aside. Remembered, because the same shapes come up again and again.
const shapes = new Map();
function shapeOf(counts, from, size) {
  const c = counts.slice(from, from + size);
  const runs = size === 9;
  const key = (runs ? 's' : 'h') + c.join('');
  const known = shapes.get(key);
  if (known) return known;
  const best = [[-1, -1, -1, -1, -1], [-1, -1, -1, -1, -1]];
  const walk = (i, sets, parts, pair) => {
    while (i < size && !c[i]) i++;
    if (i === size) { if (parts > best[pair][sets]) best[pair][sets] = parts; return; }
    const take = (list, ds, dp, dPair) => { for (const j of list) c[j]--; walk(i, sets + ds, parts + dp, pair + dPair); for (const j of list) c[j]++; };
    if (c[i] >= 3 && sets < 4) take([i, i, i], 1, 0, 0);
    if (c[i] >= 2) { if (!pair) take([i, i], 0, 0, 1); if (parts < 4) take([i, i], 0, 1, 0); }
    if (runs && i < 7 && c[i + 1] && c[i + 2] && sets < 4) take([i, i + 1, i + 2], 1, 0, 0);
    if (runs && parts < 4) {
      if (i < 8 && c[i + 1]) take([i, i + 1], 0, 1, 0);
      if (i < 7 && c[i + 2]) take([i, i + 2], 0, 1, 0);
    }
    take([i], 0, 0, 0);
  };
  walk(0, 0, 0, 0);
  if (shapes.size > 60000) shapes.clear();
  shapes.set(key, best);
  return best;
}

// Tiles still needed to be one short of winning: −1 has won, 0 is waiting (叫糊).
export function tilesAway(counts, meldCount) {
  const need = 4 - meldCount;
  let state = [[0, -1, -1, -1, -1], [-1, -1, -1, -1, -1]];
  for (const [from, size] of [[0, 9], [9, 9], [18, 9], [27, 7]]) {
    const shape = shapeOf(counts, from, size);
    const next = [[-1, -1, -1, -1, -1], [-1, -1, -1, -1, -1]];
    for (let p = 0; p < 2; p++) for (let s = 0; s <= need; s++) {
      if (state[p][s] < 0) continue;
      for (let q = 0; p + q < 2; q++) for (let t = 0; s + t <= need; t++) {
        if (shape[q][t] < 0) continue;
        const parts = state[p][s] + shape[q][t];
        if (parts > next[p + q][s + t]) next[p + q][s + t] = parts;
      }
    }
    state = next;
  }
  let best = 99;
  for (let p = 0; p < 2; p++) for (let s = 0; s <= need; s++) {
    if (state[p][s] >= 0) best = Math.min(best, 2 * (need - s) - Math.min(state[p][s], need - s) - p);
  }
  return best;
}

function pongsAway(counts, meldCount) {
  const need = 4 - meldCount;
  const sets = Math.min(need, counts.filter((n) => n >= 3).length);
  const pairs = counts.filter((n) => n === 2).length;
  const left = need - sets;
  return 2 * left - Math.min(pairs, left) - (pairs > left ? 1 : 0);
}

function orphansAway(counts) {
  const have = counts.filter((n, k) => n && (isHonor(k) || isTerminal(k)));
  return 13 - have.length - (have.some((n) => n >= 2) ? 1 : 0);
}

// ---- plans ----

const onlySuit = (counts, suit, honors) => counts.map((n, k) => (suitOf(k) === suit || (honors && isHonor(k)) ? n : 0));

function facts(seen) {
  const me = seen.players[seen.seat];
  const wind = (seen.seat - seen.dealer + 4) % 4;
  const flowers = me.flowers.map(kindOf);
  const own = flowers.filter((f) => flowerWind(f) === wind).length;
  const visible = new Array(KINDS).fill(0);
  for (const p of seen.players) {
    for (const t of p.discards) visible[kindOf(t)]++;
    for (const m of p.melds) for (const t of m.tiles) if (t !== null) visible[kindOf(t)]++;
  }
  return { wind, visible, flowerFaan: flowers.length ? own : 1, min: seen.options.minFaan, round: seen.round };
}

// Lower is better. counts: tiles held; melds: [{ type, kind }].
function costOf(counts, melds, f, detail = true) {
  const n = melds.length;
  const worth = (k) => (k >= RED ? 1 : 0) + (k === EAST + f.wind ? 1 : 0) + (k === EAST + f.round ? 1 : 0);
  let sure = f.flowerFaan + (n ? 0 : 1);
  let hoped = 0;
  for (const m of melds) if (m.type !== 'chow') sure += worth(m.kind);
  for (let k = EAST; k < KINDS; k++) {
    if (counts[k] >= 3) sure += worth(k);
    else if (counts[k] === 2 && f.visible[k] < 2) hoped += worth(k) * 0.6;
  }
  const meldKinds = melds.map((m) => m.kind);
  const plans = [];
  const plan = (away, faan, held, awayOf) => {
    const short = Math.max(0, f.min - faan);
    plans.push({ cost: away * 100 + short * 95 - Math.min(faan, 10) * 4, away, held, awayOf });
  };
  const standard = (c) => tilesAway(c, n);
  const chows = melds.every((m) => m.type === 'chow') ? 0.5 : 0;
  plan(standard(counts), sure + hoped + chows + 0.35, counts, standard);
  for (let suit = 0; suit < 3; suit++) {
    if (meldKinds.some((k) => !isHonor(k) && suitOf(k) !== suit)) continue;
    const half = onlySuit(counts, suit, true);
    plan(standard(half), sure + hoped + 3, half, standard);
    if (meldKinds.every((k) => !isHonor(k))) { const full = onlySuit(counts, suit, false); plan(standard(full), sure + 7, full, standard); }
  }
  if (melds.every((m) => m.type !== 'chow')) {
    const pongs = (c) => pongsAway(c, n);
    plan(pongs(counts), sure + hoped + 3, counts, pongs);
  }
  if (!n) plan(orphansAway(counts), 10, counts, orphansAway);
  plans.sort((a, b) => a.cost - b.cost);
  const best = plans[0];
  if (!detail || best.away < 0) return best.cost;
  // Among equals, prefer the hand that more of the unseen tiles would help.
  let useful = 0;
  for (let k = 0; k < KINDS; k++) {
    const left = 4 - counts[k] - f.visible[k];
    if (left <= 0 || (best.held !== counts && !best.held[k] && !isHonor(k) && !best.held.some((x, j) => x && suitOf(j) === suitOf(k)))) continue;
    best.held[k]++;
    if (best.awayOf(best.held) < best.away) useful += left;
    best.held[k]--;
  }
  return best.cost - Math.min(useful, 40) * 1.5;
}

const infoOf = (melds) => melds.map((m) => ({ type: m.type, kind: Math.min(...m.tiles.map(kindOf)) }));

function bestDiscard(counts, melds, f, allowed) {
  let best = null;
  for (let k = 0; k < KINDS; k++) {
    if (!counts[k] || (allowed && !allowed.has(k))) continue;
    counts[k]--;
    // With nothing to choose between two tiles, let go of the one least use to anyone.
    const cost = costOf(counts, melds, f) + (isHonor(k) ? -0.3 - f.visible[k] * 0.2 : Math.min(rankOf(k), 10 - rankOf(k)) * 0.1);
    counts[k]++;
    if (!best || cost < best.cost) best = { kind: k, cost };
  }
  return best;
}

export function choose(seen) {
  const list = seen.actions;
  if (!list.length) return null;
  const win = list.find((a) => a.type === 'win' || a.type === 'flowerWin');
  if (win) return win;
  const me = seen.players[seen.seat];
  const f = facts(seen);
  const melds = infoOf(me.melds);
  const counts = countKinds(me.hand.map(kindOf));

  if (seen.phase === 'turn') {
    const discards = list.filter((a) => a.type === 'discard');
    const best = bestDiscard(counts, melds, f, new Set(discards.map((a) => kindOf(a.tile))));
    for (const kong of list.filter((a) => a.type === 'kong')) {
      const n = counts[kong.kind];
      counts[kong.kind] = 0;
      const next = n === 4 ? [...melds, { type: 'kong', kind: kong.kind }] : melds;
      const cost = costOf(counts, next, f);
      counts[kong.kind] = n;
      if (cost <= best.cost + 25) return kong;
    }
    return discards.find((a) => kindOf(a.tile) === best.kind);
  }

  const pass = list.find((a) => a.type === 'pass');
  if (seen.phase !== 'claim') return pass;
  const kind = kindOf(seen.last.tile);
  let best = { action: pass, cost: costOf(counts, melds, f) - 45 }; // a call must gain clearly
  for (const action of list) {
    if (action.type === 'pass') continue;
    const used = action.type === 'chow' ? action.tiles.map(kindOf) : new Array(action.type === 'kong' ? 3 : 2).fill(kind);
    for (const k of used) counts[k]--;
    const next = [...melds, { type: action.type, kind: Math.min(kind, ...used) }];
    const cost = action.type === 'kong' ? costOf(counts, next, f) - 10 : bestDiscard(counts, next, f).cost;
    for (const k of used) counts[k]++;
    if (cost < best.cost) best = { action, cost };
  }
  return best.action;
}
