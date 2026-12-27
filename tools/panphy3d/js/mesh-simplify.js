/* PanPhy3D: fewer triangles for an STL mesh that has too many to be made a solid.

   The kernel makes a face of every triangle of an STL, so each later step slows with their number,
   and a model with a few round parts has tens of thousands. This takes a mesh down to a number the
   kernel works with, keeping its shape as nearly as that many triangles can: edges are collapsed
   one at a time, the one that moves the surface least first (Garland and Heckbert's quadric error
   metric). A collapse is refused where it would fold the surface over, or join parts that only
   touch, so a closed surface stays closed.

   It also finds what is wrong with a mesh (triangles collapsed to a line, and edges left open), and
   takes one apart into its closed surfaces.

   No DOM and no kernel: it runs in the kernel's worker, and alone in Node for its tests. */

// A mesh without the triangles that have two corners in one place, as a file holds places (single
// precision). They cover nothing, so leaving them out opens no gap; made a face, one has an edge
// of no length, which the kernel cannot draw. A slicer can trip on them too.
// A faceOf beside the triangles (one number each) keeps those of the triangles kept.
export function uncollapsed(mesh) {
  const { positions: p, indices, faceOf } = mesh;
  const same = (a, b) => a === b || [0, 1, 2].every((k) => Math.fround(p[a * 3 + k]) === Math.fround(p[b * 3 + k]));
  const kept = [];
  const faces = [];
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
    if (!same(a, b) && !same(b, c) && !same(c, a)) {
      kept.push(a, b, c);
      if (faceOf) faces.push(faceOf[i / 3]);
    }
  }
  if (kept.length === indices.length) return mesh;
  return { ...mesh, indices: indices.constructor.from(kept), ...(faceOf ? { faceOf: faceOf.constructor.from(faces) } : {}) };
}

// A mesh without the triangles that lie back to back on the same three places. The two cover nothing, and
// a side of theirs has four triangles against it, which a slicer reads as a fault. A faceOf keeps in step.
export function unfolded(mesh) {
  const { positions: p, indices, faceOf } = mesh;
  const places = new Map();
  const points = new Uint32Array(p.length / 3);
  for (let i = 0; i < points.length; i++) {
    const name = `${p[i * 3]},${p[i * 3 + 1]},${p[i * 3 + 2]}`;
    if (!places.has(name)) places.set(name, places.size);
    points[i] = places.get(name);
  }
  const alone = new Map(); // the triangles with none at their back so far, named from their first place round
  const folded = new Set();
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [points[indices[t]], points[indices[t + 1]], points[indices[t + 2]]];
    const [u, v, w] = a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b];
    const back = `${u},${w},${v}`;
    if (alone.has(back)) {
      folded.add(t / 3).add(alone.get(back));
      alone.delete(back);
    } else alone.set(`${u},${v},${w}`, t / 3);
  }
  if (!folded.size) return mesh;
  return { ...mesh, indices: indices.filter((_, i) => !folded.has(Math.floor(i / 3))), ...(faceOf ? { faceOf: faceOf.filter((_, t) => !folded.has(t)) } : {}) };
}

// How many sides of a mesh's triangles have no triangle against them: none where it is closed.
// Corners that share a place are one point, and so are those nearer than near to one another.
export function openSides({ positions: p, indices }, near = 0) {
  const places = new Map();
  const points = new Uint32Array(p.length / 3);
  const cells = new Map(); // with near: the points in each cell of a grid a hundred times that, as { at, i }
  const known = (i) => {
    const at = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    // A point beside a side of its cell is looked for past that too.
    const ways = at.map((x) => { const cell = x / (100 * near); const low = Math.floor(cell); return cell - low < 0.02 ? [low, low - 1] : cell - low > 0.98 ? [low, low + 1] : [low]; });
    for (const x of ways[0]) for (const y of ways[1]) for (const z of ways[2]) for (const one of cells.get(`${x},${y},${z}`) || []) if (Math.hypot(...one.at.map((v, k) => v - at[k])) < near) return one.i;
    const name = ways.map(([low]) => low).join();
    cells.set(name, [...(cells.get(name) || []), { at, i: places.size }]);
    return places.size;
  };
  for (let i = 0; i < points.length; i++) {
    const name = `${p[i * 3]},${p[i * 3 + 1]},${p[i * 3 + 2]}`;
    if (!places.has(name)) places.set(name, near ? known(i) : places.size);
    points[i] = places.get(name);
  }
  // Each side counts one way round, and the triangle against it counts the other way.
  const sides = new Map();
  for (let i = 0; i < indices.length; i++) {
    const [a, b] = [points[indices[i]], points[indices[i % 3 === 2 ? i - 2 : i + 1]]];
    if (near && a === b) continue; // the other two sides of its triangle are against each other
    const name = Math.min(a, b) * places.size + Math.max(a, b);
    sides.set(name, (sides.get(name) || 0) + (a < b ? 1 : -1));
  }
  let open = 0;
  for (const left of sides.values()) open += Math.abs(left);
  return open;
}

