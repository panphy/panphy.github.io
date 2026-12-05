import assert from 'node:assert/strict';
import test from 'node:test';
import { axisShape, endAt, fitArc, mixedPoints, polygonArea, reversedLoop, sidePoints, spunOutline, strokeShape } from '../js/geom.js';

test('a slightly uneven line snaps to the chord with its original endpoints', () => {
  const raw = [[3, 7], [18, 9], [29, 7], [59, 9], [93, 7]];
  const shape = strokeShape(raw, 1);
  assert.equal(shape.bulge, 0);
  assert.deepEqual([shape.a, shape.b], [raw[0], raw.at(-1)]);
});

test('a long hand-drawn line that bows a little still snaps straight', () => {
  for (const bow of [-7, 4, 7]) {
    const raw = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      return [bow * 4 * t * (1 - t), 170 * t];
    });
    assert.equal(strokeShape(raw, 1).bulge, 0);
  }
});

test('arcs retain their bend in either direction and at different zoom levels', () => {
  for (const px of [0.2, 1, 3]) {
    for (const bend of [-22, 22]) {
      const end = [100 * px, 27 * px];
      const raw = [...sidePoints([0, 0], end, bend * px), end];
      const shape = strokeShape(raw, px);
      assert.ok(Math.abs(shape.bulge - bend * px) < px);
    }
  }
});

test('short marks, backtracking, loops and compound bends stay freehand', () => {
  for (const raw of [
    [[0, 0], [2, 3]],
    [[0, 0], [70, 0], [50, 0], [100, 0]],
    [[0, 0], [45, 30], [60, 0], [0, 1]],
    [[0, 0], [25, 16], [75, -16], [100, 0]]
  ]) assert.equal(strokeShape(raw, 1), null);
});

// A curve drawn by hand: an arc whose peak is off its middle, with a wobble along it.
const handCurve = (chord, bulge, lean = 0.12) => Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  const s = t + lean * Math.sin(Math.PI * t) * (1 - t);
  return [chord * t, -(bulge * 4 * s * (1 - s) + chord * 0.012 * Math.sin(9 * t))];
});

test('a hand-drawn curve that is no true arc still snaps to one near it', () => {
  for (const [chord, bulge] of [[180, 30], [240, 70], [120, -45]]) {
    const shape = strokeShape(handCurve(chord, bulge), 1);
    assert.ok(shape && shape.bulge, `chord ${chord}, bulge ${bulge}`);
    assert.equal(Math.sign(shape.bulge), Math.sign(bulge));
    assert.ok(Math.abs(Math.abs(shape.bulge) - Math.abs(bulge)) < Math.abs(bulge) * 0.25);
  }
});

test('a square corner is not taken as an arc', () => {
  const raw = [...Array.from({ length: 11 }, (_, i) => [i * 10, 0]), ...Array.from({ length: 10 }, (_, i) => [100, (i + 1) * 10])];
  assert.equal(strokeShape(raw, 1), null);
});

test('fitArc finds the bulge of a true arc', () => {
  const end = [80, 10];
  for (const bend of [-30, 12, 40]) {
    const fit = fitArc([...sidePoints([0, 0], end, bend), end]);
    assert.ok(Math.abs(fit.bulge - bend) < 0.1 && fit.miss < 0.1);
  }
});

test('an outline of lines, arcs and curves is drawn side by side', () => {
  const pts = [[0, 0], [10, 0], [12, 4], [10, 8], [0, 8]];
  // Open: a line, a curve through three points, a line; the last point is kept.
  const open = mixedPoints(pts, [[1, 3]], [], false);
  assert.deepEqual(open[0], [0, 0]);
  assert.deepEqual(open.at(-1), [0, 8]);
  assert.equal(open.length, 1 + 8 + 1 + 1);
  // Closed, with the last side an arc back to the first point.
  const closed = mixedPoints(pts, [[1, 3]], [0, 0, 0, 0, 2]);
  assert.ok(closed.length > open.length);
  assert.ok(closed.slice(-3).every((p) => p[0] < 0), 'the closing arc bows out to the left');
  // A curve whose run ends at pts.length ends on the first point.
  const wrapped = mixedPoints(pts, [[2, 5]], []);
  assert.equal(wrapped.length, 2 + 12);
});

