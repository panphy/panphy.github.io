/* PanPhy3D app: the document and its history, and showing what changed. One of the app's parts,
   which run in the order js/app.js lists. */
import './app-kernel.js?v=20261227b';
import * as O from './objects.js?v=20261227b';
import * as G from './geom.js?v=20261227b';
import {
  HISTORY_LIMIT, MEASURE_TOOLS, MOST_OBJECTS, NONE, PICK_TOOLS, body, bodyIn, meshOf, modelBox, onBoard, payloads, selectedIds, selectedSketches, sketchOf, sketchSel,
  state, toast, view, noteGroups
} from './app-state.js?v=20261227b';
import { shownCorners, shownPlane, updateHandles } from './app-knobs.js?v=20261227b';
import { renderDims } from './app-values.js?v=20261227b';
import { endLive } from './app-live.js?v=20261227b';
import { checkMate } from './app-commands.js?v=20261227b';
import { checkFlatFaces } from './app-hollow.js?v=20261227b';
import { thinWalls, unsupported } from './app-import.js?v=20261227b';
import { setTool, showBoard, syncBoards, showCornerHints } from './app-tools.js?v=20261227b';
import { faceUpright, showUprightBoard, syncOutline } from './app-draw.js?v=20261227b';
import { savedRuler, showRuler } from './app-ruler.js?v=20261227b';
import { drawSectionPanel, sectionSync, syncCut } from './app-panels.js?v=20261227b';
import { liveValue, renderInspector } from './app-inspector.js?v=20261227b';
import { updateChrome } from './app-chrome.js?v=20261227b';
import { scheduleSave } from './app-files.js?v=20261227b';
import { closeStaleContext } from './app-context.js?v=20261227b';

// ---------- Document and history ----------

// Said once, ever, when a solid first loses its own sizes: its Size fields change their meaning.
const RESHAPED_KEY = 'panphy3d-reshaped-told';
export function tellReshaped(before, after) {
  if (!after.bodies.some((b) => !b.prim && (bodyIn(before, b.id)?.prim || { kind: 'lowpoly' }).kind !== 'lowpoly')) return;
  try {
    if (localStorage.getItem(RESHAPED_KEY) === '1') return;
    localStorage.setItem(RESHAPED_KEY, '1');
  } catch { return; }
  toast('Once a solid is reshaped, its Size card has its overall width, depth and height. Linked, typing one scales the whole object; unlinked, it stretches that way only.');
}

// The board a sweep's section is drawn on (sectionBoard in app-tools.js) is put away. What was
// drawn on it goes with it, and so do the undo steps that drew it: the model is as it was when
// the board came up. Returns the board, which says what view to go back to.
export function leaveBoard() {
  const board = state.sweepBoard;
  if (!board) return null;
  state.sweepBoard = null;
  view.setBoard(null);
  const at = state.history.indexOf(board.from);
  if (at >= 0) {
    // With nothing drawn on it, what was undone before it came up can still be redone.
    if (state.history[at + 1] !== board.later) state.history.length = at + 1;
    state.at = at;
    state.doc = board.from;
  } else state.doc = { ...state.doc, sketches: state.doc.sketches.filter((k) => board.old.has(k.id)) };
  return board;
}

// The measurements stay as they are now, whatever document next was made from, unless rulers says
// otherwise: one can be made while a command is still at work.
export function setDoc(next, record = true, rulers = state.rulers) {
  // No more objects than can be read back (MOST_OBJECTS): the command fails, and says so (run).
  // What it had selected to show as made is let go.
  if (next.bodies.length > MOST_OBJECTS && next.bodies.length > state.doc.bodies.length) {
    if (state.sel.type === 'bodies' && !state.sel.ids.every(body)) state.sel = NONE;
    throw new Error('FULL');
  }
  // While a sweep's section is drawn on its board, only what is on the board changes. A change to
  // the model itself ends that: the tick's own (the sweep, made or given its new section), or
  // any other, such as a new model. The board goes first, so the change is one step from the
  // model as it was.
  const board = state.sweepBoard;
  const kept = board && state.doc.sketches.filter((k) => board.old.has(k.id));
  if (board && !(next.bodies === state.doc.bodies && next.bed === state.doc.bed && next.name === state.doc.name && kept.every((k) => next.sketches.includes(k)))) {
    next = { ...next, sketches: next.sketches.filter((k) => board.old.has(k.id)) };
    leaveBoard();
    if (state.tool === 'section') setTool('select', false); // its tool goes with it
    view.look(board.back);
  }
  const doc = { ...withFaceColors(state.doc, O.tidied(next)), rulers }; // a group left with one object is no group
  if (record) tellReshaped(state.doc, doc);
  state.doc = doc;
  noteGroups(doc);
  if (record) {
    pushHistory(doc);
    scheduleSave();
  }
  refresh();
}

