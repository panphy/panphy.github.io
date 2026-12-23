/* PanPhy3D app: the Note tool, and the notes on objects and drawings, each a marker while it is off.
   One of the app's parts, which run in the order js/app.js lists. */
import './app-ruler.js?v=20261223c';
import * as G from './geom.js?v=20261223c';
import * as O from './objects.js?v=20261223c';
import { icon } from './icons.js?v=20261223c';
import { $, NONE, V, body, canvas, h, handles, meshOf, sketchOf, state, view } from './app-state.js?v=20261223c';
import { run } from './app-kernel.js?v=20261223c';
import { refresh, setDoc, shownSketches } from './app-document.js?v=20261223c';
import { endLive } from './app-live.js?v=20261223c';
import { setTool } from './app-tools.js?v=20261223c';
import { scheduleSave } from './app-files.js?v=20261223c';

// ---------- Notes ----------

// A note is words on an object or a drawing (`note` on it in the document), so it is saved, undone
// and deleted with it. Which notes are folded is no part of the document: Undo passes over it
// (state.notesFolded, the ids of what they are on; a saved file keeps it). While the Note tool is off
// every note is folded, so that what has one always shows it, but for one opened by its marker
// (peeked).
const root = $('notes');
const lines = $('note-lines');
const cards = new Map(); // id of what the note is on -> { el, area, folder, marker, spot, saving }
const drafts = new Set(); // the ids of what a note is being written on for the first time
const noting = () => state.tool === 'note';
let peeked = null; // the id of what the note open without the tool is on
const isFolded = (id) => (noting() ? state.notesFolded.has(id) : peeked !== id);
const holder = (id) => body(id) || sketchOf(id);
const holderName = (one) => one.name || 'the drawing';

// Whether there is anything a note can be put on.
export const canNote = () => state.ready && !state.sweepBoard && (O.shownBodies(state.doc).length > 0 || shownSketches().length > 0);

// The object or drawing a selection is on, where it is on one alone: its id, or null.
export const noteOn = (sel) => sel.id ?? sel.bodyId ?? (sel.ids?.length === 1 ? sel.ids[0] : null);

// The Note button: turns the tool on, with every note showing, or puts it away. With one thing
// selected, its note opens at once.
export function noteButton() {
  const id = noting() ? null : noteOn(state.sel);
  if (id != null) return void openNote(id);
  endLive();
  state.sel = NONE;
  setTool(noting() ? 'select' : 'note', false);
  refresh();
}

// What a tap at pos would put a note on, or show the note of: the id of the object there, on its
// own even in a group, or of the drawing, or null.
export function noteTarget(pos, touch) {
  const hit = view.pick(pos.x, pos.y);
  const drawn = view.pickSketch(pos.x, pos.y, touch ? 16 : 8);
  if (drawn && !(hit && hit.distance < drawn.distance - 0.1)) return drawn.id;
  return hit ? hit.id : null;
}

// Shows the note on an object or a drawing, unfolded and ready to type in; with none, a blank one.
let opened = false; // by the touch still ending (see touchend below)
export function openNote(id) {
  endLive();
  if (!holder(id)) return;
  state.sel = NONE;
  state.notesFolded.delete(id);
  if (!holder(id).note) drafts.add(id);
  if (!noting()) setTool('note', false);
  refresh();
  const card = cards.get(id);
  if (!card) return;
  card.area.focus({ preventScroll: true });
  card.area.setSelectionRange(card.area.value.length, card.area.value.length);
  opened = true;
  setTimeout(() => { opened = false; }, 0);
}
// The mouse events a browser sends after a touch would give the focus to the canvas, and the blank
// note would go as it came.
canvas.addEventListener('touchend', (event) => { if (opened && event.cancelable) event.preventDefault(); }, { passive: false });

// Keeps the words of a note, as one undo step; one left blank is removed. Until its turn comes the
// card keeps showing them (saving).
function keep(id, card = cards.get(id), text = card && O.cleanNote(card.area.value)) {
  if (!card || !holder(id)) return;
  card.saving++;
  run(async () => {
    const doc = O.noted(state.doc, id, text);
    if (doc !== state.doc) setDoc(doc);
  }).then(() => {
    if (--card.saving) return;
    if (document.activeElement !== card.area) drafts.delete(id);
    syncNotes();
  });
}

let byKey = false; // whether the button of a note was last pressed with a key
root.addEventListener('keydown', () => { byKey = true; }, true);
root.addEventListener('pointerdown', () => { byKey = false; }, true);
function fold(id, on) {
  if (!noting()) {
    // Nothing is selected while a note is open, so that Delete never takes what the note is on.
    if (!on) {
      endLive();
      state.sel = NONE;
      state.rulerSel = null;
    }
    peeked = on ? null : id;
    refresh();
  } else if (on) {
    cards.get(id).area.blur();
    state.notesFolded.add(id);
  } else state.notesFolded.delete(id);
  if (noting()) {
    scheduleSave();
    syncNotes();
  }
  // From the keyboard, the focus goes to the button that takes the place of the one pressed.
  const { marker, folder } = cards.get(id) || {};
  ((byKey && (on ? marker : folder)) || canvas).focus({ preventScroll: true });
}

