/* PanPhy3D geometry helpers that need no kernel: drawing planes, flat outlines, and reading a
   display mesh (see kernel-core.js for its layout). Points are [x, y, z] arrays in millimeters. */

import * as U from './units.js?v=20261221d';

export const GROUND = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vec = { sub, add, mul, dot, cross, len, unit };

// Numbers for display: up to two decimals, no trailing zeros, no negative zero.
export function fmt(value, digits = 2) {
  const rounded = Number(value.toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

// The number typed in a field, or NaN for what is not one, such as 3/8, of which only the 3 would
// count. A decimal comma, a power of ten (1e3) and a unit after the number are taken.
// A comma between groups of three digits (1,000 or 1,234.5) is one that marks off thousands, for a
// reader whose language writes a decimal point: taken for a decimal comma, 1,000 was 1. For a
// reader who writes a decimal comma (decimalComma: by the browser's language), 1,000 stays 1.
const writesComma = (() => {
  try {
    return new Intl.NumberFormat().formatToParts(1.5).some((part) => part.type === 'decimal' && part.value === ',');
  } catch {
    return false;
  }
})();
export function typedNumber(text, decimalComma = writesComma) {
  let typed = text.replace('\u2212', '-');
  if (!decimalComma && /^\s*[+-]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d*)?(?:\s|[a-z°%"]|$)/i.test(typed)) typed = typed.replace(/,/g, '');
  const [, number] = /^\s*([+-]?(?:\d+[.,]?\d*|[.,]\d+)(?:e[+-]?\d+)?)\s*(?:mm|in|°|%|")?\s*$/i.exec(typed) || [];
  return number === undefined ? NaN : Number(number.replace(',', '.'));
}

// A value typed just outside a range whose ends were shown rounded to a step: the end itself.
export function withinShown(value, min, max, step) {
  const near = step * 0.5 + 1e-9;
  return value < min && value >= min - near ? min : value > max && value <= max + near ? max : value;
}

export function snapTo(value, step) {
  return step > 0 ? Math.round(value / step) * step : Math.round(value * 100) / 100;
}

// Where the copies of a grid go (Repeat), as [dx, dy] moves from the original, which stays in the
// first place: row by row toward +Y, each row toward +X. Staggered, every other row (the second,
// fourth, ...) is moved half a step along X, as bricks or the rings of a chainmail sheet are.
export function gridSteps(cols, rows, stepX, stepY, staggered = false) {
  const moves = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (r || c) moves.push([c * stepX + (staggered && r % 2 ? stepX / 2 : 0), r * stepY]);
  }
  return moves;
}

// How many steps (a vector) a copy made at a point goes from it: the fewest, at least one, that
// leave it on none of the points already taken, so that copies pasted again land side by side.
export function clearSteps(point, step, taken) {
  let n = 1;
  while (taken.some((one) => len(sub(one, add(point, mul(step, n)))) < 0.01)) n++;
  return n;
}

// ---------- Drawing planes ----------

// The plane through a point with a normal. Its origin is the point of the plane nearest the world
// origin and its x axis is level, so a snapped drawing lands on whole millimeters of the world.
export function planeFrom(point, normal) {
  const n = unit(unit(normal).map((value) => Math.round(value * 1e6) / 1e6));
  const level = Math.abs(n[2]) > 0.999 ? [1, 0, 0] : unit(cross([0, 0, 1], n));
  return { o: mul(n, Math.round(dot(n, point) * 1e5) / 1e5), x: level, n };
}

function planeY(plane) {
  return cross(plane.n, plane.x);
}

export function toPlane(plane, point) {
  const d = sub(point, plane.o);
  return [dot(d, plane.x), dot(d, planeY(plane))];
}

export function fromPlane(plane, u, v) {
  return add(plane.o, add(mul(plane.x, u), mul(planeY(plane), v)));
}

// Where the origin of plane b is in plane a's own coordinates, when the two are one flat surface
// read the same way round (so a drawing on b is one on a, slid that far); null when they are not.
export function planeShift(a, b) {
  const same = dot(a.n, b.n) > 1 - 1e-9 && dot(a.x, b.x) > 1 - 1e-9 && Math.abs(dot(sub(b.o, a.o), a.n)) < 1e-4;
  return same ? toPlane(a, b.o).map((value) => Math.round(value * 1e6) / 1e6 + 0) : null;
}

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
// in kernel-core.js); one curve all the way round begins at its first point.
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

// ---------- Reading a display mesh ----------

// The seam of a round face has that one face on both sides: it is not an edge to show or pick.
export function isSeam(mesh, edge) {
  return mesh.edgeFaces[edge * 2 + 1] === -1 || mesh.edgeGroups[edge * 2 + 1] < 2;
}

// Whether a mesh has any edge to the eye: a ball or a torus has only seams.
export function hasEdges(mesh) {
  for (let e = 0; e < mesh.edgeGroups.length / 2; e++) if (!isSeam(mesh, e)) return true;
  return false;
}

const at = (array, i) => [array[i * 3], array[i * 3 + 1], array[i * 3 + 2]];

// A thread's outline, as the distance from the axis at each height z, with a crest at z = 0, for
// making a threaded rod or hole (threadedRod in kernel-core.js) and drawing one. PanPhy3D's own
// thread is a point-out triangle wire wide along the axis with 45° sides, as deep as half its
// width. iso is the basic profile of ISO 68-1, a metric bolt's and nut's: 60° sides, a flat
// crest pitch/8 wide at the diameter and a flat root pitch/4 wide, 5/16 √3 pitch deep. grow moves
// the outline that much out square to itself (a hole's clearance), or in for a negative one (a rod
// made to take a metal nut). breaks: the heights in [0, pitch] where it turns a corner, its ends
// included; between two, it is flat or straight. low and high: its least and greatest distance.
export function threadProfile({ dia, pitch, wire = 0, iso = false, grow = 0 }) {
  const half = pitch / 2;
  let reachAt;
  let corners;
  if (iso) {
    const root3 = Math.sqrt(3);
    const [top, bottom, crest] = [dia / 2, dia / 2 - (5 * root3 * pitch) / 16, pitch / 16];
    reachAt = (u) => Math.min(top + grow, Math.max(bottom + grow, top + 2 * grow - (u - crest) * root3));
    corners = [crest + grow / root3, (3 * pitch) / 8 + grow / root3];
  } else {
    const core = dia / 2 - wire / 2 + grow;
    const tooth = wire / 2 + grow * (Math.SQRT2 - 1);
    reachAt = (u) => core + Math.max(0, tooth - u);
    corners = [tooth];
  }
  const inner = corners.filter((u) => u > 1e-9 && u < half - 1e-9);
  // Its root is flat across the middle of the pitch, or its two sides meet there.
  const flatRoot = inner.length > 0 && Math.abs(reachAt(half) - reachAt((inner[inner.length - 1] + half) / 2)) < 1e-12;
  const breaks = [0, ...inner, ...(flatRoot ? [] : [half]), ...inner.map((u) => pitch - u).reverse(), pitch];
  const reach = (z) => {
    const along = ((z % pitch) + pitch) % pitch;
    return reachAt(Math.min(along, pitch - along));
  };
  return { reach, breaks, low: reachAt(half), high: reachAt(0) };
}

// The part that fits a threaded rod or a threaded hole (kind 'tapped'), to print beside it, as
// { kind, p }: for a rod, a block round a hole of its thread, like a nut, as tall as the rod is wide
// and with a wall MATCH_WALL thick round the thread's tips; for a hole, a rod of its thread
// MATCH_REACH longer than the hole is deep, so it can be turned by hand. Each takes clear, the
// clearance a new hole or ISO rod has. Null for anything else.
export const MATCH_WALL = 2.5;
const MATCH_REACH = 10;
export function matchingPart({ kind, p }, clear = 0.2) {
  const iso = Boolean(p.iso);
  if (kind === 'coil' && p.shape === 'triangle' && p.solid) {
    const high = threadProfile({ dia: p.dia, wire: p.wire, pitch: p.pitch, iso, grow: clear }).high;
    return { kind: 'tapped', p: { dia: Math.ceil(2 * (high + MATCH_WALL)), h: Math.max(3, Math.round(p.dia)), thread: p.dia, wire: p.wire, pitch: p.pitch, clear, ...(iso ? { iso } : {}) } };
  }
  if (kind === 'tapped') {
    return { kind: 'coil', p: { dia: p.thread, wire: p.wire, pitch: p.pitch, turns: (p.h + MATCH_REACH) / p.pitch, shape: 'triangle', solid: true, ...(iso ? { iso, clear } : {}) } };
  }
  return null;
}

// A reshaped or imported rod has lost its Coil settings. Recognize a body with two opposed
// flat ends and check that none of its displayed surface projects past the selected cap.
export function isRodEnd(mesh, face) {
  const ends = [];
  for (let f = 0; f < mesh.facePlanar.length; f++) {
    if (mesh.facePlanar[f]) ends.push(f);
    if (ends.length > 2) return false;
  }
  if (ends.length !== 2 || !ends.includes(face)) return false;
  const first = (f) => mesh.indices[mesh.faceGroups[f * 2]];
  const n = at(mesh.normals, first(face));
  const other = ends.find((f) => f !== face);
  if (dot(n, at(mesh.normals, first(other))) > -0.999999) return false;
  const p = mesh.positions;
  const limit = dot(n, at(p, first(face))) + 1e-4;
  for (let i = 0; i < p.length; i += 3) {
    if (p[i] * n[0] + p[i + 1] * n[1] + p[i + 2] * n[2] > limit) return false;
  }
  return true;
}

// A plain round post on its own, such as a circle pulled straight up, which keeps no sizes of its
// own: two flat ends facing apart and one side, every point of which is as far from the line
// through the ends' middles. { base, dir, dia, h }: the middle of one end, the way to the other,
// and its sizes; or null. The middle is the circle through three points far apart on the side.
export function plainCylinder(mesh) {
  const faces = mesh.faceGroups.length / 2;
  if (faces !== 3) return null;
  const ends = [0, 1, 2].filter((f) => mesh.facePlanar[f]);
  if (ends.length !== 2) return null;
  const side = [0, 1, 2].find((f) => !ends.includes(f));
  const corners = (f) => {
    const [start, count] = [mesh.faceGroups[f * 2], mesh.faceGroups[f * 2 + 1]];
    return [...new Set(mesh.indices.slice(start, start + count))].map((i) => at(mesh.positions, i));
  };
  const first = (f) => mesh.indices[mesh.faceGroups[f * 2]];
  const n = at(mesh.normals, first(ends[0]));
  if (dot(n, at(mesh.normals, first(ends[1]))) > -0.99999) return null;
  const dir = unit(mul(n, -1));
  const [bottom, top] = ends.map((f) => dot(at(mesh.positions, first(f)), dir));
  const h = top - bottom;
  // Two directions across the axis, and the side's points in them.
  const e1 = unit(Math.abs(dir[0]) < 0.9 ? cross(dir, [1, 0, 0]) : cross(dir, [0, 1, 0]));
  const e2 = cross(dir, e1);
  const ring = corners(side).map((p) => [dot(p, e1), dot(p, e2), dot(p, dir)]);
  if (!(h > 1e-6) || ring.length < 6) return null;
  const far = (from, list) => list.reduce((best, p) => (Math.hypot(p[0] - from[0], p[1] - from[1]) > Math.hypot(best[0] - from[0], best[1] - from[1]) ? p : best));
  const a = ring[0];
  const b = far(a, ring);
  const off = (p) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  const c = ring.reduce((best, p) => (off(p) > off(best) ? p : best));
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (!(Math.abs(d) > 1e-9)) return null;
  const sq = (p) => p[0] * p[0] + p[1] * p[1];
  const cx = (sq(a) * (b[1] - c[1]) + sq(b) * (c[1] - a[1]) + sq(c) * (a[1] - b[1])) / d;
  const cy = (sq(a) * (c[0] - b[0]) + sq(b) * (a[0] - c[0]) + sq(c) * (b[0] - a[0])) / d;
  const r = Math.hypot(a[0] - cx, a[1] - cy);
  const tol = 1e-3 + r * 1e-4;
  const onSide = (p) => Math.abs(Math.hypot(p[0] - cx, p[1] - cy) - r) < tol && p[2] > bottom - tol && p[2] < top + tol;
  if (!ring.every(onSide)) return null;
  // The ends are discs of that circle.
  if (!ends.every((f) => corners(f).every((p) => Math.hypot(dot(p, e1) - cx, dot(p, e2) - cy) < r + tol))) return null;
  const round = (value) => Math.round(value * 1e4) / 1e4;
  return { base: add(add(mul(e1, cx), mul(e2, cy)), mul(dir, bottom)), dir, dia: round(2 * r), h: round(h) };
}

function pointSegment(p, a, b) {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  const t = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2)) : 0;
  return len(sub(p, add(a, mul(ab, t))));
}

// The triangle of a face that touches a point on the face's border: its normal and its middle.
function triangleAt(mesh, face, point) {
  const start = mesh.faceGroups[face * 2];
  const end = start + mesh.faceGroups[face * 2 + 1];
  let best = null;
  for (let i = start; i < end; i += 3) {
    const ids = [mesh.indices[i], mesh.indices[i + 1], mesh.indices[i + 2]];
    const pts = ids.map((id) => at(mesh.positions, id));
    for (let k = 0; k < 3; k++) {
      const d = pointSegment(point, pts[k], pts[(k + 1) % 3]);
      if (best && d >= best.d) continue;
      best = {
        d,
        normal: unit(add(at(mesh.normals, ids[k]), at(mesh.normals, ids[(k + 1) % 3]))),
        middle: mul(add(add(pts[0], pts[1]), pts[2]), 1 / 3)
      };
    }
  }
  return best;
}

// Where an edge's handle goes: the edge's midpoint, and the direction a rounding moves the edge
// (into the solid for an outside corner, out of it for an inside corner).
export function edgeFrame(mesh, edge) {
  const start = mesh.edgeGroups[edge * 2];
  const end = start + mesh.edgeGroups[edge * 2 + 1];
  let total = 0;
  for (let i = start; i + 1 < end; i += 2) total += len(sub(at(mesh.edgeLines, i + 1), at(mesh.edgeLines, i)));
  let walk = total / 2;
  let mid = at(mesh.edgeLines, start);
  for (let i = start; i + 1 < end; i += 2) {
    const a = at(mesh.edgeLines, i);
    const b = at(mesh.edgeLines, i + 1);
    const l = len(sub(b, a));
    if (walk <= l) { mid = add(a, mul(sub(b, a), l ? walk / l : 0)); break; }
    walk -= l;
  }
  const sides = [mesh.edgeFaces[edge * 2], mesh.edgeFaces[edge * 2 + 1]].filter((f) => f >= 0).map((f) => triangleAt(mesh, f, mid)).filter(Boolean);
  if (!sides.length) return { mid, dir: [0, 0, -1], length: total };
  const [one, two = one] = sides;
  const sum = add(one.normal, two.normal);
  const out = len(sum) > 1e-6 ? unit(sum) : one.normal;
  // Outside corner: each face falls away behind the other face's plane.
  let lean = dot(sub(one.middle, mid), two.normal);
  if (Math.abs(lean) < 1e-9) lean = dot(sub(two.middle, mid), one.normal);
  return { mid, dir: lean <= 0 ? mul(out, -1) : out, length: total };
}

// Where a rounding of some edges would meet their faces, for an outline shown while the kernel
// works: at up to ROUND_SAMPLES points along each edge, the point, the direction into each face
// across the edge, and the angle between those directions. Worked out once per drag (triangleAt
// scans a face), then roundOutline draws any size from it.
const ROUND_SAMPLES = 48;
export function roundFrames(mesh, edges) {
  const frames = [];
  for (const edge of edges) {
    const faces = [mesh.edgeFaces[edge * 2], mesh.edgeFaces[edge * 2 + 1]];
    if (faces.some((f) => f < 0) || faces[0] === faces[1]) continue;
    const start = mesh.edgeGroups[edge * 2];
    const count = mesh.edgeGroups[edge * 2 + 1];
    if (count < 2) continue;
    const pts = [at(mesh.edgeLines, start)];
    for (let i = start + 1; i < start + count; i += 2) pts.push(at(mesh.edgeLines, i));
    const step = Math.max(1, (pts.length - 1) / (ROUND_SAMPLES - 1));
    const picked = [];
    for (let k = 0; k < pts.length - 1 + 1e-9; k += step) picked.push(Math.round(k));
    if (picked[picked.length - 1] !== pts.length - 1) picked.push(pts.length - 1);
    const samples = [];
    for (const [j, i] of picked.entries()) {
      const p = pts[i];
      const tangent = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      if (len(tangent) < 0.5 || j !== picked.indexOf(i)) continue;
      const across = faces.map((f) => {
        const tri = triangleAt(mesh, f, p);
        if (!tri) return null;
        const u = unit(cross(tri.normal, tangent));
        return dot(sub(tri.middle, p), u) < 0 ? mul(u, -1) : u;
      });
      if (!across[0] || !across[1]) continue;
      const angle = Math.acos(Math.max(-1, Math.min(1, dot(across[0], across[1]))));
      // Faces that meet smoothly, or fold back on each other, have nothing to round.
      if (angle < 1e-3 || angle > Math.PI - 1e-3) continue;
      samples.push({ p, a: across[0], b: across[1], angle });
    }
    if (samples.length > 1) frames.push(samples);
  }
  return frames;
}

// The outline of a rounding (or chamfer) of a given size, as line segments: where it meets each
// face along the edge, and its section across the edge at each end and in the middle.
export function roundOutline(frames, size, chamfer) {
  const out = [];
  const segment = (p, q) => out.push(...p, ...q);
  for (const samples of frames) {
    const ends = samples.map(({ p, a, b, angle }) => {
      // A chamfer cuts the same width from each face; a round of radius r touches each face
      // r / tan(angle / 2) from the edge.
      const back = chamfer ? size : size / Math.tan(angle / 2);
      return [add(p, mul(a, back)), add(p, mul(b, back))];
    });
    for (let i = 1; i < ends.length; i++) {
      segment(ends[i - 1][0], ends[i][0]);
      segment(ends[i - 1][1], ends[i][1]);
    }
    const across = [...new Set([0, Math.floor((samples.length - 1) / 2), samples.length - 1])];
    for (const i of across) {
      const [from, to] = ends[i];
      if (chamfer) {
        segment(from, to);
        continue;
      }
      const { a, b } = samples[i];
      // The center is r from both faces, on the side of the first face the second lies on.
      const w = unit(sub(b, mul(a, dot(a, b))));
      const center = add(from, mul(w, size));
      const u = sub(from, center), v = sub(to, center);
      const turn = Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (size * size || 1))));
      const perp = unit(sub(v, mul(u, dot(u, v) / (size * size || 1))));
      let last = from;
      const n = 12;
      for (let k = 1; k <= n; k++) {
        const t = (turn * k) / n;
        const q = add(center, add(mul(u, Math.cos(t)), mul(perp, size * Math.sin(t))));
        segment(last, q);
        last = q;
      }
    }
  }
  return out;
}

// What a single edge measures: { kind: 'line', value: length, dir } or { kind: 'circle', value:
// radius, center }, or null for any other curve. Read from the display mesh, so good to about a micron.
export function edgeMeasure(mesh, edge) {
  const start = mesh.edgeGroups[edge * 2];
  const count = mesh.edgeGroups[edge * 2 + 1];
  if (count < 2) return null;
  const pts = [at(mesh.edgeLines, start)];
  for (let i = start + 1; i < start + count; i += 2) pts.push(at(mesh.edgeLines, i));
  const first = pts[0];
  const chord = sub(pts[pts.length - 1], first);
  const reach = Math.max(...pts.map((p) => len(sub(p, first))));
  const slack = 1e-3 + reach * 1e-4;
  if (len(chord) > slack) {
    const dir = unit(chord);
    return pts.every((p) => len(cross(sub(p, first), dir)) < slack) ? { kind: 'line', value: len(chord), dir } : null;
  }
  if (pts.length < 9) return null;
  const a = sub(pts[Math.floor(pts.length / 3)], first);
  const b = sub(pts[Math.floor((pts.length * 2) / 3)], first);
  const n = cross(a, b);
  if (dot(n, n) < 1e-12) return null;
  const center = add(first, mul(cross(sub(mul(b, dot(a, a)), mul(a, dot(b, b))), n), 1 / (2 * dot(n, n))));
  const radius = len(sub(first, center));
  const axis = unit(n);
  const round = pts.every((p) => Math.abs(len(sub(p, center)) - radius) < slack && Math.abs(dot(sub(p, center), axis)) < slack);
  return round ? { kind: 'circle', value: radius, center } : null;
}

// A round edge, whole or an arc: { center, radius, whole }, or null for any other edge. Read from
// the display mesh, whose points lie on the curve.
export function roundEdge(mesh, edge) {
  const start = mesh.edgeGroups[edge * 2];
  const count = mesh.edgeGroups[edge * 2 + 1];
  if (count < 6) return null;
  const pts = [at(mesh.edgeLines, start)];
  for (let i = start + 1; i < start + count; i += 2) pts.push(at(mesh.edgeLines, i));
  const first = pts[0];
  const last = pts[pts.length - 1];
  const a = sub(pts[Math.floor(pts.length / 3)], first);
  const b = sub(pts[Math.floor((pts.length * 2) / 3)], first);
  const n = cross(a, b);
  if (dot(n, n) < 1e-12) return null;
  const center = add(first, mul(cross(sub(mul(b, dot(a, a)), mul(a, dot(b, b))), n), 1 / (2 * dot(n, n))));
  const radius = len(sub(first, center));
  const axis = unit(n);
  const slack = 1e-3 + radius * 1e-4;
  if (!pts.every((p) => Math.abs(len(sub(p, center)) - radius) < slack && Math.abs(dot(sub(p, center), axis)) < slack)) return null;
  return { center, radius, whole: len(sub(last, first)) < slack };
}

