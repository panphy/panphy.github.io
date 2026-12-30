/* PanPhy3D objects: hiding, locking and grouping, and the rows of the Objects list.

   An object (a body of the document) may carry `hidden`, `locked` and `group`, each left out when
   it does not apply (and `mesh`, for one from an STL or 3MF file, and `facets`, for one that was made low poly, which files keep with these). A hidden object is not drawn, checked or exported; a locked one is drawn but
   cannot be selected, so nothing changes it; neither can be tapped, so the Objects list brings
   them back. Objects with the same `group` number are selected together by a tap. A group is
   hidden or locked as a whole, and one left with a single object is no longer a group (tidied).
   Everything here takes a document and returns a new one, or the same one when nothing changes. */

import { isPair } from './hinge.js?v=20261230a';

export const isShown = (b) => !b.hidden;
// Free to be selected, and so to be changed.
export const isFree = (b) => !b.hidden && !b.locked;
export const shownBodies = (doc) => (doc.bodies.some((b) => b.hidden) ? doc.bodies.filter(isShown) : doc.bodies);

// A body with a flag or its group set, or taken off: an absent key, never false or null.
function marked(b, key, value) {
  if (value) return b[key] === value ? b : { ...b, [key]: value };
  if (!(key in b)) return b;
  const { [key]: _, ...rest } = b;
  return rest;
}

function mapped(doc, change) {
  let changed = false;
  const bodies = doc.bodies.map((b) => {
    const next = change(b);
    if (next !== b) changed = true;
    return next;
  });
  return changed ? { ...doc, bodies } : doc;
}

// The objects grouped with one, itself among them, in the document's order.
export function matesOf(doc, id) {
  const b = doc.bodies.find((one) => one.id === id);
  if (!b) return [];
  return b.group ? doc.bodies.filter((one) => one.group === b.group).map((one) => one.id) : [id];
}

// Whether the objects are a whole group, every object of it and nothing else.
export function wholeGroup(doc, ids) {
  if (ids.length < 2) return false;
  const mates = matesOf(doc, ids[0]);
  return mates.length === ids.length && doc.bodies.find((b) => b.id === ids[0]).group != null && ids.every((id) => mates.includes(id));
}

// The objects as Align moves them, a list of ids each: those of one group together, and any other by
// itself. With nothing but objects of one group, they are lined up with one another, but for the two
// leaves of a hinge, which would be pushed into each other.
export function alignUnits(doc, ids) {
  const units = new Map();
  for (const id of ids) {
    const b = doc.bodies.find((one) => one.id === id);
    if (!b) continue;
    const unit = b.group ? `group ${b.group}` : id;
    units.set(unit, [...(units.get(unit) || []), id]);
  }
  if (units.size > 1) return [...units.values()];
  const left = [...units.values()].flat();
  const primOf = (id) => doc.bodies.find((one) => one.id === id).prim;
  const alone = [];
  while (left.length) {
    const id = left.shift();
    const leaf = left.findIndex((one) => primOf(id)?.kind === 'hinge' && isPair(primOf(id), primOf(one)));
    alone.push(leaf < 0 ? [id] : [id, ...left.splice(leaf, 1)]);
  }
  return alone;
}

// Groups of one are no groups, and a group is hidden or locked as a whole.
export function tidied(doc) {
  const groups = new Map();
  for (const b of doc.bodies) {
    if (!b.group) continue;
    const g = groups.get(b.group) || { count: 0, hidden: false, locked: false };
    groups.set(b.group, { count: g.count + 1, hidden: g.hidden || Boolean(b.hidden), locked: g.locked || Boolean(b.locked) });
  }
  if (!groups.size) return doc;
  return mapped(doc, (b) => {
    const g = groups.get(b.group);
    if (!g) return b;
    if (g.count < 2) return marked(b, 'group', null);
    return marked(marked(b, 'hidden', g.hidden), 'locked', g.locked);
  });
}

// The highest group number in a document; a new group takes the next one after it, or after
// above, the highest there has been, so that a number is never used twice (lastGroup).
export const topGroup = (doc, above = 0) => doc.bodies.reduce((most, b) => Math.max(most, b.group || 0), above);

// The objects become one group, leaving any group they were in.
export function grouped(doc, ids, above = 0) {
  const chosen = new Set(ids);
  if (doc.bodies.filter((b) => chosen.has(b.id)).length < 2) return doc;
  const group = topGroup(doc, above) + 1;
  return tidied(mapped(doc, (b) => (chosen.has(b.id) ? marked(b, 'group', group) : b)));
}

// Every group one of the objects is in is taken apart.
export function ungrouped(doc, ids) {
  const groups = new Set(doc.bodies.filter((b) => b.group && ids.includes(b.id)).map((b) => b.group));
  return mapped(doc, (b) => (groups.has(b.group) ? marked(b, 'group', null) : b));
}

// One object out of its group.
export const alone = (doc, id) => tidied(mapped(doc, (b) => (b.id === id ? marked(b, 'group', null) : b)));

