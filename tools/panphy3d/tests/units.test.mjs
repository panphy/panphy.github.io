// Lengths shown and typed in millimeters or inches: no packages needed.
//   node --test tools/panphy3d/tests/units.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { typedNumber, withinShown } from '../js/geom.js';
import * as U from '../js/units.js';

test('in millimeters a length is shown as it is', () => {
  U.setInch(false);
  assert.equal(U.unitName(), 'mm');
  assert.equal(U.len(12.345), '12.35');
  assert.equal(U.len(20), '20');
  assert.equal(U.len(-0.001), '0');
  assert.equal(U.length(12.5, 1), '12.5 mm');
  assert.equal(U.shown(25.4), 25.4);
  assert.equal(U.typed(3), 3);
  assert.equal(U.volume(8000), '8 cm³');
});

test('in inches a length is shown and typed in inches, to one more place', () => {
  U.setInch(true);
  try {
    assert.equal(U.unitName(), 'in');
    assert.equal(U.len(25.4), '1');
    assert.equal(U.len(20), '0.787');
    assert.equal(U.length(12.7, 1), '0.5 in');
    assert.equal(U.length(1, 1), '0.04 in');
    assert.equal(U.typed(0.5), 12.7);
    assert.ok(Math.abs(U.shown(U.typed(0.375)) - 0.375) < 1e-12);
    // Sixteenths typed in inches come back rounded alike, whatever was lost on the way to millimeters.
    assert.deepEqual([0.0625, 0.1875, 0.3125, 0.4375].map((value) => U.len(U.typed(value))), ['0.063', '0.188', '0.313', '0.438']);
    assert.equal(U.volume(25.4 ** 3 * 2), '2 in³');
  } finally {
    U.setInch(false);
  }
});

test('snap steps are round numbers in each unit, and keep their place when the unit changes', () => {
  assert.deepEqual(U.snaps(), [0, 0.1, 0.5, 1, 5]);
  assert.equal(U.snapNow(1), 1);
  assert.equal(U.snapNow(0.25 * 25.4), 5);
  assert.equal(U.isSnap(1.27), true);
  assert.equal(U.isSnap(2), false);
  assert.equal(U.snapNow(2), 1);
  U.setInch(true);
  try {
    assert.deepEqual(U.snaps().map((step) => Math.round((step / 25.4) * 1e6) / 1e6), [0, 0.005, 0.025, 0.05, 0.25]);
    assert.equal(U.snapNow(0), 0);
    assert.equal(U.snapNow(1), 1.27);
    assert.equal(U.snapNow(0.1), 0.127);
    assert.equal(U.snapNow(1.27), 1.27);
  } finally {
    U.setInch(false);
  }
});

test('a number is taken as typed, and what is not one number is refused', () => {
  for (const [text, want] of [['12.5', 12.5], [' 12,5 ', 12.5], ['-3', -3], ['\u22123', -3], ['+.5', 0.5], ['7.', 7], ['20 mm', 20], ['0.5in', 0.5], ['45°', 45], ['1e9', 1e9], ['2.5E-1', 0.25]]) assert.equal(typedNumber(text), want, text);
  for (const text of ['', '3/8', '1 2', '1.2.3', 'ten', '5 cm', '-']) assert.ok(Number.isNaN(typedNumber(text)), text);
  // A comma between groups of three marks off thousands for a reader who writes a decimal point;
  // any other comma, and every comma for a reader who writes a decimal comma, is the decimal one.
  for (const [text, want] of [['1,000', 1000], ['1,234.5', 1234.5], ['2,125,000', 2125000], ['1,000 mm', 1000], ['-1,500', -1500], ['0,125', 0.125], ['12,5', 12.5], ['1,00', 1], ['1,0000', 1]]) assert.equal(typedNumber(text, false), want, text);
  for (const [text, want] of [['1,000', 1], ['2,125', 2.125], ['12,5', 12.5]]) assert.equal(typedNumber(text, true), want, text);
  assert.ok(Number.isNaN(typedNumber('1,234,5', false)));
});

test('the end of a range may be typed as it is shown', () => {
  // A wall of at most 1.6 mm is shown as 0.063 in, which is 1.6002 mm.
  assert.equal(withinShown(0.063, 0.01575, 0.06299, 1e-3), 0.06299);
  assert.equal(withinShown(0.0157, 0.01575, 0.06299, 1e-3), 0.01575);
  assert.equal(withinShown(0.05, 0.01575, 0.06299, 1e-3), 0.05);
  assert.equal(withinShown(0.064, 0.01575, 0.06299, 1e-3), 0.064);
  assert.ok(Number.isNaN(withinShown(NaN, 0, 1, 1e-3)));
});