// Colors of single faces ({ [face]: '#rrggbb' } as faceColors on a body) name faces of the mesh
// they were given for, which colorsKey holds. A body whose shape has changed since has them carried
// to the faces of its new mesh (G.carryFaceColors), with those of painted solids that went into it.
// Colors whose mesh is not known (read from a file, or kept through a new kernel) are the new
// mesh's: its faces come in the same order.
let colorsKey = new WeakMap();
// A new kernel gives its shapes other numbers (recoverKernel): every body's colors are its new mesh's.
export const forgetColorMeshes = () => (colorsKey = new WeakMap());
export function ownColors(colors, key) {
  if (colors) colorsKey.set(colors, key);
  return colors;
}
export function withFaceColors(prev, doc) {
  // Most models have no face painted, and this runs at every change: nothing to carry.
  const painted = (b) => b.faceColors;
  if (!prev.bodies.some(painted) && !doc.bodies.some(painted)) return doc;
  // Colors not yet known are those of the mesh they were last shown with.
  for (const b of prev.bodies) if (b.faceColors && !colorsKey.has(b.faceColors)) ownColors(b.faceColors, b.key);
  const ids = new Set(doc.bodies.map((b) => b.id));
  const gone = prev.bodies.filter((b) => b.faceColors && !ids.has(b.id));
  // With the same objects as before, one that changed was reshaped, and a painted face no longer
  // where it was has moved (a pull, a dome). With objects gone or new (a merge, a cut in two) it
  // was buried or cut away, and no other face takes its color.
  const steady = prev.bodies.length === doc.bodies.length && prev.bodies.every((b) => ids.has(b.id));
  const before = new Map(prev.bodies.map((b) => [b.id, b]));
  const meet = (a, b) => a && b && [0, 1, 2].every((k) => a[k] <= b[k + 3] + 1e-6 && b[k] <= a[k + 3] + 1e-6);
  let changed = false;
  const bodies = doc.bodies.map((b) => {
    const mesh = meshOf(b);
    if (!mesh) return b;
    const own = b.faceColors;
    let at = own && colorsKey.get(own);
    if (own && at === undefined) ownColors(own, (at = b.key));
    const was = before.get(b.id);
    // Merged objects go into the one kept, whose shape changes.
    const into = was && was.key !== b.key ? gone.filter((g) => meet(meshOf(g)?.bbox, mesh.bbox)) : [];
    if ((!own || at === b.key) && !into.length) return b;
    const sources = into.map((g) => ({ mesh: meshOf(g), colors: g.faceColors, gone: true }));
    const from = own && at !== b.key && payloads.get(at);
    if (from) sources.unshift({ mesh: from, colors: own });
    let colors = G.carryFaceColors(sources, mesh, steady);
    if (own && at !== b.key && !from) colors = { ...own, ...(colors || {}) };
    else if (own && at === b.key) colors = { ...(colors || {}), ...own };
    changed = true;
    const { faceColors, ...rest } = b;
    return colors ? { ...rest, faceColors: ownColors(colors, b.key) } : rest;
  });
  return changed ? { ...doc, bodies } : doc;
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
  toast(`The solid changed. Select the ${{ edges: 'edge', corners: 'corner' }[s.type] || 'face'} again.`);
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
  } else if (s.type === 'face' || s.type === 'edges' || s.type === 'corners') {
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
  checkMate();
  // With nothing left to measure the Measurement or Angle tool is put away; the measurements made stay.
  if (MEASURE_TOOLS.includes(state.tool) && !O.shownBodies(state.doc).length) setTool('select', false);
  // The Note tool selects nothing: it is put away once a command selects what it made, and with nothing left to put a note on.
  if (state.tool === 'note' && (state.sel.type !== 'none' || !(O.shownBodies(state.doc).length || shownSketches().length))) setTool('select', false);
  // Shell, Offset and Dome wait for a face of the one object selected: with it gone (an Undo, a Delete) they are put away.
  if (PICK_TOOLS.includes(state.tool) && selectedIds().length !== 1) setTool('select', false);
  // Selecting anything else lets a measurement go.
  if (state.sel.type !== 'none' || !savedRuler(state.rulerSel)) state.rulerSel = null;
  showRuler();
  syncOutline();
  // One hidden with its object (an Undo, a delete) cannot stay selected, or Delete would remove it unseen.
  if (savedRuler(state.rulerSel)?.gone || savedRuler(state.rulerSel)?.hidden) state.rulerSel = null;
  syncBoards();
  if (shownBed !== state.doc.bed) {
    shownBed = state.doc.bed;
    view.setBed(shownBed);
    if (state.revolve) showBoard();
    if (state.upright) {
      showUprightBoard();
      faceUpright();
    }
  }
  showBodies();
  syncSection();
  syncCut();
  showSelection();
  closeStaleContext();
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
  // While a sweep's section is drawn, the board and what is on it are all there is to see (see
  // showBodies).
  if (state.sweepBoard) return state.doc.sketches.filter(onBoard);
  return hidden.size ? state.doc.sketches.filter((k) => !hidden.has(k.host)) : state.doc.sketches;
}

