/* PanPhy3D app: drawing flat shapes, and outlines drawn a section at a time. One of the app's
   parts, which run in the order js/app.js lists. */
import './app-tools.js?v=20261223h';
import * as G from './geom.js?v=20261223h';
import * as U from './units.js?v=20261223h';
import {
  DRAW_TOOLS, NONE, STROKE_STEP, TAP_SLOP, V, body, drawnOutlines, historyFloor, meshOf, modelBox, state, toast, view
} from './app-state.js?v=20261223h';
import { label, setLabel } from './app-knobs.js?v=20261223h';
import { run } from './app-kernel.js?v=20261223h';
import { endLive } from './app-live.js?v=20261223h';
import { scheduleSave } from './app-files.js?v=20261223h';
import { refresh, showSelection } from './app-document.js?v=20261223h';
import { addSketch, sweepLine } from './app-commands.js?v=20261223h';
import { drawTool, revolveHalf, setRevolveSpot, setTool } from './app-tools.js?v=20261223h';
import { orbitGesture } from './app-gestures.js?v=20261223h';
import { updateChrome } from './app-chrome.js?v=20261223h';

// ---------- Drawing flat shapes ----------

// The plane chosen to draw on while a drawing tool is in use (drawOn), with the view turned to
// face it: the bed seen from the top, or an upright board through the middle of the model, facing
// the front or the right side. Until one is chosen the view stays as it is. A shape drawn on it
// leaves it up (kept) with the Select tool, in the view as it is, until it is let go or another
// tool is chosen. back: the view to return to when the plane is let go, which is the caller's to do.
export function showUpright(back) {
  const had = state.upright;
  const kept = Boolean(had?.kept) && ['select', ...DRAW_TOOLS].includes(state.tool);
  if (!kept && !DRAW_TOOLS.includes(state.tool)) state.drawOn = null; // a drawing tool starts in the view as it is
  const want = state.drawOn;
  if (had && had.on === want) {
    if (!kept) delete had.kept;
    return;
  }
  if (had?.plane) view.setBoard(null);
  if (!want) {
    state.upright = null;
    return;
  }
  if (want === 'bed') {
    state.upright = { on: want, back, kept };
    faceUpright();
    return;
  }
  const box = modelBox();
  const side = want === 'side';
  const cx = box ? G.snapTo((box[0] + box[3]) / 2, state.snap || 1) : 0;
  const cy = box ? G.snapTo((box[1] + box[4]) / 2, state.snap || 1) : 0;
  const plane = side ? G.planeFrom([cx, 0, 0], [1, 0, 0]) : G.planeFrom([0, cy, 0], [0, -1, 0]);
  state.upright = { on: want, plane, back, kept, at: side ? [cx, 0] : [0, cy], side, top: box ? box[5] + 20 : 0 };
  showUprightBoard();
  faceUpright();
}

// The board is as wide as the bed, and taller than the model.
const uprightSize = () => {
  const half = Math.max(state.doc.bed.w, state.doc.bed.d) / 2;
  return { half, height: Math.max(half * 1.5, state.upright.top) };
};
export function showUprightBoard() {
  if (!state.upright.plane) return;
  const { at, side } = state.upright;
  view.setBoard({ at, ...uprightSize(), side, axis: false });
}

// Below the Bed / Front / Side switch at the top of the view, the plane fills the view, with the
// bed's edge along the bottom of an upright board; again when the bed changes size (refresh).
const UNDER_SWITCH = 72;
export function faceUpright() {
  if (!state.upright.plane) {
    const { w, d } = state.doc.bed;
    view.faceRect('top', V([0, 0, 0]), w, d, { inset: UNDER_SWITCH });
    return;
  }
  const { at, side } = state.upright;
  const { half, height } = uprightSize();
  view.faceRect(side ? 'right' : 'front', V([at[0], at[1], height / 2]), half * 2, height, { inset: UNDER_SWITCH, foot: true });
}

// Tapping the plane already chosen lets it go, back to the view as it was.
export function setDrawOn(where) {
  const had = state.upright;
  const back = had ? had.back : view.pose();
  keepOutline();
  state.drawOn = state.drawOn === where ? null : where;
  state.poly = null;
  dropStrokes();
  view.setDraft(null);
  showUpright(back);
  if (had && !state.upright) view.look(back);
  updateChrome();
}

// The plane a drawing starts on: the upright board, the flat face under the pointer, or the bed.

// Where a drawing can begin: on the board that is up, within its edges; else on a flat face, or on
// the bed within its edges. Anywhere else a drag turns the view instead, so that looking round with
// a drawing tool chosen draws nothing (drawStart); missed says why, for a tap there.
let missed = null;
function drawSurface(pos) {
  missed = null;
  const on = (plane, inside) => {
    const point = view.planePoint(pos.x, pos.y, V(plane.o), V(plane.n));
    return point && inside(point, G.toPlane(plane, point.toArray())) ? { plane, host: null } : null;
  };
  if (state.revolve) {
    const half = revolveHalf();
    return on(state.revolve.plane, (_, [u, v]) => Math.abs(u) <= half && v >= 0 && v <= half * 2);
  }
  if (state.sweepBoard) {
    const { plane, half } = state.sweepBoard;
    return on(plane, (_, [u, v]) => Math.abs(u) <= half && Math.abs(v) <= half);
  }
  if (state.upright?.plane) {
    const { plane, at, side } = state.upright;
    const { half, height } = uprightSize();
    return on(plane, (point) => Math.abs(side ? point.y - at[1] : point.x - at[0]) <= half && point.z >= 0 && point.z <= height);
  }
  const hit = view.pick(pos.x, pos.y);
  if (hit) {
    if (body(hit.id)?.locked) {
      missed = `${body(hit.id).name} is locked. Unlock it in the Objects list to draw on it.`;
      return null;
    }
    if (!hit.planar) {
      missed = 'Draw on a flat face or on the bed.';
      return null;
    }
    return { plane: G.planeFrom(hit.point.toArray(), hit.normal.toArray()), host: hit.id, face: hit.face };
  }
  const { w, d } = state.doc.bed;
  return on(G.GROUND, (point) => Math.abs(point.x) <= w / 2 && Math.abs(point.y) <= d / 2);
}
// What a press where nothing can be drawn does: a drag turns the view, and a tap says why.
const lookInstead = (start) => {
  const why = missed;
  return orbitGesture(start, false, why ? () => toast(why) : null);
};

