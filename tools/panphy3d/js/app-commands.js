/* PanPhy3D app: the commands that add, move, size, copy, combine and remove. One of the app's
   parts, which run in the order js/app.js lists. */
import './app-live.js?v=20261227b';
import * as THREE from 'three';
import { PRIM_DEFAULTS } from './kernel-sizes.js?v=20261227b';
import { DETAIL } from './low-poly.js?v=20261227b';
import { hingeOf } from './hinge.js?v=20261227b';
import * as G from './geom.js?v=20261227b';
import * as O from './objects.js?v=20261227b';
import * as U from './units.js?v=20261227b';
import { createSweep, sectionOf, sweepOf } from './sweep-path.js?v=20261227b';
import {
  $, BOOL_OPS, COUNTS, INSPECTOR_OVER, ISO_CLEAR, MADE_NAMES, MESSAGES, MIRROR_KEEPS, NONE, PRESETS, SCALED, TEXT_DEFAULT, V,
  boardDrawings, body, bodyIn, boxOf, centerOf, coilDepth, drawnOutlines, faceLoft, h, isLine, kernel, kindName, lineSketch, loftPair, meshOf, onBoard, stackedPair, newId,
  nextColor, nextName, selectedIds, selectedSketches, shapeOf, sketchOf, sketchSel, solidName, state, stepsFromMatrix,
  revolveDrawings, roomFor, sweepPair, threaded, toast, translation, view, withBody, withSketch, lastGroup, isPart
} from './app-state.js?v=20261227b';
import { moved, movedFrom, op, placed, run, setBusyAt, setFailText, setWork } from './app-kernel.js?v=20261227b';
import { bodyForFeature, objectsBox, ownColors, refresh, select, setDoc, showSelection, shownSketches } from './app-document.js?v=20261227b';
import { setLabel, turnTarget, turnedDrawings, updateHandles } from './app-knobs.js?v=20261227b';
import { edgeSize, renderDists, shiftedSketch, withShown } from './app-values.js?v=20261227b';
import { fitKind, fitsLinked, fittingSet, scaleFromCorner } from './app-sizes.js?v=20261227b';
import { endLive } from './app-live.js?v=20261227b';
import { combined, framedAlong } from './app-hollow.js?v=20261227b';
import { addHinge } from './app-hinge.js?v=20261227b';
import { addFaceText, addWrappedText } from './app-import.js?v=20261227b';
import { closeBoard, sectionBoard, setTool } from './app-tools.js?v=20261227b';
import { hover, hoverPos } from './app-gestures.js?v=20261227b';
import { dropStrokes, polyClose } from './app-draw.js?v=20261227b';
import { deleteRuler, showRuler } from './app-ruler.js?v=20261227b';
import {
  fontKnown, fontReady, lastFont, numField, setInspectorKey, syncs, textOp
} from './app-panels.js?v=20261227b';
import {
  card, drawName, liveValue, readings, renderInspector, segmented
} from './app-inspector.js?v=20261227b';

// ---------- Commands ----------

const LANDING_GAP = 5; // millimeters kept between a new solid and what is already on the bed

// Half the width and depth of a primitive's footprint.
export function primHalf(kind, p) {
  if (kind === 'box') return [p.w / 2, p.d / 2];
  if (kind === 'rack') return [(Math.round(p.teeth) * Math.PI * p.module) / 2, p.w / 2];
  if (kind === 'hinge') return [p.length / 2, hingeOf(p).reach + p.leaf];
  if (kind === 'gear') return Array(2).fill((p.module * (Math.round(p.teeth) + 2)) / 2);
  const r = kind === 'torus' ? (p.dia + p.tube) / 2 : p.dia / 2;
  return [r, r];
}

// Where a new solid of footprint ±hw by ±hd lands: at near (by default under the middle of the
// view) if that is clear of everything and on the bed, or else at the nearest clear spot on a
// 5 mm grid that is on the bed. Where none is, near stays if it is clear, or the nearest clear
// spot off the bed is used. grid false: the spots are whole 5 mm steps away from near instead,
// so a copy keeps the alignment of what it copies. level: only spots left or right of near, so
// it stays level with it front to back (a matching nut with the axis of its rod).
export function landingSpot(hw = 10, hd = 10, near = null, grid = true, level = false) {
  const bed = state.doc.bed;
  const boxes = state.doc.bodies.map((b) => meshOf(b).bbox);
  const free = (box, x, y) => x + hw + LANDING_GAP <= box[0] || x - hw - LANDING_GAP >= box[3]
    || y + hd + LANDING_GAP <= box[1] || y - hd - LANDING_GAP >= box[4];
  // What is in the way at one spot is mostly in the way at the next, so it is asked first: with
  // thousands of objects on the bed the search for a place took seconds.
  let inWay = null;
  const clear = (x, y) => {
    if (inWay && !free(inWay, x, y)) return false;
    inWay = boxes.find((box) => !free(box, x, y)) || null;
    return !inWay;
  };
  const fits = (x, y) => Math.abs(x) + hw <= bed.w / 2 + 1e-6 && Math.abs(y) + hd <= bed.d / 2 + 1e-6;
  if (near && clear(near[0], near[1]) && fits(near[0], near[1])) return near;
  const onBed = (value, half) => Math.max(-half, Math.min(half, G.snapTo(value, 5)));
  const cx = near && !grid ? near[0] : onBed(near ? near[0] : view.cam.target.x, bed.w / 2);
  const cy = near && !grid ? near[1] : onBed(near ? near[1] : view.cam.target.y, bed.d / 2);
  // Rings of grid points spread out from the start; the nearest clear point of the first ring
  // that has one wins. A spot off the bed is kept only in case nothing on it is clear, and once the
  // rings are past the bed (onBedTo) and further out than it, the nearest there is has been found.
  let off = null;
  const onBedTo = 2 * hw <= bed.w + 1e-6 && 2 * hd <= bed.d + 1e-6 ? Math.max(Math.abs(cx) + bed.w / 2 - hw, Math.abs(cy) + bed.d / 2 - hd) / 5 + 1 : 0;
  const rings = Math.ceil((bed.w + bed.d + 2 * (hw + hd)) / 5);
  for (let ring = 0; ring <= rings; ring++) {
    let best = null;
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring || (level && j !== 0)) continue;
        const x = cx + 5 * i;
        const y = cy + 5 * j;
        if (!clear(x, y)) continue;
        const spot = { x, y, d: Math.hypot(i, j) };
        if (fits(x, y)) {
          if (!best || spot.d < best.d) best = spot;
        } else if (!off || spot.d < off.d - 1e-9) off = spot;
      }
    }
    if (best) return [best.x, best.y];
    if (off && ring > Math.max(off.d, onBedTo)) break;
  }
  if (near && clear(near[0], near[1])) return near;
  return off ? [off.x, off.y] : [cx, cy];
}

export function addSolid(part) {
  if (part === 'hinge') return addHinge();
  const [kind, sizes] = PRESETS[part] || [part, PRIM_DEFAULTS[part]];
  return run(async () => {
    endLive();
    setTool('select', false);
    const p = { ...sizes };
    const [x, y] = landingSpot(...primHalf(kind, p));
    setBusyAt([x, y, 10]);
    const m = translation(x, y, 0);
    const mesh = await op('prim', { kind, p, steps: stepsFromMatrix(m) });
    const made = { id: newId(), name: nextName(solidName(part)), color: nextColor(), key: mesh.key, prim: { kind, p, m: m.toArray() } };
    state.sel = { type: 'bodies', ids: [made.id] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
  });
}

// The part that fits a threaded rod or hole (matchingPart in geom.js), with the clearance a new
// hole or ISO rod has, and no longer than a rod can be; null for any other object.
export function matchOf(b) {
  const part = b && b.prim && !b.mesh ? G.matchingPart(b.prim, b.prim.p.iso ? ISO_CLEAR : PRIM_DEFAULTS.tapped.clear) : null;
  if (part && part.kind === 'coil') part.p.turns = Math.min(COUNTS.turns[1], part.p.turns);
  return part;
}

// A new object of a part standing on the bed beside a box (its right side, or the nearest clear
// spot from there), named for what it is. level: the y it keeps, wherever it goes along x.
export async function besideBox(box, { kind, p }, level = null) {
  const [hw, hd] = primHalf(kind, p);
  const [x, y] = landingSpot(hw, hd, [box[3] + LANDING_GAP + hw, level ?? (box[1] + box[4]) / 2], false, level != null);
  const m = translation(x, y, 0);
  const mesh = await op('prim', { kind, p, steps: stepsFromMatrix(m) });
  return { id: newId(), name: nextName(solidName(shapeOf({ kind, p }))), color: nextColor(), key: mesh.key, prim: { kind, p, m: m.toArray() } };
}

// A threaded hole for the selected threaded rod, or a rod for the selected hole, beside it.
export function addMatching(id = selectedIds()[0]) {
  return run(async () => {
    endLive();
    const b = body(id);
    const part = matchOf(b);
    if (!part) return undefined;
    setFailText(`The matching ${part.kind === 'tapped' ? 'hole' : 'rod'} could not be made.`);
    // Level with the rod's or hole's axis, however much is beside it.
    const made = await besideBox(meshOf(b).bbox, part, G.axisMiddle(b.prim)?.[1]);
    state.sel = { type: 'bodies', ids: [made.id] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
    return undefined;
  });
}

// Text is made first, since its footprint depends on the words, then moved to a clear spot.
// words: what the Text box asked for; new text starts with the last words typed there.
export let lastWords = TEXT_DEFAULT.text;
export function addText(words = lastWords) {
  lastWords = words;
  if (state.sel.type === 'face' && state.sel.planar) return addFaceText(state.sel, words);
  if (state.sel.type === 'face') return addWrappedText(state.sel, words);
  return run(async () => {
    endLive();
    setTool('select', false);
    const p = { ...TEXT_DEFAULT, text: words, font: lastFont };
    if (!(await fontReady(p.font))) p.font = '';
    let mesh;
    try {
      mesh = await textOp(p, (q) => op('prim', { kind: 'text', p: q, steps: [] }));
    } catch (error) {
      if (error.message === 'BAD_TEXT') return toast('Some letters in this font overlap themselves, so they cannot be made into a solid. Try another font.');
      if (error.message === 'NO_GLYPH') return toast(MESSAGES.NO_GLYPH);
      return toast('The lettering could not be loaded. Check the connection and try again.');
    }
    const box = mesh.bbox;
    const [x, y] = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2);
    const m = translation(x, y, 0);
    mesh = await placed(mesh.key, m);
    const made = { id: newId(), name: nextName('Text'), color: nextColor(), key: mesh.key, prim: { kind: 'text', p, m: m.toArray() } };
    state.sel = { type: 'bodies', ids: [made.id] };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
    return undefined;
  });
}

// more: what else the drawing has, such as `axis` for one beside the Revolve axis. outline: what it
// was closed from (drawnOutlines).
export function addSketch(plane, profile, host, more = {}, outline = null) {
  return run(async () => {
    endLive();
    setFailText('That drawing could not be made.');
    const sketch = await withShown({ id: newId(), plane, profile, host, ...more });
    if (outline) drawnOutlines.set(sketch, outline);
    state.sel = { type: 'sketch', id: sketch.id };
    // The drawing is in the document before the tool is put down, so that the Revolve board it
    // may be on stays up.
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, sketch] });
    // Drawn on the bed or a board turned square to the view: the plane stays chosen and the view
    // stays as it is, until the plane is let go (showUpright). On the Revolve board, Revolve stays
    // on (resume) with the tool put down, as a plane does, until Esc or its tile puts it away.
    if (state.upright) state.upright.kept = true;
    setTool('select', false, state.tool === 'revolve' ? 'revolve' : null);
    showSelection();
  });
}

// Applies a rigid transform to each body; matrixFor(body), or what it promises, may be null to leave one alone.
export function transformEach(ids, matrixFor) {
  return run(async () => {
    endLive();
    setFailText('That move did not work on this shape.');
    const gone = new Map(); // an object's id -> { matrix, key, prim } it has moved to
    for (const id of ids) {
      const b = body(id);
      const matrix = b && await matrixFor(b);
      if (!matrix || !stepsFromMatrix(matrix).length) continue;
      const { key } = await placed(b.key, matrix);
      gone.set(id, { matrix, key, prim: movedPrim(b, matrix) });
    }
    if (!gone.size) return;
    // A drawing on one of an object's faces goes with it.
    setDoc({ ...state.doc,
      bodies: state.doc.bodies.map((b) => (gone.has(b.id) ? { ...b, key: gone.get(b.id).key, prim: gone.get(b.id).prim } : b)),
      sketches: state.doc.sketches.map((k) => (gone.has(k.host) ? { ...k, plane: movedPlane(k.plane, gone.get(k.host).matrix) } : k)) });
  }).finally(() => {
    endPreview();
    if (hoverPos) hover(hoverPos);
  });
}

// ---------- Face to face ----------

