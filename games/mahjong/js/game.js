/* One table: dealing, turns, calls, winning, payment and the deal passing on. No screen, clock or
   network here, so the browser, the table server and the tests all run the same rules.

   A game is one plain object that survives JSON. Seats are 0 to 3 in playing order: seat + 1 is the
   player on the right, who plays next.
     const game = startGame({ rounds: 4 });   the first dealer chosen by dice, thrown by seat 0 or the one given; newGame is told who it is
     deal(game);
     actions(game, seat)        what that seat may do now, [] when it is not asked
     act(game, seat, action)    does one of them and returns what happened, for the table to show
     nextHand(game)             after a hand (phase 'over'): deal again unless the phase is now 'end'
     view(game, seat)           the game as that seat may see it. Send a player only this and
     eventsFor(events, seat)    what act returned, without what that seat cannot see
   Phases: 'turn' (game.turn plays), 'flower' (game.turn may win on flowers), 'claim' (others may
   call a tile), 'over' (hand finished), 'end' (game finished). */
import { countKinds, isFlower, kindOf, secureInt, shuffledWall, suitOf, EAST, RED } from './tiles.js';
import { countedTo, rollDice } from './open.js';
import { isThirteenOrphans, isWinningShape, pointsFor, scoreFlowers, scoreHand } from './score.js';

export const DEFAULTS = {
  rounds: 4,          // 1 to 4: how many winds are played
  minFaan: 3,         // 起糊
  payment: 'full',    // 'full' 全銃: the discarder pays all. 'half' 半銃: half, the other two a quarter each
  multipleWins: false, // 雙響, 三響. Otherwise the winner next in turn takes it (截糊)
  dealerStaysOnDraw: false, // after 流局
  liability: true,    // 包自摸: twelve tiles and three dragons
  flowerWins: true,   // 花糊
  swapCalls: false,   // 食換: straight after 上 or 碰, letting go of a tile that does the same as the one taken
  level: 'normal'     // how well the computer plays: 'easy', 'normal' or 'hard' (bot.js)
};
const SEATS = [0, 1, 2, 3];
const after = (seat, n = 1) => (seat + n) % 4;
const distance = (from, seat) => (seat - from + 4) % 4;
const sameAction = (a, b) => a.type === b.type && (a.tile ?? -1) === (b.tile ?? -1) && (a.kind ?? -1) === (b.kind ?? -1)
  && (a.tiles ?? []).join() === (b.tiles ?? []).join();

export function newGame(options = {}, firstDealer = 0) {
  return {
    options: { ...DEFAULTS, ...options },
    firstDealer, dealer: firstDealer, round: 0, repeats: 0, hands: 0,
    scores: [0, 0, 0, 0], phase: 'idle'
  };
}
export function startGame(options, thrower = 0, randomInt = secureInt) {
  const dice = rollDice(randomInt); return { ...newGame(options, countedTo(thrower, dice)), firstThrow: { seat: thrower, dice } };
}
export const seatWind = (game, seat) => distance(game.dealer, seat);

// ---- dealing and drawing ----

export function deal(game, wall = shuffledWall(secureInt), dice = rollDice()) { // dice: only where on the table the wall is opened (open.js)
  if (game.phase !== 'idle') throw new Error('The last hand is not finished');
  Object.assign(game, {
    dice, wall: wall.slice(), turn: game.dealer, phase: 'turn', drawn: null, claim: null, result: null,
    kongs: 0, flowerDraw: null, anyMeld: false, discarded: 0, last: null, banned: [], hands: game.hands + 1,
    players: SEATS.map(() => ({
      hand: [], melds: [], flowers: [], discards: [], passed: [], letGo: [], turns: 0, liable: null, waitingFlowers: false
    }))
  });
  const order = SEATS.map((i) => after(game.dealer, i));
  for (let i = 0; i < 3; i++) for (const seat of order) game.players[seat].hand.push(...game.wall.splice(0, 4));
  for (const seat of order) game.players[seat].hand.push(game.wall.shift());
  game.players[game.dealer].hand.push(game.wall.shift());
  // Flowers are replaced from the back of the wall, in rounds, starting with the dealer.
  const events = [{ type: 'deal' }];
  for (let again = true; again;) {
    again = false;
    for (const seat of order) {
      const p = game.players[seat];
      const found = p.hand.filter(isFlower);
      if (!found.length) continue;
      p.hand = p.hand.filter((t) => !isFlower(t));
      p.flowers.push(...found);
      const got = found.map(() => game.wall.pop());
      p.hand.push(...got);
      events.push({ type: 'flowers', seat, tiles: found, got });
      again ||= got.some(isFlower);
    }
  }
  for (const p of game.players) { sortHand(p); p.waitingFlowers = mayFlowerWin(game, p); }
  const dealer = game.players[game.dealer];
  dealer.turns = 1;
  if (dealer.waitingFlowers) game.phase = 'flower';
  return events;
}

