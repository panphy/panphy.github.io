// The hints shown to the player: what the hand is waiting for, how many are left and what they are worth.
import assert from 'node:assert/strict';
import test from 'node:test';
import { choose } from '../js/bot.js';
import { act, actions, deal, newGame, view } from '../js/game.js';
import { tooCheap, waiting } from '../js/help.js';
import { kindOf, nameOf, parse, seededInt, shuffledWall } from '../js/tiles.js';

// Tiles by name, taking the first copy of each kind that is still free.
function dealer() {
  const used = new Set();
  return (text) => parse(text).map((kind) => { const at = kind < 34 ? [0, 1, 2, 3].map((n) => kind * 4 + n) : [136 + kind - 34]; const tile = at.find((x) => !used.has(x)); used.add(tile); return tile; });
}
const player = (more = {}) => ({ hand: null, count: 13, melds: [], discards: [], flowers: [], ...more });
const table = (me, others = [{}, {}, {}], more = {}) => ({ seat: 0, dealer: 0, round: 0, actions: [], options: { minFaan: 3 }, players: [player(me), ...others.map(player)], ...more });
const read = (list) => Object.fromEntries(list.map((w) => [nameOf(w.kind), [w.left, w.faan]]));

test('a two-sided wait counts the tiles in sight', () => {
  const take = dealer(); const hand = take('123456789m23m55m');
  const seen = table({ hand, flowers: take('夏') }, [{ discards: take('14m') }, { discards: take('4m') }, {}]);
  const found = read(waiting(seen, hand));
  assert.equal(found['一萬'][0], 2); assert.equal(found['四萬'][0], 1);
  assert.ok(found['一萬'][1] >= 7, 'one suit is worth at least 7 faan');
});

test('tiles in open sets are in sight, face-down ones are not', () => {
  const take = dealer(); const hand = take('東東南南');
  const melds = ['111m', '999m', '999p'].map((x) => ({ type: 'pong', tiles: take(x), concealed: false }));
  const seen = table({ hand, melds }, [{ melds: [{ type: 'kong', tiles: [null, null, null, null], concealed: true }], discards: take('東') }, {}, {}]);
  const found = read(waiting(seen, hand));
  assert.deepEqual(Object.keys(found).sort(), ['東', '南'].sort());
  assert.equal(found['東'][0], 1); assert.equal(found['南'][0], 2);
});

test('no hint for a hand that is not ready', () => {
  const take = dealer(); const hand = take('147m258p369s東南西北');
  assert.deepEqual(waiting(table({ hand }), hand), []);
});

test('a complete hand below the minimum is called too cheap', () => {
  const take = dealer(); const hand = take('123456m234p678s99s');
  assert.equal(tooCheap(table({ hand })), true);
  assert.equal(tooCheap(table({ hand }, undefined, { actions: [{ type: 'win' }] })), false);
});

test('in real games the hint agrees with what the rules allow', () => {
  let checked = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const r = seededInt(seed); const g = newGame({}, r(4)); deal(g, shuffledWall(r));
    for (let i = 0; i < 900 && g.phase !== 'over'; i++) {
      const seat = [0, 1, 2, 3].find((x) => actions(g, x).length); const seen = view(g, seat);
      if (g.phase === 'claim' && seen.actions.some((a) => a.type === 'win') && seen.last) {
        const kind = kindOf(g.claim.tile); // with 搶槓, not the last discard
        const hint = waiting(seen, seen.players[seat].hand).find((w) => w.kind === kind);
        assert.ok(hint, `seed ${seed}: ${nameOf(kind)} wins but was not shown`);
        checked++;
      }
      act(g, seat, choose(seen, r));
    }
  }
  assert.ok(checked > 10, `only ${checked} wins met`);
});
