// Placing objects by other objects (boxCatch, boxGaps and spreadShifts in geom.js): where a moved
// box catches, the gaps beside it, and Spread's equal gaps.
//   node --test tools/panphy3d/tests/placing.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { boxCatch, boxGaps, spreadShifts } from '../js/geom.js';

const A = [-40, -10, 0, -20, 10, 20]; // 20 mm cubes on the bed
const box = (x, y, z = 0, s = 20) => [x - s / 2, y - s / 2, z, x + s / 2, y + s / 2, z + s];
const BED = [[0, 0, [1]], [1, 0, [1]], [2, 0, [0]]];

test('a side within reach catches on the side of another, touching or flush', () => {
  const b = box(0, 0);
  // Moved 9.3 left, its left side is 0.7 short of touching A's right side; 0.6 forward of flush in y.
  const { offset, caught } = boxCatch(b, [A], [-9.3, -0.6, 0], [0, 1], 1);
  assert.deepEqual(offset, [-10, 0, 0]);
  assert.deepEqual(caught.map((c) => [c.axis, c.value]), [[0, -20], [1, -10]]);
  assert.equal(caught[0].box, A);
});

test('out of reach nothing catches, and only the axes asked for', () => {
  const b = box(0, 0);
  assert.deepEqual(boxCatch(b, [A], [-5, 3, 0], [0, 1], 1), { offset: [-5, 3, 0], caught: [] });
  assert.deepEqual(boxCatch(b, [A], [-9.5, -0.5, 0], [1], 1).offset, [-9.5, 0, 0]);
});

test('the middle catches on the middle of another or of the bed, the bottom on a top or the bed', () => {
  const b = box(50, 30, 0, 10);
  const mid = boxCatch(b, [A], [0, -29.6, 0], [1], 1);
  assert.deepEqual(mid.offset, [0, -30, 0]); // its middle, y 30, on A's middle, y 0 (A's sides are at ±10)
  const bed = boxCatch(b, [], [-49.2, 0, 0], [0, 1], 1, BED);
  assert.deepEqual(bed.offset, [-50, 0, 0]);
  assert.equal(bed.caught[0].box, null);
  const up = boxCatch(b, [A], [0, 0, 20.4], [2], 1, BED);
  assert.deepEqual(up.offset, [0, 0, 20]); // its underside on A's top
  assert.deepEqual(boxCatch(b, [A], [0, 0, 0.4], [2], 1, BED).offset, [0, 0, 0]);
});

test('of two as near, the nearer box catches', () => {
  const b = box(0, 0);
  const near = box(30, 0);
  const far = box(30, 200);
  const { caught } = boxCatch(b, [far, near], [9.5, 0, 0], [0], 1);
  assert.equal(caught[0].box, near);
});

test('gaps are to the nearest box beside it along x and along y, each once', () => {
  const b = box(0, 0);
  const right = box(35, 5);
  const further = box(60, 0);
  const behind = box(2, 28);
  const above = box(0, -40, 30); // in front, but higher than the box: not beside it
  const gaps = boxGaps(b, [right, further, behind, above]);
  assert.deepEqual(gaps.map((g) => [g.axis, g.way, g.value]), [[0, 1, 15], [1, 1, 8]]);
  // The gap runs between the two sides, through the middle of where they face each other.
  assert.deepEqual(gaps[0].from, [10, 2.5, 10]);
  assert.deepEqual(gaps[0].to, [25, 2.5, 10]);
});

test('touching boxes have a gap of 0, and overlapping ones none', () => {
  assert.deepEqual(boxGaps(box(0, 0), [box(-20, 0)]).map((g) => [g.axis, g.way, g.value]), [[0, -1, 0]]);
  assert.deepEqual(boxGaps(box(0, 0), [box(-15, 0)]), []);
});

test('Spread leaves equal gaps, in the order along the axis, the two at the ends staying', () => {
  const list = [{ id: 'c', box: box(70, 0, 0, 10) }, { id: 'a', box: box(0, 0) }, { id: 'b', box: box(20, 0, 0, 10) }];
  // From x 10 to x 65 there are 55 mm, of which b takes 10: gaps of 22.5 each side of it.
  assert.deepEqual([...spreadShifts(list, 0)].sort(), [['a', 0], ['b', 17.5], ['c', 0]]);
  assert.deepEqual([...spreadShifts(list.slice(0, 2), 0)].sort(), [['a', 0], ['c', 0]]);
});