// The cells, size wide each way, that hold what lies within near of these values: one, or more
// beside the border of a cell. What is filed under its own cell (near = 0) is found again by all
// that is that near it, without a look at everything else. size must be over twice near.
export function cellsOf(values, near, size) {
  let cells = [''];
  for (const value of values) {
    const [low, high] = [Math.floor((value - near) / size), Math.floor((value + near) / size)];
    const all = cells.map((cell) => `${cell}${low},`);
    if (high !== low) for (const cell of cells) all.push(`${cell}${high},`);
    cells = all;
  }
  return cells;
}

// The points a ruler's end snaps to on a mesh, in order of preference: its corners, the middles of
// its straight edges and the centers of its round ones. Worked out once per mesh.
const snapsOf = new WeakMap();
export function snapPoints(mesh) {
  let found = snapsOf.get(mesh);
  if (found) return found;
  const corners = [];
  const middles = [];
  const centers = [];
  const filed = new Map([[corners, new Map()], [middles, new Map()], [centers, new Map()]]);
  const add1 = (list, p) => { // unless it is there already
    const cells = filed.get(list);
    if (cellsOf(p, 1e-4, 1e-2).some((cell) => cells.get(cell)?.some((q) => len(sub(p, q)) < 1e-4))) return;
    const [own] = cellsOf(p, 0, 1e-2);
    if (!cells.has(own)) cells.set(own, []);
    cells.get(own).push(p);
    list.push(p);
  };
  for (let e = 0; e < mesh.edgeGroups.length / 2; e++) {
    if (isSeam(mesh, e)) continue;
    const start = mesh.edgeGroups[e * 2];
    const end = start + mesh.edgeGroups[e * 2 + 1] - 1;
    const round = roundEdge(mesh, e);
    if (round) add1(centers, round.center);
    if (round && round.whole) continue;
    add1(corners, at(mesh.edgeLines, start));
    add1(corners, at(mesh.edgeLines, end));
    const size = edgeMeasure(mesh, e);
    if (size && size.kind === 'line') add1(middles, mul(add(at(mesh.edgeLines, start), at(mesh.edgeLines, end)), 0.5));
  }
  found = [...corners.map((p) => ({ p, kind: 'corner' })), ...middles.map((p) => ({ p, kind: 'middle' })), ...centers.map((p) => ({ p, kind: 'center' }))];
  snapsOf.set(mesh, found);
  return found;
}

// The flat face of a mesh that lies in a plane and holds the plane's point uv, or -1.
export function faceAt(mesh, plane, uv) {
  const side = (p, q) => (q[0] - p[0]) * (uv[1] - p[1]) - (q[1] - p[1]) * (uv[0] - p[0]);
  for (let f = 0; f < mesh.facePlanar.length; f++) {
    const start = mesh.faceGroups[f * 2];
    const end = start + mesh.faceGroups[f * 2 + 1];
    if (!inPlane(mesh, plane, f)) continue;
    for (let i = start; i < end; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => toPlane(plane, at(mesh.positions, mesh.indices[i + k])));
      const turns = [side(a, b), side(b, c), side(c, a)];
      if (turns.every((t) => t >= -1e-9) || turns.every((t) => t <= 1e-9)) return f;
    }
  }
  return -1;
}

// Whether face f of a mesh is flat, in the plane, and faces the way it does.
function inPlane(mesh, plane, f) {
  const start = mesh.faceGroups[f * 2];
  if (!mesh.facePlanar[f] || !mesh.faceGroups[f * 2 + 1]) return false;
  const first = mesh.indices[start];
  return Math.abs(dot(sub(at(mesh.positions, first), plane.o), plane.n)) <= 1e-3 && dot(at(mesh.normals, first), plane.n) >= 0.999;
}

// The flat face a drawing in the plane lies on, given points of it in the plane's coordinates
// (its middle first): the face under one of them, or else the face in the plane whose border
// goes round the first, as the end of a tube goes round a ring drawn over its hole. -1 for none.
export function faceUnder(mesh, plane, pts) {
  for (const p of pts) {
    const f = faceAt(mesh, plane, p);
    if (f >= 0) return f;
  }
  const [u, v] = pts[0];
  for (let f = 0; f < mesh.facePlanar.length; f++) {
    if (!inPlane(mesh, plane, f)) continue;
    const [u0, v0, u1, v1] = faceBorder(mesh, plane, f).box;
    if (u >= u0 && u <= u1 && v >= v0 && v <= v1) return f;
  }
  return -1;
}

// The border of a flat face in its plane's coordinates: its straight edges as { a, b }, its full
// circles as { center, radius }, the box around it, and its middle: the centroid of the area its
// outer loop encloses (holes do not move it), or the middle of the box when the edges do not close.
export function faceBorder(mesh, plane, face) {
  const lines = [];
  const circles = [];
  const segments = [];
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let e = 0; e < mesh.edgeGroups.length / 2; e++) {
    if (isSeam(mesh, e) || (mesh.edgeFaces[e * 2] !== face && mesh.edgeFaces[e * 2 + 1] !== face)) continue;
    const start = mesh.edgeGroups[e * 2];
    const end = start + mesh.edgeGroups[e * 2 + 1];
    for (let i = start; i < end; i++) {
      const [u, v] = toPlane(plane, at(mesh.edgeLines, i));
      box[0] = Math.min(box[0], u);
      box[1] = Math.min(box[1], v);
      box[2] = Math.max(box[2], u);
      box[3] = Math.max(box[3], v);
    }
    for (let i = start; i + 1 < end; i += 2) segments.push([toPlane(plane, at(mesh.edgeLines, i)), toPlane(plane, at(mesh.edgeLines, i + 1))]);
    const size = edgeMeasure(mesh, e);
    if (size && size.kind === 'line') lines.push({ a: toPlane(plane, at(mesh.edgeLines, start)), b: toPlane(plane, at(mesh.edgeLines, end - 1)) });
    else if (size) circles.push({ center: toPlane(plane, size.center), radius: size.value });
  }
  return { lines, circles, box, middle: outerCentroid(segments, box) || [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] };
}

// The centroid of the largest closed loop the segments [[u, v], [u, v]] make, whatever way each
// runs; null when none closes. Ends closer than a thousandth of the box meet.
function outerCentroid(segments, box) {
  const tol = 1e-3 * Math.max(box[2] - box[0], box[3] - box[1], 1e-6);
  const cell = ([u, v]) => [Math.round(u / tol), Math.round(v / tol)];
  const grid = new Map();
  segments.forEach(([a, b], i) => {
    for (const p of [a, b]) {
      const key = cell(p).join();
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i);
    }
  });
  const used = new Uint8Array(segments.length);
  const near = (p, q) => Math.abs(p[0] - q[0]) <= tol && Math.abs(p[1] - q[1]) <= tol;
  const nextFrom = (p) => {
    const [cu, cv] = cell(p);
    for (let du = -1; du <= 1; du++) {
      for (let dv = -1; dv <= 1; dv++) {
        for (const i of grid.get(`${cu + du},${cv + dv}`) || []) {
          if (used[i]) continue;
          const [a, b] = segments[i];
          if (near(a, p)) return { i, to: b };
          if (near(b, p)) return { i, to: a };
        }
      }
    }
    return null;
  };
  let best = null;
  for (let s = 0; s < segments.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const loop = [segments[s][0]];
    let end = segments[s][1];
    let step;
    while (!near(end, loop[0]) && (step = nextFrom(end))) {
      used[step.i] = 1;
      loop.push(end);
      end = step.to;
    }
    if (loop.length < 3 || !near(end, loop[0])) continue;
    let area = 0;
    let cu = 0;
    let cv = 0;
    for (let i = 0; i < loop.length; i++) {
      const [u0, v0] = loop[i];
      const [u1, v1] = loop[(i + 1) % loop.length];
      const k = u0 * v1 - u1 * v0;
      area += k;
      cu += (u0 + u1) * k;
      cv += (v0 + v1) * k;
    }
    if (Math.abs(area) > 1e-12 && (!best || Math.abs(area) > best.area)) best = { area: Math.abs(area), middle: [cu / (3 * area), cv / (3 * area)] };
  }
  return best && best.middle;
}

// The centroid of the solid a closed display mesh encloses (its center of mass, if uniform), from
// the signed tetrahedra its triangles make with a point; the middle of its box when it encloses
// no volume or the result falls outside the box, as for an open imported mesh.
export function meshCentroid(mesh) {
  const box = mesh.bbox;
  const o = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2];
  const p = mesh.positions;
  const ix = mesh.indices;
  let volume = 0;
  const sum = [0, 0, 0];
  for (let t = 0; t + 2 < ix.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => sub(at(p, ix[t + k]), o));
    const v = dot(a, cross(b, c));
    volume += v;
    for (let i = 0; i < 3; i++) sum[i] += v * (a[i] + b[i] + c[i]);
  }
  const size = Math.max(box[3] - box[0], box[4] - box[1], box[5] - box[2], 1e-9);
  if (!(Math.abs(volume) > 1e-9 * size ** 3)) return o;
  const c = sum.map((value, i) => o[i] + value / (4 * volume));
  const slack = 1e-6 * size;
  return c.every((value, i) => value >= box[i] - slack && value <= box[i + 3] + slack) ? c : o;
}

// The middle of the axis a part turns about, in space, or null for anything else: a spring or
// threaded rod (coil), threaded hole (tapped), spur gear or worm, each made along its own z axis
// from z = 0 and placed by m (a column-major 4 x 4 matrix). A thread winds round that axis, so
// its centroid (meshCentroid) is a little off it; Align centers such a part on the axis itself.
const AXIS_LENGTH = { coil: (p) => p.pitch * p.turns, tapped: (p) => p.h, gear: (p) => p.h, worm: (p) => p.length };
export function axisMiddle(prim) {
  const length = prim && AXIS_LENGTH[prim.kind] && AXIS_LENGTH[prim.kind](prim.p);
  if (!(length > 0) || !prim.m) return null;
  const [m, z] = [prim.m, length / 2];
  return [0, 1, 2].map((i) => m[8 + i] * z + m[12 + i]);
}

// A Face to face frame ({ c, n, ... }, from faceFrame in the kernel) with its middle c moved to
// where the axis of a part that turns about one (axisMiddle) crosses the face, if the face is
// square to that axis: a threaded rod's end is outlined by its thread, whose middle is a third of
// a millimeter or so off the axis. Any other frame is given back as it is.
export function axisOnFace(prim, frame) {
  const o = axisMiddle(prim);
  if (!o || !frame) return frame;
  const d = unit(prim.m.slice(8, 11));
  const n = unit(frame.n);
  const along = dot(d, n);
  if (!(Math.abs(along) > 1 - 1e-6)) return frame;
  return { ...frame, c: add(o, mul(d, dot(sub(frame.c, o), n) / along)) };
}

// Where Align puts the objects it lines up on axis i (0, 1 or 2): their low sides (at = 0),
// centers (0.5) or high sides (1), as list [{ bbox, place }] gives them, place being where each one
// now is (its low side, centroid or high side). Within box, the box around them all. Centers are
// true centers, so the one object that reaches past all the others along the axis stays where it
// is and they center on it; where several reach as far, which was picked first does not count, and
// each center goes to the middle of the box.
export function alignTarget(list, box, i, at) {
  const middle = box[i] + at * (box[i + 3] - box[i]);
  if (at !== 0.5) return middle;
  const spanning = list.filter(({ bbox }) => bbox[i] <= box[i] + 1e-9 && bbox[i + 3] >= box[i + 3] - 1e-9);
  return spanning.length === 1 ? spanning[0].place : middle;
}

// ---------- Catching on other objects as one moves ----------

// Where a box moved by offset ([x, y, z]) catches on the boxes of other objects, along each axis
// in axes (0, 1 or 2): a side on a side of one (touching it or flush with it), or its middle on
// one's middle, wherever that is no further than reach (a length) from where it is. lines are
// more places to catch, as [axis, value, sides]: sides holds which of the box's low side (0),
// middle (1) and high side (2) catches there (the middle of the bed, say, or the bed itself).
// Of several within reach the nearest catches, and of several as near, the one whose box is
// nearest. Gives { offset, caught: [{ axis, value, box }] }, box the one caught on (null for a line).
export function boxCatch(box, others, offset, axes, reach, lines = []) {
  const out = offset.slice();
  const caught = [];
  const middle = (b) => [0, 1, 2].map((k) => (b[k] + b[k + 3]) / 2);
  const mid = middle(box);
  for (const i of axes) {
    const own = [box[i], (box[i] + box[i + 3]) / 2, box[i + 3]];
    let best = null;
    const tryAt = (side, value, target) => {
      const d = value - own[side] - offset[i];
      if (Math.abs(d) > reach) return;
      const away = target ? Math.hypot(...middle(target).map((value, k) => value - mid[k])) : Infinity;
      if (!best || Math.abs(d) < Math.abs(best.d) - 1e-9 || (Math.abs(d) <= Math.abs(best.d) + 1e-9 && away < best.away)) best = { d, value, side, box: target, away };
    };
    for (const other of others) {
      const theirs = [other[i], (other[i] + other[i + 3]) / 2, other[i + 3]];
      for (const side of [0, 2]) for (const at of [0, 2]) tryAt(side, theirs[at], other);
      tryAt(1, theirs[1], other);
    }
    for (const [axis, value, sides] of lines) if (axis === i) for (const side of sides) tryAt(side, value, null);
    if (!best) continue;
    out[i] = best.value - own[best.side];
    caught.push({ axis: i, value: best.value, box: best.box });
  }
  return { offset: out, caught };
}

// ---------- Gaps between objects ----------

// A display mesh's triangles in a tree of boxes, for the gaps between objects: { count, at (nine
// numbers a triangle), face (the face each triangle is of), order, nodes }. A node is eight numbers:
// its box, then the node on its right (the one on its left is the next), or the first of its
// triangles in order less than 0 (-1 - first), and how many there are. Kept per mesh.
const GAP_LEAF = 4;
const GAP_SKIN = 1e-4; // solids that go into one another by no more than this only touch
const gapTrees = new WeakMap();
function gapTree(mesh) {
  let tree = gapTrees.get(mesh);
  if (tree) return tree;
  const { positions, indices, faceGroups } = mesh;
  const count = Math.floor(indices.length / 3);
  const at = new Float32Array(count * 9);
  for (let n = 0; n < count * 3; n++) for (let k = 0; k < 3; k++) at[n * 3 + k] = positions[indices[n] * 3 + k];
  const face = new Int32Array(count);
  if (faceGroups) for (let f = 0; f * 2 < faceGroups.length; f++) face.fill(f, faceGroups[f * 2] / 3, (faceGroups[f * 2] + faceGroups[f * 2 + 1]) / 3);
  // Split across the middle of the longest side, or in halves where that leaves one empty.
  const order = Int32Array.from({ length: count }, (_, t) => t);
  const nodes = new Float32Array(Math.max(1, 2 * count) * 8);
  let used = 0;
  const build = (from, to) => {
    const here = used;
    used += 8;
    let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let n = from; n < to; n++) for (let o = order[n] * 9, end = o + 9; o < end; o += 3) {
      const [x, y, z] = [at[o], at[o + 1], at[o + 2]];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    nodes.set([x0, y0, z0, x1, y1, z1, -1 - from, to - from], here);
    if (to - from <= GAP_LEAF) return;
    const size = [x1 - x0, y1 - y0, z1 - z0];
    const k = size[0] >= size[1] && size[0] >= size[2] ? 0 : size[1] >= size[2] ? 1 : 2;
    const middle = (t) => at[t * 9 + k] + at[t * 9 + 3 + k] + at[t * 9 + 6 + k];
    const cut = 1.5 * (nodes[here + k] + nodes[here + k + 3]);
    let [lo, hi] = [from, to - 1];
    while (lo <= hi) {
      if (middle(order[lo]) < cut) lo++;
      else {
        [order[lo], order[hi]] = [order[hi], order[lo]];
        hi--;
      }
    }
    if (lo - from < (to - from) / 16 || to - lo < (to - from) / 16) {
      order.subarray(from, to).sort((p, q) => middle(p) - middle(q));
      lo = (from + to) >> 1;
    }
    build(from, lo);
    nodes[here + 6] = used;
    build(lo, to);
  };
  if (count) build(0, count);
  tree = { count, at, face, order, nodes: nodes.slice(0, used) };
  gapTrees.set(mesh, tree);
  return tree;
}

// A solid's tree with its triangles moved in by `by` all over (inner, as its tree's at; out where by
// is less than 0), and a corner of each separate part of its surface (starts), for solidsOverlap.
// Kept with its tree.
function gapSkin(tree, by = GAP_SKIN) {
  tree.skins ||= new Map();
  if (tree.skins.has(by)) return tree.skins.get(by);
  const { count, at } = tree;
  // Each corner once (faces do not share theirs), with the ways out of the faces that meet there.
  const seen = new Map();
  const corner = new Int32Array(count * 3);
  for (let n = 0; n < count * 3; n++) {
    const key = `${Math.round(at[n * 3] * 1e4)},${Math.round(at[n * 3 + 1] * 1e4)},${Math.round(at[n * 3 + 2] * 1e4)}`;
    let c = seen.get(key);
    if (c === undefined) seen.set(key, c = seen.size);
    corner[n] = c;
  }
  const outs = Array.from({ length: seen.size }, () => []);
  const part = Int32Array.from({ length: seen.size }, (_, c) => c);
  const root = (c) => {
    while (part[c] !== c) c = part[c] = part[part[c]];
    return c;
  };
  for (let t = 0; t < count; t++) {
    const o = t * 9;
    const n = cross([at[o + 3] - at[o], at[o + 4] - at[o + 1], at[o + 5] - at[o + 2]], [at[o + 6] - at[o], at[o + 7] - at[o + 1], at[o + 8] - at[o + 2]]);
    const size = len(n);
    for (let k = 0; k < 3; k++) {
      const c = corner[t * 3 + k];
      part[root(c)] = root(corner[t * 3]);
      if (size < 1e-14) continue;
      const way = [n[0] / size, n[1] / size, n[2] / size];
      if (!outs[c].some((w) => dot(w, way) > 0.9)) outs[c].push(way);
    }
  }
  const inner = new Float64Array(count * 9);
  for (let n = 0; n < count * 3; n++) {
    const ways = outs[corner[n]];
    const sum = [0, 1, 2].map((k) => ways.reduce((total, w) => total + w[k], 0));
    // In, a corner goes no further than by; out, each face round it goes at least as far as by.
    const size = by > 0 ? Math.max(1, len(sum)) : 1;
    for (let k = 0; k < 3; k++) inner[n * 3 + k] = at[n * 3 + k] - (by * sum[k]) / size;
  }
  const starts = [];
  const begun = new Set();
  for (let n = 0; n < count * 3; n++) {
    const r = root(corner[n]);
    if (!begun.has(r)) {
      begun.add(r);
      starts.push(n);
    }
  }
  const out = { ...tree, inner, starts };
  tree.skins.set(by, out);
  return out;
}

// Goes down two trees (b, and a moved by shift) together, to the pairs of triangles that visit is
// given. far(p, i, q, j), for a node of each (the trees' nodes and its first number in them), says whether to pass the two over,
// as Infinity, and which of several to look in first: the one it is least for.
function gapPairs(a, b, far, visit) {
  const [na, nb] = [a.nodes, b.nodes];
  const extent = (nodes, n) => nodes[n + 3] - nodes[n] + nodes[n + 4] - nodes[n + 1] + nodes[n + 5] - nodes[n + 2];
  const go = (i, j) => {
    const [downA, downB] = [na[i + 6], nb[j + 6]];
    if (downA < 0 && downB < 0) {
      const [endA, endB] = [na[i + 7] - 1 - downA, nb[j + 7] - 1 - downB];
      for (let x = -1 - downA; x < endA; x++) for (let y = -1 - downB; y < endB; y++) if (visit(a.order[x], b.order[y])) return true;
      return false;
    }
    // The two halves of the larger of the two, the nearer half first.
    const splitA = downA >= 0 && (downB < 0 || extent(na, i) >= extent(nb, j));
    let [i1, j1, i2, j2] = splitA ? [i + 8, j, downA, j] : [i, j + 8, i, downB];
    const [d1, d2] = [far(na, i1, nb, j1), far(na, i2, nb, j2)];
    if (d2 < d1) [i1, j1, i2, j2] = [i2, j2, i1, j1];
    if (Math.min(d1, d2) === Infinity) return false;
    if (go(i1, j1)) return true;
    // The first may have come nearer than the second can.
    return Math.max(d1, d2) < Infinity && far(na, i2, nb, j2) < Infinity && go(i2, j2);
  };
  return a.count > 0 && b.count > 0 && far(na, 0, nb, 0) < Infinity && go(0, 0);
}

