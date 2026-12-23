/* PanPhy3D geometry: flat outlines: a drawing's sides, its knobs, joining and turning it, and
   freehand strokes.
   Part of geom.js, which other files import. Points are [x, y, z] arrays in millimeters. */

import * as U from './units.js?v=20261223f';
import { fromPlane, planeShift, snapTo, vec } from './geom-base.js?v=20261223f';

// ---------- Flat outlines ----------

// Four points along the smooth curve from p1 to p2, without p2, where p0 comes before and p3 after.
function span(p0, p1, p2, p3) {
  return [0, 0.25, 0.5, 0.75].map((t) => [0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t)));
}

// Points along the smooth open curve through pts, four to a span, from the first point up to but
// not including the last. The ends carry on straight, as the kernel's fitted curve does.
function smoothOpen(pts) {
  const n = pts.length;
  const at = (i) => (i < 0 ? pts[0].map((v, c) => 2 * v - pts[1][c]) : i >= n ? pts[n - 1].map((v, c) => 2 * v - pts[n - 2][c]) : pts[i]);
  const out = [];
  for (let i = 0; i + 1 < n; i++) out.push(...span(at(i - 1), at(i), at(i + 1), at(i + 2)));
  return out;
}

// The points along an outline of straight sides, arcs and curves, each side without its far end.
// runs are its curved stretches, [first, last] index; bulges[i] bows the side from point i to the
// next into an arc. A closed outline's last side runs back to the first point, and so does a
// curve whose run ends at pts.length. An open outline keeps its last point.
export function mixedPoints(pts, runs = [], bulges = [], closed = true) {
  const curves = new Map(runs.map(([from, to]) => [from, to]));
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n;) {
    const to = curves.get(i);
    if (to > i) {
      out.push(...smoothOpen(to >= n ? [...pts.slice(i), pts[0]] : pts.slice(i, to + 1)));
      i = to;
    } else {
      if (closed || i + 1 < n) out.push(...sidePoints(pts[i], pts[(i + 1) % n], bulges[i]));
      else out.push(pts[i]);
      i++;
    }
  }
  return out;
}

// A closed outline run the other way round from the same first point: each side then bows the
// other way.
export function reversedLoop({ pts, runs = [], bulges = [] }) {
  const n = pts.length;
  return {
    pts: [pts[0], ...pts.slice(1).reverse()],
    runs: runs.map(([from, to]) => [n - to, n - from]).reverse(),
    bulges: pts.map((_, j) => -(bulges[n - 1 - j] || 0) || 0)
  };
}

// Points along the smooth closed curve through pts, four to a span. It is drawn in place of the
// spline the kernel fits through the same points, which it follows closely.
function smoothLoop(pts) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) out.push(...span(pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]));
  return out;
}

// The arc from a to b that bulges by `bulge` millimeters at its middle, to the right of the way
// from a to b: its center, its radius, and the angles it runs between, or null for a straight side.
export function arcOf(a, b, bulge) {
  const chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!bulge || chord < 1e-9) return null;
  const radius = (chord * chord) / (8 * Math.abs(bulge)) + Math.abs(bulge) / 2;
  const way = Math.sign(bulge);
  const right = [(b[1] - a[1]) / chord, -(b[0] - a[0]) / chord];
  const reach = (Math.abs(bulge) - radius) * way; // from the chord's middle to the center, along right
  const center = [(a[0] + b[0]) / 2 + right[0] * reach, (a[1] + b[1]) / 2 + right[1] * reach];
  const from = Math.atan2(a[1] - center[1], a[0] - center[0]);
  let sweep = Math.atan2(b[1] - center[1], b[0] - center[0]) - from;
  // An arc that bulges to the right of its way turns counterclockwise about its center.
  if (way > 0 && sweep < 0) sweep += 2 * Math.PI;
  if (way < 0 && sweep > 0) sweep -= 2 * Math.PI;
  return { center, radius, from, sweep };
}

// The points of a side from a to b, without b: a alone when it is straight.
export function sidePoints(a, b, bulge) {
  const arc = arcOf(a, b, bulge);
  if (!arc) return [a];
  const steps = Math.max(4, Math.ceil(Math.abs(arc.sweep) / (Math.PI / 36)));
  return Array.from({ length: steps }, (_, k) => {
    const angle = arc.from + (arc.sweep * k) / steps;
    return k ? [arc.center[0] + arc.radius * Math.cos(angle), arc.center[1] + arc.radius * Math.sin(angle)] : a;
  });
}

// One loop of an imported shape as points: its sides are ends [x, y], or curves [x1, y1, x2, y2,
// x, y] with two control points before the end.
function loopPoints([start, ...sides]) {
  const out = [start];
  let at = start;
  for (const s of sides) {
    if (s.length === 2) out.push(s);
    else {
      for (let k = 1; k <= 10; k++) {
        const t = k / 10;
        const m = 1 - t;
        out.push([0, 1].map((c) => m * m * m * at[c] + 3 * m * m * t * s[c] + 3 * m * t * t * s[2 + c] + t * t * t * s[4 + c]));
      }
    }
    at = s.slice(-2);
  }
  const last = out[out.length - 1];
  if (out.length > 1 && Math.hypot(last[0] - start[0], last[1] - start[1]) < 1e-9) out.pop();
  return out;
}

