// The 番數表 explains every hand, and its examples are worth what it says.
import assert from 'node:assert/strict'; import test from 'node:test';
import { scoreFlowers, scoreHand } from '../js/score.js';
import { FAAN_TABLE, faanHow, setLanguage } from '../js/text.js';
import { FLOWER, parse } from '../js/tiles.js';

const flower = (kind) => kind >= FLOWER;
const keys = FAAN_TABLE.flatMap(([faan, list]) => list.map((key) => [key, faan]));
test('every hand is explained in both languages', () => {
  for (const code of ['zh', 'en']) { setLanguage(code); for (const [key] of keys) assert.ok(faanHow(key)[0].length > 4, key); }
  setLanguage('zh');
});
for (const [key, faan] of keys.filter(([k]) => faanHow(k)[1])) test(`the example of ${key}`, () => {
  const sets = faanHow(key)[1].split(' ').map(parse); const all = sets.flat();
  if (key === 'eightFlowers') { assert.equal(all.length, 8); assert.equal(scoreFlowers(8).items[0][0], key); return; }
  const flowers = all.filter(flower); const rest = { seatWind: 0, roundWind: 3, flowers };
  if (key === 'ownFlower') { sets.forEach((two, seatWind) => assert.deepEqual(scoreHand({ hand: parse('123m456p234s678s55p'), ...rest, flowers: two, seatWind, win: { kind: 13 } }).items.find(([k]) => k === key), [key, 2])); return; }
  let hand = all.filter((k) => !flower(k)); const melds = [];
  if (key === 'fourKongs') { for (const s of sets.filter((x) => x.length === 4)) melds.push({ type: 'kong', kind: s[0] }); hand = sets.at(-1); }
  else if (hand.length < 14) hand.push(...parse(hand.length === 3 ? '123m456p234s55p' : '123m456p234s678s55p'));
  // Four pongs all drawn by oneself are 坎坎糊, so the others win on a discard.
  const self = ['hiddenPongs', 'nineGates'].includes(key); const got = scoreHand({ hand, melds, ...rest, win: { kind: self ? hand.at(-1) : hand[0], self } });
  assert.deepEqual(got.items.find(([k]) => k === key), [key, faan]);
});
