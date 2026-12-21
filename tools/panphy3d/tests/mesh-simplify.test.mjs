// Taking triangles out of a mesh that has too many to make a solid of: no packages needed.
//   node --test tools/panphy3d/tests/mesh-simplify.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { stlTriangles } from '../js/kernel-sizes.js';
import { mended, openSides, readStl, simplified, stlBytes, surfacesOf, uncollapsed } from '../js/mesh-simplify.js';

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
  // A binary file with a few bytes after its last triangle, as some programs write, is still read.
  const padded = new Uint8Array(stlBytes(box).byteLength + 2);
  padded.set(new Uint8Array(stlBytes(box)));
  assert.equal(readStl(padded.buffer).indices.length / 3, 12);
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

test('a text STL written in capitals, or with Windows line ends, is read all the same', () => {
  const facet = 'facet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1e1 0 0\nvertex 0 10 0\nendloop\nendfacet\n';
  const text = `solid part\n${facet}endsolid part\n`;
  for (const one of [text, text.toUpperCase(), text.replaceAll('\n', '\r\n')]) {
    const data = new TextEncoder().encode(one).buffer;
    assert.equal(stlTriangles(data), 1);
    assert.deepEqual(readStl(data).positions, [0, 0, 0, 10, 0, 0, 0, 10, 0]);
  }
});

test('collapsed triangles are left out, and that leaves no gap', () => {
  const { positions, indices } = gridBox(10, 2);
  const [a, b] = indices.slice(-3); // on the side at 10, where single precision is coarser than 1e-9
  // The same point twice over, and a point that is the same once a file has rounded it.
  const near = positions.length / 3;
  const mesh = { positions: [...positions, positions[b * 3], positions[b * 3 + 1], positions[b * 3 + 2] + 1e-9], indices: [...indices, a, a, b, a, b, b, a, b, near] };
  assert.deepEqual(uncollapsed(mesh).indices, indices);
  assert.equal(openSides({ positions, indices }), 0);
  assert.equal(readStl(stlBytes(mesh)).indices.length, indices.length);
  // Kept as the kind of list it came in, and the same mesh where there is nothing to leave out.
  const typed = { positions: Float32Array.from(mesh.positions), indices: Uint32Array.from(mesh.indices) };
  assert.deepEqual(uncollapsed(typed).indices, Uint32Array.from(indices));
  const clean = { positions, indices };
  assert.equal(uncollapsed(clean), clean);
});

test('a hairline gap is closed, and a real hole is not', () => {
  const box = gridBox(10, 4);
  assert.equal(mended(box), box);
  // One triangle's corner drawn back leaves a slit that closes on itself.
  const slit = (by) => {
    const at = box.positions.length / 3;
    const v = box.indices.at(-1);
    return { positions: [...box.positions, ...box.positions.slice(v * 3, v * 3 + 3).map((c) => c * (1 - by))], indices: [...box.indices.slice(0, -1), at] };
  };
  const thin = slit(0.0005);
  assert.ok(openSides(thin) > 0);
  const whole = mended(thin);
  assert.equal(openSides(whole), 0);
  close(volumeOf(whole), 1000, 1e-3);
  // Points next to each other along a gap and all but in one place are made one: here the
  // needle between them is missing, and no triangle is needed in its stead.
  const [p, q, r] = box.indices.slice(-3);
  const at = box.positions.length / 3;
  const needle = { positions: [...box.positions, ...box.positions.slice(q * 3, q * 3 + 3).map((c) => c * (1 - 5e-6))], indices: [...box.indices.slice(0, -3), p, at, r, at, q, r] };
  assert.equal(openSides(needle), 3);
  assert.equal(openSides(mended(needle)), 0);
  assert.equal(mended(needle).indices.length, box.indices.length);
  const hole = { positions: box.positions, indices: box.indices.slice(3) };
  assert.equal(openSides(hole), 3);
  assert.equal(openSides(mended(hole)), 3);
});

test('a mesh is taken apart into its closed surfaces, each with the cavities in it', () => {
  // A ball in a hollow ball, and another to one side with two hollows: [radius, x, facing inward].
  const parts = [[10, 0], [8, 0, true], [4, 0], [2, 0, true], [9, 30], [2, 26, true], [3, 34, true]];
  const build = (flip) => {
    const positions = [];
    const indices = [];
    for (const [r, x, inward] of parts) {
      const one = ball(r, 2);
      const from = positions.length / 3;
      positions.push(...one.positions.map((v, i) => (i % 3 ? v : v + x)));
      for (let i = 0; i < one.indices.length; i += 3) {
        const [a, b, c] = one.indices.slice(i, i + 3).map((at) => at + from);
        indices.push(...(Boolean(inward) !== flip ? [a, c, b] : [a, b, c]));
      }
    }
    return { positions, indices };
  };
  const radius = ({ positions: p, indices }) => {
    const along = indices.map((at) => p[at * 3 + 1]);
    return Math.round((Math.max(...along) - Math.min(...along)) / 2);
  };
  // The same where the whole mesh is inside out.
  for (const flip of [false, true]) {
    const found = surfacesOf(build(flip));
    assert.deepEqual(found.map(({ outer, cavities }) => [radius(outer), cavities.map(radius).sort()]), [[10, [8]], [9, [2, 3]], [4, [2]]]);
  }
});

test('a surface that holds next to nothing is left out, unless there is nothing else', () => {
  const [big, speck] = [ball(10, 2), ball(1e-3, 1)];
  const from = big.positions.length / 3;
  const both = { positions: [...big.positions, ...speck.positions.map((v, i) => (i % 3 ? v : v + 30))], indices: [...big.indices, ...speck.indices.map((i) => i + from)] };
  assert.equal(surfacesOf(both).length, 2);
  assert.equal(surfacesOf(both, 1e-6).length, 1);
  assert.equal(surfacesOf(speck, 1e-6).length, 1);
});

test('an STL file with a coordinate that is no number is refused, and never mended', () => {
  const box = gridBox(10, 1);
  // A binary file with one corner's x not a number, and one with it infinite.
  for (const value of [NaN, Infinity]) {
    const bytes = stlBytes(box).slice(0);
    new DataView(bytes).setFloat32(96, value, true);
    assert.throws(() => readStl(bytes), /BAD_STL/);
  }
  // A text file written with decimal commas.
  const lines = ['solid box'];
  for (let i = 0; i < box.indices.length; i += 3) {
    lines.push('facet normal 0 0 0', 'outer loop', ...[0, 1, 2].map((k) => `vertex ${box.positions.slice(box.indices[i + k] * 3, box.indices[i + k] * 3 + 3).map((v) => `${v},5`).join(' ')}`), 'endloop', 'endfacet');
  }
  assert.throws(() => readStl(new TextEncoder().encode([...lines, 'endsolid box'].join('\n')).buffer), /BAD_STL/);
  // A gap with such a point in it, however it came to be there, is left open rather than searched for ever.
  const open = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, NaN, 1, 0, 0.5, 0.5, 1], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4] };
  assert.equal(mended(open).indices.length, 12);
});
