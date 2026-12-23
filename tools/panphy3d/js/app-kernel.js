/* PanPhy3D app: kernel calls, the life of shapes, the queue that commands run in, and Stop. One of
   the app's parts, which run in the order js/app.js lists. */
import './app-state.js?v=20261223g';
import * as THREE from 'three';
import { autosave, fontStore } from './files.js?v=20261223g';
import { STOP_STEPS, stepsToKeep } from './history-store.js?v=20261223g';
import {
  $, brepTexts, cornerLists, fresh, kernel, payloads, report, state, stepsFromMatrix, toast, view
} from './app-state.js?v=20261223g';
import { forgetColorMeshes, ownColors, refresh } from './app-document.js?v=20261223g';
import { placeBusy } from './app-sizes.js?v=20261223g';
import { clearLivePreview, slowShapes } from './app-live.js?v=20261223g';
import { endPreview } from './app-commands.js?v=20261223g';
import { checker, hollowChecks, setCheckSoon, stopChecker } from './app-hollow.js?v=20261223g';
import { builtInLoads, setInspectorKey } from './app-panels.js?v=20261223g';
import { setTool } from './app-tools.js?v=20261223g';
import { updateChrome } from './app-chrome.js?v=20261223g';
import { brepsOf, loadModel, resumeSave, shownAsSaved } from './app-files.js?v=20261223g';

// ---------- Kernel calls and shape lifetime ----------

// A display mesh the kernel has made is kept under its shape's key, and its shape is not freed
// while the command that made it is still running.
export function keep(mesh) {
  payloads.set(mesh.key, mesh);
  fresh.add(mesh.key);
  return mesh;
}

export const op = async (name, args) => keep(await kernel.call(name, args));

// How each shape that is another moved was made from it: its key -> { from, matrix }. A ruler
// end follows its object through these, and back again on Undo.
export const keyMoves = new Map();
export const keyMovedTo = new Map(); // the other way: a key -> [{ to, matrix }]
// The objects cut from each object: its id -> their ids. A ruler end on the part cut away goes with it.
export const pieces = new Map();
// Moves to shapes that are gone, and that no other was made from, lead nowhere.
function dropMoves() {
  let dropped = true;
  while (dropped) {
    dropped = false;
    for (const [to, { from }] of keyMoves) {
      if (payloads.has(to) || keyMovedTo.has(to)) continue;
      keyMoves.delete(to);
      const left = (keyMovedTo.get(from) || []).filter((one) => one.to !== to);
      if (left.length) keyMovedTo.set(from, left);
      else keyMovedTo.delete(from);
      dropped = true;
    }
  }
}
// The shape a shape was moved from, through every move that only slid or turned it, and the matrix
// from there to here: { key, matrix }. Copies of one solid have the same one.
export function movedFrom(key) {
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  for (let step = keyMoves.get(key); step; step = keyMoves.get(key)) {
    step.matrix.decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
    if (step.matrix.determinant() < 0 || scale.toArray().some((k) => Math.abs(k - 1) > 1e-9)) break;
    matrix.multiply(step.matrix);
    key = step.from;
  }
  return { key, matrix };
}
export function moved(mesh, from, matrix) {
  keyMoves.set(mesh.key, { from, matrix: matrix.clone() });
  keyMovedTo.set(from, [...(keyMovedTo.get(from) || []), { to: mesh.key, matrix: matrix.clone() }]);
  return mesh;
}

// A shape moved by a rigid matrix. The kernel only relocates it; its display mesh is the one it
// already has, moved here, since meshing a curved solid such as a revolve again is slow.
export async function placed(key, matrix) {
  const from = payloads.get(key);
  const steps = stepsFromMatrix(matrix);
  // A mirror is not a move: steps cannot say it, so it is refused, not made wrongly (see copiesOf).
  if (matrix.determinant() < 0) throw new Error('NOT_RIGID');
  if (!from) return moved(await op('xform', { key, steps }), key, matrix);
  const { key: next, bbox } = await kernel.call('place', { key, steps });
  return moved(keep(movedMesh(from, next, bbox, matrix.elements)), key, matrix);
}

