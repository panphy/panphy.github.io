/* PanPhy3D app: pointer gestures: looking round, dragging objects, arrows and arcs, and hovering.
   One of the app's parts, which run in the order js/app.js lists. */
import './app-draw.js?v=20261227b';
import * as THREE from 'three';
import { axisParam } from './handles.js?v=20261227b';
import * as G from './geom.js?v=20261227b';
import * as O from './objects.js?v=20261227b';
import * as U from './units.js?v=20261227b';
import {
  AXES, MEASURE_TOOLS, PEN_SEEN_KEY, PICK_TOOLS, TAP_SLOP, V, body, bodyIn, boxOf, canvas, centerOf, handles, kernel, meshOf, modelBox, onBoard, payloads, penSeen,
  pencilOnly, selectedIds, setPenSeen, sketchOf, state, store, translation, turnAbout, view
} from './app-state.js?v=20261227b';
import { refresh, showCornerMarks, shownSketches, syncSection } from './app-document.js?v=20261227b';
import {
  activeSketch, knobDraft, knobEven, knobGesture, setKnobDraft, setLabel, shownPlane, turnTarget, turnedDrawings, updateHandles, withProfile
} from './app-knobs.js?v=20261227b';
import { dropGaps, holdGaps, holdDrag, moveSketch, partAt, shiftedSketch, slideProfile } from './app-values.js?v=20261227b';
import { cornerGesture } from './app-sizes.js?v=20261227b';
import { beginLive, cornerOffset, endLive, faceMiddle, liveCommit, liveSet, pullStop, stopText, twistAt } from './app-live.js?v=20261227b';
import { endPreview, showPreview, transformBodies, turnDrawings } from './app-commands.js?v=20261227b';
import { drawTool, onCornerPlane, revolveHalf, selectedCornerAt, setTool, tap, targetAt } from './app-tools.js?v=20261227b';
import {
  HOLD_MS, bendGesture, boardCenters, drawGesture, faceCenters, planeRaw, polyBack, polyClose, polyDraft, polyPoint,
  polySideAt, strokeEnded, strokeGesture
} from './app-draw.js?v=20261227b';
import {
  rulerAt, rulerEndAt, rulerEndGesture, rulerHover, rulerLabelAt, rulerShown
} from './app-ruler.js?v=20261227b';
import { noteTarget } from './app-notes.js?v=20261227b';
import { openContextAt } from './app-context.js?v=20261227b';
import {
  cutAt, cutAxisOf, cutRing, cutSides, cutSync, cutTarget, setCutPlane, showCut
} from './app-panels.js?v=20261227b';
import { domeTopGesture, liveValue } from './app-inspector.js?v=20261227b';

// ---------- Pointer gestures ----------

const pointers = new Map();
const pointerKinds = new Map(); // pointer id: 'mouse', 'touch' or 'pen'
export let gesture = null;
export const setGesture = (value) => (gesture = value); // gesture is set from another part of the app

const local = (event) => {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
};
const MENU_HOLD_MS = 500; // how long a finger or a pen rests on the model before its menu opens
export const idleGesture = () => ({ type: 'idle', move() {}, end() {}, cancel() {} });
export const cursor = (name) => { canvas.dataset.cursor = name; };

// click: what a press that does not move does instead, if anything.
export function orbitGesture(start, pan, click = null) {
  let last = start;
  let moved = false;
  return {
    type: 'look',
    move(pos) {
      moved ||= Math.hypot(pos.x - start.x, pos.y - start.y) >= TAP_SLOP;
      if (pan) view.pan(pos.x - last.x, pos.y - last.y);
      else view.orbit(pos.x - last.x, pos.y - last.y);
      last = pos;
    },
    end() {
      if (click && !moved) click();
    },
    cancel() {}
  };
}