// Points turned counterclockwise about (0, 0) by an angle in degrees. A quarter turn is exact, so
// what was on the grid stays on it.
function spin([u, v], degrees) {
  const quarter = degrees / 90;
  const [c, s] = Number.isInteger(quarter) ? [[1, 0], [0, 1], [-1, 0], [0, -1]][((quarter % 4) + 4) % 4] : [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return [u * c - v * s + 0, u * s + v * c + 0];
}
// Points measured from the middle of a rectangle, a circle or an ellipse, and along its own sides,
// in the plane's coordinates. A rectangle and an ellipse have an angle where they have been turned.
const leaning = (f, pts) => pts.map((p) => { const [u, v] = f.angle ? spin(p, f.angle) : p; return [f.cx + u, f.cy + v]; });

// The points of a profile's outline. A circle becomes a many-sided polygon and arcs become short
// sides; a path is left open, and so is a line that is not closed. Text, imported shapes and
// combined drawings have areas instead: see partsOf.
//
// A line, { kind: 'line', pts, runs, bulges, closed }, is drawn with the Line tool to be the path
// of a sweep: straight sides, arcs and curves as an outline has them, but it bounds no area, so
// it is never filled, pulled or combined. Open, it has two ends; closed, it runs back from its
// last point to its first.
export function outline2d(profile) {
  if (profile.kind === 'rect') {
    const hw = profile.w / 2;
    const hh = profile.h / 2;
    return leaning(profile, [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]);
  }
  if (profile.kind === 'circle') {
    const points = [];
    const ry = profile.ry || profile.r;
    for (let i = 0; i < 72; i++) points.push([profile.r * Math.cos((i / 72) * 2 * Math.PI), ry * Math.sin((i / 72) * 2 * Math.PI)]);
    return leaning(profile, points);
  }
  if (['text', 'shape', 'combo'].includes(profile.kind)) return [];
  const { pts } = profile;
  if (profile.kind === 'line') {
    // One curve all the way round a closed line, as a loop drawn in one stroke is, is smooth
    // where it closes too.
    const { runs = [] } = profile;
    if (profile.closed && runs.length === 1 && runs[0][0] === 0 && runs[0][1] >= pts.length) return smoothLoop(pts);
    return mixedPoints(pts, runs, profile.bulges, Boolean(profile.closed));
  }
  if (profile.kind === 'poly' && profile.bulges) return mixedPoints(pts, [], profile.bulges);
  if (profile.kind === 'free') return profile.runs ? mixedPoints(pts, profile.runs, profile.bulges) : smoothLoop(pts);
  return pts;
}

// A drawing's outline as a closed line, to sweep a section along: a rectangle by its corners, a
// circle as two half circles, and an ellipse as one curve through points round it, so that each
// can be reshaped afterwards as a line is. A polygon or a freehand outline keeps its sides and
// curves. Null for a drawing that is not one outline (text, an imported shape, a combination).
const ELLIPSE_POINTS = 32;
export function lineOf(f) {
  if (f.kind === 'rect') return { kind: 'line', pts: outline2d(f), closed: true };
  if (f.kind === 'circle' && (!f.ry || f.ry === f.r)) {
    return { kind: 'line', pts: [[f.cx + f.r, f.cy], [f.cx - f.r, f.cy]], bulges: [f.r, f.r], closed: true };
  }
  if (f.kind === 'circle') {
    const pts = leaning(f, Array.from({ length: ELLIPSE_POINTS }, (_, k) => [f.r * Math.cos((k / ELLIPSE_POINTS) * 2 * Math.PI), f.ry * Math.sin((k / ELLIPSE_POINTS) * 2 * Math.PI)]));
    return { kind: 'line', pts, runs: [[0, pts.length]], closed: true };
  }
  const bent = f.bulges && f.bulges.some(Boolean) ? { bulges: f.bulges.slice() } : {};
  if (f.kind === 'poly') return { kind: 'line', pts: f.pts.map((p) => p.slice()), ...bent, closed: true };
  if (f.kind === 'free') {
    const runs = f.runs ? f.runs.map((run) => run.slice()) : [[0, f.pts.length]];
    return { kind: 'line', pts: f.pts.map((p) => p.slice()), runs, ...bent, closed: true };
  }
  return null;
}

// Where a line's sweep begins, and which way it sets off: { at: [u, v], way: [du, dv], out }. out
// is the side the section's own x points to: the right of the way, or the outside of a closed line.
// An open line begins at its first point. A closed one begins in the middle of its first straight
// side, or of its first arc if it has no straight side, as the kernel's path does (closedEdges
// in kernel-sweep.js); one curve all the way round begins at its first point.
export function lineStart(f) {
  const { pts, runs = [], bulges = [] } = f;
  const n = pts.length;
  const unit = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const curved = new Set(runs.flatMap(([from, to]) => Array.from({ length: to - from }, (_, k) => from + k))); // sides inside a curve
  const leaving = (a, b, bulge) => { // the way an arc from a to b sets off
    const arc = arcOf(a, b, bulge);
    if (!arc) return unit([b[0] - a[0], b[1] - a[1]]);
    const turn = Math.sign(arc.sweep);
    return [-Math.sin(arc.from) * turn, Math.cos(arc.from) * turn];
  };
  let at;
  let way;
  if (f.closed) {
    const sides = pts.map((_, i) => i).filter((i) => !curved.has(i));
    const side = sides.find((i) => !bulges[i]) ?? sides[0];
    if (side === undefined) {
      at = pts[0];
      way = unit([pts[1 % n][0] - pts[n - 1][0], pts[1 % n][1] - pts[n - 1][1]]);
    } else {
      const [a, b] = [pts[side], pts[(side + 1) % n]];
      way = unit([b[0] - a[0], b[1] - a[1]]);
      at = [(a[0] + b[0]) / 2 + way[1] * (bulges[side] || 0), (a[1] + b[1]) / 2 - way[0] * (bulges[side] || 0)];
    }
  } else {
    at = pts[0];
    const outline = outline2d(f);
    way = curved.has(0) ? unit([outline[1][0] - outline[0][0], outline[1][1] - outline[0][1]]) : leaving(pts[0], pts[1], bulges[0]);
  }
  // Round a closed line that runs clockwise, the outside is on the left of the way.
  const flip = f.closed && polygonArea(outline2d(f)) < 0 ? -1 : 1;
  return { at, way, out: [way[1] * flip, -way[0] * flip] };
}

// The plane a line's section stands on, where the sweep begins: across the line, its x to the
// outside and its y up from the plane the line is drawn on. plane: the line's own.
export function sectionPlane(f, plane) {
  const { at, out } = lineStart(f);
  const o = fromPlane(plane, at[0], at[1]);
  const x = vec.sub(fromPlane(plane, at[0] + out[0], at[1] + out[1]), o);
  return { o, x, n: vec.cross(x, plane.n) };
}

// How big a profile is, as a sweep's section is sized: the longer side of the box round it.
function profileSide(f) {
  const box = box2d(rimOf({ profile: f }));
  return Math.max(box[2] - box[0], box[3] - box[1]);
}

// A sweep's section ({ profile, wall?, side? }) scaled by k about (0, 0): the walls scale with it,
// those of the drawings combined into it too, since it is a shape and not a size.
export function scaledSection(section, k) {
  const thick = (wall) => ({ ...wall, t: wall.t * k });
  const walls = (f) => (f.kind === 'combo' ? { ...f, parts: f.parts.map((part) => ({ ...part, profile: walls(part.profile), ...(part.wall ? { wall: thick(part.wall) } : {}) })) } : f);
  return { ...section, profile: walls(scaledProfile(section.profile, k, [0, 0])), ...(section.wall ? { wall: thick(section.wall) } : {}), ...(section.side ? { side: section.side * k } : {}) };
}

// What is drawn for a sweep's section, as a shape alone, since it says what shape the section is and
// not how big: moved so that the middle of the box round it is at (0, 0), and scaled so that the
// box's longer side is `side`, which the section keeps. box is the box round all of it, which a
// drawing with a wall or one combined from others does not say for itself.
export function fittedSection({ profile, wall }, box, side) {
  const longer = Math.max(box[2] - box[0], box[3] - box[1]);
  const centered = { profile: movedProfile(profile, [-(box[0] + box[2]) / 2, -(box[1] + box[3]) / 2]), ...(wall ? { wall } : {}) };
  return longer > 1e-9 ? { ...scaledSection(centered, side / longer), side } : centered;
}

// How big a sweep's section is: the side it was fitted to, or the longer side of its outline.
export const sectionSide = (section) => section.side || profileSide(section.profile);

// The areas of a drawing, to show and to measure: [{ outer, holes }], each a loop of points. The
// kernel works them out for a drawing with a wall, for text, for drawings combined into one and
// for one beside the Revolve axis (kept as the drawing's `shown`).
export function partsOf(sketch) {
  if (sketch.shown) return sketch.shown;
  const f = sketch.profile;
  if (f.kind === 'shape') return f.parts.map((part) => ({ outer: loopPoints(part.outer), holes: part.holes.map(loopPoints) }));
  if (['path', 'line', 'text', 'combo'].includes(f.kind)) return [];
  return [{ outer: outline2d(f), holes: [] }];
}

// The outline at the far end of a drawing pulled dist along its plane's normal, as loops of points
// in the plane's coordinates: with a taper each side has moved in (out round a hole), and with a twist the
// whole has turned about its middle, shrinking about it instead where it tapers too (pulled and
// raised in the kernel).
export function pulledEnd(sketch, dist) {
  const { taper = 0, twist = 0 } = sketch;
  const lean = Math.abs(dist) * Math.tan((taper * Math.PI) / 180);
  const parts = partsOf(sketch);
  const loops = parts.flatMap(({ outer, holes }) => [[outer, 1], ...holes.map((hole) => [hole, -1])]);
  if (!twist) return lean ? loops.map(([loop, side]) => movedIn(loop, side * lean)) : loops.map(([loop]) => loop);
  const [x0, y0, x1, y1] = box2d(parts.flatMap(({ outer }) => outer));
  const at = [(x0 + x1) / 2, (y0 + y1) / 2];
  const size = 1 - lean / (Math.min(x1 - x0, y1 - y0) / 2);
  const turn = (Math.sign(dist) * twist * Math.PI) / 180; // counterclockwise about the way it is pulled
  const [c, s] = [size * Math.cos(turn), size * Math.sin(turn)];
  return loops.map(([loop]) => loop.map(([x, y]) => [at[0] + c * (x - at[0]) - s * (y - at[1]), at[1] + s * (x - at[0]) + c * (y - at[1])]));
}

// A closed loop with every side moved in by a distance (out, for a negative one), its corners kept.
function movedIn(loop, by) {
  const pts = loop.filter((p, i) => Math.hypot(p[0] - loop[(i + 1) % loop.length][0], p[1] - loop[(i + 1) % loop.length][1]) > 1e-9);
  const side = Math.sign(polygonArea(pts)) * by;
  const inward = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
  });
  return pts.map((p, i) => {
    const [a, b] = [inward[(i + pts.length - 1) % pts.length], inward[i]];
    const k = side / Math.max(0.02, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + k * (a[0] + b[0]), p[1] + k * (a[1] + b[1])];
  });
}