const mayFlowerWin = (game, p) =>
  game.options.flowerWins && p.flowers.length >= 7 && scoreFlowers(p.flowers.length).faan >= game.options.minFaan;
const sortHand = (p) => p.hand.sort((a, b) => a - b);

function startTurn(game, seat, events) {
  const p = game.players[seat];
  game.turn = seat;
  game.banned = [];
  p.turns++;
  // Someone dealt seven flowers wins on them when their first turn to draw comes.
  if (p.waitingFlowers) { game.phase = 'flower'; game.drawn = null; return; }
  game.kongs = 0;
  draw(game, 'front', events);
}

// Draws for the player whose turn it is, setting flowers aside, until a tile stays in the hand.
function draw(game, end, events) {
  const seat = game.turn;
  const p = game.players[seat];
  p.passed = [];
  p.letGo = [];
  game.flowerDraw = null;
  if (!game.wall.length) { finish(game, null, events); return; }
  const tile = end === 'front' ? game.wall.shift() : game.wall.pop();
  if (!isFlower(tile)) {
    p.hand.push(tile);
    game.drawn = tile;
    game.phase = 'turn';
    events.push({ type: 'draw', seat, tile, end });
    return;
  }
  p.flowers.push(tile);
  game.flowerDraw = { kongs: game.kongs, lastTile: !game.wall.length }; // what 花糊 may add
  game.kongs = 0; // a flower breaks the link to a kong
  events.push({ type: 'flowers', seat, tiles: [tile], got: [] });
  if (mayFlowerWin(game, p)) { game.phase = 'flower'; game.drawn = null; return; }
  draw(game, 'back', events);
}

// ---- what a player may do ----

const meldInfo = (m) => ({ type: m.type, kind: Math.min(...m.tiles.map(kindOf)) });

// The score if this seat won now, or null. source: { self } for a drawn tile, or { tile, robbed } for one taken.
function scoreFor(game, seat, source) {
  const p = game.players[seat];
  const tile = source.self ? game.drawn ?? p.hand.at(-1) : source.tile;
  const hand = p.hand.map(kindOf);
  if (!source.self) hand.push(kindOf(tile));
  if (!isWinningShape(countKinds(hand), p.melds.length)) return null;
  let first = null;
  if (!game.anyMeld) {
    if (source.self && p.turns === 1 && !p.discards.length && seat === game.dealer) first = 'heaven';
    else if (!source.self && !source.robbed && game.discarded === 1 && seat !== game.dealer) first = 'earth';
  }
  return scoreHand({
    hand, melds: p.melds.map(meldInfo), flowers: p.flowers.map(kindOf),
    seatWind: seatWind(game, seat), roundWind: game.round,
    win: {
      kind: kindOf(tile), self: Boolean(source.self), robbed: Boolean(source.robbed),
      lastTile: Boolean(source.self) && !game.wall.length, kongs: source.self ? game.kongs : 0, first
    }
  });
}
const mayWin = (game, seat, source) => (scoreFor(game, seat, source)?.faan ?? -1) >= game.options.minFaan;

function turnActions(game) {
  const seat = game.turn;
  const p = game.players[seat];
  const list = [];
  const drew = game.drawn !== null || (seat === game.dealer && p.turns === 1 && !p.melds.length && !game.discarded);
  if (drew && mayWin(game, seat, { self: true })) list.push({ type: 'win' });
  if (drew && game.wall.length) { // not after 上 or 碰, nor without a tile to replace it
    const counts = countKinds(p.hand.map(kindOf));
    counts.forEach((n, kind) => { if (n === 4) list.push({ type: 'kong', kind }); });
    for (const m of p.melds) if (m.type === 'pong' && counts[kindOf(m.tiles[0])]) list.push({ type: 'kong', kind: kindOf(m.tiles[0]) });
  }
  const free = p.hand.filter((t) => !game.banned.includes(kindOf(t)));
  for (const tile of free.length ? free : p.hand) list.push({ type: 'discard', tile });
  return list;
}