// state.mate, while the Face to face tool (pick-mate) is on: {} until the face to move is tapped,
// then { from: { id, ids, key, face, n } } (ids: the object and its group, which move together),
// or, for a drawing to set on a face, { from: { sketchId, sketch } }: the drawing's back is the
// face that meets (drawingFrame), and it comes to lie on the face, which then carries it (host).
// Once the second face is tapped: { from, to, ids, base, opts, doc }, where base is the document
// before the move and doc the one the move made. Every change of the options is made again from
// base, so nothing drifts and no change counts twice; the Inspector offers them while the
// document is still doc and the objects are still selected (mateShown).
const MATE_START = { gap: 0, center: true, spin: 0 };
export const SPIN_MAX = 180; // degrees either way a Face to face spin goes
// A drawing that can be set on a face: a flat one, not on a round face, beside a Revolve axis or
// on a sweep's board.
const mateDrawing = (k) => Boolean(k) && !k.wrap && !k.axis && !onBoard(k);
// A drawing as the face Face to face sets down (faceFrame's shape): its middle, its back (the way
// it faces the face it meets), its longest straight side and its straight sides, in the world.
function drawingFrame(k) {
  const lines = G.straightSides(k.profile).map((side) => side.map((p) => G.fromPlane(k.plane, ...p)));
  let e = null;
  let longest = 0;
  for (const [a, b] of lines) {
    const d = G.vec.sub(b, a);
    if (G.vec.len(d) > longest + 1e-9) [longest, e] = [G.vec.len(d), G.vec.unit(d)];
  }
  return { c: G.fromPlane(k.plane, ...G.sketchCenter(k)), n: G.vec.mul(k.plane.n, -1), e: e || k.plane.x, lines };
}
// The drawing of a Face to face, as the options in base have it set on the face (matrix).
const matedDrawing = (m, matrix) => {
  const k = m.base.sketches.find((one) => one.id === m.from.sketchId);
  return k && { ...k, plane: movedPlane(k.plane, matrix), host: m.to.id };
};
export function faceToFaceTool() {
  endLive();
  const on = state.tool === 'pick-mate';
  const s = state.sel;
  setTool(on ? 'select' : 'pick-mate');
  state.mate = on ? null : {};
  // A flat face already selected is the face to move, so only the face it meets is left to tap;
  // so is one drawing that can be set on a face.
  const k = !on && s.type === 'sketch' && s.part == null && sketchOf(s.id);
  if (mateDrawing(k)) state.mate.from = { sketchId: k.id, sketch: k };
  const b = !on && s.type === 'face' && s.planar && body(s.bodyId);
  if (b && O.isFree(b) && !b.mesh) {
    const ids = O.matesOf(state.doc, b.id).filter((id) => O.isFree(body(id)));
    if (!ids.some((id) => body(id).mesh)) {
      state.mate.from = { id: b.id, ids, key: b.key, face: s.face, n: s.n };
      state.sel = { type: 'bodies', ids };
    }
  }
  refresh();
}
// Whether the object to move, and its group, are still as they were when its face was tapped.
const mateHolds = (from) => (from.sketchId != null ? sketchOf(from.sketchId) === from.sketch
  : body(from.id)?.key === from.key && from.ids.every((id) => body(id) && O.isFree(body(id))));
// Anything else done to it before the second face is tapped (an Undo, a nudge, a delete) lets the
// face go, for another to be tapped.
export function checkMate() {
  if (state.tool === 'pick-mate' && state.mate?.from && !mateHolds(state.mate.from)) state.mate = {};
}
export function mateShown() {
  const m = state.mate;
  const s = state.sel;
  // While the objects are being put down the card stays as it is, so the field or the slider in use
  // keeps its focus: rebuilt, it lost it, and the next arrow key moved the objects instead.
  if (m && m.placing) return m;
  if (!m || !m.doc) return null;
  if (m.doc === state.doc && m.from.sketchId != null && s.type === 'sketch' && s.id === m.from.sketchId && s.part == null) return m;
  if (m.doc === state.doc && s.type === 'bodies' && s.ids.length === m.ids.length && s.ids.every((id) => m.ids.includes(id))) return m;
  state.mate = null;
  return null;
}

// A tap with Face to face on: hit is what view.pick found there, drawn the drawing view.pickSketch
// found (a drawing tapped first is the one set on the face tapped next).
export function mateTap(hit, drawn = null) {
  const mate = state.mate || (state.mate = {});
  if (!mate.from && drawn && !(hit && hit.distance < drawn.distance - 0.1)) {
    const k = sketchOf(drawn.id);
    if (k && k.host != null && body(k.host)?.locked) return void toast(`${body(k.host).name} is locked. Unlock it in the Objects list to move what is drawn on it.`);
    if (!mateDrawing(k)) return void toast(k?.wrap ? 'A drawing on a round face stays on it. Tap a flat face or another drawing.' : 'That drawing cannot be set on a face. Tap another.');
    mate.from = { sketchId: k.id, sketch: k };
    state.sel = sketchSel([k.id]);
    return void refresh();
  }
  const b = hit && body(hit.id);
  if (!b) {
    // A tap beside the model puts the tool away.
    state.mate = null;
    setTool('select');
    return void refresh();
  }
  if (b.mesh) return void toast(`${b.name} is an imported mesh, which has no flat faces to choose. Tap a face of another object.`);
  if (!hit.planar) return void toast('Tap a flat face.');
  const rough = hit.normal.toArray();
  if (!mate.from) {
    if (b.locked) return void toast(`${b.name} is locked. Unlock it in the Objects list to move it.`);
    const ids = O.matesOf(state.doc, b.id).filter((id) => O.isFree(body(id)));
    if (ids.some((id) => body(id).mesh)) return void toast(`${b.name} is grouped with an imported mesh, which cannot be turned this way.`);
    mate.from = { id: b.id, ids, key: b.key, face: hit.face, n: rough };
    state.sel = { type: 'bodies', ids };
    return void refresh();
  }
  if (mate.from.sketchId == null && mate.from.ids.includes(b.id)) return void toast('Tap a face of another object.');
  if (mate.from.sketchId != null && b.locked) return void toast(`${b.name} is locked. Unlock it in the Objects list to draw on it.`);
  state.mate = { from: mate.from, to: { id: b.id, key: b.key, face: hit.face, n: rough }, ids: mate.from.ids || [], base: state.doc, opts: { ...MATE_START } };
  setTool('select', false);
  return void placeMate();
}

// A Spin or a Gap not yet placed, shown on the model while it is dragged or typed (patch: { spin }
// or { gap }): the objects moved there from where the last placing left them, with no kernel
// work, and the value beside them. Near an angle where a straight edge of the face set down runs
// the same way as one of the other face's, a spin catches there (within reach degrees, SPIN_CATCH
// unless the slider says how far its pointer goes in a few pixels) and the nearest such pair of
// edges is drawn. Caught by a drag, it holds there until the spin asked for is half as far again
// beyond the reach, so the lined-up edges stay to be seen: a pixel of the slider is more than a
// degree. The spin the drag starts at (the one placed) is never held, or a drag that starts lined
// up would stick there. Gives
// the value shown, which the slider places when it is let go and the field when it is left
// (setMate); null puts the objects back.
const SPIN_CATCH = 1.5;
export function previewMate(patch, reach = SPIN_CATCH, hold = false) {
  const m = mateShown();
  if (!m || !m.exact || !m.applied) return null;
  if (!patch) {
    m.spinHeld = null;
    // Let go of as they are being placed, the objects stay where they are shown until they are.
    if (m.waiting) return null;
    endPreview();
    if (m.from.sketchId != null) view.setSketches(shownSketches(), selectedSketches());
    setLabel(null);
    view.setParallel(null);
    return null;
  }
  const spinning = 'spin' in patch;
  const drawing = m.from.sketchId != null;
  const opts = { ...m.opts, ...patch, ...(drawing ? { gap: 0 } : {}) };
  const { from, to } = m.exact;
  const n = G.vec.unit(to.n);
  const u = G.vec.unit(G.vec.cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = G.vec.cross(n, u);
  const angleOf = (d) => Math.atan2(G.vec.dot(d, v), G.vec.dot(d, u));
  const placeAt = (deg) => new THREE.Matrix4().fromArray(G.faceToFace({ ...m.exact, ...opts, spin: deg }));
  const movedLines = (matrix) => (from.lines || []).map((line) => line.map((p) => V(p).applyMatrix4(matrix).toArray()));
  // The turn, in degrees, that brings each edge of the face set down to run the same way as each
  // of the other face's: the nearest of them, either way.
  const nearest = (matrix) => {
    let best = null;
    for (const [a, b] of movedLines(matrix)) {
      for (const [c, d] of to.lines || []) {
        let turn = ((angleOf(G.vec.sub(d, c)) - angleOf(G.vec.sub(b, a))) * 180) / Math.PI;
        turn -= 180 * Math.round(turn / 180);
        const middle = (p, q) => p.map((x, k) => (x + q[k]) / 2);
        const apart = G.vec.len(G.vec.sub(middle(a, b), middle(c, d)));
        if (!best || Math.abs(turn) < Math.abs(best.turn) - 1e-9 || (Math.abs(Math.abs(turn) - Math.abs(best.turn)) < 1e-9 && apart < best.apart)) best = { turn, apart, mine: [a, b], theirs: [c, d] };
      }
    }
    return best;
  };
  let spin = opts.spin || 0;
  let matrix = placeAt(spin);
  let parallel = false;
  if (spinning) {
    if (!hold || (m.spinHeld != null && Math.abs(spin - m.spinHeld) > 1.5 * reach)) m.spinHeld = null;
    if (m.spinHeld != null) {
      spin = m.spinHeld;
      matrix = placeAt(spin);
    }
    let near = nearest(matrix);
    if (near && Math.abs(near.turn) <= reach && Math.abs(spin + near.turn) <= SPIN_MAX + 1e-9) {
      spin = Math.round((spin + near.turn) * 1e6) / 1e6;
      matrix = placeAt(spin);
      near = nearest(matrix);
    }
    parallel = Boolean(near) && Math.abs(near.turn) < 1e-6;
    if (hold && parallel && Math.abs(spin - (m.opts.spin || 0)) > 1e-6) m.spinHeld = spin;
    view.setParallel(parallel ? [...near.mine.flat(), ...near.theirs.flat()] : null);
  }
  let middle;
  if (drawing) {
    const moved = matedDrawing(m, matrix);
    view.setSketches(shownSketches().map((k) => (k.id === moved.id ? moved : k)), [moved.id]);
    middle = V(G.fromPlane(moved.plane, ...G.sketchCenter(moved)));
  } else {
    const delta = matrix.multiply(m.applied.clone().invert());
    showPreview(m.ids, delta);
    updateHandles();
    middle = centerOf(m.ids).applyMatrix4(delta);
  }
  setLabel(spinning ? `${G.fmt(spin, 1)}°${parallel ? ' ∥' : ''}` : `Gap ${U.length(opts.gap)}`, () => {
    const at = view.toScreen(middle);
    return { x: at.x, y: at.y - 56 };
  });
  return spinning ? spin : opts.gap;
}

// Changes an option of the placed move (gap, center or spin, in degrees) and makes it again.
export function setMate(patch) {
  const m = mateShown();
  if (!m) return undefined;
  m.opts = { ...m.opts, ...patch };
  m.waiting = (m.waiting || 0) + 1;
  return placeMate().finally(() => { m.waiting--; });
}

// Turns and moves the objects of state.mate from where they were (in base) by the options.
function placeMate() {
  const m = state.mate;
  return run(async () => {
    endLive();
    if (state.mate !== m) return;
    // A command that was still waiting when the second face was tapped, or when an option changed,
    // has run by now: what it did to the rest of the model is kept.
    if (m.doc ? m.doc !== state.doc : m.base !== state.doc) {
      if (m.doc || !mateHolds(m.from) || body(m.to.id)?.key !== m.to.key) {
        state.mate = null;
        toast('The solid changed. Tap the faces again.');
        return;
      }
      m.base = state.doc;
    }
    setFailText('Those faces could not be brought together.');
    const drawing = m.from.sketchId != null;
    if (!m.exact) {
      const start = drawing && m.base.sketches.find((k) => k.id === m.from.sketchId);
      const [from, to] = await Promise.all([
        drawing ? (start ? drawingFrame(start) : null) : kernel.call('faceFrame', { key: m.from.key, face: m.from.face, n: m.from.n }),
        kernel.call('faceFrame', { key: m.to.key, face: m.to.face, n: m.to.n })
      ]);
      if (!from || !to) throw new Error('FAILED');
      // The end of a threaded rod, or of another part that turns about an axis, is centered on the axis.
      const primOf = (id) => bodyIn(m.base, id)?.prim;
      m.exact = { from: drawing ? from : G.axisOnFace(primOf(m.from.id), from), to: G.axisOnFace(primOf(m.to.id), to) };
    }
    const matrix = new THREE.Matrix4().fromArray(G.faceToFace({ ...m.exact, ...m.opts, ...(drawing ? { gap: 0 } : {}) }));
    let doc = m.base;
    if (drawing) doc = withSketch(doc, m.from.sketchId, matedDrawing(m, matrix));
    for (const id of m.ids) {
      const b = bodyIn(m.base, id);
      const made = stepsFromMatrix(matrix).length ? await placed(b.key, matrix) : { key: b.key };
      doc = withBody(doc, id, { key: made.key, prim: movedPrim(b, matrix) });
      doc = withHosted(doc, id, (k) => ({ ...k, plane: movedPlane(k.plane, matrix) }));
    }
    if (state.mate !== m) return;
    state.sel = drawing ? sketchSel([m.from.sketchId]) : { type: 'bodies', ids: m.ids };
    m.placing = true;
    // However often it is adjusted, the move is one undo step, as a pull is: the step that the
    // last placing made gives way to this one.
    if (m.doc && state.at > 0 && state.history[state.at] === m.doc) state.at--;
    // A spin previewed on the slider gives way to the objects placed there, in the same frame.
    endPreview();
    setLabel(null);
    view.setParallel(null);
    try {
      setDoc(doc);
    } finally {
      m.placing = false;
    }
    m.doc = state.doc;
    m.applied = matrix;
    renderInspector();
    // On a tablet the Inspector slides over the model; it comes out for the first placing, as
    // that is where the placing is adjusted.
    if (!m.shown && matchMedia(INSPECTOR_OVER).matches && !document.body.classList.contains('show-inspector')) $('btn-show-inspector').click();
    m.shown = true;
  }).finally(() => {
    // A placing that failed puts back the spin it was asked for, if that was shown.
    if (state.previewIds.length && state.mate === m) {
      endPreview();
      setLabel(null);
      view.setParallel(null);
    }
  });
}

// Objects shown where a drag has them go, and the measurements on them with them.
export function showPreview(ids, matrix) {
  state.previewM = matrix;
  state.previewIds = ids;
  view.previewTransform(ids, matrix);
  showRuler();
  renderDists();
}

// Objects shown where a drag has them go back to where they are.
export function endPreview() {
  state.previewM = null;
  state.previewIds = [];
  view.previewTransform([], null);
  showRuler();
  renderDists();
  updateHandles();
}

export function movedPlane(plane, matrix) {
  const turned = (dir) => V(dir).transformDirection(matrix).toArray().map((value) => Math.round(value * 1e9) / 1e9);
  return { o: V(plane.o).applyMatrix4(matrix).toArray(), x: turned(plane.x), n: turned(plane.n) };
}

export const transformBodies = (ids, matrix) => transformEach(ids, () => matrix);

// Each object comes down by itself, and a group as one, so that its objects stay as they are put
// together. How far is worked out when the move runs.
export function dropToBed() {
  const ids = selectedIds();
  let lows = null; // a group -> its lowest point
  return transformEach(ids, (b) => {
    if (!lows) {
      lows = new Map();
      for (const one of ids.map(body).filter((each) => each?.group)) lows.set(one.group, Math.min(lows.get(one.group) ?? Infinity, meshOf(one).bbox[2]));
    }
    return translation(0, 0, -(b.group ? lows.get(b.group) : meshOf(b).bbox[2]));
  });
}

// Place on the bed: with a flat face selected, the object (and its group, which moves with it) is
// turned about its middle so that face looks straight down, by the least turn, and set on the bed
// on it; otherwise what is selected comes down (dropToBed). The face's way is the kernel's exact
// one where it has it (faceFrame, as for Face to face), so the face lies flat on the bed.
export async function placeOnBed() {
  const s = state.sel;
  if (!(s.type === 'face' && s.planar)) return dropToBed();
  const b = body(s.bodyId);
  if (!b || !O.isFree(b)) return undefined;
  const ids = O.matesOf(state.doc, b.id).filter((id) => O.isFree(body(id)));
  let n = s.n;
  if (!b.mesh) {
    try {
      const frame = await kernel.call('faceFrame', { key: b.key, face: s.face, n: s.n });
      if (frame && frame.n) n = frame.n;
    } catch { /* the face's way as it is drawn */ }
  }
  if (body(b.id)?.key !== b.key) return undefined; // it changed meanwhile
  const turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(n).normalize(), new THREE.Vector3(0, 0, -1)));
  const [x0, y0, z0, x1, y1, z1] = boxOf(ids);
  const middle = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const about = translation(...middle).multiply(turn).multiply(translation(...middle.map((v) => -v)));
  // As low as the turned objects reach, from their points.
  let low = Infinity;
  const p = new THREE.Vector3();
  for (const id of ids) {
    const at = meshOf(body(id)).positions;
    for (let i = 0; i < at.length; i += 3) low = Math.min(low, p.set(at[i], at[i + 1], at[i + 2]).applyMatrix4(about).z);
  }
  const matrix = translation(0, 0, -low).multiply(about);
  state.sel = { type: 'bodies', ids };
  return transformEach(ids, () => matrix);
}

