/* PanPhy3D kernel: Shell, with the ways tried where the engine's own fails, and booleans that go
   on to other ways. Part of kernel-core.js. */

import { add, cross, dot, len, loopOrder, meshesApart, mul, sub, unit } from './geom.js?v=20261230a';
import { behindLayer, crossesItself, evenMesh, facetHollow, facetWalls, LIP, moveBehind, onTriangle } from './low-poly.js?v=20261230a';
import { openSides, uncollapsed } from './mesh-simplify.js?v=20261230a';
import { how, passed } from './kernel-engine.js?v=20261230a';
import { DISPLAY, EXACT_FACES, FREE_FACES, TIGHT, tuple } from './kernel-base.js?v=20261230a';
import { EXPORT } from './kernel-mesh.js?v=20261230a';

const DRAWN_FACES = [...FREE_FACES, 'EXTRUSION_SURFACE']; // the sides of a freehand drawing, pulled up straight too
const SHELL_SEARCH_MS = 40000; // how long ways of hollowing a solid with facets on some of its faces are tried (partShell)

export function shellParts(kernel) {
  const {
    r, lent, get, facePrism, prismOn, fresh, welded, meshVolume, shellsOf, facetedSize, facetedMesh, triples, patchOf, faceLowPoly, edgesRound, withFacets, joinedPatches,
    nearestOf, facetGroups, transformed, compoundOf, knotsAlong, sideSurface, weighed, weighedDrawn, scaleFor, lineEdge, isValid, atOnce, circleThrough, CORNER_NEAR, straightEdge, offsetWire,
    facePoints, loopWire, sewnShell, solidOfShells, boundsOf, shown, forget, partsOf, movedPoint, closedMesh, meshAt, normalBeside, roundOf, solidOf, unified, wallLoops, straightened, threadOf
  } = kernel;

  // A solid as walls of the given thickness inside its outer surface, open at one face, or null
  // where they cannot be made. The kernel first joins each inner face to its neighbors alone. That
  // fails where more than three faces meet at a corner, as on a solid with every edge chamfered,
  // so it then tries joining every inner face to every other. Any of these ways can give back walls
  // that are no closed solid, which are passed over like a failure. facets: the solid was made low
  // poly. The kernel's ways mostly fail there, after seconds at it, so one of flat faces alone has
  // only facetShell's walls; 'cut': it has been reshaped since, where they are worth trying after.
  // part: as partShell takes it, for a solid with some of its faces made low poly.
  function shelled(base, face, wall, facets = false, part = null) {
    const hinges = part ? [] : hingesOn(base);
    if (hinges.length) {
      const out = besideHinges(base, face, wall, facets, hinges);
      if (out || hinges.some((one) => one.out)) return out; // the ways below would hollow the knuckles too
    }
    if (!facets && !part && !hinges.length && tooThick(base, face, wall)) return null;
    const joined = [() => shellJoined(base, face, wall, false), () => shellJoined(base, face, wall, true)];
    const flat = facets && base.faces.every((one) => String(one.geomType) === 'PLANE');
    const ways = flat ? [() => facetShell(base, face, wall), ...(facets === 'cut' ? joined : [])] : [...(facets ? [] : [() => prismShell(base, face, wall)]), ...joined,
      () => flatShell(base, face, wall), () => sideShell(base, face, wall),
      () => cappedShell(base, face, wall, false), () => cappedShell(base, face, wall, true),
      () => cappedShell(base, face, wall, false, { join: 'GeomAbs_Intersection' })];
    // The end of a loft that is round where the other has corners: the kernel's ways mostly fail there, after
    // up to half a minute, so walls made of sections come first where those are as thick all over.
    if (String(base.faces[face].geomType) === 'PLANE' && base.faces.filter((one) => String(one.geomType) === 'BSPLINE_SURFACE').length > 1 && base.faces[face].edges.every((edge) => String(edge.geomType) !== 'LINE')) ways.unshift(() => sideShell(base, face, wall, true));
    // The kernel's ways fail on a turned side that comes to a point on the axis, after seconds at it.
    if (!facets && base.faces.some((one) => String(one.geomType) === 'REVOLUTION_SURFACE' && one.edges.some((edge) => r.getOC().BRep_Tool.Degenerated(edge.wrapped)))) ways.unshift(() => turnedShell(base, face, wall));
    if (roundedBy(base, wall)) {
      ways.push(() => cappedShell(base, face, wall, true, { past: OVERSHOOT }),
        () => cappedShell(base, face, wall, true, { join: 'GeomAbs_Intersection', past: OVERSHOOT }));
    }
    ways.push(() => unroundedShell(base, face, wall), () => cutOpenShell(base, face, wall));
    // A dome or a dish the kernel can seldom move in, and it can take most of a minute to say so: the hollow
    // of one is worked out from its triangles, the inside in flat facets. Only the ways that sometimes make
    // one, whose walls are then smooth inside, come before it: the first six, but for a dome over more than
    // three straight sides, where they make few and can take half a minute over those.
    const caps = (facets && !part) || flat ? [] : capsOf(part ? smoothOf(part.brep).smooth : base);
    if (caps.length && !part) {
      const kept = caps.some(({ raised, sides, straight }) => raised && straight && sides > 3) ? [] : ways.slice(0, 6);
      ways.splice(0, ways.length, ...kept, () => meshedShell(base, face, wall, true));
    }
    if (part) ways.splice(flat ? 1 : 0, ways.length, ...(caps.length ? [() => meshedShell(base, face, wall, true)] : []), () => partShell(base, face, wall, part));
    if (facets && (part || !flat)) ways.push(() => meshedShell(base, face, wall));
    // Last, for a few simple faces: where a ball or a post stands out of a solid by less than the wall, nothing
    // is left of it inside, and the kernel's ways fail. Tried on any other solid it only makes a refusal slow.
    if (!facets && !part && !caps.length && base.faces.length <= 40 && base.faces.every((one) => EXACT_FACES.includes(String(one.geomType))) && goesIn(base)) ways.push(() => meshedShell(base, face, wall, true));
    for (const way of ways) {
      const out = way();
      if (!out) continue;
      if (closedWalls(base, out) && opened(base, face, out) && !((facets || caps.length) && runsThrough(out)) && !(caps.length && undrawn(out))) return out;
      out.delete();
    }
    return null;
  }

  // Whether walls are open at the face: between sides that lean toward each other the hollow can end before it,
  // sealed in, and the solid look as it did. The face is then there as it was, or its opening lies below it.
  function opened(base, face, out) {
    const kind = String(base.faces[face].geomType);
    const [whole, middle] = [r.measureArea(base.faces[face]), tuple(base.faces[face].center)];
    const n = kind === 'PLANE' && unit(tuple(base.faces[face].normalAt()));
    const high = (p) => dot(sub(tuple(p), middle), n);
    // Only a face of its own kind can be it, and a flat one only where it faces the same way: that is quick to
    // tell, and the middle of a face is not.
    return !out.faces.some((one) => String(one.geomType) === kind && !(n && len(cross(unit(tuple(one.normalAt())), n)) > 1e-6)
      && ((len(sub(tuple(one.center), middle)) < 1e-4 && Math.abs(r.measureArea(one) - whole) < whole * 1e-6)
        || (n && Math.abs(high(one.center)) < 1e-4 && one.edges.some((edge) => Math.abs(high(edge.startPoint)) > 1e-3))));
  }

  // Whether something stands out of a solid, or a ball has been cut out of it: two of its faces then meet in
  // an inward corner, or a round face there bends inward, a ball's or a ring's. Told from the triangles shown.
  // Long thin ones on a surface that bends outward can rise a tenth of their width above the next.
  function goesIn(base) {
    const { positions: p, indices: t, faceOf } = meshAt(base.wrapped, DISPLAY, true);
    const at = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]];
    const name = (q) => q.map((x) => Math.round(x * 1e4)).join();
    const rounds = base.faces.map((one) => (['SPHERE', 'TORUS'].includes(String(one.geomType)) ? roundOf(one) : null));
    const met = new Map();
    for (let i = 0; i < t.length; i += 3) {
      const face = faceOf[i / 3];
      const corners = [0, 1, 2].map((k) => at(t[i + k]));
      const n = cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]));
      if (len(n) < 1e-9) continue;
      const round = rounds[face];
      if (round) {
        // The middle of the ball, or of the ring's tube here: in the open where the face bends inward.
        rounds[face] = null;
        const off = sub(corners[0], round.at);
        const middle = round.dir ? add(round.at, mul(unit(sub(off, mul(round.dir, dot(off, round.dir)))), round.size)) : round.at;
        if (dot(n, sub(middle, corners[0])) > 0) return true;
      }
      for (let k = 0; k < 3; k++) {
        const [a, b, c] = [0, 1, 2].map((j) => corners[(k + j) % 3]);
        const side = [name(a), name(b)].sort().join(' ');
        const other = met.get(side);
        if (!other) { met.set(side, { face, n: unit(n) }); continue; }
        if (other.face === face) continue;
        const along = unit(sub(b, a));
        const out = sub(sub(c, a), mul(along, dot(sub(c, a), along)));
        if (dot(other.n, out) > 0.3 * len(out)) return true;
      }
    }
    return false;
  }

  // Whether walls are plainly too thick: a hollow lies a wall or more from every face but the open one, and there
  // it ends, so where no point of that face is so far from the others there can be none. The ways above can
  // take ten seconds to find that out. A chamfer or a round edge along the open face is not counted, nor is a
  // side that rises from it, as the hollow can come nearer to those. Asked of the triangles shown, which lie
  // within 0.05 mm of the faces.
  const THICK_ASKS = 4e5; // triangles measured to at the most, in a tenth of a second: a solid of many is left to the ways above
  function tooThick(base, face, wall) {
    if (String(base.faces[face].geomType) !== 'PLANE') return false;
    const up = unit(tuple(base.faces[face].normalAt()));
    const rim = base.faces[face].edges;
    const top = dot(tuple(base.faces[face].center), up) + 1e-3;
    const uncounted = new Set(base.faces.flatMap((one, f) => {
      const shared = f === face ? null : rim.find((own) => one.edges.some((edge) => edge.isSame(own)));
      return shared && (dot(up, unit(tuple(one.normalAt(shared.pointAt(0.5))))) > 0.6 || one.edges.some((edge) => [0, 0.5, 1].some((t) => dot(tuple(edge.pointAt(t)), up) > top))) ? [f] : [];
    }));
    // In a post or a cone the hollow is gone where the wall reaches the axis. A hair past it, the kernel turns it inside out.
    const side = rim.length === 1 && String(rim[0].geomType) === 'CIRCLE' && base.faces.find((one, f) => f !== face && !uncounted.has(f) && one.edges.some((edge) => edge.isSame(rim[0])));
    if (side && ['CYLINDRE', 'CONE'].includes(String(side.geomType)) && circleThrough(...[0.1, 0.4, 0.7].map((t) => tuple(rim[0].pointAt(t)))).radius < wall + 1e-6) return true;
    const { positions, indices, faceOf } = meshAt(base.wrapped, DISPLAY, true);
    const [open, others] = [[], []];
    for (let i = 0; i < indices.length; i += 3) if (!uncounted.has(faceOf[i / 3])) (faceOf[i / 3] === face ? open : others).push([0, 1, 2].map((k) => Array.from(positions.subarray(3 * indices[i + k], 3 * indices[i + k] + 3))));
    if (!open.length) return false;
    let left = THICK_ASKS;
    // A part of the open face: its middle, how far its corners are from there, and how far that is from the others.
    const partOf = (corners, near) => {
      const p = mul(add(add(...corners.slice(0, 2)), corners[2]), 1 / 3);
      const offs = near.map((one) => len(sub(onTriangle(p, ...one), p)));
      left -= near.length;
      return { corners, near, offs, reach: Math.max(...corners.map((q) => len(sub(q, p)))), off: offs.reduce((least, one) => Math.min(least, one), Infinity) };
    };
    const parts = [];
    // A part with a point far enough off settles it, so the furthest one off is looked into first.
    const enough = (part) => { if (part.off + part.reach >= wall - 0.1) parts.push(part); return part.off > wall - 0.1 || left < 0; };
    for (const corners of open) if (enough(partOf(corners, others))) return false;
    while (parts.length) {
      const [{ corners: [a, b, c], near, offs, off, reach }] = parts.splice(parts.reduce((best, one, k) => (one.off > parts[best].off ? k : best), 0), 1);
      // Only what is about as near as the nearest can be the nearest to a point of it.
      const nearest = near.filter((_, k) => offs[k] <= off + 2 * reach);
      const [ab, bc, ca] = [[a, b], [b, c], [c, a]].map(([q, s]) => mul(add(q, s), 0.5));
      for (const corners of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) if (enough(partOf(corners, nearest))) return false;
    }
    return true;
  }

  // The hinges merged with a solid, told by their knuckles, which are part of a cylinder with a cone, or
  // the socket for one, about the same axis: { at, dir, size (the radius), from, to (along the axis), out }.
  // out: the way from the wall a hinge is on to its axis, and wall how far that is, where it is on one.
  function hingesOn(base) {
    const faces = base.faces;
    // The engine does not hand over a cone's axis, so it is read from the circle round its wide end.
    const cones = faces.filter((one) => String(one.geomType) === 'CONE').flatMap((one) => {
      const rings = one.edges.filter((edge) => String(edge.geomType) === 'CIRCLE').map((edge) => circleThrough(...[0.1, 0.4, 0.7].map((t) => tuple(edge.pointAt(t))))).filter(Boolean);
      return rings.sort((a, b) => b.radius - a.radius).slice(0, 1);
    });
    const found = [];
    for (const one of cones.length ? faces : []) {
      const round = String(one.geomType) === 'CYLINDRE' && roundOf(one);
      if (!round) continue;
      const { at, dir, size } = round;
      const off = (p) => { const v = sub(p, at); return sub(v, mul(dir, dot(v, dir))); };
      if (!cones.some((cone) => len(cross(cone.axis, dir)) < 1e-5 && len(off(cone.center)) < 1e-4)) continue;
      const along = facePoints(one).map((p) => dot(sub(p, at), dir));
      const [from, to] = [Math.min(...along), Math.max(...along)];
      if (r.measureArea(one) > 0.97 * 2 * Math.PI * size * (to - from)) continue; // round all the way: no knuckle
      const same = found.find((other) => len(cross(other.dir, dir)) < 1e-6 && len(off(other.at)) < 1e-5 && Math.abs(other.size - size) < 1e-5);
      if (!same) {
        found.push({ at, dir, size, from, to });
        continue;
      }
      const shift = dot(sub(at, same.at), same.dir);
      const ends = [from, to].map((t) => shift + t * Math.sign(dot(dir, same.dir)));
      same.from = Math.min(same.from, ...ends);
      same.to = Math.max(same.to, ...ends);
    }
    for (const one of found) {
      for (const flat of faces) {
        if (String(flat.geomType) !== 'PLANE') continue;
        const n = unit(tuple(flat.normalAt()));
        const wall = dot(n, sub(one.at, tuple(flat.center)));
        if (Math.abs(dot(n, one.dir)) > 1e-6 || wall < one.size + 0.04 || wall > one.size + 1.01) continue; // as far off as a clearance can be
        const along = facePoints(flat).map((p) => dot(sub(p, one.at), one.dir));
        if (Math.min(...along) > one.to || Math.max(...along) < one.from) continue;
        Object.assign(one, { out: n, wall });
        break;
      }
    }
    return found;
  }

  // Walls of a solid that is hinged, with the hinge left whole: the solid without it is hollowed, or else
  // only what is straight behind the open face, and that hollow is taken out of the solid itself.
  function besideHinges(base, face, wall, facets, hinges) {
    const made = [];
    const keep = (shape) => (made.push(shape), shape);
    const open = base.faces[face];
    if (String(open.geomType) !== 'PLANE') return null;
    const [n, at] = [unit(tuple(open.normalAt())), tuple(open.center)];
    const joined = (shape) => keep(unified(r.deserializeShape(shape.serialize()))); // on a copy: it can spoil the shape it is given
    const bare = () => {
      if (hinges.some((one) => !one.out)) return null;
      return joined(keep(atOnce('BRepAlgoAPI_Cut', base, hinges.map(({ at: middle, dir, size, from, to, out, wall: gap }) => {
        const [deep, up] = [gap + size * Math.SQRT2 + 0.1, cross(out, dir)];
        const corner = (t, h) => add(add(add(middle, mul(out, -gap)), mul(dir, t)), mul(up, h));
        return keep(facePrism(keep(r.makeFace(loopWire([corner(from, -deep), corner(to, -deep), corner(to, deep), corner(from, deep)]))), mul(out, gap + size + 0.1)));
      }))));
    };
    const behind = () => {
      const [low, high] = base.boundingBox.bounds;
      return joined(keep(atOnce('BRepAlgoAPI_Common', base, [keep(facePrism(open, mul(n, -2 * len(sub(high, low)))))])));
    };
    try {
      for (const way of [bare, behind]) {
        try {
          const plain = way();
          if (!plain) continue;
          // The solid with the open face, or what is left of it.
          const solids = plain.solids.map((one) => ({ one, f: one.faces.findIndex((other) => String(other.geomType) === 'PLANE' && dot(unit(tuple(other.normalAt())), n) > 1 - 1e-9
            && Math.abs(dot(n, sub(tuple(other.center), at))) < 1e-6 && r.measureDistanceBetween(other, open) < 1e-6) })).filter(({ f }) => f >= 0);
          if (solids.length !== 1) continue;
          const [{ one, f }] = solids;
          const quick = facets ? null : prismShell(one, f, wall, base);
          if (quick && closedWalls(base, quick)) return quick;
          quick?.delete();
          const walls = shelled(one, f, wall, facets && 'cut');
          if (!walls) continue;
          const hollow = keep(atOnce('BRepAlgoAPI_Cut', one, [keep(walls)]));
          const out = atOnce('BRepAlgoAPI_Cut', base, [hollow]);
          const lost = weighedDrawn(one) - weighedDrawn(walls);
          if (out.solids.length === 1 && Math.abs(weighedDrawn(base) - weighedDrawn(out) - lost) < 3e-3 * weighedDrawn(base) && closedWalls(base, out)) return out;
          out.delete();
        } catch { /* the next */ }
      }
      return null;
    } finally {
      for (const one of made) one.delete();
    }
  }

  // The domes and dishes of a solid (dome in kernel-core.js): where free faces that close up to a point meet,
  // or to a top too small to see, which some outlines have instead, as { sides, raised, straight }: how many
  // do, whether it stands out of the solid or goes into it, and whether its outline has straight sides.
  function capsOf(base) {
    const oc = r.getOC();
    const caps = [];
    for (const face of base.faces) {
      if (!FREE_FACES.includes(String(face.geomType))) continue;
      const edges = face.edges.map((edge) => ({ edge, length: oc.BRep_Tool.Degenerated(edge.wrapped) ? 0 : edge.length }));
      const longest = Math.max(...edges.map(({ length }) => length));
      const tip = edges.find(({ length }) => length < 0.01 * longest);
      if (!tip) continue;
      const at = tuple(tip.edge.startPoint);
      const rim = edges.filter((one) => one !== tip).flatMap(({ edge }) => [0, 0.5, 1].map((s) => tuple(edge.pointAt(s))));
      const way = sub(at, mul(rim.reduce(add, [0, 0, 0]), 1 / rim.length));
      let cap = caps.find((one) => len(sub(one.at, at)) < 0.02 * longest);
      if (!cap) caps.push(cap = { at, sides: 0, way: [0, 0, 0], out: [0, 0, 0], straight: true });
      // Up to the point and out of the solid, over all of its sides: what each leans to one side goes.
      cap.sides++;
      cap.way = add(cap.way, way);
      const away = (p) => len(sub(tuple(p), at)) > 0.02 * longest;
      cap.straight &&= edges.every(({ edge }) => !away(edge.startPoint) || !away(edge.endPoint) || straightEdge(edge));
      cap.out = edges.reduce((sum, { edge, length }) => (length > 0.5 * longest ? add(sum, unit(normalBeside(edge, face))) : sum), cap.out);
    }
    return caps.map(({ sides, way, out, straight }) => ({ sides, raised: dot(way, out) > 0, straight }));
  }

  // Walls of a solid with only some of its faces made low poly, which the kernel can seldom offset:
  // too many facets meet at a corner. The smooth solid it was made of is hollowed instead, which is as
  // quick and as sure as it ever is, and its faces there are made facets: outside, those the solid has,
  // and inside one a wall behind each of those. part: { brep, only, k, steps, from }, as the solid's
  // prim has them, with the moves that put it where it is.
  function partShell(base, face, wall, part) {
    const { brep, k = 1, steps, from, only } = part;
    const thick = wall / k;
    const open = from[face];
    if (!(open >= 0) || Object.values(only).some((one) => !one?.p)) return null;
    const { smooth, sides } = smoothOf(brep);
    if (smooth.solids.length > 1) return null;
    const given = new Map(Object.entries(only).map(([f, one]) => [Number(f), patchOf(one)]));
    const faceted = given.has(open);
    const home = (shape) => { const grown = k === 1 ? shape : shape.scale(k, [0, 0, 0]); return steps.length ? transformed(grown, steps) : grown; };
    // What is outside, without the face left open: the facets, and the faces that stay.
    const outer = [...given.values()].flatMap(({ P, F }) => F.map((t) => ({ corners: t.map((v) => P[v]) })))
      .concat(sides.filter((one) => !given.has(one.face) && one.face !== open));
    const mouth = faceted ? [] : sides.filter((one) => one.face === open);
    const faces = smooth.faces;
    // Opened at a facet, it is moved in whole, or hollowed by way of a flat face, which is closed again.
    const ways = faceted ? [-1, ...faces.flatMap((one, f) => (String(one.geomType) === 'PLANE' ? [f] : [])).sort((a, b) => r.measureArea(faces[b]) - r.measureArea(faces[a])).slice(0, 3)] : [open];
    // How far the sides of the facets on their rim are behind the curved faces past it: the walls of
    // those faces are that much thicker, to be as thick as asked there too.
    const lacking = (() => {
      const { placed, faceOf, rim } = joinedPatches(given);
      const round = edgesRound(faces, new Set(given.keys())).flatMap((one) => {
        const past = [...one.on].find((g) => !given.has(g));
        return past === undefined || one.straight || String(faces[past].geomType) === 'PLANE' ? [] : [{ ...one, past, own: sides.filter(({ face }) => face === past) }];
      });
      let most = 0;
      for (const { f, a, b } of rim) {
        const middle = mul(add(placed[a], placed[b]), 0.5);
        for (const { on, nearest, own } of round) {
          if (!on.has(faceOf[f]) || nearest(placed[a]).off > CORNER_NEAR * 10 || nearest(placed[b]).off > CORNER_NEAR * 10) continue;
          most = Math.max(most, own.reduce((least, one) => (one.low.some((x, k) => x - middle[k] > least || middle[k] - one.high[k] > least) ? least : Math.min(least, apartFrom(middle, one.corners))), Infinity));
        }
      }
      return most;
    })();
    const cutOut = (hollow) => {
      const out = atOnce('BRepAlgoAPI_Cut', base, [home(hollow)]);
      if (out.solids.length !== 1) throw new Error('FAILED');
      if (!faceted) return out;
      // As wide a lip as the walls are thick, or a narrow one at a facet too small for that.
      try { return openedAt(out, base, face, wall, 1); } catch { return openedAt(out, base, face, wall, LIP); }
    };
    // With facets inside right behind those outside: on the walls of the smooth solid, or else on the
    // hollow in them, which is cut out of this solid. Where walls come out too thin, as beside an edge
    // that bows past the straight sides of the facets there, they are made thicker all over by what they
    // lack, up to most times as thick as asked.
    // anew: those inside are laid out by themselves, where the ones right behind those outside came
    // out far too thin (thin), as long ones can beside a hole.
    let thin = false;
    const done = new Map(); // what each try came to: some are the first of more than one way
    const until = performance.now() + SHELL_SEARCH_MS;
    const late = () => performance.now() > until;
    // The smooth solid's hollow. One of a domed solid can take the kernel a quarter of a minute to fail
    // at, so where that fails, one for next to the same walls is not tried either.
    const none = new Map(); // a way -> the thickness it failed at
    const hollowOf = (way, by) => {
      if (Math.abs((none.get(way) ?? Infinity) - by) < 0.1 * thick) return null;
      let hollow = null;
      try { hollow = hollowIn(smooth, way, by, faceted); } catch { /* none */ }
      if (!hollow) none.set(way, by);
      return hollow;
    };
    const faceting = (way, whole, most, anew = false) => {
      if (anew && !thin) return null;
      let best = null;
      for (let i = 0, by = thick + lacking; i < 4 && by < most * thick + lacking && !(i && late()); i++) {
        const name = `${way},${whole},${by},${anew}`;
        let one = done.get(name) || null;
        if (!done.has(name)) try {
          const hollow = whole ? quickWalls(smooth, way, by) : hollowOf(way, by);
          one = hollow && hollowFacets(hollow, smooth, sides, given, { open: faceted ? -1 : open, thick, by, flip: whole, outer, mouth, anew });
        } catch { /* no walls like that */ }
        done.set(name, one);
        if (!one) break;
        if (one.behind && one.least < 0.6 * thick) thin = true;
        if (!best || one.least > best.least) best = one;
        if (best.least > 0.95 * thick) break;
        by += 1.05 * (thick - one.least);
      }
      return best && best.least > 0.93 * thick ? (whole ? home(best.make()) : cutOut(best.make())) : null;
    };
    // Where that would make them far thicker: the smooth solid's hollow less all that is within a wall
    // behind the facets. Where they bulge out past the curve, its own curved side shows between them.
    const clearing = (way) => {
      const hollow = hollowOf(way, thick);
      const { placed, F } = joinedPatches(given);
      const layer = hollow && behindLayer({ P: placed, F }, thick, 4 * thick);
      if (!layer) return null;
      const clip = withFacets(smooth, given).solid;
      const left = atOnce('BRepAlgoAPI_Cut', atOnce('BRepAlgoAPI_Common', hollow, [clip]), [solidOf(layer, true)]);
      const [own, ...more] = left.solids.sort((a, b) => r.measureVolume(b) - r.measureVolume(a));
      if (!own || more.some((one) => r.measureVolume(one) > 1e-3 * r.measureVolume(own)) || thinnest(outer, trianglesBy(own), mouth, 1.5 * thick) < 0.93 * thick) return null;
      return cutOut(own);
    };
    const kinds = faceted ? [false] : [true, false];
    for (const way of ways) {
      for (const go of [...kinds.map((whole) => () => faceting(way, whole, 1.4)), ...kinds.map((whole) => () => faceting(way, whole, 1.4, true)),
        () => clearing(way), ...kinds.map((whole) => () => faceting(way, whole, 3)), ...kinds.map((whole) => () => faceting(way, whole, 3, true))]) {
        if (late()) return null;
        try {
          const out = go();
          if (out) return out;
        } catch { /* the next */ }
      }
    }
    return null;
  }

  // The smooth solid behind a low-poly one, from its BREP text, and its triangles (trianglesBy). The last
  // is kept, since walls of it are often tried one after another.
  let lastSmooth = null;
  function smoothOf(brep) {
    if (lastSmooth?.brep === brep) return lastSmooth;
    lastSmooth?.smooth.delete();
    const smooth = r.deserializeShape(brep);
    lastSmooth = { brep, smooth, sides: trianglesBy(smooth) };
    return lastSmooth;
  }

  // Which face of a solid (sides, its triangles) each face of its walls, or of its hollow, belongs to:
  // { face, inside }, inside: it is the wall's inner side, and not that face itself.
  function facesOfWalls(walls, sides, by) {
    const asked = new Map();
    for (const { face, corners } of trianglesBy(walls)) {
      if (!asked.has(face)) asked.set(face, []);
      asked.get(face).push(corners);
    }
    return walls.faces.map((_, f) => {
      const list = asked.get(f) || [];
      const votes = new Map();
      // Some triangles of each face say as much as all of them.
      list.filter((_, i) => i % Math.ceil(list.length / 9) === 0).forEach(([a, b, c]) => {
        const middle = mul(add(add(a, b), c), 1 / 3);
        let [best, least] = [-1, Infinity];
        for (const { face, corners, low, high } of sides) {
          if ([0, 1, 2].some((k) => low[k] - middle[k] > least || middle[k] - high[k] > least)) continue;
          const d = apartFrom(middle, corners);
          if (d < least) [best, least] = [face, d];
        }
        const name = `${best},${least > 0.4 * by}`;
        votes.set(name, (votes.get(name) || 0) + len(cross(sub(b, a), sub(c, a))));
      });
      const [name] = [...votes].reduce((x, y) => (y[1] > x[1] ? y : x), ['-1,false', 0]);
      const [face, inside] = name.split(',');
      return { face: Number(face), inside: inside === 'true' };
    });
  }

  // Walls of a smooth solid (or, with flip false, its hollow), by thick, with facets on those of its
  // faces that have them (given, a Map to { P, F }): { least, behind, make() }, how thin the walls then are
  // anywhere (to outer, its triangles outside, but near mouth, the opening), whether the facets inside
  // are those right behind the ones outside (they are not with anew, or where none can be), and the solid.
  function hollowFacets(walls, smooth, sides, given, { open, thick, by, flip, outer, mouth, anew = false }) {
    const is = facesOfWalls(walls, sides, by);
    // Round an edge that goes in, the walls' inner side has a face of its own: the larger is the one behind.
    const place = (face, inside) => {
      const all = is.flatMap((one, f) => (one.face === face && one.inside === inside ? [f] : []));
      return all.length > 1 && inside ? all.reduce((a, b) => (r.measureArea(walls.faces[b]) > r.measureArea(walls.faces[a]) ? b : a)) : all.length === 1 ? all[0] : all.length ? -2 : -1;
    };
    const patches = new Map();
    for (const [face, patch] of given) {
      if (!flip) break;
      const at = place(face, false);
      if (at < 0) throw new Error('FAILED');
      patches.set(at, patch);
    }
    const within = new Map([...given.keys()].map((face) => [face, place(face, true)]));
    const inner = [...given].filter(([face]) => within.get(face) >= 0); // a round smaller than the wall has no inner side
    const flat = walls.faces.map((face) => String(face.geomType) === 'PLANE');
    let made = new Map();
    let behind = !anew;
    if (inner.length) try {
      if (anew) throw new Error('FAILED');
      made = facetsBehind(walls, smooth, sides, new Map(inner), place, { open, thick, by, flip });
      for (const [face, patch] of made) patches.set(within.get(face), patch);
      withinCheck(made);
    } catch {
      // About as many as outside, laid out anew.
      behind = false;
      for (const [face] of inner) patches.delete(within.get(face));
      const size = facetedSize(walls);
      made = new Map();
      for (const [face, { P, F }] of inner) {
        const count = facetGroups(P, F, F.map(() => face), new Set()).length;
        const one = faceLowPoly(walls, size, within.get(face), count, patches, true);
        patches.set(within.get(face), one.patch);
        made.set(face, one.patch);
      }
    }
    // Flat faces beside the facets get their outline from them.
    const rest = trianglesBy(walls).filter(({ face }) => (flip ? is[face].inside : is[face].face !== open) && !patches.has(face) && !flat[face]);
    const facets = [...made.values()].flatMap(({ P, F }) => F.map((t) => ({ corners: t.map((v) => P[v]) })));
    const inside = [...facets, ...rest];
    let least = thinnest(outer, inside, mouth, 1.5 * by);
    // Walls made thicker are so down the sides of the opening too, where steep facets outside can come
    // near the foot of those: thinner than the rest they may be there, but no less than half.
    const lip = by > 1.05 * thick ? thinnest(outer, inside, mouth, 1.5 * thick) : least;
    if (lip < 0.5 * thick) least = lip;
    if (!Number.isFinite(least)) throw new Error('FAILED');
    return { least, behind, make: () => withFacets(walls, patches).solid };
  }
  // Facets that go through one another are none.
  function withinCheck(made) {
    const { placed, F } = joinedPatches(made);
    if (crossesItself({ P: placed, F })) throw new Error('FAILED');
  }

  // The facets inside a wall behind those outside (given, a Map of a face of the solid to them), as a Map
  // of the same: each in a plane a wall behind its own, so that their corners are where those planes
  // meet, and on the rim on the edge there of the walls' own inner side. place(face, inside): which
  // face of the walls that is. flip: the walls face the other way there, into the hollow.
  function facetsBehind(walls, smooth, sides, given, place, { open, thick, by, flip }) {
    const { placed, F, faceOf, rim } = joinedPatches(given);
    const N = F.map(([a, b, c]) => unit(cross(sub(placed[b], placed[a]), sub(placed[c], placed[a]))));
    const round = placed.map(() => []); // the planes a wall behind the facets round each corner
    const own = placed.map(() => new Set());
    F.forEach((t, i) => t.forEach((v) => {
      own[v].add(faceOf[i]);
      if (!round[v].some(({ n }) => dot(n, N[i]) > 1 - 1e-9)) round[v].push({ n: N[i], h: -thick });
    }));
    const faces = walls.faces;
    const flat = faces.map((face) => String(face.geomType) === 'PLANE');
    const normals = new Map(); // a flat face of the solid -> its way out
    const normalOfSide = (face) => { if (!normals.has(face)) normals.set(face, normalOf(sides.filter((one) => one.face === face))); return normals.get(face); };
    // What is past the rim at each corner: the faces of the solid there.
    const outside = edgesRound(smooth.faces, new Set(given.keys()));
    const past = placed.map(() => new Set());
    for (const { f, a, b } of rim) {
      const [p, q] = [placed[a], placed[b]];
      const middle = mul(add(p, q), 0.5);
      const found = outside.filter(({ on, least }) => on.has(faceOf[f]) && Math.max(least(p), least(q)) < CORNER_NEAR * 10).map((one) => ({ one, off: Math.max(one.nearest(p).off, one.nearest(q).off) })).filter(({ off }) => off < CORNER_NEAR * 10);
      if (!found.length) throw new Error('FAILED');
      const { one } = found.length === 1 ? found[0] : found.reduce((x, y) => (y.one.nearest(middle).off < x.one.nearest(middle).off ? y : x));
      const beyond = [...one.on].find((g) => g !== faceOf[f]);
      if (given.has(beyond)) throw new Error('FAILED'); // the two have other corners there
      for (const v of [a, b]) past[v].add(beyond);
    }
    const within = new Set([...given.keys()].map((face) => place(face, true)));
    const borders = edgesRound(faces, within);
    const behind = (face) => (face === open ? place(face, false) : place(face, true));
    const to = placed.map((p, v) => {
      const planes = round[v];
      const beyond = [...past[v]];
      const level = beyond.filter((g) => flat[behind(g)] && planes.every(({ n }) => dot(n, normalOfSide(g)) < 0.7));
      if (level.length === beyond.length) {
        const d = moveBehind(level.map((g) => ({ n: normalOfSide(g), h: g === open ? 0 : -by })), planes);
        if (d) return add(p, d);
        if (!beyond.length) throw new Error('FAILED');
      }
      // On the edge between the walls' inner sides, or where two of those meet.
      const near = add(p, moveBehind([], planes) || mul(planes[0].n, -thick));
      const there = beyond.map((g) => borders.filter(({ on }) => on.has(behind(g)) && [...own[v]].some((f) => on.has(place(f, true)))));
      // Where another face is between the two, it is on the edge of that.
      const any = borders.filter(({ on }) => [...own[v]].some((f) => on.has(place(f, true))) && ![...on].every((f) => within.has(f)));
      there.forEach((list, i) => { if (!list.length) there[i] = any; });
      if (!any.length) throw new Error('FAILED');
      if (there.length > 1) {
        const ends = there[0].flatMap(({ ends }) => ends).filter((q) => there.every((list) => list.some(({ ends }) => ends.some((e) => len(sub(e, q)) < 1e-4))));
        if (!ends.length) throw new Error('FAILED');
        return ends.reduce((x, y) => (len(sub(y, near)) < len(sub(x, near)) ? y : x));
      }
      return nearestOf(there[0], near).p;
    });
    // Walls too thick for a facet turn its inner one over: its corners then become one. One of the rim's
    // keeps its place there, and one where edges meet above all.
    const one = placed.map((_, v) => v);
    const fixed = (v) => (past[v].size > 1 ? 2 : past[v].size);
    const whole = (t) => new Set(t.map((v) => one[v])).size === 3;
    const turned = (t, i) => {
      if (!whole(t)) return false;
      const n = cross(sub(to[t[1]], to[t[0]]), sub(to[t[2]], to[t[0]]));
      return !(len(n) > 1e-7) || dot(unit(n), N[i]) < 0.6;
    };
    for (let turn = 0; F.some(turned); turn++) {
      if (turn === 12) throw new Error('FAILED');
      const joined = new Set();
      for (const t of F.filter(turned)) {
        // The shortest of its sides goes.
        const [a, b] = [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].filter(([x, y]) => one[x] !== one[y]).reduce((x, y) => (len(sub(to[y[0]], to[y[1]])) < len(sub(to[x[0]], to[x[1]])) ? y : x));
        const [x, y] = [one[a], one[b]];
        const most = (w) => Math.max(...one.flatMap((to, v) => (to === w ? [fixed(v)] : [])));
        const [keep, go] = most(x) >= most(y) ? [x, y] : [y, x];
        if (most(keep) === 2 && most(go) === 2) throw new Error('FAILED');
        one.forEach((w, v) => { if (w === go) one[v] = keep; });
        joined.add(keep);
      }
      for (const keep of new Set([...joined].map((v) => one[v]))) {
        const own = one.flatMap((w, v) => (w === keep ? [v] : []));
        const most = Math.max(...own.map(fixed));
        let at = to[own.find((v) => fixed(v) === most)];
        if (!most) {
          const middle = mul(own.reduce((sum, v) => add(sum, to[v]), [0, 0, 0]), 1 / own.length);
          const planes = own.flatMap((v) => round[v].map(({ n }) => ({ n, h: dot(n, sub(placed[v], middle)) - thick })));
          // Of planes that face the same way, the one furthest in.
          const d = moveBehind([], planes.sort((x, y) => x.h - y.h).filter((one, i) => planes.findIndex((other) => dot(other.n, one.n) > 1 - 1e-9) === i));
          if (!d) throw new Error('FAILED');
          at = add(middle, d);
        }
        for (const v of own) to[v] = at;
      }
    }
    const out = new Map();
    for (const face of given.keys()) {
      const mine = F.filter((t, i) => faceOf[i] === face && whole(t)).map((t) => t.map((v) => one[v]));
      const used = [...new Set(mine.flat())];
      const at = new Map(used.map((v, i) => [v, i]));
      out.set(face, { P: used.map((v) => to[v]), F: mine.map(([a, b, c]) => (flip ? [a, c, b] : [a, b, c]).map((v) => at.get(v))) });
    }
    return out;
  }

  // Walls of a smooth solid by the first way there is, if that comes to anything, or by any other.
  function quickWalls(solid, open, wall) {
    const out = shellJoined(solid, open, wall, false, true);
    // Walls that enclose far more than their faces come to at that thickness have lost some of the hollow.
    const most = 1.4 * wall * solid.faces.reduce((sum, one, f) => sum + (f === open ? 0 : r.measureArea(one)), 0);
    if (out && isValid(out) && r.measureVolume(out) < Math.min(most, r.measureVolume(solid) - 1e-6)) return out;
    return shelled(solid, open, wall);
  }

  // A solid with every face moved in by a wall; null where that cannot be made. Where a ball or the
  // like does not come out whole, it does with every inner face joined to every other.
  function movedIn(solid, wall) {
    const oc = r.getOC();
    for (const all of [false, true]) {
      const maker = new oc.BRepOffsetAPI_MakeOffsetShape();
      try {
        maker.PerformByJoin(solid.wrapped, -wall, 1e-3, oc.BRepOffset_Mode.BRepOffset_Skin, all, false, oc.GeomAbs_JoinType.GeomAbs_Arc, false);
        const out = maker.IsDone() ? fresh(maker.Shape()) : null;
        if (out?.solids.length === 1 && isValid(out)) return out;
        out?.delete();
      } catch { /* the other way */ } finally {
        maker.delete();
      }
    }
    return null;
  }

  // The hollow of a solid with walls that thick, open at a face, as a solid; closed: it stops a wall
  // behind that face, which is flat. open -1: there is no such face, and the whole solid is moved in.
  function hollowIn(solid, open, wall, closed) {
    if (open < 0) {
      const inner = movedIn(solid, wall);
      if (!inner) return null;
      // As far in as its faces come to at that thickness, or it has been turned inside out.
      const [whole, left] = [r.measureVolume(solid), r.measureVolume(inner)];
      return left > 0 && whole - left > 0.5 * Math.min(whole, wall * r.measureArea(solid)) && whole - left < 1.2 * wall * r.measureArea(solid) ? inner.solids[0] : null;
    }
    const walls = quickWalls(solid, open, wall);
    if (!walls) return null;
    let hollow = atOnce('BRepAlgoAPI_Cut', solid, [walls]);
    const want = r.measureVolume(solid) - r.measureVolume(walls);
    if (Math.abs(r.measureVolume(hollow) - want) > 1e-3 * want) return null;
    if (closed) {
      const n = unit(trianglesBy(solid).filter(({ face }) => face === open).reduce((sum, { corners: [a, b, c] }) => add(sum, cross(sub(b, a), sub(c, a))), [0, 0, 0]));
      hollow = atOnce('BRepAlgoAPI_Cut', hollow, [prismOn(solid.faces[open], mul(n, -wall), true)]);
    }
    return hollow.solids.length === 1 ? hollow.solids[0] : null;
  }

  // Those of a hollow's triangles (inner) that are in the plane of the flat face left open (front).
  function capOf(inner, front) {
    const n = normalOf(front);
    const h = dot(n, front[0].corners[0]);
    return inner.filter(({ corners }) => corners.every((p) => Math.abs(dot(n, p) - h) < 1e-3));
  }

  // A shape's display triangles, as corners, by face.
  function trianglesBy(shape) {
    const { positions: p, indices: t, faceOf } = meshAt(shape.wrapped, DISPLAY, true);
    const at = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]];
    return Array.from(faceOf, (face, i) => {
      const corners = [at(t[3 * i]), at(t[3 * i + 1]), at(t[3 * i + 2])];
      return { face, corners, low: [0, 1, 2].map((k) => Math.min(corners[0][k], corners[1][k], corners[2][k])), high: [0, 1, 2].map((k) => Math.max(corners[0][k], corners[1][k], corners[2][k])) };
    });
  }

  const apartFrom = (p, corners) => len(sub(p, onTriangle(p, ...corners)));

  // The least there is between a solid's facets (outer) and a hollow in it (inner), as triangles, but
  // for what is within near of the opening (cap).
  function thinnest(outer, inner, cap, near) {
    // Their corners, and points along their sides, where two long facets are nearest to each other.
    const points = (list) => [...new Map(list.flatMap(({ corners }) => corners.flatMap((p, k) => {
      const q = corners[(k + 1) % 3];
      const parts = Math.min(24, Math.ceil(len(sub(q, p)) / (near / 2)));
      return Array.from({ length: parts }, (_, i) => add(p, mul(sub(q, p), i / parts)));
    })).map((p) => [p.map((x) => x.toFixed(5)).join(), p])).values()];
    const least = (pts, list) => {
      const boxes = (list) => list.map(({ corners }) => ({ corners, low: [0, 1, 2].map((k) => Math.min(...corners.map((c) => c[k]))), high: [0, 1, 2].map((k) => Math.max(...corners.map((c) => c[k]))) }));
      const [to, mouth] = [boxes(list), boxes(cap)];
      const reach = (p, all, most) => {
        for (const { corners, low, high } of all) {
          let far = 0;
          for (let k = 0; k < 3; k++) { const d = Math.max(low[k] - p[k], p[k] - high[k], 0); far += d * d; }
          if (far < most * most) most = Math.min(most, apartFrom(p, corners));
        }
        return most;
      };
      let most = Infinity;
      for (const p of pts) {
        const d = reach(p, to, most);
        if (d < most && reach(p, mouth, near) >= near) most = d;
      }
      return most;
    };
    return Math.min(least(points(outer), inner), least(points(inner), outer));
  }

  // Walls with no opening yet, opened at one facet of the solid they are of (base): straight in to
  // the hollow, leaving a lip along its sides, lip of the wall wide.
  function openedAt(walls, base, face, wall, lip) {
    const facet = base.faces[face];
    const corners = facet.edges.map((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
    const loop = loopOrder(corners, CORNER_NEAR);
    if (!loop || String(facet.geomType) !== 'PLANE') throw new Error('FAILED');
    const n = unit(trianglesBy(base).filter((one) => one.face === face).reduce((sum, { corners: [a, b, c] }) => add(sum, cross(sub(b, a), sub(c, a))), [0, 0, 0]));
    const inset = offsetWire(loopWire(loop.map((p) => add(p, mul(n, 0.5 * wall)))), lip * wall, false, ['intersection']);
    if (!inset) throw new Error('FAILED');
    const front = r.makeFace(inset);
    const before = r.measureVolume(walls);
    for (const depth of [1.15, 1.4, 1.8, 2.5, 3.5]) {
      const out = atOnce('BRepAlgoAPI_Cut', walls, [prismOn(front, mul(n, -(0.5 + depth) * wall), true)]);
      // Through to the hollow: what was two surfaces, outside and in, is one.
      if (out.solids.length === 1 && shellsOf(out.solids[0]).length < shellsOf(walls.solids[0]).length && r.measureVolume(out) < before) return out;
    }
    throw new Error('FAILED');
  }

  // The walls of a low-poly solid, whose corners are moved in rather than its faces (facetWalls). Where
  // they do not leave all of a wall along the opening, that is cut straight in to the hollow instead; and
  // last, as at a facet too small for it, the lip there is narrower.
  function facetShell(base, face, wall) {
    const mesh = uncollapsed(meshAt(base.wrapped, EXPORT[0], true));
    for (const go of [() => facetWalls(mesh, face, wall, false), () => {
      const hollow = facetWalls(mesh, null, wall);
      return hollow && openedAt(atOnce('BRepAlgoAPI_Cut', base, [solidOf(hollow, true)]), base, face, wall, 1);
    }, () => facetWalls(mesh, face, wall)]) {
      try {
        const walls = go();
        if (walls) return walls.positions ? solidOf(walls, true) : walls;
      } catch { /* the next */ }
    }
    return null;
  }

  // Walls of a solid with facets and curved faces both, whatever was made of it since: its hollow is
  // worked out from its triangles, a wall or more behind each, and cut out of it. The hollow's own
  // sides are then small facets behind the curved faces too.
  // smooth: the solid has no facets yet. It then has no ledges, which the side of a long low dome would pass
  // for, and where its mesh comes to nothing the finer one of an export is tried.
  function meshedShell(base, face, wall, smooth = false) {
    const outer = trianglesBy(base).filter((one) => one.face !== face);
    const size = Math.max(...sub(...boundsOf(base).reverse())) / 100;
    const curved = base.faces.some((one) => String(one.geomType) !== 'PLANE');
    const fineOf = (shape) => closedMesh(shape.wrapped, true);
    // Facets behind a curve that goes in cut into the wall, which is then made thicker all over: smaller
    // ones do so less, and of those tried the ones with the thinnest walls are taken.
    const tries = smooth ? [[facetedMesh, 1.5], [facetedMesh, 2.5], [fineOf, 2.5], [facetedMesh, 0.8], [fineOf, 1.5], [fineOf, 0.8]] : (curved ? [1.5, 0.8, 2.5] : [1]).map((by) => [facetedMesh, by]);
    const until = performance.now() + 3000;
    let whole = null;
    let best = null;
    for (const [k, [from, finer]] of tries.entries()) {
      if ((best && k > 2) || (smooth && performance.now() > until)) break;
      try {
        if (whole?.from !== from) whole = { from, mesh: smooth ? from(base, size) : ledgesFolded(base, from(base, size)) };
        const mesh = evenMesh(whole.mesh, finer);
        if (best && mesh.indices.length > 3 * FACETS_FINE) continue;
        for (let i = 0, by = wall; i < 5 && !(best && by >= best.by); i++) {
          const inside = facetHollow(mesh, face, by, !smooth);
          if (!inside) break;
          const hollow = solidOf(inside, true);
          const inner = trianglesBy(hollow);
          const cap = capOf(inner, trianglesBy(base).filter((one) => one.face === face));
          // Of a smooth solid the walls are as thick at the opening as anywhere: its own triangles alone are left out.
          const least = smooth ? thinnest(outer, inner.filter((one) => !cap.includes(one)), [], 1.5 * by) : thinnest(outer, inner, cap, 1.5 * by);
          if (least < (smooth ? wall - 0.01 : 0.975 * wall)) { by += 1.05 * (wall - least); continue; }
          const out = atOnce('BRepAlgoAPI_Cut', base, [hollow]);
          const want = r.measureVolume(base) - r.measureVolume(hollow);
          if (out.solids.length === 1 && Math.abs(r.measureVolume(out) - want) < 1e-3 * r.measureVolume(base)) {
            if (!smooth || by < 1.1 * wall) return out;
            best = { out, by };
          }
          break;
        }
      } catch { /* the next setting */ }
    }
    return best && best.out;
  }
  const FACETS_FINE = 700; // triangles of a solid whose walls are only made closer to the thickness asked: more take the kernel ten seconds
  const normalOf = (triangles) => unit(triangles.reduce((sum, { corners: [a, b, c] }) => add(sum, cross(sub(b, a), sub(c, a))), [0, 0, 0]));

  // A solid's mesh without the ledges beside its facets (withFacets): each, a sliver between a curve
  // and the straight side from one end of it to the other, is folded onto that side, with the
  // points of the curve gone to the nearer end.
  function ledgesFolded(solid, mesh) {
    const { positions: p, indices: t, faceOf } = mesh;
    const at = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]];
    const ends = new Map(); // a ledge -> the ends of its straight side
    solid.faces.forEach((face, f) => {
      const edges = face.edges.filter((edge) => !r.getOC().BRep_Tool.Degenerated(edge.wrapped));
      const straight = edges.filter(straightEdge);
      if (straight.length !== 1 || edges.length < 2 || edges.length > 4) return;
      const [a, b] = [tuple(straight[0].startPoint), tuple(straight[0].endPoint)];
      const free = edges.filter((edge) => edge !== straight[0]).flatMap((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
      if (![a, b].every((q) => free.some((one) => len(sub(one, q)) < 1e-3))) return;
      if (r.measureArea(face) < 0.2 * len(sub(b, a)) ** 2) ends.set(f, [a, b]);
    });
    if (!ends.size) return mesh;
    const name = (q) => q.map((x) => Math.round(x * 1e4)).join();
    const to = new Map();
    faceOf.forEach((f, i) => {
      const side = ends.get(f);
      if (side) for (let k = 0; k < 3; k++) { const q = at(t[3 * i + k]); to.set(name(q), len(sub(q, side[0])) <= len(sub(q, side[1])) ? side[0] : side[1]); }
    });
    const out = { positions: [], indices: [], faceOf: [] };
    faceOf.forEach((f, i) => {
      if (ends.has(f)) return;
      const corners = [0, 1, 2].map((k) => { const q = at(t[3 * i + k]); return to.get(name(q)) || q; });
      if ([0, 1, 2].some((k) => len(sub(corners[k], corners[(k + 1) % 3])) < 1e-4)) return;
      out.indices.push(...corners.map((q) => out.positions.push(...q) / 3 - 1));
      out.faceOf.push(f);
    });
    return out;
  }
  // Whether walls pass through themselves, as facets inside can through the inner side of a hole, which
  // the kernel's check of a solid does not see. Meshes of two faces are only so near to each other.
  function runsThrough(walls) {
    const { positions: p, indices: t } = uncollapsed(meshAt(walls.wrapped, DISPLAY));
    const F = triples(t);
    return crossesItself({ P: triples(p), F }, F.length, F.map(() => 0.02));
  }
  // Whether the display's mesh leaves out a face of theirs, which would be missing on screen and from the volume.
  function undrawn(walls) {
    return new Set(meshAt(walls.wrapped, DISPLAY, true).faceOf.filter((f) => f >= 0)).size < walls.faces.length;
  }
  // Whether walls made of a solid are sound: less than the solid, and with a mesh that closes. A side
  // missing shows at any setting, so the display's is asked first: an export's takes seconds on the
  // walls of a smooth loft, and is made only where the display's has gaps, which may be no more than
  // hairlines that an export fills.
  function closedWalls(base, walls) {
    try {
      // An offset face whose edges stray from it by more than they say is sound otherwise.
      if (!isValid(walls)) {
        r.getOC().BRepLib.SameParameter(walls.wrapped, 1e-5, true);
        if (!isValid(walls)) return false;
      }
      const measured = scaleFor(walls, base);
      const left = measured(walls);
      if (!(left > 0 && left < measured(base) - 1e-6)) return false;
      return !openSides(uncollapsed(meshAt(walls.wrapped, DISPLAY))) || !closedMesh(walls.wrapped).open;
    } catch {
      return false;
    }
  }

  // fuse: all together. cut: the first minus the rest. intersect: what they all share.
  // Objects that meet nowhere are not joined by a fuse, and a cut that takes nothing away changes
  // nothing: both are refused (APART), since the others would be used up for nothing. So is a
  // result that cannot be right (FAILED): the kernel can give a ring back inside out.
  const BOOL_SEARCH_MS = 30000; // how long other ways of a merge or a cut are tried
  const BOOL_FUZZ = 2e-6; // millimeters: boxes are given to the nearest millionth, so objects lined up by them can miss by that
  // How much several shapes share, told from their display triangles alone, by lines straight through
  // them: the kernel's own volumes of a wrong result agree with one another. counted(within), for how
  // many of the shapes a stretch of a line is within ([true or false]), says how many times it counts.
  // { shared, slack, least, sizes }, slack how far out that may be at most, least the same with the triangles
  // off their faces only on lines where the shapes meet, not all over the box round them, and sizes what each shape's own triangles
  // enclose; or null where the triangles do not say (an
  // imported solid that runs through itself, or faces that do not meet).
  const SHARE_LINES = 64; // each way
  // How far along its cell each row's line stands, a different way in each row: in straight rows, all of
  // them fell on one side of an edge that runs along them, and a strip 2 mm wide where boxes overlap was
  // measured as 2.4 mm. So spread (by the golden ratio), they fall on either side as often as they should.
  const LINE_AT = Array.from({ length: SHARE_LINES }, (_, k) => (k * 0.6180339887498949 + 0.5137) % 1);
  function sharedBy(parts, keys, pairs, counted) {
    const boxes = parts.map((part, k) => shown.get(keys[k])?.bounds || boundsOf(part));
    const box = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (const [i, j] of pairs) {
      const [low, high] = [0, 1].map((side) => [0, 1, 2].map((k) => Math[side ? 'min' : 'max'](boxes[i][side][k], boxes[j][side][k])));
      if (low.every((v, k) => v < high[k])) for (let k = 0; k < 3; k++) [box[0][k], box[1][k]] = [Math.min(box[0][k], low[k]), Math.max(box[1][k], high[k])];
    }
    if (!(box[0][0] < box[1][0])) return { shared: 0, slack: 0, least: 0, sizes: null };
    // The lines run the shortest way across the box where they may share anything.
    const size = sub(box[1], box[0]);
    const h = size.indexOf(Math.min(...size));
    const [u, v] = [(h + 1) % 3, (h + 2) % 3];
    const [du, dv] = [size[u] / SHARE_LINES, size[v] / SHARE_LINES];
    const met = Array.from({ length: SHARE_LINES ** 2 }, () => []); // where each line goes in and out: [height, 1 or -1, which shape]
    const sizes = parts.map(() => 0);
    parts.forEach((part, k) => throughFaces(part, keys[k], (p, t) => {
      sizes[k] += meshVolume(p, t);
      for (let i = 0; i < t.length; i += 3) {
        const [a, b, c] = [3 * t[i], 3 * t[i + 1], 3 * t[i + 2]];
        const [au, av, bu, bv, cu, cv] = [p[a + u], p[a + v], p[b + u], p[b + v], p[c + u], p[c + v]];
        const twice = (bu - au) * (cv - av) - (cu - au) * (bv - av);
        if (!twice) continue;
        const from = [Math.max(0, Math.floor((Math.min(au, bu, cu) - box[0][u]) / du) - 1), Math.max(0, Math.floor((Math.min(av, bv, cv) - box[0][v]) / dv) - 1)];
        const to = [Math.min(SHARE_LINES - 1, (Math.max(au, bu, cu) - box[0][u]) / du), Math.min(SHARE_LINES - 1, (Math.max(av, bv, cv) - box[0][v]) / dv)];
        for (let x = from[0]; x <= to[0]; x++) for (let y = from[1]; y <= to[1]; y++) {
          const [pu, pv] = [box[0][u] + (x + LINE_AT[y]) * du, box[0][v] + (y + LINE_AT[x]) * dv];
          const e = ((bu - pu) * (cv - pv) - (cu - pu) * (bv - pv)) / twice;
          const f = ((cu - pu) * (av - pv) - (au - pu) * (cv - pv)) / twice;
          if (e >= 0 && f >= 0 && e + f <= 1) met[x * SHARE_LINES + y].push([e * p[a + h] + f * p[b + h] + (1 - e - f) * p[c + h], twice > 0 ? -1 : 1, k]);
        }
      }
    }));
    let [sum, crossed, bad, meeting] = [0, 0, 0, 0];
    const found = new Float64Array(met.length); // what each line runs through that is shared
    for (const [at, line] of met.entries()) {
      if (!line.length) continue;
      crossed++;
      line.sort((a, b) => a[0] - b[0]);
      const depth = parts.map(() => 0);
      let [own, last, whole] = [0, 0, true];
      // Two of them all but touching may share a little that their triangles do not.
      const touch = line.some(([height, , k], i) => i && k !== line[i - 1][2] && height - line[i - 1][0] < 2 * DISPLAY.tolerance);
      for (const [height, way, k] of line) {
        own += (height - last) * counted(depth);
        depth[k] += way;
        last = height;
        whole &&= depth[k] === 0 || depth[k] === 1;
      }
      if (whole && depth.every((one) => !one)) sum += found[at] = own;
      else bad++;
      if (own > 0 || touch) meeting++;
    }
    if (bad > 0.05 * crossed) return null;
    const shared = (sum * du * dv * crossed) / Math.max(1, crossed - bad);
    // An edge between two lines is anywhere between them: each such step is out by half of itself or
    // less, either way, so together by the root of their squares.
    let steps = 0;
    for (let i = 0; i < found.length; i++) {
      if (i >= SHARE_LINES) steps += (found[i] - found[i - SHARE_LINES]) ** 2;
      if (i % SHARE_LINES) steps += (found[i] - found[i - 1]) ** 2;
    }
    // The triangles of a round face lie up to their tolerance inside it.
    const [spread, least] = [size[u] * size[v], 0.02 * shared + 0.75 * Math.sqrt(steps) * du * dv];
    return { shared, slack: least + DISPLAY.tolerance * spread, least: least + DISPLAY.tolerance * meeting * du * dv, sizes };
  }
  // A shape's display triangles where it is: visit(positions, indices) for each lot of them.
  function throughFaces(part, key, visit) {
    if (!shown.has(key)) {
      const { positions, indices } = meshAt(part.wrapped, DISPLAY);
      return visit(positions, indices);
    }
    const used = new Set();
    try {
      for (const { entry, at, reversed } of partsOf(part, used, shown.get(key).hint)) {
        const p = entry.positions;
        const placed = at ? Float64Array.from({ length: p.length }, () => 0) : p;
        if (at) for (let i = 0; i < p.length; i += 3) placed.set(movedPoint(at, [p[i], p[i + 1], p[i + 2]]), i);
        visit(placed, reversed === entry.reversed ? entry.indices : entry.indices.slice().reverse());
      }
    } finally {
      for (const entry of used) if (!entry.refs) forget(entry);
    }
  }

  // Whether shapes with threads, whose other faces are flat or round, are certainly apart: the kernel takes
  // seconds to say so of a rod in its nut. Told from triangles that lie no more than half of by from the
  // surfaces they are of (measured over a thousand threads, whose sides are not the kernel's to mesh).
  const APART_BY = [[DISPLAY, 0.1], [{ tolerance: 0.005, angularTolerance: 0.1 }, 0.02]];
  function threadsApart(parts) {
    const threads = parts.map((part) => part.faces.filter((face) => !EXACT_FACES.includes(String(face.geomType))));
    if (!threads.some((list) => list.length) || !threads.flat().every((face) => threadOf(face))) return false;
    return APART_BY.some(([setting, by]) => {
      const meshes = parts.map((part) => meshAt(part.wrapped, setting));
      return meshes.every((one, i) => meshes.slice(0, i).every((other) => meshesApart(other, one, by)));
    });
  }

  // The shapes given to these are kept, so they are not to be changed (atOnce).
  const cutOf = (a, b) => atOnce('BRepAlgoAPI_Cut', a, [b]);
  const commonOf = (a, b, fuzz = 0) => atOnce('BRepAlgoAPI_Common', a, [b], fuzz);
  function solidsBool(op, keys) {
    const parts = keys.map(get);
    const free = (part) => part.faces.some((face) => FREE_FACES.includes(String(face.geomType)));
    // Measured as the result will be. A shape drawn has been, on its triangles, where it has free faces;
    // the volume a gear is shown with is its triangles' too, a little off the kernel's own.
    const volumes = parts.map((part, k) => (free(part) && shown.get(keys[k])?.volume) || weighed(part));
    const most = op === 'fuse' ? volumes.reduce((sum, one) => sum + one, 0) : op === 'cut' ? volumes[0] : Math.min(...volumes);
    // A cut takes no more than there is of the others: a ring cut out of a block left a third of it.
    const least = op === 'fuse' ? Math.max(...volumes) : op === 'cut' ? Math.max(0, volumes[0] - volumes.slice(1).reduce((sum, one) => sum + one, 0)) : 0;
    const slack = most * 0.05; // the kernel's volumes of freehand solids are some percent out
    const measured = new Map(); // once each, as a volume can take the kernel a second
    const sizeOf = (out) => {
      if (!measured.has(out)) measured.set(out, weighed(out));
      return measured.get(out);
    };
    const right = (out) => {
      const volume = sizeOf(out);
      return volume > 0 && volume > least - slack && volume < most + slack;
    };
    const others = how.aside ? parts.slice(1).map((one) => one.clone().translate([1e-5, 0.7e-5, 0.4e-5])) : parts.slice(1);
    // The same shapes a millionth of a millimeter aside, each another way. Where a round face touches
    // another along a whole line, as a ring and a block that rest on the bed do, the kernel can take one
    // for outside the other, and that much parts them; it is within BOOL_FUZZ, so flush faces stay so.
    const aside = (shape, k = 0) => shape.clone().translate([1e-6, 0.7e-6, 0.4e-6].map((v, i, all) => (k % 2 ? -1 : 1) * all[(i + k) % 3]));
    const made = (first, fuzz = BOOL_FUZZ, rest = others) => {
      if (op !== 'intersect') return atOnce(op === 'fuse' ? 'BRepAlgoAPI_Fuse' : 'BRepAlgoAPI_Cut', first, rest, fuzz);
      return rest.reduce((out, other) => commonOf(out, other, rest === others ? 0 : fuzz), first);
    };
    const bulk = (shape) => (shape.solids.length ? weighed(shape) : 0);
    // What two share is also the first less what a cut leaves of it, where the cut can be trusted.
    const byCuts = () => parts.reduce((out, other) => {
      const left = cutOf(out, other);
      const [whole, rest] = [bulk(out), bulk(left)];
      if (rest < whole - weighed(other) - whole * 0.01) throw new Error('FAILED');
      const common = rest ? cutOf(out, left) : out;
      if (Math.abs(bulk(common) + rest - whole) > whole * 0.01 || !isValid(common)) throw new Error('FAILED');
      return common;
    });
    // Whether two shapes share more than least, by the ways of asking that are not op's own, whose answer
    // is in doubt: the kernel can be wrong and say nothing. An answer of more than the triangles say there
    // can be is as wrong, and none.
    const share = (a, b, least) => [...(op === 'intersect' ? [] : [() => bulk(commonOf(a, b))]), () => bulk(commonOf(a, aside(b))), ...(op === 'cut' ? [] : [() => bulk(a) - bulk(cutOf(a, b))])]
      .some((ask) => { try { const much = ask(); return much > least && (!told || much <= told.shared + told.slack + 5e-3 * Math.min(...volumes)); } catch { return false; } });
    const hair = Math.min(...volumes) * 1e-6;
    // Volumes of solids with free faces are measured on a mesh, no finer than its triangles.
    const exact = !parts.some(free);
    const lost = (out) => volumes[0] - sizeOf(out);
    const took = (out) => lost(out) > volumes[0] * (exact ? 1e-9 : 1e-4) || ((!exact || drawn) && others.some((other) => share(parts[0], other, hair)));
    // Where it is wrong shows in what it claims: that a cut took next to nothing, that nothing is
    // shared, or that all but the largest lies inside it. Each is asked the other way.
    let broken = null; // the first of the right volume that fails the kernel's check: kept where no way passes it
    // And its volume must be what the display triangles say it comes to, as near as they can.
    const told = sharedBy(parts, keys, parts.flatMap((_, j) => parts.slice(0, op === 'fuse' ? j : Math.min(j, 1)).map((__, i) => [i, j])), {
      fuse: (depth) => Math.max(0, depth.filter((one) => one > 0).length - 1),
      cut: (depth) => (depth[0] > 0 && depth.some((one, k) => k && one > 0) ? 1 : 0),
      intersect: (depth) => (depth.every((one) => one > 0) ? 1 : 0)
    }[op]);
    const sizes = (!exact && told?.sizes) || volumes; // measured as the result is
    const comesTo = (all) => ({ fuse: all.reduce((sum, one) => sum + one, -told.shared), cut: all[0] - told.shared, intersect: told.shared })[op];
    const want = told && comesTo(sizes);
    // Measured on triangles, a solid is out by as much as those stray from its faces.
    const off = told && told.slack + (exact ? 1e-6 : 2e-3) * want + (exact || op === 'intersect' ? 0 : 0.02 * (op === 'cut' ? [parts[0]] : parts).reduce((sum, part) => sum + r.measureArea(part), 0));
    if (op === 'cut' && told && !told.sizes) throw new Error('APART'); // not even their boxes meet
    const asTold = (volume) => !told || Math.abs(volume - want) <= off;
    // The kernel measures a freehand drawing pulled up some percent out, and not the same before and after:
    // a result that is right can look wrong, so where it does the triangles of all are asked.
    const drawn = exact && told?.sizes && parts.some((part) => part.faces.some((face) => String(face.geomType) === 'EXTRUSION_SURFACE'));
    const onTriangles = new Map(); // as measured
    const asDrawn = (out, by = told?.slack) => {
      if (!drawn || !out.solids.length) return false;
      if (!onTriangles.has(out)) onTriangles.set(out, weighedDrawn(out));
      const whole = comesTo(told.sizes);
      return Math.abs(onTriangles.get(out) - whole) <= by + 2e-3 * whole;
    };
    const believed = (out) => {
      if (!asTold(out.solids.length ? sizeOf(out) : 0) && !asDrawn(out)) return false;
      if (!out.solids.length) return op === 'intersect' ? parts.length > 2 || !share(...parts, hair) : op === 'cut' && around();
      if (!right(out) && !asDrawn(out)) return false;
      if (!passed.has(out) && !isValid(out)) {
        broken ||= out;
        return false;
      }
      // What a cut took, too, can be less than triangles tell.
      if (op === 'cut') return ((!exact || drawn) && out.faces.length !== parts[0].faces.length) || lost(out) > volumes[0] * 1e-3 || !others.some((other) => share(parts[0], other, Math.max(hair, 2 * lost(out))));
      const largest = volumes.indexOf(least);
      // What sticks out of the largest can be less than triangles tell, but it has faces of its own.
      if (op !== 'fuse' || sizeOf(out) > least * (1 + 1e-6) || ((!exact || drawn) && out.faces.length > parts[largest].faces.length)) return true;
      return parts.every((part, k) => k === largest || bulk(cutOf(part, parts[largest])) < volumes[k] * 1e-3);
    };
    // Where what is shared is small beside the box round it, as where a bar runs through both walls of a wide
    // tube, slack is wide enough for half of it to be missing. One nearer than that is looked for, and one
    // that is not, but is right in all else, is kept for where there is none (doubted).
    // Of solids that no more than graze, triangles tell too little for that.
    let doubted = null;
    const surely = Boolean(told) && told.shared > 2 * told.least;
    let apart = false; // whether a merge came back in as many pieces as it was given
    const inPieces = (out) => op === 'fuse' && out.solids.length >= parts.reduce((sum, part) => sum + part.solids.length, 0);
    const sure = (out) => {
      if ((apart && inPieces(out)) || !believed(out)) return false;
      if (!surely || Math.abs((out.solids.length ? sizeOf(out) : 0) - want) <= off - told.slack + told.least || asDrawn(out, told.least)) return true;
      doubted ||= out;
      return false;
    };
    if (told && !told.shared && threadsApart(parts)) throw new Error(op === 'intersect' ? 'EMPTY' : 'APART');
    let out = null;
    try {
      out = made(parts[0]);
    } catch { /* it may yet work in halves */ }
    if (out && !(told?.shared > told?.slack) && inPieces(out)) {
      if (!surely) throw new Error('APART');
      apart = true;
    }
    // Nothing left of a cut is believed only where the others reach round all of the first.
    const around = () => {
      const [low, high] = boundsOf(parts[0]);
      const boxes = others.map(boundsOf);
      return [0, 1, 2].every((k) => Math.min(...boxes.map((box) => box[0][k])) <= low[k] + 1e-3 && Math.max(...boxes.map((box) => box[1][k])) >= high[k] - 1e-3);
    };
    if (!out || !sure(out)) {
      // Now and then the kernel loses a whole ball, or leaves a ring open, where it works a hair aside
      // or without the tolerance, or each half of it does.
      const halved = [[0, 0, 1], [1, 0, 0], [0, 1, 0]].map((way) => () => inHalves(parts[0], way, (half) => made(half)));
      let found = null;
      // All of the others further aside, a micron at the most: where round faces run into flat ones that lie
      // in one plane with the other's, it takes that much, and one way does where the other does not. Flat
      // faces that lay in one plane leave a ledge that high: a result with one is kept for where there is no
      // other, and so is one whose volume is only near enough, as the kernel's own of a ring can be a
      // hundredth out.
      let ledged = null;
      const further = (by) => [[1, 0.7, -0.4], [1, 0.7, 0.4], [-1, -0.7, -0.4], [-1, -0.7, 0.4]].map((way) => () => {
        const one = made(parts[0], 0, others.map((other) => other.clone().translate(mul(way, by))));
        const thin = (face) => r.measureArea(face) < 2 * by * r.measureLength(face.clone().outerWire());
        if (!one.solids.length || (!one.faces.some(thin) && (!told || Math.abs(sizeOf(one) - want) <= off / 4))) return one;
        if (!ledged && sure(one)) ledged = one;
        return null;
      });
      // A thread and a longer solid whose sides twist: with only as much of that as is beside the thread, the
      // kernel is right at once where all of it took it many seconds, one half after another.
      const beside = () => {
        const [first, other] = parts;
        const twisted = (part) => part.faces.some((face) => String(face.geomType) === 'BSPLINE_SURFACE' && !threadOf(face));
        const threaded = (part) => part.faces.some((face) => threadOf(face));
        const [thread, long] = threaded(first) && twisted(other) ? [first, other] : threaded(other) && twisted(first) ? [other, first] : [];
        if (parts.length !== 2 || !thread || twisted(thread)) return null;
        const [[low, high], [from, to]] = [boundsOf(thread), boundsOf(long)];
        const past = [0, 1, 2].map((k) => Math.max(0, low[k] - from[k] - 1) + Math.max(0, to[k] - high[k] - 1));
        const k = past.indexOf(Math.max(...past));
        if (!past[k]) return null;
        const slab = r.makeBox(from.map((v, i) => (i === k ? low[k] : v) - 1), to.map((v, i) => (i === k ? high[k] : v) + 1));
        const near = commonOf(long, slab);
        if (op === 'intersect') return commonOf(first === thread ? first : near, first === thread ? near : other);
        if (op === 'cut' && first === thread) return cutOf(first, near);
        const joined = op === 'cut' ? cutOf(near, thread) : atOnce('BRepAlgoAPI_Fuse', near, [thread]);
        return atOnce('BRepAlgoAPI_Fuse', joined, [cutOf(long, slab)]);
      };
      const until = performance.now() + BOOL_SEARCH_MS;
      // The hundred-thousandths first: two rings took 40 s a millionth aside, and a tenth of a second so.
      for (const [k, way] of [beside, ...further(1e-5), () => made(parts[0], BOOL_FUZZ, others.map(aside)), () => made(parts[0], 0), ...(op === 'intersect' ? [byCuts] : []), ...halved, ...further(1e-4), ...further(1e-3)].entries()) {
        if (k > 7 && performance.now() > until) break;
        let again = null;
        try {
          again = way();
        } catch { /* the next way */ }
        if (!again || !again.solids.length || !sure(again)) continue;
        found = again;
        break;
      }
      out = found || ledged || doubted || broken;
      if (!out) throw new Error(apart ? 'APART' : 'FAILED');
    }
    if (!out.solids.length) return out; // nothing is left, which emit says
    if (op === 'cut' && !took(out)) throw new Error('APART');
    return out;
  }

  // What work makes of each half of a shape, cut across its middle along way, the two joined again;
  // or null where that fails too.
  function inHalves(shape, way, work) {
    try {
      const [low, high] = boundsOf(shape);
      const size = len(sub(high, low)) * 2 + 10;
      const middle = mul(add(low, high), 0.5);
      const box = r.makeBaseBox(size, size, size).translate(add(sub(middle, [0, 0, size / 2]), mul(way, size / 2)));
      const made = [commonOf(shape, box), cutOf(shape, box)].map((half) => work(half)).filter((one) => one.solids.length);
      if (made.length < 2) return made[0] || null;
      const out = made[0].fuse(made[1]);
      return isValid(out) ? out : null;
    } catch {
      return null;
    }
  }

  // A shape's BREP text, without the triangles the kernel keeps on it for showing it, and the many
  // more for printing it: a spring that had been exported took 11.6 MB to save, not 0.1.
  function textOf(shape) {
    r.getOC().BRepTools.Clean(shape.wrapped, true);
    return shape.serialize();
  }

  // A solid hollowed to walls of the given thickness, inside its outer surface, leaving one face
  // open. Only faces found to open (canHollow) are asked for, so a failure is walls too thick.
  function hollowed(key, face, wall, facets, part) {
    const base = get(key).clone();
    try {
      if (!base.faces[face]) throw new Error('NO_FACE');
      const out = shelled(base, face, wall, facets, part);
      if (out) return out;
      throw new Error('FAILED');
    } finally {
      base.delete();
    }
  }

  // Whether shelled makes walls of this thickness; the walls themselves are let go.
  function hollowable(base, face, wall, facets, part) {
    const out = shelled(base, face, wall, facets, part);
    if (!out) return false;
    out.delete();
    return true;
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

  // The square of the distance from the point (px, py, pz) to the triangle t at index k of a list
  // of triangles, nine numbers each (a, b, c). It is asked for many thousands of times while walls
  // are checked, so it works with plain numbers and makes nothing on the way.
  function squaredToTriangle(px, py, pz, t, k) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [t[k], t[k + 1], t[k + 2], t[k + 3], t[k + 4], t[k + 5], t[k + 6], t[k + 7], t[k + 8]];
    const [abx, aby, abz, acx, acy, acz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
    const near = (qx, qy, qz) => (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
    const [apx, apy, apz] = [px - ax, py - ay, pz - az];
    const d1 = abx * apx + aby * apy + abz * apz;
    const d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) return near(ax, ay, az);
    const [bpx, bpy, bpz] = [px - bx, py - by, pz - bz];
    const d3 = abx * bpx + aby * bpy + abz * bpz;
    const d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) return near(bx, by, bz);
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) {
      const s = d1 / (d1 - d3);
      return near(ax + abx * s, ay + aby * s, az + abz * s);
    }
    const [cpx, cpy, cpz] = [px - cx, py - cy, pz - cz];
    const d5 = abx * cpx + aby * cpy + abz * cpz;
    const d6 = acx * cpx + acy * cpy + acz * cpz;
    if (d6 >= 0 && d5 <= d6) return near(cx, cy, cz);
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) {
      const s = d2 / (d2 - d6);
      return near(ax + acx * s, ay + acy * s, az + acz * s);
    }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      const s = (d4 - d3) / (d4 - d3 + (d5 - d6));
      return near(bx + (cx - bx) * s, by + (cy - by) * s, bz + (cz - bz) * s);
    }
    const sum = va + vb + vc;
    if (!(Math.abs(sum) > 0)) return near(ax, ay, az); // no area
    const [v, w] = [vb / sum, vc / sum];
    return near(ax + (abx * v + acx * w), ay + (aby * v + acy * w), az + (abz * v + acz * w));
  }

  // A solid of one curved side between two flat ends, as a loft is, or of several side by side, hollowed
  // through one end. The kernel's walls fail where that side is creased along its length (a smooth loft's
  // side is straight pieces round) or its seam is a curve (a loft between two circles), and at the end
  // where several run smoothly on from one another (the round one of a loft from a square). Such a side, cut
  // across square to the ends, is sampled in sections, and each section moved in within its own
  // plane (insetSection). Those sections, from a wall short of the end that stays to the open end,
  // make the inner side, and the walls are made of the faces. Null for any other solid, and where
  // the walls would not be a wall thick everywhere; even: nor where they would be much thicker anywhere.
  function sideShell(base, face, wall, even = false) {
    const oc = r.getOC();
    const faces = base.faces;
    const flats = faces.filter((one) => String(one.geomType) === 'PLANE');
    if (faces.length < 3 || flats.length !== 2 || String(faces[face].geomType) !== 'PLANE') return null;
    const sides = faces.filter((one) => String(one.geomType) !== 'PLANE');
    const [side] = sides;
    const open = faces[face];
    const keep = flats.find((one) => one !== open);
    const e = unit(tuple(open.normalAt())); // out of the open end
    if (dot(e, unit(tuple(keep.normalAt()))) > -1 + 1e-9) return null;
    const level = (p) => dot(e, p);
    // The side as rows of points round it, or null. part: it is one of several, and goes only part of the way.
    const sampledSide = (one, part) => {
      const surface = new oc.BRepAdaptor_Surface(one.wrapped, true);
      try {
        // Round the side is u and along it v, or the other way about.
        const closedIn = (d) => surface[`Is${d}Closed`]() || surface[`Is${d}Periodic`]();
        const levelIn = (d) => {
          const [a, b] = [0, 1].map((k) => { const p = surface.Value(...['U', 'V'].map((way) => (k && way === d ? surface[`Last${way}Parameter`]() : surface[`First${way}Parameter`]()))); const at = [p.X(), p.Y(), p.Z()]; p.delete(); return at; });
          return Math.abs(level(a) - level(b)) < 1e-6;
        };
        const [round, along] = (part ? levelIn : closedIn)('U') ? ['U', 'V'] : (part ? levelIn : closedIn)('V') ? ['V', 'U'] : [];
        if (!round) return null;
        const C1 = oc.GeomAbs_Shape.GeomAbs_C1;
        const spline = surface.GetType() === oc.GeomAbs_SurfaceType.GeomAbs_BSplineSurface;
        const straight = (d) => !spline || surface[`${d}Degree`]() === 1;
        // Where the side is creased, and points enough between to follow it: none round a side of
        // straight pieces, and more along one that curves that way.
        const params = (d, total) => {
          const count = surface[`Nb${d}Intervals`](C1);
          const list = new oc.NCollection_Array1_double(1, count + 1);
          surface[`${d}Intervals`](list, C1);
          const ends = Array.from({ length: count + 1 }, (_, i) => list.Value(i + 1));
          list.delete();
          const each = d === round && spline && straight(d) ? 1 : Math.max(2, Math.ceil(total / count));
          return [...ends.slice(0, -1).flatMap((a, i) => Array.from({ length: each }, (_, k) => a + ((ends[i + 1] - a) * k) / each)), ends[count]];
        };
        const us = params(round, part ? Math.max(16, 96 / sides.length) : 96).slice(0, part ? undefined : -1);
        return params(along, straight(along) ? 12 : 48).map((v) => us.map((u) => {
          const p = surface.Value(...(round === 'U' ? [u, v] : [v, u]));
          const out = [p.X(), p.Y(), p.Z()];
          p.delete();
          return out;
        }));
      } finally {
        surface.delete();
      }
    };
    let outer = sampledSide(side, sides.length > 1);
    if (!outer) return null;
    if (sides.length > 1) {
      // One after another round the solid, each from where the last one ends.
      const left = sides.slice(1).map((one) => ({ one, rows: sampledSide(one, true) }));
      if (left.some(({ rows }) => rows?.length !== outer.length)) return null;
      const upward = (rows) => (level(rows[0][0]) > level(rows[rows.length - 1][0]) ? rows.reverse() : rows);
      upward(outer);
      const meet = (rows, i, j) => outer.every((row, k) => len(sub(row.at(i), rows[k].at(j))) < 1e-4);
      while (left.length) {
        const next = left.findIndex(({ rows }) => meet(upward(rows), -1, 0) || meet(rows, -1, -1));
        if (next < 0) return null;
        const [{ rows }] = left.splice(next, 1);
        if (!meet(rows, -1, 0)) for (const row of rows) row.reverse();
        outer = outer.map((row, k) => [...row, ...rows[k].slice(1)]);
      }
      if (!meet(outer, -1, 0)) return null;
      outer = outer.map((row) => row.slice(0, -1));
    }
    // Each row round the side must be a section, flat and square to the ends, from end to end.
    const size = len(sub(...base.boundingBox.bounds));
    const heights = outer.map((row) => level(row[0]));
    if (outer.some((row, k) => row.some((p) => Math.abs(level(p) - heights[k]) > size * 1e-7))) return null;
    if (heights[0] > heights[heights.length - 1]) {
      outer.reverse();
      heights.reverse();
    }
    if (heights.some((h, k) => k && !(h > heights[k - 1]))) return null;
    const count = outer[0].length;
    // Which way is out, from the face itself.
    const mid = Math.floor(outer.length / 2);
    const test = cross(sub(outer[mid][1], outer[mid][0]), sub(outer[mid + 1][0], outer[mid - 1][0]));
    if (!(len(test) > TIGHT)) return null;
    const out = Math.sign(dot(test, tuple(side.normalAt(mul(add(outer[mid][0], outer[mid][1]), 0.5)))));
    if (!out) return null;
    // The sections from a wall short of the end that stays to the open end.
    const floor = level(tuple(keep.center)) + wall;
    const k = heights.findIndex((h) => h > floor + size * 1e-6);
    if (k < 1) return null;
    const t = (floor - heights[k - 1]) / (heights[k] - heights[k - 1]);
    const sampled = [outer[k - 1].map((p, i) => add(p, mul(sub(outer[k][i], p), t))), ...outer.slice(k)];
    // No more than two walls apart, as the inner side runs straight between its sections while
    // their shape changes along it.
    const between = (m) => Math.max(1, Math.ceil((level(sampled[m + 1][0]) - level(sampled[m][0])) / (2 * wall)));
    const spread = Math.min(1, 160 / sampled.slice(1).reduce((sum, row, m) => sum + between(m), 0));
    const sections = sampled.flatMap((row, m) => {
      if (m === sampled.length - 1) return [row];
      const n = Math.max(1, Math.round(between(m) * spread));
      return Array.from({ length: n }, (_, s) => row.map((p, i) => add(p, mul(sub(sampled[m + 1][i], p), s / n))));
    });
    const x = unit(cross(e, Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const y = cross(e, x);
    const flat = (p) => [dot(p, x), dot(p, y)];
    // A wall thick everywhere: each point of the inner side, and the middle of each piece of it, is
    // a wall from the side, as triangles through its sampled points make it; only the stretch of side
    // within a wall of its height is looked at. The kernel's own measure took seconds.
    // Each triangle is kept as nine numbers, with the box round it as six more: a triangle whose
    // box is further from the point than the nearest found so far cannot be nearer.
    const bands = outer.slice(1).map((row, b) => {
      const triangles = new Float64Array(count * 4 * 9);
      const boxes = new Float64Array(count * 4 * 6);
      row.forEach((p, i) => {
        const j = (i + 1) % count;
        // Four to each piece, round its middle, as the piece may be twisted.
        const corners = [outer[b][i], outer[b][j], row[j], p];
        const middle = mul(corners.reduce(add), 0.25);
        corners.forEach((one, n) => {
          const t = i * 4 + n;
          const points = [one, corners[(n + 1) % 4], middle];
          triangles.set(points.flat(), t * 9);
          for (let c = 0; c < 3; c++) {
            boxes[t * 6 + c] = Math.min(...points.map((q) => q[c]));
            boxes[t * 6 + 3 + c] = Math.max(...points.map((q) => q[c]));
          }
        });
      });
      return { low: heights[b] - wall, high: heights[b + 1] + wall, triangles, boxes };
    });
    const nearest = (p) => {
      const h = level(p);
      const [px, py, pz] = p;
      let least = Infinity;
      for (const { low, high, triangles, boxes } of bands) {
        if (low > h || h > high) continue;
        for (let t = 0, n = triangles.length / 9; t < n; t++) {
          const k = t * 6;
          const gx = Math.max(boxes[k] - px, 0, px - boxes[k + 3]);
          const gy = Math.max(boxes[k + 1] - py, 0, py - boxes[k + 4]);
          const gz = Math.max(boxes[k + 2] - pz, 0, pz - boxes[k + 5]);
          if (gx * gx + gy * gy + gz * gz >= least) continue;
          least = Math.min(least, squaredToTriangle(px, py, pz, triangles, t * 9));
        }
      }
      return Math.sqrt(least);
    };
    // Each piece of a section moves in by a wall over how upright the side is there. Where the side
    // bends that can fall short, so the pieces round a point found too near the side move further,
    // and the sections are made again.
    const boost = sections.map(() => new Float64Array(count).fill(1));
    let rows;
    for (let pass = 0; ; pass++) {
      try {
        rows = sections.map((row, m) => {
          const up = (i) => sub(sections[Math.min(m + 1, sections.length - 1)][i], sections[Math.max(m - 1, 0)][i]);
          const inner = insetSection(row.map(flat), (i, j) => {
            // How upright the side is along the piece from point i to point j, at its less upright end.
            const along = sub(row[j], row[i]);
            return Math.min(...[i, j].map((at) => {
              const n = cross(along, up(at));
              if (!(len(n) > TIGHT)) return 0;
              const way = unit(n);
              return len(sub(way, mul(e, dot(way, e))));
            })) / boost[m][i];
          }, (i) => flat(mul(unit(cross(sub(row[(i + 1) % count], row[i]), up(i))), out)), wall);
          return inner.map(([u, v]) => add(add(mul(x, u), mul(y, v)), mul(e, level(row[0]))));
        });
      } catch {
        return null;
      }
      let thinnest = Infinity;
      let thickest = 0;
      const push = (m, from, to, d) => {
        for (let i = from; i <= to; i++) {
          const n = (i + count) % count;
          boost[m][n] = Math.min(4, Math.max(boost[m][n], boost[m][n] * (wall / Math.max(d, wall * 0.25)) * 1.02));
        }
      };
      for (let m = 0; m < rows.length; m++) {
        const next = rows[m + 1];
        for (let i = 0; i < count; i++) {
          const p = rows[m][i];
          const d = nearest(p);
          thinnest = Math.min(thinnest, d);
          if (d < wall * 0.99) push(m, i - 1, i, d);
          if (!next) continue;
          const middle = nearest(mul(add(add(p, rows[m][(i + 1) % count]), add(next[i], next[(i + 1) % count])), 0.25));
          thinnest = Math.min(thinnest, middle);
          thickest = Math.max(thickest, middle);
          if (middle < wall * 0.99) {
            push(m, i - 1, i + 1, middle);
            push(m + 1, i - 1, i + 1, middle);
          }
        }
      }
      if (even && thickest > wall * 1.05 + 0.01) return null;
      if (thinnest >= wall * 0.99) break;
      if (pass === 3) {
        if (thinnest < wall * 0.95 - 1e-3) return null;
        break;
      }
    }
    try {
      const innerSide = sideSurface(rows, knotsAlong(rows), 1);
      const seam = lent(oc.TopoDS.Face(innerSide.wrapped));
      const [cap, lip] = innerSide.edges.filter((edge) => !oc.BRep_Tool.IsClosed(edge.wrapped, seam))
        .sort((p, q) => level(tuple(p.startPoint)) - level(tuple(q.startPoint)));
      // The open end is left as a rim round the inner side, its hole wound against its outline.
      const outline = open.clone().outerWire();
      const hole = r.assembleWire([lip]);
      let ring = r.makeFace(outline, [hole]);
      if (r.measureArea(ring) > r.measureArea(open)) ring = r.makeFace(outline, [fresh(hole.wrapped.Reversed())]);
      const walls = welded([...sides.map((one) => one.clone()), keep.clone(), ring, innerSide, r.makeFace(r.assembleWire([cap]))]);
      const left = r.measureVolume(walls);
      return isValid(walls) && walls.solids.length === 1 && left > 0 && left < r.measureVolume(base) - 1e-6 ? walls : null;
    } catch {
      return null;
    }
  }

  // A closed outline of points in a plane moved in, piece by piece, for walls a wall thick whose
  // faces lean: upright(i, j) says how upright the wall along the piece from point i to point j
  // stands (1 square to the plane), and outward(i) is the way out from that piece. Each point goes
  // where the moved pieces either side of it meet. Beside a sharp corner, pieces shorter than about
  // a wall come out turned back, folding the outline over: they are left out, and the pieces either
  // side of them meet instead, as a wall's inner corner does; any other small loop left is cut off
  // where it crosses. Points that come to one place are set a micron apart, so no piece is of no
  // length. Throws where nothing sensible is left.
  function insetSection(pts, upright, outward, wall) {
    const count = pts.length;
    const pieces = pts.map((p, i) => {
      const j = (i + 1) % count;
      const t = [pts[j][0] - p[0], pts[j][1] - p[1]];
      const length = Math.hypot(...t);
      if (!(length > wall * 1e-3)) return null; // two points as good as in one place
      const stands = upright(i, j);
      if (!(stands > 0.2)) throw new Error('FAILED');
      const away = outward(i);
      const inward = t[1] * away[0] - t[0] * away[1] > 0 ? [-t[1] / length, t[0] / length] : [t[1] / length, -t[0] / length];
      const by = wall / stands;
      return { i, j, t, by, a: [p[0] + inward[0] * by, p[1] + inward[1] * by], b: [pts[j][0] + inward[0] * by, pts[j][1] + inward[1] * by] };
    });
    // Where two moved pieces meet: pieces nearly in line meet at the end of the one moved further.
    const corner = (left, right) => {
      const det = left.t[0] * right.t[1] - left.t[1] * right.t[0];
      const further = left.by > right.by ? left.b : right.a;
      if (Math.abs(det) < 1e-9 * Math.hypot(...left.t) * Math.hypot(...right.t)) return further;
      const s = ((right.a[0] - left.a[0]) * right.t[1] - (right.a[1] - left.a[1]) * right.t[0]) / det;
      const at = [left.a[0] + left.t[0] * s, left.a[1] + left.t[1] * s];
      return Math.hypot(at[0] - further[0], at[1] - further[1]) < wall * 20 ? at : further;
    };
    let live = pieces.flatMap((piece, n) => (piece ? [n] : []));
    let corners;
    for (let pass = 0; ; pass++) {
      if (live.length < 3 || pass > count) throw new Error('FAILED');
      corners = live.map((n, at) => corner(pieces[live[(at + live.length - 1) % live.length]], pieces[n]));
      const dead = new Set(live.filter((n, at) => {
        const [from, to] = [corners[at], corners[(at + 1) % live.length]];
        return (to[0] - from[0]) * pieces[n].t[0] + (to[1] - from[1]) * pieces[n].t[1] <= 0;
      }));
      if (!dead.size) break;
      live = live.filter((n) => !dead.has(n));
    }
    // Each point takes the corner at the start of the first live piece from it on.
    const inner = new Array(count);
    live.forEach((n, at) => {
      for (let i = pieces[live[(at + live.length - 1) % live.length]].j; ; i = (i + 1) % count) {
        inner[i] = corners[at];
        if (i === pieces[n].i) break;
      }
    });
    // Any small loop left is cut off where it crosses.
    const reach = Math.max(2, Math.floor(count / 3));
    const crossing = (p, q, u, v) => {
      const [r1, r2] = [[q[0] - p[0], q[1] - p[1]], [v[0] - u[0], v[1] - u[1]]];
      const det = r1[0] * r2[1] - r1[1] * r2[0];
      if (!det) return null;
      const s = ((u[0] - p[0]) * r2[1] - (u[1] - p[1]) * r2[0]) / det;
      const w = ((u[0] - p[0]) * r1[1] - (u[1] - p[1]) * r1[0]) / det;
      return s > 0 && s < 1 && w > 0 && w < 1 ? [p[0] + r1[0] * s, p[1] + r1[1] * s] : null;
    };
    for (let pass = 0, cut = true; cut; pass++) {
      if (pass > count) throw new Error('FAILED');
      cut = false;
      for (let i = 0; i < count && !cut; i++) {
        for (let span = 2; span <= reach && !cut; span++) {
          const j = (i + span) % count;
          const at = crossing(inner[i], inner[(i + 1) % count], inner[j], inner[(j + 1) % count]);
          if (!at) continue;
          for (let k = 1; k <= span; k++) inner[(i + k) % count] = at;
          cut = true;
        }
      }
    }
    // Points in one place are set a micron apart, back along the piece coming in.
    const same = (p, q) => p[0] === q[0] && p[1] === q[1];
    const start = inner.findIndex((p, i) => !same(p, inner[(i + count - 1) % count]));
    if (start < 0) throw new Error('FAILED');
    for (let n = 0; n < count;) {
      const first = (start + n) % count;
      let run = 1;
      while (run < count - n && same(inner[(first + run) % count], inner[first])) run++;
      if (run > 1) {
        const [c, before] = [inner[first], inner[(first + count - 1) % count]];
        const back = [before[0] - c[0], before[1] - c[1]];
        const step = Math.min(1e-3 / (Math.hypot(...back) || 1), 1 / (run + 1));
        for (let k = 0; k < run - 1; k++) inner[(first + k) % count] = [c[0] + back[0] * step * (run - 1 - k), c[1] + back[1] * step * (run - 1 - k)];
      }
      n += run;
    }
    return inner;
  }

  // checked: how near the hollow comes to the outside is measured after, by who asks for it.
  function shellJoined(base, face, wall, all, checked = false) {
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
        for (; !made.IsEmpty(); made.RemoveFirst()) inner.push(fresh(made.First()));
        made.delete();
        if (none) return null;
      }
      if (!inner.length || inner.some((one) => !(r.measureArea(one) > 1e-9))) return null;
      if (checked) return fresh(maker.Shape());
      // makeCompound deletes the faces it is given: these are not the solid's own.
      const near = r.measureDistanceBetween(compoundOf(inner), compoundOf(kept()));
      return near > wall * (1 - 1e-3) - 1e-3 ? fresh(maker.Shape()) : null;
    } catch {
      return null;
    } finally {
      open.delete();
      maker.delete();
    }
  }

  const OVERSHOOT = 0.02; // millimeters (cappedShell): well over the kernel's tolerance, too little to show in a corner
  // The kernel leaves a flat face open by carrying its neighbors' inner faces on until they reach it.
  // Those of a rounded edge never do, as they run level where they end, and the walls come back
  // without a ceiling or an opening. So the whole solid is moved in by a wall, the open face too,
  // and what lies between that face and where it moved to (its cap) is taken out with the rest.
  // Straight up from the cap is right only where each neighbor meets the open face square or runs
  // on from it smoothly: null where one does not, and where the walls cannot be made. A round no
  // larger than the wall has no inner face, and leaves a sharp corner inside; every flat face has
  // one. all: each inner face is joined to every other. A round just as large as the wall comes to
  // faces of no area, where the kernel mostly fails. There are two ways past that, each of which
  // works on solids the other does not: an intersection join, with those faces left out and the rest
  // sewn, or moving in further than the wall (past), which sharpens those corners, and back out.
  function cappedShell(base, face, wall, all, { join = 'GeomAbs_Arc', past = 0 } = {}) {
    const oc = r.getOC();
    const faces = base.faces;
    const open = faces[face];
    if (String(open.geomType) !== 'PLANE') return null;
    const out = unit(tuple(open.normalAt()));
    const others = faces.filter((_, index) => index !== face);
    const made = [];
    const keep = (shape) => (made.push(shape), shape);
    const makers = [];
    const filled = (list) => list.filter((one) => r.measureArea(one) > 1e-9);
    const offset = (shape, by, how) => {
      const maker = new oc.BRepOffsetAPI_MakeOffsetShape();
      makers.push(maker);
      maker.PerformByJoin(shape.wrapped, by, 1e-3, oc.BRepOffset_Mode.BRepOffset_Skin, all, false, oc.GeomAbs_JoinType[how], false);
      if (!maker.IsDone()) throw new Error('FAILED');
      return keep(fresh(maker.Shape()));
    };
    try {
      for (const edge of open.edges) {
        const beside = others.find((one) => one.edges.some((other) => other.isSame(edge)));
        if (!beside) return null;
        const lean = Math.abs(dot(out, unit(normalBeside(edge, beside))));
        if (lean > 1e-4 && lean < 1 - 1e-4) return null;
      }
      let cavity = offset(base, -wall - past, join);
      if (past) cavity = offset(cavity, past, 'GeomAbs_Intersection');
      // The faces a face of the solid has become.
      const movedIn = (one) => makers.reduce((list, maker) => list.flatMap((from) => {
        const next = maker.Generated(from.wrapped);
        const inner = [];
        for (; !next.IsEmpty(); next.RemoveFirst()) inner.push(keep(fresh(next.First())));
        next.delete();
        return filled(inner);
      }), [one]);
      const caps = movedIn(open);
      if (!caps.length || others.some((one) => String(one.geomType) === 'PLANE' && !movedIn(one).length)) return null;
      const sides = cavity.faces;
      if (!(cavity instanceof r.Solid) || filled(sides).length < sides.length) cavity = keep(solidOfShells([keep(sewnShell(filled(sides)))]));
      // The kernel can give back a hollow turned inside out or counted twice over, or too near the
      // outside: that is asked first, as cutting it out takes far longer.
      const outside = keep(compoundOf(others.map((one) => one.clone())));
      if (!(r.measureVolume(cavity) > TIGHT) || !apartBy(cavity, outside, wall)) return null;
      let walls = keep(base.cut(cavity));
      for (const cap of caps) walls = keep(walls.cut(keep(facePrism(cap, mul(out, wall)))));
      const taken = r.measureVolume(cavity) + wall * caps.reduce((sum, cap) => sum + r.measureArea(cap), 0);
      const solid = r.measureVolume(base);
      if (Math.abs(solid - taken - r.measureVolume(walls)) > solid * 1e-4) return null;
      made.splice(made.indexOf(walls), 1);
      return walls;
    } catch {
      return null;
    } finally {
      for (const one of [...made, ...makers]) one.delete();
    }
  }

  // Whether a round of a solid is as large as the wall, as near as cappedShell's overshoot passes.
  // How large it is is read from three points across the middle of the face, either way over it, as
  // a round along a curved edge is on no surface that has a radius to give.
  function roundedBy(base, wall) {
    return base.faces.some((face) => {
      if (String(face.geomType) === 'PLANE') return false;
      const surface = new (r.getOC().BRepAdaptor_Surface)(face.wrapped, true);
      try {
        const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
        const point = (f, g) => { const p = surface.Value(u0 + (u1 - u0) * f, v0 + (v1 - v0) * g); const at = [p.X(), p.Y(), p.Z()]; p.delete(); return at; };
        return [(t) => point(t, 0.5), (t) => point(0.5, t)].some((across) => {
          const circle = circleThrough(across(0.2), across(0.5), across(0.8));
          return Boolean(circle) && Math.abs(circle.radius - wall) < OVERSHOOT;
        });
      } finally {
        surface.delete();
      }
    });
  }

  // The walls of a solid whose rounds about as large as the wall the kernel cannot move in, as on an
  // L shape or a box on a wider foot: the hollow of the same solid without those rounds, taken out
  // of it. A round that small leaves nothing of itself inside, but for one in an inward corner,
  // where the wall comes out a little thicker.
  function unroundedShell(base, face, wall) {
    const made = [];
    const keep = (shape) => (made.push(shape), shape);
    try {
      const faces = base.faces;
      const open = faces[face];
      if (String(open.geomType) !== 'PLANE') return null;
      const rounds = smallRounds(faces, wall);
      const [filled, trimmed] = [1, -1].map((sign) => rounds.filter((one) => one.sign === sign).map(({ solid }) => keep(solid())));
      if (!filled.length && !trimmed.length) return null;
      let sharp = base;
      if (filled.length) sharp = keep(atOnce('BRepAlgoAPI_Fuse', sharp, filled));
      if (trimmed.length) sharp = keep(atOnce('BRepAlgoAPI_Cut', sharp, trimmed));
      if (!isValid(sharp)) return null;
      const [n, at] = [unit(tuple(open.normalAt())), tuple(open.center)];
      const same = sharp.faces.findIndex((one) => String(one.geomType) === 'PLANE' && dot(unit(tuple(one.normalAt())), n) > 1 - 1e-9
        && Math.abs(dot(n, sub(tuple(one.center), at))) < 1e-6 && r.measureDistanceBetween(one, open) < 1e-6);
      if (same < 0) return null;
      const [low, high] = base.boundingBox.bounds;
      const size = len(sub(high, low));
      const across = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
      const above = keep(r.drawRectangle(size * 8, size * 8).sketchOnPlane(new r.Plane(sub(at, mul(n, wall)), across, n)).extrude(size * 8));
      const outside = keep(compoundOf(faces.filter((_, index) => index !== face).map((one) => one.clone())));
      // The hollow of the sharp solid rounds its inward corners. Where rounds ran into one of those,
      // that leaves the wall too thin, and a hollow with a square corner there is tried.
      for (const way of [() => shelled(sharp, same, wall), () => cappedShell(sharp, same, wall, false, { join: 'GeomAbs_Intersection' })]) {
        const walls = way();
        if (!walls) continue;
        const hollow = keep(sharp.cut(keep(walls)));
        // What lies a wall below the open face is checked against the rounded solid itself.
        if (apartBy(keep(hollow.cut(above)), outside, wall)) return base.cut(hollow);
      }
      return null;
    } catch {
      return null;
    } finally {
      for (const one of made) one.delete();
    }
  }

  // The rounds that leave nothing of themselves inside walls of a thickness, each along a straight
  // edge between two flat faces: for each, the wedge between it and the edge it took the place of,
  // to add to the solid (sign 1), or to take out of it where the edge is an inward corner (sign -1).
  // One a tenth larger than the wall still counts: left out, it takes a twenty-fifth off the wall
  // along that edge, within what the walls are checked to.
  const SMALL_ROUND = 1.1; // walls
  // The same of a round along a whole circle, as at the foot of a cup: the corner between its two
  // sides, turned about the circle's axis.
  function ringRound(faces, face, wall) {
    const rims = face.edges.filter((edge) => String(edge.geomType) === 'CIRCLE' && len(sub(tuple(edge.startPoint), tuple(edge.endPoint))) < TIGHT).flatMap((edge) => {
      const beside = faces.find((other) => other !== face && other.edges.some((one) => one.isSame(edge)));
      const circle = circleThrough(tuple(edge.pointAt(0)), tuple(edge.pointAt(1 / 3)), tuple(edge.pointAt(2 / 3)));
      if (!beside || !circle) return [];
      const n = unit(normalBeside(edge, beside));
      return len(cross(n, unit(normalBeside(edge, face)))) < 1e-4 ? [{ circle, n, edge, at: tuple(edge.pointAt(0.5)) }] : [];
    });
    if (rims.length !== 2 || faces.length < 2) return null;
    const { center, axis } = rims[0].circle;
    const across = unit(sub(tuple(rims[0].edge.startPoint), center)); // its seam where the round has its own
    // Each side where it meets the round, halfway along its edge, turned to one section: how far out
    // and how far along the axis.
    const [p, q] = rims.map(({ circle, n, at }) => {
      const out = unit(sub(at, circle.center));
      return { at: [circle.radius, dot(sub(circle.center, center), axis)], n: [dot(n, out), dot(n, axis)] };
    });
    const det = p.n[0] * q.n[1] - p.n[1] * q.n[0];
    if (Math.abs(det) < 0.1) return null;
    const [c, d] = [p, q].map((one) => one.n[0] * one.at[0] + one.n[1] * one.at[1]);
    const corner = [(c * q.n[1] - d * p.n[1]) / det, (p.n[0] * d - q.n[0] * c) / det];
    if (!(corner[0] > 0)) return null;
    const turn = Math.atan2(Math.abs(det), p.n[0] * q.n[0] + p.n[1] * q.n[1]);
    if (Math.hypot(corner[0] - p.at[0], corner[1] - p.at[1]) / Math.tan(turn / 2) > wall * SMALL_ROUND) return null;
    const sign = Math.sign((corner[0] - q.at[0]) * p.n[0] + (corner[1] - q.at[1]) * p.n[1]);
    const place = ([out, up]) => add(center, add(mul(across, out), mul(axis, up)));
    return { sign, solid: () => r.revolution(r.makeFace(loopWire([p.at, corner, q.at].map(place))), center, axis, 360) };
  }
  function smallRounds(faces, wall) {
    const planar = (face) => String(face.geomType) === 'PLANE';
    const found = [];
    const corners = faces.map(facePoints);
    const touching = (pts) => faces.flatMap((_, i) => (corners[i].some((p) => pts.some((q) => len(sub(p, q)) < CORNER_NEAR)) ? [i] : []));
    faces.forEach((face, index) => {
      if (String(face.geomType) === 'TORUS') {
        const ring = ringRound(faces, face, wall);
        if (ring) found.push(ring);
        return;
      }
      if (String(face.geomType) !== 'CYLINDRE') return;
      const round = roundOf(face);
      if (!round || round.size > wall * SMALL_ROUND) return;
      const { at, dir, size } = round;
      const sides = face.edges.filter((edge) => String(edge.geomType) === 'LINE').flatMap((edge) => {
        const beside = faces.find((other) => other !== face && planar(other) && other.edges.some((one) => one.isSame(edge)));
        if (!beside) return [];
        const n = unit(tuple(beside.normalAt()));
        const p = sub(tuple(edge.startPoint), at);
        const out = sub(p, mul(dir, dot(p, dir))); // from the axis to the edge
        return Math.abs(Math.abs(dot(out, n)) - size) < 1e-5 * Math.max(1, size) ? [{ n, out, sign: Math.sign(dot(out, n)) }] : [];
      });
      if (sides.length !== 2 || sides[0].sign !== sides[1].sign) return;
      const sign = sides[0].sign;
      const apart = 1 + dot(sides[0].n, sides[1].n);
      if (apart < 0.1) return; // almost folded back on itself
      const section = [sides[0].out, mul(add(sides[0].out, sides[1].out), 1 / apart), sides[1].out].map((out) => add(at, out));
      // Where the wedge stops at each end: at the flat face the edge ran up to, or past it by the
      // round's size where that face leans the other way and the round turned the corner with it.
      const levels = corners[index].map((p) => dot(sub(p, at), dir));
      const ends = [-1, 1].map((way) => {
        const last = way > 0 ? Math.max(...levels) : Math.min(...levels);
        const here = corners[index].filter((_, i) => Math.abs(levels[i] - last) < size * 1.5);
        const first = touching(here);
        const near = new Set([...first, ...touching(first.filter((i) => !planar(faces[i]) && i !== index).flatMap((i) => corners[i]))]);
        const flats = [...near].filter((i) => planar(faces[i])).map((i) => ({ n: unit(tuple(faces[i].normalAt())), p: tuple(faces[i].center) }))
          .filter(({ n }) => Math.abs(dot(n, dir)) > 0.1);
        const stops = flats.filter(({ n }) => dot(n, dir) * way * sign > 0);
        const along = ({ n, p }) => section.map((q) => dot(n, sub(p, q)) / dot(n, dir));
        if (stops.length) return stops.map(along).sort((a, b) => way * (a[1] - b[1]))[0];
        const past = flats.map(along).map((list) => way * Math.max(...list.map((value) => way * value)) + way * size);
        const end = way * Math.max(way * last, ...past.map((value) => way * value));
        return section.map(() => end);
      });
      const [low, high] = ends.map((end) => section.map((q, i) => add(q, mul(dir, end[i]))));
      const flat = (pts) => r.makeFace(loopWire(pts));
      found.push({ sign, solid: () => solidOfShells([sewnShell([flat(low), flat(high), ...[0, 1, 2].map((i) => flat([low[i], low[(i + 1) % 3], high[(i + 1) % 3], high[i]]))])]) });
    });
    return found;
  }

  // A solid with a freehand side that goes straight down from the open face to a flat floor, as a drawing
  // pulled up does: the outline of its hollow is worked out in the face's own plane, as a drawing's wall
  // is, which is far surer than moving each side in, and quicker. Null for any other solid.
  // whole: the solid the walls are wanted of, where base is that without its hinges (besideHinges).
  function prismShell(base, face, wall, whole = null) {
    const faces = base.faces;
    const open = faces[face];
    if (String(open.geomType) !== 'PLANE' || !faces.some((one) => DRAWN_FACES.includes(String(one.geomType)))) return null;
    const [n, at] = [unit(tuple(open.normalAt())), tuple(open.center)];
    const floors = faces.filter((one) => String(one.geomType) === 'PLANE' && dot(unit(tuple(one.normalAt())), n) < -1 + 1e-9);
    if (floors.length !== 1) return null;
    const deep = dot(n, sub(at, tuple(floors[0].center)));
    const solid = weighedDrawn(base);
    if (!(deep > wall + TIGHT) || Math.abs(solid - deep * r.measureArea(open)) > 3e-3 * solid) return null; // measured on triangles
    const plane = { o: at, x: unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), n };
    // The sides go straight down, so the walls are as thick as the outlines are apart: the curves themselves
    // are asked, as triangles cut off far more of a tight bend than a thin wall allows.
    const upright = (edge) => { const v = sub(tuple(edge.endPoint), tuple(edge.startPoint)); return len(cross(v, n)) < 1e-5 && Math.abs(len(v) - deep) < 1e-5; };
    const inEnds = (edge) => [0, 0.5, 1].every((t) => { const h = dot(n, sub(at, tuple(edge.pointAt(t)))); return Math.abs(h) < 1e-5 || Math.abs(h - deep) < 1e-5; });
    if (!base.edges.every((edge) => inEnds(edge) || upright(edge))) return null;
    const pointsOn = (edges) => edges.map((edge) => {
      const count = String(edge.geomType) === 'LINE' ? 1 : Math.max(8, Math.min(3000, Math.ceil(edge.length / Math.min(0.25, wall / 4))));
      return Array.from({ length: count + 1 }, (_, i) => { const p = sub(tuple(edge.pointAt(i / count)), at); return [dot(p, plane.x), dot(p, y)]; });
    });
    const y = cross(n, plane.x);
    const sides = pointsOn(open.edges);
    // By the kernel's own outline of the hollow, and by one drawn anew where that comes too near the side.
    for (const own of [true, false]) {
      const made = [];
      const keep = (shape) => (made.push(shape), shape);
      const before = how.walls;
      try {
        how.walls = own;
        const down = (wire) => keep(facePrism(keep(r.makeFace(wire)), mul(n, wall - deep)));
        const inner = wallLoops(straightened(open.clone().outerWire()), plane, { t: wall, out: false }).map(down);
        const holes = open.clone().innerWires().map((wire) => wallLoops(straightened(wire), plane, { t: wall, out: true })[0]).map(down);
        if (!inner.length) return null;
        const hollows = holes.length ? inner.map((one) => keep(atOnce('BRepAlgoAPI_Cut', one, holes))) : inner;
        const rounds = inner.map((one) => pointsOn(one.faces.filter((side) => levelWith(side, n, at)).flatMap((side) => side.edges)));
        const gaps = holes.map((one) => pointsOn(one.faces.filter((side) => levelWith(side, n, at)).flatMap((side) => side.edges)));
        if (hollows.some((one) => !(weighedDrawn(one) > TIGHT)) || [...rounds, ...gaps].some((pts) => !clearOf(pts, sides, wall - Math.max(0.05 * wall, 0.03)))) continue;
        const from = whole || base;
        const right = (walls) => walls.solids.length === 1 && Math.abs(weighedDrawn(from) - hollows.reduce((sum, one) => sum + weighedDrawn(one), 0) - weighedDrawn(walls)) < 3e-3 * solid && isValid(walls);
        // Put together from its faces, as cutting takes the kernel seconds where the walls are thin; and cut.
        for (const way of [() => (holes.length ? null : openedInto(from, open, n, at, hollows)), () => atOnce('BRepAlgoAPI_Cut', from, hollows)]) {
          let walls = null;
          try { walls = way(); } catch { /* the next */ }
          if (walls && right(walls)) return walls;
          walls?.delete();
        }
      } catch { /* the other outline */ } finally {
        how.walls = before;
        for (const one of made) one.delete();
      }
    }
    return null;
  }

  // The walls of a solid whose sides beside the open face lean out from it, as a post does that comes
  // through the side of a box: the kernel cannot carry their inner faces on to the opening. The hollow with
  // no opening is made instead, and opened straight down from the face, a wall in from its outline.
  function cutOpenShell(base, face, wall) {
    const made = [];
    const keep = (shape) => (made.push(shape), shape);
    try {
      const open = base.faces[face];
      if (String(open.geomType) !== 'PLANE' || open.clone().innerWires().length) return null;
      const [n, at] = [unit(tuple(open.normalAt())), tuple(open.center)];
      const plane = { o: at, x: unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), n };
      const mouths = wallLoops(straightened(open.clone().outerWire()), plane, { t: wall, out: false });
      if (!mouths.length) return null;
      const inner = hollowIn(base, -1, wall);
      if (!inner) return null;
      const ways = mouths.map((mouth) => keep(facePrism(keep(r.makeFace(mouth)), mul(n, -1.01 * wall))));
      const outside = keep(compoundOf(base.faces.filter((_, f) => f !== face).map((one) => one.clone())));
      // What bulges out over the opening is across open air from it, not across a wall.
      const size = 4 * len(sub(...base.boundingBox.bounds));
      const above = keep(r.drawRectangle(size, size).sketchOnPlane(new r.Plane(at, plane.x, n)).extrude(size));
      const behind = keep(atOnce('BRepAlgoAPI_Cut', outside, [above]));
      if (!apartBy(keep(inner), outside, wall) || !apartBy(keep(compoundOf(ways.map((one) => one.clone()))), behind, wall)) return null;
      const hollow = keep(atOnce('BRepAlgoAPI_Fuse', inner, ways));
      if (hollow.solids.length !== 1) return null;
      const walls = atOnce('BRepAlgoAPI_Cut', base, [hollow]);
      const solid = weighedDrawn(base);
      return walls.solids.length === 1 && Math.abs(solid - weighedDrawn(hollow) - weighedDrawn(walls)) < 3e-3 * solid && isValid(walls) ? walls : null;
    } catch {
      return null;
    } finally {
      for (const one of made) one.delete();
    }
  }

  // The walls of a solid turned about an axis whose side closes on it, as an egg's does, open at the flat
  // face across the axis at one end: the kernel cannot move a side in that comes to a point. Its outline,
  // from the edge of the opening to the axis, is made whole by its mirror images in the axis and in the
  // opening, so that the inside is a wall from the side up to the opening too, and moved in as a drawing's
  // wall is; what is left of it on one side of both is turned. Null for any other solid.
  function turnedShell(base, face, wall) {
    const oc = r.getOC();
    const made = [];
    const keep = (shape) => (made.push(shape), shape);
    try {
      const open = base.faces[face];
      if (String(open.geomType) !== 'PLANE' || open.edges.length !== 1 || String(open.edges[0].geomType) !== 'CIRCLE') return null;
      const [n, at] = [unit(tuple(open.normalAt())), tuple(open.center)];
      const x = unit(sub(tuple(open.edges[0].startPoint), at));
      const y = cross(n, x);
      const flat = (p) => [Math.hypot(dot(sub(p, at), x), dot(sub(p, at), y)), dot(sub(p, at), n)];
      const placed = ([across, up]) => add(at, add(mul(x, across), mul(n, up)));
      // Each other face as a line beside the axis: the seam of one that is turned, brought round to one side, or
      // the straight line across a flat one.
      const lines = [];
      for (const [f, one] of base.faces.entries()) {
        if (f === face) continue;
        if (String(one.geomType) === 'PLANE') {
          if (Math.abs(dot(unit(tuple(one.normalAt())), n)) < 1 - 1e-9 || one.edges.some((edge) => String(edge.geomType) !== 'CIRCLE')) return null;
          const radii = one.edges.map((edge) => flat(tuple(edge.startPoint)));
          if (radii.length > 2) return null;
          lines.push(keep(lineEdge(placed(radii[0]), placed(radii[1] || [0, radii[0][1]]))));
          continue;
        }
        const own = lent(oc.TopoDS.Face(one.wrapped));
        const seam = one.edges.find((edge) => !oc.BRep_Tool.Degenerated(edge.wrapped) && oc.BRep_Tool.IsClosed(edge.wrapped, own));
        if (!seam) return null;
        const away = sub(tuple(seam.pointAt(0.5)), at);
        lines.push(keep(seam.clone().rotate(-Math.atan2(dot(away, y), dot(away, x)) * 180 / Math.PI, at, n)));
      }
      const ends = lines.flatMap((line) => [tuple(line.startPoint), tuple(line.endPoint)]);
      const alone = ends.filter((p, i) => !ends.some((q, j) => i !== j && len(sub(p, q)) < 1e-5)).map(flat);
      if (alone.length !== 2 || !alone.some(([, up]) => Math.abs(up) < 1e-5) || !alone.some(([across, up]) => across < 1e-5 && up < -wall)) return null;
      // In order from the opening to the axis, and so on round the whole outline, as a wire is put together.
      const chain = [];
      for (let from = placed(alone.find(([, up]) => Math.abs(up) < 1e-5)); lines.length;) {
        const next = lines.findIndex((line) => [line.startPoint, line.endPoint].some((p) => len(sub(tuple(p), from)) < 1e-5));
        if (next < 0) return null;
        const [line] = lines.splice(next, 1);
        const [a, b] = [tuple(line.startPoint), tuple(line.endPoint)];
        from = len(sub(a, from)) < 1e-5 ? b : a;
        chain.push(line);
      }
      const both = (list, way) => [...list, ...list.map((line) => keep(line.clone().mirror(new r.Plane(at, cross(way, y), way), at))).reverse()];
      const whole = r.assembleWire(both(both(chain, x), n));
      const size = len(sub(...base.boundingBox.bounds));
      const plane = { o: at, x, n: cross(x, n) };
      const quarter = keep(r.makeFace(loopWire([placed([0, 0]), placed([size, 0]), placed([size, -size]), placed([0, -size])])));
      const inside = keep(compoundOf(wallLoops(straightened(whole), plane, { t: wall, out: false }).map((loop) => r.makeFace(loop))));
      const hollows = atOnce('BRepAlgoAPI_Common', inside, [quarter]).faces.map((one) => keep(r.revolution(one, at, n, 360)));
      const [solid, taken] = [weighedDrawn(base), hollows.reduce((sum, one) => sum + weighedDrawn(one), 0)];
      const outside = keep(compoundOf(base.faces.filter((_, f) => f !== face).map((one) => one.clone())));
      // All of it opens at the face: a neck the walls close off would leave the rest sealed inside.
      if (hollows.some((one) => !one.faces.some((side) => levelWith(side, n, at)))) return null;
      if (!(taken > TIGHT) || !apartBy(keep(compoundOf(hollows.map((one) => one.clone()))), outside, wall)) return null;
      for (const way of [() => openedInto(base, open, n, at, hollows), () => atOnce('BRepAlgoAPI_Cut', base, hollows)]) {
        let walls = null;
        try { walls = way(); } catch { /* the next */ }
        if (walls && walls.solids.length === 1 && Math.abs(solid - taken - weighedDrawn(walls)) < 3e-3 * solid && isValid(walls)) return walls;
        walls?.delete();
      }
      return null;
    } catch {
      return null;
    } finally {
      for (const one of made) one.delete();
    }
  }

  // Whether a face is flat and in the plane through at with n its way out.
  const levelWith = (one, n, at) => String(one.geomType) === 'PLANE' && Math.abs(dot(unit(tuple(one.normalAt())), n)) > 1 - 1e-9 && Math.abs(dot(n, sub(tuple(one.center), at))) < 1e-6;

  // Whether two sets of lines in a plane, each a list of points, are nowhere nearer than limit.
  function clearOf(lines, others, limit) {
    const segments = (list) => list.flatMap((pts) => pts.slice(1).map((q, i) => [pts[i], q]));
    const off = ([x, y], [[a, b], [c, d]]) => {
      const [u, v] = [c - a, d - b];
      const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
      return (x - a - t * u) ** 2 + (y - b - t * v) ** 2;
    };
    const [mine, theirs] = [segments(lines), segments(others)];
    const near = (points, sides) => points.some((pts) => pts.some((p) => sides.some((side) => off(p, side) < limit * limit)));
    return !near(lines, theirs) && !near(others, mine);
  }

  // A solid with hollows let into it at a flat face, or where that face (open, its way out n, a point of
  // it at) is on it now: its own faces and theirs, and the rim round them.
  function openedInto(solid, open, n, at, hollows) {
    const level = (one) => levelWith(one, n, at) && dot(tuple(one.normalAt()), n) > 0;
    const faces = solid.faces;
    const top = faces.filter((one) => level(one) && r.measureDistanceBetween(one, open) < 1e-6);
    if (top.length !== 1) return null;
    const inside = hollows.map((one) => one.faces);
    const mouths = inside.map((list) => list.filter(level));
    if (mouths.some((list) => list.length !== 1) || top[0].clone().innerWires().length) return null;
    const rims = atOnce('BRepAlgoAPI_Cut', top[0], mouths.map(([one]) => one)).faces;
    if (rims.length !== 1) return null;
    const walls = welded([...faces.filter((one) => one !== top[0]).map((one) => one.clone()), ...inside.flatMap((list, i) => list.filter((one) => one !== mouths[i][0]).map((one) => one.clone())), rims[0]]);
    if (!isValid(walls)) r.getOC().BRepLib.SameParameter(walls.wrapped, 1e-5, true); // sewn edges can stray from their faces by more than they say
    return walls;
  }

  // Whether two shapes lie a wall apart, give or take what their meshes cut off round curves: each
  // one's points are measured from the other's triangles. The kernel's own distance takes seconds
  // between solids of many faces, and fails between two round faces about one axis.
  function apartBy(one, other, wall) {
    const setting = { tolerance: Math.min(0.02, wall * 0.01), angularTolerance: 0.15 };
    const meshes = [one, other].map((shape) => meshAt(shape.wrapped, setting));
    const limit = wall * 0.95;
    const clear = ({ positions: points }, { positions, indices }) => {
      const triangles = Float64Array.from({ length: indices.length * 3 }, (_, i) => positions[indices[Math.floor(i / 3)] * 3 + (i % 3)]);
      // The triangles that come within reach of each cell of a grid, so that a point is measured
      // only from those of its own cell.
      const [low, high] = [[0, 1, 2].map(() => Infinity), [0, 1, 2].map(() => -Infinity)];
      for (let i = 0; i < positions.length; i++) {
        low[i % 3] = Math.min(low[i % 3], positions[i] - limit);
        high[i % 3] = Math.max(high[i % 3], positions[i] + limit);
      }
      const cell = Math.max(limit, Math.max(...sub(high, low)) / 40);
      const cellOf = (value, i) => Math.floor((value - low[i]) / cell);
      const [nx, ny] = [0, 1].map((i) => cellOf(high[i], i) + 1);
      const cells = new Map();
      for (let t = 0; t < triangles.length; t += 9) {
        const [from, to] = [[0, 0, 0], [0, 0, 0]];
        for (let i = 0; i < 3; i++) {
          const [a, b, c] = [triangles[t + i], triangles[t + 3 + i], triangles[t + 6 + i]];
          from[i] = cellOf(Math.min(a, b, c) - limit, i);
          to[i] = cellOf(Math.max(a, b, c) + limit, i);
        }
        for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) {
          const at = (z * ny + y) * nx + x;
          const list = cells.get(at);
          if (list) list.push(t);
          else cells.set(at, [t]);
        }
      }
      for (let i = 0; i < points.length; i += 3) {
        const p = [points[i], points[i + 1], points[i + 2]];
        if (p.some((value, k) => value < low[k] || value > high[k])) continue;
        const [x, y, z] = p.map(cellOf);
        for (const t of cells.get((z * ny + y) * nx + x) || []) if (squaredToTriangle(...p, triangles, t) < limit * limit) return false;
      }
      return true;
    };
    return clear(meshes[0], meshes[1]) && clear(meshes[1], meshes[0]);
  }

  return { solidsBool, textOf, hollowed, hollowable };
}
