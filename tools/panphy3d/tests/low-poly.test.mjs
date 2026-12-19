// The low-poly version of a mesh (js/low-poly.js), from meshes made here, without the kernel.
import assert from 'node:assert/strict';
import test from 'node:test';
import { crossesItself, DETAIL, flatFaces, lowPoly } from '../js/low-poly.js';
import { openSides } from '../js/mesh-simplify.js';

// A mesh of patches: each is a grid of points at(u, v) over 0 to 1, one face of the solid.
function meshOf(...patches) {
  const out = { positions: [], indices: [], faceOf: [] };
  patches.forEach(({ at, nu, nv }, face) => {
    const first = out.positions.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) out.positions.push(...at(i / nu, j / nv));
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = first + i * (nv + 1) + j;
        out.indices.push(a, a + nv + 1, a + nv + 2, a, a + nv + 2, a + 1);
        out.faceOf.push(face, face);
      }
    }
  });
  return out;
}
const TAU = 2 * Math.PI;
// Points that should be one come out a rounding error apart, as the kernel's do.
const ball = (r, n = 40, inward = false) => ({ nu: n, nv: n / 2, at: (u, v) => {
  const [a, b] = [TAU * (inward ? 1 - u : u), Math.PI * (v - 0.5)];
  return [r * Math.cos(a) * Math.cos(b), r * Math.sin(a) * Math.cos(b), r * Math.sin(b)];
} });
const tube = (r, h, n = 48, inward = false) => ({ nu: n, nv: 1, at: (u, v) => { const a = TAU * (inward ? 1 - u : u); return [r * Math.cos(a), r * Math.sin(a), h * v]; } });
const ring = (low, high, z, up, n = 48) => ({ nu: n, nv: 1, at: (u, v) => { const a = TAU * u; const r = (up ? 1 - v : v) * (high - low) + low; return [r * Math.cos(a), r * Math.sin(a), z]; } });
const post = (r, h) => meshOf(tube(r, h), ring(0, r, 0, false), ring(0, r, h, true));
const volume = ({ positions: p, indices: t }) => {
  let sum = 0;
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => p.slice(t[i + k] * 3, t[i + k] * 3 + 3));
    sum += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return sum;
};
const near = (got, want, part) => assert.ok(Math.abs(got - want) <= part * want, `${got} is not near ${want}`);

test('a ball gets about the faces asked for, closed, with every corner on it', () => {
  const whole = (4 / 3) * Math.PI * 1000;
  let last = 0;
  for (const detail of [DETAIL.least, 60, DETAIL.start, DETAIL.most]) {
    const low = lowPoly(meshOf(ball(10)), detail);
    near(low.faces, detail, 0.15);
    assert.equal(openSides(low), 0);
    for (let i = 0; i < low.positions.length; i += 3) near(Math.hypot(...low.positions.slice(i, i + 3)), 10, 0.01);
    // Facets cut in from the ball, less the more of them there are.
    assert.ok(volume(low) > last && volume(low) < whole);
    last = volume(low);
  }
  near(last, whole, 0.05);
});

test('its facets are even, with no slivers', () => {
  const { positions: p, indices: t } = lowPoly(meshOf(ball(10)), DETAIL.start);
  for (let i = 0; i < t.length; i += 3) {
    const at = [0, 1, 2].map((k) => p.slice(t[i + k] * 3, t[i + k] * 3 + 3));
    const sides = [0, 1, 2].map((k) => Math.hypot(...at[k].map((x, j) => x - at[(k + 1) % 3][j])));
    assert.ok(Math.max(...sides) < 2.2 * Math.min(...sides), sides.join());
  }
});

test('what is flat stays whole and where it is, and a hole stays round', () => {
  const low = lowPoly(post(10, 20), 60);
  const heights = low.positions.filter((_, i) => i % 3 === 2);
  assert.equal(Math.min(...heights), 0);
  assert.equal(Math.max(...heights), 20);
  near(low.faces, 60, 0.15);
  // A pipe with a narrow bore, at the least detail: the bore keeps eight sides.
  const pipe = lowPoly(meshOf(tube(10, 20), tube(2, 20, 48, true), ring(2, 10, 0, false), ring(2, 10, 20, true)), DETAIL.least);
  assert.equal(openSides(pipe), 0);
  const inner = new Set();
  for (let i = 0; i < pipe.positions.length; i += 3) {
    const [x, y, z] = pipe.positions.slice(i, i + 3);
    if (z === 0 && Math.hypot(x, y) < 3) inner.add(`${x},${y}`);
  }
  assert.ok(inner.size >= 8, `${inner.size} sides`);
});

test('the round of an edge becomes flat strips from end to end', () => {
  // A quarter post: two flat sides, a round one, and two ends.
  const quarter = (z, up) => ({ nu: 12, nv: 1, at: (u, v) => { const a = (TAU / 4) * u; const r = 10 * (up ? 1 - v : v); return [r * Math.cos(a), r * Math.sin(a), z]; } });
  const mesh = meshOf({ nu: 12, nv: 1, at: (u, v) => { const a = (TAU / 4) * u; return [10 * Math.cos(a), 10 * Math.sin(a), 30 * v]; } }, quarter(0, false), quarter(30, true),
    { nu: 1, nv: 1, at: (u, v) => [10 * u, 0, 30 * v] }, { nu: 1, nv: 1, at: (u, v) => [0, 10 * (1 - u), 30 * v] });
  const low = lowPoly(mesh, DETAIL.least);
  assert.equal(openSides(low), 0);
  // Corners only at the two ends, none part of the way up.
  assert.ok(low.positions.every((x, i) => i % 3 !== 2 || Math.min(Math.abs(x), Math.abs(x - 30)) < 1e-9));
  assert.ok(low.faces > 6 && low.faces <= 16, `${low.faces} faces`);
});

test('a solid with no curve is refused, and so are facets that would cut through a wall', () => {
  const side = (at) => ({ nu: 1, nv: 1, at });
  const box = meshOf(side((u, v) => [v, u, 0]), side((u, v) => [u, v, 1]), side((u, v) => [u, 0, v]), side((u, v) => [1 - u, 1, v]), side((u, v) => [0, 1 - u, v]), side((u, v) => [1, u, v]));
  assert.throws(() => lowPoly(box, 50), /NO_CURVES/);
  const thin = meshOf(ball(10), ball(9.9, 40, true));
  assert.throws(() => lowPoly(thin, 50), /LOW_POLY_THIN/);
  assert.equal(openSides(lowPoly(meshOf(ball(10), ball(5, 40, true)), DETAIL.most)), 0);
});

test('a surface that passes through itself is told from one that only meets itself', () => {
  const spike = (z) => ({ P: [[0, 0, 0], [4, 0, 0], [0, 4, 0], [1, 1, z], [1, 1, 5], [2, 1, 5]], F: [[0, 1, 2], [3, 4, 5]] });
  assert.equal(crossesItself(spike(-1)), true);
  assert.equal(crossesItself(spike(1)), false);
  assert.equal(flatFaces({ P: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1]], F: [[0, 1, 2], [0, 2, 3], [1, 0, 4]] }), 2);
});
