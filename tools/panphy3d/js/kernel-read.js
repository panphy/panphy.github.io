/* PanPhy3D kernel: solids from files: the solids of a STEP file, and those made from the
   triangles of an STL or 3MF. Part of kernel-core.js. */

import { add, cross, dot, len, mul, sub, unit } from './geom.js?v=20261223j';
import { level } from './low-poly.js?v=20261223j';
import { openSides, stlBytes, surfacesOf } from './mesh-simplify.js?v=20261223j';
import { TIGHT } from './kernel-base.js?v=20261223j';

export function readParts(kernel) {
  const { r, lent, fresh, shellSolid, shellsOf, together, isValid, firm, atOnce, loopWire, sewnShell, solidOfShells, boundsOf, drop, emit } = kernel;

  function emitAll(list) {
    const out = { result: [], transfer: [] };
    const keys = [];
    try {
      for (const shape of list) {
        const one = emit(shape);
        keys.push(one.result.key);
        out.result.push(one.result);
        out.transfer.push(...one.transfer);
      }
    } catch (error) {
      drop(keys);
      throw error;
    }
    return out;
  }

  // The closed surfaces of an STL file's bytes, each made a solid where it is. Every triangle
  // becomes a face, flat neighbors are joined into one, and the faces are sewn into shells.
  function solidsIn(data) {
    const oc = r.getOC();
    const temps = [];
    const kept = (value) => { temps.push(value); return value; };
    const name = `/import-${kernel.nextKey}.stl`;
    oc.FS.writeFile(name, new Uint8Array(data));
    try {
      const read = kept(new oc.TopoDS_Shell());
      let ok = false;
      try {
        ok = kept(new oc.StlAPI_Reader()).Read(read, name);
      } catch { /* not an STL */ }
      if (!ok) throw new Error('BAD_STL');
      // Corners that should meet can be a rounding error apart, so a mesh with gaps is sewn
      // once more with more room before it is given up as open.
      let sewn = null;
      for (const reach of [1e-4, 1e-2]) {
        const sewer = kept(new oc.BRepBuilderAPI_Sewing(reach, true, true, true, false));
        sewer.Add(read);
        sewer.Perform();
        if (sewer.NbFreeEdges() > 0) continue;
        sewn = kept(sewer.SewedShape());
        break;
      }
      if (!sewn || sewn.IsNull()) throw new Error('OPEN_STL');
      const fixer = kept(new oc.ShapeFix_Solid());
      const solidsFrom = (shape) => {
        const whole = r.cast(shape);
        const shells = whole instanceof r.Shell ? [whole] : whole instanceof r.Compound ? shellsOf(whole) : [];
        if (!shells.length || shells.length > 200) throw new Error(shells.length ? 'TOO_MANY' : 'OPEN_STL');
        return shells.map((shell) => {
          const solid = shellSolid(fixer, shell);
          if (!(solid instanceof r.Solid) || !isValid(solid) || !(r.measureVolume(solid) > TIGHT)) throw new Error('OPEN_STL');
          return solid;
        });
      };
      const unifier = kept(new oc.ShapeUpgrade_UnifySameDomain(sewn, true, true, false));
      unifier.Build();
      try {
        return solidsFrom(kept(unifier.Shape()));
      } catch (error) {
        if (error instanceof Error && error.message === 'TOO_MANY') throw error;
        // Joining flat neighbors can break a surface that is sound without it, as slivers do.
        return solidsFrom(sewn);
      }
    } finally {
      try { oc.FS.unlink(name); } catch { /* never written */ }
      for (const temp of temps) temp.delete();
    }
  }

  // The solid of one closed surface of facets, made face by face: an STL's single precision leaves
  // the triangles of a tilted flat face too far off one plane for the kernel to join.
  function facetSolid({ positions: p, indices: t }) {
    const P = Array.from({ length: p.length / 3 }, (_, i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]);
    const F = Array.from({ length: t.length / 3 }, (_, i) => [t[3 * i], t[3 * i + 1], t[3 * i + 2]]);
    const N = F.map(([a, b, c]) => cross(sub(P[b], P[a]), sub(P[c], P[a])));
    const up = F.map((_, i) => i);
    const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    const beside = new Map();
    F.forEach((tri, i) => tri.forEach((a, k) => beside.set(a * P.length + tri[(k + 1) % 3], i)));
    const across = (a, b) => beside.get(b * P.length + a);
    F.forEach((tri, i) => tri.forEach((a, k) => {
      const j = across(a, tri[(k + 1) % 3]);
      if (j !== undefined && level(P, tri, F[j])) up[root(i)] = root(j);
    }));
    const faces = new Map();
    F.forEach((_, i) => { const g = root(i); if (!faces.has(g)) faces.set(g, []); faces.get(g).push(i); });
    const round = P.map(() => new Set());
    F.forEach((tri, i) => tri.forEach((v) => round[v].add(root(i))));
    const planes = new Map();
    for (const [g, list] of faces) {
      if (list.length < 2) continue;
      const n = unit(list.reduce((sum, i) => add(sum, N[i]), [0, 0, 0]));
      const own = [...new Set(list.flatMap((i) => F[i]))];
      planes.set(g, { n, h: own.reduce((sum, v) => sum + dot(n, P[v]), 0) / own.length });
    }
    const placed = P.map((q, v) => {
      const ways = [];
      let d = [0, 0, 0];
      for (const g of round[v]) {
        const plane = planes.get(g);
        // On it already: a plane nearly level with those before it would move the point far for nothing.
        if (!plane || ways.length > 2 || Math.abs(plane.h - dot(plane.n, add(q, d))) < 1e-9) continue;
        const left = ways.reduce((u, way) => sub(u, mul(way, dot(u, way))), plane.n);
        if (len(left) < 1e-3) continue;
        const way = unit(left);
        d = add(d, mul(way, (plane.h - dot(plane.n, add(q, d))) / dot(plane.n, way)));
        ways.push(way);
      }
      if (len(d) > 1e-3) throw new Error('FAILED');
      return add(q, d);
    });
    const made = [...faces].map(([g, list]) => {
      const next = new Map();
      for (const i of list) F[i].forEach((a, k) => {
        const b = F[i][(k + 1) % 3];
        if (root(across(a, b)) === g) return;
        if (next.has(a)) throw new Error('FAILED');
        next.set(a, b);
      });
      const loops = [];
      while (next.size) {
        const loop = [];
        for (let v = next.keys().next().value; next.has(v);) { loop.push(v); const to = next.get(v); next.delete(v); v = to; }
        loops.push(loop.filter((v) => round[v].size > 2).map((v) => placed[v]));
      }
      const size = (loop) => len(loop.reduce((sum, q, i) => add(sum, cross(q, loop[(i + 1) % loop.length])), [0, 0, 0]));
      loops.sort((a, b) => size(b) - size(a));
      if (loops.some((loop) => loop.length < 3)) throw new Error('FAILED');
      return r.makeFace(loopWire(loops[0]), loops.slice(1).map(loopWire));
    });
    return solidOfShells([sewnShell(made)]);
  }

  // The solids a mesh holds, one for each closed surface that is not a cavity, hollow where it has
  // cavities. One left open is not taken apart: the kernel may yet sew it shut.
  // flat: the mesh is facets made here, not a file's, and is first made face by face (facetSolid).
  function solidsOf(mesh, flat = false) {
    if (openSides(mesh)) return solidsIn(stlBytes(mesh));
    const sewn = (surface) => {
      if (flat) {
        try { return [facetSolid(surface)]; } catch { /* as an STL's, then */ }
      }
      return solidsIn(stlBytes(surface));
    };
    const oc = r.getOC();
    const surfaces = surfacesOf(mesh, TIGHT);
    if (surfaces.length > 200) throw new Error('TOO_MANY');
    return surfaces.flatMap(({ outer, cavities }) => {
      const whole = sewn(outer);
      if (!cavities.length) return whole;
      const inside = cavities.flatMap((cavity) => sewn(cavity));
      if (whole.length > 1) return atOnce('BRepAlgoAPI_Cut', together(whole), inside).solids;
      const maker = new oc.BRepBuilderAPI_MakeSolid(shellsOf(whole[0])[0].wrapped);
      try {
        for (const solid of inside) maker.Add(lent(oc.TopoDS.Shell(lent(shellsOf(solid)[0].wrapped.Reversed()))));
        return [firm(fresh(maker.Shape()))];
      } finally {
        maker.delete();
      }
    });
  }

  // A mesh as one shape: its solids together, merged where they overlap, as a slicer reads them.
  function solidOf(mesh, flat = false) {
    const solids = solidsOf(mesh, flat);
    const boxes = solids.map(boundsOf);
    const overlap = boxes.some(([low, high], i) => boxes.slice(i + 1).some(([from, to]) => [0, 1, 2].every((k) => low[k] < to[k] && from[k] < high[k])));
    if (overlap) {
      try {
        return firm(atOnce('BRepAlgoAPI_Fuse', solids[0], solids.slice(1)));
      } catch { /* left as they are, one through the other */ }
    }
    return together(solids);
  }

  // The move that stands shapes, kept together, on the middle of the bed.
  function ontoBed(list) {
    const [low, high] = boundsOf(together(list.map((shape) => shape.clone())));
    return [-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2]];
  }

  return { emitAll, solidsIn, solidsOf, solidOf, ontoBed };
}