// A display mesh moved by a rigid matrix (e: its sixteen numbers, a column at a time), as that of
// the shape the kernel made of it (key, bbox).
function movedMesh(from, next, bbox, e) {
  const shifted = (list, shift) => {
    const out = new Float32Array(list.length);
    for (let i = 0; i < list.length; i += 3) {
      const [x, y, z] = [list[i], list[i + 1], list[i + 2]];
      out[i] = e[0] * x + e[4] * y + e[8] * z + (shift ? e[12] : 0);
      out[i + 1] = e[1] * x + e[5] * y + e[9] * z + (shift ? e[13] : 0);
      out[i + 2] = e[2] * x + e[6] * y + e[10] * z + (shift ? e[14] : 0);
    }
    return out;
  };
  // The corners that can move, where a corner move listed them, go with the solid too, in full
  // precision: the kernel names a corner to within 1e-5 mm.
  const corners = from.corners && from.corners.map(([x, y, z]) => [0, 1, 2].map((i) => e[i] * x + e[i + 4] * y + e[i + 8] * z + e[i + 12]));
  return { ...from, key: next, bbox, positions: shifted(from.positions, true), normals: shifted(from.normals, false), edgeLines: shifted(from.edgeLines, true), ...(corners ? { corners } : {}) };
}

// The display meshes of shapes read from their saved texts, in order, not yet kept. A shape that
// is another of them in another place comes from the kernel without a mesh (load with twins):
// its mesh is the other's, moved, as a copy's is.
export async function loadShapes(texts) {
  if (!texts.length) return [];
  const meshes = await kernel.call('load', { breps: texts, twins: true });
  for (const mesh of meshes) fromText.add(mesh.key);
  return meshes.map((mesh) => {
    if (mesh.twin == null) return mesh;
    const m = mesh.m;
    const matrix = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, m[3], m[7], m[11], 1];
    return moved(movedMesh(meshes[mesh.twin], mesh.key, mesh.bbox, matrix), meshes[mesh.twin].key, new THREE.Matrix4().fromArray(matrix));
  });
}

// Shapes read back from text are meshed by the kernel, but springs, threaded rods, worms and revolved
// solids are meshed by the app itself when they are made (sweep.js), with a third of the triangles or
// fewer. Once a model has opened, such solids are made again from their sizes in the background
// (remeshFromPrims), so a model of threads is as quick to draw and drag as when it was made. Copies are
// made once and put in their places. Nothing about the model changes, and no undo step is added: the
// new shapes take the old ones' places in every step.
const fromText = new Set(); // keys of shapes read from text (loadShapes)
const MADE_AGAIN = ['coil', 'worm', 'revolve'];
// Left for later while something holds on to the model or a step of it as it is, which new shapes
// would end: a drag, a Face to face (its first tap too), a sweep's board, a tool (a stroke's Redo
// among them), the right-click menu, the number pad or a field being typed in.
const held = () => Boolean(state.live || state.mate || state.sweepBoard || state.tool !== 'select'
  || !$('menu-context')?.hidden || !$('numpad')?.hidden || document.activeElement?.matches?.('input, textarea, select'));
