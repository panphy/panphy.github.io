/* PanPhy3D app: live operations: pulling a face, rounding edges, pulling a drawing, moving
   corners. One of the app's parts, which run in the order js/app.js lists. */
import './app-sizes.js?v=20261221e';
import * as G from './geom.js?v=20261221e';
import * as O from './objects.js?v=20261221e';
import * as U from './units.js?v=20261221e';
import { createLiveSteps, previewsDrag } from './live.js?v=20261221e';
import {
  MESSAGES, body, bodyIn, isLine, kernel, meshOf, newId, nextColor, nextName, onBoard, payloads, roomFor, sketchOf, state, thinnest,
  threaded, toast, view, withBody
} from './app-state.js?v=20261221e';
import { chain, collect, pending, run, setBusyAt, slowNotice } from './app-kernel.js?v=20261221e';
import { pushHistory, refresh, showCornerMarks, tellReshaped, withFaceColors } from './app-document.js?v=20261221e';
import { showCornerHints } from './app-tools.js?v=20261221e';
import { label, setLabel, updateHandles } from './app-knobs.js?v=20261221e';
import { sketchSpots, slid, withHosted } from './app-commands.js?v=20261221e';
import { renderInspector } from './app-inspector.js?v=20261221e';
import { updateChrome } from './app-chrome.js?v=20261221e';
import { scheduleSave } from './app-files.js?v=20261221e';

// ---------- Live operations: pull a face, round edges, pull a drawing ----------

// Shapes the kernel has been slow to pull, round or pull a drawing onto: the next such operation
// on them previews at once.
export const slowShapes = new Set();

// A threaded rod's end, or a worm's: the two caps are the only flat faces of a solid-middle,
// point-out coil, or of a worm. It is pulled straight. A solid that no longer says what it was made
// as is taken for a rod by its shape (G.isRodEnd), which a twisted box has as well.
const madeRod = (prim) => (prim.kind === 'coil' && threaded(prim.p)) || prim.kind === 'worm';
function isCapFace(s) {
  const prim = body(s.bodyId).prim;
  return prim ? madeRod(prim) : G.isRodEnd(payloads.get(s.key), s.face);
}
// Whether a face has no Twist: the end of what is known to be a rod or a worm. A guess by shape
// does not take the Twist away, since a twisted box or prism has the shape too.
export function twistless(s) {
  const prim = body(s.bodyId)?.prim;
  return Boolean(prim) && madeRod(prim);
}

// A twisted pull makes a winding face of every side of the face's outline: with many sides (a
// gear's end) a step takes seconds, so such a pull previews from its first step.
const TWIST_SIDES = 12;
export function twistSlow(s) {
  if (!s.twist) return false;
  const { edgeFaces } = payloads.get(s.key);
  let sides = 0;
  for (let e = 0; e < edgeFaces.length / 2; e++) if (edgeFaces[e * 2] === s.face || edgeFaces[e * 2 + 1] === s.face) sides++;
  return sides > TWIST_SIDES;
}

// The twist a pull of the face s goes with at a distance: pushed in, a face goes straight (a twisted
// push left thin fins round the edge, loose ones where a gear turned by a tooth).
const twistAt = (s, value) => (value > 0 && s.twist) || 0;

