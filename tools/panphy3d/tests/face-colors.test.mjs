// Face colors (carryFaceColors and nearestColors in geom.js): which faces of a changed solid keep a face's color.
//   node --test tools/panphy3d/tests/face-colors.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { carryFaceColors, hasEdges, nearestColors } from '../js/geom.js';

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

test('what is cut out of a solid leaves none of its colors on the pocket', () => {
  // A cutter sunk into a plate, its top red and its right side blue. The pocket's floor faces up
  // as the cutter's top did, and its left wall faces right as the cutter's right side did, but
  // neither is a face of the cutter's that was left where it was.
  const cutter = box([10, 10, 5], [20, 20, 15]);
  const floor = [[10, 10, 5], [20, 10, 5], [20, 20, 5], [10, 20, 5]];
  const wall = [[10, 10, 5], [10, 20, 5], [10, 20, 10], [10, 10, 10]];
  const plate = box([0, 0, 0], [30, 30, 10]);
  const quads = [];
  for (let f = 0; f < 6; f++) quads.push([0, 1, 2, 3].map((k) => [...plate.positions.slice((f * 4 + k) * 3, (f * 4 + k) * 3 + 3)]));
  const pocketed = meshOf([...quads, floor, wall]);
  assert.equal(carryFaceColors([{ mesh: cutter, colors: { 1: RED, 5: BLUE }, gone: true }], pocketed), null);
  // The plate's own colors stay, the cutter's or not.
  assert.deepEqual(carryFaceColors([{ mesh: plate, colors: { 0: BLUE } }, { mesh: cutter, colors: { 1: RED }, gone: true }], pocketed), { 0: BLUE });
});

test('a neighbor that runs close to a painted face does not stop its color going with it', () => {
  // The top of a box is pulled up; a narrow face beside it (a chamfer's strip, a gear's flank)
  // has points within reach of where the top was, though too few to take its color.
  const old = box([0, 0, 0], [10, 10, 10]);
  const up = box([0, 0, 0], [10, 10, 15]);
  const quads = [];
  for (let f = 0; f < 6; f++) quads.push([0, 1, 2, 3].map((k) => [...up.positions.slice((f * 4 + k) * 3, (f * 4 + k) * 3 + 3)]));
  // A strip level with the old top, facing up, mostly outside it.
  const strip = [[9.95, 0, 10], [14, 0, 10], [14, 10, 10], [9.95, 10, 10]];
  const next = meshOf([...quads, strip]);
  assert.deepEqual(carryFaceColors([{ mesh: old, colors: { 1: RED } }], next), { 1: RED });
});

test('a dome over a painted face takes its color on every face of it, but only where faces can have moved', () => {
  const old = box([0, 0, 0], [10, 10, 10]);
  // The top replaced by four leaning faces that meet over its middle, each over a quarter of it.
  const apex = [5, 5, 14];
  const rim = [[0, 0, 10], [10, 0, 10], [10, 10, 10], [0, 10, 10]];
  const sides = [0, 1, 2, 3].map((k) => [rim[k], rim[(k + 1) % 4], apex, apex]);
  const quads = [];
  for (const f of [0, 2, 3, 4, 5]) quads.push([0, 1, 2, 3].map((k) => [...old.positions.slice((f * 4 + k) * 3, (f * 4 + k) * 3 + 3)]));
  const domed = meshOf([...quads, ...sides]);
  for (const f of [5, 6, 7, 8]) domed.facePlanar[f] = 0;
  assert.deepEqual(carryFaceColors([{ mesh: old, colors: { 1: RED } }], domed), { 5: RED, 6: RED, 7: RED, 8: RED });
  // After a cut or a merge the face is gone, not moved: nothing over it is painted.
  assert.equal(carryFaceColors([{ mesh: old, colors: { 1: RED } }], domed, false), null);
});

test('a piece cut from a solid takes no color for a face that went with the other piece', () => {
  // The lower half of a box with a painted top is a box too, its faces in another order: its
  // side must not take the color for standing where the top stood in the list.
  const old = box([0, 0, 0], [10, 10, 10]);
  const lower = box([0, 0, 0], [10, 10, 5], ['bottom', 'left', 'front', 'back', 'top', 'right']);
  assert.equal(carryFaceColors([{ mesh: old, colors: { 1: RED } }], lower, false), null);
  // Its front, left where it was though cut shorter, keeps its color.
  assert.deepEqual(carryFaceColors([{ mesh: old, colors: { 1: RED, 2: BLUE } }], lower, false), { 2: BLUE });
});

