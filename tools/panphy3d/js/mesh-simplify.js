/* PanPhy3D: fewer triangles for an STL mesh that has too many to be made a solid.

   The kernel makes a face of every triangle of an STL, so each later step slows with their number,
   and a model with a few round parts has tens of thousands. This takes a mesh down to a number the
   kernel works with, keeping its shape as nearly as that many triangles can: edges are collapsed
   one at a time, the one that moves the surface least first (Garland and Heckbert's quadric error
   metric). A collapse is refused where it would fold the surface over, or join parts that only
   touch, so a closed surface stays closed.

   No DOM and no kernel: it runs in the kernel's worker, and alone in Node for its tests. */

// The triangles of an STL file, binary or text, with corners that share a place made one point:
// { positions: [x, y, z, ...], indices: [a, b, c, ...] }, or null if it holds none.
export function readStl(data) {
  const bytes = new Uint8Array(data);
  const places = new Map();
  const positions = [];
  const indices = [];
  const corner = (x, y, z) => {
    const name = `${x},${y},${z}`;
    let at = places.get(name);
    if (at === undefined) {
      at = positions.length / 3;
      places.set(name, at);
      positions.push(x, y, z);
    }
    indices.push(at);
  };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = bytes.length >= 84 ? view.getUint32(80, true) : 0;
  if (count > 0 && bytes.length === 84 + count * 50) {
    for (let i = 0, at = 96; i < count; i++, at += 50) {
      for (let k = 0; k < 3; k++) corner(view.getFloat32(at + k * 12, true), view.getFloat32(at + k * 12 + 4, true), view.getFloat32(at + k * 12 + 8, true));
    }
  } else {
    const text = new TextDecoder().decode(bytes);
    if (!/^\s*solid\b/.test(text.slice(0, 256))) return null;
    // Through Math.fround, so that a point written to more places than a binary file keeps is
    // the same point as its neighbor's.
    for (const [, x, y, z] of text.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) corner(Math.fround(Number(x)), Math.fround(Number(y)), Math.fround(Number(z)));
    indices.length -= indices.length % 3;
  }
  return indices.length ? { positions, indices } : null;
}

