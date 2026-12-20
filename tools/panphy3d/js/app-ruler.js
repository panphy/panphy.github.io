/* PanPhy3D app: the Measurement and Angle tools, and Point to point and Center on axis, which
   find points as they do. One of the app's parts, which run in the order js/app.js lists. */
import './app-gestures.js?v=20261220b';
import * as THREE from 'three';
import * as G from './geom.js?v=20261220b';
import * as O from './objects.js?v=20261220b';
import * as U from './units.js?v=20261220b';
import { $, MEASURE_TOOLS, NONE, V, body, h, kernel, meshOf, payloads, selectedIds, state, toast, translation, view } from './app-state.js?v=20261220b';
import { keyMovedTo, keyMoves, pieces } from './app-kernel.js?v=20261220b';
import { refresh } from './app-document.js?v=20261220b';
import { floatAt } from './app-sizes.js?v=20261220b';
import { endLive } from './app-live.js?v=20261220b';
import { setTool } from './app-tools.js?v=20261220b';
import { updateChrome } from './app-chrome.js?v=20261220b';
import { syncRulerCard } from './app-inspector.js?v=20261220b';
import { transformBodies } from './app-commands.js?v=20261220b';

// ---------- Measurement and Angle ----------

// Measurements stay on the model until they are deleted: state.rulers holds them, as { id, a, b }
// for a length or a size (see keepSize) and { id, kind: 'angle', a, v, b } for an angle, with its
// corner at v, and hidden: true once hidden from the Measurements list; state.rulerSel is the one
// selected. state.ruler is the measurement being made with
// the Measurement tool (the Ruler) or the Angle tool.
let rulerCount = 0;
export const savedRuler = (id) => state.rulers.find((r) => r.id === id) || null;
const apart = (p, q) => G.vec.len(G.vec.sub(p.p, q.p)) >= 1e-6;
const isAngle = (r) => r.kind === 'angle';
const endKeys = (r) => (isAngle(r) ? ['a', 'v', 'b'] : ['a', 'b']);
const endsOf = (r) => endKeys(r).map((k) => r[k]).filter(Boolean);
const measuring = () => MEASURE_TOOLS.includes(state.tool);
// Whether a measurement is one the tool in use makes, and so can move the ends of.
const ofTool = (r) => (state.tool === 'angle') === isAngle(r);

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
      // A normal goes by the inverse transpose, which a stretch along one way needs.
      const spot = { p: V(was.p).applyMatrix4(m).toArray(), n: was.n && V(was.n).applyMatrix3(new THREE.Matrix3().getNormalMatrix(m)).normalize().toArray() };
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
// The one being made is let go when an end it has has no place any more, or when the round whose
// size it shows is another.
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
    r.lost = false; // an end's object is gone, not hidden
    for (const end of endsOf(r)) {
      if (end.bodyId == null) continue;
      const list = piecesOf(end.bodyId);
      if (!list.length) {
        r.gone = r.lost = true;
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
        r.gone = r.lost = true;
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
    r.stale = endsOf(r).some((end) => end.stale);
  }
}

// Where an end is shown: where it is, or where a drag has its object go.
function shownAt(end) {
  if (!state.previewM || end.on == null || !state.previewIds.includes(end.on)) return end.p;
  return V(end.p).applyMatrix4(state.previewM).toArray();
}
const shown = (r) => !r.gone && !r.hidden;
const shownRulers = () => state.rulers.filter(shown);

// Where an end is on the screen, if it is within reach of (x, y) and the model does not hide it:
// { d, at }, or null. An end the model hides cannot be tapped or dragged through it.
function endNear(p, pos, reach) {
  const at = view.toScreen(V(p));
  const d = Math.hypot(at.x - pos.x, at.y - pos.y);
  return !at.behind && d <= reach && view.inSight(V(p)) ? { d, at } : null;
}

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
  const { sub, add, mul, dot, len } = G.vec;
  const close = (p) => {
    const at = view.toScreen(V(p));
    const was = view.toScreen(V(point.p));
    return !at.behind && Math.hypot(at.x - was.x, at.y - was.y) <= reach;
  };
  // Two points in one plane (two on the bed, say) have no straight across: the second stays put.
  const offFixed = (p) => len(sub(p, fixed.p)) >= 1e-6;
  if (flatEnd(fixed)) {
    const n = fixed.n;
    const p = add(fixed.p, mul(n, dot(sub(point.p, fixed.p), n)));
    if (offFixed(p) && ((flatEnd(point) && Math.abs(dot(n, point.n)) > 0.9998) || close(p))) return { ...point, p };
  }
  if (flatEnd(point)) {
    const n = point.n;
    const p = sub(fixed.p, mul(n, dot(sub(fixed.p, point.p), n)));
    if (offFixed(p) && close(p)) return { ...point, p };
  }
  return point;
}