function claimOptions(game, seat, tile, from) {
  const p = game.players[seat];
  const kind = kindOf(tile);
  const list = [];
  if (!p.passed.includes(kind) && mayWin(game, seat, { tile })) list.push({ type: 'win' });
  if (!game.wall.length) return list; // the last discard can only be won on
  if (p.letGo?.includes(kind) && bringsLiability(game, p, kind)) return list;
  const same = p.hand.filter((t) => kindOf(t) === kind);
  if (same.length === 3) list.push({ type: 'kong', kind });
  if (same.length >= 2) list.push({ type: 'pong' });
  if (seat === after(from) && kind < EAST) {
    const first = (k) => p.hand.find((t) => kindOf(t) === k);
    for (const [a, b] of [[kind - 2, kind - 1], [kind - 1, kind + 1], [kind + 1, kind + 2]]) {
      if (a < 0 || suitOf(a) !== suitOf(kind) || suitOf(b) !== suitOf(kind)) continue;
      const tiles = [first(a), first(b)];
      if (tiles.every((t) => t !== undefined)) list.push({ type: 'chow', tiles });
    }
  }
  return list;
}

export function actions(game, seat) {
  if (game.phase === 'turn') return seat === game.turn ? turnActions(game) : [];
  if (game.phase === 'flower') return seat === game.turn ? [{ type: 'flowerWin' }, { type: 'pass' }] : [];
  if (game.phase === 'claim' && game.claim.options[seat] && !game.claim.answers[seat]) return [...game.claim.options[seat], { type: 'pass' }];
  return [];
}

// ---- doing it ----

export function act(game, seat, action) {
  const chosen = actions(game, seat).find((a) => sameAction(a, action));
  if (!chosen) throw new Error(`Seat ${seat} cannot ${action?.type} now`);
  const events = [];
  if (game.phase === 'claim') answer(game, seat, chosen, events);
  else if (game.phase === 'flower') flowerChoice(game, seat, chosen, events);
  else if (chosen.type === 'discard') discard(game, seat, chosen.tile, events);
  else if (chosen.type === 'kong') ownKong(game, seat, chosen.kind, events);
  else finish(game, { seats: [seat], from: null, scores: [scoreFor(game, seat, { self: true })], tile: game.drawn }, events);
  return events;
}

function flowerChoice(game, seat, action, events) {
  const p = game.players[seat];
  const dealt = p.waitingFlowers; // flowers dealt at the start are already replaced
  p.waitingFlowers = false;
  if (action.type === 'flowerWin') {
    finish(game, { seats: [seat], from: null, scores: [scoreFlowers(p.flowers.length, game.flowerDraw ?? {})], tile: null, flowers: true }, events);
  } else if (dealt && seat === game.dealer) game.phase = 'turn';
  else draw(game, dealt ? 'front' : 'back', events);
}

function discard(game, seat, tile, events) {
  const p = game.players[seat];
  p.hand.splice(p.hand.indexOf(tile), 1);
  sortHand(p);
  p.discards.push(tile);
  p.passed.push(kindOf(tile)); // holding a hand that waits for it, this player has just let it go
  (p.letGo ??= []).push(kindOf(tile));
  game.drawn = null;
  game.banned = [];
  game.kongs = 0;
  game.discarded++;
  game.last = { seat, tile };
  events.push({ type: 'discard', seat, tile });
  ask(game, { type: 'discard', tile, from: seat }, (other) => claimOptions(game, other, tile, seat), events);
}

// Offers a tile to the other three, or carries on when nobody can use it.
function ask(game, claim, optionsFor, events) {
  const options = {};
  for (let i = 1; i < 4; i++) {
    const seat = after(claim.from, i);
    const list = optionsFor(seat);
    if (list.length) options[seat] = list;
  }
  // Somebody who draws by hand (byHand, set by the table server) is asked too, whether or not the tile is any use to them.
  const next = after(claim.from); const draws = claim.type === 'discard' && game.wall.length && game.byHand?.[next] ? next : null;
  if (draws !== null) options[draws] ??= [];
  game.claim = { ...claim, options, answers: {}, ...(draws !== null ? { draws } : {}) };
  game.phase = 'claim';
  settle(game, events);
}

// 食糊 comes before 碰 and 槓, which come before 上; of two winners, the one next in turn.
function rank(game, seat, type) {
  if (type === 'win') return game.options.multipleWins ? 100 : 100 - distance(game.claim.from, seat);
  return { kong: 50, pong: 50, chow: 10, pass: 0 }[type];
}

