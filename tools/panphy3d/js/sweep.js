/* PanPhy3D: the display mesh of a face swept by a curve that turns about the z axis, rising as
   it turns or not: a revolved outline, the wire of a coil, a turn of a threaded rod. The CAD
   kernel takes most of a second to triangulate such faces, and here each is a grid worked out
   directly, in a few milliseconds. No kernel in here, so it runs in the Node tests.

   A sweep is { k, dir, curves, spans, clip }:
   - k: millimeters risen per radian turned (0 for a revolve).
   - dir: 1 turns counterclockwise seen from above, -1 clockwise.
   - curves: the outline before it turns, each { pts, at }: pts are points [x, y, z] along it,
     close enough to draw it, and at(s), where there is one, the exact point at s, with
     at(i) = pts[i]. Without it the curve is taken to run straight from point to point.
   - spans: [from, to] in radians for each stretch of the turn that is a face of its own.
   - clip: [low, high], the heights between which the faces are kept, or null.
   A face is one curve over one span. */

const TAU = 2 * Math.PI;

// How closely a mesh follows its face: no further off than tolerance (millimeters), and no more
// than angle (radians) between neighboring rows.
export const FINE = { tolerance: 0.02, angle: 0.2 };

const hyp = Math.hypot;

// A point turned by u radians, and risen with it.
export function sweptPoint(sweep, [x, y, z], u) {
  const a = sweep.dir * u;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c, z + sweep.k * u];
}

// A sweep made k times the size about the origin, and with mirrored, turned over from left to
// right (x to -x), which turns it the other way.
export function scaled(sweep, k, mirrored = false) {
  const map = ([x, y, z]) => [(mirrored ? -k : k) * x, k * y, k * z];
  const curves = sweep.curves.map(({ pts, at, smooth }) => ({ pts: pts.map(map), ...(at ? { at: (s) => map(at(s)) } : {}), ...(smooth === false ? { smooth } : {}) }));
  return { k: sweep.k * k, dir: mirrored ? -sweep.dir : sweep.dir, curves, spans: sweep.spans, clip: sweep.clip ? sweep.clip.map((level) => level * k) : null };
}

// Points on an arc that sags no more than the tolerance and turns no more than the angle between
// them: how many steps a whole circle of that radius takes, a multiple of four so that the
// points furthest along x and y are among them.
export function stepsRound(radius, { tolerance, angle } = FINE) {
  const sag = radius > tolerance ? 2 * Math.acos(1 - tolerance / radius) : angle;
  return 4 * Math.ceil(TAU / Math.min(angle, sag) / 4 - 1e-9);
}

// What stays the same as a point turns: its distance from the axis, and its height less what it
// has risen by its angle. Each curve is kept as that outline, [rho, w, angle] for each point,
// with the angle running on from point to point.
function outlineOf(sweep, curve) {
  if (curve.outline) return curve.outline;
  const kd = sweep.k * sweep.dir;
  let last = null;
  curve.outline = curve.pts.map(([x, y, z]) => {
    const rho = hyp(x, y);
    let angle = rho > 1e-12 ? Math.atan2(y, x) : (last === null ? 0 : last);
    if (last !== null) angle += TAU * Math.round((last - angle) / TAU);
    last = angle;
    return [rho, z - kd * angle, angle];
  });
  return curve.outline;
}

