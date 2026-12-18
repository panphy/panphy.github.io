/* How a face with curved edges, or with holes, follows a corner that moves. Geometry alone, with no
   kernel: kernel-core.js reads a face's outline into sides, asks planFace what to make of it, and
   builds that; a drag's preview (previewMesh in geom.js) draws the same plan.

   An edge whose end moves goes along with it, by less and less toward its other end: a straight one
   stays straight, and a curve keeps its character. A face of two to four sides is made again as one
   smooth patch between its moved edges. Any other is parted by a crease a little inside the edges that
   move: the strip between the two bends, and the rest of the face, with its holes, stays as it is.

   A side is { at, to, da, db, straight, point }: s runs from 0 to 1 round the outline, the face on
   its left; at(s) is the place on the face in the face's own two directions, in millimeters or near
   it, and to(s) the point in space, read from the edge; da and db are how far its two ends move;
   straight, whether it is straight in space; point, whether it is one point in space (a cone's tip).
   Patches are grids: { p, d }, rows of points as they are and of how far each moves, so a move
   twice as far is d twice. */

import { vec } from './geom.js?v=20261218j';

const { add, sub, mul, cross, len } = vec;

// ---------- Smooth curves and grids through points ----------

// The numbers of spans a curve may be read in, the fewest that follow it taken.
export const SPANS = [8, 16, 32, 64, 128];

// A cubic B-spline through n + 1 points at 0, 1 ... n, with no knot at 1 and n - 1 (as many poles
// as points, and any cubic met exactly). Its knots, each with how often it counts.
export const splineKnots = (n) => [[0, 4], ...Array.from({ length: n - 3 }, (_, i) => [i + 2, 1]), [n, 4]];
const flatKnots = (n) => splineKnots(n).flatMap(([at, times]) => Array(times).fill(at));
// The weights of the poles at x: the number of the first that counts there, and the four weights.
function basis(knots, n, x) {
  let k = 3;
  while (k < n && x >= knots[k + 1]) k++;
  const w = [1, 0, 0, 0];
  for (let j = 1; j <= 3; j++) {
    let saved = 0;
    for (let i = 0; i < j; i++) {
      const [right, left] = [knots[k + i + 1] - x, x - knots[k + 1 - j + i]];
      const part = w[i] / (right + left);
      w[i] = saved + right * part;
      saved = left * part;
    }
    w[j] = saved;
  }
  return { first: k - 3, w };
}
// What turns points into poles, for each n once: the basis at the points, inverted.
const solvers = new Map();
function solver(n) {
  if (solvers.has(n)) return solvers.get(n);
  const knots = flatKnots(n);
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const row = new Float64Array(2 * (n + 1));
    const { first, w } = basis(knots, n, i);
    w.forEach((x, j) => { row[first + j] = x; });
    row[n + 1 + i] = 1;
    return row;
  });
  for (let c = 0; c <= n; c++) {
    let best = c;
    for (let i = c + 1; i <= n; i++) if (Math.abs(rows[i][c]) > Math.abs(rows[best][c])) best = i;
    [rows[c], rows[best]] = [rows[best], rows[c]];
    const by = 1 / rows[c][c];
    for (let j = 0; j < rows[c].length; j++) rows[c][j] *= by;
    rows.forEach((row, i) => {
      const share = row[c];
      if (i === c || share === 0) return;
      for (let j = 0; j < row.length; j++) row[j] -= share * rows[c][j];
    });
  }
  const mids = Array.from({ length: n }, (_, i) => basis(knots, n, i + 0.5));
  const made = { inverse: rows.map((row) => row.slice(n + 1)), mids };
  solvers.set(n, made);
  return made;
}
// The poles of the curve through points (of two or three numbers): two points make a straight line.
export function polesThrough(pts) {
  if (pts.length === 2) return pts;
  return solver(pts.length - 1).inverse.map((row) => pts[0].map((_, c) => pts.reduce((sum, p, i) => sum + row[i] * p[c], 0)));
}
// How far that curve is, half-way between its points, from the one they were read from.
export function splineMiss(pts, curve) {
  const n = pts.length - 1;
  const poles = polesThrough(pts);
  return Math.max(...solver(n).mids.map(({ first, w }, i) => {
    const got = w.reduce((sum, x, j) => add(sum, mul(poles[first + j], x)), [0, 0, 0]);
    return len(sub(got, curve((i + 0.5) / n)));
  }));
}