const HOLD_AGAIN = 1000; // ms
let remeshing = false;
export function remeshFromPrims() {
  // Not while the app is starting: it would keep the loader up (called again once it is ready).
  if (remeshing || !state.ready) return;
  remeshing = true;
  run(async () => {
    remeshing = false;
    if (held()) return void setTimeout(remeshFromPrims, HOLD_AGAIN);
    // Stop starts a new kernel, whose shapes have other numbers: nothing made after it, or
    // remapped to its keys, may stand for the old shapes. Its error ends this (run brings the
    // shapes back), as any other does for one solid, which is left as it is.
    const leftAsItIs = (error) => {
      if (lost || error?.message === 'STOPPED') throw error;
    };
    const docs = [...state.history, ...(state.clipboard ? [{ bodies: state.clipboard }] : [])];
    const todo = new Map(); // a key read from text -> its body
    for (const doc of docs) for (const b of doc.bodies) if (fromText.has(b.key) && b.prim && MADE_AGAIN.includes(b.prim.kind) && !todo.has(b.key)) todo.set(b.key, b);
    for (const key of fromText) if (!todo.has(key)) fromText.delete(key);
    if (!todo.size) return;
    const groups = new Map(); // what they are made of -> their bodies
    for (const b of todo.values()) {
      const name = JSON.stringify([b.prim.kind, b.prim.p]);
      groups.set(name, [...(groups.get(name) || []), b]);
    }
    const now = new Map(); // old key -> new
    // The same solid, as near as its two meshes can tell: its box, and its volume.
    const same = (a, b) => a && b && a.bbox.every((v, k) => Math.abs(v - b.bbox[k]) < 1e-3 + 1e-6 * Math.abs(v))
      && Math.abs(a.volume - b.volume) <= 0.02 * Math.abs(a.volume);
    for (const list of groups.values()) {
      const [first] = list;
      const at = new THREE.Matrix4().fromArray(first.prim.m);
      let mesh = null;
      try {
        mesh = await op('prim', { kind: first.prim.kind, p: first.prim.p, steps: stepsFromMatrix(at) });
      } catch (error) { leftAsItIs(error); }
      if (!same(mesh, payloads.get(first.key))) continue;
      now.set(first.key, mesh.key);
      for (const b of list.slice(1)) {
        let copy = null;
        try {
          copy = await placed(mesh.key, new THREE.Matrix4().fromArray(b.prim.m).multiply(at.clone().invert()));
        } catch (error) { // mirrored: made by itself
          leftAsItIs(error);
          try { copy = await op('prim', { kind: b.prim.kind, p: b.prim.p, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(b.prim.m)) }); } catch (again) { leftAsItIs(again); }
        }
        if (same(copy, payloads.get(b.key))) now.set(b.key, copy.key);
      }
    }
    if (lost) return;
    // Something taken up meanwhile: made again later, from the start.
    if (now.size && held()) return void setTimeout(remeshFromPrims, HOLD_AGAIN);
    for (const key of todo.keys()) fromText.delete(key);
    if (!now.size) return;
    const moved = (b) => {
      if (!now.has(b.key)) return b;
      const key = now.get(b.key);
      return { ...b, key, ...(b.faceColors ? { faceColors: ownColors({ ...b.faceColors }, key) } : {}) };
    };
    const docMap = new Map(state.history.map((doc) => [doc, doc.bodies.some((b) => now.has(b.key)) ? { ...doc, bodies: doc.bodies.map(moved) } : doc]));
    state.history = state.history.map((doc) => docMap.get(doc));
    state.doc = state.history[state.at];
    if (state.clipboard) state.clipboard = state.clipboard.map(moved);
    if (state.gapsHeld) state.gapsHeld = { ...state.gapsHeld, docs: state.gapsHeld.docs.map((doc) => docMap.get(doc) || doc), found: null };
    if (state.dragHeld) state.dragHeld.doc = docMap.get(state.dragHeld.doc) || state.dragHeld.doc;
    remapShapes(now);
    // A face, edges or corners selected are of the shape that is gone: their object stays selected.
    const s = state.sel;
    if ((s.type === 'face' || s.type === 'edges' || s.type === 'corners') && now.has(s.key)) state.sel = { type: 'bodies', ids: [s.bodyId] };
    refresh();
  });
}

// Frees every shape that no document in the history still shows.
export function collect() {
  const used = new Set(fresh);
  const docs = [...state.history, state.doc];
  if (state.live) docs.push(state.live.base);
  for (const doc of docs) for (const b of doc.bodies) used.add(b.key);
  if (state.clipboard) for (const b of state.clipboard) used.add(b.key);
  const gone = [...payloads.keys()].filter((key) => !used.has(key));
  if (!gone.length) return;
  for (const key of gone) {
    payloads.delete(key);
    brepTexts.delete(key);
    cornerLists.delete(key);
  }
  dropMoves();
  const freed = new Set(gone);
  for (const [name, check] of hollowChecks) {
    if (!freed.has(Number(name.split(':')[0]))) continue;
    check.settle(undefined);
    hollowChecks.delete(name);
  }
  kernel.call('free', { keys: gone }).catch(() => {});
}

// "Working…" in the status bar and beside what is being worked on, once a step has taken a
// moment, so it is not taken for a hang; what it is doing instead, where the command says
// (setWork), and after STILL_AFTER how long it has been at it. slowNotice starts the wait and
// returns what ends it; a command and a drag can overlap, so the label stays while either is still slow.
let slowWaits = 0;
let work = null; // what the command in progress is doing, if it says so: "Sweeping 222 edges"
export const setWork = (value) => {
  work = value;
  if (state.busy) showWork();
};
export const workText = () => `${work || 'Working'}…`;
const STILL_AFTER = 5000; // milliseconds
let busySince = 0;
let ticking = 0;
// The time is beside the words, not in them, so that a screen reader does not read out every second.
function showWork() {
  const gone = Date.now() - busySince;
  const still = gone >= STILL_AFTER;
  const text = work || !still ? workText() : 'Still working…';
  if ($('busy-text').textContent !== text) $('busy-text').textContent = text;
  $('busy-time').textContent = still ? `${Math.floor(gone / 1000)} s` : '';
  placeBusy();
}
export function slowNotice() {
  let shown = false;
  const began = Date.now();
  const timer = setTimeout(() => {
    shown = true;
    if (!slowWaits) busySince = began;
    slowWaits++;
    showBusy();
  }, 350);
  return () => {
    clearTimeout(timer);
    if (!shown) return;
    slowWaits--;
    showBusy();
  };
}
function showBusy() {
  if (state.busy === slowWaits > 0) return;
  state.busy = slowWaits > 0;
  // Stop is offered once the work has gone on for STOP_AFTER, while there is kernel work to stop.
  clearTimeout(stopTimer);
  $('btn-stop').hidden = true;
  clearInterval(ticking);
  if (state.busy) {
    ticking = setInterval(showWork, 1000);
    stopTimer = setTimeout(() => {
      $('btn-stop').hidden = !(state.ready && state.busy && !lost && !recovering && (kernel.busy() || checker));
      placeBusy();
    }, STOP_AFTER);
  }
  updateChrome();
  showWork();
}
const STOP_AFTER = 2000; // milliseconds
let stopTimer = 0;

