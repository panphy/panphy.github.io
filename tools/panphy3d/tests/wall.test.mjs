// Outlines moved in and out by a wall's thickness (js/wall.js), without the kernel.
import assert from 'node:assert/strict';
import test from 'node:test';
import { movedOutline } from '../js/wall.js';

const line = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { kind: 'line', at: (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], way: () => [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
};
const polygon = (pts) => pts.map((p, i) => line(p, pts[(i + 1) % pts.length]));
// A closed curve by its point at an angle, its way there from two points close by.
const curve = (point) => [{
  kind: 'curve',
  at: (u) => point(u * 2 * Math.PI),
  way: (u) => { const [a, b] = [-1e-5, 1e-5].map((h) => point(u * 2 * Math.PI + h)); const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
}];
const polar = (d) => curve((a) => [d(a) * Math.cos(a), d(a) * Math.sin(a)]);
const backwards = (outline) => outline.map(({ kind, at, way }) => ({ kind, at: (u) => at(1 - u), way: (u) => way(1 - u).map((v) => -v) })).reverse();
const kinds = (loops) => loops.map(({ sides }) => sides.map(({ kind }) => kind).join(' '));
const close = (got, want, by = 1e-3) => assert.ok(Math.abs(got - want) <= by * Math.abs(want), `${got} is not ${want}`);

test('an outline with no bend tighter than the wall moves whole', () => {
  const [out] = movedOutline(curve((a) => [5 * Math.cos(a), 5 * Math.sin(a)]), 2, true);
  assert.deepEqual(kinds([out]), ['ring']);
  close(out.area, Math.PI * 49);
  close(movedOutline(curve((a) => [5 * Math.cos(a), 5 * Math.sin(a)]), 2, false)[0].area, Math.PI * 9);
});

test('corners are rounded where they open and sharp where they close', () => {
  const square = polygon([[0, 0], [10, 0], [10, 10], [0, 10]]);
  const [out] = movedOutline(square, 2, true);
  assert.equal(out.sides.filter(({ kind }) => kind === 'arc').length, 4);
  close(out.area, 180 + Math.PI * 4);
  const [inside] = movedOutline(square, 2, false);
  assert.deepEqual(kinds([inside]), ['line line line line']);
  close(inside.area, 36);
  assert.deepEqual(movedOutline(square, 5.5, false), []);
});

test('a hollow that curves more tightly than the wall is thick closes to a corner', () => {
  const lobes = polar((a) => 4 + 1.2 * Math.cos(3 * a));
  assert.deepEqual(kinds(movedOutline(lobes, 0.9, true)), ['ring']);
  for (const by of [1, 1.5, 5]) {
    const [loop, ...rest] = movedOutline(lobes, by, true);
    assert.equal(rest.length, 0);
    assert.deepEqual(kinds([loop]), ['curve curve curve']);
    // The corners lie on the lines the hollows are even about, at 60, 180 and 300 degrees.
    for (const { pts: [[x, y]] } of loop.sides) assert.ok(Math.abs(Math.sin(3 * Math.atan2(y, x))) < 1e-6);
  }
});

test('a neck moved in parts the outline in two, and a gap moved out leaves a hole', () => {
  const neck = polar((a) => 6 + 4.5 * Math.cos(2 * a));
  assert.equal(movedOutline(neck, 1, false).length, 1);
  const halves = movedOutline(neck, 2, false);
  assert.equal(halves.length, 2);
  close(halves[0].area, halves[1].area);
  // A square ring with a gap 1 wide in one side, and a room 6 wide behind it.
  const ring = polygon([[0, 0], [10, 0], [10, 10], [5.5, 10], [5.5, 8], [8, 8], [8, 2], [2, 2], [2, 8], [4.5, 8], [4.5, 10], [0, 10]]);
  const [round, hole] = movedOutline(ring, 1, true);
  assert.ok(round.area > 0 && hole.area < 0);
  close(hole.area, -16, 1e-2);
});

test('the loops run the way the outline does', () => {
  const signed = ({ sides }) => { const pts = sides.flatMap((side) => side.pts.slice(0, -1)); return pts.reduce((sum, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return sum + x * v - u * y; }, 0); };
  const lobes = polar((a) => 4 + 1.2 * Math.cos(3 * a));
  assert.ok(signed(movedOutline(lobes, 1.5, true)[0]) > 0);
  const [loop] = movedOutline(backwards(lobes), 1.5, true);
  assert.ok(signed(loop) < 0);
  loop.sides.forEach(({ pts }, i) => assert.deepEqual(pts[pts.length - 1], loop.sides[(i + 1) % loop.sides.length].pts[0]));
});