function answer(game, seat, action, events) {
  const p = game.players[seat];
  // 過水: after letting a winning tile go, the same tile cannot be won on before this player next draws.
  // It can still be called, unless that would make somebody liable (包自摸).
  if (action.type !== 'win' && game.claim.options[seat].some((a) => a.type === 'win')) p.passed.push(kindOf(game.claim.tile));
  if (action.type === 'pass' && game.claim.options[seat].length) (p.letGo ??= []).push(kindOf(game.claim.tile));
  game.claim.answers[seat] = action;
  settle(game, events);
}

function settle(game, events) {
  const { claim } = game;
  const answers = Object.entries(claim.answers).map(([seat, action]) => ({ seat: Number(seat), action, rank: rank(game, Number(seat), action.type) }));
  const best = Math.max(0, ...answers.map((a) => a.rank));
  const waiting = Object.keys(claim.options).map(Number).filter((seat) => !claim.answers[seat]);
  if (waiting.some((seat) => claim.options[seat].some((a) => {
    const r = rank(game, seat, a.type);
    return r > best || (a.type === 'win' && r === best);
  })) || (!best && waiting.length)) return;
  game.claim = null;
  const chosen = answers.filter((a) => a.rank === best && best > 0).sort((a, b) => distance(claim.from, a.seat) - distance(claim.from, b.seat));
  if (!chosen.length) { carryOn(game, claim, events); return; }
  if (chosen[0].action.type === 'win') {
    const robbed = claim.type === 'rob';
    finish(game, {
      seats: chosen.map((a) => a.seat), from: claim.from, tile: claim.tile, robbed,
      scores: chosen.map((a) => scoreFor(game, a.seat, { tile: claim.tile, robbed }))
    }, events);
    return;
  }
  takeTile(game, chosen[0].seat, chosen[0].action, claim, events);
}

function carryOn(game, claim, events) {
  if (claim.type === 'rob') completeKong(game, claim.from, claim.kind, events);
  else if (!game.wall.length) finish(game, null, events);
  else startTurn(game, after(claim.from), events);
}

function takeTile(game, seat, action, claim, events) {
  const p = game.players[seat];
  const kind = kindOf(claim.tile);
  const need = action.type === 'chow' ? action.tiles
    : p.hand.filter((t) => kindOf(t) === kind).slice(0, action.type === 'kong' ? 3 : 2);
  p.hand = p.hand.filter((t) => !need.includes(t));
  game.players[claim.from].discards.pop();
  if (bringsLiability(game, p, kind)) p.liable = claim.from;
  p.melds.push({ type: action.type, tiles: [...need, claim.tile].sort((a, b) => a - b), taken: claim.tile, from: claim.from });
  Object.assign(game, { turn: seat, phase: 'turn', drawn: null, kongs: 0, anyMeld: true });
  p.waitingFlowers = false;
  p.turns++;
  events.push({ type: action.type, seat, from: claim.from, tile: claim.tile, meld: p.melds.length - 1 });
  // Without 食換, the tile taken, or the one at the other end of the run, cannot go straight out.
  game.banned = game.options.swapCalls ? [] : [kind];
  if (action.type === 'chow' && !game.options.swapCalls) {
    const [a, b] = action.tiles.map(kindOf);
    if (b - a === 1) for (const other of [a - 1, b + 1]) if (other >= 0 && suitOf(other) === suitOf(kind)) game.banned.push(other);
  }
  if (action.type === 'kong') { game.banned = []; game.kongs = 1; draw(game, 'back', events); }
}

// 包自摸: whoever gives the fourth set on the table, or the third set of dragons, pays for all three
// if that player then draws the winning tile. A later one replaces an earlier one.
// A 暗槓 is one of the sets, but nobody gave it.
const bringsLiability = (game, p, kind) => game.options.liability
  && (p.melds.length === 3 || (kind >= RED && p.melds.filter((m) => kindOf(m.tiles[0]) >= RED).length === 2));

function ownKong(game, seat, kind, events) {
  const p = game.players[seat];
  const added = p.melds.some((m) => m.type === 'pong' && kindOf(m.tiles[0]) === kind);
  const tile = p.hand.findLast((t) => kindOf(t) === kind);
  events.push({ type: 'kongCall', seat, kind, added });
  // An added kong can be robbed; a 暗槓 only by 十三么.
  ask(game, { type: 'rob', tile, from: seat, kind }, (other) => {
    const q = game.players[other];
    if (q.passed.includes(kind) || !mayWin(game, other, { tile, robbed: true })) return [];
    if (!added && !isThirteenOrphans(countKinds([...q.hand.map(kindOf), kind]))) return [];
    return [{ type: 'win' }];
  }, events);
}

