/* PanPhy3D app: the handles of what is selected, and the knobs that reshape a drawing. One of the
   app's parts, which run in the order js/app.js lists. */
import './app-document.js?v=20261221b';
import { AXIS_COLORS } from './handles.js?v=20261221b';
import * as G from './geom.js?v=20261221b';
import * as U from './units.js?v=20261221b';
import {
  $, AXES, HANDLE_COLOR, TURNS, V, body, centerOf, handles, isLine, isPart, onBoard, selectedSketches, sketchOf, state, view
} from './app-state.js?v=20261221b';
import { refresh, shownSketches } from './app-document.js?v=20261221b';
import { editProfile, partProfile, patched, shiftedSketch } from './app-values.js?v=20261221b';
import { cornerKnobs } from './app-sizes.js?v=20261221b';
import { planeRaw } from './app-draw.js?v=20261221b';
import { cursor, idleGesture } from './app-gestures.js?v=20261221b';
import { cutCorners, guideColor } from './app-panels.js?v=20261221b';
import { domeTopOf, liveValue, sideOf } from './app-inspector.js?v=20261221b';
import { movedCorners, movedPlane } from './app-live.js?v=20261221b';

// ---------- Handles ----------

// The drawing being pulled: still in the document, or held by the live extrusion.
export function activeSketch() {
  if (state.sel.type !== 'sketch') return null;
  if (state.live && state.live.kind === 'extrude') return state.live.sketch;
  return sketchOf(state.sel.id) || null;
}

function opHandle(base, dir) {
  const value = liveValue();
  // Only its upper half and head grab it: a press at its foot reaches what it stands on, so a
  // drawing can be dragged from its middle.
  return { id: 'op', kind: 'arrow', base, dir, origin: base.clone().addScaledVector(dir, value), color: HANDLE_COLOR, dot: true, grip: 0.5 };
}

// The arcs that turn a plane (normal n) about its middle: those an object turns by, but for one
// about the plane's own normal, which would turn it within itself and change nothing.
const planeArcs = (prefix, center, n) => TURNS.filter(([axis]) => Math.abs(AXES[axis].dot(V(n))) < 1 - 1e-9)
  .map(([axis, u, v]) => ({ id: `${prefix}${axis}`, kind: 'turn', origin: center, dir: AXES[axis], u: AXES[u], v: AXES[v], color: AXIS_COLORS[axis] }));

export function updateHandles() {
  const s = state.sel;
  const list = [];
  if (state.ready && state.cut) {
    // While a cut is set up only its plane has handles: a grip on the corner of its outline
    // nearest the viewer, to slide it along its normal, and the arcs an object turns by, to turn
    // it about its middle (cutTurnGesture).
    const plane = state.cut.plane;
    if (cutCorners.length) {
      const center = V(plane.o);
      list.push({ id: 'cut-plane', kind: 'slide', origins: cutCorners.map(V), dir: V(plane.n), color: guideColor() });
      list.push(...planeArcs('cut-r', center, plane.n));
    }
  } else if (state.ready && state.tool === 'select') {
    if (s.type === 'bodies') {
      const center = centerOf(s.ids);
      if (state.previewM) center.applyMatrix4(state.previewM);
      for (const axis of ['x', 'y', 'z']) list.push({ id: `m${axis}`, kind: 'arrow', origin: center, dir: AXES[axis], color: AXIS_COLORS[axis] });
      for (const [axis, u, v] of TURNS) list.push({ id: `r${axis}`, kind: 'turn', origin: center, dir: AXES[axis], u: AXES[u], v: AXES[v], color: AXIS_COLORS[axis] });
      list.push({ id: 'pivot', kind: 'pivot', origin: center });
      list.push(...cornerKnobs());
    } else if (s.type === 'face' && s.planar) {
      // A dome rises from its top, which a knob at the arrow's foot moves about the face. Until the
      // dome is settled the knob rides on its vertex.
      const top = s.dome && domeTopOf(s);
      list.push(opHandle(V(top || s.point), V(s.n)));
      if (top) list.push({ id: 'dome-top', kind: 'knob', origin: V(top).addScaledVector(V(s.n), liveValue()), color: HANDLE_COLOR, hollow: true });
    } else if (s.type === 'edges') {
      // A Part's edges have no arrow: they are not rounded.
      if (!isPart(body(s.bodyId))) list.push(opHandle(V(s.frame.mid), V(s.frame.dir)));
    } else if (s.type === 'corners') {
      // The corners slide across their plane by the ball at their middle, or by dragging one of
      // them (cornerSlideGesture), and are pushed or pulled off it by its arrow. One or two corners
      // have no plane of their own: the arcs an object turns by turn theirs (planeTurnGesture).
      const plane = shownPlane();
      if (plane) {
        const center = V(plane.o);
        list.push({ id: 'corner-n', kind: 'arrow', origin: center, dir: V(plane.n), color: HANDLE_COLOR, dot: true });
        if (s.pts.length <= 2) list.push(...planeArcs('cplane-r', center, plane.n));
        list.push({ id: 'corner-pivot', kind: 'pivot', origin: center });
      }
    } else if (s.type === 'sketch') {
      // A drawing beside the Revolve axis has no arrow: it is revolved, with the button beside it.
      // Nor has a line, which is swept, nor a shape drawn for a sweep's section.
      const sketch = knobDraft || activeSketch();
      // Text round a round face is pulled straight out from the surface at its middle.
      const [u, v] = sketch ? G.sketchCenter(sketch) : [0, 0];
      if (sketch?.wrap) list.push(opHandle(V(G.wrapPoint(sketch, u, v)), V(G.wrapNormal(sketch, u))));
      else if (sketch && !sketch.axis && !isLine(sketch) && !onBoard(sketch)) list.push(opHandle(V(G.fromPlane(sketch.plane, u, v)), V(sketch.plane.n)));
      list.push(...sketchKnobs(), ...turnHandle());
    } else if (s.type === 'sketches') list.push(...turnHandle());
  }
  handles.set(list);
}