// Why a gear or a threaded hole cannot be made with these sizes, or nothing (as in kernel-prims.js: the teeth reach
// 1.25 modules in below the pitch line).
const GEAR_ISSUES = {
  tapped: (p) => (!p.iso && p.wire >= p.pitch ? 'The thread must be narrower than the pitch, or the turns would touch.'
    : p.dia / 2 - G.threadProfile({ dia: p.thread, wire: p.wire, pitch: p.pitch, iso: p.iso, grow: p.clear }).high < 1 ? 'The wall round the thread is too thin: make the block wider, or the thread smaller.' : ''),
  gear: (p) => (p.bore / 2 >= (p.module * Math.round(p.teeth)) / 2 - 1.25 * p.module - 0.5 ? 'The bore reaches the teeth: make it smaller, or the gear bigger.' : ''),
  rack: (p) => (p.h - 2.25 * p.module < 0.5 ? `The teeth are ${U.length(2.25 * p.module)} deep: make the rack taller, or the module smaller.` : ''),
  worm: (p) => (p.bore / 2 >= p.dia / 2 - 2.25 * p.module - 0.5 ? (p.bore > 0 ? 'The bore reaches the thread: make it smaller, or the worm wider.' : 'The thread is too deep for this diameter: make the worm wider, or the module smaller.') : '')
};

// The sizes that decide whether parts fit (fitKind): typing one, with the link on, scales the
// whole set of parts that fit, as a corner knob does, about the middle of the typed part's base.
const FIT_SIZES = { gear: ['module'], rod: ['dia', 'wire', 'pitch'], hole: ['thread', 'wire', 'pitch'] };

// name: a size's name, with its value; or what is new in several sizes at once, { name: value },
// where undefined takes one out. after(doc): what else changes in the document with it.
export function setPrim(id, name, value, edge = null, after = (doc) => doc) {
  const own = !edge && body(id);
  const fitting = own && own.prim && fitKind(own.prim);
  const old = fitting && own.prim.p[name];
  if (fitting && fitsLinked && FIT_SIZES[fitting].includes(name) && old > 0 && value > 0 && value !== old) {
    const set = fittingSet(own);
    if (set.length > 1) {
      const [x0, y0, z0, x1, y1] = meshOf(own).bbox;
      return scaleFromCorner(set.map((one) => one.id), value / old, [(x0 + x1) / 2, (y0 + y1) / 2, z0]);
    }
  }
  return run(async () => {
    endLive();
    const b = edge ? bodyForFeature(edge) : body(id);
    if (!b || !b.prim) return;
    const p = typeof name === 'object' ? Object.fromEntries(Object.entries({ ...b.prim.p, ...name }).filter(([, one]) => one !== undefined)) : { ...b.prim.p, [name]: value };
    setFailText('A solid cannot be made with those sizes.');
    if (b.prim.kind === 'torus' && p.tube >= p.dia) {
      toast('The tube must be thinner than the ring.');
      return renderInspector();
    }
    // An ISO rod's thread follows from its pitch alone; it is too deep only when nothing is left.
    if (b.prim.kind === 'coil' && p.iso && threaded(p)) {
      if (!(G.threadProfile({ dia: p.dia, pitch: p.pitch, iso: true, grow: -(p.clear || 0) }).low > 0.2)) {
        toast('The thread is too deep for this diameter: make the rod wider, or the pitch or clearance smaller.');
        return renderInspector();
      }
    } else if (b.prim.kind === 'coil' && (p.wire >= p.pitch || coilDepth(p) * 2 >= p.dia)) {
      toast(p.wire >= p.pitch ? 'The wire must be thinner than the pitch, or the turns would touch.' : 'The wire reaches past the middle: make it thinner or the coil wider.');
      return renderInspector();
    }
    const gearIssue = GEAR_ISSUES[b.prim.kind] && GEAR_ISSUES[b.prim.kind](p);
    if (gearIssue) {
      toast(gearIssue);
      return renderInspector();
    }
    if (b.prim.kind === 'text' && fontKnown(p.font) && !(await fontReady(p.font))) {
      toast(`The font ${p.font} could not be loaded. Check the connection and try again.`);
      return renderInspector();
    }
    let mesh;
    try {
      const make = (q) => op('prim', { kind: b.prim.kind, p: q, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(b.prim.m)) });
      mesh = await (b.prim.kind === 'text' ? textOp(p, make) : make(p));
    } catch (error) {
      if (b.prim.kind === 'loft' || b.prim.kind === 'sweep') {
        toast((error.message !== 'FAILED' && MESSAGES[error.message]) || `This ${b.prim.kind} cannot be made that size.`);
        return renderInspector();
      }
      if (b.prim.kind !== 'revolve' && b.prim.kind !== 'text') throw error;
      const missing = b.prim.kind === 'text' && !fontKnown(p.font);
      toast(missing ? `Add the font ${p.font} to change this text.`
        : error.message === 'NO_GLYPH' ? MESSAGES.NO_GLYPH
        : b.prim.kind === 'text' ? 'Some letters in this font overlap themselves, so they cannot be made into a solid. Try another font.'
          : 'That angle cannot be made from this outline.');
      return renderInspector();
    }
    // A sweep is made about its path, so one resting on the bed is set down on it again when its
    // section grows or shrinks.
    let { m } = b.prim;
    if (b.prim.kind === 'sweep' && Math.abs(meshOf(b).bbox[2]) < 1e-6 && Math.abs(mesh.bbox[2]) > 1e-6) {
      const down = translation(0, 0, -mesh.bbox[2]);
      mesh = await placed(mesh.key, down);
      m = down.multiply(new THREE.Matrix4().fromArray(m)).toArray();
    }
    // A measurement's ends go with a size that stretches the whole solid.
    const grown = primScale(b.prim.kind, b.prim.p, p);
    if (grown) {
      const home = new THREE.Matrix4().fromArray(b.prim.m);
      moved(mesh, b.key, home.clone().multiply(new THREE.Matrix4().makeScale(...grown)).multiply(home.clone().invert()));
    }
    setDoc(after(reseated(withBody(state.doc, id, { key: mesh.key, prim: { ...b.prim, p, m } }), id, meshOf(b), mesh)));
  });
}

// How far a primitive grows along each of its own directions, about its own origin, when its sizes
// change from p to q and every point of it has one place to go: a box's sizes, a sphere's
// diameter, a height, and a base diameter whose top keeps its share of it. null for any other
// change (a taper, a count), where a measurement stays where it is.
const TAPERED = (p, q) => {
  const k = q.dia / p.dia;
  return Math.abs((q.top ?? q.dia) - (p.top ?? p.dia) * k) < 1e-9 ? [k, k, q.h / p.h] : null;
};
const PRIM_SCALES = {
  box: [['w', 'd', 'h'], (p, q) => [q.w / p.w, q.d / p.d, q.h / p.h]],
  sphere: [['dia'], (p, q) => Array(3).fill(q.dia / p.dia)],
  cylinder: [['dia', 'top', 'h'], TAPERED],
  cone: [['dia', 'top', 'h'], TAPERED],
  prism: [['dia', 'top', 'h'], TAPERED]
};
function primScale(kind, p, q) {
  if (!PRIM_SCALES[kind]) return null;
  const [sizes, scale] = PRIM_SCALES[kind];
  if ([...new Set([...Object.keys(p), ...Object.keys(q)])].some((name) => !sizes.includes(name) && p[name] !== q[name])) return null;
  const by = scale(p, q);
  return by && by.every((k) => Number.isFinite(k) && k > 0) && by.some((k) => Math.abs(k - 1) > 1e-12) ? by : null;
}

// A cylinder, or a circle pulled straight up into one, as it stands: its diameter, height and
// placement (prim.m), or null for any other object.
export function cylinderOf(b) {
  if (!b || b.mesh) return null;
  if (b.prim) return shapeOf(b.prim) === 'cylinder' ? { dia: b.prim.p.dia, h: b.prim.p.h, m: b.prim.m } : null;
  const post = G.plainCylinder(meshOf(b));
  if (!post) return null;
  // Standing on its lower end, so a longer rod grows up from there.
  let { base, dir } = post;
  if (dir[2] < -1e-9) [base, dir] = [G.vec.add(base, G.vec.mul(dir, post.h)), G.vec.mul(dir, -1)];
  const across = G.vec.unit(Math.abs(dir[0]) < 0.9 ? G.vec.cross(dir, [1, 0, 0]) : G.vec.cross(dir, [0, 1, 0]));
  const m = new THREE.Matrix4().makeBasis(V(across), V(G.vec.cross(dir, across)), V(dir)).setPosition(V(base));
  return { dia: post.dia, h: post.h, m: m.toArray() };
}

// A cylinder made a threaded rod of its diameter and height (the Threaded rod tile's thread, whose
// tips reach the cylinder's side, so it fits a threaded hole drawn as a circle of that size), or
// a threaded rod made a plain cylinder again.
export function setThreaded(id, on) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b) return undefined;
    let prim;
    if (on) {
      const post = cylinderOf(b);
      if (!post) return undefined;
      const { wire, pitch } = PRESETS.rod[1];
      const turns = post.h / pitch;
      if (!(post.dia > wire)) return toast(`A threaded rod must be wider than ${U.length(wire)}.`);
      if (turns < COUNTS.turns[0] || turns > COUNTS.turns[1]) return toast(`A threaded rod can be ${U.length(COUNTS.turns[0] * pitch)} to ${U.length(COUNTS.turns[1] * pitch)} long.`);
      prim = { kind: 'coil', p: { dia: post.dia, wire, pitch, turns, shape: 'triangle', solid: true }, m: post.m };
    } else {
      if (!b.prim || b.prim.kind !== 'coil' || !threaded(b.prim.p)) return undefined;
      const { dia, pitch, turns } = b.prim.p;
      prim = { kind: 'cylinder', p: { dia, h: pitch * turns }, m: b.prim.m };
    }
    setFailText(on ? 'The cylinder could not be threaded.' : 'The rod could not be made a cylinder.');
    const mesh = await op('prim', { kind: prim.kind, p: prim.p, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(prim.m)) });
    setDoc(reseated(withBody(state.doc, id, { key: mesh.key, prim }), id, meshOf(b), mesh));
    return undefined;
  });
}

// The dimension of a primitive that one of its edges measures: its name, and its value for a
// wanted edge size.
function primSize(prim, size) {
  const { kind, p } = prim;
  const same = (value) => value;
  if (size.kind === 'circle') {
    // A round edge is the base's or the top's, whichever it matches; an unset top follows the base.
    if (kind !== 'cylinder' && kind !== 'cone') return null;
    const top = p.top ?? p.dia;
    return [top > 0 && Math.abs(size.value - top / 2) < Math.abs(size.value - p.dia / 2) ? 'top' : 'dia', (radius) => radius * 2];
  }
  const along = V(size.dir).transformDirection(new THREE.Matrix4().fromArray(prim.m).invert());
  const upright = Math.abs(along.z) > 0.999;
  if (kind === 'box') return upright ? ['h', same] : Math.abs(along.x) > 0.999 ? ['w', same] : Math.abs(along.y) > 0.999 ? ['d', same] : null;
  if (kind === 'prism') {
    // Upright edges are a prism's; a level one is round the base or the top, whichever it matches.
    if (upright) return ['h', same];
    if (Math.abs(along.z) > 1e-6) return null;
    const corners = (side) => side / Math.sin(Math.PI / p.sides);
    const top = p.top ?? p.dia;
    return [top > 0 && Math.abs(corners(size.value) - top) < Math.abs(corners(size.value) - p.dia) ? 'top' : 'dia', corners];
  }
  return null;
}

