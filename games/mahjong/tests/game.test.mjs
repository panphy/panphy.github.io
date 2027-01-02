// Turns, calls, payment and the deal passing on, played on arranged walls.
import assert from 'node:assert/strict';
import test from 'node:test';
import { act, actions, deal, eventsFor, newGame, nextHand, view } from '../js/game.js';
import { refused } from '../js/help.js';
import { kindOf, parse, seededInt, shuffledWall } from '../js/tiles.js';
import { checkTable, playGame } from './simulate.mjs';

// Deals the hands written (the dealer's 14 first, then 13 each in order), then the draws, with `back` coming
// from the back of the wall. `left` cuts the wall to that many tiles after the draws and `back`.
function table({ hands, draws = '', back = '', options = {}, left = null, dealer = 0, round = 0 }) {
  const stock = new Map();
  for (let t = 0; t < 144; t++) stock.set(kindOf(t), [...(stock.get(kindOf(t)) ?? []), t]);
  const take = (kind) => { const tile = stock.get(kind).shift(); assert.notEqual(tile, undefined, `too many of kind ${kind}`); return tile; };
  const held = hands.map((h) => parse(h).map(take));
  held.forEach((h, i) => assert.equal(h.length, i ? 13 : 14, `hand ${i} has ${h.length}`));
  const wall = [];
  for (let i = 0; i < 3; i++) for (const h of held) wall.push(...h.slice(i * 4, i * 4 + 4));
  for (const h of held) wall.push(h[12]);
  wall.push(held[0][13]);
  const next = parse(draws).map(take);
  const last = parse(back).map(take);
  const rest = [...stock.values()].flat().sort((a, b) => a - b).filter((t) => t < 136);
  const flowers = [...stock.values()].flat().filter((t) => t >= 136);
  const middle = [...flowers, ...rest];
  const game = newGame(options, 0);
  game.dealer = dealer; game.round = round;
  deal(game, [...wall, ...next, ...middle, ...last.reverse()]);
  checkTable(game);
  if (left !== null) {
    const gone = game.wall.splice(next.length, game.wall.length - next.length - last.length); // only for tests of the wall's end
    while (game.wall.length < left) game.wall.splice(next.length, 0, gone.pop());
  }
  return game;
}
const has = (game, seat, type) => actions(game, seat).some((a) => a.type === type);
const types = (game, seat) => [...new Set(actions(game, seat).map((a) => a.type))].sort().join(' ');
const find = (game, seat, text) => { const kind = parse(text)[0]; return game.players[seat].hand.find((t) => kindOf(t) === kind); };
const drop = (game, seat, text) => act(game, seat, { type: 'discard', tile: find(game, seat, text) });
const does = (game, seat, type) => act(game, seat, actions(game, seat).find((a) => a.type === type));

// Dealer discards 5p; seat 2 can win on it with 混一色.
const HALF = '123p456p789p5p東東東';
const DEAL = '159m5p19s19p東南西北中發';
const FOUR = [DEAL, '147s258m369m南西北中', HALF, '147m2468s369m西北白'];

test('the dealer starts with 14 tiles, the others 13, and flowers are replaced', () => {
  for (let seed = 1; seed < 60; seed++) {
    const game = newGame({}, seed % 4);
    deal(game, shuffledWall(seededInt(seed)));
    checkTable(game);
    assert.equal(game.turn, seed % 4);
    game.players.forEach((p, s) => { assert.equal(p.hand.length, s === game.dealer ? 14 : 13); assert.ok(p.hand.every((t) => t < 136)); });
  }
});

test('上 is only for the next player, 碰 for anyone, and 碰 comes first', () => {
  const game = table({ hands: ['5m147p258s東東南南西西北', '46m147p258s南西北中發', '55m369p147s東中發白白', '46m258p369s西北中發白'] });
  drop(game, 0, '5m');
  assert.equal(types(game, 1), 'chow pass');
  assert.equal(types(game, 2), 'pass pong');
  assert.equal(types(game, 3), '');
  does(game, 1, 'chow');
  assert.equal(game.phase, 'claim'); // still waiting for seat 2
  does(game, 2, 'pong');
  assert.equal(game.turn, 2);
  assert.equal(game.players[0].discards.length, 0);
  assert.ok(!has(game, 2, 'kong'));
});

