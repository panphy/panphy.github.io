/* PanPhy3D geometry helpers that need no kernel: drawing planes, flat outlines, and reading a
   display mesh (see kernel-core.js for its layout). Points are [x, y, z] arrays in millimeters. */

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

export function snapTo(value, step) {
  return step > 0 ? Math.round(value / step) * step : Math.round(value * 100) / 100;
}

// ---------- Drawing planes ----------

// The plane through a point with a normal. Its origin is the point of the plane nearest the world
// origin and its x axis is level, so a snapped drawing lands on whole millimeters of the world.
export function planeFrom(point, normal) {
  const n = unit(unit(normal).map((value) => Math.round(value * 1e6) / 1e6));
  const level = Math.abs(n[2]) > 0.999 ? [1, 0, 0] : unit(cross([0, 0, 1], n));
  return { o: mul(n, Math.round(dot(n, point) * 1e5) / 1e5), x: level, n };
}

export function planeY(plane) {
  return cross(plane.n, plane.x);
}

export function toPlane(plane, point) {
  const d = sub(point, plane.o);
  return [dot(d, plane.x), dot(d, planeY(plane))];
}

export function fromPlane(plane, u, v) {
  return add(plane.o, add(mul(plane.x, u), mul(planeY(plane), v)));
}

// ---------- Flat outlines ----------

// The corner points of a profile. A circle becomes a many-sided polygon; a path is left open.
export function outline2d(profile) {
  if (profile.kind === 'rect') {
    const hw = profile.w / 2;
    const hh = profile.h / 2;
    return [[profile.cx - hw, profile.cy - hh], [profile.cx + hw, profile.cy - hh], [profile.cx + hw, profile.cy + hh], [profile.cx - hw, profile.cy + hh]];
  }
  if (profile.kind === 'circle') {
    const points = [];
    for (let i = 0; i < 72; i++) points.push([profile.cx + profile.r * Math.cos((i / 72) * 2 * Math.PI), profile.cy + profile.r * Math.sin((i / 72) * 2 * Math.PI)]);
    return points;
  }
  return profile.pts;
}

export function profileCenter(profile) {
  if (profile.kind !== 'poly') return [profile.cx, profile.cy];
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

function segmentsCross(a, b, c, d) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = side(a, b, c);
  const d2 = side(a, b, d);
  const d3 = side(c, d, a);
  const d4 = side(c, d, b);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

// Whether a closed outline crosses itself, which cannot be pulled into a solid.
export function crossesItself(pts) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
  }
  return false;
}

export function profileLabel(profile) {
  if (profile.kind === 'rect') return `${fmt(profile.w)} × ${fmt(profile.h)} mm`;
  if (profile.kind === 'circle') return `⌀ ${fmt(profile.r * 2)} mm`;
  return `${profile.pts.length} corners`;
}

// ---------- Reading a display mesh ----------

// The seam of a round face has that one face on both sides: it is not an edge to show or pick.
export function isSeam(mesh, edge) {
  return mesh.edgeFaces[edge * 2 + 1] === -1 || mesh.edgeGroups[edge * 2 + 1] < 2;
}

const at = (array, i) => [array[i * 3], array[i * 3 + 1], array[i * 3 + 2]];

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