export function beginLive() {
  if (state.live?.finishing) return null;
  if (state.live) return state.live;
  if (pending) return null;
  const s = state.sel;
  let live;
  if (s.type === 'face' && s.planar) {
    const mesh = payloads.get(s.key);
    live = { kind: s.dome ? 'dome' : 'pull', bodyId: s.bodyId, sel: s, cap: isCapFace(s), freeform: mesh.hasSplineSurface };
  } else if (s.type === 'edges') live = { kind: 'fillet', bodyId: s.bodyId, sel: s };
  // Corners move by a vector, across their plane or along its arrow (cornerSlideGesture,
  // cornerMoveGesture). A step's value is the number of the offset it is at in offsets (see
  // cornerOffset); 0 is none.
  else if (s.type === 'corners') live = { kind: 'corners', bodyId: s.bodyId, sel: s, offsets: [[0, 0, 0]] };
  else if (s.type === 'sketch') {
    const sketch = sketchOf(s.id);
    if (!sketch || sketch.axis || isLine(sketch) || onBoard(sketch)) return null;
    const hosted = sketch.host != null && body(sketch.host);
    if (!hosted && !roomFor()) return null; // it would be one object more
    live = { kind: 'extrude', sketch, isNew: !hosted, bodyId: hosted ? sketch.host : newId() };
  } else return null;
  live = { ...live, base: state.doc, at: null };
  // A solid with spline surfaces is slow to cut, so its pulls preview from the first step, as do
  // operations on a solid a slow step made, and text pulled from a solid's face: its letters,
  // each a fuse or cut, took seconds before a drag moved at all.
  const host = live.kind === 'extrude' ? (live.isNew ? null : body(live.bodyId)) : body(live.bodyId);
  const hostMesh = host && meshOf(host);
  const lettered = live.kind === 'extrude' && Boolean(host) && G.textsIn(live.sketch.profile).length > 0;
  const slow = Boolean(hostMesh && (hostMesh.hasSplineSurface || slowShapes.has(host.key) || lettered)) || (live.kind === 'pull' && twistSlow(s));
  live.steps = createLiveSteps(liveHooks(live), { slow });
  state.live = live;
  if (live.kind === 'corners') kernel.call('cornerFollow', { key: s.key, corners: s.pts }).then((follow) => { live.follow = follow; }, () => {});
  return live;
}

function liveCall(live, value) {
  const s = live.sel; // not what is selected now: another tap may have come while this was waiting
  if (live.kind === 'pull') return ['pushPull', { key: s.key, face: s.face, n: s.n, dist: value, twist: twistAt(s, value) }];
  if (live.kind === 'dome') return ['dome', { key: s.key, face: s.face, n: s.n, height: value, top: s.top || null }];
  if (live.kind === 'fillet') return ['fillet', { key: s.key, edges: s.edges, radius: value, chamfer: s.chamfer }];
  // A drag's steps leave out the corners the solid can move next: the last is listed once it rests.
  if (live.kind === 'corners') return ['moveCorners', { key: s.key, corners: s.pts, by: live.offsets[value], list: !live.dragging }];
  const host = live.isNew ? null : bodyIn(live.base, live.bodyId).key;
  return ['extrude', { profile: live.sketch.profile, plane: live.sketch.plane, dist: value, host, wall: live.sketch.wall, taper: live.sketch.taper || 0, twist: live.sketch.twist || 0, wrap: live.sketch.wrap || null }];
}

function liveDoc(live, mesh) {
  const base = live.base;
  if (!mesh) {
    // A drawing's taper or twist changed while it was pulled is kept when it goes back down to nothing.
    const sketch = live.kind === 'extrude' && !base.sketches.includes(live.sketch) ? live.sketch : null;
    return sketch ? { ...base, sketches: base.sketches.map((k) => (k.id === sketch.id ? sketch : k)) } : base;
  }
  if (live.kind !== 'extrude') {
    const doc = withBody(base, live.bodyId, { key: mesh.key, prim: null });
    // The drawings on a pulled face go with it.
    const riders = live.kind === 'pull' && live.steps.value ? ridersOf(live) : [];
    return riders.length ? withHosted(doc, live.bodyId, (k) => (riders.includes(k.id) ? ridden(live, k) : k)) : doc;
  }
  const sketches = base.sketches.filter((k) => k.id !== live.sketch.id);
  if (!live.isNew) return { ...withBody(base, live.bodyId, { key: mesh.key, prim: null, ...O.joinedNotes([bodyIn(base, live.bodyId), live.sketch]) }), sketches };
  if (!live.name) Object.assign(live, { name: nextName('Solid'), color: nextColor() });
  return { ...base, sketches, bodies: [...base.bodies, { id: live.bodyId, name: live.name, color: live.color, key: mesh.key, prim: null, ...O.joinedNotes([live.sketch]) }] };
}

// A drawing on the face a pull moves, gone with it: slid out or in, and turned with a face pulled out twisted
// about the face's middle (the kernel turns the face about the middle of its outline's box),
// counterclockwise seen from outside for a positive twist.
function ridden(live, k) {
  const { n, key, face } = live.sel;
  const value = live.steps.value;
  const twist = twistAt(live.sel, value);
  const moved = slid(k, n, value);
  if (!twist) return moved;
  return G.turnedSketch(moved, twist, G.toPlane(moved.plane, G.vec.add(faceMiddle(key, face), G.vec.mul(n, value))));
}

