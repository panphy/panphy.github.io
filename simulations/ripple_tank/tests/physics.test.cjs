const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../physics.js');
const S = require('../shapes.js');

const close = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not within ${tolerance} of ${expected}`);
const DEG = Math.PI / 180;

// Two sources worked out from the definition of a phase lead: source 2 reaches each crest
// `phase` degrees of a cycle before source 1. Returns the amplitude of the sum at (x, y).
function amplitudeAt(x, y, separation, lambda, phase) {
  const r1 = Math.hypot(x + separation / 2, y);
  const r2 = Math.hypot(x - separation / 2, y);
  const lag1 = 2 * Math.PI * r1 / lambda;
  const lag2 = 2 * Math.PI * r2 / lambda - phase * DEG;
  return Math.hypot(Math.cos(lag1) + Math.cos(lag2), Math.sin(lag1) + Math.sin(lag2));
}

test('waves meet in step on antinodal lines and cancel on nodal lines, whatever the phase lead', () => {
  for (const phase of [0, 45, 90, 180, 270, 360]) {
    for (const [separation, lambda] of [[6, 2], [12, 0.73], [3, 1.1]]) {
      for (const kind of ['antinodal', 'nodal']) {
        const orders = P.interferenceOrders(separation, lambda, phase, kind);
        assert.ok(orders.length > 0);
        for (const d of orders) {
          for (const [x, y] of P.hyperbola(separation, d)) {
            close(Math.hypot(x + separation / 2, y) - Math.hypot(x - separation / 2, y), d, 1e-6, 'path difference');
            close(amplitudeAt(x, y, separation, lambda, phase), kind === 'nodal' ? 0 : 2, 1e-4, `${kind}, ${phase}° lead`);
            assert.equal(P.pathDifference(x, y, separation, lambda, phase).kind, kind);
          }
        }
      }
    }
  }
});

test('a line is drawn all the way to the rim of the tank, however sharply it bends', () => {
  for (const d of [0, 0.5, 5, 11, 11.9, -11.99]) {
    const points = P.hyperbola(12, d, 7.6);
    assert.ok(points.length > 50);
    for (const [x, y] of [points[0], points.at(-1)]) close(Math.max(Math.abs(x), Math.abs(y)), 7.6, 1e-6, `end of the line for ${d} cm`);
  }
});

test('refraction follows Snell’s law on both sides of the critical angle', () => {
  const slower = P.refraction(4, 2.4, 35);
  close(Math.sin(slower.refracted * DEG) / Math.sin(35 * DEG), 2.4 / 4, 1e-12, 'sine ratio');
  assert.equal(slower.critical, null);
  close(P.refraction(2.4, 4, 30).critical, Math.asin(0.6) / DEG, 1e-9, 'critical angle');
  assert.equal(P.refraction(2.4, 4, 36.8).total, false);
  assert.equal(P.refraction(2.4, 4, 37).total, true);
});

test('barriers leave gaps of the right width in the right places', () => {
  const N = 256;
  const gaps = (name) => {
    const mask = S.buildMask(S.preset(name), N);
    const found = [];
    for (let j = 0, start = null; j <= N; j++) {
      const open = j < N && mask[(j * N + N / 2) * 4] === 0;
      if (open && start === null) start = j;
      if (!open && start !== null) { found.push([8 - (j * 16) / N, 8 - (start * 16) / N]); start = null; }
    }
    return found;
  };
  const same = (actual, expected) => {
    assert.equal(actual.length, expected.length);
    actual.flat().forEach((y, i) => close(y, expected.flat()[i], 0.07, 'edge of a gap'));
  };
  same(gaps('single-slit'), [[-1, 1]]);
  same(gaps('double-slit'), [[1.9, 3.1], [-3.1, -1.9]]);
  same(gaps('edge'), [[0, 8]]);
});
