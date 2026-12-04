/* PanPhy3D geometry operations, written against the replicad API so the same code runs in the
   worker (CDN build) and in the Node tests. Lengths are millimeters and angles are degrees.

   Every shape is immutable and lives under a numeric key: an operation makes a new shape and
   returns its key with a display mesh, and the caller frees the keys it no longer shows. That is
   what makes undo, redo and live previews cheap. */

import { vec, crossesItself } from './geom.js';

const DISPLAY = { tolerance: 0.05, angularTolerance: 0.25 };
const EXPORT = { tolerance: 0.02, angularTolerance: 0.1 };
const EXACT_FACES = ['PLANE', 'CYLINDRE', 'CONE', 'SPHERE', 'TORUS'];
const TIGHT = 1e-6;

const { sub, add, mul, dot, cross, len, unit } = vec;
const tuple = (v) => [v.x, v.y, v.z];

export const PRIM_DEFAULTS = {
  box: { w: 20, d: 20, h: 20 },
  cylinder: { dia: 20, h: 20 },
  sphere: { dia: 20 },
  cone: { dia: 20, top: 0, h: 20 },
  torus: { dia: 30, tube: 8 },
  prism: { sides: 6, dia: 20, h: 10 }
};

// font: the TTF used for text, as a URL or an ArrayBuffer. It is loaded the first time text is made.
export function createKernel(r, { font } = {}) {
  const shapes = new Map();
  let nextKey = 1;

  function get(key) {
    const shape = shapes.get(key);
    if (!shape) throw new Error('UNKNOWN_SHAPE');
    return shape;
  }

  // A boolean result can come back as a compound: use the single solid when there is one.
  function tidy(shape) {
    const solids = shape.solids;
    if (solids.length === 0) throw new Error('EMPTY');
    return solids.length === 1 ? solids[0] : shape;
  }

  // ---------- Making shapes ----------

  // A primitive in its home pose: centered on the origin in x and y, standing on z = 0.
  function primitive(kind, p) {
    switch (kind) {
      case 'box': return r.makeBaseBox(p.w, p.d, p.h);
      case 'cylinder': return r.makeCylinder(p.dia / 2, p.h);
      case 'sphere': return r.makeSphere(p.dia / 2).translateZ(p.dia / 2);
      case 'cone': {
        const pen = r.draw([0, 0]).lineTo([p.dia / 2, 0]);
        if (p.top > 0) pen.lineTo([p.top / 2, p.h]);
        return pen.lineTo([0, p.h]).close().sketchOnPlane('XZ').revolve([0, 0, 1]);
      }
      case 'torus':
        return r.drawSingleCircle(p.tube / 2).translate(p.dia / 2, 0).sketchOnPlane('XZ').revolve([0, 0, 1]).translateZ(p.tube / 2);
      case 'prism': return r.drawPolysides(p.dia / 2, Math.round(p.sides)).sketchOnPlane('XY').extrude(p.h);
      case 'revolve': return revolved(p);
      case 'spin': return spun(p);
      case 'text': return lettering(p);
      default: throw new Error('UNKNOWN_PRIMITIVE');
    }
  }

  // Text standing on z = 0, reading along +x, centered on the origin in x and y: size is the
  // height of a capital letter in millimeters, h the height of the letters.
  // font: the name of a font added with the font operation; the built-in one by default.
  function lettering({ text, size, h, font: family }) {
    const fontFamily = family ? `user:${family}` : 'default';
    const f = r.getFont(fontFamily);
    if (!f) throw new Error('NO_FONT');
    const cap = (f.tables.os2 && f.tables.os2.sCapHeight) / f.unitsPerEm || 0.7;
    const solid = r.textBlueprints(text, { fontSize: size / cap, fontFamily }).sketchOnPlane('XY').extrude(h);
    // A letter drawn as outlines that overlap or cross themselves (common in variable fonts, where
    // screens fill them anyway) cannot be a solid. The built-in font has its overlaps removed.
    if (!isValid(solid)) throw new Error('BAD_TEXT');
    const [[x0, y0], [x1, y1]] = boundsOf(solid);
    return solid.translate([-(x0 + x1) / 2, -(y0 + y1) / 2, 0]);
  }
  let fontLoad = null;
  function loadFont() {
    if (!font) throw new Error('NO_FONT');
    fontLoad ||= r.loadFont(font).catch((error) => {
      fontLoad = null;
      throw error;
    });
    return fontLoad;
  }

  // An outline beside the z axis, revolved about it by angle degrees, starting on the +x side and
  // turning counterclockwise seen from above. pts are [distance from the axis, height]. An open
  // outline is joined to the axis at both ends; a closed one makes a ring. smooth: the points are
  // a freehand curve, not corners. runs: in an outline of both, [first, last] index of each
  // stretch of points that is a curve; the other points are corners joined by straight lines.
  function revolved({ pts, closed, smooth, runs, angle }) {
    const place = ([radius, z]) => [radius, 0, z];
    const edges = [];
    const line = (a, b) => {
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > TIGHT) edges.push(r.makeLine(place(a), place(b)));
    };
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (smooth) edges.push(smoothCurve(pts.map(place), closed));
    else {
      const curves = new Map((runs || []).map(([from, to]) => [from, to]));
      for (let i = 0; i + 1 < pts.length;) {
        const to = curves.get(i);
        if (to > i) {
          edges.push(smoothCurve(pts.slice(i, to + 1).map(place), false));
          i = to;
        } else line(pts[i], pts[++i]);
      }
    }
    if (closed || Math.abs(first[1] - last[1]) < TIGHT) {
      if (!(closed && smooth)) line(last, first);
    } else {
      line(last, [0, last[1]]);
      line([0, last[1]], [0, first[1]]);
      line([0, first[1]], first);
    }
    const solid = r.revolution(r.makeFace(r.assembleWire(edges)), [0, 0, 0], [0, 0, 1], Math.max(0.1, Math.min(360, angle)));
    // A curve fitted through points on the bed can dip a hair below it.
    const dip = boundsOf(solid)[0][2];
    return dip < 0 ? solid.translateZ(-dip) : solid;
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

  // A rigid move (turns and moves only) as a new location on the same geometry, rather than a
  // copy of it.
  function relocated(shape, steps) {
    const oc = r.getOC();
    const total = new oc.gp_Trsf();
    for (const step of steps) {
      const one = new r.Transformation();
      if (step.t) one.translate(step.t);
      else one.rotate(step.r.angle, step.r.center, step.r.axis);
      total.PreMultiply(one.wrapped);
      one.delete();
    }
    const where = new oc.TopLoc_Location(total);
    try {
      return r.cast(shape.wrapped.Moved(where, false));
    } finally {
      where.delete();
      total.delete();
    }
  }

  // ---------- Flat drawings ----------

  const planeOf = (plane) => new r.Plane(plane.o, plane.x, plane.n);
  const placeOn = (plane) => {
    const y = cross(plane.n, plane.x);
    return ([u, v]) => add(plane.o, add(mul(plane.x, u), mul(y, v)));
  };
  const reversed = (wire) => r.cast(wire.wrapped.Reversed());
  const areaIn = (wire) => r.measureArea(r.makeFace(wire.clone()));

  // The pen's arcs bulge to the left of the way they are drawn for a positive sagitta; a side's
  // bulge is measured to its right, which is outward on an outline drawn counterclockwise.
  function side(pen, to, bulge) {
    if (bulge) pen.sagittaArcTo(to, -bulge);
    else pen.lineTo(to);
  }

  // One closed loop of an imported shape: its start, then each side as its end [x, y], or as a
  // curve [x1, y1, x2, y2, x, y] with two control points before its end.
  function loopDrawing([start, ...sides]) {
    const pen = r.draw(start);
    for (const s of sides) {
      if (s.length === 2) pen.lineTo(s);
      else pen.cubicBezierCurveTo([s[4], s[5]], [s[0], s[1]], [s[2], s[3]]);
    }
    return pen.close();
  }

  // Text as a flat drawing: centered on (cx, cy) and turned by angle about its middle.
  function textDrawing({ text, size, font: family, cx, cy, angle }) {
    const fontFamily = family ? `user:${family}` : 'default';
    const f = r.getFont(fontFamily);
    if (!f) throw new Error('NO_FONT');
    const cap = (f.tables.os2 && f.tables.os2.sCapHeight) / f.unitsPerEm || 0.7;
    const flat = r.textBlueprints(text, { fontSize: size / cap, fontFamily });
    const [[x0, y0], [x1, y1]] = flat.boundingBox.bounds;
    const centered = flat.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    return (angle ? centered.rotate(angle, [0, 0]) : centered).translate(cx, cy);
  }

  function drawing(profile) {
    if (profile.kind === 'rect') return r.drawRectangle(profile.w, profile.h).translate(profile.cx, profile.cy);
    if (profile.kind === 'circle') {
      const round = !profile.ry || Math.abs(profile.ry - profile.r) < TIGHT;
      return (round ? r.drawSingleCircle(profile.r) : r.drawEllipse(profile.r, profile.ry)).translate(profile.cx, profile.cy);
    }
    const { pts, bulges = [] } = profile;
    const pen = r.draw(pts[0]);
    pts.forEach((_, i) => {
      if (i + 1 < pts.length) side(pen, pts[i + 1], bulges[i]);
      else if (bulges[i]) side(pen, pts[0], bulges[i]);
    });
    return pen.close();
  }

  // A smooth curve through evenly spaced points, as one edge. A closed one is a periodic spline:
  // with no corner where it closes, the solids made from it can still be rounded. Passing through
  // the points, rather than fitting a curve to within a hair of them, keeps the curve as calm as
  // the points: a close fit follows every wobble of a hand-drawn stroke, and a solid spun from it
  // can take many seconds and hundreds of thousands of triangles to display.
  function smoothCurve(points, closed = true) {
    const oc = r.getOC();
    const list = new oc.NCollection_Array1_gp_Pnt(1, points.length);
    points.forEach((point, i) => {
      const pnt = new oc.gp_Pnt(point[0], point[1], point[2]);
      list.SetValue(i + 1, pnt);
      pnt.delete();
    });
    const held = new oc.NCollection_HArray1_gp_Pnt(list);
    const fit = new oc.GeomAPI_Interpolate(held, closed, 1e-6);
    try {
      fit.Perform();
      if (!fit.IsDone()) throw new Error('FAILED');
      return new r.Edge(new oc.BRepBuilderAPI_MakeEdge(fit.Curve()).Edge());
    } finally {
      for (const temp of [fit, held, list]) temp.delete();
    }
  }

  // A line's middle, where it bends: bend millimeters to the right of the way from a to b.
  function bendPoint([a, b], bend) {
    const d = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(d[0], d[1]);
    return [(a[0] + b[0]) / 2 + (d[1] / length) * bend, (a[1] + b[1]) / 2 - (d[0] / length) * bend];
  }

  // A drawn line as an edge in space: straight, bent into an arc, or a smooth curve through its
  // points. flip: from its last point to its first.
  function lineEdge({ pts, bend, smooth }, plane, flip = false) {
    const place = placeOn(plane);
    const along = flip ? pts.slice().reverse() : pts;
    if (smooth) return smoothCurve(along.map(place), false);
    const [a, b] = along;
    return bend ? r.makeThreePointArc(place(a), place(bendPoint(pts, bend)), place(b)) : r.makeLine(place(a), place(b));
  }

  // A line given a width: the closed outline of a wall that wide along it, with square ends.
  function ribbon(profile, plane, width) {
    const half = width / 2;
    const { pts, bend, smooth } = profile;
    const place = placeOn(plane);
    if (smooth) {
      const spine = lineEdge(profile, plane);
      const count = Math.min(240, pts.length * 4);
      const sides = [[], []];
      for (let k = 0; k <= count; k++) {
        const at = tuple(spine.pointAt(k / count));
        const across = unit(cross(plane.n, tuple(spine.tangentAt(k / count))));
        sides[0].push(add(at, mul(across, half)));
        sides[1].push(sub(at, mul(across, half)));
      }
      const flat = (p) => [dot(sub(p, plane.o), plane.x), dot(sub(p, plane.o), cross(plane.n, plane.x))];
      // Where the line turns tighter than half the width, the wall would fold over itself.
      if (crossesItself([...sides[0], ...sides[1].slice().reverse()].map(flat))) throw new Error('NO_WALL');
      const back = sides[1].slice().reverse();
      return r.assembleWire([smoothCurve(sides[0], false), r.makeLine(sides[0][count], back[0]), smoothCurve(back, false), r.makeLine(back[count], sides[0][0])]);
    }
    const [a, b] = pts;
    const d = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(d[0], d[1]);
    const right = [d[1] / length, -d[0] / length];
    if (!bend) {
      const corner = (p, k) => [p[0] + right[0] * half * k, p[1] + right[1] * half * k];
      return r.draw(corner(a, 1)).lineTo(corner(b, 1)).lineTo(corner(b, -1)).lineTo(corner(a, -1)).close().sketchOnPlane(planeOf(plane)).wire;
    }
    // The arc's center lies on the far side of the chord from its bend.
    const radius = (length * length) / (8 * Math.abs(bend)) + Math.abs(bend) / 2;
    const way = Math.sign(bend);
    const middle = bendPoint(pts, bend);
    const center = [middle[0] - right[0] * radius * way, middle[1] - right[1] * radius * way];
    if (radius - half < TIGHT) throw new Error('NO_WALL');
    const at = (p, k) => {
      const out = [(p[0] - center[0]) / radius, (p[1] - center[1]) / radius];
      return place([center[0] + out[0] * (radius + k * half), center[1] + out[1] * (radius + k * half)]);
    };
    return r.assembleWire([r.makeThreePointArc(at(a, 1), at(middle, 1), at(b, 1)), r.makeLine(at(b, 1), at(b, -1)),
      r.makeThreePointArc(at(b, -1), at(middle, -1), at(a, -1)), r.makeLine(at(a, -1), at(a, 1))]);
  }

  // A closed outline moved in or out by a distance, keeping its corners sharp where it can. grow:
  // whether the new outline should enclose more. Null where no such outline is left.
  function offsetWire(wire, by, grow) {
    const before = areaIn(wire);
    for (const join of ['intersection', 'arc']) {
      for (const d of [by, -by]) {
        try {
          const next = wire.clone().offset2D(d, join);
          const after = areaIn(next);
          if (after > TIGHT && (grow ? after > before : after < before)) return next;
        } catch { /* no outline that way */ }
      }
    }
    return null;
  }

  // A drawing as the outlines of its areas, in space: [{ outer, holes }], each a closed wire. A
  // wall { t, out } keeps a band of that thickness along the outline, inside it or (out) outside,
  // and gives a line its width.
  function areasOf(profile, plane, wall) {
    if (profile.kind === 'line') {
      if (!wall) throw new Error('NO_AREA');
      return [{ outer: ribbon(profile, plane, wall.t), holes: [] }];
    }
    let areas;
    if (profile.kind === 'free') areas = [{ outer: r.assembleWire([smoothCurve(profile.pts.map(placeOn(plane)))]), holes: [] }];
    else if (profile.kind === 'shape') {
      const wire = (loop) => loopDrawing(loop).sketchOnPlane(planeOf(plane)).wire;
      areas = profile.parts.map((part) => ({ outer: wire(part.outer), holes: part.holes.map(wire) }));
    } else if (profile.kind === 'text') {
      // Each letter comes with its holes already turned the other way round.
      areas = textDrawing(profile).sketchOnPlane(planeOf(plane)).sketches.map((one) => (one.sketches
        ? { outer: one.outerSketch.wire, holes: one.innerSketches.map((inner) => inner.wire) }
        : { outer: one.wire, holes: [] }));
    } else areas = [{ outer: drawing(profile).sketchOnPlane(planeOf(plane)).wire, holes: [] }];
    if (!wall) return areas;
    const [{ outer }] = areas;
    const other = offsetWire(outer, wall.t, wall.out);
    if (!other) throw new Error('NO_WALL');
    return [wall.out ? { outer: other, holes: [reversed(outer)] } : { outer, holes: [reversed(other)] }];
  }

  // A solid made from one area by make(face). The kernel sometimes finds fault with a face that has
  // holes cut from offset curves, though each outline is good: the solid is then made from the
  // outline alone, and one made from each hole is cut out of it.
  function solidFrom({ outer, holes }, make) {
    if (!holes.length) return make(r.makeFace(outer));
    let direct = null;
    try {
      direct = make(r.makeFace(outer.clone(), holes.map((hole) => hole.clone())));
    } catch { /* made from its outlines instead */ }
    if (direct && isValid(direct)) return direct;
    let solid = make(r.makeFace(outer));
    for (const hole of holes) solid = solid.cut(make(r.makeFace(hole)));
    return solid;
  }

  // One area raised to a distance along a direction. A taper leans its sides inward by that many
  // degrees as they rise: the top is the outline moved in, and each hole moved out.
  function raised(area, n, dist, taper) {
    const up = mul(n, dist);
    if (!taper) return solidFrom(area, (face) => r.basicFaceExtrusion(face, new r.Vector(up)));
    const lean = Math.abs(dist) * Math.tan((taper * Math.PI) / 180);
    const between = (wire, grow) => {
      const top = offsetWire(wire, Math.abs(lean), grow);
      if (!top) throw new Error('NO_TAPER');
      return r.loft([wire.clone(), top.translate(up)], { ruled: true });
    };
    let solid = between(area.outer, lean < 0);
    for (const hole of area.holes) solid = solid.cut(between(hole, lean > 0));
    return solid;
  }

  const together = (solids) => (solids.length === 1 ? solids[0] : r.makeCompound(solids));

  // A flat drawing pulled into a solid. A freehand outline becomes one smooth curve, so the solid
  // gets one side face and not a facet for every point.
  function pulled(profile, plane, dist, wall, taper) {
    const solid = together(areasOf(profile, plane, wall).map((area) => raised(area, plane.n, dist, taper)));
    return taper || wall || profile.kind === 'text' || profile.kind === 'shape' ? firm(solid) : solid;
  }

  // A drawing turned about a line in its own plane, from a to b in space, by angle degrees.
  function spun({ profile, plane, wall, a, b, angle }) {
    const axis = unit(sub(b, a));
    const turn = Math.max(0.1, Math.min(360, angle));
    return firm(together(areasOf(profile, plane, wall).map((area) => solidFrom(area, (face) => r.revolution(face, a, axis, turn)))));
  }

  // A drawing carried along a drawn line. It keeps its place and its lean to the line, which is
  // followed from the end nearer the drawing.
  function swept({ profile, plane, wall, path, pathPlane, near }) {
    const place = placeOn(pathPlane);
    const ends = [path.pts[0], path.pts[path.pts.length - 1]].map((p) => len(sub(place(p), near)));
    const flip = ends[1] < ends[0];
    // A line that sets off along the drawing's own plane would carry it edge on, into a sliver.
    if (Math.abs(dot(plane.n, unit(tuple(lineEdge(path, pathPlane, flip).tangentAt(0))))) < 0.2) throw new Error('ALONG');
    const spine = () => r.assembleWire([lineEdge(path, pathPlane, flip)]);
    const along = (wire) => r.genericSweep(wire, spine(), { frenet: false });
    return firm(together(areasOf(profile, plane, wall).map(({ outer, holes }) => {
      let solid = along(outer);
      for (const hole of holes) solid = solid.cut(along(hole));
      return solid;
    })));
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

  // The kernel's volume is exact for flat and round faces but can be several percent out on
  // freehand ones, where the volume enclosed by the display mesh is closer.
  function volumeOf(shape, faces, tri) {
    if (faces.every((face) => EXACT_FACES.includes(String(face.geomType)))) return r.measureVolume(shape);
    const v = tri.vertices;
    let six = 0;
    for (let i = 0; i < tri.triangles.length; i += 3) {
      const a = tri.triangles[i] * 3;
      const b = tri.triangles[i + 1] * 3;
      const c = tri.triangles[i + 2] * 3;
      six += v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]);
    }
    return Math.abs(six) / 6;
  }

  function isValid(shape) {
    const check = new (r.getOC().BRepCheck_Analyzer)(shape.wrapped, true, false);
    try {
      return check.IsValid();
    } finally {
      check.delete();
    }
  }

  // Rounding a freehand edge can come back broken instead of failing: that counts as a failure.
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

  // A solid as walls of the given thickness inside its outer surface, open at one face, or null
  // where they cannot be made. The kernel first joins each inner face to its neighbors alone. That
  // fails where more than three faces meet at a corner, as on a solid with every edge chamfered,
  // so it then tries joining every inner face to every other.
  function shelled(base, face, wall) {
    return shellJoined(base, face, wall, false) || shellJoined(base, face, wall, true) || flatShell(base, face, wall);
  }

  // The kernel's walls also fail where an inner face would vanish, as a chamfer narrower than the
  // wall does. A solid with flat faces alone that bulges nowhere inward needs none of that: its
  // hollow is what lies a wall or more inside the plane of every face that stays, so it is cut
  // from a block, a plane at a time, and taken out of the solid. Null for any other solid, and
  // where no hollow is left or it would not reach the open face.
  function flatShell(base, face, wall) {
    try {
      const faces = base.faces;
      if (faces.some((one) => String(one.geomType) !== 'PLANE')) return null;
      const corners = base.edges.flatMap((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
      const [low, high] = base.boundingBox.bounds;
      const size = len(sub(high, low));
      const planes = [];
      for (const one of faces) {
        const at = tuple(one.center);
        const normal = unit(tuple(one.normalAt()));
        const heights = corners.map((corner) => dot(normal, sub(corner, at)));
        // Every corner lies behind each face of such a solid: that also tells which way is out.
        const out = Math.max(...heights) < size * 1e-7 ? 1 : Math.min(...heights) > -size * 1e-7 ? -1 : 0;
        if (!out) return null;
        planes.push({ at, n: mul(normal, out) });
      }
      const middle = mul(add(low, high), 0.5);
      const reach = [size, size, size];
      let hollow = r.makeBox(sub(middle, reach), add(middle, reach));
      planes.forEach(({ at, n }, index) => {
        if (index === face) return;
        const across = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
        const beyond = r.drawRectangle(size * 8, size * 8).sketchOnPlane(new r.Plane(sub(at, mul(n, wall)), across, n)).extrude(size * 8);
        hollow = hollow.cut(beyond);
      });
      if (!(r.measureDistanceBetween(hollow, faces[face]) < 1e-6)) return null;
      const walls = base.cut(hollow);
      const left = r.measureVolume(walls);
      return left > 0 && left < r.measureVolume(base) - 1e-6 ? walls : null;
    } catch {
      return null;
    }
  }

  function shellJoined(base, face, wall, all) {
    const oc = r.getOC();
    const kept = () => base.faces.filter((_, index) => index !== face);
    const open = new oc.NCollection_List_TopoDS_Shape();
    const maker = new oc.BRepOffsetAPI_MakeThickSolid();
    try {
      open.Append(base.faces[face].wrapped);
      maker.MakeThickSolidByJoin(base.wrapped, open, -wall, 1e-3, oc.BRepOffset_Mode.BRepOffset_Skin, all, false, oc.GeomAbs_JoinType.GeomAbs_Arc, false);
      if (!maker.IsDone()) return null;
      // Walls too thick to leave a hollow between them do not always fail. The hollow can come
      // back without one of its sides, flattened to nothing, or turned inside out, nearer the
      // outside than the wall. So every face that stays must have made an inner face of its own,
      // none of them flat to nothing, and none nearer a face that stays than the wall.
      const inner = [];
      for (const one of kept()) {
        const made = maker.Generated(one.wrapped);
        const none = made.IsEmpty();
        for (; !made.IsEmpty(); made.RemoveFirst()) inner.push(r.cast(made.First()));
        made.delete();
        if (none) return null;
      }
      if (!inner.length || inner.some((one) => !(r.measureArea(one) > 1e-9))) return null;
      // makeCompound deletes the faces it is given: these are not the solid's own.
      const near = r.measureDistanceBetween(r.makeCompound(inner), r.makeCompound(kept()));
      return near > wall * (1 - 1e-3) - 1e-3 ? r.cast(maker.Shape()) : null;
    } catch {
      return null;
    } finally {
      open.delete();
      maker.delete();
    }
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

  // A straight edge gets its length by moving the flat face that ends it squarely.
  function resizeLine(base, target, value) {
    const a = tuple(target.startPoint);
    const b = tuple(target.endPoint);
    const length = len(sub(b, a));
    const d = mul(sub(b, a), 1 / length);
    let best = null;
    for (const face of base.faces) {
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
      if (!best || score > best.score) best = { face, n, score, dist: ((value - length) * (atEnd ? 1 : -1)) / along };
    }
    if (!best) throw new Error('NO_RESIZE');
    const tool = r.basicFaceExtrusion(best.face, new r.Vector(mul(best.n, best.dist)));
    return best.dist > 0 ? base.fuse(tool) : base.cut(tool);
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

  // A shape's box as [[min x, y, z], [max x, y, z]], to the nearest millionth of a millimeter. The
  // kernel draws the box of a freehand or ring shape 1e-7 too wide, which would put a solid that
  // stands on the bed a hair below it.
  function boundsOf(shape) {
    return shape.boundingBox.bounds.map((corner) => corner.map((value) => Math.round(value * 1e6) / 1e6 + 0));
  }

  // ---------- Display mesh ----------

  function meshOf(key) {
    const shape = get(key);
    const tri = shape.mesh(DISPLAY);
    const wire = shape.meshEdges(DISPLAY);
    const faces = shape.faces;
    const edges = shape.edges;

    // Groups come in face order; a face that could not be meshed has no group.
    const faceGroups = new Uint32Array(faces.length * 2);
    const facePlanar = new Uint8Array(faces.length);
    let g = 0;
    faces.forEach((face, i) => {
      facePlanar[i] = String(face.geomType) === 'PLANE' ? 1 : 0;
      const group = tri.faceGroups[g];
      if (group && group.faceId === face.hashCode) {
        faceGroups[i * 2] = group.start;
        faceGroups[i * 2 + 1] = group.count;
        g++;
      }
    });

    const edgeGroups = new Uint32Array(edges.length * 2);
    const byHash = new Map();
    g = 0;
    edges.forEach((edge, i) => {
      const hash = edge.hashCode;
      if (!byHash.has(hash)) byHash.set(hash, []);
      byHash.get(hash).push(i);
      const group = wire.edgeGroups[g];
      if (group && group.edgeId === hash) {
        edgeGroups[i * 2] = group.start;
        edgeGroups[i * 2 + 1] = group.count;
        g++;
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

    const bounds = boundsOf(shape);
    const mesh = {
      key,
      positions: new Float32Array(tri.vertices),
      normals: new Float32Array(tri.normals),
      indices: new Uint32Array(tri.triangles),
      faceGroups,
      facePlanar,
      edgeLines: new Float32Array(wire.lines),
      edgeGroups,
      edgeFaces,
      bbox: [...bounds[0], ...bounds[1]],
      volume: volumeOf(shape, faces, tri)
    };
    return {
      result: mesh,
      transfer: [mesh.positions.buffer, mesh.normals.buffer, mesh.indices.buffer, mesh.faceGroups.buffer, mesh.facePlanar.buffer,
        mesh.edgeLines.buffer, mesh.edgeGroups.buffer, mesh.edgeFaces.buffer]
    };
  }

  function emit(shape) {
    const key = nextKey++;
    shapes.set(key, tidy(shape));
    return meshOf(key);
  }

  // ---------- Operations ----------

  const ops = {
    ping: () => ({ result: true }),

    // A primitive in its home pose, then placed by the steps.
    prim({ kind, p, steps }) {
      const home = primitive(kind, p);
      return emit(steps && steps.length ? transformed(home, steps) : home);
    },

    // Pull a flat drawing into a solid. With a host body, pulling out adds to it and pushing in cuts it.
    extrude({ profile, plane, dist, host, wall, taper }) {
      const tool = pulled(profile, plane, dist, wall, taper);
      if (host == null) return emit(tool);
      return emit(dist > 0 ? get(host).fuse(tool) : get(host).cut(tool));
    },

    // What a drawing with a wall, or of text, looks like: the outline of each of its areas and of
    // the holes in it, as points in the drawing's own plane.
    outline({ profile, wall }) {
      const flat = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };
      const parts = areasOf(profile, flat, wall).map(({ outer, holes }) => ({ outer: loopOf(outer, flat), holes: holes.map((hole) => loopOf(hole, flat)) }));
      return { result: { parts } };
    },

    sweep(args) {
      return emit(swept(args));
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
      const parts = [base.intersect(beyond()), base.cut(beyond())].map(tidy);
      const out = { result: [], transfer: [] };
      for (const part of parts) {
        const one = emit(part);
        out.result.push(one.result);
        out.transfer.push(...one.transfer);
      }
      return out;
    },

    // A hole for a screw, straight down from a point on a flat face: dia wide and depth deep, and
    // with head, countersunk at 90° from that width at the face.
    hole({ key, plane, at, dia, head, depth }) {
      const from = placeOn(plane)(at);
      const down = mul(plane.n, -1);
      let tool = r.makeCylinder(dia / 2, depth, from, down);
      if (head > dia) {
        const sink = (head - dia) / 2;
        const rim = (radius, deep) => add(add(from, mul(plane.x, radius)), mul(down, deep));
        const corners = [rim(0, 0), rim(head / 2, 0), rim(dia / 2, sink), rim(0, sink)];
        const wire = r.assembleWire(corners.map((corner, i) => r.makeLine(corner, corners[(i + 1) % 4])));
        tool = tool.fuse(r.revolution(r.makeFace(wire), from, down, 360));
      }
      return emit(sound(get(key).cut(tool)));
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
      const [low, high] = boundsOf(together(solids.map((solid) => solid.clone())));
      const shift = [-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2]];
      const out = { result: [], transfer: [] };
      for (const solid of solids) {
        const one = emit(solid.clone().translate(shift));
        out.result.push(one.result);
        out.transfer.push(...one.transfer);
      }
      return out;
    },

    // Push or pull a flat face along its outward normal n.
    pushPull({ key, face, n, dist }) {
      const base = get(key);
      const tool = r.basicFaceExtrusion(base.faces[face], new r.Vector([n[0] * dist, n[1] * dist, n[2] * dist]));
      return emit(dist > 0 ? base.fuse(tool) : base.cut(tool));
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
        return r.cast(new r.Transformation(trsf).transform(shape.wrapped));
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
        if (by > 0) for (const face of flatAt(near, 1, at)) out = out.fuse(r.basicFaceExtrusion(face, new r.Vector(along(by))));
        out = out.fuse(base.intersect(beyond(at, BIG)).translate(along(by)));
      } else {
        const [lo, hi] = base.boundingBox.bounds.map((p) => p[axis]);
        let faces = flatAt(base, 1, hi);
        if (!faces.length && !keepBottom) {
          faces = flatAt(base, -1, lo);
          grew = -1;
        }
        if (!faces.length) throw new Error('NO_STRETCH');
        out = base;
        for (const face of faces) {
          const tool = r.basicFaceExtrusion(face, new r.Vector(along(grew * by)));
          out = by > 0 ? out.fuse(tool) : out.cut(tool);
        }
      }
      if (!keepBottom) out = out.translate(along((-grew * by) / 2));
      return emit(sound(turn(out, back)));
    },

    // Round (or chamfer) the chosen edges.
    fillet({ key, edges, radius, chamfer }) {
      const base = get(key);
      const all = base.edges;
      const picked = edges.map((i) => all[i]);
      const size = (edge) => (picked.some((p) => p.isSame(edge)) ? radius : null);
      return emit(sound(chamfer ? base.chamfer(size) : base.fillet(size)));
    },

    // The exact length of a straight edge, or the radius of a round one.
    resizeEdge({ key, edge, value }) {
      const base = get(key);
      const target = base.edges[edge];
      const kind = String(target.geomType);
      if (kind === 'LINE') return emit(resizeLine(base, target, value));
      if (kind === 'CIRCLE' && len(sub(tuple(target.startPoint), tuple(target.endPoint))) < TIGHT) return emit(resizeCircle(base, target, value));
      throw new Error('NO_RESIZE');
    },

    // fuse: all together. cut: the first minus the rest. intersect: what they all share.
    bool({ op, keys }) {
      let out = get(keys[0]);
      for (const key of keys.slice(1)) {
        const other = get(key);
        out = op === 'fuse' ? out.fuse(other) : op === 'cut' ? out.cut(other) : out.intersect(other);
      }
      return emit(out);
    },

    // Hollows a solid to walls of the given thickness, inside its outer surface, leaving one face open.
    hollow({ key, face, wall }) {
      const base = get(key).clone();
      if (!base.faces[face]) throw new Error('NO_FACE');
      const out = shelled(base, face, wall);
      if (out) return emit(out);
      // Some solids cannot be hollowed however thin the walls (text, a ball): walls far thinner
      // tell those from walls that are too thick.
      throw new Error(shelled(base, face, Math.min(wall / 4, 0.05)) ? 'FAILED' : 'NO_HOLLOW');
    },

    // Adds a font (TTF, OTF or WOFF data) under a name, for text. The built-in font is loaded first,
    // so that it stays the default.
    async font({ name, data }) {
      await loadFont();
      const added = await r.loadFont(data, `user:${name}`, true);
      if (!added || !added.glyphs || !added.glyphs.length) throw new Error('BAD_FONT');
      return { result: name };
    },

    xform({ key, steps }) {
      return emit(transformed(get(key), steps));
    },

    // A rigid move that returns only the new key and box: the caller moves the display mesh it
    // already has, since meshing a curved solid again can take a second or more.
    place({ key, steps }) {
      if (!steps.every((step) => step.t || step.r)) throw new Error('NOT_RIGID');
      const next = nextKey++;
      const shape = steps.length ? relocated(get(key), steps) : get(key).clone();
      shapes.set(next, shape);
      const bounds = boundsOf(shape);
      return { result: { key: next, bbox: [...bounds[0], ...bounds[1]] } };
    },

    free({ keys }) {
      for (const key of keys) {
        const shape = shapes.get(key);
        if (!shape) continue;
        shapes.delete(key);
        try { shape.delete(); } catch { /* already released */ }
      }
      return { result: true };
    },

    // Saving and loading: one BREP string per shape.
    brep({ keys }) {
      return { result: keys.map((key) => get(key).serialize()) };
    },

    load({ breps }) {
      const out = { result: [], transfer: [] };
      for (const text of breps) {
        const one = emit(r.deserializeShape(text));
        out.result.push(one.result);
        out.transfer.push(...one.transfer);
      }
      return out;
    },

    // Fine triangles for printing: one { positions, indices } per shape.
    fine({ keys }) {
      const out = { result: [], transfer: [] };
      for (const key of keys) {
        const tri = get(key).mesh(EXPORT);
        const positions = new Float32Array(tri.vertices);
        const indices = new Uint32Array(tri.triangles);
        out.result.push({ positions, indices });
        out.transfer.push(positions.buffer, indices.buffer);
      }
      return out;
    },

    async step({ keys }) {
      // makeCompound deletes the shapes it is given, so it gets clones.
      const list = keys.map(get);
      const blob = (list.length === 1 ? list[0] : r.makeCompound(list.map((shape) => shape.clone()))).blobSTEP();
      const buffer = await blob.arrayBuffer();
      return { result: buffer, transfer: [buffer] };
    }
  };

  // Runs one operation. Kernel failures surface as WebAssembly exceptions, reported as FAILED.
  async function run(op, args) {
    if (!ops[op]) throw new Error('UNKNOWN_OP');
    try {
      const lettered = args && ((op === 'prim' && args.kind === 'text') || [args.profile, args.p && args.p.profile].some((f) => f && f.kind === 'text'));
      if (lettered) await loadFont();
      return await ops[op](args || {});
    } catch (error) {
      if (error instanceof Error) throw error;
      throw new Error('FAILED');
    }
  }

  return { run };
}
