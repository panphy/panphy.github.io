/* PanPhy3D geometry operations, written against the replicad API so the same code runs in the
   worker (CDN build) and in the Node tests. Lengths are millimeters and angles are degrees.

   Every shape is immutable and lives under a numeric key: an operation makes a new shape and
   returns its key with a display mesh, and the caller frees the keys it no longer shows. That is
   what makes undo, redo and live previews cheap. */

const DISPLAY = { tolerance: 0.05, angularTolerance: 0.25 };
const EXPORT = { tolerance: 0.02, angularTolerance: 0.1 };

export const PRIM_DEFAULTS = {
  box: { w: 20, d: 20, h: 20 },
  cylinder: { dia: 20, h: 20 },
  sphere: { dia: 20 },
  cone: { dia: 20, top: 0, h: 20 },
  torus: { dia: 30, tube: 8 },
  prism: { sides: 6, dia: 20, h: 10 }
};

export function createKernel(r) {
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
      default: throw new Error('UNKNOWN_PRIMITIVE');
    }
  }

  // Steps: { t: [x, y, z] } moves, { r: { angle, axis, center } } turns, { s: { k, center } } scales.
  // replicad's transforms delete their source, so they always work on a clone.
  function transformed(shape, steps) {
    let out = shape.clone();
    for (const step of steps || []) {
      if (step.t) out = out.translate(step.t);
      else if (step.r) out = out.rotate(step.r.angle, step.r.center, step.r.axis);
      else if (step.s) out = out.scale(step.s.k, step.s.center);
    }
    return out;
  }

  function drawing(profile) {
    if (profile.kind === 'rect') return r.drawRectangle(profile.w, profile.h).translate(profile.cx, profile.cy);
    if (profile.kind === 'circle') return r.drawSingleCircle(profile.r).translate(profile.cx, profile.cy);
    const pen = r.draw(profile.pts[0]);
    for (const point of profile.pts.slice(1)) pen.lineTo(point);
    return pen.close();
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

    const bounds = shape.boundingBox.bounds;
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
      volume: r.measureVolume(shape)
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
    extrude({ profile, plane, dist, host }) {
      const tool = drawing(profile).sketchOnPlane(new r.Plane(plane.o, plane.x, plane.n)).extrude(dist);
      if (host == null) return emit(tool);
      return emit(dist > 0 ? get(host).fuse(tool) : get(host).cut(tool));
    },

    // Push or pull a flat face along its outward normal n.
    pushPull({ key, face, n, dist }) {
      const base = get(key);
      const tool = r.basicFaceExtrusion(base.faces[face], new r.Vector([n[0] * dist, n[1] * dist, n[2] * dist]));
      return emit(dist > 0 ? base.fuse(tool) : base.cut(tool));
    },

    // Round (or chamfer) the chosen edges.
    fillet({ key, edges, radius, chamfer }) {
      const base = get(key);
      const all = base.edges;
      const picked = edges.map((i) => all[i]);
      const size = (edge) => (picked.some((p) => p.isSame(edge)) ? radius : null);
      return emit(chamfer ? base.chamfer(size) : base.fillet(size));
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

    xform({ key, steps }) {
      return emit(transformed(get(key), steps));
    },

    mesh({ key }) {
      return meshOf(key);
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
      return await ops[op](args || {});
    } catch (error) {
      if (error instanceof Error) throw error;
      throw new Error('FAILED');
    }
  }

  return { run, size: () => shapes.size };
}
