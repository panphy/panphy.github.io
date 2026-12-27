// What the number pad makes of its keys (js/numpad.js), with just enough of a page to stand on.
import assert from 'node:assert/strict';
import test from 'node:test';

class Element {
  constructor() {
    Object.assign(this, { dataset: {}, style: {}, children: [], classList: { toggle() {}, remove() {}, add() {} } });
  }
  append(...list) { this.children.push(...list); }
  addEventListener() {}
  setAttribute() {}
  contains() { return false; }
  matches() { return false; }
  focus() {}
}
globalThis.HTMLElement = Element;
globalThis.HTMLButtonElement = class extends Element {};
globalThis.document = { createElement: () => new Element(), activeElement: null, body: null };
const { createNumpad } = await import('../js/numpad.js');

// The value applied after these keys are typed over `value`, or undefined where the pad refuses it.
function typed(value, keys, { min = -2000, max = 2000 } = {}) {
  const pad = createNumpad(new Element(), () => {});
  let applied;
  pad.open({ name: 'Distance', value, min, max, apply: (number) => { applied = number; } });
  for (const key of keys) pad.keydown({ key, target: null });
  pad.keydown({ key: 'Enter', target: null });
  return applied;
}

test('the first digit replaces the value shown, with a minus typed before it too', () => {
  assert.equal(typed(9, '12.5'), 12.5);
  assert.equal(typed(9, '-60'), -60);
  assert.equal(typed(0.95, '-.5'), -0.5);
  assert.equal(typed(-7, '-30'), -30);
  assert.equal(typed(-7, '30'), 30);
  assert.equal(typed(0, '-4'), -4);
});

test('a minus alone changes the sign of the value, exact as it was', () => {
  assert.equal(typed(28.28427, ''), 28.28427);
  assert.equal(typed(28.28427, '-'), -28.28427);
  assert.equal(typed(9, '--'), 9);
  assert.equal(typed(9, '60-'), -60);
});

test('a value that cannot be negative takes no minus, and one out of range is refused', () => {
  assert.equal(typed(9, '-60', { min: 0 }), 60);
  assert.equal(typed(9, '60', { max: 50 }), undefined);
  assert.equal(typed(9, ['Backspace']), undefined);
});

test('Ctrl+A selects the value typed, which the next digit replaces', () => {
  const pad = createNumpad(new Element(), () => {});
  const run = (value, ...keys) => {
    let applied;
    pad.open({ name: 'Distance', value, min: -2000, max: 2000, apply: (number) => { applied = number; } });
    for (const key of keys) pad.keydown(key === 'all' ? { key: 'a', metaKey: true, target: null } : { key, target: null });
    pad.keydown({ key: 'Enter', target: null });
    return applied;
  };
  assert.equal(run(9, '1', '2', 'all', '7'), 7);
  assert.equal(run(9, '1', '2', 'all'), 12);
  assert.equal(run(9, '1', '2', 'all', '-', '6'), -6);
  assert.equal(run(28.28427, 'all'), 28.28427);
});