// The selected corners where they are shown, and their plane: moved along with a move of them.
const moving = () => state.live?.kind === 'corners' && state.live.sel === state.sel;
export const shownCorners = () => (moving() ? movedCorners(state.live) : state.sel.pts);
// The names of the parts of a move of corners (cornerParts in app-live.js), with what each does:
// across a level plane X and Y, across a tilted one Across (level) and Up (the slope), and Pull
// off it.
export function cornerPartNames() {
  const { plane } = state.sel;
  const level = Boolean(plane) && Math.abs(plane.n[2]) > 1 - 1e-9;
  return [
    level ? ['X', 'How far the corners slide along X, across their plane'] : ['Across', 'How far the corners slide level across their plane'],
    level ? ['Y', 'How far the corners slide along Y, across their plane'] : ['Up', 'How far the corners slide up their plane'],
    ['Pull', 'How far the corners move off their plane: positive the way its arrow points']
  ];
}
export const shownPlane = () => (state.sel.type !== 'corners' ? null : moving() ? movedPlane(state.live) : state.sel.plane);

// ---------- Turning drawings ----------

// What a turn acts on: the selected drawings, or the shape in focus within a combined one (part).
// Drawings on one flat surface turn together about the middle of them all; others each about its
// own. Null where a turn would do nothing (a plain circle on its own) or a drawing is being pulled.
// together: the point they turn about, in the coordinates of the first.
export function turnTarget(ids = selectedSketches(), part = state.sel.type === 'sketch' ? state.sel.part : null) {
  const list = ids.map(sketchOf).filter(Boolean);
  // Text round a round face turns by its Angle alone.
  if (!list.length || liveValue() !== 0 || list.some((k) => k.wrap)) return null;
  const [first] = list;
  if (list.length === 1 && part != null && first.profile.kind === 'combo') {
    const one = first.profile.parts[part];
    return one && !plainCircle(one.profile) ? { list, part, shifts: [[0, 0]], about: G.turnCenter({ profile: one.profile }) } : null;
  }
  if (list.length === 1 && plainCircle(first.profile)) return null;
  const shifts = list.map((k) => (Boolean(k.axis) === Boolean(first.axis) ? G.planeShift(first.plane, k.plane) : null));
  if (shifts.includes(null)) return { list, part: null, shifts: null, about: null };
  const centers = list.map((k, i) => G.turnCenter(k).map((value, c) => value + shifts[i][c]));
  return { list, part: null, shifts, about: [0, 1].map((c) => centers.reduce((sum, p) => sum + p[c], 0) / centers.length) };
}
const plainCircle = (f) => f.kind === 'circle' && !f.ry;

