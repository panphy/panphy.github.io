import assert from 'node:assert/strict';
import test from 'node:test';
import { KINDS, room, seeded } from '../js/clack.js';
import { createWash } from '../js/wash.js';

test('every knock is clean: no bad numbers, never too loud, silent at the end', () => {
  for (const rate of [44100, 48000]) {
    const random = seeded(3);
    for (const make of [KINDS.tile, KINDS.board, KINDS.slam, (r, x) => room(r, x)[0]]) for (let i = 0; i < 4; i++) {
      const out = make(rate, random);
      assert.ok(out.every(Number.isFinite)); assert.ok(out.every((x) => Math.abs(x) <= 1.001)); assert.ok(Math.abs(out.at(-1)) < .01);
    }
  }
});

test('washing never pushes tiles through one another, and leaves them on the table face down', () => {
  const box = [-.29, .29, -.085, .165]; const w = .02; const h = .0265;
  const wash = createWash({ w, h, box, random: seeded(8) }); let bumps = 0;
  for (let i = 0; i < 160; i++) bumps += wash.step(1 / 60).length;
  assert.equal(wash.tiles.length, 144); assert.ok(bumps > 200);
  for (const t of wash.tiles) assert.ok(t.x > box[0] && t.x < box[1] && t.y > box[2] && t.y < box[3]);
  let close = 0; // two middles nearer than the short side means one lies inside the other
  wash.tiles.forEach((p, i) => wash.tiles.slice(i + 1).forEach((q) => { if (Math.hypot(p.x - q.x, p.y - q.y) < w * .93) close++; }));
  assert.equal(close, 0); assert.ok(wash.tiles.filter((t) => t.up === 0).length > 110);
});