// The triangles of an STL file, binary or text, with corners that share a place made one point and
// collapsed triangles left out: { positions: [x, y, z, ...], indices: [a, b, c, ...] }, or null if
// it holds none. Throws BAD_STL where a coordinate is not a number.
export function readStl(data) {
  const bytes = new Uint8Array(data);
  const places = new Map();
  const positions = [];
  const indices = [];
  const corner = (x, y, z) => {
    // A coordinate that is no number (a decimal comma in a text file, NaN or infinity in a binary
    // one) makes the file unreadable: mended and the kernel never finished with one.
    if (!Number.isFinite(x + y + z)) throw new Error('BAD_STL');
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
  // As stlTriangles in kernel-sizes.js: a few bytes after the last triangle are let pass.
  if (count > 0 && bytes.length >= 84 + count * 50 && bytes.length <= 84 + count * 50 + 512) {
    for (let i = 0, at = 96; i < count; i++, at += 50) {
      for (let k = 0; k < 3; k++) corner(view.getFloat32(at + k * 12, true), view.getFloat32(at + k * 12 + 4, true), view.getFloat32(at + k * 12 + 8, true));
    }
  } else {
    const text = new TextDecoder().decode(bytes);
    if (!/^\s*solid\b/i.test(text.slice(0, 256))) return null; // in capitals, as some programs write it
    // Through Math.fround, so that a point written to more places than a binary file keeps is
    // the same point as its neighbor's.
    for (const [, x, y, z] of text.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) corner(Math.fround(Number(x)), Math.fround(Number(y)), Math.fround(Number(z)));
    indices.length -= indices.length % 3;
  }
  const mesh = uncollapsed({ positions, indices });
  return mesh.indices.length ? mesh : null;
}

// A mesh with its hairline gaps closed: a run of open sides with no more room across it than REACH
// is filled with the triangles that take the least area. A mesher that leaves out a sliver of a
// face leaves such a gap, and the kernel, left to sew it shut, makes faces of no area there. A
// wider gap is a real hole, and stays. Corners that share a place must already be one point.
const REACH = 1e-2; // millimeters
const NEAR = 1e-4; // points this close along a gap are one
const LONGEST_GAP = 400; // sides: the work grows with their cube
export function mended(mesh) {
  const { positions: p } = mesh;
  const points = p.length / 3;
  let indices = mesh.indices;
  const between = (a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
  // The open sides, each the way a triangle against it would run: [from, to].
  const openIn = () => {
    const sides = new Map();
    const sideAt = (i) => [indices[i], indices[i % 3 === 2 ? i - 2 : i + 1]];
    for (let i = 0; i < indices.length; i++) {
      const [a, b] = sideAt(i);
      sides.set(a * points + b, (sides.get(a * points + b) || 0) + 1);
    }
    const out = [];
    for (const [name, count] of sides) {
      const [a, b] = [Math.floor(name / points), name % points];
      for (let k = sides.get(b * points + a) || 0; k < count; k++) out.push([b, a]);
    }
    return out;
  };
  let open = openIn();
  if (!open.length) return mesh;
  const stands = new Map(); // a point -> the one that stands for it
  const standing = (a) => { while (stands.has(a)) a = stands.get(a); return a; };
  // Any two points on open sides, not only the ends of one: the point of a ball made by sines is
  // written as many points a hair apart, each joined only to points of the ring above it.
  const cells = new Map(); // of a grid NEAR across -> the points in it
  for (const a of new Set(open.flat())) {
    const at = [0, 1, 2].map((k) => Math.floor(p[a * 3 + k] / NEAR));
    for (let i = 0; i < 27; i++) {
      for (const b of cells.get(`${at[0] + (i % 3) - 1},${at[1] + (Math.floor(i / 3) % 3) - 1},${at[2] + Math.floor(i / 9) - 1}`) || []) {
        const [one, two] = [standing(a), standing(b)];
        if (one !== two && between(a, b) <= NEAR) stands.set(one, two);
      }
    }
    const name = at.join();
    cells.set(name, [...(cells.get(name) || []), a]);
  }
  if (stands.size) {
    const moved = indices.map(standing);
    indices = [];
    for (let i = 0; i < moved.length; i += 3) {
      const [a, b, c] = [moved[i], moved[i + 1], moved[i + 2]];
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    open = openIn();
  }
  const onward = new Map();
  for (const [a, b] of open) onward.set(a, [...(onward.get(a) || []), b]);
  const filled = [];
  for (const start of onward.keys()) {
    while (onward.get(start).length) {
      // Along the open sides until they come back to a point already passed: that part is a gap.
      const path = [start];
      const passed = new Map([[start, 0]]);
      for (let on = onward.get(start).pop(); on !== undefined; on = (onward.get(on) || []).pop()) {
        if (passed.has(on)) {
          const gap = path.splice(passed.get(on));
          for (const one of gap) passed.delete(one);
          filled.push(...patchOf(gap, p));
        }
        passed.set(on, path.length);
        path.push(on);
      }
    }
  }
  return { positions: p, indices: [...indices, ...filled] };
}

// The triangles that close a gap, given its points in order, or none if it is wider than REACH.
function patchOf(gap, p) {
  const n = gap.length;
  if (n < 3 || n > LONGEST_GAP) return [];
  // From the first point, which keeps the sums small.
  const [x, y, z] = [0, 1, 2].map((k) => Float64Array.from(gap, (i) => p[i * 3 + k] - p[gap[0] * 3 + k]));
  const area = (a, b, c) => {
    const ux = x[b] - x[a], uy = y[b] - y[a], uz = z[b] - z[a];
    const vx = x[c] - x[a], vy = y[c] - y[a], vz = z[c] - z[a];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    return Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
  };
  // A strip's area is its width times half the way round it. No surface across the gap has less
  // area than the gap has seen from its widest side, so most real holes are known at once, without
  // the search below, which takes seconds for a few hundred points.
  let [round, nx, ny, nz] = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    round += Math.hypot(x[j] - x[i], y[j] - y[i], z[j] - z[i]);
    nx += y[i] * z[j] - z[i] * y[j];
    ny += z[i] * x[j] - x[i] * z[j];
    nz += x[i] * y[j] - y[i] * x[j];
  }
  if (!(Math.hypot(nx, ny, nz) <= REACH * round)) return []; // nor where a point is no number
  // The least area that fills the points from i to j, for longer and longer runs of them, and
  // the point between that the triangle on side i to j reaches to.
  const least = new Float64Array(n * n);
  const reach = new Uint16Array(n * n);
  for (let span = 2; span < n; span++) {
    for (let i = 0; i + span < n; i++) {
      const j = i + span;
      let best = Infinity;
      for (let k = i + 1; k < j; k++) {
        const sum = least[i * n + k] + least[k * n + j] + area(i, k, j);
        if (sum < best) [best, reach[i * n + j]] = [sum, k];
      }
      least[i * n + j] = best;
    }
  }
  if (!(2 * least[n - 1] <= REACH * round)) return [];
  const out = [];
  const runs = [[0, n - 1]];
  while (runs.length) {
    const [i, j] = runs.pop();
    if (j - i < 2) continue;
    const k = reach[i * n + j];
    out.push(gap[i], gap[k], gap[j]);
    runs.push([i, k], [k, j]);
  }
  return out;
}

// Six times the volume a closed mesh encloses, below zero where its triangles face inward.
const sixVolumes = ({ positions: p, indices }) => {
  let sum = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
    sum += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return sum;
};

// Whether a closed mesh holds a point: its triangles then go all the way round it.
function holds({ positions: p, indices }, at) {
  let round = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => p[indices[i + k] * 3 + j] - at[j]));
    const [la, lb, lc] = [Math.hypot(...a), Math.hypot(...b), Math.hypot(...c)];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const six = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    round += 2 * Math.atan2(six, la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb);
  }
  return Math.abs(round) > 2 * Math.PI;
}

