/* PanPhy3D app: the menu of what can be done to the thing under a right-click, or under a finger
   or pen that rests on it. One of the app's parts, which run in the order js/app.js lists. */
import './app-files.js?v=20261222a';
import { TWISTS, TWIST_MOST } from './kernel-sizes.js?v=20261222a';
import * as G from './geom.js?v=20261222a';
import * as O from './objects.js?v=20261222a';
import { icon } from './icons.js?v=20261222a';
import { contextRows } from './context-rows.js?v=20261222a';
import {
  $, MESSAGES, NONE, PALETTE, WALLED, body, canvas, centerOf, h, isLine, onBoard, openPad, selectedIds, state, view, isPart
} from './app-state.js?v=20261222a';
import { run } from './app-kernel.js?v=20261222a';
import { select, setDoc } from './app-document.js?v=20261222a';
import * as U from './units.js?v=20261222a';
import { activeSketch } from './app-knobs.js?v=20261222a';
import { changeSketch, holdPad, numpad } from './app-values.js?v=20261222a';
import { endLive, setLive, twistless } from './app-live.js?v=20261222a';
import { allLowPoly, copySelection, detailOf, duplicate, lowPolyButton, lowPolyTargets, paste, pickedFace, remove, setDetail, setFaceColor, setPrim } from './app-commands.js?v=20261222a';
import { canDome, canOffset } from './app-hollow.js?v=20261222a';
import { hollowButton } from './app-panels.js?v=20261222a';
import { tap, targetAt } from './app-tools.js?v=20261222a';
import { deleteRuler, rulerAt, rulerGripAt, rulerMove, savedRuler, selectRuler, setRulerHidden, setRulerLength } from './app-ruler.js?v=20261222a';
import { openNote } from './app-notes.js?v=20261222a';
import { domeButton, groupButton, liveValue, offsetButton, setEdgeStyle, setFaceTwist, setPullShape } from './app-inspector.js?v=20261222a';

const menu = $('menu-context');
let at = { x: 0, y: 0 }; // where on the canvas the menu was opened from
let of = null; // { doc, sel }: the model and the selection (selected) the menu was opened for
const selected = () => JSON.stringify([state.sel, state.rulerSel]);

// The number pad for a value of the menu, by where the menu was. unit: what it is in, if it is no length.
// A value left as it was changes nothing.
function ask({ name, value, min, max, apply, unit = null }) {
  const changed = (next) => { if (next !== value) apply(next); };
  holdPad(name, at);
  if (unit) numpad.open({ name, unit, value, min, max, apply: changed });
  else openPad({ name, value, min, max, apply: changed });
}
let back = null; // what had the focus when the menu opened by the keys

// A menu whose model or selection has changed since (a command that was still working, Undo, Delete)
// is of something else now: it closes.
export function closeStaleContext() {
  if (!menu.hidden && (of.doc !== state.doc || of.sel !== selected())) closeContext();
}

// Returns whether the menu was open.
export function closeContext() {
  if (menu.hidden) return false;
  const inside = menu.contains(document.activeElement);
  menu.hidden = true;
  menu.replaceChildren();
  if (inside) (back || canvas).focus({ preventScroll: true });
  back = null;
  return true;
}

// A command of the menu, as its icon: it closes the menu, then does its work. Its name is its tip,
// which a finger that rests on it reads (tips.js). pressed: whether it is on, for one that can be.
function act(name, art, work, { disabled = false, danger = false, pressed = null } = {}) {
  const button = h('button', { type: 'button', role: pressed === null ? 'menuitem' : 'menuitemcheckbox', class: `ctx-act${danger ? ' is-danger' : ''}`, 'aria-label': name, title: name, disabled, html: icon(art) });
  if (pressed !== null) button.setAttribute('aria-checked', String(pressed));
  button.addEventListener('click', () => {
    closeContext();
    work();
  });
  return button;
}

// A value of the menu, as the pill of a size on the model is: its name and what it is now. A press
// brings up the number pad for it.
function pill(name, text, unit, work) {
  const button = h('button', { type: 'button', role: 'menuitem', class: 'dim ctx-pill', 'aria-label': `${name}: ${text}${unit === '°' ? '' : ' '}${unit}` },
    h('span', { class: 'dim-name' }, name), h('span', { class: 'dim-value' }, text), h('span', { class: 'dim-unit' }, unit));
  button.addEventListener('click', () => {
    closeContext();
    work();
  });
  return button;
}