// Whether an edge of one triangle goes through the other: p and q are lists of coordinates, the
// triangles at m and n in them, the first moved by shift.
function cutThrough(p, m, shift, q, n) {
  const A = [0, 3, 6].map((o) => [p[m + o] + shift[0], p[m + o + 1] + shift[1], p[m + o + 2] + shift[2]]);
  const B = [0, 3, 6].map((o) => [q[n + o], q[n + o + 1], q[n + o + 2]]);
  const pierces = (T, S) => {
    const [a, b, c] = T;
    const up = cross(sub(b, a), sub(c, a));
    const size = len(up);
    if (size < 1e-14) return false;
    const d = S.map((s) => dot(sub(s, a), up) / size);
    return [0, 1, 2].some((k) => {
      const [d0, d1] = [d[k], d[(k + 1) % 3]];
      if (!((d0 > 1e-6 && d1 < -1e-6) || (d0 < -1e-6 && d1 > 1e-6))) return false;
      const t = d0 / (d0 - d1);
      const x = S[k].map((value, i) => value + t * (S[(k + 1) % 3][i] - value));
      return [[a, b], [b, c], [c, a]].every(([g, h]) => dot(cross(sub(h, g), sub(x, g)), up) >= -1e-9 * size);
    });
  };
  return pierces(A, B) || pierces(B, A);
}

// Whether point p is inside the solid of a tree: how often the line from it along a way that runs
// along nothing meets the surface.
const GAP_RAY = [0.8126, 0.3391, 0.4739];
function inGapTree({ nodes, order, at, count }, p) {
  let odd = false;
  const go = (n) => {
    let [t0, t1] = [0, Infinity];
    for (let k = 0; k < 3; k++) {
      t0 = Math.max(t0, (nodes[n + k] - p[k]) / GAP_RAY[k]);
      t1 = Math.min(t1, (nodes[n + 3 + k] - p[k]) / GAP_RAY[k]);
    }
    if (t0 > t1) return;
    if (nodes[n + 6] >= 0) {
      go(n + 8);
      go(nodes[n + 6]);
      return;
    }
    for (let x = -1 - nodes[n + 6], end = x + nodes[n + 7]; x < end; x++) {
      const o = order[x] * 9;
      const a = [at[o], at[o + 1], at[o + 2]];
      const e1 = [at[o + 3] - a[0], at[o + 4] - a[1], at[o + 5] - a[2]];
      const e2 = [at[o + 6] - a[0], at[o + 7] - a[1], at[o + 8] - a[2]];
      const h = cross(GAP_RAY, e2);
      const det = dot(e1, h);
      if (Math.abs(det) < 1e-14) continue;
      const from = sub(p, a);
      const u = dot(from, h) / det;
      if (u < 0 || u >= 1) continue;
      const q = cross(from, e1);
      const v = dot(GAP_RAY, q) / det;
      if (v >= 0 && u + v < 1 && dot(e2, q) / det > 0) odd = !odd;
    }
  };
  if (count) go(0);
  return odd;
}

// Whether two solids share more than a touch: the one that moves, a hair smaller (skin), has its surface
// go through the other's, or is inside it, or has it inside.
function solidsOverlap(a, b, shift, skin = GAP_SKIN) {
  const pad = Math.max(0, -skin); // the boxes are of the first as it is, not as it is grown
  const apart = (p, i, q, j) => {
    for (let k = 0; k < 3; k++) if (p[i + k] + shift[k] - pad > q[j + k + 3] || q[j + k] > p[i + k + 3] + shift[k] + pad) return Infinity;
    return 0;
  };
  if (!a.count || !b.count || apart(a.nodes, 0, b.nodes, 0)) return false;
  [a, b] = [gapSkin(a, skin), gapSkin(b, GAP_SKIN)];
  if (gapPairs(a, b, apart, (x, y) => cutThrough(a.inner, x * 9, shift, b.at, y * 9))) return true;
  return a.starts.some((n) => inGapTree(b, [0, 1, 2].map((k) => a.inner[n * 3 + k] + shift[k])))
    || b.starts.some((n) => {
      // The corner lies on the surface of b: a hair into b, it is in a only where the two overlap.
      const p = [0, 1, 2].map((k) => b.inner[n * 3 + k] - shift[k]);
      return inGapTree(a, p);
    });
}

// How far apart, along axis i, two triangles are where one is seen over the other looking along it:
// p's at m, moved by shift, and q's at n. { low, high, at }: the least and the most of how much
// further along the second is, and where across the axis it is least (nearest middle, where it is
// least all over). null where they do not overlap so, or one runs along the axis.
function facingGap(p, m, shift, q, n, i, middle) {
  const [j, k] = [(i + 1) % 3, (i + 2) % 3];
  const plane = (c, o, s) => {
    const [u0, v0, h0] = [c[o + j] + s[j], c[o + k] + s[k], c[o + i] + s[i]];
    const e = [c[o + 3 + j] - c[o + j], c[o + 3 + k] - c[o + k], c[o + 3 + i] - c[o + i]];
    const f = [c[o + 6 + j] - c[o + j], c[o + 6 + k] - c[o + k], c[o + 6 + i] - c[o + i]];
    const area = e[0] * f[1] - e[1] * f[0];
    // A face that runs along the axis, or all but, is no wall: a tray's floor, a hair out of level
    // in the mesh, is none to what slides over it.
    if (Math.abs(area) < 1e-12 || Math.abs(area) < 1e-3 * Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], area)) return null;
    const gu = (e[2] * f[1] - f[2] * e[1]) / area;
    const gv = (f[2] * e[0] - e[2] * f[0]) / area;
    const pts = [[u0, v0], [u0 + e[0], v0 + e[1]], [u0 + f[0], v0 + f[1]]];
    return { pts: area > 0 ? pts : pts.reverse(), h: (u, v) => h0 + gu * (u - u0) + gv * (v - v0) };
  };
  const a = plane(p, m, shift);
  const b = a && plane(q, n, [0, 0, 0]);
  if (!b) return null;
  // What the two share, seen along the axis: the first cut down by the sides of the second.
  let poly = a.pts;
  for (let s = 0; s < 3 && poly.length; s++) {
    const [g, h] = [b.pts[s], b.pts[(s + 1) % 3]];
    const side = (c) => (h[0] - g[0]) * (c[1] - g[1]) - (h[1] - g[1]) * (c[0] - g[0]);
    const out = [];
    poly.forEach((c, x) => {
      const d = poly[(x + 1) % poly.length];
      const [sc, sd] = [side(c), side(d)];
      if (sc >= 0) out.push(c);
      if ((sc > 0 && sd < 0) || (sc < 0 && sd > 0)) out.push([c[0] + (sc / (sc - sd)) * (d[0] - c[0]), c[1] + (sc / (sc - sd)) * (d[1] - c[1])]);
    });
    poly = out;
  }
  if (poly.length < 3) return null;
  // Solids that only graze, one's top level with the other's foot, pass each other by.
  let [area, round] = [0, 0];
  poly.forEach((c, x) => {
    const d = poly[(x + 1) % poly.length];
    area += c[0] * d[1] - d[0] * c[1];
    round += Math.hypot(d[0] - c[0], d[1] - c[1]);
  });
  if (area < 4e-5 * round) return null;
  const values = poly.map(([u, v]) => b.h(u, v) - a.h(u, v));
  const low = Math.min(...values);
  const high = Math.max(...values);
  let spot = poly[values.indexOf(low)];
  // As near all over, or along a side: the place there nearest the middle.
  const level = poly.filter((_, x) => values[x] < low + 1e-6);
  if (level.length > 1) spot = nearestIn(level, middle);
  return { low, high, at: spot, first: a.h(...spot), second: b.h(...spot) };
}
// The point of a convex outline (counterclockwise; or of a line, its two ends) nearest to p.
function nearestIn(outline, p) {
  if (outline.length > 2 && outline.every((a, x) => {
    const b = outline[(x + 1) % outline.length];
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
  })) return p;
  let best = outline[0];
  let least = Infinity;
  outline.forEach((a, x) => {
    const b = outline[(x + 1) % outline.length];
    const d = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
    const q = [a[0] + t * d[0], a[1] + t * d[1]];
    const far = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (far < least) [best, least] = [q, far];
  });
  return best;
}

// How far solid a (moved by shift) can slide along axis i, up (way 1) or down (-1), before it meets
// b, as facingGap gives it with the value (slide); null past most, or where it never does. faces, if
// given ([Map, Map]), gets the faces of each that come within most of meeting, each with how near.
function slideGap(a, b, shift, i, way, most, middle, faces = null) {
  const [j, k] = [(i + 1) % 3, (i + 2) % 3];
  let best = null;
  // Places as near count so that the gap is drawn at the middle, but not all of a thread's crests.
  let ties = 0;
  const reach = () => (best && !faces ? best.slide + (ties < 200 ? 1e-6 : -1e-6) : most);
  const far = (p, x, q, y) => {
    if (p[x + j] + shift[j] > q[y + j + 3] || q[y + j] > p[x + j + 3] + shift[j] || p[x + k] + shift[k] > q[y + k + 3] || q[y + k] > p[x + k + 3] + shift[k]) return Infinity;
    const least = way > 0 ? q[y + i] - p[x + i + 3] - shift[i] : p[x + i] + shift[i] - q[y + i + 3];
    const greatest = way > 0 ? q[y + i + 3] - p[x + i] - shift[i] : p[x + i + 3] + shift[i] - q[y + i];
    if (greatest < -GAP_SKIN || least > reach()) return Infinity;
    // Of parts as near, those at the middle first.
    return Math.max(0, least) + 1e-9 * (Math.abs(p[x + j] + p[x + j + 3] + 2 * (shift[j] - middle[0])) + Math.abs(p[x + k] + p[x + k + 3] + 2 * (shift[k] - middle[1])));
  };
  const offCenter = (at) => Math.hypot(at[0] - middle[0], at[1] - middle[1]);
  gapPairs(a, b, far, (x, y) => {
    // Most pairs of a leaf do not lie one over the other, or not near enough: passed over at once.
    const [p, q] = [a.at, b.at];
    const [m, n] = [x * 9, y * 9];
    for (const c of [j, k]) {
      if (Math.min(p[m + c], p[m + 3 + c], p[m + 6 + c]) + shift[c] >= Math.max(q[n + c], q[n + 3 + c], q[n + 6 + c])) return false;
      if (Math.min(q[n + c], q[n + 3 + c], q[n + 6 + c]) >= Math.max(p[m + c], p[m + 3 + c], p[m + 6 + c]) + shift[c]) return false;
    }
    const least = way > 0 ? Math.min(q[n + i], q[n + 3 + i], q[n + 6 + i]) - Math.max(p[m + i], p[m + 3 + i], p[m + 6 + i]) - shift[i]
      : Math.min(p[m + i], p[m + 3 + i], p[m + 6 + i]) + shift[i] - Math.max(q[n + i], q[n + 3 + i], q[n + 6 + i]);
    if (least > reach()) return false;
    const g = facingGap(a.at, x * 9, shift, b.at, y * 9, i, middle);
    if (!g) return false;
    const [low, high] = way > 0 ? [g.low, g.high] : [-g.high, -g.low];
    // Surfaces that dip into each other by a hair touch there.
    if (low < -GAP_SKIN && high < GAP_SKIN) return false;
    const slide = Math.max(0, low);
    if (slide > reach()) return false;
    if (faces) {
      const score = slide + 1e-3 * offCenter(g.at);
      for (const [found, face] of [[faces[0], a.face[x]], [faces[1], b.face[y]]]) if (!(found.get(face) <= score)) found.set(face, score);
    }
    if (best && slide > best.slide - 1e-6) ties++;
    if (best && (slide > best.slide + 1e-6 || (slide > best.slide - 1e-6 && offCenter(g.at) >= offCenter(best.at)))) return false;
    best = { slide, at: g.at, first: g.first };
    return false;
  });
  return best;
}

// The gaps across the bed between solids that move together (meshes, their display meshes) and
// the nearest solids beside them (others, their meshes): along x, how far they could slide right
// or left before their surfaces met another's, the nearer of the two ways, and along y the same,
// front or back, so a solid inside a tray finds the tray's inner walls. One that overlaps another is
// passed over. [{ axis, way, value, from, to, mine, theirs }], at most one for each axis: way is 1
// for the high side and -1 for the low side, value the gap (0 where they touch), from and to
// where it starts on the solids that move and ends on the other, across the middle of the faces that
// meet, and mine and theirs the two's places in the lists. shift: how far the solids that move are
// moved from where their meshes are, as while they are dragged. ways: the side to look on first,
// for each axis ([1 or -1, or nothing]). trees: how many meshes not seen before (gapTree) may be got
// ready; null where that is too few, and another call goes on from there.
const NO_TREE = { count: 0 };
export function meshGaps(meshes, others, shift = [0, 0, 0], { ways = [], trees = Infinity } = {}) {
  const found = [];
  let late = false;
  const tree = (mesh) => {
    if (gapTrees.has(mesh) || trees-- > 0) return gapTree(mesh);
    late = true;
    return NO_TREE;
  };
  const boxes = meshes.map(({ bbox }) => bbox.map((value, n) => value + shift[n % 3]));
  const overlaps = new Map();
  const overlap = (m, o) => {
    const key = m * others.length + o;
    if (!overlaps.has(key)) {
      const [a, b] = [boxes[m], others[o].bbox];
      const apart = [0, 1, 2].some((n) => a[n] > b[n + 3] - 1e-6 || b[n] > a[n + 3] - 1e-6);
      overlaps.set(key, !apart && solidsOverlap(tree(meshes[m]), tree(others[o]), shift));
    }
    return overlaps.get(key);
  };
  for (const i of [0, 1]) {
    const [j, k] = [(i + 1) % 3, (i + 2) % 3];
    // The pairs that meet looking along the axis, those whose boxes come nearest first.
    const pairs = [];
    boxes.forEach((a, m) => others.forEach(({ bbox: b }, o) => {
      if (a[j] > b[j + 3] + 1e-6 || b[j] > a[j + 3] + 1e-6 || a[k] > b[k + 3] + 1e-6 || b[k] > a[k + 3] + 1e-6) return;
      pairs.push({ m, o, a, b, least: Math.max(0, b[i] - a[i + 3], a[i] - b[i + 3]) });
    }));
    pairs.sort((p, q) => p.least - q.least);
    const nearest = (only) => {
      let best = null;
      for (const { m, o, a, b, least } of pairs) {
        if (best && least > best.value + 1e-6) break;
        if (overlap(m, o)) continue;
        const middle = [(a[j] + a[j + 3]) / 2, (a[k] + a[k + 3]) / 2];
        const toward = b[i] + b[i + 3] >= a[i] + a[i + 3] ? 1 : -1;
        for (const way of [toward, -toward]) {
          if (only && way !== only) continue;
          const g = slideGap(tree(meshes[m]), tree(others[o]), shift, i, way, best ? best.value - 1e-6 : Infinity, middle);
          if (!g) continue;
          const from = [0, 0, 0];
          [from[i], from[j], from[k]] = [g.first, ...g.at];
          const to = from.slice();
          to[i] += way * g.slide;
          best = { axis: i, way, value: g.slide, from, to, mine: m, theirs: o };
        }
      }
      return best;
    };
    const best = (ways[i] && nearest(ways[i])) || nearest(0);
    if (best) found.push(best);
  }
  return late ? null : found;
}

// Whether two solids (their display meshes) are further apart than by: the first, grown by that all
// over, shares nothing with the second. A display mesh lies a little inside a round surface, so by is
// to be more than that.
export const meshesApart = (a, b, by) => !solidsOverlap(gapTree(a), gapTree(b), [0, 0, 0], -by);

// The faces of the two solids a gap is between (as meshGaps gives it, of the same lists and shift)
// that come within slack of meeting: [mine, theirs]. The display mesh of a round face lies a little
// inside it, so the true gap, which the kernel works out from these, is a little less.
const GAP_FACES = 4;
export function gapFaces(gap, meshes, others, slack, shift = [0, 0, 0]) {
  const faces = [new Map(), new Map()];
  const middle = [gap.from[(gap.axis + 1) % 3], gap.from[(gap.axis + 2) % 3]];
  slideGap(gapTree(meshes[gap.mine]), gapTree(others[gap.theirs]), shift, gap.axis, gap.way, gap.value + slack, middle, faces);
  // Of many (a thread's), those nearest where the gap is drawn: the kernel takes long over more.
  return faces.map((found) => [...found].sort((a, b) => a[1] - b[1]).slice(0, GAP_FACES).map(([face]) => face).sort((a, b) => a - b));
}

// ---------- Edges that line up as something turns ----------

// The straight sides of a profile, in its plane: [[a, b], ...]. Curves, arcs, circles and
// letters have none; a combined drawing has its shapes' own.
export function straightSides(f) {
  const sides = [];
  const add = (a, b) => {
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-9) sides.push([a, b]);
  };
  if (f.kind === 'rect') {
    const p = outline2d(f);
    p.forEach((a, i) => add(a, p[(i + 1) % p.length]));
  } else if (f.kind === 'combo') {
    for (const part of f.parts) sides.push(...straightSides(part.profile));
  } else if (f.kind === 'shape') {
    for (const part of f.parts) {
      for (const loop of [part.outer, ...part.holes]) {
        let from = loop[0];
        for (const side of loop.slice(1)) {
          const to = side.slice(-2);
          if (side.length === 2) add(from, to);
          from = to;
        }
        add(from, loop[0]);
      }
    }
  } else if (['poly', 'free', 'line'].includes(f.kind) && f.pts) {
    const { pts, runs = [], bulges = [] } = f;
    const n = pts.length;
    if (f.kind === 'free' && !f.runs) return sides; // one smooth curve
    if (f.kind === 'line' && f.closed && runs.length === 1 && runs[0][0] === 0 && runs[0][1] >= n) return sides;
    const curved = new Set(runs.flatMap(([from, to]) => Array.from({ length: to - from }, (_, k) => from + k)));
    const closed = f.kind !== 'line' || Boolean(f.closed);
    for (let i = 0; i < (closed ? n : n - 1); i++) if (!curved.has(i) && !bulges[i]) add(pts[i], pts[(i + 1) % n]);
  }
  return sides;
}

// The straight edges of a display mesh, as [[a, b], ...], kept with the mesh.
const straightCache = new WeakMap();
export function straightEdges(mesh) {
  if (straightCache.has(mesh)) return straightCache.get(mesh);
  const out = [];
  for (let e = 0; e < mesh.edgeGroups.length / 2; e++) {
    if (isSeam(mesh, e)) continue;
    const size = edgeMeasure(mesh, e);
    if (!size || size.kind !== 'line') continue;
    const start = mesh.edgeGroups[e * 2];
    out.push([at(mesh.edgeLines, start), at(mesh.edgeLines, start + mesh.edgeGroups[e * 2 + 1] - 1)]);
  }
  straightCache.set(mesh, out);
  return out;
}

// The ways the flat faces of a display mesh face, one for each line of them (a face and the one
// opposite it count once), kept with the mesh: what the plane of moved corners can be turned to
// lie along.
const flatCache = new WeakMap();
export function flatNormals(mesh) {
  if (flatCache.has(mesh)) return flatCache.get(mesh);
  const out = [];
  for (let f = 0; f < mesh.facePlanar.length; f++) {
    if (!mesh.facePlanar[f]) continue;
    const n = unit(at(mesh.normals, mesh.indices[mesh.faceGroups[f * 2]]));
    if (!out.some((m) => Math.abs(dot(m, n)) > 1 - 1e-6)) out.push(n);
  }
  flatCache.set(mesh, out);
  return out;
}

// The turns, in degrees counterclockwise about a unit axis (right-handed), that set a straight
// edge of what turns (mine, [[a, b], ...]) to run the same way as one of the others (theirs):
// [{ turn, i, j }], turn over -180° up to 180°, for mine[i] and theirs[j]. An edge along the axis
// keeps its way however it turns, and one that leans out of the plane square to the axis can only
// meet an edge that leans as far. Past most pairs, only the longest of theirs are tried.
export function edgeCatches(mine, theirs, axis, most = 200000) {
  const a = unit(axis);
  const ways = (list) => list.map(([p, q]) => {
    const d = unit(sub(q, p));
    const along = dot(d, a);
    return { along, flat: sub(d, mul(a, along)) };
  });
  const m = ways(mine);
  let order = theirs.map((_, j) => j);
  if (m.length * order.length > most) {
    const length = ([p, q]) => len(sub(q, p));
    order = order.sort((j, k) => length(theirs[k]) - length(theirs[j])).slice(0, Math.max(1, Math.floor(most / Math.max(1, m.length))));
  }
  const t = ways(order.map((j) => theirs[j]));
  const out = [];
  m.forEach((e, i) => {
    if (len(e.flat) < 1e-3) return;
    t.forEach((f, k) => {
      if (len(f.flat) < 1e-3) return;
      for (const sign of [1, -1]) {
        if (Math.abs(e.along - sign * f.along) > 1e-3) continue;
        const g = mul(f.flat, sign);
        const turn = (Math.atan2(dot(cross(e.flat, g), a), dot(e.flat, g)) * 180) / Math.PI;
        out.push({ turn: turn <= -180 ? turn + 360 : turn, i, j: order[k] });
      }
    });
  });
  return out;
}

