import assert from 'node:assert/strict';
import test from 'node:test';
import { box2d, clearOfAxis, domeMiddle, tidyAngle, turnCenter, turnedProfile, turnedSketch, mirroredProfile, fromAxis, joinedToAxis, knobChange, movedProfile, outline2d, partsOf, planeFrom, planeShift, pointInside, polygonArea, profileCenter, profileKnobs, profileShape, scaledProfile, sketchCenter, straightBehind, textsIn, wallDepths, onFlatFace, reachAlong, isRodEnd, roundFrames, roundOutline, cellsOf, faceBorder, meshCentroid, straightSides, edgeCatches, caughtTurn, parallelPairs, lineSnap, lineSpan, levelFaces, middleLevel, faceOutline, pulledEnd, plainCylinder, alignTarget, axisMiddle, axisOnFace, matchingPart, threadProfile, MATCH_WALL, fillRegion } from '../js/geom.js';

const rect = (cx, cy, w, h) => ({ kind: 'rect', cx, cy, w, h });
const circle = (cx, cy, r, ry) => ({ kind: 'circle', cx, cy, r, ...(ry ? { ry } : {}) });
const combo = (op, ...profiles) => ({ kind: 'combo', op, parts: profiles.map((profile) => ({ profile })) });

test('the wall check keeps near-rim hits when it skips rays outside each triangle', () => {
  const cap = [[0, 0, 1], [6, 0, 1], [0, 6, 1]];
  const farSide = cap.map(([x, y]) => [x, y, -3]);
  // Only the sample toward the first corner (0.2, 0.2) meets this small ledge. It falls
  // just outside its nominal bounds and inside the ray/triangle tolerance.
  const ledge = [[0.15, 0.20000005, 0.75], [0.45, 0.20000005, 0.75], [0.15, 0.5, 0.75]];
  for (const upright of [true, false]) {
    const n = upright ? [0, 0, 1] : [1, 0, 0];
    for (const [points, want] of [[cap, Infinity], [[...cap, ...farSide], 4], [[...cap, ...farSide, ...ledge], 0.25]]) {
      const positions = points.flatMap(([x, y, z]) => upright ? [x, y, z] : [z, x, y]);
      const faceGroups = points.flatMap((_, i) => i % 3 === 0 ? [i, 3] : []);
      assert.equal(wallDepths({ positions, indices: points.map((_, i) => i), faceGroups }, 0, n).wall, want);
    }
  }
});