test('a chow waits only for those who could take the tile first', () => {
  const game = table({ hands: ['5m147p258s東東南南西西北', '46m147p258s南西北中發', '55m369p147s東中發白白', '46m258p369s西北中發白'] });
  drop(game, 0, '5m');
  does(game, 2, 'pass');
  does(game, 1, 'chow');
  assert.deepEqual([game.phase, game.turn], ['turn', 1]);
});

test('食換: the tile taken, or the other end of the run, cannot go straight out', () => {
  const game = table({ hands: ['4m147p258s東東南南西西北', '56m47m47p258s南西北發', '369m369p147s東中發白', '18m258p369s西北中發白'] });
  drop(game, 0, '4m');
  act(game, 1, actions(game, 1).find((a) => a.type === 'chow' && a.tiles.map(kindOf).join() === '4,5'));
  const out = new Set(actions(game, 1).map((a) => kindOf(a.tile)));
  assert.ok(!out.has(3) && !out.has(6) && out.has(12));
  assert.deepEqual(refused(view(game, 1)).map(kindOf), [3, 6], 'and the page shows which');
  assert.deepEqual(refused(view(game, 0)), [], 'only on the turn itself');
});

test('食換 as a house rule: anything may go out after 上 or 碰', () => {
  for (const type of ['chow', 'pong']) {
    const game = table({ hands: ['4m147p258s東東南南西西北', '56m47m47p258s南西北發', '44m69m369p147s東中發', '18m258p369s西北中發白'], options: { swapCalls: true } });
    drop(game, 0, '4m');
    const seat = type === 'chow' ? 1 : 2; if (type === 'chow') for (const s of [2, 3]) if (actions(game, s).length) act(game, s, { type: 'pass' });
    act(game, seat, actions(game, seat).find((a) => a.type === type));
    assert.equal(actions(game, seat).filter((a) => a.type === 'discard').length, game.players[seat].hand.length); assert.deepEqual(refused(view(game, seat)), []);
  }
});

test('食糊 on a discard: 全銃 and 半銃', () => {
  for (const [payment, change] of [['full', [-256, 0, 256, 0]], ['half', [-128, -64, 256, -64]]]) {
    const game = table({ hands: FOUR, options: { payment } });
    drop(game, 0, '5p');
    does(game, 2, 'win');
    assert.equal(game.result.winners[0].faan, 10); // the dealer's first discard: 地糊
    assert.deepEqual(game.result.change, change);
  }
});

// Plays quietly until the seat's turn number `n`, everyone discarding what they drew and passing every call.
function quiet(game, until) {
  for (let i = 0; i < 300 && !until(game); i++) {
    if (game.phase === 'claim') { const s = [0, 1, 2, 3].find((x) => actions(game, x).length); act(game, s, { type: 'pass' }); }
    else if (game.phase === 'turn') act(game, game.turn, { type: 'discard', tile: game.drawn ?? game.players[game.turn].hand.at(-1) });
    else break;
  }
}

test('the faan of an ordinary win, seat and round winds, and payment by the discarder', () => {
  const game = table({ hands: FOUR, draws: '9s 8s 8s 9s' });
  drop(game, 0, '北');
  quiet(game, (g) => g.phase === 'turn' && g.turn === 0 && g.players[0].turns === 2);
  drop(game, 0, '5p');
  does(game, 2, 'win');
  const w = game.result.winners[0];
  assert.deepEqual(Object.fromEntries(w.items), { halfFlush: 3, roundWind: 1, noFlowers: 1 });
  assert.deepEqual(game.result.change, [-48, 0, 48, 0]);
  assert.equal(w.points, 48);
});