// Where a point lies on a sweep: the curve it is nearest (j), how far along the curve (s, in
// points), how far round (u) and how far off the surface (miss). only: one curve to look at.
export function locate(sweep, [x, y, z], only = null) {
  const kd = sweep.k * sweep.dir;
  const period = TAU * Math.abs(sweep.k);
  const rho = hyp(x, y);
  const angle = rho > 1e-12 ? Math.atan2(y, x) : 0;
  const w = z - kd * angle;
  let best = null;
  sweep.curves.forEach((curve, j) => {
    if (only !== null && j !== only) return;
    const line = outlineOf(sweep, curve);
    for (let i = 0; i + 1 < line.length; i++) {
      const [r0, w0] = line[i];
      const [r1, w1] = line[i + 1];
      // A rising sweep comes round to the same place once a turn.
      const here = period ? w + period * Math.round(((w0 + w1) / 2 - w) / period) : w;
      const [dr, dw] = [r1 - r0, w1 - w0];
      const l2 = dr * dr + dw * dw;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((rho - r0) * dr + (here - w0) * dw) / l2)) : 0;
      const miss = hyp(rho - r0 - dr * t, here - w0 - dw * t);
      if (!best || miss < best.miss) best = { j, i, t, miss };
    }
  });
  if (!best) return null;
  const { j, i, t, miss } = best;
  const [a, b] = [sweep.curves[j].pts[i], sweep.curves[j].pts[i + 1]];
  // How far round is read from the angle, and how many whole turns from the height.
  const line = outlineOf(sweep, sweep.curves[j]);
  let u = sweep.dir * (angle - (line[i][2] + (line[i + 1][2] - line[i][2]) * t));
  const risen = sweep.k ? (z - (a[2] + (b[2] - a[2]) * t)) / sweep.k : 0;
  if (sweep.k && rho < 1e-9) u = risen;
  else u += TAU * (sweep.k ? Math.round((risen - u) / TAU) : -Math.floor(u / TAU));
  return { j, s: i + t, u, miss, rho };
}

// The span a turn of u lies in, or -1.
export function spanAt(sweep, u, slack = 1e-6) {
  return sweep.spans.findIndex(([from, to]) => u >= from - slack && u <= to + slack);
}

// How far a point is from a line through points.
function offLine(pts, [x, y, z]) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2)) : 0;
    best = Math.min(best, hyp(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t));
  }
  return best;
}

// How far an end of a curve has turned to come as near a point as it does.
function turnOf(sweep, end, point) {
  const [out, rho] = [hyp(end[0], end[1]), hyp(point[0], point[1])];
  const risen = sweep.k ? (point[2] - end[2]) / sweep.k : 0;
  if (!(out > 1e-9 && rho > 1e-9)) return risen;
  // The angle says how far round, and the height how many whole turns.
  const u = sweep.dir * (Math.atan2(point[1], point[0]) - Math.atan2(end[1], end[0]));
  return u + TAU * (sweep.k ? Math.round((risen - u) / TAU) : -Math.floor(u / TAU));
}

// The borders of a face (curve j over a span) that a point lies on, within tol: { span: turn }
// where the curve is at either end of the span, { end: point } on the way either end of the
// curve goes, { clip: true } on the face at a height where the sweep is clipped. A corner is on
// two, and so is a point near one.
export function bordersOf(sweep, j, span, point, tol) {
  const { pts } = sweep.curves[j];
  const [from, to] = sweep.spans[span];
  const on = [];
  for (const turn of [from, to]) if (offLine(pts, sweptPoint(sweep, point, -turn)) <= tol) on.push({ span: turn });
  const slack = tol / hyp(hyp(point[0], point[1]), sweep.k);
  for (const end of [0, pts.length - 1]) {
    const u = turnOf(sweep, pts[end], point);
    if (u < from - slack || u > to + slack) continue;
    const there = sweptPoint(sweep, pts[end], u);
    if (hyp(there[0] - point[0], there[1] - point[1], there[2] - point[2]) <= tol) on.push({ end });
  }
  if (sweep.clip && Math.min(Math.abs(point[2] - sweep.clip[0]), Math.abs(point[2] - sweep.clip[1])) <= tol) {
    const at = locate(sweep, point, j);
    if (at.miss <= tol && at.u >= from - slack && at.u <= to + slack) on.push({ clip: true });
  }
  return on;
}
export const onBorder = (...args) => bordersOf(...args).length > 0;

