/* PanPhy3D app: the Measurement tool. One of the app's parts, which run in the order js/app.js
   lists. */
import './app-gestures.js?v=20261212s';
import * as THREE from 'three';
import * as G from './geom.js?v=20261212s';
import * as O from './objects.js?v=20261212s';
import * as U from './units.js?v=20261212s';
import { $, NONE, V, body, h, kernel, meshOf, payloads, state, view } from './app-state.js?v=20261212s';
import { keyMovedTo, keyMoves, pieces } from './app-kernel.js?v=20261212s';
import { refresh } from './app-document.js?v=20261212s';
import { floatAt } from './app-sizes.js?v=20261212s';
import { endLive } from './app-live.js?v=20261212s';
import { setTool } from './app-tools.js?v=20261212s';
import { updateChrome } from './app-chrome.js?v=20261212s';

// ---------- Ruler ----------

// Measurements stay on the model until they are deleted: state.rulers holds them, as
// { id, a, b }, and state.rulerSel the one selected. state.ruler is the measurement being made.
let rulerCount = 0;
export const savedRuler = (id) => state.rulers.find((r) => r.id === id) || null;
const apart = (p, q) => G.vec.len(G.vec.sub(p.p, q.p)) >= 1e-6;

// Each end on an object stays on it: end.spots holds where the end is on each shape the object
// has been, by key. A moved shape takes the place of the end on the shape it was moved from; a
// reshaped one keeps the end where it was while that is still on its surface. An end with no
// place on the object as it is now is out of date and shown faintly where it last was; a ruler
// on an object that is gone is not shown, and comes back with it on Undo.
function onSurface(mesh, p) {
  const { positions: at, indices } = mesh;
  const point = V(p);
  const tri = new THREE.Triangle();
  const near = new THREE.Vector3();
  const reach = 1e-3 + 1e-6 * Math.max(...mesh.bbox.map(Math.abs));
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
    let outside = false;
    for (let k = 0; k < 3 && !outside; k++) outside = Math.min(at[a + k], at[b + k], at[c + k]) - reach > p[k] || Math.max(at[a + k], at[b + k], at[c + k]) + reach < p[k];
    if (outside) continue;
    tri.a.fromArray(at, a);
    tri.b.fromArray(at, b);
    tri.c.fromArray(at, c);
    if (tri.closestPointToPoint(point, near).distanceTo(point) <= reach) return true;
  }
  return false;
}

function spotOn(end, key) {
  if (end.spots.has(key)) return end.spots.get(key);
  if (end.misses.has(key)) return null;
  // Through the moves between shapes, either way (Undo goes back to the shape moved from), to a
  // shape the end has a place on: m takes a point there to this shape.
  const seen = new Set([key]);
  const queue = [{ k: key, m: new THREE.Matrix4() }];
  for (let i = 0; i < queue.length; i++) {
    const { k, m } = queue[i];
    const was = end.spots.get(k);
    if (was) {
      const spot = { p: V(was.p).applyMatrix4(m).toArray(), n: was.n && V(was.n).transformDirection(m).toArray() };
      end.spots.set(key, spot);
      return spot;
    }
    const back = keyMoves.get(k);
    const ways = [...(back ? [{ k: back.from, m: m.clone().multiply(back.matrix) }] : []),
      ...(keyMovedTo.get(k) || []).map(({ to, matrix }) => ({ k: to, m: m.clone().multiply(matrix.clone().invert()) }))];
    for (const way of ways) {
      if (seen.has(way.k)) continue;
      seen.add(way.k);
      queue.push(way);
    }
  }
  const mesh = payloads.get(key);
  if (mesh && (end.free || onSurface(mesh, end.p))) {
    const spot = { p: end.p, n: end.n };
    end.spots.set(key, spot);
    return spot;
  }
  end.misses.add(key);
  return null;
}

// The object an end was put on, then those cut from it, and from them in turn.
function piecesOf(id) {
  const ids = [id];
  for (let i = 0; i < ids.length; i++) ids.push(...(pieces.get(ids[i]) || []));
  return ids.map(body).filter(Boolean);
}