// Where the pointer is on a plane, in the plane's own coordinates: as it is, and snapped.
export function planeRaw(plane, pos) {
  const point = view.planePoint(pos.x, pos.y, V(plane.o), V(plane.n));
  return point && point.distanceTo(view.camera.position) < view.cam.dist * 25 ? G.toPlane(plane, point.toArray()) : null;
}

export function planeUV(plane, pos) {
  const at = planeRaw(plane, pos);
  return at && [G.snapTo(at[0], state.snap), G.snapTo(at[1], state.snap)];
}

// Where a circle drawn on a face is likely meant to be centered: the middle of the face, and the
// centers of the round edges and other drawings on it. In the plane's coordinates.
export function faceCenters({ plane, host, face }, skip = null) {
  const border = G.faceBorder(meshOf(body(host)), plane, face);
  return [border.middle, ...border.circles.map((circle) => circle.center), ...drawingCenters(plane, host, skip)];
}

// The same off any object: on the bed, its middle; on the Front or Side board, the line up
// through the middle of the bed (the other coordinate NaN, so nothing catches on it); and the
// centers of the drawings there.
export function boardCenters(plane, skip = null) {
  const middle = G.toPlane(plane, [0, 0, 0]);
  const up = G.vec.cross(plane.n, plane.x);
  const bed = Math.abs(plane.n[2]) > 0.999 && Math.abs(plane.o[2]) < 1e-6;
  const guide = bed ? [middle] : Math.abs(up[2]) > 0.999 ? [[middle[0], NaN]] : Math.abs(plane.x[2]) > 0.999 ? [[NaN, middle[1]]] : [];
  return [...guide, ...drawingCenters(plane, null, skip)];
}

// The centers of the drawings in a plane, on the given object or (host null) on the bed.
function drawingCenters(plane, host, skip) {
  return state.doc.sketches
    .filter((k) => k.id !== skip && (k.host ?? null) === host && !k.axis && G.vec.dot(k.plane.n, plane.n) > 0.999)
    .map((k) => G.fromPlane(k.plane, ...G.sketchCenter(k)))
    .filter((p) => Math.abs(G.vec.dot(G.vec.sub(p, plane.o), plane.n)) < 1e-3)
    .map((p) => G.toPlane(plane, p));
}

