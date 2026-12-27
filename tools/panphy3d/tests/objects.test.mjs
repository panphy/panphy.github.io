// Hiding, locking and grouping objects, as objects.js does them to a document: no packages needed.
//   node --test tools/panphy3d/tests/objects.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import * as O from '../js/objects.js';
import { PRIM_DEFAULTS } from '../js/kernel-sizes.js';

const doc = (...bodies) => ({ bodies, sketches: [] });
const b = (id, marks = {}) => ({ id, name: `Box ${id}`, ...marks });
const marksOf = (d) => d.bodies.map(({ id, name, ...marks }) => marks);

test('grouping gives the objects one number, and a group of one is no group', () => {
  const start = doc(b(1), b(2), b(3), b(4));
  assert.equal(O.grouped(start, [1]), start);
  const first = O.grouped(start, [1, 3]);
  assert.deepEqual(marksOf(first), [{ group: 1 }, {}, { group: 1 }, {}]);
  assert.deepEqual(O.matesOf(first, 3), [1, 3]);
  assert.deepEqual(O.matesOf(first, 2), [2]);
  // An object taken into a new group leaves its old one, which with one object left is no group.
  const second = O.grouped(first, [3, 4]);
  assert.deepEqual(marksOf(second), [{}, {}, { group: 2 }, { group: 2 }]);
  // Deleting all but one of a group leaves an object alone.
  assert.deepEqual(marksOf(O.tidied({ ...second, bodies: second.bodies.slice(0, 3) })), [{}, {}, {}]);
  assert.equal(O.tidied(second), second);
});

test('ungrouping takes the whole group apart, from any of its objects', () => {
  const start = O.grouped(O.grouped(doc(b(1), b(2), b(3), b(4), b(5)), [1, 2, 3]), [4, 5]);
  assert.deepEqual(marksOf(O.ungrouped(start, [2])), [{}, {}, {}, { group: 2 }, { group: 2 }]);
  assert.equal(O.ungrouped(start, []), start);
  assert.deepEqual(marksOf(O.alone(start, 1)), [{}, { group: 1 }, { group: 1 }, { group: 2 }, { group: 2 }]);
  assert.deepEqual(marksOf(O.alone(start, 4)), [{ group: 1 }, { group: 1 }, { group: 1 }, {}, {}]);
});

test('the Group button groups two or more, and ungroups a group or part of one', () => {
  const start = O.grouped(doc(b(1), b(2), b(3), b(4)), [1, 2, 3]);
  assert.equal(O.groupAction(start, []), null);
  assert.equal(O.groupAction(start, [4]), null);
  assert.equal(O.groupAction(start, [1]), 'ungroup');
  assert.equal(O.groupAction(start, [1, 2]), 'ungroup');
  assert.equal(O.groupAction(start, [1, 2, 3]), 'ungroup');
  assert.equal(O.groupAction(start, [1, 4]), 'group');
  assert.equal(O.groupAction(O.ungrouped(start, [1]), [1, 2]), 'group');
});

test('hiding or locking one object of a group does it to the group, and leaves no false marks', () => {
  const start = O.grouped(doc(b(1), b(2), b(3)), [1, 2]);
  const hidden = O.flagged(start, 2, 'hidden', true);
  assert.deepEqual(marksOf(hidden), [{ group: 1, hidden: true }, { group: 1, hidden: true }, {}]);
  assert.deepEqual(O.shownBodies(hidden).map((one) => one.id), [3]);
  assert.equal(O.shownBodies(start), start.bodies);
  assert.deepEqual(marksOf(O.flagged(hidden, 1, 'hidden', false)), marksOf(start));
  const locked = O.flagged(start, 3, 'locked', true);
  assert.deepEqual(marksOf(locked), [{ group: 1 }, { group: 1 }, { locked: true }]);
  assert.equal(O.isFree(locked.bodies[2]), false);
  assert.equal(O.isShown(locked.bodies[2]), true);
  assert.equal(O.flagged(locked, 3, 'locked', true), locked);
  // A file that has only part of a group hidden opens with the whole group hidden.
  assert.deepEqual(marksOf(O.tidied(doc(b(1, { group: 7, locked: true }), b(2, { group: 7 })))), [{ group: 7, locked: true }, { group: 7, locked: true }]);
});