function pinchGesture() {
  const read = () => {
    const [a, b] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  let last = read();
  // What was between the fingers as they came down is what the zoom keeps there.
  const anchor = view.zoomAnchor(last.x, last.y);
  return {
    type: 'pinch',
    move() {
      if (pointers.size < 2) return;
      const now = read();
      view.pan(now.x - last.x, now.y - last.y);
      if (last.d > 0 && now.d > 0) view.zoomAt(last.d / now.d, now.x, now.y, anchor);
      last = now;
    },
    end() {},
    cancel() {}
  };
}

// Dragging the selected drawing slides it across its own plane: over its face, the bed or a board.
// It stays on its object, so it still goes with the object when that moves. Its center snaps,
// one direction at a time, to the lines through the middle of its face (or of the bed) and
// through the centers of round edges and other drawings there; otherwise it moves in Snap steps.
// Text round a round face slides over it: round it and along it, in Snap steps.
function wrapDragGesture(sketch, start) {
  const onWrap = (pos) => {
    const ray = view.ray(pos.x, pos.y);
    return G.rayOnWrap(sketch, ray.origin.toArray(), ray.direction.toArray());
  };
  const from = onWrap(start);
  if (!from) return orbitGesture(start, false);
  let offset = [0, 0];
  let at = null;
  cursor('dragging');
  const stop = () => {
    setKnobDraft(null);
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const to = onWrap(pos);
      if (!to) return;
      at = pos;
      offset = [0, 1].map((i) => G.snapTo(to[i] - from[i], state.snap));
      setKnobDraft(shiftedSketch(sketch, offset));
      view.setSketches(shownSketches().map((k) => (k.id === sketch.id ? knobDraft : k)), [sketch.id]);
      updateHandles();
      setLabel(`${U.len(offset[0])}, ${U.length(offset[1])}`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      if (offset[0] || offset[1]) moveSketch(sketch.id, offset);
      else refresh();
    },
    cancel() {
      stop();
      refresh();
    }
  };
}

function sketchDragGesture(start, touch) {
  const sketch = activeSketch();
  if (sketch?.wrap) return wrapDragGesture(sketch, start);
  const from = sketch && planeRaw(sketch.plane, start);
  if (!from) return orbitGesture(start, false);
  const c0 = G.sketchCenter(sketch);
  const host = sketch.host != null && body(sketch.host);
  // Beside the Revolve axis a drawing stays on its side of the axis and above the bed.
  // (A shape with an outline of its own is measured by it, as its From axis field is.)
  const own = sketch.axis ? G.outline2d(sketch.profile) : [];
  const low = sketch.axis ? G.box2d(own.length ? own : G.rimOf(sketch)).slice(0, 2).map((value) => -Math.max(0, value)) : [-Infinity, -Infinity];
  let centers = [];
  if (host) {
    const face = G.faceAt(meshOf(host), sketch.plane, c0);
    if (face >= 0) centers = faceCenters({ plane: sketch.plane, host: host.id, face }, sketch.id);
  } else if (!sketch.axis && !onBoard(sketch)) {
    centers = boardCenters(sketch.plane, sketch.id); // the middle of the bed, and drawings on it or on the Front or Side board
  }
  const reach = (touch ? 16 : 10) * view.wpp(V(G.fromPlane(sketch.plane, ...c0)));
  // A straight side catches on the line of a parallel edge round about, or of the Revolve board's axes.
  const onLine = lineCatch(sidesOf(sketch), [...edgesAround([], [sketch.id]), ...(sketch.axis ? boardAxes(sketch.plane) : [])], touch);
  let offset = [0, 0];
  let locked = [false, false];
  let at = null;
  cursor('dragging');
  const stop = () => {
    setKnobDraft(null);
    setLabel(null);
    view.setParallel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const to = planeRaw(sketch.plane, pos);
      if (!to) return;
      at = pos;
      const raw = [to[0] - from[0], to[1] - from[1]];
      locked = [false, false];
      offset = [0, 1].map((i) => {
        const want = c0[i] + raw[i];
        const near = centers.map((p) => p[i]).filter(Number.isFinite).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
        if (near != null && Math.abs(near - want) <= reach) {
          locked[i] = true;
          return near - c0[i];
        }
        return Math.max(low[i], G.snapTo(raw[i], state.snap));
      });
      // A center line comes first: a straight side catches on an edge only by moving along a way
      // not held on one, or on a face crowded with edges (raised letters) the edges always won
      // and the drawing could not be centered.
      const free = locked[0] && locked[1] ? null : locked[0] ? { along: inSpace(sketch.plane, [0, 1]) } : locked[1] ? { along: inSpace(sketch.plane, [1, 0]) } : { n: sketch.plane.n };
      const caught = free && onLine(inSpace(sketch.plane, offset), free, G.fromPlane(sketch.plane, c0[0] + offset[0], c0[1] + offset[1]));
      const lined = caught && inPlane(sketch.plane, caught.offset);
      if (lined && lined.every((value, i) => value >= low[i] - 1e-9)) {
        locked = locked.map((was, i) => was && Math.abs(lined[i] - offset[i]) < 1e-9);
        offset = lined;
        view.setParallel(caught.cue, caught.axis);
      } else view.setParallel(null);
      setKnobDraft(shiftedSketch(sketch, offset));
      view.setSketches(shownSketches().map((k) => (k.id === sketch.id ? knobDraft : k)), [sketch.id]);
      updateHandles();
      const note = locked[0] && locked[1] ? ' (centered)' : locked[0] || locked[1] ? ' (center line)' : '';
      setLabel(`${U.len(offset[0])}, ${U.length(offset[1])}${note}`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      if (offset[0] || offset[1]) moveSketch(sketch.id, offset);
      else refresh();
    },
    cancel() {
      stop();
      refresh();
    }
  };
}

// Dragging the shape in focus within a combined drawing slides that shape alone, in Snap steps;
// the drawing is worked out again when it is let go.
function partDragGesture(sketch, i, start, touch = false) {
  const from = planeRaw(sketch.plane, start);
  if (!from) return orbitGesture(start, false);
  const f = sketch.profile.parts[i].profile;
  // Beside the Revolve axis a shape stays on its side of the axis and above the bed.
  const low = sketch.axis ? G.box2d(G.outline2d(f)).slice(0, 2).map((value) => -Math.max(0, value)) : [-Infinity, -Infinity];
  const others = sketch.profile.parts.filter((_, k) => k !== i).flatMap((one) => sidesOf(sketch, one.profile));
  const onLine = lineCatch(sidesOf(sketch, f), [...edgesAround([], [sketch.id]), ...others, ...(sketch.axis ? boardAxes(sketch.plane) : [])], touch);
  let offset = [0, 0];
  let at = null;
  cursor('dragging');
  const stop = () => {
    setKnobDraft(null);
    view.setDraft(null);
    setLabel(null);
    view.setParallel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const to = planeRaw(sketch.plane, pos);
      if (!to) return;
      at = pos;
      offset = [0, 1].map((c) => Math.max(low[c], G.snapTo(to[c] - from[c], state.snap)));
      const caught = onLine(inSpace(sketch.plane, offset), { n: sketch.plane.n }, G.fromPlane(sketch.plane, ...to));
      const lined = caught && inPlane(sketch.plane, caught.offset);
      const fits = lined && lined.every((value, c) => value >= low[c] - 1e-9);
      if (fits) offset = lined;
      view.setParallel(fits ? caught.cue : null, caught?.axis);
      const moved = G.movedProfile(f, offset);
      view.setDraft({ plane: sketch.plane, profile: moved });
      setKnobDraft(withProfile(sketch, i, moved));
      updateHandles();
      setLabel(`${U.len(offset[0])}, ${U.length(offset[1])}`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      if (offset[0] || offset[1]) slideProfile(sketch.id, i, offset);
      else updateHandles();
    },
    cancel() {
      stop();
      updateHandles();
    }
  };
}

// Dragging a selected object slides it over the bed. Seen from the side, the bed is a line, and a
// pixel up or down would be a long way in depth that cannot be seen: only the way across counts.
const SIDE_ON = (15 * Math.PI) / 180; // how far above the bed, or below it, the view may be for that
function bodyDragGesture(hit, start, touch = false) {
  const ids = selectedIds().slice();
  const from = hit.point.clone();
  const sideOn = Math.abs(view.cam.pitch) < SIDE_ON;
  const right = new THREE.Vector3().setFromMatrixColumn(view.camera.matrixWorld, 0);
  const place = (pos) => (sideOn ? from.clone().addScaledVector(right, (pos.x - start.x) * view.wpp(from)) : view.planePoint(pos.x, pos.y, from, AXES.z));
  // A side or the middle catches on those of the objects round about first, then a straight edge
  // on the line of a parallel edge, by moving along a way not already held.
  const onBox = boxCatcher(ids, touch);
  const onLine = lineCatch(ids.map(body).filter((b) => b && meshOf(b)).flatMap((b) => G.straightEdges(meshOf(b))), edgesAround(ids), touch, (at) => moveReach(at, touch));
  // Seen from the side, only the way across the screen counts, so only an axis that runs that way can catch.
  const axes = sideOn ? [0, 1].filter((i) => Math.abs(right.getComponent(i)) > 0.99) : [0, 1];
  let dx = 0;
  let dy = 0;
  let at = null;
  cursor('dragging');
  const stop = () => {
    setLabel(null);
    view.setParallel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const to = place(pos);
      if (!to || to.distanceTo(view.camera.position) > view.cam.dist * 25) return;
      at = pos;
      dx = G.snapTo(to.x - from.x, state.snap);
      dy = G.snapTo(to.y - from.y, state.snap);
      const boxed = onBox([dx, dy, 0], axes, from.toArray());
      [dx, dy] = boxed.offset;
      const held = boxed.caught.map((c) => c.axis);
      const free = sideOn ? (held.length ? null : { along: [right.x, right.y, 0] })
        : held.length === 2 ? null : held.length ? { along: held[0] === 0 ? [0, 1, 0] : [1, 0, 0] } : { n: [0, 0, 1] };
      const caught = free && onLine([dx, dy, 0], free, [from.x + dx, from.y + dy, from.z]);
      if (caught) [dx, dy] = caught.offset;
      showCues(boxed, caught);
      showPreview(ids, translation(dx, dy, 0));
      updateHandles();
      setLabel(`${U.len(dx)}, ${U.length(dy)}`, () => ({ x: at.x, y: at.y - 40 }));
    },
    end() {
      stop();
      holdGaps(ids, transformBodies(ids, translation(dx, dy, 0)));
    },
    cancel() {
      stop();
      endPreview();
    }
  };
}

// For a move of the objects with ids: where their box, moved by offset ([x, y, z]), catches on the
// boxes of the objects round about along the axes given (G.boxCatch), within reach (moveReach at
// at), or on the bed: its middle on the middle of the bed across it,
// its underside on the bed going up and down. Gives G.boxCatch's { offset, caught }, with the box
// as moved (moved) for the cue.
const MOST_CAUGHT = 4;
function boxCatcher(ids, touch = false) {
  const gone = new Set(ids);
  const box = boxOf(ids);
  const others = state.sweepBoard ? [] : O.shownBodies(state.doc).filter((b) => !gone.has(b.id) && meshOf(b)).map((b) => meshOf(b).bbox);
  const lines = [[0, 0, [1]], [1, 0, [1]], [2, 0, [0]]];
  return (offset, axes, at) => {
    if (!box) return { offset, caught: [] };
    const reach = moveReach(at, touch);
    // Only the few nearest where it is now: beside many, every step would line up with something.
    const now = box.map((value, k) => value + offset[k % 3]);
    const apart = (b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, b[k] - now[k + 3], now[k] - b[k + 3])));
    const near = others.length > MOST_CAUGHT ? others.map((b) => [apart(b), b]).sort((p, q) => p[0] - q[0]).slice(0, MOST_CAUGHT).map(([, b]) => b) : others;
    const { offset: out, caught } = G.boxCatch(box, near, offset, axes, reach, lines);
    return { offset: out, caught, moved: box.map((value, k) => value + out[k % 3]) };
  };
}

// How near an object that moves has to come to a place to catch on it: a little more than a Snap step,
// so that beside several objects the steps between their sides can still be reached, but no less
// than can be felt (4 pixels, or 6 for a finger) and no more than EDGE_REACH.
function moveReach(at, touch) {
  const [least, most] = touch ? [6, 1.6 * EDGE_REACH] : [4, EDGE_REACH];
  const pixel = view.wpp(V(at));
  return Math.min(most * pixel, Math.max(least * pixel, 1.5 * state.snap));
}

// The lines that show what a move caught on: for each side or middle caught (boxed, from
// boxCatcher), a line where it lies, across both boxes and level with the moved one's underside,
// or across the whole bed for the bed's middle; going up or down, a line round each box at the
// height caught. Then the edges an edge caught on (caught, from lineCatch). Lines on the bed's
// middle alone are drawn in the color of the axis they run along, as an edge lined up with it
// is; any other mix in lime.
function showCues(boxed, caught) {
  const lines = [];
  const axes = new Set();
  const { w, d } = state.doc.bed;
  const low = boxed.moved ? boxed.moved[2] : 0;
  for (const c of boxed.caught || []) {
    const i = c.axis;
    if (i === 2) {
      // Up or down: a line round each box at the height caught.
      for (const m of [boxed.moved, c.box].filter(Boolean)) {
        const ring = [[m[0], m[1]], [m[3], m[1]], [m[3], m[4]], [m[0], m[4]]];
        ring.forEach((p, k) => lines.push(...p, c.value, ...ring[(k + 1) % 4], c.value));
      }
      axes.add(null);
      continue;
    }
    const j = 1 - i;
    const span = c.box ? [Math.min(boxed.moved[j], c.box[j]), Math.max(boxed.moved[j + 3], c.box[j + 3])] : j ? [-d / 2, d / 2] : [-w / 2, w / 2];
    const at = (t) => {
      const p = [0, 0, low];
      p[i] = c.value;
      p[j] = t;
      return p;
    };
    lines.push(...at(span[0]), ...at(span[1]));
    axes.add(c.box ? null : 'xyz'[j]);
  }
  if (caught) {
    lines.push(...caught.cue);
    axes.add(caught.axis || null);
  }
  view.setParallel(lines.length ? lines : null, axes.size === 1 ? [...axes][0] : null);
}

