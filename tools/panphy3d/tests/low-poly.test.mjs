// The low-poly version of a mesh (js/low-poly.js), from meshes made here, without the kernel.
import assert from 'node:assert/strict';
import test from 'node:test';
import { behindLayer, crossesItself, DETAIL, evenMesh, facetHollow, facetWalls, flatFaces, lowPoly, lowPolyFace } from '../js/low-poly.js';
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
    assert.equal(low.faces, detail);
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
  const post = (sides) => {
    const quarter = (z, up) => ({ nu: sides, nv: 1, at: (u, v) => { const a = (TAU / 4) * u; const r = 10 * (up ? 1 - v : v); return [r * Math.cos(a), r * Math.sin(a), z]; } });
    return meshOf({ nu: sides, nv: 1, at: (u, v) => { const a = (TAU / 4) * u; return [10 * Math.cos(a), 10 * Math.sin(a), 30 * v]; } }, quarter(0, false), quarter(30, true),
      { nu: 1, nv: 1, at: (u, v) => [10 * u, 0, 30 * v] }, { nu: 1, nv: 1, at: (u, v) => [0, 10 * (1 - u), 30 * v] });
  };
  // Its faces are its four flat ones and the strips, so any number can be had, from a mesh with sides enough.
  assert.throws(() => lowPoly(post(12), DETAIL.least), (error) => error.message === 'FINER' && error.by > 1);
  const low = lowPoly(post(48), DETAIL.least);
  assert.equal(openSides(low), 0);
  // Corners only at the two ends, none part of the way up.
  assert.ok(low.positions.every((x, i) => i % 3 !== 2 || Math.min(Math.abs(x), Math.abs(x - 30)) < 1e-9));
  assert.equal(low.faces, DETAIL.least);
  assert.equal(lowPoly(post(48), 37).faces, 37);
});

test('a solid with no curve is refused, and so are facets that would cut through a wall', () => {
  const side = (at) => ({ nu: 1, nv: 1, at });
  const box = meshOf(side((u, v) => [v, u, 0]), side((u, v) => [u, v, 1]), side((u, v) => [u, 0, v]), side((u, v) => [1 - u, 1, v]), side((u, v) => [0, 1 - u, v]), side((u, v) => [1, u, v]));
  assert.throws(() => lowPoly(box, 50), /NO_CURVES/);
  const thin = meshOf(ball(10), ball(9.9, 40, true));
  assert.throws(() => lowPoly(thin, 50), /LOW_POLY_THIN/);
  assert.equal(openSides(lowPoly(meshOf(ball(10), ball(5, 40, true)), DETAIL.most)), 0);
});

test('a face of a solid is made facets alone, beside others that are already', () => {
  // A pipe: its outside is face 0, its bore face 1, its two ends faces 2 and 3.
  const pipe = meshOf(tube(10, 20), tube(4, 20, 48, true), ring(4, 10, 0, false), ring(4, 10, 20, true));
  const outside = lowPolyFace(pipe, 0, 60);
  assert.equal(flatFaces(outside), 60);
  // Its rim is the ends' outlines alone, and every corner of it is on them.
  assert.deepEqual([...new Set(outside.rim.map(({ beyond }) => beyond))].sort(), [2, 3]);
  for (const { a, b } of outside.rim) for (const v of [a, b]) near(Math.hypot(outside.P[v][0], outside.P[v][1]), 10, 0.01);
  assert.equal(flatFaces(lowPolyFace(pipe, 1, 24, { made: new Map([[0, outside]]) })), 24);
  // Left to itself, a face gets as many as suit how it curves.
  assert.ok(flatFaces(lowPolyFace(pipe, 0, null)) > 30);
  assert.throws(() => lowPolyFace(pipe, 2, 50), /NO_CURVES/);
  // Two halves of a tube: the second takes the corners the first has on the edges between them.
  const half = (from) => ({ nu: 48, nv: 12, at: (u, v) => { const a = (TAU * (u + from)) / 2; return [10 * Math.cos(a), 10 * Math.sin(a), 20 * v]; } });
  const split = meshOf(half(0), half(1), ring(0, 10, 0, false, 96), ring(0, 10, 20, true, 96));
  const first = lowPolyFace(split, 0, 40);
  const between = (patch) => [...new Set(patch.rim.filter(({ beyond }) => beyond < 2).flatMap(({ a, b }) => [patch.P[a], patch.P[b]]).map((p) => p.map((x) => (Math.round(x * 1e6) / 1e6 || 0).toFixed(5)).join()))].sort();
  const corners = [...new Set(first.rim.filter(({ beyond }) => beyond === 1).flatMap(({ a, b }) => [a, b]))].map((v) => first.P[v]);
  const second = lowPolyFace(split, 1, 30, { made: new Map([[0, first]]), fixed: new Map([[0, corners]]) });
  assert.equal(flatFaces(second), 30);
  assert.deepEqual(between(second), between(first));
});