// A mesh as a binary STL file's bytes.
export function stlBytes({ positions: p, indices }) {
  const count = indices.length / 3;
  const buffer = new ArrayBuffer(84 + count * 50);
  const view = new DataView(buffer);
  view.setUint32(80, count, true);
  for (let i = 0, at = 84; i < count; i++, at += 50) {
    const [a, b, c] = [indices[i * 3] * 3, indices[i * 3 + 1] * 3, indices[i * 3 + 2] * 3];
    const [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const length = Math.hypot(...n) || 1;
    n.forEach((value, k) => view.setFloat32(at + k * 4, value / length, true));
    [a, b, c].forEach((corner, k) => { for (let j = 0; j < 3; j++) view.setFloat32(at + 12 + k * 12 + j * 4, p[corner + j], true); });
  }
  return buffer;
}

// A heap of [cost, ...] entries, least cost first.
function heapOf() {
  const items = [];
  const swap = (i, j) => { [items[i], items[j]] = [items[j], items[i]]; };
  return {
    get size() { return items.length; },
    push(item) {
      items.push(item);
      for (let i = items.length - 1; i > 0;) {
        const up = (i - 1) >> 1;
        if (items[up][0] <= items[i][0]) break;
        swap(i, up);
        i = up;
      }
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (items.length) {
        items[0] = last;
        for (let i = 0; ;) {
          const [l, r] = [2 * i + 1, 2 * i + 2];
          let least = i;
          if (l < items.length && items[l][0] < items[least][0]) least = l;
          if (r < items.length && items[r][0] < items[least][0]) least = r;
          if (least === i) break;
          swap(i, least);
          i = least;
        }
      }
      return top;
    }
  };
}

// The mesh with no more than `target` triangles, or as few as it can be brought to: the same
// shape, as nearly as that many can make it. A mesh that has no more is given back as it is.
export function simplified(mesh, target) {
  const { positions, indices } = mesh;
  const faceCount = indices.length / 3;
  if (faceCount <= target) return mesh;
  const p = Float64Array.from(positions);
  const f = Int32Array.from(indices);
  const points = p.length / 3;
  const gone = new Uint8Array(faceCount); // faces taken out
  const stamp = new Uint32Array(points); // goes up when a point moves or takes in another
  const around = Array.from({ length: points }, () => []); // the faces at each point
  for (let i = 0; i < f.length; i++) around[f[i]].push((i / 3) | 0);

  // What moving a point costs: for each plane of the faces round it, weighed by the face's area,
  // the square of how far the point is from the plane. Kept as the ten numbers of a symmetric
  // 4 × 4 matrix, so that two points' costs add.
  const q = new Float64Array(points * 10);
  const normalOf = (face, moved = -1, x = 0, y = 0, z = 0) => {
    const at = (corner, k) => (corner === moved ? [x, y, z][k] : p[corner * 3 + k]);
    const [a, b, c] = [f[face * 3], f[face * 3 + 1], f[face * 3 + 2]];
    const [ux, uy, uz, vx, vy, vz] = [at(b, 0) - at(a, 0), at(b, 1) - at(a, 1), at(b, 2) - at(a, 2), at(c, 0) - at(a, 0), at(c, 1) - at(a, 1), at(c, 2) - at(a, 2)];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  for (let face = 0; face < faceCount; face++) {
    const n = normalOf(face);
    const twice = Math.hypot(...n);
    if (!(twice > 0)) continue;
    const [a, b, c] = n.map((value) => value / twice);
    const corner = f[face * 3] * 3;
    const d = -(a * p[corner] + b * p[corner + 1] + c * p[corner + 2]);
    const terms = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d];
    for (let k = 0; k < 3; k++) for (let j = 0; j < 10; j++) q[f[face * 3 + k] * 10 + j] += terms[j] * twice;
  }
  const costAt = (m, x, y, z) => m[0] * x * x + 2 * m[1] * x * y + 2 * m[2] * x * z + 2 * m[3] * x + m[4] * y * y + 2 * m[5] * y * z + 2 * m[6] * y + m[7] * z * z + 2 * m[8] * z + m[9];

  // Points on an edge that only one face has (a gap between corners that are a rounding error
  // apart, which the kernel sews) stay where they are.
  const fixed = new Uint8Array(points);
  {
    const seen = new Map();
    for (let face = 0; face < faceCount; face++) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [f[face * 3 + k], f[face * 3 + ((k + 1) % 3)]];
        const name = a < b ? a * points + b : b * points + a;
        seen.set(name, (seen.get(name) || 0) + 1);
      }
    }
    for (const [name, count] of seen) {
      if (count === 2) continue;
      fixed[Math.floor(name / points)] = 1;
      fixed[name % points] = 1;
    }
  }

  // Where the edge from u to v is best collapsed to, and what it costs: the point that costs
  // least where the two matrices fix one, or else the better of the two ends and their middle.
  const sum = new Float64Array(10);
  const collapseOf = (u, v) => {
    for (let j = 0; j < 10; j++) sum[j] = q[u * 10 + j] + q[v * 10 + j];
    const [a, b, c, d, e, g, h, i, k] = sum;
    const det = a * (e * i - g * g) - b * (b * i - g * c) + c * (b * g - e * c);
    const scale = Math.abs(a) + Math.abs(e) + Math.abs(i);
    let best = null;
    const tryAt = (x, y, z) => {
      const cost = costAt(sum, x, y, z);
      if (!best || cost < best[0]) best = [cost, x, y, z];
    };
    if (Math.abs(det) > 1e-9 * scale ** 3) {
      // The point where the gradient is zero, by Cramer's rule.
      const x = (-d * (e * i - g * g) + b * (h * i - g * k) - c * (h * g - e * k)) / det;
      const y = (a * (-h * i + g * k) + d * (b * i - g * c) + c * (b * -k + h * c)) / det;
      const z = (a * (-e * k + h * g) - b * (-b * k + h * c) - d * (b * g - e * c)) / det;
      // It is kept only near the edge: a matrix that barely fixes a point can put it far off.
      const [mx, my, mz] = [(p[u * 3] + p[v * 3]) / 2, (p[u * 3 + 1] + p[v * 3 + 1]) / 2, (p[u * 3 + 2] + p[v * 3 + 2]) / 2];
      const span = Math.hypot(p[u * 3] - p[v * 3], p[u * 3 + 1] - p[v * 3 + 1], p[u * 3 + 2] - p[v * 3 + 2]);
      if (Math.hypot(x - mx, y - my, z - mz) <= 2 * span) tryAt(x, y, z);
    }
    if (!best) {
      tryAt(p[u * 3], p[u * 3 + 1], p[u * 3 + 2]);
      tryAt(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
      tryAt((p[u * 3] + p[v * 3]) / 2, (p[u * 3 + 1] + p[v * 3 + 1]) / 2, (p[u * 3 + 2] + p[v * 3 + 2]) / 2);
    }
    return best;
  };

  const heap = heapOf();
  const offer = (u, v) => {
    if (fixed[u] || fixed[v]) return;
    const [cost, x, y, z] = collapseOf(u, v);
    heap.push([Math.max(cost, 0), u, v, stamp[u], stamp[v], x, y, z]);
  };
  const neighbors = (u) => {
    const set = new Set();
    for (const face of around[u]) for (let k = 0; k < 3; k++) if (f[face * 3 + k] !== u) set.add(f[face * 3 + k]);
    return set;
  };
  for (let face = 0; face < faceCount; face++) {
    for (let k = 0; k < 3; k++) {
      const [a, b] = [f[face * 3 + k], f[face * 3 + ((k + 1) % 3)]];
      if (a < b) offer(a, b); // each edge of a closed surface is met once this way round
    }
  }

  let left = faceCount;
  while (left > target && heap.size) {
    const [, u, v, su, sv, x, y, z] = heap.pop();
    if (stamp[u] !== su || stamp[v] !== sv) continue; // an edge that has since changed
    // The faces on the edge go; the others at its two ends are reshaped.
    const shared = around[u].filter((face) => f[face * 3] === v || f[face * 3 + 1] === v || f[face * 3 + 2] === v);
    if (shared.length !== 2) continue;
    // The two ends may share only the points across the edge's two faces: any other shared
    // neighbor would be pinched into a surface that touches itself.
    const [nu, nv] = [neighbors(u), neighbors(v)];
    let both = 0;
    for (const one of nu) if (nv.has(one)) both++;
    if (both !== 2) continue;
    // No face may turn over, or shrink to nothing.
    let folds = false;
    for (const end of [u, v]) {
      for (const face of around[end]) {
        if (shared.includes(face)) continue;
        const before = normalOf(face);
        const after = normalOf(face, end, x, y, z);
        const [lb, la] = [Math.hypot(...before), Math.hypot(...after)];
        if (!(la > 1e-12) || before[0] * after[0] + before[1] * after[1] + before[2] * after[2] < 0.2 * lb * la) { folds = true; break; }
      }
      if (folds) break;
    }
    if (folds) continue;
    // u takes v's place and faces, and stands where the edge collapses to.
    for (const face of shared) {
      gone[face] = 1;
      for (let k = 0; k < 3; k++) {
        const corner = f[face * 3 + k];
        if (corner !== u && corner !== v) around[corner] = around[corner].filter((one) => one !== face);
      }
    }
    left -= 2;
    const kept = around[u].filter((face) => !gone[face]);
    for (const face of around[v]) {
      if (gone[face]) continue;
      for (let k = 0; k < 3; k++) if (f[face * 3 + k] === v) f[face * 3 + k] = u;
      kept.push(face);
    }
    around[u] = kept;
    around[v] = [];
    p[u * 3] = x;
    p[u * 3 + 1] = y;
    p[u * 3 + 2] = z;
    for (let j = 0; j < 10; j++) q[u * 10 + j] += q[v * 10 + j];
    stamp[u]++;
    stamp[v]++;
    for (const other of neighbors(u)) offer(u, other);
  }

  // What is left, with its points numbered afresh.
  const renumbered = new Int32Array(points).fill(-1);
  const out = { positions: [], indices: [] };
  for (let face = 0; face < faceCount; face++) {
    if (gone[face]) continue;
    for (let k = 0; k < 3; k++) {
      const corner = f[face * 3 + k];
      if (renumbered[corner] < 0) {
        renumbered[corner] = out.positions.length / 3;
        out.positions.push(p[corner * 3], p[corner * 3 + 1], p[corner * 3 + 2]);
      }
      out.indices.push(renumbered[corner]);
    }
  }
  return out;
}
