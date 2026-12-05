import assert from 'node:assert/strict';
import test from 'node:test';
import { box2d, crossesItself, fromAxis, joinedToAxis, knobChange, movedProfile, outline2d, partsOf, pathPoints, planeFrom, planeShift, pointInside, polygonArea, profileCenter, profileKnobs, profileShape, scaledProfile, sketchCenter, textsIn } from '../js/geom.js';

const rect = (cx, cy, w, h) => ({ kind: 'rect', cx, cy, w, h });
const circle = (cx, cy, r, ry) => ({ kind: 'circle', cx, cy, r, ...(ry ? { ry } : {}) });
const combo = (op, ...profiles) => ({ kind: 'combo', op, parts: profiles.map((profile) => ({ profile })) });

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
  assert.equal(fromAxis(combo('merge', rect(8, 15, 4, 10), circle(15, 4, 4)), [[6, 0], [19, 0], [19, 20]]), 6);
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

test('a path is a line: open unless it is closed, with knobs on its corners and sides', () => {
  const bent = { kind: 'path', pts: [[0, 0], [20, 0], [20, 20]] };
  assert.deepEqual(outline2d(bent), bent.pts);
  assert.deepEqual(partsOf({ profile: bent }), []);
  // An open path has one side fewer than corners; a closed one ends where it began.
  assert.deepEqual(profileKnobs(bent).map((knob) => knob.id), ['p0', 'p1', 'p2', 'b0', 'b1']);
  const ring = { ...bent, closed: true };
  assert.deepEqual(outline2d(ring), [...bent.pts, [0, 0]]);
  assert.equal(profileKnobs(ring).length, 6);
  assert.deepEqual(knobChange(bent, 'p2', [30, 20]).patch.pts[2], [30, 20]);
  assert.equal(knobChange(bent, 'b0', [10, -4]).patch.bulges[0], 4);
  // A path with a freehand curve in it is scaled as a whole.
  const curved = { kind: 'path', pts: [[0, 0], [5, 4], [10, 0], [20, 0]], runs: [[0, 2]] };
  assert.deepEqual(profileKnobs(curved, box2d(outline2d(curved))).map((knob) => knob.id), ['z0', 'z1', 'z2', 'z3']);
  // One curve all the way round is smooth where it closes.
  const loop = { kind: 'path', pts: [[10, 0], [0, 10], [-10, 0], [0, -10]], runs: [[0, 4]], closed: true };
  assert.equal(pathPoints(loop).length, 16);
});

test('an open path crosses itself only where two of its sides do', () => {
  const zig = [[0, 0], [20, 0], [20, 20], [0, 20]];
  assert.equal(crossesItself(zig, false), false);
  assert.equal(crossesItself([[0, 0], [20, 0], [10, 10], [10, -10]], false), true);
  // Its ends are not joined, so a side from the last point back to the first is not there to cross.
  assert.equal(crossesItself([[0, 0], [20, 0], [10, 10], [30, 10]], false), false);
  assert.equal(crossesItself([[0, 0], [20, 0], [10, 10], [30, 10]]), true);
  assert.equal(knobChange({ kind: 'path', pts: zig }, 'p3', [10, -10]).crossed, true);
});