function moveGesture(handle, start, touch = false) {
  const ids = selectedIds().slice();
  const origin = handle.origin.clone();
  const dir = handle.dir;
  const from = axisParam(view.ray(start.x, start.y), origin, dir);
  // A straight edge catches on the line of a parallel edge round about, where the arrow's way can
  // bring it there.
  const onLine = lineCatch(ids.map(body).filter((b) => b && meshOf(b)).flatMap((b) => G.straightEdges(meshOf(b))), edgesAround(ids), touch, (at) => moveReach(at, touch));
  const axis = dir.toArray().findIndex((value) => Math.abs(value) > 1 - 1e-6);
  const onBox = boxCatcher(ids, touch);
  let d = 0;
  let moved = false; // a tap leaves the sizes be, rather than show the gaps in their place
  const done = (by) => {
    const moving = transformBodies(ids, translation(dir.x * by, dir.y * by, dir.z * by));
    if (moved || by) holdGaps(ids, moving);
    return moving;
  };
  handles.setActive(handle.id);
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
    view.setParallel(null);
  };
  return {
    type: 'handle',
    move(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), origin, dir);
      if (now == null) return;
      moved = true;
      d = G.snapTo(now - from, state.snap);
      const way = dir.toArray();
      const spot = origin.clone().addScaledVector(dir, d).toArray();
      // Along an axis of the bed, a side or the middle catches first, as when the object is dragged.
      const boxed = axis >= 0 ? onBox(way.map((value) => value * d), [axis], spot) : { caught: [] };
      if (boxed.caught.length) d = boxed.offset[axis] / way[axis];
      const caught = !boxed.caught.length && onLine(way.map((value) => value * d), { along: way }, spot);
      if (caught) d = G.vec.dot(caught.offset, way);
      showCues(boxed, caught);
      showPreview(ids, translation(dir.x * d, dir.y * d, dir.z * d));
      updateHandles();
      setLabel(`${U.length(d)}`);
    },
    end() {
      stop();
      const before = state.doc;
      holdDrag({ id: handle.id, length: true, value: d, before, done }, done(d));
    },
    cancel() {
      stop();
      endPreview();
    }
  };
}

// A turn dragged on the model goes in whole degrees and catches on every 45° (0°, 45°, 90°, 180°
// and so on) from 6° away. While Shift is held it is free: it catches on nothing, and goes by the
// tenth of a degree that angles are shown to, so that what is shown is what the turn is.
const TURN_KEY = 45;
const TURN_CATCH = 6;
function turnStep(raw, free) {
  if (free) return G.snapTo(raw, 0.1);
  const key = Math.round(raw / TURN_KEY) * TURN_KEY;
  return Math.abs(raw - key) <= TURN_CATCH ? key : G.snapTo(raw, 1);
}

// base: the angle what is turned has already, which then shows and catches as a whole. show(angle,
// whole), done(angle) and cancel() say what the turn does. flat(pos): the direction of the pointer
// from the middle on the plane of a drawing, which then follows the pointer however the view is
// tilted; without it, or where it is null, the direction on the screen is what counts.
// plane(): the plane it turns, where that is what turns. Once let go, the angle stays to be typed (holdDrag).
// catchAt(raw, reach): where a straight edge of what turns comes to run the same way as another
// edge within reach degrees of a turn of raw degrees, { turn, cue } (cue: the two edges' ends,
// drawn in green, as Face to face's spin does), or null. The turn then catches there, ahead of the
// 45° steps, unless Shift is held. The reach is as far as the pointer goes round in EDGE_REACH
// pixels (more for a finger or a pen), between EDGE_CATCH and EDGE_CATCH_MOST degrees: a fixed 2°
// went by in a frame near the middle, where a pencil's least move turns a long way. Caught, the turn
// holds there until the pointer goes twice as far again, so the green line stays to be seen.
const EDGE_ON = 0.2; // a plane seen this near its edge (the sine of the angle) is turned by the screen
const EDGE_CATCH = 2;
const EDGE_CATCH_MOST = 8;
function turnGesture(handle, start, { base = 0, flat = null, catchAt = null, show: preview, done, cancel, plane = null }) {
  const center = handle.origin.clone();
  const axis = handle.dir;
  const middle = view.toScreen(center);
  // A turn about an axis pointing at the viewer looks counterclockwise on screen.
  const toEye = new THREE.Vector3().subVectors(view.camera.position, center).normalize().dot(axis);
  const onPlane = flat && Math.abs(toEye) > EDGE_ON && flat(start) != null;
  const facing = onPlane || toEye >= 0 ? 1 : -1;
  const wayTo = (pos) => (onPlane ? flat(pos) : Math.atan2(middle.y - pos.y, pos.x - middle.x));
  let previous = wayTo(start);
  let swept = 0;
  let angle = 0;
  let free = false; // Shift is held
  let reach = EDGE_CATCH;
  let held = null; // the catch the turn holds at, { turn, cue }
  handles.setActive(handle.id);
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
    view.setParallel(null);
  };
  const show = () => {
    const raw = (swept * facing * 180) / Math.PI;
    const off = (turn) => Math.abs(raw - turn - 360 * Math.round((raw - turn) / 360));
    if (!catchAt || free || (held && off(held.turn) > 2 * reach)) held = null;
    const caught = held || (catchAt && !free ? catchAt(raw, reach) : null);
    held = caught;
    angle = caught ? caught.turn : turnStep(base + raw, free) - base;
    view.setParallel(caught ? caught.cue : null, caught?.axis);
    preview(angle);
    setLabel(`${G.fmt(base ? G.tidyAngle(base + angle) : angle)}°${caught ? ' ∥' : ''}`, flat && (() => {
      const item = handles.items().find((it) => it.id === handle.id);
      return item ? handles.tip(item) : null;
    }));
  };
  return {
    type: 'handle',
    move(pos, event) {
      const now = wayTo(pos);
      if (now == null) return;
      // Degrees the pointer turns through in EDGE_REACH pixels at its distance from the middle.
      const pixels = (event && event.pointerType && event.pointerType !== 'mouse' ? 1.6 : 1) * EDGE_REACH;
      const out = Math.max(1, Math.hypot(pos.x - middle.x, pos.y - middle.y));
      reach = Math.min(EDGE_CATCH_MOST, Math.max(EDGE_CATCH, (pixels / out) * (180 / Math.PI)));
      swept += Math.atan2(Math.sin(now - previous), Math.cos(now - previous));
      previous = now;
      free = Boolean(event && event.shiftKey);
      show();
    },
    // Pressing or letting go of Shift mid-turn frees the turn, or lets it catch again, at once.
    shiftKey(held) {
      free = held;
      show();
    },
    end() {
      stop();
      const before = state.doc;
      holdDrag({ id: handle.id, base, value: angle, before, done, plane }, done(angle));
    },
    cancel() {
      stop();
      cancel();
    }
  };
}

