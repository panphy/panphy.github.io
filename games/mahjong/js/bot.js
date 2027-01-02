/* The computer player. It is given view(game, seat), so it knows only what a person in that seat would.
   choose(seen) returns one of seen.actions, at the level in seen.options.level. 'steady' plays its own hand well;
   it is nobody's choice, but stands in for people who have dropped out. 'normal' and 'easy' are the same player
   being careless (CARELESS), so that a beginner can keep up. 'hard' thinks one draw ahead, goes for hands that pay
   more and, while its own is far off, keeps back tiles that others are likely to win on.

   It follows several plans at once (any hand, one suit with or without honors, all pongs, 十三么), counts
   how many tiles each still needs, and weighs that against the faan the plan is likely to reach, so it
   does not end up with a hand too cheap to win. */
import { EAST, FLOWER, KINDS, RED, countKinds, isHonor, isTerminal, kindOf, flowerWind, rankOf, secureInt, suitOf } from './tiles.js';

// ---- how far a hand is from winning ----

// For one suit's nine counts (or the seven honors): the most two-tile parts that fit beside each number of
// sets, without and with a pair set aside. Remembered, because the same shapes come up again and again.
const shapes = new Map();
function shapeOf(counts, from, size) {
  const runs = size === 9;
  let key = runs ? 1 : 0; // the counts as a number in base 5
  for (let i = from; i < from + size; i++) key = key * 5 + counts[i];
  const known = shapes.get(key);
  if (known) return known;
  const c = counts.slice(from, from + size);
  const best = [[-1, -1, -1, -1, -1], [-1, -1, -1, -1, -1]];
  const been = new Set(); // different ways of taking tiles out often leave the same ones
  const walk = (i, sets, parts, pair) => {
    while (i < size && !c[i]) i++;
    let at = 0; for (let j = i; j < size; j++) at = at * 5 + c[j];
    at = ((at * 5 + sets) * 5 + parts) * 2 + pair; if (been.has(at)) return; been.add(at);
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
  const sets = [FLOWER, FLOWER + 4].filter((first) => [0, 1, 2, 3].every((i) => flowers.includes(first + i))).length;
  const visible = new Array(KINDS).fill(0);
  for (const p of seen.players) {
    for (const t of p.discards) visible[kindOf(t)]++;
    for (const m of p.melds) for (const t of m.tiles) visible[kindOf(t)]++;
  }
  return { wind, visible, flowerFaan: flowers.length ? own + sets : 1, min: seen.options.minFaan, round: seen.round, keen: null };
}

// How much a hand of so many faan pays, on a scale of doublings, also between whole faan.
const DOUBLES = [0, 1, 2, 3, 4, 4.58, 5, 5.58, 6, 6.58, 7];
function worthOf(faan) {
  const low = Math.floor(Math.min(9, faan));
  return DOUBLES[low] + (DOUBLES[low + 1] - DOUBLES[low]) * Math.min(1, faan - low);
}

// Lower is better. counts: tiles held; melds: [{ type, kind }].
function costOf(counts, melds, f, detail = true) {
  const n = melds.length;
  const worth = (k) => (k >= RED ? 1 : 0) + (k === EAST + f.wind ? 1 : 0) + (k === EAST + f.round ? 1 : 0);
  let sure = f.flowerFaan;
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
    plans.push({ cost: away * 100 + short * 150 - (f.keen ? f.keen.big * worthOf(Math.max(faan, f.min)) : Math.min(faan, 10) * 4), away, held, awayOf });
  };
  const standard = (c) => tilesAway(c, n);
  const chows = melds.every((m) => m.type === 'chow') ? 0.5 : 0;
  plan(standard(counts), sure + hoped + chows - 0.1, counts, standard);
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
  return best.cost - Math.min(useful, 40) * (f.keen ? 2.4 : 1.5);
}

export const LEVELS = ['easy', 'normal', 'hard'];
// slip: how far a discard may be from the best, in the units of costOf. missed: calls not noticed, in a hundred.
// unseen: tiles just drawn that go straight out without a thought, in a hundred, but never once the hand is waiting.
const CARELESS = { easy: { slip: 70, missed: 50, unseen: 25 }, normal: { slip: 0, missed: 40, unseen: 30 } };
// hard: how much danger weighs, by how many tiles its own hand still needs, and the danger it takes in its stride
const CARE = [0, 0, 60, 150];
const CALM = 1.5;
// hard: how much a doubling of the pay is worth, the next draw, and what a call must gain. A cheap hand may win at 一番, so speed counts for more.
const KEEN = { quick: { big: 28, ahead: 1.5, call: 25 }, big: { big: 50, ahead: 0.5, call: 45 } };