test('a solid has just the faces asked for, odd or even, down to what its shape takes', () => {
  for (const want of [20, 33, 41, 77, 150, 299, 400]) {
    assert.equal(lowPoly(meshOf(ball(10)), want).faces, want);
    assert.equal(lowPoly(post(10, 20), want).faces, want);
  }
});

test('what is within a wall behind some facets is one closed layer, and a hollow is made of its inside', () => {
  const side = lowPolyFace(post(10, 20), 0, 60);
  const layer = behindLayer(side, 1, 1.5);
  assert.equal(openSides(layer), 0);
  assert.ok(volume(layer) > 0);
  assert.equal(behindLayer(side, 30, 1), null);
  // The inside of a post open at its top, its curved side taken as small facets.
  const whole = post(10, 20);
  const even = evenMesh(whole);
  const hollow = facetHollow(even, 2, 1);
  assert.equal(openSides(hollow), 0);
  near(volume(hollow), Math.PI * 81 * 19, 0.12);
});

test('facets beside a round edge that stays take the edge as their side only where they would cross it', () => {
  // A ball with a hole through it, kept round, and a post whose rounded foot is kept.
  const hole = { nu: 48, nv: 1, at: (u, v) => { const a = TAU * (1 - u); return [4 * Math.cos(a), 4 * Math.sin(a), Math.sqrt(84) * (2 * v - 1)]; } };
  const cut = { nu: 48, nv: 24, at: (u, v) => { const [a, b] = [TAU * u, Math.asin(Math.sqrt(84) / 10) * (2 * v - 1)]; return [10 * Math.cos(a) * Math.cos(b), 10 * Math.sin(a) * Math.cos(b), 10 * Math.sin(b)]; } };
  const beside = lowPolyFace(meshOf(cut, hole), 0, 150);
  assert.ok(beside.rim.length >= 24 && beside.rim.every(({ round }) => round));
  const foot = { nu: 48, nv: 8, at: (u, v) => { const [a, b] = [TAU * u, (TAU / 4) * v]; const r = 7 + 3 * Math.sin(b); return [r * Math.cos(a), r * Math.sin(a), 3 - 3 * Math.cos(b)]; } };
  const side = { nu: 48, nv: 1, at: (u, v) => { const a = TAU * u; return [10 * Math.cos(a), 10 * Math.sin(a), 3 + 17 * v]; } };
  const post = lowPolyFace(meshOf(side, foot, ring(0, 7, 0, false), ring(0, 10, 20, true)), 0, 60);
  assert.ok(post.rim.every(({ round }) => !round));
});

test('a surface that passes through itself is told from one that only meets itself', () => {
  const spike = (z) => ({ P: [[0, 0, 0], [4, 0, 0], [0, 4, 0], [1, 1, z], [1, 1, 5], [2, 1, 5]], F: [[0, 1, 2], [3, 4, 5]] });
  assert.equal(crossesItself(spike(-1)), true);
  assert.equal(crossesItself(spike(1)), false);
  assert.equal(flatFaces({ P: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1]], F: [[0, 1, 2], [0, 2, 3], [1, 0, 4]] }), 2);
});

// A low-poly mesh with the face of each triangle: triangles side by side in one plane are one.
function facesOf({ positions: p, indices: t }) {
  const planes = [];
  const faceOf = [];
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => p.slice(t[i + k] * 3, t[i + k] * 3 + 3));
    const [u, v] = [b, c].map((q) => q.map((x, k) => x - a[k]));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map((x, _, all) => x / Math.hypot(...all));
    const h = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
    let at = planes.findIndex((one) => Math.abs(one.h - h) < 1e-6 && one.n.every((x, k) => Math.abs(x - n[k]) < 1e-6));
    if (at < 0) at = planes.push({ n, h }) - 1;
    faceOf.push(at);
  }
  return { mesh: { positions: p, indices: t, faceOf }, planes };
}

test('walls inside facets are closed, as thick as asked or more, and open at the one face', () => {
  for (const [solid, detail] of [[post(20, 50), 60], [post(20, 50), 150], [meshOf(ball(20)), 150], [meshOf(tube(20, 30), tube(6, 30, 48, true), ring(6, 20, 0, false), ring(6, 20, 30, true)), 80]]) {
    const { mesh, planes } = facesOf(lowPoly(solid, detail));
    const top = planes.reduce((best, { n }, i) => (n[2] > planes[best].n[2] ? i : best), 0);
    const corners = new Set();
    for (let i = 0; i < mesh.positions.length; i += 3) corners.add(mesh.positions.slice(i, i + 3).join());
    for (const wall of [0.4, 2]) {
      const walls = facetWalls(mesh, top, wall);
      assert.ok(walls);
      assert.equal(openSides(walls), 0);
      assert.ok(volume(walls) > 0 && volume(walls) < volume(mesh) * 0.75);
      // Every inner corner lies a wall or more behind each facet it is under, those of the opening aside.
      let inside = 0;
      for (let i = 0; i < walls.positions.length; i += 3) {
        const q = walls.positions.slice(i, i + 3);
        const down = planes[top].h - planes[top].n.reduce((sum, x, k) => sum + x * q[k], 0);
        if (corners.has(q.join()) || down < 1e-6) continue;
        inside++;
        for (let t = 0; t < mesh.indices.length; t += 3) {
          if (mesh.faceOf[t / 3] === top) continue;
          const abc = [0, 1, 2].map((k) => mesh.positions.slice(mesh.indices[t + k] * 3, mesh.indices[t + k] * 3 + 3));
          for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1 / 3, 1 / 3], [0.5, 0.5], [0.5, 0], [0, 0.5]]) {
            const on = [0, 1, 2].map((k) => abc[0][k] * (1 - u - v) + abc[1][k] * u + abc[2][k] * v);
            assert.ok(Math.hypot(...on.map((x, k) => x - q[k])) > wall * 0.979);
          }
        }
      }
      assert.ok(inside > 10);
    }
  }
});