// The catch nearest a turn of raw degrees, within reach degrees either way: { turn, i, j }, its
// turn as near raw as can be (whole turns kept). Where several catch equally near, near(i, j,
// turn, under) (a distance) picks the closest pair; under is the least found so far, so that
// near can answer Infinity, without working it out, for a pair that cannot come under it. null
// for none.
export function caughtTurn(catches, raw, reach, near = null) {
  const r = raw - 360 * Math.round(raw / 360);
  let best = null;
  let ties = [];
  for (const c of catches) {
    let d = c.turn - r;
    d -= 360 * Math.round(d / 360);
    if (Math.abs(d) > reach) continue;
    if (!best || Math.abs(d) < Math.abs(best.d) - 1e-6) {
      best = { ...c, d };
      ties = [best];
    } else if (Math.abs(Math.abs(d) - Math.abs(best.d)) <= 1e-6) ties.push({ ...c, d });
  }
  if (!best) return null;
  if (near && ties.length > 1) {
    let closest = Infinity;
    for (const c of ties) {
      const apart = near(c.i, c.j, raw + c.d, closest);
      if (apart < closest) [closest, best] = [apart, c];
    }
  }
  return { turn: raw + best.d, i: best.i, j: best.j };
}

// The pairs of straight edges, one of what moves (mine) and one round about (theirs), that run
// the same way, either way round: [{ i, j }].
// Past most pairs tried, only the longest edges are: as many of mine as most allows, and then of
// theirs as many as are left for each.
export function parallelPairs(mine, theirs, most = 200000) {
  const way = ([p, q]) => unit(sub(q, p));
  const longest = (list, count) => {
    const order = list.map((_, k) => k);
    if (order.length <= count) return order;
    const length = ([p, q]) => len(sub(q, p));
    return order.sort((a, b) => length(list[b]) - length(list[a])).slice(0, count);
  };
  const mineAt = longest(mine, Math.min(mine.length, 2000));
  const theirsAt = longest(theirs, Math.max(1, Math.floor(most / Math.max(1, mineAt.length))));
  const t = theirsAt.map((j) => way(theirs[j]));
  const out = [];
  for (const i of mineAt) {
    const d = way(mine[i]);
    t.forEach((e, k) => {
      if (len(cross(d, e)) < 1e-4) out.push({ i, j: theirsAt[k] });
    });
  }
  return out;
}

// A move that sets a straight edge of what moves end to end with a parallel one round about, on
// one line: the move so far (offset, [x, y, z]) changed as little as it can be, and by no more
// than reach, as the move allows: free { n } moves within a plane square to n, { along } along a
// line. For pairs from parallelPairs; { offset, i, j } for the nearest, or null. Where several
// need as little, rank(i, j, offset) (lowest first) picks the one.
// It runs at every step of a drag, so what does not change with the move is worked out once for
// a list of pairs (linedUp) and the steps make nothing on the way.
const linedCache = new WeakMap();
function linedUp(pairs, mine, theirs) {
  const kept = linedCache.get(pairs);
  if (kept && kept.mine === mine && kept.theirs === theirs) return kept.data;
  // For each pair: my edge's way d, and w0, from my edge's line square across to theirs before
  // any move. A move m changes that to w0 - (m - d (m . d)).
  const data = new Float64Array(pairs.length * 6);
  pairs.forEach(({ i, j }, k) => {
    const [a, b] = mine[i];
    const d = unit(sub(b, a));
    const gap = sub(theirs[j][0], a);
    const w0 = sub(gap, mul(d, dot(gap, d)));
    data.set([...d, ...w0], k * 6);
  });
  linedCache.set(pairs, { mine, theirs, data });
  return data;
}
export function lineSnap(pairs, mine, theirs, offset, free, reach, rank = null) {
  const data = linedUp(pairs, mine, theirs);
  const [ox, oy, oz] = offset;
  const way = unit(free.along || free.n);
  const [fx, fy, fz] = way;
  const along = Boolean(free.along);
  let best = null;
  let ties = [];
  for (let k = 0; k < pairs.length; k++) {
    const at = k * 6;
    const [dx, dy, dz] = [data[at], data[at + 1], data[at + 2]];
    const m = ox * dx + oy * dy + oz * dz;
    // From my edge's line, square across, to theirs, after the move so far.
    const wx = data[at + 3] - (ox - dx * m);
    const wy = data[at + 4] - (oy - dy * m);
    const wz = data[at + 5] - (oz - dz * m);
    const f = wx * fx + wy * fy + wz * fz;
    // What of it the move can make up (c), and what it cannot (w - c).
    const [cx, cy, cz] = along ? [fx * f, fy * f, fz * f] : [wx - fx * f, wy - fy * f, wz - fz * f];
    if (Math.hypot(wx - cx, wy - cy, wz - cz) > 1e-3) continue; // the move cannot bring the two onto one line
    const size = Math.hypot(cx, cy, cz);
    if (size > reach || (best && size > best.size + 1e-6)) continue;
    const { i, j } = pairs[k];
    const one = { size, offset: [ox + cx, oy + cy, oz + cz], i, j };
    if (!best || size < best.size - 1e-6) [best, ties] = [one, [one]];
    else ties.push(one);
  }
  if (best && rank && ties.length > 1) {
    let low = Infinity;
    for (const one of ties) {
      const value = rank(one.i, one.j, one.offset);
      if (value < low) [low, best] = [value, one];
    }
  }
  return best && { offset: best.offset, i: best.i, j: best.j };
}

// One segment over two edges on one line, from the farthest end of either to the other's.
export function lineSpan(one, two) {
  const d = unit(sub(one[1], one[0]));
  const ends = [...one, ...two].map((p) => ({ p, t: dot(sub(p, one[0]), d) })).sort((p, q) => p.t - q.t);
  return [ends[0].p, ends[ends.length - 1].p];
}

// How far a mesh reaches along a direction.
export function reachAlong(mesh, n) {
  const p = mesh.positions;
  let reach = -Infinity;
  for (let i = 0; i < p.length; i += 3) reach = Math.max(reach, p[i] * n[0] + p[i + 1] * n[1] + p[i + 2] * n[2]);
  return reach;
}

// Whether a point lies on a flat face of a mesh, whose outward normal is n.
export function onFlatFace(mesh, face, point, n, tol = 0.01) {
  const start = mesh.faceGroups[face * 2];
  const end = start + mesh.faceGroups[face * 2 + 1];
  for (let i = start; i < end; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(mesh.positions, mesh.indices[i + k]));
    if (Math.abs(dot(sub(point, a), n)) > tol) return false;
    const sides = [[a, b], [b, c], [c, a]].map(([from, to]) => dot(cross(sub(to, from), sub(point, from)), n));
    if (sides.every((side) => side >= -1e-6) || sides.every((side) => side <= 1e-6)) return true;
  }
  return false;
}

// How much material lies behind a flat face: rays start inside each of the face's triangles and
// run straight in, against its outward normal n, to where they leave the object. Their shortest
// (wall) and longest (deepest) way out. Where they differ, the far side
// is not level with the face: a cut to just past the wall leaves material behind part of it, so
// pushing through cannot open a hole (a rod's end, whose rim sits on the thread). A ray that
// meets nothing, from rounding at a rim, does not count toward deepest.
export function wallDepths(mesh, face, n, parallel = null) {
  const start = mesh.faceGroups[face * 2];
  const end = start + mesh.faceGroups[face * 2 + 1];
  const back = mul(n, -1);
  const corners = (t) => [0, 1, 2].map((k) => at(mesh.positions, mesh.indices[t * 3 + k]));
  // All rays run in the same direction. Group their origins by position across that
  // direction so each triangle is tested only against rays that can actually reach it.
  const across = unit(cross(back, Math.abs(back[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  const samples = [];
  const sample = (from) => samples.push({ from, x: dot(from, across), d: Infinity });
  // A face of many triangles is sampled, not cast from every one.
  const step = 3 * Math.max(1, Math.ceil((end - start) / 3 / 100));
  for (let i = start; i < end; i += step) {
    const [a, b, c] = corners(i / 3);
    const mid = mul(add(add(a, b), c), 1 / 3);
    sample(mid);
    // Toward each corner too, so a narrow part of a large triangle is not missed.
    for (const corner of [a, b, c]) sample(add(mid, mul(sub(corner, mid), 0.9)));
  }
  samples.sort((a, b) => a.x - b.x);
  for (let f = 0; f < mesh.faceGroups.length / 2; f++) {
    if (f === face || parallel?.has(f)) continue;
    const from = mesh.faceGroups[2 * f];
    const to = from + mesh.faceGroups[2 * f + 1];
    for (let j = from; j < to; j += 3) {
      const [a, b, c] = corners(j / 3);
      const e1 = sub(b, a);
      const e2 = sub(c, a);
      const p = cross(back, e2);
      const det = dot(e1, p);
      if (Math.abs(det) < 1e-12) continue;
      const x = dot(a, across), y = dot(b, across), z = dot(c, across);
      const low = Math.min(x, y, z), high = Math.max(x, y, z);
      // Include the same tolerance as the barycentric tests below, even at a narrow rim.
      const pad = 2e-6 * (high - low) + 1e-9;
      let left = 0, right = samples.length;
      while (left < right) {
        const mid = (left + right) >>> 1;
        if (samples[mid].x < low - pad) left = mid + 1;
        else right = mid;
      }
      for (let i = left; i < samples.length && samples[i].x <= high + pad; i++) {
        const s = sub(samples[i].from, a);
        const u = dot(s, p) / det;
        if (u < -1e-6 || u > 1 + 1e-6) continue;
        const q = cross(s, e1);
        const v = dot(back, q) / det;
        if (v < -1e-6 || u + v > 1 + 1e-6) continue;
        const d = dot(e2, q) / det;
        if (d > 1e-4 && d < samples[i].d) samples[i].d = d;
      }
    }
  }
  const out = samples.map((sample) => sample.d).filter(Number.isFinite);
  return out.length ? { wall: Math.min(...out), deepest: Math.max(...out) } : { wall: Infinity, deepest: Infinity };
}

// How far a straight-sided cap can move before it reaches a change in cross-section.
export function straightBehind(mesh, face, n, parallel) {
  const level = dot(n, at(mesh.positions, mesh.indices[mesh.faceGroups[2 * face]]));
  let near = Infinity;
  for (let f = 0; f < mesh.faceGroups.length / 2; f++) {
    if (f === face || parallel.has(f)) continue;
    const start = mesh.faceGroups[2 * f];
    const end = start + mesh.faceGroups[2 * f + 1];
    for (let j = start; j < end; j++) {
      const i = 3 * mesh.indices[j], p = mesh.positions;
      near = Math.min(near, level - (n[0] * p[i] + n[1] * p[i + 1] + n[2] * p[i + 2]));
    }
  }
  return Number.isFinite(near) ? Math.max(0, near) : 0;
}

// An object's own directions, so a turned object is measured and stretched along itself: the
// normal of its largest flat area, then of the largest at right angles to that (or, without one,
// the bed's direction most across the first), then the third at right angles to both. Each is
// matched to the bed's x, y or z it lies nearest, pointing the same way, so Width, Depth and Height
// keep their meaning. Returns null when the object is not turned, or has no flat faces: then the
// bed's directions are its own. Otherwise three rows, in x, y, z order, a proper rotation.
export function frameOf(mesh) {
  const groups = [];
  for (let f = 0; f < mesh.facePlanar.length; f++) {
    const start = mesh.faceGroups[f * 2];
    const end = start + mesh.faceGroups[f * 2 + 1];
    if (!mesh.facePlanar[f] || end === start) continue;
    let area = 0;
    let n = null;
    for (let i = start; i < end; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at(mesh.positions, mesh.indices[i + k]));
      const across = cross(sub(b, a), sub(c, a));
      area += len(across) / 2;
      if (!n && len(across) > 1e-9) n = unit(across);
    }
    if (!n) continue;
    const same = groups.find((g) => Math.abs(dot(g.n, n)) > 1 - 1e-4);
    if (same) same.area += area;
    else groups.push({ n, area });
  }
  if (!groups.length) return null;
  groups.sort((a, b) => b.area - a.area);
  const first = groups[0].n;
  const second = groups.find((g) => Math.abs(dot(g.n, first)) < 1e-3);
  const bed = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const across = second ? second.n : [...bed].sort((a, b) => Math.abs(dot(a, first)) - Math.abs(dot(b, first)))[0];
  const third = unit(cross(first, across));
  const dirs = [first, cross(third, first), third];
  // Each bed direction takes the object direction nearest it, the closest pairs first. Two can be
  // as near (an object turned 45°), and the choice between them must not follow the object's
  // sizes, or stretching it would swap its Width and Depth: so x is settled before y before z,
  // and takes the direction that leans toward the bed direction after it.
  const rows = [null, null, null];
  const taken = new Set();
  const near = (value) => Math.round(value * 1e6);
  const pairs = dirs.flatMap((d, i) => [0, 1, 2].map((j) => {
    const way = d[j] < 0 ? -1 : 1;
    return { i, j, v: near(Math.abs(d[j])), lean: near(way * d[(j + 1) % 3]), lean2: near(way * d[(j + 2) % 3]) };
  })).sort((a, b) => b.v - a.v || a.j - b.j || b.lean - a.lean || b.lean2 - a.lean2);
  for (const { i, j } of pairs) {
    if (rows[j] || taken.has(i)) continue;
    rows[j] = dirs[i][j] < 0 ? mul(dirs[i], -1) : dirs[i];
    taken.add(i);
  }
  if (rows.every((row, j) => Math.abs(row[j]) > 1 - 1e-6)) return null;
  // A rotation, not a mirror: turn round the row least like its bed direction.
  if (dot(cross(rows[0], rows[1]), rows[2]) < 0) {
    const j = [0, 1, 2].sort((a, b) => Math.abs(rows[a][a]) - Math.abs(rows[b][b]))[0];
    rows[j] = mul(rows[j], -1);
  }
  return rows;
}

// A mesh's points in a frame's coordinates (frame as from frameOf; null leaves them as they are).
export function inFrame(mesh, frame) {
  if (!frame) return mesh;
  const p = mesh.positions;
  const out = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    for (let j = 0; j < 3; j++) out[i + j] = frame[j][0] * p[i] + frame[j][1] * p[i + 1] + frame[j][2] * p[i + 2];
  }
  return { ...mesh, positions: out };
}

// The size of a mesh along each of a frame's directions.
export function sizesIn(mesh, frame) {
  if (!frame) return [0, 1, 2].map((j) => mesh.bbox[j + 3] - mesh.bbox[j]);
  const p = inFrame(mesh, frame).positions;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], p[i]);
    hi[i % 3] = Math.max(hi[i % 3], p[i]);
  }
  return [0, 1, 2].map((j) => hi[j] - lo[j]);
}

// Where an object can be stretched along one axis (0 x, 1 y, 2 z) by `by` millimeters: a plane
// across it where every face it crosses runs along the axis, so the cross-section is the same on
// both sides, as near the middle as can be. A shrink also needs room for the slab it takes out,
// which ends at the plane. Returns the plane's place on the axis, or null where there is none.
export const stretchAt = (mesh, axis, by) => stretchIn(mesh, axis, by, true) ?? stretchIn(mesh, axis, by, false);
function stretchIn(mesh, axis, by, apart) {
  const { positions, indices } = mesh;
  const all = [];
  for (let i = axis; i < positions.length; i += 3) all.push(positions[i]);
  all.sort((a, b) => a - b);
  const levels = all.filter((v, i) => i === 0 || v - all[i - 1] > 1e-4);
  if (levels.length < 2) return null;
  // The gap between two neighboring levels is plain when no triangle across it leans along the axis.
  // Each triangle that does marks the first gap it is across and the one after its last, so that
  // a running sum tells of every gap: to mark them one by one took seconds on a rounded gear.
  const marks = new Int32Array(levels.length + 1);
  const steps = new Set(); // levels with a flat face across the axis
  const firstFrom = (value) => { // the first level no lower than this
    let [low, high] = [0, levels.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (levels[middle] < value) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(positions, indices[t + k]));
    const lo = Math.min(a[axis], b[axis], c[axis]);
    const hi = Math.max(a[axis], b[axis], c[axis]);
    if (hi - lo < 1e-4) {
      // A flat face across the axis: the cross-section is another on its other side.
      if (apart && len(cross(sub(b, a), sub(c, a))) > 1e-9) steps.add(firstFrom(lo - 1e-4));
      continue;
    }
    if (Math.abs(unit(cross(sub(b, a), sub(c, a)))[axis]) < 1e-3) continue;
    const from = firstFrom(lo - 1e-4);
    let to = firstFrom(hi + 1e-4);
    if (!(levels[to] <= hi + 1e-4)) to--;
    if (to <= from) continue;
    marks[from]++;
    marks[to]--;
  }
  let across = 0;
  const plain = levels.slice(1).map((_, g) => (across += marks[g]) === 0);
  const mid = (levels[0] + levels[levels.length - 1]) / 2;
  const room = Math.max(0, -by);
  let best = null;
  let longest = 0;
  for (let g = 0; g < plain.length; g++) {
    if (!plain[g] || (g > 0 && plain[g - 1] && !steps.has(g))) continue;
    let end = g;
    while (end + 1 < plain.length && plain[end + 1] && !steps.has(end + 1)) end++;
    const lo = levels[g];
    const hi = levels[end + 1];
    // Well clear of the ends of the plain part, where other faces begin: the display mesh can
    // sit up to its tolerance (0.05 mm) inside a curved face, so a plane close to one could clip
    // it. Through the middle of the object if that is plain, else through the middle of the part.
    const clear = Math.min(0.5, (hi - lo - room) / 2);
    if (clear <= 0) continue;
    const from = lo + room + clear;
    const to = hi - clear;
    const centered = mid + room / 2;
    const place = centered >= from && centered <= to ? centered : (from + to) / 2;
    // A shrink comes out of the longest part; a stretch goes in as near the middle as can be.
    if (best === null || (by < 0 ? hi - lo > longest + 1e-3 : Math.abs(place - mid) < Math.abs(best - mid))) [best, longest] = [place, hi - lo];
  }
  return best;
}

// ---------- Print checks ----------

// A face that leans more than 45° past upright, facing down, cannot be printed without support
// under it. The limit sits a little beyond 45° so that a 45° chamfer does not count. Each
// triangle is judged by its corners' normals, which are the surface's own: a flat triangle
// across a twisted surface (a threaded rod's 45° sides) can lean a few degrees more.
const OVERHANG = -0.72;

// The parts of a display mesh that overhang: for each face that has any, their area, the box
// around them, whether they are level, whether they are flat or nearly so (their triangles face
// within some 30° of one way, as a glyph's side does, which the kernel calls curved; the part of
// a round past 45° bends through 45°), and where its triangles are (first, count) among all the
// overhanging triangles, listed as corner indices.
const overhangs = new WeakMap();
export function overhangsOf(mesh) {
  let found = overhangs.get(mesh);
  if (found) return found;
  const { positions: p, normals, indices, faceGroups } = mesh;
  const faces = [];
  const triangles = [];
  for (let f = 0; f < faceGroups.length / 2; f++) {
    const start = faceGroups[f * 2];
    const first = triangles.length;
    let area = 0;
    let facing = [0, 0, 0]; // the triangles' unit normals, weighted by area
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = start; i < start + faceGroups[f * 2 + 1]; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at(p, indices[i + k]));
      const n = cross(sub(b, a), sub(c, a));
      const size = len(n);
      if (size < 1e-12) continue;
      const leans = normals ? add(add(at(normals, indices[i]), at(normals, indices[i + 1])), at(normals, indices[i + 2])) : n;
      if (!(len(leans) > 1e-12) || leans[2] / len(leans) > OVERHANG) continue;
      area += size / 2;
      facing = add(facing, mul(n, 0.5));
      triangles.push(indices[i], indices[i + 1], indices[i + 2]);
      for (const corner of [a, b, c]) {
        for (let k = 0; k < 3; k++) {
          box[k] = Math.min(box[k], corner[k]);
          box[k + 3] = Math.max(box[k + 3], corner[k]);
        }
      }
    }
    if (!(area > 0)) continue;
    // How far across it reaches, out from the middle of its box: a thread's sloping side, which
    // goes round, is a band no wider than the thread is deep.
    const [mx, my] = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
    let [inner, outer] = [Infinity, 0];
    for (let i = first; i < triangles.length; i++) {
      const out = Math.hypot(p[triangles[i] * 3] - mx, p[triangles[i] * 3 + 1] - my);
      inner = Math.min(inner, out);
      outer = Math.max(outer, out);
    }
    faces.push({ area, box, band: outer - inner, level: box[5] - box[2] < 1e-3, flat: len(facing) / area > 0.985, first, count: triangles.length - first });
  }
  found = { faces, triangles: new Uint32Array(triangles) };
  overhangs.set(mesh, found);
  return found;
}


export function unionBox(boxes) {
  const out = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const box of boxes) {
    for (let i = 0; i < 3; i++) {
      out[i] = Math.min(out[i], box[i]);
      out[i + 3] = Math.max(out[i + 3], box[i + 3]);
    }
  }
  return boxes.length ? out : null;
}

// ---------- Filling a region with triangles ----------