export function drawGesture(start, touch) {
  const tool = drawTool(); // kept, should the tool change while the drag goes on
  const revolve = state.revolve;
  const lined = state.tool === 'line'; // Sweep: the shape is drawn as a line round its outline
  const surface = drawSurface(start);
  let a = surface && planeUV(surface.plane, start);
  if (!a) return lookInstead(start);
  const { plane, host } = surface;
  // Beside the Revolve axis the shape is the outline: drawn on the side it is begun on, above the
  // bed, and a point this close to the axis is on it.
  const px = view.wpp(V(G.fromPlane(plane, ...a)));
  const side = a[0] < 0 ? -1 : 1;
  const beside = ([u, v]) => [side * u < 10 * px ? 0 : side * u, Math.max(0, v)];
  if (revolve) a = beside(a);
  // A circle or ellipse started close to a center on the face starts on it, whatever the snap.
  let centered = false;
  if ((tool === 'circle' || tool === 'ellipse') && host != null) {
    const raw = planeRaw(plane, start);
    const reach = (touch ? 16 : 10) * view.wpp(V(G.fromPlane(plane, ...raw)));
    const near = faceCenters(surface).map((p) => ({ p, d: Math.hypot(p[0] - raw[0], p[1] - raw[1]) })).filter((o) => o.d <= reach).sort((p, q) => p.d - q.d)[0];
    if (near) {
      a = near.p;
      centered = true;
    }
  }
  let profile = null;
  let at = start;
  // A rectangle is a square, and an ellipse a circle, while Shift is held, or, by touch, when the
  // finger rests before it moves off. Shift pressed or let go without moving redraws it.
  let shift = false;
  let held = false;
  let wandered = 0;
  let gesture = null;
  const even = tool === 'rect' || tool === 'ellipse';
  const holdTimer = even && touch ? setTimeout(() => {
    if (wandered >= 9) return;
    held = true;
    gesture.move(at);
  }, HOLD_MS) : 0;
  const onKey = (event) => {
    if (event.key !== 'Shift' || shift === event.shiftKey) return;
    shift = event.shiftKey;
    if (at !== start || profile) gesture.move(at);
  };
  if (even) {
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
  }
  gesture = {
    type: 'draw',
    move(pos, event) {
      if (event) shift = event.shiftKey;
      wandered = Math.max(wandered, Math.hypot(pos.x - start.x, pos.y - start.y));
      let b = planeUV(plane, pos);
      if (!b) return;
      if (revolve) b = beside(b);
      if (even && (shift || held)) {
        const back = [0, 1].map((c) => b[c] < a[c]);
        // Beside the Revolve axis a square stops at the axis and the bed (axisShape sees to a circle).
        const room = revolve && tool === 'rect' ? back.map((is, c) => (is ? a[c] : Infinity)) : [];
        const side = Math.min(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])), ...room);
        b = a.map((value, c) => value + (back[c] ? -side : side));
      }
      at = pos;
      if (tool === 'rect') {
        const w = Math.abs(b[0] - a[0]);
        const height = Math.abs(b[1] - a[1]);
        profile = w > 0 && height > 0 ? { kind: 'rect', cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, w, h: height } : null;
      } else if (tool === 'ellipse') {
        // Dragged from the center to a corner of the box around it.
        const r = G.snapTo(Math.abs(b[0] - a[0]), state.snap);
        const ry = G.snapTo(Math.abs(b[1] - a[1]), state.snap);
        profile = r > 0 && ry > 0 ? { kind: 'circle', cx: a[0], cy: a[1], r, ...(ry === r ? {} : { ry }) } : null;
      } else {
        const r = G.snapTo(Math.hypot(b[0] - a[0], b[1] - a[1]), state.snap);
        profile = r > 0 ? { kind: 'circle', cx: a[0], cy: a[1], r } : null;
      }
      if (profile && revolve) {
        profile = G.axisShape(profile);
        const { pts, bulges } = G.spunOutline(profile);
        view.setDraft({ plane, profile: { kind: 'path', pts: G.mixedPoints(pts, [], bulges, false) }, mirror: true });
      } else view.setDraft(profile ? { plane, profile } : null);
      // A resting Apple Pencil keeps sending moves, from pressure changes and the slightest drift,
      // so the hold's label stays until the pencil or finger really moves off.
      const label = held && wandered < 9 ? (tool === 'rect' ? 'Square' : 'Circle')
        : profile ? `${G.profileLabel(profile)}${centered ? ' · centered' : ''}` : null;
      setLabel(label, () => ({ x: at.x, y: at.y - 34 }));
    },
    end() {
      this.cancel();
      // A press that slipped is a tap, as everywhere else, and no speck of a drawing.
      if (!profile || wandered < (touch ? 9 : TAP_SLOP)) return;
      addSketch(plane, lined ? G.lineOf(profile) : profile, host, revolve ? { axis: true } : {});
    },
    cancel() {
      clearTimeout(holdTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      view.setDraft(null);
      setLabel(null);
    }
  };
  return gesture;
}

export let strokeEnded = -Infinity; // when the last stroke ended
export const HOLD_MS = 400; // how long a stroke rests at its end before it is taken as a line or an arc

// ---------- Outlines drawn a section at a time ----------

// The Polygon, Freehand and Revolve tools build an outline (state.poly) a section at a time: a tap
// places a corner, and a stroke is a freehand curve or, held at its end, a straight side or an
// arc. pts are its points; bulges[i] is how far the side from point i to the next bows out at its
// middle, to the right of the way along it; runs are the [first, last] points of each curve; marks
// are how many points there were before each section, so that the last can be taken back. Beside
// the Revolve axis the points are [distance from the axis, height].
// from: the tool and the board it is drawn with, for Undo to bring it back (keepOutline).
// line: it is drawn with the Line tool, and becomes a line, not the outline of an area.
const newOutline = ({ plane, host }) => ({ plane, host, hostKey: host != null ? body(host)?.key : null, pts: [], bulges: [], runs: [], marks: [], revolve: Boolean(state.revolve), line: drawTool() === 'line',
  from: { tool: state.tool, drawOn: state.drawOn, shape: state.revolve?.shape, at: state.revolve?.at, board: state.sweepBoard, boardShape: state.sweepBoard?.shape } });
const polyBulge = (poly, i) => poly.bulges[i] || 0;
const polyOutline = (poly) => G.mixedPoints(poly.pts, poly.runs, poly.bulges, false);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// How far on the screen a point of an outline is from the pointer, in pixels: what the eye judges
// by, however the drawing plane is tilted. Beside the Revolve axis its mirror image counts too.
function pointAway(plane, mirrored, p, pos) {
  return Math.min(...(mirrored ? [p, [-p[0], p[1]]] : [p]).map((q) => {
    const at = view.toScreen(V(G.fromPlane(plane, ...q)));
    return Math.hypot(at.x - pos.x, at.y - pos.y);
  }));
}

// Adds a section from the outline's last point: { from, to, bulge } a straight side or an arc, or
// { pts } a curve. One that begins apart from the last point is joined on by a straight side.
// closes: it ends on the outline's first point, which is not put in again.
function addSection(poly, section, closes = false) {
  const { pts } = poly;
  const from = section.pts ? section.pts[0] : section.from;
  forgetRedo();
  poly.marks.push(pts.length);
  const tail = pts[pts.length - 1];
  if (!tail || gap(tail, from) > 1e-9) pts.push(from.slice());
  const at = pts.length - 1;
  if (section.pts) {
    pts.push(...section.pts.slice(1, closes ? -1 : undefined).map((p) => p.slice()));
    poly.runs.push([at, closes ? pts.length : pts.length - 1]);
  } else {
    if (section.bulge) poly.bulges[at] = section.bulge;
    if (!closes) pts.push(section.to.slice());
  }
}