// ---------- Outlines ----------

const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const plus = (a, b) => a.map((x, i) => x + b[i]);
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const area = (pts) => pts.reduce((sum, [x, y], i) => { const [x1, y1] = pts[(i + 1) % pts.length]; return sum + x * y1 - x1 * y; }, 0) / 2;
const still = (d) => len(d) === 0;
export const sideMoves = (side) => !still(side.da) || !still(side.db);
const inside = ([x, y], pts) => pts.reduce((odd, [x0, y0], i) => {
  const [x1, y1] = pts[(i + 1) % pts.length];
  return (y0 > y) !== (y1 > y) && x < x0 + ((y - y0) / (y1 - y0)) * (x1 - x0) ? !odd : odd;
}, false);
const offSegment = (q, a, b) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dy * t);
};
// Whether two lines go through each other; not where they only meet, at an end of one.
const crosses = (a, b, c, d) => {
  const meet = 1e-9 * (1 + apart(a, b) * apart(c, d));
  const parted = (x, y) => (x > meet && y < -meet) || (x < -meet && y > meet);
  return parted(turn(a, b, c), turn(a, b, d)) && parted(turn(c, d, a), turn(c, d, b));
};

// ---------- One patch ----------

// The four sides of a patch over a face of two to four sides, each running the way the patch does:
// bottom and top from left to right, left and right from bottom to top. A side the face lacks is a
// point. Every way to lay it is given, those with straight left and right sides first.
function laidOut(sides) {
  const n = sides.length;
  const way = (side, back = false) => ({
    at: back ? (s) => side.at(1 - s) : side.at,
    to: back ? (s) => side.to(1 - s) : side.to,
    da: back ? side.db : side.da,
    db: back ? side.da : side.db,
    straight: side.straight || side.point
  });
  const point = (side, end) => {
    const [at, to, d] = [side.at(end), side.to(end), end ? side.db : side.da];
    return { at: () => at, to: () => to, da: d, db: d, straight: true };
  };
  const out = [];
  for (let k = 0; k < (n === 4 ? 2 : n); k++) {
    const one = (i) => sides[(k + i) % n];
    if (n === 4) out.push([way(one(0)), way(one(1)), way(one(2), true), way(one(3), true)]);
    else if (n === 3) out.push([way(one(0)), way(one(1)), point(one(1), 1), way(one(2), true)]);
    else out.push([way(one(0)), point(one(0), 1), way(one(1), true), point(one(0), 0)]);
  }
  const uneven = (four) => (four[1].straight ? 0 : 1) + (four[3].straight ? 0 : 1);
  return out.sort((a, b) => uneven(a) - uneven(b));
}
// A place in a patch, from its four sides' places or moves there: smooth, and on each side that side's own.
const blended = (bottom, right, top, left, [c00, c10, c01, c11], s, t) => bottom.map((x, i) => (1 - t) * x + t * top[i] + (1 - s) * left[i] + s * right[i]
  - ((1 - s) * (1 - t) * c00[i] + s * (1 - t) * c10[i] + (1 - s) * t * c01[i] + s * t * c11[i]));

// A grid of a patch: place(s, t) on the face, moved by move(s, t), with edge(s, t) the point in
// space where that is on a side, read from the edge itself (or null). Two rows where it runs
// straight from bottom to top, and else as many as follow the surface.
// Null where the surface cannot be followed. least: see planFace.
function gridOf(face, n, place, move, edge, near, least) {
  const point = (s, t) => edge(s, t) || face.point(place(s, t));
  const row = (t) => steps(n).map((s) => point(s, t));
  const [low, high] = [row(0), row(1)];
  // (At uneven heights: a wall that waves across its chords can cross them all at each quarter.)
  const ruled = [0.23, 0.5, 0.81].every((t) => row(t).every((q, i) => {
    const span = sub(high[i], low[i]);
    const l = len(span);
    return (l < 1e-9 ? len(sub(q, low[i])) : len(cross(sub(q, low[i]), span)) / l) < near / 4;
  }));
  const made = (list) => ({ p: list.map((t, j) => (j === 0 ? low : j === list.length - 1 ? high : row(t))), d: list.map((t) => steps(n).map((s) => move(s, t))) });
  const across = (grid) => {
    const m = grid.p.length - 1;
    return Math.max(...steps(8).map((s) => Math.round(s * n)).map((i) => splineMiss(grid.p.map((r) => r[i]), (t) => point(i / n, t))));
  };
  const along = (grid) => Math.max(...grid.p.map((r, j) => splineMiss(r, (s) => point(s, j / (grid.p.length - 1)))));
  if (ruled) {
    const grid = made([0, 1]);
    if (!(along(grid) < near)) return null;
    // Shown as it is, a twisted patch needs rows between.
    return least > SPANS[0] ? made(steps(8)) : grid;
  }
  for (const m of SPANS.filter((count) => count >= least)) {
    const grid = made(steps(m));
    if (across(grid) < near) return along(grid) < near ? grid : null;
  }
  return null;
}

