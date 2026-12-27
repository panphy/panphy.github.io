/* PanPhy3D kernel: primitives: the common solids, springs, threads, gears, text and revolved
   drawings. Part of kernel-core.js. */

import { add, cross, len, mul, sub, threadProfile, unit } from './geom.js?v=20261223j';
import { hingeIssue, hingeOf } from './hinge.js?v=20261223j';
import { stepsRound } from './sweep.js?v=20261223j';
import { COIL_SHAPES, COIL_WIRES, TWISTS } from './kernel-sizes.js?v=20261223j';
import { TAU, TIGHT, tuple } from './kernel-base.js?v=20261223j';

const MIN_WALL = 1; // mm, round a threaded hole

// Gears: a tooth is module (m) deep above the pitch line and 1.25 m below it, its sides at
// PRESSURE_ANGLE, and BACKLASH millimeters thinner at the pitch line than the gap it meets, so
// printed teeth do not bind. Gears, racks and worms of one module mesh.
const PRESSURE_ANGLE = (20 * Math.PI) / 180;
const BACKLASH = 0.1;
const involute = (a) => Math.tan(a) - a;

// Below its base circle a tooth's side is a straight line in, and on a gear of few teeth the tips of the
// teeth it meets run into that: a gear of 6 of module 2 jammed on a rack or on a gear of 20. This is the
// path a rack's tip cuts there, as far from it as teeth are elsewhere, as [distance out, half the tooth's
// angle], outermost first; a rack's reaches deepest of any. Null where a tip would not touch the side.
function undercut(m, z, root, halfAt) {
  const pitch = (m * z) / 2;
  const base = pitch * Math.cos(PRESSURE_ANGLE);
  const tip = (Math.PI * m / 2 - BACKLASH) / 2 - m * Math.tan(PRESSURE_ANGLE); // half a rack tooth's width at its tip
  const path = (spare) => Array.from({ length: 400 }, (_, i) => {
    // The gear turns by t as the rack moves along; its tip starts on the line between their middles.
    const t = (i / 400) * (Math.PI / 3);
    const [x, y] = [pitch - m, pitch * t + tip + spare];
    return [Math.hypot(x, y), Math.PI / z - (Math.atan2(y, x) - t)];
  }).filter(([rr, half]) => rr > root && rr < pitch && half < halfAt(Math.max(rr, base)));
  return path(0).length ? path(BACKLASH).sort((a, b) => b[0] - a[0]) : null;
}