// The triangles that fill a region of the plane through all of its points: pts are [x, y], the
// first of them on its border and the rest inside it, and sides are the border's, [from, to] as
// indices into pts, each with the region on its left (so a hole runs the other way round). They
// are as near equal-sided as the points allow (Delaunay), and every side of the border is a side
// of one. Counterclockwise triples of indices in one list, or null where that cannot be done (a
// border that crosses itself, two points in one place).
// Points are put in one at a time into a triangle round them all, and sides turned over until
// none has a fourth point within its triangle's circle; then sides that cross the border are
// turned over until it is there. A half side e runs from T[e] to T[next(e)], and H[e] is the
// same side of the triangle next to it, the other way.
export function fillRegion(pts, sides) {
  const n = pts.length;
  const [x0, y0, x1, y1] = box2d(pts);
  const size = Math.max(x1 - x0, y1 - y0);
  if (!(size > 0) || sides.length < 3) return null;
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const all = [...pts, [cx - 30 * size, cy - 20 * size], [cx + 30 * size, cy - 20 * size], [cx, cy + 40 * size]];
  const T = [n, n + 1, n + 2];
  const H = [-1, -1, -1];
  const start = new Int32Array(n + 3).fill(-1); // a half side that begins at each point
  for (let k = 0; k < 3; k++) start[n + k] = k;
  const next = (e) => (e % 3 === 2 ? e - 2 : e + 1);
  const prev = (e) => (e % 3 === 0 ? e + 2 : e - 1);
  const side = (a, b, c) => {
    const [p, q, o] = [all[a], all[b], all[c]];
    return (q[0] - p[0]) * (o[1] - p[1]) - (q[1] - p[1]) * (o[0] - p[0]);
  };
  const inCircle = (a, b, c, d) => {
    const [ox, oy] = all[d];
    const [ax, ay, bx, by, ex, ey] = [all[a][0] - ox, all[a][1] - oy, all[b][0] - ox, all[b][1] - oy, all[c][0] - ox, all[c][1] - oy];
    const [aa, bb, cc] = [ax * ax + ay * ay, bx * bx + by * by, ex * ex + ey * ey];
    // More than rounding could make of nothing, so four points on one circle are left alone.
    const most = (Math.abs(bx * ey) + Math.abs(by * ex)) * aa + (Math.abs(ex * ay) + Math.abs(ey * ax)) * bb + (Math.abs(ax * by) + Math.abs(ay * bx)) * cc;
    return aa * (bx * ey - by * ex) + bb * (ex * ay - ey * ax) + cc * (ax * by - ay * bx) > 1e-14 * most;
  };
  const join = (e, h) => { H[e] = h; if (h >= 0) H[h] = e; };
  // The side a-b between triangles a b p and b a d becomes p-d.
  const turnOver = (e) => {
    const h = H[e];
    const [en, ep, hn, hp] = [next(e), prev(e), next(h), prev(h)];
    const [a, b, p, d] = [T[e], T[h], T[ep], T[hp]];
    const [pa, db] = [H[ep], H[hp]];
    T[e] = d;
    T[h] = p;
    join(e, db);
    join(h, pa);
    join(ep, hp);
    start[a] = hn;
    start[b] = en;
    start[d] = e;
    start[p] = h;
  };
  let at = 0; // the triangle the last point went into
  for (let i = 0; i < n; i++) {
    for (let walked = 0, moved = true; moved; walked++) {
      if (walked > T.length + 10) return null;
      moved = false;
      for (let k = 0; k < 3; k++) {
        const e = at * 3 + ((k + walked) % 3);
        if (H[e] >= 0 && side(T[e], T[next(e)], i) < 0) {
          at = Math.floor(H[e] / 3);
          moved = true;
          break;
        }
      }
    }
    const e = at * 3;
    const [a, b, c] = [T[e], T[e + 1], T[e + 2]];
    if ([a, b, c].some((k) => Math.hypot(all[k][0] - all[i][0], all[k][1] - all[i][1]) < 1e-10 * size)) return null;
    const [hb, hc] = [H[e + 1], H[e + 2]];
    const m = T.length;
    T[e + 2] = i; // a b i, b c i, c a i
    T.push(b, c, i, c, a, i);
    H.push(-1, -1, -1, -1, -1, -1);
    join(m, hb);
    join(m + 3, hc);
    join(e + 1, m + 2);
    join(m + 1, m + 5);
    join(m + 4, e + 2);
    [start[a], start[b], start[c], start[i]] = [e, m, m + 3, e + 2];
    const look = [e, m, m + 3];
    // Points all but in line can have rounding turn the same sides over for ever.
    for (let turns = 0; look.length; turns++) {
      if (turns > 12 * (i + 20)) return null;
      const one = look.pop();
      const h = H[one];
      if (h < 0 || !inCircle(T[one], T[h], T[prev(one)], T[prev(h)])) continue;
      const along = next(h);
      turnOver(one);
      look.push(one, along);
    }
  }
  // The half side from a to b, or -1. Round a corner of the outermost triangle the sides stop at
  // its edge, so they are looked through one way from the first, and then the other.
  const between = (a, b) => {
    let e = start[a];
    for (let k = 0; k < n + 3 && e >= 0; k++) {
      if (T[next(e)] === b) return e;
      e = H[prev(e)];
      if (e === start[a]) return -1;
    }
    e = start[a];
    for (let k = 0; k < n + 3 && H[e] >= 0; k++) {
      e = next(H[e]);
      if (T[next(e)] === b) return e;
    }
    return -1;
  };
  const border = new Set();
  for (const [a, b] of sides) {
    if (between(a, b) < 0) {
      // The sides between a and b, as pairs of points: the first has one end each side of a-b.
      let e = start[a];
      for (let k = 0; ; k++) {
        if (k > n + 3 || e < 0) return null;
        if (side(a, b, T[next(e)]) < 0 && side(a, b, T[prev(e)]) > 0) break;
        e = H[prev(e)];
      }
      const crossed = [];
      for (let x = next(e); ;) {
        crossed.push([T[x], T[next(x)]]);
        const h = H[x];
        if (h < 0) return null;
        const d = T[prev(h)];
        if (d === b) break;
        const off = side(a, b, d);
        if (off === 0 || crossed.length > T.length) return null;
        x = off > 0 ? next(h) : prev(h);
      }
      for (let k = 0; crossed.length; k++) {
        if (k > 1000 + 50 * crossed.length) return null;
        const [p, q] = crossed.shift();
        const x = between(p, q);
        if (x < 0) return null;
        const [c, d] = [T[prev(x)], T[prev(H[x])]];
        // Only a side across a quad with no corner turned in can be turned over.
        if (!(side(c, d, p) * side(c, d, q) < 0)) crossed.push([p, q]);
        else {
          turnOver(x);
          if (c !== a && c !== b && d !== a && d !== b && side(a, b, c) * side(a, b, d) < 0) crossed.push([c, d]);
        }
      }
      if (between(a, b) < 0) return null;
    }
    border.add(a * (n + 3) + b);
  }
  // Inside: every triangle on the left of the border, and those joined to one across no border.
  const inside = new Uint8Array(T.length / 3);
  const look = sides.map(([a, b]) => Math.floor(between(a, b) / 3));
  const out = [];
  while (look.length) {
    const t = look.pop();
    if (inside[t]) continue;
    inside[t] = 1;
    const tri = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]];
    if (tri.some((i) => i >= n)) return null;
    out.push(...tri);
    for (let e = t * 3; e < t * 3 + 3; e++) if (!border.has(T[e] * (n + 3) + T[next(e)])) look.push(Math.floor(H[e] / 3));
  }
  return out;
}

// ---------- Domes ----------

// A dome over a flat face is lofted through copies of the face's outline shrunk toward a middle
// point, DOME_SECTIONS of them counting the outline itself (kernel-core.js, dome).
export const DOME_SECTIONS = 16;

// A copy of a dome's outline a fraction t of the way along its curve from the rim (t = 0) to the
// top (t = 1), for an outline an average a from its middle: how much it is shrunk toward the top
// (s, 1 at the rim) and how far it has risen (or sunk, for a negative height). Up to a height of a
// the dome is a sphere's cap, so a round face gets an exact one; taller, it is half an ellipsoid,
// as a sphere's cap would be wider than its own outline. The copies are spaced evenly along the
// curve, so none is far from the next and the kernel's surface through them stays between them.
export function domeSection(a, height, t) {
  const rise = Math.abs(height);
  if (rise >= a) {
    const angle = (t * Math.PI) / 2;
    return [Math.cos(angle), height * Math.sin(angle)];
  }
  const sphere = (a * a + rise * rise) / (2 * rise);
  const angle = Math.asin(Math.min(1, a / sphere)) * (1 - t);
  return [(sphere * Math.sin(angle)) / a, Math.sign(height) * (sphere * Math.cos(angle) - (sphere - rise))];
}

// The point a dome rises to, for an outline pts ([u, v], in order, either way round) about the
// face's middle [0, 0]. Shrunk toward it, the outline must stay inside itself, so every point of
// the outline has to be seen from it across the face. That is the middle where it can be;
// otherwise, as for an L, the point farthest from the outline of those that see all of it. null
// for an outline no point sees all of, as a U.
export function domeMiddle(loop, want = null) {
  const pts = polygonArea(loop) < 0 ? [...loop].reverse() : loop;
  const [x0, y0, x1, y1] = box2d(pts);
  const size = Math.hypot(x1 - x0, y1 - y0);
  const slack = 1e-4 * size;
  const sides = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    const length = Math.hypot(bx - x, by - y);
    if (length > 1e-12) sides.push({ x, y, nx: (y - by) / length, ny: (bx - x) / length });
  }
  if (sides.length < 3) return null;
  const distance = ([x, y], side) => (x - side.x) * side.nx + (y - side.y) * side.ny;
  const point = want || [0, 0];
  if (sides.every((side) => distance(point, side) > slack)) return point;
  if (want) return null;

  // Intersect the inward half-planes. Even a very narrow arm of an L can contain a
  // valid top. Moving each side inward finds the point with the greatest clearance.
  function region(margin) {
    let polygon = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (const side of sides) {
      const clipped = [];
      let a = polygon[polygon.length - 1];
      let da = distance(a, side) - margin;
      for (const b of polygon) {
        const db = distance(b, side) - margin;
        if ((da > 0) !== (db > 0)) {
          const t = da / (da - db);
          clipped.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        }
        if (db > 0) clipped.push(b);
        a = b;
        da = db;
      }
      if (!clipped.length) return null;
      polygon = clipped;
    }
    return polygon;
  }
  let lo = slack, hi = size;
  let best = region(lo);
  if (!best) return null;
  while (hi - lo > slack) {
    const margin = (lo + hi) / 2;
    const possible = region(margin);
    if (possible) { best = possible; lo = margin; }
    else hi = margin;
  }
  return [0, 1].map((c) => best.reduce((sum, p) => sum + p[c], 0) / best.length);
}

// Two directions across a plane with normal n.
export function acrossOf(n) {
  const u = unit(Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]));
  return [u, cross(n, u)];
}

// The outer outline of a flat face of a mesh, with normal n: its points, in order, and the middle
// of the face's area. null for a face with no area.
function faceRim(mesh, face, n) {
  const { positions, indices, faceGroups } = mesh;
  const start = faceGroups[face * 2];
  const end = start + faceGroups[face * 2 + 1];
  // The face's border: the edges of its triangles that only one of them has.
  const border = new Map();
  let middle = [0, 0, 0];
  let area = 0;
  for (let i = start; i < end; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(positions, indices[i + k]));
    const size = len(cross(sub(b, a), sub(c, a))) / 2;
    middle = add(middle, mul(add(add(a, b), c), size / 3));
    area += size;
    for (let j = 0; j < 3; j++) {
      const [p, q] = [indices[i + j], indices[i + (j + 1) % 3]];
      if (!border.delete(`${q},${p}`)) border.set(`${p},${q}`, q);
    }
  }
  if (!(area > 0)) return null;
  middle = mul(middle, 1 / area);
  // The border's loops, by following each edge to the next; the outer one encloses the most.
  const next = new Map([...border].map(([pair, q]) => [Number(pair.split(',')[0]), q]));
  const [u, v] = acrossOf(n);
  const flat = (p) => [dot(sub(p, middle), u), dot(sub(p, middle), v)];
  let outer = null;
  const seen = new Set();
  for (const first of next.keys()) {
    if (seen.has(first)) continue;
    const loop = [];
    for (let at0 = first; at0 != null && !seen.has(at0); at0 = next.get(at0)) {
      seen.add(at0);
      loop.push(at(positions, at0));
    }
    if (loop.length > 2 && (!outer || Math.abs(polygonArea(loop.map(flat))) > Math.abs(polygonArea(outer.map(flat))))) outer = loop;
  }
  return outer && { outer, middle };
}

// Where a dome on a flat face of a mesh rises to: the point want (on the face) if it sees all of
// the outline, or else, with no want, the point domeMiddle finds. null where there is none.
export function domeTop(mesh, face, n, want = null) {
  const rim = faceRim(mesh, face, n);
  if (!rim) return null;
  const [u, v] = acrossOf(n);
  const flat = (p) => [dot(sub(p, rim.middle), u), dot(sub(p, rim.middle), v)];
  const top = domeMiddle(rim.outer.map(flat), want && flat(want));
  return top && { top: add(rim.middle, add(mul(u, top[0]), mul(v, top[1]))), outer: rim.outer };
}

// Whether a face of a mesh can be domed: it is flat and some point of it sees all of its outline.
const domeable = new WeakMap();
export function canDome(mesh, face) {
  if (!mesh || !mesh.facePlanar[face]) return false;
  if (!domeable.has(mesh)) domeable.set(mesh, new Map());
  const known = domeable.get(mesh);
  if (!known.has(face)) {
    const start = mesh.faceGroups[face * 2];
    const ok = mesh.faceGroups[face * 2 + 1] > 0 && Boolean(domeTop(mesh, face, at(mesh.normals, mesh.indices[start])));
    known.set(face, ok);
  }
  return known.get(face);
}

// The outline of a dome on a flat face of a mesh, drawn while the kernel is too slow to show each
// height: line segments (as previewRound takes them) for the shrunk copies of the face's outer
// outline and for lines from its corners up to the top (want, or the one domeTop finds). null
// where the face cannot be domed.
export function domeOutline(mesh, face, n, height, want = null) {
  const found = domeTop(mesh, face, n, want);
  if (!found) return null;
  const { top, outer } = found;
  const a = outer.reduce((sum, p) => sum + len(sub(p, top)), 0) / outer.length;
  const point = (p, t) => {
    const [s, z] = domeSection(a, height, t);
    return add(add(top, mul(sub(p, top), s)), mul(n, z));
  };
  const lines = [];
  for (let k = 1; k < DOME_SECTIONS; k++) {
    const t = k / DOME_SECTIONS;
    outer.forEach((p, i) => lines.push(...point(p, t), ...point(outer[(i + 1) % outer.length], t)));
  }
  // Lines up from about a dozen points of the outline, evenly spaced along it.
  const ribs = Math.min(outer.length, 12);
  for (let r = 0; r < ribs; r++) {
    const p = outer[Math.floor((r * outer.length) / ribs)];
    for (let k = 0; k < DOME_SECTIONS * 2; k++) lines.push(...point(p, k / (DOME_SECTIONS * 2)), ...point(p, (k + 1) / (DOME_SECTIONS * 2)));
  }
  return lines;
}

// ---------- Face to face ----------

// A 3 × 3 turn (rows) by angle radians about a unit axis.
function turnMatrix(axis, angle) {
  const [x, y, z] = axis;
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c]
  ];
}
const turned = (m, p) => [dot(m[0], p), dot(m[1], p), dot(m[2], p)];
const times = (a, b) => a.map((row) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
const ONE = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// A direction square to n.
const across = (n) => unit(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
// The smallest turn that takes unit direction a onto unit direction b; half a turn about a
// direction square to a (the target face's own, prefer) where they are opposite.
function arc(a, b, prefer = null) {
  const d = Math.max(-1, Math.min(1, dot(a, b)));
  if (d > 1 - 1e-12) return ONE;
  if (d < -1 + 1e-12) {
    const axis = prefer && Math.abs(dot(prefer, a)) < 1e-6 ? unit(prefer) : across(a);
    return turnMatrix(axis, Math.PI);
  }
  return turnMatrix(unit(cross(a, b)), Math.acos(d));
}
// Entries within a hair of 0 or ±1 made exact, so a quarter turn of a box is one exactly.
const tidyTurn = (m) => m.map((row) => row.map((v) => {
  const r = Math.round(v);
  return Math.abs(r) <= 1 && Math.abs(v - r) < 1e-12 ? r : v;
}));

// Face to face: the move that turns an object and brings one of its flat faces (from: { c, n, e },
// the middle of the face's outline, its outward normal and the way its longest straight edge
// runs, or null) against another object's flat face (to: { c, n, e }), touching it. The object is
// turned no more than it has to be to set the faces against each other, then about the other
// face's normal until its edges are square with the other face's. As a 4 × 4 matrix, 16 numbers
// in columns, as THREE's Matrix4 holds them.
// gap: how far off the other face it stays. center: true lines up the face's middle with the
//   other's, false moves it only along the other's normal. spin: degrees about the other face's
//   normal, counterclockwise seen from outside, after the edges are square.
export function faceToFace({ from, to, gap = 0, center = true, spin = 0 }) {
  const n1 = unit(from.n), nT = unit(to.n);
  const first = arc(n1, mul(nT, -1), across(nT));
  // How far the object turns about the normal so its face's edge lies along the other face's
  // longest edge or square to it, whichever is nearest.
  const flatOf = (d) => (d ? sub(d, mul(nT, dot(d, nT))) : null);
  const edgeT = flatOf(to.e);
  const mine = flatOf(from.e && turned(first, from.e));
  let lineUp = 0;
  if (edgeT && len(edgeT) > 1e-9 && mine && len(mine) > 1e-9) {
    const [a, u] = [unit(mine), unit(edgeT)];
    const phi = Math.atan2(dot(cross(a, u), nT), dot(a, u));
    lineUp = phi - (Math.PI / 2) * Math.round(phi / (Math.PI / 2));
    if (Math.abs(lineUp) < 1e-12) lineUp = 0;
  }
  const r = tidyTurn(times(turnMatrix(nT, lineUp + (spin * Math.PI) / 180), first));
  const c1 = from.c;
  const toMiddle = sub(to.c, c1);
  const slide = center ? sub(toMiddle, mul(nT, dot(toMiddle, nT))) : [0, 0, 0];
  const lift = dot(to.c, nT) + gap - dot(c1, nT);
  // p → r (p − c1) + c1 + slide + lift nT, as r p + t.
  const t = add(sub(add(c1, slide), turned(r, c1)), mul(nT, lift));
  return [r[0][0], r[1][0], r[2][0], 0, r[0][1], r[1][1], r[2][1], 0, r[0][2], r[1][2], r[2][2], 0, t[0], t[1], t[2], 1];
}

// ---------- Moving corners ----------

// The corners of a closed loop of straight edges, in order round it: segs are the ends of each
// edge, in any order and either way round. Null where they do not make one loop.
export function loopOrder(segs, near = 1e-6) {
  if (segs.length < 3) return null;
  const same = (p, q) => len(sub(p, q)) < near;
  const used = new Set([0]);
  const pts = [segs[0][0]];
  let at = segs[0][1];
  while (used.size < segs.length) {
    const i = segs.findIndex((seg, j) => !used.has(j) && (same(seg[0], at) || same(seg[1], at)));
    if (i < 0) return null;
    pts.push(at);
    used.add(i);
    at = same(segs[i][0], at) ? segs[i][1] : segs[i][0];
  }
  return same(at, pts[0]) ? pts : null;
}

// The plane that best fits a loop of points (Newell's normal, through their middle), and how far
// the furthest of them lies from it.
export function flatness(pts) {
  let n = [0, 0, 0];
  let o = [0, 0, 0];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    n = add(n, [(p[1] - q[1]) * (p[2] + q[2]), (p[2] - q[2]) * (p[0] + q[0]), (p[0] - q[0]) * (p[1] + q[1])]);
    o = add(o, p);
  });
  n = unit(n);
  o = mul(o, 1 / pts.length);
  return { n, o, off: Math.max(...pts.map((p) => Math.abs(dot(sub(p, o), n)))) };
}

// A simple polygon (a loop of points round normal n) in triangles, as triples of indices into it,
// by cutting off one ear at a time.
export function earClip(pts, n) {
  const u = unit(Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]));
  const v = cross(n, u);
  const flat = pts.map((p) => [dot(p, u), dot(p, v)]);
  const turn = (a, b, c) => (flat[b][0] - flat[a][0]) * (flat[c][1] - flat[a][1]) - (flat[b][1] - flat[a][1]) * (flat[c][0] - flat[a][0]);
  // A corner on the ear's edge counts as inside it, or an ear could reach across a notch.
  const inside = (p, a, b, c) => turn(a, b, p) >= -1e-12 && turn(b, c, p) >= -1e-12 && turn(c, a, p) >= -1e-12;
  const left = pts.map((_, i) => i);
  // Round the normal, the loop turns left at each convex corner.
  const area = left.reduce((sum, i) => sum + turn(0, i, (i + 1) % pts.length), 0);
  if (area < 0) left.reverse();
  const out = [];
  let guard = left.length * left.length;
  while (left.length > 3 && guard-- > 0) {
    for (let k = 0; k < left.length; k++) {
      const [a, b, c] = [left[(k + left.length - 1) % left.length], left[k], left[(k + 1) % left.length]];
      if (turn(a, b, c) <= 0) continue;
      if (left.some((p) => p !== a && p !== b && p !== c && inside(p, a, b, c))) continue;
      out.push([a, b, c]);
      left.splice(k, 1);
      break;
    }
  }
  if (left.length !== 3) return null;
  out.push(left);
  return out;
}