// The straight edges of the objects and drawings in sight, but for the objects with ids and
// what is drawn on them, and the drawings with sketchIds: [[a, b], ...].
function edgesAround(ids = [], sketchIds = []) {
  if (state.sweepBoard) return [];
  const gone = new Set(ids);
  const bodies = state.doc.bodies.filter((b) => !b.hidden && !gone.has(b.id) && meshOf(b));
  const sketches = shownSketches().filter((k) => !gone.has(k.host) && !sketchIds.includes(k.id));
  return [...bodies.flatMap((b) => G.straightEdges(meshOf(b))), ...sketches.flatMap((k) => sidesOf(k))];
}
// With nothing else on the bed to line up with, the bed's own axes, through its middle: X and Y
// across it, Z up from it.
function bedAxes() {
  const { w, d } = state.doc.bed;
  return asAxes([[[-w / 2, 0, 0], [w / 2, 0, 0]], [[0, -d / 2, 0], [0, d / 2, 0]], [[0, 0, 0], [0, 0, Math.max(w, d) / 2]]]);
}
// The Revolve board's two axes, whole, for a drawing on it: the one it turns about, up its middle,
// and the bed's, across its foot.
function boardAxes(plane) {
  const half = revolveHalf();
  return asAxes([[G.fromPlane(plane, 0, 0), G.fromPlane(plane, 0, half * 2)], [G.fromPlane(plane, -half, 0), G.fromPlane(plane, half, 0)]]);
}
// Axes, each marked with the one of x, y and z it runs along (or null), so that an edge caught on
// one is shown in that axis's color (view.setParallel) rather than the green of two edges.
function asAxes(lines) {
  return lines.map((line) => {
    const d = G.vec.unit(G.vec.sub(line[1], line[0]));
    const k = d.findIndex((value) => Math.abs(value) > 1 - 1e-6);
    return Object.assign(line, { axis: k < 0 ? null : 'xyz'[k] });
  });
}
// For a move: where it brings a straight edge of what moves (mine) within reach (EDGE_REACH
// pixels, more for a finger, unless reachAt works it out) of the line of a parallel edge round about (theirs), the move that
// sets the two end to end on one line, { offset, cue } (cue: one green segment over both), or
// null. offset is the move so far ([x, y, z]), free what way it can go (G.lineSnap), at where it
// is (for the size of a pixel there).
const EDGE_REACH = 10;
function lineCatch(mine, theirs, touch = false, reachAt = (at) => (touch ? 1.6 : 1) * EDGE_REACH * view.wpp(V(at))) {
  const pairs = mine.length && theirs.length ? G.parallelPairs(mine, theirs) : [];
  const near = pairNear();
  const shifted = (i, offset) => mine[i].map((p) => p.map((value, k) => value + offset[k]));
  return (offset, free, at) => {
    if (!pairs.length) return null;
    const c = G.lineSnap(pairs, mine, theirs, offset, free, reachAt(at), (i, j, moved) => near(shifted(i, moved), theirs[j], i, j));
    if (!c) return null;
    return { offset: c.offset, cue: G.lineSpan(shifted(c.i, c.offset), theirs[c.j]).flat(), axis: theirs[c.j].axis || null };
  };
}
// A move in a drawing's plane, [du, dv], as one in space, and back.
const inSpace = (plane, [du, dv]) => G.vec.sub(G.fromPlane(plane, du, dv), plane.o);
const inPlane = (plane, offset) => G.toPlane(plane, G.vec.add(plane.o, offset));
const sidesOf = (k, f = k.profile) => G.straightSides(f).map((side) => side.map((p) => G.fromPlane(k.plane, ...p)));
const midway = ([a, b]) => a.map((value, i) => (value + b[i]) / 2);
// Which of the pairs of edges that catch at once is shown (the lowest score): one in sight before
// one hidden behind the model, then the one whose shorter edge looks longest on the screen, then
// the nearer pair. under: the lowest score found so far. A pair that could not come under it
// even in full sight is not looked for: a look goes through every triangle of the model, and
// where a plane lines up with a gear's hundreds of parallel edges at once, a look at each held
// the drag for a moment.
function pairNear() {
  const seen = new Map();
  const inSight = (edge, key) => {
    if (!seen.has(key)) seen.set(key, view.inSight(V(midway(edge))));
    return seen.get(key);
  };
  const onScreen = ([a, b]) => {
    const [p, q] = [view.toScreen(V(a)), view.toScreen(V(b))];
    return Math.hypot(p.x - q.x, p.y - q.y);
  };
  // mineKey names my edge (which, and, for a turn, how far it has turned) for the cache, so that
  // each is looked for once: a move goes by where it started, which a drag would otherwise test
  // again at every step.
  return (mine, theirs, mineKey, j, under = Infinity) => {
    const [p, q] = [midway(mine), midway(theirs)];
    const short = Math.round(Math.min(onScreen(mine), onScreen(theirs)) / 8); // in steps of 8 pixels
    const seenWhole = -short * 1e5 + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (seenWhole >= under) return Infinity;
    const hidden = (inSight(mine, `m${mineKey}`) ? 0 : 1) + (inSight(theirs, `t${j}`) ? 0 : 1);
    return hidden * 1e9 + seenWhole;
  };
}

function rotateGesture(handle, start) {
  if (handle.id === 'd-turn') return turnDrawingsGesture(handle, start);
  if (handle.id.startsWith('cplane-')) return planeTurnGesture(handle, start);
  if (handle.id.startsWith('cut-r')) return cutTurnGesture(handle, start);
  const ids = selectedIds().slice();
  const matrix = (angle) => turnAbout(handle.origin, handle.dir, angle);
  const mine = ids.map(body).filter((b) => b && meshOf(b)).flatMap((b) => G.straightEdges(meshOf(b)));
  let theirs = mine.length ? edgesAround(ids) : [];
  if (mine.length && !theirs.length && !state.sweepBoard) theirs = bedAxes();
  const catches = theirs.length ? G.edgeCatches(mine, theirs, handle.dir.toArray()) : [];
  const turnedEdge = (edge, angle) => {
    const m = matrix(angle);
    return edge.map((p) => V(p).applyMatrix4(m).toArray());
  };
  const near = pairNear();
  return turnGesture(handle, start, {
    catchAt(raw, reach) {
      const c = catches.length && G.caughtTurn(catches, raw, reach, (i, j, turn, under) => near(turnedEdge(mine[i], turn), theirs[j], `${i}:${turn.toFixed(4)}`, j, under));
      return c ? { turn: c.turn, cue: [...turnedEdge(mine[c.i], c.turn).flat(), ...theirs[c.j].flat()], axis: theirs[c.j].axis || null } : null;
    },
    show: (angle) => showPreview(ids, matrix(angle)),
    done: (angle) => transformBodies(ids, matrix(angle)),
    cancel: endPreview
  });
}

// The plane one or two selected corners slide across, turned by an arc about the line through its
// middle, in the steps an object turns by; the corners stay where they are. A move of them still
// open is settled first, so the next one is measured across the plane as turned.
function planeTurnGesture(handle, start) {
  if (state.live?.finishing) return idleGesture();
  if (state.live?.kind === 'corners') endLive();
  const s = state.sel;
  if (s.type !== 'corners' || !s.plane) return idleGesture();
  const axis = handle.dir.toArray();
  const turned = (angle) => ({ ...s, plane: G.turnedPlane(s.plane, axis, angle) });
  // It catches where it lies along a flat face of the object, or level with the bed, and where a
  // side of the square it is shown as runs the same way as a straight edge in sight or an axis of
  // the bed, as an object turned by its arcs does. An edge is shown ahead of an axis.
  const catchAt = planeCatchAt(s.plane, body(s.bodyId), axis, (i, angle) => G.planeSides({ ...turned(angle).plane, half: view.cornerPlaneHalf() })[i]);
  const show = (sel) => {
    state.sel = sel;
    showCornerMarks();
    updateHandles();
  };
  return turnGesture(handle, start, {
    catchAt,
    plane: () => state.sel.plane,
    show: (angle) => show(turned(angle)),
    done(angle) {
      // A turn that came back to nothing leaves the plane as it was.
      state.sel = angle ? turned(angle) : s;
      refresh();
    },
    cancel: () => show(s)
  });
}

// Where a plane turned about axis (through its point o) catches, for turnGesture's catchAt: where
// it lies along a flat face of object b, or level with the bed, and where a side of the shape it
// is shown as (sideAt(i, angle), in G.planeSides's order) runs the same way as a straight edge in
// sight or an axis of the bed, as an object turned by its arcs does. An edge is shown ahead of an
// axis.
function planeCatchAt(plane, b, axis, sideAt) {
  const ways = [[0, 0, 1], ...(b && meshOf(b) ? G.flatNormals(meshOf(b)) : [])];
  const theirs = edgesAround();
  const axesFrom = theirs.length;
  theirs.push(...bedAxes());
  const catches = G.planeCatches(plane, theirs, ways, axis);
  const near = pairNear();
  return (raw, reach) => {
    const c = G.caughtTurn(catches, raw, reach, (i, j, turn, under) => {
      if (i < 0) return Infinity;
      const after = j >= axesFrom ? 1e12 : 0; // an axis of the bed, after any edge
      return after + near(sideAt(i, turn), theirs[j], `${i}:${turn.toFixed(4)}`, j, under - after);
    });
    if (!c) return null;
    // Along a flat face none of whose edges runs along its sides, there is no line to show.
    return c.i < 0 ? { turn: c.turn, cue: null, axis: null } : { turn: c.turn, cue: [...sideAt(c.i, c.turn).flat(), ...theirs[c.j].flat()], axis: theirs[c.j].axis || null };
  };
}

// The plane Cut in two cuts along, turned by an arc about the line through its middle along an
// axis, catching as the corners' plane does (planeCatchAt). While it turns it keeps its middle;
// let go, it is kept within the object (setCutPlane).
function cutTurnGesture(handle, start) {
  const c = state.cut;
  const b = c && cutTarget();
  if (!b) return idleGesture();
  const had = c.plane;
  const box = meshOf(b).bbox;
  const axis = handle.dir.toArray();
  const turned = (angle) => G.turnedPlane(had, axis, angle);
  const catchAt = planeCatchAt(had, b, axis, (i, angle) => cutSides(cutRing(turned(angle), box))[i]);
  const show = (plane) => {
    if (state.cut !== c) return;
    c.plane = plane;
    showCut();
    updateHandles();
    cutSync();
  };
  return turnGesture(handle, start, {
    catchAt,
    plane: () => state.cut?.plane,
    show: (angle) => show(turned(angle)),
    done(angle) {
      if (state.cut !== c) return;
      // A turn that came back to nothing leaves the plane as it was.
      if (angle) setCutPlane(turned(angle));
      else show(had);
    },
    cancel: () => show(had)
  });
}