// The end of a measurement made under (x, y), to put a new end exactly there: a point, or null.
// skip: a measurement whose ends are passed over (the one whose end is being dragged).
function endUnder(pos, touch, skip = null) {
  const reach = touch ? 24 : 12;
  let best = null;
  for (const one of shownRulers()) {
    if (one.size || one === skip) continue;
    for (const end of endsOf(one)) {
      if (end.stale) continue;
      const near = endNear(shownAt(end), pos, reach);
      if (!near || (best && near.d >= best.d)) continue;
      const { d } = near;
      // A new end goes on the piece the end lies on now, which may have been cut from its object.
      const { spots, misses, on, stale, ...point } = end;
      best = { d, point: { ...point, bodyId: on ?? point.bodyId, p: [...end.p] } };
    }
  }
  return best && best.point;
}

// Where a new end goes for a press at (x, y): on an end of a measurement made there, else where
// rulerPoint puts it, read straight across from fixed for a length (see across). null off the
// model and off the bed.
function pointAt(pos, touch, fixed = null, skip = null) {
  const shared = endUnder(pos, touch, skip);
  if (shared) return shared;
  const point = rulerPoint(pos.x, pos.y, touch);
  if (state.tool === 'angle') return point;
  const straight = across(fixed, point, touch);
  return straight !== point ? straight : lineUp(fixed, point, touch) || point;
}

// A length that comes near running the same way as a straight edge in view or a bed axis catches
// on it, as edges do when Align or a move lines them up, and then glows (see aligned). An
// end put on the bed, a face or an edge slides along it, by no more than LINE_REACH pixels on the
// screen, to where the length runs exactly that way: on the bed or a flat face, where the line
// from the other end meets its plane; on an edge, where the line crosses the edge, so a length
// across a round top reaches its rim. Corners, middles and centers stay where they snapped. The
// point moved there, or null where no way is that near or the place would be off what the end is on.
const LINE_REACH = 10; // pixels, more for a finger, as Align's EDGE_REACH
function lineUp(fixed, point, touch) {
  if (!fixed || !point || !['bed', 'face', 'edge'].includes(point.kind)) return null;
  const { sub, add, mul, dot, len } = G.vec;
  const at = view.toScreen(V(point.p));
  if (at.behind) return null;
  const reach = (touch ? 1.6 : 1) * LINE_REACH;
  const segments = point.kind === 'edge' ? edgeSegments(point, reach) : null;
  if (point.kind === 'edge' && !segments) return null;
  const flat = flatEnd(point);
  const off = flat ? dot(sub(fixed.p, point.p), point.n) : 0;
  const near = [];
  for (const w of waysInView()) {
    let list;
    if (segments) list = crossings(fixed.p, w, segments);
    else {
      const along = flat ? dot(w, point.n) : 0;
      if (flat && Math.abs(along) > 1e-6) list = [sub(fixed.p, mul(w, off / along))];
      else if (!flat || Math.abs(off) < 1e-6) list = [add(fixed.p, mul(w, dot(sub(point.p, fixed.p), w)))];
      else continue;
    }
    for (const one of list) {
      const { q, edge } = Array.isArray(one) ? { q: one } : one;
      if (len(sub(q, fixed.p)) < 1e-6) continue;
      const s = view.toScreen(V(q));
      const d = Math.hypot(s.x - at.x, s.y - at.y);
      if (!s.behind && d <= reach) near.push({ d, q, edge });
    }
  }
  // The nearest that is still on what the end is on (a crossing of an edge is); whether a point is
  // on the bed's or a face's takes a look through the object, so only the few nearest are tried.
  near.sort((one, two) => one.d - two.d);
  for (const { q, edge } of near.slice(0, 4)) {
    if (segments) return { ...point, p: q, edge };
    if (stillOn(point, q)) return { ...point, p: q };
  }
  return null;
}

// The segments of the edges of the object an end is on that come within reach (pixels) of it, as
// [[a, b, edge], ...], or null: an outline of several pieces (straight runs and curves of a drawing,
// say) is caught across the joins, on whichever piece the line crosses.
function edgeSegments(point, reach) {
  const b = point.bodyId != null && body(point.bodyId);
  const mesh = b && meshOf(b);
  if (!mesh) return null;
  const { edgeLines: lines, edgeGroups: groups } = mesh;
  const at = (i) => [lines[i * 3], lines[i * 3 + 1], lines[i * 3 + 2]];
  const around = 1.5 * reach * view.wpp(V(point.p));
  const seg = new THREE.Line3();
  const near = new THREE.Vector3();
  const there = V(point.p);
  const list = [];
  for (let e = 0; e < groups.length / 2; e++) {
    const start = groups[e * 2];
    const end = start + groups[e * 2 + 1];
    for (let i = start; i + 1 < end; i += 2) {
      // A segment whose box is out of reach is passed over at once: a threaded rod has many.
      let out = false;
      for (let k = 0; k < 3 && !out; k++) out = Math.min(lines[i * 3 + k], lines[i * 3 + 3 + k]) - around > point.p[k] || Math.max(lines[i * 3 + k], lines[i * 3 + 3 + k]) + around < point.p[k];
      if (out) continue;
      seg.start.fromArray(lines, i * 3);
      seg.end.fromArray(lines, (i + 1) * 3);
      if (seg.closestPointToPoint(there, true, near).distanceTo(there) <= around) list.push([at(i), at(i + 1), e]);
    }
  }
  list.reach = 1e-3 + 1e-6 * Math.max(...mesh.bbox.map(Math.abs));
  return list.length ? list : null;
}

