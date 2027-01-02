var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
import { DurableObject } from "cloudflare:workers";

// ../js/tiles.js
var EAST = 27;
var RED = 31;
var FLOWER = 34;
var KINDS = 34;
var kindOf = /* @__PURE__ */ __name((tile) => tile < 136 ? tile >> 2 : FLOWER + tile - 136, "kindOf");
var isFlower = /* @__PURE__ */ __name((tile) => tile >= 136, "isFlower");
var isHonor = /* @__PURE__ */ __name((kind) => kind >= EAST, "isHonor");
var suitOf = /* @__PURE__ */ __name((kind) => kind >= EAST ? 3 : Math.floor(kind / 9), "suitOf");
var rankOf = /* @__PURE__ */ __name((kind) => kind >= EAST ? 0 : kind % 9 + 1, "rankOf");
var isTerminal = /* @__PURE__ */ __name((kind) => kind < EAST && (kind % 9 === 0 || kind % 9 === 8), "isTerminal");
var flowerWind = /* @__PURE__ */ __name((kind) => (kind - FLOWER) % 4, "flowerWind");
var NAMES = [
  ...["\u842C", "\u7B52", "\u7D22"].flatMap((suit) => [..."\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D"].map((n) => n + suit)),
  ..."\u6771\u5357\u897F\u5317\u4E2D\u767C\u767D\u6625\u590F\u79CB\u51AC\u6885\u862D\u83CA\u7AF9"
];
function countKinds(kinds) {
  const counts = new Array(KINDS).fill(0);
  for (const kind of kinds) counts[kind]++;
  return counts;
}
__name(countKinds, "countKinds");
function secureInt(n) {
  const limit = Math.floor(4294967296 / n) * n;
  const box = new Uint32Array(1);
  do
    crypto.getRandomValues(box);
  while (box[0] >= limit);
  return box[0] % n;
}
__name(secureInt, "secureInt");
function shuffledWall(randomInt = secureInt) {
  const wall = Array.from({ length: 144 }, (_, i) => i);
  for (let i = wall.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [wall[i], wall[j]] = [wall[j], wall[i]];
  }
  return wall;
}
__name(shuffledWall, "shuffledWall");

// ../js/open.js
var rollDice = /* @__PURE__ */ __name((randomInt = secureInt) => [0, 0, 0].map(() => randomInt(6) + 1), "rollDice");
var totalOf = /* @__PURE__ */ __name((dice) => dice.reduce((sum, n) => sum + n, 0), "totalOf");
var countedTo = /* @__PURE__ */ __name((seat, dice) => (seat + totalOf(dice) - 1) % 4, "countedTo");
var TURNS = [
  ...Array.from({ length: 12 }, (_, i) => ({ k: i % 4, tiles: [0, 1, 2, 3].map((n) => i * 4 + n) })),
  { k: 0, tiles: [48, 52] },
  { k: 1, tiles: [49] },
  { k: 2, tiles: [50] },
  { k: 3, tiles: [51] }
];
var PACE = { mark: 1700, wash: 8e3, build: 1750, dice: 2300, look: 900, wall: 210, pair: 115, stop: 500, first: 880, four: 620, last: 520, sort: 550 };
var firstTime = /* @__PURE__ */ __name((dice) => PACE.dice + PACE.look + totalOf(dice) * PACE.wall + PACE.mark, "firstTime");
var turnTime = /* @__PURE__ */ __name((i) => i < 4 ? PACE.first : i < 12 ? PACE.four : PACE.last, "turnTime");
var openingTime = /* @__PURE__ */ __name((dice) => PACE.wash + PACE.build + PACE.dice + PACE.look + totalOf(dice) * (PACE.wall + PACE.pair) + PACE.stop + TURNS.reduce((sum, _, i) => sum + turnTime(i), 0) + PACE.sort + 1200, "openingTime");

// ../js/score.js
var LIMIT = 10;
var POINTS = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128];
var pointsFor = /* @__PURE__ */ __name((faan) => POINTS[Math.min(faan, LIMIT)], "pointsFor");
function splits(counts, setsNeeded) {
  const found = [];
  const c = counts.slice();
  const sets = [];
  const walk = /* @__PURE__ */ __name((from, pair) => {
    let k = from;
    while (k < KINDS && !c[k]) k++;
    if (k === KINDS) {
      if (pair >= 0 && sets.length === setsNeeded) found.push({ pair, sets: sets.slice() });
      return;
    }
    if (c[k] >= 3 && sets.length < setsNeeded) {
      c[k] -= 3;
      sets.push({ type: "pong", kind: k });
      walk(k, pair);
      sets.pop();
      c[k] += 3;
    }
    if (c[k] >= 2 && pair < 0) {
      c[k] -= 2;
      walk(k, k);
      c[k] += 2;
    }
    if (k < EAST && k % 9 < 7 && c[k + 1] && c[k + 2] && sets.length < setsNeeded) {
      c[k]--;
      c[k + 1]--;
      c[k + 2]--;
      sets.push({ type: "chow", kind: k });
      walk(k, pair);
      sets.pop();
      c[k]++;
      c[k + 1]++;
      c[k + 2]++;
    }
  }, "walk");
  walk(0, -1);
  return found;
}
__name(splits, "splits");
var isOrphan = /* @__PURE__ */ __name((kind) => isHonor(kind) || isTerminal(kind), "isOrphan");
function isThirteenOrphans(counts) {
  let pairs = 0;
  for (let k = 0; k < KINDS; k++) {
    if (!isOrphan(k)) {
      if (counts[k]) return false;
      continue;
    }
    if (!counts[k] || counts[k] > 2) return false;
    if (counts[k] === 2) pairs++;
  }
  return pairs === 1;
}
__name(isThirteenOrphans, "isThirteenOrphans");
var isWinningShape = /* @__PURE__ */ __name((counts, meldCount) => meldCount === 0 && isThirteenOrphans(counts) || splits(counts, 4 - meldCount).length > 0, "isWinningShape");
var NINE_GATES = [3, 1, 1, 1, 1, 1, 1, 1, 3];
function isNineGates(counts, win) {
  const suit = suitOf(counts.findIndex((n) => n > 0));
  if (suit === 3) return false;
  const own = counts.slice(suit * 9, suit * 9 + 9);
  if (own.reduce((a, b) => a + b, 0) !== 14 || own.some((n, i) => n < NINE_GATES[i])) return false;
  return win.self || own.every((n, i) => n - (win.kind === suit * 9 + i ? 1 : 0) === NINE_GATES[i]);
}
__name(isNineGates, "isNineGates");
function flowerFaan(flowers, seatWind2) {
  if (!flowers.length) return [["noFlowers", 1]];
  const items = [];
  const own = flowers.filter((f) => flowerWind(f) === seatWind2).length;
  if (own) items.push(["ownFlower", own]);
  for (const first of [FLOWER, FLOWER + 4]) {
    if ([0, 1, 2, 3].every((i) => flowers.includes(first + i))) items.push(["flowerSet", 2]);
  }
  return items;
}
__name(flowerFaan, "flowerFaan");
var limitHand = /* @__PURE__ */ __name((...keys) => ({ faan: LIMIT, items: keys.map((key) => [key, LIMIT]), limit: true }), "limitHand");
function scoreHand({ hand, melds = [], flowers = [], seatWind: seatWind2, roundWind, win }) {
  const counts = countKinds(hand);
  const orphans = melds.length === 0 && isThirteenOrphans(counts);
  const readings = splits(counts, 4 - melds.length);
  if (!orphans && !readings.length) return null;
  const limits = [];
  if (win.first) limits.push(win.first);
  if (orphans) limits.push("thirteenOrphans");
  if (!melds.length && !orphans && isNineGates(counts, win)) limits.push("nineGates");
  const all = [...hand, ...melds.flatMap((m) => m.type === "chow" ? [m.kind, m.kind + 1, m.kind + 2] : [m.kind])];
  const suits = new Set(all.filter((k) => !isHonor(k)).map(suitOf));
  const honors = all.some(isHonor);
  if (!orphans && !suits.size) limits.push("allHonors");
  if (!orphans && all.every(isTerminal)) limits.push("allTerminals");
  if (melds.length === 4 && melds.every((m) => m.type === "kong")) limits.push("fourKongs");
  let best = null;
  for (const { pair, sets } of readings) {
    const every = [...sets, ...melds];
    const pongs = every.filter((s) => s.type !== "chow").map((s) => s.kind);
    const winds = pongs.filter((k) => k >= EAST && k < RED);
    const dragons = pongs.filter((k) => k >= RED);
    const own = limits.slice();
    if (winds.length === 4) own.push("bigWinds");
    if (melds.every((m) => m.concealed) && pongs.length === 4 && (win.self || pair === win.kind)) own.push("hiddenPongs");
    const items = [];
    const add = /* @__PURE__ */ __name((key, faan2) => items.push([key, faan2]), "add");
    const smallWinds = winds.length === 3 && pair >= EAST && pair < RED;
    if (smallWinds) add("smallWinds", 6);
    if (suits.size === 1) {
      if (!honors) add("fullFlush", 7);
      else if (!smallWinds) add("halfFlush", 3);
    }
    if (pongs.length === 4) {
      add("allPongs", 3);
      if (all.every(isOrphan)) add("mixedTerminals", 1);
    }
    if (pongs.length === 0) add("allChows", 1);
    if (dragons.length === 3) add("bigDragons", 8);
    else if (dragons.length === 2 && pair >= RED) add("smallDragons", 5);
    else for (const k of dragons) add(["red", "green", "white"][k - RED], 1);
    if (winds.includes(EAST + seatWind2)) add("seatWind", 1);
    if (winds.includes(EAST + roundWind)) add("roundWind", 1);
    if (!melds.length) add("concealed", 1);
    if (win.self) {
      if (win.kongs >= 2) add("doubleKongDraw", 8);
      else if (win.kongs === 1) add("kongDraw", 2);
      else add("selfDraw", 1);
      if (win.lastTile) add("lastTile", 1);
    }
    if (win.robbed) add("robKong", 1);
    items.push(...flowerFaan(flowers, seatWind2));
    const faan = items.reduce((sum, [, n]) => sum + n, 0);
    const reading = own.length ? limitHand(...own) : { faan: Math.min(faan, LIMIT), items, limit: faan >= LIMIT };
    if (!best || reading.faan > best.faan || reading.faan === best.faan && own.length && !best.fixed) {
      best = { ...reading, fixed: own.length > 0 };
    }
  }
  if (!best) return limitHand(...limits);
  delete best.fixed;
  return best;
}
__name(scoreHand, "scoreHand");
var scoreFlowers = /* @__PURE__ */ __name((count) => count >= 8 ? limitHand("eightFlowers") : { faan: 3, items: [["sevenFlowers", 3]], limit: false }, "scoreFlowers");

