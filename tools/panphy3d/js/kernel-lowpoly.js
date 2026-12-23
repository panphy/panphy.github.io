/* PanPhy3D kernel: low-poly solids: curved faces remeshed as facets (low-poly.js), all of them or
   some. Part of kernel-core.js. */

import { add, cross, dot, flatness, len, mul, sub, unit } from './geom.js?v=20261223b';
import { DETAIL, INTO, lowPoly, lowPolyFace, SAME } from './low-poly.js?v=20261223b';
import { openSides, uncollapsed } from './mesh-simplify.js?v=20261223b';
import { TIGHT, tuple } from './kernel-base.js?v=20261223b';

// The settings a solid's mesh is made at for its low-poly version, until one is closed: coarser than
// an export's, as its facets are far larger. tolerance: for an object 100 mm across.
export const FACETED = [
  { tolerance: 0.25, angularTolerance: 0.15 },
  { tolerance: 0.25, angularTolerance: 0.12 },
  { tolerance: 0.1, angularTolerance: 0.15 },
  { tolerance: 0.1, angularTolerance: 0.1 }
];

const NARROW = 0.01; // millimeters: about half the width of a flat face too narrow for straight sides, as a merge can leave

export function lowPolyParts(kernel) {
  const {
    r, lent, fresh, lineEdge, shellsOf, together, isValid, CORNER_NEAR, straightEdge, cornerPoint, gridPatch, loopWire, solidOfShells, boundsOf,
    reversedIn, meshAt, solidOf
  } = kernel;

  // The low-poly version of the solid whose BREP text is p.brep, where that solid stood, grown by
  // p.k about the origin. p.detail: about how many faces; 0 gives the smooth solid itself.
  // p.only: the faces of it that are made low poly, by their places in shape.faces, the others being
  // kept as they are: each with its facets as they were made before ({ p, t }, the numbers of their
  // points and the places of those in each triangle), or with how many it is to have now, or null for
  // as many as suit it. Those that are facets already stay just as they are.
  // told is filled with from, the face of the smooth solid that each face made comes from; facets, how
  // many each of those in only has; and patches, their facets, as p.only takes them.
  function lowPolyOf({ brep, detail, k = 1, only = null }, told = {}) {
    const smooth = r.deserializeShape(brep);
    let made = smooth;
    if (detail !== 0) {
      try {
        if (only) made = partLowPoly(smooth, only, told);
        else {
          // As a solid it can have a face or two more or fewer than as a mesh, where triangles are
          // just about in one plane: it is then asked for as many fewer or more.
          const sides = sidesOf(smooth);
          const whole = (mesh) => ({ ...mesh, faceOf: mesh.faceOf.map((f) => sides[f]) });
          let mesh = whole(facetedMesh(smooth));
          let fine = 1;
          const want = Math.max(DETAIL.least, Math.min(DETAIL.most, detail));
          let best = null;
          for (let i = 0, ask = want; i < 4; i++) {
            let made = null;
            while (!made) {
              try {
                made = lowPoly(mesh, ask);
              } catch (error) {
                // More strips than the mesh of a rounded side has sides.
                if (error?.message !== 'FINER' || fine > 20) throw error;
                fine *= 1.3 * error.by;
                mesh = whole(uncollapsed(finerOn(smooth, facetedSize(smooth), new Map(smooth.faces.flatMap((face, f) => (['CYLINDRE', 'CONE', 'EXTRUSION_SURFACE'].includes(String(face.geomType)) ? [[f, fine]] : []))))));
              }
            }
            const { positions, indices, faces } = made;
            const solid = solidOf({ positions, indices }, true);
            const count = solid.faces.length;
            if (!best || Math.abs(count - want) < Math.abs(best.count - want)) best = { solid, count };
            if (count === want || faces !== ask) break;
            ask += want - count;
          }
          made = best.solid;
        }
      } catch (error) {
        const known = error instanceof Error && ['NO_CURVES', 'LOW_POLY_FINE', 'LOW_POLY_THIN'].includes(error.message);
        throw known ? error : new Error('NO_LOW_POLY');
      } finally {
        smooth.delete();
      }
    }
    return k === 1 ? made : made.scale(k, [0, 0, 0]);
  }

  // For each face of a solid, the first of those it is one side with, joined at seams alone, as the
  // two halves of an ellipse that was cut and merged again: how far round a side goes is how far they go together.
  function sidesOf(solid) {
    const faces = solid.faces;
    const up = faces.map((_, f) => f);
    const root = (f) => { while (up[f] !== f) f = up[f]; return f; };
    const curved = new Set(up.filter((f) => String(faces[f].geomType) !== 'PLANE'));
    for (const { edge, on } of sharedEdges(faces)) {
      const [a, b] = [...on];
      if (curved.has(a) && curved.has(b) && kernel.isJoin(edge, faces[a], faces[b])) up[Math.max(root(a), root(b))] = Math.min(root(a), root(b));
    }
    return up.map((_, f) => root(f));
  }

  // The mesh of a solid that its facets are made from, with faceOf. light: with few triangles on the
  // sides of threads, where those stay as they are.
  const facetedSize = (solid) => { const [low, high] = boundsOf(solid); return Math.max(...sub(high, low)) / 100; };
  function facetedMesh(solid, size = facetedSize(solid), light = false) {
    for (const { tolerance, angularTolerance } of FACETED) {
      const one = uncollapsed(meshAt(solid.wrapped, { tolerance: tolerance * size, angularTolerance, plain: !light, near: SAME }, true));
      if (!openSides(one, SAME)) return one;
    }
    return uncollapsed(meshAt(solid.wrapped, { ...FACETED[0], tolerance: FACETED[0].tolerance * size, plain: !light, near: SAME }, true));
  }

  // A shape with some of its faces made low poly (only, as lowPolyOf takes it), and told filled.
  function partLowPoly(shape, only, told) {
    const solids = shape.solids;
    const starts = [];
    solids.reduce((first, solid) => { starts.push(first); return first + solid.faces.length; }, 0);
    const from = [];
    const facets = {};
    const patches = {};
    const made = solids.map((solid, n) => {
      const start = starts[n];
      const count = (starts[n + 1] ?? Infinity) - start;
      const own = Object.entries(only).map(([face, one]) => [Number(face) - start, one]).filter(([face]) => face >= 0 && face < count);
      if (!own.length) {
        solid.faces.forEach((_, f) => from.push(start + f));
        return solid;
      }
      const given = new Map(own.filter(([, one]) => one && typeof one === 'object').map(([face, one]) => [face, patchOf(one)]));
      const wanted = own.filter(([, one]) => !one || typeof one !== 'object');
      let out = null;
      const size = facetedSize(solid);
      for (const [face, want] of wanted) {
        out = faceLowPoly(solid, size, face, want && Math.max(1, Math.min(DETAIL.most, Math.round(want))), given);
        given.set(face, out.patch);
      }
      if (!out) out = withFacets(solid, given);
      from.push(...out.from.map((f) => (f < 0 ? f : f + start)));
      for (const [face, n] of out.counts) facets[face + start] = n;
      for (const [face, { P, F }] of given) patches[face + start] = { p: P.flat().map((x) => Math.round(x * 1e9) / 1e9), t: F.flat() };
      return out.solid;
    });
    Object.assign(told, { from, facets, patches });
    return together(made);
  }

  // A face's facets, from the numbers they are kept as.
  const triples = (list) => Array.from({ length: list.length / 3 }, (_, i) => [list[3 * i], list[3 * i + 1], list[3 * i + 2]]);
  const patchOf = ({ p, t }) => ({ P: triples(p), F: triples(t) });

  // One more face of a solid made low poly (want: to how many facets, or null), beside those that are
  // already (given, a Map of a face to its { P, F }): as withFacets gives it, with the face's own patch.
  // about: near the number is as good, as for facets inside a shell.
  function faceLowPoly(solid, size, face, want, given, about = false) {
    const faces = solid.faces;
    const borders = edgesRound(faces, new Set([face]));
    let mesh = facetedMesh(solid, size, !kernel.threadOf(faces[face]));
    let fine = 1; // how many times finer than the rest the face is meshed
    // The corners its neighbors have on the edges between, which are its own there.
    const fixed = new Map();
    const slivers = sliversBeside(faces, borders, new Set([face]));
    const made = new Map([...given, ...[...slivers.keys()].map((f) => [f, { P: [], F: [] }])]);
    for (const { on, nearest, ends } of borders) {
      const other = [...on].find((f) => f !== face);
      if (slivers.has(other)) fixed.set(other, ends);
      if (!given.has(other)) continue;
      const { P, F } = given.get(other);
      const rim = new Set(openSidesOf(F).flat());
      fixed.set(other, [...(fixed.get(other) || []), ...P.filter((p, v) => rim.has(v) && nearest(p).off < CORNER_NEAR * 10)]);
    }
    // Walls too thin for the facets it starts with may take smaller ones, and one with a number may
    // take as many laid out another way.
    const tried = (count, loose = false, layouts = 4) => {
      let best = null;
      for (let k = 0, tries = 0; k < layouts; tries++) {
        try {
          const patch = facetsFor(mesh, borders, { near: 0.75 * size, finer: [1, 1.6, 2.5, 4][k], loose, about }, face, count, made, fixed);
          if (!best || patch.off < best.off) best = { ...withFacets(solid, new Map([...given, [face, patch]])), patch, off: patch.off };
          if (!best.off || about || (k && best.off === 1)) return best;
          k++; // not quite the number: another layout may have it
        } catch (failed) {
          if (failed?.message === 'FINER' && tries < 12) {
            fine *= 1.3 * failed.by;
            mesh = uncollapsed(finerOn(solid, size, new Map([[face, fine]])));
            continue;
          }
          if (failed?.message === 'NO_CURVES' || (failed?.message === 'LOW_POLY_FINE' && !k)) throw failed;
          k++;
        }
      }
      return best;
    };
    let out = tried(want);
    // Where it cannot have the number with just its neighbors' corners, it has others than theirs.
    if (fixed.size && (want && !about ? out?.off !== 0 : !out)) {
      const own = tried(want, true);
      if (own && (!out || own.off < out.off)) out = own;
    }
    // Too few facets for the solid: the least it takes is looked for, up in steps and then back down.
    // So it is where a layout has come out far from the number: there can be one much nearer.
    if (want && (!out || (!about && out.off > Math.max(2, 0.1 * want)))) {
      const other = out;
      out = null;
      let [low, high] = [want, want];
      while (!out && high < Math.min(DETAIL.most, other ? want + other.off - 1 : 8 * want)) {
        low = high;
        high = Math.min(DETAIL.most, Math.max(high + 1, Math.round(high * 1.25)));
        out = tried(high, fixed.size > 0, 1);
      }
      while (out && high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        const one = tried(middle, fixed.size > 0, 1);
        if (one) [out, high] = [one, middle];
        else low = middle;
      }
      const has = (one) => (one ? Math.abs(one.counts.get(face) - want) : Infinity);
      if (has(other) <= has(out)) out = other;
    }
    if (!out) throw new Error('LOW_POLY_THIN');
    return out;
  }
  // The sides of some triangles that no other of them has, the way the one that has it runs.
  function openSidesOf(F) {
    const ways = new Map(F.flatMap((t) => t.map((a, k) => [`${a},${t[(k + 1) % 3]}`, [a, t[(k + 1) % 3]]])));
    return [...ways].filter(([, [a, b]]) => !ways.has(`${b},${a}`)).map(([, side]) => side);
  }

  // A solid's mesh (as meshAt's, with faceOf) that is finer on some of its faces: fine, a Map of a face
  // to how many times. Those are meshed first, and the ones beside them take the points on their
  // edges. meshAt would mesh them all again as coarsely as the rest, so this is read face by face.
  function finerOn(solid, size, fine) {
    const oc = r.getOC();
    oc.BRepTools.Clean(solid.wrapped, true);
    const [{ tolerance, angularTolerance }] = FACETED;
    const faces = solid.faces;
    const mesh = (shape, by) => new oc.BRepMesh_IncrementalMesh(shape, (tolerance * size) / by ** 2, false, angularTolerance / by, false).delete();
    for (const [face, by] of fine) mesh(faces[face].wrapped, by);
    mesh(solid.wrapped, 1);
    const out = { positions: [], indices: [], faceOf: [] };
    faces.forEach((face, f) => {
      const place = new oc.TopLoc_Location();
      const triangles = oc.BRep_Tool.Triangulation(face.wrapped, place, 0);
      const move = place.Transformation();
      const first = out.positions.length / 3;
      const back = reversedIn(face.wrapped);
      try {
        for (let i = 1; i <= triangles.NbNodes(); i++) {
          const p = triangles.Node(i);
          p.Transform(move);
          out.positions.push(p.X(), p.Y(), p.Z());
          p.delete();
        }
        for (let i = 1; i <= triangles.NbTriangles(); i++) {
          const t = triangles.Triangle(i);
          const [a, b, c] = [1, 2, 3].map((k) => first + t.Value(k) - 1);
          out.indices.push(a, ...(back ? [c, b] : [b, c]));
          out.faceOf.push(f);
          t.delete();
        }
      } finally {
        for (const temp of [move, triangles, place]) temp.delete();
      }
    });
    return { positions: Float32Array.from(out.positions), indices: Uint32Array.from(out.indices), faceOf: Int32Array.from(out.faceOf) };
  }

  // The facets of one of a solid's faces (as lowPolyFace makes them), with each corner on an edge of
  // the solid (borders, as edgesRound gives them) put right on it: { P, F, off }, off: how many facets it
  // is out. given and fixed: as lowPolyFace takes made and fixed. Corners that moved can
  // leave two facets in one plane, or no longer, so it is made again until it has the number.
  function facetsFor(mesh, borders, { near, finer, loose, about }, face, want, given, fixed) {
    const corners = borders.flatMap(({ ends }) => ends);
    const snap = (p) => corners.find((q) => len(sub(q, p)) < TIGHT * 100)
      || (borders.length && ((one) => (one.off < near ? one : null))(nearestOf(borders, p)) || { p }).p;
    let asked = want;
    let best = null;
    // The way a swept face runs, from its longest straight edge: the mesh's triangles give it only roughly.
    const side = borders.filter(({ straight, on }) => straight && on.has(face)).map(({ ends: [a, b] }) => sub(b, a)).reduce((a, b) => (len(b) > len(a) ? b : a), [0, 0, 0]);
    const axis = len(side) > TIGHT ? unit(side) : null;
    for (let i = 0; i < 5; i++) {
      let patch;
      try {
        patch = lowPolyFace(mesh, face, asked, { corners, finer, snap, made: given, fixed, loose, axis });
      } catch (error) {
        if (best) break;
        throw error;
      }
      const placed = onBorders(patch, borders, near);
      const count = facetGroups(placed, patch.F, patch.F.map(() => face), new Set(patch.rim.filter(({ round }) => round).map(({ f }) => f))).length;
      const off = want ? Math.abs(count - want) : 0;
      if (!best || off < best.off) {
        // The facets' own points alone.
        const used = [...new Set(patch.F.flat())];
        const at = new Map(used.map((v, n) => [v, n]));
        best = { P: used.map((v) => placed[v]), F: patch.F.map((t) => t.map((v) => at.get(v))), off };
      }
      if (off <= (about ? 0.2 * want : 0)) break;
      asked = Math.max(1, asked + want - count);
    }
    return best;
  }

  // Where each corner goes: the mesh it was found on cuts in from a curve.
  // One on a strip's end keeps its line along the strip, so that the strip stays flat.
  function onBorders({ P, F, stripOf, rim, swept }, borders, near) {
    const past = P.map(() => new Set()); // the faces beyond the rim at each corner
    for (const { a, b, beyond } of rim) for (const v of [a, b]) past[v].add(beyond);
    const strip = new Set(F.filter((_, i) => stripOf[i] !== null).flat());
    const lines = []; // the lines along the strips: where the corners on them were, seen along them, and where they go
    const across = (p) => sub(p, mul(swept, dot(p, swept)));
    return P.map((p, v) => {
      const on = borders.filter((one) => [...one.on].some((f) => past[v].has(f)));
      if (!on.length) return p;
      const end = on.flatMap((one) => one.ends).find((q) => len(sub(q, p)) < TIGHT * 100);
      if (end) return end;
      const nearest = (way) => on.map((one) => one.nearest(p, way)).reduce((x, y) => (y.off < x.off ? y : x));
      const best = nearestOf(on, p);
      if (best.off > near) return p; // no more than close to it
      const along = strip.has(v) && swept ? nearest(swept) : best;
      if (!(along.off < 3 * best.off + TIGHT)) return best.p;
      if (along === best) return best.p;
      // The edges at the two ends of a strip are only so near to one another seen along it: both go right on one line.
      const was = across(p);
      const line = lines.find((one) => len(sub(one.was, was)) < CORNER_NEAR);
      if (line) return len(sub(line.to, across(along.p))) < CORNER_NEAR * 5 ? add(line.to, mul(swept, dot(along.p, swept))) : along.p;
      lines.push({ was, to: across(along.p) });
      return along.p;
    });
  }

  // The edges that lie between two faces, each with those (on).
  function sharedEdges(faces) {
    const oc = r.getOC();
    const edges = new Map(); // its hash code -> { edge, on, ... }
    faces.forEach((face, f) => {
      for (const edge of face.edges) {
        if (oc.BRep_Tool.Degenerated(edge.wrapped)) continue;
        const alike = edges.get(edge.hashCode) || [];
        const same = alike.find((one) => one.edge.isSame(edge));
        if (same) same.on.add(f);
        else edges.set(edge.hashCode, [...alike, { edge, on: new Set([f]) }]);
      }
    });
    return [...edges.values()].flat().filter(({ on }) => on.size === 2);
  }

  // The edges round some of a solid's faces (only, a Map or Set), and between them, each with the
  // faces it is between (on), as curveAlong reads it.
  function edgesRound(faces, only) {
    const borders = sharedEdges(faces).filter(({ on }) => [...on].some((f) => only.has(f)));
    for (const one of borders) Object.assign(one, curveAlong(one.edge), { corners: [] });
    return borders;
  }

  // The slivers (ledgeOf) that a solid was given beside a face (one of only) when the face past it was
  // made low poly, where that has since become the solid's own, as when it is made a shell: as a Map of
  // a sliver to its curved edge. It is no more than what is between that edge and a straight line, with
  // a facet past it that meets the face nowhere else: the end of a slice of a post is as narrow, but
  // the flat side past it runs along the round one.
  function sliversBeside(faces, borders, only) {
    const oc = r.getOC();
    const out = new Map();
    for (const one of borders) {
      if (one.straight || one.closed) continue;
      const f = [...one.on].find((g) => !only.has(g));
      if (f === undefined) continue;
      const edges = faces[f].edges.filter((edge) => !oc.BRep_Tool.Degenerated(edge.wrapped));
      const side = edges.length === 2 && edges.find(straightEdge);
      if (!side) continue;
      const beside = faces[[...one.on].find((g) => only.has(g))];
      const past = faces.find((face, g) => g !== f && face.edges.some((edge) => edge.isSame(side)));
      if (!past || String(past.geomType) !== 'PLANE' || past.edges.some((edge) => beside.edges.some((other) => other.isSame(edge)))) continue;
      const [a, b] = one.ends;
      const way = unit(sub(b, a));
      const sag = Math.max(...[0.25, 0.5, 0.75].map((s) => { const d = sub(one.at(s), a); return len(sub(d, mul(way, dot(d, way)))); }));
      if (sag < 0.12 * len(sub(b, a)) && r.measureArea(faces[f]) < 0.03 * r.measureArea(beside)) out.set(f, one);
    }
    return out;
  }

  // A solid with some of its faces facets (patches, a Map of a face to its { P, F }) and the rest its own
  // still: { solid, from, counts }, from: the face each face of it is from; counts: how many facets
  // each of those has. The facets' corners on the rim are on the solid's edges, with straight sides
  // between them. A flat face beside them is made again to that outline, and its corners may be a
  // little off the edge. A curved one keeps its own edge, and a sliver of a face (a ledge) fills what is
  // between that and each straight side; or, where such a side would cross an opening, as round a hole
  // that stays, the facet there has the edge itself as a side.
  // kept: flat faces that keep their own edges too, as those too narrow for straight sides do.
  function withFacets(solid, patches, kept = new Set()) {
    const oc = r.getOC();
    const faces = solid.faces;
    const only = new Set(patches.keys());
    const flat = faces.map((face, f) => String(face.geomType) === 'PLANE' && !kept.has(f));
    let borders = edgesRound(faces, only);
    const slivers = sliversBeside(faces, borders, only);
    if (slivers.size) {
      for (const f of slivers.keys()) only.add(f);
      borders = edgesRound(faces, only);
    }

    for (const one of borders) {
      one.seam = [...one.on].every((g) => only.has(g));
      one.flat = !one.seam && flat[[...one.on].find((g) => !only.has(g))];
    }

    const { placed, F, faceOf, rim } = joinedPatches(patches);
    const seams = []; // { one, side, s, t }: those on an edge that another low-poly face has other corners on

    // The rim's sides along each edge of the solid, in order.
    const roundOf = new Map(); // a triangle with one of the solid's edges as a side -> { one, c, d }
    for (const { f, a, b } of rim) {
      const [p, q] = [placed[a], placed[b]];
      const middle = mul(add(p, q), 0.5);
      const found = borders.filter((one) => one.on.has(faceOf[f]) && (!one.seam && one.flat || Math.max(one.least(p), one.least(q)) < CORNER_NEAR * 10)).map((one) => {
        const [s, t] = [one.nearest(p), one.nearest(q)];
        return { one, s, t, off: Math.max(s.off, t.off) };
      }).filter(({ one, off }) => off < (one.flat ? Infinity : CORNER_NEAR * 10));
      if (!found.length) throw new Error('FAILED');
      // Of two edges that share both corners, the one whose middle the side is nearer to.
      const far = (x) => x.off + x.one.nearest(middle).off;
      const { one, s, t } = found.length === 1 ? found[0] : found.reduce((x, y) => (far(y) < far(x) ? y : x));
      if (one.seam) {
        seams.push({ one, face: faceOf[f], s: s.s, t: t.s, p, q });
        continue;
      }
      one.corners.push({ s: s.s, p }, { s: t.s, p: q });
      if (!one.flat && crossesOpening(one, p, q, placed[F[f].find((v) => v !== a && v !== b)])) {
        if (roundOf.has(f)) throw new Error('FAILED');
        roundOf.set(f, { one, c: { s: s.s, p }, d: { s: t.s, p: q }, top: placed[F[f].find((v) => v !== a && v !== b)] });
      }
    }
    const groups = facetGroups(placed, F, faceOf, new Set(roundOf.keys()));
    const made = []; // { face, from }
    const replaced = new Map(); // a curved edge's hash code -> [{ edge, sides }]: the straight ones in its place beside a flat face
    for (const one of borders) {
      if ([...one.on].every((f) => only.has(f)) || one.straight) continue;
      const [beyond, face] = only.has([...one.on][0]) ? [...one.on].reverse() : [...one.on];
      const corners = one.corners.sort((x, y) => x.s - y.s).filter((c, i, all) => !i || len(sub(c.p, all[i - 1].p)) > TIGHT);
      if (one.closed && corners.length > 1 && len(sub(corners[0].p, corners[corners.length - 1].p)) < TIGHT) corners.pop();
      if (corners.length < (one.closed ? 3 : 2)) throw new Error('FAILED');
      const sides = corners.slice(1).map((c, i) => [corners[i], c]);
      if (one.closed) sides.push([corners[corners.length - 1], { ...corners[0], s: corners[0].s + 1 }]);
      if (flat[beyond]) replaced.set(one.edge.hashCode, [...(replaced.get(one.edge.hashCode) || []), { edge: one.edge, sides }]);
      else {
        const round = [...roundOf.values()].filter((side) => side.one === one);
        const same = (c, d) => len(sub(c.p, d.p)) < TIGHT;
        for (const [c, d] of sides) if (!round.some((side) => (same(side.c, c) && same(side.d, d)) || (same(side.c, d) && same(side.d, c))) && !runsStraight(one, c, d)) made.push({ face: ledgeOf(one, c, d), from: face });
      }
    }

    // A sliver goes where there is one facet along it, which then meets what is past the sliver. Where
    // there are more, what is between them and its straight side is filled as between two such faces.
    for (const f of slivers.keys()) {
      const one = borders.find(({ on, straight }) => !straight && on.has(f));
      const along = seams.filter((side) => side.one === one);
      if (along.length === 1) seams.splice(seams.indexOf(along[0]), 1);
      else seams.push({ one, face: f, s: 0, t: 1, p: one.ends[0], q: one.ends[1] });
    }
    made.push(...seamFaces(seams));

    // The faces round them, made again where an edge has been replaced.
    const instead = (edge) => replaced.get(edge.hashCode)?.find((one) => one.edge.isSame(edge))?.sides;
    const narrow = [];
    faces.forEach((face, f) => {
      if (only.has(f)) return;
      if (!face.edges.some(instead)) return void made.push({ face, from: f });
      const outline = (wire) => wireRound(wire.edges.flatMap((edge) => instead(edge)?.map(([c, d]) => ({ ends: [c.p, d.p] }))
        || [{ edge, ends: [tuple(edge.startPoint), tuple(edge.endPoint)] }]));
      try {
        made.push({ face: flatWithOutline(face, outline), from: f });
      } catch (error) {
        if (r.measureArea(face) > NARROW * r.measureLength(face.clone().outerWire())) throw error;
        narrow.push(f);
      }
    });
    if (narrow.length) return withFacets(solid, patches, new Set([...kept, ...narrow]));

    for (const { list, loop, from } of groups) {
      const side = roundOf.get(list[0]);
      made.push({ face: side ? roundedFacet(side) : r.makeFace(loopWire((loop || F[list[0]]).map((v) => placed[v]))), from });
    }
    // Sewn at each tolerance in turn until it closes: one that parts an edge of the solid at the
    // facets' corners here may not there.
    const sew = (tolerance) => {
      const sewer = new oc.BRepBuilderAPI_Sewing(tolerance, true, true, true, false);
      try {
        for (const { face } of made) sewer.Add(face.wrapped);
        sewer.Perform();
        if (sewer.NbFreeEdges() > 0 || sewer.NbMultipleEdges() > 0) return null;
        const sewn = fresh(sewer.SewedShape());
        const out = solidOfShells(sewn instanceof r.Shell ? [sewn] : shellsOf(sewn));
        const now = made.map((one) => ({ from: one.from, shape: lent(sewer.Modified(one.face.wrapped)) }));
        return { out, from: out.faces.map((face) => now.find(({ shape }) => shape.IsSame(face.wrapped))?.from ?? -1) };
      } catch { // no sound solid at this one
        return null;
      } finally {
        sewer.delete();
      }
    };
    const sewn = sew(CORNER_NEAR * 10) || sew(CORNER_NEAR) || sew(CORNER_NEAR * 100);
    // Every other face is there once, and it encloses about as much as before.
    const [was, now] = sewn ? [r.measureVolume(solid), r.measureVolume(sewn.out)] : [0, 0];
    const there = new Map();
    for (const f of sewn?.from || []) there.set(f, (there.get(f) || 0) + 1);
    if (!(now > 0.2 * was && now < 2 * was) || faces.some((_, f) => !only.has(f) && there.get(f) !== 1)) throw new Error('LOW_POLY_THIN');
    const counts = new Map([...patches.keys()].map((face) => [face, 0]));
    for (const { from } of groups) counts.set(from, counts.get(from) + 1);
    return { solid: sewn.out, from: sewn.from, counts };
  }

  // The facets of several faces (as withFacets takes them) as one, with the corners that two faces share
  // the same: { placed, F, faceOf, rim }, rim: the sides with no facet past them, as { f, a, b }, the
  // way the facet f on it runs.
  function joinedPatches(patches) {
    const placed = [];
    const F = [];
    const faceOf = [];
    const cells = new Map();
    const cell = (p, by = [0, 0, 0]) => p.map((x, k) => Math.floor(x * 1e3) + by[k]).join();
    const beside = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z])));
    for (const [face, patch] of patches) {
      const rim = new Set(openSidesOf(patch.F).flat());
      const at = patch.P.map((p, v) => {
        const same = rim.has(v) ? beside.flatMap((by) => cells.get(cell(p, by)) || []).find((w) => len(sub(placed[w], p)) < 2e-5) : undefined;
        if (same !== undefined) return same;
        const w = placed.push(p) - 1;
        if (rim.has(v)) cells.set(cell(p), [...(cells.get(cell(p)) || []), w]);
        return w;
      });
      for (const t of patch.F) { F.push(t.map((v) => at[v])); faceOf.push(face); }
    }
    const ways = new Map(F.flatMap((t, f) => t.map((a, k) => [`${a},${t[(k + 1) % 3]}`, { f, a, b: t[(k + 1) % 3] }])));
    return { placed, F, faceOf, rim: [...ways].filter(([, { a, b }]) => !ways.has(`${b},${a}`)).map(([, side]) => side) };
  }

  // What is between the facets of two faces on the edge they share, where one has corners that the
  // other has not: triangles from each longer side to the shorter ones along it. seams: their sides
  // there, as withFacets finds them.
  function seamFaces(seams) {
    const out = [];
    for (const one of new Set(seams.map((side) => side.one))) {
      const sides = seams.filter((side) => side.one === one).map((side) => {
        // The way the edge runs, and round past its end on a closed one.
        let [c, d] = [{ s: side.s, p: side.p }, { s: side.t, p: side.q }];
        if (c.s > d.s) [c, d] = [d, c];
        if (one.closed && d.s - c.s > 0.5) [c, d] = [d, { ...c, s: c.s + 1 }];
        return { face: side.face, c, d };
      });
      const faces = [...one.on].map((f) => sides.filter((side) => side.face === f));
      const within = (short, long) => [0, 1].some((by) => short.c.s + by > long.c.s - 1e-7 && short.d.s + by < long.d.s + 1e-7);
      const used = new Set();
      for (const [mine, others] of [faces, [...faces].reverse()]) {
        for (const long of mine) {
          const along = others.filter((short) => within(short, long) && !used.has(short)).map((short) => (short.c.s > long.c.s - 1e-7 ? short : { ...short, c: { ...short.c, s: short.c.s + 1 }, d: { ...short.d, s: short.d.s + 1 } })).sort((x, y) => x.c.s - y.c.s);
          if (along.length < 2) continue;
          const near = (x, y) => len(sub(x.p, y.p)) < CORNER_NEAR * 10;
          if (!near(along[0].c, long.c) || !near(along[along.length - 1].d, long.d) || along.some((side, i) => i && !near(side.c, along[i - 1].d))) throw new Error('FAILED');
          for (const side of [long, ...others.filter((short) => within(short, long))]) used.add(side);
          const pts = [long.c.p, ...along.slice(0, -1).map((side) => side.d.p), long.d.p];
          if (flatness(pts).off < TIGHT) out.push({ face: r.makeFace(loopWire(pts)), from: long.face });
          else for (let i = 1; i < pts.length - 1; i++) out.push({ face: r.makeFace(loopWire([pts[0], pts[i], pts[i + 1]])), from: long.face });
        }
      }
      if (sides.some((side) => !used.has(side))) throw new Error('FAILED');
    }
    return out;
  }

  // Whether the straight side of a facet from p to q, with its third corner at top, goes over an opening
  // past the edge of the solid that it has its ends on (openedUp in low-poly.js has the same rule).
  function crossesOpening(one, p, q, top) {
    const middle = mul(add(p, q), 0.5);
    const on = one.nearest(middle);
    if (on.off < 1e-4 * len(sub(q, p))) return false;
    const side = unit(sub(q, p));
    const away = sub(top, middle);
    return dot(unit(sub(middle, on.p)), unit(sub(away, mul(side, dot(away, side))))) <= -INTO;
  }

  // An edge as withFacets reads it: curve and its range; at(s), s from 0 to 1 along it (past
  // 1, round again on a closed one); ends; straight; closed; and nearest(p, way): the point of it
  // nearest p, as { s, p, off }, seen along way where that is given.
  function curveAlong(edge) {
    const oc = r.getOC();
    const { returnValue: curve, First: first, Last: last } = oc.BRep_Tool.Curve(edge.wrapped, 0, 0);
    lent(curve);
    const param = (s) => first + (last - first) * s;
    const at = (s) => {
      const q = curve.Value(param(s > 1 ? s - 1 : s));
      try { return [q.X(), q.Y(), q.Z()]; } finally { q.delete(); }
    };
    const ends = [at(0), at(1)];
    const STEPS = 96;
    const line = Array.from({ length: STEPS + 1 }, (_, i) => at(i / STEPS));
    const closed = len(sub(ends[0], ends[1])) < TIGHT;
    const part = (Math.sqrt(5) - 1) / 2;
    const run = sub(ends[1], ends[0]);
    // Run through evenly from end to end, the point nearest is known at once.
    const even = !closed && line.every((q, i) => len(sub(q, add(ends[0], mul(run, i / STEPS)))) < TIGHT / 100);
    // As far as the edge can be nearer to p than the nearest of the points along it.
    const loose = Math.max(...line.slice(1).map((q, i) => len(sub(q, line[i]))));
    const least = (p) => Math.sqrt(line.reduce((most, q) => Math.min(most, (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2), Infinity)) - loose;
    const nearest = (p, way = null) => {
      const gap = (q) => { const d = sub(q, p); return len(way ? sub(d, mul(way, dot(d, way))) : d); };
      if (even) {
        const seen = way ? sub(run, mul(way, dot(run, way))) : run;
        const size = dot(seen, seen);
        if (size > 1e-12 * dot(run, run)) {
          let s = Math.max(0, Math.min(1, dot(sub(p, ends[0]), seen) / size));
          const end = [0, 1].find((e) => gap(ends[e]) <= gap(add(ends[0], mul(run, s))) + 1e-9);
          s = end ?? s;
          const q = end === undefined ? at(s) : ends[end];
          return { s, p: q, off: len(sub(q, p)) };
        }
      }
      let best = 0;
      line.forEach((q, i) => { if (gap(q) < gap(line[best])) best = i; });
      const within = (i) => {
        let [low, high] = [Math.max(0, i - 1) / STEPS, Math.min(STEPS, i + 1) / STEPS];
        let [x, y] = [high - part * (high - low), low + part * (high - low)];
        let [gx, gy] = [gap(at(x)), gap(at(y))];
        while (high - low > 1e-11) {
          if (gx < gy) { high = y; [y, gy] = [x, gx]; x = high - part * (high - low); gx = gap(at(x)); }
          else { low = x; [x, gx] = [y, gy]; y = low + part * (high - low); gy = gap(at(y)); }
        }
        return (low + high) / 2;
      };
      // A closed edge's first point is its last: what is nearest may lie to either side of it.
      const tries = [within(best), ...(closed && (best === 0 || best === STEPS) ? [within(STEPS - best)] : []), 0, 1].map((s) => ({ s, q: at(s) }));
      // An end wins a tie, so that a corner there is right on it.
      const { s, q } = tries.reduce((a, b) => (gap(b.q) < gap(a.q) - (b.s % 1 ? 0 : -1e-9) ? b : a));
      return { s: closed && s === 1 ? 0 : s, p: q, off: len(sub(q, p)) };
    };
    return { curve, param, at, ends, nearest, least, straight: straightEdge(edge), closed };
  }
  // The nearest point to p of several edges, as curveAlong's nearest gives it: one that cannot be nearer
  // than what is found already is not looked at closely.
  function nearestOf(borders, p) {
    let best = null;
    for (const { one, least } of borders.map((one) => ({ one, least: one.least(p) })).sort((a, b) => a.least - b.least)) {
      if (best && least > best.off) break;
      const found = one.nearest(p);
      if (!best || found.off < best.off) best = found;
    }
    return best;
  }

  // Points of an edge of the solid (curveAlong) from corner c to d, the short way on a closed one.
  function arcOf(one, c, d, count = 24) {
    const way = d.s - c.s;
    const by = one.closed && Math.abs(way) > 0.5 ? way - Math.sign(way) : way;
    const at = (s) => one.at(s < 0 ? s + 1 : s);
    return [c.p, ...Array.from({ length: count - 1 }, (_, i) => at(c.s + (by * (i + 1)) / count)), d.p];
  }
  // Whether an edge runs straight from corner c to d, as one that is curved elsewhere can: there is nothing between it and the line.
  const runsStraight = (one, c, d) => { const way = unit(sub(d.p, c.p)); return arcOf(one, c, d, 8).every((p) => { const by = sub(p, c.p); return len(sub(by, mul(way, dot(by, way)))) < TIGHT; }); };
  // What is between an edge of the solid and the straight line from corner c to d of it.
  function ledgeOf(one, c, d) {
    const oc = r.getOC();
    // Few points do for a short piece of a gentle curve, and make for a face that is quick to draw.
    const few = arcOf(one, c, d, 8);
    const turns = few.slice(2).some((p, i) => dot(unit(sub(p, few[i + 1])), unit(sub(few[i + 1], few[i]))) < Math.cos(0.08));
    const arc = turns ? arcOf(one, c, d) : few;
    if (flatness(arc).off < TIGHT / 10) {
      // Round past a closed edge's own corner, its curve is in two parts.
      const parts = d.s > 1 + 1e-9 && c.s < 1 - 1e-9 ? [[c.s, 1], [0, d.s - 1]] : [d.s > 1 ? [c.s % 1, d.s - 1] : [c.s, d.s]];
      const along = parts.filter(([s, t]) => t - s > 1e-9).map(([s, t]) => new r.Edge(new oc.BRepBuilderAPI_MakeEdge(one.curve, one.param(s), one.param(t)).Edge()));
      // The kernel can take another plane through a thin one's corners for its own, and make a face of no area.
      const area = len(arc.slice(1, -1).reduce((sum, p, i) => add(sum, cross(sub(p, c.p), sub(arc[i + 2], c.p))), [0, 0, 0])) / 2;
      try {
        const face = r.makeFace(r.assembleWire([...along, lineEdge(d.p, c.p)]));
        if (r.measureArea(face) > 0.5 * area) return face;
      } catch { /* not flat enough for the kernel */ }
    }
    return gridPatch([arc, arc.map((_, i) => add(c.p, mul(sub(d.p, c.p), i / (arc.length - 1))))]);
  }
  // A facet with an edge of the solid as its side from corner c to d, straight from that to top.
  const roundedFacet = ({ one, c, d, top }) => {
    const arc = arcOf(one, c, d);
    return gridPatch([arc, arc.map(() => top)]);
  };

  // One closed wire of pieces ({ edge, ends }, or { ends } for a straight side to be made), in any
  // order, each joined to the one it meets. A straight side beside an edge of the solid runs from
  // the kernel's own corner there, which may be a little off the edge's curve.
  function wireRound(pieces) {
    const left = pieces.slice(1);
    const row = [{ ...pieces[0], from: 0 }]; // from: which of its ends comes first
    let end = pieces[0].ends[1];
    while (left.length) {
      const reach = ({ ends }) => Math.min(...ends.map((p) => len(sub(p, end))));
      const next = left.reduce((a, b) => (reach(b) < reach(a) ? b : a));
      if (reach(next) > CORNER_NEAR * 10) throw new Error('FAILED');
      left.splice(left.indexOf(next), 1);
      const from = len(sub(next.ends[0], end)) <= len(sub(next.ends[1], end)) ? 0 : 1;
      row.push({ ...next, from });
      end = next.ends[1 - from];
    }
    const own = (piece, p) => piece.edge && cornersAt(piece.edge).find((corner) => len(sub(cornerPoint(corner), p)) < CORNER_NEAR * 10);
    return r.assembleWire(row.map((piece, i) => {
      if (piece.edge) return piece.edge;
      const [a, b] = [piece.ends[piece.from], piece.ends[1 - piece.from]];
      return lineEdge(a, b, own(row[(i + row.length - 1) % row.length], a) || null, own(row[(i + 1) % row.length], b) || null);
    }));
  }
  // The kernel's own corners at the ends of an edge.
  function cornersAt(edge) {
    const oc = r.getOC();
    const explorer = new oc.TopExp_Explorer(edge.wrapped, oc.TopAbs_ShapeEnum.TopAbs_VERTEX, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    const out = [];
    for (; explorer.More(); explorer.Next()) out.push(lent(oc.TopoDS.Vertex(lent(explorer.Current()))));
    explorer.delete();
    return out;
  }

  // A flat face again, with each of its outlines as outline(wire) gives it.
  function flatWithOutline(face, outline) {
    const oc = r.getOC();
    const outer = outline(face.clone().outerWire());
    const holes = face.clone().innerWires().map(outline);
    const maker = new oc.BRepBuilderAPI_MakeFace(lent(oc.BRep_Tool.Surface(face.wrapped)), outer.wrapped, true);
    if (!maker.IsDone()) throw new Error('FAILED');
    const open = holes.map((hole) => r.measureArea(r.makeFace(hole)));
    const area = open.reduce((sum, one) => sum - one, r.measureArea(new r.Face(maker.Face())));
    // The edges of a shell's rim are a hair off each other at their corners, which adds up along them,
    // but never to what a hole comes to that is missing or the wrong way round.
    const round = [outer, ...holes].reduce((sum, wire) => sum + r.measureLength(wire), 0);
    const slack = Math.max(1e-6 * area, Math.min(1e-4 * round, ...open.map((one) => 0.1 * one)));
    for (const hole of holes) maker.Add(hole.wrapped);
    // A hole that runs the wrong way round is no hole until it is turned over. A sound face is not
    // given to the fixer, which can spoil it.
    const good = (out) => isValid(out) && Math.abs(r.measureArea(out) - area) < slack;
    const plain = new r.Face(maker.Face());
    if (good(plain)) return plain;
    const fixer = new oc.ShapeFix_Face(lent(maker.Face()));
    try {
      fixer.FixOrientation();
      const out = new r.Face(fixer.Face());
      if (!good(out)) throw new Error('LOW_POLY_THIN');
      return out;
    } finally {
      fixer.delete();
    }
  }

  // The facets of low-poly faces as they make faces: { list, loop, from }, the triangles of one, its
  // corners in order where it is of several (those side by side in one plane are one facet), and the
  // face it is from. round: the triangles with a round side, each by itself.
  // Two low-poly faces meet at corners that joinedPatches makes one, moving one of the two by up to a
  // millionth of a millimeter or two: a strip's two triangles are one facet as long as they are no
  // further than that from one plane, or a face would have a facet more because a face beside it was
  // made low poly too (two rounded edges meeting at a corner).
  const JOINED_OFF = 2e-6;
  function facetGroups(P, F, faceOf, round) {
    const N = F.map(([a, b, c]) => unit(cross(sub(P[b], P[a]), sub(P[c], P[a]))));
    const up = F.map((_, i) => i);
    const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    const beside = new Map();
    F.forEach((t, i) => t.forEach((a, k) => beside.set(`${a},${t[(k + 1) % 3]}`, i)));
    F.forEach((t, i) => t.forEach((a, k) => {
      const j = beside.get(`${t[(k + 1) % 3]},${a}`);
      if (j !== undefined && !round.has(i) && !round.has(j) && faceOf[i] === faceOf[j] && dot(N[i], N[j]) > 0.99
        && Math.abs(dot(N[i], sub(P[F[j].find((v) => !t.includes(v))], P[t[0]]))) < JOINED_OFF) up[root(i)] = root(j);
    }));
    const groups = new Map();
    F.forEach((_, i) => { const g = root(i); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(i); });
    return [...groups.values()].flatMap((list) => {
      const from = faceOf[list[0]];
      if (list.length > 1) {
        const next = new Map(list.flatMap((i) => F[i].map((a, k) => [`${a},${F[i][(k + 1) % 3]}`, [a, F[i][(k + 1) % 3]]])));
        const sides = [...next.values()].filter(([a, b]) => !next.has(`${b},${a}`));
        const after = new Map(sides);
        const loop = [];
        for (let v = sides[0][0]; after.has(v);) { loop.push(v); const to = after.get(v); after.delete(v); v = to; }
        if (loop.length === sides.length && flatness(loop.map((v) => P[v])).off < TIGHT) return [{ list, loop, from }];
      }
      return list.map((i) => ({ list: [i], loop: null, from }));
    });
  }

  return { lowPolyOf, facetedSize, facetedMesh, triples, patchOf, faceLowPoly, edgesRound, withFacets, joinedPatches, nearestOf, facetGroups };
}