// Where the line from o the way w (a unit vector) crosses the segments, as points on the line, so
// the length to each runs exactly that way: { q, edge } for those within the segments' reach of one.
function crossings(o, w, segments) {
  const { sub, add, mul, dot, len } = G.vec;
  const out = [];
  for (const [p, q, edge] of segments) {
    const d = sub(q, p);
    const e = dot(d, d);
    const b = dot(w, d);
    const gap = e - b * b; // nothing where the segment runs the same way as the line
    if (e < 1e-18 || gap < 1e-12 * e) continue;
    const r = sub(o, p);
    const c = dot(w, r);
    const t = Math.max(0, Math.min(1, (dot(d, r) - c * b) / gap));
    const on = add(o, mul(w, t * b - c)); // the point of the line nearest the segment's point at t
    if (len(sub(on, add(p, mul(d, t)))) <= segments.reach) out.push({ q: on, edge });
  }
  return out;
}

// Whether a point is on the bed, or on the object a ruler's end was put on a face of.
function stillOn(point, q) {
  if (point.kind === 'bed') {
    const { w, d } = state.doc.bed;
    return Math.abs(q[0]) <= w / 2 && Math.abs(q[1]) <= d / 2;
  }
  const b = point.bodyId != null && body(point.bodyId);
  const mesh = b && meshOf(b);
  return Boolean(mesh) && onSurface(mesh, q);
}

// The end of a measurement that the tool in use makes under (x, y), to be dragged: { id, end }
// (end: 'a', 'b', or 'v' for an angle's corner), or null. Ends move only while their tool is in
// use and no measurement is being made; once it is put away they stay where they are.
export function rulerEndAt(pos, touch) {
  if (!measuring() || state.ruler) return null;
  const reach = touch ? 24 : 12;
  let best = null;
  for (const r of shownRulers()) {
    if (!ofTool(r)) continue;
    for (const end of endKeys(r)) {
      const near = endNear(r[end].p, pos, reach);
      if (!near) continue;
      const { d } = near;
      if (!best || d < best.d || (d === best.d && r.id === state.rulerSel)) best = { d, id: r.id, end };
    }
  }
  return best && { id: best.id, end: best.end };
}

// The measurement whose label or line is under (x, y), or null. With the Measurement or Angle
// tool, a press near the ends of a line starts a new measurement there instead, so measurements
// can share a corner.
const inPill = (box, pos, pad = 0) => Boolean(box && !box.hidden && box.place && pos.x >= box.place.x - pad && pos.x <= box.place.x + box.place.w + pad && pos.y >= box.place.y - pad && pos.y <= box.place.y + box.place.h + pad);
const onLabel = (r, pos, pad = 0) => inPill(labels.get(r.id), pos, pad);

// Whether (x, y) is on the size showing for the measurement being made, or, with none being made,
// on the value of a measurement the tool in use made: a tap there keeps it and puts the tool away
// (settleRuler), as a tap off the model does.
export function rulerPillAt(pos, touch) {
  if (!measuring()) return false;
  const pad = touch ? 6 : 0;
  const r = state.ruler;
  if (r) return Boolean(r.size && r.size.center) && inPill($('ruler-label'), pos, pad);
  return shownRulers().some((one) => ofTool(one) && onLabel(one, pos, pad));
}
export function settleRuler() {
  const r = state.ruler;
  if (r && r.size && r.size.center) keepSize(r);
  state.rulerSel = null;
  setTool('select');
  showRuler();
}

// Hides a measurement, or shows it again, from the Measurements list. Like the measurements
// themselves, this is outside the document: Undo passes over it.
export function setRulerHidden(id, on) {
  const r = savedRuler(id);
  if (!r) return;
  r.hidden = on;
  if (on && state.rulerSel === id) state.rulerSel = null;
  showRuler();
  updateChrome();
}

