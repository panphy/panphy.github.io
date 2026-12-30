/* PanPhy3D kernel: display meshes: the triangles, faces and edges a shape is shown and picked by,
   evened where a curved face needs it, and the closed mesh of an export. Part of kernel-core.js. */

import { add, box2d, cross, dot, fillRegion, len, mul, sub, unit } from './geom.js?v=20261230a';
import { borderLine, bordersOf, faceMesh, locate, normalAt, reachOf, spanAt } from './sweep.js?v=20261230a';
import { threadStrip } from './kernel-thread.js?v=20261230a';
import { mended, openSides, readStl, stlBytes, uncollapsed, unfolded } from './mesh-simplify.js?v=20261230a';
import { DISPLAY, FREE_FACES, TIGHT } from './kernel-base.js?v=20261230a';

// The settings an export is tried at, in turn, until its mesh is closed (see closedMesh).
export const EXPORT = [
  { tolerance: 0.02, angularTolerance: 0.1 },
  { tolerance: 0.02, angularTolerance: 0.12 },
  { tolerance: 0.02, angularTolerance: 0.2 },
  { tolerance: 0.03, angularTolerance: 0.2 },
  { tolerance: 0.05, angularTolerance: 0.2 },
  // Coarser, for the few solids whose mesh none of those closes (a round meeting a flat cut on a slim
  // post). Not 0.03 with 0.08: the mesher can work at that for good.
  { tolerance: 0.03, angularTolerance: 0.5 },
  { tolerance: 0.05, angularTolerance: 0.3 },
  { tolerance: 0.1, angularTolerance: 0.3 }
];

// An object shown with more triangles than this starts at the third: its many small rounds or threads
// would each be cut finer than the tolerance asks, as 225 rounded holes were into 3.7 million triangles.
const HEAVY = 20000;

const THREAD_STEPS = { tolerance: 0.02, angularTolerance: 0.2 }; // along the edges of a thread as shown, as a sweep's are