// The middle of the box round a face, about which a twisted pull turns it.
function faceMiddle(key, face) {
  const mesh = payloads.get(key);
  const [start, count] = [mesh.faceGroups[face * 2], mesh.faceGroups[face * 2 + 1]];
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = start; i < start + count; i++) {
    for (let c = 0; c < 3; c++) {
      const v = mesh.positions[3 * mesh.indices[i] + c];
      low[c] = Math.min(low[c], v);
      high[c] = Math.max(high[c], v);
    }
  }
  return G.vec.mul(G.vec.add(low, high), 0.5);
}

// The drawings that lie on the face a live pull moves, by id: found once for each face pulled.
function ridersOf(live) {
  if (live.ridersOn !== live.sel) {
    const { key, face, n } = live.sel;
    const mesh = payloads.get(key);
    const rides = (k) => k.host === live.bodyId && G.vec.dot(k.plane.n, n) > 0.999 && sketchSpots(k).some((spot) => G.onFlatFace(mesh, face, spot, n));
    Object.assign(live, { ridersOn: live.sel, riders: live.base.sketches.filter(rides).map((k) => k.id) });
  }
  return live.riders;
}

function liveLabel(live, value) {
  return `${live.kind === 'fillet' && !live.sel.chamfer ? 'R ' : ''}${U.length(value)}`;
}

// Why the kernel refused a live step, as its label and toast say it.
function failReason(live, error) {
  const code = error.message;
  if (live.kind === 'fillet') {
    const what = live.sel.edges.length > 1 ? 'These edges' : 'This edge';
    if (code === 'NO_ROUND') return 'This edge runs into a point and cannot be rounded';
    if (code === 'NO_ROUND_HERE') return `${what} cannot be ${live.sel.chamfer ? 'chamfered' : 'rounded'} here`;
    return 'Too large for this edge';
  }
  if (live.kind === 'corners') return (MESSAGES[code] || MESSAGES.CORNER_FOLD).replace(/\.$/, '');
  return { EMPTY: 'Nothing would be left', NO_TAPER: 'Too steep for this height', TWIST_STEEP: 'Too much twist for this distance', NO_WALL: 'The wall is too thick', NO_DOME: 'This outline cannot be domed', NO_DOME_TOP: 'The whole outline must be seen from the top' }[code] || 'Not possible here';
}

// A round's or dome's preview is checked, and so is a preview of moved corners: once the drag
// rests on a value, the kernel builds it in the background (steps.check), and the preview turns
// red with the reason where it refuses. What the checks found, for the selection they were made
// on: value → reason, or null where the kernel built it.
//
// For corners the kernel has the last word the other way too. The preview's own test for folds
// is of triangles, and can take for a fold what the kernel makes (two faces that run close beside
// a corner where they touch): a move it holds back is asked of the kernel once the drag rests
// there (holdRefused), and if the kernel makes it, the solid it made is shown.
const CHECK_REST_MS = 300;
const checks = (live) => {
  if (live.checksOf !== live.sel) Object.assign(live, { checksOf: live.sel, checks: new Map() });
  return live.checks;
};
// Why the preview of value cannot be made, or null as far as the checks know. A round refused at
// one size is taken to be refused at any larger one, unless a check of one as large worked.
function previewFault(live, value) {
  const found = checks(live);
  if (found.has(value)) return found.get(value);
  if (live.kind !== 'fillet') return null;
  let fault = null;
  for (const [size, why] of found) {
    if (why == null && size >= value) return null;
    if (why != null && (size <= value || why !== 'Too large for this edge')) fault = why;
  }
  return fault;
}
// The value a check is wanted for: the preview's, or while a dome's top knob is dragged
// (live.knobShow), the height built, from the top the knob is at.
const checkedValue = (live) => (live.knobShow ? live.steps.value : live.steps.preview);
function scheduleCheck(live, value) {
  clearTimeout(live.checkTimer);
  if (live.kind !== 'fillet' && live.kind !== 'dome' && live.kind !== 'corners') return;
  // A drag back to nothing shows nothing to check: asked for a round or dome of no size, the
  // kernel refused, and the refusal was taken for every size after it.
  if (!value || checks(live).has(value)) return;
  live.checkTimer = setTimeout(() => {
    if (state.live !== live || live.finishing || checkedValue(live) !== value) return;
    // The kernel still checks what was there before, or builds the step that turned the drag to
    // previews: once it is done.
    if (live.steps.checking || live.steps.busy) return scheduleCheck(live, value);
    live.steps.check(value);
  }, CHECK_REST_MS);
}