// Those drawings turned counterclockwise by an angle in degrees. Beside the Revolve axis they are
// moved, together, clear of the axis and the bed.
export function turnedDrawings({ list, part, shifts, about }, degrees) {
  if (part != null) {
    const [sketch] = list;
    const f = sketch.profile.parts[part].profile;
    let next = G.turnedProfile(f, degrees, about);
    if (sketch.axis) next = G.movedProfile(next, G.clearOfAxis(G.outline2d(f), G.outline2d(next)));
    return [withProfile(sketch, part, next)];
  }
  const out = list.map((k, i) => G.turnedSketch(k, degrees, shifts ? about.map((value, c) => value - shifts[i][c]) : G.turnCenter(k)));
  if (!shifts || !list[0].axis) return out;
  const rim = (k) => { const own = G.outline2d(k.profile); return own.length ? own : G.rimOf(k); };
  const clear = G.clearOfAxis(list.flatMap(rim), out.flatMap(rim));
  return clear.some(Boolean) ? out.map((k) => shiftedSketch(k, clear)) : out;
}

// The curved arrow that turns them in their own plane: blue, as the one that turns an object flat on
// the bed is, so that it stands out from the orange of the drawing and its other handles.
function turnHandle() {
  const target = turnTarget();
  if (!target || !target.about) return [];
  const { plane } = target.list[0];
  return [{ id: 'd-turn', kind: 'turn', origin: V(G.fromPlane(plane, ...target.about)), dir: V(plane.n), u: V(plane.x), v: V(G.vec.cross(plane.n, plane.x)), color: AXIS_COLORS.z }];
}

// ---------- Knobs on a drawing ----------

// A selected drawing is reshaped by the knobs on its outline, and so is the shape in focus within
// a combined drawing. Once it is being pulled into a solid its shape is settled.
export let knobDraft = null; // the drawing as a knob being dragged would leave it, for where its knobs go
export const setKnobDraft = (value) => (knobDraft = value); // knobDraft is set from another part of the app

// What the knobs are on: the drawing, which of the drawings combined into it (or null), that
// one's profile, and the box around what is scaled as a whole.
function knobTarget() {
  const s = state.sel;
  if (s.type !== 'sketch' || liveValue() !== 0) return null;
  const sketch = knobDraft || sketchOf(s.id);
  // Text round a round face is sized by its Size alone.
  if (!sketch || sketch.wrap) return null;
  const part = sketch.profile.kind === 'combo' && s.part != null && sketch.profile.parts[s.part] ? s.part : null;
  const profile = partProfile(sketch, part);
  const rim = ['rect', 'circle', 'poly'].includes(profile.kind) ? [] : part == null ? G.rimOf(sketch) : G.outline2d(profile);
  return { sketch, part, profile, box: rim.length ? G.box2d(rim) : null };
}

function sketchKnobs() {
  const target = knobTarget();
  if (!target) return [];
  return G.profileKnobs(target.profile, target.box).map((knob) => ({ id: `k-${knob.id}`, kind: 'knob', origin: V(G.fromPlane(target.sketch.plane, ...knob.at)),
    color: HANDLE_COLOR, radius: knob.side ? 2.75 : 3.75, hollow: Boolean(knob.side), crowd: true }));
}

// A drawing with a new profile for itself, or for one of the drawings combined into it.
export function withProfile(sketch, part, profile) {
  if (part == null) return { ...sketch, profile };
  return { ...sketch, profile: { ...sketch.profile, parts: sketch.profile.parts.map((one, j) => (j === part ? { ...one, profile } : one)) } };
}

// Dragging a knob: a side or a corner of a rectangle moves, and the far side stays; a circle or
// an ellipse grows about its center; a corner of a polygon moves, and a side bends into an arc;
// any other drawing is scaled from its far corner. In Snap steps, and worked out again by the
// kernel, where that is needed, when the knob is let go. While Shift is held a rectangle is kept
// square and an ellipse is made a circle, as when one is drawn, and a corner of a polygon makes
// the polygon regular; pressing or letting go of Shift without moving redraws it. By
// touch, resting on the knob a moment before dragging does the same (see startGesture in
// app-gestures.js).
// What a knob makes of its drawing while Shift is held, or after a finger or a pen has rested on
// it before dragging: 'Square' for a rectangle's, 'Circle' for an ellipse's,
// 'Regular' for a corner of a polygon, null for any other.
export function knobEven(handle) {
  const target = handle.id.startsWith('k-') ? knobTarget() : null;
  if (!target) return null;
  const { kind, ry, pts } = target.profile;
  if (kind === 'poly') return handle.id.startsWith('k-p') && pts.length > 2 ? 'Regular' : null;
  return kind === 'rect' ? 'Square' : kind === 'circle' && ry ? 'Circle' : null;
}