// What the Group button would do to these selected objects: 'ungroup' when they are all of one
// group, or part of one; 'group' for two or more that are not; else nothing.
export function groupAction(doc, ids) {
  const list = doc.bodies.filter((b) => ids.includes(b.id));
  if (!list.length) return null;
  if (list[0].group && list.every((b) => b.group === list[0].group)) return 'ungroup';
  return list.length >= 2 ? 'group' : null;
}

// Hides or locks an object, or shows or unlocks it: with it, the group it is in.
export function flagged(doc, ids, flag, on) {
  const own = new Set([ids].flat());
  const groups = new Set(doc.bodies.filter((b) => b.group && own.has(b.id)).map((b) => b.group));
  return mapped(doc, (b) => (own.has(b.id) || groups.has(b.group) ? marked(b, flag, Boolean(on)) : b));
}

// Objects given a color.
export function colored(doc, ids, color) {
  const own = new Set(ids);
  return mapped(doc, (b) => (own.has(b.id) && b.color !== color ? { ...b, color } : b));
}

const free = (doc, ids) => ids.filter((id) => isFree(doc.bodies.find((b) => b.id === id) || { hidden: true }));
const same = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

// Every object that can be selected, as Ctrl+A selects them.
export const freeIds = (doc) => doc.bodies.filter(isFree).map((b) => b.id);

// What a tap on an object selects: its group, or, with its group already the selection, the
// object alone, as a tap on a selected object goes on to its faces.
export function tapped(doc, selected, id) {
  const mates = free(doc, matesOf(doc, id));
  return mates.length > 1 && !same(mates, selected) ? mates : free(doc, [id]);
}

// A tap with Select several or Shift: the object's group joins the selection, or leaves it.
export function toggled(doc, selected, id) {
  const mates = free(doc, matesOf(doc, id));
  return selected.includes(id) ? selected.filter((one) => !mates.includes(one)) : [...selected, ...mates.filter((one) => !selected.includes(one))];
}

// Copies of objects: those whose originals shared a group share a new one. list and made run in
// step; a copy is shown and unlocked whatever it was copied from.
export function copyGroups(doc, list, made, above = 0) {
  let next = topGroup(doc, above);
  // Several copies of one object (Repeat) are not a group: it takes two objects of one.
  const groups = new Map();
  for (const b of new Set(list)) if (b.group) groups.set(b.group, (groups.get(b.group) || 0) + 1);
  const fresh = new Map();
  return made.map((copy, index) => {
    const from = list[index].group;
    if (!from || groups.get(from) < 2) return copy;
    if (!fresh.has(from)) fresh.set(from, ++next);
    return { ...copy, group: fresh.get(from) };
  });
}

// The Objects list: each object alone, or a group with its objects together where the first of
// them is, as [{ group, bodies }] (group null for an object alone).
export function listRows(doc) {
  const rows = [];
  const byGroup = new Map();
  for (const b of doc.bodies) {
    if (!b.group) {
      rows.push({ group: null, bodies: [b] });
    } else if (byGroup.has(b.group)) {
      byGroup.get(b.group).bodies.push(b);
    } else {
      const row = { group: b.group, bodies: [b] };
      byGroup.set(b.group, row);
      rows.push(row);
    }
  }
  return rows;
}

// A note on an object or a drawing: `note`, its words, left out where there are none.
export const NOTE_MAX = 1000; // characters that can be typed
const NOTE_KEPT = 10 * NOTE_MAX; // and that notes joined into one can come to
export const cleanNote = (text) => (typeof text === 'string' ? text.slice(0, NOTE_KEPT).trim() : '');
// The object or drawing with this id given a note, or its note taken off.
export function noted(doc, id, text) {
  const change = (one) => (one.id === id ? marked(one, 'note', cleanNote(text)) : one);
  const next = mapped(doc, change);
  const sketches = doc.sketches.map(change);
  return sketches.some((k, i) => k !== doc.sketches[i]) ? { ...next, sketches } : next;
}
// The note of what is made from these objects and drawings, which go into it: all their notes, one
// under another, so that no words are lost. As { note }, or nothing to spread where there is none.
export function joinedNotes(list) {
  const note = cleanNote([...new Set(list.map((one) => one?.note).filter(Boolean))].join('\n'));
  return note ? { note } : {};
}

// What a saved file keeps of these, and what is taken from one: files can come from anywhere.
export const savedMarks = (b) => ({ ...(b.note ? { note: b.note } : {}), ...(b.hidden ? { hidden: true } : {}), ...(b.locked ? { locked: true } : {}), ...(b.group ? { group: b.group } : {}), ...(b.mesh ? { mesh: true } : {}), ...(b.facets ? { facets: true } : {}) });
export const cleanMarks = (b) => ({
  ...(cleanNote(b.note) ? { note: cleanNote(b.note) } : {}), ...(b.hidden === true ? { hidden: true } : {}), ...(b.locked === true ? { locked: true } : {}), ...(b.mesh === true ? { mesh: true } : {}), ...(b.facets === true ? { facets: true } : {}),
  ...(Number.isInteger(b.group) && b.group > 0 && b.group <= 1e6 ? { group: b.group } : {})
});