// A move of corners the preview holds back as a fold: the kernel is asked once the drag has
// rested on it (live.held), unless it has been asked before.
function holdRefused(live, value) {
  live.held = value;
  const ask = () => {
    if (state.live !== live || live.finishing || !live.dragging || live.held !== value) return;
    if (live.steps.checking || live.steps.busy) return void (live.heldTimer = setTimeout(ask, CHECK_REST_MS));
    live.steps.check(value);
  };
  live.heldTimer = setTimeout(ask, CHECK_REST_MS);
}

// A dome's top knob moved to a new top (the selection, live.sel, has it): any check of the old
// one is no use, and the new one is checked once the knob rests. show(fault) draws the dome
// from the knob's top, red with the reason where the kernel refused it (fault, or null).
// show null: the knob is let go or went back to the top already built.
// keep: the knob is let go on its top, and a check of it is the dome to make.
export function checkDomeTop(live, show, keep = false) {
  if (!keep) live.steps.forget();
  live.knobShow = show;
  if (!show) return void clearTimeout(live.checkTimer);
  show(previewFault(live, live.steps.value));
  scheduleCheck(live, live.steps.value);
}

// A rounding's preview is its outline on the solid as it was before the drag.
function showLivePreview(live, first = false) {
  const { target, thin } = noteStop(live, pullStop(live, live.steps.preview));
  const fault = live.kind === 'fillet' || live.kind === 'dome' || live.kind === 'corners' ? previewFault(live, target) : null;
  if (first) refresh();
  else {
    updateHandles();
    renderInspector();
  }
  if (live.kind === 'pull') {
    const { key, face, n } = live.sel;
    const twist = twistAt(live.sel, target);
    view.previewPull(live.bodyId, face, n, target, live.cap && target > 0 && !twist, twist, twist ? faceMiddle(key, face) : null);
  }
  // A dome's preview is its outline over the face: copies of the face's outline, shrunk and raised.
  else if (live.kind === 'dome') view.previewRound(live.bodyId, target !== 0 ? G.domeOutline(payloads.get(live.sel.key), live.sel.face, live.sel.n, target, live.sel.top) : null, Boolean(fault));
  else if (live.kind === 'fillet') {
    const s = live.sel;
    live.frames ??= G.roundFrames(payloads.get(s.key), s.edges);
    view.previewRound(live.bodyId, target > 0 ? G.roundOutline(live.frames, target, s.chamfer) : null, Boolean(fault));
  } else if (live.kind === 'extrude') {
    // A new solid takes its name and color now, so the preview shows the color it will have (liveDoc).
    if (live.isNew && !live.name) Object.assign(live, { name: nextName('Solid'), color: nextColor() });
    const color = live.isNew ? live.color : bodyIn(live.base, live.bodyId).color;
    view.previewExtrude(live.sketch, target, color, live.isNew || target > 0);
  } else if (live.kind === 'corners') {
    // The solid as it was before the move, which a preview shows (showBodies), with its points at
    // the corners moved to where the drag has them.
    const by = live.offsets[target] || [0, 0, 0];
    view.previewCorners(live.bodyId, cornerPreviewAt(live, by), (lines) => G.lineShares(live.prep, lines), by);
    showCornerMarks();
    showCornerHints();
  }
  // The label stays where the drag put it, saying what the drag says (see showLabel).
  if (label.text) setLabel(fault || (live.labelOf ? live.labelOf(target) : pullText(live, target)), label.where, thin || Boolean(fault));
}

