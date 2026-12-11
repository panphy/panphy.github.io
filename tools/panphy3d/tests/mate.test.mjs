// Face to face (faceToFace in geom.js): the move that brings one object's flat face to another's.
//   node --test tools/panphy3d/tests/mate.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { faceToFace } from '../js/geom.js';

// A matrix of faceToFace's (16 numbers in columns) applied to a point.
const apply = (m, [x, y, z]) => [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const turn = (m, v) => [0, 1, 2].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]);
const near = (got, want, by = 1e-9) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= by, `${got} is not ${want}`));
// The corners of a box, as a flat list.
const corners = ([x0, y0, z0, x1, y1, z1]) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].flatMap((z) => [x, y, z])));
const lowest = (m, pts, n) => Math.min(...Array.from({ length: pts.length / 3 }, (_, i) => {
  const p = apply(m, pts.slice(3 * i, 3 * i + 3));
  return p[0] * n[0] + p[1] * n[1] + p[2] * n[2];
}));

// A bar 30 × 16 × 10 on the bed, its +x end picked; a block 60 × 40 × 12 at the middle of the bed, its top the target.
const bar = corners([40, -8, 0, 70, 8, 10]);
const from = { c: [70, 0, 5], n: [1, 0, 0] };
const to = { c: [0, 0, 12], n: [0, 0, 1] };

test('facing: the picked face lies on the other, centered on it, and is exact for a box', () => {
  const m = faceToFace({ from, to, pts: bar });
  near(apply(m, from.c), to.c);
  near(turn(m, from.n), [0, 0, -1]);
  // The whole bar stands on the face, 30 mm tall.
  near([lowest(m, bar, [0, 0, 1]), -lowest(m, bar, [0, 0, -1])], [12, 42]);
  // A quarter turn of a box is exact: no 1e-17 left in the matrix.
  for (const v of m.slice(0, 12)) assert.ok([-1, 0, 1].includes(v), `${v} is not exact`);
});

test('same way and square rest the object on the face; a gap lifts it; where-it-is slides it only along the normal', () => {
  const same = faceToFace({ from, to, angle: 'same', pts: bar });
  near(turn(same, from.n), [0, 0, 1]);
  near(apply(same, from.c), [0, 0, 42]);
  const square = faceToFace({ from, to, angle: 'square', pts: bar });
  near(turn(square, from.n), [1, 0, 0]);
  assert.ok(Math.abs(lowest(square, bar, [0, 0, 1]) - 12) < 1e-9);
  // Square lines the middle of the object up with the face's middle.
  const xs = Array.from({ length: 8 }, (_, i) => apply(square, bar.slice(3 * i, 3 * i + 3)));
  near([(Math.min(...xs.map((p) => p[0])) + Math.max(...xs.map((p) => p[0]))) / 2, (Math.min(...xs.map((p) => p[1])) + Math.max(...xs.map((p) => p[1]))) / 2], [0, 0]);
  const gap = faceToFace({ from, to, gap: 2.5, pts: bar });
  near(apply(gap, from.c), [0, 0, 14.5]);
  const kept = faceToFace({ from, to, center: false, pts: bar });
  near(apply(kept, from.c), [70, 0, 12]);
});

test('a face already facing the other way turns half round for same way; one already square stays for square', () => {
  const down = { c: [0, 0, 30], n: [0, 0, -1] };
  const flip = faceToFace({ from: down, to, angle: 'same', pts: corners([-5, -5, 30, 5, 5, 40]) });
  near(turn(flip, down.n), [0, 0, 1]);
  const side = { c: [5, 0, 35], n: [1, 0, 0] };
  const square = faceToFace({ from: side, to, angle: 'square', pts: corners([-5, -5, 30, 5, 5, 40]) });
  near(turn(square, side.n), [1, 0, 0]);
  near(turn(square, [0, 0, 1]), [0, 0, 1]);
});

test('spin turns a quarter at a time about the other face, and four come back round', () => {
  const none = faceToFace({ from, to, pts: bar });
  const one = faceToFace({ from, to, spin: 1, pts: bar });
  // A quarter turn counterclockwise about +z after the unspun move: (x, y, z) → (−y, x, z).
  const quarter = ([x, y, z]) => [-y, x, z];
  for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) near(turn(one, v), quarter(turn(none, v)));
  near(apply(one, from.c), to.c);
  const four = faceToFace({ from, to, spin: 4, pts: bar });
  near(four, none);
});

test('a curve rests on its lowest point from the display mesh, and a tilted face works as well', () => {
  // Corners of a ring's flat ends are not its lowest points across: the mesh is.
  const ring = { c: [0, 0, 20], n: [0, 0, 1] };
  const ends = [10, 0, 0, 10, 0, 20];
  const mesh = Array.from({ length: 36 }, (_, k) => [10 * Math.cos(k * Math.PI / 18), 10 * Math.sin(k * Math.PI / 18), 10]).flat();
  const m = faceToFace({ from: ring, to: { c: [0, 0, 0], n: [0, 0, 1] }, angle: 'square', pts: ends, mesh });
  assert.ok(Math.abs(lowest(m, mesh, [0, 0, 1])) < 1e-9);
  // A face tilted 30 degrees.
  const s = Math.SQRT1_2;
  const tilted = { c: [3, 4, 5], n: [s, 0, s] };
  const onto = faceToFace({ from: tilted, to: { c: [10, 10, 2], n: [0, -s, s] }, pts: [3, 4, 5] });
  near(turn(onto, tilted.n), [0, s, -s]);
  near(apply(onto, tilted.c), [10, 10, 2]);
});

test('on a turned and tilted face the object lines its edges up with the face, and square lies it on a side', () => {
  // The block's top turned 30 degrees about z and tilted 20 about x: its normal and its edges.
  const turn3 = (axis, deg) => {
    const a = (deg * Math.PI) / 180, [x, y, z] = axis, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
    return (p) => [0, 1, 2].map((i) => [
      [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
      [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
      [t * x * z - s * y, t * y * z + s * x, t * z * z + c]][i].reduce((sum, m, j) => sum + m * p[j], 0));
  };
  const pose = (p) => turn3([1, 0, 0], 20)(turn3([0, 0, 1], 30)(p));
  const n = pose([0, 0, 1]), u = pose([1, 0, 0]), v = pose([0, 1, 0]);
  const to = { c: pose([0, 0, 12]), n, e: u };
  const end = { c: [70, 0, 5], n: [1, 0, 0], e: [0, 1, 0] };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const squareTo = (d) => [dot(d, u), dot(d, v), dot(d, n)].map((x) => Math.round(x * 1e9) / 1e9).filter((x) => x !== 0).length === 1;
  for (const angle of ['facing', 'same', 'square']) {
    const m = faceToFace({ from: end, to, angle, pts: bar });
    // Every edge of the bar runs along one of the block's directions.
    for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) assert.ok(squareTo(turn(m, d)), `${angle}: ${turn(m, d)} is not square to the block`);
  }
  // Square lies the bar on a side, centered across the top: its middle over the top's middle.
  const m = faceToFace({ from: end, to, angle: 'square', pts: bar });
  const ps = Array.from({ length: 8 }, (_, i) => apply(m, bar.slice(3 * i, 3 * i + 3)));
  const mid = (d) => (Math.min(...ps.map((p) => dot(p, d))) + Math.max(...ps.map((p) => dot(p, d)))) / 2;
  near([mid(u), mid(v)], [dot(to.c, u), dot(to.c, v)]);
  assert.ok(Math.abs(Math.min(...ps.map((p) => dot(p, n))) - dot(to.c, n)) < 1e-9);
});
