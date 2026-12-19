/* PanPhy3D app: the menu of what can be done to the thing under a right-click, or under a finger
   or pen that rests on it. One of the app's parts, which run in the order js/app.js lists. */
import './app-files.js?v=20261219h';
import { TWISTS, TWIST_MOST } from './kernel-core.js?v=20261219h';
import * as G from './geom.js?v=20261219h';
import * as O from './objects.js?v=20261219h';
import { icon } from './icons.js?v=20261219h';
import { contextRows } from './context-rows.js?v=20261219h';
import {
  $, NONE, PALETTE, body, bodyIn, canvas, centerOf, h, openPad, selectedIds, state, view, withBody
} from './app-state.js?v=20261219h';
import { run } from './app-kernel.js?v=20261219h';
import { select, setDoc } from './app-document.js?v=20261219h';
import { numpad, padHeld } from './app-values.js?v=20261219h';
import { endLive } from './app-live.js?v=20261219h';
import { copySelection, duplicate, paste, remove, setPrim } from './app-commands.js?v=20261219h';
import { tap, targetAt } from './app-tools.js?v=20261219h';
import { groupButton } from './app-inspector.js?v=20261219h';

const menu = $('menu-context');
let at = { x: 0, y: 0 }; // where on the canvas the menu was opened from

// The number pad for a value of the menu, by where the menu was. degrees: an angle, not a length.
function ask({ name, value, min, max, apply, degrees = false }) {
  Object.assign(padHeld, { name, x: at.x, y: at.y });
  if (degrees) numpad.open({ name, unit: '°', value, min, max, apply });
  else openPad({ name, value, min, max, apply });
}
let back = null; // what had the focus when the menu opened by the keys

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
// which a finger that rests on it reads (tips.js).
function act(name, art, work, { disabled = false, danger = false } = {}) {
  const button = h('button', { type: 'button', role: 'menuitem', class: `ctx-act${danger ? ' is-danger' : ''}`, 'aria-label': name, title: name, disabled, html: icon(art) });
  button.addEventListener('click', () => {
    closeContext();
    work();
  });
  return button;
}

// A value of the menu, as the pill of a size on the model is: its name and what it is now. A press
// brings up the number pad for it.
function pill(name, text, unit, work) {
  const button = h('button', { type: 'button', role: 'menuitem', class: 'dim ctx-pill', 'aria-label': `${name}: ${text}${unit}` },
    h('span', { class: 'dim-name' }, name), h('span', { class: 'dim-value' }, text), h('span', { class: 'dim-unit' }, unit));
  button.addEventListener('click', () => {
    closeContext();
    work();
  });
  return button;
}

// The palette, for the objects the menu is of. now: the color they have, if they have one.
function swatches(now, set) {
  const group = h('div', { class: 'swatches ctx-swatches', role: 'group', 'aria-label': 'Color' });
  PALETTE.forEach((color, index) => {
    const button = h('button', { type: 'button', role: 'menuitem', class: 'swatch', style: `--c:${color}`, 'aria-label': `Color ${index + 1}`, 'aria-pressed': String(now === color) });
    button.addEventListener('click', () => {
      closeContext();
      set(color);
    });
    group.append(button);
  });
  return group;
}

// Every object selected takes a color, hides or locks, in one step.
const change = (ids, each) => run(async () => {
  endLive();
  setDoc(ids.reduce((doc, id) => (bodyIn(doc, id) ? each(doc, id) : doc), state.doc));
});