// The palette, for the objects or the face the menu is of. now: the color they have, if they have
// one of the palette's. own: for a face, the object's color, which the first dot gives back to it.
function swatches(now, set, own = null) {
  const group = h('div', { class: 'swatches ctx-swatches', role: 'group', 'aria-label': 'Color' });
  const dot = (color, name, pressed, more = '') => {
    const button = h('button', { type: 'button', role: 'menuitemradio', class: `swatch${more}`, style: `--c:${color}`, 'aria-label': name, title: more ? name : undefined, 'aria-checked': String(pressed) });
    button.addEventListener('click', () => {
      closeContext();
      set(more ? null : color);
    });
    group.append(button);
  };
  if (own) dot(own, "The object's color", now === null, ' swatch-same');
  PALETTE.forEach((color, index) => dot(color, `Color ${index + 1}`, now === color));
  return group;
}

// Every object selected takes a color, hides or locks, in one step.
// One that changes nothing is no undo step.
const change = (after) => run(async () => {
  endLive();
  const doc = after(state.doc);
  if (doc !== state.doc) setDoc(doc);
});

const degrees = (value) => [G.fmt(value, 1), '°'];
const length = (value) => [U.len(value), U.unitName()];

// The menu's parts, from what context-rows.js lists. ids: the objects it is of (or the one locked);
// color: { now, set, own } for its palette. noteOn: what its Note goes on.
function drawn({ colors, values, actions }, ids = [], color = null, noteOn = null) {
  const [first] = ids;
  const s = state.sel;
  const sketch = s.type === 'sketch' ? activeSketch() : null;
  const mark = (flag, on) => () => { state.sel = NONE; change((doc) => O.flagged(doc, ids, flag, on)); };
  const hidden = () => state.doc.bodies.filter((b) => b.hidden).map((b) => b.id);
  const turn = (name, value, most, apply) => pill(name, ...degrees(value), () => ask({ name, unit: '°', value, min: -most, max: most, apply }));
  const pills = {
    Twist: () => (s.type === 'face' ? turn('Twist', s.twist || 0, TWIST_MOST, setFaceTwist)
      : sketch ? turn('Twist', sketch.twist || 0, 720, (value) => setPullShape(sketch.id, 'twist', value))
        : turn('Twist', body(first).prim.p.twist || 0, TWIST_MOST, (value) => setPrim(first, { twist: value || undefined }))),
    Taper: () => turn('Taper', sketch.taper || 0, 60, (value) => setPullShape(sketch.id, 'taper', value)),
    Wall: () => pill('Wall', ...length(sketch.wall ? sketch.wall.t : 0), () => ask({ name: 'Wall', value: sketch.wall ? sketch.wall.t : 0, min: 0, max: 500,
      apply: (t) => changeSketch(sketch.id, (now) => ({ wall: t > 0 ? { t, out: Boolean(now.wall && now.wall.out) } : undefined }), MESSAGES.NO_WALL) })),
    Detail: () => {
      const face = s.type === 'face' ? pickedFace().face : null;
      const { value, min, max } = detailOf(body(first), face);
      const unit = face == null ? 'faces' : 'facets';
      return pill('Detail', String(value), unit, () => ask({ name: 'Detail', unit, value, min, max, apply: (asked) => setDetail(first, Math.round(asked), face) }));
    },
    Size: () => pill('Size', ...length(liveValue()), () => ask({ name: 'Size', value: liveValue(), min: 0, max: 2000, apply: setLive })),
    Length: () => {
      const now = rulerMove(savedRuler(state.rulerSel)).length;
      return pill('Length', ...length(now), () => ask({ name: 'Length', value: now, min: 0, max: 5000, apply: setRulerLength }));
    }
  };
  const acts = {
    Duplicate: () => act('Duplicate', 'duplicate', duplicate),
    Copy: () => act('Copy', 'copy', copySelection),
    Paste: () => act('Paste', 'paste', paste, { disabled: !(state.clipboard || state.copiedSketches) }),
    Group: () => act('Group', 'group', () => groupButton('group')),
    Ungroup: () => act('Ungroup', 'ungroup', () => groupButton('ungroup')),
    'Low poly': () => act(allLowPoly() ? 'Make smooth' : 'Low poly', 'lowPoly', lowPolyButton, { pressed: allLowPoly() }),
    Note: () => act('Note', 'note', () => openNote(noteOn)),
    Hide: () => act('Hide', 'eyeOff', mark('hidden', true)),
    Lock: () => act('Lock', 'lock', mark('locked', true)),
    Unlock: () => act(`Unlock ${body(first).name}`, 'unlock', mark('locked', false)),
    'Show hidden': () => act(hidden().length === 1 ? 'Show the hidden object' : `Show the ${hidden().length} hidden objects`, 'eye', () => change((doc) => O.flagged(doc, hidden(), 'hidden', false))),
    Dome: () => act('Dome', 'dome', domeButton, { disabled: !canDome(), pressed: Boolean(s.dome) }),
    Offset: () => act('Offset', 'offset', offsetButton, { disabled: !canOffset() }),
    Shell: () => act('Shell', 'hollow', hollowButton),
    Round: () => act('Round', 'round', () => setEdgeStyle(false), { pressed: !s.chamfer }),
    Chamfer: () => act('Chamfer', 'chamfer', () => setEdgeStyle(true), { pressed: Boolean(s.chamfer) }),
    'Hide measurement': () => act('Hide', 'eyeOff', () => setRulerHidden(state.rulerSel, true)),
    'Delete measurement': () => act('Delete', 'trash', deleteRuler, { danger: true }),
    Delete: () => act('Delete', 'trash', remove, { danger: true })
  };
  return [
    ...(colors ? [swatches(color.now, color.set, color.own)] : []),
    ...(values.length ? [h('div', { class: 'ctx-values' }, ...values.map((name) => pills[name]()))] : []),
    ...(actions.length ? [h('div', { class: 'ctx-acts' }, ...actions.map((name) => acts[name]()))] : [])
  ];
}

