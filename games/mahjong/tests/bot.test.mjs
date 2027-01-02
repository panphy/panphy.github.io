// How well the computer players play, one level against another.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS, choose } from '../js/bot.js';
import { playGame } from './simulate.mjs';

// Hands won by two players of each level at one table.
function wins(one, two, games) {
  const won = { [one]: 0, [two]: 0 };
  for (let i = 0; i < games; i++) {
    const seats = i % 2 ? [one, two, one, two] : [two, one, two, one];
    playGame(500 + i, { rounds: 1 }, { pick: (seen, random) => choose(seen, random, seats[seen.seat]), onOver: ({ result }) => result.winners.forEach((w) => { won[seats[w.seat]]++; }) });
  }
  return [won[one], won[two]];
}

test('each level is clearly weaker than the next', () => {
  assert.deepEqual(LEVELS, ['easy', 'normal', 'hard']);
  for (const [one, two] of [['easy', 'normal'], ['normal', 'steady']]) { const [a, b] = wins(one, two, 40); assert.ok(a * 1.15 < b, `${one} ${a}, ${two} ${b}`); }
});

test('whoever stands in for a person is never careless', () => {
  const never = () => assert.fail('left to chance');
  for (const minFaan of [1, 3]) playGame(7, { rounds: 1, minFaan }, { pick: (seen) => choose(seen, never, 'steady') });
});