// Whether two triangles pass through each other: an edge of one goes through the inside of the
// other. Triangles that only touch, along an edge or at a corner they share, do not. slack: how far
// through, in millimeters, the edge must reach and how far inside it must go through, for meshes
// that stray that far from the faces they stand for.
export function trianglesCross(a, b, eps = 1e-6, slack = 0) {
  const pierces = (tri, p, q) => {
    const e1 = sub(tri[1], tri[0]);
    const e2 = sub(tri[2], tri[0]);
    const d = sub(q, p);
    const h = cross(d, e2);
    const det = dot(e1, h);
    if (Math.abs(det) < 1e-12) return false;
    const s = sub(p, tri[0]);
    const bu = dot(s, h) / det;
    const qv = cross(s, e1);
    const bv = dot(d, qv) / det;
    const t = dot(e2, qv) / det;
    if (!(t > eps && t < 1 - eps && bu > eps && bv > eps && bu + bv < 1 - eps)) return false;
    if (!slack) return true;
    const n = cross(e1, e2);
    const twice = len(n);
    const through = Math.abs(dot(d, n)) / twice;
    return Math.min(t, 1 - t) * through > slack && Math.min((bu * twice) / len(e2), (bv * twice) / len(e1), ((1 - bu - bv) * twice) / len(sub(e2, e1))) > slack;
  };
  for (let i = 0; i < 3; i++) {
    if (pierces(b, a[i], a[(i + 1) % 3]) || pierces(a, b[i], b[(i + 1) % 3])) return true;
  }
  return false;
}

// Whether a mesh (vertices as x, y, z runs, triangles as index triples) passes through itself
// within a box [[x, y, z], [x, y, z]], where a change was made. faceOf: which face each triangle
// is of, where known: then only triangles of different faces are compared, since a face's own
// triangles can overlap a little where they crowd into a point. slack: see trianglesCross.
// moved: which triangles may be where they were not (one for each, 1 or 0), where that is known:
// two that both stayed cannot newly cross, and are not compared.
export function meshFolds(vertices, triangles, box, eps = 1e-6, faceOf = null, slack = 0, moved = null) {
  const tris = [];
  for (let i = 0; i < triangles.length; i += 3) {
    // Most triangles of a large solid lie outside the box: told from their numbers as they are,
    // before anything is made of them (a drag's preview asks this at every step).
    const [a, b, c] = [triangles[i] * 3, triangles[i + 1] * 3, triangles[i + 2] * 3];
    let outside = false;
    for (let k = 0; k < 3 && !outside; k++) {
      const [x, y, z] = [vertices[a + k], vertices[b + k], vertices[c + k]];
      outside = Math.max(x, y, z) < box[0][k] - eps || Math.min(x, y, z) > box[1][k] + eps;
    }
    if (outside) continue;
    const tri = [a, b, c].map((at) => [vertices[at], vertices[at + 1], vertices[at + 2]]);
    const low = [0, 1, 2].map((k) => Math.min(tri[0][k], tri[1][k], tri[2][k]));
    const high = [0, 1, 2].map((k) => Math.max(tri[0][k], tri[1][k], tri[2][k]));
    tris.push({ tri, low, high, face: faceOf ? faceOf[i / 3] : i, moved: moved ? moved[i / 3] === 1 : true });
  }
  tris.sort((p, q) => p.low[0] - q.low[0]);
  const crosses = (p, q) => {
    if (p.face === q.face) return false;
    if (p.high[0] < q.low[0] - eps || q.high[0] < p.low[0] - eps || p.high[1] < q.low[1] - eps || q.high[1] < p.low[1] - eps || p.high[2] < q.low[2] - eps || q.high[2] < p.low[2] - eps) return false;
    if (p.tri.some((a) => q.tri.some((b) => len(sub(a, b)) < 1e-4))) return false;
    return trianglesCross(p.tri, q.tri, eps, slack);
  };
  if (moved) {
    // Each that moved against every other, once: a few against the many that stayed, which are
    // not gone through pair by pair among themselves.
    for (let i = 0; i < tris.length; i++) {
      if (!tris[i].moved) continue;
      for (let j = 0; j < tris.length && tris[j].low[0] <= tris[i].high[0] + eps; j++) {
        if (j === i || (tris[j].moved && j < i)) continue;
        if (crosses(tris[i], tris[j])) return true;
      }
    }
    return false;
  }
  for (let i = 0; i < tris.length; i++) {
    for (let j = i + 1; j < tris.length && tris[j].low[0] <= tris[i].high[0] + eps; j++) {
      const [p, q] = [tris[i], tris[j]];
      if (p.face === q.face) continue;
      if (p.high[1] < q.low[1] - eps || q.high[1] < p.low[1] - eps || p.high[2] < q.low[2] - eps || q.high[2] < p.low[2] - eps) continue;
      // Neighbors, sharing a corner, only touch: near a point where many thin triangles meet,
      // rounding would have them cross.
      if (p.tri.some((a) => q.tri.some((b) => len(sub(a, b)) < 1e-4))) continue;
      if (trianglesCross(p.tri, q.tri, eps, slack)) return true;
    }
  }
  return false;
}

// ---------- Text wrapped round a cylinder ----------

// A drawing with wrap: { r, inner } lies on a cylinder that touches its plane at plane.o, n out of
// the material (toward the axis on a hole's wall), x the way it reads, y along the axis (see
// wrappedLetters in kernel-core.js). Its points (u, v) are measured over the surface: u round it
// along x, v along y, both from plane.o.
function wrapFrame({ plane, wrap }) {
  const n = unit(plane.n);
  const x = unit(plane.x);
  return { n, x, y: cross(n, x), r: wrap.r, inner: Boolean(wrap.inner), center: add(plane.o, mul(n, wrap.inner ? wrap.r : -wrap.r)) };
}
// Straight out from the axis at u.
const radialAt = (f, u) => {
  const a = u / f.r;
  return add(mul(f.n, f.inner ? -Math.cos(a) : Math.cos(a)), mul(f.x, Math.sin(a)));
};
// The point (u, v) of a wrapped drawing, lifted off the surface out of the material.
export function wrapPoint(sketch, u, v, lift = 0) {
  const f = wrapFrame(sketch);
  return add(add(f.center, mul(radialAt(f, u), f.inner ? f.r - lift : f.r + lift)), mul(f.y, v));
}
// Out of the material at u.
export function wrapNormal(sketch, u) {
  const f = wrapFrame(sketch);
  const radial = radialAt(f, u);
  return f.inner ? mul(radial, -1) : radial;
}
// Where a point lies over the surface: (u, v).
export function unwrapPoint(sketch, p) {
  const f = wrapFrame(sketch);
  const q = sub(p, f.center);
  const a = Math.atan2(dot(q, f.x), f.inner ? -dot(q, f.n) : dot(q, f.n));
  return [a * f.r, dot(q, f.y)];
}
// Where a ray (from, along) meets the surface on the side seen: the near side of a post, the far
// side of a hole's wall; (u, v), or null.
export function rayOnWrap(sketch, from, along) {
  const f = wrapFrame(sketch);
  const flat = (w) => sub(w, mul(f.y, dot(w, f.y)));
  const [o, d] = [flat(sub(from, f.center)), flat(along)];
  const [a, b, c] = [dot(d, d), 2 * dot(o, d), dot(o, o) - f.r * f.r];
  const disc = b * b - 4 * a * c;
  if (a < 1e-12 || disc < 0) return null;
  const t = (-b + (f.inner ? 1 : -1) * Math.sqrt(disc)) / (2 * a);
  return t > 0 ? unwrapPoint(sketch, add(from, mul(along, t))) : null;
}
// Flat triangles (x, y runs, three points each) split until no side is longer than most, so that
// laid over a curved surface they follow it.
export function splitTriangles(flat, most) {
  const out = [];
  const stack = [];
  for (let i = 0; i + 5 < flat.length; i += 6) stack.push([[flat[i], flat[i + 1]], [flat[i + 2], flat[i + 3]], [flat[i + 4], flat[i + 5]]]);
  while (stack.length) {
    const tri = stack.pop();
    const sides = [0, 1, 2].map((k) => Math.hypot(tri[(k + 1) % 3][0] - tri[k][0], tri[(k + 1) % 3][1] - tri[k][1]));
    const k = sides.indexOf(Math.max(...sides));
    if (sides[k] <= most || out.length > 600000) {
      out.push(...tri[0], ...tri[1], ...tri[2]);
      continue;
    }
    const [p, q, r] = [tri[k], tri[(k + 1) % 3], tri[(k + 2) % 3]];
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    stack.push([p, m, r], [m, q, r]);
  }
  return out;
}

// What a wrapped drawing makes when it is pulled, for a preview drawn while a slow pull is dragged:
// its areas at both ends and its sides, as triangles, and its outline at both ends with an upright
// edge where the outline turns a corner, as line pieces. parts: its areas (partsOf); flat: their
// triangles as (u, v) runs, three points each; most: the longest side left straight on the curve.
// Each point is given as where it lies on the surface (base), the way out of the material there
// (out) and how far along that way it goes (at: 0 on the surface, 1 at the full pull), so a pull
// of d puts it at base + out * at * d, which the preview works out again at each step.
export function wrappedPrism(sketch, parts, flat, most) {
  const tris = { base: [], out: [], at: [] };
  const lines = { base: [], out: [], at: [] };
  const put = (into, [u, v], at) => {
    into.base.push(...wrapPoint(sketch, u, v));
    into.out.push(...wrapNormal(sketch, u));
    into.at.push(at);
  };
  const capped = splitTriangles(flat, most);
  for (const at of [0, 1]) for (let i = 0; i + 1 < capped.length; i += 2) put(tris, [capped[i], capped[i + 1]], at);
  for (const loop of parts.flatMap((part) => [part.outer, ...part.holes])) {
    loop.forEach((b, i) => {
      const a = loop[(i + loop.length - 1) % loop.length];
      const c = loop[(i + 1) % loop.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / most));
      for (let k = 0; k < steps; k++) {
        const p = [b[0] + ((c[0] - b[0]) * k) / steps, b[1] + ((c[1] - b[1]) * k) / steps];
        const q = [b[0] + ((c[0] - b[0]) * (k + 1)) / steps, b[1] + ((c[1] - b[1]) * (k + 1)) / steps];
        for (const [point, at] of [[p, 0], [q, 0], [q, 1], [p, 0], [q, 1], [p, 1]]) put(tris, point, at);
        for (const at of [0, 1]) {
          put(lines, p, at);
          put(lines, q, at);
        }
      }
      const u = [b[0] - a[0], b[1] - a[1]];
      const w = [c[0] - b[0], c[1] - b[1]];
      if (Math.abs(Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1])) > 0.35) {
        put(lines, b, 0);
        put(lines, b, 1);
      }
    });
  }
  return { tris, lines };
}
// The points of a wrappedPrism part, { base, out, at }, with the pull d: x, y, z runs.
export function pulledPoints({ base, out, at }, d) {
  const xyz = new Float32Array(base.length);
  for (let i = 0; i < at.length; i++) {
    const k = at[i] * d;
    for (let j = 0; j < 3; j++) xyz[i * 3 + j] = base[i * 3 + j] + out[i * 3 + j] * k;
  }
  return xyz;
}

// The plane corners moved together slide across: through them, where three or more not on one
// line fix it (null where any of them lies off it by more than near); else the plane through
// them nearest to level: level through one, and through two at different heights tilted only as
// far as they need (upright through two straight above each other, square to y). { o, n, u, v }:
// o their middle, n pointing up (or else toward +y, then +x), and u, v the plane's own
// directions, u level where it can be, to measure a slide along.
export function cornerPlane(pts, near = 1e-4) {
  if (!pts.length) return null;
  const o = mul(pts.reduce((sum, p) => add(sum, p), [0, 0, 0]), 1 / pts.length);
  const [p0] = pts;
  const p1 = pts.reduce((best, p) => (len(sub(p, p0)) > len(sub(best, p0)) ? p : best), p0);
  const span = len(sub(p1, p0));
  let n;
  if (span < near) n = [0, 0, 1];
  else {
    const d = mul(sub(p1, p0), 1 / span);
    const offLine = (p) => len(cross(sub(p, p0), d));
    const p2 = pts.reduce((best, p) => (offLine(p) > offLine(best) ? p : best), p0);
    if (offLine(p2) >= near) {
      n = unit(cross(d, sub(p2, p0)));
      if (pts.some((p) => Math.abs(dot(sub(p, p0), n)) > near)) return null;
    } else if (Math.abs(d[2]) > 1 - 1e-9) n = [0, 1, 0];
    else n = unit(cross(d, unit(cross(d, [0, 0, 1]))));
  }
  return planeAxes(o, n);
}

// A plane through o with normal n, as cornerPlane gives one: n turned to point up (or else toward
// +y, then +x), u level where it can be (toward +x or +y), v up the slope.
export function planeAxes(o, n) {
  n = unit(n);
  const up = n[2] > 1e-9 || (Math.abs(n[2]) <= 1e-9 && (n[1] > 1e-9 || (Math.abs(n[1]) <= 1e-9 && n[0] > 0)));
  if (!up) n = mul(n, -1);
  let u = Math.hypot(n[0], n[1]) < 1e-9 ? [1, 0, 0] : unit(cross(n, [0, 0, 1]));
  if (u[0] < -1e-9 || (Math.abs(u[0]) <= 1e-9 && u[1] < 0)) u = mul(u, -1);
  let v = cross(n, u);
  if (v[2] < -1e-9 || (Math.abs(v[2]) <= 1e-9 && v[1] < 0)) v = mul(v, -1);
  return { o, n, u, v };
}

// The plane corners selected together slide across, after q is added to those selected (pts),
// whose plane is plane ({ o, n, u, v, locked }, or null for none yet); or null where q may not be
// added. The first corner takes the level one, and a second keeps it, however it was turned
// (turnedPlane), wherever the two lie. A third or later keeps the plane where they all lie on it,
// and else the plane through them all is taken, where they lie in one; from the third on the plane
// is fixed (locked), so a corner off it is not added. o is their middle.
export function planeWith(plane, pts, q, near = 1e-4) {
  const all = [...pts, q];
  const middle = mul(all.reduce((sum, p) => add(sum, p), [0, 0, 0]), 1 / all.length);
  const fixed = all.length >= 3;
  const kept = (from) => ({ ...planeAxes(middle, from.n), locked: fixed });
  if (!pts.length || !plane) return { ...cornerPlane([q]), locked: false };
  if (!fixed || all.every((p) => Math.abs(dot(sub(p, q), plane.n)) <= near)) return kept(plane);
  if (plane.locked) return null;
  const through = cornerPlane(all, near);
  return through && { ...through, locked: fixed };
}
// The middle of the square a plane is shown as: o, or at where the plane has one. Corners that slide
// across a plane take o along with them, while the square stays where it is.
const planeMiddle = (plane) => plane.at || plane.o;
// The plane after what lies in it has moved by the vector by: the square it is shown as stays put as
// they slide across it, and goes with them only off it.
export function slidPlane(plane, by) {
  return { ...plane, o: add(plane.o, by), at: add(planeMiddle(plane), mul(plane.n, dot(by, plane.n))) };
}
// How far each way the square is to reach to hold these points, from half: grown in whole steps, so
// that it stays as it is while they move about inside it.
export function planeGrown(plane, half, pts) {
  const need = planeCover({ ...plane, o: planeMiddle(plane) }, pts);
  while (half < need) half *= 1.5;
  return half;
}
// The plane turned by degrees about the line through its middle along axis, as an arc turns it:
// its own directions worked out again from its normal (planeAxes), so u stays level where it can.
export function turnedPlane(plane, axis, degrees) {
  const a = (degrees * Math.PI) / 180;
  const k = unit(axis);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  // Rodrigues' rotation about k.
  const turn = (d) => add(add(mul(d, c), mul(cross(k, d), s)), mul(k, dot(k, d) * (1 - c)));
  return { ...plane, ...planeAxes(plane.o, turn(plane.n)), ...(plane.at ? { at: add(plane.o, turn(sub(plane.at, plane.o))) } : {}) };
}
// The four sides of the square a plane is shown as (half: how far it reaches each way from its middle):
// two along u, then two along v, [[a, b], ...].
export function planeSides(plane) {
  const { u, v, half = 10 } = plane;
  const at = (a, b) => add(planeMiddle(plane), add(mul(u, a * half), mul(v, b * half)));
  return [[at(-1, -1), at(1, -1)], [at(-1, 1), at(1, 1)], [at(-1, -1), at(-1, 1)], [at(1, -1), at(1, 1)]];
}
// The turns of a plane about axis (turnedPlane), in degrees over -180 up to 180, at which it lies
// square to one of ways (normals), { turn, i: -1, j }, or one of its sides runs the same way as a
// straight edge (theirs, [[a, b], ...]), { turn, i, j } for side i (planeSides) and theirs[j]. Its
// sides do not turn with it as an object's edges do (u stays level), so edgeCatches cannot say:
// a side can only run along an edge square to the normal, and whether one does is looked up there.
// A side that keeps its way however the plane turns catches nothing. Turns the same but for
// rounding are made one, a way's where there is one, so the edges there are found with it.
export function planeCatches(plane, theirs, ways, axis) {
  const k = unit(axis);
  const n = plane.n;
  const out = edgeCatches([[[0, 0, 0], n]], ways.map((way) => [[0, 0, 0], way]), k).map((c) => ({ ...c, i: -1 }));
  const along = mul(k, dot(k, n));
  const flat = sub(n, along);
  const side = cross(k, n);
  theirs.forEach(([p, q], j) => {
    const e = unit(sub(q, p));
    // The turned normal along the edge: a cos(turn) + b sin(turn) + c, which is to be nothing.
    const [a, b, c] = [dot(flat, e), dot(side, e), dot(along, e)];
    const size = Math.hypot(a, b);
    if (size < 1e-3 || Math.abs(c) > size * (1 + 1e-6)) return;
    const middle = Math.atan2(b, a);
    const apart = Math.acos(Math.max(-1, Math.min(1, -c / size)));
    for (const angle of apart < 1e-6 || apart > Math.PI - 1e-6 ? [middle + apart] : [middle + apart, middle - apart]) {
      const turn = (angle * 180) / Math.PI;
      const { u, v } = turnedPlane(plane, k, turn);
      const first = len(cross(u, e)) < 1e-3 ? 0 : len(cross(v, e)) < 1e-3 ? 2 : -1;
      if (first >= 0) out.push({ turn, i: first, j }, { turn, i: first + 1, j });
    }
  });
  const SAME = 1e-3;
  for (const c of out) {
    c.turn -= 360 * Math.round(c.turn / 360);
    if (c.turn <= -180 + SAME) c.turn += 360;
  }
  out.sort((c, d) => c.turn - d.turn);
  for (let from = 0; from < out.length;) {
    let to = from + 1;
    while (to < out.length && out[to].turn - out[from].turn < SAME) to++;
    const same = out.slice(from, to);
    const { turn } = same.find((c) => c.i < 0) || same[0];
    for (const c of same) c.turn = turn;
    from = to;
  }
  return out;
}
// How far each way from its middle a plane shown as a square must reach to hold corners pts, with
// a margin, so none sits on its border.
export function planeCover(plane, pts) {
  const reach = pts.reduce((most, p) => {
    const d = sub(p, plane.o);
    return Math.max(most, Math.abs(dot(d, plane.u)), Math.abs(dot(d, plane.v)));
  }, 0);
  return reach + Math.max(2, 0.15 * reach);
}
// The plane after corners are taken out, leaving pts: as it was, centered on those left, and fixed
// only while three or more are left, as when they were picked (planeWith): with fewer, a corner off
// it may join again, through a plane of its own.
export const planeLeft = (plane, pts) => (pts.length ? { ...plane, at: undefined, o: mul(pts.reduce((sum, p) => add(sum, p), [0, 0, 0]), 1 / pts.length), locked: pts.length >= 3 } : null);

// A loop of corners of a face that does not stay flat, cut into triangles one way whichever corner
// its list starts at and whichever way round it runs, so the kernel (movedCorners) and a drag's
// preview (previewMesh), which list a face's corners from different starts, cut it alike: they
// cut a bent hexagon differently, and the preview showed a solid of another size. Triangles as
// triples of indices into pts, or null.
export function loopTriangles(pts) {
  let order = pts.map((_, i) => i);
  const n = flatness(pts).n;
  const ref = Math.abs(dot(n, [0.267, 0.534, 0.802])) > 1e-3 ? [0.267, 0.534, 0.802] : [0.802, -0.267, 0.534];
  if (dot(n, ref) < 0) order.reverse();
  const key = (p) => p.map((v) => Math.round(v * 1e6));
  const less = (p, q) => {
    const [a, b] = [key(p), key(q)];
    return a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2];
  };
  const start = order.reduce((best, i, k) => (less(pts[i], pts[order[best]]) ? k : best), 0);
  order = [...order.slice(start), ...order.slice(0, start)];
  const ordered = order.map((i) => pts[i]);
  const tris = earClip(ordered, flatness(ordered).n);
  return tris && tris.map((tri) => tri.map((k) => order[k]));
}

// Whether a loop of points, seen along n, crosses itself: two sides that are not neighbors meet.
// only: the sides to test against all the others (each by where it starts), where the rest are
// known not to cross one another: of a gear's outline of thousands of points a move stirs a few.
export function loopCrosses(pts, n, only = null) {
  const u = unit(Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]));
  const v = cross(n, u);
  const flat = pts.map((p) => [dot(p, u), dot(p, v)]);
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const meet = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  const m = flat.length;
  if (only) {
    for (const i of only) {
      for (let j = 0; j < m; j++) {
        if (j === i || j === (i + 1) % m || (j + 1) % m === i) continue;
        if (meet(flat[i], flat[(i + 1) % m], flat[j], flat[(j + 1) % m])) return true;
      }
    }
    return false;
  }
  for (let i = 0; i < m; i++) {
    for (let j = i + 2; j < m; j++) {
      if (i === 0 && j === m - 1) continue;
      if (meet(flat[i], flat[(i + 1) % m], flat[j], flat[(j + 1) % m])) return true;
    }
  }
  return false;
}