// The menu's parts for the objects ids (or the one locked, or none), from what context-rows.js lists.
function drawn({ colors, values, actions }, ids, colorNow) {
  const [first] = ids;
  const mark = (flag, on) => () => { state.sel = NONE; change(ids, (doc, id) => O.flagged(doc, id, flag, on)); };
  const hidden = () => state.doc.bodies.filter((b) => b.hidden).map((b) => b.id);
  const pills = {
    Twist: () => pill('Twist', G.fmt(body(first).prim.p.twist || 0, 1), '°', () => ask({ name: 'Twist', degrees: true, value: body(first).prim.p.twist || 0, min: -TWIST_MOST, max: TWIST_MOST,
      apply: (value) => setPrim(first, { twist: value || undefined }) }))
  };
  const acts = {
    Duplicate: () => act('Duplicate', 'duplicate', duplicate),
    Copy: () => act('Copy', 'copy', copySelection),
    Paste: () => act('Paste', 'paste', paste, { disabled: !(state.clipboard || state.copiedSketches) }),
    Group: () => act('Group', 'group', () => groupButton('group')),
    Ungroup: () => act('Ungroup', 'ungroup', () => groupButton('ungroup')),
    Hide: () => act('Hide', 'eyeOff', mark('hidden', true)),
    Lock: () => act('Lock', 'lock', mark('locked', true)),
    Unlock: () => act(`Unlock ${body(first).name}`, 'unlock', mark('locked', false)),
    'Show hidden': () => act(hidden().length === 1 ? 'Show the hidden object' : `Show the ${hidden().length} hidden objects`, 'eye', () => change(hidden(), (doc, id) => O.flagged(doc, id, 'hidden', false))),
    Delete: () => act('Delete', 'trash', remove, { danger: true })
  };
  const bar = h('div', { class: 'ctx-acts' }, ...actions.map((name) => acts[name]()));
  return [
    ...(colors ? [swatches(colorNow, (color) => change(ids, (doc, id) => withBody(doc, id, { color })))] : []),
    ...(values.length ? [h('div', { class: 'ctx-values' }, ...values.map((name) => pills[name]()))] : []),
    ...(actions.length ? [bar] : [])
  ];
}

// The menu for what is selected, once a press has selected what it was on.
function rowsFor(target) {
  if (target?.type === 'locked') return drawn(contextRows({ kind: 'locked' }), [target.id]);
  const s = state.sel;
  if (s.type === 'bodies') {
    const list = s.ids.map(body).filter(Boolean);
    if (!list.length) return [];
    const [first] = list;
    const twist = list.length === 1 && Boolean(first.prim) && TWISTS.includes(first.prim.kind);
    return drawn(contextRows({ kind: 'bodies', twist, group: O.groupAction(state.doc, s.ids) }), s.ids, list.every((b) => b.color === first.color) ? first.color : null);
  }
  if (s.type === 'none') return drawn(contextRows({ kind: 'empty', hidden: state.doc.bodies.some((b) => b.hidden) }), []);
  return [];
}

// The menu at a point of the window, kept on the screen.
function show(rows, x, y, byKeys) {
  if (!rows.length) return;
  back = byKeys && document.activeElement instanceof HTMLElement ? document.activeElement : null;
  menu.replaceChildren(...rows);
  menu.hidden = false;
  const { width, height } = menu.getBoundingClientRect();
  const room = canvas.getBoundingClientRect();
  menu.style.left = `${Math.round(Math.max(room.left + 8, Math.min(x, room.right - width - 8)))}px`;
  menu.style.top = `${Math.round(Math.max(room.top + 8, Math.min(y, room.bottom - height - 8)))}px`;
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
  const hit = view.pick(pos.x, pos.y);
  const ids = selectedIds();
  const target = state.sel.type === 'bodies' && hit && ids.includes(hit.id) ? { type: 'body', id: hit.id } : targetAt(pos.x, pos.y, touch, false);
  if (target.type === 'locked') endLive();
  else if (!(state.sel.type === 'bodies' && target.type === 'body' && ids.includes(target.id))) {
    if (target === NONE || target.type === 'none') {
      if (state.sel.type !== 'none') select(NONE);
    } else tap(pos, touch, false);
  }
  const room = canvas.getBoundingClientRect();
  at = pos;
  show(rowsFor(target), room.left + pos.x + 2, room.top + pos.y + 2, false);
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
