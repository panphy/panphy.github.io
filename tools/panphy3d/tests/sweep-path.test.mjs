// What a sweep asks of the kernel, what is taken of one from a file, and the line it follows as a
// drawing: no packages needed.
//   node --test tools/panphy3d/tests/sweep-path.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { canOpen, cleanSweep, sweepOf } from '../js/sweep-path.js';
import * as G from '../js/geom.js';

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

// A hook: three sides of a rectangle.
const hook = { kind: 'line', pts: [[0, 0], [40, 0], [40, 30], [0, 30]] };

test('a sweep along a line has no closing side to leave out', () => {
  assert.equal(canOpen(hook), false);
  assert.deepEqual(sweepOf({ profile: hook }, null, { section: 'round', size: 6, open: true }), { path: { profile: hook }, section: 'round', size: 6 });
  assert.deepEqual(cleanSweep({ path: { profile: hook }, section: 'round', size: 5, open: true }, checks), { path: { profile: hook }, section: 'round', size: 5 });
});

test('a line is its outline alone: two ends, or closed, and no area', () => {
  assert.deepEqual(G.outline2d(hook), hook.pts);
  assert.deepEqual(G.partsOf({ profile: hook }), []);
  assert.deepEqual(G.rimOf({ profile: hook }), hook.pts);
  assert.deepEqual(G.profileCenter(hook), [20, 15]);
  assert.equal(G.profileLabel(hook), '110 mm');
  assert.equal(G.profileLabel({ ...hook, closed: true }), '140 mm');
  // A side that bows is an arc, drawn as short sides; the line still ends on its last point.
  const bowed = G.outline2d({ kind: 'line', pts: [[0, 0], [40, 0]], bulges: [20, 0] });
  assert.ok(bowed.length > 10);
  assert.deepEqual(bowed[bowed.length - 1], [40, 0]);
  assert.ok(bowed.every(([x, y]) => Math.abs(Math.hypot(x - 20, y) - 20) < 1e-9));
  // A curved stretch among its points.
  const curved = { kind: 'line', pts: [[0, 0], [10, 5], [20, 0], [30, 5], [40, 0]], runs: [[0, 4]] };
  assert.equal(G.outline2d(curved).length, 17);
  assert.notEqual(G.profileShape(hook), G.profileShape({ ...hook, closed: true }));
  // One curve all the way round a closed line is smooth where it closes: no corner at its start.
  const ring = Array.from({ length: 16 }, (_, k) => [20 * Math.cos((k * Math.PI) / 8), 20 * Math.sin((k * Math.PI) / 8)]);
  const drawn = G.outline2d({ kind: 'line', pts: ring, runs: [[0, 16]], closed: true });
  assert.equal(drawn.length, 64);
  assert.ok(drawn.every(([x, y]) => Math.abs(Math.hypot(x, y) - 20) < 0.1));
});

test('a line crosses itself only where its own sides do', () => {
  const zed = [[0, 0], [10, 0], [0, 10], [10, 10]];
  assert.equal(G.crossesItself(zed, false), false);
  assert.equal(G.crossesItself(zed), true); // closed, the side back to the start crosses the slant
  assert.equal(G.crossesItself([[0, 0], [10, 0], [5, 5], [5, -5]], false), true);
});

test('a line of straight sides and arcs has a knob on each point and each side', () => {
  const ids = (f) => G.profileKnobs(f).map((knob) => knob.id);
  assert.deepEqual(ids(hook), ['p0', 'p1', 'p2', 'p3', 'b0', 'b1', 'b2']);
  assert.deepEqual(ids({ ...hook, closed: true }), ['p0', 'p1', 'p2', 'p3', 'b0', 'b1', 'b2', 'b3']);
  // An end moves, and takes only its one side with it.
  assert.deepEqual(G.knobChange(hook, 'p3', [0, 40]).patch.pts, [[0, 0], [40, 0], [40, 30], [0, 40]]);
  assert.deepEqual(G.knobChange(hook, 'p0', [-10, 0]).patch.pts[0], [-10, 0]);
  // Dragged across another side, it would cross it.
  assert.deepEqual(G.knobChange(hook, 'p3', [20, -10]), { crossed: true });
  // A side bends into an arc, to the right of its way for a pull that way.
  assert.deepEqual(G.knobChange(hook, 'b0', [20, -5]).patch.bulges, [5, 0, 0, 0]);
  // With a curve among its points, it is scaled by the box around it.
  const curved = { kind: 'line', pts: [[0, 0], [10, 5], [20, 0]], runs: [[0, 2]] };
  assert.deepEqual(G.profileKnobs(curved, [0, 0, 20, 5]).map((knob) => knob.id), ['z0', 'z1', 'z2', 'z3']);
});

test('a line mirrored keeps its order, and its arcs bow to their mirrored side', () => {
  const bent = { kind: 'line', pts: [[0, 0], [40, 0], [40, 30]], bulges: [5, 0, 0] };
  assert.deepEqual(G.mirroredProfile(bent, -1, 1, [0, 0]), { kind: 'line', pts: [[0, 0], [-40, 0], [-40, 30]], bulges: [-5, 0, 0] });
  assert.deepEqual(G.scaledProfile(bent, 2, [0, 0]), { kind: 'line', pts: [[0, 0], [80, 0], [80, 60]], bulges: [10, 0, 0] });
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
