// Show thin walls (thinWallsOf in js/thin-walls.js): what counts as a wall too thin to print.
//   node --test tools/panphy3d/tests/thin-walls.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { thinWallsOf } from '../js/thin-walls.js';

// A display mesh of faces, each { tris: [[a, b, c], ...], normals?: the same shape }, seen from outside.
function meshOf(faces) {
  const [positions, normals, indices, faceGroups, facePlanar] = [[], [], [], [], []];
  for (const { tris, normals: own } of faces) {
    faceGroups.push(indices.length, tris.length * 3);
    facePlanar.push(own ? 0 : 1);
    tris.forEach((tri, i) => tri.forEach((p, k) => {
      indices.push(positions.length / 3);
      positions.push(...p);
      normals.push(...(own ? own[i][k] : [0, 0, 0]));
    }));
  }
  return { positions: Float32Array.from(positions), normals: Float32Array.from(normals), indices: Uint32Array.from(indices), faceGroups: Uint32Array.from(faceGroups), facePlanar: Uint8Array.from(facePlanar) };
}
// An upright solid on a polygon (counterclockwise), sides only: tops and bottoms are never walls.
const upright = (pts, h) => pts.map(([x, y], i) => {
  const [u, v] = pts[(i + 1) % pts.length];
  return { tris: [[[x, y, 0], [u, v, 0], [u, v, h]], [[x, y, 0], [u, v, h], [x, y, h]]] };
});
const box = (w, d, h) => upright([[0, 0], [w, 0], [w, d], [0, d]], h);
// A round side; out: seen from outside, or from inside (a hole).
function round(r, h, out = true, steps = 25, [cx, cy] = [0, 0]) {
  const tris = [];
  const normals = [];
  const s = out ? 1 : -1;
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i, i + 1].map((k) => (s * k * 2 * Math.PI) / steps);
    const at = (t, z) => [cx + r * Math.cos(t), cy + r * Math.sin(t), z];
    const n = (t) => [s * Math.cos(t), s * Math.sin(t), 0];
    tris.push([at(a, 0), at(b, 0), at(b, h)], [at(a, 0), at(b, h), at(a, h)]);
    normals.push([n(a), n(b), n(b)], [n(a), n(b), n(a)]);
  }
  return { tris, normals };
}
function areaOf(found) {
  let area = 0;
  for (let i = 0; i < (found?.length || 0); i += 9) {
    const [u, v] = [3, 6].map((o) => [0, 1, 2].map((k) => found[i + o + k] - found[i + k]));
    area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return area;
}
const near = (value, wanted, off) => assert.ok(Math.abs(value - wanted) <= off, `${value} is not ${wanted}`);

test('a wall thinner than the width is marked on both sides, and one as thick as it is not', () => {
  near(areaOf(thinWallsOf(meshOf(box(20, 0.6, 10)), 0.8)), 400, 0.01);
  assert.equal(thinWallsOf(meshOf(box(20, 0.8, 10)), 0.8), null);
  assert.equal(thinWallsOf(meshOf(box(20, 5, 10)), 0.8), null);
  // The width goes by the nozzle, and is asked again of the same mesh.
  const mesh = meshOf(box(20, 0.6, 10));
  assert.equal(thinWallsOf(mesh, 0.4), null);
  assert.ok(thinWallsOf(mesh, 0.8));
});

test('a sheet lying flat is no thin wall', () => {
  const sheet = [...box(20, 20, 0.3), { tris: [[[0, 0, 0], [20, 20, 0], [20, 0, 0]], [[0, 0, 0], [0, 20, 0], [20, 20, 0]]] }, { tris: [[[0, 0, 0.3], [20, 0, 0.3], [20, 20, 0.3]], [[0, 0, 0.3], [20, 20, 0.3], [0, 20, 0.3]]] }];
  assert.equal(thinWallsOf(meshOf(sheet), 0.8), null);
});

test('a sloping wall is as thick as it is across a layer', () => {
  // Leaning 60° from upright, 0.6 thick square to itself: 1.2 across.
  const lean = (across) => {
    const run = 10 * Math.tan(Math.PI / 3);
    const quad = (x, flip) => {
      const [a, b, c, d] = [[x, 0, 0], [x, 20, 0], [x + run, 20, 10], [x + run, 0, 10]];
      return { tris: flip ? [[a, b, c], [a, c, d]] : [[a, c, b], [a, d, c]] };
    };
    return meshOf([quad(0, false), quad(across, true)]);
  };
  assert.equal(thinWallsOf(lean(1.2), 0.8), null);
  assert.ok(areaOf(thinWallsOf(lean(0.7), 0.8)) > 500);
});

test('only the part of a large face with little behind it is marked', () => {
  // A block with a round hole 0.4 mm from its front face.
  const found = thinWallsOf(meshOf([...box(40, 20, 10), round(5, 10, false, 25, [20, 5.4])]), 0.8);
  const front = [];
  for (let i = 0; i < found.length; i += 9) if ([1, 4, 7].every((k) => found[i + k] === 0)) front.push(...found.subarray(i, i + 9));
  // 0.4 + 5 − √(25 − x²) under 0.79 for |x| under 1.94, and the hole faces within 20° there.
  near(areaOf(front), 2 * 1.7 * 10, 6);
  for (let i = 0; i < front.length; i += 3) assert.ok(Math.abs(front[i] - 20) < 2.6);
});

test('round walls are judged by the curve, not by the triangles that stand for it', () => {
  const tube = (wall) => meshOf([round(10, 20), round(10 - wall, 20, false)]);
  assert.equal(thinWallsOf(tube(0.8), 0.8), null);
  near(areaOf(thinWallsOf(tube(0.75), 0.8)), 2 * Math.PI * 20 * (10 + 9.25), 40);
  assert.ok(thinWallsOf(meshOf([round(0.3, 5)]), 0.8)); // a pin
  assert.equal(thinWallsOf(meshOf([round(0.5, 5)]), 0.8), null);
});

test('sharp edges are no thin walls', () => {
  assert.equal(thinWallsOf(meshOf(upright([[0, 0], [20, 0], [20, 10]], 10)), 0.8), null); // a wedge of 27°
  assert.equal(thinWallsOf(meshOf(upright([[0, 0], [10, 0], [5, 8]], 10)), 0.8), null);
});

test('a large thin model is worked out in good time', () => {
  const began = performance.now();
  const steps = 400;
  assert.ok(thinWallsOf(meshOf([round(100, 200, true, steps), round(99.4, 200, false, steps)]), 0.8));
  assert.ok(performance.now() - began < 3000, `${performance.now() - began} ms`);
});
