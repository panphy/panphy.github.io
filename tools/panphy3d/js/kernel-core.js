/* PanPhy3D geometry operations, written against the replicad API so the same code runs in the
   worker (CDN build) and in the Node tests. Lengths are millimeters and angles are degrees.

   Every shape is immutable and lives under a numeric key: an operation makes a new shape and
   returns its key with a display mesh, and the caller frees the keys it no longer shows. That is
   what makes undo, redo and live previews cheap. */

import { acrossOf, add, cross, DOME_SECTIONS, domeMiddle, domeSection, dot, len, mul, straightBehind, sub, unit, wallDepths } from './geom.js?v=20261230a';
import { scaled } from './sweep.js?v=20261230a';
import { readThreeMf } from './files.js?v=20261230a';
import { mended, readStl, simplified, uncollapsed } from './mesh-simplify.js?v=20261230a';
import { meshShares, STL_LIMIT, stlTriangles } from './kernel-sizes.js?v=20261230a';
import { BOOLS, how, onceBooleans, quickLists, tidied } from './kernel-engine.js?v=20261230a';
import { baseParts, DISPLAY, TAU, TIGHT, tuple } from './kernel-base.js?v=20261230a';
import { meshParts } from './kernel-mesh.js?v=20261230a';
import { cornerParts } from './kernel-corners.js?v=20261230a';
import { outlineParts } from './kernel-outline.js?v=20261230a';
import { sweepParts } from './kernel-sweep.js?v=20261230a';
import { readParts } from './kernel-read.js?v=20261230a';
import { threadParts } from './kernel-thread.js?v=20261230a';
import { lowPolyParts } from './kernel-lowpoly.js?v=20261230a';
import { primParts } from './kernel-prims.js?v=20261230a';
import { pullParts } from './kernel-pull.js?v=20261230a';
import { shellParts } from './kernel-shell.js?v=20261230a';

const ROUND_SEARCH_MS = 20000; // how long Round edges looks for the edges that can take a size (fillet, most)

// Whether a drawing has lettering in it, on its own or among the drawings combined into it.
const hasText = (profile) => Boolean(profile) && (profile.kind === 'text' || (profile.kind === 'combo' && (profile.parts || []).some((part) => hasText(part && part.profile))));
// The drawings a primitive is made from: one for a revolve, two for a loft.
const drawnIn = (p) => (p ? [p.profile, p.a && p.a.profile, p.b && p.b.profile] : []);

// The parts of the kernel, in the order they are put together: each uses only those before it.
const PARTS = [baseParts, threadParts, meshParts, cornerParts, outlineParts, sweepParts, readParts, lowPolyParts, primParts, pullParts, shellParts];