// An edge along a border of a face, drawn through the points of the face's mesh there, so that
// the line lies on the mesh and not a hair under it: from the first of the edge's own points to
// the last, by way of the mesh's points between. border is as from bordersOf (not a clip), line
// the edge's points in order, rows the mesh's. Null where the points do not run one way.
export function borderLine(sweep, j, span, border, line, rows) {
  const { pts } = sweep.curves[j];
  const [from, to] = sweep.spans[span];
  const top = pts.length - 1;
  const along = border.end !== undefined;
  // Where each point is: how far the curve's end has turned, or how far along the curve.
  const where = line.map((point) => (along ? turnOf(sweep, pts[border.end], point) : locate(sweep, sweptPoint(sweep, point, -border.span), j).s));
  // A whole turn, or a curve that closes, comes round to where it began.
  const closed = hyp(pts[0][0] - pts[top][0], pts[0][1] - pts[top][1], pts[0][2] - pts[top][2]) < 1e-9;
  const period = along ? (sweep.k ? 0 : TAU) : (closed ? top : 0);
  if (period) {
    for (let i = 1; i < where.length; i++) where[i] += period * Math.round((where[i - 1] - where[i]) / period);
    const middle = along ? (from + to) / 2 : top / 2;
    const shift = period * Math.round((middle - (where[0] + where[where.length - 1]) / 2) / period);
    for (let i = 0; i < where.length; i++) where[i] += shift;
  }
  const way = Math.sign(where[where.length - 1] - where[0]);
  for (let i = 1; i < where.length; i++) if ((where[i] - where[i - 1]) * way < -1e-9) return null;
  if (!way) return null;
  // The mesh has a point at each row along the way an end goes, and at each point of the curve.
  const step = along ? (to - from) / rows : 1;
  const base = along ? from : 0;
  const [low, high] = [Math.min(where[0], where[where.length - 1]), Math.max(where[0], where[where.length - 1])];
  const between = [];
  for (let n = Math.ceil((low - base) / step + 1e-6); base + n * step < high - 1e-6 * step; n++) {
    if (!period && (n < 0 || n > (along ? rows : top))) continue;
    between.push(along ? sweptPoint(sweep, pts[border.end], base + n * step) : sweptPoint(sweep, pts[((n % top) + top) % top], border.span));
  }
  if (way < 0) between.reverse();
  return [line[0], ...between, line[line.length - 1]];
}

// The normal of a face (curve j) at s along its curve, turned by u: that of the nearest point.
export function normalAt(sweep, j, s, u) {
  const curve = sweep.curves[j];
  const [x, y, z] = normalsOf(sweep, curve)[Math.max(0, Math.min(curve.pts.length - 1, Math.round(s)))];
  const a = sweep.dir * u;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
}

// The direction a curve runs at each of its points: from the curve itself where it has an exact
// at(s), and else from the points on either side. A closed curve carries on through its start,
// and an open one's ends take their two neighbors' word for how it bends.
function tangents({ pts, at }) {
  const last = pts.length - 1;
  const sub = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  if (at) return pts.map((_, i) => sub(at(Math.max(0, i - 1e-4)), at(Math.min(last, i + 1e-4))));
  const closed = last > 1 && hyp(...sub(pts[0], pts[last])) < 1e-9;
  return pts.map((_, i) => {
    if (closed && (i === 0 || i === last)) return sub(pts[last - 1], pts[1]);
    if (last > 1 && (i === 0 || i === last)) {
      const [a, b, c] = i ? [pts[last], pts[last - 1], pts[last - 2]] : [pts[0], pts[1], pts[2]];
      return [0, 1, 2].map((k) => (i ? -1 : 1) * (-3 * a[k] + 4 * b[k] - c[k]));
    }
    return sub(pts[Math.max(0, i - 1)], pts[Math.min(last, i + 1)]);
  });
}

// The normal of the swept face at each point of a curve, before it turns: across the way the
// point moves and the way the curve runs. A point on the axis of a revolve does not move, and
// takes its neighbor's normal.
function normalsOf(sweep, curve) {
  if (curve.normals) return curve.normals;
  const { k, dir } = sweep;
  const tans = curve.smooth === false ? null : tangents(curve);
  const flat = (i) => {
    // A curve of straight sides: each point takes the side it starts, the last the side before.
    const [a, b] = [curve.pts[Math.min(i, curve.pts.length - 2)], curve.pts[Math.min(i, curve.pts.length - 2) + 1]];
    return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  };
  const raw = curve.pts.map(([x, y], i) => {
    const t = tans ? tans[i] : flat(i);
    const move = [-dir * y, dir * x, k];
    if (hyp(x, y) < 1e-9 && !k) return null;
    const n = [move[1] * t[2] - move[2] * t[1], move[2] * t[0] - move[0] * t[2], move[0] * t[1] - move[1] * t[0]];
    const size = hyp(...n);
    return size > 1e-12 ? n.map((value) => value / size) : null;
  });
  curve.normals = raw.map((n, i) => n || raw[i + 1] || raw[i - 1] || [0, 0, 1]);
  return curve.normals;
}