// The menu for what is selected, once a press has selected what it was on.
function rowsFor(target) {
  // The object or drawing a note goes on: what the press was on, or by the keys the only one selected.
  const { sel } = state;
  const noteOn = target?.id ?? sel.id ?? sel.bodyId ?? (sel.ids?.length === 1 ? sel.ids[0] : null);
  const note = noteOn != null;
  if (target?.type === 'locked') return drawn(contextRows({ kind: 'locked', note }), [target.id], null, noteOn);
  if (state.rulerSel != null) return drawn(contextRows({ kind: 'ruler', length: Boolean(rulerMove(savedRuler(state.rulerSel))) }));
  const s = state.sel;
  if (s.type === 'bodies') {
    const list = s.ids.map(body).filter(Boolean);
    if (!list.length) return [];
    const [first] = list;
    const twist = list.length === 1 && Boolean(first.prim) && TWISTS.includes(first.prim.kind);
    return drawn(contextRows({ kind: 'bodies', note, twist, group: O.groupAction(state.doc, s.ids), lowPoly: lowPolyTargets().length > 0, detail: list.length === 1 && Boolean(detailOf(first)) }), s.ids,
      { now: list.every((b) => b.color === first.color) ? first.color : undefined, set: (color) => change((doc) => O.colored(doc, s.ids, color)) }, noteOn);
  }
  if (s.type === 'face') {
    const owner = body(s.bodyId);
    if (!owner) return [];
    return drawn(contextRows({ kind: 'face', note, planar: Boolean(s.planar), twist: !s.dome && !twistless(s) && liveValue() >= 0, lowPoly: lowPolyTargets().length > 0, detail: Boolean(pickedFace()?.low), part: isPart(owner) }), [s.bodyId],
      { now: (owner.key === s.key && owner.faceColors?.[s.face]) || null, set: (color) => setFaceColor(s, color), own: owner.color }, noteOn);
  }
  if (s.type === 'edges') return drawn(contextRows({ kind: 'edges', note, part: isPart(body(s.bodyId)) }), [], null, noteOn);
  if (s.type === 'sketch') {
    const k = activeSketch();
    if (!k) return [];
    const plain = !k.axis && !onBoard(k);
    return drawn(contextRows({ kind: 'sketch', note: note && liveValue() === 0 && !onBoard(k), wall: plain && WALLED.includes(k.profile.kind), shape: plain && !k.wrap && !isLine(k), live: liveValue() !== 0 }), [], null, noteOn);
  }
  if (s.type === 'sketches') return drawn(contextRows({ kind: 'sketches', note }), [], null, noteOn);
  if (s.type === 'none') return drawn(contextRows({ kind: 'empty', hidden: state.doc.bodies.some((b) => b.hidden) }));
  return [];
}