// The exact length of the selected straight edge, or the radius of the selected round one. A
// solid that still has its own dimensions keeps them; on any other, the flat face that ends the
// edge moves, or the round post or hole is remade. Unlinked, a straight edge changes on its own:
// it stays centered over the edge across the face nearer the viewer, which becomes a trapezoid.
export let edgeLinked = true;
export const setEdgeLinked = (value) => (edgeLinked = value); // edgeLinked is set from another part of the app
export function setEdgeSize(value) {
  const s = state.sel;
  const size = liveValue() === 0 ? edgeSize() : null;
  const b = size && body(s.bodyId);
  if (!b || Math.abs(value - size.value) < 1e-6) return undefined;
  const alone = !edgeLinked && size.kind !== 'circle';
  const own = !alone && b.prim && primSize(b.prim, size);
  if (own) return setPrim(b.id, own[0], own[1](value), s);
  const taper = alone ? view.camera.position.clone().sub(V(s.frame.mid)).normalize().toArray() : null;
  return run(async () => {
    endLive();
    const current = bodyForFeature(s);
    if (!current) return;
    setFailText(alone ? MESSAGES.NO_EDGE_TAPER : MESSAGES.NO_RESIZE);
    const mesh = await op('resizeEdge', { key: current.key, edge: s.edges[0], value, ...(taper ? { taper } : {}) });
    setDoc(reseated(withBody(state.doc, current.id, { key: mesh.key, prim: null }), current.id, meshOf(current), mesh));
  });
}

// Before Revolve, an outline half drawn on its board is finished, and a lone corner let go.
// Returns whether to go on: not where it cannot be finished.
function finishOutline() {
  const poly = state.poly;
  if (!poly || !poly.revolve) return true;
  if (poly.pts.length >= 2) return polyClose();
  state.poly = null;
  dropStrokes();
  view.setDraft(null);
  return true;
}

// Revolve: the drawings on the Revolve board are each turned about its axis into a solid standing
// where the axis is, in one step, at the heights they were drawn at, the lowest on the bed. All of them are moved by as much as it takes to set them down
// clear of what is on the bed, so rings drawn about one axis stay about it. Each solid keeps its
// drawing, so its angle can be changed until it is reshaped. An outline still being drawn on the
// board is finished first. Where any drawing cannot be revolved, none is.
export function revolveAll() {
  if (!finishOutline()) return undefined;
  return run(async () => {
    endLive();
    const list = revolveDrawings();
    if (!list.length) return undefined;
    const [x, y] = list[0].plane.o;
    const rims = G.box2d(list.flatMap((k) => G.rimOf(k)));
    setBusyAt([x, y, (rims[1] + rims[3]) / 2]);
    // The kernel sets each solid down on the bed; they are raised again to stand as they were
    // drawn, the lowest on the bed.
    const feet = list.map((k) => G.box2d(G.rimOf(k))[1]);
    const lowest = Math.min(...feet);
    const made = [];
    for (const [i, sketch] of list.entries()) {
      const p = { profile: sketch.profile, ...(sketch.wall ? { wall: sketch.wall } : {}), angle: 360 };
      const m = translation(x, y, feet[i] - lowest);
      try {
        made.push({ p, m, mesh: await op('prim', { kind: 'revolve', p, steps: stepsFromMatrix(m) }) });
      } catch {
        return toast(list.length > 1 ? 'One of the drawings cannot be revolved into a solid.' : 'That drawing cannot be revolved into a solid.');
      }
    }
    // The axis stands in front of everything, but a wide solid can still reach what is behind it.
    const box = made.map(({ mesh }) => mesh.bbox).reduce((a, b) => [0, 1, 2].map((i) => Math.min(a[i], b[i])).concat([3, 4, 5].map((i) => Math.max(a[i], b[i]))));
    const from = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
    const to = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, from);
    if (to !== from) {
      const shift = translation(to[0] - from[0], to[1] - from[1], 0);
      for (const one of made) {
        one.mesh = await placed(one.mesh.key, shift);
        one.m = shift.clone().multiply(one.m);
      }
    }
    const solids = made.map(({ p, m, mesh }, i) => ({ id: newId(), name: nextName('Revolve'), color: nextColor(), key: mesh.key, prim: { kind: 'revolve', p, m: m.toArray() }, ...O.joinedNotes([list[i]]) }));
    const board = state.revolve;
    const used = new Set(list.map((k) => k.id));
    // The tool is done with: the board goes, and the new solids are selected.
    state.sel = { type: 'bodies', ids: solids.map((b) => b.id) };
    if (state.tool !== 'select' || state.resume) setTool('select', false);
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...solids], sketches: state.doc.sketches.filter((k) => !used.has(k.id)) });
    // Back to the angle the model was seen from, with the new solids in view.
    if (board) view.fit(objectsBox(), true, { yaw: board.back.yaw, pitch: board.back.pitch });
    return undefined;
  });
}

// A solid made in a drawing's own plane (its x across the plane, its y up it, its z out of it)
// is put where the drawing is by this matrix.
const planeMatrix = (plane) => new THREE.Matrix4().makeBasis(V(plane.x), V(G.vec.cross(plane.n, plane.x)), V(plane.n)).setPosition(V(plane.o));

// A new solid that reaches below the bed, raised to rest on it: its mesh, and its matrix m.
async function lifted(mesh, m) {
  const low = mesh.bbox[2];
  if (low > -1e-6) return { mesh, m };
  const up = translation(0, 0, -low);
  return { mesh: await placed(mesh.key, up), m: up.multiply(m) };
}

// Makes a solid from drawings and puts it in their place: a primitive of that kind, which keeps
// what it was made from (p), so its size can still be changed. used: the drawings it takes.
async function madeFrom(kind, p, sketch, used) {
  const solid = await solidFrom(kind, p, sketch);
  state.multi = false;
  state.sel = { type: 'bodies', ids: [solid.id] };
  setDoc({ ...state.doc, bodies: [...state.doc.bodies, { ...solid, ...O.joinedNotes(used.map(sketchOf)) }], sketches: state.doc.sketches.filter((k) => !used.includes(k.id)) });
}
// The solid made from a drawing, not yet in the model.
async function solidFrom(kind, p, sketch) {
  const rim = G.box2d(G.rimOf(sketch));
  setBusyAt(G.fromPlane(sketch.plane, (rim[0] + rim[2]) / 2, (rim[1] + rim[3]) / 2));
  const made = await op('prim', { kind, p, steps: stepsFromMatrix(planeMatrix(sketch.plane)) });
  // On an object's face it stays where it was drawn; anywhere else it is kept above the bed.
  const { mesh, m } = sketch.host != null ? { mesh: made, m: planeMatrix(sketch.plane) } : await lifted(made, planeMatrix(sketch.plane));
  return { id: newId(), name: nextName(MADE_NAMES[kind]), color: nextColor(), key: mesh.key, prim: { kind, p, m: m.toArray() } };
}
const drawnPart = (k, profile = k.profile) => ({ profile, ...(k.wall ? { wall: k.wall } : {}) });

// Loft: the two selected drawings, on one flat surface, become a solid that goes from the first,
// where it is, to the second, lifted straight up from the surface by the loft's height. One
// drawing selected alone that overlaps another on its surface is the top, and the other the
// bottom (stackedPair). One drawing on an object's flat face, overlapping no other drawing, is
// lifted the same way, and the face's outline goes up to it:
// that becomes part of the object, as a drawing pulled up from a face does.
export let loftHeight = 20;
export const setLoftHeight = (value) => (loftHeight = value); // loftHeight is set from another part of the app
export let loftTwist = 0; // degrees the top is turned by, counterclockwise seen from above
export const setLoftTwist = (value) => (loftTwist = value); // loftTwist is set from another part of the app
export let loftSmooth = false; // the sides one curved face, rather than a flat face for each side
export const setLoftSmooth = (value) => (loftSmooth = value); // loftSmooth is set from another part of the app
export function loftSketches() {
  return run(async () => {
    endLive();
    const pair = loftPair() || stackedPair();
    if (!pair) return loftFromFace();
    const { a, b } = pair;
    const shift = (a.host == null ? b.host == null : a.host === b.host) ? G.planeShift(a.plane, b.plane) : null;
    if (!shift) return toast('Loft joins two drawings on the same flat surface: the second becomes the top.');
    setFailText('A loft could not be made between these drawings.');
    const top = shift[0] || shift[1] ? G.movedProfile(b.profile, shift) : b.profile;
    await madeFrom('loft', { a: drawnPart(a), b: drawnPart(b, top), h: loftHeight, ...(loftTwist ? { twist: loftTwist } : {}), ...(loftSmooth ? { smooth: true } : {}) }, a, [a.id, b.id]);
    return undefined;
  });
}

async function loftFromFace() {
  const sketch = faceLoft();
  const host = sketch && body(sketch.host);
  if (!host) return undefined;
  const face = G.faceUnder(meshOf(host), sketch.plane, [G.sketchCenter(sketch), ...G.rimOf(sketch)]);
  if (face < 0) return toast('Loft goes up from the flat face the drawing is on: draw it on the face.');
  const rim = G.box2d(G.rimOf(sketch));
  setBusyAt(G.fromPlane(sketch.plane, (rim[0] + rim[2]) / 2, (rim[1] + rim[3]) / 2));
  setFailText('A loft could not be made from this face to the drawing.');
  const made = await op('loftFace', { key: host.key, face, plane: sketch.plane, b: drawnPart(sketch), h: loftHeight, twist: loftTwist, smooth: loftSmooth });
  state.multi = false;
  state.sel = { type: 'bodies', ids: [host.id] };
  const doc = withBody(state.doc, host.id, { key: made.key, prim: null, ...O.joinedNotes([body(host.id), sketch]) });
  setDoc({ ...doc, sketches: doc.sketches.filter((k) => k.id !== sketch.id) });
  return undefined;
}

// The Inspector's Sweep cards and fields (js/sweep-path.js), given what they need of the app.
export const sweepTool = createSweep({
  h, card, segmented, numField, readings, sketchOf, setPrim,
  drawName: (profile) => drawName(profile),
  sideOf: (section) => G.sectionSide(section),
  scaled: (section, k) => G.scaledSection(section, k),
  sweep: (pathId, sectionId, choice) => sweepSketches(pathId, sectionId, choice),
  sweepEdges: (bodyId, edges, choice) => run(() => edgesSwept(bodyId, edges, sectionOf(choice))),
  sweepAll: (bodyId, choice) => run(() => edgesSwept(bodyId, null, sectionOf(choice))),
  syncFields: () => { for (const sync of syncs) sync(); },
  onSync: (sync) => { syncs.push(sync); },
  // The card is drawn again where its fields change.
  redraw: () => {
    setInspectorKey(null);
    renderInspector();
  },
  // Custom: the section is drawn on a board across the start of the line, or of the edges
  // (target: see sectionBoard).
  drawSection: async (target) => {
    await sectionBoard(target);
    // Where the Inspector lies over the model, it is put away, so the board is clear to draw on.
    if (state.sweepBoard && matchMedia(INSPECTOR_OVER).matches && document.body.classList.contains('show-inspector')) $('btn-close-inspector').click();
    refresh(); // the sizes beside the solid go while its section is drawn
  }
});

// The tick on the board for a sweep's section (sectionBoard): what is drawn there becomes the
// section of the line the board stands on, which is swept, or of the sweep, in place of the
// section it had. Several drawings left on the board count as one shape, merged. It says what
// shape the section is, not how big: it is made the size the Section field says for a new sweep,
// or the size of the section it takes the place of. The board goes, and the view turns back, as
// the model changes (setDoc); where the sweep cannot be made, the board stays, to draw on.
export function useSection() {
  return run(async () => {
    endLive();
    const board = state.sweepBoard;
    const drawn = boardDrawings();
    if (!board || !drawn.length) return undefined;
    setFailText('That shape could not be made a section.');
    let one = drawn[0];
    if (drawn.length > 1) {
      const parts = drawn.map((k) => {
        const shift = G.planeShift(board.plane, k.plane) || [0, 0];
        return drawnPart(k, shift[0] || shift[1] ? G.movedProfile(k.profile, shift) : k.profile);
      });
      one = await withShown({ plane: board.plane, profile: { kind: 'combo', op: 'merge', parts } });
    }
    if (G.partsOf(one).length !== 1) return toast('A section is one shape. Overlap the drawings, or keep one.');
    const fitted = (side) => G.fittedSection(drawnPart(one), G.box2d(G.rimOf(one)), side);
    const { target } = board;
    // Along edges: the shape at the size chosen for the next sweep.
    if (target.edgesOf != null) return edgesSwept(target.edgesOf, target.edges, { section: fitted(sweepTool.choice.size) });
    if (target.line != null) return sketchOf(target.line) ? sweepNow(sketchOf(target.line), fitted(sweepTool.choice.size), sweepTool.choice) : closeBoard();
    const b = body(target.body);
    if (!b || !b.prim || b.prim.kind !== 'sweep') return closeBoard();
    const p = b.prim.p;
    const side = typeof p.section === 'string' ? p.size : p.preset ? p.preset.size : G.sectionSide(p.section);
    // The sweep is selected again as its new section lands, and not before: the board stays if it
    // cannot be made. setPrim takes its own turn, after this one, so it is not waited for.
    setPrim(b.id, { section: fitted(side), size: undefined, preset: undefined }, undefined, null, (doc) => {
      state.sel = { type: 'bodies', ids: [b.id] };
      return doc;
    });
    return undefined;
  });
}