function completeKong(game, seat, kind, events) {
  const p = game.players[seat];
  const pong = p.melds.find((m) => m.type === 'pong' && kindOf(m.tiles[0]) === kind);
  const own = p.hand.filter((t) => kindOf(t) === kind);
  p.hand = p.hand.filter((t) => kindOf(t) !== kind);
  if (pong) Object.assign(pong, { type: 'kong', added: own[0], tiles: [...pong.tiles, own[0]].sort((a, b) => a - b) });
  else p.melds.push({ type: 'kong', tiles: own, from: null });
  sortHand(p);
  Object.assign(game, { turn: seat, drawn: null, anyMeld: true, kongs: game.kongs + 1 });
  events.push({ type: 'kong', seat, from: null, meld: pong ? p.melds.indexOf(pong) : p.melds.length - 1 });
  draw(game, 'back', events);
}

// ---- the end of a hand ----

function payments(game, seat, score, win) {
  const change = [0, 0, 0, 0];
  const base = pointsFor(score.faan);
  const others = SEATS.filter((s) => s !== seat);
  const pay = (from, points) => { change[from] -= points; change[seat] += points; };
  const { liable } = game.players[seat];
  if (win.robbed) pay(win.from, base * 3); // as if self-drawn, all on the player who made the kong
  else if (win.from === null) {
    if (liable !== null && !win.flowers) pay(liable, base * 3);
    else others.forEach((s) => pay(s, base));
  } else if (game.options.payment === 'half') others.forEach((s) => pay(s, s === win.from ? base : base / 2));
  else pay(win.from, base * 2);
  return change;
}

// win is null for 流局.
function finish(game, win, events) {
  game.phase = 'over';
  game.claim = null;
  const change = [0, 0, 0, 0];
  const winners = [];
  win?.seats.forEach((seat, i) => {
    const pay = payments(game, seat, win.scores[i], win);
    pay.forEach((points, s) => { change[s] += points; });
    winners.push({ seat, ...win.scores[i], points: pay[seat] });
  });
  change.forEach((points, s) => { game.scores[s] += points; });
  game.result = { winners, from: win?.from ?? null, tile: win?.tile ?? null, robbed: Boolean(win?.robbed), change };
  events.push({ type: 'over' });
}

export function nextHand(game) {
  if (game.phase !== 'over') throw new Error('The hand is not finished');
  const { winners } = game.result;
  const stays = winners.length ? winners.some((w) => w.seat === game.dealer) : game.options.dealerStaysOnDraw;
  if (stays) game.repeats++;
  else {
    game.repeats = 0;
    game.dealer = after(game.dealer);
    if (game.dealer === game.firstDealer) game.round++;
  }
  game.phase = game.round >= game.options.rounds ? 'end' : 'idle';
  if (game.phase === 'end') game.round = game.options.rounds - 1;
  return game;
}

// ---- what one player may see ----

export function view(game, seat) {
  const open = game.phase === 'over' || game.phase === 'end';
  const { options, firstDealer, dealer, round, repeats, hands, scores, phase, turn, last, result, firstThrow } = game;
  const seen = { seat, options, firstDealer, dealer, round, repeats, hands, scores, phase, actions: actions(game, seat) };
  if (!game.players) return structuredClone(seen);
  return structuredClone({
    ...seen, ...(firstThrow && hands === 1 ? { firstThrow } : {}), dice: game.dice, turn, last, result, wallLeft: game.wall.length,
    drawn: seat === turn || open ? game.drawn : null, ...(phase === 'claim' && game.claim.draws === seat && seen.actions.length ? { mayDraw: true } : {}),
    players: game.players.map((p, i) => ({
      hand: i === seat || open ? p.hand : null, count: p.hand.length, melds: p.melds, flowers: p.flowers, discards: p.discards
    })),
    ...(open ? { wall: game.wall } : {})
  });
}

// What one player may know of what happened: not the tiles others draw.
export const eventsFor = (events, seat) => events.map((e) => {
  if (e.type === 'draw' && e.seat !== seat) return { ...e, tile: null };
  if (e.type === 'flowers' && e.seat !== seat) return { ...e, got: e.got.map(() => null) };
  return e;
});
