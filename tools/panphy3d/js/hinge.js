/* PanPhy3D hinges: the sizes of a hinge's knuckles, and the walls of a box and its lid that one can
   join, worked out without the kernel. A hinge is two leaves, each an object of its own with the
   same sizes p and its own side: 0 lies toward -y and 1 toward +y, about an axis along x. Each
   knuckle but the last has a cone at its end that sits in a socket in the next, which holds the
   leaves together, so the hinge is printed put together. wall: the leaves are not flat plates, but
   brackets on two walls, with the axis level with the rims so that they meet when it is closed. */

import { cross, dot, len, sub } from './geom-base.js?v=20261223b';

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
  return '';
}

// Whether two objects' primitives are the two leaves of one hinge, still in place.
export const isPair = (a, b) => a?.kind === 'hinge' && b?.kind === 'hinge' && a.p.side !== b.p.side
  && [...new Set([...Object.keys(a.p), ...Object.keys(b.p)])].every((name) => name === 'side' || a.p[name] === b.p[name])
  && a.m.every((value, i) => Math.abs(value - b.m[i]) < 1e-6);

// The upright walls of a solid that end in a straight rim, from its display mesh:
// [{ face, n, at (a point of it), top, low, x (the way along the rim), spans: [[from, to]] along x }].
const found = new WeakMap(); // a display mesh -> its rimWalls, asked for as anything is selected
export function rimWalls(mesh) {
  if (!found.has(mesh)) found.set(mesh, wallsOf(mesh));
  return found.get(mesh);
}
function wallsOf(mesh) {
  const { positions: at, normals, indices, faceGroups, facePlanar, edgeLines, edgeGroups, edgeFaces } = mesh;
  const walls = [];
  for (let f = 0; f < facePlanar.length; f++) {
    const [first, count] = [faceGroups[f * 2], faceGroups[f * 2 + 1]];
    if (!facePlanar[f] || !count) continue;
    const v = indices[first] * 3;
    const n = [normals[v], normals[v + 1], normals[v + 2]];
    if (Math.abs(n[2]) > 1e-5) continue;
    let [top, low] = [-Infinity, Infinity];
    for (let i = first; i < first + count; i++) {
      const z = at[indices[i] * 3 + 2];
      top = Math.max(top, z);
      low = Math.min(low, z);
    }
    walls.push({ face: f, n, at: [at[v], at[v + 1], at[v + 2]], top, low, x: [n[1], -n[0], 0], spans: [] });
  }
  const byFace = new Map(walls.map((wall) => [wall.face, wall]));
  for (let e = 0; e < edgeFaces.length / 2; e++) {
    const [first, count] = [edgeGroups[e * 2], edgeGroups[e * 2 + 1]];
    for (const f of [edgeFaces[e * 2], edgeFaces[e * 2 + 1]]) {
      const wall = byFace.get(f);
      if (!wall || !count) continue;
      let [from, to, level] = [Infinity, -Infinity, true];
      for (let i = first; i < first + count && level; i++) {
        const p = [edgeLines[i * 3], edgeLines[i * 3 + 1], edgeLines[i * 3 + 2]];
        level = Math.abs(p[2] - wall.top) <= NEAR;
        from = Math.min(from, dot(p, wall.x));
        to = Math.max(to, dot(p, wall.x));
      }
      if (level && to - from > NEAR) wall.spans.push([from, to]);
    }
  }
  return walls.filter((wall) => wall.spans.length);
}

// The two walls of two solids that face each other across a gap with their rims level, the highest
// such rims and then the nearest: { a, b, gap, span, proud }, span the longest stretch along a.x that
// both rims have, and proud how far either solid stands above them; or null.
export function facingWalls(meshA, meshB) {
  let best = null;
  const others = rimWalls(meshB);
  for (const a of rimWalls(meshA)) {
    for (const b of others) {
      if (!facing(a.n, b.n) || Math.abs(a.top - b.top) > NEAR) continue;
      const gap = dot(sub(b.at, a.at), a.n);
      if (gap < -NEAR || (best && (a.top < best.a.top - NEAR || (a.top <= best.a.top + NEAR && gap > best.gap - NEAR)))) continue;
      // b's x runs the other way.
      let span = null;
      for (const [p, q] of a.spans) {
        for (const [s, t] of b.spans) {
          const [from, to] = [Math.max(p, -t), Math.min(q, -s)];
          if (to - from > NEAR && (!span || to - from > span[1] - span[0])) span = [from, to];
        }
      }
      if (span) best = { a, b, gap, span, proud: Math.max(meshA.bbox[5], meshB.bbox[5]) - a.top };
    }
  }
  return best;
}

// The knuckle diameter and clearance of the hinge that two solids have already, told by how high it
// stands above their rims and how far apart it holds them; or null where nothing stands above them,
// or what does is no hinge.
export function hingeThere({ gap, proud }) {
  const near = (value) => Math.round(value * 1000) / 1000;
  const clear = near(gap / 2 - proud);
  return proud > NEAR && clear >= 0.05 && clear <= 1 ? { dia: near(2 * proud), clear } : null;
}

// The sizes of a new hinge on two walls: two thirds of the rims' length, in whole millimeters, and
// p's own sizes where they fit, but those of the hinge already there where there is one. Null where
// none fits, or something else above the rims would keep the lid from closing.
export function wallSizes(p, found) {
  const { a, b, span, proud } = found;
  const there = hingeThere(found);
  if (proud > NEAR && !there) return null;
  const room = span[1] - span[0] - (there ? 2 * there.clear : 0); // clear of the one there
  const high = Math.min(a.top - a.low, b.top - b.low);
  for (const sizes of there ? [there] : [{ dia: p.dia }, { dia: 5 }, { dia: 4 }]) {
    for (const length of [Math.floor((room * 2) / 3), Math.floor(room)]) {
      for (const knuckles of [Math.min(9, 2 * Math.floor(length / 16) + 1), 3]) {
        const next = { ...p, ...sizes, length, knuckles: Math.max(3, knuckles), wall: true };
        if (length > 0 && !hingeIssue(next) && hingeOf(next).deep <= high + NEAR) return next;
      }
    }
  }
  return null;
}

// The wall of a solid that one side of a hinge in place is on: way, the direction from the axis to
// it; middle, the axis's middle; reach, how far it is. The rim must be level with the axis and run
// past both ends of the hinge. Returns { wall, room }, room the longest hinge that would fit there.
export function wallBeside(mesh, { middle, way, reach, length }) {
  for (const wall of rimWalls(mesh)) {
    if (!facing(wall.n, way) || Math.abs(wall.top - middle[2]) > 2 * NEAR) continue;
    if (Math.abs(dot(sub(wall.at, middle), way) - reach) > 2 * NEAR) continue;
    const along = dot(middle, wall.x);
    const span = wall.spans.find(([from, to]) => along - length / 2 >= from - 2 * NEAR && along + length / 2 <= to + 2 * NEAR);
    if (span) return { wall, room: 2 * Math.min(along - span[0], span[1] - along) };
  }
  return null;
}
