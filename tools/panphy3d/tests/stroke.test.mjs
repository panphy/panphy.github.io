import assert from 'node:assert/strict';
import test from 'node:test';
import { sidePoints, strokeShape } from '../js/geom.js';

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
