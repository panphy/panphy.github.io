// Tracing the outlines of a picture, from its pixels: no packages needed.
//   node --test tools/panphy3d/tests/trace.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { bordersOf, eased, fairThreshold, maskOf, outlined, simplified, traced } from '../js/trace.js';

// A picture of ink (black, or the given gray) on white paper, where ink(x, y) says so.
function picture(width, height, ink, gray = 0) {
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (ink(x, y)) data.set([gray, gray, gray, 255], (y * width + x) * 4);
  return { width, height, data };
}
const areaOf = (pts) => pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// The points an outline passes through: its start, then the end of each side.
const corners = (outline) => outline.map((side) => side.slice(-2));
const block = (x0, y0, x1, y1) => (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;

test('pixels darker than the threshold are inside, or lighter with light on; clear ones are paper', () => {
  const image = picture(3, 1, (x) => x < 2, 100);
  image.data.set([0, 0, 0, 0], 4); // the middle pixel: black, but see-through
  assert.deepEqual([...maskOf(image, 128)], [1, 0, 0]);
  assert.deepEqual([...maskOf(image, 90)], [0, 0, 0]);
  assert.deepEqual([...maskOf(image, 128, true)], [0, 1, 1]);
});

test('the fair threshold lies between a picture\'s dark and its light', () => {
  const level = fairThreshold(picture(20, 20, block(0, 0, 8, 20), 60));
  assert.ok(level > 60 && level <= 255, String(level));
  assert.deepEqual([...maskOf(picture(2, 1, (x) => x === 0, 60), level)], [1, 0]);
  assert.equal(fairThreshold(picture(4, 4, () => false)), 128);
});

test('borders follow the pixels, a hole apart from its outline, and corners that only touch stay apart', () => {
  const image = picture(20, 12, (x, y) => (block(2, 3, 12, 9)(x, y) && !block(5, 5, 7, 7)(x, y)) || (x === 15 && y === 2) || (x === 16 && y === 3));
  const loops = bordersOf(maskOf(image, 128), 20, 12);
  // With y down and the inside on the right, an outline has a positive area and a hole a negative one.
  assert.deepEqual(loops.map(areaOf).sort((a, b) => a - b), [-4, 1, 1, 60]);
  assert.deepEqual(loops.find((loop) => areaOf(loop) === 60), [[2, 3], [12, 3], [12, 9], [2, 9]]);
  assert.ok(loops.every((loop) => loop.length === 4));
});

test('a corner between two long runs stays, and a step gives the middles of the runs beside it', () => {
  // Right 5, down 1, right 1, down 5, and back round: the step in the top right is no corner.
  const stepped = [[0, 0], [5, 0], [5, 1], [6, 1], [6, 6], [0, 6]];
  assert.deepEqual(eased(stepped), [[0, 0], [2.5, 0], [5, 0.5], [5.5, 1], [6, 3.5], [6, 6], [0, 6]]);
  assert.deepEqual(eased([[0, 0], [10, 0], [10, 8], [0, 8]]), [[0, 0], [10, 0], [10, 8], [0, 8]]);
  // A straightened loop loses the points that lie along its sides.
  assert.deepEqual(simplified([[0, 0], [5, 0], [10, 0], [10, 0.2], [10, 8], [5, 8.3], [0, 8], [0, 4]]), [[0, 0], [10, 0], [10, 8], [0, 8]]);
});

test('an outline has straight sides between corners and curves through its other points', () => {
  assert.deepEqual(outlined([[0, 0], [10, 0], [10, 8], [0, 8]]), [[0, 0], [10, 0], [10, 8], [0, 8]]);
  const round = outlined(Array.from({ length: 16 }, (_, i) => [10 * Math.cos((i * Math.PI) / 8), 10 * Math.sin((i * Math.PI) / 8)]));
  assert.equal(round.length, 17);
  assert.ok(round.slice(1).every((side) => side.length === 6));
  assert.deepEqual(round[16].slice(-2).map((v) => Math.round(v * 1e6) / 1e6), [10, 0]);
});

test('a rectangle with a hole is traced exactly: its outline counterclockwise, the hole clockwise, y up', () => {
  const shape = traced(picture(40, 30, (x, y) => block(5, 5, 25, 20)(x, y) && !block(10, 9, 14, 13)(x, y)), 128);
  assert.deepEqual(shape, { parts: [{ outer: [[-10, -7.5], [10, -7.5], [10, 7.5], [-10, 7.5]], holes: [[[-1, 3.5], [-1, -0.5], [-5, -0.5], [-5, 3.5]]] }], w: 20, h: 15 });
  assert.ok(areaOf(shape.parts[0].outer) > 0 && areaOf(shape.parts[0].holes[0]) < 0);
  // The light parts of the same picture: the paper round it, with the block as a hole, and the hole filled.
  const paper = traced(picture(40, 30, (x, y) => block(5, 5, 25, 20)(x, y) && !block(10, 9, 14, 13)(x, y)), 128, true);
  assert.deepEqual(paper.parts.map((part) => [Math.abs(areaOf(corners(part.outer))), part.holes.length]), [[1200, 1], [16, 0]]);
});

test('a slanted side is traced as one straight side, not as its steps', () => {
  // A tall triangle: its sloping sides step one pixel across for about every four down.
  const inside = (x, y) => y >= 20 && y < 340 && Math.abs(x + 0.5 - 100) * 4 <= y + 0.5 - 20;
  const [{ outer }] = traced(picture(200, 360, inside), 128).parts;
  assert.equal(outer.length, 3);
  assert.ok(outer.every((side) => side.length === 2));
});

test('a disc is traced as a smooth outline of about its own size', () => {
  const shape = traced(picture(200, 200, (x, y) => Math.hypot(x - 99.5, y - 99.5) < 70), 128);
  assert.equal(shape.parts.length, 1);
  const [{ outer, holes }] = shape.parts;
  assert.equal(holes.length, 0);
  assert.ok(Math.abs(shape.w - 140) <= 1 && Math.abs(shape.h - 140) <= 1);
  // Far fewer sides than pixels on its edge, most of them curves, and every point near the circle.
  assert.ok(outer.length < 60 && outer.filter((side) => side.length === 6).length > outer.length / 2, `${outer.length} sides`);
  for (const [x, y] of corners(outer)) assert.ok(Math.abs(Math.hypot(x, y) - 70) < 1.2, `${x}, ${y}`);
  assert.ok(Math.abs(areaOf(corners(outer)) - Math.PI * 4900) < 0.03 * Math.PI * 4900);
});

test('specks are left out, and a picture with nothing to trace, or far too much, is refused', () => {
  const dotted = traced(picture(60, 40, (x, y) => block(10, 10, 40, 30)(x, y) || (x === 50 && y === 5) || block(52, 20, 54, 22)(x, y)), 128);
  assert.equal(dotted.parts.length, 1);
  assert.throws(() => traced(picture(20, 20, () => false), 128), /NO_SHAPES/);
  assert.throws(() => traced(picture(20, 20, () => true, 200), 128), /NO_SHAPES/);
  // A grid of 3 × 3 squares: more outlines than a drawing may have.
  assert.throws(() => traced(picture(360, 360, (x, y) => x % 6 < 3 && y % 6 < 3), 128), /TOO_MANY/);
});
