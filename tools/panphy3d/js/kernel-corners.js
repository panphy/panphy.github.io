/* PanPhy3D kernel: moving corners: the ones that can move, and the faces made again round those
   that have (see corners.js for the faces with curved edges). Part of kernel-core.js. */

import {
  add, cross, dot, faceTurns, flatness, gridTurns, len, loopCrosses, loopOrder, loopsCross, loopTriangles, meshFolds, movedPoints, mul, sub, unit
} from './geom.js?v=20261222m';
import { planFace, polesThrough, sideMoves, SPANS, splineKnots, splineMiss } from './corners.js?v=20261222m';
import { isWhole } from './kernel-engine.js?v=20261222m';
import { DISPLAY, TIGHT, tuple } from './kernel-base.js?v=20261222m';

export function cornerParts(kernel) {
  const { r, lent, fresh, shellSolid, lineEdge, shellsOf, CORNER_FLAT, straightEdge, reversedIn } = kernel;

  // Shapes as one compound; they are given up, as to replicad's makeCompound, which leaves the
  // compound it casts in the engine's memory.
  function compoundOf(list) {
    const oc = r.getOC();
    const builder = new oc.TopoDS_Builder();
    const compound = new oc.TopoDS_Compound();
    try {
      builder.MakeCompound(compound);
      for (const shape of list) {
        builder.Add(compound, shape.wrapped);
        shape.delete();
      }
      return r.cast(compound);
    } finally {
      compound.delete();
      builder.delete();
    }
  }
  const together = (solids) => (solids.length === 1 ? solids[0] : compoundOf(solids));
  // Twice the area in an outline of [u, v] points, less than 0 where it runs clockwise.
  const area2 = (uv) => uv.reduce((sum, [u0, v0], i) => { const [u1, v1] = uv[(i + 1) % uv.length]; return sum + u0 * v1 - u1 * v0; }, 0);

  // Each face that meets a moved corner is made again, and the faces are then sewn back into a solid.
  // A face with straight edges and no hole is made from its corners where they now are, flat where
  // they still lie in one plane, a twisted (bilinear) patch where four do not, and flat triangles
  // where more do not. One with curved edges or holes follows as corners.js plans it.
  const CORNER_NEAR = 1e-5; // mm, how near a point must be to a corner to name it
  const CORNER_FACES = 2000; // faces, beyond which a solid (an imported mesh) offers no corners
  // A face's outlines: loops, its outer one first and then its holes with straight edges, each as
  // its corners in order; and kept, its holes with curved edges (the outlines of letters cut into
  // it or standing on it), as they are, to be kept whole. Null where its outer outline is not straight.
  function faceOutlines(face) {
    const loopOf = (wire) => {
      const edges = wire.edges;
      return edges.every(straightEdge) ? loopOrder(edges.map((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]), CORNER_NEAR) : null;
    };
    const outer = loopOf(face.clone().outerWire());
    if (!outer) return null;
    const loops = [outer];
    const kept = [];
    for (const wire of face.clone().innerWires()) {
      const loop = loopOf(wire);
      if (loop) loops.push(loop);
      else kept.push(wire);
    }
    return { loops, kept };
  }
  const facePoints = (face) => face.edges.flatMap((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
  // A cone's side that comes to a point at one of its corners: { tip, base }, the point and the
  // edges of its outline that do not reach it (its round foot); or null.
  function coneTip(face) {
    // A cone, or one whose point has been moved already, which is a ruled spline surface.
    if (!['CONE', 'BSPLINE_SURFACE'].includes(String(face.geomType))) return null;
    // The point is where all its straight edges (its seam) meet, and no curved one reaches: the
    // kernel's own apex of a cone cannot be read in this build.
    const edges = face.clone().outerWire().edges;
    const ends = (edge) => [tuple(edge.startPoint), tuple(edge.endPoint)];
    const near = (p, q) => len(sub(p, q)) < CORNER_NEAR;
    const lines = edges.filter((edge) => edge.length > TIGHT && straightEdge(edge));
    const curves = edges.filter((edge) => edge.length > TIGHT && !straightEdge(edge));
    if (!lines.length || !curves.length) return null;
    const tip = ends(lines[0]).find((p) => lines.every((line) => ends(line).some((q) => near(p, q))) && curves.every((curve) => !ends(curve).some((q) => near(p, q))));
    return tip ? { tip, base: curves } : null;
  }

  // The corners of a solid that can move: those where every face that meets has straight edges, a
  // cone's point, and any other point where sharp edges meet (sharpCorners).
  const listed = new WeakMap(); // a shape -> its corners, once listed
  function movableCorners(shape) {
    if (!listed.has(shape)) listed.set(shape, listCorners(shape));
    return listed.get(shape);
  }
  function listCorners(shape) {
    const faces = shape.faces;
    if (faces.length > CORNER_FACES) return [];
    const key = (p) => p.map((x) => Math.round(x / CORNER_NEAR)).join(',');
    const good = new Map();
    const bad = new Set();
    for (const face of faces) {
      const outlines = faceOutlines(face);
      const cone = !outlines && coneTip(face);
      if (cone) {
        // A cone's point can move; nothing else of its side can.
        good.set(key(cone.tip), cone.tip);
        for (const p of facePoints(face)) if (len(sub(p, cone.tip)) >= CORNER_NEAR) bad.add(key(p));
        continue;
      }
      if (!outlines) {
        for (const p of facePoints(face)) bad.add(key(p));
        continue;
      }
      for (const p of outlines.loops.flat()) good.set(key(p), p);
      for (const wire of outlines.kept) for (const p of facePoints(wire)) bad.add(key(p));
    }
    const plain = [...good].filter(([k]) => !bad.has(k)).map(([, p]) => p);
    return bad.size ? [...plain, ...sharpCorners(faces, plain)] : plain;
  }
  // The points besides those known where sharp edges meet, or one turns a corner: not where an edge
  // only starts and ends (the seam of a round face), runs smoothly on into the next, or lies
  // between two faces that run smoothly on into each other (the border of a rounding). Those on
  // an edge too winding to follow a move (a thread) are left out.
  const SMOOTH = 0.01; // radians two faces, or two edges, may turn and still run smoothly on
  function sharpCorners(faces, known) {
    const oc = r.getOC();
    const edges = new Map(); // hash -> [{ edge, uses: [face number, the edge as that face has it] }]
    const { TopAbs_EDGE, TopAbs_SHAPE } = oc.TopAbs_ShapeEnum;
    faces.forEach((face, f) => {
      const explorer = new oc.TopExp_Explorer(face.wrapped, TopAbs_EDGE, TopAbs_SHAPE);
      for (; explorer.More(); explorer.Next()) {
        const edge = lent(oc.TopoDS.Edge(explorer.Current()));
        if (oc.BRep_Tool.Degenerated(edge)) continue;
        const hash = oc.ReplicadShapeHasher.HashCode(edge, 2147483647);
        if (!edges.has(hash)) edges.set(hash, []);
        const had = edges.get(hash).find((one) => one.edge.IsSame(edge));
        if (had) had.uses.push([f, edge]);
        else edges.get(hash).push({ edge, uses: [[f, edge]] });
      }
      explorer.delete();
    });
    const key = (p) => p.map((x) => Math.round(x / 1e-4)).join(',');
    const done = new Set(known.map(key));
    const ends = new Map(); // point -> { p, ways: the ways sharp edges leave it, edges }
    const normalAt = ([f, edge], s) => {
      const surface = new oc.BRepAdaptor_Surface(faces[f].wrapped, true);
      const curve = new oc.BRepAdaptor_Curve2d(edge, faces[f].wrapped);
      const [p, du, dv] = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
      try {
        const q = curve.Value(curve.FirstParameter() + (curve.LastParameter() - curve.FirstParameter()) * s);
        surface.D1(q.X(), q.Y(), p, du, dv);
        q.delete();
        return mul(unit(cross([du.X(), du.Y(), du.Z()], [dv.X(), dv.Y(), dv.Z()])), reversedIn(faces[f].wrapped) ? -1 : 1);
      } finally {
        for (const temp of [surface, curve, p, du, dv]) temp.delete();
      }
    };
    for (const { edge, uses } of [...edges.values()].flat()) {
      if (uses.length !== 2 || uses[0][0] === uses[1][0]) continue;
      const curve = new oc.BRepAdaptor_Curve(edge);
      const [a, b] = [curve.FirstParameter(), curve.LastParameter()];
      const at = (s) => { const q = curve.Value(a + (b - a) * s); const p = [q.X(), q.Y(), q.Z()]; q.delete(); return p; };
      for (const [end, next] of [[0, 1e-3], [1, 1 - 1e-3]]) {
        const p = at(end);
        const k = key(p);
        if (done.has(k)) continue;
        const [m, n] = uses.map((use) => normalAt(use, end ? 0.99 : 0.01));
        if (dot(m, n) > Math.cos(SMOOTH)) continue;
        if (!ends.has(k)) ends.set(k, { p, ways: [], edges: new Set() });
        ends.get(k).ways.push(unit(sub(at(next), p)));
        ends.get(k).edges.add(edge);
      }
      curve.delete();
    }
    const follows = new Map(); // edge -> whether a curve can be put through it
    const followed = (edge) => {
      if (!follows.has(edge)) {
        const side = edgeLine(edge);
        follows.set(edge, side.straight || spansFor(side) > 0);
        side.done();
      }
      return follows.get(edge);
    };
    return [...ends.values()]
      .filter(({ ways, edges: own }) => (ways.length > 2 || (ways.length === 2 && len(cross(...ways)) > SMOOTH)) && [...own].every(followed))
      .map(({ p }) => p);
  }

  const FOLLOW_NEAR = 2e-5; // mm a face made again may be from the one it was
  const END_NEAR = 2e-4; // mm the ends of two edges that meet at a corner may be apart
  // An edge of the kernel's as one of replicad's, which deletes what it is given in its own time.
  const ownEdge = (edge) => new r.Edge(r.getOC().TopoDS.Edge(lent(edge.Oriented(edge.Orientation()))));
  // The corner an edge starts at (end 0) or ends at (end 1), the way it runs round its face: the
  // kernel's own (a TopoDS_Vertex), or null. An edge made anew beside it has to end on that very
  // corner, not on another at the same place: a hole that touches the outline there shares it,
  // and a face whose hole and outline meet without a corner in common is no face to the kernel
  // (a corner of such a face moved on one side of the touch and not on the other, as the order
  // of its edges had it).
  function cornerOn(edge, end) {
    const oc = r.getOC();
    const want = end ? oc.TopAbs_Orientation.TopAbs_REVERSED : oc.TopAbs_Orientation.TopAbs_FORWARD;
    const explorer = new oc.TopExp_Explorer(edge, oc.TopAbs_ShapeEnum.TopAbs_VERTEX, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    try {
      for (; explorer.More(); explorer.Next()) {
        const found = explorer.Current();
        if (found.Orientation() === want) return lent(oc.TopoDS.Vertex(found));
      }
      return null;
    } finally {
      explorer.delete();
    }
  }
  const cornerPoint = (corner) => {
    const at = r.getOC().BRep_Tool.Pnt(corner);
    try {
      return [at.X(), at.Y(), at.Z()];
    } finally {
      at.delete();
    }
  };
  // That corner where it is at p, to within what a corner may be off (else null).
  const cornerAt = (edge, end, p) => {
    const corner = cornerOn(edge, end);
    return corner && len(sub(cornerPoint(corner), p)) < CORNER_NEAR ? corner : null;
  };
  // An edge as a side of an outline: { to(s), straight, done() }, s from 0 to 1 the way it runs.
  function edgeLine(edge) {
    const oc = r.getOC();
    const curve = new oc.BRepAdaptor_Curve(edge);
    const [a, b] = [curve.FirstParameter(), curve.LastParameter()];
    const back = reversedIn(edge);
    const held = new Map();
    const to = (s) => {
      const f = back ? 1 - s : s;
      if (!held.has(f)) {
        const q = curve.Value(a + (b - a) * f);
        held.set(f, [q.X(), q.Y(), q.Z()]);
        q.delete();
      }
      return held.get(f);
    };
    return { to, straight: straightEdge(ownEdge(edge)), done: () => curve.delete() };
  }
  // The fewest spans a smooth curve follows a side in, or 0 where none does.
  const spansFor = (side) => SPANS.find((n) => splineMiss(Array.from({ length: n + 1 }, (_, i) => side.to(i / n)), side.to) < FOLLOW_NEAR) || 0;

  // A face read for planFace: { flat, loops, point }, with the kernel's own in each side (edge, and
  // order, its place among the face's edges) and done() to let go of it all. moveOf(p): how far the
  // corner at p moves, or null.
  function readFace(face, moveOf) {
    const oc = r.getOC();
    const { TopAbs_EDGE, TopAbs_WIRE, TopAbs_SHAPE } = oc.TopAbs_ShapeEnum;
    // Seen from its surface's own front, so that its outline runs with the face on its left.
    const front = lent(oc.TopoDS.Face(lent(face.wrapped.Oriented(oc.TopAbs_Orientation.TopAbs_FORWARD))));
    const surface = new oc.BRepAdaptor_Surface(front, true);
    const held = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
    const ends = [surface, ...held];
    const read = (u, v) => { surface.D1(u, v, ...held); return held.map((one) => [one.X(), one.Y(), one.Z()]); };
    const flat = String(face.geomType) === 'PLANE';
    const [o, x, y] = flat ? read(0, 0) : [];
    const middle = flat ? null : read((surface.FirstUParameter() + surface.LastUParameter()) / 2, (surface.FirstVParameter() + surface.LastVParameter()) / 2);
    const [su, sv] = flat ? [1, 1] : [len(middle[1]) || 1, len(middle[2]) || 1];
    const point = flat ? ([u, v]) => add(o, add(mul(x, u), mul(y, v))) : ([u, v]) => read(u / su, v / sv)[0];
    const loops = [];
    let order = 0;
    const wires = new oc.TopExp_Explorer(front, TopAbs_WIRE, TopAbs_SHAPE);
    for (; wires.More(); wires.Next()) {
      const sides = [];
      const explorer = new oc.TopExp_Explorer(wires.Current(), TopAbs_EDGE, TopAbs_SHAPE);
      for (; explorer.More(); explorer.Next()) {
        const edge = lent(oc.TopoDS.Edge(explorer.Current()));
        const tip = oc.BRep_Tool.Degenerated(edge);
        let line = null;
        if (!tip) {
          line = edgeLine(edge);
          ends.push({ delete: line.done });
        }
        let at;
        if (flat) at = (s) => { const q = sub(line.to(s), o); return [dot(q, x), dot(q, y)]; };
        else {
          const curve = new oc.BRepAdaptor_Curve2d(edge, front);
          ends.push(curve);
          const [a, b] = [curve.FirstParameter(), curve.LastParameter()];
          const back = reversedIn(edge);
          at = (s) => { const q = curve.Value(back ? b - (b - a) * s : a + (b - a) * s); const uv = [q.X() * su, q.Y() * sv]; q.delete(); return uv; };
        }
        const one = tip ? point(at(0)) : null;
        const to = tip ? () => one : line.to;
        const [da, db] = [0, 1].map((s) => moveOf(to(s)) || [0, 0, 0]);
        sides.push({ at, to, da, db, straight: !tip && line.straight, point: tip, edge, order: order++ });
      }
      explorer.delete();
      // In order round the outline: each side from where the last ended.
      const loop = sides.splice(0, 1);
      while (sides.length) {
        const end = loop[loop.length - 1].at(1);
        const far = sides.map((side) => { const q = side.at(0); return Math.hypot(q[0] - end[0], q[1] - end[1]); });
        loop.push(...sides.splice(far.indexOf(Math.min(...far)), 1));
      }
      loops.push(loop);
    }
    wires.delete();
    return { face, front, flat, loops, point, scale: [su, sv], done: () => { for (const temp of ends) temp.delete(); } };
  }
  // Where along a curved side its points are read: at n even steps, and, for an outline that is
  // tested for crossing itself, at `ends` more beside each end, each half as far from it as the
  // one before. A curved side can touch its neighbor where they meet (a round hole that just
  // touches a straight edge), and a move then takes one across the other within a hair of the
  // corner, which the even steps step over: the kernel made the face, found it no face, and
  // refused, where the preview had shown the move.
  const ENDS = 8;
  const stepsAlong = (n, ends = 0) => {
    const beside = Array.from({ length: ends }, (_, k) => 2 ** (k - ends) / n);
    return [0, ...beside, ...Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), ...beside.map((s) => 1 - s).reverse(), 1];
  };
  const sidePoints = (side, n, ends = 0) => (side.straight || side.point ? [0, 1] : stepsAlong(n, ends)).map((s) => ({ p: side.to(s), d: add(mul(side.da, 1 - s), mul(side.db, s)) }));
  // A loop's points round it and how far each moves, none twice.
  const loopPoints = (loop, n, ends = 0) => loop.filter((side) => !side.point).flatMap((side) => sidePoints(side, n, ends).slice(0, -1));

  // Arrays for OpenCascade, kept in temps to be deleted.
  function filled(kind, values, temps) {
    const array = new (r.getOC()[`NCollection_Array1_${kind}`])(1, values.length);
    temps.push(array);
    values.forEach((v, i) => array.SetValue(i + 1, v));
    return array;
  }
  const pointArray = (kind, pts, temps) => filled(kind, pts.map((p) => { const q = new (r.getOC()[kind])(...p); temps.push(q); return q; }), temps);
  const knotsFor = (count) => (count === 2 ? [[0, 2], [1, 2]] : splineKnots(count - 1));
  const splineTerms = (count, temps) => { const list = knotsFor(count); return [filled('double', list.map(([k]) => k), temps), filled('int', list.map(([, m]) => m), temps)]; };
  // A smooth edge through points.
  // from, to: as lineEdge takes them; the curve then ends on those corners' own points.
  function splineEdge(given, from = null, to = null) {
    const oc = r.getOC();
    const temps = [];
    const pts = given.slice();
    if (from) pts[0] = cornerPoint(from);
    if (to) pts[pts.length - 1] = cornerPoint(to);
    try {
      const curve = new oc.Geom_BSplineCurve(pointArray('gp_Pnt', polesThrough(pts), temps), ...splineTerms(pts.length, temps), pts.length === 2 ? 1 : 3, false);
      let maker = null;
      if (from || to) {
        const corner = (own, at) => {
          if (own) return own;
          const pnt = new oc.gp_Pnt(...at);
          temps.push(pnt);
          return lent(new oc.BRepBuilderAPI_MakeVertex(pnt).Vertex());
        };
        maker = new oc.BRepBuilderAPI_MakeEdge(curve, corner(from, pts[0]), corner(to, pts[pts.length - 1]));
      }
      if (!maker?.IsDone()) maker = new oc.BRepBuilderAPI_MakeEdge(curve);
      if (!maker.IsDone()) throw new Error('CORNER_FOLD');
      return new r.Edge(maker.Edge());
    } finally {
      for (const temp of temps) temp.delete();
    }
  }
  // A smooth face through a grid of points; flat where they are.
  function gridPatch(rows) {
    const oc = r.getOC();
    const flat = flatness([...rows[0], ...rows.slice(1).map((row) => row[row.length - 1]), ...[...rows[rows.length - 1]].reverse().slice(1), ...rows.slice(1, -1).map((row) => row[0]).reverse()]);
    if (rows.flat().every((p) => Math.abs(dot(sub(p, flat.o), flat.n)) < CORNER_FLAT)) {
      const sides = [rows[0], rows.map((row) => row[row.length - 1]), [...rows[rows.length - 1]].reverse(), rows.map((row) => row[0]).reverse()];
      const reach = (pts) => pts.reduce((most, p) => Math.max(most, len(sub(p, pts[0]))), 0);
      try {
        return r.makeFace(r.assembleWire(sides.filter((pts) => reach(pts) > TIGHT).map((pts) => splineEdge(pts))));
      } catch { /* not flat enough for the kernel: a surface through them, then */ }
    }
    const across = rows.map(polesThrough);
    const up = across[0].map((_, i) => polesThrough(across.map((row) => row[i])));
    const temps = [];
    try {
      const poles = new oc.NCollection_Array2_gp_Pnt(1, up.length, 1, rows.length);
      temps.push(poles);
      up.forEach((line, i) => line.forEach((p, j) => {
        const q = new oc.gp_Pnt(...p);
        poles.SetValue(i + 1, j + 1, q);
        q.delete();
      }));
      const [[uKnots, uMults], [vKnots, vMults]] = [splineTerms(up.length, temps), splineTerms(rows.length, temps)];
      const surface = new oc.Geom_BSplineSurface(poles, uKnots, vKnots, uMults, vMults, up.length === 2 ? 1 : 3, rows.length === 2 ? 1 : 3, false, false);
      temps.push(surface);
      const maker = new oc.BRepBuilderAPI_MakeFace(surface, TIGHT);
      temps.push(maker);
      if (!maker.IsDone()) throw new Error('CORNER_FOLD');
      return new r.Face(maker.Face());
    } finally {
      for (const temp of temps) temp.delete();
    }
  }
  // A flat face within loops of edges, the outer one first. The kernel takes a hole that runs the
  // wrong way round for the plane it found as no hole, so they are then turned over.
  function flatWithin(loops) {
    const oc = r.getOC();
    const [outer, ...holes] = loops.map((edges) => r.assembleWire(edges));
    let made = null;
    for (const turned of holes.length ? [false, true] : [false]) {
      const maker = new oc.BRepBuilderAPI_MakeFace(outer.wrapped, true);
      try {
        if (!maker.IsDone()) throw new Error('CORNER_FOLD');
        for (const hole of holes) maker.Add(lent(oc.TopoDS.Wire(turned ? lent(hole.wrapped.Reversed()) : hole.wrapped)));
        made = new r.Face(maker.Face());
      } finally {
        maker.delete();
      }
      if (!holes.length || isWhole(r, made)) return made;
    }
    throw new Error('CORNER_FOLD');
  }
  const outerFirst = (read) => {
    const size = (loop) => Math.abs(area2(loop.flatMap((side) => [0, 0.25, 0.5, 0.75].map(side.at))));
    read.loops.sort((a, b) => size(b) - size(a));
    return read;
  };

  // What stays of a face beside its crease (rest, from planFace), n the spans of a crease.
  function restFace(read, rest, n) {
    const oc = r.getOC();
    const places = Array.from({ length: n + 1 }, (_, i) => i / n);
    // What is left of a face cannot be cut off by a crease where the face pinches to nothing at a
    // corner (two of its edges touching there): the crease crosses its neighbor beside the
    // corner, and what is made is no face. Such a face cannot bend to follow: the corner is stiff.
    // Left to the check of the whole solid, it was called a fold, and the preview showed the move.
    const whole = (face) => {
      if (!isWhole(r, face)) throw new Error('CORNER_STIFF');
      return face;
    };
    if (read.flat) {
      const loops = rest.map((loop) => loop.filter((one) => !one.side?.point));
      const creaseOf = ({ at, straight }) => (straight ? [0, 1] : places).map((s) => read.point(at(s)));
      // A crease may cross neither the outline it is part of nor a hole: asked of the points
      // themselves, since the kernel's check of the face lets a crossing by beside a corner that
      // a hole and the outline share, and the face made cannot then be drawn.
      const creases = loops.map(() => []);
      const outlines = loops.map((loop, k) => loop.flatMap((one) => {
        const pts = one.side ? sidePoints(one.side, n, ENDS).map(({ p }) => p) : creaseOf(one);
        return pts.slice(0, -1).map((p) => ({ p, crease: !one.side }));
      }).map(({ p, crease }, i) => {
        if (crease) creases[k].push(i);
        return p;
      }));
      const lay = flatness(outlines[0]).n;
      if (outlines.some((pts, k) => creases[k].length > 0 && loopCrosses(pts, lay, creases[k])) || loopsCross(outlines, lay, creases)) throw new Error('CORNER_STIFF');
      let made = null;
      try {
        made = flatWithin(loops.map((loop) => loop.map((one, i) => {
          if (one.side) return ownEdge(one.side.edge);
          // A crease ends on the corners of the sides it runs between (cornerOn says why).
          const pts = creaseOf(one);
          const [before, after] = [loop[(i + loop.length - 1) % loop.length].side, loop[(i + 1) % loop.length].side];
          const [from, to] = [before ? cornerAt(before.edge, 1, pts[0]) : null, after ? cornerAt(after.edge, 0, pts[pts.length - 1]) : null];
          return one.straight ? lineEdge(pts[0], pts[1], from, to) : splineEdge(pts, from, to);
        })));
      } catch {
        // No face within these edges: the face cannot be creased here, which is not a fold.
        throw new Error('CORNER_STIFF');
      }
      return whole(made);
    }
    // On the face's own surface, with the edges it has there; a crease is drawn on that surface.
    const temps = [];
    const keep = (value) => (temps.push(value), value);
    const place = keep(new oc.TopLoc_Location());
    const surface = oc.BRep_Tool.Surface(read.front, place);
    const home = keep(new oc.TopLoc_Location());
    const own = [];
    const explorer = keep(new oc.TopExp_Explorer(read.front.Located(home), oc.TopAbs_ShapeEnum.TopAbs_EDGE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE));
    for (; explorer.More(); explorer.Next()) own.push(lent(oc.TopoDS.Edge(explorer.Current())));
    try {
      const wires = rest.map((loop) => {
        const maker = keep(new oc.BRepBuilderAPI_MakeWire());
        const sides = loop.filter((one) => !one.side?.point);
        for (const [i, { side, at }] of loop.entries()) {
          if (side) {
            maker.Add(own[side.order]);
            continue;
          }
          const uv = places.map((s) => at(s).map((x, k) => x / read.scale[k]));
          const curve = new oc.Geom2d_BSplineCurve(pointArray('gp_Pnt2d', polesThrough(uv), temps), ...splineTerms(uv.length, temps), 3, false);
          // A crease ends on the corners of the sides it runs between, where the kernel takes
          // them for its ends (cornerOn says why).
          const k = sides.indexOf(loop[i]);
          const [before, after] = [sides[(k + sides.length - 1) % sides.length].side, sides[(k + 1) % sides.length].side];
          const [from, to] = [before && cornerOn(own[before.order], 1), after && cornerOn(own[after.order], 0)];
          // An end that is on no side (it meets another crease) keeps the corner made for it.
          const plain = keep(new oc.BRepBuilderAPI_MakeEdge(curve, surface));
          let made = null;
          if ((from || to) && plain.IsDone()) {
            const loose = plain.Edge();
            made = keep(new oc.BRepBuilderAPI_MakeEdge(curve, surface, from || cornerOn(loose, 0), to || cornerOn(loose, 1)));
          }
          const edge = (made?.IsDone() ? made : plain).Edge();
          if (!oc.BRepLib.BuildCurve3d(edge, 1e-6)) throw new Error('CORNER_STIFF');
          maker.Add(edge);
        }
        if (!maker.IsDone()) throw new Error('CORNER_STIFF');
        return maker.Wire();
      });
      const maker = keep(new oc.BRepBuilderAPI_MakeFace(surface, wires[0], false));
      if (!maker.IsDone()) throw new Error('CORNER_STIFF');
      for (const wire of wires.slice(1)) maker.Add(wire);
      return whole(new r.Face(oc.TopoDS.Face(keep(keep(maker.Face()).Moved(place)))));
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // The spans every face that follows is read in, so that they meet: as many as their edges need.
  function followSpans(reads) {
    let n = SPANS[0];
    for (const { loops } of reads) {
      for (const side of loops.flat()) {
        if (side.straight || side.point || (!sideMoves(side) && (loops.length > 1 || loops[0].length > 4))) continue;
        const own = spansFor(side);
        // A side that stays where it is and that no such curve follows does not make the corner
        // stiff: a face that stays flat keeps that edge as it is (stillFlat), and one that bends
        // is then creased rather than made one patch (planFace), which keeps it too.
        if (!own && !sideMoves(side)) continue;
        if (!own) throw new Error('CORNER_STIFF');
        n = Math.max(n, own);
      }
    }
    return n;
  }
  // The plans of the faces that follow: { n, plans }, a plan null where a face cannot.
  function followPlans(reads) {
    let best = null;
    const from = followSpans(reads);
    for (const n of SPANS.filter((count) => count >= from)) {
      const plans = reads.map((read) => planFace(read, n, FOLLOW_NEAR));
      if (plans.every(Boolean)) return { n, plans };
      best ??= { n, plans };
      if (n >= 64) break;
    }
    return best;
  }
  // Where a face's outline stays in one plane as its corners move, that face made again: its edges
  // moved, its holes as they are or moved too. Null where it bends.
  // Whether a flat face's outline, read at n spans, stays in one plane as its corners move.
  function staysFlat(read, n) {
    if (!read.flat) return false;
    const moved = read.loops.map((loop) => loopPoints(loop, n).map(({ p, d }) => add(p, d)));
    const plane = flatness(moved[0]);
    return !moved.flat().some((p) => Math.abs(dot(sub(p, plane.o), plane.n)) > CORNER_FLAT);
  }
  function stillFlat(read, n) {
    if (!staysFlat(read, n)) return null;
    const fine = read.loops.map((loop) => loopPoints(loop, n, ENDS));
    const now = fine.map((loop) => loop.map(({ p, d }) => add(p, d)));
    if (fine.some((loop, i) => faceTurns(loop.map(({ p }) => p), now[i]))) throw new Error('CORNER_FOLD');
    // Nor may a side that moves cross a hole. The kernel's own check of a face lets such a
    // crossing by beside a corner the hole and the outline share (a hole that touches a side),
    // and the face then made cannot be drawn: the solid showed with that face missing.
    const stirred = (loop) => loop.flatMap(({ d }, i) => (len(d) > 0 || len(loop[(i + 1) % loop.length].d) > 0 ? [i] : []));
    if (loopsCross(now, flatness(now[0]).n, fine.map(stirred))) throw new Error('CORNER_FOLD');
    const face = flatWithin(read.loops.map((loop) => loop.filter((side) => !side.point).map((side) => {
      if (!sideMoves(side)) return ownEdge(side.edge);
      const pts = sidePoints(side, n).map(({ p, d }) => add(p, d));
      const [from, to] = [len(side.da) < TIGHT ? cornerAt(side.edge, 0, pts[0]) : null, len(side.db) < TIGHT ? cornerAt(side.edge, 1, pts[pts.length - 1]) : null];
      return side.straight ? lineEdge(pts[0], pts[pts.length - 1], from, to) : splineEdge(pts, from, to);
    })));
    // An outline that crosses itself by less than its points show makes no face: said here,
    // before the solid is sewn of it and checked.
    if (!isWhole(r, face)) throw new Error('CORNER_FOLD');
    return face;
  }
  // The faces made of one that follows, by its plan.
  function followedFaces(read, plan, n) {
    if (!plan) throw new Error('CORNER_STIFF');
    const out = plan.rest ? [restFace(read, plan.rest, n)] : [];
    for (const { grid, poly, moves } of plan.strips) {
      if (poly) {
        out.push(...remadeFace([poly], [movedPoints(poly, moves)]));
        continue;
      }
      if (gridTurns(grid)) throw new Error('CORNER_FOLD');
      out.push(gridPatch(grid.p.map((row, j) => movedPoints(row, grid.d[j]))));
    }
    return out;
  }
  // Whether a face is made again from its corners alone (remadeFace), or a cone's side from its
  // point, rather than following as corners.js plans it.
  const plainFace = (outlines) => Boolean(outlines) && outlines.loops.length === 1 && !outlines.kept.length;
  const tipOnly = (face, picked) => {
    const cone = coneTip(face);
    return cone && picked(cone.tip) && !cone.base.some((edge) => picked(tuple(edge.startPoint)) || picked(tuple(edge.endPoint))) ? cone : null;
  };

  // What a drag's preview needs to draw the faces that follow (previewMesh in geom.js): faces, each
  // { face, reversed, loops, strips, rest }: its number, whether it faces back from its surface's
  // front, its outlines where it is flat ([{ p, d }]), the
  // patches and flat pieces it becomes where it bends (null where it cannot), and the mesh of what
  // stays; and lines, the curved edges that move, as points ([{ p, d }]). A d is a corner's share of the move.
  const FINE_OUTLINE = 1024; // points
  function followPreview(base, corners) {
    const moveOf = (p) => (corners.some((q) => len(sub(p, q)) < END_NEAR) ? [1, 0, 0] : null);
    const reads = [];
    try {
      base.faces.forEach((face, f) => {
        if (!facePoints(face).some(moveOf) || plainFace(faceOutlines(face)) || tipOnly(face, moveOf)) return;
        reads.push(Object.assign(outerFirst(readFace(face, moveOf)), { number: f }));
      });
      if (!reads.length) return null;
      const { n, plans } = followPlans(reads);
      const shared = ({ p, d }) => ({ p, d: d[0] });
      // A flat face's outline is drawn finely, so its curved edges meet the faces beside them,
      // unless it has so many (a gear's end, a plate of holes) that the preview, which tests and
      // fills the outline at every step of the drag, would be slower than the kernel: then by
      // the fewest points a plan goes by.
      const busy = (read) => read.loops.flat().filter((side) => !side.point && !side.straight).length * 64 > FINE_OUTLINE;
      const fine = (read) => (busy(read) ? Math.min(n, 16) : 64);
      const faces = reads.map((read, i) => {
        let plan = plans[i];
        let rest = null;
        // What stays of a face that bends cannot always be made (a hole that touches the
        // outline): tried again as a move plans it, and failing that the face has no strips,
        // so that the preview refuses a move that bends it, as the kernel will, and shows the
        // moves that keep it flat. Thrown from here, the corner had no preview at all, and a slow
        // solid was built at every step of its drag.
        const made = (one, spans) => (one?.rest ? restFace(read, one.rest, spans).mesh(DISPLAY) : null);
        try {
          rest = made(plan, n);
        } catch {
          try {
            const own = followPlans([read]);
            [plan] = own.plans;
            rest = made(plan, own.n);
          } catch {
            plan = null;
          }
        }
        // Its triangles seen from the front of the face's surface, as the patches run.
        if (rest && read.flat && rest.triangles.length >= 3) {
          const [a, b, c] = rest.triangles.slice(0, 3).map((k) => rest.vertices.slice(k * 3, k * 3 + 3));
          if (dot(cross(sub(b, a), sub(c, a)), cross(sub(read.point([1, 0]), read.point([0, 0])), sub(read.point([0, 1]), read.point([0, 0])))) < 0) rest.triangles.reverse();
        }
        return {
          face: read.number,
          reversed: reversedIn(read.face.wrapped),
          loops: read.flat ? read.loops.map((loop) => loopPoints(loop, fine(read), busy(read) ? 3 : ENDS).map(shared)) : null,
          strips: plan && plan.strips.map(({ grid, poly, moves }) => (poly ? { poly, shares: moves.map((d) => d[0]) } : { p: grid.p, shares: grid.d.map((row) => row.map((d) => d[0])) })),
          rest: rest ? { positions: Array.from(rest.vertices), indices: Array.from(rest.triangles) } : null
        };
      });
      const lines = reads.flatMap((read) => read.loops.flat()).filter((side) => !side.point && sideMoves(side)).map((side) => sidePoints(side, n).map(shared));
      return { faces, lines };
    } finally {
      for (const read of reads) read.done();
    }
  }
  const loopWire = (pts) => r.assembleWire(pts.map((p, i) => lineEdge(p, pts[(i + 1) % pts.length])));
  // A face made again from its loops of corners, moved: flat, a twisted patch, or triangles.
  function remadeFace(loops, moved) {
    if (flatness(moved.flat()).off < CORNER_FLAT) {
      if (loops.some((loop, i) => faceTurns(loop, moved[i]))) throw new Error('CORNER_FOLD');
      // A hole runs round the other way from the outline it is in.
      const way = flatness(moved[0]).n;
      const holes = moved.slice(1).map((hole) => (dot(flatness(hole).n, way) > 0 ? [...hole].reverse() : hole));
      return [r.makeFace(loopWire(moved[0]), holes.map(loopWire))];
    }
    // A face that would turn over on itself, as no test of one face crossing another sees.
    if (faceTurns(loops[0], moved[0])) throw new Error('CORNER_FOLD');
    const [pts] = moved;
    if (pts.length === 4) {
      // Two opposite sides run the same way, so the patch between them does not twist through itself.
      // The kernel's loft turns one round where it thinks that twists less, which joined a wedge's
      // side corner to corner across it, leaving it open (sewnShell): not asked to here.
      const [a, b, c, d] = pts;
      const oc = r.getOC();
      const builder = new oc.BRepOffsetAPI_ThruSections(false, true, 1e-6);
      const [one, two] = [r.assembleWire([lineEdge(a, b)]), r.assembleWire([lineEdge(d, c)])];
      try {
        builder.CheckCompatibility(false);
        builder.AddWire(one.wrapped);
        builder.AddWire(two.wrapped);
        builder.Build();
        if (!builder.IsDone()) throw new Error('CORNER_FOLD');
        return fresh(builder.Shape()).faces;
      } finally {
        builder.delete();
        one.delete();
        two.delete();
      }
    }
    // Cut one way whatever corner the outline starts at, as a drag's preview cuts it.
    const triangles = loopTriangles(loops[0]);
    if (!triangles) throw new Error('CORNER_FOLD');
    return triangles
      .filter((tri) => len(cross(sub(pts[tri[1]], pts[tri[0]]), sub(pts[tri[2]], pts[tri[0]]))) > TIGHT)
      .map((tri) => r.makeFace(loopWire(tri.map((i) => pts[i]))));
  }
  // The faces of one shell sewn into a shell again, refused where they leave a gap. Whether they
  // fold through one another is asked of the solid's display mesh, once it is made (foldsIn).
  function sewnShell(faces, near) {
    const [shell, more] = sewnShells(faces, near);
    if (!shell || more) throw new Error('CORNER_FOLD');
    return shell;
  }
  function sewnShells(faces, near = CORNER_NEAR * 10) {
    const oc = r.getOC();
    const sewer = new oc.BRepBuilderAPI_Sewing(near, true, true, true, false);
    try {
      for (const face of faces) sewer.Add(face.wrapped);
      sewer.Perform();
      if (sewer.NbFreeEdges() > 0) throw new Error('CORNER_FOLD');
      const sewn = fresh(sewer.SewedShape());
      return sewn instanceof r.Shell ? [sewn] : shellsOf(sewn);
    } finally {
      sewer.delete();
    }
  }
  // A solid of its shells: the outer one and any cavities in it, each turned the right way round.
  function solidOfShells(shells) {
    const oc = r.getOC();
    const fixer = new oc.ShapeFix_Solid();
    const maker = new oc.BRepBuilderAPI_MakeSolid();
    let many = null;
    const temps = [];
    const kept = (value) => { temps.push(value); return value; };
    try {
      let solid;
      if (shells.length === 1) solid = shellSolid(fixer, shells[0]);
      else {
        for (const shell of shells) maker.Add(kept(oc.TopoDS.Shell(shell.wrapped)));
        many = new oc.ShapeFix_Solid(kept(maker.Solid()));
        many.Perform(kept(new oc.Message_ProgressRange()));
        solid = fresh(many.Solid());
      }
      if (!(solid instanceof r.Solid) || !isWhole(r, solid) || !(r.measureVolume(solid) > TIGHT)) throw new Error('CORNER_FOLD');
      return solid;
    } finally {
      for (const temp of temps) temp.delete();
      if (many) many.delete();
      maker.delete();
      fixer.delete();
    }
  }
  // Whether a display mesh (see meshWith) passes through itself within box: its triangles of
  // different faces are compared. It was meshed a second time for this, as finely, which took as
  // long as showing it. Its points are single precision, so a crossing must reach a thousandth of
  // the way into a triangle to count, where any real fold reaches far further.
  const FOLD_EPS = 1e-3;
  function foldsIn(mesh, box, slack = 0) {
    const { positions, indices, faceGroups } = mesh;
    const faceOf = new Int32Array(indices.length / 3);
    for (let f = 0; f < faceGroups.length / 2; f++) faceOf.fill(f, faceGroups[f * 2] / 3, (faceGroups[f * 2] + faceGroups[f * 2 + 1]) / 3);
    return meshFolds(positions, indices, box, FOLD_EPS, faceOf, slack);
  }

  // A solid's mesh as the kernel makes it, its faces meeting at the same points along every edge.
  // The display mesh draws whole patches by rows of their own (gridFace): along a curved edge
  // between two, they cross by as much as each strays from it, which is no fold. So a solid of
  // faces that follow is refused only where this mesh folds too, by more than it strays itself.
  function sharedMesh(solid) {
    const { vertices, triangles, faceGroups } = solid.clone().mesh(DISPLAY);
    return { positions: vertices, indices: triangles, faceGroups: faceGroups.flatMap(({ start, count }) => [start, count]) };
  }

  // A solid with corners moved: moves, [{ p, by }], each the corner at p moved by the vector by.
  // { solid, box, followed }: box, where the change was made, for foldsIn; followed, whether a face
  // followed as corners.js plans it.
  function movedCorners(base, moves) {
    const moveOf = (p, near = CORNER_NEAR) => moves.find((m) => len(sub(p, m.p)) < near);
    // Only corners that are offered: a point where an edge merely starts (a round face's seam) is none.
    const offered = movableCorners(base);
    if (!moves.every((m) => offered.some((p) => len(sub(p, m.p)) < END_NEAR))) throw new Error('NO_CORNER');
    const picked = (p) => Boolean(moveOf(p, END_NEAR));
    const move = (p) => {
      const m = moveOf(p, END_NEAR);
      return m ? add(p, m.by) : p;
    };
    const box = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    const grow = (p) => p.forEach((x, k) => {
      box[0][k] = Math.min(box[0][k], x);
      box[1][k] = Math.max(box[1][k], x);
    });
    // Each shell is made again by itself: the faces of an object of several pieces (the letters of
    // a word), or of a solid with a cavity, sewn all together make no one shell, and every move of
    // their corners was refused. A shell none of whose corners moves stays as it is.
    const pieces = base.solids.length > 1 ? base.solids : [base];
    const groups = pieces.flatMap((piece, at) => shellsOf(piece).map((shell) => ({ at, shell, faces: [], touched: false })));
    const reads = [];
    let touched = 0;
    try {
      for (const group of groups) for (const face of group.shell.faces) {
        const { faces } = group;
        if (!facePoints(face).some(picked)) {
          faces.push(face);
          continue;
        }
        touched++;
        group.touched = true;
        const outlines = faceOutlines(face);
        if (plainFace(outlines)) {
          const { loops } = outlines;
          const moved = loops.map((loop) => loop.map(move));
          [...loops.flat(), ...moved.flat()].forEach(grow);
          faces.push(...remadeFace(loops, moved));
          continue;
        }
        const cone = !outlines && tipOnly(face, picked);
        if (cone) {
          // A cone's side made again from its foot to where its point now is: straight lines from the
          // one to the other.
          const tip = move(cone.tip);
          // Its point may not go through the plane of its foot, which would turn the cone inside out
          // (a drag's preview, previewMesh in geom.js, stops there too).
          const foot = flatness(cone.base.flatMap((edge) => [0, 0.25, 0.5, 0.75].map((t) => tuple(edge.pointAt(t)))));
          if (foot.off < 1e-3 && !(dot(sub(tip, foot.o), foot.n) / dot(sub(cone.tip, foot.o), foot.n) > 1e-3)) throw new Error('CORNER_FOLD');
          [cone.tip, tip, ...cone.base.flatMap((edge) => [0, 0.25, 0.5, 0.75].map((t) => tuple(edge.pointAt(t))))].forEach(grow);
          const side = r.loft([r.assembleWire(cone.base.map((edge) => edge.clone()))], { ruled: true, endPoint: tip }, true);
          faces.push(...side.faces);
          continue;
        }
        reads.push(Object.assign(outerFirst(readFace(face, (p) => moveOf(p, END_NEAR)?.by)), { into: faces }));
      }
      if (!touched) throw new Error('NO_CORNER');
      if (reads.length) {
        const n = followSpans(reads);
        // The box of what changed holds an outline only where it moves, with each moving side's
        // other end: the rest of a face covers what it covered, so nothing can newly cross it
        // there, and held to the whole of a large face (a gear's end) the test for folds
        // (foldsIn) went through every triangle beside it.
        for (const loop of reads.flatMap((read) => read.loops)) {
          const pts = loopPoints(loop, n);
          const moves = pts.map(({ d }) => len(d) > 0);
          pts.forEach(({ p, d }, i) => {
            if (!moves[i] && !moves[(i + 1) % pts.length] && !moves[(i + pts.length - 1) % pts.length]) return;
            grow(p);
            grow(add(p, d));
          });
        }
        // The faces that bend settle the spans every edge that moves is read in (theirs can be
        // more): a face that stays flat reads its own by the same, so that it makes the very
        // curve of an edge that the face beyond it makes, not one a hair off it.
        const bent = reads.filter((read) => !staysFlat(read, n));
        const made = bent.length ? followPlans(bent) : null;
        for (const read of reads) {
          if (bent.includes(read)) continue;
          const flat = (made && made.n !== n && stillFlat(read, made.n)) || stillFlat(read, n);
          if (flat) read.into.push(flat);
        }
        if (made) {
          // A face that bends changes all over its strips, up to the crease they hinge on.
          for (const plan of made.plans) {
            for (const { grid, poly, moves } of plan ? plan.strips : []) {
              const [was, now] = poly ? [poly, movedPoints(poly, moves)] : [grid.p.flat(), grid.p.flatMap((row, j) => movedPoints(row, grid.d[j]))];
              [...was, ...now].forEach(grow);
            }
          }
          bent.forEach((read, i) => read.into.push(...followedFaces(read, made.plans[i], made.n)));
        }
      }
      const solids = pieces.map((piece, at) => {
        const own = groups.filter((group) => group.at === at);
        return own.some((group) => group.touched) ? solidOfShells(own.map((group) => (group.touched ? sewnShell(group.faces) : group.shell))) : piece.clone();
      });
      return { solid: together(solids), box, followed: reads.length > 0 };
    } finally {
      for (const read of reads) read.done();
    }
  }

  return {
    compoundOf, together, area2, CORNER_NEAR, faceOutlines, facePoints, movableCorners, cornerPoint, gridPatch, followPreview, loopWire, sewnShell,
    sewnShells, solidOfShells, foldsIn, sharedMesh, movedCorners
  };
}
