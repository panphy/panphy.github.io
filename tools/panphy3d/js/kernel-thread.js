/* PanPhy3D kernel: the faces of a screw thread. Each is a stretch of a cross-section twisted as it
   rises, which the kernel fills with some ten thousand triangles a turn; but such a face runs
   straight from its root to its crest, so triangles from one edge to the other are as true with a
   few hundred. Part of kernel-core.js. */

import { add, cross, dot, len, mul, sub, unit } from './geom.js?v=20261227b';
import { openSides, uncollapsed, unfolded } from './mesh-simplify.js?v=20261227b';
import { stepsRound } from './sweep.js?v=20261227b';
import { TAU, tuple } from './kernel-base.js?v=20261227b';

const TRUE_TO = 5e-3; // how far a face may stray from a thread's side, in millimeters
const SAME_CORNER = 1e-3; // the ends of edges this near are one corner

// Where a point is about a thread's axis: [angle, height, distance out].
const about = ({ o, x, y, n }, p) => {
  const d = sub(p, o);
  const [a, b] = [dot(d, x), dot(d, y)];
  return [Math.atan2(b, a), dot(d, n), Math.hypot(a, b)];
};
const near = (angle, to) => angle + TAU * Math.round((to - angle) / TAU);

// The triangles of a thread's side from the closed line round it (points in order), joining its two
// edges at each angle: { indices, normals }, or null where the line does not go once out and back
// round the axis. thread: as threadOf gives it. step: the widest angle a triangle may take.
export function threadStrip(line, thread, step) {
  const n = line.length;
  const flat = [];
  for (let i = 0; i < n; i++) {
    const [angle, z] = about(thread, line[i]);
    flat.push([i ? near(angle, flat[i - 1][0]) : angle, z]);
  }
  if (n < 3 || Math.abs(near(flat[0][0], flat[n - 1][0]) - flat[0][0]) > 1e-9) return null; // it goes round the axis
  let [first, last] = [0, 0];
  flat.forEach(([angle], i) => {
    if (angle < flat[first][0]) first = i;
    if (angle > flat[last][0]) last = i;
  });
  const walk = (way) => {
    const out = [first];
    while (out[out.length - 1] !== last) out.push((out[out.length - 1] + way + n) % n);
    return out;
  };
  const [ahead, behind] = [walk(1), walk(-1)];
  for (const side of [ahead, behind]) for (let i = 1; i < side.length; i++) if (flat[side[i]][0] < flat[side[i - 1]][0] - 1e-5) return null;
  const indices = [];
  let turned = 0; // which way the triangles go round
  let good = true;
  const put = (a, b, c) => {
    if (a === b || b === c || c === a) return;
    const [p, q, s] = [flat[a], flat[b], flat[c]];
    const area = ((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]));
    if (Math.abs(area) > 1e-7) {
      if (turned && Math.sign(area) !== turned) good = false;
      turned ||= Math.sign(area);
    }
    if (Math.max(p[0], q[0], s[0]) - Math.min(p[0], q[0], s[0]) > 3 * step) good = false;
    indices.push(a, b, c);
  };
  let [i, j] = [0, 0];
  while (good && (i + 1 < ahead.length || j + 1 < behind.length)) {
    const go = j + 1 >= behind.length || (i + 1 < ahead.length && flat[ahead[i + 1]][0] <= flat[behind[j + 1]][0]);
    if (go) put(ahead[i], ahead[++i], behind[j]);
    else put(ahead[i], behind[j + 1], behind[j++]);
  }
  if (!good || !turned) return null;
  // Counterclockwise in angle and height faces away from the axis.
  if (turned !== thread.out) for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
  return indices;
}