test('too few faan: no 食糊 is offered', () => {
  const hands = [DEAL, '147s258m369m南西中白', '234s456m78p5p5p北北北', '147m2468s369m西發白'];
  const build = (minFaan) => { const g = table({ hands, draws: '3s 3s 3s 東', options: { minFaan } }); drop(g, 0, '南'); quiet(g, (x) => x.phase === 'turn' && x.turn === 0 && x.players[0].turns === 2); drop(g, 0, '9p'); return g; };
  assert.ok(!has(build(3), 2, 'win')); // 無花 makes one
  assert.ok(has(build(1), 2, 'win'));
});

test('two winners: the next in turn alone (截糊), or both (雙響)', () => {
  const hands = [DEAL, '123456789s5p南南南', '147m258s369m西北白中', HALF];
  const single = table({ hands });
  drop(single, 0, '5p');
  does(single, 3, 'win');
  assert.equal(single.phase, 'claim');
  does(single, 1, 'win');
  assert.deepEqual(single.result.winners.map((w) => w.seat), [1]);
  const both = table({ hands, options: { multipleWins: true } });
  drop(both, 0, '5p');
  does(both, 1, 'win');
  assert.equal(both.phase, 'claim');
  does(both, 3, 'win');
  assert.deepEqual(both.result.winners.map((w) => w.seat), [1, 3]);
  assert.deepEqual(both.result.change, [-512, 256, 0, 256]);
});

test('過水: a tile let go cannot be won on again before one\'s own turn', () => {
  const hands = ['159m5p19s19p東南西北中發', '147s258m369m5p南西北', HALF, '147m2468s369m西北白'];
  const game = table({ hands, draws: '9s8s8s9s9s' });
  drop(game, 0, '5p');
  act(game, 2, { type: 'pass' });
  assert.equal(game.turn, 1);
  drop(game, 1, '5p');
  assert.ok(!has(game, 2, 'win'));
  quiet(game, (g) => g.phase === 'turn' && g.turn === 2);
  assert.deepEqual(game.players[2].passed, []);
});

// Three players whose hands say little, for the one being tested: seat 1 waits for 5p.
const FIVE = ['123456789m東東東5p', '147s258m36p5p南西中發', '147p2468s369m發白白'];
const passAll = (game) => { while (game.phase === 'claim') act(game, [0, 1, 2, 3].find((s) => actions(game, s).length), { type: 'pass' }); };

test('a winning tile drawn and thrown cannot be won on when the next player follows with the same', () => {
  const game = table({ hands: ['159m9p19s南南西西北北中發', ...FIVE], draws: '5p中', options: { minFaan: 1 } });
  drop(game, 0, '9p'); passAll(game);
  assert.ok(has(game, 1, 'win'));
  drop(game, 1, '5p'); passAll(game);
  drop(game, 2, '5p');
  assert.ok(!has(game, 1, 'win'));
});

test('包自摸: a 暗槓 is one of the four sets, and a tile let go cannot then be called for the fourth', () => {
  const build = (liability) => {
    const game = table({ hands: ['159m5p19s南南西西北北中發', '123456789m東東東9s', '147s258m5p5p36p南西中', '147p2468s369m發白白'], draws: '5p', options: { liability } });
    const p = game.players[2]; const set = (kind, n, from) => ({ type: n === 4 ? 'kong' : 'pong', tiles: Array.from({ length: n }, (_, i) => kind * 4 + i), from });
    p.melds = [set(8, 4, null), set(20, 3, 3), set(21, 3, 3)];
    p.hand = [...p.hand.filter((t) => kindOf(t) === 13), ...p.hand.filter((t) => kindOf(t) > 27).slice(0, 2)];
    return game;
  };
  const game = build(true);
  drop(game, 0, '5p'); does(game, 2, 'pong');
  assert.equal(game.players[2].liable, 0);
  for (const liability of [true, false]) {
    const later = build(liability);
    drop(later, 0, '5p'); passAll(later);
    drop(later, 1, '5p');
    assert.equal(has(later, 2, 'pong'), !liability);
  }
});

