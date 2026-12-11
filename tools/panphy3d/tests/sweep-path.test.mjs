// What a sweep asks of the kernel, and what is taken of one from a file: no packages needed.
//   node --test tools/panphy3d/tests/sweep-path.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { canOpen, cleanSweep, sweepOf } from '../js/sweep-path.js';

const poly = { kind: 'poly', pts: [[0, 0], [40, 0], [40, 30]] };
const ring = { kind: 'circle', cx: 0, cy: 0, r: 20 };
// Stand-ins for the app's own checks of a drawing.
const checks = { cleanProfile: (f) => (f && typeof f.kind === 'string' ? f : null), cleanWall: (w) => (w && w.t > 0 ? { t: w.t, out: w.out === true } : null), walled: ['rect', 'circle', 'poly', 'free'] };

test('only a polygon or a freehand outline can be followed without its closing side', () => {
  assert.equal(canOpen(poly), true);
  assert.equal(canOpen({ kind: 'free', pts: [] }), true);
  assert.equal(canOpen(ring), false);
  assert.equal(canOpen({ kind: 'rect', cx: 0, cy: 0, w: 1, h: 1 }), false);
});

test('a sweep asks for a round or square section of a size, or for a drawn one', () => {
  const choice = { section: 'square', size: 6, open: true };
  assert.deepEqual(sweepOf({ profile: poly, plane: {}, wall: { t: 1 } }, null, choice), { path: { profile: poly }, section: 'square', size: 6, open: true });
  // A circle has no closing side to leave out, and a drawn section has no size of the card's.
  assert.deepEqual(sweepOf({ profile: ring }, null, choice), { path: { profile: ring }, section: 'square', size: 6 });
  assert.deepEqual(sweepOf({ profile: ring }, { profile: poly, wall: { t: 1, out: false }, plane: {} }, { ...choice, open: false }),
    { path: { profile: ring }, section: { profile: poly, wall: { t: 1, out: false } } });
});

test('a sweep from a file is checked before it is used', () => {
  assert.deepEqual(cleanSweep({ path: { profile: poly }, section: 'round', size: 5, open: true, extra: 1 }, checks), { path: { profile: poly }, section: 'round', size: 5, open: true });
  assert.deepEqual(cleanSweep({ path: { profile: ring }, section: 'round', size: 5, open: true }, checks), { path: { profile: ring }, section: 'round', size: 5 });
  assert.deepEqual(cleanSweep({ path: { profile: ring }, section: { profile: poly, wall: { t: 2, out: true } } }, checks), { path: { profile: ring }, section: { profile: poly, wall: { t: 2, out: true } } });
  // A wall on a section that cannot have one is dropped.
  assert.deepEqual(cleanSweep({ path: { profile: ring }, section: { profile: { kind: 'text' }, wall: { t: 2 } } }, checks), { path: { profile: ring }, section: { profile: { kind: 'text' } } });
  for (const bad of [null, {}, { path: {}, section: 'round', size: 5 }, { path: { profile: poly }, section: 'round' }, { path: { profile: poly }, section: 'round', size: -1 },
    { path: { profile: poly }, section: 'star', size: 5 }, { path: { profile: poly }, section: { profile: null } }]) assert.equal(cleanSweep(bad, checks), null);
});