// Whether a side of one outline of a flat face crosses a side of another of its outlines (a hole,
// or the outline about the holes), which loopCrosses, asked of each by itself, cannot see. loops:
// each its points in order, in a plane square to n. stirred: for each loop the sides to ask it
// of (side i runs from point i to the next), or null for every side. Outlines that only touch,
// as a hole tangent to a side does, do not cross: each end of a side has to be clear of the
// other side's line by more than eps.
export function loopsCross(loops, n, stirred = null, eps = 1e-6) {
  if (loops.length < 2) return false;
  const u = unit(Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]));
  const v = cross(n, u);
  const flat = loops.map((loop) => loop.map((p) => [dot(p, u), dot(p, v)]));
  const boxes = flat.map((loop) => loop.reduce(([x0, y0, x1, y1], [x, y]) => [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)], [Infinity, Infinity, -Infinity, -Infinity]));
  // How far c is to the left of the line from a to b.
  const off = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
  const apart = (s, t) => (s > eps && t < -eps) || (s < -eps && t > eps);
  const meet = (a, b, c, d) => apart(off(a, b, c), off(a, b, d)) && apart(off(c, d, a), off(c, d, b));
  for (let k = 0; k < flat.length; k++) {
    const mine = flat[k];
    const sides = stirred ? stirred[k] : mine.map((_, i) => i);
    for (const i of sides) {
      const [a, b] = [mine[i], mine[(i + 1) % mine.length]];
      for (let other = 0; other < flat.length; other++) {
        // With every side asked, each pair of outlines is met once.
        if (other === k || (!stirred && other < k)) continue;
        const [x0, y0, x1, y1] = boxes[other];
        if (Math.max(a[0], b[0]) < x0 - eps || Math.min(a[0], b[0]) > x1 + eps || Math.max(a[1], b[1]) < y0 - eps || Math.min(a[1], b[1]) > y1 + eps) continue;
        const theirs = flat[other];
        for (let j = 0; j < theirs.length; j++) if (meet(a, b, theirs[j], theirs[(j + 1) % theirs.length])) return true;
      }
    }
  }
  return false;
}

// Whether a face with straight sides, its corners moved from was to now (each a loop in the same
// order), turns over on itself, which no test of faces crossing other faces can see: a flat face
// whose outline crosses itself or comes to run the other way round, a twisted four-sided one whose
// patch turns over (its normal, bilinear across the patch, faces back at a corner), or a bent one
// with more sides a triangle of which faces back (cut as loopTriangles cuts it). The kernel and a
// drag's preview both ask it, so they agree. only: see loopCrosses.
export function faceTurns(was, now, flatOff = 1e-5, only = null) {
  const n = flatness(was).n;
  const turned = (normal) => !(dot(normal, n) > 1e-9);
  if (flatness(now).off < flatOff) return loopCrosses(now, n, only) || turned(flatness(now).n);
  if (now.length === 4) {
    const [a, b, c, d] = now;
    return [cross(sub(b, a), sub(d, a)), cross(sub(b, a), sub(c, b)), cross(sub(c, d), sub(d, a)), cross(sub(c, d), sub(c, b))].some(turned);
  }
  // Each triangle against itself as it was, whichever way round the cut lists it. One that had no
  // area (a corner part-way along a straight side, which a display mesh's rounding sets a hair
  // to one side or the other) faced no way to begin with, so it cannot have turned.
  const tris = loopTriangles(was);
  return !tris || tris.some(([i, j, k]) => {
    const area = cross(sub(now[j], now[i]), sub(now[k], now[i]));
    const [u, v] = [sub(was[j], was[i]), sub(was[k], was[i])];
    const before = cross(u, v);
    if (len(before) < 1e-5 * Math.max(dot(u, u), dot(v, v))) return false;
    return len(area) > 1e-9 && !(dot(area, before) > 0);
  });
}

// Points each moved by its own move; and whether a patch of rows of points ({ p, d }, see
// corners.js) so moved turns over: a cell of it that faces back from the way it faced.
export const movedPoints = (p, d) => p.map((q, i) => add(q, d[i]));
export function gridTurns({ p, d }) {
  const now = p.map((row, j) => movedPoints(row, d[j]));
  const facing = (g, j, i) => cross(sub(g[j + 1][i + 1], g[j][i]), sub(g[j + 1][i], g[j][i + 1]));
  return p.slice(1).some((row, j) => row.slice(1).some((_, i) => {
    const was = facing(p, j, i);
    return len(was) > 1e-9 && !(dot(was, facing(now, j, i)) > 0);
  }));
}

