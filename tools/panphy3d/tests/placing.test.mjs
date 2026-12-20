// Placing objects by other objects (boxCatch and meshGaps in geom.js): where a moved box catches,
// and the gaps between solids, surface to surface.
//   node --test tools/panphy3d/tests/placing.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { boxCatch, gapFaces, meshGaps, meshesApart } from '../js/geom.js';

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

// A display mesh, as the kernel gives one, of the solid made of these boxes, which meet only face
// to face: its corners, triangles (two to each side) and edges.
function solid(...boxes) {
  const positions = [];
  const indices = [];
  const edgeLines = [];
  for (const [x0, y0, z0, x1, y1, z1] of boxes) {
    const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const at = positions.length / 3;
    positions.push(...c.flat());
    for (const [a, b, d, e] of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) indices.push(at + a, at + b, at + d, at + a, at + d, at + e);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) edgeLines.push(...c[a], ...c[b]);
  }
  const bbox = [0, 1, 2].map((k) => Math.min(...boxes.map((b) => b[k]))).concat([0, 1, 2].map((k) => Math.max(...boxes.map((b) => b[k + 3]))));
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices), edgeLines: new Float32Array(edgeLines), bbox };
}
const gapsOf = (list) => list.map((g) => [g.axis, g.way, +g.value.toFixed(6)]);

test('gaps are to the nearest solid beside it along x and along y, each once, face to face', () => {
  const b = solid(box(0, 0));
  const right = solid(box(35, 5));
  const further = solid(box(60, 0));
  const behind = solid(box(2, 28));
  const above = solid(box(0, -40, 30)); // in front, but higher than the box: not beside it
  const gaps = meshGaps([b], [right, further, behind, above]);
  assert.deepEqual(gapsOf(gaps), [[0, 1, 15], [1, 1, 8]]);
  // The gap runs from a corner of one to the face of the other it would meet.
  assert.equal(gaps[0].from[0], 10);
  assert.equal(gaps[0].to[0], 25);
});

test('a solid in a tray finds the tray’s inner walls', () => {
  // A tray 100 × 60 with walls 5 thick and 25 high on a floor 5 thick, and a 20 mm cube on its floor.
  const tray = solid([0, 0, 0, 100, 60, 5], [0, 0, 5, 5, 60, 30], [95, 0, 5, 100, 60, 30], [5, 0, 5, 95, 5, 30], [5, 55, 5, 95, 60, 30]);
  const cube = solid([20, 12, 5, 40, 32, 25]);
  const gaps = meshGaps([cube], [tray]);
  assert.deepEqual(gapsOf(gaps), [[0, -1, 15], [1, -1, 7]]);
  assert.equal(gaps[0].to[0], 5); // on the inside of the left wall
});

test('the floor a solid stands on is no wall, nor the middle of one of its faces under the solid', () => {
  // The tray's floor is two triangles; the middle of one, at x 33.3 and y 40, lies under the cube.
  const tray = solid([0, 0, 0, 100, 60, 5], [0, 0, 5, 5, 60, 30], [95, 0, 5, 100, 60, 30], [5, 0, 5, 95, 5, 30], [5, 55, 5, 95, 60, 30]);
  const cube = solid([20, 30, 5, 40, 50, 25]);
  assert.deepEqual(gapsOf(meshGaps([cube], [tray])), [[0, -1, 15], [1, 1, 5]]);
});

test('a floor a hair out of level is no wall', () => {
  // As the kernel can give it: the tray's floor, and its corners, off level by a few millionths.
  const tray = solid([0, 0, 0, 100, 60, 5], [0, 0, 5, 5, 60, 30], [95, 0, 5, 100, 60, 30], [5, 0, 5, 95, 5, 30], [5, 55, 5, 95, 60, 30]);
  for (let n = 2; n < tray.positions.length; n += 3) if (tray.positions[n] === 5) tray.positions[n] = 5 + (n % 7) * 3e-6;
  const cube = solid([20, 12, 5, 40, 32, 25]);
  assert.deepEqual(gapsOf(meshGaps([cube], [tray])), [[0, -1, 15], [1, -1, 7]]);
});

