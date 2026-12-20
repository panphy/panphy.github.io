// Which undo steps are kept with the autosave, and how they come back: no packages needed.
//   node --test tools/panphy3d/tests/history-store.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { STEPS_KEPT, extraKeys, namedTexts, restoredSteps, stepsToKeep } from '../js/history-store.js';

const doc = (...keys) => ({ bodies: keys.map((key, i) => ({ id: i + 1, key })), sketches: [] });

test('the document shown and the steps before it are kept, up to a number of steps', () => {
  const history = Array.from({ length: 30 }, (_, i) => doc(i));
  const kept = stepsToKeep(history, 29, () => 10);
  assert.deepEqual(kept, history.slice(29 - STEPS_KEPT));
  // What Redo would bring back is left out.
  assert.deepEqual(stepsToKeep(history, 5, () => 10), history.slice(0, 6));
  assert.deepEqual(stepsToKeep(history, 0, () => 10), [history[0]]);
  assert.deepEqual(stepsToKeep(history, 29, () => 10, { steps: 2 }), history.slice(27));
});

test('steps stop being kept where their shapes would be too much to save, or are not saved text yet', () => {
  // The shape shown costs nothing more, and a shape used by several steps is counted once.
  const history = [doc(1), doc(2), doc(2, 3), doc(3, 4), doc(4)];
  const size = (key) => ({ 1: 500, 2: 300, 3: 300, 4: 9999 })[key];
  assert.deepEqual(stepsToKeep(history, 4, size, { bytes: 700 }), history.slice(1));
  assert.deepEqual(stepsToKeep(history, 4, size, { bytes: 500 }), history.slice(3));
  assert.deepEqual(stepsToKeep(history, 4, size, { bytes: 2000 }), history);
  assert.deepEqual(stepsToKeep(history, 4, (key) => (key === 2 ? undefined : 1)), history.slice(3));
  assert.deepEqual(extraKeys(history.slice(1)), [2, 3]);
  assert.deepEqual(extraKeys([history[4]]), []);
});

// A step as it is saved, and stand-ins for what the app does to one.
const step = (bodies, sketches = []) => ({
  bodies: bodies.map(([, key, name]) => ({ name, brep: `#${key}` })), sketches: sketches.map(([, host, wide]) => ({ host, wide })),
  ids: { bodies: bodies.map(([id]) => id), sketches: sketches.map(([id]) => id) }, bed: { w: 180, d: 180 }, name: 'Tag'
});
function app() {
  let id = 100;
  let key = 500;
  const made = { loads: [], shown: 0 };
  return {
    made,
    clean(data) { if (!Array.isArray(data.bodies)) throw new Error('BAD_FILE'); return { bodies: data.bodies, sketches: data.sketches, bed: data.bed, name: data.name }; },
    async load(texts) { made.loads.push(texts); return texts.map(() => ++key); },
    async shown(sketch) { made.shown++; return { ...sketch, shown: true }; },
    newId: () => ++id
  };
}

test('the steps before the document shown come back with its objects as the same objects', async () => {
  const record = {
    version: 1, shapes: { 7: 'box', 8: 'ball' },
    steps: [step([[1, 7, 'Box 1']]), step([[1, 7, 'Box 1'], [2, 8, 'Ball 1']], [[5, 0, 10]]), step([[1, 9, 'Box 1'], [3, 10, 'Post 1']], [[5, 0, 10]])]
  };
  // The document shown was loaded afresh: new ids and keys for the same objects, in the same order.
  const shownDoc = { name: 'Tag', bodies: [{ id: 41, key: 301 }, { id: 42, key: 302 }], sketches: [{ id: 43 }] };
  const tools = app();
  const docs = await restoredSteps(record, shownDoc, tools);
  assert.deepEqual(tools.made.loads, [['box', 'ball']]);
  assert.deepEqual(docs.map((one) => one.bodies), [
    [{ id: 41, name: 'Box 1', key: 501 }],
    [{ id: 41, name: 'Box 1', key: 501 }, { id: 101, name: 'Ball 1', key: 502 }]
  ]);
  // The drawing on the box is the drawing shown, on the same box; it is worked out once.
  assert.deepEqual(docs[1].sketches, [{ id: 43, wide: 10, host: 41, shown: true }]);
  assert.equal(tools.made.shown, 1);
  assert.deepEqual(docs[0].bed, { w: 180, d: 180 });
});

