/* PanPhy3D kernel: the shapes kept under their keys, helpers every other part uses, and whether a
   solid is sound, its volume and its box. Part of kernel-core.js. */

import { add, cross, dot, len, mul, sub, unit } from './geom.js?v=20261227b';
import { FINE } from './sweep.js?v=20261227b';
import { castOnce, isWhole, sparePool } from './kernel-engine.js?v=20261227b';

export const DISPLAY = { tolerance: 0.05, angularTolerance: 0.25 };
export const FREE_FACES = ['BSPLINE_SURFACE', 'BEZIER_SURFACE', 'OFFSET_SURFACE', 'OTHER_SURFACE']; // whose solids the kernel's volume can be far out on
export const EXACT_FACES = ['PLANE', 'CYLINDRE', 'CONE', 'SPHERE', 'TORUS'];
export const TIGHT = 1e-6;
export const TAU = 2 * Math.PI;
export const tuple = (v) => [v.x, v.y, v.z];

export function baseParts(kernel) {
  const { r } = kernel;

  const spares = sparePool(r);
  // An engine object of this operation's alone, deleted when it ends: for a handle that is used
  // all through a function with many ways out.
  const lent = (value) => spares.spare(value);
  const shapes = new Map();

  function get(key) {
    const shape = shapes.get(key);
    if (!shape) throw new Error('UNKNOWN_SHAPE');
    return shape;
  }

  // A face of a solid that is kept, swept along v (an array, or a replicad Vector) into a prism: on
  // a copy of the face. replicad's basicFaceExtrusion builds on the face itself (MakePrism with
  // Copy false), and a boolean of that prism with the solid leaves something behind on the solid's
  // own edges each time: every step of a drag, made again from that solid, was slower than the
  // last (seven times after 400 pulls of a box's face), and in the end the engine's memory ran
  // out. A copy costs the faces beside it their place in the solid (they are made anew, and
  // meshed again), so commands run once still build on the face itself.
  const PULLS_SHARED = 30; // pulls of one solid that build on the face itself (pushPull)
  const pulls = new Map(); // shape key -> how often it has been pulled
  const facePrism = (face, v) => prismOn(face, v, true);
  // A face swept along v into a prism, built on the face itself as replicad's basicFaceExtrusion
  // builds it (which leaves the shape it casts in the engine's memory), or on a copy.
  function prismOn(face, v, copy = false) {
    const oc = r.getOC();
    const vec = new oc.gp_Vec(...(Array.isArray(v) ? v : v.toTuple()));
    const builder = new oc.BRepPrimAPI_MakePrism(face.wrapped, vec, copy, true);
    try {
      return fresh(builder.Shape());
    } finally {
      builder.delete();
      vec.delete();
    }
  }

  const fresh = (raw) => castOnce(r, raw);
  // The solid a shell encloses, by a ShapeFix_Solid.
  const shellSolid = (fixer, shell) => {
    const own = r.getOC().TopoDS.Shell(shell.wrapped);
    try {
      return fresh(fixer.SolidFromShell(own));
    } finally {
      own.delete();
    }
  };

  // Faces sewn into one solid: replicad's makeSolid, less the shapes it leaves in the engine for good.
  function welded(faces) {
    const oc = r.getOC();
    const sewer = new oc.BRepBuilderAPI_Sewing(1e-6, true, true, true, false);
    const fixer = new oc.ShapeFix_Solid();
    try {
      for (const face of faces) sewer.Add(face.wrapped);
      sewer.Perform();
      const shell = fresh(sewer.SewedShape());
      const solid = shell instanceof r.Shell ? shellSolid(fixer, shell) : null;
      if (!(solid instanceof r.Solid)) throw new Error('FAILED');
      return solid;
    } finally {
      fixer.delete();
      sewer.delete();
    }
  }
  // Faces and edges that run on into one another joined, as replicad's simplify joins them.
  function unified(shape) {
    const unifier = new (r.getOC().ShapeUpgrade_UnifySameDomain)(shape.wrapped, true, true, false);
    try {
      unifier.Build();
      return fresh(unifier.Shape());
    } finally {
      unifier.delete();
      shape.delete();
    }
  }

  // A straight edge from a to b, each [x, y, z], [x, y] or a replicad Vector. replicad's makeLine
  // leaves its two points and its builder in the engine's memory at every call.
  // from, to: corners of the kernel's own (TopoDS_Vertex) for it to run between, where it has
  // them; the other end is then made a corner at its point.
  function lineEdge(a, b, from = null, to = null) {
    const oc = r.getOC();
    const point = (v) => { const [x, y, z = 0] = Array.isArray(v) ? v : v.toTuple(); return new oc.gp_Pnt(x, y, z); };
    const [p, q] = [point(a), point(b)];
    const corner = (own, at) => own || lent(new oc.BRepBuilderAPI_MakeVertex(at).Vertex());
    let maker = from || to ? new oc.BRepBuilderAPI_MakeEdge(corner(from, p), corner(to, q)) : null;
    if (!maker?.IsDone()) maker = new oc.BRepBuilderAPI_MakeEdge(p, q);
    try {
      return new r.Edge(maker.Edge());
    } finally {
      p.delete();
      q.delete();
    }
  }

  // The shells of a compound, in order.
  function shellsOf(compound) {
    const oc = r.getOC();
    const explorer = new oc.TopExp_Explorer(compound.wrapped, oc.TopAbs_ShapeEnum.TopAbs_SHELL, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    const out = [];
    try {
      for (; explorer.More(); explorer.Next()) {
        const item = explorer.Current();
        out.push(new r.Shell(oc.TopoDS.Shell(item)));
        item.delete();
      }
    } finally {
      explorer.delete();
    }
    return out;
  }

  // A boolean result can come back as a compound: use the single solid when there is one.
  function tidy(shape) {
    const solids = shape.solids;
    if (solids.length === 0) throw new Error('EMPTY');
    return solids.length === 1 ? solids[0] : shape;
  }

  // The edges of outlines as curves for a sweep about the z axis (see sweep.js), but for those
  // that lie along the axis, which sweep no face.
  function curvesOf(wires) {
    return wires.flatMap((wire) => wire.edges).map((edge) => ({ pts: sampled(edge.wrapped) }))
      .filter(({ pts }) => pts.length > 1 && pts.some(([x, y]) => Math.hypot(x, y) > 1e-7));
  }

  // Steps: { t: [x, y, z] } moves, { r: { angle, axis, center } } turns, { s: { k, center } } scales,
  // { m: { normal, origin } } mirrors across a plane.
  // replicad's transforms delete their source, so they always work on a clone.
  function transformed(shape, steps) {
    let out = shape.clone();
    for (const step of steps || []) {
      if (step.t) out = out.translate(step.t);
      else if (step.r) out = out.rotate(step.r.angle, step.r.center, step.r.axis);
      else if (step.s) out = out.scale(step.s.k, step.s.center);
      else if (step.m) out = out.mirror(step.m.normal, step.m.origin);
    }
    return out;
  }

  // A solid from BREP text, as files keep it: BAD_FILE where the text is no shape, or one that is
  // nowhere (a NaN in it), rather than the kernel's own words.
  function readBrep(text) {
    let shape;
    try {
      shape = r.deserializeShape(text);
    } catch {
      throw new Error('BAD_FILE');
    }
    const [low, high] = boundsOf(shape);
    if (![...low, ...high].every(Number.isFinite)) {
      shape.delete();
      throw new Error('BAD_FILE');
    }
    return shape;
  }

  // Steps as one move, which the caller deletes.
  function totalOf(steps) {
    const total = new (r.getOC().gp_Trsf)();
    for (const step of steps) {
      const one = new r.Transformation();
      if (step.t) one.translate(step.t);
      else if (step.r) one.rotate(step.r.angle, step.r.center, step.r.axis);
      else if (step.s) one.scale(step.s.center, step.s.k);
      else one.mirror(step.m.normal, step.m.origin);
      total.PreMultiply(one.wrapped);
      one.delete();
    }
    return total;
  }

  // A rigid move (turns and moves only) as a new location on the same geometry, rather than a
  // copy of it.
  function relocated(shape, steps) {
    const oc = r.getOC();
    const total = totalOf(steps);
    const where = new oc.TopLoc_Location(total);
    try {
      return fresh(shape.wrapped.Moved(where, false));
    } finally {
      where.delete();
      total.delete();
    }
  }

  // The kernel's volume is exact for flat and round faces but can be several percent out on
  // freehand ones, where the volume enclosed by the display mesh is closer. Below zero for a
  // solid that is inside out.
  function volumeOf(shape, faces, v, triangles) {
    if (faces.every((face) => EXACT_FACES.includes(String(face.geomType)))) return r.measureVolume(shape);
    return meshVolume(v, triangles);
  }
  function meshVolume(v, triangles) {
    let six = 0;
    for (let i = 0; i < triangles.length; i += 3) {
      const a = triangles[i] * 3;
      const b = triangles[i + 1] * 3;
      const c = triangles[i + 2] * 3;
      six += v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]);
    }
    return six / 6;
  }

  // The same of a shape that is not drawn: the kernel's volume of a smooth loft is a sixth out.
  function weighed(shape) {
    if (!shape.faces.some((face) => FREE_FACES.includes(String(face.geomType)))) return r.measureVolume(shape);
    return weighedDrawn(shape);
  }
  // Always by its triangles: the side of a freehand drawing pulled up is a face of its own kind, and the
  // kernel's volume of one with tight bends can be a seventh out too.
  function weighedDrawn(shape) {
    const { positions, indices } = meshAt(shape.wrapped, DISPLAY);
    return meshVolume(positions, indices);
  }
  // How to weigh shapes that are compared: all by their triangles where one of them has such a side.
  const scaleFor = (...shapes) => (shapes.some((shape) => shape.faces.some((face) => String(face.geomType) === 'EXTRUSION_SURFACE')) ? weighedDrawn : weighed);

  // What putting a piece on a solid (way 1), or cutting it out (-1), made, where it changed as it should:
  // the kernel can leave the piece out, or part of the solid with it, and call that sound. What it adds or
  // takes is no more than the piece, and something of it.
  function changedBy(made, base, piece, way) {
    // All measured one way: on triangles, a hollow round side holds more than it does.
    const isFree = (shape) => shape.faces.some((face) => FREE_FACES.includes(String(face.geomType)));
    const free = [made, base, piece].some(isFree);
    const [now, was, size] = [made, base, piece].map((shape) => {
      if (!free) return r.measureVolume(shape);
      const { positions, indices } = meshAt(shape.wrapped, DISPLAY);
      return meshVolume(positions, indices);
    });
    r.getOC().BRepTools.Clean(piece.wrapped, true); // done with: its triangles took megabytes until it was collected
    const change = way * (now - was);
    if (!(change > 0.02 * size) || change > 1.02 * size + 2e-3 * was) throw new Error('FAILED');
    // Those can hide that nothing changed: of a solid it measures exactly, the kernel is asked as well.
    if (free && !isFree(base) && !(way * (r.measureVolume(made) - r.measureVolume(base)) > 0.02 * size)) throw new Error('FAILED');
    return made;
  }

  const isValid = (shape) => isWhole(r, shape);

  // Rounding a freehand edge can come back broken instead of failing: that counts as a failure.
  // Whether the edges picked of a solid (edges: their numbers, as the operation was asked) take a
  // size much smaller than one refused: asked once for each solid, edges and kind, since a drag
  // asks for one size after another. A size of nothing tells nothing, and is not remembered.
  const roundables = new Map();
  // Whether rounding (or chamfering) the picked edges would leave nothing of a flat face with straight
  // sides that is no wider at any corner than along its sides (convex): each picked side eats in by
  // how far the round reaches along the face, radius / tan(half the angle within the solid there), or
  // the radius for a chamfer. With a tenth to spare, as the angle is read at the side's middle.
  function eatenAway(base, picked, radius, chamfer) {
    const faces = base.faces;
    for (const face of faces) {
      if (String(face.geomType) !== 'PLANE') continue;
      const n = tuple(face.normalAt());
      const sides = face.edges.filter((edge) => !r.getOC().BRep_Tool.Degenerated(edge.wrapped));
      if (!sides.some((edge) => picked.some((one) => one.isSame(edge))) || !sides.every(straightEdge)) continue;
      const ends = sides.map((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
      const middle = mul(ends.reduce((sum, [a, b]) => add(sum, add(a, b)), [0, 0, 0]), 1 / (2 * ends.length));
      const lines = [];
      let convex = true;
      sides.forEach((edge, i) => {
        const [a, b] = ends[i];
        let inward = unit(cross(n, sub(b, a)));
        if (dot(inward, sub(middle, a)) < 0) inward = mul(inward, -1);
        if (ends.some(([p, q]) => dot(inward, sub(p, a)) < -1e-6 || dot(inward, sub(q, a)) < -1e-6)) convex = false;
        let eats = 0;
        if (picked.some((one) => one.isSame(edge))) {
          const at = mul(add(a, b), 0.5);
          const other = faces.find((one) => !one.isSame(face) && one.edges.some((own) => own.isSame(edge)));
          if (!other) return;
          const m = tuple(other.normalAt(at));
          // Within the solid, the faces meet at pi less the angle between their ways out; the edge
          // goes in where the other face rises toward this one's way out (a hollow edge): then skip.
          if (dot(m, inward) > 1e-6) convex = false;
          const within = Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(n, m))));
          eats = 0.9 * (chamfer ? radius : radius / Math.tan(within / 2));
        }
        lines.push({ a, inward, eats });
      });
      if (!convex || lines.length < 3) continue;
      // What is left: the face's plane clipped by each side moved in by what it eats.
      const u = unit(sub(ends[0][1], ends[0][0]));
      const v = cross(n, u);
      const flat = (p) => [dot(sub(p, middle), u), dot(sub(p, middle), v)];
      const reach = 4 * Math.max(...ends.flat().map((p) => len(sub(p, middle)))) + 1;
      let left = [[-reach, -reach], [reach, -reach], [reach, reach], [-reach, reach]];
      for (const { a, inward, eats } of lines) {
        const w = [dot(inward, u), dot(inward, v)];
        const [x, y] = flat(a);
        const h = w[0] * x + w[1] * y + eats;
        const side = (p) => w[0] * p[0] + w[1] * p[1] - h;
        const out = [];
        left.forEach((p, k) => {
          const q = left[(k + 1) % left.length];
          const [sp, sq] = [side(p), side(q)];
          if (sp >= 0) out.push(p);
          if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) out.push([p[0] + (sp / (sp - sq)) * (q[0] - p[0]), p[1] + (sp / (sp - sq)) * (q[1] - p[1])]);
        });
        left = out;
        if (left.length < 3) return true;
      }
    }
    return false;
  }

  function roundable(key, edges, picked, radius, chamfer, tried) {
    if (!(radius > 0)) return false;
    const id = `${key}|${chamfer ? 'c' : 'r'}|${edges.join(',')}`;
    if (!roundables.has(id)) {
      if (roundables.size > 64) roundables.clear();
      let ok = false;
      try {
        tried(picked, Math.min(radius / 10, 0.05)).delete();
        ok = true;
      } catch { /* not even that */ }
      roundables.set(id, ok);
    }
    return roundables.get(id);
  }

  function sound(shape) {
    if (!isValid(shape)) throw new Error('FAILED');
    return shape;
  }

  // A solid swept or built from offset outlines can also come back inside out or flat, where its
  // outline folded over itself or the path ran along it.
  function firm(shape) {
    if (!(r.measureVolume(sound(shape)) > TIGHT)) throw new Error('FAILED');
    return shape;
  }

  // A frame read from a display mesh (frameOf in geom.js) is good to about 1e-8, since the mesh's
  // points are single precision. Turned by it, an object's faces lie that far off the bed's
  // directions, which is where the kernel can no longer tell that two faces share a plane, and a
  // stretch fails. So each direction that is the normal of a flat face is read from the face
  // itself, and the three are made square to one another again.
  function exactFrame(shape, frame) {
    const normals = shape.faces.filter((face) => String(face.geomType) === 'PLANE').map((face) => tuple(face.normalAt()));
    const rows = frame.map((row) => {
      const normal = normals.find((n) => len(cross(n, row)) < 1e-5);
      return normal ? mul(normal, Math.sign(dot(normal, row))) : null;
    });
    // The directions that faces give come first; the last follows from the other two.
    const [i, j, k] = [0, 1, 2].sort((a, b) => Boolean(rows[b]) - Boolean(rows[a]));
    const out = [];
    out[i] = unit(rows[i] || frame[i]);
    const second = rows[j] || frame[j];
    out[j] = unit(sub(second, mul(out[i], dot(out[i], second))));
    out[k] = cross(out[(k + 1) % 3], out[(k + 2) % 3]);
    return out;
  }
  const CORNER_FLAT = 1e-5; // mm, how far from a plane a corner may be for its face to stay flat
  // An edge that runs straight: a line, or a curve every point of which is on its chord (as the
  // sides of a twisted patch are). It is read at uneven places: a wave that crosses its chord at
  // each quarter of its length (two whole waves, or twelve) is no line.
  const STRAIGHT_AT = [0.11, 0.3, 0.5, 0.73, 0.89];
  function straightEdge(edge) {
    if (String(edge.geomType) === 'LINE') return true;
    const [a, b] = [tuple(edge.startPoint), tuple(edge.endPoint)];
    const span = len(sub(b, a));
    if (span < TIGHT) return false;
    const d = mul(sub(b, a), 1 / span);
    return STRAIGHT_AT.every((t) => {
      const p = sub(tuple(edge.pointAt(t)), a);
      return len(sub(p, mul(d, dot(p, d)))) < CORNER_FLAT;
    });
  }

  // A shape's box as [[min x, y, z], [max x, y, z]], to the nearest millionth of a millimeter. The
  // kernel draws the box of a freehand or ring shape 1e-7 too wide, which would put a solid that
  // stands on the bed a hair below it.
  const rounded = (corner) => corner.map((value) => Math.round(value * 1e6) / 1e6 + 0);
  function boundsOf(shape) {
    return exactBox(shape).map(rounded);
  }

  // The kernel's box of a freeform face is the box of all of its surface that its outline spans,
  // as if nothing had been cut off it: a coil's end turns, cut flat, reach a millimeter or two
  // past the cut. It is slow to work out, too. So on each side of the box, the faces that reach
  // furthest are measured, furthest first: a freeform one by its sweep where it is drawn from one
  // (exact, and quick), or else by its distance from a plane just outside the box, and any other
  // by its box. A face that cannot reach past the furthest point measured so far (by more than
  // SLACK) cannot change that side, and the rest are left. How far a face may reach is read from
  // its triangles where it has them (parts, from partsOf), which lie up to PAD inside it.
  const SLACK = 1e-6;
  const PAD = 0.06;
  function exactBox(shape, parts = null) {
    const faces = parts ? parts.map((part) => part.face) : shape.faces;
    const free = faces.map((face) => ['BSPLINE_SURFACE', 'REVOLUTION_SURFACE', 'SPHERE', 'TORUS'].includes(String(face.geomType)));
    if (!free.includes(true)) return shape.boundingBox.bounds;
    const own = new Map();
    const ownBox = (i) => {
      if (!own.has(i)) own.set(i, faces[i].boundingBox.bounds);
      return own.get(i);
    };
    // The box of a face's surface's control points over the face: never smaller than the face, and
    // quick, where its own box is slow (a rounded edge along a flat face meets it within PAD all
    // along, so every face of a rounded gear's top was measured: 1.5 s).
    const hull = new Map();
    const hullBox = (i) => {
      if (!hull.has(i)) {
        const oc = r.getOC();
        const box = new oc.Bnd_Box();
        try {
          oc.BRepBndLib.Add(faces[i].wrapped, box, false);
          box.SetGap(0);
          const [low, high] = [box.CornerMin(), box.CornerMax()];
          hull.set(i, [[low.X(), low.Y(), low.Z()], [high.X(), high.Y(), high.Z()]]);
          low.delete();
          high.delete();
        } finally {
          box.delete();
        }
      }
      return hull.get(i);
    };
    // Each face's furthest reach each way: [[low x, y, z], [high x, y, z]].
    const drawn = faces.map((_, i) => (parts && parts[i].entry.positions && parts[i].entry.positions.length ? meshBox(parts[i]) : null));
    const reachOn = (i, side, axis) => (drawn[i] ? drawn[i][side][axis] + (side ? PAD : -PAD) : ownBox(i)[side][axis]);
    const box = [[0, 1, 2].map((axis) => Math.min(...faces.map((_, i) => reachOn(i, 0, axis)))), [0, 1, 2].map((axis) => Math.max(...faces.map((_, i) => reachOn(i, 1, axis))))];
    const size = 4 * len(sub(box[1], box[0])) + 10;
    const middle = mul(add(box[0], box[1]), 0.5);
    const out = [box[0].slice(), box[1].slice()];
    const gauge = new (r.getOC().BRepExtrema_DistShapeShape)();
    try {
      for (let axis = 0; axis < 3; axis++) {
        for (const side of [0, 1]) {
          const sign = side ? 1 : -1;
          const reach = (i) => sign * reachOn(i, side, axis);
          const order = faces.map((_, i) => i).sort((i, j) => reach(j) - reach(i));
          let plane = null;
          let best = -Infinity;
          for (const i of order) {
            if (reach(i) <= best + SLACK) break;
            if (!free[i]) {
              best = Math.max(best, sign * ownBox(i)[side][axis]);
              continue;
            }
            if (drawn[i] && parts[i].entry.reach) {
              const way = [0, 0, 0];
              way[axis] = sign;
              best = Math.max(best, reachFrom(parts[i], way));
              continue;
            }
            // Its own box, though it can be far too big, is often a close one, and settles it.
            if (sign * hullBox(i)[side][axis] <= best + SLACK) continue;
            if (sign * ownBox(i)[side][axis] <= best + SLACK) continue;
            if (!plane) {
              const n = [0, 0, 0];
              n[axis] = 1;
              const across = [0, 0, 0];
              across[(axis + 1) % 3] = 1;
              const at = middle.slice();
              at[axis] = box[side][axis] + sign;
              // A square across the axis, from its corners: a drawing put on a plane left some
              // forty engine objects behind each time, and this is asked at every mesh.
              const up = cross(n, across);
              const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(at, add(mul(across, (a * size) / 2), mul(up, (b * size) / 2))));
              plane = r.makeFace(r.assembleWire(corners.map((corner, k) => lineEdge(corner, corners[(k + 1) % 4]))));
              gauge.LoadS2(plane.wrapped);
            }
            gauge.LoadS1(faces[i].wrapped);
            gauge.Perform();
            // Where the distance cannot be found, the face's own box is kept.
            best = Math.max(best, gauge.IsDone() ? sign * box[side][axis] + 1 - gauge.Value() : sign * ownBox(i)[side][axis]);
          }
          if (plane) plane.delete();
          // The distance can miss a face that bulges out in its middle, as a twisted smooth loft's
          // does. The triangles' corners lie on the faces, so the box holds them at least.
          for (const one of drawn) if (one) best = Math.max(best, sign * one[side][axis]);
          out[side][axis] = sign * best;
        }
      }
    } finally {
      gauge.delete();
    }
    return out;
  }

  // Triangulating is the slow part of most operations, above all on freeform faces, so it is done
  // once for each face the kernel holds, however many shapes come to show that face: a shape
  // that was moved, a copy, the faces a cut or a merge leaves as they were. A face's triangles
  // (and an edge's points) are kept in the coordinates it was made in, under its hash, along with
  // a handle on it: while that lasts no other face can take its place in memory, and so its
  // hash. They go when the last shape that shows them is freed.
  const HASH_MAX = 2147483647;
  // A shape's triangles at a setting, read straight from the kernel's memory. With faces, also
  // faceOf: for each triangle, the index of its face in the shape's faces (as the display mesh has
  // them), or -1.
  // The furthest a surface turns from corner to corner of one triangle, as the cosine of the angle.
  function widestTurn(normals, indices) {
    let least = 1;
    for (let i = 0; i < indices.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [indices[i + k] * 3, indices[i + ((k + 1) % 3)] * 3];
        const turn = normals[a] * normals[b] + normals[a + 1] * normals[b + 1] + normals[a + 2] * normals[b + 2];
        if (turn < least) least = turn;
      }
    }
    return least;
  }
  // turns: how far the surface turns across a triangle is wanted too (turn).
  // The sides of threads are made apart (kernel-thread.js), but not with plain set.
  function meshAt(shape, setting, faces = false, turns = false) {
    return (!setting.plain && kernel.threadMesh(shape, setting, faces, turns)) || kernelMesh(shape, setting, faces, turns);
  }
  function kernelMesh(shape, { tolerance, angularTolerance }, faces = false, turns = false) {
    const oc = r.getOC();
    const raw = oc.ReplicadMeshExtractor.extract(shape, tolerance, angularTolerance, false);
    let mesh;
    let groups = null;
    try {
      const buffer = oc.wasmMemory.buffer;
      mesh = {
        positions: new Float32Array(buffer, raw.getVerticesPtr() >>> 0, raw.getVerticesSize()).slice(),
        indices: new Uint32Array(buffer, raw.getTrianglesPtr() >>> 0, raw.getTrianglesSize()).slice()
      };
      if (turns) mesh.turn = widestTurn(new Float32Array(buffer, raw.getNormalsPtr() >>> 0, raw.getNormalsSize()), mesh.indices);
      if (faces) groups = new Int32Array(buffer, raw.getFaceGroupsPtr() >>> 0, raw.getFaceGroupsSize()).slice();
    } finally {
      raw.delete();
    }
    if (groups) mesh.faceOf = trianglesFaces(shape, groups, mesh.indices.length / 3);
    return mesh;
  }
  // The extractor's groups ({ start, count, hash } in threes, in the faces' order, none for a face
  // it could not mesh) as the face of each triangle.
  function trianglesFaces(shape, groups, triangles) {
    const oc = r.getOC();
    const explorer = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum.TopAbs_FACE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    const hashes = []; // of shape.faces, in order
    const seen = new Map();
    const met = [];
    try {
      for (; explorer.More(); explorer.Next()) {
        const item = explorer.Current();
        met.push(item);
        const hash = oc.ReplicadShapeHasher.HashCode(item, HASH_MAX);
        const alike = seen.get(hash);
        if (alike && alike.some((one) => one.IsSame(item))) continue;
        if (alike) alike.push(item);
        else seen.set(hash, [item]);
        hashes.push(hash);
      }
    } finally {
      explorer.delete();
      for (const item of met) item.delete();
    }
    const faceOf = new Int32Array(triangles).fill(-1);
    let f = 0;
    for (let g = 0; g + 2 < groups.length; g += 3) {
      while (f < hashes.length && hashes[f] !== groups[g + 2]) f++;
      if (f >= hashes.length) break;
      faceOf.fill(f, groups[g] / 3, (groups[g] + groups[g + 1]) / 3);
      f++;
    }
    return faceOf;
  }
  const movedPoint = (m, [x, y, z]) => (m ? [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]] : [x, y, z]);
  const turnedWay = (m, [x, y, z]) => (m ? [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z] : [x, y, z]);
  // The way back (the matrix is a turn and a move), and one move after another (b, then a).
  const wayBack = (m) => m && [m[0], m[4], m[8], -(m[0] * m[3] + m[4] * m[7] + m[8] * m[11]), m[1], m[5], m[9], -(m[1] * m[3] + m[5] * m[7] + m[9] * m[11]), m[2], m[6], m[10], -(m[2] * m[3] + m[6] * m[7] + m[10] * m[11])];

  // Points along an edge, close enough to draw it, in the edge's own direction.
  function sampled(edge) {
    const oc = r.getOC();
    const one = oc.TopoDS.Edge(edge);
    let curve = null;
    let walk = null;
    try {
      if (oc.BRep_Tool.Degenerated(one)) return [];
      curve = new oc.BRepAdaptor_Curve(one);
      walk = new oc.GCPnts_TangentialDeflection(curve, FINE.angle, FINE.tolerance);
      const pts = [];
      for (let i = 1; i <= walk.NbPoints(); i++) {
        const p = walk.Value(i);
        pts.push([p.X(), p.Y(), p.Z()]);
        p.delete();
      }
      return pts;
    } catch {
      return [];
    } finally {
      if (walk) walk.delete();
      if (curve) curve.delete();
      one.delete();
    }
  }

  // The box round a face's triangles where the face is now, and how far the face itself reaches
  // along a direction there.
  function meshBox({ entry, at }) {
    const p = entry.positions;
    const box = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let i = 0; i < p.length; i += 3) {
      const point = at ? movedPoint(at, [p[i], p[i + 1], p[i + 2]]) : [p[i], p[i + 1], p[i + 2]];
      for (let c = 0; c < 3; c++) {
        if (point[c] < box[0][c]) box[0][c] = point[c];
        if (point[c] > box[1][c]) box[1][c] = point[c];
      }
    }
    return box;
  }
  function reachFrom({ entry, at }, way) {
    if (!at) return entry.reach(way);
    return entry.reach(turnedWay(wayBack(at), way)) + way[0] * at[3] + way[1] * at[7] + way[2] * at[11];
  }

  return {
    spares, lent, shapes, get, PULLS_SHARED, pulls, facePrism, prismOn, fresh, shellSolid, welded, unified, lineEdge, shellsOf, tidy, curvesOf,
    transformed, readBrep, totalOf, relocated, volumeOf, meshVolume, weighed, weighedDrawn, scaleFor, changedBy, isValid, eatenAway, roundable, sound, firm, exactFrame, CORNER_FLAT,
    straightEdge, rounded, boundsOf, exactBox, HASH_MAX, meshAt, kernelMesh, widestTurn, movedPoint, turnedWay, wayBack, sampled
  };
}