// ../js/game.js
var DEFAULTS = {
  rounds: 4,
  // 1 to 4: how many winds are played
  minFaan: 3,
  // 起糊
  payment: "full",
  // 'full' 全銃: the discarder pays all. 'half' 半銃: half, the other two a quarter each
  multipleWins: false,
  // 雙響, 三響. Otherwise the winner next in turn takes it (截糊)
  dealerStaysOnDraw: false,
  // after 流局
  liability: true,
  // 包自摸: twelve tiles and three dragons
  flowerWins: true,
  // 花糊
  level: "normal"
  // how well the computer plays: 'easy', 'normal' or 'hard' (bot.js)
};
var SEATS = [0, 1, 2, 3];
var after = /* @__PURE__ */ __name((seat, n = 1) => (seat + n) % 4, "after");
var distance = /* @__PURE__ */ __name((from, seat) => (seat - from + 4) % 4, "distance");
var sameAction = /* @__PURE__ */ __name((a, b) => a.type === b.type && (a.tile ?? -1) === (b.tile ?? -1) && (a.kind ?? -1) === (b.kind ?? -1) && (a.tiles ?? []).join() === (b.tiles ?? []).join(), "sameAction");
function newGame(options = {}, firstDealer = 0) {
  return {
    options: { ...DEFAULTS, ...options },
    firstDealer,
    dealer: firstDealer,
    round: 0,
    repeats: 0,
    hands: 0,
    scores: [0, 0, 0, 0],
    phase: "idle"
  };
}
__name(newGame, "newGame");
function startGame(options, thrower = 0, randomInt = secureInt) {
  const dice = rollDice(randomInt);
  return { ...newGame(options, countedTo(thrower, dice)), firstThrow: { seat: thrower, dice } };
}
__name(startGame, "startGame");
var seatWind = /* @__PURE__ */ __name((game, seat) => distance(game.dealer, seat), "seatWind");
function deal(game, wall = shuffledWall(secureInt), dice = rollDice()) {
  if (game.phase !== "idle") throw new Error("The last hand is not finished");
  Object.assign(game, {
    dice,
    wall: wall.slice(),
    turn: game.dealer,
    phase: "turn",
    drawn: null,
    claim: null,
    result: null,
    kongs: 0,
    anyMeld: false,
    discarded: 0,
    last: null,
    banned: [],
    hands: game.hands + 1,
    players: SEATS.map(() => ({
      hand: [],
      melds: [],
      flowers: [],
      discards: [],
      passed: [],
      turns: 0,
      liable: null,
      waitingFlowers: false
    }))
  });
  const order = SEATS.map((i) => after(game.dealer, i));
  for (let i = 0; i < 3; i++) for (const seat of order) game.players[seat].hand.push(...game.wall.splice(0, 4));
  for (const seat of order) game.players[seat].hand.push(game.wall.shift());
  game.players[game.dealer].hand.push(game.wall.shift());
  const events = [{ type: "deal" }];
  for (let again = true; again; ) {
    again = false;
    for (const seat of order) {
      const p = game.players[seat];
      const found = p.hand.filter(isFlower);
      if (!found.length) continue;
      p.hand = p.hand.filter((t) => !isFlower(t));
      p.flowers.push(...found);
      const got = found.map(() => game.wall.pop());
      p.hand.push(...got);
      events.push({ type: "flowers", seat, tiles: found, got });
      again ||= got.some(isFlower);
    }
  }
  for (const p of game.players) {
    sortHand(p);
    p.waitingFlowers = mayFlowerWin(game, p);
  }
  const dealer = game.players[game.dealer];
  dealer.turns = 1;
  if (dealer.waitingFlowers) game.phase = "flower";
  return events;
}
__name(deal, "deal");
var mayFlowerWin = /* @__PURE__ */ __name((game, p) => game.options.flowerWins && p.flowers.length >= 7 && scoreFlowers(p.flowers.length).faan >= game.options.minFaan, "mayFlowerWin");
var sortHand = /* @__PURE__ */ __name((p) => p.hand.sort((a, b) => a - b), "sortHand");
function startTurn(game, seat, events) {
  const p = game.players[seat];
  game.turn = seat;
  game.banned = [];
  p.turns++;
  if (p.waitingFlowers) {
    game.phase = "flower";
    game.drawn = null;
    return;
  }
  game.kongs = 0;
  draw(game, "front", events);
}
__name(startTurn, "startTurn");
function draw(game, end, events) {
  const seat = game.turn;
  const p = game.players[seat];
  p.passed = [];
  if (!game.wall.length) {
    finish(game, null, events);
    return;
  }
  const tile = end === "front" ? game.wall.shift() : game.wall.pop();
  if (!isFlower(tile)) {
    p.hand.push(tile);
    game.drawn = tile;
    game.phase = "turn";
    events.push({ type: "draw", seat, tile, end });
    return;
  }
  p.flowers.push(tile);
  game.kongs = 0;
  events.push({ type: "flowers", seat, tiles: [tile], got: [] });
  if (mayFlowerWin(game, p)) {
    game.phase = "flower";
    game.drawn = null;
    return;
  }
  draw(game, "back", events);
}
__name(draw, "draw");
var meldInfo = /* @__PURE__ */ __name((m) => ({ type: m.type, kind: Math.min(...m.tiles.map(kindOf)), concealed: m.concealed }), "meldInfo");
function scoreFor(game, seat, source) {
  const p = game.players[seat];
  const tile = source.self ? game.drawn ?? p.hand.at(-1) : source.tile;
  const hand = p.hand.map(kindOf);
  if (!source.self) hand.push(kindOf(tile));
  if (!isWinningShape(countKinds(hand), p.melds.length)) return null;
  let first = null;
  if (!game.anyMeld) {
    if (source.self && p.turns === 1 && !p.discards.length) first = seat === game.dealer ? "heaven" : "man";
    else if (!source.self && !source.robbed && game.discarded === 1 && seat !== game.dealer) first = "earth";
  }
  return scoreHand({
    hand,
    melds: p.melds.map(meldInfo),
    flowers: p.flowers.map(kindOf),
    seatWind: seatWind(game, seat),
    roundWind: game.round,
    win: {
      kind: kindOf(tile),
      self: Boolean(source.self),
      robbed: Boolean(source.robbed),
      lastTile: Boolean(source.self) && !game.wall.length,
      kongs: source.self ? game.kongs : 0,
      first
    }
  });
}
__name(scoreFor, "scoreFor");
var mayWin = /* @__PURE__ */ __name((game, seat, source) => (scoreFor(game, seat, source)?.faan ?? -1) >= game.options.minFaan, "mayWin");
function turnActions(game) {
  const seat = game.turn;
  const p = game.players[seat];
  const list2 = [];
  const drew = game.drawn !== null || seat === game.dealer && p.turns === 1 && !p.melds.length && !game.discarded;
  if (drew && mayWin(game, seat, { self: true })) list2.push({ type: "win" });
  if (drew && game.wall.length) {
    const counts = countKinds(p.hand.map(kindOf));
    counts.forEach((n, kind) => {
      if (n === 4) list2.push({ type: "kong", kind });
    });
    for (const m of p.melds) if (m.type === "pong" && counts[kindOf(m.tiles[0])]) list2.push({ type: "kong", kind: kindOf(m.tiles[0]) });
  }
  const free = p.hand.filter((t) => !game.banned.includes(kindOf(t)));
  for (const tile of free.length ? free : p.hand) list2.push({ type: "discard", tile });
  return list2;
}
__name(turnActions, "turnActions");
function claimOptions(game, seat, tile, from) {
  const p = game.players[seat];
  const kind = kindOf(tile);
  const list2 = [];
  if (!p.passed.includes(kind) && mayWin(game, seat, { tile })) list2.push({ type: "win" });
  if (!game.wall.length) return list2;
  const same2 = p.hand.filter((t) => kindOf(t) === kind);
  if (same2.length === 3) list2.push({ type: "kong", kind });
  if (same2.length >= 2) list2.push({ type: "pong" });
  if (seat === after(from) && kind < EAST) {
    const first = /* @__PURE__ */ __name((k) => p.hand.find((t) => kindOf(t) === k), "first");
    for (const [a, b] of [[kind - 2, kind - 1], [kind - 1, kind + 1], [kind + 1, kind + 2]]) {
      if (a < 0 || suitOf(a) !== suitOf(kind) || suitOf(b) !== suitOf(kind)) continue;
      const tiles = [first(a), first(b)];
      if (tiles.every((t) => t !== void 0)) list2.push({ type: "chow", tiles });
    }
  }
  return list2;
}
__name(claimOptions, "claimOptions");
function actions(game, seat) {
  if (game.phase === "turn") return seat === game.turn ? turnActions(game) : [];
  if (game.phase === "flower") return seat === game.turn ? [{ type: "flowerWin" }, { type: "pass" }] : [];
  if (game.phase === "claim" && game.claim.options[seat] && !game.claim.answers[seat]) return [...game.claim.options[seat], { type: "pass" }];
  return [];
}
__name(actions, "actions");
function act(game, seat, action) {
  const chosen = actions(game, seat).find((a) => sameAction(a, action));
  if (!chosen) throw new Error(`Seat ${seat} cannot ${action?.type} now`);
  const events = [];
  if (game.phase === "claim") answer(game, seat, chosen, events);
  else if (game.phase === "flower") flowerChoice(game, seat, chosen, events);
  else if (chosen.type === "discard") discard(game, seat, chosen.tile, events);
  else if (chosen.type === "kong") ownKong(game, seat, chosen.kind, events);
  else finish(game, { seats: [seat], from: null, scores: [scoreFor(game, seat, { self: true })], tile: game.drawn }, events);
  return events;
}
__name(act, "act");
function flowerChoice(game, seat, action, events) {
  const p = game.players[seat];
  const dealt = p.waitingFlowers;
  p.waitingFlowers = false;
  if (action.type === "flowerWin") {
    finish(game, { seats: [seat], from: null, scores: [scoreFlowers(p.flowers.length)], tile: null, flowers: true }, events);
  } else if (dealt && seat === game.dealer) game.phase = "turn";
  else draw(game, dealt ? "front" : "back", events);
}
__name(flowerChoice, "flowerChoice");
function discard(game, seat, tile, events) {
  const p = game.players[seat];
  p.hand.splice(p.hand.indexOf(tile), 1);
  sortHand(p);
  p.discards.push(tile);
  game.drawn = null;
  game.banned = [];
  game.kongs = 0;
  game.discarded++;
  game.last = { seat, tile };
  events.push({ type: "discard", seat, tile });
  ask(game, { type: "discard", tile, from: seat }, (other) => claimOptions(game, other, tile, seat), events);
}
__name(discard, "discard");
function ask(game, claim, optionsFor, events) {
  const options = {};
  for (let i = 1; i < 4; i++) {
    const seat = after(claim.from, i);
    const list2 = optionsFor(seat);
    if (list2.length) options[seat] = list2;
  }
  game.claim = { ...claim, options, answers: {} };
  game.phase = "claim";
  settle(game, events);
}
__name(ask, "ask");
function rank(game, seat, type) {
  if (type === "win") return game.options.multipleWins ? 100 : 100 - distance(game.claim.from, seat);
  return { kong: 50, pong: 50, chow: 10, pass: 0 }[type];
}
__name(rank, "rank");
function answer(game, seat, action, events) {
  const p = game.players[seat];
  if (action.type !== "win" && game.claim.options[seat].some((a) => a.type === "win")) p.passed.push(kindOf(game.claim.tile));
  game.claim.answers[seat] = action;
  settle(game, events);
}
__name(answer, "answer");
function settle(game, events) {
  const { claim } = game;
  const answers = Object.entries(claim.answers).map(([seat, action]) => ({ seat: Number(seat), action, rank: rank(game, Number(seat), action.type) }));
  const best = Math.max(0, ...answers.map((a) => a.rank));
  const waiting = Object.keys(claim.options).map(Number).filter((seat) => !claim.answers[seat]);
  if (waiting.some((seat) => claim.options[seat].some((a) => {
    const r = rank(game, seat, a.type);
    return r > best || a.type === "win" && r === best;
  }))) return;
  game.claim = null;
  const chosen = answers.filter((a) => a.rank === best && best > 0).sort((a, b) => distance(claim.from, a.seat) - distance(claim.from, b.seat));
  if (!chosen.length) {
    carryOn(game, claim, events);
    return;
  }
  if (chosen[0].action.type === "win") {
    const robbed = claim.type === "rob";
    finish(game, {
      seats: chosen.map((a) => a.seat),
      from: claim.from,
      tile: claim.tile,
      robbed,
      scores: chosen.map((a) => scoreFor(game, a.seat, { tile: claim.tile, robbed }))
    }, events);
    return;
  }
  takeTile(game, chosen[0].seat, chosen[0].action, claim, events);
}
__name(settle, "settle");
function carryOn(game, claim, events) {
  if (claim.type === "rob") completeKong(game, claim.from, claim.kind, events);
  else if (!game.wall.length) finish(game, null, events);
  else startTurn(game, after(claim.from), events);
}
__name(carryOn, "carryOn");
function takeTile(game, seat, action, claim, events) {
  const p = game.players[seat];
  const kind = kindOf(claim.tile);
  const need = action.type === "chow" ? action.tiles : p.hand.filter((t) => kindOf(t) === kind).slice(0, action.type === "kong" ? 3 : 2);
  p.hand = p.hand.filter((t) => !need.includes(t));
  game.players[claim.from].discards.pop();
  p.melds.push({ type: action.type, tiles: [...need, claim.tile].sort((a, b) => a - b), taken: claim.tile, from: claim.from, concealed: false });
  noteLiability(game, seat, claim.from);
  Object.assign(game, { turn: seat, phase: "turn", drawn: null, kongs: 0, anyMeld: true });
  p.waitingFlowers = false;
  p.turns++;
  events.push({ type: action.type, seat, from: claim.from, tile: claim.tile, meld: p.melds.length - 1 });
  game.banned = [kind];
  if (action.type === "chow") {
    const [a, b] = action.tiles.map(kindOf);
    if (b - a === 1) {
      for (const other of [a - 1, b + 1]) if (other >= 0 && suitOf(other) === suitOf(kind)) game.banned.push(other);
    }
  }
  if (action.type === "kong") {
    game.banned = [];
    game.kongs = 1;
    draw(game, "back", events);
  }
}
__name(takeTile, "takeTile");
function noteLiability(game, seat, from) {
  if (!game.options.liability) return;
  const melds = game.players[seat].melds.filter((m) => !m.concealed);
  const dragons = melds.filter((m) => kindOf(m.tiles[0]) >= RED);
  if (melds.length === 4 || dragons.length === 3 && dragons.includes(melds.at(-1))) game.players[seat].liable = from;
}
__name(noteLiability, "noteLiability");
function ownKong(game, seat, kind, events) {
  const p = game.players[seat];
  const added = p.melds.some((m) => m.type === "pong" && kindOf(m.tiles[0]) === kind);
  const tile = p.hand.findLast((t) => kindOf(t) === kind);
  events.push({ type: "kongCall", seat, kind, added });
  ask(game, { type: "rob", tile, from: seat, kind }, (other) => {
    const q = game.players[other];
    if (q.passed.includes(kind) || !mayWin(game, other, { tile, robbed: true })) return [];
    if (!added && !isThirteenOrphans(countKinds([...q.hand.map(kindOf), kind]))) return [];
    return [{ type: "win" }];
  }, events);
}
__name(ownKong, "ownKong");
function completeKong(game, seat, kind, events) {
  const p = game.players[seat];
  const pong = p.melds.find((m) => m.type === "pong" && kindOf(m.tiles[0]) === kind);
  const own = p.hand.filter((t) => kindOf(t) === kind);
  p.hand = p.hand.filter((t) => kindOf(t) !== kind);
  if (pong) Object.assign(pong, { type: "kong", added: own[0], tiles: [...pong.tiles, own[0]].sort((a, b) => a - b) });
  else p.melds.push({ type: "kong", tiles: own, from: null, concealed: true });
  sortHand(p);
  Object.assign(game, { turn: seat, drawn: null, anyMeld: true, kongs: game.kongs + 1 });
  events.push({ type: "kong", seat, from: null, meld: pong ? p.melds.indexOf(pong) : p.melds.length - 1 });
  draw(game, "back", events);
}
__name(completeKong, "completeKong");
function payments(game, seat, score, win) {
  const change = [0, 0, 0, 0];
  const base = pointsFor(score.faan);
  const others = SEATS.filter((s) => s !== seat);
  const pay = /* @__PURE__ */ __name((from, points) => {
    change[from] -= points;
    change[seat] += points;
  }, "pay");
  const { liable } = game.players[seat];
  if (win.robbed) pay(win.from, base * 3);
  else if (win.from === null) {
    if (liable !== null && !win.flowers) pay(liable, base * 3);
    else others.forEach((s) => pay(s, base));
  } else if (game.options.payment === "half") others.forEach((s) => pay(s, s === win.from ? base : base / 2));
  else pay(win.from, base * 2);
  return change;
}
__name(payments, "payments");
function finish(game, win, events) {
  game.phase = "over";
  game.claim = null;
  const change = [0, 0, 0, 0];
  const winners = [];
  win?.seats.forEach((seat, i) => {
    const pay = payments(game, seat, win.scores[i], win);
    pay.forEach((points, s) => {
      change[s] += points;
    });
    winners.push({ seat, ...win.scores[i], points: pay[seat] });
  });
  change.forEach((points, s) => {
    game.scores[s] += points;
  });
  game.result = { winners, from: win?.from ?? null, tile: win?.tile ?? null, robbed: Boolean(win?.robbed), change };
  events.push({ type: "over" });
}
__name(finish, "finish");
function nextHand(game) {
  if (game.phase !== "over") throw new Error("The hand is not finished");
  const { winners } = game.result;
  const stays = winners.length ? winners.some((w) => w.seat === game.dealer) : game.options.dealerStaysOnDraw;
  if (stays) game.repeats++;
  else {
    game.repeats = 0;
    game.dealer = after(game.dealer);
    if (game.dealer === game.firstDealer) game.round++;
  }
  game.phase = game.round >= game.options.rounds ? "end" : "idle";
  if (game.phase === "end") game.round = game.options.rounds - 1;
  return game;
}
__name(nextHand, "nextHand");
function view(game, seat) {
  const open = game.phase === "over" || game.phase === "end";
  const { options, firstDealer, dealer, round, repeats, hands, scores, phase, turn, last, result, firstThrow } = game;
  const seen = { seat, options, firstDealer, dealer, round, repeats, hands, scores, phase, actions: actions(game, seat) };
  if (!game.players) return structuredClone(seen);
  return structuredClone({
    ...seen,
    ...firstThrow && hands === 1 ? { firstThrow } : {},
    dice: game.dice,
    turn,
    last,
    result,
    wallLeft: game.wall.length,
    drawn: seat === turn || open ? game.drawn : null,
    // A concealed kong stays face down until the hand is over.
    players: game.players.map((p, i) => ({
      hand: i === seat || open ? p.hand : null,
      count: p.hand.length,
      melds: i === seat || open ? p.melds : p.melds.map((m) => m.concealed ? { ...m, tiles: [null, null, null, null] } : m),
      flowers: p.flowers,
      discards: p.discards
    })),
    ...open ? { wall: game.wall } : {}
  });
}
__name(view, "view");
var eventsFor = /* @__PURE__ */ __name((events, seat) => events.map((e) => {
  if (e.type === "draw" && e.seat !== seat) return { ...e, tile: null };
  if (e.type === "flowers" && e.seat !== seat) return { ...e, got: e.got.map(() => null) };
  if (e.type === "kongCall" && !e.added && e.seat !== seat) return { ...e, kind: null };
  return e;
}), "eventsFor");