const infoOf = (melds) => melds.map((m) => ({ type: m.type, kind: Math.min(...m.tiles.map(kindOf)) }));

// ---- what others may be waiting for ----

const chance = [0, 0.35, 0.7, 0.95, 1]; // that a tile is still wanted, by how many of it are out of sight

/* What letting each kind go may cost, in the units of costOf. It reads only the open table: exposed sets, what each
   player has thrown, and how many tiles are left. */
function dangers(seen, counts, f) {
  const risk = new Array(KINDS).fill(0);
  const late = Math.min(1, (90 - seen.wallLeft) / 70);
  for (let turn = 1; turn < 4; turn++) {
    const seat = (seen.seat + turn) % 4;
    const p = seen.players[seat];
    const thrown = countKinds(p.discards.map(kindOf));
    const sets = infoOf(p.melds);
    const near = Math.min(1, [0.12, 0.2, 0.42, 0.75, 1][p.melds.length] + late * late * 0.45); // how likely this player needs one more tile
    // Holding to one suit shows in the sets, and in never throwing that suit.
    const suits = [...new Set(sets.filter((m) => !isHonor(m.kind)).map((m) => suitOf(m.kind)))];
    const ofSuit = [0, 1, 2].map((suit) => thrown.slice(suit * 9, suit * 9 + 9).reduce((a, b) => a + b, 0));
    const all = p.discards.length;
    const flush = [0, 1, 2].map((suit) => {
      if (suits.some((s) => s !== suit) || all < 5) return 0;
      const few = ofSuit[suit] === 0 ? 1 : ofSuit[suit] === 1 ? 0.4 : 0;
      return few * (suits.length ? Math.min(1, 0.35 + sets.length * 0.25) : 0.25);
    });
    const oneSuit = Math.max(...flush);
    const pongs = sets.length > 1 && sets.every((m) => m.type !== 'chow');
    let faan = 1 + oneSuit * 3 + (pongs ? 2 : 0);
    for (const m of sets) if (m.type !== 'chow' && (m.kind >= RED || m.kind === EAST + f.round || m.kind === EAST + (seat - seen.dealer + 4) % 4)) faan++;
    const worth = Math.min(4, 2 ** (Math.max(faan, f.min) - 3)) + 0.5;
    // Nobody won on the tiles thrown since this player last moved, so those are safe against this player.
    const passed = new Set();
    for (let s = seat; s !== seen.seat; s = (s + 1) % 4) if (seen.players[s].discards.length) passed.add(kindOf(seen.players[s].discards.at(-1)));
    for (let k = 0; k < KINDS; k++) {
      if (!counts[k] || passed.has(k)) continue;
      const hidden = Math.max(0, 4 - counts[k] - f.visible[k]);
      let wanted;
      if (isHonor(k)) wanted = [0.02, 0.35, 0.9, 1][Math.min(3, hidden)] * (k >= RED ? 1.1 : 0.8) * (oneSuit ? 1 + oneSuit * 0.4 : 1);
      else {
        // A run through this tile needs neighbors that are still out of sight.
        const left = (j) => (j >= 0 && j < 27 && suitOf(j) === suitOf(k) ? chance[Math.max(0, 4 - counts[j] - f.visible[j])] : 0);
        const runs = left(k - 2) * left(k - 1) + left(k - 1) * left(k + 1) + left(k + 1) * left(k + 2);
        wanted = (pongs ? 0.1 : 0.3) * runs + [0.02, 0.1, 0.35, 0.4][Math.min(3, hidden)];
        wanted *= 1 + flush[suitOf(k)] * 1.6 - (oneSuit && !flush[suitOf(k)] ? oneSuit * 0.85 : 0);
      }
      if (thrown[k]) wanted *= 0.45;
      risk[k] += near * near * worth * wanted;
    }
  }
  return risk;
}