// A stroke with the Freehand, Line or Revolve tool: one section of the outline. Left as drawn, it is a
// freehand curve. Rested at its end for a moment, it becomes a straight side or an arc, whichever
// it is nearer; until the pointer lifts, moving it then moves the end of a straight side, or
// bends an arc more or less.
export function strokeGesture(start, touch) {
  const revolve = state.revolve;
  const poly = state.poly;
  const lined = poly ? poly.line : drawTool() === 'line';
  const surface = poly || drawSurface(start);
  const begun = surface && planeRaw(surface.plane, start);
  if (!begun) return lookInstead(start);
  const { plane } = surface;
  const px = view.wpp(V(G.fromPlane(plane, ...begun)));
  const step = STROKE_STEP * px;
  const reach = touch ? 22 : 12; // pixels
  const near = 10 * px; // an end drawn this close to the Revolve axis is meant to touch it
  const snapped = (p) => [G.snapTo(p[0], state.snap), G.snapTo(p[1], state.snap)];
  const head = poly ? poly.pts[0] : null;
  const tail = poly ? poly.pts[poly.pts.length - 1] : null;
  // Beside the axis a stroke is taken to the side most of it is drawn on.
  const beside = (p, side) => (revolve ? [side * p[0], Math.max(0, p[1])] : p);
  const sideDrawn = (pts) => (revolve && pts.reduce((sum, p) => sum + p[0], 0) < 0 ? -1 : 1);
  // A stroke begun on the outline's last point goes on from it.
  const away = (p, pos) => pointAway(plane, Boolean(revolve), p, pos);
  const joined = Boolean(tail) && away(tail, start) <= reach;
  const raw = [!joined ? begun : revolve ? [(begun[0] < 0 ? -1 : 1) * tail[0], tail[1]] : tail];
  const screen = [[start.x, start.y]];
  let shape = null; // once held: { a, b, chord, right, arc, bulge, bend, grab }, on the drawing plane, and held, on the screen
  let last = start;
  let anchor = start;
  let pause = 0;
  // Whether a section that starts on the outline's last point (on) and ends where the pointer is
  // closes the outline: it ends on the first point.
  const closesAt = (pos, on) => Boolean(head) && poly.pts.length + (on ? 0 : 1) >= 2 && away(head, pos) <= reach && (!revolve || head[0] > 0);

  // The held stroke as a section of the outline.
  const shapeSection = () => {
    // An arc is on the side it was drawn on, wherever its two ends are; a line, where its ends are now.
    const side = sideDrawn(shape.arc ? raw : [shape.a, shape.b]);
    let from = joined ? tail : beside(shape.a, side);
    let to = beside(shape.b, side);
    let bulge = side * shape.bend;
    if (revolve) {
      // A side drawn across the axis ends on it.
      const onAxis = (p, q) => (p[0] >= 0 ? p : q[0] > 0 ? axisCrossing(p, q) : [0, p[1]]);
      [from, to] = [onAxis(from, to), onAxis(to, from)];
      if (!joined && from[0] < near) from = [0, from[1]];
      if (to[0] < near) to = [0, to[1]];
    }
    const closes = closesAt(shape.arc ? shape.held : last, joined);
    if (closes) to = head;
    if (revolve) bulge = G.bulgeBeside(from, to, bulge);
    return { from, to, bulge, closes };
  };
  const show = () => {
    let ink = revolve ? raw.map(([u, v]) => [Math.abs(u), Math.max(0, v)]) : raw;
    let text = null;
    if (shape) {
      const { from, to, bulge } = shapeSection();
      const arc = G.arcOf(from, to, bulge);
      ink = [...G.sidePoints(from, to, bulge), to];
      text = arc ? `R ${U.length(arc.radius)}` : `${U.length(gap(from, to))}`;
    }
    view.setDraft({ plane, profile: { kind: 'path', pts: [...(poly ? polyOutline(poly) : []), ...ink], corners: poly ? cornersOf(poly) : [] }, mirror: Boolean(revolve) });
    setLabel(text, () => ({ x: last.x, y: last.y - 34 }));
  };
  const adjust = (at) => {
    if (shape.arc) {
      const drag = (at[0] - shape.grab[0]) * shape.right[0] + (at[1] - shape.grab[1]) * shape.right[1];
      const bend = Math.max(-shape.chord / 2, Math.min(shape.chord / 2, G.snapTo(shape.bulge + drag, state.snap)));
      // Dragged nearly flat, the curve clicks to a straight side.
      shape.bend = Math.abs(bend) < Math.max(8 * px, shape.chord * 0.04) ? 0 : bend;
    } else shape.b = snapped(at);
    show();
  };
  const hold = () => {
    // Told apart on the screen, where the stroke is seen, however the drawing plane is tilted.
    const fit = G.strokeShape(screen, 1);
    if (!fit) return;
    const grab = raw[raw.length - 1];
    const a = joined ? raw[0] : snapped(raw[0]);
    const b = snapped(grab);
    const chord = gap(a, b);
    if (!chord) return;
    const bulge = fit.bulge ? G.fitArc(raw).bulge : 0;
    shape = { a, b, chord, right: [(b[1] - a[1]) / chord, -(b[0] - a[0]) / chord], arc: Boolean(bulge), bulge, bend: 0, grab, held: last };
    adjust(grab);
  };
  const stop = () => {
    clearTimeout(pause);
    view.setDraft(null);
    setLabel(null);
  };
  // The stroke left as drawn, as a section; null where it was dealt with otherwise.
  const curveSection = () => {
    const line = (pts) => (gap(pts[0], pts[pts.length - 1]) < 8 * px ? null : { from: pts[0], to: pts[pts.length - 1], bulge: 0 });
    if (!revolve) {
      // A loop drawn in one stroke, where no outline is begun, is a shape at once.
      const lone = !poly || (poly.pts.length === 1 && joined);
      const round = lone && G.pathLength(screen) > 6 * reach && away(raw[0], last) <= reach; // it ends where it began
      const loop = !lined && lone && (G.trimLoop(raw, Math.max(1.5 * step, reach * px)) || (round && raw));
      if (loop) return void freeLoop(surface, loop, px);
      const pts = G.tidyStroke(raw, false, step);
      if (!pts) return line(raw);
      if (joined) pts[0] = tail;
      // A line drawn round to where it began in one stroke is closed, as one that ends on the
      // first point of a line begun before it is.
      const closes = closesAt(last, joined) || (lined && round);
      return { pts: closes ? G.endAt(pts, head || pts[0]) : pts, closes };
    }
    const side = sideDrawn(raw);
    const all = raw.map((p) => [side * p[0], Math.max(0, p[1])]);
    if (!poly) {
      // A loop clear of the axis is a shape at once, which makes a ring.
      const loop = G.trimLoop(all, 1.5 * step);
      if (loop && loop.every((p) => p[0] > 0)) return void freeLoop(surface, loop, px);
    }
    const stretch = besideAxis(all);
    if (stretch.length < 2) return void toast('Draw half the outline of the solid beside the axis.');
    const pts = G.tidyStroke(stretch, false, step);
    if (!pts) return line(stretch);
    const on = Boolean(tail) && gap(pts[0], tail) <= reach * px;
    if (on) pts[0] = tail;
    else if (pts[0][0] < near) pts[0] = [0, pts[0][1]];
    let end = pts[pts.length - 1];
    if (end[0] < near) end = [0, end[1]];
    const closes = closesAt(last, on) && gap(end, head) <= 2 * reach * px;
    return { pts: G.endAt(pts, closes ? head : end), closes };
  };
  return {
    type: 'draw',
    move(pos) {
      if (Math.hypot(pos.x - last.x, pos.y - last.y) < 2) return;
      const next = planeRaw(plane, pos);
      if (!next) return;
      last = pos;
      if (shape) return adjust(next);
      raw.push(next);
      screen.push([pos.x, pos.y]);
      if (Math.hypot(pos.x - anchor.x, pos.y - anchor.y) > 4) {
        anchor = pos;
        clearTimeout(pause);
        pause = setTimeout(hold, HOLD_MS);
      }
      show();
    },
    end() {
      stop();
      strokeEnded = performance.now();
      // A stroke that went nowhere is a tap.
      if (!shape && G.pathLength(screen) < 24) return void polyTap(start, touch);
      let section = shape ? shapeSection() : curveSection();
      if (section && !section.pts && !section.bulge && gap(section.from, section.to) < 4 * px) section = null;
      const outline = poly || newOutline(surface);
      if (section && (revolve || lined) && outline.pts.length + (section.pts ? section.pts.length : 1) > 500) {
        toast(lined ? 'The line has too many points. Finish it, or clear some sections.' : 'The outline has too many points. Revolve it, or clear some sections.');
        section = null;
      }
      if (!section) return void polyDraft(null);
      const was = polyCopy(outline);
      addSection(outline, section, section.closes);
      state.poly = outline;
      const { pts } = outline;
      // An outline from the axis that a section brings back to it is done: the axis closes it.
      const spun = revolve && !section.closes && pts[0][0] === 0 && pts[pts.length - 1][0] === 0 && (pts.length > 2 || outline.bulges.some(Boolean));
      if (section.closes || spun) {
        // A section that cannot close the outline is taken back.
        if (!polyClose(section.closes, false, was)) {
          polyBack();
          forgetRedo(); // a section refused is not one to put back
          updateChrome();
        }
        return undefined;
      }
      polyDraft(null);
      updateChrome();
      return undefined;
    },
    cancel() {
      stop();
      polyDraft(null);
    }
  };
}