// How many rows a whole turn takes, the same for every face of the sweep so that the faces meet
// point for point.
export function rowsPerTurn(sweep, fineness = FINE) {
  if (!sweep.perTurn) {
    let far = 0;
    for (const curve of sweep.curves) for (const [x, y] of curve.pts) far = Math.max(far, hyp(x, y));
    sweep.perTurn = stepsRound(far, fineness);
  }
  return sweep.perTurn;
}

// The mesh of one face: { positions, normals, indices }, its normals along the way a point moves
// crossed with the way the curve runs.
export function faceMesh(sweep, j, span, fineness = FINE) {
  const curve = sweep.curves[j];
  const [from, to] = sweep.spans[span];
  const rows = Math.max(1, Math.ceil(((to - from) * rowsPerTurn(sweep, fineness)) / TAU - 1e-6));
  const cols = curve.pts.length;
  const n0 = normalsOf(sweep, curve);
  const positions = new Float64Array((rows + 1) * cols * 3);
  const normals = new Float64Array((rows + 1) * cols * 3);
  for (let r = 0; r <= rows; r++) {
    const u = from + ((to - from) * r) / rows;
    const a = sweep.dir * u;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (let i = 0; i < cols; i++) {
      const [x, y, z] = curve.pts[i];
      const [nx, ny, nz] = n0[i];
      const at = (r * cols + i) * 3;
      positions[at] = x * c - y * s;
      positions[at + 1] = x * s + y * c;
      positions[at + 2] = z + sweep.k * u;
      normals[at] = nx * c - ny * s;
      normals[at + 1] = nx * s + ny * c;
      normals[at + 2] = nz;
    }
  }
  const indices = [];
  const same = (a, b) => hyp(positions[a * 3] - positions[b * 3], positions[a * 3 + 1] - positions[b * 3 + 1], positions[a * 3 + 2] - positions[b * 3 + 2]) < 1e-9;
  const triangle = (a, b, c) => {
    if (!same(a, b) && !same(b, c) && !same(c, a)) indices.push(a, b, c);
  };
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i + 1 < cols; i++) {
      const [a, b, c, d] = [r * cols + i, (r + 1) * cols + i, (r + 1) * cols + i + 1, r * cols + i + 1];
      triangle(a, b, d);
      triangle(b, c, d);
    }
  }
  const mesh = { positions, normals, indices: Uint32Array.from(indices), rows, cols };
  return sweep.clip ? clipped(mesh, sweep.clip) : mesh;
}