test('an outline turned the other way round keeps its shape', () => {
  const loop = { pts: [[0, 0], [10, 0], [12, 4], [10, 8], [0, 8]], runs: [[1, 3]], bulges: [0, 0, 0, 0, 2] };
  const turned = reversedLoop(loop);
  assert.deepEqual(turned.pts, [[0, 0], [0, 8], [10, 8], [12, 4], [10, 0]]);
  assert.deepEqual(turned.runs, [[2, 4]]);
  assert.deepEqual(turned.bulges, [-2, 0, 0, 0, 0]);
  const area = (o) => polygonArea(mixedPoints(o.pts, o.runs, o.bulges));
  assert.ok(Math.abs(area(loop) + area(turned)) < 1e-9);
  // A curve that ended on the first point now starts there.
  assert.deepEqual(reversedLoop({ pts: loop.pts, runs: [[2, 5]] }).runs, [[0, 3]]);
});

test('a curve brought to a new end keeps its start and stays smooth', () => {
  const pts = Array.from({ length: 13 }, (_, i) => [i * 5, 0]);
  const moved = endAt(pts, [60, 6]);
  assert.deepEqual(moved[0], [0, 0]);
  assert.deepEqual(moved.at(-1), [60, 6]);
  assert.deepEqual(moved[8], pts[8]);
  for (let i = 9; i < 13; i++) assert.ok(moved[i][1] > moved[i - 1][1]);
});

test('shapes drawn beside the Revolve axis become outlines', () => {
  // From the axis a rectangle is half an outline; clear of it, a ring that ends where it began.
  assert.deepEqual(spunOutline({ kind: 'rect', cx: 10, cy: 15, w: 20, h: 30 }), { pts: [[0, 0], [20, 0], [20, 30], [0, 30]], closed: false, smooth: false, bulges: [] });
  const tube = spunOutline({ kind: 'rect', cx: 25, cy: 15, w: 10, h: 30 });
  assert.equal(tube.closed, true);
  assert.deepEqual(tube.pts[0], tube.pts.at(-1));
  // A circle on the axis is a half circle; its outline has the area of half the disc.
  const ball = spunOutline({ kind: 'circle', cx: 0, cy: 20, r: 20 });
  assert.equal(ball.closed, false);
  assert.ok(Math.abs(polygonArea(mixedPoints(ball.pts, [], ball.bulges, false)) - Math.PI * 200) < 2);
  assert.ok(mixedPoints(ball.pts, [], ball.bulges, false).every((p) => p[0] >= 0));
  const ring = spunOutline({ kind: 'circle', cx: 30, cy: 10, r: 10 });
  assert.ok(Math.abs(Math.abs(polygonArea(mixedPoints(ring.pts, [], ring.bulges, false))) - Math.PI * 100) < 2);
  assert.equal(ring.bulges.length, ring.pts.length);
  const egg = spunOutline({ kind: 'circle', cx: 0, cy: 30, r: 20, ry: 30 });
  assert.deepEqual([egg.pts[0], egg.pts.at(-1)], [[0, 0], [0, 60]]);
  assert.ok(egg.smooth && !egg.closed && egg.pts.every((p) => p[0] >= 0));
  assert.equal(spunOutline({ kind: 'circle', cx: 40, cy: 30, r: 20, ry: 30 }).pts.length, 32);
});

test('round shapes stay on their side of the axis and above the bed', () => {
  assert.deepEqual(axisShape({ kind: 'circle', cx: 10, cy: 5, r: 25 }), { kind: 'circle', cx: 10, cy: 10, r: 10 });
  assert.deepEqual(axisShape({ kind: 'circle', cx: 0, cy: 5, r: 25 }), { kind: 'circle', cx: 0, cy: 25, r: 25 });
  assert.deepEqual(axisShape({ kind: 'circle', cx: 10, cy: 5, r: 25, ry: 8 }), { kind: 'circle', cx: 10, cy: 8, r: 10, ry: 8 });
});