// Sweep: a round or square section, or a drawing, carried along a line, which the solid takes the
// place of (see js/sweep-path.js).
async function sweepNow(path, section, choice) {
  endLive();
  if (!isLine(path) || (section && (section.axis || isLine(section)))) return;
  setFailText('A sweep could not be made along this line.');
  await madeFrom('sweep', sweepOf(path, section, choice), path, section ? [path.id, section.id] : [path.id]);
}
const sweepSketches = (pathId, sectionId, choice) => run(() => sweepNow(sketchOf(pathId), sectionId != null ? sketchOf(sectionId) : null, choice));
// Sweep along edges of an object, joined or apart, or along all of them (edges null), as a frame: a
// section ({ section, size }, as sectionOf gives a common one, or a drawing fitted to its size), with
// its middle on the edges, as an object of its own where the edges are (a bead round a rim, a rail
// along a curved face), selected. Merge it into the object to make one. Edges the section cannot
// follow are left out, and a toast says how many were swept along.
const FEW_EDGES = 12; // so few are swept at once, rather than tried on the checker first
async function edgesSwept(bodyId, edges, { section, size }) {
  endLive();
  const b = body(bodyId);
  if (!b) return;
  setFailText(`A sweep could not be made along ${edges ? 'these edges' : `the edges of ${b.name}`}.`);
  const count = edges ? edges.length : await kernel.call('sweepable', { key: b.key });
  if (count > 1 || !edges) setWork(`Sweeping ${count} ${count === 1 ? 'edge' : 'edges'}`);
  let mesh;
  try {
    const args = { key: b.key, section, size, ...(edges ? { edges } : {}) };
    mesh = await (edges && count <= FEW_EDGES ? op('sweepAll', args) : framedAlong(args));
  } catch (error) {
    if (error.message === 'STOPPED') return void toast('Stopped. Nothing changed.');
    if (error.message.startsWith('THICK_FRAME')) {
      const most = Math.floor(Number(error.message.split(' ')[1]) * 10) / 10;
      return void toast(most >= 0.2 ? `A section that wide runs into itself between the edges of ${b.name}. Up to ${U.length(most)} fits.` : `The edges of ${b.name} are too close together for a section along all of them.`);
    }
    if (error.message !== 'TOO_SLOW') throw error;
    return void toast(`Sweeping along ${edges ? 'those' : 'all'} ${count} edges of ${b.name} took too long, so it was stopped. Nothing changed. Select fewer edges and sweep along those.`);
  }
  addSwept(mesh);
  if (mesh.swept < mesh.edges) toast(`Swept along ${mesh.swept} of ${mesh.edges} edges: the others bend too tightly for the section.`);
}
function addSwept(mesh) {
  const made = { id: newId(), name: nextName(MADE_NAMES.sweep), color: nextColor(), key: mesh.key, prim: null };
  state.sel = { type: 'bodies', ids: [made.id] };
  setDoc({ ...state.doc, bodies: [...state.doc.bodies, made] });
}

// The button beside a selected line, or beside a line and a drawing: what is selected is swept,
// with the round or square section last chosen where no drawing is the section. What is selected
// is looked up when its turn comes, so that a line just drawn is there.
export function sweepLine() {
  return run(() => {
    const pair = sweepPair();
    const path = pair ? pair.path : lineSketch();
    return path ? sweepNow(path, pair ? pair.section : null, sweepTool.choice) : undefined;
  });
}

// A reshaped solid's own directions (G.frameOf; null when it is not turned), worked out once
// for each shape.
const frames = new WeakMap();
function frameOfBody(b) {
  const mesh = meshOf(b);
  if (!frames.has(mesh)) frames.set(mesh, b.facets ? facetFrame(b) : G.frameOf(mesh));
  return frames.get(mesh);
}
// A facet says nothing of which way a solid is turned: a low-poly one has the directions of the
// smooth one it was made from, turned as it has been since, and once reshaped the bed's.
function facetFrame(b) {
  if (!isLowPoly(b)) return null;
  const m = new THREE.Matrix4().fromArray(b.prim.m);
  const rows = (b.prim.p.frame || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]).map((row) => V(row).transformDirection(m).toArray());
  return rows.every((row, i) => row[i] > 1 - 1e-9) ? null : rows;
}
export const ownSizes = (b) => G.sizesIn(meshOf(b), frameOfBody(b));
// How far an object reaches along one of its own directions.
function ownTop(b, frame, axis) {
  const { positions } = G.inFrame(meshOf(b), frame);
  let top = -Infinity;
  for (let i = axis; i < positions.length; i += 3) top = Math.max(top, positions[i]);
  return top;
}

// The document with the drawings on an object's faces changed as the object was: change(k) gives
// the drawing's new plane and profile.
export const withHosted = (doc, id, change) => ({ ...doc, sketches: doc.sketches.map((k) => (k.host === id ? change(k) : k)) });

// A drawing moved a distance along a direction, and the points that say where it is: where its
// plane starts and its middle.
export const slid = (sketch, n, d) => ({ ...sketch, plane: { ...sketch.plane, o: sketch.plane.o.map((value, i) => value + n[i] * d) } });
export const sketchSpots = (sketch) => [sketch.plane.o, G.fromPlane(sketch.plane, ...G.sketchCenter(sketch))];

// After one of an object's sizes changed, the drawings on its outermost flat faces go out or in
// with them: was and now are its display meshes before and after.
function reseated(doc, id, was, now) {
  return withHosted(doc, id, (sketch) => {
    const { n, o } = sketch.plane;
    const reach = G.reachAlong(was, n);
    return Math.abs(G.vec.dot(o, n) - reach) < 0.01 ? slid(sketch, n, G.reachAlong(now, n) - reach) : sketch;
  });
}

// The drawings on an object's faces scaled with it, by k about a point. One that cannot be drawn
// again at the new size (its font is not here) keeps its size and only moves.
export async function scaledHosted(doc, id, k, center) {
  const scaled = new Map();
  for (const sketch of doc.sketches) {
    if (sketch.host !== id) continue;
    const plane = { ...sketch.plane, o: sketch.plane.o.map((value, i) => center[i] + (value - center[i]) * k) };
    // Text round a round face goes round the face it grows with.
    const wrap = sketch.wrap ? { wrap: { ...sketch.wrap, r: sketch.wrap.r * k } } : {};
    try {
      scaled.set(sketch.id, await withShown({ ...sketch, plane, ...wrap, profile: G.scaledProfile(sketch.profile, k, [0, 0]) }));
    } catch {
      scaled.set(sketch.id, { ...sketch, plane, ...wrap });
    }
  }
  return withHosted(doc, id, (sketch) => scaled.get(sketch.id));
}

// Unlinked, a size stretches a reshaped solid along that one of its own directions: across a
// part with the same cross-section all along where it has one, so holes and rounds keep their
// shape (see G.stretchAt), or else by moving the flat face at its end, as an edge's Length does.
export function stretchBody(id, axis, size) {
  return run(async () => {
    endLive();
    const b = body(id);
    if (!b) return;
    const frame = frameOfBody(b);
    const by = size - ownSizes(b)[axis];
    if (Math.abs(by) < 1e-6) return;
    const at = G.stretchAt(G.inFrame(meshOf(b), frame), axis, by);
    // The bottom stays down when the object is stretched upright.
    const keepBottom = axis === 2 && (!frame || Math.abs(frame[2][2]) > 1 - 1e-6);
    setFailText('This size cannot change on its own here: the object has no part of even cross-section and no flat end that way.');
    const next = await op('stretch', { key: b.key, frame, axis, at, by, keepBottom });
    // A drawing on a face past where the object was stretched goes with that end, as the kernel
    // moves it: the far part by `by`, and all of it half way back unless the bottom stays down.
    const along = frame ? frame[axis] : [0, 1, 2].map((i) => Number(i === axis));
    const past = at ?? ownTop(b, frame, axis) - 1e-3;
    const shifted = (sketch) => {
      const level = G.vec.dot(G.fromPlane(sketch.plane, ...G.sketchCenter(sketch)), along);
      const d = (level > past ? by : 0) - (keepBottom ? 0 : by / 2);
      return d ? slid(sketch, along, d) : sketch;
    };
    setDoc(withHosted(withBody(state.doc, id, { key: next.key, prim: null }), id, shifted));
  });
}

// A changed solid has no dimensions of its own left, so it scales as a whole.
// by is the factor, or gives it for the object as it is when the command runs.
// about: the point that stays put, or the middle of the object's base.
export function scaleBody(id, by, about = null) {
  return run(async () => {
    endLive();
    const b = body(id);
    const k = b && (typeof by === 'function' ? by(b) : by);
    if (!b || !(k > 0)) return;
    setFailText('This object cannot be made that size.');
    const box = meshOf(b).bbox;
    const center = about || [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, box[2]];
    const mesh = await op('xform', { key: b.key, steps: [{ s: { k, center } }] });
    moved(mesh, b.key, translation(...center).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(translation(-center[0], -center[1], -center[2])));
    setDoc(await scaledHosted(withBody(state.doc, id, { key: mesh.key, prim: grownLowPoly(b, k, center) }), id, k, center));
  });
}

// ---------- Low poly ----------

// A low-poly solid keeps the smooth one it was made from, in its prim's p: the BREP text of the
// smooth solid (brep) where it then stood, what that solid was made of (was: its prim, or null), its
// own directions (frame, or null) and how far it has grown since (k). m is the move since. So its Detail can change, and it can go
// smooth again. Reshaped, it is a solid like any other, but its `facets` mark stays.
// Where single faces of it were made low poly, p has those too: only, by their places among the
// smooth solid's faces, to their facets themselves ({ p, t }, as lowPolyOf in kernel-lowpoly.js takes
// them), so that nothing done to one face ever changes another; facets, how many each has; and from,
// the smooth solid's face that each face it has now comes from. detail is then the facets of them all,
// and cut is true where the solid had the mark before.
export const isLowPoly = (b) => Boolean(b && b.prim && b.prim.kind === 'lowpoly');
// Not for a Part (isPart), nor any of its faces: merged with another solid first, it can be. One
// made low poly before that rule (a file saved earlier) can still be made smooth again.
const canLowPoly = (b) => Boolean(b) && !b.mesh && (isLowPoly(b) || (!isPart(b) && Boolean(meshOf(b)?.facePlanar.includes(0))));
const lowPolyFaceOk = (picked) => picked.low || !isPart(picked.b);

// The curved face selected, as Low poly takes one by itself: { b, face, low }, face: its place among
// the smooth solid's faces; low: it is one of its facets that is selected. null for a flat face, and
// for a facet of a solid that is low poly all over.
export function pickedFace() {
  const s = state.sel;
  const b = s.type === 'face' ? body(s.bodyId) : null;
  if (!b || b.mesh || b.key !== s.key) return null;
  if (!isLowPoly(b)) return s.planar ? null : { b, face: s.face, low: false };
  const { only, from } = b.prim.p;
  const face = only ? from[s.face] : -1;
  if (!(face >= 0)) return null;
  return face in only ? { b, face, low: true } : s.planar ? null : { b, face, low: false };
}

// How much detail a low-poly solid has, or one face of it: { value, min, max }, or null. A solid with
// single faces made low poly has none of its own, since it would not say which face it is of: each of
// them does.
export function detailOf(b, face = null) {
  if (!isLowPoly(b)) return null;
  const { only, facets, detail } = b.prim.p;
  if (!only) return { value: detail, min: DETAIL.least, max: DETAIL.most };
  return face == null ? null : { value: facets[face], min: 1, max: DETAIL.most };
}

// The objects Low poly is for: those selected, or the one whose face is.
// A flat face stands for its whole object.
export const lowPolyTargets = () => (pickedFace() ? [state.sel.bodyId].filter(() => lowPolyFaceOk(pickedFace())) : (state.sel.type === 'face' ? [state.sel.bodyId] : selectedIds()).filter((id) => canLowPoly(body(id))));
export function allLowPoly() {
  const picked = pickedFace();
  if (picked) return picked.low;
  const ids = lowPolyTargets();
  return ids.length > 0 && ids.every((id) => isLowPoly(body(id)));
}

// A solid whose bottom was on the bed is set down on it again, since facets cut in from the curve.
async function settled(b, mesh, prim) {
  if (Math.abs(meshOf(b).bbox[2]) > 1e-3 || Math.abs(mesh.bbox[2]) < 1e-6) return { mesh, prim };
  const down = translation(0, 0, -mesh.bbox[2]);
  return { mesh: await placed(mesh.key, down), prim: { ...prim, m: down.multiply(new THREE.Matrix4().fromArray(prim.m)).toArray() } };
}

// The solid a low-poly prim makes, and the prim as it came out: its detail is how many faces it has,
// or its low-poly faces have facets, which is what was asked for wherever the shape allows it.
async function makeLowPoly(prim) {
  const { brep, k, only } = prim.p;
  const mesh = await op('prim', { kind: 'lowpoly', p: only ? { brep, k, only } : prim.p, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(prim.m)) });
  if (only) {
    const { from, facets, patches } = mesh;
    const detail = Object.values(facets).reduce((sum, count) => sum + count, 0);
    return { faces: detail, mesh, prim: { ...prim, p: { ...prim.p, only: patches, detail, from, facets } } };
  }
  const faces = mesh.faceGroups.length / 2;
  return { faces, mesh, prim: { ...prim, p: { ...prim.p, detail: faces } } };
}

// The facets of a solid's faces that were made low poly by themselves. A file from before they were
// kept has only how many there were: they are then read off the solid.
async function ownFacets(b) {
  const { only, from, k } = b.prim.p;
  if (Object.values(only).every((one) => one?.p)) return only;
  const back = stepsFromMatrix(new THREE.Matrix4().fromArray(b.prim.m).invert());
  return kernel.call('facets', { key: b.key, back, k, from, faces: Object.keys(only).map(Number) });
}

// The smooth solid behind a low-poly one, where it stands now.
const smoothOf = (prim) => op('prim', { kind: 'lowpoly', p: { ...prim.p, detail: 0 }, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(prim.m)) });

// A solid's first facets. Walls too thin for the facets it starts with may take smaller ones.
async function firstFacets(b) {
  const [brep] = await kernel.call('brep', { keys: [b.key] });
  const p = { brep, k: 1, was: b.prim || null, frame: frameOfBody(b) };
  for (const detail of [DETAIL.start, 250, DETAIL.most]) {
    try {
      return await makeLowPoly({ kind: 'lowpoly', p: { ...p, detail }, m: new THREE.Matrix4().toArray() });
    } catch (error) {
      if (error.message !== 'LOW_POLY_THIN' || detail === DETAIL.most) throw error;
    }
  }
  return undefined;
}

// A body's face colors for what single faces made low poly, or smooth again, leave of it. from and to:
// the smooth solid's face each face comes from, before and after; null where they are the same.
function colorsBySource(colors, from, to, count) {
  if (!colors) return undefined;
  const votes = new Map(); // the smooth solid's face -> its colors to how many faces have each
  for (let f = 0; f < (from ? from.length : Math.max(...Object.keys(colors).map(Number)) + 1); f++) {
    const face = from ? from[f] : f;
    if (!votes.has(face)) votes.set(face, new Map());
    votes.get(face).set(colors[f], (votes.get(face).get(colors[f]) || 0) + 1);
  }
  const most = new Map([...votes].map(([face, list]) => [face, [...list].reduce((a, b) => (b[1] > a[1] ? b : a))[0]]));
  const out = {};
  for (let f = 0; f < count; f++) {
    const color = most.get(to ? to[f] : f);
    if (color) out[f] = color;
  }
  return Object.keys(out).length ? out : undefined;
}