// A loop drawn in one freehand stroke: a shape with one smooth side.
function freeLoop({ plane, host }, loop, px) {
  const pts = G.tidyStroke(loop, true, STROKE_STEP * px);
  const area = pts ? G.polygonArea(pts) : 0;
  if (Math.abs(area) < (20 * px) ** 2) return toast('Draw a larger outline.');
  if (G.crossesItself(pts)) return toast('The outline crosses itself.');
  return addSketch(plane, { kind: 'free', pts: area > 0 ? pts : pts.reverse() }, host, state.revolve ? { axis: true } : {});
}

// Where the line through a and b, on either side of the Revolve axis, meets it.
function axisCrossing(a, b) {
  return [0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])];
}

// The longest stretch of an outline on the drawing side of the axis. Where the stroke runs across
// the axis, the stretch ends on it.
function besideAxis(pts) {
  let best = [];
  let stretch = [];
  pts.forEach((p, i) => {
    const before = pts[i - 1];
    if (p[0] > 0) {
      if (before && before[0] <= 0) stretch.push(axisCrossing(before, p));
      stretch.push(p);
      return;
    }
    if (before && before[0] > 0) stretch.push(axisCrossing(before, p));
    if (stretch.length > best.length) best = stretch;
    stretch = [];
  });
  return stretch.length > best.length ? stretch : best;
}