// The rows of the Measurements list: each measurement made, except those on an object that is
// gone (which come back with it on Undo); those on a hidden object are listed as hidden with it.
// { id, name, value, color, hidden, withHidden }: hidden by its own eye, or with its object.
const SIZE_NAMES = { diameter: 'Diameter', tube: 'Tube diameter', radius: 'Radius' };
export function rulerRows() {
  return state.rulers.filter((r) => !r.lost).map((r) => {
    const base = { id: r.id, hidden: Boolean(r.hidden), withHidden: r.gone, stale: Boolean(r.stale) };
    if (isAngle(r)) {
      const angle = angleOf(shownAt(r.v), shownAt(r.a), shownAt(r.b));
      return { ...base, name: 'Angle', value: angle ? `${G.fmt(angle.deg, 1)}°` : '', color: 'var(--p3-ruler-angle)' };
    }
    if (r.size) return { ...base, name: SIZE_NAMES[r.size.kind], value: U.length(sizeNow(r).value), color: 'var(--p3-ruler-size)' };
    return { ...base, name: 'Length', value: U.length(G.vec.len(G.vec.sub(shownAt(r.b), shownAt(r.a)))), color: 'var(--p3-ruler)' };
  });
}

// The measurement whose label or end is under (x, y), or null: a tap there with the Select tool
// takes up the measurement's own tool (rulerToolOf), so that it can be adjusted.
export function rulerGripAt(pos, touch) {
  const reach = touch ? 24 : 12;
  const list = [...shownRulers()].reverse();
  const label = list.find((r) => onLabel(r, pos));
  if (label) return label;
  let best = null;
  for (const r of list) {
    for (const end of endsOf(r)) {
      const near = endNear(end.p, pos, reach);
      if (near && (!best || near.d < best.d)) best = { d: near.d, r };
    }
  }
  return best && best.r;
}
export const rulerToolOf = (r) => (isAngle(r) ? 'angle' : 'ruler');

