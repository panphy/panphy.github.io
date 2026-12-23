/* PanPhy3D kernel: the sizes of the common solids and the limits on files, with nothing of the
   engine in them, so the page can load this file alone. */

export const PRIM_DEFAULTS = {
  box: { w: 20, d: 20, h: 20 },
  cylinder: { dia: 20, h: 20 },
  sphere: { dia: 20 },
  cone: { dia: 20, top: 0, h: 20 },
  torus: { dia: 30, tube: 8 },
  prism: { sides: 6, dia: 20, h: 10 },
  coil: { dia: 20, wire: 2, pitch: 5, turns: 6 },
  // A threaded hole's thread is the Threaded rod tile's, so the two fit as they come.
  tapped: { dia: 20, h: 10, thread: 10, wire: 1.5, pitch: 1.75, clear: 0.2 },
  gear: { teeth: 20, module: 2, h: 8, bore: 5 },
  rack: { teeth: 10, module: 2, w: 8, h: 10 },
  worm: { module: 2, starts: 1, dia: 20, length: 30, bore: 5 },
  // One leaf of a hinge, on side 0 or 1 (see hinge.js).
  hinge: { length: 40, leaf: 15, thick: 3, dia: 6, knuckles: 5, clear: 0.3, side: 0 }
};

// The wires a coil can be made of, as [radial depth, outline]: wire is the size along the axis,
// and an outline is points [out from the helix, up] about the point the helix passes through.
// A diamond is a square on its corner and a triangle has 45° sides, so neither needs support to
// print. A triangle pointing out makes a thread when merged with a post; pointing in, with a tube.
export const COIL_WIRES = {
  diamond: (w) => [w, [[-w / 2, 0], [0, -w / 2], [w / 2, 0], [0, w / 2]]],
  triangle: (w) => [w / 2, [[0, -w / 2], [w / 2, 0], [0, w / 2]]],
  'triangle-in': (w) => [w / 2, [[0, -w / 2], [0, w / 2], [-w / 2, 0]]]
};
export const COIL_SHAPES = ['round', ...Object.keys(COIL_WIRES)];

// The solids that have a Twist (a pyramid is a prism). A round one would look the same twisted.
export const TWISTS = ['box', 'prism'];
export const TWIST_MOST = 720; // degrees either way

// A primitive's own sizes from a saved file, which can come from anywhere: those its kind has, and
// the ones it may have besides; null where a size is missing or is no length.
export function cleanSizes(kind, p) {
  const size = (value) => Number.isFinite(value) && value >= 0;
  const names = Object.keys(PRIM_DEFAULTS[kind] || {});
  if (!names.length || !p || !names.every((name) => size(p[name]))) return null;
  const out = Object.fromEntries(names.map((name) => [name, p[name]]));
  if (kind === 'coil') {
    if (COIL_SHAPES.includes(p.shape) && p.shape !== 'round') out.shape = p.shape;
    if (p.solid === true) out.solid = true;
    if (size(p.clear) && p.clear <= 1) out.clear = p.clear;
  }
  // A threaded rod's or hole's thread is PanPhy3D's unless it says it is ISO metric.
  if ((kind === 'tapped' || (kind === 'coil' && out.solid && out.shape === 'triangle')) && p.iso === true) out.iso = true;
  if (kind === 'hinge') {
    if (out.side !== 0 && out.side !== 1) return null;
    if (p.wall === true) out.wall = true;
    if (out.wall && size(p.lift) && p.lift && size(p.inset)) Object.assign(out, { lift: p.lift, inset: p.inset });
  }
  // A cylinder's or prism's top is kept once it is set.
  if ((kind === 'cylinder' || kind === 'prism') && size(p.top)) out.top = p.top;
  if (TWISTS.includes(kind) && Number.isFinite(p.twist) && p.twist && Math.abs(p.twist) <= TWIST_MOST) out.twist = p.twist;
  return out;
}

// The most triangles an STL may have to be brought in (see importStl).
export const STL_LIMIT = 10000;

// A 3MF of several objects may have that many in each, since each is worked on by itself, but no
// more than this in all of them: 10,000 take the kernel 2 s to make solid, and 10 MB to save.
export const FILE_LIMIT = 30000;

// How many triangles each of a file's meshes may have, given how many they do: the small ones
// keep all of theirs, and the rest share what is left evenly.
export function meshShares(counts) {
  let each = STL_LIMIT;
  let left = FILE_LIMIT;
  for (const [i, count] of [...counts].sort((a, b) => a - b).entries()) {
    const even = Math.floor(left / (counts.length - i));
    if (count > even) {
      each = Math.min(each, even);
      break;
    }
    left -= count;
  }
  return counts.map((count) => Math.min(count, each));
}

// Whether a file of length bytes holds a binary STL of count triangles: some programs add a few
// bytes after the last one.
const binarySize = (length, count) => count > 0 && length >= 84 + count * 50 && length <= 84 + count * 50 + 512;

// How many triangles an STL file holds: a binary one says, and a text one has a line for each.
// 0 for a file that is neither.
export function stlTriangles(data) {
  const bytes = new Uint8Array(data);
  if (bytes.length >= 84) {
    const count = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(80, true);
    if (binarySize(bytes.length, count)) return count;
  }
  const text = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 256)));
  if (!/^\s*solid\b/i.test(text)) return 0;
  // Counted through the bytes, since a large text file need not be made one string.
  const word = new TextEncoder().encode('endfacet');
  let count = 0;
  for (let i = 0; i + word.length <= bytes.length; i++) {
    if ((bytes[i] | 32) !== word[0]) continue; // in small letters or capitals
    let k = 1;
    while (k < word.length && (bytes[i + k] | 32) === word[k]) k++;
    if (k === word.length) { count++; i += word.length - 1; }
  }
  return count;
}
