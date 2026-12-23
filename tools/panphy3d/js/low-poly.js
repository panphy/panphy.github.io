/* PanPhy3D: the low-poly version of a solid, from a closed mesh of it.

   Curved faces are meshed again with triangles of about one size (Botsch and Kobbelt's remeshing:
   long edges are split, short ones collapsed, edges flipped towards even triangles, and points
   slid along the surface), with every corner on the surface. What is flat stays whole, and the
   creases and the outlines of flat faces stay where they are. The round of an edge, and any other
   face that is a line swept straight along, becomes flat strips from end to end instead. It takes a
   whole solid, or the faces asked for alone, whose outline (the rim) is then kept for the kernel to
   join to the faces round it. facetWalls hollows a solid of facets (Shell).

   No DOM and no kernel: it runs in the kernel's worker, and alone in Node for its tests. */

export const DETAIL = { least: 20, most: 400, start: 150 }; // about how many faces
const FACES_MOST = 1000; // a shape that cannot be made with fewer is refused
const SOURCE_MOST = 5000; // triangles of a source mesh that is not thinned first
const CREASE = Math.cos((25 * Math.PI) / 180); // curved faces that meet at more than this keep the edge between them
const BEND = Math.cos((35 * Math.PI) / 180); // an outline that turns more than this has a corner there
const LEAN = Math.cos((16 * Math.PI) / 180); // a point whose triangles all lean away more than this is a cone's: the fine mesh leans 9° at most on any other curve
const STRIP_TURN = (200 * Math.PI) / 180; // a swept face that turns further (a post) has triangles
export const SAME = 1e-5; // millimeters: corners nearer than this are one
const SAME_CELL = 1e-3; // a hundred times that: the cells they are looked for in
const MOST_JOINED = 60; // facets round the inner corners that become one, in thick walls: each three of them are tried
const START_TURN = 0.4; // radians about that one facet turns on a face picked by itself, to start with
const EACH_MOST = 600; // facets a face picked by itself is thinned to at least, from a dense mesh
export const INTO = 0.25; // how squarely a side must cross into an opening to follow its edge instead (openedUp)
const STEEPER = 1.15; // how much more steeply than the bow of an edge facets leave it (openedUp)
const ROUND_LEAST = 8; // sides a round outline keeps, so that a small hole stays open
const KEPT_LEAST = 12; // and one round a curved face that stays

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
export function onTriangle(p, a, b, c) {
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
    // With a ball round it, by which most are passed over without being measured.
    const middle = mul(add(add(a, b), c), 1 / 3);
    curved.push([a, b, c, unit(n), middle, Math.max(dist(a, middle), dist(b, middle), dist(c, middle))]);
  });
  const cell = Math.max(1.6 * Math.sqrt(area / Math.max(1, curved.length)), 1e-3);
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
    const [x0, y0, z0] = [Math.floor(p[0] / cell), Math.floor(p[1] / cell), Math.floor(p[2] / cell)];
    // How far the rest of space is once the cells round it have been looked through.
    const inside = Math.min(p[0] - x0 * cell, p[1] - y0 * cell, p[2] - z0 * cell, (x0 + 1) * cell - p[0], (y0 + 1) * cell - p[1], (z0 + 1) * cell - p[2]);
    let best = null;
    let least = Infinity;
    for (let ring = 0; ring < 70 && least > (ring - 1) * cell + inside; ring++) {
      for (let x = -ring; x <= ring; x++) {
        for (let y = -ring; y <= ring; y++) {
          const step = Math.max(Math.abs(x), Math.abs(y)) === ring ? 1 : 2 * ring || 1;
          for (let z = -ring; z <= ring; z += step) {
            const there = grid.get(name(x0 + x, y0 + y, z0 + z));
            if (there) for (const one of there) {
              const [n, m] = [one[3], one[4]];
              if (n[0] * along[0] + n[1] * along[1] + n[2] * along[2] < 0) continue;
              const [dx, dy, dz] = [p[0] - m[0], p[1] - m[1], p[2] - m[2]];
              const far = least + one[5];
              if (dx * dx + dy * dy + dz * dz >= far * far) continue;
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

// The surface with its swept faces made flat strips about L wide (L: as remesh() takes it), or as
// many as wanted (a Map of a face to a number) says. Each strip is a group of its own;
// its ends still have the points of the outline between its corners, which remesh() takes out.
function inStrips(surface, L, wanted = null) {
  const P = surface.P.slice();
  let F = surface.F.slice();
  let group = surface.group.slice();
  const flat = new Map(surface.flat);
  const strips = new Map(); // a strip's group -> the group of the face it is a strip of
  const beyond = surface.beyond && new Map(surface.beyond);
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
    const want = wanted?.get(g);
    // An end whose corners are settled has its strips between those. atA and atB: the corners inside
    // each end, from the same side on.
    const set = (pts) => (pts.slice(1).some((b, i) => surface.settled?.has(beyond?.get(edge(b, pts[i])))) ? pts.slice(1, -1).filter((v) => surface.pins.has(v) || surface.posts?.has(v)) : null);
    const [atA, atB] = [set(endA), set(endB)?.reverse() || null];
    let at = atA || atB;
    if (atA && atB && (atA.length !== atB.length || atA.some((v, i) => dist(flatOf(v), flatOf(atB[i])) > 1e-3))) continue;
    // More strips than it has corners, or fewer: some of them are parted, or some of the corners left out.
    let parts = null; // how many strips there are between each two of the corners
    if (at && want && want !== at.length + 1) {
      if (!surface.loose) continue;
      if (want <= at.length) {
        const kept = Array.from({ length: want - 1 }, (_, i) => Math.round(((i + 1) * (at.length + 1)) / want) - 1);
        for (const list of [atA, atB]) if (list) list.splice(0, list.length, ...kept.map((i) => list[i]));
      } else parts = Array.from({ length: at.length + 1 }, (_, i) => Math.floor(((i + 1) * want) / (at.length + 1)) - Math.floor((i * want) / (at.length + 1)));
      at = atA || atB;
    }
    if (!at && want > endA.length - 1) throw Object.assign(new Error('FINER'), { face: g, by: want / (endA.length - 1) });
    // Two strips that come out just about in one plane, as two on one side of the mesh do, would be one.
    if (!at && want > 1) {
      const spots = Array.from({ length: want + 1 }, (_, n) => {
        const s = (whole * n) / want;
        let i = 1;
        while (i < roundA.length - 1 && roundA[i] < s) i++;
        const [p, q] = [flatOf(endA[i - 1]), flatOf(endA[i])];
        return add(p, mul(sub(q, p), (s - roundA[i - 1]) / (roundA[i] - roundA[i - 1])));
      });
      if (spots.slice(2).reduce((least, v, i) => { const [p, q] = [sub(spots[i + 1], spots[i]), sub(v, spots[i + 1])]; return Math.min(least, Math.atan2(len(cross(p, q)), dot(p, q))); }, Infinity) < (0.3 * turn) / want) throw Object.assign(new Error('FINER'), { face: g, by: 1 });
    }
    const count = want || Math.min(Math.max(1, Math.ceil(turn / 1.75), Math.round(whole / (typeof L === 'function' ? L(g) : L))), endA.length - 1);
    // The corner of two strips on an end: a point there already, or a new one on the outline,
    // which the triangle across it is split at.
    const cut = (pts, round, s, spot) => {
      if (spot) {
        // Where this end is seen at that spot along the axis: as far round, it can be a little past it.
        let near = Infinity;
        for (let k = 1; k < pts.length; k++) {
          const [p, q] = [flatOf(pts[k - 1]), flatOf(pts[k])];
          const at = onSegment(spot, p, q);
          const d = dist(at, spot);
          if (d < near - 1e-12) { near = d; s = round[k - 1] + dist(p, at); }
        }
      }
      let i = 1;
      while (i < round.length - 1 && round[i] < s) i++;
      for (const k of [i - 1, i]) if (Math.abs(round[k] - s) < SAME && (!spot || dist(flatOf(pts[k]), spot) < SAME)) return pts[k];
      // A point of the mesh next to nothing away is taken instead, or the outline would have a kink between the two.
      for (const k of [i - 1, i]) {
        if (at || k <= 0 || k >= round.length - 1 || Math.abs(round[k] - s) > (0.05 * whole) / count || (spot && dist(flatOf(pts[k]), spot) > (0.05 * whole) / count)) continue;
        if (spot) {
          const [a, b] = [pts[i - 1], pts[i]];
          const on = add(P[a], mul(sub(P[b], P[a]), (s - round[i - 1]) / (round[i] - round[i - 1])));
          P[pts[k]] = add(spot, mul(axis, dot(on, axis)));
        }
        return pts[k];
      }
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
      } else if (beyond?.has(edge(a, b))) {
        const past = beyond.get(edge(a, b));
        beyond.set(edge(a, v), past).set(edge(v, b), past);
      }
      pts.splice(i, 0, v);
      round.splice(i, 0, s);
      return v;
    };
    const before = { F: F.slice(), group: group.slice() }; // for where no strips come of it
    const cornersA = [endA[0]];
    const cornersB = [endB[endB.length - 1]];
    const wholeB = roundB[roundB.length - 1];
    for (let i = 0; i < (at ? at.length : 0); i++) {
      const [v, w] = [atA?.[i], atB?.[i]];
      cornersA.push(v ?? cut(endA, roundA, whole * (1 - roundB[endB.indexOf(w)] / wholeB), flatOf(w)));
      cornersB.push(w ?? cut(endB, roundB, wholeB * (1 - roundA[endA.indexOf(v)] / whole), flatOf(v)));
    }
    if (parts) {
      const [from, to] = [[...cornersA, endA[endA.length - 1]], []];
      const [fromB, toB] = [[...cornersB, endB[0]], []];
      parts.forEach((n, i) => {
        to.push(from[i]);
        toB.push(fromB[i]);
        for (let k = 1; k < n; k++) {
          const [s, t] = [roundA[endA.indexOf(from[i])], roundA[endA.lastIndexOf(from[i + 1])]];
          const v = cut(endA, roundA, s + ((t - s) * k) / n, null);
          to.push(v);
          toB.push(cut(endB, roundB, wholeB * (1 - (s + ((t - s) * k) / n) / whole), flatOf(v)));
        }
      });
      cornersA.splice(0, cornersA.length, ...to);
      cornersB.splice(0, cornersB.length, ...toB);
    }
    for (let i = 1; i < count && !at; i++) {
      const s = (whole * i) / count;
      const v = cut(endA, roundA, s, null);
      cornersA.push(v);
      cornersB.push(cut(endB, roundB, (roundB[roundB.length - 1] * (count - i)) / count, flatOf(v)));
    }
    cornersA.push(endA[endA.length - 1]);
    cornersB.push(endB[0]);
    const between = (pts, from, to) => pts.slice(pts.indexOf(from), pts.lastIndexOf(to) + 1);
    const made = [];
    const strip = cornersA.length - 1;
    for (let i = 0; i < strip && made; i++) {
      const [low, high] = [between(endA, cornersA[i], cornersA[i + 1]), between(endB, cornersB[i + 1], cornersB[i])];
      const outline = [...low, ...(i === strip - 1 ? sideB.slice(1, -1) : []), ...high, ...(i === 0 ? sideA.slice(1, -1) : [])];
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
      strips.set(id, g);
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
  return { P, F, group, flat, strips, beyond, pins: surface.pins, posts: surface.posts, settled: surface.settled };
}

// The edges that stay: round every flat face, and where curved faces meet at an angle. Each is on
// the curve between its two faces; corner holds the points where a curve ends or turns sharply, and a cone's.
// So does every edge of the rim, where some of a solid's faces are meshed alone (beyond); pins are
// points to keep as corners.
function creases({ P, F, group, flat, strips, beyond, pins }) {
  const sides = new Map();
  F.forEach((t, i) => t.forEach((a, k) => {
    const e = edge(a, t[(k + 1) % 3]);
    if (sides.has(e)) sides.get(e).push(i);
    else sides.set(e, [i]);
  }));
  const N = F.map(([a, b, c]) => unit(areaOf(P[a], P[b], P[c])));
  const curveOf = new Map(); // edge -> its curve
  const past = new Map(); // a curve of the rim -> the face beyond it
  const corner = new Set();
  const ends = new Map(); // point -> its edges that stay
  for (const [e, [i, j]] of sides) {
    const out = j === undefined ? beyond?.get(e) : undefined;
    if (out === undefined) {
      if (j === undefined || group[i] === group[j]) continue;
      const [a, b] = [flat.get(group[i]), flat.get(group[j])];
      const turn = dot(N[i], N[j]);
      // Their ends still follow the mesh: two strips can be level where they meet, and yet not be one.
      if (a && b ? turn > 1 - 1e-6 && !(strips?.has(group[i]) && strips.has(group[j])) : !a && !b && turn >= CREASE) continue;
    }
    // A strip's number can be that of a face beyond the rim: the two are kept apart.
    const id = out === undefined ? edge(group[i] + 1, group[j] + 1) : -edge(group[i] + 1, SPAN / 2 + out);
    if (out !== undefined) past.set(id, out);
    curveOf.set(e, id);
    for (const v of endsOf(e)) {
      if (out !== undefined && flat.get(group[i]) && !strips?.has(group[i])) corner.add(v); // a flat face keeps its own outline there
      if (ends.has(v)) ends.get(v).push(e);
      else ends.set(v, [e]);
    }
  }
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
  // The two ends of a hole that stays are two curves, though they are between the same faces.
  const loops = new Map(); // an edge of the rim -> the number of its curve, from -1 down
  for (const first of curveOf.keys()) {
    const id = curveOf.get(first);
    if (!past.has(id) || loops.has(first)) continue;
    const number = -1 - new Set(loops.values()).size;
    loops.set(first, number);
    for (const list = [first]; list.length;) {
      for (const v of endsOf(list.pop())) for (const e of ends.get(v)) if (curveOf.get(e) === id && !loops.has(e)) { loops.set(e, number); list.push(e); }
    }
  }
  const beyondIt = new Map([...loops].map(([e, number]) => [number, past.get(curveOf.get(e))]));
  for (const [e, number] of loops) curveOf.set(e, number);
  for (const [e, id] of curveOf) {
    if (!curves.has(id)) curves.set(id, []);
    curves.get(id).push(endsOf(e).map((v) => P[v]));
    left.set(id, (left.get(id) || 0) + 1);
  }
  const round = new Set(curves.keys()); // those with no corner: circles and the like
  for (const v of corner) for (const e of ends.get(v)) round.delete(curveOf.get(e));
  for (const v of pins || []) if (ends.has(v)) corner.add(v); // on a circle, which it leaves one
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
  return { curveOf, corner, curves, left, round, past: beyondIt };
}

// ---------- Remeshing ----------

// The surface with triangles about L across, or L(face) on each face of the solid. exact: how many
// faces are wanted of it, as a list of { has(face), want }, has: which of the solid's faces it
// counts; those are then added and taken away until they are that many, or as near as it goes.
// outlines: whether points on curves are taken out too, or only those between them.
// snap(p): where a corner on a curve goes in the end, which is where they are counted. tidy: points that only divide a flat area are taken out.
function remesh(from, nearest, L, { rounds, tidy, exact = null, snap = null, parting = true, outlines = true }) {
  const P = from.P.slice();
  const F = from.F.map((t) => t.slice());
  const group = from.group.slice();
  const { flat } = from;
  const strips = from.strips || new Map();
  const { curveOf, corner, curves, left, round, past } = creases(from);
  const live = F.map(() => true);
  const around = P.map(() => new Set()); // the triangles at each point
  F.forEach((t, i) => t.forEach((v) => around[v].add(i)));
  const onCurve = P.map(() => 0);
  for (const [e, id] of curveOf) for (const v of endsOf(e)) onCurve[v] = id;

  let fewest = null; // once faces are counted: sides a round outline keeps, where fewer are wanted than it has with its usual least
  const isFlat = (f) => flat.get(group[f]);
  // Flat faces have no size of their own.
  const widest = typeof L === 'function' ? Math.max(...group.filter((g) => !flat.get(g) || strips.has(g)).map((g) => L(strips.get(g) ?? g))) : L;
  const sizeOf = typeof L === 'function' ? (f, most) => Math.min(most, L(strips.get(group[f]) ?? group[f])) : (f, most) => Math.min(most, L);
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
  // A facet with all its corners on one edge would lie in what is past that edge, such as a flat end.
  const ear = (f, t) => !isFlat(f) && Boolean(onCurve[t[0]]) && onCurve[t[0]] === onCurve[t[1]] && onCurve[t[1]] === onCurve[t[2]];
  // A curve whose corners are settled gets no others: those there are (posts) go or stay, but never move.
  const settled = (id) => Boolean(from.settled?.has(past.get(id)));
  const posts = new Set(from.posts || []);
  const stands = (v) => corner.has(v) || posts.has(v);
  const kind = (v) => (corner.has(v) ? 2 : onCurve[v] ? 1 : 0); // stays put, slides on a curve, or is free

  // v goes into u, unless that would fold the surface, pinch it or lose a corner or an outline.
  // longest: no edge may come out much longer than that, or than its face's triangles are to be;
  // without it, u stays where it is too.
  function collapse(u, v, longest = 0) {
    const [ku, kv] = [kind(u), kind(v)];
    if (ku < kv || kv === 2) return false;
    const id = curveOf.get(edge(u, v));
    if (!outlines && kv) return false;
    if (kv === 1 && (!id || (round.has(id) && left.get(id) <= Math.min(fewest ?? Infinity, past.has(id) ? KEPT_LEAST : ROUND_LEAST)))) return false;
    const shared = facesOn(u, v);
    const sides = past.has(id) ? 1 : 2; // the triangles on an edge: the rim has one
    if (shared.length !== sides) return false;
    const [nu, nv] = [beside(u), beside(v)];
    let both = 0;
    for (const w of nu) if (nv.has(w)) both++;
    if (both !== sides) return false;
    let p = P[u];
    if (longest && ku === 0) {
      p = mul(add(P[u], P[v]), 0.5);
      // Far too long as it is, before it is put on the surface, which takes a while.
      for (const end of [u, v]) for (const f of around[end]) if (!isFlat(f)) { const most = 1.7 * sizeOf(f, longest); for (const w of F[f]) if (w !== u && w !== v && dist(P[w], p) > most) return false; }
      if (!inFlat(u) || !inFlat(v)) p = nearest(p, facing(u));
    } else if (longest && ku === 1 && kv === 1 && !settled(id)) p = toCurve(mul(add(P[u], P[v]), 0.5), id);
    if (kv === 1 && settled(id) && posts.has(v) && !posts.has(u) && ku < 2) return false; // into one that stands
    // On curved faces alone: a strip is as long as it is.
    if (longest) for (const end of [u, v]) for (const f of around[end]) if (!isFlat(f)) for (const w of F[f]) if (w !== u && w !== v && dist(P[w], p) > 1.4 * sizeOf(f, longest)) return false;
    for (const end of [u, v]) {
      for (const f of around[end]) {
        if (shared.includes(f)) continue;
        const [was, now] = [normal(f), normalWith(f, end, p)];
        if (!(len(now) > 1e-7) || dot(was, now) < 0.3 * len(was) * len(now)) return false;
        if (!ear(f, F[f]) && ear(f, F[f].map((w) => (w === v ? u : w)))) return false;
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
    const id = curveOf.get(edge(a, b)) || 0;
    if (settled(id) || on.length !== (past.has(id) ? 1 : 2) || on.every(isFlat) || on.some((f) => strips.has(group[f]))) return;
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

  // A triangle made three, round a corner put in its middle.
  function poke(f) {
    const [a, b, c] = F[f];
    // Only part of the way out to the curve, so that the three are not too steep for walls behind them.
    const middle = mul(add(add(P[a], P[b]), P[c]), 1 / 3);
    const v = P.push(add(middle, mul(sub(nearest(middle, unit(normal(f))), middle), 0.4))) - 1;
    around.push(new Set());
    onCurve.push(0);
    around[c].delete(f);
    F[f] = [a, b, v];
    around[v].add(f);
    for (const t of [[b, c, v], [c, a, v]]) {
      const g = F.push(t) - 1;
      live.push(true);
      group.push(group[f]);
      for (const w of t) around[w].add(g);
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
    if (ear(f, one) || ear(g, two)) return;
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
      if (onCurve[v] && settled(onCurve[v])) continue;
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

  // Between its corners, a strip's end is to be one straight side, however long, and so is an edge
  // whose corners are settled.
  const onEnd = ([a, b]) => !(stands(a) && stands(b)) && curveOf.has(edge(a, b)) && (settled(curveOf.get(edge(a, b))) || facesOn(a, b).some((f) => strips.has(group[f])));
  const pass = (size, full) => {
    const length = ([a, b]) => dist(P[a], P[b]);
    const sizeAt = ([a, b]) => { let least = size; for (const f of facesOn(a, b)) least = Math.min(least, sizeOf(f, size)); return least; };
    if (full) for (const one of edges()) if (length(one) > (4 / 3) * sizeAt(one)) split(...one);
    const short = [];
    for (const one of edges()) {
      const l = length(one);
      if (onEnd(one) || l < 0.8 * sizeAt(one) || inFlat(one[0]) || inFlat(one[1])) short.push([l, one]);
    }
    for (const [, [a, b]] of short.sort((p, q) => p[0] - q[0])) {
      if (!around[a].size || !around[b].size || !facesOn(a, b).length) continue;
      if (dist(P[a], P[b]) >= 0.8 * sizeAt([a, b]) && !inFlat(a) && !inFlat(b) && !onEnd([a, b])) continue;
      if (onEnd([a, b]) && (collapse(a, b) || collapse(b, a))) continue;
      if (!collapse(a, b, size)) collapse(b, a, size);
    }
    for (let k = 0; k < (full ? 3 : 1); k++) for (const one of edges()) flip(...one);
    if (full) relax();
  };
  // Down from the fine mesh a step at a time, so that each collapse moves the surface little.
  let total = 0;
  for (let i = 0; i < F.length; i++) total += len(normal(i)) / 2;
  for (let size = 2 * Math.sqrt(total / F.length); size < widest; size *= 1.6) pass(size, false);
  for (let i = 0; i < rounds; i++) pass(widest, true);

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

  if (exact) settle();

  // Faces are counted as they come out, with triangles in one plane as one. An edge within the face
  // takes two with it, and one on its outline takes one.
  function settle() {
    fewest = Infinity;
    const sourceOf = (f) => strips.get(group[f]) ?? group[f];
    const counted = ({ has }) => {
      const at = [];
      F.forEach((_, i) => { if (live[i] && has(sourceOf(i))) at.push(i); });
      return facesIn({ P, F: at.map((i) => F[i]) }, Boolean(snap)).length;
    };
    const others = (f, one) => exact.some((other) => other !== one && other.has(sourceOf(f)));
    const put = new WeakSet(); // corners that are where snap has them
    const snapped = () => P.forEach((p, v) => {
      if (!onCurve[v] || !around[v].size || put.has(p)) return;
      if (strips.size && [...around[v]].some((f) => strips.has(group[f]))) return; // a strip's corners go to the edge along the strip (onBorders)
      P[v] = snap(p);
      put.add(P[v]);
    });
    // Two triangles beside each other made one facet: a corner of one is moved into the other's plane.
    const flatten = (one) => {
      let least = null;
      for (const [a, b] of edges()) {
        const on = facesOn(a, b);
        if (on.length !== 2 || curveOf.has(edge(a, b)) || !on.every((f) => !isFlat(f) && one.has(sourceOf(f)))) continue;
        for (const [f, g] of [on, [on[1], on[0]]]) {
          const v = F[g].find((w) => w !== a && w !== b);
          if (onCurve[v] || corner.has(v)) continue;
          const n = unit(normal(f));
          const off = dot(sub(P[v], P[a]), n);
          if (Math.abs(off) > 1e-4 && (!least || Math.abs(off) < Math.abs(least.off))) least = { v, off, p: sub(P[v], mul(n, off)) };
        }
      }
      if (!least) return false;
      const was = P[least.v];
      moveTo(least.v, least.p);
      return P[least.v] !== was;
    };
    let still = false; // a flattened pair would be undone by evening the rest out
    let best = null;
    const keep = (off) => { best = { off, P: P.slice(), F: F.map((t) => t.slice()), live: live.slice(), group: group.slice(), around: around.map((set) => new Set(set)), onCurve: onCurve.slice(), curveOf: new Map(curveOf), left: new Map(left) }; };
    for (let turn = 0; turn < 60; turn++) {
      if (snap) snapped();
      const offs = exact.map((one) => counted(one) - one.want);
      const off = offs.reduce((sum, d) => sum + Math.abs(d), 0);
      if (!best || off < best.off) keep(off);
      if (!off) break;
      const k = offs.reduce((at, d, i) => (Math.abs(d) > Math.abs(offs[at]) || (turn % 3 === 2 && d && !offs[at]) ? i : at), 0);
      const one = exact[k];
      let over = offs[k];
      const odd = Math.abs(over) % 2 === 1;
      const list = [];
      for (const [a, b] of edges()) {
        const on = facesOn(a, b);
        const mine = on.filter((f) => !isFlat(f) && one.has(sourceOf(f))).length;
        if (!mine || on.some((f) => strips.has(group[f]))) continue;
        // One shared with a face that is counted by itself would put that one out.
        const shared = on.some((f) => !isFlat(f) && others(f, one));
        list.push({ a, b, mine, cost: dist(P[a], P[b]) * (shared ? 8 : 1) });
      }
      let done = 0;
      const many = Math.max(1, Math.floor(Math.abs(over) / 2));
      if (over > 0) {
        list.sort((x, y) => x.cost - y.cost);
        for (const { a, b, mine } of list) {
          if (over <= 0 || done >= many) break;
          if (mine > over || (odd && !done && mine !== 1) || !around[a].size || !around[b].size || !facesOn(a, b).length) continue;
          if (collapse(a, b) || collapse(b, a) || collapse(a, b, 1e9) || collapse(b, a, 1e9)) { over -= mine; done++; }
        }
        if (!done && over === 1 && flatten(one)) { done = 1; still = true; }
        // None that leaves one: two, and one is put back.
        if (!done) for (const { a, b } of list) if (around[a].size && around[b].size && facesOn(a, b).length && (collapse(a, b) || collapse(b, a))) { done = 1; break; }
        if (!done) {
          if (fewest === Infinity) fewest = KEPT_LEAST;
          if (fewest <= (snap ? 3 : ROUND_LEAST)) break;
          fewest--;
          continue;
        }
      } else {
        list.sort((x, y) => y.cost - x.cost);
        for (const { a, b, mine } of list) {
          if (over >= 0 || done >= many) break;
          if (mine > -over || (odd && !done && mine !== 1) || !facesOn(a, b).length) continue;
          split(a, b);
          over += mine;
          done++;
        }
        if (!done && !parting && !list.length) break;
        if (!done && list.length) { split(list[0].a, list[0].b); done = 1; }
        // With no edge to split, as in the corner between rounded edges, a facet is parted in three.
        if (!done && parting) {
          let [f, most] = [-1, 0];
          F.forEach((_, i) => { if (live[i] && !isFlat(i) && one.has(sourceOf(i)) && len(normal(i)) > most) [f, most] = [i, len(normal(i))]; });
          if (f >= 0) { poke(f); done = 1; }
        }
        if (!done) break;
      }
      // Evened out again, but for the last of it, where that could put back what it has come to.
      if (turn < 40 && !still) {
        for (const each of edges()) flip(...each);
        if (turn < 25) relax();
      }
    }
    P.splice(0, P.length, ...best.P);
    F.splice(0, F.length, ...best.F);
    live.splice(0, live.length, ...best.live);
    group.splice(0, group.length, ...best.group);
    around.splice(0, around.length, ...best.around);
    onCurve.splice(0, onCurve.length, ...best.onCurve);
    curveOf.clear();
    for (const [e, id] of best.curveOf) curveOf.set(e, id);
    return best.off;
  }

  const to = new Map();
  const out = { P: [], F: [], group: [], flat, strips, beyond: past.size ? new Map() : undefined, pins: undefined, posts: undefined, settled: from.settled };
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
    F[i].forEach((a, k) => {
      const b = F[i][(k + 1) % 3];
      const id = curveOf.get(edge(a, b));
      if (past.has(id)) out.beyond.set(edge(to.get(a), to.get(b)), past.get(id));
    });
  });
  if (from.pins) out.pins = new Set([...from.pins].filter((v) => to.has(v)).map((v) => to.get(v)));
  if (from.posts) out.posts = new Set([...from.posts].filter((v) => to.has(v)).map((v) => to.get(v)));
  return out;
}

// How many faces a mesh makes: triangles side by side in one plane are one.
export const flatFaces = (mesh) => facesIn(mesh).length;
// Whether two triangles, the second with its corner d across from the first, are right in one plane:
// as near as the kernel takes one face to be flat.
export const inPlane = ([a, b, c], d) => { const n = unit(areaOf(a, b, c)); return Math.abs(dot(n, sub(d, a))) < 4e-7; };

// Whether two triangles side by side are of one flat face, as a mesh in single precision has it:
// level to about a thousandth of a radian, and no further from one plane than its points are rounded.
export function level(P, s, t) {
  const [n, m] = [s, t].map(([a, b, c]) => unit(areaOf(P[a], P[b], P[c])));
  if (!(dot(n, m) > 1 - 1e-6)) return false;
  const far = (u, n, v) => Math.abs(dot(n, sub(P[v.find((w) => !u.includes(w))], P[u[0]])));
  const size = Math.max(...P[s[0]].map(Math.abs), ...P[t[0]].map(Math.abs));
  return Math.min(far(s, n, t), far(t, m, s)) < 2e-6 + 4e-7 * size;
}

// One triangle of each of them. right: only those right in one plane (inPlane) are one.
function facesIn({ P, F }, right = false) {
  const N = F.map(([a, b, c]) => unit(areaOf(P[a], P[b], P[c])));
  const up = F.map((_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const seen = new Map();
  F.forEach((t, i) => t.forEach((a, k) => {
    const e = edge(a, t[(k + 1) % 3]);
    if (!seen.has(e)) seen.set(e, i);
    else {
      const j = seen.get(e);
      if (right ? dot(N[i], N[j]) > 0.99 && inPlane(t.map((v) => P[v]), P[F[j].find((v) => !t.includes(v))]) : level(P, t, F[j])) up[root(i)] = root(j);
    }
  }));
  return up.filter((one, i) => one === i);
}

// Whether the surface passes through itself, as the two sides of a wall do where the facets of the
// one cut in further than the wall is thick: a side of one triangle goes through another.
// only: the first so many triangles are asked about, against one another and the rest, which are
// of curves that stay: those meet the rim without sharing its points, and lie a little off their
// curves (off, for each triangle), so a crossing as shallow as that is none.
export function crossesItself({ P, F }, only = Infinity, off = []) {
  const boxes = F.map((t) => [0, 1, 2].map((k) => [Math.min(...t.map((v) => P[v][k])), Math.max(...t.map((v) => P[v][k]))]));
  const order = F.map((_, i) => i).sort((i, j) => boxes[i][0][0] - boxes[j][0][0]);
  const through = (p, q, [a, b, c], by) => {
    const n = areaOf(a, b, c);
    const [dp, dq] = [dot(n, sub(p, a)), dot(n, sub(q, a))];
    const slack = (by || 1e-7) * len(n);
    if (!((dp > slack && dq < -slack) || (dp < -slack && dq > slack))) return false;
    const x = add(p, mul(sub(q, p), dp / (dp - dq)));
    return [[a, b], [b, c], [c, a]].every(([s, t]) => dot(cross(sub(t, s), sub(x, s)), n) > by * len(n) * dist(s, t));
  };
  const longest = (t) => Math.max(dist(P[t[0]], P[t[1]]), dist(P[t[1]], P[t[2]]), dist(P[t[2]], P[t[0]]));
  const pierces = (s, t) => {
    const corners = F[t].map((v) => P[v]);
    const by = only < Infinity ? Math.max(off[s] || 0, off[t] || 0, 1e-6 * longest(F[t])) : 0;
    return F[s].some((v, k) => {
      const w = F[s][(k + 1) % 3];
      return !F[t].includes(v) && !F[t].includes(w) && through(P[v], P[w], corners, by);
    });
  };
  for (let i = 0; i < order.length; i++) {
    const s = order[i];
    for (let j = i + 1; j < order.length && boxes[order[j]][0][0] <= boxes[s][0][1]; j++) {
      const t = order[j];
      if (s >= only && t >= only) continue;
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
// LOW_POLY_THIN where facets that large would cut through a wall, and FINER (with by, how many times)
// where a rolled face needs more strips than the mesh has sides there: it is to be meshed that much finer.
export function lowPoly(mesh, detail) {
  const best = remeshed(surfaceOf(mesh), detail);
  if (crossesItself(best)) throw new Error('LOW_POLY_THIN');
  return { positions: best.P.flat(), indices: best.F.flat(), faces: best.faces };
}

// One face of a closed mesh made again as facets, with everything round it left as it is.
// want: about how many it is to have, or null for as many as suit how it curves. corners: the points
// the solid's edges run between, each of which keeps a corner; finer: how many times smaller than
// usual the facets of a face without a number are; snap: as remesh() takes it. made: the faces that
// are facets already, as a Map of a face to its { P, F }; fixed: a Map of those of them beside this
// one to the corners they have on the edge between the two, which are the only ones it gets there: all
// of them, or, loose, as few of them as it has use for (the kernel fills what is then between the two).
// Returns { P, F, stripOf, rim, swept }. P: the points; F: the facets' triangles; stripOf:
// the strip each is half of, or null; rim: the edges round them, as { f, a, b, beyond, round }, the
// way the triangle f on it runs, with the face past it, and round where that triangle is to have the
// solid's own edge as its side (openedUp); swept: the way the face runs, if it is a swept one. Throws as lowPoly
// does, LOW_POLY_THIN where a facet passes through any of the solid.
export function lowPolyFace(mesh, face, want, { corners = [], finer = 1, snap = null, made = new Map(), fixed = new Map(), loose = false, axis = null } = {}) {
  const plain = surfaceOf(mesh);
  const whole = withCorners(plain, face, fixed);
  const { P, group, flat } = whole;
  // The flat faces are remeshed with it, since their outlines change; the curved ones that stay are not.
  const stays = (g) => g !== face && (!flat.get(g) || made.has(g));
  const beside = new Map(); // an edge of a face that stays -> that face
  whole.F.forEach((t, i) => { if (stays(group[i])) t.forEach((a, k) => beside.set(edge(a, t[(k + 1) % 3]), group[i])); });
  const mine = whole.F.map((_, i) => i).filter((i) => !stays(group[i]));
  const beyond = new Map();
  for (const i of mine) whole.F[i].forEach((a, k) => { const e = edge(a, whole.F[i][(k + 1) % 3]); if (beside.has(e)) beyond.set(e, beside.get(e)); });
  const swept = new Map(whole.swept.has(face) ? [[face, axis && Math.abs(dot(axis, whole.swept.get(face))) > 0.999 ? axis : whole.swept.get(face)]] : []);
  const pins = new Set([...corners.map((p) => P.findIndex((q) => dist(p, q) < 1e-4)).filter((v) => v >= 0), ...(loose ? [] : whole.put)]);
  const posts = loose ? whole.put : new Set();
  const surface = { P, F: mine.map((i) => whole.F[i]), group: mine.map((i) => group[i]), flat: new Map(flat), swept, beyond, pins, posts, loose, settled: new Set(fixed.keys()),
    plain: { P: plain.P, F: plain.F.filter((_, i) => plain.group[i] === face) } };
  const isMine = (made, i) => (made.strips.get(made.group[i]) ?? made.group[i]) === face;
  const best = openedUp(eachRemeshed(surface, new Map([[face, want]]), finer, snap), surface);
  const facets = best.F.filter((_, i) => isMine(best, i) && !best.rounds.has(i));
  if (facets.length > 2 * FACES_MOST) throw new Error('LOW_POLY_FINE');
  facets.push(...[...best.rounds.values()].flatMap(({ fan }) => fan));
  // What it is not to pass through: the flat faces as they are now, the facets there are, and the rest.
  const all = { P: [...best.P, ...P], F: [...facets, ...best.F.filter((_, i) => !isMine(best, i))] };
  const rest = whole.F.filter((_, i) => stays(group[i]) && !made.has(group[i]));
  for (const patch of made.values()) {
    const first = all.P.length;
    all.P.push(...patch.P);
    all.F.push(...patch.F.map((t) => t.map((v) => v + first)));
  }
  // Along the rim a face that stays is off by the bow of its sides there too, which is in the face itself.
  const bows = bowsOf(P, beyond.keys());
  const off = [...Array(all.F.length).fill(0), ...offCurve({ P, F: rest }).map((by, i) => 3 * Math.max(by, ...rest[i].map((a, k) => bows.get(edge(a, rest[i][(k + 1) % 3])) || 0)))];
  for (const t of rest) all.F.push(t.map((v) => v + best.P.length)); // one by one: a thread has more triangles than a call takes
  if (crossesItself(all, facets.length, off)) throw new Error('LOW_POLY_THIN');
  const out = { P: best.P, F: [], stripOf: [], rim: [], swept: swept.get(face) || null };
  const across = new Map(); // an edge of a flat face -> that face
  best.F.forEach((t, i) => { if (!isMine(best, i)) t.forEach((a, k) => across.set(edge(a, t[(k + 1) % 3]), best.group[i])); });
  best.F.forEach((t, i) => {
    if (!isMine(best, i)) return;
    const f = out.F.push(t) - 1;
    out.stripOf.push(best.strips.has(best.group[i]) ? best.group[i] : null);
    t.forEach((a, k) => {
      const b = t[(k + 1) % 3];
      const past = best.beyond?.get(edge(a, b)) ?? across.get(edge(a, b));
      if (past === undefined) return;
      // A corner of its own on an edge whose corners are settled would leave a gap there.
      if (!loose && fixed.has(past) && ![a, b].every((v) => [...fixed.get(past), ...corners].some((p) => dist(p, best.P[v]) < 1e-4))) throw new Error('LOW_POLY_THIN');
      out.rim.push({ f, a, b, beyond: past, round: best.rounds.get(i)?.a === a });
    });
  });
  return out;
}

// How far the sides of a mesh along a curve (edges) may be off it, by how they turn from one to the next.
function bowsOf(P, edges) {
  const at = new Map();
  for (const e of edges) for (const v of endsOf(e)) at.set(v, [...(at.get(v) || []), e]);
  const out = new Map();
  for (const list of at.values()) {
    if (list.length !== 2) continue;
    const v = endsOf(list[0]).find((w) => endsOf(list[1]).includes(w));
    const [p, q] = list.map((e) => sub(P[endsOf(e).find((w) => w !== v)], P[v]));
    const turn = Math.atan2(len(cross(p, q)), -dot(p, q));
    if (turn < 0.5) for (const [e, side] of [[list[0], p], [list[1], q]]) out.set(e, Math.max(out.get(e) || 0, (turn * len(side) ** 2) / (2 * (len(p) + len(q)))));
  }
  return out;
}

// A surface (see surfaceOf) with points put on a face's edge with others, where those have corners:
// fixed, as lowPolyFace takes it. put: the points that are those corners.
function withCorners(surface, face, fixed) {
  const P = surface.P.slice();
  const F = surface.F.slice();
  const group = surface.group.slice();
  const put = new Set();
  for (const [other, points] of fixed) {
    for (const p of points) {
      // The sides between the two faces, each with its triangle to either side.
      const ways = new Map();
      F.forEach((t, i) => { if (group[i] === face || group[i] === other) t.forEach((a, k) => ways.set(a * SPAN + t[(k + 1) % 3], i)); });
      let best = null;
      for (const [way, i] of ways) {
        const [a, b] = endsOf(way);
        const j = ways.get(b * SPAN + a);
        if (group[i] !== face || j === undefined || group[j] !== other) continue;
        const d = dist(p, onSegment(p, P[a], P[b]));
        if (!best || d < best.d) best = { d, a, b, i, j };
      }
      if (!best) continue;
      const at = [best.a, best.b].find((v) => dist(P[v], p) < 1e-4);
      if (at !== undefined) {
        put.add(at);
        continue;
      }
      const v = P.push(p) - 1;
      put.add(v);
      for (const f of [best.i, best.j]) {
        const t = F[f];
        F.push(t.map((w) => (w === best.a ? v : w)));
        group.push(group[f]);
        F[f] = t.map((w) => (w === best.b ? v : w));
      }
    }
  }
  return { ...surface, P, F, group, put };
}

// Facets round a curved face that stays, as a hole that is kept in a post: a straight side from
// corner to corner of the hole's edge would cross the opening, with the hole's side standing up
// through it. A triangle there is to have the edge itself as that side instead: rounds is a Map of
// such a triangle to { a, fan }, a: the corner that side starts from; fan: what is then between the
// edge and the corner across from it, as triangles.
function openedUp(made, surface) {
  const out = { ...made, P: made.P.slice(), F: made.F.slice(), group: made.group.slice(), rounds: new Map() };
  if (!made.beyond) return out;
  const { P, F, group } = out;
  const curves = new Map(); // a curved face that stays -> the edges of those remeshed on it, as pairs of points
  surface.F.forEach((t, i) => t.forEach((a, k) => {
    const b = t[(k + 1) % 3];
    const past = surface.beyond.get(edge(a, b));
    if (past === undefined || surface.settled?.has(past) || surface.flat.get(surface.group[i])) return;
    if (!curves.has(past)) curves.set(past, []);
    curves.get(past).push([surface.P[a], surface.P[b]]);
  }));
  const { nearest } = finder(surface);
  const beside = new Map();
  const set = (f, t) => { F[f] = t; t.forEach((v, k) => beside.set(v * SPAN + t[(k + 1) % 3], f)); };
  const part = (...t) => { const n = F.push(null) - 1; return (f) => { group.push(group[f]); set(n, t); return n; }; };
  F.forEach((t, i) => set(i, t));
  const angle = (x, y, z) => { const [p, q] = [sub(P[y], P[x]), sub(P[z], P[x])]; return Math.atan2(len(cross(p, q)), dot(p, q)); };
  for (const way of [...beside.keys()]) {
    const [a, b] = endsOf(way);
    const curve = curves.get(made.beyond.get(edge(a, b)));
    const f = beside.get(way);
    if (!curve || (made.flat.get(group[f]) && !made.strips.has(group[f]))) continue;
    const onEdge = (p) => curve.map(([s, t]) => onSegment(p, s, t)).reduce((x, y) => (dist(y, p) < dist(x, p) ? y : x));
    const middle = mul(add(P[a], P[b]), 0.5);
    const on = onEdge(middle);
    const apex = () => F[f].find((v) => v !== a && v !== b);
    const bow = dist(on, middle);
    if (bow < 1e-4 * dist(P[a], P[b])) continue;
    // Beside an edge that bows another way, as a rim seen from the side, the facet stays flat.
    const side = unit(sub(P[b], P[a]));
    const away = sub(P[apex()], middle);
    if (dot(unit(sub(middle, on)), unit(sub(away, mul(side, dot(away, side))))) > -INTO) continue;
    // The other sides must leave the edge more steeply than it bows: one that does not is turned to
    // the corner beyond it.
    const least = STEEPER * 2 * Math.atan2(bow, dist(P[a], P[b]) / 2);
    for (let i = 0; i < 4 && !made.strips.has(group[f]); i++) {
      const c = apex();
      const [at, to] = [[a, b], [b, a]].find(([v, w]) => angle(v, w, c) < least) || [];
      if (at === undefined) break;
      const [x, y] = at === a ? [a, c] : [c, b]; // as the triangle past it runs
      const g = beside.get(x * SPAN + y);
      if (g === undefined || group[g] !== group[f] || out.rounds.has(g)) break;
      const d = F[g].find((v) => v !== at && v !== c);
      const was = unit(add(areaOf(...F[f].map((v) => P[v])), areaOf(...F[g].map((v) => P[v]))));
      const [one, two] = at === a ? [[a, b, d], [d, b, c]] : [[a, b, d], [a, d, c]];
      if ([one, two].some((t) => { const n = areaOf(...t.map((v) => P[v])); return !(dot(n, was) > 0.3 * len(n)); }) || angle(at, to, d) <= angle(at, to, c)) break;
      beside.delete(x * SPAN + y);
      beside.delete(y * SPAN + x);
      set(f, one);
      set(g, two);
    }
    // One with two such sides is parted in three, so that each has a triangle of its own.
    const [i, c] = [F[f].indexOf(a), apex()];
    if ([[b, c], [c, a]].some(([x, y]) => curves.has(made.beyond.get(edge(x, y)))) && i >= 0) {
      const m = P.push(nearest(mul(add(add(P[a], P[b]), P[c]), 1 / 3), unit(areaOf(P[a], P[b], P[c])))) - 1;
      part(b, c, m)(f);
      part(c, a, m)(f);
      set(f, [a, b, m]);
    }
    // The mesh's own corners on the edge between a and b, in order.
    const span = sub(P[b], P[a]);
    const far = (p) => dot(sub(p, P[a]), span) / dot(span, span);
    const between = new Map();
    for (const p of curve.flat()) if (far(p) > 1e-6 && far(p) < 1 - 1e-6 && dist(p, onSegment(p, P[a], P[b])) < 1.5 * bow) between.set(far(p), p);
    const top = apex();
    const at = [a, ...[...between].sort(([x], [y]) => x - y).map(([, p]) => P.push(p) - 1), b];
    out.rounds.set(f, { a, fan: at.slice(1).map((v, n) => [at[n], v, top]) });
  }
  return out;
}

// How the surface turns over each triangle the way it turns most: { turn, across }, in radians over
// that many millimeters.
function turning({ P, F }) {
  const N = F.map((t) => areaOf(...t.map((v) => P[v])));
  const sides = new Map();
  const most = F.map(() => ({ turn: 0, across: 1 }));
  F.forEach((t, i) => t.forEach((a, k) => {
    const b = t[(k + 1) % 3];
    const j = sides.get(edge(a, b));
    if (j === undefined) return void sides.set(edge(a, b), i);
    const across = (len(N[i]) + len(N[j])) / (2 * dist(P[a], P[b])); // the middle of their heights over the edge
    const turn = Math.atan2(len(cross(N[i], N[j])), dot(N[i], N[j]));
    for (const f of [i, j]) if (turn / across > most[f].turn / most[f].across) most[f] = { turn, across };
  }));
  return { N, most };
}
// How much a face curves the way it curves most, in radians to a millimeter, averaged over it. Worked
// out from how the normals at its corners turn over each triangle, which is the same however it was
// cut into triangles, so that faces alike get facets alike.
function curving({ P, F }) {
  const normals = new Map();
  for (const t of F) {
    const n = unit(areaOf(...t.map((v) => P[v])));
    t.forEach((v, k) => {
      const [a, b] = [unit(sub(P[t[(k + 1) % 3]], P[v])), unit(sub(P[t[(k + 2) % 3]], P[v]))];
      const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
      normals.set(v, add(normals.get(v) || [0, 0, 0], mul(n, angle || 0)));
    });
  }
  let [sum, whole] = [0, 0];
  for (const t of F) {
    const [p, q, s] = t.map((v) => P[v]);
    const across = areaOf(p, q, s);
    const area = len(across) / 2;
    if (!(area > 1e-12)) continue;
    const u = unit(sub(q, p));
    const v = cross(unit(across), u);
    // The turn of the normal along each side, as [[a, b], [b, c]] times that side, as nearly as can be.
    const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    t.forEach((one, k) => {
      const other = t[(k + 1) % 3];
      const side = sub(P[other], P[one]);
      const turn = sub(unit(normals.get(other)), unit(normals.get(one)));
      const [x, y] = [dot(side, u), dot(side, v)];
      for (const [row, value] of [[[x, y, 0], dot(turn, u)], [[0, x, y], dot(turn, v)]]) row.forEach((r, i) => { row.forEach((c, j) => { m[i][j] += r * c; }); m[i][3] += r * value; });
    });
    const of = (i, j, k) => dot([m[0][i], m[1][i], m[2][i]], cross([m[0][j], m[1][j], m[2][j]], [m[0][k], m[1][k], m[2][k]]));
    const all = of(0, 1, 2);
    if (!(Math.abs(all) > 1e-30)) continue;
    const [a, b, c] = [of(3, 1, 2) / all, of(0, 3, 2) / all, of(0, 1, 3) / all];
    // A saddle turns one way along it and the other way across: both count.
    const apart = Math.hypot((a - c) / 2, b);
    sum += area * Math.max(Math.abs(a + c) / 2 + apart, 2 * apart);
    whole += area;
  }
  return whole ? sum / whole : 0;
}
// How far each triangle may be off the curve it is a chord of, with some to spare. One beside a
// sharp edge is no further off for that.
const offCurve = (surface) => turning(surface).most.map(({ turn, across }) => (turn < 0.5 ? (turn * across) / 4 : 0.02 * across));

// A surface (see surfaceOf) with each of its faces remeshed to its own number of facets (details,
// as lowPolyFace takes it), and counts. finer: how many times smaller than usual the facets of a
// face that has no number are; those of one that has are that much smaller before they are counted
// and taken down to it, which comes to another layout.
function eachRemeshed(surface, details, finer, snap) {
  if ([...details.keys()].some((face) => surface.flat.get(face))) throw new Error('NO_CURVES');
  const { nearest } = finder(surface);
  const faces = new Map(); // face -> { want, size, low, high }: low and high are sizes that made too many facets, and too few
  const sizeFor = (area, count) => Math.sqrt(((4 / Math.sqrt(3)) * area) / count);
  for (const [face, want] of details) {
    // As it is without the corners put on its edges, which are a little off the mesh.
    const { P, F } = surface.plain || { P: surface.P, F: surface.F.filter((_, i) => surface.group[i] === face) };
    if (!F.length) throw new Error('NO_CURVES');
    const area = F.reduce((sum, t) => sum + len(areaOf(...t.map((v) => P[v]))) / 2, 0);
    const size = want ? sizeFor(area, want) : Math.max(START_TURN / curving({ P, F }), sizeFor(area, DETAIL.start)) / finer;
    faces.set(face, { want, size, most: 4 * size, low: 0, high: Infinity, thinned: sizeFor(area, Math.max(EACH_MOST, 8 * (want || 0))) });
  }
  // A mesh far finer than the facets is thinned once, not again at each size tried.
  const most = [...faces.values()].reduce((sum, { want }) => sum + Math.max(EACH_MOST, 8 * (want || 0)), 0);
  if (surface.F.reduce((sum, _, i) => sum + (faces.has(surface.group[i]) ? 1 : 0), 0) > 1.6 * most) {
    const { flat, swept } = surface;
    surface = { ...surface, ...remesh(surface, nearest, (face) => faces.get(face)?.thinned ?? Infinity, { rounds: 0, tidy: false, outlines: false }), flat, swept };
  }
  let best = null;
  for (let i = 0; i < 7; i++) {
    for (const one of faces.values()) one.used = one.size;
    const size = (face) => faces.get(face)?.size ?? Infinity;
    // To find the size, a few rounds do: it is made again, with all of them, once that is known.
    const made = remesh(inStrips(surface, size, details), nearest, size, { rounds: [...faces.values()].some(({ want }) => want) ? 3 : 6, tidy: true });
    const counts = new Map([...faces.keys()].map((face) => [face, 0]));
    for (const f of facesIn(made)) { const face = made.strips.get(made.group[f]) ?? made.group[f]; if (counts.has(face)) counts.set(face, counts.get(face) + 1); }
    let off = 0;
    let again = false;
    for (const [face, one] of faces) {
      const count = counts.get(face);
      if (!one.want) continue;
      off += Math.abs(Math.log(count / one.want));
      if (Math.abs(count - one.want) <= 0.12 * one.want) continue;
      if (count > one.want) one.low = one.size;
      else one.high = one.size;
      const guess = one.size * Math.max(0.5, Math.min(2, Math.sqrt(count / one.want)));
      const next = guess > one.low && guess < one.high ? guess : one.high < Infinity ? Math.sqrt(Math.max(one.low, one.high / 4) * one.high) : one.low * 1.5;
      if (next > one.most) continue; // as few as it goes
      one.size = next;
      again = true;
    }
    if (!best || off < best.off) best = { ...made, counts, off, sizes: new Map([...faces].map(([face, one]) => [face, one.used])) };
    if (!again) break;
  }
  if ([...faces.values()].some(({ want }) => want)) {
    const size = (face) => (details.get(face) ? best.sizes.get(face) / finer : best.sizes.get(face)) ?? Infinity;
    const exact = [...faces].filter(([, { want }]) => want).map(([face, { want }]) => ({ has: (one) => one === face, want }));
    best = { ...remesh(inStrips(surface, size, details), nearest, size, { rounds: 6, tidy: true, exact, snap }), counts: best.counts };
  }
  return best;
}

// The surface (see surfaceOf) with about `detail` faces, and how many it has.
function remeshed(surface, detail) {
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
  let under = null; // the nearest with too few: more can be added where no fewer can be had
  let rolled = false; // every curved face is in strips, whose number can simply be asked for
  for (let i = 0; i < 7; i++) {
    const made = remesh(inStrips(surface, size), nearest, size, { rounds: 6, tidy: true });
    const faces = flatFaces(made);
    if (!best || Math.abs(faces - detail) < Math.abs(best.faces - detail)) best = { ...made, faces, size };
    rolled = made.strips.size > 0 && made.group.every((g) => made.strips.has(g) || surface.flat.get(g));
    if (rolled) break;
    if (faces < detail && !(under?.faces > faces)) under = { faces, size };
    if (Math.abs(faces - detail) <= 0.06 * detail) break;
    if (faces > detail) low = size;
    else high = size;
    const guess = size * Math.max(0.5, Math.min(2, Math.sqrt(faces / detail)));
    size = guess > low && guess < high ? guess : high < Infinity ? Math.sqrt(Math.max(low, high / 4) * high) : low * 1.5;
    if (size > 4 * sizeFor(detail)) break; // as few as it goes
  }
  if (best.faces > FACES_MOST) throw new Error('LOW_POLY_FINE');
  const tried = (size, wanted = null, parting = false) => {
    const made = remesh(inStrips(surface, size, wanted), nearest, size, { rounds: 6, tidy: true, exact: [{ has: () => true, want: detail }], parting });
    const faces = flatFaces(made);
    if (Math.abs(faces - detail) < Math.abs(best.faces - detail) && !crossesItself(made)) best = { ...made, faces, size };
  };
  const at = best.size;
  if (best.faces !== detail && best.faces < 2 * detail && !rolled) tried(at);
  // Rounded edges with a strip fewer, one after another: a corner between them then takes fewer too.
  const strips = new Map();
  for (const face of best.strips.values()) strips.set(face, (strips.get(face) || 0) + 1);
  const fewer = new Map(strips);
  for (const [face, count] of strips) {
    if (best.faces === detail || best.faces > 2 * detail || rolled) break;
    if (count < 2) continue;
    fewer.set(face, count - 1);
    tried(at, fewer);
  }
  // Strips are not parted like triangles: where it has too few faces, its strips are more, in
  // proportion; and fewer too, where there is nothing else to take from.
  for (let i = 0; i < 6 && (rolled ? best.faces !== detail : best.faces < detail) && best.strips.size; i++) {
    const was = best.faces;
    const now = new Map();
    for (const face of best.strips.values()) now.set(face, (now.get(face) || 0) + 1);
    const all = [...now.values()].reduce((sum, count) => sum + count, 0);
    let [part, given] = [0, 0];
    for (const [face, count] of now) {
      part += (count * (detail - was)) / all;
      now.set(face, Math.max(1, count + Math.round(part) - given));
      given = Math.round(part);
    }
    tried(best.size, now);
    if (best.faces === was) break;
  }
  if (best.faces !== detail && under) tried(under.size);
  if (best.faces !== detail && under) tried(under.size, null, true);
  // Triangles a little larger or smaller come to another layout, which may have the number.
  for (const by of [1.12, 0.89, 1.25, 0.8, 1.4, 0.7]) if (best.faces !== detail && best.faces < 2 * detail) tried(at * by, null, by < 1);
  return best;
}

// ---------- Walls inside facets ----------

const SHALLOW = Math.cos((45 * Math.PI) / 180); // faces beside the open one at less than this slope to it are nearly level with it
export const LIP = 0.2; // of the wall: the least left of the open face along an edge with one of those

// The shortest move d of a corner with dot(n, d) = h for every plane { n, h } of on, and no more
// than h for every one of under: past a wall's thickness behind each facet. null where none is.
export function moveBehind(on, under) {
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
    if (d && (!best || len(d) < len(best)) && under.every(({ n, h }) => dot(n, d) <= h + 1e-5 + 3e-4 * Math.abs(h))) best = d; // two planes nearly one are met as one
    if (planes.length === on.length + 3) return;
    for (let i = from; i < under.length; i++) look([...planes, under[i]], i + 1);
  };
  look(on, 0);
  return best;
}

// All that is within a wall behind some facets ({ P, F }, as lowPolyFace gives them), as a closed
// mesh, going on past their rim by beyond in the planes of those there; null where walls that thick
// do not fit behind them.
export function behindLayer({ P, F }, wall, beyond) {
  const N = F.map((t) => unit(areaOf(...t.map((v) => P[v]))));
  const ways = new Map(); // a side of a triangle, the way it runs -> the triangle
  F.forEach((t, i) => t.forEach((a, k) => ways.set(a * SPAN + t[(k + 1) % 3], i)));
  const out = new Map(); // a corner on the rim -> the ways out across its two sides there
  const rim = [];
  for (const [way, i] of ways) {
    const [a, b] = endsOf(way);
    if (ways.has(b * SPAN + a)) continue;
    rim.push([a, b]);
    const across = unit(cross(sub(P[b], P[a]), N[i]));
    for (const v of [a, b]) out.set(v, [...(out.get(v) || []), across]);
  }
  const points = P.slice();
  const past = new Map();
  for (const [v, list] of out) {
    const sum = list.reduce(add, [0, 0, 0]);
    past.set(v, points.push(add(P[v], mul(sum, Math.min(beyond / Math.max(0.2, dot(sum, list[0])), (3 * beyond) / Math.max(1e-6, len(sum)))))) - 1);
  }
  const front = [...F, ...rim.flatMap(([a, b]) => [[b, a, past.get(a)], [b, past.get(a), past.get(b)]])];
  const planes = points.map(() => []);
  for (const t of front) {
    const n = areaOf(...t.map((v) => points[v]));
    if (!(len(n) > 1e-9)) return null;
    for (const v of t) if (!planes[v].some((one) => dot(one.n, unit(n)) > 1 - 1e-9)) planes[v].push({ n: unit(n), h: -wall });
  }
  const behind = points.map((p, v) => { const d = planes[v].length ? moveBehind([], planes[v]) : [0, 0, 0]; return d && add(p, d); });
  if (behind.some((p) => !p)) return null;
  if (front.some((t) => dot(areaOf(...t.map((v) => behind[v])), areaOf(...t.map((v) => points[v]))) <= 0)) return null;
  const all = [...points, ...behind];
  const far = points.length;
  const faces = [...front, ...front.map(([a, b, c]) => [a + far, c + far, b + far]), ...rim.flatMap(([a, b]) => {
    const [x, y] = [past.get(a), past.get(b)];
    return [[y, x, x + far], [y, x + far, y + far]];
  })];
  const at = new Map();
  const used = [];
  const named = faces.map((t) => t.map((v) => { if (!at.has(v)) at.set(v, used.push(all[v]) - 1); return at.get(v); }));
  return crossesItself({ P: used, F: named }) ? null : { positions: used.flat(), indices: named.flat() };
}

// A closed mesh of flat faces (as lowPoly's) as walls inside its surface, open at one face: the
// mesh of the walls, or null where walls that thick do not fit. Facets moved in by a wall do not
// meet again at corners that more than three share, so the corners are moved instead, each to a
// wall or more behind every face round it, and the same triangles drawn between them.
// lips: walls thinner than asked along the opening will do where it cannot be moved in by all of one.
// open null: the hollow in such walls with no opening.
export function facetWalls(mesh, open, wall, lips = true) {
  const surface = surfaceOf(mesh);
  if (![...surface.flat.values()].every(Boolean)) return null;
  return anyWalls(surface, open, wall, open === null, lips);
}

// A closed mesh with its curved faces in even triangles, as large as suits how they curve, or finer
// times smaller, and its flat ones as they are: as it is given, with the flat faces named as they were.
export function evenMesh(mesh, finer = 1) {
  const surface = surfaceOf(mesh);
  const curved = [...surface.flat.keys()].filter((g) => !surface.flat.get(g));
  if (!curved.length) return mesh;
  const made = eachRemeshed({ ...surface, beyond: new Map() }, new Map(curved.map((g) => [g, null])), finer);
  return { positions: made.P.flat(), indices: made.F.flat(), faceOf: made.group };
}

// The hollow inside such walls, for a mesh that may have curved faces too, open at a flat one: each
// triangle of theirs is taken for a facet. As facetWalls gives the walls, or null.
export function facetHollow(mesh, open, wall, lips = true) {
  const surface = surfaceOf(mesh);
  if (!surface.flat.get(open)) return null;
  let next = Math.max(...surface.flat.keys()) + 1;
  const group = surface.group.map((g) => (surface.flat.get(g) ? g : next++));
  const parted = { ...surface, group };
  return anyWalls(parted, open, wall, true, lips);
}

// Walls behind the facets of a surface, the first of the ways of making them (wallsIn) that works.
// First with all of a wall along the opening too, which a facet of a ball, say, may be too small for.
function anyWalls(surface, open, wall, inside = false, lips = true) {
  for (const full of lips ? [true, false] : [true]) for (const all of [false, true]) for (const lipped of [false, true]) {
    const out = wallsIn(surface, open, wall, { lipped, inside, all, full });
    if (out) return out;
  }
  return null;
}

// lipped: the open face keeps a lip along every edge another face rises from, as it does along one
// with a face nearly level with it. The opening otherwise reaches in behind such an edge, which can
// take it through a wall.
// inside: the hollow alone is wanted.
// nearby: planes that corners are to be behind besides those of the faces round them, as a Map of a
// corner to a list of { n, h }, found where walls came out too thin.
// all: where walls turn a facet over, the inner corners of all three of its corners become one, as round
// a point; otherwise those of its shortest side, as a strip narrower than they leave room for needs.
// full: a lip is as wide as a wall, as its edge is the nearest of the face beside; otherwise it may be narrower.
function wallsIn({ P, F, group }, open, wall, { lipped, inside, all, full }, nearby = new Map()) {
  const faces = new Map(); // n: the way out; count: its triangles
  F.forEach((t, i) => {
    const face = faces.get(group[i]) || { n: [0, 0, 0], count: 0 };
    faces.set(group[i], { n: add(face.n, areaOf(...t.map((v) => P[v]))), count: face.count + 1 });
  });
  for (const face of faces.values()) face.n = unit(face.n);
  const out = faces.get(open)?.n;
  if ((!out && open !== null) || faces.size < 2) return null;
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
      const h = straight ? -wall / side : -wall * (full ? 1 : Math.max(LIP, Math.abs(side) / (1 + level)));
      borders[a].push({ n, h, straight });
      borders[b].push({ n, h, straight });
    });
  });

  // Where each corner goes: inner, and for one of the open face, rim, where the opening has it.
  const inner = [];
  const rim = new Map();
  for (let v = 0; v < P.length; v++) {
    const behind = (g) => ({ n: faces.get(g).n, h: -wall, whole: faces.get(g).count > 1 });
    const beside = [...[...round[v]].filter((g) => g !== open).map(behind), ...(nearby.get(v) || [])];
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
      // All of a wall in, the inner corner too: the ledge from there to the opening would else cut across it.
      else if ((d = moved([], [...beside, behind(open), ...(full ? borders[v].filter(({ straight }) => !straight) : [])]))) {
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
    if (i === (all ? 12 : 40)) return null;
    const joined = new Set();
    for (const t of F.filter(turned)) {
      if (!whole(t)) continue;
      // The shortest of its sides goes: a long one's two ends would take all it is beside with them.
      const [a, b] = [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].reduce((x, y) => (dist(inner[y[0]], inner[y[1]]) < dist(inner[x[0]], inner[x[1]]) ? y : x));
      const [to, ...others] = new Set((all ? t : [a, b]).map((v) => one[v]));
      one.forEach((w, v) => { if (others.includes(w)) one[v] = to; });
      joined.add(to);
    }
    for (const to of new Set([...joined].map((v) => one[v]))) {
      const own = one.flatMap((w, v) => (w === to ? [v] : []));
      const behind = new Map(); // a face round them -> the plane a wall behind it
      const at = mul(own.reduce((sum, v) => add(sum, inner[v]), [0, 0, 0]), 1 / own.length);
      for (const v of own) for (const g of round[v]) behind.set(g, { n: faces.get(g).n, h: dot(faces.get(g).n, sub(P[v], at)) - wall });
      // Where the inner faces run on to the open face, the opening's corners join in its plane.
      const level = own.filter((v) => round[v].has(open));
      if (behind.size > MOST_JOINED || (all && level.length) || level.some((v) => dist(rim.get(v), inner[v]) >= SAME)) return null;
      behind.delete(open);
      const d = moveBehind(level.length ? [{ n: out, h: dot(out, sub(P[level[0]], at)) }] : [], [...behind.values()]);
      if (!d) return null;
      for (const v of own) inner[v] = add(at, d);
      for (const v of level) rim.set(v, inner[v]);
    }
  }
  if ((out && !F.some((t, i) => group[i] === open && whole(t))) || F.filter(whole).length < 4) return null; // nothing left of the hollow
  if (F.some((t, i) => group[i] === open && whole(t) && dot(areaOf(...t.map((v) => rim.get(v))), out) <= 0)) return null;

  const points = [...P, ...inner];
  const rimAt = new Map();
  for (const [v, p] of rim) rimAt.set(v, dist(p, inner[v]) < SAME ? P.length + one[v] : points.push(p) - 1);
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
    const [ra, rb, ia, ib] = [rimAt.get(a), rimAt.get(b), one[a] + P.length, one[b] + P.length];
    walls.push([a, b, rb]);
    if (ra !== rb) walls.push([a, rb, ra]);
    if (rb !== ib) walls.push([ra, rb, ib]);
    if (ra !== ia && ia !== ib) walls.push([ra, ib, ia]);
  }

  if (inside) {
    // What is inside, turned the other way round, closed by the opening.
    walls.splice(0, walls.length, ...[...sided.values()].map(([a, b, c]) => [a, c, b]));
    F.forEach((t, i) => { if (group[i] === open && new Set(t.map((v) => rimAt.get(v))).size === 3) walls.push(t.map((v) => rimAt.get(v))); });
    for (const side of outline) {
      const [low, high] = endsOf(Math.floor(side / 2));
      const [a, b] = side % 2 ? [high, low] : [low, high];
      const [ra, rb, ia, ib] = [rimAt.get(a), rimAt.get(b), one[a] + P.length, one[b] + P.length];
      if (rb !== ib) walls.push([ra, ib, rb]);
      if (ra !== ia && ia !== ib) walls.push([ra, ia, ib]);
    }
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
  if (!apart(inner, P)) {
    // A corner too near a face that is not round it goes behind that too.
    const more = new Map(nearby);
    let added = false;
    inner.forEach((p, v) => F.forEach((t, i) => {
      if (group[i] === open || round[v].has(group[i]) || dist(p, onTriangle(p, ...t.map((w) => P[w]))) > wall * 0.98) return;
      const { n } = faces.get(group[i]);
      const plane = { n, h: dot(n, sub(P[t[0]], P[v])) - wall, whole: false };
      if (plane.h > 0 || (more.get(v) || []).some((one) => dot(one.n, n) > 1 - 1e-9)) return;
      more.set(v, [...(more.get(v) || []), plane]);
      added = true;
    }));
    return added && more.size < 40 ? wallsIn({ P, F, group }, open, wall, { lipped, inside, all, full }, more) : null;
  }
  if (!apart(P, inner)) return null;
  // Nor is the side of the opening, between its corners too: a face that slants over it can be nearer there.
  if (full && !inside && !apart([...outline].flatMap((side) => {
    const [a, b] = endsOf(Math.floor(side / 2)).map((v) => rim.get(v));
    return Array.from({ length: 9 }, (_, i) => add(a, mul(sub(b, a), i / 8)));
  }), P)) return null;
  const at = new Map();
  const used = [];
  const indices = walls.map((t) => t.map((v) => {
    if (!at.has(v)) at.set(v, used.push(points[v]) - 1);
    return at.get(v);
  }));
  return crossesItself({ P: used, F: indices }) ? null : { positions: used.flat(), indices: indices.flat() };
}