// The box around every object and drawing that is shown, or null where there is none.
export function objectsBox() {
  const drawings = shownSketches().map((k) => {
    const rim = G.rimOf(k);
    const pts = (rim.length ? rim : [[k.profile.cx || 0, k.profile.cy || 0]]).map(([u, v]) => G.fromPlane(k.plane, u, v));
    return G.unionBox(pts.map((p) => [...p, ...p]));
  });
  return G.unionBox([modelBox(), ...drawings].filter(Boolean));
}

// The solids and the drawings, as the view is to show them. A face, rounding or drawing preview
// is drawn over the solids as they were before the drag. While a sweep's section is drawn, the
// board is all there is to see: nothing of the model is in front of it or around it.
export function showBodies() {
  const shown = state.live?.steps.preview != null ? state.live.base : state.doc;
  const bodies = state.sweepBoard ? [] : O.shownBodies(shown);
  view.setBodies(bodies.map((b) => ({ id: b.id, color: b.color, faceColors: b.faceColors, payload: meshOf(b), soft: Boolean(b.mesh) })));
  view.setOverhangs(state.overhangs && !state.sweepBoard ? unsupported(shown).marks : null);
  view.setThinWalls(state.thinWalls && !state.sweepBoard ? thinWalls(shown) : null);
  showSketches();
}

function showSketches() {
  // With one shape of a combined drawing in focus, that shape is marked in place of the drawing.
  view.setSketches(shownSketches(), state.sel.part != null ? [] : selectedSketches());
}

// Selected corners marked where they are shown, and the plane they slide across round their
// middle: also at each step of a drag's preview (showLivePreview).
export function showCornerMarks() {
  const s = state.sel;
  if (s.type === 'corners') view.setSelection({ bodies: [s.bodyId], plain: true, points: shownCorners() });
  // As large as when the corners were selected (planeHalf in app-tools.js), however they move.
  const plane = state.cut ? null : shownPlane(); // the plane of a cut being set up is shown alone
  view.setCornerPlane(plane, plane?.half ?? 10);
}

export function showSelection() {
  const s = state.sel;
  const changed = liveValue() !== 0;
  const mateFrom = state.tool === 'pick-mate' && state.mate && state.mate.from;
  // The face Face to face is to move, marked while the face it meets is tapped.
  if (mateFrom) view.setSelection({ bodies: mateFrom.ids, plain: true, face: { payload: payloads.get(mateFrom.key), index: mateFrom.face } });
  else if (s.type === 'bodies') view.setSelection({ bodies: s.ids });
  else if (s.type === 'face') {
    const owner = body(s.bodyId);
    const own = owner?.key === s.key && Boolean(owner.faceColors?.[s.face]);
    view.setSelection({ bodies: [s.bodyId], plain: true, face: changed ? null : { payload: payloads.get(s.key), index: s.face, own } });
  }
  else if (s.type === 'edges') view.setSelection({ bodies: [s.bodyId], plain: true, edges: changed ? null : { payload: payloads.get(s.key), indices: s.edges } });
  else if (s.type !== 'corners') view.setSelection(null);
  showCornerMarks();
  // The corners of the object in focus are listed, and marked, ahead of a tap on one.
  showCornerHints();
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