// A tap on the model or beside it closes the note open without the tool. True where one was open.
export function closePeek() {
  if (peeked == null) return false;
  peeked = null;
  syncNotes();
  return true;
}

// As tall as its words, up to the height in css/app.css, where it scrolls.
function grow(area) {
  area.style.height = 'auto';
  area.style.height = `${area.scrollHeight}px`;
  view.invalidate();
}

function makeCard(id) {
  const name = holderName(holder(id));
  const area = h('textarea', { class: 'note-text', rows: '1', maxlength: String(O.NOTE_MAX), 'aria-label': `Note on ${name}`, placeholder: 'Note', autocomplete: 'off' });
  const folder = h('button', { type: 'button', class: 'note-btn', 'aria-label': `Close the note on ${name}`, title: 'Close', html: icon('close') });
  const bin = h('button', { type: 'button', class: 'note-btn is-danger', 'aria-label': `Delete the note on ${name}`, title: 'Delete', html: icon('trash') });
  const marker = h('button', { type: 'button', class: 'note-marker', 'aria-label': `Open the note on ${name}`, html: icon('note') });
  const el = h('div', { class: 'note' }, h('div', { class: 'note-acts' }, bin, folder), area, marker);
  const card = { el, area, folder, marker, spot: 0, saving: 0 };
  area.addEventListener('input', () => grow(area));
  area.addEventListener('blur', () => keep(id));
  area.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    canvas.focus({ preventScroll: true });
  });
  // A press on a button leaves the focus in the words until the click has come: keeping them redraws
  // the page, and Safari on an iPad then sends no click.
  el.addEventListener('mousedown', (event) => { if (event.target !== area) event.preventDefault(); });
  folder.addEventListener('click', () => fold(id, true));
  marker.addEventListener('click', () => fold(id, false));
  bin.addEventListener('click', () => {
    keep(id, card, '');
    canvas.focus({ preventScroll: true });
  });
  root.append(el);
  return card;
}

// Draws the notes as the document and the tool have them now.
export function syncNotes() {
  // Selecting anything, or taking up a tool, closes a note open without the Note tool.
  if (state.tool !== 'select' || state.sel.type !== 'none' || state.rulerSel != null) peeked = null;
  const list = state.sweepBoard ? [] : [...O.shownBodies(state.doc), ...shownSketches()].filter((one) => one.note || (noting() && drafts.has(one.id)));
  if (!list.length && !cards.size) return;
  // Another tool's taps go to the model, through a marker.
  root.classList.toggle('is-still', !['select', 'note'].includes(state.tool) || Boolean(state.cut));
  const ids = new Set(list.map((one) => one.id));
  for (const [id, card] of [...cards]) {
    if (ids.has(id)) continue;
    cards.delete(id);
    // Put away with words still being typed: they are kept.
    if (document.activeElement === card.area) keep(id, card);
    card.el.remove();
    drafts.delete(id);
  }
  root.hidden = !list.length; // first: a card that is hidden has no height to grow to
  for (const one of list) {
    if (!cards.has(one.id)) cards.set(one.id, makeCard(one.id));
    const card = cards.get(one.id);
    const folded = isFolded(one.id);
    if (folded && document.activeElement === card.area) card.area.blur(); // its words are kept
    card.el.classList.toggle('is-folded', folded);
    card.marker.title = one.note || '';
    if (document.activeElement !== card.area && !card.saving && !drafts.has(one.id)) card.area.value = one.note;
    if (!folded) grow(card.area);
  }
  view.invalidate();
}

// Where an object or a drawing is on the screen: { box: [left, top, right, bottom], at: the point
// its note is tied to }, or null where any of it is behind the viewer or none of it is in the view.
function placeOf(one) {
  let pts;
  let tie;
  if (one.profile) {
    const on = (u, v) => (one.wrap ? G.wrapPoint(one, u, v) : G.fromPlane(one.plane, u, v));
    const middle = G.sketchCenter(one);
    const rim = G.rimOf(one);
    pts = (rim.length ? rim : [middle]).map(([u, v]) => on(u, v));
    tie = on(...middle);
  } else {
    const [x0, y0, z0, x1, y1, z1] = meshOf(one).bbox;
    pts = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
    tie = [(x0 + x1) / 2, (y0 + y1) / 2, z1];
  }
  // Objects being dragged are drawn where the drag has them.
  const moved = state.previewM && state.previewIds.includes(one.profile ? one.host : one.id) ? state.previewM : null;
  const put = (p) => (moved ? V(p).applyMatrix4(moved) : V(p));
  const seen = pts.map((p) => view.toScreen(put(p)));
  if (seen.some((p) => p.behind)) return null;
  const xs = seen.map((p) => p.x);
  const ys = seen.map((p) => p.y);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  if (box[2] < 0 || box[3] < 0 || box[0] > view.size.w || box[1] > view.size.h) return null;
  return { box, at: view.toScreen(put(tie)) };
}

