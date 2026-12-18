// Face colors (carryFaceColors in geom.js): which faces of a changed solid keep a face's color.
//   node --test tools/panphy3d/tests/face-colors.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { carryFaceColors } from '../js/geom.js';

// A display mesh of boxes, one face for each quad given as four corners counterclockwise seen from
// outside, in the order given.
function meshOf(quads) {
  const positions = [];
  const indices = [];
  const faceGroups = [];
  const facePlanar = [];
  for (const quad of quads) {
    const base = positions.length / 3;
    faceGroups.push(indices.length, 6);
    facePlanar.push(1);
    for (const p of quad) positions.push(...p);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const all = quads.flat();
  const lo = [0, 1, 2].map((k) => Math.min(...all.map((p) => p[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...all.map((p) => p[k])));
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices), faceGroups: Uint32Array.from(faceGroups), facePlanar: Uint8Array.from(facePlanar), bbox: [...lo, ...hi] };
}

// The six faces of a box from (x0, y0, z0) to (x1, y1, z1), in the order given by `order`
// (names: bottom, top, front, back, left, right).
function box([x0, y0, z0], [x1, y1, z1], order = ['bottom', 'top', 'front', 'back', 'left', 'right']) {
  const faces = {
    bottom: [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]],
    top: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    front: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    back: [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]],
    left: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    right: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]
  };
  return meshOf(order.map((name) => faces[name]));
}

const RED = '#ff0000';
const BLUE = '#0000ff';

test('a moved solid keeps the colors of its faces in order', () => {
  const old = box([0, 0, 0], [10, 10, 10]);
  const moved = { ...old, positions: old.positions.map((v, i) => v + [5, -3, 2][i % 3]) };
  assert.deepEqual(carryFaceColors([{ mesh: old, colors: { 1: RED } }], moved), { 1: RED });
});

test('faces that stay where they were keep their colors in a new order', () => {
  const old = box([0, 0, 0], [10, 10, 10]);
  const next = box([0, 0, 0], [10, 10, 10], ['top', 'right', 'bottom', 'left', 'back', 'front']);
  assert.deepEqual(carryFaceColors([{ mesh: old, colors: { 1: RED, 2: BLUE } }], next), { 0: RED, 5: BLUE });
});

test('a pulled face keeps its color, and so does a side it made taller', () => {
  const old = box([0, 0, 0], [10, 10, 10]);
  const next = box([0, 0, 0], [10, 10, 15], ['front', 'top', 'bottom', 'back', 'left', 'right']);
  // top (1) red, front (2) blue
  assert.deepEqual(carryFaceColors([{ mesh: old, colors: { 1: RED, 2: BLUE } }], next), { 0: BLUE, 1: RED });
});

test('a face facing the other way on the painted plane takes no color', () => {
  const old = box([0, 0, 0], [10, 10, 10]);
  const above = box([0, 0, 10], [10, 10, 20], ['bottom', 'front', 'back', 'left', 'right', 'top']);
  assert.equal(carryFaceColors([{ mesh: old, colors: { 1: RED } }], above)?.[0], undefined);
});

test('a merge keeps the colors of both solids', () => {
  const a = box([0, 0, 0], [10, 10, 10]);
  const b = box([20, 0, 0], [30, 10, 10]);
  const both = meshOf([...[a, b].flatMap((m) => {
    const quads = [];
    for (let f = 0; f < 6; f++) quads.push([0, 1, 2, 3].map((k) => [...m.positions.slice((f * 4 + k) * 3, (f * 4 + k) * 3 + 3)]));
    return quads;
  })]);
  assert.deepEqual(carryFaceColors([{ mesh: a, colors: { 1: RED } }, { mesh: b, colors: { 5: BLUE } }], both), { 1: RED, 11: BLUE });
});

test('no colors give none', () => {
  const old = box([0, 0, 0], [10, 10, 10]);
  assert.equal(carryFaceColors([{ mesh: old, colors: {} }], old), null);
  assert.equal(carryFaceColors([], old), null);
});

test('a solid made again at another size keeps a face it cannot find in its place', () => {
  const old = box([0, 0, 0], [10, 10, 10]);
  const larger = box([5, 5, 5], [25, 25, 25]);
  // A round face is simplified here as a face that moved off its old surface: the front, made
  // flat-faced as not planar so the pulled-face rule leaves it.
  old.facePlanar[2] = 0;
  larger.facePlanar[2] = 0;
  // Meshed afresh, so no one matrix carries the old points onto the new: the front's corners
  // start elsewhere, as a round face meshed at another size has other triangles.
  const front = larger.positions.slice(2 * 12, 3 * 12);
  larger.positions.set([...front.slice(3), ...front.slice(0, 3)], 2 * 12);
  assert.deepEqual(carryFaceColors([{ mesh: old, colors: { 2: RED } }], larger), { 2: RED });
});