// The closed surfaces a mesh is made of, each with the cavities inside it: [{ outer, cavities }].
// A surface whose triangles face the other way from the largest one's is a cavity. One that holds
// no more than speck (mm³) is left out, as it is no solid, unless there is nothing else.
export function surfacesOf(mesh, speck = 0) {
  const { positions: p, indices } = mesh;
  const stands = Uint32Array.from({ length: p.length / 3 }, (_, i) => i); // a point -> one it is joined to
  const standing = (a) => {
    while (stands[a] !== a) a = stands[a] = stands[stands[a]];
    return a;
  };
  for (let i = 0; i < indices.length; i += 3) {
    const a = standing(indices[i]);
    stands[standing(indices[i + 1])] = a;
    stands[standing(indices[i + 2])] = a;
  }
  const found = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const at = standing(indices[i]);
    if (!found.has(at)) found.set(at, []);
    found.get(at).push(indices[i], indices[i + 1], indices[i + 2]);
  }
  const all = [...found.values()].map((part) => {
    const one = { positions: p, indices: part };
    return { one, six: sixVolumes(one) };
  }).sort((a, b) => Math.abs(b.six) - Math.abs(a.six));
  const way = Math.sign(all[0]?.six) || 1;
  const out = [];
  for (const { one, six } of all) {
    if (out.length && Math.abs(six) <= 6 * speck) break; // and so are the rest
    // The smallest surface round a cavity is the one it is in: they come largest first.
    const at = [0, 1, 2].map((k) => p[one.indices[0] * 3 + k]);
    const round = six * way < 0 ? out.findLast(({ outer }) => holds(outer, at)) : null;
    if (round) round.cavities.push(one);
    else out.push({ outer: one, cavities: [] });
  }
  return out;
}

// A mesh as a binary STL file's bytes.
export function stlBytes(mesh) {
  const { positions: p, indices } = uncollapsed(mesh);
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