// The number of a step of a corner move by the vector by: a new one, unless by is the last asked for.
export function cornerOffset(live, by) {
  const last = live.offsets.length - 1;
  if (by.every((v, i) => v === live.offsets[last][i])) return last;
  if (by.every((v) => v === 0)) return 0;
  live.offsets.push(by);
  return last + 1;
}
// Where the corners being moved are now, and their plane, which is shown standing still as they slide
// across it (G.slidPlane), and larger only once one would leave it: as a preview shows them, or as the
// solid was last made.
const cornerBy = (live) => live.offsets[live.steps.preview ?? live.steps.value] || [0, 0, 0];
export const movedCorners = (live) => live.sel.pts.map((p) => G.vec.add(p, cornerBy(live)));
export function movedPlane(live) {
  const plane = G.slidPlane(live.sel.plane, cornerBy(live));
  live.half = G.planeGrown(plane, live.half ?? plane.half, movedCorners(live)); // no smaller again in this move
  return { ...plane, half: live.half };
}
// How far the corners being moved have gone across their plane and off it: [u, v, n] (see
// G.planeAxes), as their fields show it. None where no move of them is open.
export function cornerParts() {
  const live = state.live;
  if (live?.kind !== 'corners' || live.sel !== state.sel) return [0, 0, 0];
  const by = cornerBy(live);
  const { u, v, n } = live.sel.plane;
  return [u, v, n].map((way) => G.vec.dot(by, way) + 0);
}
// One part of that typed (k: 0 and 1 across the plane, 2 off it), as Pull is typed for a face:
// the move stays open, so a drag or another value goes on from it, all one undo step.
export function setCornerPart(k, value) {
  if (pending && (!state.live || state.live.finishing)) {
    const sel = state.sel;
    return chain.then(() => { if (state.sel === sel) setCornerPart(k, value); });
  }
  const live = beginLive();
  if (!live || live.kind !== 'corners') return;
  const parts = cornerParts();
  parts[k] = value;
  const { u, v, n } = live.sel.plane;
  const by = [0, 1, 2].map((i) => u[i] * parts[0] + v[i] * parts[1] + n[i] * parts[2]);
  liveSet(live, cornerOffset(live, by));
  liveCommit().then(() => renderInspector());
}

export function clearLivePreview() {
  view.previewCorners(null);
  view.previewPull();
  view.previewRound();
  view.previewExtrude();
}

// A corner move previews once the kernel has said how the faces round those corners follow
// (live.follow); until then its steps are built.
const previewable = (live, value) => (live.kind !== 'corners' || live.follow !== undefined) && previewsDrag({ kind: live.kind, slow: live.steps.slow, cap: live.cap, taper: live.sketch?.taper, twist: live.sketch?.twist }, value);

// A drag and a release can both need the same measurement. The mesh stays on the UI thread
// for picking while the worker measures its copy, and only this face's gesture uses the answer.
function measurePullWall(live) {
  if (!live.wallReady) {
    const { key, face, n } = live.sel;
    const { positions, normals, indices, faceGroups } = payloads.get(key);
    const straightCap = live.cap && live.freeform;
    live.wallReady = kernel.call('wallBehind', { key, mesh: { positions, normals, indices, faceGroups }, face, n, straightCap }).then(({ wall, deepest, straight, twisted }) => {
      live.twisted = twisted;
      live.wall = wall;
      live.straight = straight;
      // A cut just past the wall would leave material behind part of the face: no way through.
      live.uneven = deepest - wall > THROUGH_PAST;
      if (state.live === live && live.steps.preview < 0) showLivePreview(live);
    });
  }
  return live.wallReady;
}

// Keep an expensive boolean off the pointer path. A cut or a pull into another feature
// shows the swept outline, since part of that volume may already be outside or inside the body.
// A threaded rod's end, a solid with spline surfaces, and a solid whose last pull step was slow
// preview; anything else is built at each step (live.js keeps only the newest request).
// The preview of a corner move by the offset by: the solid as it was, which a preview shows,
// with its faces made as the kernel will make them (G.previewMesh).
// The last one made is kept: a drag's step asks for it twice, to test it for folds (liveSet) and
// to show it, and each making copies the whole mesh.
function cornerPreviewAt(live, by) {
  live.prep ??= G.cornerPreview(meshOf(bodyIn(live.base, live.bodyId)), live.sel.pts, live.follow);
  if (live.shownBy !== by) Object.assign(live, { shownBy: by, shown: G.previewMesh(live.prep, by) });
  return live.shown;
}