// Commands run one after another, so two kernel operations never interleave.
export let chain = Promise.resolve();
export let busyAt = null; // where in the model a command is working, if it says so; else the selection
export const setBusyAt = (value) => (busyAt = value); // busyAt is set from another part of the app
export let failText = null; // what to say if the command in progress fails, if it says so
export const setFailText = (value) => (failText = value); // failText is set from another part of the app
export let pending = 0; // commands waiting or running: a live operation started meanwhile would undo them
export function run(task) {
  pending++;
  chain = chain.then(async () => {
    busyAt = null;
    failText = null;
    // Say so when the kernel takes a moment, as the first operation after loading does: in the
    // status bar, and beside what is being worked on, so the app is not taken to have hung.
    const done = slowNotice();
    try {
      if (lost) await recoverKernel().catch(() => {});
      await task();
    } catch (error) {
      // A command that Stop ended says so once its shapes are back; any other says what went wrong.
      if (lost) await recoverKernel().catch(() => {});
      else report(error);
      // Should this fail too, the commands after it must still run.
      try { refresh(); } catch (again) { console.error(again); }
    } finally {
      work = null; // a drag or a wall being looked for can be slow next, and is no command
      done();
      fresh.clear();
      collect();
      pending--;
      // The text of each shape now shown is asked for at once, ahead of the next command, so
      // that the model can be brought back if that command has to be stopped.
      if (!lost) brepsOf(state.history[state.at].bodies.map((b) => b.key)).catch(() => {});
    }
  });
  return chain;
}

// What else is kept by shape, once shapes have others' places (now: an old key -> its new one): slow
// shapes, the moves measurements follow, and their ends. all: every shape has a new key (after Stop),
// so what has none is gone; otherwise it is kept as it is.
function remapShapes(now, all = false) {
  const known = (key) => now.has(key);
  const to = (key) => now.get(key) ?? key;
  const slow = [...slowShapes].filter((key) => !all || known(key)).map(to);
  slowShapes.clear();
  for (const key of slow) slowShapes.add(key);
  const moves = [...keyMoves].filter(([at, { from }]) => !all || (known(at) && known(from)));
  keyMoves.clear();
  keyMovedTo.clear();
  for (const [at, { from, matrix }] of moves) moved({ key: to(at) }, to(from), matrix);
  // An outline half drawn on a face goes on (syncOutline).
  if (known(state.poly?.hostKey)) state.poly.hostKey = to(state.poly.hostKey);
  // Steps share measurements, and those changed share ends: each end is seen to once.
  const rulers = [...state.history, state.doc].flatMap((doc) => doc.rulers || []);
  for (const end of new Set([...rulers, ...(state.ruler ? [state.ruler] : [])].flatMap((r) => [r.a, r.v, r.b]))) {
    if (!end || !end.spots) continue;
    end.spots = new Map([...end.spots].filter(([key]) => !all || known(key)).map(([key, spot]) => [to(key), spot]));
    end.misses = new Set([...end.misses].filter((key) => !all || known(key)).map(to));
  }
}

// ---------- Stop ----------

// Stop, in the Working… label: the kernel is in the middle of something that cannot be told to
// end, so its worker is stopped and a new one started, which has none of the shapes. They are
// loaded again from their BREP text (recoverKernel), which is why each shape's text is asked for
// as soon as it is shown (run). Work on the second kernel (Shell's tries, a merge) is stopped
// there alone, and loses nothing.
let lost = false; // the kernel was started again, and its shapes have still to be loaded
let recovering = false; // they are on their way: Stop, which would only start that again, is not offered
export function stopWork() {
  $('btn-stop').hidden = true;
  if (checker) stopChecker(checker);
  if (!kernel.busy()) return;
  lost = true;
  kernel.restart();
  run(async () => {}); // the shapes come back even where no command was running
}