// A face of two to four sides and no hole, as one patch; or null where none lies well over it.
function wholePatch(face, n, near, least) {
  const [sides] = face.loops;
  if (face.loops.length > 1 || sides.length < 2 || sides.length > 4) return null;
  for (const [bottom, right, top, left] of laidOut(sides)) {
    const corners = [bottom.at(0), bottom.at(1), top.at(0), top.at(1)];
    const moves = [bottom.da, bottom.db, top.da, top.db];
    const place = (s, t) => blended(bottom.at(s), right.at(t), top.at(s), left.at(t), corners, s, t);
    // It must not fold over: every cell runs the same way round as the face.
    const cells = steps(12).map((t) => steps(12).map((s) => place(s, t)));
    const size = Math.abs(area(sides.flatMap((side) => steps(12).slice(1).map(side.at))));
    const whole = cells.every((row, j) => j === 0 || row.every((q, i) => i === 0 || turn(cells[j - 1][i - 1], cells[j - 1][i], q) + turn(cells[j - 1][i - 1], q, row[i - 1]) > -1e-9 * size));
    if (!whole) continue;
    const move = (s, t) => blended(mix(bottom.da, bottom.db, s), mix(right.da, right.db, t), mix(top.da, top.db, s), mix(left.da, left.db, t), moves, s, t);
    const edge = (s, t) => (t === 0 ? bottom.to(s) : t === 1 ? top.to(s) : s === 0 ? left.to(t) : s === 1 ? right.to(t) : null);
    const grid = gridOf(face, n, place, move, edge, near, least);
    if (grid) return grid;
  }
  return null;
}

// ---------- A crease inside the edges that move ----------

const CREASES = [0.6, 0.45, 0.3, 0.2, 0.12, 0.07, 0.04, 0.02, 0.01]; // of the longest edge that moves, how far in the crease runs: the deepest that fits
const MEET = 1e-4; // apart, at most, are two edges' ends at one corner
const SEEN = 16; // points a side is read at to tell whether a crease clears it

// The way into the face at the corner between two sides, as far as puts a point there 1 from each.
function inward(before, after) {
  const way = (p, q) => { const l = apart(p, q); return l > 1e-12 ? [(q[0] - p[0]) / l, (q[1] - p[1]) / l] : null; };
  const [a, b] = [way(before.at(1 - 1e-4), before.at(1)), way(after.at(0), after.at(1e-4))];
  if (!a || !b) return null;
  const sum = [-a[1] - b[1], a[0] + b[0]];
  const square = sum[0] * sum[0] + sum[1] * sum[1];
  if (square < 0.02) return null; // too thin a point to run inside
  return [(2 * sum[0]) / square, (2 * sum[1]) / square];
}