// A corner move the kernel refused goes as far as it can instead: halfway back toward the last
// one that worked, in Snap steps measured on the corners' plane, again and again until the two
// are a step apart (live.foldBad: the nearest refused). A drag's preview, which cannot know every
// fold the kernel finds, was otherwise thrown away whole on release. The number of the step to
// try next, or null where there is none between.
function cornerHalfway(live) {
  const { u, v, n } = live.sel.plane;
  const parts = (w) => [u, v, n].map((way) => G.vec.dot(w, way));
  const good = parts(live.offsets[live.steps.value] || [0, 0, 0]);
  const bad = parts(live.foldBad);
  const step = state.snap || 0.1;
  // Half the way on from the one that worked, so a part of the move that is the same in both
  // (a typed 2.5 off the Snap grid) is kept as it is.
  const mid = good.map((x, i) => x + G.snapTo((bad[i] - x) / 2, step));
  const same = (p, q) => p.every((x, i) => Math.abs(x - q[i]) < 1e-9);
  if (same(mid, good) || same(mid, bad)) return null;
  return cornerOffset(live, [0, 1, 2].map((k) => u[k] * mid[0] + v[k] * mid[1] + n[k] * mid[2]));
}

export function liveSet(live, value, dragging = false) {
  const steps = live.steps;
  live.foldBad = null; // a new value ends a search for how far the last could go
  clearTimeout(live.heldTimer);
  live.held = null;
  // A preview of moved corners that would fold the solid through itself stays where it was, as a
  // step the kernel refuses does: it drew faces crossing and flickering through one another. The
  // label says why, and a release makes the solid where the preview stands. A move held back is
  // asked of the kernel if the drag rests on it (holdRefused), and what the kernel has made of
  // this very move (checks) is shown as the kernel made it: the preview cannot draw it right.
  if (dragging && live.kind === 'corners' && previewable(live, value)) {
    const preview = cornerPreviewAt(live, live.offsets[value] || [0, 0, 0]);
    if (G.previewFolds(preview)) {
      if (checks(live).get(value) === null) {
        live.asked = value;
        steps.request(value);
        return;
      }
      if (label.text) setLabel(MESSAGES[preview.stiff ? 'CORNER_STIFF' : 'CORNER_FOLD'].replace(/\.$/, ''), label.where, true);
      if (!preview.stiff && !checks(live).has(value)) holdRefused(live, value);
      return;
    }
  }
  if (dragging) live.asked = value;
  if (dragging && previewable(live, value)) {
    const first = steps.preview == null;
    steps.drag(value);
    showLivePreview(live, first);
    scheduleCheck(live, value);
    // A measurement failure is reported on release, before any cut can run.
    if (live.kind === 'pull' && value < 0 && !live.wallReady) measurePullWall(live).catch(() => {});
    return;
  }
  // Held against a stop, a drag asks again and again for the same push.
  if (live.kind === 'pull' && !steps.busy && steps.preview == null) {
    const stop = noteStop(live, pullStop(live, value));
    if (stop.target === steps.value) return;
  }
  steps.request(value);
}

// Shorten a straight extension all the way to its base. Beyond it, leave twice the nozzle
// width at the far side. Round toward the face to stay clear of the wall.
function pullFloor(live) {
  if (live.kind !== 'pull' || !Number.isFinite(live.wall)) return -Infinity;
  const safe = Math.max(0, live.wall - thinnest(), live.straight + 1e-4);
  return -Math.floor(safe * 1000 + 1e-6) / 1000;
}

// A push as deep as the wall behind, or deeper, goes through it: it opens a hole the face's shape,
// cut a little past the far side and no further. Deeper than the floor but short of that, it
// stops at the floor. Where going through fails (nothing would be left), only the floor is offered.
// Where the far side is not level with the face (live.uneven), no cut opens a hole: a push that
// far stops at the floor and says so (blocked), and the kernel is never asked.
const THROUGH_PAST = 0.1; // millimeters
export function pullStop(live, value) {
  // A face with twisted sides is not pushed in at all: it left only fins (twistedBeside in the kernel).
  if (value < 0 && live.twisted) return { target: 0, thin: true, through: false, blocked: false, twisted: true };
  const floor = pullFloor(live);
  if (value >= floor) return { target: value, thin: false, through: false, blocked: false };
  const deep = value <= -live.wall + 1e-6;
  if (deep && live.uneven) return { target: floor, thin: true, through: false, blocked: true };
  if (deep && !live.noThrough) return { target: -(live.wall + THROUGH_PAST), thin: false, through: true, blocked: false };
  return { target: floor, thin: true, through: false, blocked: false };
}