// Loads the shapes again after Stop: the model as it was at its last step, and the steps before
// it that their saved text allows (stepsToKeep, as the autosave keeps). Redo's steps are let go.
async function recoverKernel() {
  lost = false;
  recovering = true;
  const live = state.live;
  if (live) {
    try { live.steps.close(); } catch { /* already closed */ }
    clearLivePreview();
    state.live = null;
  }
  endPreview();
  let kept = false; // whether the model is back, and so may take the place of the one saved
  // A face, edges or corners selected, or a face tapped for Face to face, are kept by their
  // shape's key, which is another shape's now: the object stays selected instead.
  const s = state.sel;
  if (s.type === 'face' || s.type === 'edges' || s.type === 'corners') state.sel = { type: 'bodies', ids: [s.bodyId] };
  if (state.tool === 'pick-mate' && state.mate?.from) state.mate = {};
  try {
    // The last step whose shapes all have their text: a command stopped part-way may have left a
    // later one with a shape that is gone.
    let at = state.at;
    const whole = (doc) => doc.bodies.every((b) => brepTexts.has(b.key));
    while (at > 0 && !whole(state.history[at])) at--;
    if (!whole(state.history[at])) throw new Error('NO_TEXT');
    const steps = stepsToKeep(state.history, at, (key) => brepTexts.get(key)?.length, { steps: STOP_STEPS });
    const copied = (state.clipboard || []).filter((b) => brepTexts.has(b.key));
    const keys = [...new Set([...steps.flatMap((doc) => doc.bodies.map((b) => b.key)), ...copied.map((b) => b.key)])];
    const texts = keys.map((key) => brepTexts.get(key));
    const meshes = await loadShapes(texts);
    const now = new Map(keys.map((key, i) => [key, meshes[i].key]));
    payloads.clear();
    brepTexts.clear();
    cornerLists.clear(); // the lists are of shapes that are gone
    meshes.forEach((mesh, i) => {
      keep(mesh);
      brepTexts.set(mesh.key, texts[i]);
    });
    const board = state.sweepBoard;
    const from = board ? steps.indexOf(board.from) : -1;
    state.history = steps.map((doc) => ({ ...doc, bodies: doc.bodies.map((b) => ({ ...b, key: now.get(b.key) })) }));
    forgetColorMeshes();
    state.at = steps.length - 1;
    // The board for a sweep's section goes back to the step it came up on, or, with that one
    // gone, to the oldest there is without what was drawn on it.
    if (board && from < 0) state.history[0] = { ...state.history[0], sketches: state.history[0].sketches.filter((k) => board.old.has(k.id)) };
    if (board) board.from = state.history[Math.max(from, 0)];
    state.doc = state.history[state.at];
    state.clipboard = copied.length ? copied.map((b) => ({ ...b, key: now.get(b.key) })) : null;
    remapShapes(now, true);
    kept = true;
  } catch {
    // Stopped again meanwhile: the model is still as it was, and its shapes are asked for again.
    if (lost) return recoverKernel();
    // Without the text of what is shown, the model comes back as it was last saved.
    payloads.clear();
    brepTexts.clear();
    cornerLists.clear();
    slowShapes.clear();
    keyMoves.clear();
    keyMovedTo.clear();
    state.sweepBoard = null;
    setTool('select', false);
    view.setBoard(null);
    state.clipboard = null;
    state.doc = { ...state.doc, bodies: [], sketches: [] };
    forgetColorMeshes();
    state.history = [state.doc];
    state.at = 0;
    const saved = await autosave.load();
    while (saved && !kept) {
      try {
        lost = false;
        await loadModel(saved, false);
        state.history = [state.doc];
        kept = true;
        shownAsSaved();
      } catch {
        if (!lost) break; // nothing to bring back
      }
    }
  }
  hollowChecks.clear();
  setCheckSoon({ key: null, faces: [] });
  // The new kernel has only its own font: added ones are given again, built-in ones when next used.
  builtInLoads.clear();
  for (const { name, data } of await fontStore.load()) await kernel.call('font', { name, data }).catch(() => {});
  recovering = false;
  setInspectorKey(null);
  refresh();
  if (kept) resumeSave();
  remeshFromPrims();
  toast('Stopped. The model is as it was.');
  return undefined;
}