// Puts each end of the measurements made where it is on its object now: end.on is the object
// it is on, which is one cut from the object it was put on when it lies on that piece.
// The one being made, with its first end alone, is let go when that has no place any more, or when
// the round whose size it shows is another.
function placeRulerEnds() {
  const making = state.ruler;
  const was = making && making.a.p;
  placeEnds([...state.rulers, ...(making ? [making] : [])]);
  if (!making || !(making.gone || making.stale || (making.size && G.vec.len(G.vec.sub(making.a.p, was)) > 1e-6))) return;
  state.ruler = null;
  rulerShown = null;
}

function placeEnds(list) {
  for (const r of list) {
    r.gone = false;
    for (const end of [r.a, r.b].filter(Boolean)) {
      if (end.bodyId == null) continue;
      const list = piecesOf(end.bodyId);
      if (!list.length) {
        r.gone = true;
        continue;
      }
      if (!end.spots) {
        end.spots = new Map([[list[0].key, { p: end.p, n: end.n }]]);
        end.misses = new Set();
      }
      const was = end.on;
      let spot = null;
      for (const b of list) {
        spot = spotOn(end, b.key);
        end.on = b.id;
        if (spot) break;
      }
      // An end on a hidden object is hidden with it.
      if (body(end.on)?.hidden) r.gone = true;
      // An end on a piece that has been deleted goes with it.
      if (!spot && was != null && !body(was)) {
        end.on = was;
        r.gone = true;
        continue;
      }
      end.stale = !spot;
      if (!spot) {
        end.on = list[0].id;
        continue;
      }
      end.p = spot.p;
      if (spot.n) end.n = spot.n;
    }
    r.stale = Boolean(r.a.stale || r.b?.stale);
  }
}

// Where an end is shown: where it is, or where a drag has its object go.
function shownAt(end) {
  if (!state.previewM || end.on == null || !state.previewIds.includes(end.on)) return end.p;
  return V(end.p).applyMatrix4(state.previewM).toArray();
}
const shownRulers = () => state.rulers.filter((r) => !r.gone);

// Where a ruler's end lands under (x, y): a corner, the middle of a straight edge or the center of
// a round one nearby; else the nearest point of an edge nearby; else the point of the face, or of
// the bed, under the pointer. { p: [x, y, z], kind, bodyId?, edge?, face? }, or null.
function rulerPoint(x, y, touch) {
  const reach = touch ? 24 : 12;
  const eye = view.camera.position;
  const hit = view.pick(x, y);
  const seen = (p) => !view.isHidden(p) && view.inSight(p);
  // The object under the pointer comes first, so a point beside a narrow gap stays on the side tapped.
  const under = hit ? state.doc.bodies.filter((b) => b.id === hit.id) : [];
  const near = (list) => {
    let best = null;
    const found = [];
    const p = new THREE.Vector3();
    for (const b of list) {
      for (const snap of G.snapPoints(meshOf(b))) {
        const at = view.toScreen(p.fromArray(snap.p));
        const d = Math.hypot(at.x - x, at.y - y);
        if (!at.behind && d <= reach) found.push({ d, point: { p: snap.p, kind: snap.kind, bodyId: b.id } });
      }
    }
    // The nearest in sight. Whether one is takes a look through the whole model, so the nearest is
    // tried first, and no more than it takes.
    const snapped = found.sort((one, two) => one.d - two.d).find((one) => seen(V(one.point.p)));
    if (snapped) return snapped.point;
    for (const b of list) {
      const edge = view.pickEdge(x, y, b.id, reach * 0.75);
      if (edge && (!best || edge.d < best.d)) best = { d: edge.d, point: { p: edge.point.toArray(), kind: 'edge', bodyId: b.id, edge: edge.edge } };
    }
    return best && best.point;
  };
  const found = (under.length && near(under)) || (hit ? null : near(O.shownBodies(state.doc)));
  if (found) return found;
  if (hit) return { p: hit.point.toArray(), kind: 'face', bodyId: hit.id, face: hit.face, planar: hit.planar, n: hit.normal.toArray() };
  const bed = view.planePoint(x, y, V([0, 0, 0]), V([0, 0, 1]));
  const { w, d } = state.doc.bed;
  if (bed && eye.z > 0 && Math.abs(bed.x) <= w / 2 && Math.abs(bed.y) <= d / 2) return { p: bed.toArray(), kind: 'bed', n: [0, 0, 1] };
  return null;
}

