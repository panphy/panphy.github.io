/* PanPhy3D app: the document and its history, and showing what changed. One of the app's parts,
   which run in the order js/app.js lists. */
import './app-kernel.js?v=20261211m';
import * as O from './objects.js?v=20261211m';
import {
  HISTORY_LIMIT, NONE, body, bodyIn, meshOf, modelBox, payloads, selectedSketches, sketchOf, sketchSel, state,
  toast, view
} from './app-state.js?v=20261211m';
import { updateHandles } from './app-knobs.js?v=20261211m';
import { renderDims } from './app-values.js?v=20261211m';
import { endLive } from './app-live.js?v=20261211m';
import { checkFlatFaces } from './app-hollow.js?v=20261211m';
import { unsupported } from './app-import.js?v=20261211m';
import { setTool, showBoard, syncBoards } from './app-tools.js?v=20261211m';
import { showUprightBoard } from './app-draw.js?v=20261211m';
import { savedRuler, showRuler } from './app-ruler.js?v=20261211m';
import { drawSectionPanel, sectionSync, syncCut } from './app-panels.js?v=20261211m';
import { liveValue, renderInspector } from './app-inspector.js?v=20261211m';
import { updateChrome } from './app-chrome.js?v=20261211m';
import { scheduleSave } from './app-files.js?v=20261211m';

// ---------- Document and history ----------

// Said once, ever, when a solid first loses its own sizes: its Size fields change their meaning.
const RESHAPED_KEY = 'panphy3d-reshaped-told';
export function tellReshaped(before, after) {
  if (!after.bodies.some((b) => !b.prim && (bodyIn(before, b.id) || {}).prim)) return;
  try {
    if (localStorage.getItem(RESHAPED_KEY) === '1') return;
    localStorage.setItem(RESHAPED_KEY, '1');
  } catch { return; }
  toast('Once a solid is reshaped, its width, depth and height change together. Unlink them beside Size to change one alone.');
}

export function setDoc(next, record = true) {
  const doc = O.tidied(next); // a group left with one object is no group
  if (record) tellReshaped(state.doc, doc);
  state.doc = doc;
  if (record) {
    pushHistory(doc);
    scheduleSave();
  }
  refresh();
}

// A new step after the present one: what was undone is dropped, and so is the oldest step once
// there are too many.
export function pushHistory(doc) {
  state.history.length = state.at + 1;
  state.history.push(doc);
  if (state.history.length > HISTORY_LIMIT) state.history.shift();
  state.at = state.history.length - 1;
}

// Face and edge indices belong to the geometry that was picked. Check again when a queued
// edit starts, since a pull may have replaced that geometry while the edit was waiting.
export function bodyForFeature(s) {
  const b = body(s.bodyId);
  if (b?.key === s.key) return b;
  toast(`The solid changed. Select the ${s.type === 'edges' ? 'edge' : 'face'} again.`);
}

function fixSelection() {
  if (state.live) return;
  const s = state.sel;
  // A hidden or locked object cannot be selected, nor can a drawing on one.
  const free = (id) => Boolean(body(id)) && O.isFree(body(id));
  const freeSketch = (id) => Boolean(sketchOf(id)) && (sketchOf(id).host == null || free(sketchOf(id).host));
  if (s.type === 'bodies') {
    const ids = s.ids.filter(free);
    state.sel = ids.length ? { type: 'bodies', ids } : NONE;
  } else if (s.type === 'face' || s.type === 'edges') {
    const b = body(s.bodyId);
    if (!b || !O.isFree(b)) state.sel = NONE;
    else if (b.key !== s.key) state.sel = { type: 'bodies', ids: [b.id] };
  } else if (s.type === 'sketches') {
    state.sel = sketchSel(s.ids.filter(freeSketch));
  } else if (s.type === 'sketch') {
    // A shape in focus within a combined drawing goes out of focus when it is no longer there.
    const k = sketchOf(s.id);
    if (!k || !freeSketch(s.id)) state.sel = NONE;
    else if (s.part != null && !(k.profile.kind === 'combo' && k.profile.parts[s.part])) state.sel = { type: 'sketch', id: s.id };
  }
}