test('a record saved with more steps than are kept now gives its last ones', async () => {
  const keys = Array.from({ length: 21 }, (_, i) => i + 1);
  const record = { version: 1, shapes: Object.fromEntries(keys.map((key) => [key, `box ${key}`])), steps: keys.map((key) => step([[1, key, 'Box 1']])) };
  const tools = app();
  const docs = await restoredSteps(record, { name: 'Tag', bodies: [{ id: 41, key: 301 }], sketches: [] }, tools);
  assert.equal(docs.length, STEPS_KEPT);
  assert.deepEqual(tools.made.loads, [keys.slice(-STEPS_KEPT - 1, -1).map((key) => `box ${key}`)]);
});

test('a record that does not fit the document shown, or is not whole, is left alone', async () => {
  const good = { version: 1, shapes: { 7: 'box' }, steps: [step([[1, 7, 'Box 1']]), step([[1, 9, 'Box 1']])] };
  const shownDoc = { name: 'Tag', bodies: [{ id: 41, key: 301 }], sketches: [] };
  assert.equal((await restoredSteps(good, shownDoc, app())).length, 1);
  for (const bad of [null, { ...good, version: 2 }, { ...good, steps: good.steps.slice(1) }, { ...good, shapes: {} }, { ...good, steps: [{ ids: {} }, good.steps[1]] },
    { ...good, steps: [{ ...good.steps[0], ids: { bodies: [], sketches: [] } }, good.steps[1]] }]) {
    assert.equal(await restoredSteps(bad, shownDoc, app()), null);
  }
  assert.equal(await restoredSteps(good, { name: 'Tag', bodies: [], sketches: [] }, app()), null);
});

const low = (id, key, brep) => ({ id, key, prim: { kind: 'lowpoly', p: { brep, detail: 150 } } });

test('the smooth solids behind low-poly ones count toward what the steps may add, each once', () => {
  const steps = (...bodies) => bodies.map((list) => ({ bodies: list, sketches: [] }));
  const history = steps([low(1, 1, 'x'.repeat(500))], [low(1, 2, 'y'.repeat(400)), low(2, 3, 'y'.repeat(400))], [low(1, 4, 'z')]);
  assert.deepEqual(stepsToKeep(history, 2, () => 1, { bytes: 410 }), history.slice(1));
  assert.deepEqual(stepsToKeep(history, 2, () => 1, { bytes: 300 }), history.slice(2));
  assert.deepEqual(stepsToKeep(history, 2, () => 1, { bytes: 1000 }), history);
});

test('the text of a smooth solid is saved once, and comes back to every step that has it', async () => {
  const { texts, nameOf } = namedTexts([low(1, 4, 'ball'), low(2, 5, 'ball')]);
  assert.deepEqual([nameOf('ball'), nameOf('cone'), nameOf('cone')], ['#b0', '#s0', '#s0']);
  assert.deepEqual(texts, ['cone']);
  const named = (key, name) => ({ name: 'One', brep: `#${key}`, prim: { kind: 'lowpoly', p: { brep: name, detail: 150 } } });
  const at = (body) => ({ bodies: [body], sketches: [], ids: { bodies: [1], sketches: [] }, bed: {}, name: 'Tag' });
  const record = { version: 1, shapes: { 7: 'a', 8: 'b', 9: 'c' }, smooth: texts, steps: [at(named(7, '#s0')), at(named(8, '#b0')), at(named(9, '#s5')), at(named(10, '#b0'))] };
  const docs = await restoredSteps(record, { name: 'Tag', bodies: [low(41, 301, 'ball')], sketches: [] }, app());
  assert.deepEqual(docs.map((one) => one.bodies[0].prim && one.bodies[0].prim.p.brep), ['cone', 'ball', null]);
});