// A measurement from a flat face reads straight across: an end on a face parallel to it, or close
// on the screen to straight out from it, is put straight out from it, so a gap or a thickness
// tapped a little off square still reads true. Either end can be the flat one. Corners, middles
// and centers stay where they snapped.
const flatEnd = (point) => Boolean(point && point.n && (point.kind === 'bed' || (point.kind === 'face' && point.planar)));
function across(fixed, point, touch) {
  if (!fixed || !point || !['face', 'edge', 'bed'].includes(point.kind)) return point;
  const reach = touch ? 24 : 12;
  const { sub, add, mul, dot } = G.vec;
  const close = (p) => {
    const at = view.toScreen(V(p));
    const was = view.toScreen(V(point.p));
    return !at.behind && Math.hypot(at.x - was.x, at.y - was.y) <= reach;
  };
  if (flatEnd(fixed)) {
    const n = fixed.n;
    const p = add(fixed.p, mul(n, dot(sub(point.p, fixed.p), n)));
    if ((flatEnd(point) && Math.abs(dot(n, point.n)) > 0.9998) || close(p)) return { ...point, p };
  }
  if (flatEnd(point)) {
    const n = point.n;
    const p = sub(fixed.p, mul(n, dot(sub(fixed.p, point.p), n)));
    if (close(p)) return { ...point, p };
  }
  return point;
}

// The end of the selected measurement under (x, y), to be dragged: 'a', 'b' or null.
export function rulerEndAt(pos, touch) {
  const r = savedRuler(state.rulerSel);
  if (!r || r.gone) return null;
  const reach = touch ? 24 : 12;
  let best = null;
  for (const end of ['a', 'b']) {
    const at = view.toScreen(V(r[end].p));
    const d = Math.hypot(at.x - pos.x, at.y - pos.y);
    if (!at.behind && d <= reach && (!best || d < best.d)) best = { d, end };
  }
  return best && best.end;
}

// The measurement whose label or line is under (x, y), or null. With the Ruler, a press near the
// ends of a line starts a new measurement there instead, so measurements can share a corner.
export function rulerAt(pos, touch) {
  const reach = touch ? 14 : 7;
  const ends = state.tool === 'ruler' ? (touch ? 24 : 12) : 0;
  for (const r of [...shownRulers()].reverse()) {
    for (const box of [rulerLabels.get(r.id), angleLabels.get(r.id)]) {
      if (box && !box.hidden && box.place && pos.x >= box.place.x && pos.x <= box.place.x + box.place.w && pos.y >= box.place.y && pos.y <= box.place.y + box.place.h) return r;
    }
  }
  for (const r of [...shownRulers()].reverse()) {
    const p = view.toScreen(V(r.a.p));
    const q = view.toScreen(V(r.b.p));
    if (p.behind || q.behind) continue;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) continue;
    const t = ((pos.x - p.x) * dx + (pos.y - p.y) * dy) / (length * length);
    const along = t * length;
    if (t < 0 || t > 1 || along < ends || length - along < ends) continue;
    if (Math.abs((pos.x - p.x) * dy - (pos.y - p.y) * dx) / length <= reach) return r;
  }
  return null;
}

export function selectRuler(id) {
  endLive();
  state.sel = NONE;
  state.rulerSel = id;
  refresh();
}

export function deleteRuler() {
  state.rulers = state.rulers.filter((r) => r.id !== state.rulerSel);
  state.rulerSel = null;
  refresh();
}

// Measurements are of the model they were made on: New model and opening a file clear them.
export function clearRulers() {
  state.rulers = [];
  state.rulerSel = null;
  clearRuler();
}

