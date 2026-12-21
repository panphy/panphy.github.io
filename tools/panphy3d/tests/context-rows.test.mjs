// What the menu of a right-click shows (js/context-rows.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import { contextRows } from '../js/context-rows.js';

test('the menu of objects has their colors, a Twist where there is one, and Delete last', () => {
  assert.deepEqual(contextRows({ kind: 'bodies', twist: true, group: null }), { colors: true, values: ['Twist'], actions: ['Duplicate', 'Copy', 'Hide', 'Lock', 'Delete'] });
  assert.deepEqual(contextRows({ kind: 'bodies', twist: false, group: 'group' }), { colors: true, values: [], actions: ['Duplicate', 'Copy', 'Group', 'Hide', 'Lock', 'Delete'] });
  assert.deepEqual(contextRows({ kind: 'bodies', lowPoly: true, detail: true }), { colors: true, values: ['Detail'], actions: ['Duplicate', 'Copy', 'Low poly', 'Hide', 'Lock', 'Delete'] });
  assert.ok(contextRows({ kind: 'bodies', twist: false, group: 'ungroup' }).actions.includes('Ungroup'));
});

test('a locked object can only be unlocked, and the empty bed pastes and shows what is hidden', () => {
  assert.deepEqual(contextRows({ kind: 'locked' }).actions, ['Unlock']);
  assert.deepEqual(contextRows({ kind: 'empty', hidden: false }).actions, ['Paste']);
  assert.deepEqual(contextRows({ kind: 'empty', hidden: true }).actions, ['Paste', 'Show hidden']);
  assert.deepEqual(contextRows({ kind: 'other' }), { colors: false, values: [], actions: [] });
});

test('a face has its color, Twist where it can be pulled with one, and the tools for a face', () => {
  assert.deepEqual(contextRows({ kind: 'face', planar: true, twist: true }), { colors: true, values: ['Twist'], actions: ['Dome', 'Offset', 'Shell'] });
  assert.deepEqual(contextRows({ kind: 'face', planar: true, twist: false }).values, []);
  assert.deepEqual(contextRows({ kind: 'face', planar: false, twist: true }), { colors: true, values: [], actions: ['Shell'] });
  // A curved face can be made low poly by itself, and a facet of one has its Detail.
  assert.deepEqual(contextRows({ kind: 'face', planar: false, lowPoly: true }).actions, ['Shell', 'Low poly']);
  assert.deepEqual(contextRows({ kind: 'face', planar: true, twist: true, lowPoly: true, detail: true }), { colors: true, values: ['Twist', 'Detail'], actions: ['Dome', 'Offset', 'Shell', 'Low poly'] });
  // A Part's face has no Dome, Offset or Shell.
  assert.deepEqual(contextRows({ kind: 'face', planar: true, twist: true, part: true }).actions, []);
  assert.deepEqual(contextRows({ kind: 'face', planar: false, part: true }).actions, []);
});

test('edges are rounded or chamfered to a size, and a drawing has its wall and how it rises', () => {
  assert.deepEqual(contextRows({ kind: 'edges' }), { colors: false, values: ['Size'], actions: ['Round', 'Chamfer'] });
  // A Part's edges are not rounded.
  assert.deepEqual(contextRows({ kind: 'edges', part: true }), { colors: false, values: [], actions: [] });
  assert.deepEqual(contextRows({ kind: 'sketch', wall: true, shape: true, live: false }), { colors: false, values: ['Wall', 'Taper', 'Twist'], actions: ['Duplicate', 'Copy', 'Delete'] });
  assert.deepEqual(contextRows({ kind: 'sketch', wall: true, shape: true, live: true }).values, ['Taper', 'Twist']);
  assert.deepEqual(contextRows({ kind: 'sketch', wall: false, shape: false, live: false }).values, []);
  assert.deepEqual(contextRows({ kind: 'sketches' }).actions, ['Duplicate', 'Copy', 'Delete']);
});

test('a measurement can be hidden or deleted, and a length typed where an end can move', () => {
  assert.deepEqual(contextRows({ kind: 'ruler' }), { colors: false, values: [], actions: ['Hide measurement', 'Delete measurement'] });
  assert.deepEqual(contextRows({ kind: 'ruler', length: true }).values, ['Length']);
});

test('a note can be put on whatever one object or drawing the press was on', () => {
  const actions = (what) => contextRows({ ...what, note: true }).actions;
  assert.deepEqual(actions({ kind: 'bodies' }), ['Duplicate', 'Copy', 'Note', 'Hide', 'Lock', 'Delete']);
  assert.deepEqual(actions({ kind: 'locked' }), ['Unlock', 'Note']);
  assert.deepEqual(actions({ kind: 'face', planar: false }), ['Shell', 'Note']);
  assert.deepEqual(actions({ kind: 'edges' }), ['Round', 'Chamfer', 'Note']);
  assert.deepEqual(actions({ kind: 'edges', part: true }), ['Note']);
  assert.deepEqual(actions({ kind: 'sketch' }), ['Duplicate', 'Copy', 'Note', 'Delete']);
  assert.deepEqual(actions({ kind: 'empty' }), ['Paste']);
});