test('自摸 is paid by all three', () => {
  const game = table({ hands: FOUR, draws: '9s5p' });
  drop(game, 0, '北');
  quiet(game, (g) => g.phase === 'turn' && g.turn === 2);
  does(game, 2, 'win'); // on the seat's first draw, which is nothing special
  assert.deepEqual(Object.fromEntries(game.result.winners[0].items), { halfFlush: 3, roundWind: 1, selfDraw: 1, noFlowers: 1 });
  assert.deepEqual(game.result.change, [-32, -32, 96, -32]);
});

test('天糊, but not after a concealed kong', () => {
  const heaven = table({ hands: ['123m456m789m5p5p東東東', ...['147s258p369p南西北中', '147s258p369s南西北中', '147s28p369s南西北中發']] });
  does(heaven, 0, 'win');
  assert.equal(heaven.result.winners[0].items[0][0], 'heaven');
  const after = table({ hands: ['1111m456m789m5p東東東', '147s258p369p南西北中', '147s258p369s南西北中', '147s28p369s南西北中發'], back: '5p' });
  does(after, 0, 'kong');
  does(after, 0, 'win');
  const faan = Object.fromEntries(after.result.winners[0].items);
  assert.equal(faan.heaven, undefined);
  assert.equal(faan.kongDraw, 2);
});

test('a flower drawn after a kong makes it an ordinary self-draw', () => {
  const game = table({ hands: ['1111m456m789m5p東東東', '147s258p369p南西北中', '147s258p369s南西北中', '147s28p369s南西北中發'], back: '春5p' });
  does(game, 0, 'kong');
  does(game, 0, 'win');
  const faan = Object.fromEntries(game.result.winners[0].items);
  assert.deepEqual([faan.kongDraw, faan.selfDraw, faan.ownFlower], [undefined, 1, 1]);
});

test('搶槓: an added kong can be robbed, and its maker pays for all three', () => {
  const game = table({
    hands: ['5p159m19s19p東南西北中發', '55p147s258m369m南西', '123p46p789p東東東北北', '147m2468s369m西北白'],
    draws: '9s8s8s5p'
  });
  drop(game, 0, '5p');
  assert.ok(has(game, 1, 'pong'));
  if (actions(game, 2).length) act(game, 2, { type: 'pass' });
  does(game, 1, 'pong');
  drop(game, 1, '西');
  quiet(game, (g) => g.phase === 'turn' && g.turn === 1 && g.players[1].hand.some((t) => kindOf(t) === 13));
  does(game, 1, 'kong');
  assert.ok(has(game, 2, 'win'));
  does(game, 2, 'win');
  assert.equal(game.result.from, 1);
  assert.ok(game.result.winners[0].items.some(([k]) => k === 'robKong'));
  const points = game.result.winners[0].points;
  assert.deepEqual(game.result.change, [0, -points, points, 0]);
  assert.equal(points % 3, 0);
});

test('letting 搶槓 go completes the kong, which draws from the back', () => {
  const game = table({ hands: ['5555p159m19s19p東南西', '147s258m369m南西北中', '123p46p789p東東東北北', '147m2468s369m西北白'], back: '9m' });
  const kong = actions(game, 0).find((a) => a.type === 'kong');
  act(game, 0, kong);
  assert.equal(game.phase, 'turn'); // a concealed kong cannot be robbed by an ordinary hand
  assert.deepEqual([game.players[0].melds[0].type, game.players[0].melds[0].from, kindOf(game.drawn)], ['kong', null, 8]);
});

test('十三么 may rob a concealed kong', () => {
  const game = table({ hands: ['中中中中159m18s28p東南西', '147s258m369m南西北7s', '19m19p19s東南西北發白白', '147m2468s369m西北8s'] });
  does(game, 0, 'kong');
  assert.equal(types(game, 2), 'pass win');
  does(game, 2, 'win');
  assert.deepEqual(game.result.winners[0].items.map(([key]) => key), ['thirteenOrphans']);
  assert.deepEqual(game.result.change, [-384, 0, 384, 0]);
});

