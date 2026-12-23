/* PanPhy3D hinges: the sizes of a hinge's knuckles, and the walls of a box and its lid that one can
   join, worked out without the kernel. A hinge is two leaves, each an object of its own with the
   same sizes p and its own side: 0 lies toward -y and 1 toward +y, about an axis along x. Each
   knuckle but the last has a cone at its end that sits in a socket in the next, which holds the
   leaves together, so the hinge is printed put together. wall: the leaves are not flat plates, but
   brackets on two walls, with the axis level with the rims so that they meet when it is closed. Where
   a wall's top edge is rounded or beveled, its rim is lift above the wall and inset behind it, and
   the bracket on that side fills the corner. */

import { cross, dot, len, sub } from './geom-base.js?v=20261223h';

const facing = (n, way) => dot(n, way) < 0 && len(cross(n, way)) < 1e-5; // as good as such normals are
const NEAR = 1e-3; // mm, on points of a display mesh, which are single precision
const TIP = 0.2; // mm, the radius a cone is cut off at
const SIDE = 0.6; // mm, the least left round a socket
const DEEP = 1; // mm, the least left behind a socket

// What the sizes come to: r, a knuckle's radius; reach, from the axis to the leaf or the wall; up,
// the axis above the hinge's underside; deep, a wall hinge's height; and the knuckles along x,
// about the middle. A cone's sides are at 45°, so it needs no support, and are clear of the socket by p.clear.
export function hingeOf(p) {
  const n = Math.round(p.knuckles);
  const r = p.dia / 2;
  const c = p.clear;
  const long = (p.length - (n - 1) * c) / n;
  const cone = 0.6 * r;
  const socket = cone + c * (Math.SQRT2 - 1);
  const reach = r + c;
  const deep = reach + r * Math.SQRT2; // a bracket's underside slopes at 45°, from the knuckle to the wall
  const knuckles = Array.from({ length: n }, (_, i) => {
    const x0 = -p.length / 2 + i * (long + c);
    return { side: i % 2, x0, x1: x0 + long, cone: i < n - 1, socket: i > 0 };
  });
  return { r, c, long, cone, socket, tip: Math.min(TIP, cone / 2), reach, deep, up: p.wall ? deep : r, knuckles };
}

// Why a hinge cannot be made with these sizes, or nothing.
export function hingeIssue(p) {
  const { r, long, socket } = hingeOf(p);
  if (!p.wall && p.thick > r + 1e-9) return 'The leaves are too thick for the hinge to close: make the knuckles at least twice as wide as the leaves are thick.';
  if (!(r - socket >= SIDE - 1e-9)) return 'The knuckles are too thin to hold together: make them wider, or the clearance smaller.';
  if (!(long >= socket + DEEP - 1e-9)) return 'The knuckles are too short to hold together: use fewer, or make the hinge longer.';
  if (p.wall && 2 * (p.lift || 0) > hingeOf(p).deep) return 'The knuckles are too small to reach past the rounded edge of the wall: make them wider.';
  return '';
}

// Whether two objects' primitives are the two leaves of one hinge, still in place.
export const isPair = (a, b) => a?.kind === 'hinge' && b?.kind === 'hinge' && a.p.side !== b.p.side
  && [...new Set([...Object.keys(a.p), ...Object.keys(b.p)])].every((name) => ['side', 'lift', 'inset'].includes(name) || a.p[name] === b.p[name])
  && a.m.every((value, i) => Math.abs(value - b.m[i]) < 1e-6);

