/* PanPhy3D: the low-poly version of a solid, from a closed mesh of it.

   Curved faces are meshed again with triangles of about one size (Botsch and Kobbelt's remeshing:
   long edges are split, short ones collapsed, edges flipped towards even triangles, and points
   slid along the surface), with every corner on the surface. What is flat stays whole, and the
   creases and the outlines of flat faces stay where they are. The round of an edge, and any other
   face that is a line swept straight along, becomes flat strips from end to end instead. facetWalls
   hollows such a solid (Shell).

   No DOM and no kernel: it runs in the kernel's worker, and alone in Node for its tests. */

export const DETAIL = { least: 20, most: 400, start: 150 }; // about how many faces
const FACES_MOST = 1000; // a shape that cannot be made with fewer is refused
const SOURCE_MOST = 5000; // triangles of a source mesh that is not thinned first
const CREASE = Math.cos((25 * Math.PI) / 180); // curved faces that meet at more than this keep the edge between them
const BEND = Math.cos((35 * Math.PI) / 180); // an outline that turns more than this has a corner there
const LEAN = Math.cos((16 * Math.PI) / 180); // a point whose triangles all lean away more than this is a cone's: the fine mesh leans 9° at most on any other curve
const STRIP_TURN = (200 * Math.PI) / 180; // a swept face that turns further (a post) has triangles
const SAME = 1e-5; // millimeters: corners nearer than this are one
const SAME_CELL = 1e-3; // a hundred times that: the cells they are looked for in
const MOST_JOINED = 60; // facets round the inner corners that become one, in thick walls: each three of them are tried
const ROUND_LEAST = 8; // sides a round outline keeps, so that a small hole stays open

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const unit = (a) => { const l = len(a); return l ? mul(a, 1 / l) : [0, 0, 0]; };
const dist = (a, b) => len(sub(a, b));
const areaOf = (a, b, c) => cross(sub(b, a), sub(c, a)); // its normal, twice its area long

// An edge by its two points, whichever way round.
const SPAN = 2 ** 26;
const edge = (a, b) => (a < b ? a * SPAN + b : b * SPAN + a);
const endsOf = (e) => [Math.floor(e / SPAN), e % SPAN];

// The point of a triangle nearest p (Ericson, Real-Time Collision Detection).
function onTriangle(p, a, b, c) {
  const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(p, a)];
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return add(a, mul(ab, d1 / (d1 - d3)));
  const cp = sub(p, c);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return add(a, mul(ac, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return add(b, mul(sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)));
  const k = 1 / (va + vb + vc);
  return add(a, add(mul(ab, vb * k), mul(ac, vc * k)));
}

function onSegment(p, a, b) {
  const ab = sub(b, a);
  return add(a, mul(ab, Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)))));
}

// ---------- The surface to follow ----------

// The mesh as the rest reads it: points P, triangles F (three points each), the face of the solid
// each is on (group), which groups are flat, and for a group that is a line swept straight along,
// the way it is swept (swept).
function surfaceOf({ positions, indices, faceOf }) {
  // Corners a rounding error apart (the two sides of a face's edge) are one point.
  const P = [];
  const cells = new Map();
  const map = [];
  for (let i = 0; i < positions.length; i += 3) {
    const p = [positions[i], positions[i + 1], positions[i + 2]];
    const ways = p.map((x) => { const at = x / SAME_CELL; const low = Math.floor(at); return at - low < 0.01 ? [low, low - 1] : at - low > 0.99 ? [low, low + 1] : [low]; });
    let found = -1;
    for (const x of ways[0]) for (const y of ways[1]) for (const z of ways[2]) for (const v of cells.get(`${x},${y},${z}`) || []) if (dist(P[v], p) < SAME) found = v;
    if (found < 0) {
      found = P.push(p) - 1;
      const name = ways.map(([low]) => low).join();
      if (cells.has(name)) cells.get(name).push(found);
      else cells.set(name, [found]);
    }
    map.push(found);
  }
  const F = [];
  const group = [];
  for (let i = 0; i < indices.length; i += 3) {
    const t = [map[indices[i]], map[indices[i + 1]], map[indices[i + 2]]];
    if (t[0] === t[1] || t[1] === t[2] || t[2] === t[0]) continue;
    F.push(t);
    group.push(faceOf[i / 3]);
  }
  const flat = new Map();
  const swept = new Map();
  const faces = new Map();
  F.forEach((_, i) => { if (!faces.has(group[i])) faces.set(group[i], []); faces.get(group[i]).push(i); });
  for (const [g, list] of faces) {
    const normals = list.map((i) => areaOf(...F[i].map((v) => P[v]))).filter((n) => len(n) > 1e-9).map(unit);
    const first = normals[0] || [0, 0, 1];
    const isFlat = normals.every((n) => dot(n, first) > 1 - 1e-6);
    flat.set(g, isFlat);
    if (isFlat) continue;
    // Every normal of a swept face is square to the way it is swept.
    const other = normals.reduce((best, n) => (Math.abs(dot(n, first)) < Math.abs(dot(best, first)) ? n : best), first);
    const way = unit(cross(first, other));
    if (len(way) && normals.every((n) => Math.abs(dot(n, way)) < 0.01)) swept.set(g, way);
  }
  return { P, F, group, flat, swept };
}