// Every point on the outside of a drawing: the outlines of its areas.
export function rimOf(sketch) {
  const parts = partsOf(sketch);
  return parts.length ? parts.flatMap((part) => part.outer) : outline2d(sketch.profile);
}

// The box around points: [min x, min y, max x, max y].
export function box2d(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

// A profile slid by (du, dv), and scaled by k about the origin first.
export function movedProfile(f, [du, dv], k = 1) {
  const at = ([u, v]) => [u * k + du, v * k + dv];
  if (f.kind === 'shape') {
    const loop = (sides) => sides.map((s) => (s.length === 2 ? at(s) : [...at(s), ...at(s.slice(2)), ...at(s.slice(4))]));
    return { ...f, parts: f.parts.map((part) => ({ outer: loop(part.outer), holes: part.holes.map(loop) })) };
  }
  if (f.kind === 'combo') return { ...f, parts: f.parts.map((part) => ({ ...part, profile: movedProfile(part.profile, [du, dv], k) })) };
  if (f.pts) return { ...f, pts: f.pts.map(at) };
  return { ...f, cx: f.cx * k + du, cy: f.cy * k + dv };
}

// An angle as it is kept and shown: over -180°, up to 180°.
export const tidyAngle = (degrees) => {
  const angle = Math.round((((degrees % 360) + 540) % 360 - 180) * 1e6) / 1e6 + 0;
  return angle === -180 ? 180 : angle;
};
// Whether a profile keeps the angle it has been turned by. The rest are made of points, which turn;
// a plain circle looks the same however it is turned.
export const keepsAngle = (f) => f.kind === 'rect' || f.kind === 'text' || (f.kind === 'circle' && Boolean(f.ry));

// A profile turned counterclockwise by an angle in degrees about a point.
export function turnedProfile(f, degrees, [au, av]) {
  const at = ([u, v]) => { const [x, y] = spin([u - au, v - av], degrees); return [au + x, av + y]; };
  if (f.kind === 'shape') {
    const loop = (sides) => sides.map((s) => (s.length === 2 ? at(s) : [...at(s), ...at(s.slice(2)), ...at(s.slice(4))]));
    return { ...f, parts: f.parts.map((part) => ({ outer: loop(part.outer), holes: part.holes.map(loop) })) };
  }
  if (f.kind === 'combo') return { ...f, parts: f.parts.map((part) => ({ ...part, profile: turnedProfile(part.profile, degrees, [au, av]) })) };
  if (f.pts) return { ...f, pts: f.pts.map(at) };
  const [cx, cy] = at([f.cx, f.cy]);
  if (!keepsAngle(f)) return { ...f, cx, cy };
  const angle = tidyAngle((f.angle || 0) + degrees);
  return { ...f, cx, cy, angle: angle || (f.kind === 'text' ? 0 : undefined) };
}

// The point a drawing turns about: a middle that turning does not move, as the middle of the box
// round it would. So turning a drawing one way and back leaves it where it was.
export function turnCenter(sketch) {
  const { profile } = sketch;
  if (profile.cx != null) return [profile.cx, profile.cy];
  let [area, u, v] = [0, 0, 0];
  const add = (loop, sign) => {
    if (loop.length < 3) return;
    const own = Math.abs(polygonArea(loop)) * sign;
    const [cu, cv] = profileCenter({ kind: 'poly', pts: loop });
    area += own;
    u += own * cu;
    v += own * cv;
  };
  for (const part of partsOf(sketch)) {
    add(part.outer, 1);
    for (const hole of part.holes) add(hole, -1);
  }
  if (area > 1e-9) return [u / area, v / area];
  // A line bounds no area: the middle of its length.
  const pts = outline2d(profile);
  let length = 0;
  for (let i = 0; i + 1 < pts.length + (profile.closed ? 1 : 0); i++) {
    const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
    const own = Math.hypot(b[0] - a[0], b[1] - a[1]);
    length += own;
    u += (own * (a[0] + b[0])) / 2;
    v += (own * (a[1] + b[1])) / 2;
  }
  return length > 1e-9 ? [u / length, v / length] : sketchCenter(sketch);
}

// A drawing turned about a point in its plane, with what it looks like.
export function turnedSketch(sketch, degrees, about) {
  const at = ([u, v]) => { const [x, y] = spin([u - about[0], v - about[1]], degrees); return [about[0] + x, about[1] + y]; };
  return { ...sketch, profile: turnedProfile(sketch.profile, degrees, about),
    ...(sketch.shown ? { shown: sketch.shown.map((part) => ({ outer: part.outer.map(at), holes: part.holes.map((hole) => hole.map(at)) })) } : {}) };
}

// How far what was beside the Revolve axis has to move to be clear of the axis and the bed again,
// given its points before and after a change. What lay across either already is left as it is.
export function clearOfAxis(before, after) {
  if (!before.length || !after.length) return [0, 0];
  const [from, to] = [box2d(before), box2d(after)];
  return [0, 1].map((c) => (from[c] > -1e-6 && to[c] < -1e-9 ? -to[c] : 0));
}

// A profile reflected in its plane: (u, v) goes to (su u + tu, sv v + tv), where one of su and sv
// is -1 and the other 1. Outlines are turned back round to run the same way as before, arcs bulge
// to their mirrored side, and lettering is mirrored as a solid of it would be: its letters flipped
// across their own upright (mirrored), and turned so the whole is the reflection.
export function mirroredProfile(f, su, sv, [tu, tv]) {
  // A front–back mirror of an upright Revolve board only moves the board.
  if (su === 1 && sv === 1) return movedProfile(f, [tu, tv]);
  const at = ([u, v]) => [su * u + tu, sv * v + tv];
  if (f.kind === 'shape') {
    const loop = (sides) => sides.map((s) => (s.length === 2 ? at(s) : [...at(s), ...at(s.slice(2)), ...at(s.slice(4))]));
    return { ...f, parts: f.parts.map((part) => ({ outer: loop(part.outer), holes: part.holes.map(loop) })) };
  }
  if (f.kind === 'combo') return { ...f, parts: f.parts.map((part) => ({ ...part, profile: mirroredProfile(part.profile, su, sv, [tu, tv]) })) };
  if (f.pts) {
    const flipped = { pts: f.pts.map(at), runs: f.runs || [], bulges: f.bulges ? f.bulges.map((b) => -b || 0) : [] };
    if (f.kind !== 'poly' && f.kind !== 'free') return { ...f, pts: flipped.pts, ...(f.bulges ? { bulges: flipped.bulges } : {}) };
    const back = reversedLoop(flipped);
    return { ...f, pts: back.pts, ...(f.runs ? { runs: back.runs } : {}), ...(f.bulges ? { bulges: back.bulges } : {}) };
  }
  const [cx, cy] = at([f.cx, f.cy]);
  if (f.kind === 'text') {
    // A reflection across the upright is the flip with the turn reversed; across the level, a half
    // turn more.
    const turned = su < 0 ? -(f.angle || 0) : 180 - (f.angle || 0);
    const angle = ((((turned + 180) % 360) + 360) % 360) - 180 + 0;
    const { mirrored, ...rest } = f;
    return { ...rest, cx, cy, angle: angle === -180 ? 180 : angle, ...(mirrored ? {} : { mirrored: true }) };
  }
  if (f.angle) return { ...f, cx, cy, angle: -f.angle };
  return { ...f, cx, cy };
}

// A profile scaled by k about a point: its sizes with it, but not the thickness of a wall.
export function scaledProfile(f, k, [au, av]) {
  const at = ([u, v]) => [au + (u - au) * k, av + (v - av) * k];
  if (f.kind === 'shape') return movedProfile(f, [au * (1 - k), av * (1 - k)], k);
  if (f.kind === 'combo') return { ...f, parts: f.parts.map((part) => ({ ...part, profile: scaledProfile(part.profile, k, [au, av]) })) };
  if (f.pts) return { ...f, pts: f.pts.map(at), ...(f.bulges ? { bulges: f.bulges.map((bulge) => bulge * k) } : {}) };
  const [cx, cy] = at([f.cx, f.cy]);
  if (f.kind === 'rect') return { ...f, cx, cy, w: f.w * k, h: f.h * k };
  if (f.kind === 'circle') return { ...f, cx, cy, r: f.r * k, ...(f.ry ? { ry: f.ry * k } : {}) };
  return { ...f, cx, cy, ...(f.size ? { size: f.size * k } : {}) };
}

// How far a side beside the Revolve axis can bow: no further than the axis and the bed let it.
export function bulgeBeside(from, to, bulge) {
  const inside = (h) => sidePoints(from, to, h).every((p) => p[0] > -1e-9 && p[1] > -1e-9);
  if (!bulge || inside(bulge)) return bulge;
  let low = 0;
  for (let k = 0, high = bulge; k < 14; k++) {
    const mid = (low + high) / 2;
    if (inside(mid)) low = mid;
    else high = mid;
  }
  return low;
}

// ---------- Reshaping a drawing by its knobs ----------

// The corners of a box [min x, min y, max x, max y], counterclockwise from its low corner, and
// the middles of its sides, each after the corner of the same number.
const boxCorners = (box) => [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
const between = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

// The knobs a drawing is reshaped by: [{ id, at: [u, v], side }], corners before sides so that
// corners are kept where knobs crowd. A rectangle has one on each corner (c) and each side (s); a
// circle or an ellipse four on its rim (e); a polygon one on each corner (p) and one on each side
// to bend it by (b), and so has a line of straight sides and arcs, which has no side from its last
// point back to its first unless it is closed. Any other drawing is scaled by the corners of the
// box around it (z): box is that box, or null when it has no outline.
const cornered = (f) => f.kind === 'poly' || (f.kind === 'line' && !(f.runs && f.runs.length));
const sidesOf = (f) => (f.kind === 'line' && !f.closed ? f.pts.length - 1 : f.pts.length);
export function profileKnobs(f, box = null) {
  if (f.kind === 'rect') {
    const corners = outline2d(f);
    return [...corners.map((at, i) => ({ id: `c${i}`, at })), ...corners.map((at, i) => ({ id: `s${i}`, at: between(at, corners[(i + 1) % 4]), side: true }))];
  }
  if (f.kind === 'circle') {
    const ry = f.ry || f.r;
    return leaning(f, [[f.r, 0], [0, ry], [-f.r, 0], [0, -ry]]).map((at, i) => ({ id: `e${i}`, at }));
  }
  if (cornered(f)) {
    const n = f.pts.length;
    const bends = f.pts.slice(0, sidesOf(f)).map((a, i) => {
      const b = f.pts[(i + 1) % n];
      const bulge = (f.bulges && f.bulges[i]) || 0;
      const chord = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const mid = between(a, b);
      return { id: `b${i}`, at: [mid[0] + ((b[1] - a[1]) / chord) * bulge, mid[1] - ((b[0] - a[0]) / chord) * bulge], side: true };
    });
    return [...f.pts.map((at, i) => ({ id: `p${i}`, at })), ...bends];
  }
  if (!box) return [];
  return boxCorners(box).map((at, i) => ({ id: `z${i}`, at }));
}

// The same for a rectangle or an ellipse that has been turned: worked out along its own sides, and
// turned back. Its sizes go in Snap steps, as its sides are off the grid.
function turnedKnobChange(f, id, to, { step, beside, even }) {
  const own = spin([to[0] - f.cx, to[1] - f.cy], -f.angle);
  if (f.kind === 'circle') {
    const change = knobChange({ ...f, cx: 0, cy: 0, angle: undefined }, id, own, { step, even });
    if (!change || !even) return change && { patch: change.patch };
    // A circle has no angle.
    const round = { cx: f.cx, cy: f.cy, r: change.patch.r };
    const { cy, r } = beside ? axisShape({ kind: 'circle', ...round }) : round;
    return { patch: { ...(cy === f.cy ? {} : { cy }), r, ry: undefined, angle: undefined } };
  }
  const i = Number(id.slice(1));
  const moved = id[0] === 's' ? [i] : [[0, 3], [0, 1], [2, 1], [2, 3]][i];
  // Measured from the sides that stay, so that its width and height are what snaps.
  const still = [moved.includes(1) ? -f.w / 2 : moved.includes(3) ? f.w / 2 : 0, moved.includes(2) ? -f.h / 2 : moved.includes(0) ? f.h / 2 : 0];
  const change = knobChange({ kind: 'rect', cx: -still[0], cy: -still[1], w: f.w, h: f.h }, id, [own[0] - still[0], own[1] - still[1]], { step, even });
  if (!change) return null;
  const { cx, cy, w, h } = change.patch;
  const next = { ...f, w, h };
  [[next.cx, next.cy]] = leaning(f, [[cx + still[0], cy + still[1]]]);
  const clear = beside ? clearOfAxis(outline2d(f), outline2d(next)) : [0, 0];
  return { patch: { cx: next.cx + clear[0], cy: next.cy + clear[1], w, h } };
}

// A polygon's corners made regular: as many of them, evenly round the middle the polygon has, going
// round the same way, with corner i at a point, or no nearer the middle than least. low: the least either coordinate can
// be. Beside the Revolve axis that is 0, and a polygon that would cross the axis or the bed is
// moved clear of it, keeping its size.
function regularPoints(pts, i, to, least, low) {
  const [cx, cy] = profileCenter({ kind: 'poly', pts });
  const away = Math.hypot(to[0] - cx, to[1] - cy);
  const from = away > 1e-6 ? to : pts[i]; // a corner dragged onto the middle keeps its direction
  const start = Math.atan2(from[1] - cy, from[0] - cx);
  const r = Math.max(least, away);
  const turn = ((polygonArea(pts) < 0 ? -2 : 2) * Math.PI) / pts.length;
  const out = pts.map((_, k) => (k === i && away >= least ? to : [cx + r * Math.cos(start + (k - i) * turn), cy + r * Math.sin(start + (k - i) * turn)]));
  const clear = [0, 1].map((c) => Math.max(0, low - Math.min(...out.map((p) => p[c]))));
  return clear.some(Boolean) ? out.map((p) => p.map((value, c) => Math.max(low, value + clear[c]))) : out;
}

// What dragging a knob to a point makes of a drawing's profile: { patch }, what is new in it;
// { scale: { k, about } }, for a drawing that is scaled; { crossed: true } where its outline
// would cross itself; or null where nothing changes. step: the Snap step. beside: it is beside
// the Revolve axis, and stays on its side of the axis and above the bed. box: see profileKnobs.
// even: a rectangle is kept square and an ellipse made a circle, as Shift does while one is drawn,
// and dragging a corner of a polygon makes the polygon regular.
export function knobChange(f, id, to, { step = 0, beside = false, box = null, even = false } = {}) {
  const i = Number(id.slice(1));
  const low = beside ? 0 : -Infinity;
  const snapped = [Math.max(low, snapTo(to[0], step)), Math.max(low, snapTo(to[1], step))];
  const least = Math.max(0.1, step); // nothing is dragged smaller than a Snap step
  if (f.angle && (f.kind === 'rect' || f.ry)) return turnedKnobChange(f, id, to, { step, beside, even });
  if (f.kind === 'rect') {
    // Its sides: bottom, right, top and left. A corner moves the two sides that meet at it.
    const sides = [f.cy - f.h / 2, f.cx + f.w / 2, f.cy + f.h / 2, f.cx - f.w / 2];
    const moved = id[0] === 's' ? [i] : [[0, 3], [0, 1], [2, 1], [2, 3]][i];
    for (const k of moved) {
      const across = sides[(k + 2) % 4];
      const wanted = snapped[k % 2 ? 0 : 1];
      sides[k] = k === 1 || k === 2 ? Math.max(across + least, wanted) : Math.min(across - least, wanted);
    }
    if (even) {
      // A square, as big as the longer of the two sides the knob has made. A corner keeps the
      // corner across from it where it is; a side keeps the middle of the sides beside it.
      // Beside the Revolve axis a corner's square stops at the axis and the bed, and a side's is
      // moved clear of them.
      const [w, h] = [sides[1] - sides[3], sides[2] - sides[0]];
      if (id[0] === 'c') {
        const [level, upright] = moved;
        const side = Math.min(Math.max(w, h), level === 0 ? sides[2] - low : Infinity, upright === 3 ? sides[1] - low : Infinity);
        sides[level] = level === 2 ? sides[0] + side : sides[2] - side;
        sides[upright] = upright === 1 ? sides[3] + side : sides[1] - side;
      } else if (i % 2 === 0) {
        const mid = Math.max(low + h / 2, (sides[1] + sides[3]) / 2);
        [sides[3], sides[1]] = [mid - h / 2, mid + h / 2];
      } else {
        const mid = Math.max(low + w / 2, (sides[0] + sides[2]) / 2);
        [sides[0], sides[2]] = [mid - w / 2, mid + w / 2];
      }
    }
    const next = { cx: (sides[1] + sides[3]) / 2, cy: (sides[0] + sides[2]) / 2, w: sides[1] - sides[3], h: sides[2] - sides[0] };
    return ['cx', 'cy', 'w', 'h'].some((name) => Math.abs(next[name] - f[name]) > 1e-9) ? { patch: next } : null;
  }
  if (f.kind === 'circle') {
    // An ellipse is as wide, or as tall, as the knob is from its center; a circle as far.
    const away = f.ry ? Math.abs(to[i % 2] - (i % 2 ? f.cy : f.cx)) : Math.hypot(to[0] - f.cx, to[1] - f.cy);
    const size = Math.max(least, snapTo(away, step));
    // An ellipse made a circle is one: it has the one radius. Beside the Revolve axis it is kept as
    // one drawn there is.
    if (even && f.ry) {
      const { cy, r } = beside ? axisShape({ ...f, r: size, ry: undefined }) : { cy: f.cy, r: size };
      return { patch: { ...(cy === f.cy ? {} : { cy }), r, ry: undefined } };
    }
    const name = f.ry && i % 2 ? 'ry' : 'r';
    return Math.abs(size - f[name]) > 1e-9 ? { patch: { [name]: size } } : null;
  }
  if (cornered(f)) {
    const n = f.pts.length;
    const sides = sidesOf(f);
    let pts = f.pts;
    const bulges = f.pts.map((_, k) => (k < sides && f.bulges && f.bulges[k]) || 0);
    const chord = (k) => Math.hypot(pts[(k + 1) % n][0] - pts[k][0], pts[(k + 1) % n][1] - pts[k][1]);
    if (id[0] === 'p' && even && f.kind === 'poly' && n > 2) {
      const regular = regularPoints(f.pts, i, snapped, least, low);
      const same = !bulges.some(Boolean) && regular.every((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]) < 1e-9);
      return same ? null : { patch: { pts: regular, bulges: undefined } };
    }
    if (id[0] === 'p') {
      if (snapped[0] === f.pts[i][0] && snapped[1] === f.pts[i][1]) return null;
      pts = f.pts.map((p, k) => (k === i ? snapped : p));
      // The sides that meet at the corner stay arcs of no more than a half circle.
      for (const k of [(i + n - 1) % n, i].filter((side) => side < sides)) {
        if (chord(k) < least) return { crossed: true };
        bulges[k] = Math.max(-chord(k) / 2, Math.min(chord(k) / 2, bulges[k]));
        if (beside) bulges[k] = bulgeBeside(pts[k], pts[(k + 1) % n], bulges[k]);
      }
    } else {
      const [a, b] = [pts[i], pts[(i + 1) % n]];
      const length = chord(i);
      const mid = between(a, b);
      const pull = ((to[0] - mid[0]) * (b[1] - a[1]) - (to[1] - mid[1]) * (b[0] - a[0])) / length;
      const half = Math.max(-length / 2, Math.min(length / 2, snapTo(pull, step)));
      const bulge = beside ? bulgeBeside(a, b, half) : half;
      if (bulge === bulges[i]) return null;
      bulges[i] = bulge;
    }
    const patch = { pts, bulges: bulges.some(Boolean) ? bulges : undefined };
    const outline = outline2d({ ...f, ...patch });
    if (f.kind === 'line') return crossesItself(outline, Boolean(f.closed)) ? { crossed: true } : { patch };
    return crossesItself(outline) || Math.abs(polygonArea(outline)) < 1e-6 ? { crossed: true } : { patch };
  }
  if (id[0] !== 'z' || !box) return null;
  // The opposite corner of the box stays where it is, and the box keeps its proportions.
  const corners = boxCorners(box);
  const about = corners[(i + 2) % 4];
  const diagonal = [corners[i][0] - about[0], corners[i][1] - about[1]];
  const along = ((to[0] - about[0]) * diagonal[0] + (to[1] - about[1]) * diagonal[1]) / (diagonal[0] ** 2 + diagonal[1] ** 2 || 1);
  const size = Math.max(box[2] - box[0], box[3] - box[1]);
  if (size < 1e-9) return null;
  const k = Math.max(Math.min(1, size), snapTo(Math.max(0, along) * size, step)) / size;
  return Math.abs(k - 1) > 1e-9 ? { scale: { k, about } } : null;
}

// Drawings combined into one: { kind: 'combo', op, parts: [{ profile, wall }] }, where op is
// merge, subtract or intersect and the first part takes each of the others in turn. All are in
// the same plane's coordinates.

// The text in a drawing, on its own or among the drawings combined into it: each one's profile.
export function textsIn(profile) {
  if (profile.kind === 'text') return [profile];
  return profile.kind === 'combo' ? profile.parts.flatMap((part) => textsIn(part.profile)) : [];
}

// What a profile is made of, for telling when its fields change: its kinds, and which sides bow.
export function profileShape(f) {
  if (f.kind === 'combo') return `${f.op}(${f.parts.map((part) => `${profileShape(part.profile)}${part.wall ? 'w' : ''}`).join(',')})`;
  return `${f.kind}${f.ry ? 'e' : ''}${f.closed ? 'c' : ''}${(f.bulges || []).map((bulge) => (bulge ? 1 : 0)).join('')}`;
}

// The middle of a drawing: of a combined one, the middle of the box around what it comes to.
export function sketchCenter(sketch) {
  if (sketch.profile.kind !== 'combo') return profileCenter(sketch.profile);
  const rim = rimOf(sketch);
  if (!rim.length) return profileCenter(sketch.profile);
  const box = box2d(rim);
  return [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
}

export function profileCenter(profile) {
  if (profile.kind === 'rect' || profile.kind === 'circle' || profile.kind === 'text') return [profile.cx, profile.cy];
  if (profile.kind === 'combo') return profileCenter(profile.parts[0].profile);
  if (profile.kind === 'shape' || profile.kind === 'line') {
    const box = box2d(profile.kind === 'line' ? outline2d(profile) : profile.parts.flatMap((part) => loopPoints(part.outer)));
    return [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  }
  let area = 0;
  let cx = 0;
  let cy = 0;
  const pts = profile.pts;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const k = x0 * y1 - x1 * y0;
    area += k;
    cx += (x0 + x1) * k;
    cy += (y0 + y1) * k;
  }
  return Math.abs(area) < 1e-9 ? pts[0] : [cx / (3 * area), cy / (3 * area)];
}

export function polygonArea(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) area += pts[i][0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * pts[i][1];
  return area / 2;
}

// Whether a point is inside a closed outline.
export function pointInside([x, y], pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// The areas of a drawing to test points against: its parts, or its outline where it has none, each
// loop with the box round it, and the box round them all. Worked out once for each drawing, which
// never changes.
const areasFound = new WeakMap();
function areasOf(sketch) {
  let found = areasFound.get(sketch);
  if (!found) {
    const parts = partsOf(sketch);
    const loop = (pts) => ({ pts, box: box2d(pts) });
    const areas = (parts.length ? parts : [{ outer: outline2d(sketch.profile), holes: [] }]).map(({ outer, holes }) => ({ outer: loop(outer), holes: holes.map(loop) }));
    const boxes = areas.map(({ outer }) => outer.box);
    const box = [0, 1].map((k) => Math.min(...boxes.map((b) => b[k]))).concat([2, 3].map((k) => Math.max(...boxes.map((b) => b[k]))));
    const size = areas.reduce((sum, { outer }) => sum + Math.abs(polygonArea(outer.pts)), 0);
    found = { areas, box, size };
    areasFound.set(sketch, found);
  }
  return found;
}

// Whether a point, in a drawing's own plane, is inside one of its areas and not in a hole of it.
function insideAreas([x, y], areas) {
  const inside = ({ pts, box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && pointInside([x, y], pts);
  return areas.some(({ outer, holes }) => inside(outer) && !holes.some(inside));
}

// Which points of a grid, n by n in the middles of its cells over a box, are inside areas, as
// insideAreas says of each: a 1 for each, row by row. Every side of an outline is gone over once,
// where asking of each point goes over all of them every time.
function gridInside(areas, box, n) {
  const [w, h] = [(box[2] - box[0]) / n, (box[3] - box[1]) / n];
  const all = new Uint8Array(n * n);
  const fill = ({ pts }) => {
    // turns[j * n + i]: sides crossed just right of point i of row j. A point is inside where an odd
    // number of sides cross its row to its right.
    const turns = new Uint8Array(n * n);
    for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
      const [xa, ya] = pts[a];
      const [xb, yb] = pts[b];
      if (ya === yb) continue;
      // A row either side of those the side should cross is tried too, for what rounding leaves.
      const from = Math.max(0, Math.floor((Math.min(ya, yb) - box[1]) / h - 0.5));
      const to = Math.min(n - 1, Math.ceil((Math.max(ya, yb) - box[1]) / h - 0.5));
      for (let j = from; j <= to; j++) {
        const y = box[1] + (j + 0.5) * h;
        if ((ya > y) === (yb > y)) continue;
        const x = ((xb - xa) * (y - ya)) / (yb - ya) + xa;
        const i = Math.min(n, Math.ceil((x - box[0]) / w - 0.5)) - 1; // the last point left of it
        if (i >= 0) turns[j * n + i] ^= 1;
      }
    }
    for (let j = 0; j < n; j++) for (let i = n - 2; i >= 0; i--) turns[j * n + i] ^= turns[j * n + i + 1];
    return turns;
  };
  const meets = ({ box: b }) => b[0] <= box[2] && b[2] >= box[0] && b[1] <= box[3] && b[3] >= box[1];
  for (const { outer, holes } of areas) {
    if (!meets(outer)) continue;
    const mine = fill(outer);
    for (const hole of holes) if (meets(hole)) fill(hole).forEach((one, i) => { if (one) mine[i] = 0; });
    mine.forEach((one, i) => { if (one) all[i] = 1; });
  }
  return all;
}

// How much of drawing `top` drawing `k` covers, as a share of the box round top (0 to 1), or null
// when k is not on top's flat surface. Points on a grid over top's box are tested in both; a
// touch too small for the grid still counts, a little, where a corner of one is inside the other.
// Kept for each two drawings, as the Loft button asks at every change of the view or the selection.
const sharesFound = new WeakMap();
export function overlapShare(top, k) {
  if (!sharesFound.has(top)) sharesFound.set(top, new WeakMap());
  const found = sharesFound.get(top);
  if (!found.has(k)) found.set(k, shareOf(top, k));
  return found.get(k);
}
function shareOf(top, k, n = 48) {
  const shift = planeShift(k.plane, top.plane); // top's origin in k's plane
  if (!shift) return null;
  const { areas: mine, box } = areasOf(top);
  const { areas: theirs, box: far } = areasOf(k);
  // Top's box in k's plane. Boxes that do not meet: no overlap, without testing points.
  const there = box.map((value, i) => value + shift[i % 2]);
  if (there[0] > far[2] + 1e-6 || there[2] < far[0] - 1e-6 || there[1] > far[3] + 1e-6 || there[3] < far[1] - 1e-6) return 0;
  const inMine = gridInside(mine, box, n);
  const hits = gridInside(theirs, there, n).reduce((sum, one, i) => sum + (one & inMine[i]), 0);
  if (hits) return hits / (n * n);
  const touch = mine.some(({ outer }) => outer.pts.some(([x, y]) => insideAreas([x + shift[0], y + shift[1]], theirs)))
    || theirs.some(({ outer }) => outer.pts.some(([x, y]) => insideAreas([x - shift[0], y - shift[1]], mine)));
  return touch ? 1e-6 : 0;
}

// Which of the drawings `others` drawing `top` is lofted up from when it is the only one
// selected: the one it overlaps most, on its own flat surface; of two that overlap it as much,
// the smaller (the one nearer under it). Null when none overlaps it.
export function drawingUnder(top, others) {
  let best = null;
  for (const k of others) {
    const share = overlapShare(top, k);
    if (!share) continue;
    const { size } = areasOf(k);
    if (!best || share > best.share + 1e-9 || (Math.abs(share - best.share) <= 1e-9 && size < best.size)) best = { k, share, size };
  }
  return best ? best.k : null;
}

function segmentsCross(a, b, c, d) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = side(a, b, c);
  const d2 = side(a, b, d);
  const d3 = side(c, d, a);
  const d4 = side(c, d, b);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

// Whether an outline crosses itself, which cannot be pulled into a solid, nor swept along. An
// open one (closed false) has no side from its last point back to its first.
export function crossesItself(pts, closed = true) {
  const n = pts.length;
  const sides = closed ? n : n - 1;
  for (let i = 0; i < sides; i++) {
    for (let j = i + 2; j < sides; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
}

export function profileLabel(profile) {
  if (profile.kind === 'rect') return `${U.len(profile.w)} × ${U.length(profile.h)}`;
  if (profile.kind === 'circle') return profile.ry && profile.ry !== profile.r ? `${U.len(profile.r * 2)} × ${U.length(profile.ry * 2)}` : `⌀ ${U.length(profile.r * 2)}`;
  if (profile.kind === 'poly') return `${profile.pts.length} corners`;
  if (profile.kind === 'line') return U.length(pathLength(outline2d(profile), Boolean(profile.closed)), 1);
  if (profile.kind === 'text') return profile.text;
  if (profile.kind === 'combo') return '';
  const box = box2d(profile.kind === 'shape' ? profile.parts.flatMap((part) => loopPoints(part.outer)) : profile.pts);
  return `${U.len(box[2] - box[0], 1)} × ${U.length(box[3] - box[1], 1)}`;
}

// A rectangle, circle or ellipse drawn beside the Revolve axis (at u = 0, with the bed at v = 0),
// kept on its own side of the axis and above the bed: a round shape is no wider than the axis
// lets it be, and is lifted to stand on the bed.
export function axisShape(profile) {
  if (profile.kind !== 'circle') return profile;
  const round = !profile.ry || profile.ry === profile.r;
  const r = profile.cx > 0 ? Math.min(profile.r, profile.cx) : profile.r;
  const ry = round ? r : profile.ry;
  return { kind: 'circle', cx: profile.cx, cy: Math.max(profile.cy, ry), r, ...(round ? {} : { ry }) };
}

// An outline drawn beside the Revolve axis, as [distance from the axis, height], closed into a
// drawing: one whose two ends are level is closed straight across; any other is joined to the
// axis at each end that is off it, and closed along the axis.
export function joinedToAxis({ pts, runs = [], bulges = [] }) {
  const first = pts[0];
  const last = pts[pts.length - 1];
  const out = pts.slice();
  if (Math.abs(first[1] - last[1]) > 1e-6) {
    if (last[0] > 1e-9) out.push([0, last[1]]);
    if (first[0] > 1e-9) out.push([0, first[1]]);
  }
  return { pts: out, runs, bulges: out.map((_, i) => bulges[i] || 0) };
}

// How far a drawing beside the Revolve axis is from it: a circle or an ellipse from its center, as
// the ring it makes is measured, and any other shape from its nearest point.
export function fromAxis(profile) {
  if (profile.kind === 'circle') return profile.cx;
  const pts = outline2d(profile);
  return pts.length ? Math.min(...pts.map((p) => p[0])) : 0;
}

// The outline of such a shape, to show while it is drawn: { pts, bulges }, as [distance from the
// axis, height]. A shape on the axis is half an outline, from the axis back to it; one clear of
// the axis is a ring, whose first point comes again at its end.
export function spunOutline(profile) {
  if (profile.kind === 'rect') {
    const [u0, u1] = [Math.max(0, profile.cx - profile.w / 2), profile.cx + profile.w / 2];
    const [v0, v1] = [profile.cy - profile.h / 2, profile.cy + profile.h / 2];
    const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    return { pts: u0 < 1e-9 ? pts : [...pts, pts[0]], bulges: [] };
  }
  const { cx, cy, r } = profile;
  const onAxis = cx < 1e-9;
  if (!profile.ry) {
    return onAxis
      ? { pts: [[0, cy - r], [0, cy + r]], bulges: [r, 0] }
      : { pts: [[cx - r, cy], [cx + r, cy], [cx - r, cy]], bulges: [r, r, 0] };
  }
  const at = (t) => [cx + r * Math.sin(t), cy - profile.ry * Math.cos(t)].map((v) => Math.round(v * 1000) / 1000);
  return onAxis
    ? { pts: Array.from({ length: 25 }, (_, k) => (k % 24 ? at((k / 24) * Math.PI) : [0, cy + (k ? 1 : -1) * profile.ry])), bulges: [] }
    : { pts: Array.from({ length: 33 }, (_, k) => at(((k % 32) / 32) * 2 * Math.PI)), bulges: [] };
}

// ---------- Freehand strokes ----------

export function pathLength(pts, closed) {
  let total = 0;
  for (let i = 0; i + 1 < pts.length || (closed && i < pts.length); i++) {
    const next = pts[(i + 1) % pts.length];
    total += Math.hypot(next[0] - pts[i][0], next[1] - pts[i][1]);
  }
  return total;
}

// n points evenly spaced along a path; a closed path is walked all the way round to its start.
function evenly(pts, n, closed) {
  const path = closed ? [...pts, pts[0]] : pts;
  const at = [0];
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = at[at.length - 1];
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const s = (k / (closed ? n : n - 1)) * total;
    while (j < path.length - 2 && at[j + 1] < s) j++;
    const span = at[j + 1] - at[j];
    const t = span > 0 ? Math.min(1, (s - at[j]) / span) : 0;
    out.push([path[j][0] + (path[j + 1][0] - path[j][0]) * t, path[j][1] + (path[j + 1][1] - path[j][1]) * t]);
  }
  return out;
}

// The arc through a stroke's two ends that stays nearest its points: how far it bulges at its
// middle, to the right of the way along the stroke, and the furthest any point is from it.
export function fitArc(raw) {
  const a = raw[0], b = raw[raw.length - 1];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const chord = Math.hypot(dx, dy);
  if (!chord) return { bulge: 0, miss: 0 };
  const right = [dy / chord, -dx / chord];
  const samples = evenly(raw, 33, false);
  const peak = samples.reduce((most, [x, y]) => {
    const offset = (x - a[0]) * right[0] + (y - a[1]) * right[1];
    return Math.abs(offset) > Math.abs(most) ? offset : most;
  }, 0);
  const missAt = (bulge) => {
    const arc = arcOf(a, b, bulge);
    return Math.max(...samples.map(([x, y]) => (arc
      ? Math.abs(Math.hypot(x - arc.center[0], y - arc.center[1]) - arc.radius)
      : Math.abs((x - a[0]) * right[0] + (y - a[1]) * right[1]))));
  };
  // A hand-drawn curve is seldom highest at its middle, so bulges a little short of its peak and a
  // little past it are tried, never more than a half circle.
  const way = Math.sign(peak) || 1;
  const most = Math.min(Math.abs(peak) * 1.15, chord / 2);
  let low = Math.min(Math.abs(peak) * 0.5, most);
  let high = most;
  for (let k = 0; k < 40; k++) {
    const third = (high - low) / 3;
    if (missAt(way * (low + third)) < missAt(way * (high - third))) high -= third;
    else low += third;
  }
  const bulge = way * (low + high) / 2;
  return { bulge, miss: missAt(bulge) };
}

// What a stroke held at its end is meant to be: a straight side (bulge 0) or an arc that bows one
// way. Loops, strokes that double back and bends both ways are neither, and stay as drawn (null).
// A hand-drawn line wanders, so a stroke is straight unless it bows by more than about 7% of its
// length; a hand-drawn curve is no true arc, so it may stray from one by 8% of its length, which
// a square corner drawn in one stroke still does not.
export function strokeShape(raw, px) {
  const a = raw[0], b = raw[raw.length - 1];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const chord = Math.hypot(dx, dy);
  if (chord < 24 * px || pathLength(raw) > chord * 1.8) return null;
  const right = [dy / chord, -dx / chord];
  const samples = evenly(raw, 33, false);
  const offsets = samples.map(([x, y]) => (x - a[0]) * right[0] + (y - a[1]) * right[1]);
  const slack = Math.max(3 * px, chord * 0.035);
  let furthest = 0;
  for (const [x, y] of samples) {
    const along = ((x - a[0]) * dx + (y - a[1]) * dy) / chord;
    if (along < furthest - slack || along > chord + slack) return null;
    furthest = Math.max(furthest, along);
  }
  const peak = offsets.reduce((most, v) => (Math.abs(v) > Math.abs(most) ? v : most), 0);
  const straight = Math.max(6 * px, chord * 0.07);
  if (Math.abs(peak) <= straight) return { a, b, right, chord, bulge: 0 };
  // An arc bows one way only.
  if (Math.max(...offsets.map((v) => -Math.sign(peak) * v)) > straight) return null;
  const fit = fitArc(raw);
  if (fit.miss > Math.max(5 * px, chord * 0.08)) return null;
  return { a, b, right, chord, bulge: fit.bulge };
}

// A curve's points with its far end moved to `to`: the last third give way, the nearer the end
// the more, so the curve stays smooth.
export function endAt(pts, to) {
  const n = pts.length;
  const from = Math.floor((n - 1) * 2 / 3);
  const d = [to[0] - pts[n - 1][0], to[1] - pts[n - 1][1]];
  return pts.map((p, i) => {
    if (i <= from) return p;
    const t = (i - from) / (n - 1 - from);
    const w = t * t * (3 - 2 * t);
    return i === n - 1 ? to : [p[0] + d[0] * w, p[1] + d[1] * w];
  });
}

// A stroke drawn by hand as a smooth outline: its jitter is rounded off and its points are spaced
// about `step` apart, which is what the kernel's curves want. An open stroke keeps its two ends.
export function tidyStroke(raw, closed, step) {
  const total = pathLength(raw, closed);
  if (!(total > step * 2)) return null;
  let pts = evenly(raw, Math.max(24, Math.min(600, Math.round((total / step) * 3))), closed);
  // Pulling each point toward its neighbors alone would shrink the outline, so every pull is
  // followed by a slightly larger push back, which keeps its size.
  for (let pass = 0; pass < 8; pass++) {
    const pull = pass % 2 ? -0.53 : 0.5;
    pts = pts.map((p, i) => {
      if (!closed && (i === 0 || i === pts.length - 1)) return p;
      const a = pts[(i - 1 + pts.length) % pts.length];
      const b = pts[(i + 1) % pts.length];
      return [p[0] + pull * ((a[0] + b[0]) / 2 - p[0]), p[1] + pull * ((a[1] + b[1]) / 2 - p[1])];
    });
  }
  const count = Math.round(pathLength(pts, closed) / step);
  return evenly(pts, closed ? Math.max(12, Math.min(64, count)) : Math.max(6, Math.min(48, count + 1)), closed)
    .map((p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000]);
}

// A loop drawn in one stroke rarely ends where it began: it stops short, or runs on past. Where
// its end runs across its beginning the loop is cut there; failing that, it ends where it comes
// back within `reach` of its start. Returns the loop, or null for a stroke that is not one.
export function trimLoop(raw, reach) {
  const pts = raw.length > 240 ? evenly(raw, 240, false) : raw;
  const n = pts.length;
  if (n < 8) return null;
  const third = Math.floor(n / 3);
  for (let j = n - 1 - third; j + 1 < n; j++) {
    for (let i = 0; i < third; i++) {
      if (!segmentsCross(pts[i], pts[i + 1], pts[j], pts[j + 1])) continue;
      const [a, b, c, d] = [pts[i], pts[i + 1], pts[j], pts[j + 1]];
      const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / ((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]));
      return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...pts.slice(i + 1, j + 1)];
    }
  }
  const fromStart = (p) => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]);
  if (!pts.some((p) => fromStart(p) > reach * 3)) return null;
  let end = -1;
  let nearest = reach;
  for (let j = n - third; j < n; j++) {
    if (fromStart(pts[j]) >= nearest) continue;
    nearest = fromStart(pts[j]);
    end = j;
  }
  return end < 0 ? null : pts.slice(0, end + 1);
}