// What a body becomes with a mesh made for it, set down on the bed if the body was on it.
async function remade(b, mesh, prim, more) {
  const part = prim.p.only;
  const colors = part ? colorsBySource(b.faceColors, isLowPoly(b) ? b.prim.p.from : null, mesh.from || null, mesh.facePlanar.length) : G.nearestColors(meshOf(b), b.faceColors, mesh);
  const set = await settled(b, mesh, prim);
  return { mesh: set.mesh, body: { ...b, key: set.mesh.key, prim: set.prim, faceColors: colors && ownColors(colors, set.mesh.key), ...more } };
}

// Low poly, on or off: the selected solids get facets, or, where all of them have, go smooth again.
// Copies of one solid, however moved and turned, are made once and put in their places.
// A curved face selected by itself gets them alone, or goes smooth again.
export function lowPolyButton() {
  const picked = pickedFace();
  if (picked && !lowPolyFaceOk(picked)) return undefined;
  if (picked) return lowPolyFace(picked);
  const ids = lowPolyTargets();
  const smooth = allLowPoly();
  if (!ids.length) return undefined;
  const selected = state.sel; // what is selected while it works stays so
  return run(async () => {
    endLive();
    const list = ids.map(body).filter((b) => b && isLowPoly(b) === smooth);
    if (list.length > 1) setWork(`Making ${list.length} solids ${smooth ? 'smooth' : 'low poly'}`);
    const at = (prim) => new THREE.Matrix4().fromArray(prim.m);
    const sources = []; // { b, from, made }: a solid, where it stands from what its copies share, and what was made of it
    const done = new Map(); // a body's id -> what it has become (remade)
    const failed = [];
    for (const b of list) {
      const from = smooth ? { key: null, matrix: at(b.prim) } : movedFrom(b.key);
      const alike = (one) => (smooth ? one.b.prim.p.k === b.prim.p.k && one.b.prim.p.brep === b.prim.p.brep : one.from.key === from.key);
      let source = sources.find(alike);
      if (!source) {
        source = { b, from, made: null, error: null };
        sources.push(source);
        try {
          source.made = smooth ? { mesh: await smoothOf(b.prim), prim: b.prim } : await firstFacets(b);
        } catch (error) {
          if (error.message === 'STOPPED') throw error;
          source.error = error;
        }
      }
      if (!source.made) {
        failed.push({ b, error: source.error });
        continue;
      }
      let { mesh, prim } = source.made;
      if (source.b !== b) {
        const apart = from.matrix.clone().multiply(source.from.matrix.clone().invert());
        if (stepsFromMatrix(apart).length) mesh = await placed(mesh.key, apart);
        prim = smooth ? b.prim : { ...prim, m: apart.multiply(at(prim)).toArray() };
      }
      const one = await remade(b, mesh, prim, { facets: smooth ? undefined : true });
      if (smooth) one.body = madeSmooth(one.body);
      done.set(b.id, one);
    }
    if (failed.length) {
      const why = MESSAGES[failed[0].error.message] || MESSAGES.NO_LOW_POLY;
      const left = failed.length === 1 ? failed[0].b.name : `${failed.length} of the solids`;
      toast(list.length === 1 ? why : done.size ? `${left} could not be made ${smooth ? 'smooth' : 'low poly'}. The others are done.` : `None of these solids could be made ${smooth ? 'smooth' : 'low poly'}.`);
    }
    if (!done.size) return;
    let doc = { ...state.doc, bodies: state.doc.bodies.map((b) => done.get(b.id)?.body || b) };
    for (const b of list) if (done.has(b.id) && doc.sketches.some((k) => k.host === b.id)) doc = reseated(doc, b.id, meshOf(b), done.get(b.id).mesh);
    if (selected === state.sel && state.sel.type !== 'bodies') state.sel = { type: 'bodies', ids };
    setDoc(doc);
  });
}

// One curved face made low poly, or smooth again: the others stay just as they are. It stays selected,
// so its own Detail is at hand.
function lowPolyFace({ b: asked, face, low }) {
  const selected = state.sel; // what is selected while it works stays so
  return run(async () => {
    endLive();
    // The object as it is now: a Detail typed, or a color, just before may have changed it since the
    // tap. Its smooth solid has to be the same, or face is the place of another face.
    const b = body(asked.id);
    if (!b) return;
    if (b.key !== asked.key) {
      const source = (one) => isLowPoly(one) && one.prim.p.brep;
      if (!source(b) || (source(asked) && source(asked) !== source(b))) return void bodyForFeature({ ...selected, bodyId: asked.id, key: asked.key });
      if (Boolean(b.prim.p.only && face in b.prim.p.only) !== low) return; // tapped twice: done already
      if (!source(asked)) return void bodyForFeature({ ...selected, bodyId: asked.id, key: asked.key });
    }
    const prim = isLowPoly(b) ? b.prim : { kind: 'lowpoly', m: new THREE.Matrix4().toArray(),
      p: { brep: (await kernel.call('brep', { keys: [b.key] }))[0], k: 1, was: b.prim || null, frame: frameOfBody(b), ...(b.facets ? { cut: true } : {}) } };
    const only = { ...(isLowPoly(b) ? await ownFacets(b) : null), [face]: null };
    if (low) delete only[face];
    const smooth = !Object.keys(only).length;
    let made;
    try {
      made = smooth ? { mesh: await smoothOf(prim), prim } : await makeLowPoly({ ...prim, p: { ...prim.p, only } });
    } catch (error) {
      if (error.message === 'STOPPED') throw error;
      toast(low ? 'This face could not be made smooth.' : error.message === 'LOW_POLY_FINE' ? MESSAGES.LOW_POLY_FINE_FACE : MESSAGES.NO_LOW_POLY_FACE);
      return;
    }
    const { mesh, body: one } = await remade(b, made.mesh, made.prim, { facets: true });
    const next = withBody(state.doc, b.id, smooth ? madeSmooth(one) : one);
    if (selected === state.sel) state.sel = faceSel(b.id, mesh, smooth ? null : made.prim.p.from, face) || { type: 'bodies', ids: [b.id] };
    setDoc(next.sketches.some((k) => k.host === b.id) ? reseated(next, b.id, meshOf(b), mesh) : next);
  });
}

// A low-poly body that has been given its smooth mesh: what it is made of again, and no mark of facets
// but the one it had before.
const madeSmooth = (b) => ({ ...b, prim: smoothPrim(b.prim), facets: b.prim.p.cut });

// What a low-poly solid was made of, moved and grown as it has been since; null where that has no
// sizes to grow.
function smoothPrim({ p: { was, k = 1 }, m }) {
  if (!was || (k !== 1 && !SCALED[was.kind])) return null;
  const p = { ...was.p };
  if (k !== 1) for (const field of SCALED[was.kind]) if (typeof p[field] === 'number') p[field] *= k;
  const home = new THREE.Matrix4().fromArray(was.m);
  return { ...was, p, m: new THREE.Matrix4().fromArray(m).multiply(home.setPosition(new THREE.Vector3().setFromMatrixPosition(home).multiplyScalar(k))).toArray() };
}

// A low-poly solid's prim once it is scaled by k about center; null for any other solid.
export function grownLowPoly(b, k, center) {
  if (!isLowPoly(b)) return null;
  const m = new THREE.Matrix4().fromArray(b.prim.m);
  const shift = V(center).sub(new THREE.Vector3().setFromMatrixPosition(m)).multiplyScalar(1 - k);
  return { ...b.prim, p: { ...b.prim.p, k: (b.prim.p.k ?? 1) * k }, m: translation(shift.x, shift.y, shift.z).multiply(m).toArray() };
}

// The selection of a smooth solid's face, or of the facet there nearest where it is selected now.
function faceSel(id, mesh, from, face) {
  const at = state.sel.type === 'face' ? facetNear(mesh, from || Array.from(mesh.facePlanar.keys()), face, state.sel.point) : null;
  return at && { type: 'face', bodyId: id, key: mesh.key, dome: false, ...at };
}

// face: one of its faces that were made low poly by themselves (as pickedFace names it), which stays
// selected; without it, the whole solid. Other faces stay just as they are.
export function setDetail(id, detail, face = null) {
  const selected = state.sel; // what is selected while it works stays so
  return run(async () => {
    endLive();
    const b = body(id);
    const now = detailOf(b, face);
    if (!now || now.value === detail) return;
    const { only } = b.prim.p;
    const asked = only ? { only: { ...(await ownFacets(b)), [face]: detail } } : { detail };
    let made;
    try {
      made = await makeLowPoly({ ...b.prim, p: { ...b.prim.p, ...asked } });
    } catch (error) {
      toast(error.message === 'LOW_POLY_THIN' ? `${MESSAGES.LOW_POLY_THIN} Use more detail.` : MESSAGES[error.message] || (only ? MESSAGES.NO_LOW_POLY_FACE : MESSAGES.NO_LOW_POLY));
      renderInspector();
      return;
    }
    const { p } = made.prim;
    const has = face == null ? p.detail : p.facets[face];
    if (has !== detail) toast(`${only ? 'This face' : 'This shape'} cannot have exactly ${detail} ${only ? 'facets' : 'faces'}, so it has ${has}.`);
    // One that comes out as it was has no undo step.
    if (has === now.value) return void renderInspector();
    const next = await remade(b, made.mesh, made.prim);
    if (face != null && selected === state.sel) state.sel = faceSel(id, next.mesh, p.from, face) || { type: 'bodies', ids: [id] };
    setDoc(reseated(withBody(state.doc, id, next.body), id, meshOf(b), next.mesh));
  });
}

// What Shell is told of a solid with only some of its faces low poly (partShell in kernel-shell.js);
// null for any other.
export async function partOf(b) {
  if (!isLowPoly(b) || !b.prim.p.only) return null;
  const { brep, k, from } = b.prim.p;
  return { brep, only: await ownFacets(b), k, from, steps: stepsFromMatrix(new THREE.Matrix4().fromArray(b.prim.m)) };
}

// The facet of a smooth face nearest a point, as a selection names it, the slivers beside edges that
// stay curved left out.
function facetNear(mesh, from, face, point) {
  const own = from.flatMap((one, f) => {
    if (one !== face) return [];
    const [start, count] = [mesh.faceGroups[2 * f], mesh.faceGroups[2 * f + 1]];
    const triangles = Array.from({ length: count / 3 }, (_, i) => [0, 1, 2].map((k) => V(Array.from(mesh.positions.slice(3 * mesh.indices[start + 3 * i + k], 3 * mesh.indices[start + 3 * i + k] + 3)))));
    return [{ f, triangles: triangles.map((corners) => new THREE.Triangle(...corners)) }];
  });
  for (const one of own) one.area = one.triangles.reduce((sum, t) => sum + t.getArea(), 0);
  const most = Math.max(...own.map(({ area }) => area));
  const at = V(point);
  let best = null;
  let least = Infinity;
  for (const { f, triangles, area } of own) {
    if (area < 0.05 * most) continue;
    for (const t of triangles) {
      const d = t.closestPointToPoint(at, new THREE.Vector3()).distanceTo(at);
      if (d >= least) continue;
      least = d;
      best = { face: f, planar: Boolean(mesh.facePlanar[f]), point: t.getMidpoint(new THREE.Vector3()).toArray(), n: t.getNormal(new THREE.Vector3()).toArray() };
    }
  }
  return best;
}

// Copies of bodies, kept in their arrangement, landing together beside where they are (or were),
// clear of everything.
// bodies: the bodies, or what gives them when the command runs.
function placeCopies(bodies) {
  return run(async () => {
    endLive();
    const list = (typeof bodies === 'function' ? bodies() : bodies).filter(Boolean);
    if (!list.length || !roomFor(list.length)) return;
    setFailText('The copy could not be made.');
    const box = G.unionBox(list.map((b) => meshOf(b).bbox));
    const from = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
    const to = landingSpot((box[3] - box[0]) / 2, (box[4] - box[1]) / 2, from, false);
    const shift = translation(to[0] - from[0], to[1] - from[1], 0);
    setBusyAt([to[0], to[1], (box[2] + box[5]) / 2]);
    const made = await copiesOf(list, () => shift);
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
  });
}

// Copies of drawings, kept in their arrangement, slid along their planes to beside them, past any
// copy already there. A copy on the face of an object stays on it.
// sketches: gives the drawings when the command runs.
function copySketches(sketches) {
  return run(async () => {
    endLive();
    const list = sketches().filter(Boolean);
    if (!list.length) return;
    setFailText('The copy could not be made.');
    const boxes = list.map((k) => G.box2d(G.rimOf(k))).filter((b) => b.every(Number.isFinite));
    const width = boxes.length ? Math.max(...boxes.map((b) => b[2])) - Math.min(...boxes.map((b) => b[0])) : 10;
    const step = G.snapTo(width + 5, 1);
    const middle = (k) => sketchSpots(k)[1];
    const shift = step * G.clearSteps(middle(list[0]), G.vec.mul(list[0].plane.x, step), state.doc.sketches.map(middle));
    const made = [];
    for (const k of list) {
      const { note, ...own } = k; // a copy has no note
      const moved = shiftedSketch({ ...own, id: newId() }, [shift, 0]);
      made.push(k.axis ? await withShown(moved) : moved);
    }
    state.sel = sketchSel(made.map((k) => k.id));
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, ...made] });
  });
}

// The selected drawings turned in their own plane (see turnTarget). What is selected is asked for
// now, and where it is when the turn runs, after any turn before it.
export function turnDrawings(degrees) {
  const ids = selectedSketches().slice();
  const part = state.sel.type === 'sketch' ? state.sel.part : null;
  return run(async () => {
    endLive();
    const target = turnTarget(ids, part);
    if (!target || !degrees) return refresh();
    setFailText('The drawing cannot be turned that way.');
    let doc = state.doc;
    for (const k of turnedDrawings(target, degrees)) doc = withSketch(doc, k.id, k.axis || part != null ? await withShown(k) : k);
    return setDoc(doc);
  });
}