// A corner placed by a tap: on the bed or a face, or beside the Revolve axis.
export function polyPoint(poly, pos, snapped = true) {
  const at = snapped ? planeUV(poly.plane, pos) : planeRaw(poly.plane, pos);
  return at && poly.revolve ? [Math.abs(at[0]), Math.max(0, at[1])] : at;
}

export function polyDraft(hover) {
  const poly = state.poly;
  if (!poly) return;
  const pts = hover ? [...polyOutline(poly), hover] : polyOutline(poly);
  view.setDraft({ plane: poly.plane, profile: { kind: 'path', pts, corners: cornersOf(poly) }, mirror: poly.revolve });
  // How long the side to the pointer is or, with none (a finger), the side just drawn.
  const n = poly.pts.length;
  const [a, b] = hover ? [poly.pts[n - 1], hover] : [poly.pts[n - 2], poly.pts[n - 1]];
  const curved = !hover && (polyBulge(poly, n - 2) || poly.runs.some((run) => run[1] === n - 1));
  if (!a || curved || gap(a, b) < 1e-6) return setLabel(null);
  setLabel(U.length(gap(a, b)), () => {
    if (state.poly !== poly) return null;
    const [p, q] = [a, b].map((one) => view.toScreen(V(G.fromPlane(poly.plane, ...one))));
    // Above the pointer, or below it where the side comes down through that place.
    if (hover) return { x: q.x, y: q.y + (q.y - p.y > Math.max(18, 0.45 * Math.abs(q.x - p.x)) ? 34 : -34) };
    // Beside the middle of the side, clear of it whichever way it runs: the label is wider than tall.
    const long = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const [nx, ny] = [(q.y - p.y) / long, (p.x - q.x) / long];
    const up = ny > 0 ? -1 : 1;
    return { x: (p.x + q.x) / 2 + up * nx * 46, y: (p.y + q.y) / 2 + up * ny * 24 };
  });
  label.draft = true;
}
// The outline's points that are corners or ends, not the points along a freehand curve.
const cornersOf = (poly) => poly.pts.filter((_, i) => !poly.runs.some(([a, b]) => i > a && i < b));

// Whether the outline in progress can be closed now: the Close shape button is there then. Beside
// the Revolve axis, the Revolve button finishes it.
export function closable() {
  const poly = state.poly;
  return Boolean(poly) && !poly.line && !poly.revolve && poly.pts.length >= (poly.bulges.some(Boolean) || poly.runs.length ? 2 : 3);
}

// Whether the line in progress is long enough to sweep: the Sweep button is there then.
export const sweepable = () => Boolean(state.poly?.line) && state.poly.pts.length >= 2;

export function polyTap(pos, touch) {
  let poly = state.poly;
  if (!poly) {
    const surface = drawSurface(pos);
    if (!surface) return void (missed && toast(missed));
    poly = newOutline(surface);
  }
  const uv = polyPoint(poly, pos);
  const at = polyPoint(poly, pos, false);
  if (!uv || !at) return;
  // The outline begins with its first corner: a tap too far off to place one starts nothing.
  state.poly = poly;
  const near = (p) => pointAway(poly.plane, poly.revolve, p, pos) < (touch ? 22 : 12);
  const count = poly.pts.length;
  // Two points can already bound a shape where the side between them is curved.
  const curved = poly.bulges.some(Boolean) || poly.runs.length > 0;
  // Tapping the first corner closes the shape.
  if (count >= (curved && !poly.revolve ? 2 : 3) && near(poly.pts[0])) return void polyClose(true);
  const last = poly.pts[count - 1];
  // A line of two points has nothing to close: a tap on its first point is left alone.
  if (poly.line && count >= 2 && near(poly.pts[0])) return;
  // Tapping the last corner again finishes, as a double tap does: easy to reach with a finger.
  if (count >= (curved || poly.revolve || poly.line ? 2 : 3) && near(last)) return void polyClose();
  if (!last || last[0] !== uv[0] || last[1] !== uv[1]) {
    forgetRedo();
    poly.marks.push(count);
    poly.pts.push(uv);
  }
  polyDraft(null);
  updateChrome();
}

// The Line tool's outline becomes a line: with two ends, or closed where it ends on its first
// point (ring). Returns whether it could. sweep: it is swept at once, with the section last chosen.
function lineClose(poly, ring, sweep, drawn) {
  const refuse = (text) => {
    toast(text);
    return false;
  };
  const { pts, runs } = poly;
  if (pts.length < 2) return refuse('A line needs two points or more.');
  const sides = ring ? pts.length : pts.length - 1;
  const bulges = pts.map((_, i) => (i < sides ? polyBulge(poly, i) : 0));
  const profile = { kind: 'line', pts, ...(runs.length ? { runs } : {}), ...(bulges.some(Boolean) ? { bulges } : {}), ...(ring ? { closed: true } : {}) };
  const outline = G.outline2d(profile);
  if (ring && Math.abs(G.polygonArea(outline)) < 1e-6) return refuse('Draw more of the line before closing it.');
  if (G.crossesItself(outline, ring)) return refuse('The line crosses itself.');
  // The outline goes at once, so a second tap or key cannot finish it twice.
  state.poly = null;
  view.setDraft(null);
  addSketch(poly.plane, profile, poly.host, {}, drawn);
  if (sweep) sweepLine();
  return true;
}

