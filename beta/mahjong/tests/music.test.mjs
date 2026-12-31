import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { TUNES, shuffled } from '../js/music.js'; import { seeded } from '../js/clack.js';

test('every tune plays before any comes again, and none twice in a row', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const draw = shuffled(seeded(seed)); let last = null;
    for (let round = 0; round < 8; round++) { const four = TUNES.map(() => draw()); assert.deepEqual([...four].sort(), [...TUNES].sort()); for (const name of four) { assert.notEqual(name, last); last = name; } }
  }
});
test('each tune can come first', () => { const first = new Set(); for (let seed = 1; seed <= 100; seed++) first.add(shuffled(seeded(seed))()); assert.equal(first.size, TUNES.length); });
test('each tune and its flourish are there', () => { for (const name of TUNES) for (const file of [name, `win-${name}`]) assert.ok(existsSync(new URL(`../audio/${file}.mp3`, import.meta.url)), file); });