test('touching solids have a gap of 0, overlapping ones none, and a solid beside another but higher up none', () => {
  assert.deepEqual(gapsOf(meshGaps([solid(box(0, 0))], [solid(box(-20, 0))])), [[0, -1, 0]]);
  assert.deepEqual(meshGaps([solid(box(0, 0))], [solid(box(-15, 0))]), []);
  assert.deepEqual(meshGaps([solid(box(0, 0))], [solid(box(30, 0, 25))]), []);
});

// A prism along axis n, from lo to hi, on a convex section given in the other two axes (in the
// order x, y, z leaves them), as a display mesh.
function prism(section, n, lo, hi) {
  const at = (q, h) => {
    const p = [0, 0, 0];
    const [u, v] = [0, 1, 2].filter((k) => k !== n);
    [p[u], p[v], p[n]] = [q[0], q[1], h];
    return p;
  };
  const ends = [lo, hi].map((h) => section.map((q) => at(q, h)));
  const positions = [...ends[0], ...ends[1]].flat();
  const m = section.length;
  const indices = [];
  const edgeLines = [];
  for (let i = 1; i + 1 < m; i++) indices.push(0, i, i + 1, m, m + i, m + i + 1);
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m;
    indices.push(i, j, m + j, i, m + j, m + i);
    edgeLines.push(...ends[0][i], ...ends[0][j], ...ends[1][i], ...ends[1][j], ...ends[0][i], ...ends[1][i]);
  }
  const all = [...ends[0], ...ends[1]];
  // Each triangle wound to face out, away from the middle, as the kernel winds them.
  const mid = [0, 1, 2].map((k) => all.reduce((sum, p) => sum + p[k], 0) / all.length);
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((q) => all[indices[t + q]]);
    const e1 = [0, 1, 2].map((k) => b[k] - a[k]);
    const e2 = [0, 1, 2].map((k) => c[k] - a[k]);
    const out = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (out.reduce((sum, value, k) => sum + value * (a[k] - mid[k]), 0) < 0) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
  }
  const bbox = [0, 1, 2].map((k) => Math.min(...all.map((p) => p[k]))).concat([0, 1, 2].map((k) => Math.max(...all.map((p) => p[k]))));
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices), edgeLines: new Float32Array(edgeLines), bbox };
}

test('an edge that crosses another edge is a gap too', () => {
  // A ridge along y, its sharp edge at x 10 and z 10, and a wedge standing up to its right, its
  // sharp edge at x 30 and y 50: no corner of either comes onto a face of the other, but the two
  // edges meet when the ridge moves 20 mm right.
  const ridge = prism([[0, 0], [10, 10], [0, 20]], 1, 0, 100); // section in x and z
  const wedge = prism([[30, 50], [40, 40], [40, 60]], 2, -5, 25); // section in x and y
  const gaps = meshGaps([ridge], [wedge]);
  assert.deepEqual(gapsOf(gaps.filter((g) => g.axis === 0)), [[0, 1, 20]]);
  assert.deepEqual(gaps[0].from, [10, 50, 10]);
});

test('solids that go through each other have no gap, though no corner of either is inside the other', () => {
  const across = solid([-30, -5, 0, 30, 5, 10]);
  const along = solid([-5, -30, 0, 5, 30, 10]);
  assert.deepEqual(meshGaps([across], [along]), []); // a cross of two bars on the bed, level with each other
  const plate = solid([-30, -30, 20, 30, 30, 25]);
  const rod = solid([-10, -10, 0, 10, 10, 60]);
  assert.deepEqual(meshGaps([rod], [plate]), []);
  // One inside the other altogether, and one just like the other, in the same place.
  assert.deepEqual(meshGaps([solid([-2, -2, 2, 2, 2, 4])], [solid(box(0, 0))]), []);
  assert.deepEqual(meshGaps([solid(box(0, 0))], [solid(box(0, 0))]), []);
});