export function primParts(kernel) {
  const {
    r, font, prismOn, welded, lineEdge, tidy, lowPolyOf, flatSided, lettersIn, hasLetters, curvesOf, relocated, sideEdge, drawing, smoothCurve, spun,
    helixOf, twistSweep, raised, compoundOf, openEdges, lofted, alongPath, isValid, sound, firm, loopWire, sewnShell, solidOfShells, boundsOf
  } = kernel;

  // A primitive in its home pose: centered on the origin in x and y, standing on z = 0.
  function primitive(kind, p) {
    kernel.swept = null;
    if (p.twist && TWISTS.includes(kind)) return twistedPrim(kind, p);
    switch (kind) {
      case 'box': return r.makeBaseBox(p.w, p.d, p.h);
      case 'cylinder': case 'cone': return taperedOf(p);
      case 'sphere': return r.makeSphere(p.dia / 2).translateZ(p.dia / 2);
      case 'torus':
        return r.drawSingleCircle(p.tube / 2).translate(p.dia / 2, 0).sketchOnPlane('XZ').revolve([0, 0, 1]).translateZ(p.tube / 2);
      case 'prism': return prismOf(p);
      case 'revolve': return p.profile ? spun(p) : revolved(p);
      case 'loft': return flatSided(lofted(p));
      case 'sweep': return alongPath(p);
      case 'text': return lettering(p);
      case 'coil': return coiled(p);
      case 'tapped': return tapped(p);
      case 'gear': return spurGear(p);
      case 'rack': return rack(p);
      case 'worm': return worm(p);
      case 'hinge': return hingeLeaf(p);
      case 'lowpoly': return lowPolyOf(p);
      default: throw new Error('UNKNOWN_PRIMITIVE');
    }
  }

  // A round base across dia and a top across top (dia when it is unset): a cylinder, a cone with
  // a top of 0, or a frustum between.
  function taperedOf(p) {
    const top = p.top ?? p.dia;
    if (Math.abs(top - p.dia) < 1e-9) return r.makeCylinder(p.dia / 2, p.h);
    const pen = r.draw([0, 0]).lineTo([p.dia / 2, 0]);
    if (top > 0) pen.lineTo([top / 2, p.h]);
    return pen.lineTo([0, p.h]).close().sketchOnPlane('XZ').revolve([0, 0, 1]);
  }

  // A box or prism turned by p.twist degrees (counterclockwise seen from above) about its
  // upright middle line as it rises. A prism with a smaller top shrinks toward it as it turns.
  function twistedPrim(kind, p) {
    const turn = (reach) => ({ angle: p.twist, at: [0, 0, 0], reach });
    if (kind === 'box') return firm(raised({ outer: drawing({ kind: 'rect', cx: 0, cy: 0, w: p.w, h: p.d }).sketchOnPlane('XY').wire, holes: [] }, [0, 0, 1], p.h, 0, turn(Math.min(p.w, p.d) / 2)));
    const sides = Math.round(p.sides);
    const top = p.top ?? p.dia;
    const base = () => r.drawPolysides(p.dia / 2, sides).sketchOnPlane('XY').wire;
    if (Math.abs(top - p.dia) < 1e-9) return firm(raised({ outer: base(), holes: [] }, [0, 0, 1], p.h, 0, turn(p.dia / 2)));
    // A pyramid's point is a top a thousandth of the base across, far too small to print: swept to
    // a true point, the turning sides have no end, and lofted through sections they came in strips.
    return firm(twistSweep(base(), p.twist, [0, 0, 0], [0, 0, p.h], Math.max(top / p.dia, 1e-3)));
  }

  // A regular polygon base, sides across dia's circle, and a top of the same polygon across top
  // (dia when it is unset): a prism, a pyramid with a top of 0, or a frustum between. Each side
  // runs straight from a corner of the base to the matching corner of the top.
  function prismOf(p) {
    const sides = Math.round(p.sides);
    const top = p.top ?? p.dia;
    const base = () => r.drawPolysides(p.dia / 2, sides).sketchOnPlane('XY');
    if (Math.abs(top - p.dia) < 1e-9) return base().extrude(p.h);
    // Made of flat faces: the kernel's loft makes each side a spline patch, which is no flat face to
    // draw on, pull or shell beside.
    const corners = (dia, z) => r.drawPolysides(dia / 2, sides).sketchOnPlane('XY', z).wire.edges.map((edge) => tuple(edge.startPoint));
    const low = corners(p.dia, 0);
    const high = top > 0 ? corners(top, p.h) : null;
    const face = (pts) => r.makeFace(loopWire(pts));
    const side = (i) => {
      const next = (i + 1) % sides;
      return face(high ? [low[i], low[next], high[next], high[i]] : [low[i], low[next], [0, 0, p.h]]);
    };
    return firm(solidOfShells([sewnShell([face([...low].reverse()), ...(high ? [face(high)] : []), ...low.map((_, i) => side(i))])]));
  }

  // A coil spring, dia across the outside, rising by pitch each turn: its wire swept along a
  // helix. Its ends are ground flat, as a real spring's are, so it stands on z = 0 and
  // is pitch times turns tall: the helix starts and stops a little beyond, and what lies outside
  // that height is cut off. A cut through the wire's middle would leave a knife edge.
  function coiled({ dia, wire, pitch, turns, shape = 'round', solid = false, clear = 0, iso = false }) {
    // An ISO rod's clear is how much smaller it is made, so that a metal nut turns on it.
    if (solid && shape === 'triangle') return threadedRod({ dia, wire, pitch, turns, iso, clear: iso ? -clear : clear });
    const made = COIL_WIRES[shape] && COIL_WIRES[shape](wire);
    const depth = made ? made[0] : wire;
    if (!(wire < pitch) || !(depth * 2 < dia) || !(turns > 0) || !COIL_SHAPES.includes(shape)) throw new Error('BAD_COIL');
    const beyond = wire * 0.4;
    const height = pitch * turns;
    // The helix runs through the round or diamond wire's middle, and along a triangle's flat side.
    const radius = shape === 'triangle' ? dia / 2 - depth : shape === 'triangle-in' ? dia / 2 : (dia - depth) / 2;
    const reach = height + 2 * beyond;
    const helix = turnByTurn(pitch, reach, radius, -beyond);
    const at = tuple(helix.startPoint);
    let outline;
    let curves;
    if (made) {
      // Drawn in the plane through the axis, so the sizes are those across the turns.
      const out = unit([at[0], at[1], 0]);
      const corners = made[1].map(([u, v]) => add(add(at, mul(out, u)), [0, 0, v]));
      outline = r.assembleWire(corners.map((corner, i) => lineEdge(corner, corners[(i + 1) % corners.length])));
      curves = corners.map((corner, i) => straight(corner, corners[(i + 1) % corners.length]));
    } else {
      const along = tuple(helix.tangentAt(0));
      const ring = r.makeCircle(wire / 2, at, along);
      curves = [circled(at, tuple(ring.startPoint), unit(along))];
      outline = r.assembleWire([ring]);
    }
    const spring = sound(tidy(r.genericSweep(outline, helix, { frenet: true }).intersect(r.makeBaseBox(dia * 2, dia * 2, height))));
    // The wire is carried along the helix as it stands to the helix's own directions, which turn
    // and rise with it: each face is a side of the wire over one turn, cut off at the ends.
    kernel.swept = { k: pitch / TAU, dir: 1, curves, spans: turnSpans((reach / pitch) * TAU), clip: [0, height], unweighed: true };
    return spring;
  }

  // The stretches of a turn of `whole` radians that turnByTurn makes an edge for.
  function turnSpans(whole) {
    const n = Math.max(1, Math.ceil(whole / TAU - 0.01));
    return Array.from({ length: n }, (_, i) => [i * TAU, i < n - 1 ? (i + 1) * TAU : whole]);
  }

  // Curves for a sweep (see sweep.js): a straight side, a circle about a center from a point on
  // it, turning about an axis, and any curve given by a function of 0 to 1, in `steps` steps.
  const curveOf = (steps, point, more = {}) => ({ pts: Array.from({ length: steps + 1 }, (_, i) => point(i / steps)), at: (s) => point(s / steps), ...more });
  const straight = (a, b) => curveOf(1, (t) => add(a, mul(sub(b, a), t)), { smooth: false });
  function circled(center, start, axis) {
    const out = sub(start, center);
    const side = cross(axis, out);
    return curveOf(stepsRound(len(out)), (t) => add(center, add(mul(out, Math.cos(t * TAU)), mul(side, Math.sin(t * TAU)))));
  }

  // A helix rising from z0, one edge per turn, so the wire swept along it has a face per turn: a
  // cut or a merge then works on the turns it meets, not on one face that winds through them all,
  // which takes several times longer. A last bit under a hundredth of a turn joins the turn before.
  function turnByTurn(pitch, height, radius, z0) {
    const n = Math.max(1, Math.ceil(height / pitch - 0.01));
    const edges = [];
    for (let k = 0; k < n; k++) {
      const rise = k < n - 1 ? pitch : height - k * pitch;
      edges.push(...helixOf(pitch, rise, [0, 0, z0 + k * pitch], [0, 0, 1], radius).edges);
    }
    return r.assembleWire(edges);
  }

  // A threaded rod, as a bolt's: PanPhy3D's own thread (a point-out triangle coil with its middle
  // filled) or, iso, an ISO metric one (threadProfile in geom.js). clear grows it that much all over
  // (the gap a nut cut with it leaves round a rod of the same sizes), and a negative one shrinks
  // it (a rod for a metal nut): the outline moves square to itself, so PanPhy3D's thread's tip
  // moves out by clear * √2. Merging a fine thread swept along a helix with a post fails in the
  // kernel, so the rod is its cross-section twisted once round per pitch on the way up instead:
  // as far from the axis at each angle as the thread reaches at that height, round where it is
  // flat and a spiral where it slopes. One twisted face many turns long is meshed far too
  // finely, so the rod is a turn at a time, sewn into one solid.
  function threadedRod({ dia, wire = 0, pitch, turns, clear = 0, iso = false }) {
    const profile = threadProfile({ dia, wire, pitch, iso, grow: clear });
    if (!(pitch > 0) || !(profile.low > 0) || !(turns > 0) || (!iso && (!(wire < pitch) || !(clear >= 0)))) throw new Error('BAD_COIL');
    const reach = (a) => profile.reach((a / TAU) * pitch);
    const at = (a) => [reach(a) * Math.cos(a), reach(a) * Math.sin(a), 0];
    const angles = profile.breaks.map((u) => (u / pitch) * TAU);
    const pieces = angles.slice(1).map((a1, i) => [angles[i], a1]);
    const flat = ([a0, a1]) => Math.abs(reach((a0 + a1) / 2) - reach(a0 + (a1 - a0) * 1e-6)) < 1e-9;
    const spiral = (a0, a1) => r.makeBSplineApproximation(Array.from({ length: 25 }, (_, i) => at(a0 + ((a1 - a0) * i) / 24)));
    // The same curves for drawing the rod's sides (see sweep.js).
    const drawn = (a0, a1) => curveOf(Math.max(2, Math.ceil(((a1 - a0) / TAU) * stepsRound(profile.high))), (t) => at(a0 + (a1 - a0) * t));
    const curves = pieces.map(([a0, a1]) => drawn(a0, a1));
    const section = () => r.assembleWire(pieces.map(([a0, a1]) => (flat([a0, a1]) ? r.makeThreePointArc(at(a0), at((a0 + a1) / 2), at(a1)) : spiral(a0, a1))));
    return twisted(section, curves, pitch, turns);
  }

  // A round block dia across and h tall with a threaded hole down its middle, as a nut: a threaded
  // rod of the same thread, wire and pitch grown by clear, cut out of it. The rod runs a pitch
  // past each face, so no face of it lies on the block's. The wall left round the thread's tips
  // must be at least MIN_WALL thick.
  function tapped({ dia, h, thread, wire, pitch, clear = 0, iso = false }) {
    if (!(h > 0) || !(clear >= 0) || !(dia / 2 - threadProfile({ dia: thread, wire, pitch, iso, grow: clear }).high >= MIN_WALL)) throw new Error('BAD_THREAD');
    const rod = threadedRod({ dia: thread, wire, pitch, turns: h / pitch + 2, clear, iso }).translateZ(-pitch);
    kernel.swept = null;
    return sound(tidy(r.makeCylinder(dia / 2, h).cut(rod)));
  }

  // A cross-section (section() makes its wire on z = 0) twisted once round for each lead it rises,
  // turns times. One twisted face many turns long is meshed far too finely, so the solid is a turn
  // at a time, sewn into one. curves: the section's edges, for drawing its sides (see sweep.js).
  function twisted(section, curves, lead, turns) {
    const whole = Math.floor(turns + 1e-9);
    const part = turns - whole > 1e-6 ? turns - whole : 0;
    const pieces = [];
    const turn = whole && twistSweep(section(), 360, [0, 0, 0], [0, 0, lead], 1, Infinity);
    for (let k = 0; k < whole; k++) pieces.push(turn.clone().translate([0, 0, k * lead]));
    if (part) pieces.push(twistSweep(section(), 360 * part, [0, 0, 0], [0, 0, lead * part], 1, Infinity).translate([0, 0, whole * lead]));
    // Each piece's sides, the first one's bottom and the last one's top.
    const faces = [];
    pieces.forEach((piece, i) => {
      for (const face of piece.faces) {
        if (String(face.geomType) !== 'PLANE') faces.push(face);
        else if (Math.abs(face.center.z - i * lead) < TIGHT ? i === 0 : i === pieces.length - 1) faces.push(face);
      }
    });
    const solid = sound(tidy(welded(faces)));
    const spans = Array.from({ length: whole }, (_, i) => [i * TAU, (i + 1) * TAU]);
    if (part) spans.push([whole * TAU, turns * TAU]);
    kernel.swept = { k: lead / TAU, dir: 1, curves, spans, unweighed: true };
    return solid;
  }

  // A hole of diameter bore down the z axis, through a solid h tall; none for a bore of 0.
  const bored = (solid, bore, h) => (bore > 0 ? solid.cut(r.makeCylinder(bore / 2, h + 2, [0, 0, -1])) : solid);

  // A spur gear of `teeth` teeth of module m, h thick, centered on the z axis and standing on
  // z = 0, with a tooth along +x. Its sides are involutes of the base circle, joined to the root
  // circle by a straight line where that is the smaller, cut back where a mate's tip needs it. bore: a hole through its middle.
  function spurGear({ teeth, module: m, h, bore }) {
    const z = Math.round(teeth);
    const pitch = (m * z) / 2;
    const base = pitch * Math.cos(PRESSURE_ANGLE);
    const root = pitch - 1.25 * m;
    if (!(z >= 6 && z <= 300) || !(m > 0) || !(h > 0) || !(root > 0) || !(bore >= 0) || !(bore / 2 < root - 0.5)) throw new Error('BAD_GEAR');
    // Half a tooth's angle at radius rr: from its middle out to its side.
    const half = (Math.PI * m / 2 - BACKLASH) / 2 / pitch + involute(PRESSURE_ANGLE);
    const halfAt = (rr) => half - involute(Math.acos(Math.min(1, base / rr)));
    // A tooth with a sharp tip is cut back to where it is still 0.2 m wide.
    let tip = pitch + m;
    while (halfAt(tip) * tip < 0.1 * m && tip > pitch) tip -= 0.01 * m;
    const low = Math.max(base, root);
    const step = (2 * Math.PI) / z;
    if (!(halfAt(low) < step / 2)) throw new Error('BAD_GEAR');
    const polar = (rr, a) => [rr * Math.cos(a), rr * Math.sin(a), 0];
    // A side from the root out: the line, the cut, what is left of the line, and the involute.
    const cut = root < low ? undercut(m, z, root, halfAt) : null;
    const [inner, outer] = cut ? [cut[cut.length - 1][0], cut[0][0]] : [low, low];
    const foot = Math.max(low, outer);
    const along = (from, to, at) => Array.from({ length: 12 }, (_, i) => { const rr = from + ((to - from) * i) / 11; return [rr, at(rr)]; });
    const cutAt = (rr) => (rr === inner || rr === outer ? halfAt(Math.max(rr, low)) : cut.find((p) => p[0] <= rr)[1]);
    const pieces = [
      ...(root < inner ? [[[root, halfAt(low)], [inner, halfAt(low)]]] : []),
      ...(cut ? [along(inner, outer, cutAt)] : []),
      ...(outer < foot ? [[[outer, halfAt(low)], [foot, halfAt(low)]]] : []),
      along(foot, tip, halfAt)
    ];
    const side = (c, sign) => {
      const edges = pieces.map((piece) => {
        const pts = piece.map(([rr, half]) => polar(rr, c + sign * half));
        if (sign > 0) pts.reverse();
        return pts.length === 2 ? lineEdge(...pts) : r.makeBSplineApproximation(pts);
      });
      return sign < 0 ? edges : edges.reverse();
    };
    const edges = [];
    for (let i = 0; i < z; i++) {
      const c = i * step;
      edges.push(...side(c, -1));
      edges.push(r.makeThreePointArc(polar(tip, c - halfAt(tip)), polar(tip, c), polar(tip, c + halfAt(tip))));
      edges.push(...side(c, 1));
      edges.push(r.makeThreePointArc(polar(root, c + halfAt(low)), polar(root, c + step / 2), polar(root, c + step - halfAt(low))));
    }
    const solid = prismOn(r.makeFace(r.assembleWire(edges)), new r.Vector([0, 0, h]));
    return sound(tidy(bored(solid, bore, h)));
  }

  // A rack: `teeth` straight teeth of module m along x, centered on the origin, w wide in y and h
  // tall to the tips of its teeth, standing on z = 0. It ends half a gap past its end teeth.
  function rack({ teeth, module: m, w, h }) {
    const n = Math.round(teeth);
    const step = Math.PI * m;
    const line = h - m; // the pitch line
    const foot = line - 1.25 * m;
    if (!(n >= 1 && n <= 500) || !(m > 0) || !(w > 0) || !(foot >= 0.5)) throw new Error('BAD_GEAR');
    const slope = Math.tan(PRESSURE_ANGLE);
    const halfAt = (zz) => (step / 2 - BACKLASH) / 2 - (zz - line) * slope;
    const length = n * step;
    const pts = [[length / 2, 0], [length / 2, foot]];
    for (let i = n - 1; i >= 0; i--) {
      const c = -length / 2 + step / 2 + i * step;
      pts.push([c + halfAt(foot), foot], [c + halfAt(h), h], [c - halfAt(h), h], [c - halfAt(foot), foot]);
    }
    pts.push([-length / 2, foot], [-length / 2, 0]);
    const corners = pts.map(([x, zz]) => [x, -w / 2, zz]);
    const wire = r.assembleWire(corners.map((corner, i) => lineEdge(corner, corners[(i + 1) % corners.length])));
    return sound(tidy(prismOn(r.makeFace(wire), new r.Vector([0, w, 0]))));
  }

  // A worm: the rack's tooth wound round the z axis, `starts` threads at once, so it meshes with a
  // gear of the same module. dia across the tips of its thread, length long, standing on z = 0. Its
  // cross-section, twisted once round for each lead, is out to the thread where the thread is and
  // round where it is not: arcs, and the sides between them, which are spirals.
  function worm({ module: m, starts, dia, length, bore }) {
    const n = Math.round(starts);
    const step = Math.PI * m;
    const lead = n * step;
    const tip = dia / 2;
    const line = tip - m;
    const root = line - 1.25 * m;
    if (!(n >= 1 && n <= 6) || !(m > 0) || !(length > 0) || !(root > 0) || !(bore >= 0) || !(bore / 2 < root - 0.5)) throw new Error('BAD_GEAR');
    const slope = Math.tan(PRESSURE_ANGLE);
    const halfAt = (rr) => (step / 2 - BACKLASH) / 2 - (rr - line) * slope;
    // Where the thread's sides begin and end along one pitch, from the middle of a gap.
    const u = [step / 2 - halfAt(root), step / 2 - halfAt(tip), step / 2 + halfAt(tip), step / 2 + halfAt(root)];
    const angle = (along) => (along / lead) * TAU; // the angle at which the section is that far along
    const reach = (a) => {
      const along = ((((a / TAU) * lead) % step) + step) % step;
      if (along <= u[0] || along >= u[3]) return root;
      if (along >= u[1] && along <= u[2]) return tip;
      return along < u[1] ? root + ((along - u[0]) / (u[1] - u[0])) * (tip - root) : tip - ((along - u[2]) / (u[3] - u[2])) * (tip - root);
    };
    const at = (a) => [reach(a) * Math.cos(a), reach(a) * Math.sin(a), 0];
    // One start's pieces, as angles: the gap before it, its rising side, its tip and its falling side.
    const pieces = [];
    for (let k = 0; k < n; k++) {
      const a0 = (k * TAU) / n;
      const [b0, b1, b2, b3] = u.map((along) => a0 + angle(along));
      pieces.push(['arc', a0 - angle(step - u[3]), b0], ['side', b0, b1], ['arc', b1, b2], ['side', b2, b3]);
    }
    // The first gap begins before 0: the section starts with it all the same.
    const section = () => r.assembleWire(pieces.map(([kind, a0, a1]) => {
      if (kind === 'side') return r.makeBSplineApproximation(Array.from({ length: 13 }, (_, i) => at(a0 + ((a1 - a0) * i) / 12)));
      const rr = reach((a0 + a1) / 2);
      return r.makeThreePointArc([rr * Math.cos(a0), rr * Math.sin(a0), 0], [rr * Math.cos((a0 + a1) / 2), rr * Math.sin((a0 + a1) / 2), 0], [rr * Math.cos(a1), rr * Math.sin(a1), 0]);
    }));
    const curves = pieces.map(([kind, a0, a1]) => {
      const rr = kind === 'arc' ? reach((a0 + a1) / 2) : 0;
      const point = kind === 'arc' ? (t) => { const a = a0 + (a1 - a0) * t; return [rr * Math.cos(a), rr * Math.sin(a), 0]; } : (t) => at(a0 + (a1 - a0) * t);
      return curveOf(kind === 'arc' ? Math.max(2, Math.ceil(((a1 - a0) / TAU) * stepsRound(rr))) : 12, point);
    });
    const solid = twisted(section, curves, lead, length / lead);
    return bore > 0 ? sound(tidy(bored(solid, bore, length))) : solid;
  }

  // One leaf of a hinge (see hinge.js), standing on z = 0 with the axis over the x axis. Each knuckle
  // is one outline, round over the axis and running straight into the leaf or down to the wall at
  // 45°, since a round knuckle merged with a flat arm would only touch it along a line.
  const WALL_LAP = 0.05; // mm a bracket reaches into its wall, so that merging them never meets a gap
  function hingeLeaf(p) {
    if (!(p.length > 0) || !(p.clear > 0) || !(p.knuckles >= 2) || !(p.wall || (p.leaf > 0 && p.thick > 0)) || hingeIssue(p)) throw new Error('BAD_HINGE');
    const { r: radius, c, reach, deep, up, cone, socket, tip, knuckles } = hingeOf(p);
    const way = p.side ? 1 : -1;
    const at = (x, y, z) => [x, way * y, z + up];
    // The outline of a knuckle at x, from the leaf's side over the top and back.
    const outline = (x) => {
      const on = (degrees) => at(x, radius * Math.cos((degrees * Math.PI) / 180), radius * Math.sin((degrees * Math.PI) / 180));
      const wall = reach + WALL_LAP;
      const low = p.thick - radius; // the leaf's upper side, from the axis
      const first = p.wall ? 0 : Math.asin(low / radius) * (180 / Math.PI);
      const last = p.wall ? 225 : 270;
      // A bracket also fills the corner that a rounded or beveled edge leaves at the top of the wall.
      const side = !p.wall ? [at(x, reach, -radius), at(x, reach, low)]
        : [at(x, wall, -deep - WALL_LAP), ...(p.lift > 0 ? [at(x, wall, -p.lift), at(x, wall + p.inset, 0)] : [at(x, wall, 0)])];
      const line = [on(last), ...side, on(first)];
      return r.assembleWire([r.makeThreePointArc(on(first), on((first + last) / 2), on(last)), ...line.slice(1).map((to, i) => lineEdge(line[i], to))]);
    };
    // A cone about the axis, from its base at x, cut off at the tip.
    const spike = (x, base) => {
      const corners = [[x, 0], [x, base], [x + base - tip, tip], [x + base - tip, 0]].map(([along, out]) => at(along, 0, out));
      const wire = r.assembleWire(corners.map((corner, i) => lineEdge(corner, corners[(i + 1) % 4])));
      return r.revolution(r.makeFace(wire), at(0, 0, 0), [1, 0, 0], 360);
    };
    const parts = knuckles.filter((one) => one.side === p.side).map((one) => {
      let solid = prismOn(r.makeFace(outline(one.x0)), new r.Vector([one.x1 - one.x0, 0, 0]));
      if (one.cone) solid = solid.fuse(spike(one.x1, cone));
      return one.socket ? solid.cut(spike(one.x0, socket)) : solid;
    });
    if (p.wall) return sound(parts.length > 1 ? compoundOf(parts) : tidy(parts[0]));
    const plate = r.makeBaseBox(p.length, p.leaf, p.thick).translate([0, way * (reach + p.leaf / 2), 0]);
    return sound(tidy(parts.reduce((all, one) => all.fuse(one), plate)));
  }

  // Text standing on z = 0, reading along +x, centered on the origin in x and y: size is the
  // height of a capital letter in millimeters, h the height of the letters.
  // font: the name of a font added with the font operation; the built-in one by default.
  function lettering({ text, size, h, font }) {
    hasLetters(text, font);
    const solid = compoundOf(r.textBlueprints(text, lettersIn(font, size)).sketchOnPlane('XY').sketches.map((one) => one.extrude(h)));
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
  // stretch of points that is a curve; the other points are corners joined by straight lines, or
  // by an arc where bulges has how far that side bows to the right of its way.
  function revolved({ pts, closed, smooth, runs, bulges, angle }) {
    const place = ([radius, z]) => [radius, 0, z];
    const line = (a, b) => {
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > TIGHT) edges.push(sideEdge(a, b, 0, place));
    };
    const first = pts[0];
    const last = pts[pts.length - 1];
    const edges = smooth ? [smoothCurve(pts.map(place), closed)] : openEdges({ pts, runs, bulges }, place);
    if (closed || Math.abs(first[1] - last[1]) < TIGHT) {
      if (!(closed && smooth)) line(last, first);
    } else {
      line(last, [0, last[1]]);
      line([0, last[1]], [0, first[1]]);
      line([0, first[1]], first);
    }
    const turn = Math.max(0.1, Math.min(360, angle));
    const wire = r.assembleWire(edges);
    const curves = curvesOf([wire]);
    const solid = r.revolution(r.makeFace(wire), [0, 0, 0], [0, 0, 1], turn);
    kernel.swept = { k: 0, dir: 1, curves, spans: [[0, (turn * Math.PI) / 180]] };
    // A curve fitted through points on the bed can dip a hair below it.
    const dip = boundsOf(solid)[0][2];
    return dip < 0 ? relocated(solid, [{ t: [0, 0, -dip] }]) : solid;
  }

  return { primitive, threadedRod, loadFont };
}
