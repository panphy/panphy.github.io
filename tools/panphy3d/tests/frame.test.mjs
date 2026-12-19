// The surface of a frame of round bars (js/frame.js), without the kernel.
import assert from 'node:assert/strict';
import test from 'node:test';
import { apart, barFrame, rim, sidePoint, widest } from '../js/frame.js';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dist = (a, b) => Math.hypot(...sub(a, b));
const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
const TAU = 2 * Math.PI;

// The edges of a box.
const boxBars = (w, d, h) => {
  const at = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? w : 0, i & 2 ? d : 0, i & 4 ? h : 0]);
  return at.flatMap((a, i) => [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => ({ a, b: at[i | bit] })));
};
// How near a point is to the nearest bar's line.
const toBars = (p, bars) => Math.min(...bars.map(({ a, b }) => apart(a, b, p, p.map((v) => v + 1e-9))));

test('how near two straight pieces come', () => {
  near(apart([0, 0, 0], [10, 0, 0], [5, 3, -5], [5, 3, 5]), 3);
  near(apart([0, 0, 0], [1, 0, 0], [4, 4, 0], [4, 9, 0]), 5);
  near(apart([0, 0, 0], [10, 0, 0], [2, 1, 0], [8, 1, 0]), 1);
});

test('a bar with none beside it begins on the ball, and one square to another half on it', () => {
  assert.deepEqual(rim([0, 0, 1], [1, 0, 0], [[0, 0, -1]]).map(({ other }) => other), [-1]);
  const arcs = rim([0, 0, 1], [1, 0, 0], [[1, 0, 0]]);
  assert.equal(arcs.length, 2);
  for (const { from, to } of arcs) near(to - from, Math.PI);
  near(arcs.reduce((sum, { from, to }) => sum + to - from, 0), TAU);
  near(arcs.find(({ other }) => other === 0).k, 1); // square bars cross at 45 degrees
});

test("every point of a frame's surface is a radius from the nearest bar, and its arcs go round", () => {
  const bars = boxBars(20, 14, 9);
  const { sides, balls } = barFrame(bars, 1.5);
  assert.equal(sides.length, 24);
  assert.equal(balls.length, 8);
  for (const side of sides) {
    for (const [arcs, way, start] of [[side.low, 1, 0], [side.high, -1, side.length]]) {
      near(arcs[0].from, side.from);
      near(arcs[arcs.length - 1].to, side.from + Math.PI);
      arcs.forEach(({ from, to, k, at }, i) => {
        if (i) near(from, arcs[i - 1].to);
        for (const angle of [from, (from + to) / 2, to]) near(toBars(sidePoint(side, 1.5, angle, start + way * k * 1.5 * Math.cos(angle - at)), bars), 1.5, 1e-6);
      });
    }
  }
  // At a corner of a box, an eighth of the ball shows, between three quarter circles.
  for (const { arcs } of balls) near(arcs.reduce((sum, { arc }) => sum + arc.to - arc.from, 0), 3 * (TAU / 4));
});

test('two sides that meet have the same arcs where they do', () => {
  const top = [0, 0, 20];
  const base = [0, 1, 2, 3, 4].map((i) => [12 * Math.cos((TAU * i) / 5), 12 * Math.sin((TAU * i) / 5), 0]);
  const { sides } = barFrame(base.flatMap((a, i) => [{ a, b: base[(i + 1) % 5] }, { a, b: top }]), 0.8);
  const seen = new Map();
  for (const side of sides) {
    for (const [arcs, way, start] of [[side.low, 1, 0], [side.high, -1, side.length]]) {
      for (const { from, to, k, at, other } of arcs) {
        if (other < 0) continue;
        const ends = [from, to].map((angle) => sidePoint(side, 0.8, angle, start + way * k * 0.8 * Math.cos(angle - at)).map((v) => Math.round(v * 1e6) + 0).join());
        const name = ends.sort().join(' ');
        seen.set(name, (seen.get(name) || 0) + 1);
      }
    }
  }
  assert.ok(seen.size > 10 && [...seen.values()].every((count) => count === 2));
});

test('two bars in one line leave nothing of the ball to show', () => {
  const o = [0, 0, 0];
  const ends = [[0, 10, 0], [0, -10, 0], [10, 0, 1], [-10, 0, 2]];
  // Closed off so that every end meets three.
  const bars = [...ends.map((b) => ({ a: o, b })), ...ends.flatMap((a, i) => ends.slice(i + 1).map((b) => ({ a, b }))).filter(({ a, b }) => dist(a, b) < 16)];
  const frame = barFrame(bars, 0.5);
  assert.ok(frame);
  assert.ok(!frame.balls.some((ball) => dist(ball.o, o) < 1e-9));
});

test('bars it does not describe are left to be merged', () => {
  const bars = boxBars(20, 20, 20);
  assert.equal(barFrame(bars.slice(1), 1), null); // an end that meets only one other
  assert.equal(barFrame(bars, 10.5), null); // bars across a face that touch
  assert.equal(barFrame(boxBars(20, 20, 3), 1.6), null);
  assert.ok(barFrame(boxBars(20, 20, 3), 1.4));
  // Square corners cut each end of a bar back by its radius, and bars across a face are its side apart.
  near(widest(boxBars(20, 20, 3)), 3 * 0.999, 1e-6);
  assert.equal(widest(bars.slice(1)), null);
});