// Finds the point of the curved faces nearest to one, through a grid of their triangles.
function finder({ P, F, group, flat }) {
  const curved = [];
  let area = 0;
  F.forEach((t, i) => {
    if (flat.get(group[i])) return;
    const [a, b, c] = t.map((v) => P[v]);
    const n = areaOf(a, b, c);
    area += len(n) / 2;
    curved.push([a, b, c, unit(n)]);
  });
  const cell = Math.max(3 * Math.sqrt(area / Math.max(1, curved.length)), 1e-3);
  const grid = new Map();
  const name = (x, y, z) => (x + 8192) * 268435456 + (y + 8192) * 16384 + z + 8192;
  for (const one of curved) {
    const range = [0, 1, 2].map((k) => [Math.floor(Math.min(one[0][k], one[1][k], one[2][k]) / cell), Math.floor(Math.max(one[0][k], one[1][k], one[2][k]) / cell)]);
    for (let x = range[0][0]; x <= range[0][1]; x++) {
      for (let y = range[1][0]; y <= range[1][1]; y++) {
        for (let z = range[2][0]; z <= range[2][1]; z++) {
          const n = name(x, y, z);
          if (!grid.has(n)) grid.set(n, []);
          grid.get(n).push(one);
        }
      }
    }
  }
  // along: the way the surface faces there, so that the far side of a thin wall is passed over.
  const nearest = (p, along) => {
    const [x0, y0, z0] = p.map((value) => Math.floor(value / cell));
    let best = null;
    let least = Infinity;
    for (let ring = 0; ring < 40 && least > (ring - 1) * cell; ring++) {
      for (let x = -ring; x <= ring; x++) {
        for (let y = -ring; y <= ring; y++) {
          const step = Math.max(Math.abs(x), Math.abs(y)) === ring ? 1 : 2 * ring || 1;
          for (let z = -ring; z <= ring; z += step) {
            for (const one of grid.get(name(x0 + x, y0 + y, z0 + z)) || []) {
              if (dot(one[3], along) < 0) continue;
              const q = onTriangle(p, one[0], one[1], one[2]);
              const d = dist(p, q);
              if (d < least) {
                least = d;
                best = q;
              }
            }
          }
        }
      }
    }
    return best || p;
  };
  return { nearest, area };
}

// ---------- Strips ----------

// A flat outline (points in two coordinates, in order) as triangles of its own indices.
function clipped(points) {
  const left = points.map((_, i) => i);
  const turn = (a, b, c) => (points[b][0] - points[a][0]) * (points[c][1] - points[a][1]) - (points[b][1] - points[a][1]) * (points[c][0] - points[a][0]);
  const way = Math.sign(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) || 1;
  const out = [];
  while (left.length > 3) {
    let best = -1;
    let most = 0;
    for (let i = 0; i < left.length; i++) {
      const [a, b, c] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]];
      const area = way * turn(a, b, c);
      if (area <= 1e-12) continue;
      if (left.some((p) => p !== a && p !== b && p !== c && way * turn(a, b, p) >= 0 && way * turn(b, c, p) >= 0 && way * turn(c, a, p) >= 0)) continue;
      // The ear nearest to even: its area against its longest side.
      const side = Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => (points[p][0] - points[q][0]) ** 2 + (points[p][1] - points[q][1]) ** 2));
      if (area / side > most) {
        most = area / side;
        best = i;
      }
    }
    if (best < 0) return null;
    out.push([left[(best + left.length - 1) % left.length], left[best], left[(best + 1) % left.length]]);
    left.splice(best, 1);
  }
  if (way * turn(left[0], left[1], left[2]) <= 1e-12) return null;
  out.push(left);
  return out;
}