function bestDiscard(counts, melds, f, allowed, extra) {
  let best = null;
  for (let k = 0; k < KINDS; k++) {
    if (!counts[k] || (allowed && !allowed.has(k))) continue;
    counts[k]--;
    // With nothing to choose between two tiles, let go of the one least use to anyone.
    const cost = costOf(counts, melds, f) + (isHonor(k) ? -0.3 - f.visible[k] * 0.2 : Math.min(rankOf(k), 10 - rankOf(k)) * 0.1) + (extra ? extra(k) : 0);
    counts[k]++;
    if (!best || cost < best.cost) best = { kind: k, cost };
  }
  return best;
}

// Looks one draw ahead: of the best few discards, the one whose hand improves most over all the tiles still unseen.
function thoughtful(counts, melds, f, allowed, extra) {
  const list = [];
  for (let k = 0; k < KINDS; k++) {
    if (!counts[k] || !allowed.has(k)) continue;
    counts[k]--;
    list.push({ kind: k, cost: costOf(counts, melds, f) + (extra ? extra(k) : 0) + (isHonor(k) ? -0.3 - f.visible[k] * 0.2 : Math.min(rankOf(k), 10 - rankOf(k)) * 0.1) });
    counts[k]++;
  }
  list.sort((a, b) => a.cost - b.cost);
  const near = list.filter((d, i) => i < 4 && d.cost < list[0].cost + 70);
  if (near.length === 1) return near[0];
  for (const d of near) {
    counts[d.kind]--;
    f.visible[d.kind]++;
    const now = costOf(counts, melds, f, false);
    let unseen = 0; let better = 0;
    for (let k = 0; k < KINDS; k++) {
      const left = 4 - counts[k] - f.visible[k];
      if (left <= 0) continue;
      unseen += left;
      counts[k]++;
      if (costOf(counts, melds, f, false) < now) {
        const next = [];
        for (let j = 0; j < KINDS; j++) if (counts[j]) { counts[j]--; next.push([costOf(counts, melds, f, false), j]); counts[j]++; }
        next.sort((x, y) => x[0] - y[0]);
        let best = next[0][0];
        for (const [cost, j] of next.slice(0, 3)) if (cost < next[0][0] + 20) { counts[j]--; best = Math.min(best, costOf(counts, melds, f)); counts[j]++; }
        better += left * Math.max(0, now - best);
      }
      counts[k]--;
    }
    d.cost = now - f.keen.ahead * better / unseen + (extra ? extra(d.kind) : 0) + (isHonor(d.kind) ? -0.3 : 0);
    f.visible[d.kind]--;
    counts[d.kind]++;
  }
  return near.sort((a, b) => a.cost - b.cost)[0];
}

// random(n) is a whole number below n.
export function choose(seen, random = secureInt, level = seen.options.level ?? 'normal') {
  const list = seen.actions;
  if (!list.length) return null;
  const win = list.find((a) => a.type === 'win' || a.type === 'flowerWin');
  if (win) return win;
  const me = seen.players[seen.seat];
  const careless = CARELESS[level];
  const f = facts(seen);
  if (level === 'hard') f.keen = f.min < 3 ? KEEN.quick : KEEN.big;
  const melds = infoOf(me.melds);
  const counts = countKinds(me.hand.map(kindOf));

  if (seen.phase === 'turn') {
    const discards = list.filter((a) => a.type === 'discard');
    const drawn = discards.find((a) => a.tile === seen.drawn);
    if (careless && drawn && !list.some((a) => a.type === 'kong') && tilesAway(counts, melds.length) > 0 && random(100) < careless.unseen) return drawn;
    let extra = careless?.slip ? () => random(careless.slip) : null;
    if (level === 'hard') {
      const care = CARE[Math.min(3, Math.max(0, tilesAway(counts, melds.length)))];
      const risk = care ? dangers(seen, counts, f) : null;
      if (care) extra = (k) => Math.max(0, risk[k] - CALM) * care;
    }
    const best = (f.keen ? thoughtful : bestDiscard)(counts, melds, f, new Set(discards.map((a) => kindOf(a.tile))), extra);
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
  if (careless && random(100) < careless.missed) return pass;
  let best = { action: pass, cost: costOf(counts, melds, f) - (f.keen?.call ?? 45) }; // a call must gain clearly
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