export function rulerAt(pos, touch) {
  const reach = touch ? 14 : 7;
  const ends = measuring() ? (touch ? 24 : 12) : 0;
  const list = [...shownRulers()].reverse();
  for (const r of list) if (onLabel(r, pos)) return r;
  for (const r of list) {
    const pts = endsOf(r).map((end) => view.toScreen(V(end.p)));
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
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
// stays where it was (free) and only the point tapped tells. Both ends go with an object that is
// scaled, and the size read grows as the span between them does (sizeNow).
function keepSize(r) {
  const { kind, value, center } = r.size;
  const across = kind !== 'radius';
  const far = across ? G.vec.sub(G.vec.mul(center, 2), r.a.p) : center;
  const b = { p: far, kind: 'size', bodyId: r.a.bodyId, ...(across ? {} : { free: true }) };
  state.rulers.push({ id: ++rulerCount, a: r.a, b, size: { kind, value, span: G.vec.len(G.vec.sub(r.a.p, far)) } });
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// A finished measurement joins those that stay.
function keepRuler(r) {
  state.rulers.push(isAngle(r) ? { id: ++rulerCount, kind: 'angle', a: r.a, v: r.v, b: r.b } : { id: ++rulerCount, a: r.a, b: r.b });
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// A tap puts the next point of the measurement being made, or starts a new one: two points make a
// length, and three an angle, its corner the second. A round edge or a curved face tapped first
// with the Ruler shows its size until the second point is tapped. A tap off the model and off the
// bed puts the tool away, and lets go of a measurement not finished, but keeps a size showing.
export function rulerTap(pos, touch) {
  const r = state.ruler;
  // A second tap on a round edge or curved face whose size is showing keeps the size.
  if (r && r.size && r.size.center) {
    const at = view.toScreen(V(r.a.p));
    if (!at.behind && Math.hypot(at.x - pos.x, at.y - pos.y) <= (touch ? 24 : 12)) {
      keepSize(r);
      updateChrome();
      return;
    }
  }
  const shared = endUnder(pos, touch);
  const point = shared || pointAt(pos, touch, r && !isAngle(r) ? r.a : null);
  if (!point) {
    // A size showing is kept, as a second tap on its round does.
    if (r && r.size && r.size.center) keepSize(r);
    setTool('select');
    return;
  }
  if (state.tool === 'angle') {
    if (!r) state.ruler = { kind: 'angle', a: point, v: null, b: null };
    else if (!r.v) {
      if (!apart(point, r.a)) return;
      r.v = point;
    } else {
      if (!apart(point, r.v)) return;
      r.b = point;
      keepRuler(r);
    }
  } else if (r) {
    if (!apart(point, r.a)) return;
    r.b = point;
    keepRuler(r);
  } else {
    state.ruler = { a: point, b: null, size: null };
    // An end shared with another measurement keeps the edge it was put on, which a cut may have
    // renumbered, so only a point tapped afresh shows a size.
    if (!shared) rulerSize(state.ruler);
  }
  rulerShown = null;
  showRuler();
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

// A drag from the model puts the first point where it starts and the next where it is let go: a
// length, or an angle's first side, whose third point is then tapped. It starts only on the model,
// so a drag from the bed or from empty space still looks around, as does one while an angle waits
// for its last point.
export function rulerDragGesture(pending) {
  const angle = state.tool === 'angle';
  if (angle && state.ruler) return null;
  const shared = endUnder(pending.start, pending.touch);
  const a = shared || rulerPoint(pending.start.x, pending.start.y, pending.touch);
  if (!a || (a.kind === 'bed' && !shared)) return null;
  const r = angle ? { kind: 'angle', a, v: null, b: null } : { a, b: null, size: null };
  state.ruler = r;
  const drag = eachFrame((pos) => {
    if (state.ruler !== r) return;
    rulerShown = pointAt(pos, pending.touch, angle ? null : a);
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
        if (angle) {
          r.v = end;
          showRuler();
        } else {
          r.b = end;
          keepRuler(r);
        }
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

// Dragging an end or an angle's corner, with its tool in use, moves it, snapping as a new point
// does, and selects the measurement.
export function rulerEndGesture(pending) {
  const { id, end } = pending.rulerEnd;
  const r = savedRuler(id);
  selectRuler(id);
  const was = r[end];
  const size = r.size;
  const angle = isAngle(r);
  // The points it must stay apart from: the other end of a length, or the corner of an angle (and
  // both its ends, for the corner).
  const others = angle ? (end === 'v' ? ['a', 'b'] : ['v']) : [end === 'a' ? 'b' : 'a'];
  const drag = eachFrame((pos) => {
    const point = pointAt(pos, pending.touch, angle ? null : r[others[0]], r);
    if (point && others.every((k) => apart(point, r[k]))) {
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
    r.size = { kind: size.kind, name: SIZE_NAMES[size.kind], value: size.value, center: size.center };
    showRuler();
    updateChrome();
  }).catch(() => { /* no size is shown */ });
}

export let rulerShown = null; // the point the pointer is over, with a measurement waiting for its next point

export function rulerHover(pos) {
  const r = state.ruler;
  rulerShown = pos ? pointAt(pos, false, r && !isAngle(r) ? r.a : null) : null;
  showRuler();
}

// The measurement being made is let go; those made stay.
export function clearRuler() {
  state.ruler = null;
  rulerShown = null;
  showRuler();
}

// The lines of the measurement being made, to the point under the pointer with a mouse or while
// dragging: { lines: [[a, b], ...], angle } (angle: see angleOf, once an angle has its corner), or
// null.
function making() {
  const r = state.ruler;
  if (pinning()) {
    const from = state.pin && state.pin.from;
    return { lines: from && rulerShown && apart(rulerShown, from) ? [[from.p, rulerShown.p]] : [], angle: null };
  }
  if (!r) return null;
  if (isAngle(r)) {
    const last = r.v || r.a;
    const to = rulerShown && apart(rulerShown, last) ? rulerShown : null;
    const lines = [...(r.v ? [[r.a.p, r.v.p]] : []), ...(to ? [[last.p, to.p]] : [])];
    return { lines, angle: r.v && to ? angleOf(r.v.p, r.a.p, to.p) : null };
  }
  const end = r.b || rulerShown;
  return { lines: end && apart(end, r.a) ? [[r.a.p, end.p]] : [], angle: null };
}

// The angle at a corner (vertex) between the lines out to two points: { vertex, segments (its
// arc), mid (the arc's middle), deg }, or null where a line has no length.
function angleOf(vertex, from, to) {
  const { sub, add, mul, dot, len } = G.vec;
  const [d1, d2] = [sub(from, vertex), sub(to, vertex)];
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

// A length that runs the same way as a straight edge of an object in view, or along the bed's X, Y
// or Z axis, glows. The ways the edges run are kept, one of each, for the objects in view as they are.
const BED_WAYS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
let edgeWays = { name: '', list: BED_WAYS };
function waysInView() {
  // An imported mesh's edges are its triangles', which run every way: they are passed over.
  const shown = O.shownBodies(state.doc).filter((b) => !b.mesh && meshOf(b));
  const name = shown.map((b) => b.key).join();
  if (edgeWays.name === name) return edgeWays.list;
  const ways = new Map();
  for (const b of shown) {
    for (const [p, q] of G.straightEdges(meshOf(b))) {
      const d = G.vec.sub(q, p);
      const length = G.vec.len(d);
      if (length < 1e-9) continue;
      // Either way along an edge is the same way: the one with its first component that is not
      // nothing above nothing.
      const first = d.find((value) => Math.abs(value) > 1e-9 * length);
      const u = G.vec.mul(d, (first < 0 ? -1 : 1) / length);
      ways.set(u.map((value) => Math.round(value * 1e5)).join(), u);
    }
  }
  edgeWays = { name, list: [...BED_WAYS, ...ways.values()] };
  return edgeWays.list;
}
function aligned([p, q]) {
  const d = G.vec.sub(q, p);
  const length = G.vec.len(d);
  if (length < 1e-6) return false;
  const u = G.vec.mul(d, 1 / length);
  return waysInView().some((w) => G.vec.len(G.vec.cross(u, w)) < 1e-4); // as G.parallelPairs
}

const angleLabel = (angle) => [h('span', { class: 'dim-value' }, `${G.fmt(angle.deg, 1)}°`)];

// A size kept: Ø for a diameter, R for a radius. It reads as its ends are shown: scaled with its object.
const sizeNow = (r) => (r.size.span > 0 ? { ...r.size, value: (r.size.value * G.vec.len(G.vec.sub(shownAt(r.a), shownAt(r.b)))) / r.size.span } : r.size);
const sizeLabel = (size) => [h('span', { class: 'dim-name' }, { diameter: 'Ø', tube: 'Tube Ø', radius: 'R' }[size.kind]), ' ', h('span', { class: 'dim-value' }, U.len(size.value)), ' ', h('span', { class: 'dim-unit' }, U.unitName())];
const lengthLabel = (ends) => [h('span', { class: 'dim-value' }, U.len(G.vec.len(G.vec.sub(ends[1], ends[0])))), ' ', h('span', { class: 'dim-unit' }, U.unitName())];

// Each measurement made has its own label and a dot on each end, kept by its id.
const labels = new Map();
const endDots = new Map();
let live = null; // the lines of the measurement being made (see making)

export function showRuler() {
  placeRulerEnds();
  const list = [];
  // An angle is drawn in its own color, its two sides and its arc; a length glows where it is
  // aligned (see aligned).
  for (const one of shownRulers()) {
    const selected = one.id === state.rulerSel;
    if (isAngle(one)) {
      const [a, v, b] = endKeys(one).map((k) => shownAt(one[k]));
      one.shownAngle = angleOf(v, a, b);
      list.push({ segments: [...a, ...v, ...v, ...b], selected, kind: 'angle' });
      if (one.shownAngle && one.shownAngle.segments.length) list.push({ segments: one.shownAngle.segments, selected, kind: 'angle' });
    } else {
      const ends = [shownAt(one.a), shownAt(one.b)];
      list.push({ ends, selected, kind: one.size ? 'size' : aligned(ends) ? 'aligned' : 'length' });
    }
  }
  const r = state.ruler;
  live = making();
  if (live) {
    for (const ends of live.lines) list.push({ ends, selected: false, kind: r && isAngle(r) ? 'angle' : aligned(ends) ? 'aligned' : 'length' });
    if (live.angle && live.angle.segments.length) list.push({ segments: live.angle.segments, selected: false, kind: 'angle' });
  }
  view.setRulers(list);
  $('ruler-angle').replaceChildren(...(live && live.angle ? angleLabel(live.angle) : []));
  const label = $('ruler-label');
  const length = live && ((r && !isAngle(r)) || pinning()) && live.lines[0];
  label.classList.toggle('is-size', Boolean(r && r.size));
  if (r && r.size) label.replaceChildren(h('span', { class: 'dim-name' }, r.size.name), ' ', h('span', { class: 'dim-value' }, U.len(r.size.value)), ' ', h('span', { class: 'dim-unit' }, U.unitName()));
  else if (length) label.replaceChildren(...lengthLabel(length));
  else label.replaceChildren();
  // The labels and ends of the measurements made.
  const root = $('ruler-saved');
  const ids = new Set(state.rulers.map((one) => one.id));
  for (const [id, el] of labels) {
    if (ids.has(id)) continue;
    el.remove();
    for (const dot of endDots.get(id)) dot.remove();
    labels.delete(id);
    endDots.delete(id);
  }
  for (const one of state.rulers) {
    const angle = isAngle(one);
    if (!labels.has(one.id)) {
      const kind = angle ? ' is-angle' : '';
      const dots = endKeys(one).map(() => h('span', { class: `ruler-end${kind}` }));
      const el = h('div', { class: `dim ruler-label${kind}` });
      root.append(...dots, el);
      labels.set(one.id, el);
      endDots.set(one.id, dots);
    }
    const selected = one.id === state.rulerSel;
    const label = labels.get(one.id);
    const content = angle ? (shown(one) && one.shownAngle ? angleLabel(one.shownAngle) : []) : one.size ? sizeLabel(sizeNow(one)) : lengthLabel([shownAt(one.a), shownAt(one.b)]);
    label.replaceChildren(...content);
    label.classList.toggle('is-selected', selected);
    label.classList.toggle('is-size', Boolean(one.size));
    label.classList.toggle('is-stale', one.stale);
    if (one.stale) label.title = `The object has changed here: with the ${angle ? 'Angle' : 'Measurement'} tool, drag the faint end to measure again`;
    else label.removeAttribute('title');
    endDots.get(one.id).forEach((el, i) => {
      el.classList.toggle('is-selected', selected);
      el.classList.toggle('is-size', Boolean(one.size));
      el.classList.toggle('is-stale', Boolean(one[endKeys(one)[i]].stale));
    });
  }
  syncRulerCard();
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

// The measurements made, and with the Measurement or Angle tool the one being made, the point the
// pointer would snap to, each length beside the middle of its line and each angle beside its arc.
export function placeRuler() {
  const root = $('ruler');
  const using = measuring() || pinning();
  root.hidden = !using && !state.rulers.length;
  if (root.hidden) return;
  watchView();
  // The selected length is placed first, so it stays beside the middle of its line; angles go
  // where the lengths leave room.
  const taken = [];
  const order = [...state.rulers].sort((x, y) => (y.id === state.rulerSel) - (x.id === state.rulerSel));
  for (const one of order) {
    const label = labels.get(one.id);
    if (!label) continue;
    const dots = endDots.get(one.id);
    const at = endKeys(one).map((k, i) => putRulerEnd(dots[i], shown(one) && one[k]));
    label.hidden = at.some((p) => !p || p.behind) || (isAngle(one) && !one.shownAngle);
    if (!label.hidden && !isAngle(one)) placeLengthLabel(label, [shownAt(one.a), shownAt(one.b)], taken);
  }
  for (const one of order) {
    const label = labels.get(one.id);
    if (label && !label.hidden && isAngle(one)) placeAngleLabel(label, one.shownAngle, taken);
  }
  const r = using ? state.ruler : null;
  const [first, second, snap] = root.querySelectorAll(':scope > .ruler-end');
  for (const el of [first, second, snap]) el.classList.toggle('is-angle', state.tool === 'angle');
  const a = putRulerEnd(first, pinning() ? state.pin && state.pin.from : r && r.a);
  const v = putRulerEnd(second, r && isAngle(r) ? r.v : null);
  putRulerEnd(snap, using ? rulerShown : null);
  const label = $('ruler-label');
  label.hidden = !label.childNodes.length || !a || a.behind;
  const angle = $('ruler-angle');
  angle.hidden = !r || !live || !live.angle || !v || v.behind;
  if (!label.hidden) {
    const ends = live && live.lines[0];
    if (!ends || (r && r.size)) placeLabel(label, a.x + 14, a.y - label.offsetHeight - 10);
    else placeLengthLabel(label, ends, taken);
  }
  if (!angle.hidden) placeAngleLabel(angle, live.angle, taken);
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

// ---------- A length typed ----------

// What typing a length into a measurement moves: the object at one end, and its group, slides along
// the line, away from or toward the other end, which stays. The end on b's object goes, or else
// a's, but not one on the same object or group as the other end, nor one hidden or locked.
// { ids, length, way } (way: the unit way from the end that stays), or null for an angle, a size,
// an end out of date, or a measurement with no end that can move.
export function rulerMove(r) {
  if (!r || isAngle(r) || r.size || r.gone || r.a.stale || r.b.stale) return null;
  const on = (end) => end.on ?? end.bodyId;
  const mates = (id) => (id == null ? [] : O.matesOf(state.doc, id));
  for (const [stays, goes] of [[r.a, r.b], [r.b, r.a]]) {
    const b = on(goes) != null && body(on(goes));
    if (!b || !O.isFree(b) || mates(on(stays)).includes(b.id)) continue;
    const d = G.vec.sub(goes.p, stays.p);
    const length = G.vec.len(d);
    if (length < 1e-6) return null;
    return { ids: mates(b.id).filter((id) => O.isFree(body(id))), length, way: G.vec.mul(d, 1 / length) };
  }
  return null;
}

// Makes the selected measurement value long by moving the object at one end (rulerMove).
export function setRulerLength(value) {
  const move = rulerMove(savedRuler(state.rulerSel));
  if (!move || Math.abs(value - move.length) < 1e-9) return undefined;
  return transformBodies(move.ids, translation(...G.vec.mul(move.way, value - move.length)));
}

// ---------- Point to point, and Center on axis ----------

// state.pin, while Point to point (pick-points) or Center on axis (pick-axis) is on: {} until the
// point or round edge to move is tapped, then { from, ids, keys }. from is the point, found as a
// measurement's end is, or the round edge ({ p, center, axis, bodyId, edge }, p its center); ids
// are the objects that move with it, and keys their shapes when it was tapped. The second tap, on
// a point or a round edge of something else, moves them there and puts the tool away.
export function pinning() {
  return state.tool === 'pick-points' || state.tool === 'pick-axis';
}

export function pinTool(tool) {
  endLive();
  const on = state.tool === tool;
  setTool(on ? 'select' : tool);
  state.pin = on ? null : {};
  rulerShown = null;
  refresh();
}

// What moves with the object with id: the objects selected with it, else its group, and nothing
// hidden or locked.
function movesWith(id) {
  const chosen = selectedIds();
  const ids = chosen.includes(id) ? chosen.flatMap((one) => O.matesOf(state.doc, one)) : O.matesOf(state.doc, id);
  return [...new Set(ids)].filter((one) => body(one) && O.isFree(body(one)));
}

// The round edge under (x, y): on the object there, else on any object shown, within reach.
function roundAt(pos, touch) {
  const reach = touch ? 24 : 12;
  const hit = view.pick(pos.x, pos.y);
  const list = hit ? [body(hit.id)] : O.shownBodies(state.doc);
  let best = null;
  for (const b of list) {
    if (!b || !meshOf(b)) continue;
    const edge = view.pickEdge(pos.x, pos.y, b.id, reach);
    const round = edge && G.roundEdge(meshOf(b), edge.edge);
    if (round && (!best || edge.d < best.d)) best = { d: edge.d, found: { p: round.center, kind: 'center', center: round.center, axis: round.axis, bodyId: b.id, edge: edge.edge } };
  }
  return best && best.found;
}

// What a tap at (x, y) would take: a point, or a round edge for Center on axis; null where it
// cannot be taken (the first must be on an object that can move, the second on something else).
function pinPoint(pos, touch) {
  const pin = state.pin;
  if (!pin) return null;
  const point = state.tool === 'pick-axis' ? roundAt(pos, touch) : endUnder(pos, touch) || rulerPoint(pos.x, pos.y, touch);
  if (!point) return null;
  if (!pin.from) return point.bodyId != null && body(point.bodyId) && O.isFree(body(point.bodyId)) ? point : null;
  return pin.ids.includes(point.bodyId) ? null : point;
}

export function pinHover(pos) {
  rulerShown = pos ? pinPoint(pos, false) : null;
  showRuler();
}

// A tap with Point to point or Center on axis on. One beside the model and the bed puts the tool away.
export function pinTap(pos, touch) {
  const axis = state.tool === 'pick-axis';
  // Anything done to the objects since the first tap (an Undo, a nudge) lets the point go.
  const held = state.pin && state.pin.from;
  if (!state.pin || (held && !state.pin.ids.every((id, i) => body(id)?.key === state.pin.keys[i]))) state.pin = {};
  const pin = state.pin;
  const point = pinPoint(pos, touch);
  if (!point) {
    const hit = view.pick(pos.x, pos.y);
    if (!hit && !rulerPoint(pos.x, pos.y, touch)) return void setTool('select');
    if (!pin.from && hit && body(hit.id)?.locked) return void toast(`${body(hit.id).name} is locked. Unlock it in the Objects list to move it.`);
    if (axis) return void toast(pin.from ? 'Tap a round edge of another object.' : 'Tap a round edge of the object to move.');
    return void toast(pin.from ? 'Tap a point on another object or on the bed.' : 'Tap a point on the object to move.');
  }
  if (!pin.from) {
    const ids = movesWith(point.bodyId);
    state.pin = { from: point, ids, keys: ids.map((id) => body(id).key) };
    state.sel = { type: 'bodies', ids };
    rulerShown = null;
    return void refresh();
  }
  const { from, ids } = pin;
  state.pin = null;
  rulerShown = null;
  setTool('select', false);
  state.sel = { type: 'bodies', ids };
  refresh();
  return void transformBodies(ids, axis ? axisMove(from, point) : translation(...G.vec.sub(point.p, from.p)));
}

// Center on axis: the move that turns the object with the round edge from about its center, so
// that the edge's axis lies along that of the round edge to (by the least turn), and brings the
// centers together. Where each object lies to one side of its edge, along its axis (a post from
// its end, a block from the rim of a hole in it), the object that moves comes to lie on the side
// away from the other, as Face to face sets faces against each other: a post stands on the hole.
function axisMove(from, to) {
  const { sub, dot, mul } = G.vec;
  const side = (edge) => {
    const b = body(edge.bodyId);
    const lean = b ? dot(sub(G.meshCentroid(meshOf(b)), edge.center), edge.axis) : 0;
    return Math.abs(lean) > 1e-6 ? Math.sign(lean) : 0;
  };
  const [sa, sb] = [side(from), side(to)];
  const way = sa && sb ? [mul(from.axis, sa), mul(to.axis, -sb)] : [from.axis, dot(from.axis, to.axis) >= 0 ? to.axis : mul(to.axis, -1)];
  const turn = new THREE.Quaternion().setFromUnitVectors(V(way[0]).normalize(), V(way[1]).normalize());
  return translation(...to.center).multiply(new THREE.Matrix4().makeRotationFromQuaternion(turn)).multiply(translation(...mul(from.center, -1)));
}