// The upright walls of a solid that end in a straight, level rim, from its display mesh: [{ face, n,
// at (a point of it), low, x (the way along the rim), spans: [{ from, to, rim, lift, inset }] }], from
// and to along x and rim a height. A rounded or beveled top edge counts: the rim is where it ends.
const found = new WeakMap(); // a display mesh -> its rimWalls, asked for as anything is selected
export function rimWalls(mesh) {
  if (!found.has(mesh)) found.set(mesh, wallsOf(mesh));
  return found.get(mesh);
}
function wallsOf(mesh) {
  const { positions: at, normals, indices, faceGroups, facePlanar, edgeLines, edgeGroups, edgeFaces } = mesh;
  const pointsOf = function* (f) {
    for (let i = faceGroups[f * 2]; i < faceGroups[f * 2] + faceGroups[f * 2 + 1]; i++) yield at.subarray(indices[i] * 3, indices[i] * 3 + 3);
  };
  const walls = [];
  for (let f = 0; f < facePlanar.length; f++) {
    const [first, count] = [faceGroups[f * 2], faceGroups[f * 2 + 1]];
    if (!facePlanar[f] || !count) continue;
    const v = indices[first] * 3;
    const n = [normals[v], normals[v + 1], normals[v + 2]];
    if (Math.abs(n[2]) > 1e-5) continue;
    let [top, low] = [-Infinity, Infinity];
    for (const [, , z] of pointsOf(f)) {
      top = Math.max(top, z);
      low = Math.min(low, z);
    }
    walls.push({ face: f, n, at: [at[v], at[v + 1], at[v + 2]], top, low, x: [n[1], -n[0], 0], spans: [] });
  }
  // How far the face over a wall's top edge goes on up, and back from the wall: nothing for a flat
  // rim, or for one that comes out over the wall.
  const over = (wall, f) => {
    let [lift, inset] = [0, 0];
    if (f < 0 || f == null) return { lift, inset };
    for (const p of pointsOf(f)) {
      const back = -dot(sub(p, wall.at), wall.n);
      if (back < -NEAR) return { lift: 0, inset: 0 };
      lift = Math.max(lift, p[2] - wall.top);
      inset = Math.max(inset, back);
    }
    const fine = (value) => Math.round(value * 1e4) / 1e4;
    return lift > NEAR ? { lift: fine(lift), inset: fine(inset) } : { lift: 0, inset: 0 };
  };
  const byFace = new Map(walls.map((wall) => [wall.face, wall]));
  for (let e = 0; e < edgeFaces.length / 2; e++) {
    const [first, count] = [edgeGroups[e * 2], edgeGroups[e * 2 + 1]];
    for (const [f, other] of [[edgeFaces[e * 2], edgeFaces[e * 2 + 1]], [edgeFaces[e * 2 + 1], edgeFaces[e * 2]]]) {
      const wall = byFace.get(f);
      if (!wall || !count) continue;
      let [from, to, level] = [Infinity, -Infinity, true];
      for (let i = first; i < first + count && level; i++) {
        const p = [edgeLines[i * 3], edgeLines[i * 3 + 1], edgeLines[i * 3 + 2]];
        level = Math.abs(p[2] - wall.top) <= NEAR;
        from = Math.min(from, dot(p, wall.x));
        to = Math.max(to, dot(p, wall.x));
      }
      if (!level || to - from <= NEAR) continue;
      const { lift, inset } = over(wall, other);
      wall.spans.push({ from, to, rim: wall.top + lift, lift, inset });
    }
  }
  return walls.filter((wall) => wall.spans.length);
}

// Whether a ray from p along n meets a triangle of the mesh.
function meets({ positions: at, indices }, p, n) {
  const point = (i) => at.subarray(indices[i] * 3, indices[i] * 3 + 3);
  for (let i = 0; i < indices.length; i += 3) {
    const a = point(i);
    const [u, v, w] = [sub(point(i + 1), a), sub(point(i + 2), a), sub(p, a)];
    const across = cross(n, v);
    const det = dot(u, across);
    if (Math.abs(det) < 1e-12) continue;
    const s = dot(w, across) / det;
    if (s < 0 || s > 1) continue;
    const over = cross(w, u);
    const t = dot(n, over) / det;
    if (t >= 0 && s + t <= 1 && dot(v, over) / det > NEAR) return true;
  }
  return false;
}

// Whether a stretch of a wall is on the outside of its solid, with nothing more of it in front: not
// the inside of a box, whose far wall is in the way.
const outer = new WeakMap(); // a span -> whether it is
function isOuter(mesh, wall, span) {
  if (!outer.has(span)) {
    const z = Math.max(wall.top - 0.05, (wall.top + wall.low) / 2);
    const base = wall.at.map((value, i) => value + wall.x[i] * -dot(wall.at, wall.x));
    outer.set(span, [0.1, 0.5, 0.9].every((part) => {
      const along = span.from + (span.to - span.from) * part;
      return !meets(mesh, [base[0] + wall.x[0] * along, base[1] + wall.x[1] * along, z], wall.n);
    }));
  }
  return outer.get(span);
}

