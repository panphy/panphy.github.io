/* PanPhy3D kernel: flat drawings made into areas and wires, and the solids that go up from them:
   turned, twisted, tapered and lofted. Part of kernel-core.js. */

import { add, cross, dot, flatness, len, mul, polygonArea, sub, unit } from './geom.js?v=20261230a';
import { TAU, TIGHT, tuple } from './kernel-base.js?v=20261230a';
import { how } from './kernel-engine.js?v=20261230a';
import { distanceTo, movedOutline } from './wall.js?v=20261230a';

const TWIST_STEEP = 40; // how many times as far round as up a twisted solid's rim may go

export function outlineParts(kernel) {
  const {
    r, lent, prismOn, fresh, welded, unified, lineEdge, curvesOf, relocated, together, area2, isValid, firm, faceOutlines, loopWire, sewnShell,
    solidOfShells, boundsOf
  } = kernel;

  // A ruled loft makes each side a spline patch, even a flat one. Where every side is flat and has
  // straight edges, the solid is made again of flat faces; any other is given back as it is.
  function flatSided(solid) {
    const spline = (face) => String(face.geomType) !== 'PLANE';
    if (!solid.faces.some(spline)) return solid;
    const loops = [];
    for (const face of solid.faces) {
      const read = faceOutlines(face);
      if (!read || read.loops.length !== 1 || read.kept.length) return solid;
      const pts = read.loops[0];
      if (flatness(pts).off > 1e-7 * Math.max(1, len(sub(pts[0], pts[1])))) return solid;
      loops.push(pts);
    }
    try {
      const flat = solidOfShells([sewnShell(loops.map((pts) => r.makeFace(loopWire(pts))))]);
      solid.delete();
      return flat;
    } catch {
      return solid;
    }
  }
  // What the kernel is asked for letters whose capitals are size millimeters tall, in a font added
  // with the font operation (family), or in the built-in one.
  function lettersIn(family, size) {
    const fontFamily = family ? `user:${family}` : 'default';
    const f = r.getFont(fontFamily);
    if (!f) throw new Error('NO_FONT');
    const cap = (f.tables.os2 && f.tables.os2.sCapHeight) / f.unitsPerEm || 0.7;
    return { fontSize: size / cap, fontFamily };
  }
  // A letter the font does not have would be drawn as an empty box: such text is refused.
  function hasLetters(text, family) {
    const f = r.getFont(family ? `user:${family}` : 'default');
    if (f && [...text].some((ch) => ch.trim() && !f.charToGlyphIndex(ch))) throw new Error('NO_GLYPH');
  }

  const planeOf = (plane) => new r.Plane(plane.o, plane.x, plane.n);
  const placeOn = (plane) => {
    const y = cross(plane.n, plane.x);
    return ([u, v]) => add(plane.o, add(mul(plane.x, u), mul(y, v)));
  };
  const reversed = (wire) => fresh(wire.wrapped.Reversed());
  const areaIn = (wire) => r.measureArea(r.makeFace(wire.clone()));

  // The pen's arcs bulge to the left of the way they are drawn for a positive sagitta; a side's
  // bulge is measured to its right, which is outward on an outline drawn counterclockwise.
  function side(pen, to, bulge) {
    if (bulge) pen.sagittaArcTo(to, -bulge);
    else pen.lineTo(to);
  }

  // The same side as an edge in space: a line, or the arc through the point that far to the right
  // of its middle. place puts a point of the drawing in space.
  function sideEdge(a, b, bulge, place) {
    if (!bulge) return lineEdge(place(a), place(b));
    const chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mid = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / chord) * bulge, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / chord) * bulge];
    return r.makeThreePointArc(place(a), place(mid), place(b));
  }

  // One closed loop of an imported shape: its start, then each side as its end [x, y], or as a
  // curve [x1, y1, x2, y2, x, y] with two control points before its end.
  // Curves that follow one circle, as loopCurves writes an arc, are drawn as that arc: a face for each
  // would make a hole pulled down from the outline of a threaded post take a minute.
  function loopDrawing([start, ...sides]) {
    const runs = arcRuns(start, sides);
    if (runs.length === 1 && runs[0].arc && Math.hypot(sides[sides.length - 1][4] - start[0], sides[sides.length - 1][5] - start[1]) < 1e-6) {
      const { c, rho } = runs[0].arc;
      return r.drawSingleCircle(rho).translate(...c);
    }
    const pen = r.draw(start);
    for (const { arc, from, to } of runs) {
      if (arc) {
        // Half a circle at the most at a time.
        const n = Math.ceil(Math.abs(arc.turn) / 3);
        const at = (f) => [arc.c[0] + arc.rho * Math.cos(arc.angle + arc.turn * f), arc.c[1] + arc.rho * Math.sin(arc.angle + arc.turn * f)];
        for (let i = 0; i < n; i++) pen.threePointsArcTo(i + 1 < n ? at((i + 1) / n) : sides[to].slice(4), at((i + 0.5) / n));
        continue;
      }
      const s = sides[from];
      if (s.length === 2) pen.lineTo(s);
      else pen.cubicBezierCurveTo([s[4], s[5]], [s[0], s[1]], [s[2], s[3]]);
    }
    return pen.close();
  }

  // The sides of a loop as runs { from, to, arc }: curves in a row that follow one circle, more
  // than MOST_CURVES or a sixth of the way round, are a run with arc { c, rho, angle, turn }, and any other
  // side is a run of its own. The kernel cuts a thread along its own outline wrongly by a short arc.
  const MOST_CURVES = 8;
  function arcRuns(start, sides) {
    const ROUND = 1e-6; // how far a curve may be from the circle
    const circleOf = (a, s) => {
      if (s.length === 2) return null;
      const b = [s[4], s[5]];
      // The middle is where the lines square to the curve at its two ends cross.
      const [t, w] = [[s[0] - a[0], s[1] - a[1]], [b[0] - s[2], b[1] - s[3]]];
      const bend = t[0] * w[1] - t[1] * w[0];
      if (!(Math.abs(bend) > 1e-9 * Math.hypot(...t) * Math.hypot(...w))) return null;
      const f = ((b[0] - a[0]) * w[0] + (b[1] - a[1]) * w[1]) / bend;
      const c = [a[0] - t[1] * f, a[1] + t[0] * f];
      const rho = Math.hypot(a[0] - c[0], a[1] - c[1]);
      const point = (k) => [0, 1].map((i) => (1 - k) ** 3 * a[i] + 3 * k * (1 - k) ** 2 * s[i] + 3 * k * k * (1 - k) * s[2 + i] + k ** 3 * b[i]);
      if (rho > 1e4 || [0.25, 0.5, 0.75, 1].some((k) => { const q = point(k); return Math.abs(Math.hypot(q[0] - c[0], q[1] - c[1]) - rho) > ROUND; })) return null;
      const angle = Math.atan2(a[1] - c[1], a[0] - c[0]);
      const to = Math.atan2(b[1] - c[1], b[0] - c[0]);
      const way = Math.sign(bend);
      return { c, rho, angle, turn: way * (((way * (to - angle)) % TAU + TAU) % TAU) };
    };
    const runs = [];
    let a = start;
    sides.forEach((s, i) => {
      const arc = circleOf(a, s);
      const run = runs[runs.length - 1];
      if (arc && run?.arc && Math.hypot(arc.c[0] - run.arc.c[0], arc.c[1] - run.arc.c[1]) < 2 * ROUND && Math.abs(arc.rho - run.arc.rho) < 2 * ROUND && arc.turn * run.arc.turn > 0) {
        run.to = i;
        run.arc.turn += arc.turn;
      } else runs.push({ from: i, to: i, arc });
      a = s.slice(-2);
    });
    return runs.flatMap((run) => (run.arc && run.from < run.to && (run.to - run.from >= MOST_CURVES || Math.abs(run.arc.turn) > TAU / 6) ? [run]
      : sides.slice(run.from, run.to + 1).map((_, i) => ({ from: run.from + i, to: run.from + i, arc: null }))));
  }

  // Text as a flat drawing: centered on (cx, cy) and turned by angle about its middle; mirrored,
  // its letters flipped across their own upright first (replicad mirrors across a line through the
  // origin along the direction given).
  function textDrawing({ text, size, font, cx, cy, angle, mirrored }) {
    hasLetters(text, font);
    const flat = r.textBlueprints(text, lettersIn(font, size));
    const [[x0, y0], [x1, y1]] = flat.boundingBox.bounds;
    let centered = flat.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    if (mirrored) centered = centered.mirror([0, 1], [0, 0], 'plane');
    return (angle ? centered.rotate(angle, [0, 0]) : centered).translate(cx, cy);
  }

  function drawing(profile) {
    // A rectangle or an ellipse that has been turned has an angle.
    const set = (flat) => (profile.angle ? flat.rotate(profile.angle, [0, 0]) : flat).translate(profile.cx, profile.cy);
    if (profile.kind === 'rect') return set(r.drawRectangle(profile.w, profile.h));
    if (profile.kind === 'circle') {
      const round = !profile.ry || Math.abs(profile.ry - profile.r) < TIGHT;
      return set(round ? r.drawSingleCircle(profile.r) : r.drawSingleEllipse(profile.r, profile.ry));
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
    const temps = [fit, held, list];
    const kept = (value) => { temps.push(value); return value; };
    try {
      fit.Perform();
      if (!fit.IsDone()) throw new Error('FAILED');
      return new r.Edge(kept(new oc.BRepBuilderAPI_MakeEdge(kept(fit.Curve()))).Edge());
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // A wire with its creased B-spline edges as the straight pieces they are made of: the ends of a
  // smooth loft are each one curve of straight pieces, which offset2D cannot follow. Points along a
  // straight run are left out, so a side of a triangle stays one line.
  function straightened(wire) {
    const oc = r.getOC();
    let changed = false;
    const edges = wire.edges.flatMap((edge) => {
      if (String(edge.geomType) !== 'BSPLINE_CURVE') return [edge];
      const curve = new oc.BRepAdaptor_Curve(edge.wrapped);
      try {
        if (curve.Degree() !== 1) return [edge];
        const count = curve.NbIntervals(oc.GeomAbs_Shape.GeomAbs_C1);
        const at = new oc.NCollection_Array1_double(1, count + 1);
        curve.Intervals(at, oc.GeomAbs_Shape.GeomAbs_C1);
        const pts = [];
        for (let i = 1; i <= count + 1; i++) {
          const p = curve.Value(at.Value(i));
          pts.push([p.X(), p.Y(), p.Z()]);
          p.delete();
        }
        at.delete();
        const ring = curve.IsClosed();
        if (ring) pts.pop();
        const bent = (i) => {
          const [a, b, c] = [pts[(i + pts.length - 1) % pts.length], pts[i], pts[(i + 1) % pts.length]];
          const [u, w] = [sub(b, a), sub(c, b)];
          return len(cross(u, w)) > 1e-9 * len(u) * len(w) || dot(u, w) <= 0;
        };
        const corners = pts.filter((_, i) => (ring || (i > 0 && i < pts.length - 1) ? bent(i) : true));
        if (corners.length < (ring ? 3 : 2)) return [edge];
        changed = true;
        const ends = ring ? corners.length : corners.length - 1;
        return Array.from({ length: ends }, (_, i) => lineEdge(new r.Vector(corners[i]), new r.Vector(corners[(i + 1) % corners.length])));
      } finally {
        curve.delete();
      }
    });
    return changed ? r.assembleWire(edges) : wire;
  }

  // How far the point of a flat outline (normal n) deepest inside it lies from its edge: the
  // radius of the largest circle inside it, found on a grid and then by ever smaller steps.
  function inradius(wire, n) {
    const x = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const y = cross(n, x);
    const pts = wire.edges.flatMap((edge) => Array.from({ length: 33 }, (_, i) => tuple(edge.pointAt(i / 32))))
      .map((p) => [dot(p, x), dot(p, y)]);
    const segs = pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
    const depth = ([u, v]) => {
      let inside = false;
      let least = Infinity;
      for (const [[u1, v1], [u2, v2]] of segs) {
        if ((v1 > v) !== (v2 > v) && u < u1 + ((v - v1) * (u2 - u1)) / (v2 - v1)) inside = !inside;
        const [du, dv] = [u2 - u1, v2 - v1];
        const t = Math.max(0, Math.min(1, ((u - u1) * du + (v - v1) * dv) / (du * du + dv * dv || 1)));
        least = Math.min(least, Math.hypot(u - u1 - t * du, v - v1 - t * dv));
      }
      return inside ? least : 0;
    };
    const us = pts.map((p) => p[0]);
    const vs = pts.map((p) => p[1]);
    const [u0, v0] = [Math.min(...us), Math.min(...vs)];
    let step = Math.max(Math.max(...us) - u0, Math.max(...vs) - v0) / 40;
    let best = [u0, v0];
    let most = 0;
    for (let i = 0; i <= 40; i++) {
      for (let j = 0; j <= 40; j++) {
        const at = [u0 + i * step, v0 + j * step];
        const d = depth(at);
        if (d > most) [best, most] = [at, d];
      }
    }
    for (; step > most * 1e-4 && step > TIGHT; step /= 2) {
      for (let moved = true; moved;) {
        moved = false;
        for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const at = [best[0] + du * step, best[1] + dv * step];
          const d = depth(at);
          if (d > most) [best, most, moved] = [at, d, true];
        }
      }
    }
    return most;
  }

  // A closed outline moved in or out by a distance, keeping its corners sharp where it can. grow:
  // whether the new outline should enclose more. Null where no such outline is left.
  // joins: how its corners are made, in the order tried. Which way offset2D goes depends on the
  // way the wire runs, so the area tells.
  function offsetWire(wire, by, grow, joins = ['intersection', 'arc']) {
    const before = areaIn(wire);
    for (const join of joins) {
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

  // A closed outline (wire, in a plane) moved by a wall's thickness, out or in, as the loops that are
  // left, the outermost first: more than one where a neck or a gap closes up. The kernel's own outline
  // is used wherever it can bound a solid. Where a curve bends about as tightly as the wall is thick,
  // the kernel leaves slivers that cannot, or finds no outline at all: it is then worked out in wall.js
  // and drawn as lines, arcs and smooth curves. So is one the kernel fails to use (how.walls).
  function wallLoops(wire, plane, { t, out }) {
    const kinds = { LINE: 'line', CIRCLE: 'arc' };
    const edges = wire.edges.map((edge) => ({ edge, kind: kinds[String(edge.geomType)] || 'curve' }));
    const kernels = [offsetWire(wire, t, out)].filter(Boolean);
    if (edges.every(({ kind }) => kind === 'line')) return kernels;
    const y = cross(plane.n, plane.x);
    const flat = (v) => [dot(v, plane.x), dot(v, y)];
    const along = (edge, u) => flat(sub(tuple(edge.pointAt(u)), plane.o));
    const sides = edges.map(({ edge, kind }) => {
      const at = (u) => along(edge, u);
      const way = (u) => { const [a, b] = flat(tuple(edge.tangentAt(u))); const k = Math.hypot(a, b); return [a / k, b / k]; };
      return { kind, at, way, ends: [at(0), at(1)] };
    });
    // The edges in the order they join, each turned to run on from the last.
    const turned = ({ kind, at, way, ends }) => ({ kind, at: (u) => at(1 - u), way: (u) => way(1 - u).map((v) => -v), ends: [ends[1], ends[0]] });
    const off = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const round = [sides.shift()];
    while (sides.length) {
      const [, end] = round[round.length - 1].ends;
      const gaps = sides.map(({ ends }) => Math.min(off(ends[0], end), off(ends[1], end)));
      const [next] = sides.splice(gaps.indexOf(Math.min(...gaps)), 1);
      round.push(off(next.ends[0], end) <= off(next.ends[1], end) ? next : turned(next));
    }
    // Moved in further than there is room for, an outline can come back inside out: it then lies
    // nearer than the wall is thick. No wall that is thin for the length of the outline does that.
    const insideOut = (loop) => {
      if (out || t * 100 < edges.reduce((sum, { edge }) => sum + edge.length, 0)) return false;
      const line = round.flatMap(({ kind, at }) => (kind === 'line' ? [at(0)] : Array.from({ length: 256 }, (_, i) => at(i / 256))));
      return loop.edges.some((edge) => [0.1, 0.3, 0.5, 0.7, 0.9].some((u) => distanceTo(along(edge, u), line) < 0.95 * t));
    };
    const bounds = (loop) => {
      try {
        return isValid(prismOn(r.makeFace(loop.clone()), mul(plane.n, t))) && !insideOut(loop);
      } catch {
        return false;
      }
    };
    if (how.walls && kernels.some(bounds)) {
      kernel.ownWall = true;
      return kernels;
    }
    const place = placeOn(plane);
    const edgeOf = ({ kind, pts }) => {
      const at = pts.map(place);
      if (kind === 'line') return lineEdge(...at);
      return kind === 'arc' ? r.makeThreePointArc(...at) : smoothCurve(at, kind === 'ring');
    };
    // The loops run the way the wire does, as far as the kernel is concerned: its face shows which.
    const face = r.makeFace(wire.clone());
    const facing = dot(tuple(face.normalAt()), plane.n) > 0;
    face.delete();
    const corners = round.flatMap(({ at }) => Array.from({ length: 16 }, (_, i) => at(i / 16)));
    const same = facing === (polygonArea(corners) > 0);
    try {
      const loops = movedOutline(round, t, out).map((loop) => r.assembleWire(loop.sides.map(edgeOf)));
      return same ? loops : loops.map(reversed);
    } catch {
      return kernels;
    }
  }

  // Something made by make of a drawing that may have a wall: where the kernel can make nothing of its
  // own outline of the wall, though that is a good one, it is made again from one drawn anew.
  function walled(make) {
    kernel.ownWall = false;
    try {
      return make();
    } catch (error) {
      // A code of the app's own (NO_TAPER, say) is an answer; any other error is the kernel's.
      if (!kernel.ownWall || (/^[A-Z_]+$/.test(error?.message) && error.message !== 'FAILED')) throw error;
      how.walls = false;
      try {
        return make();
      } finally {
        how.walls = true;
      }
    }
  }

  // A closed wire as a loop of a drawing in the plane's own coordinates: [start, ...sides], a side
  // [u, v] a line and [u1, v1, u2, v2, u, v] a cubic curve. Curved edges are cut into short pieces,
  // each a cubic with its handles along the edge's tangents, as long as a circular arc needs.
  function loopCurves(wire, plane) {
    const y = cross(plane.n, plane.x);
    const flat = (p) => {
      const d = sub(p, plane.o);
      return [dot(d, plane.x), dot(d, y)];
    };
    const runs = wire.edges.map((edge) => {
      const start = tuple(edge.pointAt(0));
      if (String(edge.geomType) === 'LINE') return { start, sides: [{ to: tuple(edge.pointAt(1)) }] };
      // An arc in steps short enough to be known as one again (arcRuns).
      const bow = () => { // its radius, from how far its middle stands off the line between its ends
        const [a, m, b] = [0, 0.5, 1].map((f) => tuple(edge.pointAt(f)));
        const h = len(sub(m, mul(add(a, b), 0.5)));
        return (len(sub(b, a)) ** 2 / 4 + h * h) / (2 * h);
      };
      const arc = String(edge.geomType) === 'CIRCLE' ? Math.ceil(edge.length / bow() / 0.27) : 4;
      const count = Math.max(4, Math.min(96, Math.max(arc, Math.ceil(edge.length / 1.5))));
      const sides = [];
      for (let k = 0; k < count; k++) {
        const [t0, t1] = [k / count, (k + 1) / count];
        const p0 = tuple(edge.pointAt(t0));
        const p3 = tuple(edge.pointAt(t1));
        const a = unit(tuple(edge.tangentAt(t0)));
        const b = unit(tuple(edge.tangentAt(t1)));
        // The handle length that makes a cubic follow a circular arc turning through angle.
        const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
        const chord = len(sub(p3, p0));
        const reach = angle < 1e-6 ? chord / 3 : ((4 / 3) * Math.tan(angle / 4) * chord) / (2 * Math.sin(angle / 2));
        sides.push({ c1: add(p0, mul(a, reach)), c2: sub(p3, mul(b, reach)), to: p3 });
      }
      return { start, sides };
    });
    // The edges in the order they join, each turned to run on from the last.
    const turned = ({ start, sides }) => {
      const points = [start, ...sides.map((one) => one.to)];
      return { start: points[points.length - 1], sides: sides.map((one, i) => ({ c1: one.c2, c2: one.c1, to: points[i] })).reverse() };
    };
    const end = (run) => run.sides[run.sides.length - 1].to;
    const chain = [runs.shift()];
    while (runs.length) {
      const at = end(chain[chain.length - 1]);
      let best = null;
      runs.forEach((run, i) => {
        for (const flip of [false, true]) {
          const d = len(sub(at, flip ? end(run) : run.start));
          if (!best || d < best.d) best = { i, flip, d };
        }
      });
      const [next] = runs.splice(best.i, 1);
      chain.push(best.flip ? turned(next) : next);
    }
    const start = flat(chain[0].start);
    // A side that goes nowhere is left out: the kernel cannot draw it.
    const sides = [];
    let at = start;
    for (const { c1, c2, to } of chain.flatMap((run) => run.sides)) {
      const end = flat(to);
      if (Math.hypot(end[0] - at[0], end[1] - at[1]) < 1e-6) continue;
      sides.push(c1 ? [...flat(c1), ...flat(c2), ...end] : end);
      at = end;
    }
    // The drawing closes the loop itself with a line back to its start.
    const last = sides[sides.length - 1];
    if (last && last.length === 2 && Math.hypot(last[0] - start[0], last[1] - start[1]) < 1e-6) sides.pop();
    return [start, ...sides];
  }

  // A drawing as the outlines of its areas, in space: [{ outer, holes }], each a closed wire. A
  // wall { t, out } keeps a band of that thickness along the outline, inside it or (out) outside.
  function areasOf(profile, plane, wall) {
    let areas;
    if (profile.kind === 'combo') return combined(profile, plane);
    if (profile.kind === 'free' && profile.runs) {
      // Curved stretches among straight sides and arcs: runs give each stretch's [first, last]
      // point, and every other side, the one back to the first point included, is a line, or an
      // arc where bulges has how far it bows. A run that ends at pts.length ends on the first point.
      const { pts, bulges = [] } = profile;
      const n = pts.length;
      const place = placeOn(plane);
      const curves = new Map(profile.runs.map(([from, to]) => [from, to]));
      const edges = [];
      for (let i = 0; i < n;) {
        const to = curves.get(i);
        if (to > i) {
          edges.push(smoothCurve((to >= n ? [...pts.slice(i), pts[0]] : pts.slice(i, to + 1)).map(place), false));
          i = to;
        } else {
          const [a, b] = [pts[i], pts[(i + 1) % n]];
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) > TIGHT) edges.push(sideEdge(a, b, bulges[i], place));
          i++;
        }
      }
      areas = [{ outer: r.assembleWire(edges), holes: [] }];
    } else if (profile.kind === 'free') areas = [{ outer: r.assembleWire([smoothCurve(profile.pts.map(placeOn(plane)))]), holes: [] }];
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
    // A circle's is a circle: the kernel moves none of radius 1 mm or less inward.
    const radius = profile.kind === 'circle' && !profile.ry && profile.r + (wall.out ? wall.t : -wall.t);
    const loops = radius === false ? wallLoops(outer, plane, wall) : radius > TIGHT ? [drawing({ ...profile, r: radius }).sketchOnPlane(planeOf(plane)).wire] : [];
    if (!loops.length) throw new Error('NO_WALL');
    // Outside, the first loop goes round the drawing, and any other is a gap in it that the wall closed.
    return [wall.out ? { outer: loops[0], holes: [reversed(outer), ...loops.slice(1)] } : { outer, holes: loops.map(reversed) }];
  }

  // Flat faces in one plane, joined (fuse), the first less the second (cut) or where both are
  // (intersect), as one shape. Faces that meet become one face.
  const FACE_BOOLS = { merge: 'BRepAlgoAPI_Fuse', subtract: 'BRepAlgoAPI_Cut', intersect: 'BRepAlgoAPI_Common' };
  function faceBool(op, a, b) {
    const maker = new (r.getOC()[FACE_BOOLS[op]])(a.wrapped, b.wrapped);
    try {
      maker.Build();
      maker.SimplifyResult(true, true, 1e-3);
      return fresh(maker.Shape());
    } finally {
      maker.delete();
    }
  }
  const facesOf = (areas) => together(areas.map(({ outer, holes }) => r.makeFace(outer, holes)));
  // A face's outlines: outerWire and innerWires delete the face they are asked of.
  // An area turned round, if need be, so that its face faces along n.
  const facingAs = ({ outer, holes }, n) => {
    const face = r.makeFace(outer.clone());
    const away = dot(tuple(face.normalAt()), n) < 0;
    face.delete();
    return away ? { outer: reversed(outer), holes: holes.map(reversed) } : { outer, holes };
  };
  const areasIn = (shape) => (shape.faces || []).filter((face) => r.measureArea(face.clone()) > TIGHT)
    .map((face) => ({ outer: face.clone().outerWire(), holes: face.clone().innerWires() }));

  // Drawings combined into one: { op: merge, subtract or intersect, parts: [{ profile, wall }] },
  // each part in the same plane. The first part takes each of the others in turn.
  // Each part's areas face the way the plane does first: a face made from an outline that runs
  // clockwise faces the other way, and a merge with it was left in two faces, the line between
  // them drawn across the merged shape.
  function combined({ op, parts }, plane) {
    if (!FACE_BOOLS[op] || !parts || parts.length < 2) throw new Error('FAILED');
    const [first, ...rest] = parts.map((part) => facesOf(areasOf(part.profile, plane, part.wall).map((area) => facingAs(area, plane.n))));
    const areas = areasIn(rest.reduce((out, other) => faceBool(op, out, other), first));
    if (!areas.length) throw new Error('EMPTY');
    return areas;
  }

  // A drawing beside the Revolve axis, in the plane the axis lies in: the axis runs up the plane's
  // own v direction from its origin, and u is the distance from it. What lies across the axis is
  // left out, so a circle drawn on the axis gives half a disc, and so a ball.
  const AXIS_PLANE = { o: [0, 0, 0], x: [1, 0, 0], n: [0, -1, 0] };
  const AXIS_REACH = 1e4;
  function axisAreas(profile, wall) {
    const areas = areasOf(profile, AXIS_PLANE, wall);
    const flat = facesOf(areas);
    if (boundsOf(flat)[0][0] >= -TIGHT) return areas;
    const beside = r.makeFace(r.drawRectangle(AXIS_REACH, 2 * AXIS_REACH).translate(AXIS_REACH / 2, 0).sketchOnPlane(planeOf(AXIS_PLANE)).wire);
    const kept = areasIn(faceBool('intersect', flat, beside));
    if (!kept.length) throw new Error('EMPTY');
    return kept;
  }

  // Such a drawing turned about the axis by angle degrees into a solid standing on z = 0, with the
  // axis up through the origin: it starts on the +x side and turns counterclockwise seen from above.
  const spun = ({ profile, wall, angle }) => walled(() => spunWith(profile, wall, angle));
  function spunWith(profile, wall, angle) {
    const turn = Math.max(0.1, Math.min(360, angle));
    const areas = axisAreas(profile, wall);
    const curves = curvesOf(areas.flatMap((area) => [area.outer, ...area.holes]));
    const solid = firm(together(areas.map((area) => solidFrom(area, (face) => r.revolution(face, [0, 0, 0], [0, 0, 1], turn)))));
    kernel.swept = { k: 0, dir: 1, curves, spans: [[0, (turn * Math.PI) / 180]] };
    const low = boundsOf(solid)[0][2];
    return Math.abs(low) > TIGHT ? relocated(solid, [{ t: [0, 0, -low] }]) : solid;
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

  // A helix round the line through center along dir (a unit vector), of radius 1 unless given,
  // rising pitch each turn (a negative pitch turns it the other way) for height: replicad's
  // makeHelix, less the edge and the points it leaves in the engine for good.
  function helixOf(pitch, height, center, dir, radius = 1) {
    const oc = r.getOC();
    const [g, gc] = r.localGC();
    try {
      const line = g(new oc.Geom2d_Line(g(new oc.gp_Pnt2d(0, 0)), g(new oc.gp_Dir2d(2 * Math.PI, pitch))));
      const segment = g(new oc.GC_MakeSegment2d(g(line.Value(0)), g(line.Value((height / pitch) * Math.hypot(2 * Math.PI, pitch)))));
      const surface = g(new oc.Geom_CylindricalSurface(g(r.makeAx3(center, dir)), radius));
      const edge = g(g(new oc.BRepBuilderAPI_MakeEdge(g(segment.Value()), surface)).Edge());
      const wire = g(new oc.BRepBuilderAPI_MakeWire(edge)).Wire();
      oc.BRepLib.BuildCurves3d(wire);
      return new r.Wire(wire);
    } finally {
      gc();
    }
  }

  // A closed wire swept along up from it, turned by angle degrees about the line up through at as
  // it goes, and scaled to endFactor by the far end: replicad's twistExtrude, less what it leaves
  // in the engine for good (the helix's edge, the shape it casts and the scaling law).
  function twistSweep(wire, angle, at, up, endFactor = 1, steepest = TWIST_STEEP) {
    const oc = r.getOC();
    const length = len(up);
    // Wound so tightly that its rim goes TWIST_STEEP times as far round as up (a plate 2 mm thick
    // twisted twice round), a solid is nothing to print and takes minutes and gigabytes to make
    // and to mesh: it is refused. The rim is as far from the middle line as the outline's box reaches.
    const [low, high] = wire.boundingBox.bounds;
    const along = unit(up);
    const reach = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
      const from = sub([k & 1 ? high[0] : low[0], k & 2 ? high[1] : low[1], k & 4 ? high[2] : low[2]], at);
      return len(sub(from, mul(along, dot(from, along))));
    }));
    if ((Math.abs(angle) * Math.PI / 180) * reach > steepest * length) throw new Error('TWIST_STEEP');
    const spine = r.assembleWire([lineEdge(new r.Vector(at), new r.Vector(add(at, up)))]);
    const helix = helixOf((360 / angle) * length, length, at, unit(up));
    const builder = new oc.BRepOffsetAPI_MakePipeShell(spine.wrapped);
    const law = endFactor !== 1 ? new oc.Law_Linear() : null;
    let trimmed = null;
    try {
      builder.SetMode(helix.wrapped, false, oc.BRepFill_TypeOfContact.BRepFill_NoContact);
      if (law) {
        law.Set(0, 1, length, endFactor);
        trimmed = law.Trim(0, length, 1e-6);
        builder.SetLaw(wire.wrapped, trimmed, false, false);
      } else builder.Add(wire.wrapped, false, false);
      builder.Build();
      if (!builder.IsDone()) throw new Error('FAILED');
      builder.MakeSolid();
      return fresh(builder.Shape());
    } finally {
      builder.delete();
      if (trimmed) trimmed.delete();
      if (law) law.delete();
      helix.delete();
      spine.delete();
    }
  }

  // One area raised to a distance along a direction. A taper leans its sides inward by that many
  // degrees as they rise: the top is the outline moved in, and each hole moved out. A twist turns
  // the outline by that many degrees as it rises, about twist.at, the middle of the whole drawing,
  // so its areas turn together; with a taper as well, the outline shrinks about that middle
  // instead, by as much as the taper moves in the nearest side (twist.reach away).
  // lap: how far before the outline the solid starts, so that at the outline it has just that size: with
  // sides that turn there as they do past it, or straight where they only lean.
  function raised(area, n, dist, taper, twist, lap = 0) {
    const up = mul(n, dist);
    const slope = Math.tan(((taper || 0) * Math.PI) / 180);
    const back = mul(up, -lap / Math.abs(dist));
    if (twist && twist.angle) {
      const end = 1 - (Math.abs(dist) * slope) / twist.reach;
      if (!(end > 0.01)) throw new Error('NO_TAPER');
      const start = 1 + (lap * slope) / twist.reach;
      const more = lap / Math.abs(dist);
      const first = (wire) => (lap ? wire.clone().scale(start, twist.at).rotate(-twist.angle * more, twist.at, unit(up)).translate(back) : wire);
      const swept = (wire) => firm(twistSweep(first(wire), twist.angle * (1 + more), add(twist.at, back), sub(up, back), taper ? end / start : 1));
      let solid = swept(area.outer);
      for (const hole of area.holes) solid = solid.cut(swept(hole));
      return solid;
    }
    if (!taper) return solidFrom(area, (face) => prismOn(lap ? face.translate(back) : face, new r.Vector(sub(up, back))));
    const lean = Math.abs(dist) * slope;
    const between = (wire, grow) => {
      // Moved in further than the outline is wide, it closes up before the top (an ellipse's offset
      // comes back all the same, and the sides then fail).
      if (!grow && Math.abs(lean) >= inradius(wire, n) * (1 - 1e-3)) throw new Error('NO_TAPER');
      const top = offsetWire(wire, Math.abs(lean), grow);
      if (!top) throw new Error('NO_TAPER');
      return leaning(wire, top.translate(up), Math.abs(dist));
    };
    let solid = between(area.outer, lean < 0);
    for (const hole of area.holes) solid = solid.cut(between(hole, lean > 0));
    return lap ? footed(solid, solidFrom(area, (face) => prismOn(face.translate(back), new r.Vector(mul(back, -1)))), unit(n), dot(tuple(area.outer.startPoint), unit(n))) : solid;
  }

  // The solid between an outline and the same one moved in or out, dist from it. Where one is a smooth curve
  // and the other came out in many pieces, the kernel can join them the wrong way round and give a crumpled
  // solid with next to nothing in it, and does not from the other's side, or from another of its corners. A
  // right one holds between dist times the one's area and dist times the other's.
  function leaning(wire, top, dist) {
    const [least, most] = [areaIn(wire), areaIn(top)].sort((a, b) => a - b);
    const from = (k) => r.assembleWire([...top.edges.slice(k), ...top.edges.slice(0, k)].map((edge) => edge.clone()));
    for (const ends of [() => [wire.clone(), top.clone()], () => [top.clone(), wire.clone()], () => [wire.clone(), from(top.edges.length - 1)], () => [wire.clone(), from(1)]]) {
      try {
        const solid = r.loft(ends(), { ruled: true });
        const volume = r.measureVolume(solid);
        if (volume > 0.95 * least * dist && volume < 1.05 * most * dist) return flatSided(solid);
      } catch { /* the next way */ }
    }
    throw new Error('FAILED');
  }

  // Two solids that meet in one flat face each, the same one, at the height at along n: all their other faces as one solid.
  function footed(solid, foot, n, at) {
    const meets = (face) => String(face.geomType) === 'PLANE' && Math.abs(Math.abs(dot(tuple(face.normalAt()), n)) - 1) < 1e-9 && Math.abs(dot(tuple(face.center), n) - at) < 1e-6;
    return solidOfShells([sewnShell([solid, foot].flatMap((one) => one.faces.filter((face) => !meets(face))))]);
  }

  // An open outline as edges in space, in order: runs give each curved stretch's [first, last]
  // point; every other side is a line, or an arc where bulges has how far it bows to the right of
  // its way. place puts a point of the outline in space.
  function openEdges({ pts, runs, bulges }, place) {
    const curves = new Map((runs || []).map(([from, to]) => [from, to]));
    const edges = [];
    for (let i = 0; i + 1 < pts.length;) {
      const to = curves.get(i);
      if (to > i) {
        edges.push(smoothCurve(pts.slice(i, to + 1).map(place), false));
        i = to;
      } else {
        const [a, b] = [pts[i], pts[i + 1]];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) > TIGHT) edges.push(sideEdge(a, b, bulges && bulges[i], place));
        i++;
      }
    }
    return edges;
  }

  const HOME = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };
  const middleOf = (wire) => {
    const [low, high] = wire.boundingBox.bounds;
    return mul(add(low, high), 0.5);
  };

  // A loft joins each corner of one outline to a point of the other. Between outlines with different
  // numbers of corners, OpenCascade splits the one with fewer where it sees fit, from wherever it
  // starts: a circle starts at its +x point, so a circle lofted to a square gained a fifth side
  // and a line from there to the middle of a side of the square. A smooth outline (a circle, an
  // ellipse or a closed freehand curve) is therefore rebuilt in one piece per corner of the other,
  // split where it lies in the same direction from its middle as that corner does from its own.
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const near = (p, q) => dist(p, q) < 1e-6;
  const smoothOutline = (wire) => wire.edges.length === 1 || wire.edges.every((e) => String(e.geomType) === 'ELLIPSE');
  function cornersOf(wire) {
    const list = [];
    for (const e of wire.edges) {
      for (const p of [tuple(e.startPoint), tuple(e.endPoint)]) if (!list.some((q) => near(p, q))) list.push(p);
    }
    return list;
  }
  // Points along a closed wire, in order, its first point not repeated at the end.
  function pointsAround(wire, perEdge = 240) {
    const edges = wire.edges;
    const pts = [];
    edges.forEach((e) => {
      let run = Array.from({ length: perEdge + 1 }, (_, k) => tuple(e.pointAt(k / perEdge)));
      const [head, tail] = [run[0], run[run.length - 1]];
      if (pts.length) {
        if (dist(pts[pts.length - 1], tail) < dist(pts[pts.length - 1], head)) run.reverse();
        run = run.slice(1);
      } else if (edges.length > 1) {
        const next = [tuple(edges[1].startPoint), tuple(edges[1].endPoint)];
        if (Math.min(...next.map((q) => dist(head, q))) < Math.min(...next.map((q) => dist(tail, q)))) run.reverse();
      }
      pts.push(...run);
    });
    if (pts.length > 1 && near(pts[0], pts[pts.length - 1])) pts.pop();
    return pts;
  }
  // flat gives a point's [u, v] across the outlines, which are flat and face the same way: the
  // bed's x and y unless said otherwise.
  function splitAt(smooth, cornered, flat) {
    const pts = pointsAround(smooth);
    const [ms, mc] = [middleOf(smooth), middleOf(cornered)];
    const angle = (p, m) => {
      const [[pu, pv], [mu, mv]] = [flat(p), flat(m)];
      return Math.atan2(pv - mv, pu - mu);
    };
    const turn = (d) => Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    const at = pts.map((p) => angle(p, ms));
    const nearest = (c) => {
      const want = angle(c, mc);
      return at.reduce((best, a, i) => (turn(a - want) < turn(at[best] - want) ? i : best), 0);
    };
    let marks = [...new Set(cornersOf(cornered).map(nearest))];
    // An outline that does not go round its middle, such as an L, has corners in the same direction
    // from it, or out of order: each then goes to a point of the smooth one in order round it.
    const round = cornersRound(cornered, flat);
    const clockwise = area2(pts.map(flat)) < 0;
    const places = round.map(nearest);
    if (clockwise) places.reverse();
    const falls = places.filter((place, i) => place >= places[(i + 1) % places.length]).length;
    if (round.length === cornersOf(cornered).length && falls !== 1) {
      if (clockwise) {
        pts.reverse();
        at.reverse();
      }
      marks = inOrder(round.map((c) => angle(c, mc)), at, Math.max(1, Math.floor(pts.length / (4 * round.length))));
    }
    marks.sort((x, y) => x - y);
    if (marks.length < 2) return smooth;
    const edges = marks.map((from, k) => {
      const to = k + 1 < marks.length ? marks[k + 1] : marks[0] + pts.length;
      const span = [];
      for (let i = from; i <= to; i++) span.push(pts[i % pts.length]);
      // Enough points to follow the curve to well within a print's accuracy, and few enough to fit fast.
      const step = Math.max(1, Math.floor((span.length - 1) / 32));
      const kept = span.filter((_, i) => i % step === 0);
      if (!near(kept[kept.length - 1], span[span.length - 1])) kept.push(span[span.length - 1]);
      return smoothCurve(kept, false);
    });
    return r.assembleWire(edges);
  }
  function matched(from, to, flat = (p) => p) {
    const [nf, nt] = [cornersOf(from).length, cornersOf(to).length];
    if (nf < nt && smoothOutline(from)) return [splitAt(from, to, flat), to];
    if (nt < nf && smoothOutline(to)) return [from, splitAt(to, from, flat)];
    const sides = nf !== nt && straightPair(from, to, flat);
    if (sides) return paired(...sides, flat).map(polyWire);
    return [from, to];
  }

  // Outlines of straight sides with different numbers of corners. OpenCascade splits sides of both
  // where it sees fit, so a rectangle lofted to a triangle had seven twisted sides. Instead, where
  // both outlines bulge outward everywhere and there is no twist, the sides are the flat faces that
  // wrap both (faceted); otherwise each corner of one is joined to a corner of the other, or to a
  // point along one of its sides (paired), so each side face spans one side of each outline.
  const allLines = (wire) => wire.edges.every((e) => String(e.geomType) === 'LINE');
  const polyWire = (pts) => r.assembleWire(pts.map((p, i) => lineEdge(new r.Vector(p), new r.Vector(pts[(i + 1) % pts.length]))));
  // How far an edge's direction turns along it, in radians, whichever way it turns.
  function turning(edge) {
    const steps = 24;
    const pts = Array.from({ length: steps + 1 }, (_, i) => tuple(edge.pointAt(i / steps)));
    const ways = pts.slice(1).map((p, i) => unit(sub(p, pts[i])));
    const turned = ways.slice(1).reduce((sum, way, i) => sum + Math.acos(Math.max(-1, Math.min(1, dot(way, ways[i])))), 0);
    return (turned * steps) / (steps - 1);
  }
  // An outline's corners, counterclockwise in flat, without any where it runs straight on; a curved
  // side gives points along it, as many as its turning asks for, up to perCurve for one that turns
  // all the way round (none: only its ends). A face's edges need not come in order
  // round it, so they are chained end to end.
  function cornersRound(wire, flat, perCurve = 0) {
    const ends = wire.edges.map((e) => ({ e, a: tuple(e.startPoint), b: tuple(e.endPoint) }));
    const first = ends.shift();
    const chain = [{ e: first.e, back: false }];
    let at = first.b;
    while (ends.length) {
      const i = ends.findIndex(({ a, b }) => dist(a, at) < 1e-5 || dist(b, at) < 1e-5);
      if (i < 0) return [];
      const { e, a, b } = ends.splice(i, 1)[0];
      const back = dist(a, at) >= 1e-5;
      chain.push({ e, back });
      at = back ? a : b;
    }
    let pts = [];
    for (const { e, back } of chain) {
      const k = perCurve && String(e.geomType) !== 'LINE' ? Math.min(perCurve, Math.max(8, Math.ceil((perCurve * turning(e)) / TAU - 1e-6))) : 1;
      for (let j = 0; j < k; j++) pts.push(tuple(e.pointAt(back ? 1 - j / k : j / k)));
    }
    const uv = pts.map((p) => flat(p));
    const turnAt = (i) => {
      const [a, b, c] = [uv[(i + uv.length - 1) % uv.length], uv[i], uv[(i + 1) % uv.length]];
      const [u, v] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]];
      return (u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
    };
    const keep = pts.map((_, i) => Math.abs(turnAt(i)) > 1e-9);
    const area = area2(uv);
    pts = pts.filter((_, i) => keep[i]);
    return area < 0 ? pts.reverse() : pts;
  }
  function straightPair(from, to, flat) {
    if (!allLines(from) || !allLines(to)) return null;
    const [low, high] = [cornersRound(from, flat), cornersRound(to, flat)];
    return low.length >= 3 && high.length >= 3 ? [low, high] : null;
  }
  const convex = (pts, flat) => pts.every((p, i) => {
    const [a, b, c] = [flat(pts[(i + pts.length - 1) % pts.length]), flat(p), flat(pts[(i + 1) % pts.length])];
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0;
  });
  // Two convex outlines, counterclockwise in flat, joined by the faces of the solid that wraps both:
  // their sides taken in the order they face round, each side of one making a triangle with the
  // corner of the other that faces the same way. Faces that share a plane are then made one.
  function faceted(low, high, flat) {
    const heading = (pts) => pts.map((p, i) => {
      const [a, b] = [flat(p), flat(pts[(i + 1) % pts.length])];
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    });
    // Each side's heading, turned from that of the low outline's last side, in (0, 2π].
    const from = heading(low)[low.length - 1];
    const turned = (a) => {
      const d = (((a - from) % TAU) + TAU) % TAU;
      return d < 1e-9 ? d + TAU : d;
    };
    const lows = heading(low).map(turned);
    const highs = heading(high).map(turned);
    const first = highs.reduce((best, a, j) => (a < highs[best] ? j : best), 0);
    const top = [...high.slice(first), ...high.slice(0, first)];
    const tops = [...highs.slice(first), ...highs.slice(0, first)];
    const faces = [r.makePolygon(low), r.makePolygon(top)];
    for (let i = 0, j = 0; i < low.length || j < top.length;) {
      const [p, q] = [low[i % low.length], top[j % top.length]];
      if (j >= top.length || (i < low.length && lows[i] <= tops[j])) faces.push(r.makePolygon([p, low[++i % low.length], q]));
      else faces.push(r.makePolygon([p, top[++j % top.length], q]));
    }
    return unified(welded(faces));
  }
  // Which point of many each of few goes to, as their places in many: few and many are the directions
  // of points round two outlines, both counterclockwise. The places run the same way round and are
  // at least gap apart, with the least turn in all between each of few and its point.
  function inOrder(few, many, gap = 1) {
    const [m, n] = [few.length, many.length];
    // off[i * n + j]: the turn between few's i and many's j, worked out once, as each is asked for many times.
    const off = new Float64Array(m * n);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) off[i * n + j] = Math.abs(Math.atan2(Math.sin(few[i] - many[j]), Math.cos(few[i] - many[j])));
    let best = null;
    // cost[k]: few's 0 to i placed, i on many's s + k, where from[i * n + k] is the k of i - 1. The
    // least cost of the row before, up to k, is carried along the row.
    let [cost, next] = [new Float64Array(n), new Float64Array(n)];
    const from = new Int32Array(m * n);
    for (let s = 0; s < n; s++) {
      cost.fill(Infinity);
      cost[0] = off[s];
      for (let i = 1; i < m; i++) {
        next.fill(Infinity);
        let least = (i - 1) * gap;
        for (let k = i * gap; k <= n - (m - i) * gap; k++) {
          if (cost[k - gap] < cost[least]) least = k - gap;
          next[k] = cost[least] + off[i * n + ((s + k) % n)];
          from[i * n + k] = least;
        }
        [cost, next] = [next, cost];
      }
      let end = (m - 1) * gap;
      for (let k = end; k < n; k++) if (cost[k] < cost[end]) end = k;
      if (!best || cost[end] < best.cost) {
        const at = new Array(m);
        for (let i = m - 1, k = end; i >= 0; k = from[i * n + k], i--) at[i] = (s + k) % n;
        best = { cost: cost[end], at };
      }
    }
    return best.at;
  }
  // The corners of the outline with more (many), and points on the other (few) in the same order,
  // one for each: a corner where one faces the same way from its middle, and the rest spread along
  // the side between, as far along it as their corners are along the sides between.
  function paired(low, high, flat) {
    const swap = high.length > low.length;
    const [many, few] = swap ? [high, low] : [low, high];
    const [n, m] = [many.length, few.length];
    const around = (pts) => {
      const [mu, mv] = flat(middleOf(polyWire(pts)));
      return pts.map((p) => { const [u, v] = flat(p); return Math.atan2(v - mv, u - mu); });
    };
    const [a, b] = [around(many), around(few)];
    const spots = inOrder(b, a); // corner i of few goes to corner spots[i] of many
    const points = new Array(n);
    spots.forEach((k, i) => {
      const next = spots[(i + 1) % m];
      const span = ((next - k + n - 1) % n) + 1;
      const steps = Array.from({ length: span }, (_, d) => dist(many[(k + d) % n], many[(k + d + 1) % n]));
      const total = steps.reduce((sum, s) => sum + s, 0) || 1;
      const [p, q] = [few[i], few[(i + 1) % m]];
      let gone = 0;
      for (let d = 0; d < span; d++) {
        points[(k + d) % n] = add(p, mul(sub(q, p), gone / total));
        gone += steps[d];
      }
    });
    return swap ? [points, many] : [many, points];
  }

  // Smooth sides: each outline becomes one curve of straight pieces between matched points (paired),
  // curved sides followed closely, so the sides are one face (a corner of one outline that meets no
  // corner of the other is rounded off: roundedSections). at: the curve's parameter
  // at each point and back at the first, knotsAlong(rows) for curves made to match.
  function linkedCurve(points, at = knotsAlong([points])) {
    const oc = r.getOC();
    const n = points.length;
    const poles = new oc.NCollection_Array1_gp_Pnt(1, n + 1);
    const knots = new oc.NCollection_Array1_double(1, n + 1);
    const mults = new oc.NCollection_Array1_int(1, n + 1);
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = points[i % n];
      const pnt = new oc.gp_Pnt(x, y, z);
      poles.SetValue(i + 1, pnt);
      pnt.delete();
      knots.SetValue(i + 1, at[i]);
      mults.SetValue(i + 1, i === 0 || i === n ? 2 : 1);
    }
    const curve = lent(new oc.Geom_BSplineCurve(poles, knots, mults, 1, false));
    const maker = new oc.BRepBuilderAPI_MakeEdge(curve);
    try {
      return r.assembleWire([new r.Edge(maker.Edge())]);
    } finally {
      for (const temp of [maker, poles, knots, mults]) temp.delete();
    }
  }
  // Parameters spaced by the rows' mean distance from point to point: evenly spaced ones, where
  // short steps sit beside long ones, can leave OpenCascade unable to mesh a face they bound.
  function knotsAlong(rows) {
    const n = rows[0].length;
    const steps = Array.from({ length: n }, (_, i) => rows.reduce((sum, row) => sum + dist(row[i], row[(i + 1) % n]), 0) / rows.length);
    const least = 1e-6 * steps.reduce((sum, step) => sum + step, 0);
    const at = [0];
    for (const step of steps) at.push(at[at.length - 1] + Math.max(step, least));
    return at;
  }
  function smoothPair(from, to, flat) {
    const [low, high] = [cornersRound(from, flat, 96), cornersRound(to, flat, 96)];
    if (low.length < 3 || high.length < 3) return null;
    // Begun at the first outline's own first corner: the side is then sewn onto a solid there (sewnOn),
    // which cannot be done where the curve closes part-way along one of its edges.
    const pair = paired(low, high, flat);
    const begins = tuple(from.startPoint);
    const first = pair[0].reduce((best, p, i) => (dist(p, begins) < dist(pair[0][best], begins) ? i : best), 0);
    return pair.map((pts) => [...pts.slice(first), ...pts.slice(0, first)]);
  }
  // A corner of one outline whose partner on the other lies along a side (a lone corner) would
  // leave a crease all the way up, fading only as the side reaches the other outline. Instead the
  // corner is rounded off as the side rises: points are added along its two sides near it, and
  // in each section between the outlines those points move toward a curve that meets both sides
  // at a tangent, fully by a quarter of the way up. The section's own points are the two outlines
  // mixed by height. Null where no corner is lone.
  const LONE_TURN = (5 * Math.PI) / 180; // a corner turns more than this; a point along a side, next to nothing
  const ROUNDED_BY = 0.25; // of the way up from the lone corner's outline
  const ROUND_POINTS = 12; // added along each side of a lone corner
  function roundedSections(low, high, flat) {
    const n = low.length;
    const turnAt = (pts, i) => {
      const [a, b, c] = [flat(pts[(i + n - 1) % n]), flat(pts[i]), flat(pts[(i + 1) % n])];
      const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      return Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
    };
    const lone = low.map((_, i) => {
      const [tl, th] = [turnAt(low, i), turnAt(high, i)];
      if (tl > LONE_TURN && th < 1e-3) return 'low';
      if (th > LONE_TURN && tl < 1e-3) return 'high';
      return null;
    });
    if (!lone.some(Boolean)) return null;
    // How far along each side the rounding reaches, from each end: a share of the shorter side
    // at the corner, on the outline the corner is on.
    const reach = lone.map((end, i) => {
      if (!end) return 0;
      const pts = end === 'low' ? low : high;
      return 0.35 * Math.min(dist(pts[i], pts[(i + n - 1) % n]), dist(pts[i], pts[(i + 1) % n]));
    });
    const [L, H] = [[], []];
    const corners = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (lone[i]) corners.push({ at: L.length, end: lone[i] });
      L.push(low[i]);
      H.push(high[i]);
      const len = dist(...(lone[i] === 'high' || lone[j] === 'high' ? [high[i], high[j]] : [low[i], low[j]])) || 1;
      const shares = [];
      for (let k = 1; k <= ROUND_POINTS; k++) {
        if (lone[i]) shares.push((reach[i] * k) / ROUND_POINTS / len);
        if (lone[j]) shares.push(1 - (reach[j] * k) / ROUND_POINTS / len);
      }
      for (const t of shares.sort((x, y) => x - y)) {
        L.push(add(low[i], mul(sub(low[j], low[i]), t)));
        H.push(add(high[i], mul(sub(high[j], high[i]), t)));
      }
    }
    const count = L.length;
    return {
      heights: Array.from({ length: 21 }, (_, k) => k / 20), // evenly spaced, five to the rounding
      at(v) {
        const pts = L.map((p, i) => add(p, mul(sub(H[i], p), v)));
        for (const { at, end } of corners) {
          const up = (end === 'low' ? v : 1 - v) / ROUNDED_BY;
          const g = up >= 1 ? 1 : up * up * (3 - 2 * up);
          if (!g) continue;
          const m = ROUND_POINTS;
          const [a, c, b] = [pts[(at - m + count) % count], pts[at], pts[(at + m) % count]];
          const moved = [];
          for (let k = -m; k <= m; k++) {
            const t = (k + m) / (2 * m);
            const curve = add(add(mul(a, (1 - t) * (1 - t)), mul(c, 2 * t * (1 - t))), mul(b, t * t));
            const i = (at + k + count) % count;
            moved.push([i, add(pts[i], mul(sub(curve, pts[i]), g))]);
          }
          for (const [i, p] of moved) pts[i] = p;
        }
        return pts;
      }
    };
  }
  // Smooth sides from one outline to another h along n, turned by twist degrees about the line up
  // n through at (see loftJoin): one face, through the rounded sections where a corner is lone.
  function smoothSides(from, to, { n, h, twist, at, flat }) {
    const pair = smoothPair(from, to, flat);
    if (!pair) return null;
    const sections = roundedSections(...pair, flat);
    if (!sections) return twist ? null : r.loft(pair.map((pts) => linkedCurve(pts, knotsAlong(pair))), { ruled: true });
    const foot = sub(at, mul(n, h));
    const turned = (p, v) => {
      if (!twist) return p;
      const a = (twist * v * Math.PI) / 180, d = sub(p, foot);
      const along = mul(n, dot(n, d));
      const across = sub(d, along);
      return add(add(foot, along), add(mul(across, Math.cos(a)), mul(cross(n, across), Math.sin(a))));
    };
    // A twist needs sections close enough to follow the turn.
    const heights = new Set(sections.heights);
    const steps = Math.ceil(Math.abs(twist) / 10);
    for (let k = 1; k < steps; k++) heights.add(k / steps);
    const rows = [...heights].sort((x, y) => x - y).map((v) => sections.at(v).map((p) => turned(p, v)));
    const knots = knotsAlong(rows);
    return closed(sideSurface(rows, knots));
  }
  // A solid of a side face round an outline and flat ends on its two open edges, made from those
  // edges so they need no matching.
  function closed(side) {
    const oc = r.getOC();
    const face = lent(oc.TopoDS.Face(side.wrapped));
    const ends = side.edges.filter((edge) => !oc.BRep_Tool.IsClosed(edge.wrapped, face)).map((edge) => r.makeFace(r.assembleWire([edge])));
    return welded([side, ...ends]);
  }
  // One face through rows of points round an outline, bottom to top: straight from point to point
  // along a row, as linkedCurve, so its first and last rows are those curves exactly; the rows
  // between steer it as a B-spline's poles do, so it rises smoothly without wobbling between them;
  // of degree 1 up, it runs straight from row to row through each.
  function sideSurface(rows, at, degree = Math.min(3, rows.length - 1)) {
    const oc = r.getOC();
    const [count, high] = [rows[0].length, rows.length];
    const poles = new oc.NCollection_Array2_gp_Pnt(1, count + 1, 1, high);
    rows.forEach((pts, j) => {
      for (let i = 0; i <= count; i++) {
        const [x, y, z] = pts[i % count];
        const pnt = new oc.gp_Pnt(x, y, z);
        poles.SetValue(i + 1, j + 1, pnt);
        pnt.delete();
      }
    });
    const knotsOf = (list) => {
      const array = new oc.NCollection_Array1_double(1, list.length);
      list.forEach((v, i) => array.SetValue(i + 1, v));
      return array;
    };
    const multsOf = (list) => {
      const array = new oc.NCollection_Array1_int(1, list.length);
      list.forEach((v, i) => array.SetValue(i + 1, v));
      return array;
    };
    const spans = high - degree;
    const temps = [poles,
      knotsOf(at), knotsOf(Array.from({ length: spans + 1 }, (_, i) => i)),
      multsOf(Array.from({ length: count + 1 }, (_, i) => (i === 0 || i === count ? 2 : 1))),
      multsOf(Array.from({ length: spans + 1 }, (_, i) => (i === 0 || i === spans ? degree + 1 : 1)))];
    try {
      const surface = new oc.Geom_BSplineSurface(...temps, 1, degree, false, false);
      const maker = new oc.BRepBuilderAPI_MakeFace(surface, 1e-6);
      temps.push(maker);
      if (!maker.IsDone()) throw new Error('FAILED');
      return new r.Face(maker.Face());
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // A loft's holes, cut from its solid: each lower hole joined to the upper one whose middle is
  // nearest its own, so two walls make a funnel. between lofts one outline to another.
  function holesJoined(solid, lows, highs, between) {
    const left = highs.slice();
    for (const hole of lows) {
      const at = middleOf(hole);
      const away = (other) => len(sub(middleOf(other), at));
      const [above] = left.splice(left.reduce((best, other, i) => (away(other) < away(left[best]) ? i : best), 0), 1);
      solid = solid.cut(between(hole, above));
    }
    return solid;
  }

  // How a loft joins one outline (from) to another (to) h further along n: with straight sides, or
  // with a twist (degrees, positive counterclockwise seen from the top), turning about the line
  // up n through the top outline's middle, at, so the top ends turned by that much. A twisted loft
  // is a pipe along that line with the two outlines as its ends, kept square to a helix round it,
  // so its sides turn evenly as they rise. flat: as for matched.
  function loftJoin({ n, h, twist, at, flat, smooth = false }) {
    // Two smooth outlines already make one side; otherwise smooth sides join one curve to another.
    const smoothly = (from, to) => smooth && !(smoothOutline(from) && smoothOutline(to));
    const ends = (from, to) => {
      const pair = smoothly(from, to) && smoothPair(from, to, flat);
      return pair ? pair.map((pts) => linkedCurve(pts, knotsAlong(pair))) : matched(from, to, flat);
    };
    const twisting = twist ? pipeJoin({ n, h, twist, at, ends }) : null;
    return (from, to) => {
      const sides = smoothly(from, to) && smoothSides(from, to, { n, h, twist, at, flat });
      if (sides) return sides;
      if (twisting) return twisting(from, to);
      if (smooth) return r.loft(ends(from, to), { ruled: true });
      const flatSides = cornersOf(from).length !== cornersOf(to).length && straightPair(from, to, flat);
      if (flatSides && flatSides.every((pts) => convex(pts, flat))) {
        try {
          return faceted(...flatSides, flat);
        } catch {
          // Joined corner to corner below instead.
        }
      }
      return r.loft(matched(from, to, flat), { ruled: true });
    };
  }
  // A twisted loft: a pipe along the line up n through at, the two outlines (ends) as its ends.
  function pipeJoin({ n, h, twist, at, ends }) {
    const oc = r.getOC();
    const foot = sub(at, mul(n, h));
    return (from, to) => {
      const [low, high] = ends(from, to);
      const top = high.clone().rotate(twist, at, n);
      const spine = r.assembleWire([lineEdge(new r.Vector(foot), new r.Vector(at))]);
      const helix = helixOf((360 / twist) * h, h, foot, unit(n)); // not replicad's makeHelix, which leaves its edge and points
      const pipe = new oc.BRepOffsetAPI_MakePipeShell(spine.wrapped);
      try {
        pipe.SetMode(helix.wrapped, false, oc.BRepFill_TypeOfContact.BRepFill_NoContact);
        pipe.Add(low.wrapped, false, false);
        pipe.Add(top.wrapped, false, false);
        pipe.Build();
        if (!pipe.IsDone()) throw new Error('FAILED');
        pipe.MakeSolid();
        return fresh(pipe.Shape());
      } finally {
        pipe.delete();
      }
    };
  }

  // Loft: a solid from one drawing (a) on z = 0 to another (b) straight above it at z = h, each
  // { profile, wall }, with straight sides between their outlines, or twisted by twist degrees.
  // Each must be one area. Holes (a wall makes one) are joined hole to hole, the nearest first,
  // so two walls make a funnel. smooth: the sides are one face (see smoothPair).
  function lofted({ a, b, h, twist = 0, smooth = false }) {
    const [low, ...lowRest] = areasOf(a.profile, HOME, a.wall);
    const [high, ...highRest] = areasOf(b.profile, { ...HOME, o: [0, 0, h] }, b.wall);
    if (lowRest.length || highRest.length || low.holes.length !== high.holes.length) throw new Error('NO_LOFT');
    const [x, y] = middleOf(high.outer);
    const between = loftJoin({ n: [0, 0, 1], h, twist, at: [x, y, h], flat: (p) => p, smooth });
    return firm(holesJoined(between(low.outer, high.outer), low.holes, high.holes, between));
  }

  return {
    flatSided, lettersIn, hasLetters, placeOn, areaIn, sideEdge, textDrawing, drawing, smoothCurve, straightened, inradius, offsetWire, wallLoops, loopCurves,
    walled, areasOf, faceBool, areasIn, AXIS_PLANE, axisAreas, spun, helixOf, twistSweep, raised, openEdges, HOME, middleOf, dist, near, pointsAround,
    knotsAlong, sideSurface, holesJoined, loftJoin, lofted
  };
}
