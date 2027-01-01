import test from 'node:test';
import assert from 'node:assert/strict';
import { act, actions, deal, newGame, nextHand, startGame, view } from '../js/game.js';
import { TURNS, countedTo, opening, rollDice } from '../js/open.js';
import { SIDES, rotate, throwDice } from '../js/dice.js';
import { createWash } from '../js/wash.js';
import { seededInt } from '../js/tiles.js';

const source = (seed) => { const r = seededInt(seed); return () => r(1e6) / 1e6; };

test('the dice choose the wall and the pair the tiles are taken from', () => {
  // The dealer's own wall for 5, 9, 13 and 17, then round to the right.
  for (const [total, seat] of [[5, 0], [9, 0], [13, 0], [17, 0], [6, 1], [18, 1], [3, 2], [11, 2], [4, 3], [16, 3]]) assert.equal(opening([total, 0, 0], 0).seat, seat);
  assert.equal(opening([5, 0, 0], 0).first, 10); // five pairs are left at the right of the dealer's wall
  assert.equal(opening([2, 2, 4], 0).first, 36 + 16); // eight: the wall on the left, from its ninth pair
  assert.equal(opening([2, 2, 4], 2).seat, 1);
  assert.equal(opening([6, 6, 6], 0).first, 0); // the whole wall on the right is counted, so the next one opens
});

test('the count, to the right, ends at the first dealer, and each seat is about as likely', () => {
  assert.equal(countedTo(0, [1, 1, 1]), 2); assert.equal(countedTo(2, [1, 1, 1]), 0); assert.equal(countedTo(1, [4, 4, 1]), 1); // nine comes back to the first
  const r = seededInt(11); const times = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) { const game = startGame({}, i % 4, r); assert.equal(game.firstThrow.seat, i % 4); assert.equal(game.dealer, countedTo(i % 4, game.firstThrow.dice)); times[game.dealer]++; }
  assert.ok(times.every((n) => n > 880 && n < 1120), times.join());
});

test('the throw for the dealer is shown with the first hand of a game and no other', () => {
  const game = startGame({ flowerWins: false }, 3, seededInt(3)); const { firstThrow } = game; assert.equal(game.dealer, game.firstDealer);
  deal(game); assert.deepEqual(view(game, 2).firstThrow, firstThrow);
  while (game.phase !== 'over') { const seat = [0, 1, 2, 3].find((s) => actions(game, s).length); const may = actions(game, seat); act(game, seat, may.find((a) => a.type === 'pass') ?? may.find((a) => a.type === 'discard')); }
  nextHand(game); deal(game); assert.equal('firstThrow' in view(game, 2), false);
});

test('tiles are taken in the order the rules deal them', () => {
  const game = newGame({}, 2); deal(game, Array.from({ length: 144 }, (_, i) => i), [1, 2, 3]);
  const taken = [[], [], [], []]; for (const { k, tiles } of TURNS) taken[(2 + k) % 4].push(...tiles);
  game.players.forEach((p, seat) => assert.deepEqual(p.hand, taken[seat].sort((a, b) => a - b)));
  assert.deepEqual(view(game, 1).dice, [1, 2, 3]);
});

test('dice roll every number', () => {
  const r = seededInt(5); const seen = new Set(Array.from({ length: 200 }, () => rollDice(r)).flat());
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5, 6]);
});

test('thrown dice come to rest flat, apart, in the clear, with the right numbers up', () => {
  const box = [-.13, .13, -.03, .11]; const size = .019;
  for (let seed = 0; seed < 60; seed++) {
    const random = source(seed); const values = rollDice(seededInt(seed)); const from = [[0, -.02], [.12, .04], [0, .10], [-.12, .04]][seed % 4];
    const { frames, knocks } = throwDice(values, { size, from, to: [0, .04], box, random });
    assert.ok(frames.length > 25 && frames.length <= 139 && knocks.length > 2, `${seed}: ${frames.length}`);
    const last = frames.at(-1);
    last.forEach(({ p, q }, i) => {
      assert.ok(rotate(q, SIDES[values[i]])[2] > .999); assert.ok(Math.abs(p[2] - size / 2) < size * .03);
      assert.ok(p[0] > box[0] + size && p[0] < box[1] - size && p[1] > box[2] + size && p[1] < box[3] - size);
      for (const other of last.slice(i + 1)) assert.ok(Math.hypot(p[0] - other.p[0], p[1] - other.p[1]) > size * 1.25);
    });
  }
});

test('every tile lies face down when the washing ends', () => {
  for (let seed = 1; seed < 4; seed++) {
    const wash = createWash({ w: .0201, h: .0267, box: [-.29, .29, -.115, .195], random: source(seed) });
    for (let i = 0; i < 60; i++) wash.step(1 / 60);
    assert.ok(wash.tiles.some((t) => t.up === 1)); wash.rest(); for (let i = 0; i < 27; i++) wash.step(1 / 60);
    assert.ok(wash.tiles.every((t) => t.up === 0));
  }
});
