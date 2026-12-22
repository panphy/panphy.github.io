/* PanPhy3D geometry: surfaces made of triangles: a filled outline, a dome, and text round a cylinder.
   Part of geom.js, which other files import. Points are [x, y, z] arrays in millimeters. */

import { add, cross, dot, len, mul, sub, unit } from './geom-base.js?v=20261222c';
import { box2d, polygonArea } from './geom-outline.js?v=20261222c';
import { at } from './geom-mesh.js?v=20261222c';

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

// ---------- Text wrapped round a cylinder ----------

// A drawing with wrap: { r, inner } lies on a cylinder that touches its plane at plane.o, n out of
// the material (toward the axis on a hole's wall), x the way it reads, y along the axis (see
// wrappedLetters in kernel-pull.js). Its points (u, v) are measured over the surface: u round it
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
