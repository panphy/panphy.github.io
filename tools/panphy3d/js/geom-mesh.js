/* PanPhy3D geometry: reading a solid's display mesh (see kernel-mesh.js for its layout): its edges,
   rounds, corners and faces, what overhangs, and the colors of its faces.
   Part of geom.js, which other files import. Points are [x, y, z] arrays in millimeters. */

import { add, cross, dot, len, mul, sub, toPlane, unit } from './geom-base.js?v=20261222i';

// ---------- Reading a display mesh ----------

// The seam of a round face has that one face on both sides: it is not an edge to show or pick.
export function isSeam(mesh, edge) {
  return mesh.edgeFaces[edge * 2 + 1] === -1 || mesh.edgeGroups[edge * 2 + 1] < 2;
}

// Which way the solid faces on the two sides of each drawn edge segment, so that the view can leave
// out the edges the solid itself hides (hidesBehind in view.js). lines: the segments, six numbers
// each. Returns, per segment, a: the outward normal of the triangle on one side, then -1 where the
// two sides make an inside corner or 0; and b: the normal of the other. Both are zero where the
// segment does not lie between exactly two triangles, as such a segment is always drawn.
export function edgeSides(positions, indices, lines) {
  const count = Math.floor(lines.length / 6);
  const a = new Float32Array(count * 4);
  const b = new Float32Array(count * 3);
  // The segments' ends, each place once, in a table hashed by cells of STEP: a face and its edge
  // can disagree on a point by a rounding, so a point near a cell's side is looked for beyond it.
  const STEP = 1e-3;
  const size = 1 << Math.ceil(Math.log2(count * 4 + 4));
  const table = new Int32Array(size).fill(-1);
  const cells = []; // three whole numbers for each place
  const find = (x, y, z, make) => {
    let slot = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
    slot = (slot ^ (slot >>> 15)) & (size - 1);
    for (; table[slot] >= 0; slot = (slot + 1) & (size - 1)) {
      const k = table[slot] * 3;
      if (cells[k] === x && cells[k + 1] === y && cells[k + 2] === z) return table[slot];
    }
    if (!make) return -1;
    table[slot] = cells.length / 3;
    cells.push(x, y, z);
    return table[slot];
  };
  const beside = (v) => { // the cell of a number, and the next one when it is close to that
    const cell = Math.round(v);
    const off = v - cell;
    return Math.abs(off) > 0.4 ? [cell, cell + Math.sign(off)] : [cell];
  };
  const placeOf = (list, i, make) => {
    const [x, y, z] = [list[i] / STEP, list[i + 1] / STEP, list[i + 2] / STEP];
    const own = find(Math.round(x), Math.round(y), Math.round(z), false);
    if (own >= 0) return own;
    for (const cx of beside(x)) for (const cy of beside(y)) for (const cz of beside(z)) {
      const near = find(cx, cy, cz, false);
      if (near >= 0) return near;
    }
    return make ? find(Math.round(x), Math.round(y), Math.round(z), true) : -1;
  };
  const ends = new Int32Array(count * 2);
  for (let i = 0; i < count * 2; i++) ends[i] = placeOf(lines, i * 3, true);
  const places = cells.length / 3;
  const keyOf = (p, q) => (p < q ? p * places + q : q * places + p);
  const between = new Map(); // two places -> the corners opposite, of the triangles that meet there
  for (let s = 0; s < count; s++) if (ends[s * 2] !== ends[s * 2 + 1]) between.set(keyOf(ends[s * 2], ends[s * 2 + 1]), []);
  const place = new Int32Array(positions.length / 3);
  for (let v = 0; v < place.length; v++) place[v] = placeOf(positions, v * 3, false);
  for (let i = 0; i < indices.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const [p, q] = [place[indices[i + k]], place[indices[i + (k + 1) % 3]]];
      if (p >= 0 && q >= 0 && p !== q) between.get(keyOf(p, q))?.push(i + k);
    }
  }
  const at = (v) => [positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]];
  // The triangle that has its side k at this place in the list: its normal, the corner across from
  // that side, and how far off it is. A sliver has no way to face that can be relied on.
  const sideOf = (corner) => {
    const [first, k] = [corner - (corner % 3), corner % 3];
    const [p, q, r] = [0, 1, 2].map((n) => at(indices[first + (k + n) % 3]));
    const n = cross(sub(q, p), sub(r, p));
    const height = len(n) / len(sub(q, p));
    return height > 1e-4 ? { n: unit(n), p, r, height } : null;
  };
  for (let s = 0; s < count; s++) {
    const found = between.get(keyOf(ends[s * 2], ends[s * 2 + 1]));
    if (found?.length !== 2) continue;
    const [one, two] = found.map(sideOf);
    if (!one || !two) continue;
    a.set([...one.n, dot(sub(two.r, one.p), one.n) / two.height > 0.01 ? -1 : 0], s * 4);
    b.set(two.n, s * 3);
  }
  return { a, b };
}

// Whether a mesh has any edge to the eye: a ball or a torus has only seams.
export function hasEdges(mesh) {
  for (let e = 0; e < mesh.edgeGroups.length / 2; e++) if (!isSeam(mesh, e)) return true;
  return false;
}

export const at = (array, i) => [array[i * 3], array[i * 3 + 1], array[i * 3 + 2]];

// A thread's outline, as the distance from the axis at each height z, with a crest at z = 0, for
// making a threaded rod or hole (threadedRod in kernel-prims.js) and drawing one. PanPhy3D's own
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