// The surface with its swept faces made flat strips about L wide. Each strip is a group of its own;
// its ends still have the points of the outline between its corners, which remesh() takes out.
function inStrips(surface, L) {
  const P = surface.P.slice();
  let F = surface.F.slice();
  let group = surface.group.slice();
  const flat = new Map(surface.flat);
  const strips = new Set();
  let nextGroup = Math.max(...flat.keys()) + 1;
  const sideOf = new Map(); // a point and the next round a triangle -> the triangle
  const way = (a, b) => a * SPAN + b;
  const link = (i) => F[i].forEach((a, k) => sideOf.set(way(a, F[i][(k + 1) % 3]), i));
  F.forEach((_, i) => link(i));

  for (const [g, axis] of surface.swept) {
    const mine = [];
    group.forEach((one, i) => { if (one === g && F[i]) mine.push(i); });
    // Round its outline, which must be one loop.
    const next = new Map();
    for (const i of mine) {
      F[i].forEach((a, k) => {
        const b = F[i][(k + 1) % 3];
        const across = sideOf.get(way(b, a));
        if (across === undefined || group[across] !== g) next.set(a, next.has(a) ? -1 : b);
      });
    }
    if (next.size < 4 || [...next.values()].includes(-1)) continue;
    const loop = [];
    for (let v = next.keys().next().value; loop.length < next.size; v = next.get(v)) {
      if (v === undefined || (loop.length && v === loop[0])) break;
      loop.push(v);
    }
    if (loop.length !== next.size) continue;
    // Two straight sides along the axis, and an end between them at each end.
    const straight = loop.map((a, i) => { const d = sub(P[loop[(i + 1) % loop.length]], P[a]); return len(cross(unit(d), axis)) < 1e-3; });
    const start = straight.findIndex((on, i) => on && !straight[(i + loop.length - 1) % loop.length]);
    if (start < 0) continue;
    const runs = [];
    for (let i = 0; i < loop.length; i++) {
      const [a, on] = [loop[(start + i) % loop.length], straight[(start + i) % loop.length]];
      if (!runs.length || runs[runs.length - 1].on !== on) runs.push({ on, pts: [a] });
      else runs[runs.length - 1].pts.push(a);
    }
    if (runs.length !== 4) continue;
    runs.forEach((run, i) => run.pts.push(runs[(i + 1) % 4].pts[0]));
    const [sideA, endA, sideB, endB] = runs.map((run) => run.pts);
    // The ends seen along the axis are one curve: how far round it each point is.
    const flatOf = (v) => sub(P[v], mul(axis, dot(P[v], axis)));
    const along = (pts) => pts.reduce((out, v, i) => { out.push(i ? out[i - 1] + dist(flatOf(v), flatOf(pts[i - 1])) : 0); return out; }, []);
    const [roundA, roundB] = [along(endA), along(endB)];
    const whole = roundA[roundA.length - 1];
    if (!(whole > 1e-6) || Math.abs(roundB[roundB.length - 1] - whole) > 0.03 * whole) continue;
    const turns = (pts) => pts.slice(2).reduce((sum, v, i) => {
      const [p, q] = [sub(flatOf(pts[i + 1]), flatOf(pts[i])), sub(flatOf(v), flatOf(pts[i + 1]))];
      return sum + Math.atan2(len(cross(p, q)), dot(p, q));
    }, 0);
    const turn = turns(endA);
    if (turn > STRIP_TURN) continue;
    // An end against strips already made would put their corners off these.
    const beside = (pts) => pts.slice(1).some((b, i) => strips.has(group[sideOf.get(way(b, pts[i]))]));
    if (beside(endA) || beside(endB)) continue;

    // No more than the mesh has sides there: two strips on one of them would be in one plane.
    const count = Math.min(Math.max(1, Math.ceil(turn / 1.75), Math.round(whole / L)), endA.length - 1);
    // The corner of two strips on an end: a point there already, or a new one on the outline,
    // which the triangle across it is split at.
    const cut = (pts, round, s, spot) => {
      let i = 1;
      while (i < round.length - 1 && round[i] < s) i++;
      for (const k of [i - 1, i]) if (Math.abs(round[k] - s) < SAME && (!spot || dist(flatOf(pts[k]), spot) < SAME)) return pts[k];
      const [a, b] = [pts[i - 1], pts[i]];
      const t = (s - round[i - 1]) / (round[i] - round[i - 1]);
      let p = add(P[a], mul(sub(P[b], P[a]), t));
      if (spot) p = add(spot, mul(axis, dot(p, axis)));
      const v = P.push(p) - 1;
      const f = sideOf.get(way(b, a));
      if (f !== undefined && F[f]) {
        const c = F[f].find((one) => one !== a && one !== b);
        F[f] = [b, v, c];
        F.push([v, a, c]);
        group.push(group[f]);
        link(f);
        link(F.length - 1);
      }
      pts.splice(i, 0, v);
      round.splice(i, 0, s);
      return v;
    };
    const before = { F: F.slice(), group: group.slice() }; // for where no strips come of it
    const cornersA = [endA[0]];
    const cornersB = [endB[endB.length - 1]];
    for (let i = 1; i < count; i++) {
      const s = (whole * i) / count;
      const v = cut(endA, roundA, s, null);
      cornersA.push(v);
      cornersB.push(cut(endB, roundB, (roundB[roundB.length - 1] * (count - i)) / count, flatOf(v)));
    }
    cornersA.push(endA[endA.length - 1]);
    cornersB.push(endB[0]);
    const between = (pts, from, to) => pts.slice(pts.indexOf(from), pts.lastIndexOf(to) + 1);
    const made = [];
    for (let i = 0; i < count && made; i++) {
      const [low, high] = [between(endA, cornersA[i], cornersA[i + 1]), between(endB, cornersB[i + 1], cornersB[i])];
      const outline = [...low, ...(i === count - 1 ? sideB.slice(1, -1) : []), ...high, ...(i === 0 ? sideA.slice(1, -1) : [])];
      // Laid flat: how far round, and how far along the axis.
      const far = new Map([...low.map((v) => [v, roundA[endA.indexOf(v)]]), ...high.map((v) => [v, (whole * (roundB[roundB.length - 1] - roundB[endB.indexOf(v)])) / roundB[roundB.length - 1]]),
        ...sideB.map((v) => [v, whole]), ...sideA.map((v) => [v, 0])]);
      const triangles = clipped(outline.map((v) => [far.get(v), dot(P[v], axis)]));
      if (!triangles) { made.length = 0; break; }
      made.push(triangles.map((t) => t.map((k) => outline[k])));
    }
    if (!made.length) {
      // The triangles across its ends go back to one piece, as its own still are.
      ({ F, group } = before);
      sideOf.clear();
      F.forEach((t, i) => { if (t) link(i); });
      continue;
    }
    for (const i of mine) F[i] = null;
    for (const triangles of made) {
      const id = nextGroup++;
      flat.set(id, true);
      strips.add(id);
      for (const t of triangles) {
        F.push(t);
        group.push(id);
        link(F.length - 1);
      }
    }
  }
  const kept = F.map((t, i) => i).filter((i) => F[i]);
  group = kept.map((i) => group[i]);
  F = kept.map((i) => F[i]);
  return { P, F, group, flat, strips };
}