let shownBed = null;
export function refresh() {
  fixSelection();
  // With nothing left to measure the Ruler is put away; the measurements made stay.
  if (state.tool === 'ruler' && !O.shownBodies(state.doc).length) setTool('select', false);
  // Selecting anything else lets a measurement go.
  if (state.sel.type !== 'none' || !savedRuler(state.rulerSel)) state.rulerSel = null;
  showRuler();
  // One hidden with its object (an Undo, a delete) cannot stay selected, or Delete would remove it unseen.
  if (savedRuler(state.rulerSel)?.gone) state.rulerSel = null;
  syncBoards();
  if (shownBed !== state.doc.bed) {
    shownBed = state.doc.bed;
    view.setBed(shownBed);
    if (state.revolve) showBoard();
    if (state.upright) showUprightBoard();
  }
  showBodies();
  syncSection();
  syncCut();
  showSelection();
}

// The view cut open to look inside stays within the model as the model changes.
let shownSection = '';
export function syncSection() {
  const box = modelBox();
  const s = box && state.section;
  if (s) s.at = Math.max(box[s.axis], Math.min(box[s.axis + 3], s.at));
  // With nothing left to look inside, the section is over.
  if (state.section && !box) {
    state.section = null;
    drawSectionPanel();
  }
  const key = s ? `${s.axis}:${s.at}:${s.flip}` : '';
  if (key !== shownSection) {
    shownSection = key;
    view.setSection(s ? { ...s } : null);
  }
  if (state.section) sectionSync();
}

// The drawings to draw: one on a hidden object is hidden with it.
export function shownSketches() {
  const hidden = new Set(state.doc.bodies.filter((b) => b.hidden).map((b) => b.id));
  const drawn = hidden.size ? state.doc.sketches.filter((k) => !hidden.has(k.host)) : state.doc.sketches;
  // While a sweep's section is drawn anew, its line is shown in its place (see showBodies).
  return state.sweepBoard && state.sweepBoard.line ? [...drawn, state.sweepBoard.line] : drawn;
}

// The solids and the drawings, as the view is to show them. A face, rounding or drawing preview
// is drawn over the solids as they were before the drag. A sweep whose section is being drawn
// anew is left out, with the line it follows shown instead, so that the board is clear to draw on.
export function showBodies() {
  const shown = state.live?.steps.preview != null ? state.live.base : state.doc;
  const redrawn = state.sweepBoard ? state.sweepBoard.target.body : undefined;
  view.setBodies(O.shownBodies(shown).filter((b) => b.id !== redrawn).map((b) => ({ id: b.id, color: b.color, payload: meshOf(b), soft: Boolean(b.mesh) })));
  view.setOverhangs(state.overhangs ? unsupported(shown).marks : null);
  showSketches();
}

function showSketches() {
  // With one shape of a combined drawing in focus, that shape is marked in place of the drawing.
  view.setSketches(shownSketches(), state.sel.part != null ? [] : selectedSketches());
}

export function showSelection() {
  const s = state.sel;
  const changed = liveValue() !== 0;
  if (s.type === 'bodies') view.setSelection({ bodies: s.ids });
  else if (s.type === 'face') view.setSelection({ bodies: [s.bodyId], plain: true, face: changed ? null : { payload: payloads.get(s.key), index: s.face } });
  else if (s.type === 'edges') view.setSelection({ bodies: [s.bodyId], plain: true, edges: changed ? null : { payload: payloads.get(s.key), indices: s.edges } });
  else view.setSelection(null);
  checkFlatFaces();
  updateHandles();
  renderDims();
  renderInspector();
  updateChrome();
}

export function select(sel) {
  endLive();
  state.sel = sel;
  state.rulerSel = null;
  refresh();
}
