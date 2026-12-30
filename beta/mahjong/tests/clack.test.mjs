import assert from 'node:assert/strict';
import test from 'node:test';
import { KINDS, room, seeded, washing } from '../js/clack.js';

test('every knock is clean: no bad numbers, never too loud, silent at the end', () => {
  for (const rate of [44100, 48000]) {
    const random = seeded(3);
    for (const make of [...Object.values(KINDS), (r, x) => room(r, x)[0]]) for (let i = 0; i < 4; i++) {
      const out = make(rate, random);
      assert.ok(out.every(Number.isFinite)); assert.ok(out.every((x) => Math.abs(x) <= 1.001)); assert.ok(Math.abs(out.at(-1)) < .01);
    }
  }
});

test('washing keeps to its time and its sides', () => {
  const list = washing(2, seeded(8));
  assert.ok(list.length > 50 && list.length < 160, `${list.length} knocks`);
  for (const k of list) assert.ok(k.at >= 0 && k.at < 2 && Math.abs(k.pan) <= 1 && k.loud > 0 && k.loud < 1);
});
