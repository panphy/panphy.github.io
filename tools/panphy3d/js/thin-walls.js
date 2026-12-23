/* PanPhy3D: where the walls of a solid are thinner than a printer's lines can make (Show thin
   walls). A wall is thin across, along the layers it is printed in: a flat sheet lying on the bed is
   as thin as it likes, and a sloping one is as thick as it is in each layer. It is a wall where
   its two sides face nearly opposite ways, so the tip of a wedge or of a cone, which every sharp edge
   has, is none. Works on a display mesh; lengths are millimeters. */

import { add, cross, dot, len, mul, sub } from './geom-base.js?v=20261223b';

const FACING = Math.cos((20 * Math.PI) / 180); // sides that face within 20° of opposite ways are a wall's
const CLOSE = 0.01; // how much thinner counts: what rounding, and a curve shown in triangles, can take off
const LEAST = 0.5; // mm²: less than this on a whole solid is no wall
const PIECE = 0.6; // the smallest piece looked at, in wall widths
const WORK = 4e5; // triangles looked at before larger pieces are used

const corner = (p, i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];

// The parts of a mesh's surface with less than `width` of material behind them, as corners
// (Float32Array, nine numbers a triangle), or null where there is no wall that thin.
const known = new WeakMap(); // mesh -> { width, found }
export function thinWallsOf(mesh, width) {
  const was = known.get(mesh);
  if (was?.width === width) return was.found;
  const sides = sidesOf(mesh);
  let found;
  for (let piece = PIECE * width; found === undefined; piece *= 2) found = thinParts(sides, width - CLOSE, piece);
  known.set(mesh, { width, found });
  return found;
}

// The triangles of a mesh that can be a wall's side: { a, b, c, n (outward), flat, normals }.
function sidesOf({ positions, indices, normals, faceGroups, facePlanar }) {
  const sides = [];
  for (let f = 0; f < faceGroups.length / 2; f++) {
    const flat = Boolean(facePlanar?.[f]) || !normals;
    for (let i = faceGroups[f * 2]; i < faceGroups[f * 2] + faceGroups[f * 2 + 1]; i += 3) {
      const at = [indices[i], indices[i + 1], indices[i + 2]];
      const [a, b, c] = at.map((k) => corner(positions, k));
      const out = cross(sub(b, a), sub(c, a));
      const size = len(out);
      if (size < 1e-12) continue;
      const n = mul(out, 1 / size);
      const level = Math.hypot(n[0], n[1]);
      if (level < 0.02) continue; // as good as level: no layer meets it
      sides.push({ a, b, c, n, level, flat, normals: flat ? null : at.map((k) => corner(normals, k)) });
    }
  }
  return sides;
}

// Where the surface itself is, by a point of a triangle that stands for a curved one: weights
// (w) of its corners. Right to a small part of how far the triangle cuts across the curve.
function bulged(side, p, w) {
  if (side.flat) return p;
  let out = p;
  [side.a, side.b, side.c].forEach((v, i) => {
    const n = side.normals[i];
    out = add(out, mul(n, 0.5 * w[i] * dot(sub(v, p), n)));
  });
  return out;
}

// Where the line from o along d meets a triangle: { t, w }, or null.
function meets({ a, b, c }, o, d) {
  const e1 = sub(b, a);
  const e2 = sub(c, a);
  const p = cross(d, e2);
  const det = dot(e1, p);
  if (Math.abs(det) < 1e-14) return null;
  const s = sub(o, a);
  const u = dot(s, p) / det;
  if (u < -1e-6 || u > 1 + 1e-6) return null;
  const q = cross(s, e1);
  const v = dot(d, q) / det;
  if (v < -1e-6 || u + v > 1 + 1e-6) return null;
  return { t: dot(e2, q) / det, w: [1 - u - v, u, v] };
}

