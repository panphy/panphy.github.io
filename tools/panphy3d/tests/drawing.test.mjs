import assert from 'node:assert/strict';
import test from 'node:test';
import { box2d, fromAxis, joinedToAxis, movedProfile, outline2d, partsOf, planeFrom, planeShift, pointInside, polygonArea, profileCenter, profileShape, sketchCenter, textsIn } from '../js/geom.js';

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