// The selected drawings, or the shape in focus within a combined one, turned in their own plane.
function turnDrawingsGesture(handle, start) {
  const target = turnTarget();
  if (!target) return idleGesture();
  const { list, part } = target;
  const f = part != null ? list[0].profile.parts[part].profile : list.length === 1 ? list[0].profile : null;
  const stop = () => {
    setKnobDraft(null);
    view.setDraft(null);
  };
  // Its straight sides, each with the drawing it is on (k) and its place among that drawing's own
  // (s), set against the edges round about, the other shapes of a combined drawing and, on the
  // Revolve board, the board's axes (or, with nothing else about, the bed's).
  const own = (k) => (part != null ? sidesOf(k, k.profile.parts[part].profile) : sidesOf(k));
  const mine = [];
  const whose = [];
  list.forEach((k, i) => own(k).forEach((side, s) => {
    mine.push(side);
    whose.push({ k: i, s });
  }));
  const theirs = mine.length ? edgesAround([], list.map((k) => k.id)) : [];
  if (part != null) list[0].profile.parts.forEach((one, i) => { if (i !== part) theirs.push(...sidesOf(list[0], one.profile)); });
  const [first] = list;
  let axesFrom = Infinity; // the board's axes, shown ahead of any other edge that catches with them
  if (first.axis && mine.length) {
    axesFrom = theirs.length;
    theirs.push(...boardAxes(first.plane));
  } else if (mine.length && !theirs.length && !state.sweepBoard) theirs.push(...bedAxes());
  const catches = theirs.length ? G.edgeCatches(mine, theirs, first.plane.n) : [];
  const turnedSide = (i, angle) => {
    const { k, s } = whose[i];
    return own(turnedDrawings(target, angle)[part != null ? 0 : k], k)[s];
  };
  const near = pairNear();
  return turnGesture(handle, start, {
    base: f && G.keepsAngle(f) ? f.angle || 0 : 0,
    catchAt(raw, reach) {
      const c = catches.length && G.caughtTurn(catches, raw, reach, (i, j, turn, under) => {
        const ahead = j >= axesFrom ? -1e12 : 0; // the board's axes, ahead of any other edge
        return ahead + near(turnedSide(i, turn), theirs[j], `${i}:${turn.toFixed(4)}`, j, under - ahead);
      });
      const side = c && turnedSide(c.i, c.turn);
      return side ? { turn: c.turn, cue: [...side.flat(), ...theirs[c.j].flat()], axis: theirs[c.j].axis || null } : null;
    },
    flat(pos) {
      const at = planeRaw(list[0].plane, pos);
      return at && Math.atan2(at[1] - target.about[1], at[0] - target.about[0]);
    },
    show(angle) {
      const turned = turnedDrawings(target, angle);
      // The kernel works a combined drawing out again when it is let go: the shape is drawn over it.
      if (part != null) view.setDraft({ plane: turned[0].plane, profile: turned[0].profile.parts[part].profile });
      else view.setSketches(shownSketches().map((k) => turned.find((one) => one.id === k.id) || k), turned.map((k) => k.id));
    },
    done(angle) {
      stop();
      return angle ? turnDrawings(angle) : refresh();
    },
    cancel() {
      stop();
      refresh();
    }
  });
}

// Where a pulled face, or the end of a pulled drawing, comes level with another flat face, of its own
// object or of one nearby, or with the middle of one of those objects (as half its height), facing the same way or the other: at(raw, next) gives the level it catches on, or null, for a drag
// that is raw along and at next in Snap steps. A level is { d, mesh, key, face, n, back, own };
// cue(level) is the outline of both faces there, and settled(level) puts d right to the kernel's own
// precision (a face a hair off the one it was brought to would leave slivers in a merge).
function levelCatcher(live, touch) {
  const { bodyId } = live;
  const drawing = live.kind === 'extrude';
  // A drawing's own object is the one it lies on, if any, as it was before the pull.
  const key = drawing ? (live.isNew ? null : bodyIn(live.base, bodyId).key) : live.sel.key;
  const face = drawing ? -1 : live.sel.face;
  const n = drawing ? G.vec.unit(live.sketch.plane.n) : live.sel.n;
  const mesh = key && payloads.get(key);
  // The outline of what is pulled, once it has gone d.
  const endAt = (d) => {
    const out = [];
    const { plane } = live.sketch;
    for (const loop of G.pulledEnd(live.sketch, d)) {
      const points = loop.map(([u, v]) => G.vec.add(G.fromPlane(plane, u, v), G.vec.mul(n, d)));
      points.forEach((p, i) => out.push(...p, ...points[(i + 1) % points.length]));
    }
    return out;
  };
  const outline = drawing ? endAt(0) : G.faceOutline(mesh, face);
  const boxAt = (points) => {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    points.forEach((value, i) => {
      box[i % 3] = Math.min(box[i % 3], value);
      box[i % 3 + 3] = Math.max(box[i % 3 + 3], value);
    });
    return box;
  };
  const own = boxAt(outline);
  const middle = drawing ? [0, 1, 2].map((k) => (own[k] + own[k + 3]) / 2) : faceMiddle(key, face);
  const apart = (b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, b[k] - own[k + 3], own[k] - b[k + 3])));
  // Only the few nearest objects: beside many, every step would line up with something.
  const around = O.shownBodies(state.doc).filter((b) => b.id !== bodyId && meshOf(b))
    .map((b) => [apart(meshOf(b).bbox), b]).sort((p, q) => p[0] - q[0]).slice(0, MOST_CAUGHT).map(([, b]) => b);
  const start = drawing ? 0 : mesh.indices[mesh.faceGroups[face * 2]] * 3;
  const o = drawing ? live.sketch.plane.o : Array.from(mesh.positions.subarray(start, start + 3));
  const mine = mesh ? G.levelFaces(mesh, n, o, face).map((level) => ({ ...level, mesh, key, own: true })) : [];
  // The face a drawing lies on, from which the kernel pulls it.
  const under = drawing ? mine.find((level) => !level.back && Math.abs(level.d) < 1e-3) : { face };
  const levels = [
    ...mine,
    ...around.flatMap((b) => G.levelFaces(meshOf(b), n, o).map((level) => ({ ...level, mesh: meshOf(b), key: b.key }))),
    // After any face at the same level; there is no face to be exactly flush with.
    ...[mesh && G.middleLevel(mesh, n, o, face), ...around.map((b) => G.middleLevel(meshOf(b), n, o))].filter(Boolean)
      .map((level) => ({ ...level, away: Infinity, known: true }))
  ].filter((level) => !drawing || Math.abs(level.d) > 1e-3); // a drawing not pulled at all makes nothing
  // Of several faces at one level, the one nearest the pulled face.
  const awayOf = (level) => {
    if (level.away == null) {
      level.outline = G.faceOutline(level.mesh, level.face);
      const box = boxAt(level.outline);
      const across = [0, 1, 2].map((k) => Math.max(0, box[k] - own[k + 3], own[k] - box[k + 3]));
      const along = G.vec.dot(across, n.map(Math.abs));
      level.away = Math.sqrt(Math.max(0, G.vec.dot(across, across) - along * along));
    }
    return level.away;
  };
  return {
    at(raw, next) {
      const [least, most] = touch ? [6, 1.6 * EDGE_REACH] : [4, EDGE_REACH];
      const pixel = view.wpp(V(G.vec.add(middle, G.vec.mul(n, next))));
      // Half a Snap step reaches a level between two steps, and leaves the steps beside it free.
      const reach = Math.min(most * pixel, Math.max(least * pixel, state.snap / 2));
      let best = null;
      for (const level of levels) {
        const off = Math.abs(level.d - next) < 1e-4 ? 0 : Math.abs(level.d - raw);
        if (off > reach || (best && off > best.off + 1e-4)) continue;
        // Not where a push stops short or goes through; behind the face, that is known once its wall is.
        if (!drawing && level.d < 0 && level.own && level.back && live.wall == null) continue;
        if (pullStop(live, level.d).target !== level.d) continue;
        if (!best || off < best.off - 1e-4 || awayOf(level) < awayOf(best.level) - 1e-6) best = { level, off };
      }
      return best && best.level;
    },
    cue(level) {
      awayOf(level);
      if (drawing) return [...endAt(level.d), ...level.outline];
      const twist = twistAt(live.sel, level.d) * Math.PI / 180;
      const [cos, sin] = [Math.cos(twist), Math.sin(twist)];
      const mine = [];
      for (let i = 0; i < outline.length; i += 3) {
        const p = G.vec.sub(outline.slice(i, i + 3), middle);
        const up = G.vec.mul(n, G.vec.dot(p, n));
        const flat = G.vec.sub(p, up);
        const turned = twist ? G.vec.add(G.vec.mul(flat, cos), G.vec.mul(G.vec.cross(n, flat), sin)) : flat;
        mine.push(...G.vec.add(G.vec.add(middle, up), G.vec.add(turned, G.vec.mul(n, level.d))));
      }
      return [...mine, ...level.outline];
    },
    settled(level) {
      level.exact ??= Promise.all([
        under ? kernel.call('faceFrame', { key, face: under.face, n }) : { c: o, n },
        kernel.call('faceFrame', { key: level.key, face: level.face, n: level.back ? G.vec.mul(n, -1) : n })
      ]).then(([mine, theirs]) => {
        const d = mine && theirs ? G.vec.dot(G.vec.sub(theirs.c, mine.c), mine.n) : level.d;
        if (Math.abs(d - level.d) > 1e-8 && Math.abs(d - level.d) < 1e-3) level.d = d;
        level.known = true;
      }, () => { level.known = true; });
      return level.exact;
    }
  };
}

