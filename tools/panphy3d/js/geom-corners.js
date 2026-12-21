/* PanPhy3D geometry: moving corners: how their faces bend and fold, the plane they slide across, and
   the preview of a move.
   Part of geom.js, which other files import. Points are [x, y, z] arrays in millimeters. */

import { add, cross, dot, len, mul, sub, unit } from './geom-base.js?v=20261221f';
import { edgeCatches } from './geom-align.js?v=20261221f';
import { fillRegion } from './geom-surface.js?v=20261221f';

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

// ---------- The plane they slide across, and the preview ----------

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
// kernel-corners.js) so it looks like what a release makes: a face that stays flat is cut into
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
        // (gridFace in kernel-mesh.js) has points of its own along the foot.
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
// refuse it (foldsIn in kernel-corners.js). Along a curved edge, a face drawn by its plan and the mesh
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