// Each note stands beside what it is on, tied to it by a line: to its right, or else to its left,
// above or below, and a folded one above it first: wherever it is clear of the other notes, of the
// buttons, sizes and handles on the canvas and, where it can be, of the other objects and drawings. It
// stays on the side it is on while there is room there, so that it does not jump as the view turns.
const GAP = 22;
const EDGE = 8;
const REACH = 12; // round a handle, for a finger
const screenLeft = window.visualViewport; // what an on-screen keyboard leaves of the page
const MOST_AROUND = 60; // with more objects than this, notes keep clear of none of them
const BUTTONS = '.history, #view-tools, #section-panel, #cut-panel, #viewcube, #btn-note, #btn-delete, #draw-on, #board-actions, #tool-prompt:not(:empty), .workspace .dim';
function placeNotes() {
  if (root.hidden) {
    if (lines.firstChild) lines.replaceChildren();
    return;
  }
  const { w: wide } = view.size;
  const origin = canvas.getBoundingClientRect();
  const taken = [...document.querySelectorAll(BUTTONS)].map((one) => one.getBoundingClientRect()).filter((r) => r.width)
    .map((r) => [r.left - origin.left, r.top - origin.top, r.right - origin.left, r.bottom - origin.top]);
  // The handles of what is selected: a small object's stand well clear of it.
  for (const [x0, y0, x1, y1] of handles.boxes()) taken.push([x0 - REACH, y0 - REACH, x1 + REACH, y1 + REACH]);
  const all = [...O.shownBodies(state.doc), ...shownSketches()];
  const places = new Map((all.length > MOST_AROUND ? [...cards.keys()].map(holder) : all).map((one) => [one.id, placeOf(one)]));
  const parts = [];
  for (const [id, card] of cards) {
    const place = places.get(id);
    card.el.style.visibility = place || document.activeElement === card.area ? '' : 'hidden';
    if (!place) continue;
    const { box: [x0, y0, x1, y1], at } = place;
    const w = card.el.offsetWidth;
    const height = card.el.offsetHeight;
    // One being typed in stays above the keyboard on the screen.
    const typed = document.activeElement === card.area;
    const high = typed && screenLeft ? Math.min(view.size.h, Math.max(height + 2 * EDGE, screenLeft.offsetTop + screenLeft.height - origin.top)) : view.size.h;
    const off = (list, [x, y], gap) => !list.some((b) => x < b[2] + gap && x + w > b[0] - gap && y < b[3] + gap && y + height > b[1] - gap);
    const clear = (at) => at[0] >= EDGE && at[1] >= EDGE && at[0] + w <= wide - EDGE && at[1] + height <= high - EDGE && off(taken, at, 6);
    const around = all.length > MOST_AROUND ? [] : [...places].filter(([one, other]) => one !== id && other).map(([, other]) => other.box);
    const free = (at) => clear(at) && off(around, at, 0);
    const inside = ([x, y]) => [Math.max(EDGE, Math.min(wide - w - EDGE, x)), Math.max(EDGE, Math.min(high - height - EDGE, y))];
    const mid = (x0 + x1 - w) / 2;
    const spots = [[x1 + GAP, y0], [x0 - GAP - w, y0], [mid, y0 - GAP - height], [mid, y1 + GAP], [x1 + GAP, y1 - height], [x0 - GAP - w, y1 - height]];
    const folded = card.el.classList.contains('is-folded');
    if (card.folded !== folded) Object.assign(card, { folded, spot: folded ? 2 : 0 });
    const spot = [free, clear].map((test) => (test(spots[card.spot]) ? card.spot : spots.findIndex(test))).find((one) => one >= 0) ?? -1;
    let to;
    if (spot >= 0) to = spots[(card.spot = spot)];
    else {
      // No room beside it, as when it fills the view: the nearest free place up or down from its right.
      const from = inside(spots[0]);
      to = from;
      for (let k = 1; !clear(to) && k < 2 * Math.ceil(high / 20); k++) to = inside([from[0], from[1] + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 20]);
      if (!clear(to)) to = from;
    }
    const [x, y] = to.map(Math.round);
    card.el.style.transform = `translate(${x}px, ${y}px)`;
    taken.push([x, y, x + w, y + height]);
    const end = [Math.max(x, Math.min(x + w, at.x)), Math.max(y + 8, Math.min(y + height - 8, at.y))];
    if (Math.hypot(end[0] - at.x, end[1] - at.y) > 4) parts.push(`<path d="M${at.x.toFixed(1)} ${at.y.toFixed(1)}L${end[0].toFixed(1)} ${end[1].toFixed(1)}"/><circle cx="${at.x.toFixed(1)}" cy="${at.y.toFixed(1)}" r="3"/>`);
  }
  lines.innerHTML = parts.join('');
}
view.onBeforeRender(placeNotes);
screenLeft?.addEventListener('resize', () => { if (!root.hidden) view.invalidate(); });

// Words still being typed when the page is closed, or put behind another app, are kept.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') return;
  for (const [id, card] of cards) if (document.activeElement === card.area) keep(id);
});