// The orange arrow: pull a face or a drawing, or round the selected edges. A face or a
// drawing catches where it comes level with a flat face (levelCatcher), both outlined in lime.
function opGesture(handle, start, touch = false) {
  const live = beginLive();
  if (!live) return idleGesture();
  const before = live.steps.value;
  const rounding = state.sel.type === 'edges';
  const stepSize = rounding && state.snap ? Math.min(state.snap, 0.5) : state.snap;
  const from = axisParam(view.ray(start.x, start.y), handle.base, handle.dir);
  const levels = live.kind === 'pull' || (live.kind === 'extrude' && !live.sketch.wrap) ? levelCatcher(live, touch) : null;
  let level = null;
  let value = before;
  let last = null; // where the pointer is, while the drag goes on
  handles.setActive('op');
  const stop = () => {
    last = null;
    handles.setActive(null);
    view.setParallel(null);
  };
  const move = (pos) => {
    if (state.live !== live) return;
    last = pos;
    const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), handle.base, handle.dir);
    if (now == null) return;
    const raw = before + now - from;
    let next = G.snapTo(raw, stepSize);
    if (rounding) next = Math.max(0, next);
    const caught = levels && levels.at(raw, next);
    if (caught) {
      next = caught.d;
      if (!caught.known) levels.settled(caught).then(() => { if (last && level === caught) move(last); });
    }
    if (caught !== level) {
      level = caught;
      view.setParallel(level ? levels.cue(level) : null);
    }
    if (next === value) return;
    value = next;
    const halt = pullStop(live, next);
    setLabel(stopText(halt, live, value), null, halt.thin);
    liveSet(live, value, true);
  };
  return {
    type: 'handle',
    move,
    end() {
      stop();
      if (state.live !== live) return setLabel(null);
      const finish = () => liveCommit().then(() => setLabel(null));
      if (!level || level.known) return finish();
      return levels.settled(level).then(() => {
        if (state.live !== live) return setLabel(null);
        if (level.d !== value) liveSet(live, level.d, true);
        return finish();
      });
    },
    cancel() {
      stop();
      setLabel(null);
      if (state.live !== live) return;
      liveSet(live, before);
      liveCommit();
    }
  };
}

// The selected corners slide across their plane (sel.plane; shownPlane), by the ball at their
// middle, by dragging one of them, or by dragging the plane anywhere (onCornerPlane), in Snap steps along the plane's own two directions; its arrow
// pushes or pulls them off it, in Snap steps. The faces that meet there are made again at each
// step (moveCorners in kernel-core.js); a step that would fold the solid through itself is
// refused, and the corners stay at the last one that worked. A drag goes on from the move so
// far, which stays open afterwards, as a face's pull does: its fields show it and take another
// value, and it is all one undo step until something else is selected.
// offset(pos): the drag so far, or null; text(by): what the label says of the whole move.
function cornerDrag(live, id, { offset, text, where }) {
  const base = live.offsets[live.steps.value] || [0, 0, 0];
  const before = live.steps.value;
  let at = before;
  let pos = null;
  live.labelOf = (value) => text(live.offsets[value] || [0, 0, 0]);
  live.dragging = true;
  if (id) handles.setActive(id);
  else cursor('dragging');
  view.lightCornerPlane(!id);
  const stop = () => {
    live.dragging = false;
    view.lightCornerPlane(false);
    if (id) handles.setActive(null);
    else cursor('');
  };
  const finish = () => liveCommit().then(() => {
    setLabel(null);
    if (state.live === live) refresh();
  });
  return {
    type: id ? 'handle' : 'drag',
    move(now) {
      if (state.live !== live) return;
      pos = now;
      const d = offset(now);
      if (!d) return;
      const by = G.vec.add(base, d);
      const next = cornerOffset(live, by);
      if (next === at) return;
      at = next;
      setLabel(text(by), where(() => pos));
      liveSet(live, next, true);
    },
    end() {
      stop();
      if (state.live !== live) return setLabel(null);
      return finish();
    },
    cancel() {
      stop();
      if (state.live !== live) return setLabel(null);
      liveSet(live, before);
      return finish();
    }
  };
}
function cornerMoveGesture(handle, start) {
  const live = beginLive();
  if (!live) return idleGesture();
  const origin = handle.origin.clone();
  const way = handle.dir.toArray();
  const from = axisParam(view.ray(start.x, start.y), origin, handle.dir);
  const tip = () => {
    const item = handles.items().find((it) => it.id === handle.id);
    return item ? handles.tip(item) : null;
  };
  return cornerDrag(live, handle.id, {
    offset(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), origin, handle.dir);
      return now == null ? null : G.vec.mul(way, G.snapTo(now - from, state.snap));
    },
    text: (by) => U.length(G.vec.dot(by, way)),
    where: () => tip
  });
}
// Seen this near edge-on (the sine of the angle), the corners' plane is a line on the screen:
// they then slide along the screen's right, as an object does over the bed seen from the side.
const PLANE_EDGE_ON = Math.sin(SIDE_ON);
function cornerSlideGesture(start) {
  const plane = shownPlane();
  const live = plane && beginLive();
  if (!live) return idleGesture();
  const from = V(plane.o);
  const n = V(plane.n);
  const toEye = new THREE.Vector3().subVectors(view.camera.position, from).normalize();
  const edgeOn = Math.abs(toEye.dot(n)) < PLANE_EDGE_ON;
  // The screen's right as it lies in the plane, or its up where the plane faces right.
  let right = new THREE.Vector3().setFromMatrixColumn(view.camera.matrixWorld, 0).projectOnPlane(n);
  if (right.lengthSq() < 1e-6) right = new THREE.Vector3().setFromMatrixColumn(view.camera.matrixWorld, 1).projectOnPlane(n);
  right.normalize();
  const place = (pos) => (edgeOn ? from.clone().addScaledVector(right, (pos.x - start.x) * view.wpp(from)) : view.planePoint(pos.x, pos.y, from, n));
  const startAt = place(start);
  if (!startAt) return idleGesture();
  return cornerDrag(live, null, {
    offset(pos) {
      const to = place(pos);
      if (!to || to.distanceTo(view.camera.position) > view.cam.dist * 25) return null;
      const d = to.sub(startAt).toArray();
      const [a, b] = [G.snapTo(G.vec.dot(d, plane.u), state.snap), G.snapTo(G.vec.dot(d, plane.v), state.snap)];
      return G.vec.add(G.vec.mul(plane.u, a), G.vec.mul(plane.v, b)).map((value) => value + 0);
    },
    text: (by) => `${U.len(G.vec.dot(by, plane.u))}, ${U.length(G.vec.dot(by, plane.v))}`,
    where: (pos) => () => ({ x: pos().x, y: pos().y - 40 })
  });
}