// The edges that stay: round every flat face, and where curved faces meet at an angle. Each is on
// the curve between its two faces; corner holds the points where a curve ends or turns sharply, and a cone's.
function creases({ P, F, group, flat }) {
  const sides = new Map();
  F.forEach((t, i) => t.forEach((a, k) => {
    const e = edge(a, t[(k + 1) % 3]);
    if (sides.has(e)) sides.get(e).push(i);
    else sides.set(e, [i]);
  }));
  const N = F.map(([a, b, c]) => unit(areaOf(P[a], P[b], P[c])));
  const curveOf = new Map(); // edge -> its curve
  const ends = new Map(); // point -> its edges that stay
  for (const [e, [i, j]] of sides) {
    if (j === undefined || group[i] === group[j]) continue;
    const [a, b] = [flat.get(group[i]), flat.get(group[j])];
    const turn = dot(N[i], N[j]);
    if (a && b ? turn > 1 - 1e-6 : !a && !b && turn >= CREASE) continue;
    curveOf.set(e, edge(group[i] + 1, group[j] + 1));
    for (const v of endsOf(e)) {
      if (ends.has(v)) ends.get(v).push(e);
      else ends.set(v, [e]);
    }
  }
  const corner = new Set();
  for (const [v, list] of ends) {
    if (list.length !== 2 || curveOf.get(list[0]) !== curveOf.get(list[1])) {
      corner.add(v);
      continue;
    }
    const [a, b] = list.map((e) => { const [p, q] = endsOf(e); return unit(sub(P[p === v ? q : p], P[v])); });
    if (dot(a, b) > -BEND) corner.add(v);
  }
  const curves = new Map(); // curve -> its edges, as pairs of points
  const left = new Map(); // curve -> how many edges it has now
  for (const [e, id] of curveOf) {
    if (!curves.has(id)) curves.set(id, []);
    curves.get(id).push(endsOf(e).map((v) => P[v]));
    left.set(id, (left.get(id) || 0) + 1);
  }
  const round = new Set(curves.keys()); // those with no corner: circles and the like
  for (const v of corner) for (const e of ends.get(v)) round.delete(curveOf.get(e));
  // A point inside one curved face that its triangles lean away from all the way round, as a cone's
  // does; those on a ridge lean to its two sides alone.
  const lean = new Map(); // point -> the normals round it
  F.forEach((t, i) => { if (!flat.get(group[i])) for (const v of t) if (!ends.has(v)) lean.set(v, [...(lean.get(v) || []), N[i]]); });
  for (const [v, list] of lean) {
    const n = unit(list.reduce(add, [0, 0, 0]));
    if (!list.every((one) => dot(one, n) < LEAN)) continue;
    const leans = list.map((one) => sub(one, mul(n, dot(one, n))));
    const most = leans.reduce((a, b) => (len(b) > len(a) ? b : a));
    const along = unit(most);
    const [one, other] = [along, cross(n, along)].map((way) => leans.reduce((sum, lean) => sum + dot(lean, way) ** 2, 0));
    if (other > 0.2 * one) corner.add(v);
  }
  return { curveOf, corner, curves, left, round };
}

// ---------- Remeshing ----------

