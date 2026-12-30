/* PanPhy3D kernel: a drawing or a face pulled, edges resized, and text wrapped round a cylinder.
   Part of kernel-core.js. */

import { acrossOf, add, cross, dot, len, mul, sub, unit } from './geom.js?v=20261230a';
import { passed, tidied } from './kernel-engine.js?v=20261230a';
import { FREE_FACES, TAU, TIGHT, tuple } from './kernel-base.js?v=20261230a';

export function pullParts(kernel) {
  const {
    r, lent, shapes, get, facePrism, prismOn, fresh, tidy, textDrawing, walled, areasOf, raised, together, weighed, scaleFor, isValid, firm, sewnShell, solidOfShells,
    rounded, boundsOf, exactBox, shown, forget, movedPoint, partsOf, drop, emit
  } = kernel;

  // A flat drawing pulled into a solid. A freehand outline becomes one smooth curve, so the solid
  // gets one side face and not a facet for every point. An outline that crosses itself, as one from
  // a file can, makes no solid.
  const pulled = (...args) => walled(() => pulledWith(...args));
  // lap: as raised takes it.
  function pulledWith(profile, plane, dist, wall, taper, twist, lap = 0) {
    const areas = areasOf(profile, plane, wall);
    let turn = null;
    if (twist) {
      const pts = areas.flatMap((area) => loopOf(area.outer, plane));
      const span = (i) => [Math.min(...pts.map((pt) => pt[i])), Math.max(...pts.map((pt) => pt[i]))];
      const [[x0, x1], [y0, y1]] = [span(0), span(1)];
      const at = add(plane.o, add(mul(plane.x, (x0 + x1) / 2), mul(cross(plane.n, plane.x), (y0 + y1) / 2)));
      turn = { angle: twist, at, reach: Math.max(TIGHT, Math.min(x1 - x0, y1 - y0) / 2) };
    }
    return firm(together(areas.map((area) => raised(area, plane.n, dist, taper, turn, lap))));
  }

  // A drawing on a face takes its plane from a point tapped on the display mesh, which can lie a
  // few microns inside the solid: a cut from there leaves a skin over the hole. The plane is moved
  // onto the flat face of the solid it lies on, if there is one within ON_FACE.
  const ON_FACE = 1e-3; // millimeters
  const FACE_LAP = 0.01; // millimeters off a face a drawing pulled on it starts (see extrude)
  function onFace(shape, plane) {
    const n = unit(plane.n);
    let best = null;
    for (const face of shape.faces) {
      if (String(face.geomType) !== 'PLANE') continue;
      if (Math.abs(dot(unit(tuple(face.normalAt())), n)) < 1 - 1e-9) continue;
      const gap = dot(sub(tuple(face.center), plane.o), n);
      if (Math.abs(gap) < ON_FACE && (best === null || Math.abs(gap) < Math.abs(best))) best = gap;
    }
    return best ? { ...plane, o: add(plane.o, mul(n, best)) } : plane;
  }

  // The points along a closed wire, in order, in the plane's own coordinates.
  function loopOf(wire, plane) {
    const y = cross(plane.n, plane.x);
    const flat = (v) => {
      const d = sub(tuple(v), plane.o);
      return [dot(d, plane.x), dot(d, y)];
    };
    const runs = wire.edges.map((edge) => {
      const count = String(edge.geomType) === 'LINE' ? 1 : Math.max(6, Math.min(48, Math.ceil(edge.length / 0.4)));
      return Array.from({ length: count + 1 }, (_, k) => flat(edge.pointAt(k / count)));
    });
    const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const out = runs.shift();
    while (runs.length) {
      const end = out[out.length - 1];
      let best = null;
      runs.forEach((run, i) => {
        for (const flip of [false, true]) {
          const d = gap(end, flip ? run[run.length - 1] : run[0]);
          if (!best || d < best.d) best = { i, flip, d };
        }
      });
      const [next] = runs.splice(best.i, 1);
      out.push(...(best.flip ? next.reverse() : next).slice(1));
    }
    if (gap(out[0], out[out.length - 1]) < 1e-6) out.pop();
    return out.map(([u, v]) => [Math.round(u * 1e4) / 1e4, Math.round(v * 1e4) / 1e4]);
  }

  // The circle through three points: its center, the unit normal of its plane, and its radius.
  function circleThrough(p0, p1, p2) {
    const a = sub(p1, p0);
    const b = sub(p2, p0);
    const n = cross(a, b);
    const n2 = dot(n, n);
    if (n2 < 1e-18) return null;
    const center = add(p0, mul(cross(sub(mul(b, dot(a, a)), mul(a, dot(b, b))), n), 1 / (2 * n2)));
    return { center, axis: mul(n, 1 / Math.sqrt(n2)), radius: len(sub(p0, center)) };
  }

  // A straight edge gets its length by moving the flat face that ends it squarely: { face, n, dist }, as pushPull
  // takes them.
  function resizeLine(base, target, value) {
    const a = tuple(target.startPoint);
    const b = tuple(target.endPoint);
    const length = len(sub(b, a));
    const d = mul(sub(b, a), 1 / length);
    let best = null;
    for (const [index, face] of base.faces.entries()) {
      if (String(face.geomType) !== 'PLANE') continue;
      const n = tuple(face.normalAt());
      const along = dot(n, d);
      if (Math.abs(Math.abs(along) - 1) > TIGHT) continue;
      const corners = face.edges.flatMap((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
      const atEnd = corners.some((p) => len(sub(p, b)) < TIGHT);
      if (!atEnd && !corners.some((p) => len(sub(p, a)) < TIGHT)) continue;
      // With a face at each end, the one further up (then right, then back) moves.
      const out = atEnd ? d : mul(d, -1);
      const score = out[2] * 4 + out[0] * 2 + out[1];
      if (!best || score > best.score) best = { face: index, n, score, dist: ((value - length) * (atEnd ? 1 : -1)) / along };
    }
    if (!best) throw new Error('NO_RESIZE');
    return best;
  }

  // A straight edge made longer or shorter on its own, kept centered over the edge across the face
  // it shares with the viewer: that face becomes a symmetric trapezoid, and the flat face at each
  // end of the edge tilts about its far side, so only what lies along the edge changes. toward:
  // a direction from the edge to the viewer, which chooses the face.
  function taperLine(base, target, value, toward) {
    const a = tuple(target.startPoint);
    const b = tuple(target.endPoint);
    const length = len(sub(b, a));
    const d = mul(sub(b, a), 1 / length);
    const planar = (face) => String(face.geomType) === 'PLANE';
    const sides = base.faces.filter((face) => planar(face) && face.edges.some((edge) => edge.isSame(target)));
    if (!sides.length) throw new Error('NO_EDGE_TAPER');
    const facing = sides.map((face) => ({ face, n: tuple(face.normalAt()) })).sort((p, q) => dot(q.n, toward) - dot(p.n, toward))[0];
    const n = facing.n;
    // Across the face, from the edge into it.
    let w = unit(cross(n, d));
    if (dot(sub(tuple(facing.face.center), a), w) < 0) w = mul(w, -1);
    const corners = (face) => face.edges.flatMap((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
    // The flat face square to the edge at each end, found before anything changes.
    const ends = [[b, d], [a, mul(d, -1)]].map(([at, out]) => {
      const face = base.faces.find((one) => planar(one) && dot(tuple(one.normalAt()), out) > 1 - TIGHT && corners(one).some((p) => len(sub(p, at)) < TIGHT));
      if (!face) throw new Error('NO_EDGE_TAPER');
      const reach = Math.max(...corners(face).map((p) => dot(sub(p, at), w)));
      if (reach < TIGHT) throw new Error('NO_EDGE_TAPER');
      return { face, at, out, reach };
    });
    const half = (value - length) / 2;
    const box = base.boundingBox.bounds;
    const size = 4 * len(sub(box[1], box[0])) + 4 * Math.abs(half) + 10;
    let out = base;
    for (const { face, at, out: way, reach } of ends) {
      // The face tilts about the line across it, furthest from the edge, so the edge's end moves
      // by half the change.
      const hinge = add(at, mul(w, reach));
      const moved = add(at, mul(way, half));
      let m = unit(cross(n, sub(moved, hinge)));
      if (dot(m, way) < 0) m = mul(m, -1);
      if (half > 0) out = out.fuse(prismOn(face, new r.Vector(mul(way, half))));
      // What lies beyond the tilted face, within the prism of the face it replaces.
      const prism = prismOn(face, new r.Vector(mul(way, Math.max(half, 0) + 1)))
        .fuse(prismOn(face, new r.Vector(mul(way, -(Math.abs(half) + 1)))));
      const beyond = r.drawRectangle(size, size).sketchOnPlane(new r.Plane(hinge, n, m)).extrude(size);
      out = out.cut(prism.intersect(beyond));
    }
    return tidy(out);
  }

  // A round edge gets its radius when it is the rim of a plain round post or hole: a full
  // cylinder between two flat faces.
  function resizeCircle(base, target, value) {
    const circle = circleThrough(tuple(target.pointAt(0)), tuple(target.pointAt(1 / 3)), tuple(target.pointAt(2 / 3)));
    const faces = base.faces;
    const sides = (edge) => faces.filter((face) => face.edges.some((other) => other.isSame(edge)));
    const wall = sides(target).find((face) => String(face.geomType) === 'CYLINDRE');
    if (!circle || !wall) throw new Error('NO_RESIZE');
    const { center, axis, radius } = circle;
    let low = 0;
    let high = 0;
    for (const edge of wall.edges) {
      const kind = String(edge.geomType);
      if (kind === 'LINE') continue; // the seam
      const start = tuple(edge.startPoint);
      const flat = sides(edge).filter((face) => String(face.geomType) === 'PLANE');
      if (kind !== 'CIRCLE' || len(sub(start, tuple(edge.endPoint))) > TIGHT || flat.length !== 1) throw new Error('NO_RESIZE');
      const level = dot(sub(start, center), axis);
      low = Math.min(low, level);
      high = Math.max(high, level);
    }
    if (high - low < TIGHT) throw new Error('NO_RESIZE');
    // A post has its material inside the wall; a hole has it outside.
    const spot = tuple(wall.pointOnSurface(0.5, 0.5));
    const out = sub(sub(spot, center), mul(axis, dot(sub(spot, center), axis)));
    const post = dot(tuple(wall.normalAt(spot)), out) > 0;
    const rod = (size) => r.makeCylinder(size, high - low, add(center, mul(axis, low)), axis);
    const bigger = value > radius;
    const tool = bigger ? rod(value) : rod(radius).cut(rod(value));
    return post === bigger ? base.fuse(tool) : base.cut(tool);
  }

  // Text on a round face keeps the plane that touches the cylinder at the middle of the words (n
  // out of the material, so toward the axis on a hole's wall; x the way the words read; y along the
  // axis), and wrap: { r, inner }, the radius and whether the face is a hole's wall. The profile's
  // cx and cy are measured over the surface: cx round it, from plane.o, and cy along the axis.
  const WRAP_OVERLAP = 0.02; // mm raised letters reach into what they stand on, or engraved ones start above it
  const WRAP_NEAR = 1e-4; // mm, how near a face must be to the cylinder the words were put on
  function wrapAxis(plane, { r: radius, inner }) {
    const n = unit(plane.n);
    return { n, y: unit(cross(n, plane.x)), center: add(plane.o, mul(n, inner ? radius : -radius)) };
  }
  // Whether shape still has a round face on the cylinder the words were put on: one that a typed
  // size, say, has not moved.
  function onCylinder(shape, plane, wrap) {
    const { y, center } = wrapAxis(plane, wrap);
    const oc = r.getOC();
    return shape.faces.some((face) => {
      if (String(face.geomType) !== 'CYLINDRE') return false;
      const surface = new oc.BRepAdaptor_Surface(face.wrapped, true);
      const cylinder = surface.Cylinder();
      const axis = cylinder.Axis();
      const [at, way] = [axis.Location(), axis.Direction()];
      try {
        const d = [way.X(), way.Y(), way.Z()];
        const off = sub([at.X(), at.Y(), at.Z()], center);
        return Math.abs(cylinder.Radius() - wrap.r) < WRAP_NEAR && len(cross(d, y)) < 1e-6 && len(sub(off, mul(y, dot(off, y)))) < WRAP_NEAR;
      } finally {
        for (const made of [at, way, axis, cylinder, surface]) made.delete();
      }
    });
  }
  // The letters of text wrapped round a cylinder, each a solid that stands dist out of the material
  // (raised) or reaches -dist into it (engraved), straight out from the surface.
  function wrappedLetters(profile, plane, wrap, dist) {
    const oc = r.getOC();
    const { r: radius, inner } = wrap;
    const { n, y, center } = wrapAxis(plane, wrap);
    const raise = dist > 0;
    // The surface the letters are drawn on: a hair inside the material for raised ones, outside it
    // for engraved ones, so they never meet the face exactly.
    const sink = raise ? -WRAP_OVERLAP : WRAP_OVERLAP; // along n
    const rad = inner ? radius - sink : radius + sink;
    if (!(rad > 0.5)) throw new Error('NO_WRAP');
    // The angle 0 of the surface is straight behind the words (u = π at plane.o), so they never
    // cross its seam. Round a hole's wall the surface runs the other way to the words.
    const made = [];
    const keep = (value) => (made.push(value), value);
    try {
      const ax3 = keep(new oc.gp_Ax3(keep(new oc.gp_Pnt(...center)), keep(new oc.gp_Dir(...y)), keep(new oc.gp_Dir(...(inner ? n : mul(n, -1))))));
      const face = fresh(keep(new oc.BRepBuilderAPI_MakeFace(keep(new oc.Geom_CylindricalSurface(ax3, rad)), 0, TAU, -1e5, 1e5, 1e-7)).Face());
      let flat = textDrawing(profile);
      // Mirrored across the line x = 0 (replicad mirrors across a line through origin along the direction given).
      if (inner) flat = flat.mirror([0, 1], [0, 0], 'plane');
      // A letter keeps its angle round the axis whatever radius it is drawn at.
      flat = flat.stretch(rad / radius, [1, 0], [0, 0]).translate(Math.PI * rad, 0);
      const out = [];
      for (const sketch of flat.sketchOnFace(face, 'original').sketches) {
        let letter = sketch.face();
        // Thickened along its normal: away from the material for raised letters, into it for engraved ones.
        const c = tuple(letter.center);
        const along = sub(c, center);
        const radial = unit(sub(along, mul(y, dot(along, y))));
        const want = mul(radial, (inner ? -1 : 1) * (raise ? 1 : -1));
        if (dot(tuple(letter.normalAt(letter.center)), want) < 0) letter = fresh(letter.wrapped.Reversed());
        const maker = new oc.BRepOffsetAPI_MakeThickSolid();
        try {
          maker.MakeThickSolidBySimple(letter.wrapped, Math.abs(dist) + WRAP_OVERLAP);
          let solid = fresh(maker.Shape());
          if (r.measureVolume(solid) < 0) solid = fresh(solid.wrapped.Reversed());
          out.push(solid);
        } finally {
          maker.delete();
        }
      }
      if (!out.length) throw new Error('EMPTY');
      return out;
    } finally {
      for (const value of made) value.delete();
    }
  }
  // The host with the wrapped text pulled out of it (dist > 0) or pushed into it. The letters go on
  // one at a time: all at once, a fuse of letters that reach into the host changed nothing.
  function wrappedInto(host, profile, plane, wrap, dist) {
    if (host == null || profile.kind !== 'text') throw new Error('NO_WRAP');
    const base = get(host);
    if (!onCylinder(base, plane, wrap)) throw new Error('WRAP_MOVED');
    let out = base;
    for (const letter of wrappedLetters(profile, plane, wrap, dist)) out = dist > 0 ? out.fuse(letter) : out.cut(letter);
    out = tidy(out);
    // Raised letters that reach off the face stand apart from it: not one solid.
    if (!(out instanceof r.Solid)) throw new Error('WRAP_OFF');
    const was = r.measureVolume(base);
    const now = r.measureVolume(out);
    if (dist > 0 ? !(now > was + TIGHT) : !(now < was - TIGHT)) throw new Error('FAILED');
    return pulledInto(host, dist, out);
  }

  // Whether the sides that meet a flat face are twisted: where they meet it, they lean out over the
  // way in at some places and back from it at others, as the sides of a solid do that turns as it
  // rises (a twisted box, a face pulled out with a twist, a twisted loft), or of a loft from a square
  // to a circle that reaches past its sides. A push straight in from
  // such a face leaves a fin wherever a side leans out, and nothing of use. Only sides that are
  // neither flat nor round count: a cylinder cut on the slant leans both ways too, and its end is
  // pushed in cleanly enough. Read from the display mesh (positions, normals, indices, faceGroups).
  const TWIST_LEAN = 0.03; // of a unit normal, along the push: under two degrees is no lean
  function twistedBeside(shape, mesh, face, n) {
    // A spring's wire meets its cut end on the slant, as a round bar does: no twist of this kind.
    if (!mesh.normals || shown.get(mesh.key)?.hint?.sweep) return false;
    const { positions: p, normals: q, indices, faceGroups } = mesh;
    const along = (a, i) => a[3 * i] * n[0] + a[3 * i + 1] * n[1] + a[3 * i + 2] * n[2];
    const level = along(p, indices[faceGroups[face * 2]]);
    let [low, high] = [0, 0];
    shape.faces.forEach((side, f) => {
      if (f === face || !/^(BSPLINE|BEZIER|OTHER|OFFSET)_SURFACE$/.test(String(side.geomType))) return;
      const [start, count] = [faceGroups[f * 2], faceGroups[f * 2 + 1]];
      for (let i = start; i < start + count; i++) {
        if (Math.abs(along(p, indices[i]) - level) > 1e-3) continue;
        const lean = along(q, indices[i]);
        low = Math.min(low, lean);
        high = Math.max(high, lean);
      }
    });
    return low < -TWIST_LEAN && high > TWIST_LEAN;
  }

  // The display mesh can make a straight side look tilted where curved rims were sampled
  // independently. The exact extrusion direction tells us a ray along it cannot leave there.
  function sidesParallelTo(shape, n) {
    const parallel = new Set();
    const oc = r.getOC();
    shape.faces.forEach((face, i) => {
      const kind = String(face.geomType);
      if (kind !== 'CYLINDRE' && kind !== 'EXTRUSION_SURFACE') return;
      const surface = new oc.BRepAdaptor_Surface(face.wrapped, true);
      const cylinder = kind === 'CYLINDRE' ? surface.Cylinder() : null;
      const axis = cylinder?.Axis();
      const dir = axis ? axis.Direction() : surface.Direction();
      try {
        if (len(cross(n, [dir.X(), dir.Y(), dir.Z()])) < TIGHT) parallel.add(i);
      } finally {
        dir.delete();
        axis?.delete();
        cylinder?.delete();
        surface.delete();
      }
    });
    return parallel;
  }

  // How far a flat face's sides run straight back from it, along -n, so the face's own prism
  // fills that stretch exactly: to a floor, a flat face across n (the far side, or the top of what
  // the solid stands on), or to where the straight sides all begin (a rod's end, pulled out from
  // the thread). Measured on the display triangles, as straightBehind does. Only where a side is a
  // drawn outline's curve swept along n (a freehand, ellipse or thread-shaped side), which a fuse
  // cannot join to the new piece of a pull. 0 where anything else (a rounding, a hole) comes
  // first and the sides run on past it: a cut that just touches it is not reliable. With it, the
  // area of the face's own triangles, which the solid's display volume is measured on.
  // rounds: a round side counts as a drawn one does (rejoined).
  function straightRun(key, base, face, n, rounds = false) {
    // Only the piece the face is on counts: the other letters of a word are pieces of their own.
    const solids = base.solids;
    const own = solids.length > 1 ? solids.find((solid) => solid.faces.some((f) => f.isSame(base.faces[face]))) : null;
    const mine = own ? new Set(base.faces.flatMap((f, i) => (own.faces.some((g) => g.isSame(f)) ? [i] : []))) : null;
    const parallel = new Set([...sidesParallelTo(base, n)].filter((i) => !mine || mine.has(i)));
    if (!rounds && ![...parallel].some((i) => String(base.faces[i].geomType) === 'EXTRUSION_SURFACE')) return null;
    const across = (f) => {
      if (String(f.geomType) !== 'PLANE') return null;
      const [x, y, z] = tuple(f.normalAt());
      return x * n[0] + y * n[1] + z * n[2];
    };
    const used = new Set();
    try {
      const parts = partsOf(base, used, shown.get(key)?.hint);
      const reach = (i, pick) => {
        const { entry, at } = parts[i];
        const p = entry.positions;
        let out = pick === Math.max ? -Infinity : Infinity;
        for (let j = 0; j < p.length; j += 3) {
          const q = at ? movedPoint(at, [p[j], p[j + 1], p[j + 2]]) : [p[j], p[j + 1], p[j + 2]];
          out = pick(out, n[0] * q[0] + n[1] * q[1] + n[2] * q[2]);
        }
        return out;
      };
      const top = (i) => reach(i, Math.max);
      const level = top(face);
      let run = Infinity;
      let floor = true;
      for (let i = 0; i < parts.length; i++) {
        if (i === face || parallel.has(i) || (mine && !mine.has(i))) continue;
        const way = across(base.faces[i]);
        // A flat side along n changes nothing across the face either.
        if (way !== null && Math.abs(way) < TIGHT) continue;
        const gap = level - top(i);
        const flat = way !== null && Math.abs(way) > 1 - TIGHT;
        if (gap < run - TIGHT) [run, floor] = [gap, flat];
        else if (gap < run + TIGHT) floor &&= flat;
      }
      if (!Number.isFinite(run) || run <= TIGHT) return null;
      // The straight sides begin where the run ends: the face was pulled out there before. A round
      // side (a hole through) may run on, since its pieces join up again.
      const curved = [...parallel].filter((i) => String(base.faces[i].geomType) === 'EXTRUSION_SURFACE');
      const begun = () => curved.every((i) => reach(i, Math.min) >= level - run - 1e-4);
      if (!(floor || begun())) return null;
      const { positions: p, indices: t } = parts[face].entry;
      let area = 0;
      for (let j = 0; j < t.length; j += 3) {
        const [a, b, c] = [t[j], t[j + 1], t[j + 2]].map((v) => [p[3 * v], p[3 * v + 1], p[3 * v + 2]]);
        area += len(cross(sub(b, a), sub(c, a))) / 2;
      }
      return { run, area };
    } finally {
      for (const entry of used) if (!entry.refs) forget(entry);
    }
  }

  // A pull of a face with straight sides, made as one prism from their floor, so each side stays
  // one face: a new piece fused on would keep a seam where the face was, one more each pull. Null
  // where there is no such run, or the result is not the solid plus the pull: the pull is then
  // fused on as before.
  function pulledStraight(key, base, face, n, dist, along, rounds = false) {
    let made = null;
    try {
      const straight = straightRun(key, base, face, n, rounds);
      if (!straight) return null;
      const { run, area } = straight;
      if (run + dist <= TIGHT) return null;
      const cap = base.faces[face];
      const prism = prismOn(cap.clone().translate([-run * n[0], -run * n[1], -run * n[2]]), along(run + dist));
      // A solid that is all the face's own prism (a gear) needs no cut and no merge.
      const own = facePrism(cap, along(-run));
      const size = r.measureVolume(base);
      const all = Math.abs(r.measureVolume(own) - size) < 1e-7 * size;
      if (dist < 0 && !all) return null;
      const rest = all ? null : base.cut(own);
      made = emit(rest && rest.solids.length ? rest.fuse(prism) : prism);
      // Both volumes are the display triangles', so the new piece is measured on the face's
      // triangles too. A curved outline's sides are cut into triangles a little differently from
      // the face (text's by under 1%), so 1% of the prism is allowed besides: a pull lost or
      // made twice is out by all of it.
      const want = Math.abs(shown.get(key).volume) + area * dist;
      if (Math.abs(made.result.volume - want) <= 2e-3 * want + 0.01 * area * (run + dist)) return made;
    } catch {
      // Fused on as before.
    }
    if (made) drop([made.result.key]);
    return null;
  }

  // The round sides of a pull (made) in one piece each. The kernel joins two pieces of one cylinder only where
  // their axes point the same way, which a drilled hole's and the new piece's do not: the wall of a hole
  // through a pulled face kept a line where the face had been, one more each pull.
  function rejoined(made, key, base, face, n, dist, along) {
    const round = [...sidesParallelTo(base, n)].some((f) => String(base.faces[f].geomType) === 'CYLINDRE');
    if (!(dist > 0) || !round || made.result.facePlanar.length <= base.faces.length) return made;
    const again = pulledStraight(key, base, face, n, dist, along, true);
    if (!again) return made;
    const fewer = again.result.facePlanar.length < made.result.facePlanar.length;
    drop([(fewer ? made : again).result.key]);
    return fewer ? again : made;
  }

  // A twisted piece pulled out of a face put on by sewing its other faces to the solid's, in place
  // of the face: the kernel's fuse works out how every pair of winding sides meets, which took 34 s
  // for a gear of 40 teeth, though the piece meets the solid nowhere but in the outline they share.
  // Null where it may (something of the solid stands in front of the face, within the piece's
  // box), for a solid of several pieces or with a cavity (which do not sew into one shell), and
  // where the result is not in good order:
  // the piece is then fused on.
  const SEWN_FACES = 15; // a piece with fewer is fused on as quickly
  function sewnOn(key, base, face, n, tool, least = SEWN_FACES) {
    const [solid, more] = base.solids;
    if (more || !solid || tool.faces.length < least) return null;
    const level = dot(tuple(base.faces[face].center), n);
    const [low, high] = boundsOf(tool);
    const mesh = shown.get(key);
    if (!mesh) return null;
    const used = new Set();
    try {
      for (const { entry, at } of partsOf(base, used, mesh.hint)) {
        const p = entry.positions;
        const t = entry.indices;
        for (let i = 0; i < t.length; i += 3) {
          const tri = [0, 1, 2].map((k) => {
            const q = [p[3 * t[i + k]], p[3 * t[i + k] + 1], p[3 * t[i + k] + 2]];
            return at ? movedPoint(at, q) : q;
          });
          if (tri.every((q) => dot(q, n) < level + 1e-4)) continue;
          if ([0, 1, 2].every((k) => Math.min(...tri.map((q) => q[k])) <= high[k] + 1e-4 && Math.max(...tri.map((q) => q[k])) >= low[k] - 1e-4)) return null;
        }
      }
      const far = tool.faces.filter((f) => String(f.geomType) !== 'PLANE' || Math.abs(dot(tuple(f.center), n) - level) > 1e-5);
      if (far.length !== tool.faces.length - 1) return null;
      // Free faces, a creased one above all, the kernel measures some percent out: those by their triangles.
      const free = [base, tool].some((shape) => shape.faces.some((f) => FREE_FACES.includes(String(f.geomType))));
      const [was, piece] = [base, tool].map(free ? weighed : r.measureVolume);
      const want = was + piece;
      // A smooth loft's side begins on straight pieces, up to some hundredths of a millimeter off a round edge.
      for (const near of free ? [1e-4, 1e-2, 3e-2] : [1e-4]) {
        try {
          const shell = sewnShell([...base.faces.filter((_, i) => i !== face), ...far], near);
          lent(shell.wrapped); // or it keeps the faces in the engine, with the triangles they are weighed by
          const made = tidied(r, solidOfShells([shell]));
          if (isValid(made) && Math.abs((free ? weighed(made) : r.measureVolume(made)) - want) < (free ? 0.02 * piece + 2e-3 * want : 1e-5 * want)) return made;
          made.delete();
        } catch { /* not at this one */ }
      }
      return null;
    } catch {
      return null;
    } finally {
      for (const entry of used) if (!entry.refs) forget(entry);
    }
  }

  // The exact outward normal of a flat face, for n read from its display mesh. That is single
  // precision, a few 1e-7 off: a face pushed in along it is cut by a prism whose sides run a
  // hair off the solid's own (a turned cylinder's end), which leaves a mess of slivers.
  function exactNormal(face, n) {
    if (String(face.geomType) !== 'PLANE') return n;
    const exact = unit(tuple(face.normalAt()));
    const way = dot(exact, n);
    return Math.abs(way) > 1 - 1e-4 ? mul(exact, Math.sign(way)) : n;
  }

  // How much a pull (dist > 0) adds or a push takes away, read off the display triangles: rays from
  // points spread over the face, along the pull, and how much of each lies in the solid.
  const PULL_RAYS = 200;
  function pullEstimate(key, shape, face, n, dist) {
    const used = new Set();
    try {
      const parts = partsOf(shape, used, shown.get(key)?.hint);
      const [u, v] = acrossOf(n);
      const tris = []; // flattened: the corners across the pull (x, y) and along it (h)
      let own = [];
      parts.forEach(({ entry, at }, f) => {
        const { positions: p, indices: t } = entry;
        for (let i = 0; i < t.length; i += 3) {
          const tri = [0, 1, 2].flatMap((k) => {
            const j = 3 * t[i + k];
            const q = at ? movedPoint(at, [p[j], p[j + 1], p[j + 2]]) : [p[j], p[j + 1], p[j + 2]];
            return [dot(q, u), dot(q, v), dot(q, n)];
          });
          const twice = (tri[3] - tri[0]) * (tri[7] - tri[1]) - (tri[6] - tri[0]) * (tri[4] - tri[1]);
          if (f === face) own.push([tri, Math.abs(twice) / 2]);
          else if (Math.abs(twice) > 1e-12) tris.push([tri, twice]);
        }
      });
      const area = own.reduce((sum, [, one]) => sum + one, 0);
      if (!(area > 0)) return null;
      let inIt = 0;
      const ends = [];
      let [k, past] = [0, 0];
      for (let i = 0; i < PULL_RAYS; i++) {
        const want = ((i + 0.5) / PULL_RAYS) * area;
        while (k < own.length - 1 && past + own[k][1] < want) past += own[k++][1];
        let [a, b] = [(i * 0.7548776662466927 + 0.31) % 1, (i * 0.5698402909980532 + 0.17) % 1];
        if (a + b > 1) [a, b] = [1 - a, 1 - b];
        const t = own[k][0];
        const x = t[0] + a * (t[3] - t[0]) + b * (t[6] - t[0]);
        const y = t[1] + a * (t[4] - t[1]) + b * (t[7] - t[1]);
        const level = t[2] + a * (t[5] - t[2]) + b * (t[8] - t[2]);
        ends.length = 0;
        for (const [q, twice] of tris) {
          const e = ((q[3] - x) * (q[7] - y) - (q[6] - x) * (q[4] - y)) / twice;
          if (e < 0) continue;
          const g = ((q[6] - x) * (q[1] - y) - (q[0] - x) * (q[7] - y)) / twice;
          if (g < 0 || e + g > 1) continue;
          const h = (e * q[2] + g * q[5] + (1 - e - g) * q[8] - level) * (dist > 0 ? 1 : -1);
          if (h > 1e-6) ends.push(h);
        }
        ends.sort((one, other) => one - other);
        const far = Math.abs(dist);
        let inside = dist < 0; // behind its face a solid is solid, before it is not
        let from = 0;
        for (const h of [...ends, Infinity]) {
          const to = Math.min(h, far);
          if (inside) inIt += to - from;
          if (h >= far) break;
          inside = !inside;
          from = to;
        }
      }
      inIt *= area / PULL_RAYS;
      return { change: dist > 0 ? area * dist - inIt : -inIt, most: area * Math.abs(dist), area };
    } finally {
      for (const entry of used) if (!entry.refs) forget(entry);
    }
  }

  // What a pull or push makes, by the first way whose result is sound and changes the volume by what the triangles say.
  function pulledRight(key, base, face, n, dist, tool) {
    const joined = (one, solid = base) => (dist > 0 ? solid.fuse(one) : solid.cut(one));
    if (base.faces.every((one) => String(one.geomType) === 'PLANE')) return pulledInto(key, dist, joined(tool));
    const scale = scaleFor(base);
    const was = scale(base);
    const guess = pullEstimate(key, base, face, n, dist);
    const slack = guess && Math.max(0.04 * guess.most, 0.02 * guess.area, 1e-4 * was);
    const lap = dist > 0 ? -FACE_LAP : FACE_LAP;
    // The face a thousandth wider about its middle, and begun a hair off it: the piece's sides then
    // run nowhere along the solid's own, which is what the kernel cannot tell apart.
    const middle = tuple(base.faces[face].center);
    // On a copy: a try that fails can spoil the solid for the next one.
    const copy = () => r.deserializeShape(base.serialize());
    const wider = (by) => joined(prismOn(base.faces[face].clone().scale(1 + by, middle).translate(mul(n, lap)), mul(n, dist - lap), true), copy());
    const ways = [() => joined(tool), () => wider(1e-3), () => wider(3e-3), () => wider(2e-4)];
    // Pushed in beside a curved side that leans, the face's own prism can keep the kernel busy for
    // minutes, which nothing can stop here: it comes last.
    const rim = base.faces[face].edges;
    const straight = sidesParallelTo(base, n);
    const leans = base.faces.some((one, f) => f !== face && !straight.has(f) && String(one.geomType) !== 'PLANE' && one.edges.some((edge) => rim.some((own) => own.isSame(edge))));
    if (dist < 0 && leans) ways.push(ways.shift());
    // Pulled out beside one, the piece is sewn on where it can be: the kernel took six seconds to work out
    // how it meets the creased side of a smooth loft, though they share no more than an outline.
    if (dist > 0 && leans) ways.unshift(() => sewnOn(key, base, face, n, tool, 0));
    const until = performance.now() + 3000;
    for (const [k, way] of ways.entries()) {
      if (k > 1 && performance.now() > until) break;
      try {
        const out = way();
        if (guess && Math.abs(scale(out) - was - guess.change) > slack) continue;
        if (!passed.has(out) && !isValid(out)) continue;
        const made = pulledInto(key, dist, out);
        // Now and then the solid is right and its triangles are not: they are what is seen and printed.
        // A face too thin to draw (the ledge the wider piece can leave) would fail the operation (allDrawn).
        const bare = made.result.faceGroups.some((count, i) => i % 2 && !count);
        if (!bare && (!guess || Math.abs(shown.get(made.result.key).volume - was - guess.change) <= slack + 0.01 * was)) return made;
        drop([made.result.key]);
      } catch { /* the next way */ }
    }
    throw new Error(guess && dist < 0 && was + guess.change <= slack ? 'EMPTY' : 'FAILED'); // EMPTY: all of it pushed away
  }

  // What a pull out of a solid, or a push into it, made of it. It has failed where a pull left much
  // less than there was, or a push took nothing away.
  function pulledInto(key, dist, shape) {
    const before = shown.get(key)?.volume;
    const out = emit(shape);
    const now = shown.get(out.result.key).volume;
    // The volumes known are those of the triangles shown. Where they say a push took nothing, the
    // solids' own are asked, as a cut is (solidsBool).
    const idle = () => {
      const was = r.measureVolume(get(key));
      return !(was - r.measureVolume(get(out.result.key)) > was * 1e-11); // a tiny letter in a big block is something
    };
    if (before > 0 && (dist > 0 ? now < before * 0.95 : now > before * (1 - 1e-6) && idle())) {
      drop([out.result.key]);
      throw new Error('FAILED');
    }
    return out;
  }

  // Several shapes at once: their display meshes, in order.
  // A shape that is another (key) in a new place, kept as place and load make it. It shows the
  // same faces and edges, so it holds on to what is kept for them, and to its volume, which a pull
  // with straight sides is checked against (see pulledStraight). Slid along (slid: by how much),
  // its box slides with it; turned (slid null), the box is measured again. Gives { key, bbox }.
  function standsMoved(shape, key, slid) {
    const next = kernel.nextKey++;
    shapes.set(next, shape);
    const held = shown.get(key);
    const used = new Set(held ? held.entries : []);
    let bounds;
    try {
      if (!held) bounds = boundsOf(shape);
      else if (slid) bounds = held.bounds.map((corner) => rounded(add(corner, slid)));
      else bounds = exactBox(shape, partsOf(shape, used)).map(rounded);
    } catch (error) {
      for (const entry of used) if (!entry.refs) forget(entry);
      drop([next]);
      throw error;
    }
    if (held) {
      for (const entry of used) entry.refs++;
      shown.set(next, { entries: [...used], bounds, hint: held.hint, volume: held.volume });
    }
    return { key: next, bbox: [...bounds[0], ...bounds[1]] };
  }

  // The move that takes a shape placed by one matrix (rows of 3 by 4, as placeOf gives) to where
  // another places it, as rows: b after a undone. Null unless it is a turn and a slide alone (a
  // mirror or a change of size is no place a copy could stand in).
  function moveBetween(a, b) {
    const rigid = (m) => {
      const cols = [0, 1, 2].map((j) => [m[j], m[4 + j], m[8 + j]]);
      return cols.every((c, j) => Math.abs(len(c) - 1) < 1e-9 && Math.abs(dot(c, cols[(j + 1) % 3])) < 1e-9) && dot(cross(cols[0], cols[1]), cols[2]) > 0;
    };
    if (!rigid(a) || !rigid(b)) return null;
    // A turn's inverse is it turned over: b's turn after a's undone, then what is left to slide.
    const out = [];
    for (let i = 0; i < 3; i++) {
      const row = [0, 1, 2].map((j) => b[4 * i] * a[4 * j] + b[4 * i + 1] * a[4 * j + 1] + b[4 * i + 2] * a[4 * j + 2]);
      out.push(...row, b[4 * i + 3] - (row[0] * a[3] + row[1] * a[7] + row[2] * a[11]));
    }
    return out;
  }

  // A short name for a long text: two hashes and its length. Texts of a megabyte are compared by
  // it, not kept.
  function digest(text) {
    let [h1, h2] = [0x811c9dc5, 0x1b873593];
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193);
      h2 = Math.imul(h2 + c, 0x85ebca6b) ^ (h2 >>> 13);
    }
    return `${text.length}:${h1 >>> 0}:${h2 >>> 0}`;
  }

  return {
    pulled, FACE_LAP, onFace, loopOf, circleThrough, resizeLine, taperLine, resizeCircle, wrappedInto, twistedBeside, sidesParallelTo,
    pulledStraight, rejoined, sewnOn, exactNormal, pulledRight, pulledInto, standsMoved, moveBetween, digest
  };
}