// A drag's preview of moved corners (a display mesh, { positions, indices, faceGroups }, with its
// points at the corners moved), made as the kernel makes the solid (movedCorners in
// kernel-core.js) so it looks like what a release makes: a face that stays flat is cut into
// triangles again from its moved outline, a four-sided one that does not is a twisted patch (a
// grid of PATCH by PATCH across its corners), and one with more sides keeps the triangles of its
// outline as it was. Moving the mesh's own points kept its old triangles, which folded over one
// another once a corner crossed a face's middle (a concave face, a twisted side): they flickered,
// and read as the solid passing through itself where the kernel made it whole.
// cornerPreview works out once which points move and the outline of each face they touch (null
// where a face has points inside it or holes, whose triangles then just move); previewMesh makes
// the mesh for a move by `by`, with box, the space it changed in, for previewFolds.
// follow: the faces with curved edges or holes that the move touches, as the kernel plans them
// (cornerFollow in kernel-core.js), or null for none: those are drawn by their plan (followFace).
const PATCH = 8;
const PREVIEW_FLAT = 1e-4; // mm off flat a face of the preview may be and stay flat: its points are single precision
export function cornerPreview(mesh, pts, follow = null, near = 1e-3) {
  const { positions, indices, faceGroups } = mesh;
  const moved = new Set();
  for (let v = 0; v < positions.length / 3; v++) {
    if (pts.some((p) => Math.abs(positions[v * 3] - p[0]) < near && Math.abs(positions[v * 3 + 1] - p[1]) < near && Math.abs(positions[v * 3 + 2] - p[2]) < near)) moved.add(v);
  }
  const faces = new Map(); // face -> its outline, as point numbers in order, or null
  const followed = new Map((follow?.faces || []).map((one) => [one.face, one]));
  // Where the solid's edges end. A point of an outline at which an edge ends is a corner of it,
  // though the outline runs straight on there (a side that another face's edge meets part-way):
  // the kernel has it as one, and without it the face was remade with a side that swept past it,
  // and a move the kernel makes was refused.
  let ends = null;
  const edgeEnd = (p) => {
    if (!mesh.edgeGroups || !mesh.edgeLines) return false;
    if (!ends) {
      ends = [];
      for (let e = 0; e < mesh.edgeGroups.length / 2; e++) {
        for (const i of [mesh.edgeGroups[e * 2], mesh.edgeGroups[e * 2] + mesh.edgeGroups[e * 2 + 1] - 1]) ends.push([mesh.edgeLines[i * 3], mesh.edgeLines[i * 3 + 1], mesh.edgeLines[i * 3 + 2]]);
      }
    }
    return ends.some((q) => Math.abs(q[0] - p[0]) < near && Math.abs(q[1] - p[1]) < near && Math.abs(q[2] - p[2]) < near);
  };
  let cones = null; // a cone's side whose point moves: face -> { tip, base, height, shares: [[point, share of the move]] }
  for (let f = 0; f < faceGroups.length / 2; f++) {
    const [start, count] = [faceGroups[f * 2], faceGroups[f * 2 + 1]];
    const tri = indices.subarray(start, start + count);
    if (followed.has(f) || !tri.some((v) => moved.has(v))) continue;
    const uses = new Map();
    const next = new Map();
    for (let t = 0; t < tri.length; t += 3) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [tri[t + k], tri[t + ((k + 1) % 3)]];
        const key = a < b ? `${a},${b}` : `${b},${a}`;
        uses.set(key, (uses.get(key) || 0) + 1);
        next.set(a, [...(next.get(a) || []), b]);
      }
    }
    const rim = new Map();
    for (const [a, list] of next) for (const b of list) if (uses.get(a < b ? `${a},${b}` : `${b},${a}`) === 1) rim.set(a, b);
    let loop = null;
    if (rim.size >= 3) {
      loop = [];
      let v = rim.keys().next().value;
      while (loop.length <= rim.size && !(loop.length && v === loop[0])) {
        loop.push(v);
        v = rim.get(v);
      }
      // One outline and no hole; its corners are the points where it turns (a twisted face from
      // an earlier move is a grid, with points along its sides and inside it).
      if (loop.length !== rim.size) loop = null;
      else {
        const at = (i) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
        const turnsAt = (k) => {
          const [a, b, c] = [at(loop[(k + loop.length - 1) % loop.length]), at(loop[k]), at(loop[(k + 1) % loop.length])];
          const [u, w] = [sub(b, a), sub(c, b)];
          return len(cross(u, w)) > 1e-4 * len(u) * len(w);
        };
        loop = loop.filter((v, k) => turnsAt(k) || edgeEnd(at(v)));
        // Remade only as the kernel remakes faces: a flat one with straight sides, or a twisted
        // four-sided one. A curved face (a cone's side) just has its points moved.
        const flat = mesh.facePlanar ? mesh.facePlanar[f] === 1 : flatness(loop.map(at)).off < 1e-4;
        if (!(loop.length >= 3 && (flat || loop.length === 4))) loop = null;
        // Every point that moves must be one of its corners, or the outline is not what moves.
        if (loop && tri.some((v) => moved.has(v) && !loop.includes(v))) loop = null;
      }
    }
    faces.set(f, loop);
    // A cone's side whose point moves (all it moves) is made again from its foot to the new point
    // by the kernel (coneTip, movedCorners): each of its points moves along its line from the foot,
    // by as much of the move as it is of the way up from the foot to the point.
    if (!loop) {
      const at = (i) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
      const own = [...new Set(tri)];
      const tips = own.filter((v) => moved.has(v));
      const tip = tips.length && at(tips[0]);
      if (tip && tips.every((v) => len(sub(at(v), tip)) < 1e-3)) {
        // Its foot lies in the flat face it stands on (a cone's base): of the flat faces, the one
        // whose plane holds the most of the points round its edge (its seam, a straight line up to
        // the point, is edge too). By plane, not by shared points: a side drawn as a grid
        // (gridFace in kernel-core.js) has points of its own along the foot.
        const edge = [...rim.keys()].filter((v) => !moved.has(v)).map(at);
        let foot = [];
        for (let g = 0; g < faceGroups.length / 2; g++) {
          if (g === f || !(mesh.facePlanar && mesh.facePlanar[g] === 1)) continue;
          const plane = flatness([...new Set(indices.subarray(faceGroups[g * 2], faceGroups[g * 2] + faceGroups[g * 2 + 1]))].map(at));
          const on = edge.filter((q) => Math.abs(dot(sub(q, plane.o), plane.n)) < 1e-3);
          if (on.length > foot.length) foot = on;
        }
        const base = foot.length >= 3 && flatness(foot);
        const height = base && dot(sub(tip, base.o), base.n);
        if (base && base.off < 1e-3 && Math.abs(height) > 1e-6) {
          (cones ??= new Map()).set(f, { tip, base, height, shares: own.filter((v) => !moved.has(v)).map((v) => [v, dot(sub(at(v), base.o), base.n) / height]) });
        }
      }
    }
  }
  return { mesh, pts, moved: [...moved], faces, cones: cones || new Map(), followed, lines: follow?.lines || [] };
}
// fillRegion for points some of which are in one place (to within near): those are taken as one
// point. Null where none are, or where the region still cannot be filled.
function filledAsOne(pts, sides, near = 1e-6) {
  const cell = near * 8;
  const cells = new Map();
  let merged = false;
  const to = pts.map(([x, y], i) => {
    const [cx, cy] = [Math.floor(x / cell), Math.floor(y / cell)];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const j of cells.get(`${cx + dx},${cy + dy}`) || []) {
          if (Math.hypot(pts[j][0] - x, pts[j][1] - y) < near) {
            merged = true;
            return j;
          }
        }
      }
    }
    const key = `${cx},${cy}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
    return i;
  });
  if (!merged) return null;
  // The points that are left, numbered anew for the filling and back again for its triangles.
  const kept = to.flatMap((j, i) => (j === i ? [i] : []));
  const place = new Map(kept.map((i, k) => [i, k]));
  const tris = fillRegion(kept.map((i) => pts[i]), sides.map(([p, q]) => [place.get(to[p]), place.get(to[q])]).filter(([p, q]) => p !== q));
  return tris && tris.map((k) => kept[k]);
}

// A face that follows, as its plan has it for a move by `by`: { positions, indices, fault, near },
// fault 'fold' where it would turn over and 'stiff' where the kernel has no plan for such a move.
// near: the points round which the face changes, as they were and as they are: the outline where
// it moves and each side's other end, and the strips that bend. The rest of the face, though it is
// drawn again, covers what it covered, so nothing can newly cross it there (previewMesh's box).
function followFace({ loops, strips, rest, reversed }, by) {
  const positions = [];
  const indices = [];
  const near = [];
  let swept = null;
  const put = (pts, tris) => {
    const base = positions.length / 3;
    for (const p of pts) positions.push(...p);
    for (const [a, b, c] of tris) indices.push(...(reversed ? [a, c, b] : [a, b, c]).map((i) => i + base));
  };
  const went = ({ p, d }) => add(p, mul(by, d));
  // A flat face whose outline stays in one plane is filled again within it.
  if (loops) {
    const now = loops.map((loop) => loop.map(went));
    const { n, o } = flatness(now[0]);
    if (now.flat().every((p) => Math.abs(dot(sub(p, o), n)) < PREVIEW_FLAT)) {
      // Only the sides an end of which moves can newly cross another, and a loop none of which
      // moves is as it was.
      const stirred = (loop) => loop.flatMap(({ d }, i) => (d || loop[(i + 1) % loop.length].d ? [i] : []));
      if (loops.some((loop, i) => { const only = stirred(loop); return only.length > 0 && faceTurns(loop.map(({ p }) => p), now[i], PREVIEW_FLAT, only); })) return { positions, indices, fault: 'fold', near };
      // Nor may a side that moves cross a hole, or a hole's the outline (as the kernel asks, in stillFlat).
      if (loopsCross(now, n, loops.map(stirred))) return { positions, indices, fault: 'fold', near };
      loops.forEach((loop, k) => loop.forEach(({ p, d }, i) => {
        if (d || loop[(i + 1) % loop.length].d || loop[(i + loop.length - 1) % loop.length].d) near.push(p, now[k][i]);
      }));
      // What its sides pass over as they move, as triangles: all of the face that is where it was
      // not, while it stays in the plane it was in (swept; null where it leaves that plane).
      const lay = flatness(loops[0].map(({ p }) => p));
      if (now.flat().every((p) => Math.abs(dot(sub(p, lay.o), lay.n)) < PREVIEW_FLAT)) {
        swept = [];
        loops.forEach((loop, k) => loop.forEach(({ p, d }, i) => {
          const j = (i + 1) % loop.length;
          const [q, e] = [loop[j].p, loop[j].d];
          if (e) swept.push([p, q, now[k][j]]);
          if (d) swept.push([p, now[k][j], now[k][i]]);
        }));
      }
      const u = unit(Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]));
      const v = cross(n, u);
      const sides = [];
      let first = 0;
      for (const loop of now) {
        loop.forEach((_, i) => sides.push([first + i, first + ((i + 1) % loop.length)]));
        first += loop.length;
      }
      const spots = now.flat().map((p) => [dot(p, u), dot(p, v)]);
      // A hole that touches the outline has a point where the outline has one, and two points in
      // one place cannot be filled between: they are filled as the one point they are.
      const tris = fillRegion(spots, sides) || filledAsOne(spots, sides);
      if (tris) {
        put(now.flat(), Array.from({ length: tris.length / 3 }, (_, t) => tris.slice(t * 3, t * 3 + 3)));
        return { positions, indices, fault: null, near, swept };
      }
      // An outline that cannot be filled though it does not cross itself (a hole that touches it
      // at a point) is drawn by its strips, as a face that bends is: called a fold, no move of
      // such a face across its plane could be dragged.
      if (!strips) return { positions, indices, fault: 'fold', near };
    }
  }
  if (!strips) return { positions, indices, fault: 'stiff', near };
  let fault = null;
  for (const { p, poly, shares } of strips) {
    if (poly) {
      const now = poly.map((q, i) => add(q, mul(by, shares[i])));
      if (faceTurns(poly, now, PREVIEW_FLAT)) fault = 'fold';
      put(now, now.slice(2).map((_, i) => [0, i + 1, i + 2]));
      near.push(...poly, ...now);
      continue;
    }
    const grid = { p, d: shares.map((row) => row.map((share) => mul(by, share))) };
    if (gridTurns(grid)) fault = 'fold';
    const wide = p[0].length;
    const bent = p.flatMap((row, j) => movedPoints(row, grid.d[j]));
    near.push(...p.flat(), ...bent);
    put(bent, p.slice(1).flatMap((_, j) => p[0].slice(1).flatMap((__, i) => {
      const a = j * wide + i;
      return [[a, a + 1, a + wide + 1], [a, a + wide + 1, a + wide]];
    })));
  }
  // What stays of the face, on its own surface, comes last (stays: how many of the indices are its).
  let stays = 0;
  if (rest) {
    const at = (i) => rest.positions.slice(i * 3, i * 3 + 3);
    put(Array.from({ length: rest.positions.length / 3 }, (_, i) => at(i)), Array.from({ length: rest.indices.length / 3 }, (_, t) => rest.indices.slice(t * 3, t * 3 + 3)));
    stays = rest.indices.length;
  }
  return { positions, indices, fault, near, stays };
}
// How much of a move of corners each point of a solid's edge lines (x, y, z runs) goes along with:
// [where it begins in the runs, its share], for those that move. The corners go all the way, and
// a point of a curved edge that ends at one (prep.lines) by how far along it is.
export function lineShares(prep, lines) {
  const out = [];
  // A drawn point lies off the straight pieces between a curve's points by as much as the curve
  // bows between them: on an arc 140 mm across that is more than the 0.02 mm allowed for
  // rounding, and its points stayed behind while their neighbors moved.
  const bowOf = (line) => Math.max(...line.slice(1, -1).map(({ p }, j) => {
    const [a, b] = [line[j].p, line[j + 2].p];
    const way = sub(b, a);
    return len(sub(p, add(a, mul(way, dot(sub(p, a), way) / (dot(way, way) || 1)))));
  }));
  const curves = prep.lines.filter((line) => line.length > 2).map((line) => {
    const bow = bowOf(line);
    return { line, near: 0.02 + bow, box: [0, 1, 2].map((k) => [Math.min(...line.map(({ p }) => p[k])) - 0.1 - bow, Math.max(...line.map(({ p }) => p[k])) + 0.1 + bow]) };
  });
  for (let i = 0; i < lines.length; i += 3) {
    const q = [lines[i], lines[i + 1], lines[i + 2]];
    if (prep.pts.some((p) => Math.abs(q[0] - p[0]) < 1e-3 && Math.abs(q[1] - p[1]) < 1e-3 && Math.abs(q[2] - p[2]) < 1e-3)) {
      out.push([i, 1]);
      continue;
    }
    let best = { off: Infinity, share: 0 };
    for (const { line, box, near } of curves) {
      if (box.some(([low, high], k) => q[k] < low || q[k] > high)) continue;
      for (let j = 1; j < line.length; j++) {
        const [a, b] = [line[j - 1], line[j]];
        const way = sub(b.p, a.p);
        const t = Math.max(0, Math.min(1, dot(sub(q, a.p), way) / (dot(way, way) || 1)));
        const off = len(sub(q, add(a.p, mul(way, t))));
        if (off < near && off < best.off) best = { off, share: a.d + (b.d - a.d) * t };
      }
    }
    if (best.share) out.push([i, best.share]);
  }
  return out;
}
export function previewMesh(prep, by) {
  const { mesh, moved, faces, cones, followed } = prep;
  const pos = Array.from(mesh.positions);
  for (const v of moved) for (let c = 0; c < 3; c++) pos[v * 3 + c] += by[c];
  let turns = false; // a face turned over on itself (faceTurns), or a cone's point through its foot
  let stiff = false; // a face the kernel has no plan for (followFace)
  for (const { tip, base, height, shares } of cones.values()) {
    for (const [v, share] of shares) for (let c = 0; c < 3; c++) pos[v * 3 + c] += by[c] * share;
    if (!(dot(sub(add(tip, by), base.o), base.n) / height > 1e-3)) turns = true;
  }
  const at = (v, list = pos) => [list[v * 3], list[v * 3 + 1], list[v * 3 + 2]];
  const out = [];
  const groups = [];
  // The faces filled again in their own plane, each with what its sides passed over (followFace).
  const refilled = new Map();
  const stayed = []; // of the faces that bend, the parts that stay: [from, to) in the indices
  const box = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  const grow = (p) => p.forEach((x, c) => {
    box[0][c] = Math.min(box[0][c], x);
    box[1][c] = Math.max(box[1][c], x);
  });
  // A triangle turned to face as the face did.
  const facing = (a, b, c, n) => (dot(cross(sub(at(b), at(a)), sub(at(c), at(a))), n) < 0 ? [a, c, b] : [a, b, c]);
  for (let f = 0; f < mesh.faceGroups.length / 2; f++) {
    const [start, count] = [mesh.faceGroups[f * 2], mesh.faceGroups[f * 2 + 1]];
    const first = out.length;
    const loop = faces.get(f);
    const own = () => { for (let i = start; i < start + count; i++) out.push(mesh.indices[i]); };
    if (followed.has(f)) {
      const made = followFace(followed.get(f), by);
      if (made.fault === 'stiff') stiff = true;
      if (made.fault) {
        turns = true;
        own();
      } else {
        const base = pos.length / 3;
        for (const x of made.positions) pos.push(x);
        for (const i of made.indices) out.push(i + base);
        // The box of what changed holds only where the face changes (near): held to the whole
        // of a gear's end, the test for folds went through every triangle of the gear.
        for (const q of made.near) grow(q);
        if (made.swept) refilled.set(f, made.swept);
        if (made.stays) stayed.push([out.length - made.stays, out.length]);
      }
      groups.push(first, out.length - first);
      continue;
    }
    if (faces.has(f)) for (let i = start; i < start + count; i++) { grow(at(mesh.indices[i], mesh.positions)); grow(at(mesh.indices[i])); }
    if (!loop) own();
    else {
      const was = loop.map((v) => at(v, mesh.positions));
      const now = loop.map((v) => at(v));
      const n = flatness(was).n;
      if (flatness(now).off < PREVIEW_FLAT) {
        const tris = earClip(now, n);
        if (tris) for (const [a, b, c] of tris) out.push(...facing(loop[a], loop[b], loop[c], n));
        else own();
      } else if (loop.length === 4) {
        const [a, b, c, d] = now;
        const base = pos.length / 3;
        for (let j = 0; j <= PATCH; j++) {
          for (let i = 0; i <= PATCH; i++) {
            const [s, t] = [i / PATCH, j / PATCH];
            pos.push(...add(mul(add(a, mul(sub(b, a), s)), 1 - t), mul(add(d, mul(sub(c, d), s)), t)));
          }
        }
        const v = (i, j) => base + j * (PATCH + 1) + i;
        for (let j = 0; j < PATCH; j++) {
          for (let i = 0; i < PATCH; i++) out.push(...facing(v(i, j), v(i + 1, j), v(i + 1, j + 1), n), ...facing(v(i, j), v(i + 1, j + 1), v(i, j + 1), n));
        }
      } else {
        const tris = loopTriangles(was);
        if (tris) for (const [a, b, c] of tris) out.push(...facing(loop[a], loop[b], loop[c], n));
        else own();
      }
      if (faceTurns(was, now, PREVIEW_FLAT)) turns = true;
    }
    groups.push(first, out.length - first);
  }
  // The faces the move leaves as they are, which keep their own points, and so their own normals.
  const kept = Uint8Array.from({ length: mesh.faceGroups.length / 2 }, (_, f) => (!followed.has(f) && !faces.has(f) && !cones.has(f) ? 1 : 0));
  return { positions: Float32Array.from(pos), indices: Uint32Array.from(out), faceGroups: Uint32Array.from(groups), box, turns, stiff, followed: followed.size > 0, kept, refilled, stayed };
}
// Whether a preview (previewMesh) passes through itself where it changed, as the kernel would
// refuse it (foldsIn in kernel-core.js). Along a curved edge, a face drawn by its plan and the mesh
// beside it stray from each other by as much as each does from the edge (SLACK), which is no fold.
const SLACK = 0.12; // mm
//
// Only what moved is tested, against all there is: the faces made again, the strips of a face that
// bends (not the part of it that stays, stayed), and, of a face filled again in its own plane
// (refilled), what its sides passed over. The rest of such a face covers what it covered, where
// nothing crossed it before; tested whole, the hundreds of thin triangles that fill a plate of
// holes were each set against every triangle of every hole.
export function previewFolds(preview, eps = 1e-3) {
  const { indices, faceGroups, positions, box, turns, followed, kept, refilled, stayed = [] } = preview;
  if (turns) return true;
  if (!(box[0][0] <= box[1][0])) return false;
  const faces = faceGroups.length / 2;
  if (!kept || !refilled) {
    const faceOf = new Int32Array(indices.length / 3);
    for (let f = 0; f < faces; f++) faceOf.fill(f, faceGroups[f * 2] / 3, (faceGroups[f * 2] + faceGroups[f * 2 + 1]) / 3);
    return meshFolds(positions, indices, box, eps, faceOf, followed ? SLACK : 0);
  }
  const extra = [...refilled.values()].reduce((sum, list) => sum + list.length, 0);
  const points = new Float32Array(positions.length + extra * 9);
  points.set(positions);
  const [tris, faceOf, moved] = [[], [], []];
  let next = positions.length / 3;
  for (let f = 0; f < faces; f++) {
    const [start, count] = [faceGroups[f * 2], faceGroups[f * 2 + 1]];
    if (!refilled.has(f)) {
      for (let i = start; i < start + count; i += 3) {
        tris.push(indices[i], indices[i + 1], indices[i + 2]);
        faceOf.push(f);
        moved.push(kept[f] || stayed.some(([from, to]) => i >= from && i < to) ? 0 : 1);
      }
      continue;
    }
    for (const tri of refilled.get(f)) {
      for (const p of tri) points.set(p, (next++) * 3);
      tris.push(next - 3, next - 2, next - 1);
      faceOf.push(f);
      moved.push(1);
    }
  }
  return meshFolds(points, tris, box, eps, faceOf, followed ? SLACK : 0, Uint8Array.from(moved));
}

// ---------- Face colors ----------

// A solid's faces can each have a color of their own: { [face index]: '#rrggbb' }, for the faces of
// one display mesh. A change makes a new mesh with its faces in another order, so carryFaceColors
// works out the colors of a new mesh from those of the old ones it was made from
// (sources: [{ mesh, colors }]), by where the faces are:
// - the same mesh moved, turned or mirrored has the same faces in the same order;
// - otherwise a new face takes the color of the painted old face that at least a quarter of its
//   sampled points lie on, facing the same way: a face the change left alone, cut in pieces,
//   trimmed or made larger;
// - a painted old face that no new face lies on was moved, where the change is one that moves
//   faces (moved: a pull, push, dome or corner move, not a cut or a merge, which only bury a face
//   or cut it away): the new face over it, facing its way, takes its color, or with no flat one
//   there every curved one over it (the faces of a dome). Not a face of a source that went into
//   this solid (gone: one merged into it or cut out of it): the face over it is another's (a
//   pocket's floor took the color of the cutter's top).
// Returns the new colors, or null where none is left.
const FACE_SAMPLES = 16;

// The colors of a solid's faces for another mesh of the same solid whose faces are cut up another
// way: made low poly, smooth again, or low poly with another detail. Each face takes the color most
// of it lies nearest to, however far off facets that large are from the curve.
export function nearestColors(old, colors, mesh) {
  if (!colors || !Object.keys(colors).length) return undefined;
  const tris = [];
  for (let f = 0; f < old.faceGroups.length / 2; f++) {
    for (const t of faceTriangles(old, f)) {
      const mid = mul(add(add(t.a, t.b), t.c), 1 / 3);
      tris.push({ ...t, mid, reach: Math.max(len(sub(t.a, mid)), len(sub(t.b, mid)), len(sub(t.c, mid))), color: colors[f] || null });
    }
  }
  const nearest = (q, n) => {
    let best = null;
    let least = Infinity;
    for (const t of tris) {
      // One that faces away is the other side of a thin wall.
      if (len(sub(q, t.mid)) - t.reach >= least || dot(t.n, n) < 0.2) continue;
      const d = distanceToTriangle(q, t);
      if (d < least) [best, least] = [t, d];
    }
    return best && best.color;
  };
  const out = {};
  for (let f = 0; f < mesh.faceGroups.length / 2; f++) {
    const votes = new Map();
    for (const { q, n } of faceSamples(mesh, f)) {
      const color = nearest(q, n);
      votes.set(color, (votes.get(color) || 0) + 1);
    }
    const [color] = [...votes].reduce((a, b) => (b[1] > a[1] ? b : a), [null, 0]);
    if (color) out[f] = color;
  }
  return Object.keys(out).length ? out : undefined;
}
export function carryFaceColors(sources, mesh, moved = true) {
  const live = sources.filter((s) => s.mesh && s.colors && Object.keys(s.colors).length);
  if (!live.length || !mesh) return null;
  if (live.length === 1 && sameFacesMoved(live[0].mesh, mesh)) return { ...live[0].colors };
  const faces = mesh.faceGroups.length / 2;
  const box = mesh.bbox || [0, 0, 0, 0, 0, 0];
  const tol = 0.12 + 1e-4 * Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]);
  const painted = [];
  for (const { mesh: old, colors, gone = false } of live) {
    for (const [face, color] of Object.entries(colors)) {
      const tris = faceTriangles(old, Number(face));
      if (!tris.length) continue;
      const [lo, hi] = faceBox(old, Number(face));
      painted.push({ old, colors, face: Number(face), color, tris, lo: lo.map((v) => v - tol), hi: hi.map((v) => v + tol), planar: Boolean(old.facePlanar?.[Number(face)]), placed: false, gone });
    }
  }
  if (!painted.length) return null;
  const inBox = (q, p) => q[0] >= p.lo[0] && q[1] >= p.lo[1] && q[2] >= p.lo[2] && q[0] <= p.hi[0] && q[1] <= p.hi[1] && q[2] <= p.hi[2];
  const onFace = (q, n, p) => inBox(q, p) && p.tris.some((t) => dot(t.n, n) > 0.8 && distanceToTriangle(q, t) <= tol);
  const samples = new Map(); // face -> its sampled points, made when first wanted
  const sampled = (f) => {
    if (!samples.has(f)) samples.set(f, faceSamples(mesh, f));
    return samples.get(f);
  };
  // Whether a face of the same solid that is not painted is where a point is, and faces its way more
  // nearly: near the point of a pyramid, every side is within reach of those beside it.
  const plain = new Map(); // a painted solid's mesh -> its faces that are not painted
  const nearerPlain = (q, n, { old, colors, tris }) => {
    if (!plain.has(old)) {
      plain.set(old, Array.from({ length: old.faceGroups.length / 2 }, (_, f) => f).filter((f) => !colors[f]).map((f) => {
        const [lo, hi] = faceBox(old, f);
        return { f, lo: lo.map((v) => v - tol), hi: hi.map((v) => v + tol), tris: null };
      }));
    }
    const fit = (list) => list.reduce((best, t) => { const turn = dot(t.n, n); return turn > best && distanceToTriangle(q, t) <= tol ? turn : best; }, -1);
    const own = fit(tris);
    return plain.get(old).some((one) => inBox(q, one) && fit((one.tris ||= faceTriangles(old, one.f))) > own + 1e-3);
  };
  const out = {};
  for (let f = 0; f < faces; f++) {
    // A face whose box meets no painted face's has no point on one: it is not sampled.
    const [lo, hi] = faceBox(mesh, f);
    const near = painted.filter((p) => [0, 1, 2].every((k) => lo[k] <= p.hi[k] && hi[k] >= p.lo[k]));
    if (!near.length) continue;
    const points = sampled(f);
    if (!points.length) continue;
    const votes = new Map();
    for (const p of near) {
      let hits = 0;
      for (const { q, n } of points) if (onFace(q, n, p) && !nearerPlain(q, n, p)) hits++;
      p.hits = hits;
      // A solid that went into this one must cover most of a face to color it: half, not a quarter.
      if (hits) votes.set(p.color, (votes.get(p.color) || 0) + (p.gone ? hits / 2 : hits));
    }
    let best = null;
    for (const [color, hits] of votes) if (hits * 4 >= points.length && (!best || hits > best[1])) best = [color, hits];
    // A painted face is found only once a face takes its color: a stray point of a neighbor that
    // runs close to it (a gear's flank beside a painted tooth) is not the face.
    if (best) {
      out[f] = best[0];
      for (const p of near) if (p.hits && p.color === best[0]) p.placed = true;
    }
  }
  // Painted flat faces that were moved: the new face over each, facing its way. A flat one is the
  // face itself, gone out or in; with none, the curved ones over it are what it became (a dome
  // over a square is four faces, and a deep one stands upright at its rim: on the whole they face
  // its way, and none faces back).
  for (const p of moved ? painted : []) {
    if (p.placed || !p.planar || p.gone) continue;
    const t0 = p.tris.reduce((a, t) => (t.area > a.area ? t : a));
    let pick = null;
    const curved = [];
    for (let f = 0; f < faces; f++) {
      if (out[f]) continue;
      const points = sampled(f);
      if (!points.length) continue;
      let over = 0;
      let away = 0;
      let flat = true;
      let facing = 0;
      for (const { q, n } of points) {
        const turn = dot(n, t0.n);
        if (turn < -0.1) { over = -1; break; }
        if (turn < 0.999) flat = false;
        facing += turn;
        const off = dot(sub(q, t0.a), t0.n);
        const level = sub(q, mul(t0.n, off));
        if (p.tris.some((t) => distanceToTriangle(level, t) <= tol)) over++;
        away += Math.abs(off);
      }
      if (over * 4 < points.length * 3 || facing < 0.2 * points.length) continue;
      if (!(flat && mesh.facePlanar?.[f])) {
        curved.push(f);
        continue;
      }
      const score = [over / points.length, -away / points.length];
      if (!pick || score[0] > pick.score[0] + 1e-9 || (Math.abs(score[0] - pick.score[0]) <= 1e-9 && score[1] > pick.score[1])) pick = { f, score };
    }
    // Pulled out with a twist, it has turned off the place it stood over: the flat face as large,
    // facing its way, where the solid had none before.
    if (!pick) {
      const size = (tris) => tris.reduce((sum, t) => sum + t.area, 0);
      const was = size(p.tris);
      const middle = (tris) => mul(tris.reduce((sum, t) => add(sum, mul(add(add(t.a, t.b), t.c), t.area / 3)), [0, 0, 0]), 1 / size(tris));
      const from = middle(p.tris);
      const before = Array.from({ length: p.old.faceGroups.length / 2 }, (_, f) => faceTriangles(p.old, f));
      let least = Math.hypot(...sub(p.hi, p.lo));
      for (let f = 0; f < faces; f++) {
        if (out[f] || !mesh.facePlanar?.[f]) continue;
        const points = sampled(f);
        if (!points.length || dot(points[0].n, t0.n) < 0.999) continue;
        const tris = faceTriangles(mesh, f);
        if (Math.abs(size(tris) / was - 1) > 0.01) continue;
        if (points.every(({ q, n }) => before.some((list) => list.some((t) => dot(t.n, n) > 0.99 && distanceToTriangle(q, t) <= tol)))) continue;
        const way = sub(middle(tris), from);
        const aside = Math.hypot(...sub(way, mul(t0.n, dot(way, t0.n))));
        if (aside < least) [least, pick] = [aside, { f }];
      }
    }
    for (const f of pick ? [pick.f] : curved) out[f] = p.color;
    if (pick || curved.length) p.placed = true;
  }
  // A solid made again with the same faces of other sizes (a cylinder of another diameter, a
  // solid scaled, so its round faces have more triangles): a face found nowhere keeps its place.
  // Not a piece cut from it, which can have as many faces (half a box is a box) in another order.
  const old = live[0].mesh;
  const alike = moved && live.length === 1 && !live[0].gone && old.faceGroups.length === mesh.faceGroups.length
    && Array.from({ length: faces }, (_, f) => Boolean(old.facePlanar?.[f]) === Boolean(mesh.facePlanar?.[f])).every(Boolean);
  if (alike) for (const p of painted) if (!p.placed && out[p.face] === undefined) out[p.face] = p.color;
  return Object.keys(out).length ? out : null;
}

// The box round a face's triangles: [lo, hi].
function faceBox({ positions: pos, indices, faceGroups }, face) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  const start = faceGroups[face * 2];
  const end = start + faceGroups[face * 2 + 1];
  for (let i = start; i < end; i++) {
    const v = indices[i] * 3;
    for (let k = 0; k < 3; k++) {
      if (pos[v + k] < lo[k]) lo[k] = pos[v + k];
      if (pos[v + k] > hi[k]) hi[k] = pos[v + k];
    }
  }
  return [lo, hi];
}

// A face's triangles: { a, b, c, n (its unit normal), area }, leaving out those of no area. With
// every, only each every-th (the first of each run).
function faceTriangles(mesh, face, every = 1) {
  const { positions: pos, indices, faceGroups } = mesh;
  const start = faceGroups[face * 2];
  const count = faceGroups[face * 2 + 1];
  const tris = [];
  if (start == null) return tris;
  const at = (i) => [pos[indices[i] * 3], pos[indices[i] * 3 + 1], pos[indices[i] * 3 + 2]];
  for (let k = 0; k < count / 3; k += every) {
    const i = start + Math.floor(k) * 3;
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
    const n = cross(sub(b, a), sub(c, a));
    const area = len(n) / 2;
    if (area > 1e-9) tris.push({ a, b, c, n: mul(n, 0.5 / area), area });
  }
  return tris;
}

// Up to FACE_SAMPLES points on a face, the middles of triangles spread through it, with their normals.
function faceSamples(mesh, face) {
  const count = mesh.faceGroups[face * 2 + 1] / 3;
  return faceTriangles(mesh, face, Math.max(1, count / FACE_SAMPLES)).slice(0, FACE_SAMPLES)
    .map((t) => ({ q: mul(add(add(t.a, t.b), t.c), 1 / 3), n: t.n }));
}

// The distance from a point to a triangle (Ericson, Real-Time Collision Detection, 5.1.5).
function distanceToTriangle(p, { a, b, c }) {
  const ab = sub(b, a);
  const ac = sub(c, a);
  const ap = sub(p, a);
  const d1 = dot(ab, ap);
  const d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b);
  const d3 = dot(ab, bp);
  const d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return len(bp);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return len(sub(p, add(a, mul(ab, d1 / (d1 - d3)))));
  const cp = sub(p, c);
  const d5 = dot(ab, cp);
  const d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return len(cp);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return len(sub(p, add(a, mul(ac, d2 / (d2 - d6)))));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return len(sub(p, add(b, mul(sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6))))));
  const denom = 1 / (va + vb + vc);
  return len(sub(p, add(a, add(mul(ab, vb * denom), mul(ac, vc * denom)))));
}

// Whether a mesh is another moved, turned, scaled or mirrored as a whole: the same faces with the
// same triangles, each point carried by one matrix.
function sameFacesMoved(a, b) {
  if (a === b) return true;
  // A copy's mesh is the other's moved, with the very same triangles and faces (placed in
  // js/app-kernel.js): no point of a rod's 50,000 need be looked at, for each of 400 copies.
  if (a.indices === b.indices && a.faceGroups === b.faceGroups && a.positions.length === b.positions.length) return true;
  const [pa, pb] = [a.positions, b.positions];
  if (pa.length !== pb.length || a.indices.length !== b.indices.length || a.faceGroups.length !== b.faceGroups.length) return false;
  for (let i = 0; i < a.faceGroups.length; i++) if (a.faceGroups[i] !== b.faceGroups[i]) return false;
  const n = pa.length / 3;
  if (n < 4) return false;
  const P = (list, i) => [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]];
  // Four points far apart, which span the space.
  const i0 = 0;
  let i1 = 0;
  for (let i = 1; i < n; i++) if (len(sub(P(pa, i), P(pa, i0))) > len(sub(P(pa, i1), P(pa, i0)))) i1 = i;
  const e1 = sub(P(pa, i1), P(pa, i0));
  let i2 = 0;
  for (let i = 0; i < n; i++) if (len(cross(e1, sub(P(pa, i), P(pa, i0)))) > len(cross(e1, sub(P(pa, i2), P(pa, i0))))) i2 = i;
  const e2 = sub(P(pa, i2), P(pa, i0));
  const normal = cross(e1, e2);
  let i3 = 0;
  for (let i = 0; i < n; i++) if (Math.abs(dot(normal, sub(P(pa, i), P(pa, i0)))) > Math.abs(dot(normal, sub(P(pa, i3), P(pa, i0))))) i3 = i;
  const e3 = sub(P(pa, i3), P(pa, i0));
  const det = dot(e1, cross(e2, e3));
  const size = len(e1);
  if (!(size > 0) || Math.abs(det) < 1e-9 * size * size * size) return false;
  // M = F E⁻¹, with E's columns e1, e2, e3 and F's the same points in b.
  const [f1, f2, f3] = [i1, i2, i3].map((i) => sub(P(pb, i), P(pb, i0)));
  const inv = [cross(e2, e3), cross(e3, e1), cross(e1, e2)].map((row) => mul(row, 1 / det)); // rows of E⁻¹
  const apply = (v) => {
    const c = inv.map((row) => dot(row, v));
    return add(add(mul(f1, c[0]), mul(f2, c[1])), mul(f3, c[2]));
  };
  const o = P(pb, i0);
  const tol = 1e-3 * Math.max(size, len(f1)) + 1e-4;
  for (let i = 0; i < n; i++) if (len(sub(add(o, apply(sub(P(pa, i), P(pa, i0)))), P(pb, i))) > tol) return false;
  return true;
}