// The face parted by a crease: strips, each { grid } or, flat with straight sides, { poly, moves } (its
// corners, and how far each moves); and rest, the loops of what stays, each a list of { side } and
// { at }, the crease, both running round it. Null where no crease fits.
function creased(face, n, near, least) {
  const { loops, flat } = face;
  const spans = loops.map((loop) => loop.map((side) => steps(SEEN).map(side.at)));
  const length = (pts) => pts.reduce((sum, p, i) => (i ? sum + apart(p, pts[i - 1]) : 0), 0);
  const runs = []; // { loop, sides: the numbers of the sides that move, in order, ring: all of them }
  loops.forEach((loop, l) => {
    const count = loop.length;
    const moving = loop.map(sideMoves);
    if (loop.some((side, i) => moving[i] && side.point)) runs.push(null);
    if (moving.every(Boolean)) {
      const start = loop.findIndex((side) => still(side.da));
      if (start < 0) runs.push({ loop: l, sides: loop.map((_, i) => i), ring: true });
      else runs.push(...split(loop, start));
    } else if (moving.some(Boolean)) runs.push(...split(loop, (moving.findIndex((m) => !m) + 1) % count));
    // Sides in order from start, cut where one that moves begins at a corner that does not.
    function split(all, start) {
      const out = [];
      for (let k = 0; k < count; k++) {
        const i = (start + k) % count;
        if (!moving[i]) continue;
        if (still(all[i].da) || !out.length) out.push({ loop: l, sides: [], ring: false });
        out[out.length - 1].sides.push(i);
      }
      return out;
    }
  });
  if (!runs.length || runs.includes(null)) return null;
  const longest = Math.max(...runs.flatMap((run) => run.sides.map((i) => length(spans[run.loop][i]))));
  const offsets = runs.map((run) => {
    const loop = loops[run.loop];
    return run.sides.map((i) => (still(loop[i].da) ? [0, 0] : inward(loop[(i + loop.length - 1) % loop.length], loop[i])));
  });
  if (offsets.flat().includes(null)) return null;

  // The crease of each run: one line of places a side, from one end of the run to the other.
  const at = (run, r, k, depth) => {
    const side = loops[run.loop][run.sides[k]];
    const [a, b] = [offsets[r][k], k + 1 < run.sides.length ? offsets[r][k + 1] : run.ring ? offsets[r][0] : [0, 0]].map((o) => [o[0] * depth, o[1] * depth]);
    return { side, off: (s) => mix(a, b, s), at: (s) => plus(side.at(s), mix(a, b, s)) };
  };
  // Whether the creases clear every edge and each other, with no hole between them and the edges.
  const fits = (lines, depth) => {
    const walls = spans.flatMap((loop, l) => loop.map((pts, i) => ({ l, i, pts })));
    for (const [r, list] of lines.entries()) {
      const run = runs[r];
      const line = list.flatMap((one, k) => (k ? one.slice(1) : one));
      const strip = [...run.sides.flatMap((i, k) => (k ? spans[run.loop][i].slice(1) : spans[run.loop][i])), ...[...line].reverse()];
      const ends = run.ring ? [] : [line[0], line[line.length - 1]];
      // Each strip lies the right way round all along, from its edge in to the crease.
      if (depth && list.some((one, k) => one.some((q, j) => {
        const edge = spans[run.loop][run.sides[k]];
        return j > 0 && !(turn(edge[j - 1], edge[j], q) > -1e-9 * depth && turn(edge[j - 1], q, one[j - 1]) > -1e-9 * depth);
      }))) return false;
      for (const { pts } of walls) {
        const free = (q) => !ends.some((end) => apart(end, q) < MEET);
        for (let m = 1; m < line.length; m++) if (pts.some((q) => free(q) && offSegment(q, line[m - 1], line[m]) < 1e-6)) return false;
        for (let j = 1; j < pts.length; j++) {
          for (let m = 1; m < line.length; m++) if (crosses(line[m - 1], line[m], pts[j - 1], pts[j])) return false;
          // Where the crease turns, it is as far in from every edge as it was set, or near it.
          if (depth) for (const one of list) for (const q of [one[0], one[one.length - 1]]) if (free(q) && offSegment(q, pts[j - 1], pts[j]) < 0.4 * depth) return false;
        }
      }
      if (lines.some((other, o) => o > r && other.some((two) => two.some((q, j) => j && line.some((p, m) => m && crosses(line[m - 1], p, two[j - 1], q)))))) return false;
      const between = (q) => (run.ring ? inside(q, spans[run.loop].flat()) !== inside(q, line) : inside(q, strip));
      if (spans.some((loop, l) => l !== run.loop && between(loop[0][0]))) return false;
    }
    return true;
  };
  const restOf = (creases) => loops.map((loop, l) => {
    const out = [];
    loop.forEach((side, i) => {
      const r = runs.findIndex((run) => run.loop === l && run.sides.includes(i));
      if (r < 0) out.push({ side });
      else if (creases[r].has(i)) out.push({ at: creases[r].get(i), straight: creases[r].straight || side.straight });
    });
    return out;
  });

  // A flat face whose moving edges are straight creases from one end of them to the other, where
  // that is clear: one flat piece, or a twisted one, is folded up.
  if (flat && runs.every((run) => !run.ring && run.sides.length <= 3 && run.sides.every((i) => loops[run.loop][i].straight))) {
    const chords = runs.map((run) => {
      const loop = loops[run.loop];
      return [loop[run.sides[0]].at(0), loop[run.sides[run.sides.length - 1]].at(1)];
    });
    const lines = chords.map(([a, b]) => [steps(SEEN).map((s) => mix(a, b, s))]);
    const clear = runs.every((run, r) => {
      const loop = loops[run.loop];
      const strip = run.sides.map((i) => loop[i].at(0)).concat([chords[r][1]]);
      // The fold is in the face, and something is left beyond it.
      const left = loop.filter((_, i) => !run.sides.includes(i));
      return area(strip) > 1e-6 && (left.length > 1 || !left[0]?.straight) && left.length > 0
        && left.every((side) => steps(SEEN).slice(1, -1).map(side.at).every((q) => offSegment(q, ...chords[r]) > 1e-6));
    });
    if (clear && fits(lines, 0)) {
      const strips = runs.map((run) => {
        const list = run.sides.map((i) => loops[run.loop][i]);
        const last = list[list.length - 1];
        return { poly: [...list.map((side) => side.to(0)), last.to(1)], moves: [...list.map((side) => side.da), last.db] };
      });
      const creases = runs.map((run, r) => Object.assign(new Map([[run.sides[0], (s) => mix(...chords[r], s)]]), { straight: true }));
      return { strips, rest: restOf(creases) };
    }
  }

  for (const share of CREASES) {
    const depth = share * longest;
    const made = runs.map((run, r) => run.sides.map((_, k) => at(run, r, k, depth)));
    const lines = made.map((list) => list.map((one) => steps(SEEN).map(one.at)));
    if (!fits(lines, depth)) continue;
    const strips = [];
    let followed = true;
    for (const { side, off, at: crease } of made.flat()) {
      const moveAt = (s) => mix(side.da, side.db, s);
      if (flat && side.straight) {
        // A triangle or four corners, from the edge to the crease.
        const four = [[side.to(0), side.da, side.at(0)], [side.to(1), side.db, side.at(1)], [face.point(crease(1)), [0, 0, 0], crease(1)], [face.point(crease(0)), [0, 0, 0], crease(0)]];
        const poly = four.filter(([, , q], i) => i < 2 || apart(q, four[i === 2 ? 1 : 0][2]) > 1e-9);
        strips.push({ poly: poly.map(([p]) => p), moves: poly.map(([, d]) => d) });
        continue;
      }
      const place = (s, t) => plus(side.at(s), off(s).map((x) => x * t));
      const edge = (s, t) => (t === 0 ? side.to(s) : null);
      const grid = gridOf(face, n, place, (s, t) => mul(moveAt(s), 1 - t), edge, near, least);
      if (!grid) { followed = false; break; }
      strips.push({ grid });
    }
    if (!followed) return null;
    return { strips, rest: restOf(runs.map((run, r) => new Map(run.sides.map((i, k) => [i, made[r][k].at])))) };
  }
  return null;
}

// What a face becomes when some of its corners move: { strips, rest }, the patches (see creased)
// and what stays, if anything; or null where it cannot follow. face: { loops, flat, point }, its
// outlines' sides (the outer loop and the holes), whether it is flat, and the point in space at a
// place on it. n: the spans a side is read in, the same for every face, so they meet; near: how
// far, in millimeters, a patch may be from the face as it was; least: the fewest rows of points a
// patch that does not run straight across has, more than the least there is where its points are to
// be shown as they are.
export function planFace(face, n, near, least = SPANS[0]) {
  const grid = wholePatch(face, n, near, least);
  if (grid) return { strips: [{ grid }], rest: null };
  return creased(face, n, near, least);
}