// Closes the outline into a drawing; returns whether it could. Beside the Revolve axis an outline
// that does not end on its first point (ring false) is joined to the axis and closed along it.
// A line is finished, and spin sweeps it at once. was: the sections there were before the stroke that
// closes it, which are what Undo goes back to; with none, all of them.
export function polyClose(ring = false, spin = false, was = null) {
  const poly = state.poly;
  if (!poly) return false;
  const left = was || polyCopy(poly);
  const drawn = left.pts.length ? { ...poly, ...left } : null;
  if (poly.line) return lineClose(poly, ring, spin, drawn);
  const open = poly.revolve && !ring;
  if (open && poly.pts.length < 2) return false;
  const { pts, runs, bulges } = open ? G.joinedToAxis(poly) : { pts: poly.pts, runs: poly.runs, bulges: poly.pts.map((_, i) => polyBulge(poly, i)) };
  const bent = bulges.some(Boolean);
  const curved = runs.length > 0;
  const made = (loop) => ({ kind: curved ? 'free' : 'poly', pts: loop.pts, ...(curved ? { runs: loop.runs } : {}), ...(bent ? { bulges: loop.bulges } : {}) });
  let profile = made({ pts, runs, bulges });
  const outline = pts.length >= (bent || curved ? 2 : 3) ? G.outline2d(profile) : [];
  const area = outline.length >= 3 ? G.polygonArea(outline) : 0;
  const refuse = (text) => {
    toast(text);
    return false;
  };
  if (Math.abs(area) < 1e-6) return refuse(poly.revolve ? 'Draw half the outline of the solid beside the axis.' : curved ? 'Draw more of the outline before closing it.' : 'A shape needs at least three corners.');
  if (G.crossesItself(outline)) return refuse('The outline crosses itself.');
  // Kept counterclockwise.
  if (area < 0) profile = made(G.reversedLoop(profile));
  // The outline goes at once, so a second tap or key cannot close it twice.
  state.poly = null;
  view.setDraft(null);
  addSketch(poly.plane, profile, poly.host, poly.revolve ? { axis: true } : {}, drawn);
  return true;
}

// An outline half drawn on a face goes when its object does, or changes under it (an Undo or
// Redo, a Delete from the Objects list): closed, it would be a drawing on an object that is not
// there, which nothing could select.
export function syncOutline() {
  const poly = state.poly;
  if (!poly || poly.host == null || body(poly.host)?.key === poly.hostKey) return;
  state.poly = null;
  forgetRedo();
  view.setDraft(null);
}

// Undo, Backspace or a right-click: the last section goes, a corner or a whole
// stroke with the side that joined it on. With the first one gone, the drawing starts afresh.
export function polyBack() {
  const poly = state.poly;
  if (!poly) return;
  const before = polyCopy(poly);
  const n = Math.max(0, poly.marks.length ? poly.marks.pop() : poly.pts.length - 1);
  poly.pts.length = n;
  poly.runs = poly.runs.filter((run) => run[1] < n);
  poly.bulges.length = Math.max(0, n - 1);
  const kept = redo && redo.poly === poly ? redo.kept : [];
  if (n) polyDraft(null);
  else setTool(state.tool);
  // Redo puts back what went, while nothing else has changed: a section added since starts a new list.
  redo = { poly, kept: [...kept, before], tool: state.tool, doc: state.doc };
  updateChrome();
}

// While an outline or a Sweep's line is being drawn, Undo takes back its last section and Redo puts back the
// sections it took, one at a time. Once it is made, Undo opens it again as it was before it was
// closed (reopen), and Redo closes it.
// (Polygon and Freehand too: there Undo took back the step before them, with the outline still up.)
let redo = null; // { poly, kept: copies of the outline before each section went, tool, doc }
const polyCopy = (poly) => ({ pts: poly.pts.map((p) => p.slice()), runs: poly.runs.map((run) => run.slice()), bulges: poly.bulges.slice(), marks: poly.marks.slice() });
let reopened = null; // the outline Undo opened again, unchanged since: { poly, count: its sections, sketch: the drawing it made }
const forgetRedo = () => void (redo = reopened = null);
// An outline put away (another shape tile, another plane, a shape finished) cannot come back.
export const dropStrokes = forgetRedo;
// With the first section taken back the outline is gone, but can still come back until anything else is done.
const redoable = () => Boolean(redo && redo.kept.length
  && (state.poly ? state.poly === redo.poly : state.tool === redo.tool && state.doc === redo.doc));
const closesAgain = () => Boolean(reopened && state.poly === reopened.poly && state.poly.marks.length === reopened.count
  && state.history[state.at + 1]?.sketches.includes(reopened.sketch));
export const strokeHistory = () => (state.poly || redoable() ? { undo: Boolean(state.poly?.pts.length), redo: redoable() || closesAgain() } : null);

// An outline put away half drawn (another tile, another plane, Esc, Delete) comes back with Undo, on the board
// and with the tool it was drawn with, until the model changes.
let away = null; // { poly, doc }
export function keepOutline() {
  if (state.poly?.pts.length >= 2) away = { poly: state.poly, doc: state.doc };
}
// Delete, while an outline or a line is being drawn: all of it goes at once, with its tool left on to
// start again, and one Undo brings it back. Returns whether there was one.
export function clearOutline() {
  const { poly } = state;
  if (!poly?.pts.length) return false;
  state.poly = null;
  redo = null;
  setTool(state.tool);
  away = { poly, doc: state.doc };
  updateChrome();
  return true;
}
export function outlineAway() {
  if (away && (away.doc !== state.doc || away.poly.from.board !== state.sweepBoard)) away = null;
  return Boolean(away) && !state.poly && !state.ruler;
}
function outlineBack(poly) {
  const { tool, drawOn, shape, at, board, boardShape } = poly.from;
  away = null;
  redo = null;
  state.sel = NONE;
  if (board) board.shape = boardShape;
  state.drawOn = drawOn;
  setRevolveSpot(at || null);
  setTool(tool, false);
  setRevolveSpot(null);
  if (state.revolve) state.revolve.shape = shape;
  state.lineShape = null;
  state.poly = poly;
  polyDraft(null);
  refresh();
}

