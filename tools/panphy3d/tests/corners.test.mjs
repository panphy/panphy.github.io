// How faces with curved edges or holes follow a corner that moves (js/corners.js), with no kernel.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SPANS, planFace, polesThrough, splineKnots, splineMiss } from '../js/corners.js';
import { gridTurns, movedPoints } from '../js/geom.js';

const NEAR = 2e-5;
const lerp = (a, b, s) => a.map((x, i) => x + (b[i] - x) * s);
// A flat face in the bed's plane: its sides from places (at) alone.
const side = (at, da = [0, 0, 0], db = [0, 0, 0], straight = false) => ({ at, to: (s) => [...at(s), 0], da, db, straight, point: false });
const line = (a, b, da, db) => side((s) => lerp(a, b, s), da, db, true);
const flatFace = (loops) => ({ flat: true, loops, point: ([x, y]) => [x, y, 0] });
const arc = (cx, cy, r, from, to) => (s) => [cx + r * Math.cos(from + (to - from) * s), cy + r * Math.sin(from + (to - from) * s)];
const UP = [0, 0, 3];

test('a curve through points has as many poles as points, and meets any cubic exactly', () => {
  const cubic = (s) => [1 + 2 * s - 3 * s * s + s * s * s, 4 * s * s * s - s, 2 - s * s];
  for (const n of [3, 4, 8, 16]) {
    const pts = Array.from({ length: n + 1 }, (_, i) => cubic(i / n));
    assert.equal(polesThrough(pts).length, n + 1);
    assert.equal(splineKnots(n).reduce((sum, [, times]) => sum + times, 0), n + 5); // poles + degree + 1
    assert.ok(splineMiss(pts, cubic) < 1e-12, `${n}: ${splineMiss(pts, cubic)}`);
  }
  // A quarter circle is followed far more closely by twice the spans, and well enough by 32.
  const round = (s) => [10 * Math.cos((s * Math.PI) / 2), 10 * Math.sin((s * Math.PI) / 2), 0];
  const miss = SPANS.map((n) => splineMiss(Array.from({ length: n + 1 }, (_, i) => round(i / n)), round));
  miss.slice(1).forEach((m, i) => assert.ok(m < miss[i] / 8, `${miss}`));
  assert.equal(SPANS[miss.findIndex((m) => m < NEAR)], 32);
  // Two points are a straight line.
  assert.deepEqual(polesThrough([[0, 0, 0], [1, 2, 3]]), [[0, 0, 0], [1, 2, 3]]);
});

test('a face of a straight edge and an arc follows a corner as one patch', () => {
  // Half a disc: the corner at (10, 0) goes up.
  const half = flatFace([[line([-10, 0], [10, 0], [0, 0, 0], UP), side(arc(0, 0, 10, 0, Math.PI), UP)]]);
  // Read in too few spans to follow the arc, there is no plan.
  assert.equal(planFace(half, 8, NEAR), null);
  const plan = planFace(half, 64, NEAR);
  assert.equal(plan.rest, null);
  assert.equal(plan.strips.length, 1);
  const { p, d } = plan.strips[0].grid;
  // Straight across from the edge to the arc: two rows, the corners where they were, moved as told.
  assert.equal(p.length, 2);
  const ends = [p[0][0], p[0][64], p[1][0], p[1][64]].map((q) => q.map((x) => Math.round(x)).join());
  assert.deepEqual(ends, ['-10,0,0', '10,0,0', '-10,0,0', '10,0,0']);
  assert.deepEqual([d[0][0], d[0][64], d[1][0], d[1][64]], [[0, 0, 0], UP, [0, 0, 0], UP]);
  // Half-way along either side it goes half-way up.
  assert.deepEqual(d[0][32], [0, 0, 1.5]);
  assert.deepEqual(d[1][32], [0, 0, 1.5]);
  assert.equal(gridTurns(plan.strips[0].grid), false);
  assert.deepEqual(movedPoints(p[0], d[0])[64], [10, 0, 3]);
});

test('a square with a round hole is creased clear of the hole, which stays', () => {
  const corners = [[-10, -10], [10, -10], [10, 10], [-10, 10]];
  const moves = [[0, 0, 0], [0, 0, 0], UP, [0, 0, 0]];
  const outer = corners.map((a, i) => line(a, corners[(i + 1) % 4], moves[i], moves[(i + 1) % 4]));
  // A hole runs the other way round: the face is on its left too.
  const hole = [side(arc(0, 0, 4, 2 * Math.PI, 0))];
  const plan = planFace(flatFace([outer, hole]), 8, NEAR);
  // Two flat pieces, each from an edge that moves in to the crease.
  assert.equal(plan.strips.length, 2);
  for (const { poly, moves: by } of plan.strips) {
    assert.equal(poly.length, 3);
    assert.equal(by.filter((m) => m[2] === 3).length, 1);
  }
  // What stays: the outline with the crease in place of the two edges, and the hole.
  assert.equal(plan.rest.length, 2);
  assert.deepEqual(plan.rest[0].map((one) => (one.side ? 'side' : 'crease')), ['side', 'crease', 'crease', 'side']);
  assert.equal(plan.rest[1][0].side, hole[0]);
  // The crease turns between the corner and the hole.
  const turn = plan.rest[0][1].at(1);
  assert.ok(Math.hypot(...turn) > 4.5 && turn[0] > 0 && turn[0] < 10 && Math.abs(turn[0] - turn[1]) < 1e-9, `${turn}`);
});

test('a flat face with no hole folds straight across from one neighbor of the corner to the other', () => {
  // A square with one corner cut off by an arc; the corner opposite goes up.
  const pts = [[-10, -10], [10, -10], [10, 10], [-5, 10]];
  const moves = [[0, 0, 0], [0, 0, 0], UP, [0, 0, 0]];
  const sides = [0, 1, 2].map((i) => line(pts[i], pts[i + 1], moves[i], moves[i + 1]));
  const face = flatFace([[...sides, side(arc(-5, -5, 15, Math.PI / 2, Math.PI)), line([-20, -5], [-10, -10])]]);
  const plan = planFace(face, 8, NEAR);
  assert.equal(plan.strips.length, 1);
  assert.deepEqual(plan.strips[0].poly.map((p) => p.slice(0, 2)), [[10, -10], [10, 10], [-5, 10]]);
  assert.deepEqual(plan.rest[0].map((one) => (one.side ? 'side' : 'crease')), ['side', 'crease', 'side', 'side']);
});