export function meshParts(kernel) {
  const { r, shapes, get, tidy, volumeOf, meshVolume, rounded, exactBox, HASH_MAX, meshAt, movedPoint, turnedWay, wayBack, sampled, threadOf, threadNormal, lineRound, stepped, stepOf, widest } = kernel;

  const faceCache = new Map(); // hash -> [{ local, hash, refs, positions, normals, indices, reversed, reach }]
  const edgeCache = new Map(); // hash -> [{ local, hash, refs, points }]
  const shown = new Map(); // a shape's key -> what it shows: { entries, bounds, hint, volume }
  const made = { drawn: 0, meshed: 0, evened: 0 }; // faces drawn from a sweep, triangulated by the kernel, and of those filled again (evened)

  function entryFor(cache, shape) {
    const oc = r.getOC();
    kernel.nowhere ||= new oc.TopLoc_Location();
    const local = shape.Located(kernel.nowhere, false);
    const hash = oc.ReplicadShapeHasher.HashCode(local, HASH_MAX);
    let list = cache.get(hash);
    if (!list) cache.set(hash, (list = []));
    let entry = list.find((one) => one.local.IsPartner(local));
    if (entry) local.delete();
    else {
      entry = { local, hash, refs: 0, list };
      list.push(entry);
    }
    return entry;
  }

  function forget(entry) {
    entry.list.splice(entry.list.indexOf(entry), 1);
    try { entry.local.delete(); } catch { /* already released */ }
  }

  // A shape that is shown no longer holds on to its faces and edges.
  function release(key) {
    const held = shown.get(key);
    shown.delete(key);
    for (const entry of (held && held.entries) || []) if (--entry.refs <= 0) forget(entry);
  }

  const reversedIn = (shape) => shape.Orientation() === r.getOC().TopAbs_Orientation.TopAbs_REVERSED;

  // Where a shape is, from where it was made: the rows of a matrix, [xx, xy, xz, x, ...], or null
  // where it has not moved.
  function placeOf(shape) {
    const loc = shape.Location();
    try {
      if (loc.IsIdentity()) return null;
      const trsf = loc.Transformation();
      const m = rowsOf(trsf);
      trsf.delete();
      return m;
    } finally {
      loc.delete();
    }
  }
  function rowsOf(trsf) {
    const m = [];
    for (let i = 1; i <= 3; i++) for (let j = 1; j <= 4; j++) m.push(trsf.Value(i, j));
    return m;
  }
  // Fine triangles for printing, { positions, indices }. At some settings the kernel leaves out a
  // face of a complicated solid, or a few of a face's triangles, and says nothing: the file would
  // have a hole. Other settings close it, so they are tried until one does; if none does, the
  // mesh with the fewest open sides is the one given, mended as far as it can be.
  // want: the volume the shape is shown with, where it is known. The kernel's mesher cut the side of
  // a cone whose point had moved twice with a triangle through the inside, at every setting, as the
  // shape was made; the same shape read back meshed true. So triangles that enclose a volume far
  // from the one shown are made again from the shape read back, and the nearer kept. The one shown can be
  // out itself (a bar round a side twisted twice round): the kernel's own volume will do as well.
  // heavy: whether it is shown with many triangles (HEAVY).
  // far: set on a mesh that is still not the shape, by its volume or by a face it does not cover.
  const FAR = 0.015; // of the volume
  // Triangles that keep to a round face as near as asked still leave a little out all over it, and of a thin
  // slice of a ball that is more. The most they can, in millimeters of thickness: a chord leaves out two
  // thirds of its greatest distance from its arc. They cover the whole of the shape all the same.
  const LEFT_OUT = (2 / 3) * EXPORT[0].tolerance;
  function fineMesh(shape, want = null, faces = false, heavy = false) {
    const free = r.cast(shape).faces.some((face) => FREE_FACES.includes(String(face.geomType)));
    const mesh = closedMesh(shape, faces, free, heavy);
    let own = null; // the kernel's volume, once it is asked for
    const off = (one) => {
      const volume = Math.abs(meshVolume(one.positions, one.indices));
      const miss = (from) => Math.abs(volume - Math.abs(from)) / Math.abs(from);
      if (!(Math.abs(want) > TIGHT) || miss(want) <= FAR) return 0;
      own ??= r.measureVolume(r.cast(shape));
      if (Math.abs(own) > TIGHT && miss(own) <= FAR) return 0;
      const area = meshArea(one.positions, one.indices);
      const thin = [want, own].some((from) => Math.abs(volume - Math.abs(from)) <= LEFT_OUT * area);
      return thin && area > 0.995 * r.measureArea(r.cast(shape)) ? 0 : miss(want);
    };
    const told = ({ short, ...one }, far) => (short || far ? { ...one, far: true } : one);
    const miss = off(mesh);
    if (!miss) return told(mesh, false);
    const copy = r.deserializeShape(r.cast(shape).serialize());
    try {
      const again = closedMesh(copy.wrapped, faces, false, heavy);
      const less = off(again);
      return again.open <= mesh.open && less < miss ? told(again, less > 0) : told(mesh, true);
    } finally {
      copy.delete();
    }
  }
  // evenly: on a free face the kernel can lay one triangle across a wide turn, a quarter of a millimeter
  // inside the surface of a loft 36 mm across, at one setting and not at the next. Where one does, finer
  // settings are tried, and the mesh whose triangles turn least is kept.
  const FINER = [{ tolerance: 0.01, angularTolerance: 0.1 }, { tolerance: 0.005, angularTolerance: 0.1 }];
  const WIDE = Math.cos(0.25);
  const MANY_TRIANGLES = 30000; // a mesh of more is fine all over, and takes seconds to make finer
  // short: how many faces the triangles do not cover, where filling them again (covered) failed.
  function closedMesh(shape, faces = false, evenly = false, heavy = false) {
    let best = null;
    const settings = heavy ? [...EXPORT.slice(2), ...EXPORT.slice(0, 2)] : EXPORT;
    const round = roundFaces(shape);
    const meshed = (setting, turns = false) => {
      const raw = meshAt(shape, setting, faces || round.length > 0, turns);
      if (!round.length) return { raw, mesh: unfolded(uncollapsed(raw)), filled: 0, short: 0 };
      const { mesh, filled, short } = covered(raw, round, setting);
      if (!faces) delete mesh.faceOf;
      return { raw, mesh: unfolded(uncollapsed(mesh)), filled, short };
    };
    if (evenly) {
      for (const setting of [settings[0], ...FINER]) {
        const { raw, mesh, filled, short } = meshed(setting, true);
        if (!short && !openSides(mesh) && (!best || filled || raw.turn > best.turn + 0.003)) best = { ...mesh, open: 0, turn: raw.turn };
        // The turn is that of the triangles that were replaced, so a face filled again ends the search too.
        if (best && (filled || best.turn > WIDE)) break;
        if (raw.indices.length > 3 * MANY_TRIANGLES) break;
      }
      if (best) return best;
    }
    for (const setting of settings) {
      const { mesh, short } = meshed(setting);
      const open = openSides(mesh);
      if (!best || open < best.open || (open === best.open && short < (best.short || 0))) best = { ...mesh, open, ...(short ? { short } : {}) };
      if (!open && !short) break;
    }
    if (!best.open) return best;
    // What is still open may be no more than hairline gaps, which are filled.
    const { positions, indices } = mended(readStl(stlBytes(best)));
    const filled = { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
    const open = openSides(filled);
    return open < best.open ? { ...filled, open, ...(best.short ? { short: best.short } : {}) } : best;
  }
  // The faces of a shape that bend freely and go all the way round to meet themselves, as the side of a
  // round bar swept round a twisted solid does: [{ f, face, area }], f their place among its faces.
  // The kernel's mesher can get these wrong with no sign of it. Where it puts no points inside a stretch of one, its
  // triangles there run from the line where the face meets itself to that same line, the other way round,
  // and have no width: the mesher takes such a triangle for done, and the bar is pinched to a line. That
  // leaves no gap (the triangles either side meet at a point), so only the area they cover tells.
  function roundFaces(shape) {
    const oc = r.getOC();
    return r.cast(shape).faces.flatMap((face, f) => {
      if (String(face.geomType) !== 'BSPLINE_SURFACE') return [];
      const own = oc.TopoDS.Face(face.wrapped);
      const surface = new oc.BRepAdaptor_Surface(own, true);
      try {
        return surface.IsUClosed() || surface.IsVClosed() ? [{ f, face, area: r.measureArea(face) }] : [];
      } finally {
        surface.delete();
        own.delete();
      }
    });
  }
  // A mesh just made of a shape (with faceOf), where those of its round faces that the triangles do not
  // cover are filled again: { mesh, filled, short }, how many were, and how many could not be. The points
  // on a face's border stay, so it still meets the faces beside it.
  // A round face loses a little of its area to flat triangles: 0.07% at an angle of 0.1, 0.25% at 0.2.
  const lost = ({ angularTolerance }) => 0.0025 + 0.07 * angularTolerance ** 2;
  function covered(raw, round, setting) {
    const { positions, indices, faceOf } = raw;
    let [filled, short] = [0, 0];
    const pieces = []; // the triangles of each face, in order
    for (let from = 0, to; from < faceOf.length; from = to) {
      const f = faceOf[from];
      for (to = from + 1; to < faceOf.length && faceOf[to] === f;) to++;
      let [first, last] = [Infinity, -1];
      for (let i = from * 3; i < to * 3; i++) [first, last] = [Math.min(first, indices[i]), Math.max(last, indices[i])];
      const piece = { f, positions: positions.slice(first * 3, (last + 1) * 3), indices: indices.slice(from * 3, to * 3).map((i) => i - first) };
      pieces.push(piece);
      const one = round.find((other) => other.f === f);
      if (!one || meshArea(piece.positions, piece.indices) > one.area * (1 - lost(setting))) continue;
      const entry = { ...piece, local: one.face.wrapped, reversed: reversedIn(one.face.wrapped) };
      if (evenedBy(entry, false, { setting, area: one.area })) {
        Object.assign(piece, { positions: entry.positions, indices: entry.indices });
        filled++;
      } else short++;
    }
    if (!filled) return { mesh: { ...raw }, filled, short };
    const mesh = {
      positions: new Float32Array(pieces.reduce((sum, one) => sum + one.positions.length, 0)),
      indices: new Uint32Array(pieces.reduce((sum, one) => sum + one.indices.length, 0)),
      faceOf: new Int32Array(pieces.reduce((sum, one) => sum + one.indices.length / 3, 0))
    };
    let [p, i] = [0, 0];
    for (const one of pieces) {
      mesh.positions.set(one.positions, p);
      mesh.indices.set(one.indices.map((k) => k + p / 3), i);
      mesh.faceOf.fill(one.f, i / 3, (i + one.indices.length) / 3);
      p += one.positions.length;
      i += one.indices.length;
    }
    return { mesh, filled, short };
  }
  const isHeavy = (key) => {
    let sides = 0;
    for (const { indices } of shown.get(key)?.entries || []) sides += indices?.length || 0;
    return sides > 3 * HEAVY;
  };
  // A mesh made where its shape was made, moved by m (placeOf); a mirror turns its triangles over.
  // Always new arrays, since each is handed over to the page.
  function movedMesh({ positions, indices }, m) {
    if (!m) return { positions: positions.slice(), indices: indices.slice() };
    const out = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
      out[i] = m[0] * x + m[1] * y + m[2] * z + m[3];
      out[i + 1] = m[4] * x + m[5] * y + m[6] * z + m[7];
      out[i + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
    }
    const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);
    const turned = indices.slice();
    if (det < 0) for (let t = 0; t < turned.length; t += 3) [turned[t + 1], turned[t + 2]] = [turned[t + 2], turned[t + 1]];
    return { positions: out, indices: turned };
  }
  function oneAfter(a, b) {
    if (!a || !b) return a || b;
    const out = [];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) out.push(a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0));
    }
    return out;
  }

  // A face the mesher left out, triangulated by itself at other settings: { positions, normals, indices }.
  // A flat one between arcs that all but touch at its tip has triangles at some and not at others.
  const OTHERWISE = [{ tolerance: 0.03, angularTolerance: 0.5 }, { tolerance: 0.02, angularTolerance: 0.2 }, { tolerance: 0.05, angularTolerance: 0.4 }, { tolerance: 0.01, angularTolerance: 0.3 }];
  function meshedAlone(face) {
    const oc = r.getOC();
    const none = { positions: new Float32Array(0), normals: new Float32Array(0), indices: new Uint32Array(0) };
    const text = r.cast(face).serialize();
    for (const { tolerance, angularTolerance } of OTHERWISE) {
      const copy = r.deserializeShape(text); // the face keeps to what was found at the first setting
      const raw = oc.ReplicadMeshExtractor.extract(copy.wrapped, tolerance, angularTolerance, false);
      try {
        if (!raw.getTrianglesSize()) continue;
        const buffer = oc.wasmMemory.buffer;
        return {
          positions: new Float32Array(buffer, raw.getVerticesPtr() >>> 0, raw.getVerticesSize()).slice(),
          normals: new Float32Array(buffer, raw.getNormalsPtr() >>> 0, raw.getNormalsSize()).slice(),
          indices: new Uint32Array(buffer, raw.getTrianglesPtr() >>> 0, raw.getTrianglesSize()).slice()
        };
      } finally {
        raw.delete();
        copy.delete();
      }
    }
    return none;
  }

  // Triangulates faces in the kernel, all in one go, and keeps each one's triangles, and for
  // each of their edges the points the triangles have along it.
  function triangulate(entries, used) {
    if (!entries.length) return;
    const oc = r.getOC();
    let all = entries[0].local;
    let builder = null;
    if (entries.length > 1) {
      all = new oc.TopoDS_Compound();
      builder = new oc.TopoDS_Builder();
      builder.MakeCompound(all);
      for (const entry of entries) builder.Add(all, entry.local);
    }
    const raw = oc.ReplicadMeshExtractor.extract(all, DISPLAY.tolerance, DISPLAY.angularTolerance, false);
    try {
      // Copied out: the engine's memory can grow while the faces are read (r.cast below), which
      // would leave views on the old buffer empty, as edgesOf says.
      const buffer = oc.wasmMemory.buffer;
      const read = (Kind, pointer, size) => new Kind(buffer, pointer >>> 0, size).slice();
      const vertices = read(Float32Array, raw.getVerticesPtr(), raw.getVerticesSize());
      const normals = read(Float32Array, raw.getNormalsPtr(), raw.getNormalsSize());
      const triangles = read(Uint32Array, raw.getTrianglesPtr(), raw.getTrianglesSize());
      const groups = read(Int32Array, raw.getFaceGroupsPtr(), raw.getFaceGroupsSize());
      // Groups come in face order; a face that could not be meshed has no group.
      let g = 0;
      for (const entry of entries) {
        entry.reversed = reversedIn(entry.local);
        made.meshed++;
        if (g * 3 >= groups.length || groups[g * 3 + 2] !== entry.hash) {
          Object.assign(entry, meshedAlone(entry.local));
          continue;
        }
        const [start, count] = [groups[g * 3], groups[g * 3 + 1]];
        g++;
        let [first, last] = [Infinity, -1];
        for (let i = start; i < start + count; i++) {
          first = Math.min(first, triangles[i]);
          last = Math.max(last, triangles[i]);
        }
        if (!count) [first, last] = [0, -1];
        entry.positions = vertices.slice(first * 3, (last + 1) * 3);
        entry.normals = normals.slice(first * 3, (last + 1) * 3);
        entry.indices = triangles.slice(start, start + count);
        for (let i = 0; i < count; i++) entry.indices[i] -= first;
        const kind = String(r.cast(entry.local).geomType);
        if (!SMOOTH_KINDS.includes(kind) && !(FREEFORM.includes(kind) && (evened(entry) || parted(entry)))) splitPoles(entry);
      }
      edgesOf(entries, all, used);
    } finally {
      raw.delete();
      if (builder) {
        builder.delete();
        all.delete();
      }
    }
  }

  // A point where a curved face has no one normal, as a cone's apex, is shared by the triangles
  // that meet there, with a normal the kernel picks, so they shade toward it in a dark streak. Such
  // a point is one where the triangles that meet there face many ways, unlike at a sphere's pole or
  // anywhere else, where they all lie within the angular tolerance of each other. Each of those
  // triangles gets a copy of the point with the normal of its other corners.
  // Planes, cylinders, spheres and ring tori have no such point, and the kernel's normals on them
  // are exact, even at a sphere's poles: a small sphere's few rows of triangles there face far enough
  // apart to pass for a cone's apex, and split, they shaded as dents (SMOOTH_KINDS).
  const SMOOTH_KINDS = ['PLANE', 'CYLINDRE', 'SPHERE', 'TORUS'];
  function splitPoles(entry) {
    const { positions: p, normals: n, indices } = entry;
    const key = (i) => `${p[i * 3].toFixed(4)},${p[i * 3 + 1].toFixed(4)},${p[i * 3 + 2].toFixed(4)}`;
    const keys = Array.from(indices, key);
    const facing = new Map(); // key -> the unit normals of the triangles at that point
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]].map((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]);
      const f = cross(sub(b, a), sub(c, a));
      const l = len(f);
      if (l < 1e-9) continue;
      for (const k of new Set([keys[t], keys[t + 1], keys[t + 2]])) {
        if (!facing.has(k)) facing.set(k, []);
        facing.get(k).push(f.map((v) => v / l));
      }
    }
    const poles = new Set();
    for (const [k, faces] of facing) {
      if (faces.length < 6) continue;
      const m = faces.reduce((sum, f) => [sum[0] + f[0], sum[1] + f[1], sum[2] + f[2]], [0, 0, 0]);
      const l = len(m) || 1;
      if (faces.some((f) => (f[0] * m[0] + f[1] * m[1] + f[2] * m[2]) / l < 0.95)) poles.add(k);
    }
    const normalOf = (corners) => {
      const m = [0, 0, 0];
      for (const i of corners) for (let k = 0; k < 3; k++) m[k] += n[i * 3 + k];
      const l = Math.hypot(...m) || 1;
      return m.map((v) => v / l);
    };
    if (!poles.size) return;
    const added = [];
    let next = p.length / 3;
    for (let t = 0; t < indices.length; t += 3) {
      const corners = [indices[t], indices[t + 1], indices[t + 2]];
      for (let c = t; c < t + 3; c++) {
        if (!poles.has(keys[c])) continue;
        const others = [0, 1, 2].filter((o) => keys[t + o] !== keys[c]).map((o) => corners[o]);
        if (!others.length) continue;
        const x = corners[c - t];
        added.push([p[x * 3], p[x * 3 + 1], p[x * 3 + 2]], normalOf(others));
        indices[c] = next++;
      }
    }
    const positions = new Float32Array(next * 3);
    const normals = new Float32Array(next * 3);
    positions.set(p);
    normals.set(n);
    for (let i = 0; i < added.length; i += 2) {
      const at = p.length + (i / 2) * 3;
      positions.set(added[i], at);
      normals.set(added[i + 1], at);
    }
    Object.assign(entry, { positions, normals });
  }

  // The edges of faces just triangulated (all of them together): the kernel's lines along them,
  // which run through the triangles' points.
  function edgesOf(entries, all, used) {
    const oc = r.getOC();
    const byHash = new Map();
    for (const entry of entries) for (const edge of r.cast(entry.local).edges) if (!byHash.has(edge.hashCode)) byHash.set(edge.hashCode, edge);
    const raw = oc.ReplicadEdgeMeshExtractor.extract(all, DISPLAY.tolerance, DISPLAY.angularTolerance);
    try {
      // Copied out: the kernel's memory can grow, and move, while the edges are placed below.
      const buffer = oc.wasmMemory.buffer;
      const lines = new Float32Array(buffer, raw.getLinesPtr() >>> 0, raw.getLinesSize()).slice();
      const groups = new Int32Array(buffer, raw.getEdgeGroupsPtr() >>> 0, raw.getEdgeGroupsSize()).slice();
      for (let g = 0; g < groups.length; g += 3) {
        const [start, count] = [groups[g], groups[g + 1]];
        const edge = byHash.get(groups[g + 2]);
        if (!edge || count < 2) continue;
        const entry = entryFor(edgeCache, edge.wrapped);
        used.add(entry);
        if (entry.fit) continue;
        // The lines are in the face's coordinates, and the edge may have its own in that.
        const back = wayBack(placeOf(edge.wrapped));
        const point = (i) => movedPoint(back, [lines[(start + i) * 3], lines[(start + i) * 3 + 1], lines[(start + i) * 3 + 2]]);
        // A line is a pair of points for each stretch: the first point, then each stretch's end.
        Object.assign(entry, { points: [point(0), ...Array.from({ length: count / 2 }, (_, i) => point(i * 2 + 1))], fit: 1 });
      }
    } finally {
      raw.delete();
    }
  }

  // A face drawn from the sweep it is part of, if it is: the face must lie on one of the sweep's
  // curves over one of its spans, and every edge of the face on the border of that. sweep is
  // where frame says (a matrix as from placeOf), and the kernel's own faces may lie SEAM
  // millimeters from its points, or as many times that as the sweep has grown since it was made.
  const SEAM = 0.05;
  function drawFace(part, { sweep, frame, grown = 1 }, used) {
    const oc = r.getOC();
    const near = SEAM * Math.max(1, grown);
    const back = wayBack(frame);
    const toSweep = oneAfter(back, part.at); // from the face's own coordinates to the sweep's
    const face = oc.TopoDS.Face(part.entry.local);
    const surface = new oc.BRepAdaptor_Surface(face, true);
    const [p, du, dv] = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
    let found = null;
    let normal = null;
    try {
      const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
      if (![u0, u1, v0, v1].every(Number.isFinite)) return false;
      for (const [fu, fv] of [[0.5, 0.5], [0.31, 0.67], [0.73, 0.23]]) {
        surface.D1(u0 + (u1 - u0) * fu, v0 + (v1 - v0) * fv, p, du, dv);
        const at = locate(sweep, movedPoint(toSweep, [p.X(), p.Y(), p.Z()]));
        if (!at || at.miss > near) return false;
        const span = spanAt(sweep, at.u, near / Math.hypot(at.rho, sweep.k));
        if (span < 0 || (found && (found.j !== at.j || found.span !== span))) return false;
        if (!found) {
          found = { ...at, span };
          const n = turnedWay(toSweep, cross([du.X(), du.Y(), du.Z()], [dv.X(), dv.Y(), dv.Z()]));
          if (len(n) > 1e-12) normal = mul(n, part.reversed ? -1 : 1);
        }
      }
    } catch {
      return false;
    } finally {
      for (const temp of [p, du, dv, surface, face]) temp.delete();
    }
    if (!normal) return false;
    // Every edge of the face must run along the border of the curve over the span.
    const along = [];
    for (const edge of part.face.edges) {
      const entry = edgeEntry(edge.wrapped, used);
      const toHere = oneAfter(back, placeOf(edge.wrapped));
      const line = entry.points.map((point) => movedPoint(toHere, point));
      const checked = line.length === 2 ? [line[0], mul(add(line[0], line[1]), 0.5), line[1]] : line;
      const borders = checked.map((point) => bordersOf(sweep, found.j, found.span, point, near));
      if (borders.some((on) => !on.length)) return false;
      // The border the edge runs along is the one all its points are on. Its ends are on two.
      const same = (a, b) => a.span === b.span && a.end === b.end && a.clip === b.clip;
      const border = borders.length && borders[0].find((one) => borders.every((on) => on.some((other) => same(one, other))));
      if (border) along.push({ entry, toHere, line, border });
    }
    const mesh = faceMesh(sweep, found.j, found.span);
    // Each edge is then drawn through the mesh's own points along it, so that it lies on the
    // mesh. Where the sweep is clipped the edge keeps its own points, which are finer.
    for (const { entry, toHere, line, border } of along) {
      if (entry.fit === 2) continue;
      const fitted = border.clip ? null : borderLine(sweep, found.j, found.span, border, line, mesh.rows);
      if (fitted) entry.points = fitted.map((point) => movedPoint(wayBack(toHere), point));
      if (fitted || border.clip) entry.fit = 2;
    }
    const flip = dot(normalAt(sweep, found.j, found.s, found.u), normal) < 0;
    const toFace = wayBack(toSweep);
    const count = mesh.positions.length / 3;
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions.set(movedPoint(toFace, [mesh.positions[i * 3], mesh.positions[i * 3 + 1], mesh.positions[i * 3 + 2]]), i * 3);
      normals.set(mul(turnedWay(toFace, [mesh.normals[i * 3], mesh.normals[i * 3 + 1], mesh.normals[i * 3 + 2]]), flip ? -1 : 1), i * 3);
    }
    const indices = mesh.indices.slice();
    if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    // How far the face reaches along a direction, in its own coordinates: exact where the
    // sweep's curve is.
    const reach = sweep.curves[found.j].at
      ? (way) => reachOf(sweep, found.j, found.span, mesh, turnedWay(toSweep, way)) + (toFace ? way[0] * toFace[3] + way[1] * toFace[7] + way[2] * toFace[11] : 0)
      : null;
    Object.assign(part.entry, { positions, normals, indices, reversed: part.reversed, reach });
    made.drawn++;
    return true;
  }

  // The points kept for an edge. fit says where they are from: 2 from the mesh of a face drawn
  // from a sweep, 1 from the kernel's triangles of a face, and 0 from the edge alone.
  function edgeEntry(edge, used) {
    const entry = entryFor(edgeCache, edge);
    used.add(entry);
    if (!entry.points) Object.assign(entry, { points: sampled(entry.local), fit: 0 });
    return entry;
  }

  // A freeform face that is a whole patch of its surface (the side of a sweep or a loft: the
  // face is the surface's own rectangle of parameters, cut nowhere; a sweep along one straight
  // line has a curve pulled straight, an extrusion surface) is drawn as a grid of the
  // surface's own lines, with the surface's normals. The kernel's triangles for such a face are
  // many and of every size and shape, which shows as blotches and dents in the shading; rows
  // along the two ways the surface bends shade evenly, with fewer triangles. Rows are set by how
  // far the surface turns and sags between them. False where the face is no whole patch.
  const GRID_MOST = 120000; // triangles
  const GRIDS_KEPT = 48;
  const gridsDrawn = new Map(); // a surface (by what it is like) -> its triangles, the last ones drawn
  function gridFace(part) {
    const kind = String(part.face.geomType);
    if (kind !== 'BSPLINE_SURFACE' && kind !== 'EXTRUSION_SURFACE') return false;
    const oc = r.getOC();
    const face = oc.TopoDS.Face(part.entry.local);
    const surface = new oc.BRepAdaptor_Surface(face, true);
    const [p, du, dv] = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
    try {
      const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
      if (![u0, u1, v0, v1].every(Number.isFinite) || !(u1 > u0) || !(v1 > v0)) return false;
      // Every edge runs along a border of the rectangle; one that is a point (the point of a cone
      // whose point has moved, a ruled loft to it) too.
      const [eu, ev] = [(u1 - u0) * 1e-6, (v1 - v0) * 1e-6];
      for (const edge of r.cast(part.entry.local).edges) {
        const one = oc.TopoDS.Edge(edge.wrapped);
        const curve = new oc.BRepAdaptor_Curve2d(one, face);
        const [first, last] = [curve.FirstParameter(), curve.LastParameter()];
        const at = [0, 0.25, 0.5, 0.75, 1].map((f) => { const q = curve.Value(first + (last - first) * f); const uv = [q.X(), q.Y()]; q.delete(); return uv; });
        curve.delete();
        one.delete();
        const along = (i, value, slack) => at.every((uv) => Math.abs(uv[i] - value) < slack);
        if (!along(0, u0, eu) && !along(0, u1, eu) && !along(1, v0, ev) && !along(1, v1, ev)) return false;
      }
      const at = surfaceAt(surface, [u0, u1, v0, v1], [p, du, dv]);
      // The same surface is often drawn again in a solid made anew, as a twisted one's sides are each
      // time one of them is made low poly: what it came to is kept for it.
      const spots = [[0, 0], [0.13, 0.71], [0.37, 0.29], [0.5, 0.5], [0.61, 0.83], [0.89, 0.17], [1, 1]].map(([f, g]) => at(u0 + (u1 - u0) * f, v0 + (v1 - v0) * g).p);
      const name = [kind, u0, u1, v0, v1, ...(kind === 'EXTRUSION_SURFACE' ? [basisKnots(surface)] : [surface.NbUKnots(), surface.NbVKnots()]), reversedIn(part.entry.local), ...spots.flat().map((x) => x.toFixed(8))].join();
      if (gridsDrawn.has(name)) {
        const known = gridsDrawn.get(name);
        gridsDrawn.delete(name);
        gridsDrawn.set(name, known);
        Object.assign(part.entry, known);
        made.drawn++;
        return true;
      }
      // Finely along a few lines each way, then the fewest rows that keep within the tolerances:
      // the surface turns no more than the angle from one row to the next, and sags no more than
      // the tolerance between them.
      // A small one, as a ledge beside a facet is, needs no such care.
      const small = spots.every((q) => len(sub(q, spots[0])) < 15);
      const fine = (count) => (small ? Math.max(48, Math.min(240, 6 * count)) : Math.max(240, Math.min(4000, 24 * count)));
      // An extrusion surface runs straight along v, and every line along u is the same curve moved:
      // one line along u is enough, and two rows along v. Gears' teeth are such faces, a hundred
      // of them to a gear, and sampling them as any surface tripled the time to merge 100 gears.
      const extruded = kind === 'EXTRUSION_SURFACE';
      const [mu, mv] = !extruded ? [fine(surface.NbUKnots()), fine(surface.NbVKnots())] : [fine(basisKnots(surface)), 1];
      const mids = (n) => Array.from({ length: n }, (_, k) => (k + 0.5) / n);
      const lined = (m, point, across) => across.map((g) => Array.from({ length: m + 1 }, (_, i) => { const q = point(i / m, g); return { p: q.p, n: unit(q.n) }; }));
      const uLines = lined(mu, (f, g) => at(u0 + (u1 - u0) * f, v0 + (v1 - v0) * g), extruded ? [0.5] : mids(5));
      const vLines = extruded ? [] : lined(mv, (f, g) => at(u0 + (u1 - u0) * g, v0 + (v1 - v0) * f), mids(9));
      let us = rowsAlong(mu, uLines).map((i) => u0 + ((u1 - u0) * i) / mu);
      let vs = extruded ? [v0, v1] : rowsAlong(mv, vLines).map((i) => v0 + ((v1 - v0) * i) / mv);
      // A cell of a twisted surface is no flat quad: where its two diagonals pass each other by
      // more than the tolerance, the rows through it are halved.
      for (let pass = 0; pass < 5; pass++) {
        const [nu, nv] = [us.length, vs.length];
        if ((nu - 1) * (nv - 1) * 2 > GRID_MOST) return false;
        const grid = vs.map((v) => us.map((u) => at(u, v).p));
        const [splitU, splitV] = [new Set(), new Set()];
        for (let j = 0; j + 1 < nv; j++) {
          for (let i = 0; i + 1 < nu; i++) {
            // How far apart the middles of the cell's two diagonals are: none for a flat cell.
            const [a, b] = [add(grid[j][i], grid[j + 1][i + 1]), add(grid[j][i + 1], grid[j + 1][i])];
            if (len(sub(a, b)) / 2 <= DISPLAY.tolerance) continue;
            splitU.add(i);
            splitV.add(j);
          }
        }
        if (!splitU.size) break;
        const halved = (list, split) => list.flatMap((value, i) => (split.has(i) ? [value, (value + list[i + 1]) / 2] : [value]));
        [us, vs] = [halved(us, splitU), halved(vs, splitV)];
      }
      const [nu, nv] = [us.length, vs.length];
      if ((nu - 1) * (nv - 1) * 2 > GRID_MOST) return false;
      const reversed = reversedIn(part.entry.local);
      const positions = new Float32Array(nu * nv * 3);
      const normals = new Float32Array(nu * nv * 3);
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const q = at(us[i], vs[j]);
          const n = q.n;
          const l = len(n);
          if (!(l > 1e-12)) return false; // a pole: no one normal there
          positions.set(q.p, (j * nu + i) * 3);
          normals.set(mul(n, (reversed ? -1 : 1) / l), (j * nu + i) * 3);
        }
      }
      const indices = new Uint32Array((nu - 1) * (nv - 1) * 6);
      let k = 0;
      for (let j = 0; j + 1 < nv; j++) {
        for (let i = 0; i + 1 < nu; i++) {
          const a = j * nu + i;
          indices.set(reversed ? [a, a + nu, a + 1, a + 1, a + nu, a + nu + 1] : [a, a + 1, a + nu, a + 1, a + nu + 1, a + nu], k);
          k += 6;
        }
      }
      gridsDrawn.set(name, { positions, normals, indices, reversed });
      if (gridsDrawn.size > GRIDS_KEPT) gridsDrawn.delete(gridsDrawn.keys().next().value);
      Object.assign(part.entry, { positions, normals, indices, reversed });
      made.drawn++;
      return true;
    } catch {
      return false;
    } finally {
      for (const temp of [p, du, dv, surface, face]) temp.delete();
    }
  }

  // Reads a surface over a rectangle of its parameters: the point there and its normal (not of
  // length 1). Where the surface closes to a point it has no one normal: there each line across
  // takes the normal it has a hair inside, so the triangles that meet at the point shade toward it.
  function surfaceAt(surface, [u0, u1, v0, v1], [p, du, dv]) {
    const normalAt = (u, v) => {
      surface.D1(u, v, p, du, dv);
      return cross([du.X(), du.Y(), du.Z()], [dv.X(), dv.Y(), dv.Z()]);
    };
    return (u, v) => {
      let n = normalAt(u, v);
      const q = [p.X(), p.Y(), p.Z()];
      for (const step of [1e-4, 1e-3, 1e-2]) {
        if (len(n) > 1e-9) break;
        n = normalAt(Math.min(u1, Math.max(u0, u + (u < (u0 + u1) / 2 ? 1 : -1) * (u1 - u0) * step)), Math.min(v1, Math.max(v0, v + (v < (v0 + v1) / 2 ? 1 : -1) * (v1 - v0) * step)));
      }
      return { p: q, n };
    };
  }

  // The fewest of m + 1 places along a set of lines (each { p, n } at every place, n of length 1,
  // or null where the line is off the face) that keep within the tolerances: the surface turns no
  // more than half the angle from one to the next, and sags no more than the tolerance between.
  function rowsAlong(m, set, { tolerance, angularTolerance } = DISPLAY) {
    const turn = Math.cos(angularTolerance / 2);
    const kept = [0];
    let from = 0;
    const within = (j) => set.every((line) => {
      // Between the two, the part of the line that is on the face.
      let [i, k] = [from, j];
      while (i < k && !line[i]) i++;
      while (k > i && !line[k]) k--;
      if (i === k) return true;
      const [a, b] = [line[i], line[k]];
      if (dot(a.n, b.n) < turn) return false;
      const chord = sub(b.p, a.p);
      const l = len(chord) || 1;
      // At every place between them: a surface that waves can be back on the chord at each quarter.
      for (let at = i + 1; at < k; at++) {
        const q = line[at];
        if (q && len(cross(sub(q.p, a.p), chord)) / l > tolerance) return false;
      }
      return true;
    });
    for (let j = 1; j <= m; j++) {
      if (within(j)) continue;
      from = Math.max(from + 1, j - 1);
      kept.push(from);
      j = from;
    }
    if (kept[kept.length - 1] !== m) kept.push(m);
    return kept;
  }

  // A freeform face its neighbors cut to some other outline than a whole patch (gridFace), as a
  // round that runs into another: the kernel's triangles for it are fans and slivers, whose
  // shading shows as kinks in a surface that is smooth. Its border stays as the kernel has it, so
  // it meets the faces beside it, and the inside is filled again: with the crossings of rows of
  // the surface's own lines, set as gridFace sets them, and with the surface's normals. The
  // triangles are chosen with the rows evenly spaced, so each spans about one row each way,
  // however much closer the rows are one way than the other. False where the kernel's triangles
  // are to stay: where the border is not clear, or the surface folds too much for any rows.
  // whole: for a face of an export (covered), { setting, area }: the tolerances, and the area the
  // triangles are to have in place of the kernel's. No point is then put on the border, so it stays closed.
  const meshArea = (p, indices) => {
    let sum = 0;
    const at = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    for (let t = 0; t < indices.length; t += 3) {
      const a = at(indices[t]);
      sum += len(cross(sub(at(indices[t + 1]), a), sub(at(indices[t + 2]), a))) / 2;
    }
    return sum;
  };
  const FREEFORM = ['BSPLINE_SURFACE', 'BEZIER_SURFACE', 'EXTRUSION_SURFACE', 'REVOLUTION_SURFACE', 'OFFSET_SURFACE'];
  const EVENED_MOST = 10000; // places where rows cross
  const FILLED_MOST = 60000; // the same for an export
  const evened = (entry) => { const done = evenedBy(entry, true); return done === null ? evenedBy(entry, false) === true : done; };
  function evenedBy(entry, traced, whole = null) {
    const to = whole ? { ...whole.setting, angularTolerance: Math.min(DISPLAY.angularTolerance, 2 * whole.setting.angularTolerance) } : DISPLAY;
    const most = whole ? FILLED_MOST : EVENED_MOST;
    const oc = r.getOC();
    const face = oc.TopoDS.Face(entry.local);
    const place = new oc.TopLoc_Location();
    const temps = [place, face]; // the face's handle too, which keeps its solid alive
    try {
      const mesh = oc.BRep_Tool.Triangulation(face, place, 0);
      if (mesh) temps.push(mesh); // a handle of its own: kept, it holds the triangles after the face is freed
      if (!mesh || !mesh.HasUVNodes() || mesh.NbNodes() * 3 !== entry.positions.length) return false;
      // The border: the sides only one triangle has, the way that triangle runs.
      const open = new Map();
      for (let t = 0; t < entry.indices.length; t += 3) {
        for (let k = 0; k < 3; k++) {
          const [a, b] = [entry.indices[t + k], entry.indices[t + ((k + 1) % 3)]];
          if (!open.delete(`${b},${a}`)) open.set(`${a},${b}`, [a, b]);
        }
      }
      const ends = [...open.values()];
      if (ends.length < 3) return false;
      const surface = new oc.BRepAdaptor_Surface(face, true);
      const held = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
      temps.push(surface, ...held);
      const spots = []; // the border's points, each { uv, p }: where the kernel has them, and between
      const known = new Map();
      for (const [a] of ends) {
        if (known.has(a)) continue;
        const q = mesh.UVNode(a + 1);
        known.set(a, spots.length);
        spots.push({ uv: [q.X(), q.Y()], p: [entry.positions[a * 3], entry.positions[a * 3 + 1], entry.positions[a * 3 + 2]] });
        q.delete();
      }
      if (ends.some(([, b]) => !known.has(b))) return false;
      // The point of the surface nearest to p, from a first guess: its parameters, and how far the
      // guess was from there on the surface. null where none is found near.
      const OFF = 0.5; // millimeters a point of the border may lie from the surface
      const nearest = (point, guess) => {
        let [u, v] = guess;
        for (let k = 0; k < 8; k++) {
          surface.D1(u, v, ...held);
          const [q, du, dv] = held.map((one) => [one.X(), one.Y(), one.Z()]);
          const off = sub(point, q);
          const [a, b, c, d, e] = [dot(du, du), dot(du, dv), dot(dv, dv), dot(off, du), dot(off, dv)];
          const det = a * c - b * b;
          if (!(det > 1e-12 * a * c)) return null;
          const [su, sv] = [(d * c - e * b) / det, (e * a - d * b) / det];
          u += su;
          v += sv;
          if (len(add(mul(du, su), mul(dv, sv))) > 1e-4) continue;
          return len(off) > OFF ? null : { uv: [u, v], moved: len(add(mul(du, u - guess[0]), mul(dv, v - guess[1]))) };
        }
        return null;
      };
      // Between two of the kernel's points the border is a straight line in space, which may run
      // in a curve over the parameters: points are put along it until it runs straight in both.
      // Toward the tip of a needle two sides so traced can cross (null): it is then tried without.
      let sides = [];
      const trace = (a, b, depth) => {
        const [from, to] = [spots[a], spots[b]];
        const way = sub(to.p, from.p);
        if (traced && depth < 6 && len(way) > 4 * DISPLAY.tolerance) {
          const along = (f) => nearest(add(from.p, mul(way, f)), [0, 1].map((k) => from.uv[k] + (to.uv[k] - from.uv[k]) * f));
          const found = [0.5, 0.25, 0.75].map(along);
          if (found[0] && found.some((one) => one && one.moved > DISPLAY.tolerance / 2)) {
            const mid = spots.length;
            spots.push({ uv: found[0].uv, p: add(from.p, mul(way, 0.5)) });
            trace(a, mid, depth + 1);
            trace(mid, b, depth + 1);
            return;
          }
        }
        sides.push([a, b]);
      };
      for (const [a, b] of ends) trace(known.get(a), known.get(b), 0);
      const twice = sides.reduce((sum, [a, b]) => sum + spots[a].uv[0] * spots[b].uv[1] - spots[b].uv[0] * spots[a].uv[1], 0);
      if (twice < 0) sides = sides.map(([a, b]) => [b, a]);
      const [u0, v0, u1, v1] = box2d(spots.map((one) => one.uv));
      if (!(u1 > u0) || !(v1 > v0)) return false;
      const at = surfaceAt(surface, [u0, u1, v0, v1], held);
      // Where a line of one u (way 0) or one v (way 1) is on the face: the border's crossings, in order.
      const crossings = (way, value) => {
        const out = [];
        for (const [a, b] of sides) {
          const [p, q] = [spots[a].uv, spots[b].uv];
          if ((p[way] > value) !== (q[way] > value)) out.push(p[1 - way] + ((value - p[way]) / (q[way] - p[way])) * (q[1 - way] - p[1 - way]));
        }
        return out.sort((a, b) => a - b);
      };
      const within = (cuts, value) => cuts.reduce((count, cut) => count + (cut < value ? 1 : 0), 0) % 2 === 1;
      const lines = (m, way, across) => Array.from({ length: across }, (_, k) => {
        const f = (k + 0.5) / across;
        const fixed = way ? v0 + (v1 - v0) * f : u0 + (u1 - u0) * f;
        const cuts = crossings(way, fixed);
        return Array.from({ length: m + 1 }, (__, i) => {
          const along = way ? u0 + ((u1 - u0) * i) / m : v0 + ((v1 - v0) * i) / m;
          if (!within(cuts, along)) return null;
          const q = way ? at(along, fixed) : at(fixed, along);
          const l = len(q.n);
          return l > 1e-12 ? { p: q.p, n: mul(q.n, 1 / l) } : null;
        });
      });
      const [mu, mv] = [surface.NbUKnots, surface.NbVKnots].map((knots) => {
        let count = 2;
        try { count = knots.call(surface); } catch { /* not a B-spline */ }
        return Math.max(96, Math.min(960, 8 * count));
      });
      let us = rowsAlong(mu, lines(mu, 1, 9), to).map((i) => u0 + ((u1 - u0) * i) / mu);
      let vs = rowsAlong(mv, lines(mv, 0, 9), to).map((i) => v0 + ((v1 - v0) * i) / mv);
      // Rows are halved where the surface turns more than that, or twists, within a cell.
      const turn = Math.cos(to.angularTolerance / 2);
      const read = new Map(); // "u,v" -> { p, n } on the face, or null off it
      const beyond = new Map(); // the same for places off the face, where the surface goes on
      const surfaceSpot = (u, v) => {
        const key = `${u},${v}`;
        if (!beyond.has(key)) {
          const q = at(u, v);
          const l = len(q.n);
          beyond.set(key, l > 1e-12 ? { p: q.p, n: mul(q.n, 1 / l) } : null);
        }
        return beyond.get(key);
      };
      const gridOf = () => vs.map((v) => {
        const cuts = crossings(1, v);
        return us.map((u) => {
          const key = `${u},${v}`;
          if (!read.has(key)) {
            const q = within(cuts, u) ? at(u, v) : null;
            const l = q ? len(q.n) : 0;
            read.set(key, l > 1e-12 ? { p: q.p, n: mul(q.n, 1 / l) } : null);
          }
          return read.get(key);
        });
      });
      if (us.length * vs.length > most) return false;
      let grid = gridOf();
      for (let pass = 0; pass < 4; pass++) {
        const [splitU, splitV] = [new Set(), new Set()];
        for (let j = 0; j + 1 < vs.length; j++) {
          const middle = crossings(1, (vs[j] + vs[j + 1]) / 2);
          for (let i = 0; i + 1 < us.length; i++) {
            let cell = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([x, y]) => grid[y][x]);
            // A corner on the border can count as off the face, as the last row and column always do: a
            // side with straight edges that twists, all one cell, was so left as two flat triangles.
            if (cell.includes(null) && within(middle, (us[i] + us[i + 1]) / 2)) cell = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([x, y], k) => cell[k] || surfaceSpot(us[x], vs[y]));
            const [a, b, c, d] = cell;
            const bends = (one, other) => one && other && dot(one.n, other.n) < turn;
            if (bends(a, b) || bends(c, d)) splitU.add(i);
            if (bends(a, c) || bends(b, d)) splitV.add(j);
            if (a && b && c && d && len(sub(add(a.p, d.p), add(b.p, c.p))) / 4 > to.tolerance) {
              splitU.add(i);
              splitV.add(j);
            }
          }
        }
        if (!splitU.size && !splitV.size) break;
        const halved = (list, split) => list.flatMap((value, i) => (split.has(i) ? [value, (value + list[i + 1]) / 2] : [value]));
        const [more, finer] = [halved(us, splitU), halved(vs, splitV)];
        if (more.length * finer.length > most) break;
        [us, vs] = [more, finer];
        grid = gridOf();
      }
      // A parameter as a row number, with a fraction between rows.
      const numbered = (list, value) => {
        let [lo, hi] = [0, list.length - 1];
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (list[mid] <= value) lo = mid;
          else hi = mid;
        }
        return lo + (value - list[lo]) / (list[hi] - list[lo]);
      };
      const [flat, points, normals] = [[], [], []];
      const put = (u, v, p, n) => {
        flat.push([numbered(us, u), numbered(vs, v)]);
        points.push(p);
        normals.push(n);
        return flat.length - 1;
      };
      for (const { uv, p } of spots) {
        const q = at(...uv);
        const l = len(q.n);
        if (!(l > 1e-12)) return false;
        put(...uv, p, mul(q.n, 1 / l));
      }
      // The border is cut where it crosses a row too, on its own straight lines, which the faces
      // beside it have as well: at the point of the line nearest to where the surface has it.
      const edges = [];
      for (const [a, b] of sides) {
        const [p, q] = [spots[a].uv, spots[b].uv];
        const cuts = [];
        [us, vs].forEach((list, way) => {
          if (whole || Math.abs(q[way] - p[way]) < 1e-9 * (list[list.length - 1] - list[0])) return;
          for (const value of list) {
            const f = (value - p[way]) / (q[way] - p[way]);
            if (f > 0.02 && f < 0.98) cuts.push(f);
          }
        });
        cuts.sort((f, g) => f - g);
        const [start, way] = [spots[a].p, sub(spots[b].p, spots[a].p)];
        let [from, last, reached] = [a, 0, 0];
        for (const f of cuts) {
          if (f - last < 0.02) continue;
          const [u, v] = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
          const one = at(u, v);
          const l = len(one.n);
          const g = dot(sub(one.p, start), way) / (dot(way, way) || 1);
          const spot = add(start, mul(way, g));
          if (!(l > 1e-12) || !(g > reached + 1e-3 && g < 0.999) || len(sub(one.p, spot)) > OFF) continue;
          const to = put(u, v, spot, mul(one.n, 1 / l));
          edges.push([from, to]);
          [from, last, reached] = [to, f, g];
        }
        edges.push([from, b]);
      }
      // Crossings of rows inside, but for those so near the border that a sliver would be left.
      const CLEAR = 0.3;
      const taken = new Set();
      for (const [a, b] of edges) {
        const [p, q] = [flat[a], flat[b]];
        for (let j = Math.ceil(Math.min(p[1], q[1]) - CLEAR); j <= Math.max(p[1], q[1]) + CLEAR; j++) {
          for (let i = Math.ceil(Math.min(p[0], q[0]) - CLEAR); i <= Math.max(p[0], q[0]) + CLEAR; i++) {
            const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
            const f = Math.max(0, Math.min(1, ((i - p[0]) * dx + (j - p[1]) * dy) / (dx * dx + dy * dy || 1)));
            if (Math.hypot(p[0] + dx * f - i, p[1] + dy * f - j) < CLEAR) taken.add(j * us.length + i);
          }
        }
      }
      grid.forEach((row, j) => row.forEach((one, i) => {
        if (one && !taken.has(j * us.length + i)) put(us[i], vs[j], one.p, one.n);
      }));
      const triangles = fillRegion(flat, edges);
      if (!triangles) return null;
      const facing = entry.reversed ? -1 : 1;
      const indices = Uint32Array.from(triangles);
      if (entry.reversed) for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
      const positions = Float32Array.from(points.flat());
      // Where the surface folds near the border, a part of the face can be lost. But it can be the kernel's
      // triangles that are wrong (roundFaces), so the face's own area is asked before these are given up.
      const has = meshArea(positions, indices);
      const unlike = (area) => Math.abs(has - area) > (whole ? lost(to) : 0.02) * area;
      if (whole ? unlike(whole.area) : unlike(meshArea(entry.positions, entry.indices)) && unlike(r.measureArea(r.cast(entry.local)))) return false;
      Object.assign(entry, { positions, normals: Float32Array.from(normals.flatMap((n) => mul(n, facing))), indices });
      if (!whole) made.evened++;
      return true;
    } catch {
      return false;
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // Where evened can do nothing (an outline that crosses itself, a surface that folds), the
  // kernel's triangles stay and are parted instead: a side is halved, at the surface's own point
  // and normal there, where that normal is off the one the shading would have between its ends.
  // A side on the border keeps to its straight line, as the faces beside it do.
  const PARTED_MOST = 40000; // triangles
  function parted(entry) {
    const oc = r.getOC();
    const face = oc.TopoDS.Face(entry.local);
    const place = new oc.TopLoc_Location();
    const temps = [place, face]; // the face's handle too, which keeps its solid alive
    try {
      const mesh = oc.BRep_Tool.Triangulation(face, place, 0);
      if (mesh) temps.push(mesh);
      const count = entry.positions.length / 3;
      if (!mesh || !mesh.HasUVNodes() || mesh.NbNodes() !== count) return false;
      const read = (list, i) => [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]];
      const points = Array.from({ length: count }, (_, i) => {
        const q = mesh.UVNode(i + 1);
        const uv = [q.X(), q.Y()];
        q.delete();
        return { uv, p: read(entry.positions, i), n: read(entry.normals, i) };
      });
      const [u0, v0, u1, v1] = box2d(points.map((one) => one.uv));
      const surface = new oc.BRepAdaptor_Surface(face, true);
      const held = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
      temps.push(surface, ...held);
      const at = surfaceAt(surface, [u0, u1, v0, v1], held);
      const facing = entry.reversed ? -1 : 1;
      let tris = Array.from(entry.indices);
      const near = Math.cos(DISPLAY.angularTolerance / 8);
      for (let pass = 0; pass < 4; pass++) {
        const name = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`);
        const uses = new Map();
        for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) { const side = name(tris[t + k], tris[t + ((k + 1) % 3)]); uses.set(side, (uses.get(side) || 0) + 1); }
        const middles = new Map();
        for (const [side, times] of uses) {
          const [a, b] = side.split(',').map((i) => points[i]);
          const chord = mul(add(a.p, b.p), 0.5);
          if (len(sub(a.p, b.p)) < DISPLAY.tolerance) continue;
          const uv = [(a.uv[0] + b.uv[0]) / 2, (a.uv[1] + b.uv[1]) / 2];
          const q = at(...uv);
          const l = len(q.n);
          const blend = add(a.n, b.n);
          if (!(l > 1e-12)) continue;
          const n = mul(q.n, facing / l);
          if (dot(n, blend) >= near * len(blend) && (times === 1 || len(sub(q.p, chord)) <= DISPLAY.tolerance)) continue;
          middles.set(side, points.length);
          points.push({ uv, p: times === 1 ? chord : q.p, n });
        }
        if (!middles.size) break;
        const out = [];
        for (let t = 0; t < tris.length; t += 3) {
          // Turned so that the sides halved come first: one, two or all three.
          let [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]];
          let [x, y, z] = [middles.get(name(a, b)), middles.get(name(b, c)), middles.get(name(c, a))];
          for (let k = 0; k < 2 && (x === undefined ? y !== undefined || z !== undefined : z !== undefined && y === undefined); k++) [a, b, c, x, y, z] = [b, c, a, y, z, x];
          if (x === undefined) out.push(a, b, c);
          else if (y === undefined) out.push(a, x, c, x, b, c);
          else if (z === undefined) out.push(x, b, y, a, x, y, a, y, c);
          else out.push(a, x, z, x, b, y, z, y, c, x, y, z);
        }
        tris = out;
        if (tris.length / 3 > PARTED_MOST) break;
      }
      Object.assign(entry, { positions: Float32Array.from(points.flatMap((one) => one.p)), normals: Float32Array.from(points.flatMap((one) => one.n)), indices: Uint32Array.from(tris) });
    } catch { /* the kernel's triangles stay as they are */
    } finally {
      for (const temp of temps) temp.delete();
    }
    return false; // a point without one normal is still to be split (splitPoles)
  }

  // How many knots the curve an extrusion surface pulls straight has: 1 where it is no B-spline.
  function basisKnots(surface) {
    const oc = r.getOC();
    const handle = surface.BasisCurve();
    try {
      const curve = handle.get ? handle.get() : handle;
      return curve.GetType() === oc.GeomAbs_CurveType.GeomAbs_BSplineCurve ? curve.NbKnots() : 1;
    } finally {
      handle.delete();
    }
  }

  // A shape's faces, each with the triangles kept for it, where it is and which way it faces.
  // hint: the sweep the shape is, where it is one, { sweep, rel, grown }: rel is where the sweep
  // is from where the shape is, and grown how many times the size it was made.
  function partsOf(shape, used, hint = null) {
    const drawn = hint && { ...hint, frame: oneAfter(placeOf(shape.wrapped), hint.rel) };
    const parts = shape.faces.map((face) => {
      const entry = entryFor(faceCache, face.wrapped);
      used.add(entry);
      return { face, entry, at: placeOf(face.wrapped), reversed: reversedIn(face.wrapped) };
    });
    // A set, not a list looked through for each face: an imported solid has thousands of them.
    const rest = new Set();
    const threads = new Map(); // entry -> [its part, the thread it is a side of]
    for (const part of parts) {
      if (part.entry.positions || rest.has(part.entry) || threads.has(part.entry)) continue;
      const thread = threadOf(r.cast(part.entry.local));
      if (thread) threads.set(part.entry, [part, thread]);
      if (drawn && drawFace(part, drawn, used)) continue;
      if (!thread && !gridFace(part)) rest.add(part.entry);
    }
    triangulate([...rest], used);
    // A thread's sides last, along the lines the faces beside them have.
    const left = [];
    const most = widest([...threads.values()].map((one) => one[1]), THREAD_STEPS);
    for (const [entry, [part, thread]] of threads) if (!threadFace(entry, thread, most, used) && !entry.positions && !gridFace(part)) left.push(entry);
    triangulate(left, used);
    return parts;
  }

  // Draws a side of a thread with the few triangles it needs (threadStrip), from the lines along its
  // edges; what else is known of the face (its reach) stays. False where it cannot be.
  function threadFace(entry, thread, most, used) {
    const corners = [];
    let step = 0;
    const lines = [];
    for (const edge of r.cast(entry.local).edges) {
      const side = edgeEntry(edge.wrapped, used);
      const at = placeOf(edge.wrapped);
      // A sweep's own points are too far apart for a thread as deep as it is wide.
      if (!side.fit || (side.fit === 2 && most < THREAD_STEPS.angularTolerance)) {
        const back = wayBack(at);
        Object.assign(side, { points: stepped(edge, thread, THREAD_STEPS, most).map((p) => movedPoint(back, p)), fit: 1 });
      }
      if (side.points.length < 2) return false;
      const line = side.points.map((p) => movedPoint(at, p));
      for (const i of [0, line.length - 1]) {
        const known = corners.find((p) => len(sub(p, line[i])) < 2e-3);
        if (known) line[i] = known;
        else corners.push(line[i]);
      }
      lines.push(line);
      step = Math.max(step, stepOf(thread, edge, THREAD_STEPS));
    }
    const line = lineRound(lines);
    const strip = line && threadStrip(line, thread, step);
    if (!strip) return false;
    if (!entry.positions) made.drawn++;
    Object.assign(entry, {
      positions: Float32Array.from(line.flat()), normals: Float32Array.from(line.flatMap((p) => threadNormal(thread, p))),
      indices: Uint32Array.from(strip), reversed: reversedIn(entry.local)
    });
    return true;
  }

  function meshOf(key, hint = null) {
    const used = new Set();
    try {
      const mesh = meshWith(key, hint, used);
      for (const entry of used) entry.refs++;
      return mesh;
    } catch (error) {
      for (const entry of used) if (!entry.refs) forget(entry);
      throw error;
    }
  }

  function meshWith(key, hint, used) {
    const shape = get(key);
    const parts = partsOf(shape, used, hint);
    const faces = parts.map((part) => part.face);
    const edges = shape.edges;

    let [points, corners] = [0, 0];
    for (const { entry } of parts) {
      points += entry.positions.length;
      corners += entry.indices.length;
    }
    const positions = new Float32Array(points);
    const normals = new Float32Array(points);
    const indices = new Uint32Array(corners);
    const faceGroups = new Uint32Array(faces.length * 2);
    const facePlanar = new Uint8Array(faces.length);
    let hasSplineSurface = false;
    let [pi, ii] = [0, 0];
    parts.forEach(({ face, entry, at, reversed }, f) => {
      const type = String(face.geomType);
      facePlanar[f] = type === 'PLANE' ? 1 : 0;
      if (type === 'BSPLINE_SURFACE') hasSplineSurface = true;
      faceGroups[f * 2] = ii;
      faceGroups[f * 2 + 1] = entry.indices.length;
      const flip = reversed !== entry.reversed;
      const [p, n] = [entry.positions, entry.normals];
      if (!at && !flip) {
        positions.set(p, pi);
        normals.set(n, pi);
      } else {
        for (let i = 0; i < p.length; i += 3) {
          positions.set(movedPoint(at, [p[i], p[i + 1], p[i + 2]]), pi + i);
          normals.set(mul(turnedWay(at, [n[i], n[i + 1], n[i + 2]]), flip ? -1 : 1), pi + i);
        }
      }
      const base = pi / 3;
      for (let i = 0; i < entry.indices.length; i += 3) {
        indices[ii + i] = entry.indices[i] + base;
        indices[ii + i + 1] = entry.indices[i + (flip ? 2 : 1)] + base;
        indices[ii + i + 2] = entry.indices[i + (flip ? 1 : 2)] + base;
      }
      pi += p.length;
      ii += entry.indices.length;
    });

    // Each edge as a run of line segments: its points in pairs.
    const lines = [];
    const edgeGroups = new Uint32Array(edges.length * 2);
    const byHash = new Map();
    edges.forEach((edge, i) => {
      const hash = edge.hashCode;
      if (!byHash.has(hash)) byHash.set(hash, []);
      byHash.get(hash).push(i);
      const { points: pts } = edgeEntry(edge.wrapped, used);
      if (pts.length < 2) return;
      const at = placeOf(edge.wrapped);
      edgeGroups[i * 2] = lines.length / 3;
      edgeGroups[i * 2 + 1] = (pts.length - 1) * 2;
      let last = movedPoint(at, pts[0]);
      for (let k = 1; k < pts.length; k++) {
        const next = movedPoint(at, pts[k]);
        lines.push(...last, ...next);
        last = next;
      }
    });

    // The two faces that meet at each edge (-1 where there is none).
    const edgeFaces = new Int32Array(edges.length * 2).fill(-1);
    faces.forEach((face, fi) => {
      for (const edge of face.edges) {
        for (const ei of byHash.get(edge.hashCode) || []) {
          if (!edges[ei].isSame(edge)) continue;
          if (edgeFaces[ei * 2] === -1) edgeFaces[ei * 2] = fi;
          else if (edgeFaces[ei * 2] !== fi && edgeFaces[ei * 2 + 1] === -1) edgeFaces[ei * 2 + 1] = fi;
          break;
        }
      }
    });
    // A face cannot wrap round more than once, so where a coil is merged with a post the post's side
    // is cut into a face for each turn, which meet along the old seam. An edge between two faces
    // of one round surface is a seam too: it is marked as one, with no face on its other side.
    const rounds = new Map();
    const roundAt = (fi) => {
      if (!rounds.has(fi)) rounds.set(fi, roundOf(faces[fi]));
      return rounds.get(fi);
    };
    for (let ei = 0; ei < edges.length; ei++) {
      const [a, b] = [edgeFaces[ei * 2], edgeFaces[ei * 2 + 1]];
      if (b !== -1 && (sameRound(roundAt(a), roundAt(b)) || smoothJoin(edges[ei], faces[a], faces[b]))) edgeFaces[ei * 2 + 1] = -1;
    }

    const bounds = exactBox(shape, parts).map(rounded);
    const volume = volumeOf(shape, faces, positions, indices);
    shown.set(key, { entries: [...used], bounds, hint, volume });
    const mesh = {
      key,
      positions,
      normals,
      indices,
      faceGroups,
      facePlanar,
      hasSplineSurface,
      edgeLines: new Float32Array(lines),
      edgeGroups,
      edgeFaces,
      bbox: [...bounds[0], ...bounds[1]],
      volume: Math.abs(volume)
    };
    return {
      result: mesh,
      transfer: [mesh.positions.buffer, mesh.normals.buffer, mesh.indices.buffer, mesh.faceGroups.buffer, mesh.facePlanar.buffer,
        mesh.edgeLines.buffer, mesh.edgeGroups.buffer, mesh.edgeFaces.buffer]
    };
  }

  const ROUND_KINDS = ['CYLINDRE', 'CONE', 'SPHERE', 'TORUS'];
  // Two curved faces of one kind that carry on into each other with no crease where they meet: the
  // edge between them is a seam too. So are a threaded rod's turns, and the halves of an ellipse
  // pulled up, as one cut in two and merged again has, and every one in a file saved earlier.
  const FREE_KINDS = ['BSPLINE_SURFACE', 'EXTRUSION_SURFACE', 'REVOLUTION_SURFACE'];
  function smoothJoin(edge, a, b) {
    const kind = String(a.geomType);
    if (!FREE_KINDS.includes(kind) || String(b.geomType) !== kind) return false;
    return dot(unit(normalBeside(edge, a)), unit(normalBeside(edge, b))) > 1 - 1e-4;
  }
  // Whether an edge between two faces is only a seam: they are one side of the shape.
  const isJoin = (edge, a, b) => sameRound(roundOf(a), roundOf(b)) || smoothJoin(edge, a, b);
  // A face's normal halfway along one of its edges, found from where the edge runs on the face:
  // looking for the face's point nearest a point in space takes a hundred times longer.
  function normalBeside(edge, face) {
    const oc = r.getOC();
    const [one, on] = [oc.TopoDS.Edge(edge.wrapped), oc.TopoDS.Face(face.wrapped)];
    const curve = new oc.BRepAdaptor_Curve2d(one, on);
    const props = new oc.BRepGProp_Face(face.wrapped, false);
    const [p, n] = [new oc.gp_Pnt(), new oc.gp_Vec()];
    try {
      const uv = curve.Value((curve.FirstParameter() + curve.LastParameter()) / 2);
      props.Normal(uv.X(), uv.Y(), p, n);
      uv.delete();
      return [n.X(), n.Y(), n.Z()];
    } finally {
      for (const temp of [curve, props, p, n, one, on]) temp.delete();
    }
  }

  // The round surface a face lies on, { kind, at, dir, size } (a cylinder's axis and radius, a
  // cone's apex, axis and half angle, a sphere's center and radius, a torus's center, axis and radius
  // with that of its tube), or null for any other face.
  function roundOf(face) {
    const kind = String(face.geomType);
    if (!ROUND_KINDS.includes(kind)) return null;
    const temps = []; // OpenCascade values made along the way, deleted at the end
    const kept = (value) => { temps.push(value); return value; };
    const point = (p) => [p.X(), p.Y(), p.Z()];
    try {
      const surface = kept(new (r.getOC().BRepAdaptor_Surface)(face.wrapped, true));
      if (kind === 'SPHERE') {
        const ball = kept(surface.Sphere());
        return { kind, at: point(kept(ball.Location())), dir: null, size: ball.Radius() };
      }
      if (kind === 'TORUS') {
        // This build of the engine does not hand over a torus's sizes, so they are read from its points:
        // the middles of three of its tube's circles are on the ring's middle line.
        const [u, v] = [[surface.FirstUParameter(), surface.LastUParameter()], [surface.FirstVParameter(), surface.LastVParameter()]];
        const part = ([from, to], t) => from + (to - from) * t;
        const on = [0.15, 0.5, 0.85];
        const tubes = on.map((a) => kernel.circleThrough(...on.map((b) => point(kept(surface.Value(part(u, a), part(v, b)))))));
        const ring = tubes.every(Boolean) && kernel.circleThrough(...tubes.map((one) => one.center));
        return ring ? { kind, at: ring.center, dir: ring.axis, size: ring.radius, tube: tubes[0].radius } : null;
      }
      const round = kept(kind === 'CONE' ? surface.Cone() : surface.Cylinder());
      const axis = kept(round.Axis());
      return { kind, at: point(kept(kind === 'CONE' ? round.Apex() : axis.Location())), dir: point(kept(axis.Direction())), size: kind === 'CONE' ? round.SemiAngle() : round.Radius() };
    } catch {
      return null;
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // Whether two faces lie on one round surface: for a cylinder, the same radius about one line.
  function sameRound(a, b) {
    if (!a || !b || a.kind !== b.kind || Math.abs(a.size - b.size) > 1e-6 * Math.max(1, Math.abs(a.size))) return false;
    if (!a.dir) return len(sub(a.at, b.at)) < 1e-6;
    if (len(cross(a.dir, b.dir)) > 1e-7) return false;
    if (a.kind === 'CONE') return dot(a.dir, b.dir) > 0 && len(sub(a.at, b.at)) < 1e-6;
    if (a.kind === 'TORUS') return len(sub(a.at, b.at)) < 1e-6 && Math.abs(a.tube - b.tube) < 1e-6;
    return len(cross(sub(b.at, a.at), a.dir)) < 1e-6;
  }

  // Shapes whose keys never reach the app are freed here, as it cannot free them.
  function drop(keys) {
    for (const key of keys) {
      const shape = shapes.get(key);
      shapes.delete(key);
      release(key);
      try { if (shape) shape.delete(); } catch { /* already released */ }
    }
  }

  // hint: the sweep the shape is, where it is one (see partsOf).
  function emit(shape, hint = null) {
    const key = kernel.nextKey++;
    shapes.set(key, tidy(shape));
    try {
      return meshOf(key, hint);
    } catch (error) {
      drop([key]);
      throw error;
    }
  }

  return {
    faceCache, edgeCache, shown, made, forget, reversedIn, placeOf, rowsOf, fineMesh, isHeavy, closedMesh, movedMesh, oneAfter, partsOf, normalBeside,
    roundOf, isJoin, drop, emit
  };
}
