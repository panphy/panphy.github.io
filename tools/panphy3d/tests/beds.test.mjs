// Print beds: which printer a bed belongs to, its height limit, beds read from files, and print warnings.
//   node --test tools/panphy3d/tests/beds.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { BEDS, BED_MAX, BED_MIN, cleanBed, heightOf, printerOf, problemSummary, problemsOf } from '../js/beds.js';

test('each listed printer has its own bed size and a height limit', () => {
  BEDS.forEach(([w, d, h], i) => {
    assert.equal(printerOf({ w, d }), i);
    assert.equal(heightOf({ w, d }), h);
  });
});

test('a custom bed has no height limit, even at the size of a listed printer', () => {
  assert.equal(heightOf({ w: 200, d: 200 }), Infinity);
  assert.equal(printerOf({ w: 220, d: 220, custom: true }), -1);
  assert.equal(heightOf({ w: 220, d: 220, custom: true }), Infinity);
});

test('a bed saved and opened again is the same bed', () => {
  for (const bed of [{ w: 220, d: 220 }, { w: 220, d: 220, custom: true }, { w: 333, d: 120, custom: true }]) {
    assert.deepEqual(cleanBed(JSON.parse(JSON.stringify(bed))), bed);
  }
});

test('a bed from a file is kept to a size the app can draw', () => {
  assert.deepEqual(cleanBed({ w: 1e9, d: -5 }), { w: BED_MAX, d: BED_MIN });
  assert.deepEqual(cleanBed({ w: '300', d: null, custom: 'yes' }), { w: 180, d: 180 });
  assert.deepEqual(cleanBed(undefined), { w: 180, d: 180 });
});

const BED = { w: 180, d: 180 };
const kinds = (box, marks = {}) => problemsOf(box, BED, { held: true, overhangs: false, ...marks }).map((one) => one.kind);

test('an object that fits has no problems, and one with several has them all', () => {
  assert.deepEqual(kinds([-90, -90, 0, 90, 90, 180]), []);
  assert.deepEqual(kinds([80, 0, 0, 100, 20, 192], { overhangs: true }), ['off', 'tall', 'overhangs']);
  assert.deepEqual(kinds([80, 0, 5, 100, 20, 192], { held: false }), ['off', 'floating', 'tall']);
  assert.deepEqual(kinds([0, 0, -5, 20, 20, 15]), ['below']);
});

test('an object above or below the bed is not also said to need support', () => {
  assert.deepEqual(kinds([0, 0, 5, 20, 20, 25], { held: false, overhangs: true }), ['floating']);
  assert.deepEqual(kinds([0, 0, -5, 20, 20, 15], { overhangs: true }), ['below']);
});

test('the summary names each kind once, and counts the objects that share it', () => {
  const tall = { kind: 'tall', by: 12 };
  assert.deepEqual(problemSummary([]), []);
  assert.deepEqual(problemSummary([[{ kind: 'off' }, tall]]), ['Off the bed', 'Too tall by 12 mm']);
  assert.deepEqual(problemSummary([[tall], [{ kind: 'off' }, tall], [{ kind: 'floating', by: 5 }]]), ['Off the bed', 'Floating 5 mm up', '2 too tall']);
});