// The menu at a point of the window, kept on the screen: to the left of the point, or above it,
// where there is no room to the right or below, so that it is not under the finger that opened it.
function show(rows, x, y, byKeys) {
  // One where nothing can be used, as on the empty bed with nothing copied, does not come up.
  if (!rows.some((row) => row.querySelector('button:not(:disabled)'))) return;
  back = byKeys && document.activeElement instanceof HTMLElement ? document.activeElement : null;
  of = { doc: state.doc, sel: selected() };
  menu.replaceChildren(...rows);
  menu.hidden = false;
  const { width, height } = menu.getBoundingClientRect();
  const room = canvas.getBoundingClientRect();
  const place = (point, size, from, to) => Math.round(Math.max(from + 8, Math.min(point + 2 + size > to - 8 ? point - 2 - size : point + 2, to - size - 8)));
  menu.style.left = `${place(x, width, room.left, room.right)}px`;
  menu.style.top = `${place(y, height, room.top, room.bottom)}px`;
  if (byKeys) menu.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}

// Whether the menu can come up: only with the Select tool, and no other work under way on the model.
const free = () => state.ready && state.tool === 'select' && !state.cut && !state.sweepBoard && !state.revolve && !state.mate && !state.poly;

// A right-click at pos (a point of the canvas), or a finger or pen (touch) that rested there. What
// it is on is selected first as a tap would select it, unless it is selected already: the menu of
// several objects is theirs all together, and that of one selected object is the object's, not a
// face's (a tap there goes on to its faces).
export function openContextAt(pos, touch) {
  closeContext();
  if (!free()) return;
  const room = canvas.getBoundingClientRect();
  at = pos;
  // A measurement is drawn over the model, and a press on it is its own, as a tap is.
  const ruler = rulerGripAt(pos, touch) || rulerAt(pos, touch);
  if (ruler) {
    selectRuler(ruler.id);
    return show(rowsFor(null), room.left + pos.x, room.top + pos.y, false);
  }
  const hit = view.pick(pos.x, pos.y);
  const ids = selectedIds();
  const s = state.sel;
  const target = s.type === 'bodies' && hit && ids.includes(hit.id) ? { type: 'body', id: hit.id } : targetAt(pos.x, pos.y, touch, false);
  // A corner has no menu, and a tap on one would add it to those selected, or take it out.
  if (target.type === 'corner') return;
  const kept = (target.type === 'body' && s.type === 'bodies' && ids.includes(target.id))
    || (target.type === 'face' && s.type === 'face' && s.bodyId === target.id && s.face === target.hit.face)
    || (target.type === 'edge' && s.type === 'edges' && s.bodyId === target.id && s.edges.includes(target.edge))
    || (target.type === 'sketch' && (s.type === 'sketch' ? s.id === target.id : s.type === 'sketches' && s.ids.includes(target.id)));
  if (target.type === 'locked') endLive();
  else if (target.type === 'none') {
    if (s.type !== 'none' || state.rulerSel != null) select(NONE);
  } else if (!kept) tap(pos, touch, null);
  else if (state.rulerSel != null) select(s);
  show(rowsFor(target), room.left + pos.x, room.top + pos.y, false);
}

// By the Menu key or Shift+F10: the menu of what is selected, beside it.
export function openContextByKeys() {
  closeContext();
  if (!free()) return;
  const room = canvas.getBoundingClientRect();
  const ids = selectedIds();
  const mid = ids.length ? view.toScreen(centerOf(ids)) : null;
  const on = mid && !mid.behind && mid.x > 0 && mid.x < room.width && mid.y > 0 && mid.y < room.height;
  at = on ? { x: mid.x, y: mid.y } : { x: room.width / 2, y: room.height / 2 };
  show(rowsFor(null), room.left + at.x, room.top + at.y, true);
}

// A press anywhere else closes it; so does a change of the window. The keys move through its rows.
document.addEventListener('pointerdown', (event) => {
  if (!menu.hidden && !(event.target instanceof Node && menu.contains(event.target))) closeContext();
}, true);
window.addEventListener('resize', closeContext);
window.addEventListener('blur', closeContext);
menu.addEventListener('contextmenu', (event) => event.preventDefault());
menu.addEventListener('keydown', (event) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  const all = [...menu.querySelectorAll('button:not(:disabled)')];
  if (event.key === 'Home' || event.key === 'End') all[event.key === 'Home' ? 0 : all.length - 1]?.focus();
  else if (step) all[(all.indexOf(document.activeElement) + step + all.length) % all.length]?.focus();
  else if (event.key === 'Tab') closeContext();
  else return;
  event.preventDefault();
});