// A mesh with what lies below low or above high cut away. A triangle that crosses a height ends
// there, on new points along its sides.
function clipped(mesh, [low, high]) {
  let { positions, normals } = mesh;
  let indices = mesh.indices;
  for (const [level, sign] of [[low, 1], [high, -1]]) {
    const side = (i) => sign * (positions[i * 3 + 2] - level);
    let crossed = false;
    for (let i = 0; i < positions.length / 3 && !crossed; i++) crossed = side(i) < -1e-9;
    if (!crossed) continue;
    const pos = Array.from(positions);
    const nor = Array.from(normals);
    const cuts = new Map();
    const cut = (a, b) => {
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (cuts.has(key)) return cuts.get(key);
      const t = side(a) / (side(a) - side(b));
      const id = pos.length / 3;
      const n = [0, 1, 2].map((c) => nor[a * 3 + c] + (nor[b * 3 + c] - nor[a * 3 + c]) * t);
      const size = hyp(...n) || 1;
      for (let c = 0; c < 3; c++) {
        pos.push(c === 2 ? level : pos[a * 3 + c] + (pos[b * 3 + c] - pos[a * 3 + c]) * t);
        nor.push(n[c] / size);
      }
      cuts.set(key, id);
      return id;
    };
    const out = [];
    for (let t = 0; t < indices.length; t += 3) {
      const ring = [];
      for (let e = 0; e < 3; e++) {
        const [a, b] = [indices[t + e], indices[t + ((e + 1) % 3)]];
        const [ina, inb] = [side(a) >= -1e-9, side(b) >= -1e-9];
        if (ina) ring.push(a);
        if (ina !== inb) ring.push(cut(a, b));
      }
      for (let e = 1; e + 1 < ring.length; e++) out.push(ring[0], ring[e], ring[e + 1]);
    }
    positions = Float64Array.from(pos);
    normals = Float64Array.from(nor);
    indices = Uint32Array.from(out);
  }
  // Only the points that are still used are kept.
  const ids = new Map();
  for (const i of indices) if (!ids.has(i)) ids.set(i, ids.size);
  const kept = (from) => {
    const to = new Float64Array(ids.size * 3);
    for (const [i, id] of ids) to.set(from.subarray(i * 3, i * 3 + 3), id * 3);
    return to;
  };
  return { ...mesh, positions: kept(positions), normals: kept(normals), indices: indices.map((i) => ids.get(i)) };
}

// How far a face reaches along a direction: the most that direction's dot product with any of
// its points comes to. A curve with an exact at(s) is followed between the points of the mesh, so
// the answer is the face's own and not the mesh's, which lies up to its tolerance inside a
// round face.
export function reachOf(sweep, j, span, mesh, [dx, dy, dz]) {
  const { positions, rows } = mesh;
  let best = -Infinity;
  for (let i = 0; i < positions.length; i += 3) best = Math.max(best, dx * positions[i] + dy * positions[i + 1] + dz * positions[i + 2]);
  const curve = sweep.curves[j];
  if (!curve.at) return best;
  const [from, to] = sweep.spans[span];
  const top = curve.pts.length - 1;
  // The point s along the curve turned by u, or by as near to u as is kept where the sweep is
  // clipped: [how far along the direction, the turn].
  const f = (u, s) => {
    const point = curve.at(s);
    let [low, high] = [from, to];
    if (sweep.clip && sweep.k) {
      const [a, b] = [(sweep.clip[0] - point[2]) / sweep.k, (sweep.clip[1] - point[2]) / sweep.k];
      [low, high] = [Math.max(low, Math.min(a, b)), Math.min(high, Math.max(a, b))];
      if (low > high) return [-Infinity, u];
    }
    const turn = Math.max(low, Math.min(high, u));
    const [x, y, z] = sweptPoint(sweep, point, turn);
    return [dx * x + dy * y + dz * z, turn];
  };
  // The points of the grid that come near the best are each climbed from.
  const step = (to - from) / rows;
  const slack = Math.max(0.05, FINE.tolerance * 4);
  const starts = [];
  for (let r = 0; r <= rows; r++) {
    for (let i = 0; i <= top; i++) {
      const [v] = f(from + step * r, i);
      if (v >= best - slack) starts.push([v, r, i]);
    }
  }
  starts.sort((a, b) => b[0] - a[0]);
  const tried = [];
  for (const [, r, i] of starts) {
    if (tried.length >= 6) break;
    if (tried.some(([r0, i0]) => Math.abs(r0 - r) <= 2 && Math.abs(i0 - i) <= 2)) continue;
    tried.push([r, i]);
    let s = i;
    let [here, u] = f(from + step * r, s);
    let [hu, hs] = [step, 1];
    for (let round = 0; round < 200 && (hu > 1e-10 || hs > 1e-10); round++) {
      let moved = false;
      for (const [du, ds] of [[hu, 0], [-hu, 0], [0, hs], [0, -hs]]) {
        const ns = Math.max(0, Math.min(top, s + ds));
        const [next, nu] = f(u + du, ns);
        if (next > here) [u, s, here, moved] = [nu, ns, next, true];
      }
      if (!moved) {
        hu /= 2;
        hs /= 2;
      }
    }
    best = Math.max(best, here);
  }
  return best;
}