test('a tap selects the group, then the object alone; Select several adds or takes out the group', () => {
  const start = O.grouped(doc(b(1), b(2), b(3), b(4)), [1, 2, 3]);
  assert.deepEqual(O.tapped(start, [], 2), [1, 2, 3]);
  assert.deepEqual(O.tapped(start, [4], 2), [1, 2, 3]);
  assert.deepEqual(O.tapped(start, [3, 1, 2], 2), [2]);
  assert.deepEqual(O.tapped(start, [2], 1), [1, 2, 3]);
  assert.deepEqual(O.tapped(start, [1, 2, 3], 4), [4]);
  assert.deepEqual(O.toggled(start, [4], 1), [4, 1, 2, 3]);
  assert.deepEqual(O.toggled(start, [4, 1, 2, 3], 2), [4]);
  // An object selected alone from the list, then Shift-tapped on the model: its group leaves.
  assert.deepEqual(O.toggled(start, [2, 4], 2), [4]);
  assert.deepEqual(O.tapped(O.flagged(start, 4, 'locked', true), [], 4), []);
});

test('a whole group is every object of one group and nothing else', () => {
  const start = O.grouped(doc(b(1), b(2), b(3), b(4)), [1, 2, 3]);
  assert.equal(O.wholeGroup(start, [1, 2, 3]), true);
  assert.equal(O.wholeGroup(start, [3, 1, 2]), true);
  assert.equal(O.wholeGroup(start, [1, 2]), false);
  assert.equal(O.wholeGroup(start, [1, 2, 3, 4]), false);
  assert.equal(O.wholeGroup(start, [4]), false);
  assert.equal(O.wholeGroup(doc(b(1), b(2)), [1, 2]), false);
});

test('copies of grouped objects are a new group; repeats of one object are not', () => {
  const start = O.grouped(O.grouped(doc(b(1), b(2), b(3), b(4), b(5)), [1, 2]), [3, 4]);
  const list = start.bodies;
  const made = O.copyGroups(start, list, list.map((one) => b(one.id + 10)));
  assert.deepEqual(marksOf({ bodies: made }), [{ group: 3 }, { group: 3 }, { group: 4 }, { group: 4 }, {}]);
  // One object of a group copied alone, or several times over, joins no group.
  assert.deepEqual(marksOf({ bodies: O.copyGroups(start, [list[0]], [b(11)]) }), [{}]);
  assert.deepEqual(marksOf({ bodies: O.copyGroups(start, [list[0], list[0]], [b(11), b(12)]) }), [{}, {}]);
  // Copies are shown and unlocked whatever they were copied from: they carry no marks of their own.
  const hidden = O.flagged(start, 1, 'hidden', true);
  assert.deepEqual(marksOf({ bodies: O.copyGroups(hidden, hidden.bodies.slice(0, 2), [b(11), b(12)]) }), [{ group: 3 }, { group: 3 }]);
});

test('the list shows a group where its first object is, with its objects together', () => {
  const start = O.grouped(doc(b(1), b(2), b(3), b(4)), [2, 4]);
  assert.deepEqual(O.listRows(start).map((row) => [row.group, row.bodies.map((one) => one.id)]), [[null, [1]], [1, [2, 4]], [null, [3]]]);
});

test('files keep the marks, and marks from a file are checked', () => {
  assert.deepEqual(O.savedMarks(b(1)), {});
  assert.deepEqual(O.savedMarks(b(1, { hidden: true, locked: true, group: 2 })), { hidden: true, locked: true, group: 2 });
  assert.deepEqual(O.cleanMarks({ hidden: 'yes', locked: 1, group: '2' }), {});
  assert.deepEqual(O.cleanMarks({ hidden: true, locked: true, group: 3 }), { hidden: true, locked: true, group: 3 });
  // A solid from an STL file is marked as a mesh, and stays one in a file.
  assert.deepEqual(O.savedMarks(b(1, { mesh: true })), { mesh: true });
  assert.deepEqual(O.cleanMarks({ mesh: true }), { mesh: true });
  assert.deepEqual(O.cleanMarks({ mesh: 1 }), {});
  assert.deepEqual(O.cleanMarks({ group: -1 }), {});
  assert.deepEqual(O.cleanMarks({ group: 1.5 }), {});
});

