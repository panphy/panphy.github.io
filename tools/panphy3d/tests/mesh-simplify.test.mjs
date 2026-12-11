// Taking triangles out of a mesh that has too many to make a solid of: no packages needed.
//   node --test tools/panphy3d/tests/mesh-simplify.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readStl, simplified, stlBytes } from '../js/mesh-simplify.js';

// A ball of radius r: an icosahedron with each face split in four, `splits` times over.
function ball(r, splits) {
  const t = (1 + Math.sqrt(5)) / 2;
  let points = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < splits; s++) {
    const mids = new Map();
    const mid = (a, b) => {
      const name = a < b ? `${a},${b}` : `${b},${a}`;
      if (!mids.has(name)) { mids.set(name, points.length); points.push(points[a].map((v, k) => (v + points[b][k]) / 2)); }
      return mids.get(name);
    };
    faces = faces.flatMap(([a, b, c]) => { const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)]; return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
  }
  points = points.map((q) => { const l = Math.hypot(...q); return q.map((v) => (v * r) / l); });
  return { positions: points.flat(), indices: faces.flat() };
}

// A ring: a tube of radius `tube` round a circle of radius `ring`.
function ring(R, tube, around, across) {
  const positions = [];
  const indices = [];
  for (let i = 0; i < around; i++) {
    for (let j = 0; j < across; j++) {
      const [u, v] = [(i / around) * 2 * Math.PI, (j / across) * 2 * Math.PI];
      positions.push((R + tube * Math.cos(v)) * Math.cos(u), (R + tube * Math.cos(v)) * Math.sin(u), tube * Math.sin(v));
      const [a, b, c, d] = [i * across + j, ((i + 1) % around) * across + j, ((i + 1) % around) * across + ((j + 1) % across), i * across + ((j + 1) % across)];
      indices.push(a, b, c, a, c, d);
    }
  }
  return { positions, indices };
}

// A box whose every side is a grid of n × n squares, two triangles to a square.
function gridBox(size, n) {
  const places = new Map();
  const positions = [];
  const indices = [];
  const at = (q) => {
    const name = q.join(',');
    if (!places.has(name)) { places.set(name, positions.length / 3); positions.push(...q.map((v) => (v * size) / n)); }
    return places.get(name);
  };
  for (let axis = 0; axis < 3; axis++) {
    for (const side of [0, n]) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const corner = (di, dj) => { const q = [0, 0, 0]; q[axis] = side; q[(axis + 1) % 3] = i + di; q[(axis + 2) % 3] = j + dj; return at(q); };
          const [a, b, c, d] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
          indices.push(...(side ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
        }
      }
    }
  }
  return { positions, indices };
}

const volumeOf = ({ positions: p, indices }) => {
  let six = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
    six += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return six / 6;
};
// Every edge is on two faces, once each way round: the surface is closed, and has one outside.
function closed({ indices }) {
  const edges = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const name = `${indices[i + k]},${indices[i + ((k + 1) % 3)]}`;
      edges.set(name, (edges.get(name) || 0) + 1);
    }
  }
  for (const [name, count] of edges) {
    const [a, b] = name.split(',');
    if (count !== 1 || edges.get(`${b},${a}`) !== 1) return false;
  }
  return true;
}
const holesIn = ({ positions, indices }) => { // V − E + F is 2 for a ball, 0 for a ring
  const edges = new Set();
  for (let i = 0; i < indices.length; i += 3) for (let k = 0; k < 3; k++) { const [a, b] = [indices[i + k], indices[i + ((k + 1) % 3)]]; edges.add(a < b ? `${a},${b}` : `${b},${a}`); }
  return 1 - (positions.length / 3 - edges.size + indices.length / 3) / 2;
};
const close = (got, want, by) => assert.ok(Math.abs(got - want) <= by * Math.abs(want), `${got} is not ${want}`);

test('a ball keeps its shape with a tenth of its triangles', () => {
  const fine = ball(10, 5); // 20,480 triangles
  assert.equal(fine.indices.length / 3, 20480);
  const less = simplified(fine, 2000);
  assert.ok(less.indices.length / 3 <= 2000 && less.indices.length / 3 > 1900);
  assert.ok(closed(less));
  assert.equal(holesIn(less), 0);
  close(volumeOf(less), (4 / 3) * Math.PI * 1000, 0.01);
  // Every point is still on the ball, near enough, and every face still looks outward.
  for (let i = 0; i < less.positions.length; i += 3) close(Math.hypot(less.positions[i], less.positions[i + 1], less.positions[i + 2]), 10, 0.01);
  for (let i = 0; i < less.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => less.positions.slice(less.indices[i + k] * 3, less.indices[i + k] * 3 + 3));
    const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    assert.ok(n[0] * a[0] + n[1] * a[1] + n[2] * a[2] > 0);
  }
});

test('a ring stays a ring', () => {
  const fine = ring(15, 4, 120, 60); // 14,400 triangles
  const less = simplified(fine, 3000);
  assert.ok(less.indices.length / 3 <= 3000);
  assert.ok(closed(less));
  assert.equal(holesIn(less), 1);
  close(volumeOf(less), 2 * Math.PI * 15 * Math.PI * 16, 0.02);
});

test('flat sides lose their triangles first, and nothing of their shape', () => {
  const fine = gridBox(20, 12); // 1,728 triangles
  const less = simplified(fine, 12);
  assert.equal(less.indices.length / 3, 12);
  assert.ok(closed(less));
  close(volumeOf(less), 8000, 1e-9);
  // A mesh that already has few enough is left alone.
  assert.equal(simplified(less, 12), less);
});

test('an STL file is read, binary or text, with shared corners made one', () => {
  const box = gridBox(10, 1);
  const back = readStl(stlBytes(box));
  assert.equal(back.indices.length / 3, 12);
  assert.equal(back.positions.length / 3, 8);
  close(volumeOf(back), 1000, 1e-9);
  const lines = ['solid box'];
  for (let i = 0; i < box.indices.length; i += 3) {
    lines.push('facet normal 0 0 0', 'outer loop', ...[0, 1, 2].map((k) => `vertex ${box.positions.slice(box.indices[i + k] * 3, box.indices[i + k] * 3 + 3).join(' ')}`), 'endloop', 'endfacet');
  }
  const text = readStl(new TextEncoder().encode([...lines, 'endsolid box'].join('\n')).buffer);
  assert.equal(text.positions.length / 3, 8);
  close(volumeOf(text), 1000, 1e-9);
  assert.equal(readStl(new TextEncoder().encode('ISO-10303-21; a STEP file').buffer), null);
  assert.equal(readStl(new ArrayBuffer(10)), null);
});