// A press becomes a drag only once it moves, so a tap on a handle still reaches the face or edge
// under it.
function startGesture(pos, event) {
  const touch = event.pointerType !== 'mouse'; // a finger or a pen: wider reach than a mouse pointer
  view.setHover(null);
  hoverKey = '';
  // With Pencil only, a finger never draws: its drag turns the view and its tap only selects.
  if (pencilOnly && event.pointerType === 'touch') return { type: 'pending', start: pos, touch, shift: false, finger: true };
  if (['rect', 'circle', 'ellipse'].includes(drawTool())) return drawGesture(pos, touch);
  const selecting = state.tool === 'select';
  const rulerEnd = !state.cut ? rulerEndAt(pos, touch) : null;
  const handle = selecting ? handles.pick(pos.x, pos.y, touch, onCornerPlane(pos.x, pos.y, false)) : null;
  const sectionFrame = !rulerEnd && !handle && !event.shiftKey ? sectionFrameAt(pos, touch) : null;
  const pending = { type: 'pending', start: pos, touch, shift: event.shiftKey, rulerEnd, handle, sectionFrame, pivot: selecting && handles.onPivot(pos.x, pos.y, touch) };
  // There is no Shift by touch. A finger or a pen that rests for a moment on a knob of a rectangle
  // or an ellipse before it drags keeps the one square and makes the other a circle, as resting
  // before drawing one does, and on a corner of a polygon it makes the polygon regular; a
  // label says so once it has rested long enough.
  const even = touch && handle ? knobEven(handle) : null;
  // A finger or a pen that rests on the model opens the menu of what it is on: the press is over
  // then, and lifting it does nothing more. Also on a handle, which stands over much of a small
  // object, but for a knob that a rest makes even.
  if (touch && selecting && !even && !sectionFrame) {
    pending.menu = setTimeout(() => {
      if (gesture !== pending) return;
      gesture = idleGesture();
      openContextAt(pos, true);
    }, MENU_HOLD_MS);
  }
  if (even) {
    pending.hold = setTimeout(() => {
      if (gesture !== pending) return;
      pending.even = true;
      setLabel(even, () => ({ x: pos.x, y: pos.y - 40 }));
    }, HOLD_MS);
  }
  // The edges round about are found, once for each object, before a drag begins rather than in its
  // first frame.
  if (selecting && !pending.shift && state.sel.type === 'bodies') edgesAround();
  return pending;
}

// A press that ends, or becomes a drag, lets go of its wait for a rest on a knob, and of the
// label that said the rest was long enough.
function settled(pending) {
  clearTimeout(pending.hold);
  clearTimeout(pending.menu);
  if (pending.even) setLabel(null);
}

// A press that has started to move: drag the handle under it, slide the selected object, or look
// around.
function promote(pending) {
  settled(pending);
  if (pending.finger) return orbitGesture(pending.start, false);
  if (pending.rulerEnd) return rulerEndGesture(pending);
  if (pending.sectionFrame) return sectionDragGesture(pending.sectionFrame, pending.start);
  const handle = pending.handle;
  if (handle && handle.id === 'cut-plane') return cutPlaneGesture(handle, pending.start);
  if (handle && handle.id === 'dome-top') return domeTopGesture();
  if (handle && handle.id.startsWith('s-')) return cornerGesture(handle);
  if (handle && handle.id.startsWith('corner-')) return cornerMoveGesture(handle, pending.start);
  // The ball at the corners' middle, one of them, or their plane itself slides them across it.
  if (!handle && state.sel.type === 'corners' && !pending.shift && (pending.pivot || selectedCornerAt(pending.start.x, pending.start.y, pending.touch) || onCornerPlane(pending.start.x, pending.start.y, pending.touch))) return cornerSlideGesture(pending.start);
  if (handle && handle.kind === 'knob') return knobGesture(handle, Boolean(pending.even));
  if (handle) return handle.id === 'op' ? opGesture(handle, pending.start, pending.touch) : handle.kind === 'turn' ? rotateGesture(handle, pending.start) : moveGesture(handle, pending.start, pending.touch);
  // While a cut is set up, a drag away from its handles looks around.
  if (state.cut) return orbitGesture(pending.start, pending.shift);
  // With the Freehand and Line tools, and beside the Revolve axis, a drag draws a section of the
  // outline.
  const tool = drawTool();
  if (['free', 'line', 'revolve', 'section'].includes(tool) && !pending.shift) return strokeGesture(pending.start, pending.touch);
  if (tool === 'poly' && !pending.shift) {
    const side = polySideAt(pending.start, pending.touch);
    if (side >= 0) return bendGesture(side);
  }
  if (state.tool === 'select' && !pending.shift && state.sel.type === 'bodies') {
    const hit = view.pick(pending.start.x, pending.start.y);
    if (hit && state.sel.ids.includes(hit.id)) return bodyDragGesture(hit, pending.start, pending.touch);
    // The ball where the arrows meet slides the selection too, where no part of it is under the
    // ball: in the hole of a ring, or between several objects.
    if (pending.pivot) return bodyDragGesture({ point: centerOf(state.sel.ids) }, pending.start, pending.touch);
  }
  if (state.tool === 'select' && !pending.shift && state.sel.type === 'sketch' && liveValue() === 0) {
    const k = state.sel.part != null ? sketchOf(state.sel.id) : null;
    const hit = view.pickSketch(pending.start.x, pending.start.y, pending.touch ? 16 : 8);
    // One behind an object is not what is dragged there, as it is not what a tap there picks.
    const front = view.pick(pending.start.x, pending.start.y);
    const behind = hit && front && front.distance < hit.distance - 0.1;
    if (k && !behind && partAt(k, pending.start) === state.sel.part) return partDragGesture(k, state.sel.part, pending.start, pending.touch);
    if (hit && !behind && hit.id === state.sel.id) return sketchDragGesture(pending.start, pending.touch);
  }
  return orbitGesture(pending.start, pending.shift);
}

// The section's frame, where a press near it grabs it: { point } on the frame, or null. A tool
// that draws keeps its presses. While a cut is set up, its own grip and line come first.
function sectionFrameAt(pos, touch) {
  if (!state.section || state.poly || !['select', ...MEASURE_TOOLS].includes(drawTool()) || state.ruler) return null;
  return view.pickSectionFrame(pos.x, pos.y, touch ? 24 : 10);
}

// Dragging the grip on the cut's outline slides the cut along its normal, within the object.
function cutPlaneGesture(handle, start) {
  const c = state.cut;
  const had = c.plane;
  const origin = handle.origin.clone();
  const from = axisParam(view.ray(start.x, start.y), origin, handle.dir);
  handles.setActive(handle.id);
  const stop = () => {
    handles.setActive(null);
    setLabel(null);
  };
  return {
    type: 'handle',
    move(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), origin, handle.dir);
      if (now == null || state.cut !== c) return;
      const by = G.snapTo(cutAt(had) + now - from, state.snap) - cutAt(had);
      setCutPlane({ o: G.vec.add(had.o, G.vec.mul(had.n, by)), n: had.n });
      const axis = cutAxisOf(c.plane);
      setLabel(`${axis == null ? 'At' : 'XYZ'[axis]} ${U.length(cutAt(c.plane))}`, () => ({ x: pos.x, y: pos.y - 40 }));
    },
    end: stop,
    // A drag given up (a second finger, say) puts the cut back where it was.
    cancel() {
      stop();
      if (state.cut === c && c.plane !== had) setCutPlane(had);
    }
  };
}

// Dragging the section's frame slides the cut along its axis, within the model.
function sectionDragGesture(grab, start) {
  const { axis } = state.section;
  const at0 = state.section.at;
  const dir = [AXES.x, AXES.y, AXES.z][axis];
  const from = axisParam(view.ray(start.x, start.y), grab.point, dir);
  view.holdSectionFrame(true);
  cursor('dragging');
  const stop = () => {
    view.holdSectionFrame(false);
    setLabel(null);
    cursor('');
  };
  return {
    type: 'drag',
    move(pos) {
      const now = from == null ? null : axisParam(view.ray(pos.x, pos.y), grab.point, dir);
      if (now == null || !state.section) return;
      const box = modelBox();
      if (!box) return;
      const at = Math.max(box[axis], Math.min(box[axis + 3], G.snapTo(at0 + now - from, 0.5)));
      if (at !== state.section.at) {
        state.section.at = at;
        syncSection();
      }
      setLabel(`${'XYZ'[axis]} ${U.length(at)}`, () => ({ x: pos.x, y: pos.y - 40 }));
    },
    end: stop,
    cancel() {
      stop();
      if (!state.section || state.section.axis !== axis || state.section.at === at0) return;
      state.section.at = at0;
      syncSection();
    }
  };
}

export function cancelGesture() {
  if (gesture && gesture.cancel) gesture.cancel();
  if (gesture && gesture.type === 'pending') settled(gesture);
  gesture = null;
}

const MAC = /mac/i.test(navigator.platform); // where Ctrl and a click is a right-click

