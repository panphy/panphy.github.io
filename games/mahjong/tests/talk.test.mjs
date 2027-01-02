// The speech bubbles: one closed line each, with the tail ending at the portrait, and every phrase in both languages.
import assert from 'node:assert/strict';
import test from 'node:test';
globalThis.Image = globalThis.Path2D = class { closePath() {} }; const { SAYINGS, box, oval } = await import('../js/talk.js'); const { FACES } = await import('../js/faces.js'); // nothing is drawn here
import { setLanguage, t } from '../js/text.js';

test('a bubble and its tail are one closed line', () => {
  for (const [w, tall] of [[90, 44], [150, 48], [220, 60]]) for (const x of [8, 30, w / 2, w - 30, w - 8]) for (const y of [-11, tall + 11]) for (const shape of [oval, box]) {
    if (shape === box && y < 0) continue;
    const line = shape(w, tall, [x, y]); assert.equal(line.match(/M/g).length, 1); assert.equal(line.match(/Z/g).length, 1); assert.match(line, /Z$/); assert.doesNotMatch(line, /NaN/);
    assert.ok(line.includes(`${x.toFixed(1)} ${y.toFixed(1)}`));
    const start = line.match(/^M([-\d.]+) ([-\d.]+)/); if (shape === oval) assert.ok(line.endsWith(`${start[1]} ${start[2]}Z`), 'the tail comes back to where the oval starts');
  }
});
test('every phrase has words and a face', () => {
  for (const [word, mood] of Object.entries(SAYINGS)) { assert.ok(FACES[mood]); for (const code of ['zh', 'en']) { setLanguage(code); assert.ok(t(`say_${word}`)); } }
});