test('包自摸: whoever gives the third dragon set pays for all three', () => {
  for (const liability of [true, false]) {
    const game = table({ hands: ['中發白19m19p19s東南西北2m', '147s258m369m南西北7s', '中中發發白白123m55p78s', '147m2468s369m西北8s'], draws: '9s9s9s9p9p9p', options: { liability } }); // no 白 comes up in between
    // 中 and 發 from the dealer, then 白 from the dealer too, seat 2 taking each in turn.
    drop(game, 0, '中'); does(game, 2, 'pong'); drop(game, 2, '5p');
    quiet(game, (g) => g.phase === 'turn' && g.turn === 0);
    drop(game, 0, '發'); does(game, 2, 'pong'); drop(game, 2, '5p');
    quiet(game, (g) => g.phase === 'turn' && g.turn === 0);
    drop(game, 0, '白'); does(game, 2, 'pong');
    assert.equal(game.players[2].liable, liability ? 0 : null);
    // Set the rest up to draw the winning tile.
    drop(game, 2, '8s');
    quiet(game, (g) => g.phase === 'turn' && g.turn === 1);
    act(game, 1, { type: 'discard', tile: game.drawn });
    while (game.phase === 'claim') { const s = [0, 1, 2, 3].find((x) => actions(game, x).length); act(game, s, { type: 'pass' }); }
    assert.equal(game.turn, 2);
    const i = game.wall.findIndex((t) => kindOf(t) === 24);
    [game.wall[i], game.players[2].hand[game.players[2].hand.indexOf(game.drawn)]] = [game.drawn, game.wall[i]];
    game.drawn = game.players[2].hand.find((t) => kindOf(t) === 24);
    does(game, 2, 'win');
    const { points } = game.result.winners[0];
    assert.deepEqual(game.result.change, liability ? [-points, 0, points, 0] : [-points / 3, -points / 3, points, -points / 3]);
  }
});

test('流局: the last discard can only be won on, then the deal passes, or stays if chosen', () => {
  for (const dealerStaysOnDraw of [false, true]) {
    const game = table({ hands: FOUR, options: { dealerStaysOnDraw }, left: 0 });
    drop(game, 0, '9m');
    assert.equal(game.phase, 'over');
    assert.deepEqual([game.result.winners.length, ...game.result.change], [0, 0, 0, 0, 0]);
    nextHand(game);
    assert.deepEqual([game.dealer, game.repeats, game.phase], dealerStaysOnDraw ? [0, 1, 'idle'] : [1, 0, 'idle']);
  }
});

test('海底撈月 is for drawing the last tile, not for the last discard', () => {
  const drawn = table({ hands: FOUR, draws: '9s5p', left: 2 });
  drop(drawn, 0, '北');
  drawn.anyMeld = true; // not the opening hand
  quiet(drawn, (g) => g.turn === 2 && g.phase === 'turn');
  does(drawn, 2, 'win');
  assert.ok(drawn.result.winners[0].items.some(([k]) => k === 'lastTile'));
  const thrown = table({ hands: FOUR, left: 0 });
  thrown.anyMeld = true;
  drop(thrown, 0, '5p');
  assert.equal(types(thrown, 2), 'pass win');
  does(thrown, 2, 'win');
  assert.ok(!thrown.result.winners[0].items.some(([k]) => k === 'lastTile'));
});

test('no kong without a tile left to replace it', () => {
  const game = table({ hands: ['5555p159m19s19p東南西', '147s258m369m南西北中', '147s258m369m南西北中', '147m2468s369m西北白'], left: 0 });
  assert.ok(!has(game, 0, 'kong'));
});