// A post: a round side of `sides` flat quads, all one face or a face each, then its two ends.
function post(sides, each) {
  const r = 10;
  const at = (i, z) => [r * Math.cos((2 * Math.PI * i) / sides), r * Math.sin((2 * Math.PI * i) / sides), z];
  const quads = Array.from({ length: sides }, (_, i) => [at(i, 0), at(i + 1, 0), at(i + 1, 20), at(i, 20)]);
  const ends = [0, 20].flatMap((z) => Array.from({ length: sides }, (_, i) => (z ? [[0, 0, z], at(i, z), at(i + 1, z), [0, 0, z]] : [[0, 0, z], at(i + 1, z), at(i, z), [0, 0, z]])));
  const mesh = meshOf([...quads, ...ends]);
  const n = 6 * sides;
  const groups = [...(each ? quads.flatMap((_, i) => [i * 6, 6]) : [0, n]), n, n, 2 * n, n];
  return { ...mesh, faceGroups: Uint32Array.from(groups) };
}

test('the facets of a painted curved face are painted, however large, and it is again when smooth', () => {
  const smooth = post(96, false);
  for (const sides of [5, 12]) {
    const facets = post(sides, true);
    const colors = nearestColors(smooth, { 0: RED, 2: BLUE }, facets);
    assert.deepEqual(colors, { ...Object.fromEntries(Array.from({ length: sides }, (_, i) => [i, RED])), [sides + 1]: BLUE });
    assert.deepEqual(nearestColors(facets, colors, smooth), { 0: RED, 2: BLUE });
  }
  // One facet of many painted is not the color of the whole side, and no colors are none.
  assert.equal(nearestColors(post(12, true), { 3: RED }, smooth), undefined);
  assert.equal(nearestColors(smooth, undefined, smooth), undefined);
});

test('a ball has only seams, which are no edges to sweep along', () => {
  const mesh = (...faces) => ({ edgeFaces: Int32Array.from(faces), edgeGroups: Uint32Array.from(faces.flatMap((_, i) => (i % 2 ? [] : [0, 8]))) });
  assert.equal(hasEdges(mesh(0, -1)), false);
  assert.equal(hasEdges(mesh()), false);
  assert.equal(hasEdges(mesh(0, -1, 0, 1)), true);
});

test('a face takes no color from a painted one beside it where an unpainted face fits better', () => {
  // A low pyramid: near its point, every side is within reach of the others. One of its foot's edges moves.
  const pyramid = (foot) => {
    const at = (i) => [(i === 0 ? foot : 12) * Math.cos((Math.PI * i) / 4), 12 * Math.sin((Math.PI * i) / 4), 0];
    return meshOf([...Array.from({ length: 8 }, (_, i) => [at(i), at((i + 1) % 8), [0, 0, 1.2], at(i)]), [at(7), at(5), at(3), at(1)]]);
  };
  const colors = carryFaceColors([{ mesh: pyramid(12), colors: { 3: RED } }], pyramid(11.9));
  assert.deepEqual(colors, { 3: RED });
});

test('a flat face pulled out with a twist keeps its color, though it has turned off its place', () => {
  const ell = [[0, 0], [20, 0], [20, 6], [6, 6], [6, 20], [0, 20]];
  // Its ends as two quads each, one face; sides flat between, or turned by a quarter about the middle.
  const solid = (z, turn) => {
    const at = ([x, y], k) => { const [u, v] = [x - 10, y - 10]; return k ? [10 + u * Math.cos(turn) - v * Math.sin(turn), 10 + u * Math.sin(turn) + v * Math.cos(turn), z] : [x, y, 0]; };
    const ends = [0, 1].flatMap((k) => [[0, 1, 2, 3], [0, 3, 4, 5]].map((quad) => (k ? quad : [...quad].reverse()).map((i) => at(ell[i], k))));
    const mesh = meshOf([...ends, ...ell.map((p, i) => [at(p, 0), at(ell[(i + 1) % 6], 0), at(ell[(i + 1) % 6], 1), at(p, 1)])]);
    const sides = ell.flatMap((_, i) => [24 + 6 * i, 6]);
    return { ...mesh, faceGroups: Uint32Array.from([0, 12, 12, 12, ...sides]), facePlanar: Uint8Array.from([1, 1, ...ell.map(() => (turn ? 0 : 1))]) };
  };
  const colors = carryFaceColors([{ mesh: solid(8, 0), colors: { 1: RED } }], solid(16, Math.PI / 2));
  assert.equal(colors?.[1], RED);
});
