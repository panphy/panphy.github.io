// Print beds: which printer a bed belongs to, its height limit, and beds read from files.
//   node --test tools/panphy3d/tests/beds.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { BEDS, BED_MAX, BED_MIN, cleanBed, heightOf, printerOf } from '../js/beds.js';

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