// held: a finger or a pen rested on the knob before it dragged, which does what Shift does.
export function knobGesture(handle, held = false) {
  const target = knobTarget();
  if (!target) return idleGesture();
  const { sketch, part, profile: f, box } = target;
  const id = handle.id.slice(2);
  const scaled = id[0] === 'z';
  // What the kernel draws (a wall, text, a combined drawing, the part beside the Revolve axis)
  // cannot follow the knob, unless it is scaled whole: the new outline is drawn over it instead.
  const over = part != null || (Boolean(sketch.shown) && !scaled);
  let next = null; // the new profile, once the knob has changed it
  let at = null;
  let shift = false;
  let gesture = null;
  const onKey = (event) => {
    if (event.key !== 'Shift' || shift === event.shiftKey) return;
    shift = event.shiftKey;
    if (at) gesture.move(at);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  handles.setActive(handle.id);
  cursor('dragging');
  const stop = () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    knobDraft = null;
    handles.setActive(null);
    view.setDraft(null);
    setLabel(null);
    cursor('');
  };
  const size = (profile) => {
    if (id[0] === 'b') {
      const arc = G.arcOf(...sideOf(profile, Number(id.slice(1))), (profile.bulges || [])[Number(id.slice(1))]);
      return arc ? `R ${U.length(arc.radius)}` : 'Straight';
    }
    if (id[0] === 'p') {
      // The lengths of the two sides that meet at the corner: the one side, at an end of a line.
      const n = profile.pts.length;
      const i = Number(id.slice(1));
      const open = profile.kind === 'line' && !profile.closed;
      return `${[(i + n - 1) % n, i].filter((k) => !open || k < n - 1).map((k) => U.len(Math.hypot(profile.pts[(k + 1) % n][0] - profile.pts[k][0], profile.pts[(k + 1) % n][1] - profile.pts[k][1]))).join(', ')} ${U.unitName()}`;
    }
    return G.profileLabel(profile);
  };
  gesture = {
    type: 'drag',
    move(pos, event) {
      if (event) shift = event.shiftKey;
      const to = planeRaw(sketch.plane, pos);
      if (!to) return;
      at = pos;
      const change = G.knobChange(f, id, to, { step: state.snap, beside: Boolean(sketch.axis), box, even: shift || held });
      const where = () => ({ x: at.x, y: at.y - 40 });
      if (change && change.crossed) return setLabel('The outline would cross itself', where, true);
      next = !change ? null : change.scale ? G.scaledProfile(f, change.scale.k, change.scale.about) : patched(f, change.patch);
      let shown = withProfile(sketch, part, next || f);
      if (change && change.scale && part == null) {
        const { k, about } = change.scale;
        const grown = ([u, v]) => [about[0] + (u - about[0]) * k, about[1] + (v - about[1]) * k];
        if (sketch.shown) shown = { ...shown, shown: sketch.shown.map((area) => ({ outer: area.outer.map(grown), holes: area.holes.map((hole) => hole.map(grown)) })) };
        setLabel(`${U.len((box[2] - box[0]) * k, 1)} × ${U.length((box[3] - box[1]) * k, 1)}`, where);
      } else setLabel(size(next || f), where);
      knobDraft = shown;
      if (over) view.setDraft(next ? { plane: sketch.plane, profile: next } : null);
      else view.setSketches(shownSketches().map((k) => (k.id === sketch.id ? shown : k)), [sketch.id]);
      updateHandles();
    },
    end() {
      stop();
      if (!next) return refresh();
      // A polygon is kept counterclockwise, as it is when it is drawn.
      const turned = next.kind === 'poly' && G.polygonArea(G.outline2d(next)) < 0 ? G.reversedLoop(next) : null;
      // next is the whole profile: bulges it no longer has must be taken out, not kept, and so
      // must the second radius and the angle of an ellipse that was made a circle.
      editProfile(sketch.id, part, () => (turned ? { ...next, pts: turned.pts, bulges: next.bulges ? turned.bulges : undefined } : { ...next, bulges: next.bulges, ry: next.ry, angle: next.angle }));
    },
    cancel() {
      stop();
      refresh();
    }
  };
  return gesture;
}

// The number shown beside what is being dragged.
export const label = { text: null, where: null, error: false };
export function setLabel(text, where, error = false) {
  label.text = text;
  label.where = where || null;
  label.error = error;
  view.invalidate();
}
view.onBeforeRender(() => {
  const el = $('value-label');
  let spot = null;
  if (label.text) {
    if (label.where) spot = label.where();
    else {
      const item = handles.items().find((it) => it.id === 'op') || handles.items()[0];
      if (item) spot = handles.tip(item);
    }
  }
  el.hidden = !spot;
  if (!spot) return;
  el.textContent = label.text;
  el.classList.toggle('is-error', label.error);
  el.style.transform = `translate(calc(${spot.x}px - 50%), calc(${spot.y}px - 50%))`;
});