const close = (actual, expected, tol = 1e-5) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} is not ${expected}`);

// A display mesh from faces given as triangles, each face with one normal and a flat flag.
function meshOf(faces) {
  const positions = [], normals = [], indices = [], faceGroups = [], facePlanar = [];
  for (const { tris, n, flat } of faces) {
    faceGroups.push(indices.length, tris.length * 3);
    facePlanar.push(flat ? 1 : 0);
    for (const tri of tris) for (const p of tri) {
      indices.push(positions.length / 3);
      positions.push(...p);
      normals.push(...n);
    }
  }
  return { positions: Float32Array.from(positions), normals: Float32Array.from(normals), indices: Uint32Array.from(indices), faceGroups: Uint32Array.from(faceGroups), facePlanar: Uint8Array.from(facePlanar) };
}
const square = (z) => [[[0, 0, z], [10, 0, z], [10, 10, z]], [[0, 0, z], [10, 10, z], [0, 10, z]]];
// A side band of a 10 mm square rod between two heights, shown as one curved face.
const band = (z0, z1) => ({ tris: [[[0, 0, z0], [10, 0, z0], [10, 0, z1]], [[10, 10, z0], [0, 10, z0], [0, 10, z1]]], n: [0, -1, 0], flat: false });
const rod = (extra = []) => meshOf([
  { tris: square(10), n: [0, 0, 1], flat: true },
  { tris: square(0), n: [0, 0, -1], flat: true },
  band(0, 5),
  band(5, 10),
  ...extra
]);

test('a rod end is one of two opposed flat ends with nothing standing past it', () => {
  const plain = rod();
  assert.deepEqual([0, 1, 2, 3].map((f) => isRodEnd(plain, f)), [true, true, false, false]);
  // A spike above the top rules out the top only.
  const spiked = rod([{ tris: [[[4, 4, 9], [6, 4, 9], [5, 5, 12]]], n: [0, -1, 0], flat: false }]);
  assert.deepEqual([isRodEnd(spiked, 0), isRodEnd(spiked, 1)], [false, true]);
  // A third flat face, or ends that do not face apart, are not a rod.
  assert.equal(isRodEnd(rod([{ tris: square(5), n: [0, 0, 1], flat: true }]), 0), false);
  const tilted = meshOf([{ tris: square(10), n: [0, 0, 1], flat: true }, { tris: square(0), n: [0, 0.6, -0.8], flat: true }]);
  assert.equal(isRodEnd(tilted, 0), false);
});

// A cylinder of radius r and height h standing on c along u, its side squashed across by squash.
function cylinderMesh(c, u, r, h, squash = 1) {
  const e1 = Math.abs(u[0]) < 0.9 ? [0, u[2], -u[1]] : [-u[2], 0, u[0]];
  const l1 = Math.hypot(...e1);
  const a = e1.map((v) => v / l1);
  const b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];
  const at = (t, z) => [0, 1, 2].map((i) => c[i] + a[i] * r * Math.cos(t) + b[i] * r * squash * Math.sin(t) + u[i] * z);
  const steps = 32;
  const ts = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * 2 * Math.PI);
  const cap = (z) => ts.slice(1).map((t, i) => [c.map((v, k) => v + u[k] * z), at(ts[i], z), at(t, z)]);
  const side = ts.slice(1).flatMap((t, i) => [[at(ts[i], 0), at(t, 0), at(t, h)], [at(ts[i], 0), at(t, h), at(ts[i], h)]]);
  return meshOf([{ tris: cap(h), n: u, flat: true }, { tris: side, n: a, flat: false }, { tris: cap(0), n: u.map((v) => -v), flat: true }]);
}

test('a plain cylinder is known by its mesh, whichever way it stands', () => {
  const u = [0.6, 0, 0.8];
  const found = plainCylinder(cylinderMesh([3, -2, 7], u, 5, 12));
  assert.ok(found);
  close(found.dia, 10, 1e-3);
  close(found.h, 12, 1e-3);
  // From one end along the axis to the other.
  const sign = Math.sign(found.dir[2]);
  for (let i = 0; i < 3; i++) close(found.dir[i], sign * u[i], 1e-4);
  const base = sign > 0 ? [3, -2, 7] : [3, -2, 7].map((v, i) => v + u[i] * 12);
  for (let i = 0; i < 3; i++) close(found.base[i], base[i], 1e-3);
  // An elliptical post, or a rod with a fourth face, is not one.
  assert.equal(plainCylinder(cylinderMesh([0, 0, 0], [0, 0, 1], 5, 12, 0.9)), null);
  assert.equal(plainCylinder(rod()), null);
});

test('a threaded rod and a threaded hole each make the part that fits them', () => {
  const rod = { kind: 'coil', p: { dia: 10, wire: 1.5, pitch: 1.75, turns: 12, shape: 'triangle', solid: true } };
  const hole = matchingPart(rod);
  assert.equal(hole.kind, 'tapped');
  assert.deepEqual([hole.p.thread, hole.p.wire, hole.p.pitch, hole.p.clear, hole.p.h, hole.p.iso], [10, 1.5, 1.75, 0.2, 10, undefined]);
  // A wall at least MATCH_WALL thick round the thread's tips, grown by the clearance.
  assert.ok(hole.p.dia / 2 - threadProfile({ dia: 10, wire: 1.5, pitch: 1.75, grow: 0.2 }).high >= MATCH_WALL);
  // Back again: the rod of the hole's thread, longer than the hole is deep.
  const again = matchingPart(hole);
  assert.deepEqual([again.kind, again.p.dia, again.p.wire, again.p.pitch, again.p.shape, again.p.solid, again.p.clear], ['coil', 10, 1.5, 1.75, 'triangle', true, undefined]);
  close(again.p.turns * again.p.pitch, 20);
  // ISO parts stay ISO, each with its own clearance.
  const iso = matchingPart({ kind: 'tapped', p: { dia: 20, h: 8, thread: 8, wire: 1.5, pitch: 1.25, clear: 0.3, iso: true } });
  assert.deepEqual([iso.p.iso, iso.p.clear, iso.p.dia], [true, 0.2, 8]);
  assert.equal(matchingPart({ kind: 'coil', p: { dia: 20, wire: 2, pitch: 5, turns: 6 } }), null, 'a spring');
  assert.equal(matchingPart({ kind: 'box', p: { w: 1, d: 1, h: 1 } }), null);
});

test('a straight extension can be pushed back to where the sides stop running straight', () => {
  const mesh = rod();
  // The band from 5 to 10 runs along the push; the thread band below it does not.
  assert.equal(straightBehind(mesh, 0, [0, 0, 1], new Set([3])), 5);
  assert.equal(straightBehind(mesh, 0, [0, 0, 1], new Set()), 0);
  assert.equal(straightBehind(mesh, 0, [0, 0, 1], new Set([1, 2, 3])), 0, 'nothing else: no straight part to retract');
});

test('a point is on a flat face only inside its triangles and in its plane', () => {
  const mesh = rod();
  assert.equal(onFlatFace(mesh, 0, [3, 7, 10], [0, 0, 1]), true);
  assert.equal(onFlatFace(mesh, 1, [3, 7, 0], [0, 0, -1]), true, 'the second face in the mesh');
  assert.equal(onFlatFace(mesh, 0, [12, 7, 10], [0, 0, 1]), false, 'beside it');
  assert.equal(onFlatFace(mesh, 0, [3, 7, 9], [0, 0, 1]), false, 'below it');
  assert.equal(reachAlong(mesh, [0, 0, 1]), 10);
  assert.equal(reachAlong(mesh, [-1, 0, 0]), 0);
});

test('the wall check ignores faces that run along the push', () => {
  const ledge = { tris: [[[1, 1, 7], [9, 1, 7], [9, 9, 7]], [[1, 1, 7], [9, 9, 7], [1, 9, 7]]], n: [0, 0, 1], flat: false };
  const mesh = rod([ledge]);
  close(wallDepths(mesh, 0, [0, 0, 1]).wall, 3);
  close(wallDepths(mesh, 0, [0, 0, 1], new Set([4])).wall, 10);
});

test('a face whose far side is not level with it has no way through', () => {
  // Level: every ray leaves at the bottom, 10 below.
  assert.deepEqual(wallDepths(rod(), 0, [0, 0, 1]), { wall: 10, deepest: 10 });
  // A ledge under the middle only, as a thread's flank sits under a rod's rim: the rays there
  // leave at 3, those at the edge still at 10.
  const ledge = { tris: [[[1, 1, 7], [9, 1, 7], [9, 9, 7]], [[1, 1, 7], [9, 9, 7], [1, 9, 7]]], n: [0, 0, 1], flat: false };
  const { wall, deepest } = wallDepths(rod([ledge]), 0, [0, 0, 1]);
  close(wall, 3);
  close(deepest, 10);
});

test('drawings on one face share a plane, and those on another do not', () => {
  const top = planeFrom([3, 4, 20], [0, 0, 1]);
  assert.deepEqual(planeShift(top, planeFrom([-8, 1, 20], [0, 0, 1])), [0, 0]);
  assert.equal(planeShift(top, planeFrom([3, 4, 21], [0, 0, 1])), null);
  assert.equal(planeShift(top, planeFrom([3, 4, 20], [1, 0, 0])), null);
  // Two Revolve boards side by side are one plane, but their axes are apart.
  const board = (x) => ({ o: [x, -40, 0], x: [1, 0, 0], n: [0, -1, 0] });
  assert.deepEqual(planeShift(board(0), board(25)), [25, 0]);
});

test('a combined drawing moves, and is told apart, by its parts', () => {
  const plate = combo('subtract', rect(0, 0, 40, 20), circle(-10, 0, 3), combo('merge', circle(10, 0, 3), { kind: 'poly', pts: [[0, 0], [4, 0], [4, 4]], bulges: [0, 2, 0] }));
  const moved = movedProfile(plate, [5, -2]);
  assert.deepEqual(moved.parts[0].profile, rect(5, -2, 40, 20));
  assert.deepEqual(moved.parts[2].profile.parts[1].profile.pts[2], [9, 2]);
  assert.deepEqual(plate.parts[0].profile, rect(0, 0, 40, 20)); // the original is left alone
  assert.equal(profileShape(plate), 'subtract(rect,circle,merge(circle,poly010))');
  assert.notEqual(profileShape(plate), profileShape(combo('subtract', rect(0, 0, 40, 20), circle(-10, 0, 3))));
  assert.deepEqual(outline2d(plate), []);
  assert.deepEqual(partsOf({ profile: plate }), []);
  assert.deepEqual(profileCenter(plate), [0, 0]);
});

test('a combined drawing is centered on what it comes to', () => {
  const profile = combo('intersect', rect(0, 0, 20, 20), rect(15, 0, 20, 20));
  const shown = [{ outer: [[5, -10], [10, -10], [10, 10], [5, 10]], holes: [] }];
  assert.deepEqual(sketchCenter({ profile, shown }), [7.5, 0]);
  assert.deepEqual(sketchCenter({ profile: rect(3, 4, 2, 2) }), [3, 4]);
});

test('the text in a drawing is found among its parts', () => {
  const text = { kind: 'text', text: 'A', size: 10, font: 'Mono', cx: 0, cy: 0 };
  assert.deepEqual(textsIn(rect(0, 0, 1, 1)), []);
  assert.deepEqual(textsIn(combo('merge', rect(0, 0, 1, 1), combo('subtract', circle(0, 0, 9), text))), [text]);
});

test('an open outline beside the axis is closed along the axis', () => {
  // Half a pot: from the axis, along the bed, up and out, and back to the axis.
  const pot = joinedToAxis({ pts: [[0, 0], [25, 0], [35, 50], [0, 50]], bulges: [] });
  assert.equal(pot.pts.length, 4);
  // A wall drawn clear of the axis is joined to it at both ends.
  const wall = joinedToAxis({ pts: [[20, 0], [30, 40]], bulges: [3] });
  assert.deepEqual(wall.pts, [[20, 0], [30, 40], [0, 40], [0, 0]]);
  assert.deepEqual(wall.bulges, [3, 0, 0, 0]);
  assert.ok(Math.abs(polygonArea(outline2d({ kind: 'poly', ...wall }))) > 900);
  // One end on the axis already: only the other is joined.
  assert.deepEqual(joinedToAxis({ pts: [[0, 10], [12, 10], [12, 30]] }).pts, [[0, 10], [12, 10], [12, 30], [0, 30]]);
  // Ends that are level are closed straight across, without the axis.
  assert.deepEqual(joinedToAxis({ pts: [[10, 5], [14, 9], [18, 5]] }).pts, [[10, 5], [14, 9], [18, 5]]);
});

test('a drawing is measured from the axis by its center if round, else by its nearest point', () => {
  assert.equal(fromAxis(circle(15, 4, 4)), 15);
  assert.equal(fromAxis(circle(0, 10, 10, 6)), 0);
  assert.equal(fromAxis(rect(8, 15, 4, 10)), 6);
  assert.equal(fromAxis({ kind: 'poly', pts: [[3, 0], [9, 0], [9, 5]] }), 3);
});

test('a point is found inside the shape it is in', () => {
  const hole = outline2d(circle(10, 0, 3));
  assert.equal(pointInside([11, 1], hole), true);
  assert.equal(pointInside([14, 0], hole), false);
  const plate = outline2d(rect(0, 0, 40, 20));
  assert.equal(pointInside([-19, 9], plate), true);
  assert.equal(pointInside([0, 11], plate), false);
  assert.deepEqual(box2d(plate), [-20, -10, 20, 10]);
});

test('a rectangle is reshaped by a side or a corner, and its far side stays', () => {
  const plate = rect(10, 5, 20, 10);
  assert.deepEqual(profileKnobs(plate).map((knob) => knob.id), ['c0', 'c1', 'c2', 'c3', 's0', 's1', 's2', 's3']);
  assert.deepEqual(profileKnobs(plate).find((knob) => knob.id === 's1').at, [20, 5]);
  // The right side moves in Snap steps; the left side stays at 0.
  assert.deepEqual(knobChange(plate, 's1', [26.4, 99], { step: 1 }).patch, { cx: 13, cy: 5, w: 26, h: 10 });
  // The top right corner moves the top and the right side.
  assert.deepEqual(knobChange(plate, 'c2', [25.2, 13.4], { step: 1 }).patch, { cx: 12.5, cy: 6.5, w: 25, h: 13 });
  // A side stops a Snap step short of the far side, and beside the Revolve axis at the axis.
  assert.deepEqual(knobChange(plate, 's1', [-50, 0], { step: 1 }).patch, { cx: 0.5, cy: 5, w: 1, h: 10 });
  assert.deepEqual(knobChange(rect(10, 5, 10, 10), 's3', [-8, 0], { step: 1, beside: true }).patch, { cx: 7.5, cy: 5, w: 15, h: 10 });
  assert.equal(knobChange(plate, 's1', [20.2, 0], { step: 1 }), null);
});

test('a circle grows about its center, and an ellipse one way at a time', () => {
  assert.deepEqual(knobChange(circle(0, 0, 5), 'e1', [3, 4.4], { step: 0.5 }).patch, { r: 5.5 });
  assert.deepEqual(knobChange(circle(0, 0, 5, 3), 'e1', [3, 4.4], { step: 0.5 }).patch, { ry: 4.5 });
  assert.deepEqual(knobChange(circle(0, 0, 5, 3), 'e2', [-8.2, 4.4], { step: 0.5 }).patch, { r: 8 });
  assert.deepEqual(profileKnobs(circle(2, 1, 5, 3)).map((knob) => knob.at), [[7, 1], [2, 4], [-3, 1], [2, -2]]);
});

test('a polygon is reshaped by its corners, and a side is bent by its middle', () => {
  const square = { kind: 'poly', pts: [[0, 0], [10, 0], [10, 10], [0, 10]] };
  assert.deepEqual(knobChange(square, 'p2', [15.3, 11.6], { step: 1 }).patch.pts[2], [15, 12]);
  // A corner dragged across the far side would make the outline cross itself.
  assert.deepEqual(knobChange(square, 'p2', [5, -5], { step: 1 }), { crossed: true });
  // Dragged out of the shape a side bows out, by no more than a half circle; back on the line
  // between its corners it is straight again.
  assert.deepEqual(knobChange(square, 'b0', [5, -3], { step: 1 }).patch.bulges, [3, 0, 0, 0]);
  assert.deepEqual(knobChange(square, 'b0', [5, -30], { step: 1 }).patch.bulges, [5, 0, 0, 0]);
  const bowed = { ...square, bulges: [3, 0, 0, 0] };
  assert.equal(knobChange(bowed, 'b0', [5, 0.2], { step: 1 }).patch.bulges, undefined);
  assert.deepEqual(profileKnobs(bowed).find((knob) => knob.id === 'b0').at, [5, -3]);
  // A corner that comes nearer shortens the arc beside it to a half circle at most.
  assert.deepEqual(knobChange({ ...square, bulges: [5, 0, 0, 0] }, 'p1', [6, 0], { step: 1 }).patch.bulges, [3, 0, 0, 0]);
  // Beside the Revolve axis a side bows no further than the axis.
  const beside = { kind: 'poly', pts: [[2, 0], [10, 0], [10, 10], [2, 10]] };
  const bulge = knobChange(beside, 'b3', [-20, 5], { step: 1, beside: true }).patch.bulges[3];
  assert.ok(bulge > 1.9 && bulge <= 2, `bulge ${bulge}`);
});

test('any other drawing is scaled from its far corner, and its sizes with it', () => {
  const words = { kind: 'text', text: 'Hi', size: 4, cx: 10, cy: 2, angle: 0 };
  const box = [0, 0, 20, 4];
  assert.deepEqual(profileKnobs(words, box).map((knob) => knob.at), [[0, 0], [20, 0], [20, 4], [0, 4]]);
  assert.deepEqual(profileKnobs(words, null), []);
  // The width follows the Snap step; the low corner stays where it is.
  const { scale } = knobChange(words, 'z2', [30.3, 6], { step: 5, box });
  assert.deepEqual(scale, { k: 1.5, about: [0, 0] });
  assert.deepEqual(scaledProfile(words, scale.k, scale.about), { ...words, size: 6, cx: 15, cy: 3 });
  assert.equal(knobChange(words, 'z2', [20.4, 4], { step: 1, box }), null);
  // Dragged past its far corner it stays a millimeter wide.
  assert.equal(knobChange(words, 'z2', [-40, -40], { step: 0, box }).scale.k, 1 / 20);
  const plate = scaledProfile(combo('subtract', rect(10, 5, 20, 10), circle(10, 5, 2, 1), { kind: 'poly', pts: [[0, 0], [4, 0], [4, 4]], bulges: [0, 1, 0] }), 2, [0, 0]);
  assert.deepEqual(plate.parts.map((part) => part.profile), [rect(20, 10, 40, 20), circle(20, 10, 4, 2), { kind: 'poly', pts: [[0, 0], [8, 0], [8, 8]], bulges: [0, 2, 0] }]);
  assert.deepEqual(box2d(outline2d(scaledProfile({ kind: 'free', pts: [[0, 0], [4, 0], [4, 4], [0, 4]] }, 0.5, [4, 4]))).map((value) => Math.round(value * 100) / 100), box2d(outline2d({ kind: 'free', pts: [[2, 2], [4, 2], [4, 4], [2, 4]] })).map((value) => Math.round(value * 100) / 100));
});

test('a rounding outline meets each face r from a square edge and arcs between them', () => {
  // A top face (z = 0, y from 0 to 10) and a side face (y = 0, z from -10 to 0) meet along x.
  const mesh = {
    positions: [0, 0, 0, 10, 0, 0, 10, 10, 0, 0, 10, 0, 0, 0, 0, 10, 0, 0, 10, 0, -10, 0, 0, -10],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0],
    indices: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6],
    faceGroups: [0, 6, 6, 6], edgeGroups: [0, 2], edgeFaces: [0, 1], edgeLines: [0, 0, 0, 10, 0, 0]
  };
  const frames = roundFrames(mesh, [0]);
  const round = roundOutline(frames, 2, false);
  assert.deepEqual(round.slice(0, 6).map((v) => Math.round(v * 1e6) / 1e6), [0, 2, 0, 10, 2, 0]);
  assert.deepEqual(round.slice(6, 12).map((v) => Math.round(v * 1e6) / 1e6), [0, 0, -2, 10, 0, -2]);
  for (let i = 12; i < round.length; i += 3) close(Math.hypot(round[i + 1] - 2, round[i + 2] + 2), 2);
  const chamfer = roundOutline(frames, 2, true);
  assert.equal(chamfer.length, 4 * 6);
  assert.deepEqual(chamfer.slice(12, 18).map((v) => Math.round(v * 1e6) / 1e6), [0, 2, 0, 0, 0, -2]);
});

test('a narrow L can be domed from the overlap of its two arms', () => {
  const outline = [[-25, -25], [75, -25], [75, -24], [-24, -24], [-24, 75], [-25, 75]];
  for (const loop of [outline, [...outline].reverse()]) {
    const top = domeMiddle(loop);
    assert.ok(top && top.every((v) => v > -25 && v < -24));
    assert.deepEqual(domeMiddle(loop, top), top);
    assert.equal(domeMiddle(loop, [0, 0]), null);
  }
});

test('a front–back mirror on the Revolve board preserves curved sides', () => {
  const profile = { kind: 'poly', pts: [[2, 0], [5, 3], [2, 3]], bulges: [1, 0, 0] };
  assert.deepEqual(mirroredProfile(profile, 1, 1, [0, 0]), profile);
});

test('one selected drawing is lofted from the drawing it overlaps most, the smaller on a tie', async () => {
  const { drawingUnder, overlapShare, GROUND } = await import('../js/geom.js');
  const on = (id, profile, plane = GROUND) => ({ id, plane, profile });
  const top = on('top', circle(0, 0, 5));
  const big = on('big', rect(0, 0, 40, 40));
  const mid = on('mid', rect(0, 0, 20, 20));
  const side = on('side', rect(9, 0, 10, 10)); // covers a sliver of the circle's right edge
  const away = on('away', rect(100, 0, 10, 10));
  // A board of its own, slid along the bed: the same flat surface, read from another origin.
  const slid = on('slid', rect(10, 0, 20, 20), { ...GROUND, o: [-30, 0, 0] });
  const lifted = on('lifted', rect(0, 0, 40, 40), { ...GROUND, o: [0, 0, 5] });
  close(overlapShare(top, big), Math.PI / 4, 0.02); // the circle fills pi/4 of its box
  assert.equal(overlapShare(top, away), 0);
  assert.equal(overlapShare(top, lifted), null);
  assert.ok(overlapShare(top, side) > 0 && overlapShare(top, side) < overlapShare(top, big));
  assert.equal(drawingUnder(top, [big, mid, side, away]).id, 'mid');
  assert.equal(drawingUnder(top, [big, side]).id, 'big');
  assert.equal(drawingUnder(top, [side, away]).id, 'side');
  assert.equal(drawingUnder(top, [away, lifted]), null);
  // The selected outer drawing overlaps the inner one, which becomes its bottom.
  assert.equal(drawingUnder(big, [top, away]).id, 'top');
  // Slid planes are compared in one frame: this square sits at x = -30..-10, the circle at -5..5.
  assert.equal(overlapShare(top, slid), 0);
  assert.equal(drawingUnder(on('near', circle(-12, 0, 5)), [slid]).id, 'slid');
});

test('traced drawings of many outlines are compared at once', async () => {
  const { overlapShare, GROUND } = await import('../js/geom.js');
  // Forty rings of 400 points a side, and the same set slid so that they fall between the first's.
  const ring = (cx, cy, r) => Array.from({ length: 400 }, (_, k) => [cx + r * Math.cos((k * Math.PI) / 200), cy + r * Math.sin((k * Math.PI) / 200)]);
  const traced = (dx) => ({ plane: GROUND, profile: { kind: 'shape', parts: [] },
    shown: Array.from({ length: 40 }, (_, i) => ({ outer: ring(dx + (i % 8) * 12, Math.floor(i / 8) * 12, 5), holes: [ring(dx + (i % 8) * 12, Math.floor(i / 8) * 12, 3)] })) });
  const from = performance.now();
  const all = { plane: GROUND, profile: rect(42, 24, 200, 200) };
  // All that is in the rings: 40 (25 - 9) pi of the 94 by 58 box round them.
  close(overlapShare(traced(0), all), (40 * 16 * Math.PI) / (94 * 58), 0.02);
  assert.equal(overlapShare(traced(0), { ...traced(0), shown: [{ outer: ring(0, 0, 2.5), holes: [] }] }), 0); // in a ring's hole
  assert.ok(overlapShare(traced(0), traced(1)) > 0);
  for (let i = 2; i < 12; i++) overlapShare(traced(0), traced(i));
  assert.ok(performance.now() - from < 2000); // the points of one pair alone took 150 ms
});

test('a drawing in the hole of another does not overlap it', async () => {
  const { overlapShare, GROUND } = await import('../js/geom.js');
  const ring = { id: 'ring', plane: GROUND, profile: { kind: 'circle', cx: 0, cy: 0, r: 20 }, shown: [{ outer: outline2d(circle(0, 0, 20)), holes: [outline2d(circle(0, 0, 10))] }] };
  assert.equal(overlapShare({ id: 'dot', plane: GROUND, profile: circle(0, 0, 4) }, ring), 0);
  assert.ok(overlapShare({ id: 'edge', plane: GROUND, profile: circle(12, 0, 4) }, ring) > 0);
});

test('what is near is found in the cells beside it too', () => {
  const at = (values) => cellsOf(values, 0, 1);
  assert.equal(at([0.2, 3.9]).length, 1);
  for (const [a, b] of [[[0.999, 1.5], [1.001, 1.5]], [[-0.001, 2.001], [0.001, 1.999]], [[0.5, 0.5], [0.501, 0.499]]]) {
    assert.ok(cellsOf(a, 0.01, 1).includes(at(b)[0]), `${a} and ${b}`);
  }
  assert.ok(!cellsOf([0.5, 0.5], 0.01, 1).includes(at([1.5, 0.5])[0]));
});

test('a corner dragged with Shift makes a polygon regular about its middle', () => {
  const close2 = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9, `${a} is not ${b}`);
  const f = { kind: 'poly', pts: [[0, 0], [30, 0], [34, 20], [10, 26], [-6, 12]], bulges: [3, 0, 0, 0, 0] };
  const middle = profileCenter(f);
  for (const shape of [f, { ...f, pts: [...f.pts].reverse() }]) {
    const { patch } = knobChange(shape, 'p1', [41.2, -3.1], { step: 1, even: true });
    assert.equal(patch.bulges, undefined);
    close2(patch.pts[1], [41, -3]);
    close2(profileCenter({ ...shape, ...patch }), middle);
    const sides = patch.pts.map((p, k) => Math.hypot(patch.pts[(k + 1) % 5][0] - p[0], patch.pts[(k + 1) % 5][1] - p[1]));
    for (const p of patch.pts) close(Math.hypot(p[0] - middle[0], p[1] - middle[1]), Math.hypot(41 - middle[0], -3 - middle[1]));
    for (const side of sides) close(side, sides[0]);
    assert.equal(Math.sign(polygonArea(patch.pts)), Math.sign(polygonArea(shape.pts)));
    // Already regular, and the corner where it was: nothing changes.
    assert.equal(knobChange({ kind: 'poly', pts: patch.pts }, 'p1', [41, -3], { step: 1, even: true }), null);
  }
  // Put back where it was, the corner still makes the polygon regular; without Shift nothing changes.
  assert.ok(knobChange(f, 'p1', [30, 0], { step: 1, even: true }).patch);
  assert.equal(knobChange(f, 'p1', [30, 0], { step: 1 }), null);
  // Dragged onto the middle it stays a Snap step across.
  const small = knobChange(f, 'p1', middle, { even: true, step: 0 }).patch.pts;
  for (const p of small) close(Math.hypot(p[0] - middle[0], p[1] - middle[1]), 0.1);
  // A line keeps its own corners, and a shape of two corners and an arc has none to make regular.
  assert.deepEqual(knobChange({ kind: 'line', pts: f.pts }, 'p1', [32, 1], { step: 1, even: true }).patch.pts[0], [0, 0]);
  assert.deepEqual(knobChange({ kind: 'poly', pts: [[0, 0], [9, 0]], bulges: [4, 0] }, 'p1', [12, 1], { step: 1, even: true }).patch, { pts: [[0, 0], [12, 1]], bulges: [4, 0] });
});

test('beside the Revolve axis Shift makes regular shapes that stay clear of the axis and the bed', () => {
  const beside = { step: 1, even: true, beside: true };
  const half = { kind: 'poly', pts: [[0, 0], [12, 0], [15, 30], [0, 34]] };
  const { pts } = knobChange(half, 'p2', [25, 34], beside).patch;
  const sides = pts.map((p, k) => Math.hypot(pts[(k + 1) % 4][0] - p[0], pts[(k + 1) % 4][1] - p[1]));
  for (const side of sides) close(side, sides[0]);
  close(Math.min(...pts.map((p) => p[0])), 0);
  assert.ok(pts.every((p) => p[0] >= 0 && p[1] >= 0));
  // One clear of both keeps its middle.
  const far = { kind: 'poly', pts: [[40, 40], [50, 40], [50, 52]] };
  const ring = { ...far, ...knobChange(far, 'p1', [52, 38], beside).patch };
  profileCenter(ring).forEach((value, c) => close(value, profileCenter(far)[c]));
  // A square by a corner stops at the axis and the bed; by a side it is moved clear of them.
  assert.deepEqual(knobChange(rect(10, 5, 10, 10), 'c2', [25, 8], beside).patch, { cx: 15, cy: 10, w: 20, h: 20 });
  assert.deepEqual(knobChange(rect(10, 20, 10, 10), 'c0', [12, 2], beside).patch, { cx: 7.5, cy: 17.5, w: 15, h: 15 });
  assert.deepEqual(knobChange(rect(10, 5, 10, 10), 's1', [35, 5], beside).patch, { cx: 20, cy: 15, w: 30, h: 30 });
  assert.deepEqual(knobChange(rect(5, 10, 10, 20), 's2', [5, 30], beside).patch, { cx: 15, cy: 15, w: 30, h: 30 });
  // A circle is no wider than the axis lets it be, and stands on the bed.
  assert.deepEqual(knobChange(circle(20, 5, 10, 5), 'e0', [32, 5], beside).patch, { cy: 12, r: 12, ry: undefined });
  assert.deepEqual(knobChange(circle(20, 30, 10, 5), 'e0', [45, 30], beside).patch, { r: 20, ry: undefined });
  assert.deepEqual(knobChange(circle(0, 30, 10, 5), 'e0', [25, 30], beside).patch, { r: 25, ry: undefined });
});

const near = (a, b, tol = 1e-9) => a.forEach((p, i) => [0, 1].forEach((c) => close(p[c], b[i][c], tol)));

test('a drawing turns in its plane, and a rectangle, an ellipse and text keep the angle', () => {
  assert.deepEqual([0, 90, 180, -180, 270, 360, 450, -90.5].map(tidyAngle), [0, 90, 180, 180, -90, 0, 90, -90.5]);
  const plate = rect(10, 0, 20, 10);
  assert.deepEqual(turnedProfile(plate, 90, [0, 0]), { kind: 'rect', cx: 0, cy: 10, w: 20, h: 10, angle: 90 });
  near(outline2d(turnedProfile(plate, 90, [0, 0])), [[5, 0], [5, 20], [-5, 20], [-5, 0]]);
  // All the way round, it is as it was.
  assert.equal(turnedProfile(turnedProfile(plate, 200, [10, 0]), 160, [10, 0]).angle, undefined);
  near(outline2d(turnedProfile(circle(0, 0, 10, 4), 90, [0, 0])).slice(0, 1), [[0, 10]]);
  assert.deepEqual(turnedProfile(circle(10, 0, 3), 90, [0, 0]), { kind: 'circle', cx: 0, cy: 10, r: 3 });
  assert.equal(turnedProfile({ kind: 'text', text: 'A', size: 10, cx: 0, cy: 0, angle: 20 }, -20, [0, 0]).angle, 0);
  // Points turn, and the arcs between them stay as they are.
  assert.deepEqual(turnedProfile({ kind: 'poly', pts: [[0, 0], [10, 0], [0, 5]], bulges: [2, 0, 0] }, 90, [0, 0]), { kind: 'poly', pts: [[0, 0], [0, 10], [-5, 0]], bulges: [2, 0, 0] });
  assert.equal(mirroredProfile({ ...plate, angle: 30 }, -1, 1, [0, 0]).angle, -30);
});

test('turning a drawing there and back leaves it where it was', () => {
  const bent = { kind: 'poly', pts: [[0, 0], [30, 0], [30, 8], [0, 20]], bulges: [4, 0, 0, 0] };
  const open = { kind: 'line', pts: [[0, 0], [20, 0], [20, 5]] };
  for (const profile of [bent, open]) {
    const sketch = { profile };
    const turned = turnedSketch(sketch, 37, turnCenter(sketch));
    near([turnCenter(turned)], [turnCenter(sketch)]);
    near(turnedSketch(turned, -37, turnCenter(turned)).profile.pts, profile.pts);
  }
  // A combined drawing is measured by what it looks like, its holes left out.
  const shown = [{ outer: [[0, 0], [20, 0], [20, 20], [0, 20]], holes: [[[12, 5], [18, 5], [18, 15], [12, 15]]] }];
  const both = { profile: combo('subtract', rect(10, 10, 20, 20), rect(15, 10, 6, 10)), shown };
  const about = turnCenter(both);
  assert.ok(about[0] < 10);
  const turned = turnedSketch(both, 90, about);
  near([turnCenter(turned)], [about]);
  assert.deepEqual(turned.profile.parts.map((part) => part.profile.angle), [90, 90]);
});

test('the knobs of a turned rectangle or ellipse work along its own sides', () => {
  const plate = { ...rect(0, 0, 20, 10), angle: 90 }; // 20 up the page, 10 across
  near(profileKnobs(plate).map((knob) => knob.at).slice(0, 1), [[5, -10]]);
  // Its right side is now at the top: dragged up by 4, it is 24 wide, and the far side stays.
  const { patch } = knobChange(plate, 's1', [3, 14.2], { step: 1 });
  close(patch.w, 24);
  close(patch.h, 10);
  close(patch.cy, 2);
  close(patch.cx, 0);
  const slanted = { ...rect(3, 4, 20, 10), angle: 30 };
  for (const [i, knob] of profileKnobs(slanted).slice(0, 4).entries()) {
    assert.equal(knobChange(slanted, knob.id, knob.at, { step: 1 }), null);
    const out = [knob.at[0] * 2 - 3, knob.at[1] * 2 - 4];
    const next = { ...slanted, ...knobChange(slanted, knob.id, out, { step: 1, even: true }).patch };
    close(next.w, next.h);
    near([outline2d(next)[(i + 2) % 4]], [outline2d(slanted)[(i + 2) % 4]]);
  }
  const oval = { ...circle(0, 0, 10, 4), angle: 90 };
  assert.deepEqual(knobChange(oval, 'e0', [0, 13], { step: 1 }).patch, { r: 13 });
  assert.deepEqual(knobChange(oval, 'e0', [0, 13], { step: 1, even: true }).patch, { r: 13, ry: undefined, angle: undefined });
  // Beside the Revolve axis what was clear of the axis and the bed is kept clear.
  const beside = rect(10, 5, 20, 10);
  const up = turnedProfile(beside, 90, [10, 5]);
  assert.deepEqual(clearOfAxis(outline2d(beside), outline2d(up)), [0, 5]);
  assert.deepEqual(clearOfAxis([[-3, 1], [4, 1]], [[-5, 1], [4, 1]]), [0, 0]);
});

test("a face's middle is the centroid of its outer outline, not the middle of its box", () => {
  // A regular pentagon centered on (10, 20) at z = 5, with an off-center round hole: each side an
  // edge of its own, some running backward, and the hole one edge of many segments.
  const r = 15;
  const corner = (k) => [10 + r * Math.cos(Math.PI / 2 + (2 * Math.PI * k) / 5), 20 + r * Math.sin(Math.PI / 2 + (2 * Math.PI * k) / 5), 5];
  const edges = [0, 1, 2, 3, 4].map((k) => (k % 2 ? [corner(k + 1), corner(k)] : [corner(k), corner(k + 1)]));
  edges.push(Array.from({ length: 33 }, (_, i) => [14 + 3 * Math.cos((2 * Math.PI * i) / 32), 18 + 3 * Math.sin((2 * Math.PI * i) / 32), 5]));
  const edgeLines = [], edgeGroups = [], edgeFaces = [];
  for (const pts of edges) {
    edgeGroups.push(edgeLines.length / 3, (pts.length - 1) * 2);
    edgeFaces.push(0, 1);
    for (let i = 1; i < pts.length; i++) edgeLines.push(...pts[i - 1], ...pts[i]);
  }
  const border = faceBorder({ edgeLines, edgeGroups, edgeFaces }, planeFrom([0, 0, 5], [0, 0, 1]), 0);
  close(border.middle[0], 10);
  close(border.middle[1], 20);
  // The box's middle is off: a pentagon reaches r up but only r cos 36° down.
  assert.ok(Math.abs((border.box[1] + border.box[3]) / 2 - 20) > 0.5);
  assert.equal(border.circles.length, 1);
});

test("an object's center is its centroid, not the middle of its box", () => {
  // A regular pentagonal prism centered on (10, 20), from z = 0 to 8, as a closed triangle mesh.
  const ring = (z) => [0, 1, 2, 3, 4].map((k) => [10 + 15 * Math.cos(Math.PI / 2 + (2 * Math.PI * k) / 5), 20 + 15 * Math.sin(Math.PI / 2 + (2 * Math.PI * k) / 5), z]);
  const pts = [...ring(0), ...ring(8)];
  const indices = [];
  for (let k = 1; k < 4; k++) indices.push(0, k + 1, k, 5, 5 + k, 5 + k + 1);
  for (let k = 0; k < 5; k++) {
    const j = (k + 1) % 5;
    indices.push(k, j, 5 + j, k, 5 + j, 5 + k);
  }
  const positions = pts.flat();
  const bbox = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))).concat([0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i]))));
  const c = meshCentroid({ positions, indices, bbox });
  close(c[0], 10);
  close(c[1], 20);
  close(c[2], 4);
  assert.ok(Math.abs((bbox[1] + bbox[4]) / 2 - 20) > 0.5);
  // A mesh that encloses nothing falls back to the middle of its box.
  assert.deepEqual(meshCentroid({ positions, indices: [], bbox }), [(bbox[0] + bbox[3]) / 2, (bbox[1] + bbox[4]) / 2, 4]);
});

test('a drawing has its straight sides, and curves have none', () => {
  assert.equal(straightSides(rect(0, 0, 4, 2)).length, 4);
  assert.equal(straightSides(circle(0, 0, 3)).length, 0);
  // A bulged side is an arc; a run is a curve.
  assert.equal(straightSides({ kind: 'poly', pts: [[0, 0], [4, 0], [4, 3], [0, 3]], bulges: [0, 1, 0, 0] }).length, 3);
  assert.equal(straightSides({ kind: 'free', pts: [[0, 0], [4, 0], [4, 3], [0, 3]], runs: [[1, 3]] }).length, 2);
  assert.equal(straightSides({ kind: 'free', pts: [[0, 0], [4, 0], [4, 3]] }).length, 0);
  assert.equal(straightSides({ kind: 'line', pts: [[0, 0], [4, 0], [4, 3]] }).length, 2);
  assert.equal(straightSides({ kind: 'line', pts: [[0, 0], [4, 0], [4, 3]], closed: true }).length, 3);
  // An imported shape's lines, but not its curves, and the side that closes it.
  assert.equal(straightSides({ kind: 'shape', parts: [{ outer: [[0, 0], [4, 0], [5, 1, 5, 2, 4, 3], [0, 3]], holes: [] }] }).length, 3);
  assert.equal(straightSides(combo('merge', rect(0, 0, 4, 2), circle(2, 0, 1), rect(3, 3, 1, 1))).length, 8);
});

test('a turn catches where an edge comes to run the same way as another', () => {
  const z = [0, 0, 1];
  // An edge along x and one at 30° on the bed: 30° either way of a half turn.
  const catches = edgeCatches([[[0, 0, 0], [1, 0, 0]]], [[[5, 5, 0], [5 + Math.cos(Math.PI / 6), 5 + Math.sin(Math.PI / 6), 0]]], z);
  assert.deepEqual(catches.map((c) => Math.round(c.turn * 1e9) / 1e9).sort((a, b) => a - b), [-150, 30]);
  close(caughtTurn(catches, 31.5, 2).turn, 30);
  assert.equal(caughtTurn(catches, 33, 2), null);
  // Whole turns are kept.
  close(caughtTurn(catches, 391, 2).turn, 390);
  close(caughtTurn(catches, -149, 2).turn, -150);
  // An edge along the axis never catches, and a leaning one only meets one that leans as far.
  assert.equal(edgeCatches([[[0, 0, 0], [0, 0, 1]]], [[[1, 0, 0], [1, 0, 1]]], z).length, 0);
  assert.equal(edgeCatches([[[0, 0, 0], [1, 0, 1]]], [[[0, 0, 0], [0, 1, 0]]], z).length, 0);
  const lean = edgeCatches([[[0, 0, 0], [1, 0, 1]]], [[[0, 0, 0], [0, 1, 1]], [[0, 0, 0], [0, -1, 1]]], z);
  assert.deepEqual(lean.map((c) => Math.round(c.turn * 1e9) / 1e9).sort((a, b) => a - b), [-90, 90]);
  // Of edges that catch at one angle, the nearest pair is the one shown.
  const pair = edgeCatches([[[0, 0, 0], [1, 0, 0]]], [[[0, 50, 0], [1, 50, 0]], [[0, 2, 0], [1, 2, 0]]], z);
  assert.equal(caughtTurn(pair, 1, 2, (i, j) => [50, 2][j]).j, 1);
});

test('a pulled face comes level with the flat faces square to its way, whichever way they face', () => {
  // One triangle to a face: tops at 10 and 25, an underside at 4, a side, a slope and a curved face.
  const faces = [[[0, 0, 1], 10], [[0, 0, 1], 25.3], [[0, 0, -1], 4], [[1, 0, 0], 7], [[0, 0.01, 1], 12], [[0, 0, 1], 18]];
  const mesh = {
    positions: Float32Array.from(faces.flatMap(([, z]) => [0, 0, z, 5, 0, z, 0, 5, z])),
    normals: Float32Array.from(faces.flatMap(([n]) => [...n, ...n, ...n])),
    indices: Uint32Array.from(faces.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2])),
    faceGroups: Uint32Array.from(faces.flatMap((_, i) => [i * 3, 3])),
    facePlanar: [1, 1, 1, 1, 1, 0]
  };
  // 25.3 is not a single-precision number, and comes back whole.
  assert.deepEqual(levelFaces(mesh, [0, 0, 1], [0, 0, 10], 0), [{ face: 1, d: 15.3, back: false }, { face: 2, d: -6, back: true }]);
});

test('the far end of a pulled drawing has its taper and its twist', () => {
  const plate = { shown: [{ outer: [[0, 0], [20, 0], [20, 10], [0, 10]], holes: [[[8, 4], [8, 6], [12, 6], [12, 4]]] }] };
  const near = (got, want) => got.flat(2).forEach((value, i) => assert.ok(Math.abs(value - want.flat(2)[i]) < 1e-9, `${JSON.stringify(got)}`));
  near(pulledEnd(plate, 5), [plate.shown[0].outer, plate.shown[0].holes[0]]);
  // At 45° each side leans in as far as it rises, and the hole's sides out.
  near(pulledEnd({ ...plate, taper: 45 }, -1), [[[1, 1], [19, 1], [19, 9], [1, 9]], [[7, 3], [7, 7], [13, 7], [13, 3]]]);
  // A quarter turn about the middle (10, 5), the other way when pushed; with a taper it shrinks there.
  near(pulledEnd({ ...plate, twist: 90 }, 5).slice(0, 1), [[[15, -5], [15, 15], [5, 15], [5, -5]]]);
  near(pulledEnd({ ...plate, twist: 90 }, -5).slice(0, 1), [[[5, 15], [5, -5], [15, -5], [15, 15]]]);
  near(pulledEnd({ ...plate, twist: 90, taper: 45 }, 2.5).slice(0, 1), [[[12.5, 0], [12.5, 10], [7.5, 10], [7.5, 0]]]);
});

test('the middle of an object is half its height, or halfway through along a slanted way', () => {
  const box = { bbox: [10, -10, 0, 30, 10, 17.3], positions: Float32Array.from([10, 30].flatMap((x) => [-10, 10].flatMap((y) => [0, 17.3].flatMap((z) => [x, y, z])))) };
  const up = middleLevel(box, [0, 0, 1], [0, 0, 5]);
  assert.equal(up.d, 3.65);
  assert.deepEqual(up.outline.slice(0, 6), [10, -10, 8.65, 30, -10, 8.65]);
  assert.equal(up.outline.length, 24);
  assert.equal(middleLevel(box, [-1, 0, 0], [40, 0, 0]).d, 20);
  const slant = middleLevel(box, [Math.SQRT1_2, Math.SQRT1_2, 0], [0, 0, 0]);
  assert.ok(Math.abs(slant.d - 20 * Math.SQRT1_2) < 1e-5);
});

test('a pulled face that alone sets the height has no middle to catch on', () => {
  // Flat faces looking up, a triangle each, at the given heights, in a box 20 high.
  const solid = (...heights) => ({
    bbox: [0, 0, 0, 10, 10, 20],
    positions: Float32Array.from(heights.flatMap((z) => [0, 0, z, 10, 0, z, 0, 10, z])),
    normals: Float32Array.from(heights.flatMap(() => [0, 0, 1, 0, 0, 1, 0, 0, 1])),
    indices: heights.flatMap((_, f) => [f * 3, f * 3 + 1, f * 3 + 2]),
    faceGroups: heights.flatMap((_, f) => [f * 3, 3]),
    facePlanar: heights.map(() => 1)
  });
  const up = [0, 0, 1];
  assert.equal(middleLevel(solid(20), up, [0, 0, 20], 0), null);
  assert.equal(middleLevel(solid(20, 6), up, [0, 0, 20], 0), null);
  // A lower step, one of two equal tops, or a drawing on the top leaves the height as it is.
  assert.equal(middleLevel(solid(20, 6), up, [0, 0, 6], 1).d, 4);
  assert.equal(middleLevel(solid(20, 20), up, [0, 0, 20], 0).d, -10);
  assert.equal(middleLevel(solid(20), up, [0, 0, 20]).d, -10);
});

test('the outline of a face is its edges, without the seams', () => {
  const mesh = { edgeGroups: [0, 2, 2, 2, 4, 2, 6, 2], edgeFaces: [0, 1, 1, 2, 2, 0, 0, -1], edgeLines: Float32Array.from({ length: 24 }, (_, i) => i) };
  assert.deepEqual(faceOutline(mesh, 0), [0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17]);
});

test('a move catches where a straight edge comes onto the line of a parallel one', () => {
  // A box's front edge along x at y = 0, and another's at y = 0.4, on the bed, and one up high.
  const mine = [[[0, 0.4, 0], [10, 0.4, 0]], [[0, 0, 0], [0, 0, 10]]];
  const theirs = [[[20, 0, 0], [30, 0, 0]], [[22, 0, 5], [30, 0, 5]], [[40, 3, 0], [40, 3, 8]]];
  const pairs = parallelPairs(mine, theirs);
  assert.deepEqual(pairs, [{ i: 0, j: 0 }, { i: 0, j: 1 }, { i: 1, j: 2 }]);
  // Slid over the bed: onto the line at y = 0, not the one up high, which no slide can reach.
  const slid = lineSnap(pairs, mine, theirs, [1, 0, 0], { n: [0, 0, 1] }, 1);
  assert.deepEqual([slid.i, slid.j], [0, 0]);
  [1, 0, 0].forEach((v, k) => close(slid.offset[k], [1, -0.4, 0][k]));
  assert.equal(lineSnap(pairs, mine, theirs, [1, 0, 0], { n: [0, 0, 1] }, 0.3), null);
  // An upright edge comes onto another's line by a move both ways across.
  const corner = lineSnap(pairs, mine, theirs, [39.8, 3.2, 0], { n: [0, 0, 1] }, 1);
  [40, 3, 0].forEach((v, k) => close(corner.offset[k], v));
  // Along an arrow it catches only where the arrow's way closes the gap.
  close(lineSnap(pairs, mine, theirs, [0, 0, 0], { along: [0, 1, 0] }, 1).offset[1], -0.4);
  assert.equal(lineSnap(pairs, mine, theirs, [0, 0, 0], { along: [1, 0, 0] }, 1), null);
  // The cue spans both edges.
  assert.deepEqual(lineSpan([[0, 0, 0], [10, 0, 0]], [[30, 0, 0], [20, 0, 0]]), [[0, 0, 0], [30, 0, 0]]);
});

test('a move keeps catching the same way at every step of a drag, and for new edges', () => {
  // What does not change with the move is worked out once for the pairs, at the first step.
  const mine = [[[0, 0.4, 0], [10, 0.4, 0]], [[0, 0, 0], [0, 0, 10]]];
  const theirs = [[[20, 0, 0], [30, 0, 0]], [[22, 0, 5], [30, 0, 5]], [[40, 3, 0], [40, 3, 8]]];
  const pairs = parallelPairs(mine, theirs);
  for (const step of [0, 0.5, 1, 1.5]) {
    const slid = lineSnap(pairs, mine, theirs, [step, 0.1, 0], { n: [0, 0, 1] }, 1);
    [step, -0.4, 0].forEach((v, k) => close(slid.offset[k], v));
  }
  // The same pairs over other edges are not answered from the first ones.
  const lower = [[[0, 0.2, 0], [10, 0.2, 0]], mine[1]];
  close(lineSnap(pairs, lower, theirs, [0, 0, 0], { n: [0, 0, 1] }, 1).offset[1], -0.2);
  // Of two lines equally near, rank picks.
  const both = [[[20, 0, 0], [30, 0, 0]], [[20, 0.8, 0], [30, 0.8, 0]]];
  const two = parallelPairs([mine[0]], both);
  assert.equal(lineSnap(two, [mine[0]], both, [0, 0, 0], { n: [0, 0, 1] }, 1, (i, j) => -j).j, 1);
  assert.equal(lineSnap(two, [mine[0]], both, [0, 0, 0], { n: [0, 0, 1] }, 1, (i, j) => j).j, 0);
});

test('Align centers on the one object that spans the rest, whatever order they were picked in', () => {
  // A 20 mm cube (centroid 10 up) and a pyramid as tall (centroid 5 up), both on the bed.
  const cube = { bbox: [0, 0, 0, 20, 20, 20], place: 10 };
  const pyramid = { bbox: [30, 0, 0, 50, 20, 20], place: 5 };
  const box = [0, 0, 0, 50, 20, 20];
  // Both span the height: each center goes to the middle, the same either way round, so the cube
  // never sinks into the bed.
  assert.equal(alignTarget([pyramid, cube], box, 2, 0.5), 10);
  assert.equal(alignTarget([cube, pyramid], box, 2, 0.5), 10);
  // A taller post alone spans it, and stays.
  const post = { bbox: [60, 0, 0, 70, 10, 40], place: 20 };
  assert.equal(alignTarget([cube, post], [0, 0, 0, 70, 20, 40], 2, 0.5), 20);
  // Sides go to the sides of the box around them all.
  assert.equal(alignTarget([cube, post], [0, 0, 0, 70, 20, 40], 2, 1), 40);
  assert.equal(alignTarget([cube, post], [0, 0, 0, 70, 20, 40], 0, 0), 0);
});

test('a part that turns about an axis is centered on the middle of its axis', () => {
  const at = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const rod = { kind: 'coil', p: { dia: 10, wire: 1.5, pitch: 1.75, turns: 5.25, shape: 'triangle', solid: true }, m: at(-15, 5, 0) };
  assert.deepEqual(axisMiddle(rod), [-15, 5, 1.75 * 5.25 / 2]);
  assert.deepEqual(axisMiddle({ kind: 'tapped', p: { h: 8 }, m: at(1, 2, 3) }), [1, 2, 7]);
  assert.deepEqual(axisMiddle({ kind: 'worm', p: { length: 30 }, m: at(0, 0, 0) }), [0, 0, 15]);
  // Laid on its side (z turned onto x), its axis runs along x from where it was placed.
  const lying = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 10, 20, 5, 1];
  assert.deepEqual(axisMiddle({ kind: 'gear', p: { h: 6 }, m: lying }), [13, 20, 5]);
  // Anything else has none, and is centered by its centroid.
  assert.equal(axisMiddle({ kind: 'box', p: { w: 10, d: 10, h: 10 }, m: at(0, 0, 0) }), null);
  assert.equal(axisMiddle({ kind: 'rack', p: { teeth: 10, module: 2, w: 5 }, m: at(0, 0, 0) }), null);
  assert.equal(axisMiddle(null), null);
});

test('Face to face centers the end of a part that turns about an axis on the axis', () => {
  const at = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const rod = { kind: 'coil', p: { dia: 10, wire: 1.5, pitch: 1.75, turns: 12, shape: 'triangle', solid: true }, m: at(-15, 5, 0) };
  // Its top, outlined by the thread, has its middle off the axis: it goes onto the axis, at the top.
  const top = { c: [-14.7, 5.15, 21], n: [0, 0, 1], e: null, lines: [] };
  assert.deepEqual(axisOnFace(rod, top), { ...top, c: [-15, 5, 21] });
  assert.deepEqual(axisOnFace(rod, { ...top, c: [-15.2, 4.9, 0], n: [0, 0, -1] }).c, [-15, 5, 0]);
  // A face not square to the axis, or a solid with none, keeps its middle.
  const side = { c: [-10, 5, 8], n: [1, 0, 0] };
  assert.equal(axisOnFace(rod, side), side);
  assert.equal(axisOnFace({ kind: 'box', p: {}, m: at(0, 0, 0) }, top), top);
  assert.equal(axisOnFace(undefined, top), top);
  // Laid on its side, a gear's face is centered where its axis, along x, crosses it.
  const lying = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 10, 20, 5, 1];
  assert.deepEqual(axisOnFace({ kind: 'gear', p: { h: 6 }, m: lying }, { c: [16, 23, 7], n: [1, 0, 0] }).c, [16, 20, 5]);
});

test('past a limit, a move tries only the longest edges for a line', () => {
  const mine = [[[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [5, 0, 0]]];
  const theirs = [1, 2, 3, 4].map((k) => [[0, k, 0], [k, k, 0]]);
  assert.equal(parallelPairs(mine, theirs).length, 8);
  // Room for four pairs: each of mine with the longest two of theirs.
  const few = parallelPairs(mine, theirs, 4);
  assert.equal(few.length, 4);
  assert.deepEqual([...new Set(few.map((p) => p.j))].sort(), [2, 3]);
});

test('a point over a wrapped surface goes there and back, and its distance round is the arc', async () => {
  const { wrapPoint, unwrapPoint, wrapNormal, rayOnWrap } = await import('../js/geom.js');
  const post = { plane: { o: [0, -15, 15], x: [1, 0, 0], n: [0, -1, 0] }, wrap: { r: 15, inner: false } };
  const hole = { plane: { o: [0, 20, 15], x: [1, 0, 0], n: [0, -1, 0] }, wrap: { r: 20, inner: true } };
  const near = (a, b, why) => a.forEach((value, i) => assert.ok(Math.abs(value - b[i]) < 1e-9, `${why}: ${a} is not ${b}`));
  for (const k of [post, hole]) {
    near(wrapPoint(k, 0, 0), k.plane.o, 'the middle');
    near(unwrapPoint(k, wrapPoint(k, 7, -3)), [7, -3], 'back again');
    near(wrapNormal(k, 0), k.plane.n, 'out of the material');
    // Round along x: a short step round goes the way x points.
    assert.ok(wrapPoint(k, 1, 0)[0] > 0.99, `${wrapPoint(k, 1, 0)}`);
  }
  // A quarter of the way round a post of radius 15 is 15π/2 round, out at +x.
  near(wrapPoint(post, (15 * Math.PI) / 2, 0), [15, 0, 15], 'a quarter round');
  // Lifted out of the material: away from a post's axis, toward a hole's.
  near(wrapPoint(post, 0, 0, 1), [0, -16, 15], 'lifted off a post');
  near(wrapPoint(hole, 0, 0, 1), [0, 19, 15], 'lifted off a hole wall');
  // A ray meets a post on its near side, and a hole's wall on its far side, where it is seen.
  near(rayOnWrap(post, [0, -50, 15], [0, 1, 0]), [0, 0], 'the near side of a post');
  near(rayOnWrap(hole, [0, -50, 15], [0, 1, 0]), [0, 0], 'the far side of a hole');
  assert.equal(rayOnWrap(post, [0, -50, 15], [1, 0, 0]), null);
});

test('a wrapped drawing pulled stands straight out from its surface, for a preview', async () => {
  const { wrappedPrism, pulledPoints } = await import('../js/geom.js');
  const post = { plane: { o: [0, -15, 15], x: [1, 0, 0], n: [0, -1, 0] }, wrap: { r: 15, inner: false } };
  const hole = { plane: { o: [0, 20, 15], x: [1, 0, 0], n: [0, -1, 0] }, wrap: { r: 20, inner: true } };
  // A square 6 across, its area as two triangles.
  const square = [[-3, -3], [3, -3], [3, 3], [-3, 3]];
  const flat = [-3, -3, 3, -3, 3, 3, -3, -3, 3, 3, -3, 3];
  const fromAxis = (xyz, i) => Math.hypot(xyz[i * 3], xyz[i * 3 + 1]); // both axes run up z through the origin
  for (const [k, d, want] of [[post, 2, [15, 17]], [post, -1, [15, 14]], [hole, 2, [20, 18]], [hole, -1, [20, 21]]]) {
    const { tris, lines } = wrappedPrism(k, [{ outer: square, holes: [] }], flat, 0.8);
    assert.equal(tris.at.length % 3, 0);
    for (const part of [tris, lines]) {
      const xyz = pulledPoints(part, d);
      part.at.forEach((at, i) => assert.ok(Math.abs(fromAxis(xyz, i) - want[at]) < 1e-4, `${d}: ${fromAxis(xyz, i)} is not ${want[at]}`));
    }
    // The sides follow the curve in short pieces, 6 / 0.8 rounded up to 8 a side, two triangles each.
    const capped = tris.at.length / 3 - 4 * 8 * 2;
    assert.ok(capped >= 4 && capped % 2 === 0, `${capped}`);
    // Each corner has an upright edge, and each piece of the outline is drawn at both ends.
    assert.equal(lines.at.length / 2, 4 * 8 * 2 + 4);
  }
});

test('corners moved together lie in one plane, through them, or nearest level through one or two', async () => {
  const { cornerPlane } = await import('../js/geom.js');
  const near = (a, b, why) => a.forEach((value, i) => assert.ok(Math.abs(value - b[i]) < 1e-9, `${why}: ${a} is not ${b}`));
  // One corner, or two at one height: level, measured along x and y.
  for (const pts of [[[1, 2, 3]], [[0, 0, 5], [10, 4, 5]]]) {
    const plane = cornerPlane(pts);
    near(plane.n, [0, 0, 1], 'level');
    near(plane.u, [1, 0, 0], 'along x');
    near(plane.v, [0, 1, 0], 'along y');
  }
  // Two at different heights: tilted only as far as they need, still level across them.
  const tilted = cornerPlane([[0, 0, 0], [10, 0, 5]]);
  assert.ok(Math.abs(tilted.n[1]) < 1e-9 && tilted.n[2] > 0, `${tilted.n}`);
  near(tilted.u, [0, 1, 0], 'level across the two');
  // Two straight above each other: upright, square to y.
  near(cornerPlane([[0, 0, 0], [0, 0, 5]]).n, [0, 1, 0], 'upright');
  // Three or more fix the plane, at any tilt, on one face or not: the top of a box, or a slice through it.
  near(cornerPlane([[0, 0, 20], [20, 0, 20], [20, 20, 20], [0, 20, 20]]).n, [0, 0, 1], 'the top');
  const slice = cornerPlane([[20, 0, 0], [0, 20, 0], [0, 0, 20]]);
  near(slice.n, [1, 1, 1].map((v) => v / Math.sqrt(3)), 'a slice');
  near(slice.o, [20 / 3, 20 / 3, 20 / 3], 'their middle');
  // Corners in a line are as two; one off the plane of the others has none.
  near(cornerPlane([[0, 0, 0], [5, 0, 0], [10, 0, 0]]).n, [0, 0, 1], 'in a line');
  assert.equal(cornerPlane([[0, 0, 20], [20, 0, 20], [20, 20, 20], [0, 20, 0]]), null);
});

test("corners start on the level plane, keep a turned one, and the plane is fixed from the third on", async () => {
  const { planeWith, planeAxes, planeLeft } = await import('../js/geom.js');
  const near = (a, b, why) => a.forEach((value, i) => assert.ok(Math.abs(value - b[i]) < 1e-9, `${why}: ${a} is not ${b}`));
  // A box from (-10, -10, 0) to (10, 10, 20). Its top right front corner, with its plane turned to
  // lie along the box's right side.
  let plane = { ...planeAxes([10, -10, 20], [1, 0, 0]), locked: false };
  near(plane.n, [1, 0, 0], 'turned to the side');
  near(plane.u, [0, 1, 0], 'u toward +y');
  assert.equal(plane.locked, false);
  // Two more on that side keep it, and the third fixes it.
  plane = planeWith(plane, [[10, -10, 20]], [10, 10, 20]);
  near(plane.n, [1, 0, 0], 'kept');
  plane = planeWith(plane, [[10, -10, 20], [10, 10, 20]], [10, 10, 0]);
  assert.equal(plane.locked, true);
  near(plane.o, [10, 10 / 3, 40 / 3], 'their middle');
  // Fixed, a corner off it is not added; taken out, the plane stays.
  assert.equal(planeWith(plane, [[10, -10, 20], [10, 10, 20], [10, 10, 0]], [-10, 10, 0]), null);
  near(planeLeft(plane, [[10, -10, 20]]).n, [1, 0, 0], 'stays');
  assert.equal(planeLeft(plane, []), null);
  // With fewer than three left it is no longer fixed: a new third off it sets the plane through the
  // three, and a new second joins one left alone.
  const two = planeLeft(plane, [[10, -10, 20], [10, 10, 20]]);
  assert.equal(two.locked, false);
  const again = planeWith(two, [[10, -10, 20], [10, 10, 20]], [-10, 10, 20]);
  assert.ok(again && again.locked, 'a new third');
  near(again.n, [0, 0, 1], 'through the three');
  assert.ok(planeWith(planeLeft(plane, [[10, -10, 20]]), [[10, -10, 20]], [-10, 10, 0]), 'a new second');
  assert.equal(planeLeft(again, [[10, -10, 20], [10, 10, 20], [-10, 10, 20]]).locked, true);
  // Without a face: level, and a second keeps the plane as it is, wherever it lies.
  let level = planeWith(null, [], [10, -10, 20]);
  near(level.n, [0, 0, 1], 'level');
  level = planeWith(level, [[10, -10, 20]], [10, 10, 0]);
  near(level.n, [0, 0, 1], 'still level');
  assert.equal(level.locked, false);
  near(level.o, [10, 0, 10], 'their middle');
  // Turned by its arcs, it keeps the turn for a second corner.
  const { turnedPlane } = await import('../js/geom.js');
  const turned = turnedPlane(planeWith(null, [], [0, 0, 0]), [1, 0, 0], 30);
  near(turned.n, [0, -0.5, Math.sqrt(3) / 2], 'turned about x');
  near(turned.u, [1, 0, 0], 'u still level');
  near(planeWith(turned, [[0, 0, 0]], [10, 10, 10]).n, turned.n, 'kept for a second');
  near(turnedPlane(turnedPlane(turned, [1, 0, 0], -30), [0, 0, 1], 45).n, [0, 0, 1], 'level turned about z stays level');
  // A third off a turned plane takes the plane through the three.
  assert.equal(planeWith({ ...turned, locked: false }, [[0, 0, 0], [10, 0, 0]], [0, 10, 0]).n[2], 1);
  // A third off the plane shown sets the plane through the three, where they fix one.
  const tilted = planeWith(planeWith(planeWith(null, [], [10, -10, 20]), [[10, -10, 20]], [-10, -10, 20]), [[10, -10, 20], [-10, -10, 20]], [10, 10, 0]);
  assert.equal(tilted.locked, true);
  near(tilted.n, [0, 1, 1].map((v) => v / Math.SQRT2), 'through the three');
  near(tilted.u, [1, 0, 0], 'u level');
  // Shown as a square that holds every corner on it, with room to spare.
  const { planeCover } = await import('../js/geom.js');
  const spread = [[10, -10, 20], [-10, -10, 20], [10, 10, 0]];
  const reach = planeCover(tilted, spread);
  for (const p of spread) {
    const d = p.map((v, i) => v - tilted.o[i]);
    for (const axis of [tilted.u, tilted.v]) assert.ok(Math.abs(d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]) + 2 <= reach + 1e-9, `${p} is outside ${reach}`);
  }
});

test('the plane of moved corners catches where a side of it runs along an edge', async () => {
  const { planeCatches, planeSides, planeWith, turnedPlane } = await import('../js/geom.js');
  const level = { ...planeWith(null, [], [0, 0, 0]), half: 10 };
  const turns = (list) => [...new Set(list.map((c) => Math.round(c.turn * 1e6) / 1e6))];
  const [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((d) => [[0, 0, 0], d]);
  // Tilted about x: level along y, upright along z; the sides along x keep their way.
  assert.deepEqual(turns(planeCatches(level, [y], [], x[1])), [0, 180]);
  assert.deepEqual(turns(planeCatches(level, [z], [], x[1])), [-90, 90]);
  assert.equal(planeCatches(level, [x], [], x[1]).length, 0);
  // A sloping edge is met by the side up the slope, and one that leans out of reach by none.
  const slope = planeCatches(level, [[[0, 5, 5], [0, 15, 10]]], [], x[1]);
  const angle = (Math.atan2(1, 2) * 180) / Math.PI;
  assert.deepEqual(turns(slope).map((t) => Math.round(t * 1e3) / 1e3), [angle - 180, angle].map((t) => Math.round(t * 1e3) / 1e3));
  assert.equal(planeCatches(level, [[[0, 0, 0], [1, 1, 1]]], [], x[1]).length, 0);
  // Upright and turned about z, its level sides come along an edge at 30 degrees.
  const upright = turnedPlane(level, x[1], 90);
  const at30 = [[0, 0, 0], [Math.cos(Math.PI / 6), 0.5, 0]];
  const round = planeCatches(upright, [at30], [], z[1]);
  assert.deepEqual(turns(round), [-150, 30]);
  // The side each catch names runs along its edge, and is as long as the plane is shown.
  for (const [plane, edge, axis, list] of [[level, [[0, 5, 5], [0, 15, 10]], x[1], slope], [upright, at30, z[1], round]]) {
    for (const c of list) {
      const [a, b] = planeSides(turnedPlane(plane, axis, c.turn))[c.i];
      const d = b.map((v, i) => (v - a[i]) / 20);
      const e = edge[1].map((v, i) => v - edge[0][i]);
      close(Math.abs(d.reduce((sum, v, i) => sum + v * e[i], 0)) / Math.hypot(...e), 1);
    }
  }
  // An edge a rounding error off a face's turn is found with it, at the face's turn.
  const off = planeCatches(level, [[[0, 0, 0], [0, 1, 1e-6]]], [z[1]], x[1]).filter((c) => Math.abs(c.turn) < 1);
  assert.deepEqual(off.map((c) => c.i).sort(), [-1, 2, 3]);
  assert.ok(off.every((c) => c.turn === off[0].turn));
});

test("a drag's preview of moved corners is made as the kernel makes it, and knows when it would fold", async () => {
  const { cornerPreview, previewMesh, previewFolds } = await import('../js/geom.js');
  // A 20 mm cube as a display mesh: six faces, each its own four points and two triangles.
  const quads = [
    [[0, 0, 0], [0, 20, 0], [20, 20, 0], [20, 0, 0]], [[0, 0, 20], [20, 0, 20], [20, 20, 20], [0, 20, 20]],
    [[0, 0, 0], [20, 0, 0], [20, 0, 20], [0, 0, 20]], [[0, 20, 0], [0, 20, 20], [20, 20, 20], [20, 20, 0]],
    [[0, 0, 0], [0, 0, 20], [0, 20, 20], [0, 20, 0]], [[20, 0, 0], [20, 20, 0], [20, 20, 20], [20, 0, 20]]
  ];
  const mesh = {
    positions: new Float32Array(quads.flat(2)),
    indices: new Uint32Array(quads.flatMap((_, f) => [0, 1, 2, 0, 2, 3].map((k) => f * 4 + k))),
    faceGroups: new Uint32Array(quads.flatMap((_, f) => [f * 6, 6]))
  };
  const top = [[0, 0, 20], [20, 0, 20], [20, 20, 20], [0, 20, 20]];
  // The top slid sideways or raised: a leaning block, whole.
  const all = cornerPreview(mesh, top);
  assert.equal(previewFolds(previewMesh(all, [8, 5, 0])), false);
  assert.equal(previewFolds(previewMesh(all, [0, 0, 6])), false);
  // One top corner slid across the top past its middle: the top a concave face, the sides
  // twisted patches. Whole, as the kernel makes it, and every triangle of the top still faces up.
  const one = cornerPreview(mesh, [[20, 20, 20]]);
  const dart = previewMesh(one, [-16, -16, 0]);
  assert.equal(previewFolds(dart), false);
  const [start, count] = [dart.faceGroups[2], dart.faceGroups[3]];
  for (let t = start; t < start + count; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((i) => dart.positions[dart.indices[t + k] * 3 + i]));
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    assert.ok(up > 0, `a triangle of the top faces down: ${a} ${b} ${c}`);
  }
  // Each side the corner leaves is a twisted patch, many triangles across.
  assert.ok(dart.faceGroups[11] > 6, `${dart.faceGroups[11]}`);
  // Pushed down through the bottom, it folds.
  assert.equal(previewFolds(previewMesh(one, [-15, -15, -30])), true);
});

test('a bent face is cut alike whatever corner its outline starts at, and a face that turns over is known', async () => {
  const { loopTriangles, faceTurns, loopCrosses } = await import('../js/geom.js');
  // A hexagon with one corner lowered: not flat.
  const hex = [0, 1, 2, 3, 4, 5].map((k) => [10 * Math.cos((k * Math.PI) / 3), 10 * Math.sin((k * Math.PI) / 3), k === 2 ? -6 : 0]);
  const cut = (pts) => loopTriangles(pts).map((tri) => tri.map((i) => pts[i].map((x) => Math.round(x * 1e6)).join()).sort().join('|')).sort();
  const same = cut(hex);
  for (let start = 1; start < 6; start++) {
    const turned = [...hex.slice(start), ...hex.slice(0, start)];
    assert.deepEqual(cut(turned), same, `starting at ${start}`);
    assert.deepEqual(cut([...turned].reverse()), same, `starting at ${start}, the other way`);
  }
  // A square on the bed: one corner slid within it keeps it a simple outline; slid across the
  // far corner's diagonal it crosses itself; and a twisted square whose patch turns over is known.
  const square = [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]];
  const moved = (k, by) => square.map((p, i) => (i === k ? p.map((x, c) => x + by[c]) : p));
  assert.equal(faceTurns(square, moved(2, [-4, -4, 0])), false);
  assert.equal(faceTurns(square, moved(2, [-8, -8, 0])), false); // a concave dart: whole
  assert.equal(faceTurns(square, moved(2, [-16, -16, 0])), true); // past the far corner: turned round
  assert.equal(loopCrosses(moved(2, [0, -15, 0]), [0, 0, 1]), true); // a bow-tie
  assert.equal(faceTurns(square, moved(2, [0, -15, 0])), true);
  assert.equal(loopCrosses(moved(1, [-15, 15, 0]), [0, 0, 1]), false); // turned round, not crossed
  assert.equal(faceTurns(square, moved(1, [-15, 15, 0])), true);
  assert.equal(faceTurns(square, moved(2, [0, 0, 6])), false); // twisted, whole
  assert.equal(faceTurns(square, moved(2, [-25, -25, 4])), true); // twisted past its far corner
  // The hexagon's bend is no turn, in either order.
  const bent = hex.map((p, k) => (k === 2 ? [p[0], p[1], -9] : p));
  assert.equal(faceTurns(hex, bent), false);
  assert.equal(faceTurns([...hex].reverse(), [...bent].reverse()), false);
});

test("a cone's point dragged: its side leans from its foot, and stops short of passing through it", async () => {
  const { cornerPreview, previewMesh, previewFolds } = await import('../js/geom.js');
  // A cone of 16 sides, its foot a disk on the bed: its side in rows, as the kernel draws one, its
  // point shared by the top row.
  const sides = 16;
  const positions = [];
  const ring = (z, r) => { const start = positions.length / 3; for (let k = 0; k < sides; k++) positions.push(r * Math.cos((2 * Math.PI * k) / sides), r * Math.sin((2 * Math.PI * k) / sides), z); return start; };
  const foot = ring(0, 10);
  const middle = ring(10, 5);
  const tip = positions.length / 3;
  positions.push(0, 0, 20);
  const center = positions.length / 3;
  positions.push(0, 0, 0);
  const disk = [];
  for (let k = 0; k < sides; k++) disk.push(center, foot + ((k + 1) % sides), foot + k);
  const side = [];
  for (let k = 0; k < sides; k++) {
    const [a, b] = [k, (k + 1) % sides];
    side.push(foot + a, foot + b, middle + b, foot + a, middle + b, middle + a, middle + a, middle + b, tip);
  }
  const mesh = { positions: Float32Array.from(positions), indices: Uint32Array.from([...disk, ...side]), faceGroups: Uint32Array.from([0, disk.length, disk.length, side.length]), facePlanar: Uint8Array.from([1, 0]) };
  const prep = cornerPreview(mesh, [[0, 0, 20]]);
  const leaned = previewMesh(prep, [6, 0, 0]);
  const at = (i) => [0, 1, 2].map((c) => leaned.positions[i * 3 + c]);
  assert.deepEqual(at(tip).map((v) => Math.round(v * 1e4) / 1e4), [6, 0, 20]);
  // Halfway up, half the move; the foot stays put.
  assert.ok(Math.abs(at(middle)[0] - (5 + 3)) < 1e-4, `${at(middle)}`);
  assert.ok(Math.abs(at(foot)[0] - 10) < 1e-4, `${at(foot)}`);
  assert.equal(previewFolds(leaned), false);
  // Down through its foot: the preview holds.
  assert.equal(previewFolds(previewMesh(prep, [0, 0, -25])), true);
});

test('triangles split until no side is long, covering the same area', async () => {
  const { splitTriangles } = await import('../js/geom.js');
  const out = splitTriangles([0, 0, 10, 0, 0, 10], 1);
  let area = 0;
  for (let i = 0; i < out.length; i += 6) {
    const [ax, ay, bx, by, cx, cy] = out.slice(i, i + 6);
    area += Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
    for (const [p, q] of [[[ax, ay], [bx, by]], [[bx, by], [cx, cy]], [[cx, cy], [ax, ay]]]) assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) <= 1 + 1e-9);
  }
  assert.ok(Math.abs(area - 50) < 1e-9, `${area}`);
});

test('a moved corner\'s face is cut into triangles that stay inside it, and folds are found', async () => {
  const { earClip, trianglesCross, loopOrder, flatness } = await import('../js/geom.js');
  // An L: an ear across its notch would reach outside it.
  const ell = [[0, 0, 0], [2, 0, 0], [2, 1, 0], [1, 1, 0], [1, 2, 0], [0, 2, 0]];
  const tris = earClip(ell, [0, 0, 1]);
  assert.equal(tris.length, 4);
  for (const tri of tris) {
    const [cx, cy] = [0, 1].map((k) => tri.reduce((sum, i) => sum + ell[i][k], 0) / 3);
    assert.ok(!(cx > 1 && cy > 1), `a triangle in the notch: ${tri}`);
  }
  assert.ok(trianglesCross([[0, 0, 0], [2, 0, 0], [0, 2, 0]], [[0.5, 0.5, -1], [0.5, 0.5, 1], [1.5, 0.2, 1]]));
  assert.ok(!trianglesCross([[0, 0, 0], [2, 0, 0], [0, 2, 0]], [[0, 0, 0], [2, 0, 0], [0, 0, 2]])); // sharing a side
  assert.deepEqual(loopOrder([[[1, 0, 0], [0, 0, 0]], [[1, 1, 0], [1, 0, 0]], [[0, 1, 0], [0, 0, 0]], [[1, 1, 0], [0, 1, 0]]]), [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]);
  assert.equal(flatness([[0, 0, 0], [1, 0, 0], [1, 1, 0.5], [0, 1, 0]]).off > 0.1, true);
});

test('mirrored text is flipped as a solid of it would be, and mirrored back it is as it was', () => {
  const words = { kind: 'text', text: 'P', size: 10, cx: 10, cy: 2, angle: 30 };
  // Across the upright: flipped, its turn reversed.
  const across = mirroredProfile(words, -1, 1, [0, 0]);
  assert.deepEqual([across.cx, across.cy, across.angle, across.mirrored], [-10, 2, -30, true]);
  // Across the level: flipped, and turned a half turn more.
  const below = mirroredProfile(words, 1, -1, [0, 0]);
  assert.deepEqual([below.cx, below.cy, below.angle, below.mirrored], [10, -2, 150, true]);
  // Twice is no mirror at all.
  const back = mirroredProfile(across, -1, 1, [0, 0]);
  assert.deepEqual(back, words);
});

test('a region fills with triangles that keep to its border, holes and all', () => {
  const ring = (n, r, cx = 0, cy = 0, turn = 1) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((turn * 2 * Math.PI * i) / n), cy + r * Math.sin((turn * 2 * Math.PI * i) / n)]);
  const loop = (from, n) => Array.from({ length: n }, (_, i) => [from + i, from + ((i + 1) % n)]);
  const area = (pts, tris) => {
    let sum = 0;
    for (let t = 0; t < tris.length; t += 3) {
      const one = polygonArea([pts[tris[t]], pts[tris[t + 1]], pts[tris[t + 2]]]);
      assert.ok(one > 0, 'counterclockwise');
      sum += one;
    }
    return sum;
  };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9 * Math.abs(b), `${a} is not ${b}`);
  const bordered = (tris, sides) => {
    const has = new Set();
    for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) has.add(`${tris[t + k]},${tris[t + ((k + 1) % 3)]}`);
    for (const [a, b] of sides) assert.ok(has.has(`${a},${b}`) && !has.has(`${b},${a}`), `${a} to ${b} is on the border`);
  };
  // A round plate with an off-center hole, and an even grid of points between.
  const outer = ring(40, 10), hole = ring(24, 3, 4, 1, -1);
  const grid = [];
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (Math.hypot(x, y) < 9.6 && Math.hypot(x - 4, y - 1) > 3.4) grid.push([x, y]);
  const pts = [...outer, ...hole, ...grid];
  const sides = [...loop(0, 40), ...loop(40, 24)];
  const plate = fillRegion(pts, sides);
  near(area(pts, plate), polygonArea(outer) + polygonArea(hole));
  bordered(plate, sides);
  assert.equal(new Set(plate).size, pts.length, 'every point is used');
  // A comb, whose long sides no point beside them helps along, has them all the same.
  const comb = [[0, 0], [30, 0], [30, 9], [29.9, 9], [20, 0.2], [19.9, 9], [19.8, 9], [10, 0.1], [0.1, 9], [0, 9]];
  const teeth = fillRegion(comb, loop(0, comb.length));
  near(area(comb, teeth), polygonArea(comb));
  bordered(teeth, loop(0, comb.length));
  // A border that crosses itself, or has two points in one place, is refused.
  assert.equal(fillRegion([[0, 0], [10, 10], [10, 0], [0, 8]], loop(0, 4)), null);
  assert.equal(fillRegion([[0, 0], [10, 0], [10, 10], [10, 10]], loop(0, 4)), null);
});

test('a moved outline is tested for crossing by its moved sides alone, with the same answer', async () => {
  const { faceTurns, loopCrosses } = await import('../js/geom.js');
  const square = [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]];
  const moved = (k, by) => square.map((p, i) => (i === k ? p.map((x, c) => x + by[c]) : p));
  // Corner 2 moved: sides 1 and 2 end at it.
  assert.equal(loopCrosses(moved(2, [0, -15, 0]), [0, 0, 1], [1, 2]), true); // a bow-tie
  assert.equal(faceTurns(square, moved(2, [0, -15, 0]), 1e-5, [1, 2]), true);
  assert.equal(loopCrosses(moved(2, [-8, -8, 0]), [0, 0, 1], [1, 2]), false); // a dart: whole
  assert.equal(faceTurns(square, moved(2, [-8, -8, 0]), 1e-5, [1, 2]), false);
  assert.equal(faceTurns(square, moved(2, [-16, -16, 0]), 1e-5, [1, 2]), true); // turned round, not crossed
  // A comb of many teeth, one tip pulled across its neighbor: found from that tip's two sides.
  const comb = [];
  for (let i = 0; i < 200; i++) comb.push([i, 0, 0], [i + 0.5, 5, 0]);
  comb.push([200, 0, 0], [200, -5, 0], [0, -5, 0]);
  const pulled = comb.map((p, i) => (i === 101 ? [p[0] + 1.2, 4, 0] : p));
  assert.equal(loopCrosses(comb, [0, 0, 1]), false);
  assert.equal(loopCrosses(pulled, [0, 0, 1]), true);
  assert.equal(loopCrosses(pulled, [0, 0, 1], [100, 101]), true);
  assert.equal(loopCrosses(comb, [0, 0, 1], [100, 101]), false);
});

test('folds are looked for among what moved alone, with the same answer where something moved', async () => {
  const { meshFolds } = await import('../js/geom.js');
  // Three triangles: one lying flat, one standing through it, and one standing clear of both.
  const vertices = [0, 0, 0, 10, 0, 0, 0, 10, 0, 2, 2, -5, 2, 2, 5, 4, 4, 5, 20, 20, -5, 20, 20, 5, 22, 22, 5];
  const triangles = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const box = [[-100, -100, -100], [100, 100, 100]];
  assert.equal(meshFolds(vertices, triangles, box), true);
  // Either of the two that cross having moved, the fold is found; with only the third, or
  // nothing, moved, it is not looked for (they crossed before the move, or never).
  for (const [moved, folds] of [[[1, 0, 0], true], [[0, 1, 0], true], [[1, 1, 1], true], [[0, 0, 1], false], [[0, 0, 0], false]]) {
    assert.equal(meshFolds(vertices, triangles, box, 1e-6, null, 0, Uint8Array.from(moved)), folds, `${moved}`);
  }
});

test('a flat face whose hole touches its outline is filled through the point they share, not refused', async () => {
  const { cornerPreview, previewMesh, previewFolds, loopsCross } = await import('../js/geom.js');
  // The top of a box cut by a round tangent to one side, as the kernel reads it: two loops with
  // the point (10, 0, 20) in common. Two points in one place cannot be filled between, and the
  // face was drawn only where the kernel had planned strips for it; it is filled as the one
  // point they are, strips or none.
  const outer = [[-10, -10, 20], [10, -10, 20], [10, 0, 20], [10, 10, 20], [-10, 10, 20]];
  const hole = Array.from({ length: 64 }, (_, k) => { const a = -(k / 64) * 2 * Math.PI; return [6 + 4 * Math.cos(a), 4 * Math.sin(a), 20]; });
  const loops = [outer.map((p, i) => ({ p, d: i === 4 ? 1 : 0 })), hole.map((p) => ({ p, d: 0 }))];
  const mesh = { positions: new Float32Array(outer.flat()), indices: new Uint32Array([0, 1, 2, 0, 2, 3, 0, 3, 4]), faceGroups: new Uint32Array([0, 9]), facePlanar: Uint8Array.from([1]) };
  const face = (strips, of = loops) => ({ faces: [{ face: 0, reversed: false, loops: of, strips, rest: null }], lines: [] });
  const strips = [{ poly: [outer[3], outer[4], outer[0]], shares: [0, 1, 0] }];
  const area = ({ positions: p, indices: t }) => {
    let sum = 0;
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [p[t[i + k] * 3], p[t[i + k] * 3 + 1]]);
      sum += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    }
    return sum;
  };
  for (const by of [[-1, 0.1, 0], [0.2, 0, 0], [0, 0.5, 0]]) {
    for (const plan of [strips, null]) {
      const preview = previewMesh(cornerPreview(mesh, [outer[4]], face(plan)), by);
      assert.equal(previewFolds(preview), false, `by ${by}${plan ? '' : ', no strips'}`);
      // The whole face less the hole (a 64-sided round of radius 4), with the triangle the corner's move adds.
      const added = (20 * by[1] - 20 * by[0]) / 2;
      close(area(preview), 400 - 32 * 16 * Math.sin(Math.PI / 32) + added, 1e-3);
    }
  }
  // A move that crosses the outline is still a fold.
  assert.equal(previewFolds(previewMesh(cornerPreview(mesh, [outer[4]], face(strips)), [25, -15, 0])), true);
  // A side that swings in over the hole beside the point where they touch crosses it, though
  // neither outline crosses itself: the corner at (10, 10) drawn in toward the hole.
  const swung = [outer.map((p, i) => ({ p, d: i === 3 ? 1 : 0 })), hole.map((p) => ({ p, d: 0 }))];
  assert.equal(previewFolds(previewMesh(cornerPreview(mesh, [outer[3]], face(null, swung)), [-3, 0, 0])), true);
  assert.equal(previewFolds(previewMesh(cornerPreview(mesh, [outer[3]], face(null, swung)), [3, 0, 0])), false);
  // Asked of the outlines themselves: touching is not crossing, and only the sides named are asked.
  const moved = outer.map((p, i) => (i === 3 ? [7, 10, 20] : p));
  assert.equal(loopsCross([outer, hole], [0, 0, 1]), false);
  assert.equal(loopsCross([moved, hole], [0, 0, 1]), true);
  assert.equal(loopsCross([moved, hole], [0, 0, 1], [[2, 3], []]), true);
  assert.equal(loopsCross([moved, hole], [0, 0, 1], [[0, 4], []]), false);
});

test('the drawn points of a wide curved edge all go along with its corner', async () => {
  const { lineShares } = await import('../js/geom.js');
  // Half a round 240 mm across, which the plan follows at 17 points and the view draws at 161:
  // a drawn point lies up to 0.6 mm off the straight pieces between the plan's.
  const at = (t) => [120 * Math.cos(Math.PI * t), 120 * Math.sin(Math.PI * t), 0];
  const plan = Array.from({ length: 17 }, (_, i) => ({ p: at(i / 16), d: 1 - i / 16 }));
  const drawn = Array.from({ length: 161 }, (_, i) => at(i / 160));
  const shares = lineShares({ pts: [at(0)], lines: [plan] }, drawn.flat());
  assert.equal(shares.length, 160, 'every point but the far end, which stays');
  for (const [i, share] of shares) assert.ok(Math.abs(share - (1 - i / 3 / 160)) < 0.01, `point ${i / 3}`);
  // A point of another edge, a few millimeters off the curve, stays.
  assert.equal(lineShares({ pts: [at(0)], lines: [plan] }, [0, 115, 0]).length, 0);
});

test('a grid Repeat puts the copies row by row, leaving the original in the first place', async () => {
  const { gridSteps } = await import('../js/geom.js');
  assert.deepEqual(gridSteps(3, 2, 10, 20), [[10, 0], [20, 0], [0, 20], [10, 20], [20, 20]]);
  // Staggered, every other row moves half a step along X; a step can be less than the object, so
  // that neighbors overlap.
  assert.deepEqual(gridSteps(2, 3, 8, 6, true), [[8, 0], [4, 6], [12, 6], [0, 12], [8, 12]]);
  // One column or one row is a row of copies; one by one is none.
  assert.deepEqual(gridSteps(1, 3, 10, 5), [[0, 5], [0, 10]]);
  assert.deepEqual(gridSteps(1, 1, 10, 5), []);
  assert.equal(gridSteps(20, 20, 1, 1, true).length, 399);
});

test('drawings pasted again and again land side by side', async () => {
  const { clearSteps } = await import('../js/geom.js');
  // On the drawing copied, which is still there or not: beside it either way.
  assert.equal(clearSteps([0, 0, 5], [15, 0, 0], [[0, 0, 5]]), 1);
  assert.equal(clearSteps([0, 0, 5], [15, 0, 0], []), 1);
  // Past the copies already there; one on another plane, or moved away, is not in the way.
  assert.equal(clearSteps([0, 0, 5], [15, 0, 0], [[0, 0, 5], [15, 0, 5], [30, 0, 5]]), 3);
  assert.equal(clearSteps([0, 0, 5], [15, 0, 0], [[15, 0, 0], [15, 4, 5]]), 1);
});
