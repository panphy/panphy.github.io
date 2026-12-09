// The display meshes that sweep.js works out without the CAD kernel: no packages needed.
//   node --test tools/panphy3d/tests/sweep.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { bordersOf, faceMesh, locate, normalAt, reachOf, scaled, spanAt, stepsRound, sweptPoint } from '../js/sweep.js';

const TAU = 2 * Math.PI;
const near = (got, want, by = 1e-6) => assert.ok(Math.abs(got - want) <= by, `${got} is not ${want}`);

// A circle of radius r about [x, 0, z] in the plane through the z axis, as a curve of a sweep.
function ring(x, z, r) {
  const steps = stepsRound(r);
  const point = (t) => [x + r * Math.cos(t * TAU), 0, z + r * Math.sin(t * TAU)];
  return { pts: Array.from({ length: steps + 1 }, (_, i) => point(i / steps)), at: (s) => point(s / steps) };
}

// The volume inside a closed mesh, and whether its normals face the way its triangles wind.
function measure(meshes) {
  let six = 0;
  let outward = true;
  for (const { positions: p, normals: n, indices } of meshes) {
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
      const ab = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
      const ac = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
      const face = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      six += p[a] * face[0] + p[a + 1] * face[1] + p[a + 2] * face[2];
      if (face[0] * n[a] + face[1] * n[a + 1] + face[2] * n[a + 2] <= 0) outward = false;
    }
  }
  return { volume: six / 6, outward };
}

test('a circle turned about the axis is a torus', () => {
  const sweep = { k: 0, dir: 1, curves: [ring(15, 4, 4)], spans: [[0, TAU]], clip: null };
  const mesh = faceMesh(sweep, 0, 0);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const [x, y, z] = mesh.positions.subarray(i, i + 3);
    near(Math.hypot(Math.hypot(x, y) - 15, z - 4), 4, 1e-9);
  }
  const { volume, outward } = measure([mesh]);
  assert.ok(outward);
  const exact = 2 * Math.PI * Math.PI * 15 * 16;
  assert.ok(Math.abs(Math.abs(volume) - exact) < exact * 0.01, `${volume}`);
  // Its box is the torus's own, not that of the points drawn.
  near(reachOf(sweep, 0, 0, mesh, [1, 0, 0]), 19);
  near(reachOf(sweep, 0, 0, mesh, [0, -1, 0]), 19);
  near(reachOf(sweep, 0, 0, mesh, [0, 0, 1]), 8);
  near(reachOf(sweep, 0, 0, mesh, [Math.SQRT1_2, 0, Math.SQRT1_2]), (15 + 4) * Math.SQRT1_2 + 4, 1e-5);
});

test('a point is found on the face it lies on, and on that face\'s border', () => {
  const side = { pts: [[10, 0, 0], [12, 0, 6]], at: (s) => [10 + 2 * s, 0, 6 * s], smooth: false };
  const sweep = { k: 5 / TAU, dir: 1, curves: [side, ring(9, 0, 1)], spans: [[0, TAU], [TAU, 2 * TAU], [2 * TAU, 2.5 * TAU]], clip: null };
  const on = sweptPoint(sweep, side.at(0.25), 7.5);
  const at = locate(sweep, on);
  assert.equal(at.j, 0);
  near(at.s, 0.25);
  near(at.u, 7.5);
  near(at.miss, 0);
  assert.equal(spanAt(sweep, at.u), 1);
  assert.equal(spanAt(sweep, 16), -1);
  assert.ok(locate(sweep, [on[0] * 1.05, on[1] * 1.05, on[2]]).miss > 0.3);
  // The border: either end of the span, and where the curve's ends go.
  assert.equal(bordersOf(sweep, 0, 1, on, 0.01).length, 0);
  assert.equal(bordersOf(sweep, 0, 1, sweptPoint(sweep, side.at(0.6), TAU), 0.01).length, 1);
  assert.equal(bordersOf(sweep, 0, 1, sweptPoint(sweep, side.at(0.6), 2 * TAU), 0.01).length, 1);
  assert.equal(bordersOf(sweep, 0, 1, sweptPoint(sweep, side.at(1), 9), 0.01).length, 1);
  assert.equal(bordersOf(sweep, 0, 1, sweptPoint(sweep, side.at(1), 3), 0.01).length, 0, 'in another span');
  // The normal faces the same way as the triangles wind, wherever on the face.
  const mesh = faceMesh(sweep, 0, 1);
  assert.ok(measure([mesh]).outward);
  const n = normalAt(sweep, 0, 0, TAU);
  assert.ok(n[0] * mesh.normals[0] + n[1] * mesh.normals[1] + n[2] * mesh.normals[2] > 0.99);
});

test('a clipped sweep ends at the heights it is clipped to', () => {
  const [wire, pitch, radius, height] = [2, 5, 9, 15];
  const tilt = Math.atan2(pitch / TAU, radius);
  // The wire's circle stands square to the helix, as a coil's does.
  const steps = stepsRound(wire / 2);
  const point = (t) => [radius + Math.cos(t * TAU), -Math.sin(tilt) * Math.sin(t * TAU), -0.8 + Math.cos(tilt) * Math.sin(t * TAU)];
  const curve = { pts: Array.from({ length: steps + 1 }, (_, i) => point(i / steps)), at: (s) => point(s / steps) };
  const whole = ((height + 1.6) / pitch) * TAU;
  const sweep = { k: pitch / TAU, dir: 1, curves: [curve], spans: [[0, TAU], [TAU, 2 * TAU], [2 * TAU, 3 * TAU], [3 * TAU, whole]], clip: [0, height] };
  const meshes = sweep.spans.map((_, span) => faceMesh(sweep, 0, span));
  for (const { positions } of meshes) for (let i = 2; i < positions.length; i += 3) assert.ok(positions[i] > -1e-9 && positions[i] < height + 1e-9);
  const reach = (way) => Math.max(...meshes.map((mesh, span) => reachOf(sweep, 0, span, mesh, way)));
  near(reach([0, 0, -1]), 0);
  near(reach([0, 0, 1]), height);
  near(reach([1, 0, 0]), 10, 1e-5);
  near(reach([0, 1, 0]), 10, 1e-5);
  // A turn that is clipped away altogether leaves nothing.
  assert.equal(faceMesh({ ...sweep, clip: [100, 120] }, 0, 0).indices.length, 0);
});

test('a sweep made bigger and turned over is the same shape, bigger and turned over', () => {
  const sweep = { k: 0.8, dir: 1, curves: [ring(9, 0, 1)], spans: [[0, TAU]], clip: [0, 4] };
  const twin = scaled(sweep, 2, true);
  const [a, b] = [sweptPoint(sweep, sweep.curves[0].at(3.3), 2), sweptPoint(twin, twin.curves[0].at(3.3), 2)];
  near(b[0], -2 * a[0]);
  near(b[1], 2 * a[1]);
  near(b[2], 2 * a[2]);
  assert.deepEqual(twin.clip, [0, 8]);
  assert.equal(twin.dir, -1);
  const [mesh, big] = [faceMesh(sweep, 0, 0), faceMesh(twin, 0, 0)];
  near(reachOf(twin, 0, 0, big, [-1, 0, 0]), 2 * reachOf(sweep, 0, 0, mesh, [1, 0, 0]), 1e-5);
});