test('花糊: seven flowers win at once, or are let go for the eighth', () => {
  const build = () => { const g = table({ hands: FOUR }); g.players[1].flowers.push(...g.wall.splice(g.wall.findIndex((t) => t >= 136), 6)); drop(g, 0, '北'); return g; };
  const game = build();
  // seat 1 now draws the seventh
  const seventh = game.wall.findIndex((t) => t >= 136);
  assert.ok(seventh >= 0 || game.phase === 'flower');
  assert.equal(types(game, 1), 'flowerWin pass');
  const go = structuredClone(game);
  does(game, 1, 'flowerWin');
  assert.deepEqual([game.result.winners[0].faan, ...game.result.change], [3, -8, 24, -8, -8]);
  act(go, 1, { type: 'pass' });
  assert.equal(go.phase, 'turn');
  assert.equal(go.players[1].hand.length, 14);
  const off = table({ hands: FOUR, options: { flowerWins: false } });
  off.players[1].flowers.push(...off.wall.splice(off.wall.findIndex((t) => t >= 136), 6));
  drop(off, 0, '北');
  assert.equal(off.phase, 'turn');
});

test('the dealer stays after winning; the wind changes after all four have dealt', () => {
  const game = newGame({ rounds: 1 }, 2);
  const over = (winner) => { game.phase = 'over'; game.result = { winners: winner === null ? [] : [{ seat: winner }] }; nextHand(game); };
  over(2);
  assert.deepEqual([game.dealer, game.repeats, game.round], [2, 1, 0]);
  over(0); assert.deepEqual([game.dealer, game.repeats], [3, 0]);
  over(null); assert.equal(game.dealer, 0);
  over(1); assert.equal(game.dealer, 1);
  over(0); assert.deepEqual([game.dealer, game.phase], [2, 'end']);
  const full = newGame({}, 0);
  for (let i = 0; i < 4; i++) { full.phase = 'over'; full.result = { winners: [] }; nextHand(full); }
  assert.deepEqual([full.round, full.dealer, full.phase], [1, 0, 'idle']);
});

test('a player is never sent what others hold', () => {
  const random = seededInt(5);
  const game = newGame();
  const events = deal(game, shuffledWall(random));
  for (let moves = 0; game.phase !== 'over' && moves < 60; moves++) {
    const asked = [0, 1, 2, 3].filter((s) => actions(game, s).length);
    for (let seat = 0; seat < 4; seat++) {
      const seen = view(game, seat);
      seen.players.forEach((p, i) => { if (i !== seat) assert.equal(p.hand, null); });
      assert.equal(seen.wall, undefined);
      assert.equal(seen.claim, undefined);
      if (seat !== game.turn) assert.equal(seen.drawn, null);
      for (const e of eventsFor(events, seat)) if (e.seat !== seat && e.type === 'draw') assert.equal(e.tile, null);
    }
    const seat = asked[random(asked.length)];
    const list = actions(game, seat);
    events.splice(0, events.length, ...act(game, seat, list[random(list.length)]));
  }
});

test('a 暗槓 is open to everyone', () => {
  const game = table({ hands: ['5555p159m19s19p東南西', '147s258m369m南西北中', '147s258m369m南西北中', '147m2468s369m西北白'], back: '2m' });
  const events = does(game, 0, 'kong');
  assert.equal(eventsFor(events, 1)[0].kind, 13);
  assert.deepEqual(view(game, 1).players[0].melds[0].tiles.map(kindOf), [13, 13, 13, 13]);
});

test('actions that are not offered are refused', () => {
  const game = table({ hands: FOUR });
  assert.throws(() => act(game, 1, { type: 'discard', tile: game.players[1].hand[0] }));
  assert.throws(() => act(game, 0, { type: 'win' }));
  assert.throws(() => act(game, 0, { type: 'discard', tile: game.players[1].hand[0] }));
  assert.throws(() => act(game, 0, null));
});

test('whole games by computer players and by random moves keep to the rules', () => {
  playGame(101);
  playGame(102, { minFaan: 1, multipleWins: true, payment: 'half', dealerStaysOnDraw: true, rounds: 1 });
  const anything = (seen, random) => seen.actions[random(seen.actions.length)];
  for (let seed = 1; seed <= 12; seed++) playGame(seed, { minFaan: 1, multipleWins: seed % 2 === 0, payment: seed % 3 ? 'full' : 'half' }, { pick: anything });
});