export function threadParts(kernel) {
  const { r, kernelMesh, widestTurn } = kernel;

  // The thread a face is a side of: { o, x, y, n, k, slope, out }, or null. o and n are its axis,
  // which it rises k along for each radian it turns; slope: how much further out it is for each millimeter up; out: 1
  // where it faces away from the axis, -1 where it faces it.
  function threadOf(face) {
    if (String(face.geomType) !== 'BSPLINE_SURFACE') return null;
    const oc = r.getOC();
    const one = oc.TopoDS.Face(face.wrapped);
    const surface = new oc.BRepAdaptor_Surface(one, true);
    const [p, du, dv] = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
    try {
      const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
      if (![u0, u1, v0, v1].every(Number.isFinite)) return null;
      const at = (f, g) => {
        surface.D1(u0 + (u1 - u0) * f, v0 + (v1 - v0) * g, p, du, dv);
        return [p.X(), p.Y(), p.Z()];
      };
      // Four points up the middle, evenly spaced along a helix: the bends between them point at its axis.
      const h = [0, 1, 2, 3].map((i) => at(0.5, i / 3));
      const [d0, d1, d2] = [sub(h[1], h[0]), sub(h[2], h[1]), sub(h[3], h[2])];
      const [b1, b2] = [sub(d1, d0), sub(d2, d1)];
      const across = cross(b1, b2);
      if (len(b1) < 1e-4 || len(across) < 1e-3 * len(b1) * len(b2)) return null;
      const n = unit(across);
      const turn = Math.atan2(len(across), dot(b1, b2));
      const k = dot(d0, n) / turn;
      if (Math.abs(k) < 1e-3) return null;
      const reach = len(b1) / (4 * Math.sin(turn / 2) ** 2);
      const o = add(h[1], mul(unit(b1), reach));
      const x = mul(unit(b1), -1);
      const thread = { o, x, y: cross(n, x), n, k };
      const period = TAU * Math.abs(k);
      const rows = [0, 0.25, 0.5, 0.75, 1].map((f) => [0, 0.3, 0.7, 1].map((g) => {
        const [angle, z, rho] = about(thread, at(f, g));
        return [z - k * angle, rho];
      }));
      // How far up from the middle line each line along the helix is.
      const middle = rows[2][0][0];
      const up = (w, to) => w + period * Math.round((to - w) / period);
      const lines = [];
      for (let i = 0; i < rows.length; i++) {
        const w = up(rows[i][0][0], middle);
        for (const [other, rho] of rows[i]) if (Math.abs(up(other, w) - w) > TRUE_TO || Math.abs(rho - rows[i][0][1]) > TRUE_TO) return null;
        lines.push([w, rows[i][0][1]]);
      }
      const [low, high] = [lines[1], lines[3]]; // the ends may be half a turn away, on either side
      const slope = Math.abs(high[0] - low[0]) > 1e-6 ? (high[1] - low[1]) / (high[0] - low[0]) : NaN;
      if (!Number.isFinite(slope)) return null;
      for (const [w, rho] of lines) {
        const off = [w, w - period, w + period].map((value) => Math.abs(low[1] + slope * (value - low[0]) - rho));
        if (Math.min(...off) > TRUE_TO) return null;
      }
      const middlePoint = at(0.5, 0.5);
      const away = sub(middlePoint, o);
      const facing = dot(cross([du.X(), du.Y(), du.Z()], [dv.X(), dv.Y(), dv.Z()]), sub(away, mul(n, dot(away, n))));
      const reversed = one.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED;
      const rhos = lines.map((one) => one[1]);
      return facing ? { ...thread, slope, low: Math.min(...rhos), deep: Math.max(...rhos) - Math.min(...rhos), out: Math.sign(facing) * (reversed ? -1 : 1) } : null;
    } catch {
      return null;
    } finally {
      for (const temp of [p, du, dv, surface, one]) temp.delete();
    }
  }

  // Which way the thread faces at a point of it (of length 1).
  function threadNormal(thread, point) {
    const { o, n, k, slope, out } = thread;
    const away = sub(point, o);
    const flat = sub(away, mul(n, dot(away, n)));
    const rho = len(flat);
    const radial = mul(flat, 1 / rho);
    // Its distance out grows by slope for each millimeter up, and so falls by slope * k for each radian round.
    return mul(unit(add(radial, add(mul(n, -slope), mul(cross(n, radial), (slope * k) / rho)))), out);
  }

  // The closed line round a face from the lines along its edges, or null where that is not one line.
  function lineRound(lines) {
    const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    const rest = lines.filter((line) => line.length > 2 || (line.length === 2 && !same(line[0], line[1])));
    if (!rest.length) return null;
    const out = [...rest.shift()];
    while (rest.length) {
      const end = out[out.length - 1];
      const i = rest.findIndex((line) => same(line[0], end) || same(line[line.length - 1], end));
      if (i < 0) return null;
      const [next] = rest.splice(i, 1);
      out.push(...(same(next[0], end) ? next : [...next].reverse()).slice(1));
    }
    if (!same(out[0], out[out.length - 1])) return null;
    out.pop();
    return out;
  }

  const stepOf = (thread, edge, { tolerance, angularTolerance }) => {
    const rho = Math.max(...[0, 0.5, 1].map((f) => about(thread, tuple(edge.pointAt(f)))[2]));
    return TAU / stepsRound(rho, { tolerance, angle: angularTolerance });
  };

  // The widest step at which triangles from root to crest keep to the threads' sides: these turn as
  // they go out, the more the deeper and steeper they are.
  const widest = (threads, { tolerance }) => Math.min(...threads.map(({ deep, slope, k, low }) => {
    const lean = Math.abs((slope * k) / low);
    return deep * lean > 1e-9 ? (2 * tolerance) / (deep * lean) : TAU;
  }));

  // An edge between two sides of a thread, in steps no wider than the settings allow, or than most.
  function stepped(edge, thread, setting, most) {
    let round = 0;
    let last = null;
    for (let i = 0; i <= 24; i++) {
      const [angle] = about(thread, tuple(edge.pointAt(i / 24)));
      if (last !== null) round += Math.abs(near(angle, last) - last);
      last = angle;
    }
    const count = Math.max(1, Math.ceil(round / Math.max(0.02, Math.min(most, stepOf(thread, edge, setting))) - 1e-6));
    return Array.from({ length: count + 1 }, (_, i) => tuple(edge.pointAt(i / count)));
  }

  // A closed shape's triangles, as meshAt gives them, with the sides of its threads made here and
  // only the rest by the kernel; or null where it has no thread, or its mesh would not close
  // (setting.near: as openSides takes it).
  function threadMesh(shape, setting, faces, turns) {
    const all = r.cast(shape).faces;
    const threads = all.map(threadOf);
    if (!threads.some(Boolean)) return null;
    const oc = r.getOC();
    const others = all.flatMap((_, f) => (threads[f] ? [] : [f]));
    if (!others.length) return null;
    const compound = new oc.TopoDS_Compound();
    const builder = new oc.TopoDS_Builder();
    try {
      builder.MakeCompound(compound);
      for (const f of others) builder.Add(compound, all[f].wrapped);
      const mesh = kernelMesh(compound, setting, true, turns);
      const most = widest(threads.filter(Boolean), setting);
      const lines = kernelLines(compound, setting);
      // The lines come out a rounding error away from the triangles' own corners, which they are put on.
      const spots = new Map();
      const spot = (p, by = [0, 0, 0]) => p.map((value, i) => Math.round(value * 1e4) + by[i]).join();
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const p = [...mesh.positions.subarray(i, i + 3)];
        spots.set(spot(p), p);
      }
      const AROUND = [0, 1, -1].flatMap((i) => [0, 1, -1].flatMap((j) => [0, 1, -1].map((k) => [i, j, k])));
      const onMesh = (p) => {
        for (const by of AROUND) if (spots.has(spot(p, by))) return spots.get(spot(p, by));
        return p;
      };
      const corners = [];
      const corner = (p) => {
        const known = corners.find((q) => Math.abs(q[0] - p[0]) < SAME_CORNER && Math.abs(q[1] - p[1]) < SAME_CORNER && Math.abs(q[2] - p[2]) < SAME_CORNER);
        if (!known) corners.push(p);
        return known || p;
      };
      for (const line of lines.values()) for (const p of [line[0], line[line.length - 1]]) corner(onMesh(p));
      const sides = new Map(); // edge hash -> { edge, line }
      const positions = [mesh.positions];
      const indices = [mesh.indices];
      const faceOf = [mesh.faceOf.map((f) => (f < 0 ? -1 : others[f]))];
      let count = mesh.positions.length / 3;
      let turn = mesh.turn;
      for (let f = 0; f < all.length; f++) {
        const thread = threads[f];
        if (!thread) continue;
        let step = 0;
        const round = [];
        for (const edge of all[f].edges) {
          const hash = edge.hashCode;
          let side = sides.get(hash);
          if (side && !side.edge.isSame(edge)) return null;
          if (!side) {
            const points = (lines.has(hash) ? lines.get(hash).map(onMesh) : stepped(edge, thread, setting, most).map((p) => p.map(Math.fround)));
            if (points.length < 2) return null;
            points[0] = corner(points[0]);
            points[points.length - 1] = corner(points[points.length - 1]);
            sides.set(hash, (side = { edge, line: points }));
          }
          round.push(side.line);
          step = Math.max(step, stepOf(thread, edge, setting));
        }
        const line = lineRound(round);
        const strip = line && threadStrip(line, thread, step);
        if (!strip) return null;
        positions.push(Float32Array.from(line.flat()));
        indices.push(Uint32Array.from(strip, (i) => i + count));
        faceOf.push(new Int32Array(strip.length / 3).fill(f));
        count += line.length;
        if (turns) turn = Math.min(turn, widestTurn(Float32Array.from(line.flatMap((p) => threadNormal(thread, p))), strip));
      }
      const joined = (Kind, lists) => {
        const out = new Kind(lists.reduce((sum, list) => sum + list.length, 0));
        let at = 0;
        for (const list of lists) { out.set(list, at); at += list.length; }
        return out;
      };
      // Where a thread is cut, a triangle of its side can have three corners in a row on the cut, and so can
      // one of the cut's own, at its back.
      const out = unfolded({ positions: joined(Float32Array, positions), indices: joined(Uint32Array, indices), ...(faces ? { faceOf: joined(Int32Array, faceOf) } : {}), ...(turns ? { turn } : {}) });
      return openSides(uncollapsed(out), setting.near) ? null : out;
    } catch {
      return null;
    } finally {
      builder.delete();
      compound.delete();
    }
  }

  // The kernel's lines along the edges of a shape it has just triangulated: edge hash -> points.
  function kernelLines(shape, { tolerance, angularTolerance }) {
    const oc = r.getOC();
    const raw = oc.ReplicadEdgeMeshExtractor.extract(shape, tolerance, angularTolerance);
    try {
      const buffer = oc.wasmMemory.buffer;
      const lines = new Float32Array(buffer, raw.getLinesPtr() >>> 0, raw.getLinesSize());
      const groups = new Int32Array(buffer, raw.getEdgeGroupsPtr() >>> 0, raw.getEdgeGroupsSize());
      const out = new Map();
      for (let g = 0; g < groups.length; g += 3) {
        const [start, count] = [groups[g], groups[g + 1]];
        if (count < 2) continue;
        const point = (i) => [...lines.subarray((start + i) * 3, (start + i) * 3 + 3)];
        out.set(groups[g + 2], [point(0), ...Array.from({ length: count / 2 }, (_, i) => point(i * 2 + 1))]);
      }
      return out;
    } finally {
      raw.delete();
    }
  }

  // The round hole or post that the end of a thread stands for: where every edge of an outline is
  // shared with a side of one thread square to the plane, its axis (o, n), and how near and far from it the thread comes.
  function threadRim(shape, wire, target) {
    let found = null;
    let [low, high] = [Infinity, 0];
    const beside = new Map();
    for (const face of shape.faces) if (!face.isSame(target)) for (const edge of face.edges) beside.set(edge.hashCode, face);
    for (const edge of wire.edges) {
      const face = beside.get(edge.hashCode);
      const thread = face && threadOf(face);
      if (!thread) return null;
      if (found && (Math.abs(dot(found.n, thread.n)) < 1 - 1e-6 || len(cross(sub(thread.o, found.o), found.n)) > 0.01)) return null;
      found ||= thread;
      for (let i = 0; i <= 16; i++) {
        const [, , rho] = about(found, tuple(edge.pointAt(i / 16)));
        [low, high] = [Math.min(low, rho), Math.max(high, rho)];
      }
    }
    return found && { o: found.o, n: found.n, low, high };
  }

  return { threadOf, threadNormal, threadMesh, threadRim, lineRound, stepped, stepOf, widest };
}