test('any facet can be the open one, in a hole and beside a hollow edge too', () => {
  // A square tower turned by a quarter, whose sides are hollow along one way.
  const corner = (i, z) => { const a = (TAU / 4) * (i + z); return [20 * Math.cos(a), 20 * Math.sin(a), 50 * z]; };
  const mix = (p, q, u) => p.map((x, k) => x + (q[k] - x) * u);
  const tower = meshOf(...[0, 1, 2, 3].map((i) => ({ nu: 8, nv: 16, at: (u, v) => mix(corner(i, v), corner(i + 1, v), u) })),
    ...[0, 1].flatMap((z) => [0, 1, 2, 3].map((i) => ({ nu: 8, nv: 1, at: (u, v) => mix(mix(corner(i, z), corner(i + 1, z), z ? u : 1 - u), [0, 0, 50 * z], v) }))));
  for (const solid of [tower, meshOf(tube(20, 30), tube(6, 30, 48, true), ring(6, 20, 0, false), ring(6, 20, 30, true))]) {
    const { mesh, planes } = facesOf(lowPoly(solid, 60));
    for (let face = 0; face < planes.length; face++) {
      const walls = facetWalls(mesh, face, 1);
      assert.ok(walls, `face ${face}`);
      assert.equal(openSides(walls), 0);
      assert.ok(volume(walls) > 0 && volume(walls) < volume(mesh) / 2);
    }
  }
});

test('the walls of a box are just those of a box, and walls that do not fit are refused', () => {
  const side = (at) => ({ nu: 1, nv: 1, at });
  const box = meshOf(side((u, v) => [20 * v, 20 * u, 0]), side((u, v) => [20 * u, 20 * v, 20]), side((u, v) => [20 * u, 0, 20 * v]), side((u, v) => [20 - 20 * u, 20, 20 * v]), side((u, v) => [0, 20 - 20 * u, 20 * v]), side((u, v) => [20, 20 * u, 20 * v]));
  near(volume(facetWalls(box, 1, 2)), 8000 - 16 * 16 * 18, 1e-9);
  assert.equal(facetWalls(box, 1, 10), null);
  assert.equal(facetWalls(box, 9, 2), null); // no such face
  assert.equal(facetWalls(post(20, 50), 2, 2), null); // its side is round
  // A lid with shallow sides: the opening is a wall in from its edge, no nearer it and not cut back to a point.
  const at = (w, z) => [[-w, -w, z], [w, -w, z], [w, w, z], [-w, w, z]];
  const [low, mid, high] = [at(20, 0), at(20, 20), at(8, 22)];
  const quad = (a, b, c, d) => side((u, v) => [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v));
  const round = (p, q) => [0, 1, 2, 3].map((i) => quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]));
  const lid = facetWalls(meshOf(quad(low[3], low[2], low[1], low[0]), quad(...high), ...round(low, mid), ...round(mid, high)), 1, 2);
  assert.equal(openSides(lid), 0);
  const opening = Math.max(...Array.from({ length: lid.positions.length / 3 }, (_, i) => lid.positions.slice(i * 3, i * 3 + 3)).filter(([x, , z]) => Math.abs(z - 22) < 1e-6 && x < 8 - 1e-6).map(([x]) => x));
  near(opening, 6, 1e-6);
});

test('one face is made low poly on a solid of more triangles than a call takes arguments', () => {
  // As a threaded part has: they are all on the faces that stay.
  const sheet = { nu: 400, nv: 200, at: (u, v) => [100 + 50 * u, 50 * v, 5 * Math.sin(6 * u) * Math.cos(5 * v)] };
  const low = lowPolyFace(meshOf(tube(10, 20), ring(0, 10, 0, false), ring(0, 10, 20, true), sheet), 0, 60);
  assert.equal(flatFaces(low), 60);
});

test('sides whose corners are a rounding error apart are closed where that is allowed', () => {
  const [low, high] = [post(10, 20), post(10, 20)];
  assert.equal(openSides(low, 1e-5), 0);
  high.positions.forEach((x, i) => { high.positions[i] = x + 3e-6 * Math.sin(i); });
  assert.ok(openSides(high) > 0);
  assert.equal(openSides(high, 1e-5), 0);
  high.positions[2] += 1e-3;
  assert.ok(openSides(high, 1e-5) > 0);
});