// The drawing the last step of the model made by closing an outline, and that outline: { sketch, poly }.
function lastClosed() {
  if (state.poly || state.ruler || state.at <= historyFloor()) return null;
  const { sketches } = state.history[state.at - 1];
  const made = state.doc.sketches.filter((k) => !sketches.includes(k));
  if (made.length !== 1 || state.doc.sketches.length !== sketches.length + 1) return null;
  const poly = drawnOutlines.get(made[0]);
  return poly && poly.from.board === state.sweepBoard ? { sketch: made[0], poly } : null;
}
// Undo of the step that closed an outline: the drawing goes, and the outline is there to be drawn
// on, or taken back a section at a time.
function reopen() {
  return run(async () => {
    endLive();
    const closed = lastClosed();
    if (!closed) return void refresh(); // a pull may have ended
    state.at--;
    state.doc = state.history[state.at];
    scheduleSave();
    const poly = { ...closed.poly, ...polyCopy(closed.poly), hostKey: closed.poly.host != null ? body(closed.poly.host)?.key : null };
    outlineBack(poly);
    reopened = { poly, count: poly.marks.length, sketch: closed.sketch };
    updateChrome();
  });
}
// Redo then makes the same drawing again, selected as when it was made (addSketch).
function closeAgain() {
  return run(async () => {
    endLive();
    if (!closesAgain()) return;
    const { sketch } = reopened;
    forgetRedo();
    state.poly = null;
    view.setDraft(null);
    setLabel(null);
    state.at++;
    state.doc = state.history[state.at];
    state.sel = { type: 'sketch', id: sketch.id };
    scheduleSave();
    refresh();
    if (state.upright) state.upright.kept = true;
    setTool('select', false, state.tool === 'revolve' ? 'revolve' : null);
    showSelection();
  });
}

// Undo (by -1) or Redo (by 1) of a section; false where the model's history is meant.
export function strokeStep(by) {
  if (by < 0 && outlineAway()) {
    outlineBack(away.poly);
    return true;
  }
  const strokes = strokeHistory();
  if (by < 0 && !state.poly && lastClosed()) {
    reopen();
    return true;
  }
  if (!strokes) return false;
  if (by < 0 && strokes.undo) polyBack();
  else if (by < 0 && !state.poly) return false; // the outline already gone: Undo goes back through the model
  else if (by > 0 && !redoable() && closesAgain()) closeAgain();
  else if (by > 0 && strokes.redo) {
    const { poly, kept } = redo;
    Object.assign(poly, kept.pop());
    state.poly = poly;
    polyDraft(null);
    updateChrome();
  }
  return true;
}

// The side of the polygon in progress under the pointer, if any: a drag on it bends it.
export function polySideAt(pos, touch) {
  const poly = state.poly;
  const at = poly && polyPoint(poly, pos, false);
  if (!at) return -1;
  const reach = (touch ? 18 : 10) * view.wpp(V(G.fromPlane(poly.plane, ...at)));
  let best = -1;
  let nearest = reach;
  for (let i = 0; i + 1 < poly.pts.length; i++) {
    const side = [...G.sidePoints(poly.pts[i], poly.pts[i + 1], polyBulge(poly, i)), poly.pts[i + 1]];
    for (let k = 0; k + 1 < side.length; k++) {
      const [a, b] = [side[k], side[k + 1]];
      const length2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
      const t = length2 ? Math.max(0, Math.min(1, ((at[0] - a[0]) * (b[0] - a[0]) + (at[1] - a[1]) * (b[1] - a[1])) / length2)) : 0;
      const d = Math.hypot(at[0] - a[0] - t * (b[0] - a[0]), at[1] - a[1] - t * (b[1] - a[1]));
      if (d < nearest) {
        nearest = d;
        best = i;
      }
    }
  }
  return best;
}

// Dragging a side of the polygon in progress bends it into an arc through its two corners; back
// on the straight line between them, it is straight again. At most a half circle.
export function bendGesture(i) {
  const poly = state.poly;
  const [a, b] = [poly.pts[i], poly.pts[i + 1]];
  const chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const right = [(b[1] - a[1]) / chord, -(b[0] - a[0]) / chord];
  const before = polyBulge(poly, i);
  const set = (bulge) => {
    forgetRedo();
    poly.bulges[i] = bulge;
    polyDraft(null);
  };
  let at = null;
  return {
    type: 'draw',
    move(pos) {
      const to = polyPoint(poly, pos, false);
      if (!to) return;
      at = pos;
      const pull = (to[0] - (a[0] + b[0]) / 2) * right[0] + (to[1] - (a[1] + b[1]) / 2) * right[1];
      const half = Math.max(-chord / 2, Math.min(chord / 2, G.snapTo(pull, state.snap)));
      const bulge = poly.revolve ? G.bulgeBeside(a, b, half) : half;
      set(bulge);
      const arc = G.arcOf(a, b, bulge);
      setLabel(arc ? `R ${U.length(arc.radius)}` : 'Straight', () => ({ x: at.x, y: at.y - 34 }));
    },
    end() {
      setLabel(null);
      updateChrome(); // a bend ends what Redo could put back
    },
    cancel() {
      setLabel(null);
      set(before);
    }
  };
}