// The outside walls of two solids that face each other across a gap with their rims level, the
// highest such rims and then the nearest: { a, b, gap, rim, span, lift, inset, round, over }. span is
// the longest stretch along a.x that both rims have; lift and inset are a's and b's; round, how far
// what stands above the rims between the walls is from where a hinge's axis would be, for each solid;
// over, how far either solid stands above the rims. Null where there are none.
export function facingWalls(meshA, meshB) {
  let best = null;
  const others = rimWalls(meshB);
  for (const a of rimWalls(meshA)) {
    for (const b of others) {
      if (!facing(a.n, b.n)) continue;
      const gap = dot(sub(b.at, a.at), a.n);
      if (gap < -NEAR) continue;
      for (const p of a.spans) {
        for (const q of b.spans) {
          if (Math.abs(p.rim - q.rim) > NEAR) continue;
          const [from, to] = [Math.max(p.from, -q.to), Math.min(p.to, -q.from)]; // b's x runs the other way
          if (to - from <= NEAR) continue;
          const better = !best || p.rim > best.rim + NEAR || (p.rim >= best.rim - NEAR && (gap < best.gap - NEAR || (gap <= best.gap + NEAR && to - from > best.span[1] - best.span[0])));
          if (better && isOuter(meshA, a, p) && isOuter(meshB, b, q)) best = { a, b, gap, rim: p.rim, span: [from, to], lift: [p.lift, q.lift], inset: [p.inset, q.inset] };
        }
      }
    }
  }
  if (!best) return null;
  const { a, gap, rim } = best;
  const ends = [Math.min(...a.spans.map((one) => one.from)), Math.max(...a.spans.map((one) => one.to))];
  best.round = [meshA, meshB].map(({ positions: at }) => {
    let far = 0;
    for (let i = 0; i < at.length; i += 3) {
      if (at[i + 2] <= rim + NEAR) continue;
      const p = at.subarray(i, i + 3);
      const [out, along] = [dot(sub(p, a.at), a.n), dot(p, a.x)];
      if (out > NEAR && out < gap - NEAR && along > ends[0] && along < ends[1]) far = Math.max(far, Math.hypot(out - gap / 2, p[2] - rim));
    }
    return far;
  });
  best.over = Math.max(meshA.bbox[5], meshB.bbox[5]) - rim;
  return best;
}

// The knuckle diameter and clearance of the hinge that two solids have already: both have knuckles
// between the walls, all as far from the axis. Null where they are not hinged there.
export function hingeThere({ gap, round }) {
  const near = (value) => Math.round(value * 1000) / 1000;
  const clear = near(gap / 2 - round[0]);
  return Math.min(...round) > NEAR && Math.abs(round[0] - round[1]) < 5 * NEAR && clear >= 0.05 && clear <= 1 ? { dia: near(2 * round[0]), clear } : null;
}

// The sizes of a new hinge on two walls: two thirds of the rims' length, in whole millimeters, and
// p's own sizes where they fit, but those of the hinge already there where there is one. Null where
// none fits, or something else is in the way between the walls.
export function wallSizes(p, found) {
  const { a, b, rim, span, lift, round } = found;
  const there = hingeThere(found);
  if (Math.max(...round) > NEAR && !there) return null;
  const room = span[1] - span[0] - (there ? 2 * there.clear : 0); // clear of the one there
  const high = rim - Math.max(a.low, b.low);
  for (const sizes of there ? [there] : [p.dia, 5, 4, 8, 10, 12].map((dia) => ({ dia }))) { // wider ones reach past rounder edges
    for (const length of [Math.floor((room * 2) / 3), Math.floor(room)]) {
      for (const knuckles of [Math.min(9, 2 * Math.floor(length / 16) + 1), 3]) {
        const next = { ...p, ...sizes, length, knuckles: Math.max(3, knuckles), wall: true };
        if (length > 0 && !hingeIssue({ ...next, lift: Math.max(...lift) }) && hingeOf(next).deep <= high + NEAR) return next;
      }
    }
  }
  return null;
}

// One leaf's own sizes: p on side 0 or 1, with that wall's lift and inset where it has any.
export function leafSizes({ lift: _, inset: __, ...p }, side, { lift = 0, inset = 0 } = {}) {
  return { ...p, side, ...(lift ? { lift, inset } : {}) };
}

// The wall of a solid that one side of a hinge in place is on: way, the direction from the axis to
// it; middle, the axis's middle; reach, how far it is. The rim must be level with the axis and run
// past both ends of the hinge. Returns { wall, room, high }: room the longest hinge that would fit
// there, and high how far down from the rim the wall goes.
export function wallBeside(mesh, { middle, way, reach, length }) {
  for (const wall of rimWalls(mesh)) {
    if (!facing(wall.n, way) || Math.abs(dot(sub(wall.at, middle), way) - reach) > 2 * NEAR) continue;
    const along = dot(middle, wall.x);
    const span = wall.spans.find((one) => Math.abs(one.rim - middle[2]) <= 2 * NEAR && along - length / 2 >= one.from - 2 * NEAR && along + length / 2 <= one.to + 2 * NEAR && isOuter(mesh, wall, one));
    if (span) return { wall, room: 2 * Math.min(along - span.from, span.to - along), high: span.rim - wall.low };
  }
  return null;
}