// The surface with triangles about L across. tidy: points that only divide a flat area are taken out.
function remesh(from, nearest, L, { rounds, tidy }) {
  const P = from.P.slice();
  const F = from.F.map((t) => t.slice());
  const group = from.group.slice();
  const { flat } = from;
  const strips = from.strips || new Set();
  const { curveOf, corner, curves, left, round } = creases(from);
  const live = F.map(() => true);
  const around = P.map(() => new Set()); // the triangles at each point
  F.forEach((t, i) => t.forEach((v) => around[v].add(i)));
  const onCurve = P.map(() => 0);
  for (const [e, id] of curveOf) for (const v of endsOf(e)) onCurve[v] = id;

  const isFlat = (f) => flat.get(group[f]);
  const inFlat = (v) => { for (const f of around[v]) if (!isFlat(f)) return false; return true; };
  const normal = (f) => areaOf(P[F[f][0]], P[F[f][1]], P[F[f][2]]);
  const normalWith = (f, v, p) => areaOf(...F[f].map((w) => (w === v ? p : P[w])));
  const facesOn = (a, b) => { const out = []; for (const f of around[a]) if (around[b].has(f)) out.push(f); return out; };
  const beside = (v) => { const out = new Set(); for (const f of around[v]) for (const w of F[f]) if (w !== v) out.add(w); return out; };
  const edges = () => { const out = new Set(); F.forEach((t, i) => { if (live[i]) for (let k = 0; k < 3; k++) out.add(edge(t[k], t[(k + 1) % 3])); }); return [...out].map(endsOf); };
  const facing = (v) => { let n = [0, 0, 0]; for (const f of around[v]) n = add(n, normal(f)); return unit(n); };
  const toCurve = (p, id) => {
    let best = p;
    let least = Infinity;
    for (const [a, b] of curves.get(id)) {
      const q = onSegment(p, a, b);
      const d = dist(p, q);
      if (d < least) { least = d; best = q; }
    }
    return best;
  };
  const kind = (v) => (corner.has(v) ? 2 : onCurve[v] ? 1 : 0); // stays put, slides on a curve, or is free

  // v goes into u, unless that would fold the surface, pinch it or lose a corner or an outline.
  // longest: no edge may come out longer; without it, u stays where it is too.
  function collapse(u, v, longest = 0) {
    const [ku, kv] = [kind(u), kind(v)];
    if (ku < kv || kv === 2) return false;
    const id = curveOf.get(edge(u, v));
    if (kv === 1 && (!id || (round.has(id) && left.get(id) <= ROUND_LEAST))) return false;
    const shared = facesOn(u, v);
    if (shared.length !== 2) return false;
    const [nu, nv] = [beside(u), beside(v)];
    let both = 0;
    for (const w of nu) if (nv.has(w)) both++;
    if (both !== 2) return false;
    let p = P[u];
    if (longest && ku === 0) {
      p = mul(add(P[u], P[v]), 0.5);
      if (!inFlat(u) || !inFlat(v)) p = nearest(p, facing(u));
    } else if (longest && ku === 1 && kv === 1) p = toCurve(mul(add(P[u], P[v]), 0.5), id);
    // On curved faces alone: a strip is as long as it is.
    if (longest) for (const end of [u, v]) for (const f of around[end]) if (!isFlat(f)) for (const w of F[f]) if (w !== u && w !== v && dist(P[w], p) > longest) return false;
    for (const end of [u, v]) {
      for (const f of around[end]) {
        if (shared.includes(f)) continue;
        const [was, now] = [normal(f), normalWith(f, end, p)];
        if (!(len(now) > 1e-7) || dot(was, now) < 0.3 * len(was) * len(now)) return false;
      }
    }
    for (const w of nv) {
      const on = w !== u && curveOf.get(edge(v, w));
      if (!on) continue;
      curveOf.delete(edge(v, w));
      curveOf.set(edge(u, w), on);
    }
    if (id) left.set(id, left.get(id) - 1);
    curveOf.delete(edge(u, v));
    for (const f of shared) {
      live[f] = false;
      for (const w of F[f]) around[w].delete(f);
    }
    for (const f of around[v]) {
      F[f] = F[f].map((w) => (w === v ? u : w));
      around[u].add(f);
    }
    around[v].clear();
    P[u] = p;
    return true;
  }

  function split(a, b) {
    const on = facesOn(a, b);
    if (on.length !== 2 || on.every(isFlat) || on.some((f) => strips.has(group[f]))) return;
    const id = curveOf.get(edge(a, b)) || 0;
    const mid = mul(add(P[a], P[b]), 0.5);
    const v = P.push(id ? toCurve(mid, id) : nearest(mid, unit(add(normal(on[0]), normal(on[1]))))) - 1;
    around.push(new Set());
    onCurve.push(id);
    if (id) {
      curveOf.delete(edge(a, b));
      curveOf.set(edge(a, v), id);
      curveOf.set(edge(b, v), id);
      left.set(id, left.get(id) + 1);
    }
    for (const f of on) {
      const t = F[f];
      const g = F.push(t.map((w) => (w === b ? v : w))) - 1;
      live.push(true);
      group.push(group[f]);
      around[a].delete(f);
      F[f] = t.map((w) => (w === a ? v : w));
      for (const w of F[g]) around[w].add(g);
      around[v].add(f);
    }
  }

  // The edge between two triangles turned to join their other corners, where that is the evener way.
  function flip(a, b) {
    if (curveOf.has(edge(a, b))) return;
    const on = facesOn(a, b);
    if (on.length !== 2) return;
    const [c, d] = on.map((f) => F[f].find((w) => w !== a && w !== b));
    if (c === d || facesOn(c, d).length) return;
    const angle = (x) => { const [p, q] = [sub(P[a], P[x]), sub(P[b], P[x])]; return Math.atan2(len(cross(p, q)), dot(p, q)); };
    if (angle(c) + angle(d) <= Math.PI + 1e-3) return;
    const [f, g] = on;
    const [x, y] = F[f][(F[f].indexOf(a) + 1) % 3] === b ? [a, b] : [b, a];
    const [one, two] = [[c, x, d], [c, d, y]];
    const was = unit(add(normal(f), normal(g)));
    for (const t of [one, two]) {
      const n = areaOf(P[t[0]], P[t[1]], P[t[2]]);
      if (!(len(n) > 1e-7) || dot(n, was) <= 0.3 * len(n)) return;
    }
    for (const i of on) for (const w of F[i]) around[w].delete(i);
    F[f] = one;
    F[g] = two;
    for (const i of on) for (const w of F[i]) around[w].add(i);
  }

  const moveTo = (v, p) => {
    for (const f of around[v]) {
      const [was, now] = [normal(f), normalWith(f, v, p)];
      if (!(len(now) > 1e-7) || dot(was, now) < 0.5 * len(was) * len(now)) return;
    }
    P[v] = p;
  };
  function relax() {
    for (let v = 0; v < P.length; v++) {
      if (!around[v].size || corner.has(v)) continue;
      const list = [...beside(v)];
      if (onCurve[v]) {
        const on = list.filter((w) => curveOf.has(edge(v, w)));
        if (on.length === 2) moveTo(v, toCurve(mul(add(P[on[0]], P[on[1]]), 0.5), onCurve[v]));
        continue;
      }
      const middle = mul(list.reduce((sum, w) => add(sum, P[w]), [0, 0, 0]), 1 / list.length);
      const n = facing(v);
      const by = sub(middle, P[v]);
      const p = add(P[v], mul(sub(by, mul(n, dot(by, n))), 0.8));
      moveTo(v, inFlat(v) ? p : nearest(p, n));
    }
  }

  const pass = (size, full) => {
    const length = ([a, b]) => dist(P[a], P[b]);
    if (full) for (const one of edges()) if (length(one) > (4 / 3) * size) split(...one);
    const short = [];
    for (const one of edges()) {
      const l = length(one);
      if (l < 0.8 * size || inFlat(one[0]) || inFlat(one[1])) short.push([l, one]);
    }
    for (const [, [a, b]] of short.sort((p, q) => p[0] - q[0])) {
      if (!around[a].size || !around[b].size || !facesOn(a, b).length) continue;
      if (dist(P[a], P[b]) >= 0.8 * size && !inFlat(a) && !inFlat(b)) continue;
      if (!collapse(a, b, 1.4 * size)) collapse(b, a, 1.4 * size);
    }
    for (let k = 0; k < (full ? 3 : 1); k++) for (const one of edges()) flip(...one);
    if (full) relax();
  };
  // Down from the fine mesh a step at a time, so that each collapse moves the surface little.
  let total = 0;
  for (let i = 0; i < F.length; i++) total += len(normal(i)) / 2;
  for (let size = 2 * Math.sqrt(total / F.length); size < L; size *= 1.6) pass(size, false);
  for (let i = 0; i < rounds; i++) pass(L, true);

  // Points left on the ends of strips, between their corners, and those that only divide a flat
  // area: without them the faces round them stay in their planes.
  const spare = (u, v) => {
    if (corner.has(v) || (onCurve[v] && !curveOf.has(edge(u, v)))) return false;
    const shared = facesOn(u, v);
    const others = [];
    for (const f of around[v]) {
      if (shared.includes(f)) continue;
      const [was, now] = [unit(normal(f)), normalWith(f, v, P[u])];
      if (!(len(now) > 1e-6) || dot(unit(now), was) < 1 - 1e-6) return false;
      others.push(was);
    }
    if (shared.some((f) => { const n = unit(normal(f)); return !others.some((one) => dot(one, n) > 1 - 1e-6); })) return false;
    return collapse(u, v);
  };
  // A point that only two triangles share, back to back on the same three points: both go, and the
  // side they stood on is left to the triangles beyond them.
  const doubled = (v) => {
    if (corner.has(v) || around[v].size !== 2) return false;
    const [f, g] = around[v];
    const [a, b] = F[f].filter((w) => w !== v);
    if (!F[g].includes(a) || !F[g].includes(b)) return false;
    const id = curveOf.get(edge(a, v)) || curveOf.get(edge(b, v));
    for (const w of [a, b]) curveOf.delete(edge(w, v));
    if (id) curveOf.set(edge(a, b), id);
    for (const i of [f, g]) {
      live[i] = false;
      for (const w of F[i]) around[w].delete(i);
    }
    return true;
  };
  for (let again = tidy; again;) {
    again = false;
    for (let v = 0; v < P.length; v++) {
      if (!around[v].size) continue;
      if (doubled(v)) { again = true; continue; }
      for (const u of beside(v)) if (spare(u, v)) { again = true; break; }
    }
  }

  const to = new Map();
  const out = { P: [], F: [], group: [] };
  F.forEach((t, i) => {
    if (!live[i]) return;
    out.F.push(t.map((v) => {
      if (!to.has(v)) {
        to.set(v, to.size);
        out.P.push(P[v]);
      }
      return to.get(v);
    }));
    out.group.push(group[i]);
  });
  return out;
}