// Keeps what a stop says on the live operation, for its label.
function noteStop(live, stop) {
  live.thin = stop.thin;
  live.through = stop.through;
  live.blocked = stop.blocked;
  live.stuck = Boolean(stop.twisted);
  return stop;
}

const TOO_THIN = 'Too thin to print';
const THROUGH = 'Through';
const NO_THROUGH = 'Cannot go through here';
const NO_PUSH = 'Sides lean in and out: cannot be pushed in';
export const stopText = (stop, live, value) => (stop.twisted || (stop === live && live.stuck) ? NO_PUSH : stop.blocked ? NO_THROUGH : stop.thin ? TOO_THIN : stop.through ? THROUGH : liveLabel(live, value));
// A face with a twist pushed in goes straight (twistAt): its label says so beside the distance, and
// a message once for each push, when it comes to rest (liveCommit).
const untwisted = (live, value) => live.kind === 'pull' && value < 0 && Boolean(live.sel.twist);
const STRAIGHT = 'A push goes straight in. Twist turns a face only as it is pulled out.';
const pullText = (live, value) => {
  const text = stopText(live, live, value);
  return untwisted(live, value) && !live.thin && !live.through && !live.blocked ? `${text}, no twist` : text;
};

// What live.js asks of the app while a live operation's steps run.
function liveHooks(live) {
  // A step that lands while a drag goes on says what it made only where it is the newest value
  // the drag asked for (live.asked): an older one, passed by the pointer meanwhile, would pull the
  // label back to it, and the label flickered between the two. It stays where the drag put it, and
  // a corner move names its own (live.labelOf), since its values number its offsets.
  const showLabel = (value) => {
    if (!label.text || (live.asked != null && value !== live.asked && !live.finishing)) return;
    setLabel(live.labelOf ? live.labelOf(value) : pullText(live, value), label.where, live.thin);
  };
  return {
    async resolve(asked) {
      if (live.kind !== 'pull') return asked;
      if (asked < 0 && live.wall == null) await measurePullWall(live);
      return noteStop(live, pullStop(live, asked)).target;
    },
    compute: (value) => kernel.call(...liveCall(live, value)),
    apply(value, mesh) {
      if (mesh) {
        payloads.set(mesh.key, mesh);
        if (live.steps.slow) slowShapes.add(mesh.key);
      }
      // A drag's step of a corner move is built without its corners listed (liveCall): rough.
      if (live.kind === 'corners') live.rough = Boolean(mesh) && !mesh.corners;
      clearLivePreview();
      state.doc = withFaceColors(live.base, liveDoc(live, mesh)); // a face's color goes with it
      tellReshaped(live.base, state.doc);
      refresh();
      collect();
      showLabel(value);
      // A corner move that went part of the way tries further, toward the one refused.
      if (live.kind === 'corners' && live.foldBad) {
        const next = cornerHalfway(live);
        if (next != null) live.steps.request(next);
        else live.foldBad = null;
      }
    },
    same(value, had) {
      if (had) {
        clearLivePreview();
        refresh();
      }
      showLabel(value);
    },
    discard(mesh) {
      if (mesh) kernel.call('free', { keys: [mesh.key] }).catch(() => {});
    },
    fail(error, value, had) {
      if (had) {
        clearLivePreview();
        refresh();
      }
      // Stop ended it: the command it runs in says so, once the model is back (recoverKernel).
      if (error.message === 'STOPPED') return undefined;
      // A corner move that would fold the solid tries part of the way (cornerHalfway), saying
      // why once.
      if (live.kind === 'corners' && error.message === 'CORNER_FOLD') {
        const first = !live.foldBad;
        live.foldBad = live.offsets[value] || [0, 0, 0];
        const next = cornerHalfway(live);
        if (next == null) live.foldBad = null;
        if (!first) return next ?? undefined;
        const why = MESSAGES.CORNER_FOLD.replace(/\.$/, '');
        if (label.text && !live.finishing) setLabel(why, label.where, true);
        else toast(`${why}: it goes as far as it can.`);
        renderInspector();
        return next ?? undefined;
      }
      // Where going through fails, the push stops at the thinnest wall instead.
      if (live.kind === 'pull' && live.through) {
        Object.assign(live, { noThrough: true, through: false, thin: true, blocked: false });
        if (label.text) setLabel(TOO_THIN, null, true);
        else toast(`${TOO_THIN}: it stops with ${U.length(thinnest())} left.`);
        return value;
      }
      const why = failReason(live, error);
      if (label.text && !live.finishing) setLabel(why, label.where, true);
      else toast(`${why}.`);
      renderInspector();
      return undefined;
    },
    // A check's answer shows on the preview if it is still of that value; a drag that moved on
    // while the kernel worked has its own value checked next.
    checked(value, error) {
      if (state.live !== live || live.finishing) return;
      checks(live).set(value, error ? failReason(live, error) : null);
      if (live.knobShow) return void live.knobShow(previewFault(live, value));
      // A move of corners the preview held back, which the kernel makes: shown after all, as the
      // kernel made it (liveSet takes this check's build).
      if (live.held === value) {
        live.held = null;
        if (!error && live.dragging) liveSet(live, value, true);
        return;
      }
      const shown = live.steps.preview;
      if (shown == null) return;
      if (shown === value || live.kind === 'fillet') showLivePreview(live);
      if (shown !== value) scheduleCheck(live, shown);
    },
    // A slow step says so, as a command does (run), and the label stays up while the drag keeps it busy.
    busy() {
      setBusyAt(null);
      return slowNotice();
    }
  };
}

