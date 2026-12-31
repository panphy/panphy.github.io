import test from 'node:test'; import assert from 'node:assert/strict';
import { neighbors, playerName, setLanguage, setPeople } from '../js/text.js';

test('four different neighbors sit down, the same ones for the same seed', () => {
  const met = new Set();
  for (let seed = 0; seed < 5000; seed++) {
    const four = neighbors(seed); assert.deepEqual(four, neighbors(String(seed))); assert.equal(four.length, 4);
    for (const lang of [0, 1]) assert.equal(new Set(four.map((p) => p[lang])).size, 4, `${seed}: ${four}`);
    assert.equal(new Set(four.map((p) => p[0][0])).size, 4); assert.equal(new Set(four.map((p) => p[0].slice(1))).size, 4);
    for (const [zh, en] of four) { assert.match(zh, /^\p{Script=Han}{2,3}$/u); assert.match(en, /^((Mrs|Mr)\. |Uncle |Auntie )?[A-Z][a-z]+$/); met.add(zh); }
  }
  assert.equal(met.size, 12 * 4 + 8 * 2 + 8 * 3); // everyone turns up in time
});

test('everyone at a table with friends sees the same computer players', () => {
  setLanguage('zh'); const four = neighbors('1204').map((p) => p[0]);
  setPeople(['Ann', 1, 'Bo', 3], '1204'); assert.deepEqual([1, 2, 3].map(playerName), [four[1], 'Bo', four[3]]);
  setPeople(['Bo', 3, 'Ann', 1], '1204'); assert.deepEqual([1, 2, 3].map(playerName), [four[3], 'Ann', four[1]]);
  setPeople(null, 7); assert.deepEqual([0, 1, 2, 3].map(playerName), ['你', ...neighbors(7).slice(1).map((p) => p[0])]);
});
