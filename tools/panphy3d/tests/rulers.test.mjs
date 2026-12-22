// Measurements saved with a model and with the autosave's undo steps (js/rulers.js).
//   node --test tools/panphy3d/tests/rulers.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanRulers, rulerInUse, savedRulers, stepRulers, stepRulersInUse } from '../js/rulers.js';

const end = (bodyId, p, more = {}) => ({ p, kind: 'corner', bodyId, on: bodyId, ...more });
const bed = (p) => ({ p, n: [0, 0, 1], kind: 'bed' });
const index = (count) => (i) => Number.isInteger(i) && i >= 0 && i < count;
const through = (value) => JSON.parse(JSON.stringify(value));

test('measurements come back on the same objects of the file', () => {
  const rulers = [
    { id: 1, a: end(7, [1, 2, 3]), b: end(9, [4, 5, 6], { stale: true }), hidden: true },
    { id: 2, kind: 'angle', a: end(7, [0, 0, 0]), v: bed([1, 0, 0]), b: end(9, [2, 0, 0], { on: 11 }) },
    { id: 3, a: end(7, [5, 0, 0]), b: end(7, [-5, 0, 0], { kind: 'size', free: true }), size: { kind: 'radius', value: 10, span: 10 } },
    { id: 4, a: end(7, [0, 0, 0]), b: end(99, [1, 1, 1]) } // on an object that is gone
  ];
  const data = through(savedRulers(rulers, [{ id: 9 }, { id: 7 }, { id: 11 }]));
  assert.equal(data.length, 3);
  const bodies = [{ id: 20, key: 50 }, { id: 21, key: 51 }, { id: 22, key: 52 }];
  const [length, angle, size] = cleanRulers(data, index(3)).map((r, i) => rulerInUse(r, bodies, i));
  assert.deepEqual([length.a.bodyId, length.a.p, length.hidden], [21, [1, 2, 3], true]);
  assert.deepEqual(length.a.spots.get(51).p, [1, 2, 3]);
  // One out of date stays so, rather than taking a point off its object for one on it.
  assert.ok(!length.b.spots.size && length.b.misses.has(50));
  assert.deepEqual([angle.kind, angle.v.kind, angle.v.bodyId, angle.b.bodyId], ['angle', 'bed', undefined, 22]);
  assert.deepEqual([size.size, size.b.free], [{ kind: 'radius', value: 10, span: 10 }, true]);
});

test('what is no measurement is left out of a file', () => {
  const good = { a: { p: [0, 0, 0], kind: 'corner', body: 0 }, b: { p: [1, 0, 0], kind: 'bed' } };
  const bad = [null, 5, {}, { a: good.a }, { ...good, a: { p: [0, NaN, 0] } }, { ...good, a: { ...good.a, body: 3 } }, { ...good, kind: 'angle' }];
  assert.equal(cleanRulers([good, ...bad], index(1)).length, 1);
  assert.deepEqual(cleanRulers(undefined, index(1)), []);
  assert.deepEqual(cleanRulers('x', index(1)), []);
  const [odd] = cleanRulers([{ ...good, size: { kind: 'odd', value: 1, span: 1 }, extra: 1, a: { ...good.a, kind: '<b>' } }], index(1));
  assert.ok(!('size' in odd) && !('extra' in odd) && odd.a.kind === 'face');
});

test('the undo steps keep where each end was on the shapes of each step', () => {
  // Object 1 was moved (shape 10 to 11) and then cut, its piece being object 2; object 3 is gone.
  const steps = [
    { bodies: [{ id: 1, key: 10 }, { id: 3, key: 30 }] }, { bodies: [{ id: 1, key: 11 }, { id: 3, key: 30 }] },
    { bodies: [{ id: 1, key: 12 }, { id: 2, key: 13 }] }
  ];
  const at = { 10: [0, 0, 0], 11: [5, 0, 0], 13: [5, 0, 0], 30: [9, 9, 9] };
  const spotOn = (_, key) => (at[key] ? { p: at[key] } : null);
  const rulers = [
    { id: 1, a: end(1, [5, 0, 0], { on: 2 }), b: bed([0, 0, 0]) },
    { id: 2, a: end(3, [9, 9, 9]), b: bed([0, 0, 0]) }, // comes back with its object on Undo
    { id: 3, a: end(77, [0, 0, 0]), b: bed([0, 0, 0]) } // on an object no step has
  ];
  const record = through(stepRulers(rulers, steps, new Map([[1, [2]]]), spotOn));
  let id = 100;
  const now = stepRulersInUse(record, { idFor: (old) => old + 1000, keyFor: (key) => key + 500, newId: () => id++ });
  assert.equal(now.rulers.length, 2);
  const [one, two] = now.rulers;
  assert.deepEqual([one.a.bodyId, one.a.on], [1001, 1002]);
  assert.deepEqual([...one.a.spots].map(([key, { p }]) => [key, p]), [[510, [0, 0, 0]], [511, [5, 0, 0]], [513, [5, 0, 0]]]);
  assert.deepEqual([...one.a.misses], [512]);
  assert.equal(two.a.bodyId, 1003);
  assert.deepEqual(now.pieces, [[1001, [1002]]]);
  assert.equal(stepRulersInUse(undefined, {}), null); // an older save
});