// Writes the live result into the history: one undo step, however often it is adjusted.
function settle(live) {
  if (live.steps.value === 0 && state.doc === live.base) {
    if (live.at !== null) {
      state.history.splice(live.at, 1);
      state.at = live.at - 1;
      live.at = null;
    }
  } else if (live.at === null) {
    pushHistory(state.doc);
    live.at = state.at;
  } else {
    state.history[live.at] = state.doc;
  }
  scheduleSave();
}

// A typed value: set and written into the history.
export function setLive(value) {
  // A typed value waits for the commands before it.
  if (pending && (!state.live || state.live.finishing)) {
    const sel = state.sel;
    return chain.then(() => { if (state.sel === sel) setLive(value); });
  }
  const live = beginLive();
  if (!live) return;
  liveSet(live, value);
  liveCommit().then(() => {
    // A value held at a stop changes nothing, so the field is shown the value kept.
    renderInspector();
    if (live.stuck) toast('This face cannot be pushed in: its sides lean both in and out.');
    else if (live.blocked) toast(`${NO_THROUGH}: the solid behind this face is not the same depth all over.`);
    else if (live.thin && !live.noThrough) toast(`${TOO_THIN}: it stops with ${U.length(thinnest())} left.`);
  });
}

export async function liveCommit() {
  const live = state.live;
  if (!live) return;
  if (live.finishing) return live.finishing;
  live.steps.release();
  // A corner drag's steps are built for speed, without joining the pieces of a parted face that
  // lie in one plane again, nor listing the corners (liveCall). Where the drag rests on such a
  // step, it is made once more as a typed move is.
  const rough = () => live.kind === 'corners' && live.rough && !live.dragging && live.steps.value !== 0 && !live.steps.failed;
  const finish = async () => {
    await live.steps.idle();
    if (state.live === live && rough()) {
      live.steps.request(live.steps.value, true);
      await live.steps.idle();
    }
    if (state.live !== live && !live.finishing) return;
    settle(live);
    updateChrome();
    const straight = untwisted(live, live.steps.value) && !live.steps.failed;
    if (straight && !live.toldStraight) toast(STRAIGHT);
    live.toldStraight = straight; // pulled out and pushed in again, it is said again
  };
  // Once released, an operation must finish before Undo, another edit, or export reads the body.
  if (live.steps.busy || rough()) {
    live.finishing = run(finish).finally(() => { live.finishing = null; });
    return live.finishing;
  }
  return finish();
}

export function endLive() {
  const live = state.live;
  if (!live) return;
  if (!live.finishing) {
    live.steps.close();
    clearLivePreview();
    settle(live);
  }
  state.live = null;
  // Moved corners stay selected where they now are.
  if (live.kind === 'corners') {
    const b = body(live.bodyId);
    if (live.steps.value !== 0 && b) state.sel = { ...live.sel, key: b.key, pts: movedCorners(live), plane: movedPlane(live) };
  } else if (live.steps.value !== 0) state.sel = { type: 'bodies', ids: [live.bodyId] };
  collect();
}