// undefined where pieces this small are too much work.
function thinParts(sides, width, piece) {
  const near = nearSides(sides, width);
  const out = [];
  let area = 0;
  let work = 0;
  for (const side of sides) {
    const back = mul(side.n, -1);
    // How far straight in the other side can be: a wall that slopes is thicker across a layer.
    const deep = width * side.level;
    // The material behind a point of the side (weights w of its corners), to the nearest facing side.
    const thin = (p, w, list) => {
      const from = bulged(side, p, w);
      for (const other of list) {
        const hit = meets(other, p, back);
        if (!hit || hit.t < -0.1) continue;
        const depth = dot(sub(bulged(other, add(p, mul(back, hit.t)), hit.w), from), back);
        if (depth > 1e-3 && depth < deep) return other;
      }
      return null;
    };
    const mark = (pts) => {
      area += len(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))) / 2;
      for (const p of pts) out.push(p[0], p[1], p[2]);
    };
    const stack = [{ pts: [side.a, side.b, side.c], w: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], list: near(side) }];
    while (stack.length) {
      const { pts, w, list: all } = stack.pop();
      work += all.length + 1;
      if (work > WORK) return undefined;
      const list = all.filter((other) => reaches(pts, side.n, other, deep));
      if (!list.length) continue;
      const middle = [0, 1, 2].map((k) => (pts[0][k] + pts[1][k] + pts[2][k]) / 3);
      const middleW = [0, 1, 2].map((k) => (w[0][k] + w[1][k] + w[2][k]) / 3);
      const lengths = [0, 1, 2].map((i) => len(sub(pts[(i + 1) % 3], pts[i])));
      const longest = lengths.indexOf(Math.max(...lengths));
      if (lengths[longest] <= piece) {
        if (thin(middle, middleW, list)) mark(pts);
        continue;
      }
      // Between two flat sides the thickness runs evenly: thin at every corner is thin all over.
      // On a curve the pieces this is asked of are small ones.
      const first = thin(middle, middleW, list);
      if (first && (side.flat || lengths[longest] <= 8 * piece)) {
        const at = pts.map((p, i) => thin(add(mul(p, 0.999), mul(middle, 0.001)), w[i], list));
        if (at.every((other) => other && (other === first || !side.flat || other.n.every((v, k) => Math.abs(v - first.n[k]) < 1e-6)))) {
          mark(pts);
          continue;
        }
      }
      const [i, j, k] = [longest, (longest + 1) % 3, (longest + 2) % 3];
      const half = mul(add(pts[i], pts[j]), 0.5);
      const halfW = mul(add(w[i], w[j]), 0.5);
      stack.push({ pts: [pts[i], half, pts[k]], w: [w[i], halfW, w[k]], list }, { pts: [half, pts[j], pts[k]], w: [halfW, w[j], w[k]], list });
    }
  }
  return area >= LEAST ? new Float32Array(out) : null;
}

// Whether any of another side can be straight behind these points, no deeper than deep. A curve
// can bulge out of its triangles by a little (SAG).
const SAG = 0.06;
function reaches(pts, n, other, deep) {
  const theirs = [other.a, other.b, other.c];
  const depth = (p) => -dot(p, n);
  const mine = pts.map(depth);
  const far = theirs.map(depth);
  if (Math.min(...far) - Math.max(...mine) > deep + SAG || Math.max(...far) < Math.min(...mine) - SAG) return false;
  // Seen along n, apart where a side of these points has all the others beyond it.
  for (let i = 0; i < 3; i++) {
    const p = pts[i];
    const out = cross(sub(pts[(i + 1) % 3], p), n);
    if (theirs.every((q) => dot(sub(q, p), out) > 1e-9)) return false;
  }
  return true;
}

// For each side, those facing the other way close enough to be the other side of a thin wall: kept
// in a grid of cells, each side in all those it is in.
function nearSides(sides, width) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  const boxOf = ({ a, b, c }, pad = 0) => [0, 1, 2].map((k) => [Math.min(a[k], b[k], c[k]) - pad, Math.max(a[k], b[k], c[k]) + pad]);
  for (const side of sides) {
    side.box = boxOf(side);
    side.box.forEach(([l, h], k) => {
      lo[k] = Math.min(lo[k], l);
      hi[k] = Math.max(hi[k], h);
    });
  }
  const span = Math.max(...hi.map((v, k) => v - lo[k]), 1e-6);
  const cells = Math.max(1, Math.min(64, Math.round(Math.cbrt(sides.length))));
  const size = Math.max(span / cells, width / 2);
  const cellsOf = (box, each) => {
    const [x, y, z] = box.map(([l, h], k) => [Math.max(0, Math.floor((l - lo[k]) / size)), Math.min(cells, Math.floor((h - lo[k]) / size))]);
    for (let i = x[0]; i <= x[1]; i++) for (let j = y[0]; j <= y[1]; j++) for (let k = z[0]; k <= z[1]; k++) each((i * 100 + j) * 100 + k);
  };
  const grid = new Map();
  for (const side of sides) cellsOf(side.box, (cell) => (grid.get(cell) || grid.set(cell, []).get(cell)).push(side));
  return (side) => {
    // Only straight behind it, as deep as a thin wall there can be.
    const [[x0, x1], [y0, y1], [z0, z1]] = boxOf(side, SAG).map(([l, h], k) => {
      const back = -side.n[k] * (width * side.level + SAG);
      return [l + Math.min(0, back), h + Math.max(0, back)];
    });
    const list = [];
    cellsOf([[x0, x1], [y0, y1], [z0, z1]], (cell) => {
      for (const other of grid.get(cell) || []) {
        if (other.seen === side) continue; // in several cells
        other.seen = side;
        const [x, y, z] = other.box;
        if (x[0] <= x1 && x[1] >= x0 && y[0] <= y1 && y[1] >= y0 && z[0] <= z1 && z[1] >= z0 && dot(side.n, other.n) < -FACING) list.push(other);
      }
    });
    return list;
  };
}
