// Which edges a solid hides itself (edgeSides in js/geom-mesh.js): the sides handed to the view.
//   node --test tools/panphy3d/tests/edge-sides.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { edgeSides } from '../js/geom.js';

// An upright solid on a polygon (counterclockwise), each side a face with corners of its own.
function upright(pts, h, nudge = 0) {
  const [positions, indices, lines] = [[], [], []];
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    const base = positions.length / 3;
    positions.push(x + nudge, y, 0, u + nudge, v, 0, u + nudge, v, h, x + nudge, y, h);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    lines.push(x, y, 0, x, y, h);
  });
  return [positions, indices, lines].map((list, i) => (i === 1 ? Uint32Array : Float32Array).from(list));
}
const L = [[0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [0, 20]];
const around = ({ a, b }, s) => [[...a.slice(s * 4, s * 4 + 3)], [...b.slice(s * 3, s * 3 + 3)]].map((n) => n.map((x) => Math.round(x) + 0).join()).sort();

test('each edge has the outward normals of its two faces, and an inside corner is marked', () => {
  const sides = edgeSides(...upright(L, 5));
  assert.deepEqual(around(sides, 0), ['-1,0,0', '0,-1,0']);
  assert.deepEqual(around(sides, 1), ['0,-1,0', '1,0,0']);
  assert.deepEqual(L.map((_, s) => sides.a[s * 4 + 3]), [0, 0, 0, -1, 0, 0]);
});

test('a face and its edge that differ by a rounding still match', () => {
  for (const off of [0.0004, 0.00051, -0.0005]) {
    const sides = edgeSides(...upright(L, 5, off));
    assert.deepEqual(around(sides, 1), ['0,-1,0', '1,0,0'], `off by ${off}`);
  }
});

test('an edge without exactly two faces has no sides, so it is always drawn', () => {
  const [positions, indices, lines] = upright(L, 5);
  const open = edgeSides(positions, indices.slice(6), lines); // the first side is missing
  assert.deepEqual([...open.a.slice(0, 8)], Array(8).fill(0));
  assert.deepEqual(around(open, 2), ['0,1,0', '1,0,0']);
  const stray = edgeSides(positions, indices, Float32Array.from([50, 50, 0, 50, 50, 5, 1, 1, 1, 1, 1, 1]));
  assert.ok([...stray.a, ...stray.b].every((x) => x === 0));
  assert.equal(edgeSides(positions, indices, []).a.length, 0);
});