// A drawing that is being pulled up is a solid once the pull has ended, so what a command that
// takes objects or drawings is to act on is known only then.
const pulled = (command) => run(async () => endLive()).then(command);

// Text round a round face belongs to that face: it is not copied or mirrored off it.
const WRAP_STAYS = 'Text round a round face stays on it: put new text on the face instead.';
const wrappedIn = (ids) => ids.some((id) => sketchOf(id)?.wrap);

export function duplicate() {
  if (state.live) return pulled(duplicate);
  if (wrappedIn(selectedSketches())) return void toast(WRAP_STAYS);
  if (selectedSketches().length) {
    const drawings = selectedSketches().slice();
    return copySketches(() => drawings.map(sketchOf));
  }
  const ids = selectedIds();
  return placeCopies(() => ids.map(body));
}

// Copy keeps the selected bodies' shapes alive (see collect), so they can be pasted after the
// originals are changed or deleted. Drawings are kept as they are.
let copyCount = 0; // each copy's number, by which paste knows it again
export function copySelection() {
  const drawings = selectedSketches();
  if (drawings.length) {
    if (state.live) return pulled(copySelection);
    if (wrappedIn(drawings)) return void toast(WRAP_STAYS);
    state.copiedSketches = drawings.map(sketchOf);
    state.clipboard = null;
    return undefined;
  }
  const list = selectedIds().map(body);
  if (!list.length) return undefined;
  state.copiedSketches = null;
  copyCount++;
  state.clipboard = list.map(({ key, prim, color, faceColors, group, mesh, facets }) => ({ copy: copyCount, key, prim, color, ...(faceColors ? { faceColors } : {}), ...(group ? { group } : {}), ...(mesh ? { mesh } : {}), ...(facets ? { facets } : {}) }));
}

// A copied drawing as it is to be pasted. While the drawing it was copied from is there, unchanged
// but for where its object has taken it, the copy goes on the plane that one is on now. Otherwise
// (that one gone, or reshaped, as it is when its object is scaled) the copy stays where it was
// copied, and still belongs to the object only if it lies on one of its flat faces there.
function pastable(k) {
  if (k.host == null) return k;
  const host = body(k.host);
  if (!host) return { ...k, host: null };
  const mesh = meshOf(host);
  const lies = (one) => sketchSpots(one).some((spot) => Array.from(mesh.facePlanar).some((flat, f) => flat && G.onFlatFace(mesh, f, spot, one.plane.n)));
  const from = sketchOf(k.id);
  if (from && from.host === k.host && JSON.stringify(from.profile) === JSON.stringify(k.profile)) {
    const gone = { ...k, plane: from.plane };
    if (lies(gone)) return gone;
  }
  return lies(k) ? k : { ...k, host: null };
}

export function paste() {
  const list = state.copiedSketches;
  // Stop, or a model just opened (remeshFromPrims), gives the shapes copied other keys before the paste has its turn.
  const copied = state.clipboard;
  if (!list) return copied ? placeCopies(() => (state.clipboard?.[0].copy === copied[0].copy ? state.clipboard : copied)) : undefined;
  // The board for a sweep's section takes only what was drawn on it.
  const board = state.sweepBoard?.plane;
  if (board && !list.every((k) => G.planeShift(board, k.plane))) return void toast('Finish the section before pasting this drawing.');
  // On a hidden or locked object a copy could be neither seen nor selected.
  const held = list.map((k) => k.host != null && body(k.host)).find((host) => host && !O.isFree(host));
  if (held) return void toast(`${held.name} is ${held.hidden ? 'hidden' : 'locked'}: ${held.hidden ? 'show' : 'unlock'} it to paste the drawing on it.`);
  return copySketches(() => list.map(pastable));
}

export function remove() {
  if (state.rulerSel != null) return void deleteRuler();
  // A face, an edge or a corner is not deleted, nor is its object once a pull has ended on it (see endLive).
  if (state.sel.type === 'face' || state.sel.type === 'edges' || state.sel.type === 'corners') return undefined;
  return run(async () => {
    // A drawing pulled up from, or pushed into, an object goes with what the pull did: the object
    // it is on, which the pull's end selects, stays.
    const live = state.live;
    const onto = live?.kind === 'extrude' && !live.isNew && live.steps.value !== 0 && state.sel.type === 'sketch';
    endLive();
    if (onto) {
      state.sel = NONE;
      return void setDoc({ ...live.base, sketches: live.base.sketches.filter((one) => one.id !== live.sketch.id) });
    }
    const s = state.sel;
    if (s.type === 'bodies') {
      const gone = new Set(s.ids);
      state.sel = NONE;
      // The drawings on a deleted object's faces go with it.
      setDoc({ ...state.doc, bodies: state.doc.bodies.filter((b) => !gone.has(b.id)), sketches: state.doc.sketches.filter((k) => !gone.has(k.host)) });
    } else if (s.type === 'sketches') {
      const gone = new Set(s.ids);
      state.sel = NONE;
      setDoc({ ...state.doc, sketches: state.doc.sketches.filter((one) => !gone.has(one.id)) });
    } else if (s.type === 'sketch') {
      const k = sketchOf(s.id);
      // With one shape of a combined drawing in focus, that shape alone goes.
      if (k && s.part != null && k.profile.kind === 'combo' && k.profile.parts[s.part]) {
        const parts = k.profile.parts.filter((_, i) => i !== s.part);
        const { shown, wall, ...rest } = k;
        setFailText('That shape cannot be taken out of the drawing.');
        const next = await withShown(parts.length > 1 ? { ...rest, profile: { ...k.profile, parts } }
          : { ...rest, profile: parts[0].profile, ...(parts[0].wall ? { wall: parts[0].wall } : {}) });
        state.sel = { type: 'sketch', id: s.id };
        return void setDoc(withSketch(state.doc, s.id, next));
      }
      state.sel = NONE;
      setDoc({ ...state.doc, sketches: state.doc.sketches.filter((one) => one.id !== s.id) });
    }
  });
}

// Merge, subtract or intersect the selected objects: the first is kept and takes the result.
function combine(kind, ids) {
  return run(async () => {
    endLive();
    const list = ids.map(body).filter(Boolean);
    if (list.length < 2) return;
    setFailText(`These objects could not be ${{ merge: 'merged', subtract: 'subtracted', intersect: 'intersected' }[kind]}. Faces that only just touch can cause this: overlap the objects a little more${list.length > 2 ? ', or take them two at a time' : ''}.`);
    let mesh;
    try {
      const apart = boxesApart(kind, list.map((b) => meshOf(b).bbox)) || meshesApart(kind, list);
      if (apart) throw new Error(apart);
      mesh = await combined(BOOL_OPS[kind], list.map((b) => b.key));
    } catch (error) {
      if (error.message === 'STOPPED') return toast('Stopped. Nothing changed.');
      if (error.message === 'TOO_SLOW') {
        return toast(`${{ merge: 'Merging', subtract: 'Subtracting', intersect: 'Intersecting' }[kind]} these objects took too long, so it was stopped. Nothing changed.`);
      }
      if (error.message === 'APART') return toast(kind === 'merge' ? 'These objects do not touch, so they cannot be merged into one.' : 'These objects do not overlap, so there is nothing to cut away.');
      if (error.message !== 'EMPTY') throw error;
      return toast(kind === 'intersect' ? 'These objects do not overlap.' : 'Nothing would be left.');
    }
    const [first, ...rest] = list;
    const gone = new Set(rest.map((b) => b.id));
    // Select several has done its work: left on, the next tap would take the object out of the
    // selection in place of selecting one of its faces.
    state.multi = false;
    state.sel = { type: 'bodies', ids: [first.id] };
    // The result stays in a group only when every object it was made from was in that group.
    // What is made with a mesh has the mesh's triangles for faces, so it is a mesh too, and no
    // low-poly solid (facets), which Shell is offered for.
    const isMesh = list.some((b) => b.mesh);
    const kept = withBody(state.doc, first.id, { ...O.joinedNotes(list.map((b) => body(b.id))), key: mesh.key, prim: null, mesh: isMesh || undefined, facets: (!isMesh && list.some((b) => b.facets)) || undefined });
    const doc = list.every((b) => b.group === first.group) ? kept : O.alone(kept, first.id);
    // Drawings on the objects that were taken in now belong to the one that is kept.
    setDoc({ ...doc, bodies: doc.bodies.filter((b) => !gone.has(b.id)), sketches: doc.sketches.map((k) => (gone.has(k.host) ? { ...k, host: first.id } : k)) });
  });
}

// The selected drawings, on one flat surface, become one: the first takes the others in (merge), loses where
// they are (subtract), or keeps only where they all are (intersect). The parts are kept, each
// with its own sizes, so they can still be changed, or separated again.
function combineSketches(kind, ids) {
  return run(async () => {
    endLive();
    const [a, ...others] = ids.map(sketchOf);
    if (!a || !others.length || others.some((k) => !k)) return undefined;
    if ([a, ...others].some(isLine)) return toast('A line bounds no area, so it cannot be combined.');
    const shifts = others.map((b) => ((a.host == null ? b.host == null : a.host === b.host) && Boolean(a.axis) === Boolean(b.axis) ? G.planeShift(a.plane, b.plane) : null));
    // Beside the Revolve axis, they must all be beside the same axis.
    if (shifts.some((shift) => !shift || (a.axis && (shift[0] || shift[1])))) return toast('Those drawings are not on the same flat surface.');
    const joins = (k) => (k.profile.kind === 'combo' && k.profile.op === kind && !k.wall ? k.profile.parts : null);
    // One more part of a drawing combined the same way joins its parts.
    const parts = joins(a) ? [...joins(a)] : [drawnPart(a)];
    others.forEach((b, i) => {
      const profile = shifts[i][0] || shifts[i][1] ? G.movedProfile(b.profile, shifts[i]) : b.profile;
      parts.push(...((kind === 'merge' && joins({ ...b, profile })) || [drawnPart(b, profile)]));
    });
    const { wall, shown, taper, twist, ...rest } = a;
    setFailText('Those drawings could not be combined.');
    let next;
    try {
      next = await withShown({ ...rest, ...(taper ? { taper } : {}), ...(twist ? { twist } : {}), profile: { kind: 'combo', op: kind, parts }, ...O.joinedNotes([a, ...others]) });
    } catch (error) {
      if (error.message !== 'EMPTY') throw error;
      return toast(kind === 'intersect' ? 'These drawings do not overlap.' : 'Nothing would be left.');
    }
    const gone = new Set(others.map((k) => k.id));
    // Left on, Select several would have the next tap take the new drawing out of the selection
    // in place of bringing one of its shapes into focus.
    state.multi = false;
    state.sel = { type: 'sketch', id: a.id };
    setDoc({ ...state.doc, sketches: state.doc.sketches.filter((k) => !gone.has(k.id)).map((k) => (k.id === a.id ? next : k)) });
    return undefined;
  });
}

// A combined drawing taken apart again into the drawings it was made from.
export function separateSketch(id) {
  return run(async () => {
    endLive();
    const sketch = sketchOf(id);
    if (!sketch || sketch.profile.kind !== 'combo') return;
    setFailText('That drawing could not be separated.');
    const { shown, taper, twist, wall, profile, note, ...rest } = sketch;
    const parts = [];
    // Its note stays on the first.
    for (const part of profile.parts) parts.push(await withShown({ ...rest, ...(note && !parts.length ? { note } : {}), id: newId(), profile: part.profile, ...(part.wall ? { wall: part.wall } : {}) }));
    state.sel = { type: 'sketch', id: parts[0].id };
    setDoc({ ...state.doc, sketches: state.doc.sketches.flatMap((k) => (k.id === id ? parts : [k])) });
  });
}

// Subtract cuts from the object that all the others overlap, the first picked of them if several
// do, so cutters made with Repeat and picked before the object still cut it. Else the first picked.
// What the kernel would say after trying, where the objects' boxes already tell: a merge or a
// cut where no two of them meet (APART), an intersection where any two are apart (EMPTY). Without
// it, merging a hundred copies set apart in a row ran into the time limit before being refused.
const TOUCH = 1e-3; // millimeters: boxes this close may still touch
export function boxesApart(kind, boxes) {
  const meet = (a, c) => a[0] <= c[3] + TOUCH && c[0] <= a[3] + TOUCH && a[1] <= c[4] + TOUCH && c[1] <= a[4] + TOUCH && a[2] <= c[5] + TOUCH && c[2] <= a[5] + TOUCH;
  // This runs at every change of the selection, which a Repeat leaves at hundreds of copies: it
  // stops at the first pair that settles it, and looks for a pair that meets only among boxes
  // that overlap along X, in order of where they start.
  if (kind === 'intersect') {
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (!meet(boxes[i], boxes[j])) return 'EMPTY';
    return null;
  }
  const inOrder = [...boxes].sort((a, c) => a[0] - c[0]);
  for (let i = 0; i < inOrder.length; i++) {
    for (let j = i + 1; j < inOrder.length && inOrder[j][0] <= inOrder[i][3] + TOUCH; j++) if (meet(inOrder[i], inOrder[j])) return null;
  }
  return 'APART';
}

// As boxesApart, from the objects' surfaces, for an intersection or a cut, which the kernel can take
// seconds over to refuse (a threaded rod in a nut, with a clearance). Only objects further apart than
// their meshes can be off are taken to be apart.
const MESH_OFF = 0.1; // each display mesh is made to within 0.05 mm (DISPLAY in kernel-base.js), and there are two
function meshesApart(kind, list) {
  if (kind === 'merge') return null;
  const [first, ...rest] = list.map(meshOf);
  if (kind === 'intersect') return rest.some((one) => G.meshesApart(first, one, MESH_OFF)) ? 'EMPTY' : null;
  return rest.every((one) => G.meshesApart(first, one, MESH_OFF)) ? 'APART' : null;
}

function cutFrom(ids) {
  const boxes = ids.map((id) => meshOf(body(id)).bbox);
  const meet = (a, c) => [0, 1, 2].every((i) => a[i] < c[i + 3] && c[i] < a[i + 3]);
  const k = boxes.findIndex((box, i) => boxes.every((other, j) => i === j || meet(box, other)));
  return k > 0 ? [ids[k], ...ids.filter((_, i) => i !== k)] : ids;
}

