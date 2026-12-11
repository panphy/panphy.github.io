// Face to face (faceToFace in geom.js): the move that brings one object's flat face against another's.
//   node --test tools/panphy3d/tests/mate.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { faceToFace } from '../js/geom.js';

// A matrix of faceToFace's (16 numbers in columns) applied to a point, and to a direction.
const apply = (m, [x, y, z]) => [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const turn = (m, v) => [0, 1, 2].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]);
const near = (got, want, by = 1e-9) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= by, `${got} is not ${want}`));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// A bar 30 × 16 × 10 on the bed, its +x end picked; a block's top, 12 mm up in the middle of the bed, the target.
const from = { c: [70, 0, 5], n: [1, 0, 0], e: [0, 1, 0] };
const to = { c: [0, 0, 12], n: [0, 0, 1], e: [1, 0, 0] };

test('the picked face lies on the other, centered on it, and a quarter turn of a box is exact', () => {
  const m = faceToFace({ from, to });
  near(apply(m, from.c), to.c);
  near(turn(m, from.n), [0, 0, -1]);
  // The bar stands on its end: its far end 30 mm above the top.
  near(apply(m, [40, 0, 5]), [0, 0, 42]);
  for (const v of m.slice(0, 12)) assert.ok([-1, 0, 1].includes(v), `${v} is not exact`);
});

test('a gap lifts it off the face, and where-it-is moves it only along the normal', () => {
  near(apply(faceToFace({ from, to, gap: 2.5 }), from.c), [0, 0, 14.5]);
  near(apply(faceToFace({ from, to, center: false }), from.c), [70, 0, 12]);
});

test('spin turns it by degrees about the other face, keeping the faces where they meet', () => {
  const none = faceToFace({ from, to });
  // A turn counterclockwise about +z after the unspun move.
  const about = (deg) => ([x, y, z]) => {
    const a = (deg * Math.PI) / 180;
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  };
  for (const deg of [90, 30, -45]) {
    const m = faceToFace({ from, to, spin: deg });
    for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) near(turn(m, v), about(deg)(turn(none, v)));
    near(apply(m, from.c), to.c);
  }
  // A quarter turn is still exact.
  for (const v of faceToFace({ from, to, spin: 90 }).slice(0, 12)) assert.ok([-1, 0, 1].includes(v), `${v} is not exact`);
});

test('faces already facing each other are not turned', () => {
  const down = { c: [5, 5, 30], n: [0, 0, -1], e: [1, 0, 0] };
  const m = faceToFace({ from: down, to });
  near(m.slice(0, 12), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  near(apply(m, down.c), to.c);
});

test('on a turned and tilted face the object lines its edges up with the face, centered on it', () => {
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
  const tilted = { c: pose([3, -2, 12]), n, e: u };
  const m = faceToFace({ from, to: tilted });
  near(apply(m, from.c), tilted.c);
  near(turn(m, from.n), n.map((x) => -x));
  // Every edge of the bar runs along one of the block's directions.
  const square = (d) => [dot(d, u), dot(d, v), dot(d, n)].map((x) => Math.round(x * 1e9) / 1e9).filter((x) => x !== 0).length === 1;
  for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) assert.ok(square(turn(m, d)), `${turn(m, d)} is not square to the block`);
});