// ../js/bot.js
var shapes = /* @__PURE__ */ new Map();
function shapeOf(counts, from, size) {
  const runs = size === 9;
  let key = runs ? 1 : 0;
  for (let i = from; i < from + size; i++) key = key * 5 + counts[i];
  const known = shapes.get(key);
  if (known) return known;
  const c = counts.slice(from, from + size);
  const best = [[-1, -1, -1, -1, -1], [-1, -1, -1, -1, -1]];
  const been = /* @__PURE__ */ new Set();
  const walk = /* @__PURE__ */ __name((i, sets, parts, pair) => {
    while (i < size && !c[i]) i++;
    let at = 0;
    for (let j = i; j < size; j++) at = at * 5 + c[j];
    at = ((at * 5 + sets) * 5 + parts) * 2 + pair;
    if (been.has(at)) return;
    been.add(at);
    if (i === size) {
      if (parts > best[pair][sets]) best[pair][sets] = parts;
      return;
    }
    const take = /* @__PURE__ */ __name((list2, ds, dp, dPair) => {
      for (const j of list2) c[j]--;
      walk(i, sets + ds, parts + dp, pair + dPair);
      for (const j of list2) c[j]++;
    }, "take");
    if (c[i] >= 3 && sets < 4) take([i, i, i], 1, 0, 0);
    if (c[i] >= 2) {
      if (!pair) take([i, i], 0, 0, 1);
      if (parts < 4) take([i, i], 0, 1, 0);
    }
    if (runs && i < 7 && c[i + 1] && c[i + 2] && sets < 4) take([i, i + 1, i + 2], 1, 0, 0);
    if (runs && parts < 4) {
      if (i < 8 && c[i + 1]) take([i, i + 1], 0, 1, 0);
      if (i < 7 && c[i + 2]) take([i, i + 2], 0, 1, 0);
    }
    take([i], 0, 0, 0);
  }, "walk");
  walk(0, 0, 0, 0);
  if (shapes.size > 6e4) shapes.clear();
  shapes.set(key, best);
  return best;
}
__name(shapeOf, "shapeOf");
function tilesAway(counts, meldCount) {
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
__name(tilesAway, "tilesAway");
function pongsAway(counts, meldCount) {
  const need = 4 - meldCount;
  const sets = Math.min(need, counts.filter((n) => n >= 3).length);
  const pairs = counts.filter((n) => n === 2).length;
  const left = need - sets;
  return 2 * left - Math.min(pairs, left) - (pairs > left ? 1 : 0);
}
__name(pongsAway, "pongsAway");
function orphansAway(counts) {
  const have = counts.filter((n, k) => n && (isHonor(k) || isTerminal(k)));
  return 13 - have.length - (have.some((n) => n >= 2) ? 1 : 0);
}
__name(orphansAway, "orphansAway");
var onlySuit = /* @__PURE__ */ __name((counts, suit, honors) => counts.map((n, k) => suitOf(k) === suit || honors && isHonor(k) ? n : 0), "onlySuit");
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
  return { wind, visible, flowerFaan: flowers.length ? own : 1, min: seen.options.minFaan, round: seen.round, keen: null };
}
__name(facts, "facts");
var DOUBLES = [0, 1, 2, 3, 4, 4.58, 5, 5.58, 6, 6.58, 7];
function worthOf(faan) {
  const low = Math.floor(Math.min(9, faan));
  return DOUBLES[low] + (DOUBLES[low + 1] - DOUBLES[low]) * Math.min(1, faan - low);
}
__name(worthOf, "worthOf");
function costOf(counts, melds, f, detail = true) {
  const n = melds.length;
  const worth = /* @__PURE__ */ __name((k) => (k >= RED ? 1 : 0) + (k === EAST + f.wind ? 1 : 0) + (k === EAST + f.round ? 1 : 0), "worth");
  let sure = f.flowerFaan + (n ? 0 : 1);
  let hoped = 0;
  for (const m of melds) if (m.type !== "chow") sure += worth(m.kind);
  for (let k = EAST; k < KINDS; k++) {
    if (counts[k] >= 3) sure += worth(k);
    else if (counts[k] === 2 && f.visible[k] < 2) hoped += worth(k) * 0.6;
  }
  const meldKinds = melds.map((m) => m.kind);
  const plans = [];
  const plan = /* @__PURE__ */ __name((away2, faan, held, awayOf) => {
    const short = Math.max(0, f.min - faan);
    plans.push({ cost: away2 * 100 + short * 95 - (f.keen ? f.keen.big * worthOf(Math.max(faan, f.min)) : Math.min(faan, 10) * 4), away: away2, held, awayOf });
  }, "plan");
  const standard = /* @__PURE__ */ __name((c) => tilesAway(c, n), "standard");
  const chows = melds.every((m) => m.type === "chow") ? 0.5 : 0;
  plan(standard(counts), sure + hoped + chows + 0.35, counts, standard);
  for (let suit = 0; suit < 3; suit++) {
    if (meldKinds.some((k) => !isHonor(k) && suitOf(k) !== suit)) continue;
    const half = onlySuit(counts, suit, true);
    plan(standard(half), sure + hoped + 3, half, standard);
    if (meldKinds.every((k) => !isHonor(k))) {
      const full = onlySuit(counts, suit, false);
      plan(standard(full), sure + 7, full, standard);
    }
  }
  if (melds.every((m) => m.type !== "chow")) {
    const pongs = /* @__PURE__ */ __name((c) => pongsAway(c, n), "pongs");
    plan(pongs(counts), sure + hoped + 3, counts, pongs);
  }
  if (!n) plan(orphansAway(counts), 10, counts, orphansAway);
  plans.sort((a, b) => a.cost - b.cost);
  const best = plans[0];
  if (!detail || best.away < 0) return best.cost;
  let useful = 0;
  for (let k = 0; k < KINDS; k++) {
    const left = 4 - counts[k] - f.visible[k];
    if (left <= 0 || best.held !== counts && !best.held[k] && !isHonor(k) && !best.held.some((x, j) => x && suitOf(j) === suitOf(k))) continue;
    best.held[k]++;
    if (best.awayOf(best.held) < best.away) useful += left;
    best.held[k]--;
  }
  return best.cost - Math.min(useful, 40) * (f.keen ? 2.4 : 1.5);
}
__name(costOf, "costOf");
var LEVELS = ["easy", "normal", "hard"];
var SLIP = 70;
var MISSED = 30;
var CARE = [0, 0, 60, 150];
var CALM = 1.5;
var KEEN = { quick: { big: 28, ahead: 1.5, call: 25 }, big: { big: 50, ahead: 0.5, call: 45 } };
var infoOf = /* @__PURE__ */ __name((melds) => melds.map((m) => ({ type: m.type, kind: Math.min(...m.tiles.map(kindOf)) })), "infoOf");
var chance = [0, 0.35, 0.7, 0.95, 1];
function dangers(seen, counts, f) {
  const risk = new Array(KINDS).fill(0);
  const late = Math.min(1, (90 - seen.wallLeft) / 70);
  for (let turn = 1; turn < 4; turn++) {
    const seat = (seen.seat + turn) % 4;
    const p = seen.players[seat];
    const thrown = countKinds(p.discards.map(kindOf));
    const sets = infoOf(p.melds.filter((m) => m.tiles[0] !== null));
    const near = Math.min(1, [0.12, 0.2, 0.42, 0.75, 1][p.melds.length] + late * late * 0.45);
    const suits = [...new Set(sets.filter((m) => !isHonor(m.kind)).map((m) => suitOf(m.kind)))];
    const ofSuit = [0, 1, 2].map((suit) => thrown.slice(suit * 9, suit * 9 + 9).reduce((a, b) => a + b, 0));
    const all = p.discards.length;
    const flush = [0, 1, 2].map((suit) => {
      if (suits.some((s) => s !== suit) || all < 5) return 0;
      const few = ofSuit[suit] === 0 ? 1 : ofSuit[suit] === 1 ? 0.4 : 0;
      return few * (suits.length ? Math.min(1, 0.35 + sets.length * 0.25) : 0.25);
    });
    const oneSuit = Math.max(...flush);
    const pongs = sets.length > 1 && sets.every((m) => m.type !== "chow");
    let faan = 1 + oneSuit * 3 + (pongs ? 2 : 0);
    for (const m of sets) if (m.type !== "chow" && (m.kind >= RED || m.kind === EAST + f.round || m.kind === EAST + (seat - seen.dealer + 4) % 4)) faan++;
    const worth = Math.min(4, 2 ** (Math.max(faan, f.min) - 3)) + 0.5;
    const passed = /* @__PURE__ */ new Set();
    for (let s = seat; s !== seen.seat; s = (s + 1) % 4) if (seen.players[s].discards.length) passed.add(kindOf(seen.players[s].discards.at(-1)));
    for (let k = 0; k < KINDS; k++) {
      if (!counts[k] || passed.has(k)) continue;
      const hidden = Math.max(0, 4 - counts[k] - f.visible[k]);
      let wanted;
      if (isHonor(k)) wanted = [0.02, 0.35, 0.9, 1][Math.min(3, hidden)] * (k >= RED ? 1.1 : 0.8) * (oneSuit ? 1 + oneSuit * 0.4 : 1);
      else {
        const left = /* @__PURE__ */ __name((j) => j >= 0 && j < 27 && suitOf(j) === suitOf(k) ? chance[Math.max(0, 4 - counts[j] - f.visible[j])] : 0, "left");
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
__name(dangers, "dangers");
function bestDiscard(counts, melds, f, allowed2, extra) {
  let best = null;
  for (let k = 0; k < KINDS; k++) {
    if (!counts[k] || allowed2 && !allowed2.has(k)) continue;
    counts[k]--;
    const cost = costOf(counts, melds, f) + (isHonor(k) ? -0.3 - f.visible[k] * 0.2 : Math.min(rankOf(k), 10 - rankOf(k)) * 0.1) + (extra ? extra(k) : 0);
    counts[k]++;
    if (!best || cost < best.cost) best = { kind: k, cost };
  }
  return best;
}
__name(bestDiscard, "bestDiscard");
function thoughtful(counts, melds, f, allowed2, extra) {
  const list2 = [];
  for (let k = 0; k < KINDS; k++) {
    if (!counts[k] || !allowed2.has(k)) continue;
    counts[k]--;
    list2.push({ kind: k, cost: costOf(counts, melds, f) + (extra ? extra(k) : 0) + (isHonor(k) ? -0.3 - f.visible[k] * 0.2 : Math.min(rankOf(k), 10 - rankOf(k)) * 0.1) });
    counts[k]++;
  }
  list2.sort((a, b) => a.cost - b.cost);
  const near = list2.filter((d, i) => i < 4 && d.cost < list2[0].cost + 70);
  if (near.length === 1) return near[0];
  for (const d of near) {
    counts[d.kind]--;
    f.visible[d.kind]++;
    const now = costOf(counts, melds, f, false);
    let unseen = 0;
    let better = 0;
    for (let k = 0; k < KINDS; k++) {
      const left = 4 - counts[k] - f.visible[k];
      if (left <= 0) continue;
      unseen += left;
      counts[k]++;
      if (costOf(counts, melds, f, false) < now) {
        const next = [];
        for (let j = 0; j < KINDS; j++) if (counts[j]) {
          counts[j]--;
          next.push([costOf(counts, melds, f, false), j]);
          counts[j]++;
        }
        next.sort((x, y) => x[0] - y[0]);
        let best = next[0][0];
        for (const [cost, j] of next.slice(0, 3)) if (cost < next[0][0] + 20) {
          counts[j]--;
          best = Math.min(best, costOf(counts, melds, f));
          counts[j]++;
        }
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
__name(thoughtful, "thoughtful");
function choose(seen, random = secureInt, level = seen.options.level ?? "normal") {
  const list2 = seen.actions;
  if (!list2.length) return null;
  const win = list2.find((a) => a.type === "win" || a.type === "flowerWin");
  if (win) return win;
  const me = seen.players[seen.seat];
  const f = facts(seen);
  if (level === "hard") f.keen = f.min < 3 ? KEEN.quick : KEEN.big;
  const melds = infoOf(me.melds);
  const counts = countKinds(me.hand.map(kindOf));
  if (seen.phase === "turn") {
    const discards = list2.filter((a) => a.type === "discard");
    let extra = null;
    if (level === "easy") extra = /* @__PURE__ */ __name(() => random(SLIP), "extra");
    if (level === "hard") {
      const care = CARE[Math.min(3, Math.max(0, tilesAway(counts, melds.length)))];
      const risk = care ? dangers(seen, counts, f) : null;
      if (care) extra = /* @__PURE__ */ __name((k) => Math.max(0, risk[k] - CALM) * care, "extra");
    }
    const best2 = (f.keen ? thoughtful : bestDiscard)(counts, melds, f, new Set(discards.map((a) => kindOf(a.tile))), extra);
    for (const kong of list2.filter((a) => a.type === "kong")) {
      const n = counts[kong.kind];
      counts[kong.kind] = 0;
      const next = n === 4 ? [...melds, { type: "kong", kind: kong.kind }] : melds;
      const cost = costOf(counts, next, f);
      counts[kong.kind] = n;
      if (cost <= best2.cost + 25) return kong;
    }
    return discards.find((a) => kindOf(a.tile) === best2.kind);
  }
  const pass = list2.find((a) => a.type === "pass");
  if (seen.phase !== "claim") return pass;
  const kind = kindOf(seen.last.tile);
  if (level === "easy" && random(100) < MISSED) return pass;
  let best = { action: pass, cost: costOf(counts, melds, f) - (f.keen?.call ?? 45) };
  for (const action of list2) {
    if (action.type === "pass") continue;
    const used = action.type === "chow" ? action.tiles.map(kindOf) : new Array(action.type === "kong" ? 3 : 2).fill(kind);
    for (const k of used) counts[k]--;
    const next = [...melds, { type: action.type, kind: Math.min(kind, ...used) }];
    const cost = action.type === "kong" ? costOf(counts, next, f) - 10 : bestDiscard(counts, next, f).cost;
    for (const k of used) counts[k]++;
    if (cost < best.cost) best = { action, cost };
  }
  return best.action;
}
__name(choose, "choose");

// room.js
var PROTOCOL = 1;
var MINUTE = 6e4;
var TIMES = {
  pace: { normal: { turn: 2e4, claim: 8e3 }, slow: { turn: 45e3, claim: 2e4 }, none: { turn: null, claim: null } },
  results: 3e4,
  // then the next hand comes without waiting for everyone
  grace: 8e3,
  // a dropped player's seat is left alone this long
  think: [400, 800],
  // computer players, as long as when playing alone; they answer a discard at once
  asleep: 2,
  // turns missed in a row before the computer stops waiting
  hostAway: MINUTE,
  // then the next person can start the game
  empty: 30 * MINUTE,
  // a table with nobody awake is cleared away
  vacant: 2 * MINUTE,
  // sooner if every seat has been given up
  idle: 120 * MINUTE
  // so is one where nobody does anything
};
var SHOW = { flowers: 600, discard: 500, draw: 250, chow: 650, pong: 650, kong: 650, kongCall: 650, over: 2600 };
var CHOICES = {
  rounds: [1, 2, 3, 4],
  minFaan: [1, 3],
  payment: ["full", "half"],
  multipleWins: [true, false],
  dealerStaysOnDraw: [true, false],
  liability: [true, false],
  flowerWins: [true, false],
  level: LEVELS,
  pace: Object.keys(TIMES.pace)
};
var SEATS2 = [0, 1, 2, 3];
var empty = /* @__PURE__ */ __name(() => ({ key: null, name: null }), "empty");
function newRoom(code, now) {
  return {
    code,
    stage: "lobby",
    options: { ...DEFAULTS, pace: "normal" },
    seats: SEATS2.map(empty),
    game: null,
    move: 0,
    joined: 0,
    removed: [],
    host: null,
    rain: false,
    since: now,
    think: TIMES.think[0],
    active: now
  };
}
__name(newRoom, "newRoom");
function cleanName(name) {
  const text = (typeof name === "string" ? name : "").normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim();
  return [...text].slice(0, 12).join("");
}
__name(cleanName, "cleanName");
var isFace = /* @__PURE__ */ __name((face) => typeof face === "string" && /^[a-z]{2,12}$/.test(face), "isFace");
var person = /* @__PURE__ */ __name((seat) => seat.key !== null, "person");
var playing = /* @__PURE__ */ __name((room, seat) => person(seat) && (!room.game || seat.from <= room.game.hands), "playing");
var awake = /* @__PURE__ */ __name((seat) => person(seat) && seat.away === null && seat.missed < TIMES.asleep, "awake");
var seatOf = /* @__PURE__ */ __name((room, key) => typeof key === "string" ? room.seats.findIndex((s) => s.key === key) : -1, "seatOf");
function hostSeat(room, now) {
  const people = SEATS2.filter((i) => person(room.seats[i])).sort((a, b) => room.seats[a].joined - room.seats[b].joined);
  return people.find((i) => room.seats[i].away === null || now < room.seats[i].away + TIMES.hostAway) ?? people[0] ?? null;
}
__name(hostSeat, "hostSeat");
var setHost = /* @__PURE__ */ __name((room, now) => {
  room.host = room.seats[hostSeat(room, now)]?.key ?? null;
}, "setHost");
function resume(room, now) {
  if (!room.seats.some(awake)) room.since = Math.max(room.since, now);
}
__name(resume, "resume");
function enter(room, { key, name, face, back }, now) {
  if (typeof key !== "string" || !/^[\w-]{16,64}$/.test(key)) return { error: "key" };
  if (room.removed.includes(key)) return { error: "removed" };
  let seat = seatOf(room, key);
  if (seat < 0) {
    if (back) return { error: "none" };
    if (room.stage === "end") return { error: "over" };
    const tidy = cleanName(name);
    if (!tidy) return { error: "name" };
    seat = room.seats.findIndex((s) => !person(s));
    if (seat < 0) return { error: "full" };
    room.seats[seat] = { key, name: tidy, joined: room.joined++, from: room.stage === "play" ? room.game.hands + 1 : 0 };
  }
  resume(room, now);
  if (isFace(face)) room.seats[seat].face = face;
  Object.assign(room.seats[seat], { away: null, missed: 0, ready: room.seats[seat].ready ?? false });
  room.active = now;
  setHost(room, now);
  return { seat };
}
__name(enter, "enter");
function away(room, key, now) {
  const seat = seatOf(room, key);
  if (seat < 0 || room.seats[seat].away !== null) return null;
  room.seats[seat].away = now;
  room.active = now;
  return { events: [], to: "all" };
}
__name(away, "away");
function leaveSeat(room, seat, now) {
  room.seats[seat] = empty();
  setHost(room, now);
  return { events: [], to: "all" };
}
__name(leaveSeat, "leaveSeat");
function command(room, key, message, now) {
  const seat = seatOf(room, key);
  if (seat < 0) return null;
  const me = room.seats[seat];
  room.active = now;
  const slept = me.missed >= TIMES.asleep;
  resume(room, now);
  me.missed = 0;
  const done = obey(room, seat, me, message, now);
  return done ?? (slept ? { events: [], to: "all" } : null);
}
__name(command, "command");
function obey(room, seat, me, message, now) {
  const host = hostSeat(room, now) === seat;
  switch (message.type) {
    case "act": {
      if (room.stage !== "play" || !playing(room, me) || message.move !== room.move) return null;
      const action = actions(room.game, seat).find((a) => same(a, message.action));
      return action ? play(room, seat, action, now) : null;
    }
    case "ready":
      if (room.stage !== "play" || room.game.phase !== "over" || me.ready || !playing(room, me) || message.move !== room.move) return null;
      me.ready = true;
      return { events: [], to: "all" };
    case "face":
      if (!isFace(message.face) || message.face === me.face) return null;
      me.face = message.face;
      return { events: [], to: "all" };
    case "leave":
      return leaveSeat(room, seat, now);
    case "remove": {
      const other = room.seats[message.seat];
      if (!host || message.seat === seat || !SEATS2.includes(message.seat) || !person(other)) return null;
      room.removed = [...room.removed, other.key].slice(-20);
      return { ...leaveSeat(room, message.seat, now), removed: other.key };
    }
    case "options": {
      if (!host || room.stage !== "lobby" || typeof message.options !== "object") return null;
      for (const [name, value] of Object.entries(message.options ?? {})) {
        if (Object.hasOwn(CHOICES, name) && CHOICES[name].includes(value)) room.options[name] = value;
      }
      return { events: [], to: "all" };
    }
    case "start":
      return host && room.stage === "lobby" ? start(room, now) : null;
    case "again":
      if (!host || room.stage !== "end") return null;
      room.seats = SEATS2.map((i) => room.seats.filter(person)[i] ?? empty());
      Object.assign(room, { stage: "lobby", game: null, rain: false });
      room.move++;
      return { events: [], to: "all" };
    default:
      return null;
  }
}
__name(obey, "obey");
var list = /* @__PURE__ */ __name((x) => Array.isArray(x) && x.every(Number.isInteger) ? x.join() : "", "list");
var same = /* @__PURE__ */ __name((a, b) => a.type === b?.type && (a.tile ?? null) === (b.tile ?? null) && (a.kind ?? null) === (b.kind ?? null) && list(a.tiles) === list(b.tiles), "same");
function start(room, now) {
  for (let i = 3; i > 0; i--) {
    const j = secureInt(i + 1);
    [room.seats[i], room.seats[j]] = [room.seats[j], room.seats[i]];
  }
  for (const s of room.seats) if (person(s)) s.from = 0;
  const { pace, ...rules } = room.options;
  room.game = startGame(rules);
  room.stage = "play";
  return dealNext(room, now);
}
__name(start, "start");
function dealNext(room, now) {
  for (const s of room.seats) s.ready = false;
  return moved(room, deal(room.game), now);
}
__name(dealNext, "dealNext");
var dealTime = /* @__PURE__ */ __name(({ hands, firstThrow, dice }) => (hands === 1 ? firstTime(firstThrow.dice) : 0) + openingTime(dice), "dealTime");
function moved(room, events, now) {
  room.move++;
  room.since = now + events.reduce((sum, e) => sum + (e.type === "deal" ? dealTime(room.game) : SHOW[e.type] ?? 0) * (e.type === "flowers" ? e.tiles.length : 1), 0);
  room.think = TIMES.think[0] + secureInt(TIMES.think[1] - TIMES.think[0]);
  return { events, to: "all" };
}
__name(moved, "moved");
function play(room, seat, action, now) {
  const asking = room.game.phase === "claim";
  const events = act(room.game, seat, action);
  if (asking && room.game.phase === "claim" && !events.length) return { events, to: [seat] };
  return moved(room, events, now);
}
__name(play, "play");
function carryOn2(room, now) {
  nextHand(room.game);
  if (room.game.phase === "end") {
    room.stage = "end";
    room.active = now;
    return moved(room, [], now);
  }
  room.rain = room.game.repeats === 0 && secureInt(100) < 8;
  return dealNext(room, now);
}
__name(carryOn2, "carryOn");
var askedSeats = /* @__PURE__ */ __name((room) => SEATS2.filter((s) => actions(room.game, s).length), "askedSeats");
function deadline(room, seat) {
  const s = room.seats[seat];
  const computer = room.since + (room.game.phase === "claim" ? 0 : room.think);
  if (!playing(room, s) || s.missed >= TIMES.asleep) return { at: computer, by: "computer" };
  const limit = TIMES.pace[room.options.pace][room.game.phase === "claim" ? "claim" : "turn"];
  const clock = limit === null ? null : room.since + limit;
  if (s.away !== null) {
    const taken = Math.max(computer, s.away + TIMES.grace);
    if (clock === null || taken <= clock) return { at: taken, by: "computer" };
  }
  return { at: clock, by: "clock" };
}
__name(deadline, "deadline");
var waitedFor = /* @__PURE__ */ __name((room) => room.seats.filter((s) => awake(s) && playing(room, s)), "waitedFor");
function closesAt(room) {
  if (!room.seats.some(person)) return room.active + TIMES.vacant;
  if (!room.seats.some(awake)) return room.active + TIMES.empty;
  return room.stage === "play" && room.options.pace !== "none" ? null : room.active + TIMES.idle;
}
__name(closesAt, "closesAt");
function dueAt(room, now) {
  const closes = closesAt(room);
  if (!room.seats.some(awake)) return closes;
  if (room.stage !== "play") {
    if (room.seats[hostSeat(room, now)].key !== room.host) return now;
    const passes = room.seats.filter((s) => person(s) && s.away !== null).map((s) => s.away + TIMES.hostAway).filter((at) => at > now);
    return Math.min(closes, ...passes);
  }
  if (room.game.phase === "over") {
    const ready = waitedFor(room);
    return ready.length && ready.every((s) => s.ready) ? now : Math.min(closes ?? Infinity, room.since + TIMES.results);
  }
  const times = askedSeats(room).map((s) => deadline(room, s).at).filter((at) => at !== null);
  if (closes !== null) times.push(closes);
  return times.length ? Math.min(...times) : null;
}
__name(dueAt, "dueAt");
function tick(room, now) {
  if ((closesAt(room) ?? Infinity) <= now) return { closed: true };
  if ((dueAt(room, now) ?? Infinity) > now) return null;
  if (room.stage !== "play") {
    setHost(room, now);
    return { events: [], to: "all" };
  }
  if (room.game.phase === "over") return carryOn2(room, now);
  const next = askedSeats(room).map((seat) => ({ seat, ...deadline(room, seat) })).filter((d) => d.at !== null).sort((a, b) => a.at - b.at)[0];
  if (next.by === "clock") room.seats[next.seat].missed++;
  const level = playing(room, room.seats[next.seat]) ? "normal" : room.options.level;
  return play(room, next.seat, next.by === "clock" ? outOfTime(room.game, next.seat) : choose(view(room.game, next.seat), secureInt, level), now);
}
__name(tick, "tick");
function outOfTime(game, seat) {
  const may = actions(game, seat);
  return may.find((a) => a.type === "win" || a.type === "flowerWin") ?? may.find((a) => a.type === "pass") ?? may.find((a) => a.type === "discard" && a.tile === game.drawn) ?? choose({ ...view(game, seat), actions: may.filter((a) => a.type === "discard") }, secureInt, "normal");
}
__name(outOfTime, "outOfTime");
function stateFor(room, seat, events, now) {
  const { code, stage, options, move, rain, game } = room;
  const seen = game && playing(room, room.seats[seat]) ? view(game, seat) : null;
  let left = null;
  if (seen) {
    if (seen.phase === "claim" && !seen.actions.length) seen.phase = "wait";
    let at = null;
    if (seen.phase === "over") at = room.since + TIMES.results;
    else if (seen.actions.length) at = deadline(room, seat).at;
    else if (seen.phase === "turn" || seen.phase === "flower") at = playing(room, room.seats[game.turn]) ? deadline(room, game.turn).at : null;
    if (at !== null) left = Math.max(0, at - now);
  }
  return {
    type: "state",
    protocol: PROTOCOL,
    code,
    stage,
    options,
    move,
    rain,
    you: seat,
    host: hostSeat(room, now),
    seats: room.seats.map((s) => person(s) ? { name: s.name, face: s.face ?? null, here: s.away === null, asleep: s.missed >= TIMES.asleep, ready: Boolean(s.ready), waiting: !playing(room, s) } : null),
    seen,
    events: seen ? eventsFor(events, seat) : [],
    left
  };
}
__name(stateFor, "stateFor");

// worker.js
var SILENT = 35e3;
var CHECK = 2e4;
var HELLO = 1e4;
var SOCKETS = 8;
var SAVES = 20;
var SAVED = 4e3;
var SOON = 1400;
var CODE = /^\/tables\/(\d{6}|\d{4})$/;
var CLOSE = { refused: 4001, replaced: 4002, closed: 4003, noisy: 4008 };
var allowed = /* @__PURE__ */ __name((env, origin) => origin !== null && env.ORIGINS.split(" ").includes(origin), "allowed");
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const headers = { Vary: "Origin", "Cache-Control": "no-store" };
    if (!allowed(env, origin)) return new Response("Not from here", { status: 403, headers });
    headers["Access-Control-Allow-Origin"] = origin;
    const visitor = request.headers.get("CF-Connecting-IP") ?? "local";
    const code = url.pathname.match(CODE)?.[1];
    if (url.pathname === "/tables" && request.method === "POST") {
      if (!(await env.OPENING.limit({ key: visitor })).success) return Response.json({ error: "busy" }, { status: 429, headers });
      for (let i = 0; i < 12; i++) {
        const free = String(secureInt(1e6)).padStart(6, "0");
        if (await env.TABLES.getByName(free).open(free)) return Response.json({ code: free }, { headers });
      }
      return Response.json({ error: "busy" }, { status: 503, headers });
    }
    if (code && request.headers.get("Upgrade") === "websocket") {
      if (!(await env.JOINING.limit({ key: visitor })).success) return Response.json({ error: "busy" }, { status: 429, headers });
      return env.TABLES.getByName(code).fetch(request);
    }
    return new Response("Not found", { status: 404, headers });
  }
};
var Table = class extends DurableObject {
  static {
    __name(this, "Table");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.room = ctx.storage.kv.get("room") ?? null;
    this.counts = /* @__PURE__ */ new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async open(code) {
    if (this.room) return false;
    this.room = newRoom(code, Date.now());
    await this.settle();
    return true;
  }
  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    if (!this.room) this.refuse(server, "none");
    else {
      const open = this.ctx.getWebSockets().map((ws) => [ws, ws.deserializeAttachment()]).filter(([, held]) => held?.at && !held.key).sort((a, b) => a[1].at - b[1].at);
      for (const [ws] of open.slice(0, Math.max(0, open.length + 1 - SOCKETS))) this.refuse(ws, "full");
      server.serializeAttachment({ key: null, at: Date.now() });
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, data) {
    const now = Date.now();
    if (!this.room) {
      this.refuse(ws, "none");
      return;
    }
    if (typeof data !== "string" || data.length > 1e3 || this.noisy(ws, now)) {
      ws.close(CLOSE.noisy, "noisy");
      return;
    }
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (message === null || typeof message !== "object") return;
    const held = ws.deserializeAttachment() ?? {};
    const { key } = held;
    if (!key) {
      if (message.type === "hello") await this.hello(ws, message, now);
      return;
    }
    if (message.type === "face" || message.type === "options") {
      const spent = Math.max(0, (held.spent ?? 0) - (now - (held.last ?? now)) / SAVED);
      if (spent > SAVES - 1) {
        this.tell(ws, key, [], now);
        return;
      }
      ws.serializeAttachment({ ...held, spent: spent + 1, last: now });
    }
    const done = command(this.room, key, message, now);
    if (!done) {
      if (message.type === "act" || message.type === "ready") this.tell(ws, key, [], now);
      return;
    }
    const gone = message.type === "leave" ? key : done.removed;
    if (gone) for (const other of this.socketsOf(gone)) this.refuse(other, message.type === "leave" ? "left" : "removed");
    this.send(done, now);
    await this.settle();
  }
  async hello(ws, { protocol, key, name, face, back }, now) {
    if (protocol !== PROTOCOL) {
      this.refuse(ws, "version");
      return;
    }
    const { seat, error } = enter(this.room, { key, name, face, back }, now);
    if (error) {
      this.refuse(ws, error);
      return;
    }
    for (const old of this.socketsOf(key)) {
      old.serializeAttachment({ key: null });
      old.close(CLOSE.replaced, "replaced");
    }
    ws.serializeAttachment({ key, at: now });
    this.send({ events: [], to: "all" }, now);
    await this.settle();
    return seat;
  }
  async webSocketClose(ws) {
    await this.dropped(ws);
  }
  async webSocketError(ws) {
    await this.dropped(ws);
  }
  async dropped(ws) {
    const { key } = ws.deserializeAttachment() ?? {};
    if (!key || !this.room) return;
    ws.serializeAttachment({ key: null });
    const now = Date.now();
    const done = away(this.room, key, now);
    if (done) {
      this.send(done, now);
      await this.settle();
    }
  }
  async alarm() {
    if (!this.room) return;
    let now = Date.now();
    let changed = this.dropSilent(now);
    for (let i = 0; i < 8 && (dueAt(this.room, now) ?? Infinity) <= now; i++, now = Date.now()) {
      const done = tick(this.room, now);
      if (!done) break;
      if (done.closed) {
        await this.close();
        return;
      }
      this.send(done, now);
      changed = true;
    }
    await this.settle(changed);
  }
  // ---- connections ----
  socketsOf(key) {
    return this.ctx.getWebSockets().filter((ws) => ws.deserializeAttachment()?.key === key);
  }
  tell(ws, key, events, now) {
    const seat = this.room.seats.findIndex((s) => s.key === key);
    if (seat < 0) return;
    try {
      ws.send(JSON.stringify(stateFor(this.room, seat, events, now)));
    } catch {
    }
  }
  send({ events, to }, now) {
    this.saved = false;
    for (const ws of this.ctx.getWebSockets()) {
      const { key } = ws.deserializeAttachment() ?? {};
      if (!key || to !== "all" && !to.some((seat) => this.room.seats[seat].key === key)) continue;
      if (!this.saved) this.save();
      this.tell(ws, key, events, now);
    }
  }
  refuse(ws, why) {
    ws.serializeAttachment({ key: null });
    try {
      ws.send(JSON.stringify({ type: "refused", why }));
      ws.close(CLOSE.refused, why);
    } catch {
    }
  }
  // A phone that is locked or out of range often leaves its connection open but silent.
  dropSilent(now) {
    let changed = false;
    for (const ws of this.ctx.getWebSockets()) {
      const held = ws.deserializeAttachment();
      const heard = Math.max(held?.at ?? 0, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
      if (!held?.at || (held.key ? now - heard < SILENT : now - held.at < HELLO)) continue;
      ws.serializeAttachment({ key: null });
      ws.close(CLOSE.closed, "silent");
      const done = held.key && away(this.room, held.key, now);
      if (done) {
        this.send(done, now);
        changed = true;
      }
    }
    for (const { key } of this.room.seats) {
      const done = key !== null && !this.socketsOf(key).length && away(this.room, key, now);
      if (done) {
        this.send(done, now);
        changed = true;
      }
    }
    return changed;
  }
  noisy(ws, now) {
    const seen = this.counts.get(ws);
    const count = seen && now - seen.since < 1e4 ? seen : { since: now, n: 0 };
    count.n++;
    this.counts.set(ws, count);
    return count.n > 60;
  }
  // ---- keeping it ----
  save() {
    this.ctx.storage.kv.put("room", this.room);
    this.saved = true;
  }
  async settle(changed = true) {
    const now = Date.now();
    if (changed && !this.saved) this.save();
    this.saved = false;
    const connected = this.room.seats.some((s) => s.key !== null && s.away === null);
    const next = dueAt(this.room, now) ?? Infinity;
    clearTimeout(this.timer);
    const short = connected && next - now <= SOON;
    if (short) this.timer = setTimeout(() => this.alarm(), Math.max(0, next - now));
    const due = Math.min(short ? Infinity : next, connected ? now + CHECK : Infinity);
    if (due === Infinity) return;
    const set = await this.ctx.storage.getAlarm();
    if (set === null || set > due) await this.ctx.storage.setAlarm(due);
  }
  async close() {
    for (const ws of this.ctx.getWebSockets()) this.refuse(ws, "closed");
    this.room = null;
    clearTimeout(this.timer);
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
};

// ../../../../../../../../../../../../../../../private/tmp/claude-501/s/518593794200/scratchpad/cf/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../../../../../../../../../../../../private/tmp/claude-501/s/518593794200/scratchpad/cf/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-JJyI4E/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../../../../../../../../../../../../../private/tmp/claude-501/s/518593794200/scratchpad/cf/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-JJyI4E/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  CLOSE,
  Table,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