// A size kept: drawn across the round through its center, from the point tapped, or out from the
// center to it for a radius. The far end of a diameter lies on the round too, so a change of size
// takes it off the surface and the measurement fades; a radius's center is off the surface, so it
// stays where it was (free) and only the point tapped tells.
function keepSize(r) {
  const { kind, value, center } = r.size;
  const across = kind !== 'radius';
  const far = across ? G.vec.sub(G.vec.mul(center, 2), r.a.p) : center;
  const b = { p: far, kind: 'size', bodyId: r.a.bodyId, ...(across ? {} : { free: true }) };
  state.rulers.push({ id: ++rulerCount, a: r.a, b, size: { kind, value } });
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// A finished measurement joins those that stay.
function keepRuler(r) {
  state.rulers.push({ id: ++rulerCount, a: r.a, b: r.b, ...(r.from ? { angle: r.from } : {}) });
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// The end of a measurement made under (x, y), to start a new one exactly there: { id, point }, or
// null. The new one then shows the angle between the two (see angleOf).
function endUnder(pos, touch) {
  const reach = touch ? 24 : 12;
  let best = null;
  for (const one of shownRulers()) {
    if (one.size) continue;
    for (const end of [one.a, one.b]) {
      const at = view.toScreen(V(shownAt(end)));
      const d = Math.hypot(at.x - pos.x, at.y - pos.y);
      if (at.behind || d > reach || (best && d >= best.d)) continue;
      // A new line starts on the piece the end lies on now, which may have been cut from its object.
      const { spots, misses, on, stale, ...point } = end;
      best = { d, id: one.id, point: { ...point, bodyId: on ?? point.bodyId, p: [...end.p] } };
    }
  }
  return best;
}

// A tap starts a measurement, or ends the one started. A round edge or a curved face tapped
// first shows its size until the second point is tapped.
export function rulerTap(pos, touch) {
  const r = state.ruler;
  const from = !r && endUnder(pos, touch);
  if (from) {
    state.ruler = { a: from.point, b: null, size: null, from: from.id };
    rulerShown = null;
    showRuler();
    updateChrome();
    return;
  }
  // A second tap on a round edge or curved face whose size is showing keeps the size.
  if (r && r.size && r.size.center) {
    const at = view.toScreen(V(r.a.p));
    if (!at.behind && Math.hypot(at.x - pos.x, at.y - pos.y) <= (touch ? 24 : 12)) {
      keepSize(r);
      updateChrome();
      return;
    }
  }
  const point = across(r && r.a, rulerPoint(pos.x, pos.y, touch), touch);
  // A tap off the model with no measurement started puts the Ruler away; the bed can still be
  // the second point of one.
  if (!r && (!point || point.kind === 'bed')) {
    setTool('select');
    return;
  }
  if (!point) return;
  if (r) {
    if (!apart(point, r.a)) return;
    r.b = point;
    keepRuler(r);
  } else {
    state.ruler = { a: point, b: null, size: null };
    rulerSize(state.ruler);
    rulerShown = null;
    showRuler();
  }
  updateChrome();
}

// Finding the point under a drag can take longer than a pointer waits before it moves again, so it
// is done once a frame, for where the pointer is by then. now() does what is still to be done.
function eachFrame(work) {
  let frame = 0;
  let last = null;
  const now = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (last) work(last);
    last = null;
  };
  return {
    move(pos) {
      last = pos;
      frame ||= requestAnimationFrame(now);
    },
    now,
    stop() {
      last = null;
      now();
    }
  };
}

// A drag measures from where it starts to where it is let go; it starts only on the model, so a
// drag from the bed or from empty space still looks around.
export function rulerDragGesture(pending) {
  const from = endUnder(pending.start, pending.touch);
  const a = from ? from.point : rulerPoint(pending.start.x, pending.start.y, pending.touch);
  if (!a || (a.kind === 'bed' && !from)) return null;
  const r = { a, b: null, size: null, ...(from ? { from: from.id } : {}) };
  state.ruler = r;
  const drag = eachFrame((pos) => {
    if (state.ruler !== r) return;
    rulerShown = across(a, rulerPoint(pos.x, pos.y, pending.touch), pending.touch);
    showRuler();
  });
  return {
    type: 'ruler',
    move: drag.move,
    end() {
      drag.now();
      const end = rulerShown;
      rulerShown = null;
      if (state.ruler !== r) return;
      if (end && apart(end, a)) {
        r.b = end;
        keepRuler(r);
      } else clearRuler();
      updateChrome();
    },
    cancel() {
      drag.stop();
      if (state.ruler === r) clearRuler();
      updateChrome();
    }
  };
}

// Dragging an end of the selected measurement moves it, snapping as a new end does.
export function rulerEndGesture(pending) {
  const r = savedRuler(state.rulerSel);
  const end = pending.rulerEnd;
  const other = end === 'a' ? 'b' : 'a';
  const was = r[end];
  const size = r.size;
  const drag = eachFrame((pos) => {
    const point = across(r[other], rulerPoint(pos.x, pos.y, pending.touch), pending.touch);
    if (point && apart(point, r[other])) {
      r[end] = point;
      delete r.size; // a size whose end is moved is a length
    }
    showRuler();
  });
  return {
    type: 'ruler',
    move: drag.move,
    end() {
      drag.now();
      updateChrome();
    },
    cancel() {
      drag.stop();
      r[end] = was;
      if (size) r.size = size;
      showRuler();
    }
  };
}

// The size of the round edge or curved face a measurement starts on.
function rulerSize(r) {
  const point = r.a;
  const b = point.bodyId != null && body(point.bodyId);
  if (!b) return;
  if (point.kind === 'edge') {
    const round = G.roundEdge(meshOf(b), point.edge);
    if (round) r.size = round.whole ? { kind: 'diameter', name: 'Diameter', value: round.radius * 2, center: round.center } : { kind: 'radius', name: 'Radius', value: round.radius, center: round.center };
    if (r.size) updateChrome();
    return;
  }
  if (point.kind !== 'face' || point.planar) return;
  kernel.call('faceSize', { key: b.key, face: point.face, p: point.p }).then((size) => {
    if (!size || state.ruler !== r || r.b) return;
    r.size = { kind: size.kind, name: { diameter: 'Diameter', tube: 'Tube diameter', radius: 'Radius' }[size.kind], value: size.value, center: size.center };
    showRuler();
    updateChrome();
  }).catch(() => { /* no size is shown */ });
}

export let rulerShown = null; // the point the pointer is over, with a measurement waiting for its second point

export function rulerHover(pos) {
  rulerShown = pos ? across(state.ruler && state.ruler.a, rulerPoint(pos.x, pos.y, false), false) : null;
  showRuler();
}

// The measurement being made is let go; those made stay.
export function clearRuler() {
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// The line being made, from the first point to the second or, with a mouse, to where the pointer is.
function rulerEnds() {
  const r = state.ruler;
  if (!r) return null;
  const end = r.b || rulerShown;
  return end && apart(end, r.a) ? [r.a.p, end.p] : null;
}

// The angle a measurement started on an end of another makes with it, at that end: { vertex,
// segments (its arc), mid (the arc's middle), deg }, or null while the two no longer meet there
// (an end was moved, or the objects under them were). to: where the new line ends.
function angleOf(fromId, start, to) {
  const o = savedRuler(fromId);
  if (!o || o.gone || !to) return null;
  const { sub, add, mul, dot, len } = G.vec;
  const vertex = start;
  const [oa, ob] = [shownAt(o.a), shownAt(o.b)];
  const slack = 1e-3 * (1 + len(sub(oa, ob)));
  const other = len(sub(oa, vertex)) < slack ? ob : len(sub(ob, vertex)) < slack ? oa : null;
  if (!other) return null;
  const [d1, d2] = [sub(other, vertex), sub(to, vertex)];
  const [l1, l2] = [len(d1), len(d2)];
  if (l1 < 1e-6 || l2 < 1e-6) return null;
  const [u, w] = [mul(d1, 1 / l1), mul(d2, 1 / l2)];
  const theta = Math.acos(Math.max(-1, Math.min(1, dot(u, w))));
  const radius = 0.3 * Math.min(l1, l2);
  const at = (t) => {
    if (theta < 1e-3) return add(vertex, mul(u, radius));
    const k1 = Math.sin((1 - t) * theta) / Math.sin(theta);
    const k2 = Math.sin(t * theta) / Math.sin(theta);
    return add(vertex, mul(add(mul(u, k1), mul(w, k2)), radius));
  };
  // A straight angle has no plane of its own to draw its arc in; its value still shows.
  const steps = theta > Math.PI - 1e-3 ? 0 : 24;
  const segments = [];
  for (let i = 0; i < steps; i++) segments.push(...at(i / steps), ...at((i + 1) / steps));
  return { vertex, segments, mid: at(0.5), deg: (theta * 180) / Math.PI };
}

const angleLabel = (angle) => [h('span', { class: 'dim-value' }, `${G.fmt(angle.deg, 1)}°`)];

// A size kept: Ø for a diameter, R for a radius.
const sizeLabel = (size) => [h('span', { class: 'dim-name' }, { diameter: 'Ø', tube: 'Tube Ø', radius: 'R' }[size.kind]), ' ', h('span', { class: 'dim-value' }, U.len(size.value)), ' ', h('span', { class: 'dim-unit' }, U.unitName())];
const lengthLabel = (ends) => [h('span', { class: 'dim-value' }, U.len(G.vec.len(G.vec.sub(ends[1], ends[0])))), ' ', h('span', { class: 'dim-unit' }, U.unitName())];

// Each measurement made has its own two ends and label, kept by its id.
const rulerLabels = new Map();
const angleLabels = new Map(); // the angle each measurement started on another's end makes with it
let liveAngle = null; // the angle of the line being drawn, while it starts on another's end
const rulerEndEls = new Map();

export function showRuler() {
  placeRulerEnds();
  const list = shownRulers().map((r) => ({ ends: [shownAt(r.a), shownAt(r.b)], selected: r.id === state.rulerSel, kind: r.size ? 'size' : 'length' }));
  for (const one of shownRulers()) {
    one.shownAngle = one.angle != null ? angleOf(one.angle, shownAt(one.a), shownAt(one.b)) : null;
    if (one.shownAngle && one.shownAngle.segments.length) list.push({ segments: one.shownAngle.segments, selected: one.id === state.rulerSel, kind: 'angle' });
  }
  const r = state.ruler;
  const ends = rulerEnds();
  if (ends) list.push({ ends, selected: false });
  // The angle the line being drawn makes with the one it starts on.
  liveAngle = r && r.from != null && ends ? angleOf(r.from, ends[0], ends[1]) : null;
  if (liveAngle && liveAngle.segments.length) list.push({ segments: liveAngle.segments, selected: false, kind: 'angle' });
  const live = $('ruler-angle');
  live.replaceChildren(...(liveAngle ? angleLabel(liveAngle) : []));
  view.setRulers(list);
  const label = $('ruler-label');
  label.classList.toggle('is-size', Boolean(r && r.size));
  if (ends && !r.size) label.replaceChildren(...lengthLabel(ends));
  else if (r && r.size) label.replaceChildren(h('span', { class: 'dim-name' }, r.size.name), ' ', h('span', { class: 'dim-value' }, U.len(r.size.value)), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
  else label.replaceChildren();
  // The labels and ends of the measurements made.
  const root = $('ruler-saved');
  const ids = new Set(state.rulers.map((one) => one.id));
  for (const [id, el] of angleLabels) {
    const one = ids.has(id) && savedRuler(id);
    if (one && one.shownAngle) continue;
    el.remove();
    angleLabels.delete(id);
  }
  for (const one of state.rulers) {
    if (!one.shownAngle) continue;
    if (!angleLabels.has(one.id)) {
      const el = h('div', { class: 'dim ruler-label is-angle' });
      root.append(el);
      angleLabels.set(one.id, el);
    }
    const el = angleLabels.get(one.id);
    el.replaceChildren(...angleLabel(one.shownAngle));
    el.classList.toggle('is-selected', one.id === state.rulerSel);
    el.classList.toggle('is-stale', Boolean(one.stale));
  }
  for (const [id, el] of rulerLabels) {
    if (ids.has(id)) continue;
    el.remove();
    for (const end of rulerEndEls.get(id)) end.remove();
    rulerLabels.delete(id);
    rulerEndEls.delete(id);
  }
  for (const one of state.rulers) {
    if (!rulerLabels.has(one.id)) {
      const ends2 = [h('span', { class: 'ruler-end' }), h('span', { class: 'ruler-end' })];
      const el = h('div', { class: 'dim ruler-label' });
      root.append(...ends2, el);
      rulerLabels.set(one.id, el);
      rulerEndEls.set(one.id, ends2);
    }
    const selected = one.id === state.rulerSel;
    const label = rulerLabels.get(one.id);
    label.replaceChildren(...(one.size ? sizeLabel(one.size) : lengthLabel([shownAt(one.a), shownAt(one.b)])));
    label.classList.toggle('is-selected', selected);
    label.classList.toggle('is-size', Boolean(one.size));
    label.classList.toggle('is-stale', one.stale);
    if (one.stale) label.title = 'The object has changed here: drag the faint end to measure again';
    else label.removeAttribute('title');
    rulerEndEls.get(one.id).forEach((el, i) => {
      el.classList.toggle('is-selected', selected);
      el.classList.toggle('is-size', Boolean(one.size));
      el.classList.toggle('is-stale', Boolean([one.a, one.b][i].stale));
    });
  }
  view.invalidate();
}

// Whether the model hides an end takes a look through all of it, so it is asked once the view has
// come to rest, and once for each place: with a few measurements on threaded rods, turning the
// view took 50 ms a frame.
const REST = 100; // milliseconds
let poseSeen = '';
let resting = true;
let restTimer = 0;
const sights = new WeakMap(); // an end's dot -> { name: what its answer was for, hidden }
function watchView() {
  const pose = view.camera.matrixWorld.elements.join();
  if (pose === poseSeen) return;
  resting = poseSeen === '';
  poseSeen = pose;
  clearTimeout(restTimer);
  restTimer = setTimeout(() => {
    resting = true;
    view.invalidate();
  }, REST);
}
function hiddenEnd(el, p) {
  if (state.previewM) return false;
  const was = sights.get(el);
  if (!resting && was) return was.hidden;
  const name = `${poseSeen} ${view.size.w} ${view.size.h} ${p.toArray()} ${O.shownBodies(state.doc).map((b) => b.key)}`;
  if (was?.name === name) return was.hidden;
  const hidden = !view.inSight(p);
  sights.set(el, { name, hidden });
  return hidden;
}

// Puts a dot on the screen where a point is: its place, or null where it is hidden.
function putRulerEnd(el, point) {
  el.hidden = !point;
  if (!point) return null;
  const p = V(shownAt(point));
  const at = view.toScreen(p);
  el.hidden = at.behind;
  el.dataset.kind = point.kind;
  el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`;
  // An end the model hides is drawn faintly, as the hidden part of its line is.
  el.classList.toggle('is-hidden', !at.behind && hiddenEnd(el, p));
  return at;
}

// A length goes on its line, at the middle or slid along it to keep clear of the lengths already
// placed (taken: their boxes). On a line too short to show past it, or with no room along it, it
// goes beside the line, on either side, then further out; it stays by the middle only when there
// is no room anywhere.
function placeLengthLabel(label, ends, taken) {
  const w = label.offsetWidth;
  const height = label.offsetHeight;
  const p = view.toScreen(V(ends[0]));
  const q = view.toScreen(V(ends[1]));
  const length = Math.hypot(q.x - p.x, q.y - p.y);
  let [nx, ny] = length < 2 ? [0, -1] : [(p.y - q.y) / length, (q.x - p.x) / length];
  if (ny > 0) [nx, ny] = [-nx, -ny];
  const reach = 8 + (Math.abs(nx) * w + Math.abs(ny) * height) / 2;
  const at = (t, side, out) => {
    const x = p.x + (q.x - p.x) * t + nx * side * (reach + out) - w / 2;
    const y = p.y + (q.y - p.y) * t + ny * side * (reach + out) - height / 2;
    return [Math.max(8, Math.min(view.size.w - w - 8, x)), Math.max(8, Math.min(view.size.h - height - 8, y))];
  };
  const gap = 4;
  const clear = ([x, y]) => !taken.some((b) => x < b.x + b.w + gap && b.x < x + w + gap && y < b.y + b.h + gap && b.y < y + height + gap);
  // On the line, at its middle or slid along it, where at least 12 pixels of the line show on
  // each side of it. half: how far along the line its box reaches from its center.
  const ux = Math.abs(q.x - p.x) / Math.max(length, 1);
  const uy = Math.abs(q.y - p.y) / Math.max(length, 1);
  const half = Math.min(ux > 1e-6 ? w / 2 / ux : Infinity, uy > 1e-6 ? height / 2 / uy : Infinity);
  const onLine = (t) => {
    if (Math.min(t, 1 - t) * length - half < 12) return null;
    const x = p.x + (q.x - p.x) * t - w / 2;
    const y = p.y + (q.y - p.y) * t - height / 2;
    return x >= 8 && y >= 8 && x + w <= view.size.w - 8 && y + height <= view.size.h - 8 ? [x, y] : null;
  };
  let spot = [0.5, 0.35, 0.65, 0.25, 0.75].map(onLine).find((one) => one && clear(one));
  if (!spot) spot = at(0.5, 1, 0);
  if (!clear(spot)) {
    search: for (const out of [0, height + gap, 2 * (height + gap)]) {
      for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        for (const side of [1, -1]) {
          const there = at(t, side, out);
          if (clear(there)) {
            spot = there;
            break search;
          }
        }
      }
    }
  }
  placeLabel(label, spot[0], spot[1]);
  taken.push(label.place);
}

// floatAt, keeping where the label went so a tap on it can be found.
function placeLabel(label, x, y) {
  floatAt(label, x, y);
  label.place = { x: Math.max(8, Math.min(view.size.w - label.offsetWidth - 8, x)), y: Math.max(8, Math.min(view.size.h - label.offsetHeight - 8, y)), w: label.offsetWidth, h: label.offsetHeight };
}

// The measurements made, and with the Ruler the one being made, the point the pointer would snap
// to, and each length beside the middle of its line.
export function placeRuler() {
  const root = $('ruler');
  root.hidden = state.tool !== 'ruler' && !state.rulers.length;
  if (root.hidden) return;
  watchView();
  // The selected length is placed first, so it stays beside the middle of its line.
  const taken = [];
  const order = [...state.rulers].sort((x, y) => (y.id === state.rulerSel) - (x.id === state.rulerSel));
  for (const one of order) {
    const label = rulerLabels.get(one.id);
    if (!label) continue;
    const [first, second] = rulerEndEls.get(one.id);
    const a = putRulerEnd(first, !one.gone && one.a);
    const b = putRulerEnd(second, !one.gone && one.b);
    label.hidden = !a || !b || a.behind || b.behind;
    if (!label.hidden) placeLengthLabel(label, [shownAt(one.a), shownAt(one.b)], taken);
  }
  for (const one of order) {
    const el = angleLabels.get(one.id);
    if (!el) continue;
    el.hidden = one.gone || !one.shownAngle || rulerLabels.get(one.id).hidden;
    if (!el.hidden) placeAngleLabel(el, one.shownAngle, taken);
  }
  const using = state.tool === 'ruler';
  const r = using ? state.ruler : null;
  const [first, snap] = root.querySelectorAll(':scope > .ruler-end');
  const a = putRulerEnd(first, r && r.a);
  putRulerEnd(snap, using ? rulerShown : null);
  const label = $('ruler-label');
  label.hidden = !label.childNodes.length || !a || a.behind;
  const live = $('ruler-angle');
  live.hidden = label.hidden || !using || !liveAngle;
  if (label.hidden) return;
  const ends = rulerEnds();
  if (!ends || r.size) placeLabel(label, a.x + 14, a.y - label.offsetHeight - 10);
  else placeLengthLabel(label, ends, taken);
  if (!live.hidden) placeAngleLabel(live, liveAngle, taken);
}

// An angle goes just outside the middle of its arc, keeping clear of the labels already placed.
function placeAngleLabel(el, angle, taken) {
  const w = el.offsetWidth;
  const height = el.offsetHeight;
  const v = view.toScreen(V(angle.vertex));
  const m = view.toScreen(V(angle.mid));
  let [dx, dy] = [m.x - v.x, m.y - v.y];
  const d = Math.hypot(dx, dy);
  [dx, dy] = d < 1 ? [0, -1] : [dx / d, dy / d];
  const gap = 4;
  const clear = ([x, y]) => !taken.some((b) => x < b.x + b.w + gap && b.x < x + w + gap && y < b.y + b.h + gap && b.y < y + height + gap);
  const reach = 6 + (Math.abs(dx) * w + Math.abs(dy) * height) / 2;
  const at = (out) => [Math.max(8, Math.min(view.size.w - w - 8, m.x + dx * (reach + out) - w / 2)), Math.max(8, Math.min(view.size.h - height - 8, m.y + dy * (reach + out) - height / 2))];
  const spot = [0, height, 2 * height, 3 * height].map(at).find(clear) || at(0);
  placeLabel(el, spot[0], spot[1]);
  taken.push(el.place);
}