// font: the TTF used for text, as a URL or an ArrayBuffer. It is loaded the first time text is made.
// firstKey: the number of the first shape kept.
export function createKernel(r, { font, firstKey = 1 } = {}) {
  quickLists(r);
  onceBooleans(r);
  // What the parts share: what each gives the others, and here what more than one of them sets.
  const kernel = {
    r,
    font,
    nextKey: firstKey, // of the next shape kept
    // The sweep the solid being made is one of (see sweep.js), where it is: its curved faces are
    // then drawn from that, and not triangulated by the kernel. In the coordinates the solid is
    // made in, so every move of it from then on must be a new location, never a copy.
    // unweighed: the solid has not been checked for being inside out or flat (firm), which takes
    // the kernel a while on such faces: the volume its mesh encloses says as much.
    swept: null,
    nowhere: null, // the engine's own place that is no move, made once
    ownWall: false // whether the operation used the engine's own outline of a curved wall (see wallLoops)
  };
  for (const part of PARTS) Object.assign(kernel, part(kernel));
  const {
    spares, shapes, get, PULLS_SHARED, pulls, facePrism, prismOn, fresh, unified, lineEdge, tidy, primitive, lowPolyOf, facetedSize, threadedRod, threadRim,
    loadFont, transformed, readBrep, totalOf, relocated, placeOn, straightened, inradius, offsetWire, loopCurves, areasOf, faceBool, areasIn, changedBy,
    AXIS_PLANE, axisAreas, raised, compoundOf, HOME, middleOf, holesJoined, loftJoin, frameOf, spineStart, edgeSpine,
    sweepableEdges, spineUp, pulled, FACE_LAP, onFace, loopOf, weighed, scaleFor, isValid, eatenAway, roundable, sound, firm, exactFrame, solidsBool, textOf,
    hollowed, hollowable, circleThrough, resizeLine, taperLine, resizeCircle, wrappedInto, movableCorners, followPreview, foldsIn, sharedMesh,
    movedCorners, boundsOf, faceCache, edgeCache, shown, made, placeOf, rowsOf, fineMesh, isHeavy, meshAt, movedMesh, wayBack, oneAfter, twistedBeside,
    sidesParallelTo, pulledStraight, rejoined, sewnOn, exactNormal, drop, emit, pulledRight, pulledInto, standsMoved, moveBetween, digest, emitAll, solidsIn,
    solidsOf, solidOf, ontoBed
  } = kernel;

  const ops = {
    ping: () => ({ result: true }),

    // Use the same display triangles the user picked, including a moved body's placement.
    wallBehind({ key, mesh, face, n, straightCap }) {
      // Sides running along the rays are never a way out, but a ray from near the rim can graze
      // their display triangles (a freehand outline's side is tilted a little at the top), which
      // would read as a thin wall and an uneven far side.
      const parallel = sidesParallelTo(get(key), n);
      const { wall, deepest } = wallDepths(mesh, face, n, parallel);
      const straight = straightCap && parallel.size ? straightBehind(mesh, face, n, parallel) : 0;
      return { result: { wall, deepest, straight, twisted: twistedBeside(get(key), { ...mesh, key }, face, n) } };
    },

    // How far one solid can slide along an axis (0, 1 or 2; way 1 up it, -1 down) before its faces
    // (mine) meet another's (theirs), as the surfaces are and not as they are drawn; null where that
    // is not found, or is further than most. Each step goes as far as the two are from each other,
    // or as far as two flat faces there would let them go.
    slideGap({ key, other, mine, theirs, axis, way, most }) {
      const oc = r.getOC();
      const faces = (of, list) => {
        const all = get(of).faces;
        return compoundOf(list.map((face) => r.cast(all[face].wrapped)));
      };
      const [a, b] = [faces(key, mine), faces(other, theirs)];
      // Their distance with the first moved x along the axis, and how straight the way between them runs along it.
      const apart = (x) => {
        const gauge = new oc.BRepExtrema_DistShapeShape();
        const t = [0, 0, 0];
        t[axis] = way * x;
        const at = relocated(a, [{ t }]);
        try {
          gauge.LoadS1(at.wrapped);
          gauge.LoadS2(b.wrapped);
          if (!gauge.Perform() || !gauge.IsDone() || gauge.NbSolution() < 1) return null;
          const d = gauge.Value();
          if (d < 1e-7) return { d: 0, along: 0 };
          const [p, q] = [spares.spare(gauge.PointOnShape1(1)), spares.spare(gauge.PointOnShape2(1))];
          const name = 'XYZ'[axis];
          return { d, along: (way * (q[name]() - p[name]())) / d };
        } finally {
          at.delete();
          gauge.delete();
        }
      };
      try {
        let x = 0;
        let now = apart(0);
        if (!now || now.d === 0) return { result: null };
        for (let tries = 0; tries < 60; tries++) {
          const leap = now.along > 0.05 ? now.d / now.along : now.d;
          let to = x + leap;
          let next = apart(to);
          if (!next) return { result: null };
          // A leap that ends in touch may have gone past it, into the other: it has where the two
          // touch a little before as well.
          if (next.d === 0 && leap > now.d + 1e-7) {
            const before = apart(to - 1e-5);
            if (!before || before.d === 0) {
              to = x + now.d;
              next = apart(to);
              if (!next) return { result: null };
            }
          }
          if (to > most) return { result: null };
          if (next.d === 0 || to - x < 1e-7) return { result: to };
          [x, now] = [to, next];
        }
        return { result: null };
      } finally {
        a.delete();
        b.delete();
      }
    },

    // A primitive in its home pose, then placed by the steps.
    prim({ kind, p, steps = [] }) {
      if (kind === 'lowpoly' && p.only && p.detail !== 0) {
        const told = {};
        const part = lowPolyOf(p, told);
        const out = emit(steps.length ? transformed(part, steps) : part);
        Object.assign(out.result, told);
        return out;
      }
      const home = primitive(kind, p);
      const sweep = steps.every((step) => step.t || step.r) ? kernel.swept : null;
      if (!sweep && kernel.swept && kernel.swept.unweighed) firm(home);
      kernel.swept = null;
      // The sweep is where the solid was made, and goes where the solid's location does.
      const hint = sweep && { sweep, rel: null };
      if (!sweep || !sweep.unweighed) return emit(steps.length ? (sweep ? relocated(home, steps) : transformed(home, steps)) : home, hint);
      const out = emit(steps.length ? relocated(home, steps) : home, hint);
      if (!(shown.get(out.result.key).volume > TIGHT)) {
        drop([out.result.key]);
        throw new Error('FAILED');
      }
      return out;
    },

    // Pull a flat drawing into a solid. With a host body, pulling out adds to it and pushing in cuts it.
    extrude({ profile, plane, dist, host, wall, taper, twist, wrap = null }) {
      if (wrap) return wrappedInto(host, profile, plane, wrap, dist);
      if (host == null) return emit(pulled(profile, plane, dist, wall, taper, twist));
      const base = get(host);
      // The drawing pulled from a hair off the face: above it for a cut, into the solid for raised
      // parts. Started exactly on a slanted face, a cut left a skin over part of what it cut, and
      // raised letters left part of the face inside them (a line across a letter). A raised part
      // that reaches past an edge of the face so sinks 0.01 mm below it there, far less than prints.
      const on = onFace(base, plane);
      const tool = pulled(profile, on, dist, wall, taper, twist, FACE_LAP);
      const into = (one, other) => (dist > 0 ? one.fuse(other) : one.cut(other));
      const made = (shape) => {
        const [before, out] = [shown.get(host)?.volume, pulledInto(host, dist, shape)];
        if (!(before > 0) || shown.get(out.result.key).volume > before * 0.99 - 1.1 * r.measureVolume(tool)) return out;
        drop([out.result.key]);
        throw new Error('FAILED');
      };
      // Now and then the kernel cuts several letters and keeps only what was inside one, or fails: each by itself then.
      try {
        return made(into(base, tool));
      } catch (error) {
        if (tool.solids.length < 2) throw error;
        return made(tool.solids.reduce(into, base));
      }
    },

    // What a drawing with a wall, or of text, looks like: the outline of each of its areas and of
    // the holes in it, as points in the drawing's own plane.
    // axis: the drawing is beside the Revolve axis, and what lies across it is left out.
    outline({ profile, wall, axis }) {
      const flat = axis ? AXIS_PLANE : HOME;
      const parts = (axis ? axisAreas(profile, wall) : areasOf(profile, flat, wall)).map(({ outer, holes }) => ({ outer: loopOf(outer, flat), holes: holes.map((hole) => loopOf(hole, flat)) }));
      return { result: { parts } };
    },

    // Cuts a solid in two along the plane through o with normal n: the part on the normal's side
    // first, then the other.
    split({ key, o, n }) {
      const base = get(key);
      const [low, high] = base.boundingBox.bounds;
      const middle = mul(add(low, high), 0.5);
      const size = len(sub(high, low)) * 4 + 10;
      const at = sub(middle, mul(n, dot(sub(middle, o), n)));
      const across = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
      const beyond = () => r.drawRectangle(size, size).sketchOnPlane(new r.Plane(at, across, n)).extrude(size);
      // Both parts are made before either is kept, so a cut that misses keeps nothing.
      const halves = [base.intersect(beyond()), base.cut(beyond())].map(tidy);
      const scale = scaleFor(base);
      const whole = scale(base);
      const volumes = halves.map((half) => scale(half));
      if (!volumes.every((volume) => volume > 0) || Math.abs(volumes[0] + volumes[1] - whole) > whole * 0.1 || !halves.every(isValid)) throw new Error('FAILED');
      return emitAll(halves);
    },

    // A hole for a screw, straight down from a point on a flat face: dia wide and depth deep, and
    // with head, countersunk at 90° from that width at the face.
    hole({ key, plane, at, dia, head, depth }) {
      const from = placeOn(onFace(get(key), plane))(at);
      const down = mul(plane.n, -1);
      let tool = r.makeCylinder(dia / 2, depth, from, down);
      if (head > dia) {
        const sink = (head - dia) / 2;
        const rim = (radius, deep) => add(add(from, mul(plane.x, radius)), mul(down, deep));
        const corners = [rim(0, 0), rim(head / 2, 0), rim(dia / 2, sink), rim(0, sink)];
        const wire = r.assembleWire(corners.map((corner, i) => lineEdge(corner, corners[(i + 1) % 4])));
        tool = tool.fuse(r.revolution(r.makeFace(wire), from, down, 360));
      }
      // One drawn over an opening takes nothing away: it has failed (pulledInto).
      return pulledInto(key, -depth, sound(get(key).cut(tool)));
    },

    // A threaded hole where a circle was drawn on a face: the threaded rod of that diameter,
    // thread, wire and pitch (or ISO metric thread and pitch), grown by clear as a Threaded hole's
    // is, cut straight through the object, so a rod or bolt of the same thread screws into it. The rod starts a pitch above
    // the face and ends depth plus a pitch below it, so no face of it lies on the object's.
    threadHole({ key, plane, at, thread, wire, pitch, clear, iso = false, depth }) {
      const from = placeOn(onFace(get(key), plane))(at);
      let rod = threadedRod({ dia: thread, wire, pitch, turns: depth / pitch + 2, clear, iso });
      kernel.swept = null;
      // The rod rises along z from z = 0: turned to run down into the face.
      const down = mul(plane.n, -1);
      const axis = cross([0, 0, 1], down);
      if (len(axis) > 1e-9) rod = rod.rotate((Math.acos(Math.max(-1, Math.min(1, down[2]))) * 180) / Math.PI, [0, 0, 0], unit(axis));
      else if (down[2] < 0) rod = rod.rotate(180, [0, 0, 0], [1, 0, 0]);
      return pulledInto(key, -depth, sound(get(key).cut(rod.translate(add(from, plane.n.map((v) => v * pitch))))));
    },

    // The solids of a STEP file, moved together so that they stand on the middle of the bed.
    async importStep({ data }) {
      let shape;
      try {
        shape = await r.importSTEP(new Blob([data]));
      } catch {
        throw new Error('BAD_STEP');
      }
      const solids = shape.solids;
      if (!solids.length || solids.length > 200) throw new Error(solids.length ? 'TOO_MANY' : 'BAD_STEP');
      const shift = ontoBed(solids);
      return emitAll(solids.map((solid) => solid.clone().translate(shift)));
    },

    // The closed surfaces of an STL file, each made a solid with the cavities in it, moved together so that they stand on
    // the middle of the bed. An STL is triangles with no units: they are read as millimeters.
    // A surface with a gap in it is no solid (OPEN_STL). A face for every triangle (solidsIn)
    // makes each later step slow, so a mesh of more than STL_LIMIT triangles is refused before any
    // of that (STL_TOO_BIG), unless it is to be simplified first: taken down to that many, its
    // shape kept as nearly as they can (js/mesh-simplify.js).
    importStl({ data, simplify = false }) {
      const count = stlTriangles(data);
      if (!count) throw new Error('BAD_STL');
      if (count > STL_LIMIT && !simplify) throw new Error('STL_TOO_BIG');
      const mesh = readStl(data);
      if (!mesh && count > STL_LIMIT) throw new Error('STL_TOO_BIG');
      let less = null;
      if (mesh) {
        // Without its collapsed triangles, which the kernel cannot draw as faces, and its hairline
        // gaps, which it would close with more of them.
        const whole = mended(mesh);
        less = simplified(whole, STL_LIMIT);
        if (less.indices.length / 3 > STL_LIMIT) throw new Error('STL_TOO_BIG');
      }
      const solids = less ? solidsOf(less) : solidsIn(data);
      const shift = ontoBed(solids);
      return emitAll(solids.map((solid) => solid.translate(shift)));
    },

    // The objects of a 3MF file, each a mesh: { name, color, set, positions, indices } (readThreeMf
    // in js/files.js).
    async readThreeMf({ data }) {
      const result = await readThreeMf(data);
      return { result, transfer: result.flatMap((one) => [one.positions.buffer, one.indices.buffer]) };
    },

    // Meshes, in each of which corners that share a place are one point, made solid as an STL's is:
    // each one shape however many pieces it is in, and moved
    // together so that they stand on the middle of the bed. Those that have more triangles than
    // meshShares gives them are simplified to that many, or refused (STL_TOO_BIG) where that was
    // not asked for. A mesh that is not a closed surface is named by its number: OPEN_MESH 2.
    importMeshes({ meshes, simplify = false }) {
      const shares = meshShares(meshes.map(({ indices }) => indices.length / 3));
      if (!simplify && meshes.some(({ indices }, i) => indices.length / 3 > shares[i])) throw new Error('STL_TOO_BIG');
      const solids = meshes.map((mesh, i) => {
        const less = simplified(mended(uncollapsed(mesh)), simplify ? shares[i] : STL_LIMIT);
        if (less.indices.length / 3 > STL_LIMIT) throw new Error('STL_TOO_BIG');
        try {
          return solidOf(less);
        } catch (error) {
          throw error instanceof Error && error.message === 'TOO_MANY' ? error : new Error(`OPEN_MESH ${i}`);
        }
      });
      const shift = ontoBed(solids);
      return emitAll(solids.map((solid) => solid.translate(shift)));
    },

    // Push or pull a flat face along its outward normal n. A twist turns the face's outline by
    // that many degrees as it is pulled out, about the middle of the outline, as a drawing pulled
    // with a twist turns; a push goes straight in, whatever the twist. The twisted piece starts on the face itself, from its own outline: started a
    // hair inside, its twisted sides ran a hair from the solid's own, and the fuse failed.
    pushPull({ key, face, n: rough, dist, twist = 0 }) {
      const base = get(key);
      const n = exactNormal(base.faces[face], rough);
      if (twist && dist > 0) {
        const target = base.faces[face];
        const outer = straightened(target.clone().outerWire()); // a smooth loft's end is one curve of straight pieces
        // The middle of the outline's box, put on the face's own plane: it lies off the plane of
        // a tilted face whose outline is not its own mirror image (a triangle, an L), and the
        // piece then started part-way along, going less far than asked or nowhere.
        const mid = middleOf(outer);
        const at = sub(mid, mul(n, dot(sub(mid, tuple(target.center)), n)));
        const tool = firm(raised({ outer, holes: target.clone().innerWires() }, n, dist, 0, { angle: twist, at, reach: 1 }));
        // The result must be a solid in good order, as a dome's is.
        const made = sewnOn(key, base, face, n, tool) || sound(base.fuse(tool));
        return pulledInto(key, dist, changedBy(made, base, tool, 1));
      }
      const along = (d) => new r.Vector([n[0] * d, n[1] * d, n[2] * d]);
      const remade = pulledStraight(key, base, face, n, dist, along);
      if (remade) return remade;
      // The first pulls of a solid build on the face itself, so the faces beside it stay the
      // solid's own (the thread at a rod's end stays as it is drawn): only a drag that goes on and
      // on from one solid builds on copies (facePrism).
      if (pulls.size > 64) pulls.clear();
      pulls.set(key, (pulls.get(key) || 0) + 1);
      const tool = pulls.get(key) > PULLS_SHARED ? facePrism(base.faces[face], along(dist)) : prismOn(base.faces[face], along(dist));
      return rejoined(pulledRight(key, base, face, n, dist, tool), key, base, face, n, dist, along);
    },

    // Dome a flat face: its outline rises (height > 0) or sinks (height < 0) to a smooth cap whose
    // top is `height` from the face along its outward normal n. The cap is lofted through copies of
    // the outline shrunk toward its middle (see domeMiddle), or toward top where one was chosen on
    // the face, along the curve domeSection gives, so a round face domed from its middle gets an
    // exact spherical cap. A raised cap leaves the face's holes open.
    dome({ key, face, n, height, top: want = null }) {
      const base = get(key);
      const target = base.faces[face];
      const rim = target.clone().outerWire();
      const middle = tuple(target.center);
      const [u, v] = acrossOf(n);
      const loop = Array.from({ length: 240 }, (_, k) => sub(tuple(rim.pointAt(k / 240)), middle));
      const flat = (p) => [dot(p, u), dot(p, v)];
      const top = domeMiddle(loop.map(flat), want && flat(sub(want, middle)));
      if (!top) throw new Error(want ? 'NO_DOME_TOP' : 'NO_DOME');
      const c = add(middle, add(mul(u, top[0]), mul(v, top[1])));
      const a = loop.reduce((sum, p) => sum + len(sub(add(p, middle), c)), 0) / loop.length;
      const at = (z) => mul(n, z);
      const wires = [rim];
      for (let k = 1; k < DOME_SECTIONS; k++) {
        const [s, z] = domeSection(a, height, k / DOME_SECTIONS);
        wires.push(rim.clone().scale(s, c).translate(at(z)));
      }
      // A loft to a point fails over some outlines with inward corners; those end instead on a
      // copy of the outline too small to see.
      let cap;
      try {
        cap = r.loft(wires.map((w) => w.clone()), { ruled: false, endPoint: add(c, at(height)) });
      } catch {
        cap = r.loft([...wires, rim.clone().scale(0.005, c).translate(at(height))], { ruled: false });
      }
      if (height > 0) {
        for (const hole of target.clone().innerWires()) cap = cap.cut(prismOn(r.makeFace(hole), new r.Vector(at(height * 1.01))));
      }
      return emit(changedBy(sound(height > 0 ? base.fuse(cap) : base.cut(cap)), base, cap, Math.sign(height)));
    },

    // Loft from a flat face: the face's outline joined with straight sides to a drawing on it, b
    // ({ profile, wall }, on plane), lifted h along the face's outward normal, and added to the
    // object. A drawing with a wall needs as many holes in the face, which are joined hole to
    // hole; the face's holes are otherwise covered, as a drawing pulled up over them covers them.
    // A twist turns the sides as they rise, about the line up through the drawing's middle;
    // smooth makes the sides one face, as for a loft between drawings.
    loftFace({ key, face, plane, b, h, twist = 0, smooth = false }) {
      const base = get(key);
      const target = base.faces[face];
      if (!target || String(target.geomType) !== 'PLANE') throw new Error('NO_LOFT_FACE');
      const on = onFace(base, plane);
      const n = unit(on.n);
      const [high, ...rest] = areasOf(b.profile, { ...on, o: add(on.o, mul(n, h)) }, b.wall);
      const holes = target.clone().innerWires();
      if (rest.length || (high.holes.length && high.holes.length !== holes.length)) throw new Error('NO_LOFT_FACE');
      const y = cross(n, on.x);
      const flat = (p) => [dot(sub(p, on.o), on.x), dot(sub(p, on.o), y)];
      // The top's middle, in its plane: middleOf is the middle of the box round it in space.
      const [u, v] = flat(middleOf(high.outer));
      const at = add(add(on.o, mul(n, h)), add(mul(on.x, u), mul(y, v)));
      const between = loftJoin({ n, h, twist, at, flat, smooth });
      const solid = firm(holesJoined(between(straightened(target.clone().outerWire()), high.outer), high.holes.length ? holes : [], high.holes, between));
      return emit(changedBy(sewnOn(key, base, face, n, solid, 3) || sound(base.fuse(solid)), base, solid, 1));
    },

    // Stretch by `by` millimeters along one of the object's own directions: frame holds them
    // (rows, in the world; null for the bed's x, y and z) and axis picks one. The object is turned
    // to line its directions up with the bed's, changed and turned back. Where the place-finder
    // found a plane at = across it with the same cross-section on both sides (stretchAt in
    // geom.js), the part beyond slides along and the gap is filled with that cross-section, or a
    // shrink takes out a slab ending there: holes and rounds elsewhere keep their shape. Otherwise
    // (at null) the flat face at one end moves, as an edge's Length does. The middle stays put,
    // except that an upright stretch with keepBottom keeps the bottom down.
    stretch({ key, frame: rough, axis, at, by, keepBottom }) {
      const BIG = 1e4;
      const frame = rough && exactFrame(get(key), rough);
      const turn = (shape, rows) => {
        if (!rows) return shape;
        // The Transformation owns the gp_Trsf it wraps.
        const trsf = new (r.getOC().gp_Trsf)();
        trsf.SetValues(...rows[0], 0, ...rows[1], 0, ...rows[2], 0);
        return fresh(new r.Transformation(trsf).transform(shape.wrapped));
      };
      const back = frame && [0, 1, 2].map((i) => [frame[0][i], frame[1][i], frame[2][i]]);
      const base = turn(get(key), frame);
      const along = (d) => {
        const v = [0, 0, 0];
        v[axis] = d;
        return v;
      };
      const beyond = (lo, hi) => {
        const a = [-BIG, -BIG, -BIG];
        const b = [BIG, BIG, BIG];
        a[axis] = lo;
        b[axis] = hi;
        return r.makeBox(a, b);
      };
      const flatAt = (shape, sign, level) => shape.faces.filter((face) => String(face.geomType) === 'PLANE'
        && tuple(face.normalAt())[axis] * sign > 1 - 1e-6 && Math.abs(tuple(face.center)[axis] - level) < 1e-4);
      let out;
      let grew = 1; // the end that grew: 1 the far one, -1 the near one
      if (at !== null) {
        const near = base.intersect(beyond(-BIG, by < 0 ? at + by : at));
        out = near;
        if (by > 0) {
          const faces = flatAt(near, 1, at);
          // Where the solid is as it is at the cut for as far again, that slice of it is the piece put
          // between, so that its round sides are those of the solid and are joined again (unified);
          // the cut's own prism has them the other way round, and they keep a ring.
          const slice = base.intersect(beyond(at, at + by));
          const even = Math.abs(r.measureVolume(slice) - by * faces.reduce((sum, face) => sum + r.measureArea(face), 0)) < 1e-6 * r.measureVolume(base);
          if (even) out = out.fuse(slice);
          else for (const face of faces) out = out.fuse(prismOn(face, new r.Vector(along(by))));
        }
        out = out.fuse(base.intersect(beyond(at, BIG)).translate(along(by)));
      } else {
        const [lo, hi] = boundsOf(base).map((p) => p[axis]);
        let faces = flatAt(base, 1, hi);
        if (!faces.length && !keepBottom) {
          faces = flatAt(base, -1, lo);
          grew = -1;
        }
        if (!faces.length) throw new Error('NO_STRETCH');
        out = base;
        // Shorter: what lies past the new end goes. The face's own prism, pushed in, left a pit in an
        // end that widens below it (a tapered prism's), and the solid as long as it was.
        if (by < 0) out = grew > 0 ? base.intersect(beyond(-BIG, hi + by)) : base.intersect(beyond(lo - by, BIG));
        else for (const face of faces) {
          const tool = prismOn(face, new r.Vector(along(grew * by)));
          out = out.fuse(tool);
        }
      }
      // The place found on the triangles can be no place at all, as where a loft's side leaves its rim.
      const lengthOf = (shape) => { const [lo, hi] = boundsOf(shape); return hi[axis] - lo[axis]; };
      if (Math.abs(lengthOf(out) - lengthOf(base) - by) > 1e-3) throw new Error('NO_STRETCH');
      if (!keepBottom) out = out.translate(along((-grew * by) / 2));
      const done = sound(turn(out, back));
      // The pieces of round sides joined up again, or a stretched post keeps a ring where it was cut.
      let joined = null;
      // On a copy made from its text: UnifySameDomain can spoil the shape it is given.
      try { joined = unified(r.deserializeShape(done.serialize())); } catch { /* as it is */ }
      const good = joined && isValid(joined) && Math.abs(r.measureVolume(joined) - r.measureVolume(done)) < 1e-6 * Math.abs(r.measureVolume(done));
      return emit(good ? joined : done);
    },

    // Where a sweep along edges begins (the first path, of several), as the plane a section is
    // drawn on there: o on the edges,
    // x the way the section's x will point, y its up (see pipedAlong).
    edgeStart({ key, edges }) {
      const spine = edgeSpine(get(key), edges);
      const { start, out, across } = spineStart(spine, spineUp(spine));
      return { result: { o: start, x: out, n: across } };
    },

    // A section carried along every edge of an object, or those in edges (their numbers), as a solid
    // of its own, its middle on the edges (frameOf). And as a BREP string: the page tries it on its second
    // kernel, which it can stop, as it does a boolean (boolBrep).
    sweepAll(args) {
      const { shape, swept, edges } = frameOf(args);
      const out = emit(shape);
      Object.assign(out.result, { swept, edges });
      return out;
    },
    sweepAllBrep(args) {
      const { shape, swept, edges } = frameOf(args);
      const out = tidy(shape);
      try {
        return { result: { brep: textOf(out), swept, edges } };
      } finally {
        out.delete();
      }
    },

    // How many edges that sweeps along at most.
    sweepable({ key }) {
      return { result: sweepableEdges(get(key)).length };
    },

    // Round (or chamfer) the chosen edges. Edges that run into a point where a surface closes up,
    // as the ridges of a dome over an outline with corners meet at its top, are left out:
    // OpenCascade fails on them, or works for minutes first. With nothing else chosen: NO_ROUND.
    // most: round as many of the edges as can be, leaving out those that cannot take the size;
    // the result then says how many were rounded (rounded). The edges are tried all together, and
    // a group that fails is split in two and each half tried again, so a few edges that cannot be
    // rounded cost a few tries each rather than one try for every edge. Past ROUND_SEARCH_MS of
    // trying, the edges not tried yet are left as they are too: on two threaded rods merged, each
    // try took seconds, and the search ran for many minutes.
    // A refusal of the chosen edges says why, as far as a second try can tell: ROUND_TOO_LARGE
    // where a much smaller size works, NO_ROUND_HERE where even that fails.
    fillet({ key, edges, radius, chamfer, most = false }) {
      const base = get(key);
      const all = base.edges;
      const oc = r.getOC();
      const tips = all.filter((edge) => oc.BRep_Tool.Degenerated(edge.wrapped)).map((edge) => tuple(edge.startPoint));
      const pointed = (edge) => tips.some((tip) => [edge.startPoint, edge.endPoint].some((end) => len(sub(tuple(end), tip)) < TIGHT));
      const picked = edges.map((i) => all[i]).filter((edge) => !pointed(edge));
      if (!picked.length) throw new Error('NO_ROUND');
      // The edges are given in the solid's own order, as replicad's fillet gives them (which
      // leaves a handle to every edge of the solid in the engine's memory at each call).
      const madeOn = (solid, own, list, r0) => {
        const builder = chamfer ? new oc.BRepFilletAPI_MakeChamfer(solid.wrapped) : new oc.BRepFilletAPI_MakeFillet(solid.wrapped, oc.ChFi3d_FilletShape.ChFi3d_Rational);
        try {
          all.forEach((edge, i) => { if (list.some((p) => p.isSame(edge))) builder.Add(r0, own[i].wrapped); });
          const shape = fresh(builder.Shape());
          if (!(shape instanceof r.Solid || shape instanceof r.Compound || shape instanceof r.CompSolid)) throw new Error('FAILED');
          return sound(shape);
        } finally {
          builder.delete();
        }
      };
      // A round that comes out wrong spoils the solid it was tried on, which is still shown, saved and
      // gone back to by Undo: each is tried on a copy first. The one that works is then made on the solid
      // itself, whose other faces it keeps, with their triangles.
      const text = base.serialize();
      const tried = (list, r0 = radius) => {
        const copy = r.deserializeShape(text);
        try {
          return madeOn(copy, copy.edges, list, r0);
        } finally {
          copy.delete();
        }
      };
      const made = (list) => {
        tried(list).delete();
        return madeOn(base, all, list, radius);
      };
      if (!most) {
        // A round that would leave nothing of a flat face is refused at once: the kernel can work at
        // it for half a minute first.
        if (eatenAway(base, picked, radius, chamfer)) throw new Error('ROUND_TOO_LARGE');
        let shape;
        try {
          shape = made(picked);
        } catch {
          throw new Error(roundable(key, edges, picked, radius, chamfer, tried) ? 'ROUND_TOO_LARGE' : 'NO_ROUND_HERE');
        }
        return emit(shape);
      }
      const kept = [];
      let shape = null;
      const until = performance.now() + ROUND_SEARCH_MS;
      let tries = 0;
      let unfinished = false;
      const grow = (list) => {
        // The first try, of them all, is always made.
        if (tries++ && performance.now() > until) return void (unfinished = true);
        let next = null;
        try {
          next = tried([...kept, ...list]);
        } catch { /* split below */ }
        if (next) {
          if (shape) shape.delete();
          shape = next;
          kept.push(...list);
        } else if (list.length > 1) {
          const half = Math.ceil(list.length / 2);
          grow(list.slice(0, half));
          grow(list.slice(half));
        }
      };
      grow(picked);
      // Out of time before any group could be rounded: ROUND_TIMEOUT, not that none can be.
      if (!shape) throw new Error(unfinished ? 'ROUND_TIMEOUT' : 'NO_ROUND');
      shape.delete();
      const out = emit(madeOn(base, all, kept, radius));
      out.result.rounded = kept.length;
      if (unfinished) out.result.unfinished = true; // some edges were never tried
      return out;
    },

    // What Face to face (faceToFace in geom.js) needs of a flat face, exact rather than read from
    // the display mesh, whose single precision would leave two faces brought together a hair
    // apart, so that a merge left slivers: the middle of its outline (c: of the area within its
    // outer edge, so a hole off to one side does not pull it over), its outward normal (n, read
    // near the rough one given), the way its longest straight edge runs (e, null for a face with
    // none) and its straight edges (lines, [[start, end]], for the cue when edges run parallel).
    // null for a face that is not flat.
    faceFrame({ key, face, n }) {
      const target = get(key).faces[face];
      if (!target || String(target.geomType) !== 'PLANE') return { result: null };
      const rim = target.clone().outerWire();
      let e = null;
      let longest = 0;
      const lines = [];
      for (const edge of rim.edges) {
        if (String(edge.geomType) !== 'LINE') continue;
        const [a, b] = [tuple(edge.startPoint), tuple(edge.endPoint)];
        lines.push([a, b]);
        const d = sub(b, a);
        if (len(d) > longest + 1e-9) [longest, e] = [len(d), unit(d)];
      }
      return { result: { c: tuple(r.makeFace(rim).center), n: exactNormal(target, n), e, lines } };
    },

    // The exact length of a straight edge, or the radius of a round one.
    // taper: change the edge alone, toward the viewer (see taperLine), rather than move a face.
    resizeEdge({ key, edge, value, taper = null }) {
      const base = get(key);
      const target = base.edges[edge];
      const kind = String(target.geomType);
      if (kind === 'LINE' && taper) return emit(taperLine(base, target, value, taper));
      if (kind === 'LINE') return ops.pushPull({ key, ...resizeLine(base, target, value) });
      if (kind === 'CIRCLE' && len(sub(tuple(target.startPoint), tuple(target.endPoint))) < TIGHT) return emit(resizeCircle(base, target, value));
      throw new Error('NO_RESIZE');
    },

    // The corners of a solid that can be moved (see movableCorners), as points.
    corners({ key }) {
      return { result: movableCorners(get(key)) };
    },

    // What a preview of a move of corners draws of the faces that follow (see followPreview), or null.
    cornerFollow({ key, corners }) {
      return { result: followPreview(get(key), corners) };
    },

    // The solid with the corners at the points `corners` moved by the vector `by`, or each by its
    // own (bys, in the same order), with the corners it can move next (corners), so the next tap on
    // one need not wait for them. list: false leaves them out, for the steps of a drag, which come
    // too fast to tap between: listed each time, they took an eighth of each step.
    moveCorners({ key, corners, by, bys = null, list = true }) {
      const { solid, box, followed } = movedCorners(get(key), corners.map((p, i) => ({ p, by: bys ? bys[i] : by })));
      // Pieces of a face that was parted to bend (by a crease, or into triangles) that lie in one
      // plane again are joined, once a drag rests.
      const out = emit(list ? tidied(r, solid) : solid);
      if (foldsIn(out.result, box) && (!followed || foldsIn(sharedMesh(get(out.result.key)), box, DISPLAY.tolerance))) {
        drop([out.result.key]);
        throw new Error('CORNER_FOLD');
      }
      // A face that cannot be drawn is no face, whatever the kernel's check of the solid says:
      // the solid would show with a hole in its side where that face is.
      const groups = out.result.faceGroups;
      for (let f = 0; f < groups.length / 2; f++) {
        if (groups[f * 2 + 1] > 0) continue;
        drop([out.result.key]);
        throw new Error('CORNER_STIFF');
      }
      if (list) out.result.corners = movableCorners(get(out.result.key));
      return out;
    },

    // What a curved face measures, for the Ruler: { kind: 'diameter', value } for a whole round
    // (a post, a hole, a ball), { kind: 'tube', value } for the tube of a whole ring, { kind:
    // 'radius', value } for part of a round (a rounded edge or corner), or null for a face that is
    // flat or has no single size. The kernel offers no torus,
    // so a torus's tube is the circle through three points across it. p: a point on the face;
    // center is then the center of the round through it (on a cylinder's axis, a ball's center,
    // or the middle of a ring's tube), so the size can be drawn across or out from there.
    faceSize({ key, face, p = null }) {
      const target = get(key).faces[face];
      if (!target) return { result: null };
      const kind = String(target.geomType);
      const surface = new (r.getOC().BRepAdaptor_Surface)(target.wrapped, true);
      // OpenCascade values made along the way, deleted at the end.
      const made = [];
      const keep = (value) => (made.push(value), value);
      try {
        const whole = (from, to) => to - from > 2 * Math.PI - 1e-6;
        const xyz = (g) => [g.X(), g.Y(), g.Z()];
        // The point of an axis nearest p.
        const nearAxis = (axis) => {
          const o = xyz(keep(axis.Location()));
          const d = xyz(keep(axis.Direction()));
          return add(o, mul(d, dot(sub(p, o), d)));
        };
        const size = (round, radius, center) => ({ result: { ...(round ? { kind: 'diameter', value: radius * 2 } : { kind: 'radius', value: radius }), ...(center ? { center } : {}) } });
        const roundU = whole(surface.FirstUParameter(), surface.LastUParameter());
        if (kind === 'CYLINDRE') {
          const cylinder = keep(surface.Cylinder());
          return size(roundU, cylinder.Radius(), p && nearAxis(keep(cylinder.Axis())));
        }
        if (kind === 'SPHERE') {
          const sphere = keep(surface.Sphere());
          return size(roundU, sphere.Radius(), p && xyz(keep(sphere.Location())));
        }
        if (kind === 'TORUS') {
          const tube = circleThrough(...[0.15, 0.5, 0.85].map((v) => tuple(target.pointOnSurface(0.5, v))));
          if (!tube) return { result: null };
          // The ring's middle line is the circle through the middles of three of its tube's circles.
          let center = null;
          if (p) {
            const middles = [0.15, 0.5, 0.85].map((u) => circleThrough(...[0.15, 0.5, 0.85].map((v) => tuple(target.pointOnSurface(u, v))))?.center);
            const ring = middles.every(Boolean) ? circleThrough(...middles) : null;
            const out = ring && sub(sub(p, ring.center), mul(ring.axis, dot(sub(p, ring.center), ring.axis)));
            if (out && len(out) > 1e-9) center = add(ring.center, mul(out, ring.radius / len(out)));
          }
          if (whole(surface.FirstVParameter(), surface.LastVParameter())) return { result: { kind: 'tube', value: tube.radius * 2, ...(center ? { center } : {}) } };
          return size(false, tube.radius, center);
        }
        return { result: null };
      } finally {
        for (const value of made) value.delete();
        surface.delete();
      }
    },

    // The round face of a solid that text can wrap round, for a point p on it: the plane touching
    // it at the middle of the face's height, round from p where the face goes all the way round
    // and in the middle of it where it does not (see wrappedLetters), wrap, and how far the face
    // reaches round (span) and along the axis (height); or null for a face that is not round.
    faceCylinder({ key, face, p }) {
      const target = get(key).faces[face];
      if (!target || String(target.geomType) !== 'CYLINDRE') return { result: null };
      const oc = r.getOC();
      const surface = new oc.BRepAdaptor_Surface(target.wrapped, true);
      const made = [surface];
      const keep = (value) => (made.push(value), value);
      try {
        const cylinder = keep(surface.Cylinder());
        const radius = cylinder.Radius();
        const xyz = (g) => [g.X(), g.Y(), g.Z()];
        const position = keep(cylinder.Position());
        const at = xyz(keep(position.Location()));
        const d = xyz(keep(position.Direction()));
        const [ex, ey] = [xyz(keep(position.XDirection())), xyz(keep(position.YDirection()))];
        const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
        const whole = u1 - u0 > TAU - 1e-6;
        const off = sub(p, at);
        const u = whole ? Math.atan2(dot(off, ey), dot(off, ex)) : (u0 + u1) / 2;
        const radial = add(mul(ex, Math.cos(u)), mul(ey, Math.sin(u)));
        const o = add(add(at, mul(d, (v0 + v1) / 2)), mul(radial, radius));
        const inner = dot(tuple(target.normalAt(o)), radial) < 0;
        const n = inner ? mul(radial, -1) : radial;
        // The words stand upright whichever way the cylinder was made: up its axis where that
        // rises, and on a level one along +x, else +y.
        const rising = Math.abs(d[2]) > 1e-9 ? d[2] : Math.abs(d[0]) > 1e-9 ? d[0] : d[1];
        const up = rising < 0 ? mul(d, -1) : d;
        return { result: { plane: { o, x: unit(cross(up, n)), n }, wrap: { r: radius, inner }, span: (u1 - u0) * radius, height: v1 - v0 } };
      } finally {
        for (const value of made) value.delete();
      }
    },

    // Merge, subtract or intersect (see solidsBool).
    bool({ op, keys }) {
      return emit(solidsBool(op, keys));
    },

    // The same as a BREP string. The page combines on its second kernel, which it can stop if
    // the kernel takes too long (two messy freehand solids can take many minutes), and loads the
    // result into the main one.
    boolBrep({ op, keys }) {
      const out = tidy(solidsBool(op, keys));
      try {
        return { result: textOf(out) };
      } finally {
        out.delete();
      }
    },

    // The facets of a solid's low-poly faces as lowPolyOf keeps them, read off the solid itself, for
    // one from a file of before they were kept. back: the moves that put it back where its smooth
    // solid is; k: how far it has grown since; from: the smooth solid's face each of its faces is of.
    facets({ key, back, k = 1, from, faces: wanted }) {
      const moved = back.length ? transformed(get(key).clone(), back) : get(key).clone();
      const one = k === 1 ? moved : moved.scale(1 / k, [0, 0, 0]);
      const mesh = uncollapsed(meshAt(one.wrapped, { tolerance: facetedSize(one), angularTolerance: 1, plain: true }, true));
      const flat = one.faces.map((face) => String(face.geomType) === 'PLANE');
      const { positions, indices, faceOf } = mesh;
      return { result: Object.fromEntries(wanted.map((face) => {
        const [p, t, at] = [[], [], new Map()];
        // The mesh has its corners to less than their full precision.
        const ends = one.faces.flatMap((side, f) => (from[f] === face && flat[f] ? side.edges.flatMap((edge) => [edge.startPoint, edge.endPoint]) : [])).map((q) => [q.x, q.y, q.z]);
        for (let i = 0; i < indices.length; i += 3) {
          const f = faceOf[i / 3];
          if (from[f] !== face || !flat[f]) continue;
          for (const v of [indices[i], indices[i + 1], indices[i + 2]]) {
            const near = [0, 1, 2].map((x) => positions[3 * v + x]);
            const point = (ends.find((q) => len(sub(q, near)) < 1e-4) || near).map((x) => Math.round(x * 1e9) / 1e9);
            const name = point.map((x) => x.toFixed(5)).join();
            if (!at.has(name)) { at.set(name, p.length / 3); p.push(...point); }
            t.push(at.get(name));
          }
        }
        return [face, { p, t }];
      })) };
    },

    // A solid hollowed to walls of the given thickness, leaving one face open, as a BREP string.
    // The page hollows on its second kernel, which it can stop if the walls take too long, and
    // loads the result into the main one. facets: the solid was made low poly (shelled).
    hollowBrep({ key, face, wall, facets, part }) {
      const out = hollowed(key, face, wall, facets, part);
      try {
        return { result: textOf(out) };
      } finally {
        out.delete();
      }
    },

    // Whether walls of this thickness can be made with this face left open. The page asks a
    // second kernel this when a face is selected, so that Shell is offered only where it can
    // work and the number pad knows the thickest wall that fits; walls inside spline faces (a
    // coil, a thread, a loft) take seconds, which would hold up this kernel. A solid of one
    // face, a ball, has nothing left to keep.
    canHollow({ key, face, wall, facets, part }) {
      const base = get(key);
      return { result: base.faces.length > 1 && Boolean(base.faces[face]) && hollowable(base, face, wall, facets, part) };
    },

    // The outline of a flat face grown (dist > 0), shrunk (dist < 0) or as it is (0) in the plane of a
    // drawing on it, as the parts of that drawing: [{ outer, holes }] of loops. Its holes go the
    // other way, and those that shrink to nothing are left out.
    offsetFace({ key, face, dist, plane }) {
      const target = get(key).faces[face];
      if (!target || String(target.geomType) !== 'PLANE') throw new Error('FAILED');
      if (Math.abs(dot(unit(tuple(target.normalAt())), unit(plane.n))) < 1 - 1e-6) throw new Error('FAILED');
      const grow = dist > 0;
      const by = Math.abs(dist);
      // No offset at all gives the face's own outline.
      // A thread's end winds in from its crest to its root, with a corner where they meet, and so would a
      // hole pulled down from it. It moves as the round post or hole the thread is on: in from the root,
      // out from the crest, so that nowhere is the wall left beside it thinner than asked.
      const solid = get(key);
      let filled = false; // whether a thread's end has closed up
      const moved = (wire, out) => {
        if (!(by > TIGHT)) return wire;
        const rim = threadRim(solid, wire, target);
        if (!rim) return offsetWire(wire, by, out, ['arc']);
        const radius = out ? rim.high + by : rim.low - by;
        const middle = add(rim.o, mul(rim.n, dot(sub(plane.o, rim.o), rim.n)));
        filled = !(radius > TIGHT);
        return !filled ? r.assembleWire([r.makeCircle(radius, middle, plane.n)]) : null;
      };
      const outer = straightened(target.clone().outerWire());
      const rim = moved(outer, grow);
      // Shrunk by as much as the deepest point inside lies from its edge, nothing of the face is
      // left; any other failure is the kernel's.
      if (!rim) throw new Error(filled || (!grow && by >= inradius(outer, tuple(target.normalAt())) * (1 - 1e-3)) ? 'NO_OFFSET' : 'FAILED');
      let area = r.makeFace(rim);
      for (const hole of target.clone().innerWires()) {
        const gap = moved(straightened(hole), !grow);
        if (gap) area = faceBool('subtract', area, r.makeFace(gap));
      }
      const areas = areasIn(area);
      if (!areas.length) throw new Error('NO_OFFSET');
      return { result: { parts: areas.map(({ outer, holes }) => ({ outer: loopCurves(outer, plane), holes: holes.map((one) => loopCurves(one, plane)) })) } };
    },

    // Adds a font (TTF, OTF or WOFF data) under a name, for text. The built-in font is loaded first,
    // so that it stays the default.
    async font({ name, data }) {
      await loadFont();
      const added = await r.loadFont(data, `user:${name}`, true);
      if (!added || !added.glyphs || !added.glyphs.length) throw new Error('BAD_FONT');
      return { result: name };
    },

    // A sweep that is moved, turned over or made another size is still a sweep.
    xform({ key, steps }) {
      const from = get(key);
      const out = tidy(transformed(from, steps));
      const held = shown.get(key);
      if (!held || !held.hint) return emit(out);
      const total = totalOf(steps);
      const m = oneAfter(rowsOf(total), oneAfter(placeOf(from.wrapped), held.hint.rel));
      total.delete();
      const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);
      const k = Math.cbrt(Math.abs(det));
      // What is left of the move once the sweep itself is that much bigger, and turned over.
      const frame = m.map((value, i) => (i % 4 === 3 ? value : (value / k) * (det < 0 && i % 4 === 0 ? -1 : 1)));
      const { sweep, grown = 1 } = held.hint;
      return emit(out, { sweep: scaled(sweep, k, det < 0), rel: oneAfter(wayBack(placeOf(out.wrapped)), frame), grown: grown * k });
    },

    // A rigid move that returns only the new key and box: the caller moves the display mesh it
    // already has, since meshing a curved solid again can take a second or more.
    place({ key, steps }) {
      if (!steps.every((step) => step.t || step.r)) throw new Error('NOT_RIGID');
      const shape = steps.length ? relocated(get(key), steps) : get(key).clone();
      const slid = steps.every((step) => step.t) ? steps.reduce((sum, step) => add(sum, step.t), [0, 0, 0]) : null;
      return { result: standsMoved(shape, key, slid) };
    },

    free({ keys }) {
      drop(keys);
      return { result: true };
    },

    // How many faces have been drawn from a sweep and how many triangulated by the kernel so far,
    // how many faces, edges and shapes are kept, and the engine's memory: for tests.
    stats() {
      const kept = (cache) => [...cache.values()].reduce((sum, list) => sum + list.length, 0);
      return { result: { ...made, faces: kept(faceCache), edges: kept(edgeCache), shapes: shapes.size, engineMB: Math.round(r.getOC().wasmMemory.buffer.byteLength / 1048576) } };
    },

    // Saving and loading: one BREP string per shape.
    brep({ keys }) {
      return { result: keys.map((key) => textOf(get(key))) };
    },

    // Copies are saved each as its own text, the same solid in another place. With twins, a shape
    // that is one before it in the list, moved or turned, is not meshed again (a sheet of 1,800
    // rings took 36 s to open, 20 ms a ring) but stands on that one's geometry in its own place,
    // as place makes a copy. It comes back as { key, bbox, twin, m }: twin the index of the one it
    // is a copy of, m the rows of the move from that one to it, by which the caller moves that
    // one's mesh (loadShapes in js/app-kernel.js).
    load({ breps, twins = false }) {
      if (!twins) return emitAll(breps.map(readBrep));
      const oc = r.getOC();
      kernel.nowhere ||= new oc.TopLoc_Location();
      const out = { result: [], transfer: [] };
      const keys = [];
      const firsts = new Map(); // what a shape is with no place of its own (digest) -> { index, key, rows }
      try {
        breps.forEach((text, index) => {
          const read = tidy(readBrep(text));
          const local = fresh(read.wrapped.Located(kernel.nowhere, false));
          let name;
          try {
            name = digest(textOf(local));
          } finally {
            local.delete();
          }
          const rows = placeOf(read.wrapped) || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
          const first = firsts.get(name);
          const m = first && moveBetween(first.rows, rows);
          if (m) {
            const loc = read.wrapped.Location();
            let shape;
            try {
              shape = fresh(get(first.key).wrapped.Located(loc, false));
            } finally {
              loc.delete();
              read.delete();
            }
            const slid = [0, 1, 2, 4, 5, 6, 8, 9, 10].every((k) => Math.abs(m[k] - (k % 5 ? 0 : 1)) < 1e-12) ? [m[3], m[7], m[11]] : null;
            const one = standsMoved(shape, first.key, slid);
            keys.push(one.key);
            out.result.push({ ...one, twin: first.index, m });
            return;
          }
          const one = emit(read);
          keys.push(one.result.key);
          out.result.push(one.result);
          out.transfer.push(...one.transfer);
          if (!first) firsts.set(name, { index, key: one.result.key, rows });
        });
      } catch (error) {
        drop(keys);
        throw error;
      }
      return out;
    },

    // Shapes kept to be asked about, not shown: their keys, without the triangles load makes.
    adopt({ breps }) {
      return { result: breps.map((text) => {
        const key = kernel.nextKey++;
        shapes.set(key, tidy(readBrep(text)));
        return key;
      }) };
    },

    // Fine triangles for printing: one { positions, indices } per shape, with faces also faceOf
    // (meshAt) where it is known.
    // Copies, and shapes moved or turned, share their geometry: each is meshed once, where it was
    // made, and its triangles are moved to each place it is shown (a threaded rod takes a second).
    fine({ keys, faces = false }) {
      const oc = r.getOC();
      kernel.nowhere ||= new oc.TopLoc_Location();
      const out = { result: [], transfer: [] };
      const meshed = []; // [{ local, positions, indices }]
      try {
        for (const key of keys) {
          const placed = get(key).wrapped;
          const local = placed.Located(kernel.nowhere, false);
          let done = meshed.find((one) => one.local.IsSame(local) && one.local.Orientation() === local.Orientation());
          if (done) local.delete();
          else meshed.push((done = { local, ...fineMesh(local, shown.get(key)?.volume, faces, isHeavy(key)) }));
          const { positions, indices } = movedMesh(done, placeOf(placed));
          const faceOf = done.faceOf ? done.faceOf.slice() : null;
          // open: how many sides of triangles no other meets, where no setting closed the mesh.
          // far: the triangles are not the shape shown (fineMesh).
          out.result.push({ positions, indices, ...(faceOf ? { faceOf } : {}), ...(done.open ? { open: done.open } : {}), ...(done.far ? { far: true } : {}) });
          out.transfer.push(positions.buffer, indices.buffer, ...(faceOf ? [faceOf.buffer] : []));
        }
      } finally {
        for (const one of meshed) one.local.delete();
      }
      return out;
    },

    async step({ keys }) {
      // makeCompound deletes the shapes it is given, so it gets clones.
      const list = keys.map(get);
      const blob = (list.length === 1 ? list[0] : compoundOf(list.map((shape) => shape.clone()))).blobSTEP();
      const buffer = await blob.arrayBuffer();
      return { result: buffer, transfer: [buffer] };
    }
  };

  // Runs one operation. Kernel failures surface as WebAssembly exceptions, reported as FAILED.
  let running = 0; // an operation that waits (for a font, a file) lets the next begin
  // A face that cannot be drawn is no face, whatever the kernel's check of the solid says: the
  // solid would show with a hole in its side there, so what an operation made with one is given
  // up and the operation has failed. Files are opened as they are (a solid saved long ago, or
  // someone else's, is shown as well as it can be), and a moved or copied solid is what it was.
  const AS_IT_IS = new Set(['load', 'adopt', 'importStl', 'importMeshes', 'place', 'xform', 'fine']);
  function allDrawn(out) {
    const meshes = [out?.result].flat().filter((one) => one && one.faceGroups && one.key);
    const bare = ({ faceGroups: groups }) => {
      for (let f = 0; f < groups.length / 2; f++) if (!groups[f * 2 + 1]) return true;
      return false;
    };
    if (!meshes.some(bare)) return true;
    drop(meshes.map((one) => one.key));
    return false;
  }

  async function run(op, args) {
    if (!ops[op]) throw new Error('UNKNOWN_OP');
    running++;
    try {
      // Text may come as a sweep's or a loft's section too: a new engine (after Stop) has no font yet.
      const drawings = args ? [args.profile, args.b?.profile, args.section?.profile, args.p?.section?.profile, ...drawnIn(args.p)] : [];
      const lettered = args && ((op === 'prim' && args.kind === 'text') || drawings.some(hasText));
      if (lettered) await loadFont();
      kernel.ownWall = false;
      const out = await ops[op](args || {});
      if (AS_IT_IS.has(op) || allDrawn(out)) return out;
      // Faces joined into one can come to a face the mesher leaves out, as the halves of a ring that
      // a cut had parted do, and now and then one is left out for where its edges fell: the operation
      // is made again without the tolerance, with its faces as they came, or both. A curved wall's own
      // outline can leave one too, on a sliver of a side: that is drawn anew first. A hole that touches the
      // edge of its face at a point, as a ring's does in the side of a block they both rest on the bed with,
      // leaves that side out however it is made: last, the solids are combined a hair aside.
      try {
        for (const way of [...(kernel.ownWall ? [{ walls: false }] : []), { near: false }, { join: false }, { near: false, join: false }, ...(op === 'bool' ? [{ aside: true }] : [])]) {
          Object.assign(how, BOOLS, way);
          const again = await ops[op](args || {});
          if (allDrawn(again)) return again;
        }
      } finally {
        Object.assign(how, BOOLS);
      }
      throw new Error('FAILED');
    } catch (error) {
      if (error instanceof Error) throw error;
      throw new Error('FAILED');
    } finally {
      // What the operations made and left in the engine goes, once none is still under way.
      running--;
      if (!running) spares.drain();
    }
  }

  return { run };
}
