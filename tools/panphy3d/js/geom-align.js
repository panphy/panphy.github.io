/* PanPhy3D geometry: placing objects by one another: catching and gaps as one moves, edges that line
   up, an object's own directions, and Face to face.
   Part of geom.js, which other files import. Points are [x, y, z] arrays in millimeters. */

import { add, cross, dot, len, mul, sub, unit } from './geom-base.js?v=20261223j';
import { outline2d } from './geom-outline.js?v=20261223j';
import { at, edgeMeasure, isSeam } from './geom-mesh.js?v=20261223j';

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
  // Most pairs of a leaf are apart by their boxes: passed over at once.
  const clear = (m, n) => {
    const [p, q] = [a.inner, b.at];
    for (let k = 0; k < 3; k++) {
      if (Math.min(p[m + k], p[m + 3 + k], p[m + 6 + k]) + shift[k] > Math.max(q[n + k], q[n + 3 + k], q[n + 6 + k])) return true;
      if (Math.min(q[n + k], q[n + 3 + k], q[n + 6 + k]) > Math.max(p[m + k], p[m + 3 + k], p[m + 6 + k]) + shift[k]) return true;
    }
    return false;
  };
  if (gapPairs(a, b, apart, (x, y) => !clear(x * 9, y * 9) && cutThrough(a.inner, x * 9, shift, b.at, y * 9))) return true;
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

// The flat faces of a display mesh that lie square to the way n (unit), facing along it or against
// it (back), and how far along n from the point o each lies: [{ face, d, back }]. skip: a face left out.
// A distance a hair off a ten-thousandth of a millimeter, by the mesh's single precision, is put on it.
export function levelFaces(mesh, n, o, skip = -1) {
  const out = [];
  for (let f = 0; f < mesh.facePlanar.length; f++) {
    if (f === skip || !mesh.facePlanar[f] || !mesh.faceGroups[f * 2 + 1]) continue;
    const i = mesh.indices[mesh.faceGroups[f * 2]];
    const m = unit(at(mesh.normals, i));
    if (len(cross(m, n)) > 1e-5) continue;
    const d = dot(sub(at(mesh.positions, i), o), n);
    const round = Math.round(d * 1e4) / 1e4;
    out.push({ face: f, d: Math.abs(d - round) < 2e-5 ? round + 0 : d, back: dot(m, n) < 0 });
  }
  return out;
}

// Halfway through the solid of a display mesh along the way n (unit), as { d, outline }: how far along n
// from the point o that is, and the rectangle round the solid there, [x, y, z, ...], two ends to a segment.
// face: one of its faces about to be pulled along n, from o on it. null where the solid ends at that face
// alone: its height goes with the pull, so half the height it had means nothing.
export function middleLevel(mesh, n, o, face = -1) {
  const { bbox } = mesh;
  // Along an axis of the bed the box is exact; the display mesh of a round solid falls a little short.
  const span = (way) => {
    const k = way.findIndex((value) => Math.abs(value) > 1 - 1e-9);
    if (k < 0) return [-reachAlong(mesh, mul(way, -1)), reachAlong(mesh, way)];
    return way[k] > 0 ? [bbox[k], bbox[k + 3]] : [-bbox[k + 3], -bbox[k]];
  };
  const u = Math.abs(n[2]) > 1 - 1e-9 ? [1, 0, 0] : unit(cross([0, 0, 1], n));
  const v = cross(n, u);
  const [low, high] = span(n);
  if (face >= 0 && high - dot(o, n) < 1e-3 && !levelFaces(mesh, n, o, face).some((level) => !level.back && Math.abs(level.d) < 1e-3)) return null;
  const middle = (low + high) / 2;
  const [[u0, u1], [v0, v1]] = [span(u), span(v)];
  const ring = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => add(mul(n, middle), add(mul(u, a), mul(v, b))));
  const d = middle - dot(o, n);
  const round = Math.round(d * 1e4) / 1e4;
  return { d: Math.abs(d - round) < 2e-5 ? round + 0 : d, outline: ring.flatMap((p, i) => [...p, ...ring[(i + 1) % 4]]) };
}

// The outline of a face of a display mesh, holes and all: [x, y, z, ...], two ends to a segment.
export function faceOutline(mesh, face) {
  const out = [];
  for (let e = 0; e < mesh.edgeGroups.length / 2; e++) {
    if (isSeam(mesh, e) || (mesh.edgeFaces[e * 2] !== face && mesh.edgeFaces[e * 2 + 1] !== face)) continue;
    const start = mesh.edgeGroups[e * 2] * 3;
    for (let i = start; i < start + mesh.edgeGroups[e * 2 + 1] * 3; i++) out.push(mesh.edgeLines[i]);
  }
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