// Merge, Subtract and Intersect act on what is selected: two objects or more, or two drawings or more.
export function boolButton(kind) {
  const ids = selectedIds().filter(body);
  if (ids.length >= 2) combine(kind, kind === 'subtract' ? cutFrom(ids) : ids);
  else if (state.sel.type === 'sketches') combineSketches(kind, state.sel.ids);
}

// record false shows a color while the picker is open without adding an undo step.
export function setColor(id, color, record = true) {
  // The color it has already, unless the picker has only shown it so far.
  if (record && [body(id), bodyIn(state.history[state.at], id)].every((b) => b?.color === color)) return undefined;
  return run(async () => setDoc(withBody(state.doc, id, { color }), record));
}

// A face's own color, or the object's again (null): s is the face selected. record: as setColor's.
export function setFaceColor(s, color, record = true) {
  const colorOf = (b) => (b?.key === s.key && b.faceColors?.[s.face]) || null;
  if (record && [body(s.bodyId), bodyIn(state.history[state.at], s.bodyId)].every((b) => colorOf(b) === color)) return undefined;
  return run(async () => {
    // A pull put back to nothing is still under way, and its next step is made from the model as
    // it was when it began, without this color: it ends here.
    endLive();
    const b = bodyForFeature(s);
    if (!b) return;
    const colors = { ...(b.faceColors || {}) };
    if (color) colors[s.face] = color;
    else delete colors[s.face];
    const { faceColors, ...rest } = b;
    const next = Object.keys(colors).length ? { ...rest, faceColors: ownColors(colors, b.key) } : rest;
    setDoc({ ...state.doc, bodies: state.doc.bodies.map((one) => (one.id === b.id ? next : one)) }, record);
  });
}

export function setModelName(name) {
  if (name === state.doc.name) return undefined;
  return run(async () => {
    endLive();
    setDoc({ ...state.doc, name });
  });
}

export function setName(id, name) {
  const clean = name.trim().slice(0, 40);
  if (!clean || !body(id) || body(id).name === clean) return renderInspector();
  return run(async () => setDoc(withBody(state.doc, id, { name: clean })));
}

// A body's own sizes after a rigid transform, or null if the transform mirrors it and its shape
// is not symmetric.
export function movedPrim(b, matrix) {
  if (!b.prim) return null;
  let m = matrix.clone().multiply(new THREE.Matrix4().fromArray(b.prim.m));
  if (matrix.determinant() < 0) {
    const symmetric = MIRROR_KEEPS.includes(b.prim.kind) || (b.prim.kind === 'revolve' && b.prim.p.angle >= 360);
    if (!symmetric) return null;
    m = m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    // A mirror turns a twist the other way.
    if (b.prim.p.twist) return { ...b.prim, p: { ...b.prim.p, twist: -b.prim.p.twist }, m: m.toArray() };
  }
  return { ...b.prim, m: m.toArray() };
}

// New bodies made from others, each by its own rigid transform (a matrix, or steps when it
// mirrors). Returns the new bodies.
// The prim of a low-poly solid's mirrored copy: the smooth solid behind it is mirrored too, so that
// the copy has its own Detail and can go smooth.
async function mirroredLowPoly(b, steps, matrix) {
  const smooth = await op('xform', { key: (await smoothOf(b.prim)).key, steps });
  const [brep] = await kernel.call('brep', { keys: [smooth.key] });
  const was = movedPrim({ prim: smoothPrim(b.prim) }, matrix);
  const { detail, facets, from, cut, k = 1 } = b.prim.p;
  // The facets go where the smooth solid has gone, the other way round where it was turned inside out.
  let only = null;
  if (b.prim.p.only) {
    const to = matrix.clone().multiply(new THREE.Matrix4().fromArray(b.prim.m)).multiply(new THREE.Matrix4().makeScale(k, k, k));
    only = Object.fromEntries(Object.entries(await ownFacets(b)).map(([face, { p, t }]) => [face, {
      p: p.flatMap((_, i) => (i % 3 ? [] : V(p.slice(i, i + 3)).applyMatrix4(to).toArray().map((x) => Math.round(x * 1e9) / 1e9))),
      t: to.determinant() < 0 ? t.flatMap((_, i) => (i % 3 ? [] : [t[i], t[i + 2], t[i + 1]])) : t
    }]));
  }
  return { kind: 'lowpoly', p: { brep, detail, k: 1, was, frame: G.frameOf(smooth), ...(only ? { only, facets, from } : {}), ...(cut ? { cut } : {}) }, m: new THREE.Matrix4().toArray() };
}

export async function copiesOf(list, matrixFor, stepsFor) {
  const made = [];
  for (const [index, b] of list.entries()) {
    const matrix = matrixFor(b, index);
    const steps = stepsFor && stepsFor(b, matrix);
    const mesh = steps ? await op('xform', { key: b.key, steps }) : await placed(b.key, matrix);
    const prim = steps && isLowPoly(b) ? await mirroredLowPoly(b, steps, matrix) : movedPrim(b, matrix);
    made.push({ id: newId(), name: nextName(kindName(b)), color: b.color, ...(b.faceColors ? { faceColors: b.faceColors } : {}), key: mesh.key, prim, ...(b.mesh ? { mesh: true } : {}), ...(b.facets ? { facets: true } : {}) });
  }
  // Copies of objects that were grouped together are a group of their own.
  return O.copyGroups(state.doc, list, made, lastGroup());
}

// Mirrored copies of the selection, beside it across its right, back or top side, so a half can be
// made whole and merged.
function mirrorCopies(ids, axis) {
  return run(async () => {
    endLive();
    const list = ids.map(body).filter(Boolean);
    if (!list.length || !roomFor(list.length)) return;
    setFailText('The mirrored copy could not be made.');
    const box = boxOf(ids);
    const i = 'xyz'.indexOf(axis);
    const origin = [0, 0, 0];
    origin[i] = box[i + 3];
    const normal = [0, 0, 0];
    normal[i] = 1;
    const flip = [1, 1, 1];
    flip[i] = -1;
    const matrix = translation(...origin).multiply(new THREE.Matrix4().makeScale(...flip)).multiply(translation(...origin.map((v) => -v)));
    setBusyAt([(box[0] + box[3]) / 2 + (i === 0 ? box[3] - box[0] : 0), (box[1] + box[4]) / 2 + (i === 1 ? box[4] - box[1] : 0), (box[2] + box[5]) / 2]);
    const made = await copiesOf(list, () => matrix, () => [{ m: { normal, origin } }]);
    state.sel = { type: 'bodies', ids: made.map((b) => b.id) };
    setDoc({ ...state.doc, bodies: [...state.doc.bodies, ...made] });
  });
}

// Mirrored copies of the selected drawings, beside them across their right, back or top side, as
// mirrorCopies does for objects. Each copy keeps its own drawing plane's way of measuring, so its
// outline is reflected in the plane (G.mirroredProfile). A copy stays on the face of an object only
// where it lies in the same plane; one beside the Revolve axis stays on the bed, beside its own axis.
function mirrorSketches(ids, axis) {
  return run(async () => {
    endLive();
    const list = ids.map(sketchOf).filter(Boolean);
    if (!list.length) return;
    setFailText('The mirrored copy could not be made.');
    const i = 'xyz'.indexOf(axis);
    let edge = -Infinity;
    for (const k of list) {
      for (const [u, v] of G.rimOf(k)) edge = Math.max(edge, G.fromPlane(k.plane, u, v)[i]);
    }
    const across = (p) => p.map((value, c) => (c === i ? 2 * edge - value : value));
    const turn = (d) => d.map((value, c) => (c === i ? -value : value));
    const made = [];
    for (const k of list) {
      const { plane } = k;
      const at = across(plane.o);
      // The Revolve board clips negative radii. Reflect the drawing across its right
      // edge on that board, keeping its axis to the left of the reflected outline.
      const next = k.axis ? { ...plane, o: [plane.o[0], at[1], 0] } : G.planeFrom(at, turn(plane.n));
      const y = G.vec.cross(plane.n, plane.x);
      const su = Math.sign(G.vec.dot(turn(plane.x), next.x)) || 1;
      const sv = Math.sign(G.vec.dot(turn(y), G.vec.cross(next.n, next.x))) || 1;
      const { shown, host, note, ...rest } = k;
      const copy = { ...rest, id: newId(), plane: next, profile: G.mirroredProfile(k.profile, su, sv, G.toPlane(next, at)),
        host: host != null && G.planeShift(plane, next) ? host : null, ...(k.twist && !k.axis ? { twist: -k.twist } : {}) };
      made.push(await withShown(copy));
    }
    state.sel = sketchSel(made.map((k) => k.id));
    setDoc({ ...state.doc, sketches: [...state.doc.sketches, ...made] });
  });
}

// Objects or drawings, whichever are selected, mirrored.
export function mirrorSelection(axis) {
  if (state.live) return pulled(() => mirrorSelection(axis));
  if (wrappedIn(selectedSketches())) return void toast(WRAP_STAYS);
  return selectedSketches().length ? mirrorSketches(selectedSketches(), axis) : mirrorCopies(selectedIds(), axis);
}

// Lines the selected objects up on one axis: by their low sides (at = 0), centers (0.5) or high
// sides (1), within the box around them all. A group lines up as one, so that its objects, as the
// two leaves of a hinge, stay as they are put together.
function alignBodies(ids, axis, at) {
  if (O.alignUnits(state.doc, ids).length < 2) return undefined;
  const box = boxOf(ids);
  const i = 'xyz'.indexOf(axis);
  // Centers are true centers (centroids), not the middles of boxes, which are off for a pentagon;
  // a part that turns about an axis, such as a threaded rod, is centered on the middle of its axis.
  const middleOf = (b) => (G.axisMiddle(b.prim) ?? G.meshCentroid(meshOf(b)))[i];
  const units = O.alignUnits(state.doc, ids).map((unit) => {
    const bbox = boxOf(unit);
    const list = unit.map(body);
    // An open mesh has no volume to weigh, or one below zero.
    const weights = list.map((b) => Math.max(1e-9, meshOf(b).volume || 0));
    const middle = list.reduce((sum, b, k) => sum + middleOf(b) * weights[k], 0) / weights.reduce((sum, w) => sum + w, 0);
    return { ids: unit, bbox, place: at === 0.5 ? middle : bbox[i] + at * (bbox[i + 3] - bbox[i]) };
  });
  const target = G.alignTarget(units, box, i, at);
  return transformEach(ids, (b) => {
    const d = [0, 0, 0];
    d[i] = target - units.find((unit) => unit.ids.includes(b.id)).place;
    return Math.abs(d[i]) > 1e-9 ? translation(...d) : null;
  });
}

// ---------- Align for drawings ----------

// A drawing moves only across its own plane, so a shift d along axis i is the slide (du, dv) in
// the plane that goes d that way, or null for a plane square to the axis. One beside the Revolve
// axis stays on its side of the axis and above the bed, as when it is dragged.
function slideAlong(k, i, d) {
  const x = k.plane.x[i];
  const y = G.vec.cross(k.plane.n, k.plane.x)[i];
  const reach = x * x + y * y;
  if (reach < 1e-6 || Math.abs(d) < 1e-9) return null;
  let step = [d * x / reach, d * y / reach];
  if (k.axis) {
    const own = G.outline2d(k.profile);
    const low = G.box2d(own.length ? own : G.rimOf(k)).slice(0, 2).map((value) => -Math.max(0, value));
    step = step.map((value, c) => Math.max(low[c], value));
  }
  return step;
}

// The box around a drawing in space, [x0, y0, z0, x1, y1, z1], and its middle (as dragging finds it).
function sketchBox(k) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const [u, v] of G.rimOf(k)) {
    G.fromPlane(k.plane, u, v).forEach((value, i) => {
      box[i] = Math.min(box[i], value);
      box[i + 3] = Math.max(box[i + 3], value);
    });
  }
  return box;
}
const sketchMiddle = (k) => G.fromPlane(k.plane, ...G.sketchCenter(k));

// The drawings that can be moved: not on a locked object.
function movableSketches(ids) {
  return ids.map(sketchOf).filter((k) => k && !(k.host != null && body(k.host)?.locked) && sketchBox(k).every(Number.isFinite));
}

// Each drawing slid by the shift shiftOf(drawing) gives along axis i, worked out when the move runs.
function slideSketches(ids, i, shiftOf) {
  return run(async () => {
    endLive();
    const list = movableSketches(ids);
    if (list.length < 2) return;
    setFailText('That drawing could not be moved there.');
    const shifts = shiftOf(list);
    let doc = state.doc;
    for (const k of list) {
      const step = slideAlong(k, i, shifts.get(k.id) ?? 0);
      if (!step) continue;
      const moved = shiftedSketch(k, step);
      doc = withSketch(doc, k.id, k.axis ? await withShown(moved) : moved);
    }
    if (doc !== state.doc) setDoc(doc);
  });
}

// Lines the selected drawings up on one axis, as alignBodies does objects. A drawing whose
// plane is square to the axis cannot move that way and stays where it is.
function alignSketches(ids, axis, at) {
  const i = 'xyz'.indexOf(axis);
  return slideSketches(ids, i, (list) => {
    const boxes = list.map(sketchBox);
    const box = [0, 1, 2].map((c) => Math.min(...boxes.map((b) => b[c]))).concat([0, 1, 2].map((c) => Math.max(...boxes.map((b) => b[c + 3]))));
    const placeOf = (k, b) => (at === 0.5 ? sketchMiddle(k)[i] : b[i] + at * (b[i + 3] - b[i]));
    const items = list.map((k, n) => ({ bbox: boxes[n], place: placeOf(k, boxes[n]) }));
    const target = G.alignTarget(items, box, i, at);
    return new Map(list.map((k, n) => [k.id, target - items[n].place]));
  });
}

// Align's line-up buttons, for the selected objects or drawings.
export const alignSelection = (axis, at) => (wrappedIn(selectedSketches()) ? void toast(WRAP_STAYS) : selectedSketches().length ? alignSketches(selectedSketches(), axis, at) : alignBodies(selectedIds(), axis, at));