test('a group number is not used again once its group is gone', () => {
  const start = O.grouped(O.grouped(doc(b(1), b(2), b(3), b(4)), [1, 2]), [3, 4]);
  assert.equal(O.topGroup(start), 2);
  const less = O.ungrouped(start, [3]);
  assert.equal(O.topGroup(less), 1);
  assert.equal(O.topGroup(less, 2), 2);
  assert.deepEqual(marksOf(O.grouped(less, [3, 4], 2)), [{ group: 1 }, { group: 1 }, { group: 3 }, { group: 3 }]);
  const list = less.bodies.slice(0, 2);
  assert.deepEqual(marksOf({ bodies: O.copyGroups(less, list, [b(11), b(12)], 2) }), [{ group: 3 }, { group: 3 }]);
});

test('several objects are marked or colored at once, and one left as it was changes nothing', () => {
  const start = O.grouped(doc(b(1), b(2), b(3), b(4)), [1, 2]);
  assert.deepEqual(marksOf(O.flagged(start, [1, 4], 'locked', true)), [{ group: 1, locked: true }, { group: 1, locked: true }, {}, { locked: true }]);
  assert.equal(O.flagged(start, [9], 'locked', true), start);
  const red = O.colored(start, [2, 3], 'red');
  assert.deepEqual(red.bodies.map((one) => one.color === 'red'), [false, true, true, false]);
  assert.equal(O.colored(red, [2, 3], 'red'), red);
});

test('a note goes on an object or a drawing, and off again when it is blank', () => {
  const start = { ...doc(b(1), b(2)), sketches: [{ id: 7 }] };
  const one = O.noted(start, 1, '  Print in PETG\n');
  assert.equal(one.bodies[0].note, 'Print in PETG');
  assert.equal(one.sketches, start.sketches);
  const two = O.noted(one, 7, 'Pull up');
  assert.equal(two.sketches[0].note, 'Pull up');
  assert.equal(two.bodies, one.bodies);
  assert.equal(O.noted(two, 7, 'Pull up'), two);
  assert.equal(O.noted(two, 9, 'Nothing there'), two);
  assert.deepEqual(O.noted(two, 1, ' ').bodies[0], start.bodies[0]);
  // What several are made into has all their notes, each once.
  assert.deepEqual(O.joinedNotes([{ note: 'A' }, {}, undefined, { note: 'B' }, { note: 'A' }]), { note: 'A\nB' });
  assert.deepEqual(O.joinedNotes([{}, {}]), {});
  // In a file, and only words from one.
  assert.deepEqual(O.savedMarks(b(1, { note: 'A' })), { note: 'A' });
  assert.deepEqual(O.cleanMarks({ note: ' A ' }), { note: 'A' });
  assert.deepEqual(O.cleanMarks({ note: 5 }), {});
  assert.deepEqual(O.cleanMarks({ note: ' ' }), {});
});

test('Align moves a group as one, and lines up the objects of a group with nothing else selected', () => {
  const start = O.grouped(doc(b(1), b(2), b(3), b(4)), [1, 3]);
  assert.deepEqual(O.alignUnits(start, [1, 2, 3, 4]), [[1, 3], [2], [4]]);
  assert.deepEqual(O.alignUnits(start, [3, 2]), [[3], [2]]);
  assert.deepEqual(O.alignUnits(start, [1, 3]), [[1], [3]]);
  assert.deepEqual(O.alignUnits(start, [9]), []);
  // The leaves of a hinge stay together with nothing else selected too.
  const leaf = (id, side, p = {}) => b(id, { prim: { kind: 'hinge', p: { ...PRIM_DEFAULTS.hinge, ...p, side }, m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } });
  const hinge = O.grouped(doc(leaf(1, 0), leaf(2, 1), b(3)), [1, 2]);
  assert.deepEqual(O.alignUnits(hinge, [1, 2]), [[1, 2]]);
  assert.deepEqual(O.alignUnits(hinge, [1, 2, 3]), [[1, 2], [3]]);
  assert.deepEqual(O.alignUnits(O.grouped(hinge, [1, 2, 3]), [1, 2, 3]), [[1, 2], [3]]);
});

test('Ctrl+A selects every object that is neither hidden nor locked, groups whole', () => {
  assert.deepEqual(O.freeIds(doc()), []);
  assert.deepEqual(O.freeIds(doc(b(1), b(2, { hidden: true }), b(3, { group: 1 }), b(4, { group: 1 }), b(5, { locked: true }), b(6, { mesh: true }))), [1, 3, 4, 6]);
});