// A ball as a display mesh, its rings and their points as many as given.
function ball(x, y, z, radius, rings = 24, around = 48) {
  const positions = [];
  const indices = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j < around; j++) {
      const [a, b] = [(Math.PI * i) / rings, (2 * Math.PI * j) / around];
      positions.push(x + radius * Math.sin(a) * Math.cos(b), y + radius * Math.sin(a) * Math.sin(b), z - radius * Math.cos(a));
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < around; j++) {
      const [a, b, c, d] = [i * around + j, i * around + ((j + 1) % around), (i + 1) * around + ((j + 1) % around), (i + 1) * around + j];
      if (i > 0) indices.push(a, b, c);
      if (i < rings - 1) indices.push(a, c, d);
    }
  }
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices), edgeLines: new Float32Array(0), faceGroups: new Uint32Array([0, indices.length]), bbox: [x - radius, y - radius, z - radius, x + radius, y + radius, z + radius] };
}

test('the edges between the facets of round faces count, and balls by the thousand triangles take no time', () => {
  // An edge standing up beside a ball's side: nothing but its facets' edges and corners is there to meet.
  const wedge = prism([[30, 1], [40, -9], [40, 11]], 2, -40, 40);
  const [gap] = meshGaps([ball(0, 0, 0, 10)], [wedge]).filter((g) => g.axis === 0);
  assert.ok(Math.abs(gap.value - (30 - Math.sqrt(99))) < 0.05, `${gap.value}`);
  const balls = Array.from({ length: 40 }, (_, n) => ball(25 * (n % 8) + 30, 25 * Math.floor(n / 8), 0, 10, 48, 96));
  const mine = ball(0, 0, 0, 10, 48, 96);
  meshGaps([mine], balls);
  const start = performance.now();
  for (let n = 0; n < 20; n++) assert.equal(meshGaps([mine], balls, [n / 10, 0, 0]).length, 1);
  assert.ok(performance.now() - start < 1000, `${performance.now() - start} ms for 20 moves`);
});

test('a gap typed on one side stays on that side, and meshes are got ready a few at a time when asked', () => {
  const b = solid(box(0, 0));
  const sides = [solid(box(-60, 0)), solid(box(35, 0))];
  assert.deepEqual(gapsOf(meshGaps([b], sides)), [[0, 1, 15]]);
  assert.deepEqual(gapsOf(meshGaps([b], sides, [0, 0, 0], { ways: [-1] })), [[0, -1, 40]]);
  assert.deepEqual(gapsOf(meshGaps([b], [sides[1]], [0, 0, 0], { ways: [-1] })), [[0, 1, 15]]); // nothing on that side
  const fresh = [solid(box(0, 0)), solid(box(35, 0))];
  assert.equal(meshGaps([fresh[0]], [fresh[1]], [0, 0, 0], { trees: 1 }), null);
  assert.deepEqual(gapsOf(meshGaps([fresh[0]], [fresh[1]], [0, 0, 0], { trees: 1 })), [[0, 1, 15]]);
  const round = [ball(0, 0, 0, 10), ball(35, 0, 0, 10)];
  assert.deepEqual(gapFaces(meshGaps([round[0]], [round[1]])[0], [round[0]], [round[1]], 0.25), [[0], [0]]);
});

test('solids are apart only where more than the given distance parts them everywhere', () => {
  const a = solid(box(0, 0));
  assert.equal(meshesApart(a, solid(box(20.2, 0)), 0.06), true);
  assert.equal(meshesApart(a, solid(box(20.05, 0)), 0.06), false);
  assert.equal(meshesApart(a, solid(box(15, 0)), 0.06), false);
  assert.equal(meshesApart(ball(0, 0, 0, 10), ball(20.1, 0, 0, 10), 0.06), true);
});