canvas.addEventListener('pointerdown', (event) => {
  canvas.dataset.pointerFocus = '';
  if (!state.ready) return;
  // A pen draws alone: a palm resting on the screen neither joins it as a pinch nor draws before it.
  const pen = (id) => pointerKinds.get(id) === 'pen';
  if (event.pointerType === 'touch' && [...pointers.keys()].some(pen)) return;
  if (event.pointerType === 'pen' && pointers.size) {
    cancelGesture();
    pointers.clear();
  }
  pointerKinds.set(event.pointerId, event.pointerType);
  if (event.pointerType === 'pen' && !penSeen) {
    setPenSeen(true);
    store(PEN_SEEN_KEY, true);
  }
  // Capture keeps a drag alive outside the canvas. It can be refused (a pointer that is already
  // gone), and the drag then simply ends at the canvas edge.
  try { canvas.setPointerCapture(event.pointerId); } catch { /* not captured */ }
  const pos = local(event);
  pointers.set(event.pointerId, pos);
  if (pointers.size === 2) {
    cancelGesture();
    gesture = pinchGesture();
  } else if (pointers.size === 1) {
    // A right-click takes back the last section of the outline being drawn, or lets go of a
    // measurement not yet finished and puts the Measurement tool down; a right drag pans, as always.
    const right = event.button === 2 || (MAC && event.button === 0 && event.ctrlKey && event.pointerType === 'mouse');
    const back = !right ? null : state.poly ? polyBack : MEASURE_TOOLS.includes(state.tool) && state.ruler ? () => setTool('select') : null;
    // Any other right-click opens the menu of what it is on.
    const menu = right ? () => openContextAt(pos, false) : null;
    gesture = event.pointerType === 'mouse' && (event.button !== 0 || right) ? orbitGesture(pos, true, back || menu) : startGesture(pos, event);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (!pointers.has(event.pointerId)) {
    if (event.pointerType === 'mouse') hover(local(event));
    return;
  }
  const pos = local(event);
  pointers.set(event.pointerId, pos);
  if (!gesture) return;
  if (gesture.type === 'pinch') return void gesture.move();
  if (pointers.size > 1) return;
  if (gesture.type === 'pending') {
    if (Math.hypot(pos.x - gesture.start.x, pos.y - gesture.start.y) < (gesture.touch ? 9 : 5)) return;
    gesture = promote(gesture);
  }
  gesture.move(pos, event);
});

// A tap on an arrow that moves or turns changes nothing: it shows the arrow's distance or angle, to be
// typed. Where the model is under the tap only the arrow's head or knob takes it, since the arrows
// stand over much of a small object, whose faces and edges are tapped too.
const HEAD_TAP = 11; // pixels
function tapArrow({ handle, start, touch, shift, finger }) {
  const moves = handle?.kind === 'arrow' && /^m[xyz]$/.test(handle.id);
  if (!(moves || handle?.kind === 'turn') || shift || finger || state.multi) return false;
  const head = handles.valueSpot(handle);
  if (Math.hypot(start.x - head.x, start.y - head.y) > HEAD_TAP && view.pick(start.x, start.y)) return false;
  dropGaps();
  (moves ? moveGesture(handle, start, touch) : rotateGesture(handle, start)).end();
  return true;
}

function release(event, cancelled) {
  pointerKinds.delete(event.pointerId);
  if (!pointers.delete(event.pointerId)) return;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  if (!gesture) return;
  if (gesture.type === 'pinch' || cancelled) {
    cancelGesture();
    // A finger still down after a pinch must not start dragging things.
    if (pointers.size) gesture = idleGesture();
    return;
  }
  if (pointers.size) return;
  const done = gesture;
  gesture = null;
  if (done.type === 'pending') {
    settled(done);
    if (tapArrow(done)) return;
    tap(done.start, done.touch, done.shift, done.finger);
  } else done.end();
}
canvas.addEventListener('pointerup', (event) => release(event, false));
canvas.addEventListener('pointercancel', (event) => release(event, true));
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
canvas.addEventListener('blur', () => delete canvas.dataset.pointerFocus);
// The mark under the pointer goes when the pointer leaves the model for a panel, and a change to
// the model must not bring it back where the pointer last was.
canvas.addEventListener('pointerleave', () => {
  if (hoverFrame) cancelAnimationFrame(hoverFrame);
  hoverFrame = 0;
  hoverPos = null;
  if (hoverKey) view.setHover(null);
  hoverKey = '';
  if (!gesture) {
    view.holdSectionFrame(false);
    view.lightCornerPlane(false);
  }
  // Nor does the side to the next corner follow the pointer off the model, to the Revolve button.
  polyDraft(null);
});
// The browser counts the end of a stroke as a click, so a tap soon after one is not a double-click.
canvas.addEventListener('dblclick', () => {
  if (performance.now() - strokeEnded > 800) polyClose();
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (!state.ready) return;
  const pos = local(event);
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
  view.zoomAt(Math.exp(delta * (event.ctrlKey ? 0.01 : 0.0015)), pos.x, pos.y);
}, { passive: false });

// Trackpad pinch in Safari.
let pinchScale = 1;
canvas.addEventListener('gesturestart', (event) => { event.preventDefault(); pinchScale = event.scale || 1; });
canvas.addEventListener('gesturechange', (event) => {
  event.preventDefault();
  if (pointers.size || !event.scale) return;
  view.zoomAt(pinchScale / event.scale, view.size.w / 2, view.size.h / 2);
  pinchScale = event.scale;
});

// Mouse only: show what a click would select.
let hoverKey = ''; // what the mark shows; a face or edge by its shape's key, which changes with the shape
export const setHoverKey = (value) => (hoverKey = value); // hoverKey is set from another part of the app
export let hoverPos = null;
let hoverFrame = 0;
export function hover(pos) {
  hoverPos = pos;
  if (!hoverFrame) hoverFrame = requestAnimationFrame(showHover);
}
function showHover() {
  hoverFrame = 0;
  if (!state.ready || gesture || !hoverPos) return;
  // A moved object is still drawn where it was dropped until the kernel has moved it, but its faces
  // and edges are still where they were: a mark would show a ghost of it there.
  if (state.previewM) {
    if (hoverKey) view.setHover(null);
    hoverKey = '';
    return;
  }
  const { x, y } = hoverPos;
  let key = '';
  let mark = null;
  let shape = '';
  let onPlane = false; // the moved corners' plane
  const overRuler = (state.tool === 'select' || (MEASURE_TOOLS.includes(state.tool) && !state.ruler)) && !state.cut;
  const overFrame = !(overRuler && rulerEndAt(hoverPos, false)) && !(state.tool === 'select' && handles.pick(x, y, false)) && Boolean(sectionFrameAt(hoverPos, false));
  view.holdSectionFrame(overFrame);
  if (overFrame) {
    shape = 'grab';
    if (rulerShown) rulerHover(null);
  } else if (overRuler && rulerLabelAt(hoverPos, false)) {
    shape = 'pointer';
    if (rulerShown) rulerHover(null);
  } else if (overRuler && rulerEndAt(hoverPos, false)) {
    shape = 'grab';
    if (rulerShown) rulerHover(null);
  } else if (overRuler && rulerAt(hoverPos, false)) {
    shape = 'pointer';
    if (rulerShown) rulerHover(null);
  } else if (state.tool === 'select') {
    if (handles.pick(x, y, false)) shape = 'grab';
    else {
      const target = targetAt(x, y, false, state.multi);
      if (target.type === 'body') { key = `b${target.id}`; mark = { body: target.id }; }
      else if (target.type === 'face') { key = `f${body(target.id).key}:${target.hit.face}`; mark = { face: { payload: meshOf(body(target.id)), index: target.hit.face } }; }
      else if (target.type === 'edge') { key = `e${body(target.id).key}:${target.edge}`; mark = { edges: { payload: meshOf(body(target.id)), indices: [target.edge] } }; }
      else if (target.type === 'corner') { key = `c${body(target.id).key}:${target.p.join(',')}`; mark = { points: [target.p] }; }
      if (!['none', 'locked', 'mesh'].includes(target.type)) shape = 'pointer';
      // The selected drawing can be dragged across its plane, and selected corners across theirs.
      if (target.type === 'sketch' && state.sel.type === 'sketch' && target.id === state.sel.id && liveValue() === 0) shape = 'grab';
      onPlane = target.type !== 'corner' && onCornerPlane(x, y, false);
      if (onPlane || (target.type === 'corner' && selectedCornerAt(x, y, false))) shape = 'grab';
    }
  } else if (state.poly) {
    polyDraft(polyPoint(state.poly, hoverPos));
    shape = 'draw';
  } else if (MEASURE_TOOLS.includes(state.tool)) {
    rulerHover(hoverPos);
    shape = 'draw';
  } else if (state.tool === 'note') {
    const id = noteTarget(hoverPos, false);
    if (id != null) {
      shape = 'pointer';
      if (body(id)) { key = `b${id}`; mark = { body: id }; }
    }
  } else if (state.tool === 'pick-mate') {
    // Face to face marks the flat faces it can take: first of an object that can move, then of another.
    const hit = view.pick(x, y);
    const b = hit && body(hit.id);
    const from = state.mate && state.mate.from;
    if (b && hit.planar && !b.mesh && !(from ? from.ids.includes(b.id) : b.locked)) { key = `f${b.key}:${hit.face}`; mark = { face: { payload: meshOf(b), index: hit.face } }; shape = 'pointer'; }
  } else if (PICK_TOOLS.includes(state.tool)) {
    const hit = view.pick(x, y);
    if (hit && selectedIds().includes(hit.id)) { key = `f${body(hit.id).key}:${hit.face}`; mark = { face: { payload: meshOf(body(hit.id)), index: hit.face } }; shape = 'pointer'; }
  } else shape = 'draw';
  cursor(shape);
  view.lightCornerPlane(onPlane);
  if (key !== hoverKey) {
    hoverKey = key;
    view.setHover(mark);
  }
}