// How many faces a mesh makes: triangles side by side in one plane are one.
export function flatFaces({ P, F }) {
  const N = F.map(([a, b, c]) => unit(areaOf(P[a], P[b], P[c])));
  const up = F.map((_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const seen = new Map();
  F.forEach((t, i) => t.forEach((a, k) => {
    const e = edge(a, t[(k + 1) % 3]);
    if (!seen.has(e)) seen.set(e, i);
    else if (dot(N[i], N[seen.get(e)]) > 1 - 1e-6) up[root(i)] = root(seen.get(e));
  }));
  return up.filter((one, i) => one === i).length;
}

// Whether the surface passes through itself, as the two sides of a wall do where the facets of the
// one cut in further than the wall is thick: a side of one triangle goes through another.
export function crossesItself({ P, F }) {
  const boxes = F.map((t) => [0, 1, 2].map((k) => [Math.min(...t.map((v) => P[v][k])), Math.max(...t.map((v) => P[v][k]))]));
  const order = F.map((_, i) => i).sort((i, j) => boxes[i][0][0] - boxes[j][0][0]);
  const through = (p, q, [a, b, c]) => {
    const n = areaOf(a, b, c);
    const [dp, dq] = [dot(n, sub(p, a)), dot(n, sub(q, a))];
    const slack = 1e-7 * len(n);
    if (!((dp > slack && dq < -slack) || (dp < -slack && dq > slack))) return false;
    const x = add(p, mul(sub(q, p), dp / (dp - dq)));
    return [[a, b], [b, c], [c, a]].every(([s, t]) => dot(cross(sub(t, s), sub(x, s)), n) > 0);
  };
  const pierces = (s, t) => {
    const corners = F[t].map((v) => P[v]);
    return F[s].some((v, k) => {
      const w = F[s][(k + 1) % 3];
      return !F[t].includes(v) && !F[t].includes(w) && through(P[v], P[w], corners);
    });
  };
  for (let i = 0; i < order.length; i++) {
    const s = order[i];
    for (let j = i + 1; j < order.length && boxes[order[j]][0][0] <= boxes[s][0][1]; j++) {
      const t = order[j];
      if ([1, 2].some((k) => boxes[s][k][0] > boxes[t][k][1] || boxes[t][k][0] > boxes[s][k][1])) continue;
      if (pierces(s, t) || pierces(t, s)) return true;
    }
  }
  return false;
}

// ---------- The low-poly mesh ----------

// A closed mesh ({ positions, indices, faceOf }: faceOf names the solid's face that each triangle is
// on) made again with about `detail` faces, or as few as its shape takes: { positions, indices,
// faces }. Throws NO_CURVES where all of it is flat already, LOW_POLY_FINE where it takes too many,
// and LOW_POLY_THIN where facets that large would cut through a wall.
export function lowPoly(mesh, detail) {
  let surface = surfaceOf(mesh);
  if ([...surface.flat.values()].every(Boolean)) throw new Error('NO_CURVES');
  const { nearest, area } = finder(surface);
  const sizeFor = (count) => Math.sqrt(((4 / Math.sqrt(3)) * area) / count);
  // A dense mesh is thinned once, not again at each size tried.
  if (surface.F.length > SOURCE_MOST) {
    const { flat, swept } = surface;
    surface = { ...remesh(surface, nearest, sizeFor(Math.max(3000, detail * 8)), { rounds: 0, tidy: false }), flat, swept };
  }
  // The size of triangle is looked for: there are about as many as their size goes into the area.
  let size = sizeFor(detail);
  let [low, high] = [0, Infinity]; // sizes that made too many faces, and too few
  let best = null;
  for (let i = 0; i < 7; i++) {
    const made = remesh(inStrips(surface, size), nearest, size, { rounds: 6, tidy: true });
    const faces = flatFaces(made);
    if (!best || Math.abs(faces - detail) < Math.abs(best.faces - detail)) best = { ...made, faces };
    if (Math.abs(faces - detail) <= 0.06 * detail) break;
    if (faces > detail) low = size;
    else high = size;
    const guess = size * Math.max(0.5, Math.min(2, Math.sqrt(faces / detail)));
    size = guess > low && guess < high ? guess : high < Infinity ? Math.sqrt(Math.max(low, high / 4) * high) : low * 1.5;
    if (size > 4 * sizeFor(detail)) break; // as few as it goes
  }
  if (best.faces > FACES_MOST) throw new Error('LOW_POLY_FINE');
  if (crossesItself(best)) throw new Error('LOW_POLY_THIN');
  return { positions: best.P.flat(), indices: best.F.flat(), faces: best.faces };
}

// ---------- Walls inside facets ----------

const SHALLOW = Math.cos((45 * Math.PI) / 180); // faces beside the open one at less than this slope to it are nearly level with it
const LIP = 0.2; // of the wall: the least left of the open face along an edge with one of those

// The shortest move d of a corner with dot(n, d) = h for every plane { n, h } of on, and no more
// than h for every one of under: past a wall's thickness behind each facet. null where none is.
function moveBehind(on, under) {
  const meeting = (planes) => {
    const ways = [];
    let d = [0, 0, 0];
    for (const { n, h } of planes) {
      const left = ways.reduce((u, way) => sub(u, mul(way, dot(u, way))), n);
      if (len(left) < 1e-4) continue; // the planes before it settle this one, or it cannot be met
      const way = unit(left);
      d = add(d, mul(way, (h - dot(n, d)) / dot(n, way)));
      ways.push(way);
    }
    return planes.every(({ n, h }) => Math.abs(dot(n, d) - h) < 1e-4) ? d : null;
  };
  let best = null;
  const look = (planes, from) => {
    const d = meeting(planes);
    if (d && (!best || len(d) < len(best)) && under.every(({ n, h }) => dot(n, d) <= h + 1e-5)) best = d;
    if (planes.length === on.length + 3) return;
    for (let i = from; i < under.length; i++) look([...planes, under[i]], i + 1);
  };
  look(on, 0);
  return best;
}

// A closed mesh of flat faces (as lowPoly's) as walls inside its surface, open at one face: the
// mesh of the walls, or null where walls that thick do not fit. Facets moved in by a wall do not
// meet again at corners that more than three share, so the corners are moved instead, each to a
// wall or more behind every face round it, and the same triangles drawn between them.
export function facetWalls(mesh, open, wall) {
  const surface = surfaceOf(mesh);
  if (![...surface.flat.values()].every(Boolean)) return null;
  return wallsIn(surface, open, wall, false) || wallsIn(surface, open, wall, true);
}

// lipped: the open face keeps a lip along every edge another face rises from, as it does along one
// with a face nearly level with it. The opening otherwise reaches in behind such an edge, which can
// take it through a wall.
function wallsIn({ P, F, group }, open, wall, lipped) {
  const faces = new Map(); // n: the way out; count: its triangles
  F.forEach((t, i) => {
    const face = faces.get(group[i]) || { n: [0, 0, 0], count: 0 };
    faces.set(group[i], { n: add(face.n, areaOf(...t.map((v) => P[v]))), count: face.count + 1 });
  });
  for (const face of faces.values()) face.n = unit(face.n);
  const out = faces.get(open)?.n;
  if (!out || faces.size < 2) return null;
  const round = P.map(() => new Set());
  F.forEach((t, i) => t.forEach((v) => round[v].add(group[i])));

  // How far in from each edge of the open face the opening starts, by the corners at its ends: where
  // the inner face of the one beside it comes up to the open face (behind the edge, if it rises from
  // there), or, where that one is nearly level with it, as far as the inner corners move.
  const borders = P.map(() => []); // { n: the way out across the edge, h: how far the opening moves that way }
  const beyond = new Map();
  F.forEach((t, i) => { if (group[i] !== open) t.forEach((v, k) => beyond.set(v * P.length + t[(k + 1) % 3], group[i])); });
  F.forEach((t, i) => {
    if (group[i] !== open) return;
    t.forEach((a, k) => {
      const b = t[(k + 1) % 3];
      const other = beyond.get(b * P.length + a);
      if (other === undefined) return;
      const n = unit(cross(sub(P[b], P[a]), out));
      const to = faces.get(other).n;
      const [level, side] = [dot(to, out), dot(to, n)];
      const straight = level < SHALLOW && !(lipped && side < 0);
      const h = straight ? -wall / side : -wall * Math.max(LIP, Math.abs(side) / (1 + level));
      borders[a].push({ n, h, straight });
      borders[b].push({ n, h, straight });
    });
  });

  // Where each corner goes: inner, and for one of the open face, rim, where the opening has it.
  const inner = [];
  const rim = new Map();
  for (let v = 0; v < P.length; v++) {
    const behind = (g) => ({ n: faces.get(g).n, h: -wall, whole: faces.get(g).count > 1 });
    const beside = [...round[v]].filter((g) => g !== open).map(behind);
    const moved = (on, beside) => {
      const free = moveBehind(on, beside);
      // A face of several triangles stays flat where its corners can all keep to one plane.
      const level = moveBehind([...on, ...beside.filter(({ whole }) => whole)], beside.filter(({ whole }) => !whole));
      return level && len(level) <= 3 * len(free || level) ? level : free;
    };
    let d = null;
    if (!round[v].has(open)) d = moved([], beside);
    else {
      // The inner faces run on until they reach the open face. One nearly level with it would take
      // far to, so there they stop a wall or more below, and the opening is cut down to them.
      if (borders[v].every(({ straight }) => straight) && beside.every(({ n }) => dot(n, out) < SHALLOW)) d = moved([{ n: out, h: 0 }], beside);
      if (d) rim.set(v, add(P[v], d));
      else if ((d = moved([], [...beside, behind(open)]))) {
        const level = { n: out, h: 0 };
        const on = moveBehind([level, ...borders[v]], []) || moveBehind([level], borders[v]);
        if (!on) return null;
        rim.set(v, add(P[v], on));
      }
    }
    if (!d) return null;
    inner.push(add(P[v], d));
  }

  // Walls too thick for a facet turn its inner one over. The inner corners of those that do, as round
  // the point of a cone, become one, a wall behind every facet round any of them; away from the
  // open face, whose own corners stay apart.
  const one = P.map((_, v) => v); // a corner -> the one whose inner corner it has
  const whole = (t) => one[t[0]] !== one[t[1]] && one[t[1]] !== one[t[2]] && one[t[2]] !== one[t[0]];
  const turned = (t, i) => whole(t) && dot(areaOf(...t.map((v) => inner[v])), faces.get(group[i]).n) <= 0;
  for (let i = 0; F.some(turned); i++) {
    if (i === 12) return null;
    const joined = new Set();
    for (const t of F.filter(turned)) {
      const [to, ...others] = new Set(t.map((v) => one[v]));
      one.forEach((w, v) => { if (others.includes(w)) one[v] = to; });
      joined.add(to);
    }
    for (const to of new Set([...joined].map((v) => one[v]))) {
      const own = one.flatMap((w, v) => (w === to ? [v] : []));
      const behind = new Map(); // a face round them -> the plane a wall behind it
      const at = mul(own.reduce((sum, v) => add(sum, inner[v]), [0, 0, 0]), 1 / own.length);
      for (const v of own) for (const g of round[v]) behind.set(g, { n: faces.get(g).n, h: dot(faces.get(g).n, sub(P[v], at)) - wall });
      if (behind.has(open) || behind.size > MOST_JOINED) return null;
      const d = moveBehind([], [...behind.values()]);
      if (!d) return null;
      for (const v of own) inner[v] = add(at, d);
    }
  }
  if (F.some((t, i) => group[i] === open && dot(areaOf(...t.map((v) => rim.get(v))), out) <= 0)) return null;

  const points = [...P, ...inner];
  const rimAt = new Map();
  for (const [v, p] of rim) rimAt.set(v, dist(p, inner[v]) < SAME ? P.length + v : points.push(p) - 1);
  const walls = [];
  const behindIt = []; // the inner facets
  const outline = new Set();
  F.forEach(([a, b, c], i) => {
    if (group[i] !== open) {
      walls.push([a, b, c]);
      if (whole([a, b, c])) behindIt.push([a, c, b].map((v) => one[v] + P.length));
      return undefined;
    }
    for (const [s, t] of [[a, b], [b, c], [c, a]]) if (!outline.delete(edge(s, t) * 2 + (s < t))) outline.add(edge(s, t) * 2 + (s > t));
    return undefined;
  });
  // Two left back to back, where the facets between them have gone, go too.
  const sided = new Map();
  for (const t of behindIt) {
    const name = [...t].sort((x, y) => x - y).join();
    if (sided.has(name)) sided.delete(name);
    else sided.set(name, t);
  }
  walls.push(...sided.values());
  for (const side of outline) {
    const [low, high] = endsOf(Math.floor(side / 2));
    const [a, b] = side % 2 ? [high, low] : [low, high];
    const [ra, rb, ia, ib] = [rimAt.get(a), rimAt.get(b), a + P.length, b + P.length];
    walls.push([a, b, rb], [a, rb, ra]);
    if (rb !== ib) walls.push([ra, rb, ib]);
    if (ra !== ia) walls.push([ra, ib, ia]);
  }

  // No part of the hollow is nearer the outside than the wall, nor runs through itself.
  const apart = (from, to) => {
    const sides = F.flatMap((t, i) => {
      if (group[i] === open || (to === inner && !whole(t))) return [];
      const corners = t.map((v) => to[v]);
      return [{ corners, box: [0, 1, 2].map((k) => [Math.min(...corners.map((p) => p[k])) - wall, Math.max(...corners.map((p) => p[k])) + wall]) }];
    });
    return from.every((p) => sides.every(({ corners, box }) => box.some(([low, high], k) => p[k] < low || p[k] > high) || dist(p, onTriangle(p, ...corners)) > wall * 0.98));
  };
  if (!apart(inner, P) || !apart(P, inner)) return null;
  const at = new Map();
  const used = [];
  const indices = walls.map((t) => t.map((v) => {
    if (!at.has(v)) at.set(v, used.push(points[v]) - 1);
    return at.get(v);
  }));
  return crossesItself({ P: used, F: indices }) ? null : { positions: used.flat(), indices: indices.flat() };
}
