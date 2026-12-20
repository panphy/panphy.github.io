/* PanPhy3D geometry operations, written against the replicad API so the same code runs in the
   worker (CDN build) and in the Node tests. Lengths are millimeters and angles are degrees.

   Every shape is immutable and lives under a numeric key: an operation makes a new shape and
   returns its key with a display mesh, and the caller frees the keys it no longer shows. That is
   what makes undo, redo and live previews cheap. */

import { DOME_SECTIONS, acrossOf, box2d, domeMiddle, domeSection, faceTurns, fillRegion, flatness, gridTurns, loopCrosses, loopOrder, loopTriangles, loopsCross, meshFolds, movedPoints, straightBehind, threadProfile, vec, wallDepths } from './geom.js?v=20261220k';
import { SPANS, planFace, polesThrough, sideMoves, splineKnots, splineMiss } from './corners.js?v=20261220k';
import { FINE, borderLine, bordersOf, faceMesh, locate, normalAt, reachOf, scaled, spanAt, stepsRound } from './sweep.js?v=20261220k';
import { readThreeMf } from './files.js?v=20261220k';
import { behindLayer, crossesItself, DETAIL, evenMesh, facetHollow, facetWalls, level, INTO, lowPoly, lowPolyFace, moveBehind, onTriangle } from './low-poly.js?v=20261220k';
import { barFrame, sidePoint, widest } from './frame.js?v=20261220k';
import { mended, openSides, readStl, simplified, stlBytes, surfacesOf, uncollapsed } from './mesh-simplify.js?v=20261220k';

const DISPLAY = { tolerance: 0.05, angularTolerance: 0.25 };
// The settings an export is tried at, in turn, until its mesh is closed (see closedMesh).
const EXPORT = [
  { tolerance: 0.02, angularTolerance: 0.1 },
  { tolerance: 0.02, angularTolerance: 0.12 },
  { tolerance: 0.02, angularTolerance: 0.2 },
  { tolerance: 0.03, angularTolerance: 0.2 },
  { tolerance: 0.05, angularTolerance: 0.2 },
  // Coarser, for the few solids whose mesh none of those closes (a round meeting a flat cut on a slim
  // post). Not 0.03 with 0.08: the mesher can work at that for good.
  { tolerance: 0.03, angularTolerance: 0.5 },
  { tolerance: 0.05, angularTolerance: 0.3 },
  { tolerance: 0.1, angularTolerance: 0.3 }
];
// The settings a solid's mesh is made at for its low-poly version, until one is closed: coarser than
// an export's, as its facets are far larger. tolerance: for an object 100 mm across.
const FACETED = [
  { tolerance: 0.25, angularTolerance: 0.15 },
  { tolerance: 0.25, angularTolerance: 0.12 },
  { tolerance: 0.1, angularTolerance: 0.15 },
  { tolerance: 0.1, angularTolerance: 0.1 }
];
const FREE_FACES = ['BSPLINE_SURFACE', 'BEZIER_SURFACE', 'OFFSET_SURFACE', 'OTHER_SURFACE']; // whose solids the kernel's volume can be far out on
const EXACT_FACES = ['PLANE', 'CYLINDRE', 'CONE', 'SPHERE', 'TORUS'];
const SHELL_SEARCH_MS = 40000; // how long ways of hollowing a solid with facets on some of its faces are tried (partShell)
const ROUND_SEARCH_MS = 20000; // how long Round edges looks for the edges that can take a size (fillet, most)
const TIGHT = 1e-6;
const TAU = 2 * Math.PI;
const MIN_WALL = 1; // mm, round a threaded hole

const { sub, add, mul, dot, cross, len, unit } = vec;
const tuple = (v) => [v.x, v.y, v.z];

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
  worm: { module: 2, starts: 1, dia: 20, length: 30, bore: 5 }
};

// Gears: a tooth is module (m) deep above the pitch line and 1.25 m below it, its sides at
// PRESSURE_ANGLE, and BACKLASH millimeters thinner at the pitch line than the gap it meets, so
// printed teeth do not bind. Gears, racks and worms of one module mesh.
const PRESSURE_ANGLE = (20 * Math.PI) / 180;
const BACKLASH = 0.1;
const involute = (a) => Math.tan(a) - a;

// The wires a coil can be made of, as [radial depth, outline]: wire is the size along the axis,
// and an outline is points [out from the helix, up] about the point the helix passes through.
// A diamond is a square on its corner and a triangle has 45° sides, so neither needs support to
// print. A triangle pointing out makes a thread when merged with a post; pointing in, with a tube.
const COIL_WIRES = {
  diamond: (w) => [w, [[-w / 2, 0], [0, -w / 2], [w / 2, 0], [0, w / 2]]],
  triangle: (w) => [w / 2, [[0, -w / 2], [w / 2, 0], [0, w / 2]]],
  'triangle-in': (w) => [w / 2, [[0, -w / 2], [0, w / 2], [-w / 2, 0]]]
};
const COIL_SHAPES = ['round', ...Object.keys(COIL_WIRES)];

// The solids that have a Twist (a pyramid is a prism). A round one would look the same twisted.
export const TWISTS = ['box', 'prism'];
export const TWIST_MOST = 720; // degrees either way
const TWIST_STEEP = 40; // how many times as far round as up a twisted solid's rim may go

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
  // A cylinder's or prism's top is kept once it is set.
  if ((kind === 'cylinder' || kind === 'prism') && size(p.top)) out.top = p.top;
  if (TWISTS.includes(kind) && Number.isFinite(p.twist) && p.twist && Math.abs(p.twist) <= TWIST_MOST) out.twist = p.twist;
  return out;
}

// Whether a drawing has lettering in it, on its own or among the drawings combined into it.
const hasText = (profile) => Boolean(profile) && (profile.kind === 'text' || (profile.kind === 'combo' && (profile.parts || []).some((part) => hasText(part && part.profile))));
// The drawings a primitive is made from: one for a revolve, two for a loft.
const drawnIn = (p) => (p ? [p.profile, p.a && p.a.profile, p.b && p.b.profile] : []);

// font: the TTF used for text, as a URL or an ArrayBuffer. It is loaded the first time text is made.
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
  if (!/^\s*solid\b/.test(text)) return 0;
  // Counted through the bytes, since a large text file need not be made one string.
  const word = new TextEncoder().encode('endfacet');
  let count = 0;
  for (let i = 0; i + word.length <= bytes.length; i++) {
    if (bytes[i] !== word[0]) continue;
    let k = 1;
    while (k < word.length && bytes[i + k] === word[k]) k++;
    if (k === word.length) { count++; i += word.length - 1; }
  }
  return count;
}

// replicad lists a shape's faces, or its edges, by comparing each with every one listed before
// it, so the time goes up with the square of their number: seconds on a solid of thousands of
// faces (lettering, a gear, an imported mesh), each time a list is asked for. These list the
// same faces and edges in the same order, finding those met before by their hash. They take the
// place of replicad's own getters, so its own code is quicker by them too.
//
// They also let nothing go to waste. The engine's memory is never given back unless each object
// taken from it is deleted, and replicad's getters leave some behind at every call: each item its
// lists look at (a handle of its own, which keeps the face or edge it names alive after its solid
// is freed, so that no solid was ever really freed), and the points its curves are asked for. So
// its wires and solids are listed here too, and an edge's or wire's ends and points are read here.
function quickLists(r) {
  const proto = r.Shape.prototype;
  if (proto.quickLists) return;
  const KINDS = { Face: 'TopAbs_FACE', Edge: 'TopAbs_EDGE', Wire: 'TopAbs_WIRE', Solid: 'TopAbs_SOLID' };
  const list = (shape, kind, Made) => {
    const oc = r.getOC();
    const explorer = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum[KINDS[kind]], oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    const seen = new Map();
    const met = [];
    const out = [];
    try {
      for (; explorer.More(); explorer.Next()) {
        const item = explorer.Current();
        met.push(item);
        const hash = oc.ReplicadShapeHasher.HashCode(item, 2147483647);
        const alike = seen.get(hash);
        if (alike && alike.some((one) => one.IsSame(item))) continue;
        if (alike) alike.push(item);
        else seen.set(hash, [item]);
        out.push(new Made(oc.TopoDS[kind](item)));
      }
    } finally {
      explorer.delete();
      for (const item of met) item.delete();
    }
    return out;
  };
  Object.defineProperty(proto, 'faces', { configurable: true, get() { return list(this.wrapped, 'Face', r.Face); } });
  Object.defineProperty(proto, 'edges', { configurable: true, get() { return list(this.wrapped, 'Edge', r.Edge); } });
  Object.defineProperty(proto, 'wires', { configurable: true, get() { return list(this.wrapped, 'Wire', r.Wire); } });
  Object.defineProperty(proto, 'solids', { configurable: true, get() { return list(this.wrapped, 'Solid', r.Solid); } });
  // An edge's or a wire's points, read from its curve and nothing kept: position runs from 0 at
  // its start to 1 at its end, as replicad's own does.
  const line = Object.getPrototypeOf(r.Edge.prototype);
  const read = (shape, f) => {
    const curve = shape._geomAdaptor();
    try {
      return f(curve, (position) => curve.FirstParameter() + (curve.LastParameter() - curve.FirstParameter()) * position);
    } finally {
      curve.delete();
    }
  };
  const pointAt = (shape, position) => read(shape, (curve, at) => {
    const p = curve.Value(at(position));
    try {
      return new r.Vector([p.X(), p.Y(), p.Z()]);
    } finally {
      p.delete();
    }
  });
  Object.defineProperty(line, 'startPoint', { configurable: true, get() { return pointAt(this, 0); } });
  Object.defineProperty(line, 'endPoint', { configurable: true, get() { return pointAt(this, 1); } });
  line.pointAt = function (position = 0) { return pointAt(this, position); };
  line.tangentAt = function (position = 0) {
    const oc = r.getOC();
    return read(this, (curve, at) => {
      const [p, d] = [new oc.gp_Pnt(), new oc.gp_Vec()];
      try {
        curve.D1(at(position), p, d);
        return new r.Vector([d.X(), d.Y(), d.Z()]);
      } finally {
        p.delete();
        d.delete();
      }
    });
  };
  Object.defineProperty(proto, 'quickLists', { value: true });
}

// What an operation makes in the engine and nobody deletes is kept there for good: the engine's
// memory only grows. replicad leaves a good deal behind: the builder of every edge, arc, prism
// and transform (each of which keeps what it built alive), the points it hands to them, the
// move it works out for every plane, and the shapes it casts. Those kinds are noted here as they are made (spares) and deleted when the
// operation that made them ends (drain, from run): none is ever used after that, since what is
// kept of a builder is its result, a handle of its own. Deleting one twice does nothing, since
// some are deleted before then by the code that made them, or after by replicad itself.
// Returns { spare(value), drain() }.
const BUILDERS = /^(BRepBuilderAPI_(Make|Transform|Sewing)|BRepPrimAPI_Make|BRepOffsetAPI_|BRepFilletAPI_Make|BRepAlgoAPI_|GC_Make|TopoDS_Builder$|gp_Ax[123]$|gp_Trsf(2d)?$)/;
function sparePool(r) {
  const oc = r.getOC();
  if (oc.spares) return oc.spares;
  const made = [];
  const spare = (value) => {
    if (value && typeof value.isDeleted === 'function') made.push(value);
    return value;
  };
  const drain = () => {
    for (const value of made.splice(0)) if (!value.isDeleted()) value.delete();
  };
  // A method put in another's place takes over what embind keeps on it (its table of overloads).
  const after = (holder, name, then) => {
    const own = holder[name];
    if (typeof own !== 'function') return;
    const wrapped = function (...args) { return then(own.apply(this, args)); };
    for (const key of Object.getOwnPropertyNames(own)) if (!['length', 'name', 'prototype', 'arguments', 'caller'].includes(key)) wrapped[key] = own[key];
    holder[name] = wrapped;
  };
  // Every class of the engine deletes through one method: a second delete of an object does nothing.
  let root = Object.getPrototypeOf(oc.gp_Pnt.prototype);
  while (root && !Object.prototype.hasOwnProperty.call(root, 'delete')) root = Object.getPrototypeOf(root);
  const remove = root.delete;
  root.delete = function () { return this.isDeleted() ? undefined : remove.call(this); };
  for (const name of Object.keys(oc)) {
    if (BUILDERS.test(name) && typeof oc[name] === 'function') oc[name] = new Proxy(oc[name], { construct: (target, args, as) => spare(Reflect.construct(target, args, as)) });
  }
  // A point's or a vector's coordinates, asked for to make another of them; a vector worked out
  // from another, which replicad copies into one of its own; and likewise a middle it measures.
  for (const kind of ['gp_Vec', 'gp_Pnt', 'gp_Dir']) after(oc[kind].prototype, 'XYZ', spare);
  for (const name of ['Crossed', 'Normalized', 'Multiplied', 'Added', 'Subtracted']) after(oc.gp_Vec.prototype, name, spare);
  after(oc.GProp_GProps.prototype, 'CentreOfMass', spare);
  // What an explorer is at, which is cast before it is kept; and what a list answers when it is
  // given a shape.
  after(oc.TopExp_Explorer.prototype, 'Current', spare);
  after(oc.NCollection_List_TopoDS_Shape.prototype, 'Append', spare);
  // The shape of a prism, a loft, a revolve, a sweep or an offset outline, which is cast (the
  // method is every builder's: only theirs is watched).
  for (const kind of ['BRepPrimAPI_MakePrism', 'BRepOffsetAPI_ThruSections', 'BRepPrimAPI_MakeRevol', 'BRepOffsetAPI_MakePipeShell', 'BRepOffsetAPI_MakeOffset']) {
    const shapeOf = oc[kind].prototype.Shape;
    oc[kind].prototype.Shape = function (...args) { return spare(shapeOf.apply(this, args)); };
  }
  // The curve of an arc, made into an edge at once; a flat curve set in space, likewise; a shape
  // read from text or moved, which replicad casts.
  for (const kind of ['GC_MakeArcOfCircle', 'GC_MakeArcOfEllipse']) after(oc[kind].prototype, 'Value', spare);
  after(oc.GeomLib, 'To3d', spare);
  after(oc.BRepToolsWrapper, 'Read', spare);
  after(r.Transformation.prototype, 'transform', spare);
  // The points and directions replicad makes of its vectors, to hand to a builder.
  after(r.Vector.prototype, 'toPnt', spare);
  after(r.Vector.prototype, 'toDir', spare);
  oc.spares = { spare, drain };
  return oc.spares;
}

// A shape the engine has just made, as replicad's: its cast is a handle of its own, so the one
// the engine gave is deleted, or it stays in the engine's memory and keeps the shape alive.
const castOnce = (r, raw) => {
  try {
    return r.cast(raw);
  } finally {
    raw.delete();
  }
};

const isWhole = (r, shape) => {
  const check = new (r.getOC().BRepCheck_Analyzer)(shape.wrapped, true, false);
  try {
    return check.IsValid();
  } finally {
    check.delete();
  }
};

// What a finished boolean made, with faces and straight edges that run on into one another joined.
// The operation's own SimplifyResult is never used: it joins the pieces of round edges as well,
// which broke one merge in ten of those with a ring or two balls (a ball and a ring came to a
// tenth of their volume), and spoiled the shapes that were merged, so that Undo brought back
// broken ones. Here the ends of every edge that is not straight are kept, which keeps its pieces.
const tidiedResult = (r, builder) => tidied(r, castOnce(r, builder.Shape()));
// The same of a shape, which is given up: it comes back itself, or is deleted for the tidied one.
// How booleans are made, changed while an operation is made again (run): join, whether faces and edges
// that run on into one another are joined; near, whether what misses by BOOL_FUZZ meets.
const BOOLS = { join: true, near: true };
const how = { ...BOOLS };
const passed = new WeakSet(); // shapes tidied gave back that pass the kernel's check, which takes a while on many faces
function tidied(r, plain) {
  if (!how.join) return plain;
  const oc = r.getOC();
  const unifier = new oc.ShapeUpgrade_UnifySameDomain(plain.wrapped, true, true, false);
  try {
    unifier.SetAngularTolerance(0.001);
    for (const edge of plain.edges) {
      if (String(edge.geomType) === 'LINE') continue;
      const ends = new oc.TopExp_Explorer(edge.wrapped, oc.TopAbs_ShapeEnum.TopAbs_VERTEX, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
      for (; ends.More(); ends.Next()) {
        const end = ends.Current();
        unifier.KeepShape(end);
        end.delete();
      }
      ends.delete();
    }
    unifier.Build();
    const out = castOnce(r, unifier.Shape());
    const good = isWhole(r, out);
    const [kept, spare] = good || !isWhole(r, plain) ? [out, plain] : [plain, out];
    if (good || kept === plain) passed.add(kept);
    spare.delete();
    return kept;
  } finally {
    unifier.delete();
  }
}

// replicad's fuse, cut and intersect make OpenCascade's operation from the two shapes, which runs
// it, and then call Build, which runs it all again: every merge, cut and hole took twice as long
// as it needed (two crossing threaded rods merged in 17 s rather than 8.6). These run it once and
// tidy the result without spoiling it (tidiedResult). Keep them when replicad is updated, or check
// that its own no longer build twice, nor call SimplifyResult.
function onceBooleans(r) {
  const proto = r._3DShape.prototype;
  if (proto.onceBooleans) return;
  const once = (maker, verb) => function (other) {
    const builder = new (r.getOC()[maker])(this.wrapped, other.wrapped);
    try {
      const out = tidiedResult(r, builder);
      if (!r.isShape3D(out)) throw new Error(`Could not ${verb} as a 3d shape`);
      return out;
    } finally {
      builder.delete();
    }
  };
  for (const [name, maker] of [['fuse', 'BRepAlgoAPI_Fuse'], ['cut', 'BRepAlgoAPI_Cut'], ['intersect', 'BRepAlgoAPI_Common']]) {
    Object.defineProperty(proto, name, { configurable: true, writable: true, value: once(maker, name) });
  }
  Object.defineProperty(proto, 'onceBooleans', { value: true });
}

export function createKernel(r, { font } = {}) {
  quickLists(r);
  onceBooleans(r);
  const spares = sparePool(r);
  // An engine object of this operation's alone, deleted when it ends: for a handle that is used
  // all through a function with many ways out.
  const lent = (value) => spares.spare(value);
  const shapes = new Map();
  let nextKey = 1;

  function get(key) {
    const shape = shapes.get(key);
    if (!shape) throw new Error('UNKNOWN_SHAPE');
    return shape;
  }

  // A face of a solid that is kept, swept along v (an array, or a replicad Vector) into a prism: on
  // a copy of the face. replicad's basicFaceExtrusion builds on the face itself (MakePrism with
  // Copy false), and a boolean of that prism with the solid leaves something behind on the solid's
  // own edges each time: every step of a drag, made again from that solid, was slower than the
  // last (seven times after 400 pulls of a box's face), and in the end the engine's memory ran
  // out. A copy costs the faces beside it their place in the solid (they are made anew, and
  // meshed again), so commands run once still build on the face itself.
  const PULLS_SHARED = 30; // pulls of one solid that build on the face itself (pushPull)
  const pulls = new Map(); // shape key -> how often it has been pulled
  const facePrism = (face, v) => prismOn(face, v, true);
  // A face swept along v into a prism, built on the face itself as replicad's basicFaceExtrusion
  // builds it (which leaves the shape it casts in the engine's memory), or on a copy.
  function prismOn(face, v, copy = false) {
    const oc = r.getOC();
    const vec = new oc.gp_Vec(...(Array.isArray(v) ? v : v.toTuple()));
    const builder = new oc.BRepPrimAPI_MakePrism(face.wrapped, vec, copy, true);
    try {
      return fresh(builder.Shape());
    } finally {
      builder.delete();
      vec.delete();
    }
  }

  const fresh = (raw) => castOnce(r, raw);
  // The solid a shell encloses, by a ShapeFix_Solid.
  const shellSolid = (fixer, shell) => {
    const own = r.getOC().TopoDS.Shell(shell.wrapped);
    try {
      return fresh(fixer.SolidFromShell(own));
    } finally {
      own.delete();
    }
  };

  // Faces sewn into one solid: replicad's makeSolid, less the shapes it leaves in the engine for good.
  function welded(faces) {
    const oc = r.getOC();
    const sewer = new oc.BRepBuilderAPI_Sewing(1e-6, true, true, true, false);
    const fixer = new oc.ShapeFix_Solid();
    try {
      for (const face of faces) sewer.Add(face.wrapped);
      sewer.Perform();
      const shell = fresh(sewer.SewedShape());
      const solid = shell instanceof r.Shell ? shellSolid(fixer, shell) : null;
      if (!(solid instanceof r.Solid)) throw new Error('FAILED');
      return solid;
    } finally {
      fixer.delete();
      sewer.delete();
    }
  }
  // Faces and edges that run on into one another joined, as replicad's simplify joins them.
  function unified(shape) {
    const unifier = new (r.getOC().ShapeUpgrade_UnifySameDomain)(shape.wrapped, true, true, false);
    try {
      unifier.Build();
      return fresh(unifier.Shape());
    } finally {
      unifier.delete();
      shape.delete();
    }
  }

  // A straight edge from a to b, each [x, y, z], [x, y] or a replicad Vector. replicad's makeLine
  // leaves its two points and its builder in the engine's memory at every call.
  // from, to: corners of the kernel's own (TopoDS_Vertex) for it to run between, where it has
  // them; the other end is then made a corner at its point.
  function lineEdge(a, b, from = null, to = null) {
    const oc = r.getOC();
    const point = (v) => { const [x, y, z = 0] = Array.isArray(v) ? v : v.toTuple(); return new oc.gp_Pnt(x, y, z); };
    const [p, q] = [point(a), point(b)];
    const corner = (own, at) => own || lent(new oc.BRepBuilderAPI_MakeVertex(at).Vertex());
    let maker = from || to ? new oc.BRepBuilderAPI_MakeEdge(corner(from, p), corner(to, q)) : null;
    if (!maker?.IsDone()) maker = new oc.BRepBuilderAPI_MakeEdge(p, q);
    try {
      return new r.Edge(maker.Edge());
    } finally {
      p.delete();
      q.delete();
    }
  }

  // The shells of a compound, in order.
  function shellsOf(compound) {
    const oc = r.getOC();
    const explorer = new oc.TopExp_Explorer(compound.wrapped, oc.TopAbs_ShapeEnum.TopAbs_SHELL, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    const out = [];
    try {
      for (; explorer.More(); explorer.Next()) {
        const item = explorer.Current();
        out.push(new r.Shell(oc.TopoDS.Shell(item)));
        item.delete();
      }
    } finally {
      explorer.delete();
    }
    return out;
  }

  // A boolean result can come back as a compound: use the single solid when there is one.
  function tidy(shape) {
    const solids = shape.solids;
    if (solids.length === 0) throw new Error('EMPTY');
    return solids.length === 1 ? solids[0] : shape;
  }

  // ---------- Making shapes ----------

  // The sweep the solid being made is one of (see sweep.js), where it is: its curved faces are
  // then drawn from that, and not triangulated by the kernel. In the coordinates the solid is
  // made in, so every move of it from then on must be a new location, never a copy.
  // unweighed: the solid has not been checked for being inside out or flat (firm), which takes
  // the kernel a while on such faces: the volume its mesh encloses says as much.
  let swept = null;

  // A primitive in its home pose: centered on the origin in x and y, standing on z = 0.
  function primitive(kind, p) {
    swept = null;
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
      case 'lowpoly': return lowPolyOf(p);
      default: throw new Error('UNKNOWN_PRIMITIVE');
    }
  }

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
          let mesh = facetedMesh(smooth);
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
                mesh = uncollapsed(finerOn(smooth, facetedSize(smooth), new Map(smooth.faces.flatMap((face, f) => (['CYLINDRE', 'CONE', 'EXTRUSION_SURFACE'].includes(String(face.geomType)) ? [[f, fine]] : [])))));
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

  // The mesh of a solid that its facets are made from, with faceOf.
  const facetedSize = (solid) => { const [low, high] = boundsOf(solid); return Math.max(...sub(high, low)) / 100; };
  function facetedMesh(solid, size = facetedSize(solid)) {
    for (const { tolerance, angularTolerance } of FACETED) {
      const one = uncollapsed(meshAt(solid.wrapped, { tolerance: tolerance * size, angularTolerance }, true));
      if (!openSides(one)) return one;
    }
    // Edges whose two sides are a rounding error apart count as open above, but are joined.
    return uncollapsed(meshAt(solid.wrapped, { ...FACETED[0], tolerance: FACETED[0].tolerance * size }, true));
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
    let mesh = facetedMesh(solid, size);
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

  // The edges round some of a solid's faces (only, a Map or Set), and between them, each with the
  // faces it is between (on), as curveAlong reads it.
  function edgesRound(faces, only) {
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
    const borders = [...edges.values()].flat().filter(({ on }) => on.size === 2 && [...on].some((f) => only.has(f)));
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
  function withFacets(solid, patches) {
    const oc = r.getOC();
    const faces = solid.faces;
    const only = new Set(patches.keys());
    const flat = faces.map((face) => String(face.geomType) === 'PLANE');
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
    faces.forEach((face, f) => {
      if (only.has(f)) return;
      if (!face.edges.some(instead)) return void made.push({ face, from: f });
      const outline = (wire) => wireRound(wire.edges.flatMap((edge) => instead(edge)?.map(([c, d]) => ({ ends: [c.p, d.p] }))
        || [{ edge, ends: [tuple(edge.startPoint), tuple(edge.endPoint)] }]));
      made.push({ face: flatWithOutline(face, outline), from: f });
    });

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
    swept = { k: pitch / TAU, dir: 1, curves, spans: turnSpans((reach / pitch) * TAU), clip: [0, height], unweighed: true };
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
    swept = null;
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
    swept = { k: lead / TAU, dir: 1, curves, spans, unweighed: true };
    return solid;
  }

  // A hole of diameter bore down the z axis, through a solid h tall; none for a bore of 0.
  const bored = (solid, bore, h) => (bore > 0 ? solid.cut(r.makeCylinder(bore / 2, h + 2, [0, 0, -1])) : solid);

  // A spur gear of `teeth` teeth of module m, h thick, centered on the z axis and standing on
  // z = 0, with a tooth along +x. Its sides are involutes of the base circle, joined to the root
  // circle by a straight line where that is the smaller. bore: a hole through its middle.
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
    const side = (c, sign) => {
      const pts = Array.from({ length: 12 }, (_, i) => {
        const rr = low + ((tip - low) * i) / 11;
        return polar(rr, c + sign * halfAt(rr));
      });
      return r.makeBSplineApproximation(sign < 0 ? pts : pts.reverse());
    };
    const edges = [];
    for (let i = 0; i < z; i++) {
      const c = i * step;
      if (root < low) edges.push(lineEdge(polar(root, c - halfAt(low)), polar(low, c - halfAt(low))));
      edges.push(side(c, -1));
      edges.push(r.makeThreePointArc(polar(tip, c - halfAt(tip)), polar(tip, c), polar(tip, c + halfAt(tip))));
      edges.push(side(c, 1));
      if (root < low) edges.push(lineEdge(polar(low, c + halfAt(low)), polar(root, c + halfAt(low))));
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
    swept = { k: 0, dir: 1, curves, spans: [[0, (turn * Math.PI) / 180]] };
    // A curve fitted through points on the bed can dip a hair below it.
    const dip = boundsOf(solid)[0][2];
    return dip < 0 ? relocated(solid, [{ t: [0, 0, -dip] }]) : solid;
  }

  // The edges of outlines as curves for a sweep about the z axis (see sweep.js), but for those
  // that lie along the axis, which sweep no face.
  function curvesOf(wires) {
    return wires.flatMap((wire) => wire.edges).map((edge) => ({ pts: sampled(edge.wrapped) }))
      .filter(({ pts }) => pts.length > 1 && pts.some(([x, y]) => Math.hypot(x, y) > 1e-7));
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

  // A solid from BREP text, as files keep it: BAD_FILE where the text is no shape, or one that is
  // nowhere (a NaN in it), rather than the kernel's own words.
  function readBrep(text) {
    let shape;
    try {
      shape = r.deserializeShape(text);
    } catch {
      throw new Error('BAD_FILE');
    }
    const [low, high] = boundsOf(shape);
    if (![...low, ...high].every(Number.isFinite)) {
      shape.delete();
      throw new Error('BAD_FILE');
    }
    return shape;
  }

  // Steps as one move, which the caller deletes.
  function totalOf(steps) {
    const total = new (r.getOC().gp_Trsf)();
    for (const step of steps) {
      const one = new r.Transformation();
      if (step.t) one.translate(step.t);
      else if (step.r) one.rotate(step.r.angle, step.r.center, step.r.axis);
      else if (step.s) one.scale(step.s.center, step.s.k);
      else one.mirror(step.m.normal, step.m.origin);
      total.PreMultiply(one.wrapped);
      one.delete();
    }
    return total;
  }

  // A rigid move (turns and moves only) as a new location on the same geometry, rather than a
  // copy of it.
  function relocated(shape, steps) {
    const oc = r.getOC();
    const total = totalOf(steps);
    const where = new oc.TopLoc_Location(total);
    try {
      return fresh(shape.wrapped.Moved(where, false));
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
  function loopDrawing([start, ...sides]) {
    const pen = r.draw(start);
    for (const s of sides) {
      if (s.length === 2) pen.lineTo(s);
      else pen.cubicBezierCurveTo([s[4], s[5]], [s[0], s[1]], [s[2], s[3]]);
    }
    return pen.close();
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
      return set(round ? r.drawSingleCircle(profile.r) : r.drawEllipse(profile.r, profile.ry));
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
      const count = Math.max(4, Math.min(96, Math.ceil(edge.length / 1.5)));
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
    const other = offsetWire(outer, wall.t, wall.out);
    if (!other) throw new Error('NO_WALL');
    return [wall.out ? { outer: other, holes: [reversed(outer)] } : { outer, holes: [reversed(other)] }];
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
  function spun({ profile, wall, angle }) {
    const turn = Math.max(0.1, Math.min(360, angle));
    const areas = axisAreas(profile, wall);
    const curves = curvesOf(areas.flatMap((area) => [area.outer, ...area.holes]));
    const solid = firm(together(areas.map((area) => solidFrom(area, (face) => r.revolution(face, [0, 0, 0], [0, 0, 1], turn)))));
    swept = { k: 0, dir: 1, curves, spans: [[0, (turn * Math.PI) / 180]] };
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
  function raised(area, n, dist, taper, twist) {
    const up = mul(n, dist);
    if (twist && twist.angle) {
      const lean = Math.abs(dist) * Math.tan(((taper || 0) * Math.PI) / 180);
      const end = 1 - lean / twist.reach;
      if (!(end > 0.01)) throw new Error('NO_TAPER');
      const swept = (wire) => firm(twistSweep(wire, twist.angle, twist.at, up, taper ? end : 1));
      let solid = swept(area.outer);
      for (const hole of area.holes) solid = solid.cut(swept(hole));
      return solid;
    }
    if (!taper) return solidFrom(area, (face) => prismOn(face, new r.Vector(up)));
    const lean = Math.abs(dist) * Math.tan((taper * Math.PI) / 180);
    const between = (wire, grow) => {
      // Moved in further than the outline is wide, it closes up before the top (an ellipse's offset
      // comes back all the same, and the sides then fail).
      if (!grow && Math.abs(lean) >= inradius(wire, n) * (1 - 1e-3)) throw new Error('NO_TAPER');
      const top = offsetWire(wire, Math.abs(lean), grow);
      if (!top) throw new Error('NO_TAPER');
      return flatSided(r.loft([wire.clone(), top.translate(up)], { ruled: true }));
    };
    let solid = between(area.outer, lean < 0);
    for (const hole of area.holes) solid = solid.cut(between(hole, lean > 0));
    return solid;
  }

  // Shapes as one compound; they are given up, as to replicad's makeCompound, which leaves the
  // compound it casts in the engine's memory.
  function compoundOf(list) {
    const oc = r.getOC();
    const builder = new oc.TopoDS_Builder();
    const compound = new oc.TopoDS_Compound();
    try {
      builder.MakeCompound(compound);
      for (const shape of list) {
        builder.Add(compound, shape.wrapped);
        shape.delete();
      }
      return r.cast(compound);
    } finally {
      compound.delete();
      builder.delete();
    }
  }
  const together = (solids) => (solids.length === 1 ? solids[0] : compoundOf(solids));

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
  // Twice the area in an outline of [u, v] points, less than 0 where it runs clockwise.
  const area2 = (uv) => uv.reduce((sum, [u0, v0], i) => { const [u1, v1] = uv[(i + 1) % uv.length]; return sum + u0 * v1 - u1 * v0; }, 0);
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
    return paired(low, high, flat);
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

  // Sweep: a section carried along the outline of a drawing (path), which lies on z = 0. The
  // section is 'round' or 'square', size across, or a drawing { profile, wall }, set on the path
  // by the middle of the box round it; a wall, or any hole, makes the solid a pipe. The section
  // stays square to the path and upright (its own y along z), with its own x toward the outside of
  // a closed path, and to the right of the way an open one runs. open: a polygon or freehand
  // outline is followed from its first point to its last, without the side that closes it.
  // Corners are mitered. A curve that bends more tightly than the section reaches inward would
  // fold the solid through itself, which the kernel does not notice: it is refused (TIGHT_SWEEP).
  function alongPath({ path, section, size, open = false }) {
    return pipedAlong(pathWire(path.profile, open), HOME.n, sectionShape(section, size));
  }

  // Pieces of a frame swept along edges (sweepAll), merged into one shape. One piece after another,
  // each fuse works on all merged so far: a 64-sided prism took 45 s, a rack of 40 teeth minutes.
  // A few pieces are still merged so. Many are merged all in one go, or else in pairs, then pairs
  // of those, and so on; either can lose pieces without a word (a round frame lost most of a
  // gear in one go, and the end of a rack in pairs), so a merge is kept only where it reaches as
  // far as its pieces do and holds at least half of them all (they overlap where they meet).
  const FEW_PIECES = 24;
  // Whether a shape holds every one of some points: a line from one goes out through its triangles
  // more often than in. One can slip through a hairline between two faces, so a point said to be
  // outside is asked about again another way.
  function holds(shape, points) {
    if (!points.length) return true;
    const { positions: p, indices: t } = meshAt(shape.wrapped, DISPLAY);
    let left = points;
    for (const n of [[0.3713, 0.5417, 0.7542], [-0.6131, 0.3307, 0.7175], [0.2239, -0.8117, 0.5395]].map(unit)) {
      const x = unit(cross(n, [0, 0, 1]));
      const y = cross(n, x);
      const seen = new Float64Array(p.length); // each corner across the line, and along it
      for (let i = 0; i < p.length; i += 3) [x, y, n].forEach((way, k) => { seen[i + k] = p[i] * way[0] + p[i + 1] * way[1] + p[i + 2] * way[2]; });
      left = left.filter((point) => {
        const [u, v, w] = [x, y, n].map((way) => dot(point, way));
        let out = 0;
        for (let i = 0; i < t.length; i += 3) {
          const [a, b, c] = [3 * t[i], 3 * t[i + 1], 3 * t[i + 2]];
          const [au, bu, cu] = [seen[a] - u, seen[b] - u, seen[c] - u];
          if ((au > 0 && bu > 0 && cu > 0) || (au < 0 && bu < 0 && cu < 0)) continue;
          const [av, bv, cv] = [seen[a + 1] - v, seen[b + 1] - v, seen[c + 1] - v];
          const [ab, bc, ca] = [au * bv - av * bu, bu * cv - bv * cu, cu * av - cv * au];
          if (!((ab > 0 && bc > 0 && ca > 0) || (ab < 0 && bc < 0 && ca < 0))) continue;
          if ((bc * seen[a + 2] + ca * seen[b + 2] + ab * seen[c + 2]) / (ab + bc + ca) > w) out += ab > 0 ? 1 : -1;
        }
        return out === 0;
      });
      if (!left.length) return true;
    }
    return false;
  }
  // corners: the names of the corners each piece reaches.
  function framed(pieces, parts = 1, along = [], patient = true, corners = [], meet = 0) {
    if (pieces.length === 1) return sound(pieces[0]);
    const reach = pieces.map(boundsOf).reduce(([a, b], [c, d]) => [a.map((v, k) => Math.min(v, c[k])), b.map((v, k) => Math.max(v, d[k]))]);
    const total = pieces.reduce((sum, piece) => sum + r.measureVolume(piece), 0);
    const whole = (shape) => {
      if (!isValid(shape) || shape.solids.length > parts) return false;
      const [low, high] = boundsOf(shape);
      return [0, 1, 2].every((k) => Math.abs(low[k] - reach[0][k]) < 1e-3 && Math.abs(high[k] - reach[1][k]) < 1e-3) && r.measureVolume(shape) > total / 2 && holds(shape, along);
    };
    const inPairs = () => {
      let list = pieces;
      while (list.length > 1) {
        const next = [];
        for (let i = 0; i < list.length; i += 2) next.push(i + 1 < list.length ? list[i].fuse(list[i + 1]) : list[i]);
        list = next;
      }
      return list[0];
    };
    // Pieces that share a corner, where one has its ball, merged with each other, the smallest first:
    // one after another, each step works on all that has been merged so far, and all at once the kernel
    // loses most of a gear's. A step that loses something is made again a hair aside, or with another: meet
    // is the least that a bar shares with the ball it ends in, so that much must go from their volumes,
    // or the two only lap over each other.
    const inTurn = () => {
      const entry = (shape, at, balls) => ({ shape, at, balls, size: shape.faces.length, volume: r.measureVolume(shape) });
      const list = pieces.map((shape, i) => entry(shape, new Set(corners[i]), new Set(shape.faces.length === 1 ? corners[i] : [])));
      const done = [];
      const merged = (one, other) => {
        const met = [...one.at].filter((name) => other.at.has(name) && (one.balls.has(name) || other.balls.has(name))).length;
        for (const by of [[0, 0, 0], [1, 0.7, 0.4], [-0.4, 1, 0.7], [0.7, -0.4, -1], [-3, -2, 5]].map((way) => mul(way, 1e-5))) {
          try {
            const shape = one.shape.fuse(by[0] ? other.shape.clone().translate(by) : other.shape);
            const out = entry(shape, new Set([...one.at, ...other.at]), new Set([...one.balls, ...other.balls]));
            if (shape.solids.length === 1 && out.volume > Math.max(one.volume, other.volume) && out.volume < one.volume + other.volume - met * meet && (passed.has(shape) || isValid(shape))) return out;
          } catch { /* the next */ }
        }
        return null;
      };
      while (list.length) {
        list.sort((a, b) => b.size - a.size);
        const one = list.pop();
        const beside = list.filter((other) => [...one.at].some((name) => other.at.has(name) && (one.balls.has(name) || other.balls.has(name)))).reverse();
        let out = null;
        for (const other of beside) {
          out = merged(one, other);
          if (!out) continue;
          list.splice(list.indexOf(other), 1);
          list.push(out);
          break;
        }
        if (beside.length && !out) throw new Error('FAILED');
        if (!out) done.push(one.shape);
      }
      return together(done);
    };
    const ways = corners.length && pieces.length > FEW_PIECES ? [inTurn, ...(patient ? [() => atOnce('BRepAlgoAPI_Fuse', pieces[0], pieces.slice(1))] : [])] : pieces.length <= FEW_PIECES ? [() => pieces.reduce((out, piece) => out.fuse(piece))]
      : [() => atOnce('BRepAlgoAPI_Fuse', pieces[0], pieces.slice(1)), inPairs, ...(patient ? [() => pieces.reduce((out, piece) => out.fuse(piece))] : [])];
    for (const way of ways) {
      try {
        const shape = way();
        if (whole(shape)) return shape;
      } catch { /* the next way */ }
    }
    throw new Error('FAILED');
  }

  // The frame of straight round bars along edges (see frame.js), each face made as it is and all of
  // them sewn; null where it cannot be, and the bars are then merged (framed).
  const barsAlong = (edges) => edges.map((edge) => ({ a: tuple(edge.startPoint), b: tuple(edge.endPoint) }));
  function sewnFrame(edges, radius) {
    const frame = barFrame(barsAlong(edges), radius);
    if (!frame) return null;
    const oc = r.getOC();
    const temps = [];
    const kept = (value) => { temps.push(value); return value; };
    const made = new Map(); // edges by their ends and middle: the two faces beside one share it
    const pnt = (p) => kept(new oc.gp_Pnt(...p));
    const dir = (d) => kept(new oc.gp_Dir(...d));
    const name = (p) => p.map((v) => Math.round(v * 1e4)).join(',');
    const once = (at, make) => {
      const [a, m, b] = at.map(name);
      const key = `${a < b ? `${a};${b}` : `${b};${a}`};${m}`;
      if (!made.has(key)) made.set(key, kept(make()));
      return made.get(key);
    };
    // Where the plane half way to another bar cuts a side: an ellipse about the corner o, k radii
    // along the bar at angle `at`; a circle where k is 0. way: 1 from the bar's start, -1 from its end.
    const arcEdge = (side, o, way, { from, to, k, at }) => {
      const on = (angle) => add(o, sub(sidePoint(side, radius, angle, way * k * radius * Math.cos(angle - at)), side.o));
      return once([on(from), on((from + to) / 2), on(to)], () => {
        const major = sub(on(at), o);
        const minor = sub(on(at + Math.PI / 2), o);
        const place = kept(new oc.gp_Ax2(pnt(o), dir(unit(cross(major, minor))), dir(unit(major))));
        const curve = k ? kept(new oc.gp_Elips(place, len(major), radius)) : kept(new oc.gp_Circ(place, radius));
        return kept(new oc.BRepBuilderAPI_MakeEdge(curve, from - at, to - at)).Edge();
      });
    };
    const faceOf = (surface, edgesRound) => {
      const wirer = kept(new oc.BRepBuilderAPI_MakeWire());
      for (const edge of edgesRound) wirer.Add(edge);
      if (!wirer.IsDone()) throw new Error('FAILED');
      // The edges are curves in space yet: the fixer gives them their place on the surface. An outline
      // that runs the wrong way round it (it follows its first edge) holds less than nothing.
      const wire = kept(wirer.Wire());
      for (const round of [wire, kept(oc.TopoDS.Wire(kept(wire.Reversed())))]) {
        const maker = kept(new oc.BRepBuilderAPI_MakeFace(surface, round, false));
        if (!maker.IsDone()) break;
        const fixer = kept(new oc.ShapeFix_Face(kept(maker.Face())));
        fixer.Perform(kept(new oc.Message_ProgressRange()));
        const face = fresh(fixer.Face());
        if (r.measureArea(face) > 0) return face;
      }
      throw new Error('FAILED');
    };
    try {
      const faces = [];
      for (const side of frame.sides) {
        const end = add(side.o, mul(side.axis, side.length));
        const edge = (angle) => {
          const at = (arcs, from) => { const arc = from ? arcs[0] : arcs[arcs.length - 1]; return arc.k * radius * Math.cos(angle - arc.at); };
          const first = angle === side.from;
          const [p, q] = [sidePoint(side, radius, angle, at(side.low, first)), sidePoint(side, radius, angle, side.length - at(side.high, first))];
          return once([p, mul(add(p, q), 0.5), q], () => lineEdge(p, q).wrapped);
        };
        // Its own angles run from the far side of it, so that none is where the surface closes.
        const middle = side.from + Math.PI / 2;
        const x = mul(sub(sidePoint(side, 1, middle, 0), side.o), -1);
        const surface = kept(new oc.gp_Cylinder(kept(new oc.gp_Ax3(pnt(side.o), dir(side.axis), dir(x))), radius));
        faces.push(faceOf(surface, [...side.low.map((arc) => arcEdge(side, side.o, 1, arc)), edge(side.from + Math.PI), ...side.high.map((arc) => arcEdge(side, end, -1, arc)).reverse(), edge(side.from)]));
      }
      for (const { o, arcs } of frame.balls) {
        const out = unit(arcs.reduce((sum, { side, arc }) => add(sum, sub(sidePoint(side, 1, (arc.from + arc.to) / 2, 0), side.o)), [0, 0, 0]));
        // The poles of the surface are beside the part that shows, which is in the middle of it.
        const beside = unit(cross(out, Math.abs(out[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
        const surface = kept(new oc.gp_Sphere(kept(new oc.gp_Ax3(pnt(o), dir(beside), dir(mul(out, -1)))), radius));
        // In order round the ball.
        const parts = arcs.map(({ side, arc, way }) => ({ side, arc, way, ends: [arc.from, arc.to].map((angle) => name(sidePoint({ ...side, o }, radius, angle, 0))) }));
        const inOrder = [parts.shift()];
        for (let end = inOrder[0].ends[1]; parts.length;) {
          const i = parts.findIndex(({ ends }) => ends.includes(end));
          if (i < 0) throw new Error('FAILED');
          const [next] = parts.splice(i, 1);
          end = next.ends[0] === end ? next.ends[1] : next.ends[0];
          inOrder.push(next);
        }
        faces.push(faceOf(surface, inOrder.map((part) => arcEdge(part.side, o, part.way, part.arc))));
      }
      return together(sewnShells(faces).map((shell) => tidied(r, solidOfShells([shell]))));
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // A section along every edge of an object, as a frame of its own: each chain of edges that
  // run end to end is swept, and where three edges or more meet, a round section has a ball
  // and any other runs on past the corner by half its width, so the corner is filled. A chain
  // the section cannot follow (too tight a bend) is left out; the result says how many edges
  // were swept along of how many (swept, edges). None at all: NO_SWEEP_EDGES. section: 'round'
  // or 'square' of the size given, or a drawing { profile, wall }.
  const MANY_BARS = 60;
  function frameOf({ key, section, size }) {
    const shape = sectionShape(section, size);
    const { chains, joints } = chainsOf(sweepableEdges(get(key)));
    const flat = areasOf(shape.profile, HOME, shape.wall);
    if (flat.length !== 1) throw new Error('NO_SWEEP');
    const [[x0, y0], [x1, y1]] = flat[0].outer.boundingBox.bounds;
    const half = Math.max(x1 - x0, y1 - y0) / 2;
    const round = shape.profile.kind === 'circle' && !shape.profile.ry;
    // Straight bars of a round section need no merging where their frame can be made as it is.
    const bars = chains.flat();
    let most = null;
    if (round && !shape.wall && chains.every((chain) => chain.length === 1) && bars.every(straightEdge)) {
      let frame = null;
      try {
        frame = sewnFrame(bars, half);
      } catch { /* merged instead */ }
      if (frame) return { shape: frame, swept: bars.length, edges: bars.length };
      // Many bars far too thick run into each other everywhere: merging them took most of a minute
      // on a low-poly ball, and then failed.
      most = widest(barsAlong(bars));
      if (most !== null && bars.length > MANY_BARS && 2 * half > most * 1.25) throw new Error(`THICK_FRAME ${most}`);
    }
    const solidMiddle = !shape.wall && ['circle', 'rect'].includes(shape.profile.kind);
    // The chains of each run as one spine, or each by itself where that cannot be swept.
    const made = (runs, jitter = 0) => {
      const pieces = [];
      const groups = []; // the corners each piece reaches
      const middles = []; // points along the middle of each piece, which the frame must hold
      let swept = 0;
      const along = (chain) => {
        const spine = r.assembleWire(chain);
        pieces.push(pipedAlong(round ? spine : runOn(spine, joints, half), spineUp(spine), jitter && round && !shape.wall ? sectionShape('round', 2 * half * (1 - jitter * (pieces.length % 5))) : shape));
        if (solidMiddle) for (const edge of chain) middles.push(...[0.2, 0.5, 0.8].map((t) => tuple(edge.pointAt(t))));
        swept += chain.length;
        groups.push(new Set(chain.flatMap((edge) => [pointName(edge.startPoint), pointName(edge.endPoint)])));
      };
      for (const run of runs) {
        const whole = run.length > 1 ? chainsOf(run.flat()).chains : run;
        try {
          if (whole.length > 1) throw new Error('FAILED');
          along(whole[0]);
          continue;
        } catch { /* each by itself */ }
        if (run.length > 1) for (const chain of run) {
          try {
            along(chain);
          } catch { /* left out */ }
        }
      }
      if (!pieces.length) throw new Error('NO_SWEEP_EDGES');
      // A ball a hundredth larger than the section crosses the tubes cleanly (see beaded).
      const balls = [];
      if (round) for (const [name, point] of joints) if (groups.some((group) => group.has(name))) { pieces.push(r.makeSphere(half * 1.01).translate(point)); balls.push([name]); }
      const corners = [...groups.map((group) => [...group]), ...balls];
      // How many separate frames there are: pieces that share a corner are of one.
      let parts = 0;
      for (const left = groups.slice(); left.length; parts++) {
        const one = left.pop();
        for (let i = 0; i < left.length;) {
          if ([...left[i]].some((name) => one.has(name))) { for (const name of left.splice(i, 1)[0]) one.add(name); i = 0; } else i++;
        }
      }
      return { shape: framed(pieces, parts, middles, most === null, !round || (most !== null && 2 * half > most) ? [] : corners, 1.1 * half ** 3), swept, edges: bars.length };
    };
    const smooth = smoothRuns(chains, joints);
    try {
      // Bars exactly as wide as one another touch along whole circles where they meet, and the kernel
      // loses pieces there: each is made a thousandth narrower than the last, over and over in fives.
      if (smooth.length < chains.length) {
        for (const jitter of [1e-3, 2.7e-3, 0]) {
          try {
            return made(smooth, jitter);
          } catch { /* the next way */ }
        }
      }
      return made(chains.map((chain) => [chain]));
    } catch (error) {
      if (most !== null && 2 * half > most && error.message !== 'NO_SWEEP_EDGES') throw new Error(`THICK_FRAME ${most}`);
      throw error;
    }
  }

  // Where a spine begins, the way it sets off (t), and the way a section's x points there (out):
  // to the right of t seen from up, or to the outside of a closed spine.
  function spineStart(spine, up) {
    const start = tuple(spine.startPoint);
    const t = unit(tuple(spine.tangentAt(0)));
    let out = unit(cross(t, up));
    if (near(start, tuple(spine.endPoint))) {
      // Counterclockwise seen from up, the outside is on the right of the way round; clockwise, on
      // the left. The points are taken along the spine as it runs, which an edge of a solid can
      // do backwards from its own curve.
      const pts = Array.from({ length: 96 }, (_, k) => tuple(spine.pointAt(k / 96)));
      const area = pts.reduce((sum, a, i) => sum + dot(cross(a, pts[(i + 1) % pts.length]), up), 0);
      if (area < 0) out = mul(out, -1);
    }
    return { start, t, out };
  }

  // A sweep's section as a drawing: one of the user's ({ profile, wall }), or a round or square
  // one by its name and size.
  const sectionShape = (section, size) => (typeof section === 'object' ? section
    : { profile: section === 'square' ? { kind: 'rect', cx: 0, cy: 0, w: size, h: size } : { kind: 'circle', cx: 0, cy: 0, r: size / 2 } });

  // A section (shape) carried along a spine, its middle on the spine and its own y kept along up,
  // which is square to a flat spine. The section's x points to the right of the way the spine
  // sets off, or to the outside of a closed one.
  function pipedAlong(spine, up, shape) {
    const { start, t, out } = spineStart(spine, up);
    const flat = areasOf(shape.profile, HOME, shape.wall);
    if (flat.length !== 1) throw new Error('NO_SWEEP');
    const [[x0, y0], [x1, y1]] = flat[0].outer.boundingBox.bounds;
    const reach = Math.max(x1 - x0, 0) / 2;
    if (bendOf(spine) < reach + 1e-6) throw new Error('TIGHT_SWEEP');
    // Square to the spine where it starts, with its y as near up as that allows.
    const across = mul(t, -1);
    const y = cross(across, out);
    const plane = { o: sub(sub(start, mul(out, (x0 + x1) / 2)), mul(y, (y0 + y1) / 2)), x: out, n: across };
    const [{ outer, holes }] = areasOf(shape.profile, plane, shape.wall);
    // The solid holds about the section's area along the path's length: less where its bends
    // overlap, a little more at mitered corners. The kernel can hand back a valid solid that
    // holds next to nothing, or one many times too big; those count as not made.
    const wanted = (areaIn(flat[0].outer) - flat[0].holes.reduce((sum, hole) => sum + areaIn(hole), 0)) * r.measureLength(spine);
    const good = (solid) => {
      if (!solid || !isValid(solid)) return null;
      const volume = r.measureVolume(solid);
      return volume > 0.3 * wanted && volume < 2 * wanted ? solid : null;
    };
    const cornered = (mode) => {
      let solid = piped(spine, outer, mode, up);
      for (const hole of holes) {
        const bore = solid && piped(spine, hole, mode, up);
        solid = bore ? solid.cut(bore) : null;
      }
      return good(solid);
    };
    const mitered = () => cornered('BRepBuilderAPI_RightCorner');
    // A round section, and a tube, can be made a side at a time where that fails too.
    const radiusOf = (wire) => { const [[left], [right]] = wire.boundingBox.bounds; return (right - left) / 2; };
    const balled = () => {
      let solid = beaded(spine, radiusOf(flat[0].outer), up);
      for (const hole of flat[0].holes) {
        const bore = solid && beaded(spine, radiusOf(hole), up);
        solid = bore ? solid.cut(bore) : null;
      }
      return good(solid);
    };
    const circular = shape.profile.kind === 'circle' && !shape.profile.ry;
    const rounded = () => cornered('BRepBuilderAPI_RoundCorner') || (circular ? balled() : null);
    // Corners are mitered, and rounded where the kernel cannot miter them. A corner sharper than
    // SHARP would be mitered into a long spike, so there rounding is tried first.
    const sharp = sharpest(spine) < SHARP;
    const solid = sharp ? rounded() || mitered() : mitered() || rounded();
    if (!solid) throw new Error(sharp ? 'SHARP_SWEEP' : 'FAILED');
    return solid;
  }

  // The sharpest corner of a path: the least angle, in degrees, between two of its edges where
  // they meet, 180 where they run on smoothly and for a path with no corner.
  const SHARP = 55;
  function sharpest(spine) {
    const ways = new Map(); // where edges end: the ways they leave from there
    for (const edge of spine.edges) {
      for (const [point, way] of [[tuple(edge.startPoint), unit(tuple(edge.tangentAt(0)))], [tuple(edge.endPoint), mul(unit(tuple(edge.tangentAt(1))), -1)]]) {
        const name = point.map((v) => Math.round(v * 1e4)).join(',');
        ways.set(name, [...(ways.get(name) || []), way]);
      }
    }
    let least = 180;
    for (const [a, b] of ways.values()) if (b) least = Math.min(least, (Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 180) / Math.PI);
    return least;
  }

  // A round section along a path whose corners the kernel can make neither mitered nor rounded
  // (some closed paths that have arcs or curves between corners): a tube along each edge of the
  // path, and a ball on each corner where two of them meet, which is what rounded corners are.
  // Null where a tube cannot be made.
  function beaded(spine, radius, up) {
    let solid = null;
    const ends = new Map(); // where edges end, and how many do there
    for (const edge of spine.edges) {
      const start = tuple(edge.startPoint);
      const ring = r.assembleWire([r.makeCircle(radius, start, unit(tuple(edge.tangentAt(0))))]);
      const tube = piped(r.assembleWire([edge]), ring, 'BRepBuilderAPI_RightCorner', up);
      if (!tube) return null;
      solid = solid ? solid.fuse(tube) : tube;
      for (const point of [start, tuple(edge.endPoint)]) {
        const name = point.map((v) => Math.round(v * 1e4)).join(',');
        ends.set(name, { point, count: (ends.get(name) || { count: 0 }).count + 1 });
      }
    }
    // A ball of the tubes' own radius would touch them along a circle, which the kernel's fuse
    // can lose everything over: one a hundredth larger crosses them cleanly.
    for (const { point, count } of ends.values()) if (count > 1) solid = solid.fuse(r.makeSphere(radius * 1.01).translate(point));
    return solid;
  }

  // Edges that join end to end in one chain, with two ends or round, as one wire, in order along
  // it. Edges that branch, or lie apart, are no path: NO_EDGE_PATH.
  function chained(edges) {
    const name = (point) => tuple(point).map((v) => Math.round(v * 1e4)).join(',');
    const ends = edges.map((edge) => [name(edge.startPoint), name(edge.endPoint)]);
    const count = new Map();
    for (const pair of ends) for (const one of pair) count.set(one, (count.get(one) || 0) + 1);
    const loose = [...count].filter(([, n]) => n === 1).map(([one]) => one);
    if ([...count.values()].some((n) => n > 2) || (loose.length && loose.length !== 2)) throw new Error('NO_EDGE_PATH');
    let at = loose.length ? loose[0] : ends[0][0];
    const left = edges.map((_, i) => i);
    const order = [];
    while (left.length) {
      const k = left.findIndex((i) => ends[i].includes(at));
      if (k < 0) throw new Error('NO_EDGE_PATH');
      const [i] = left.splice(k, 1);
      order.push(edges[i]);
      at = ends[i][0] === at ? ends[i][1] : ends[i][0];
    }
    return r.assembleWire(order);
  }

  // The selected edges of a shape as one spine (see chained). An edge that has shrunk to a point,
  // as at the pole of a ball, is no path.
  function edgeSpine(shape, edges) {
    const all = shape.edges;
    const picked = edges.map((i) => all[i]);
    const oc = r.getOC();
    if (!picked.length || picked.some((edge) => !edge || oc.BRep_Tool.Degenerated(edge.wrapped))) throw new Error('NO_EDGE_PATH');
    return chained(picked);
  }

  // The edges of a shape a section can follow: not one shrunk to a point, nor the seam where a
  // round face closes on itself, which is no edge to the eye.
  function sweepableEdges(shape) {
    const oc = r.getOC();
    const seams = new Set();
    for (const face of shape.faces) {
      const own = lent(oc.TopoDS.Face(face.wrapped));
      for (const edge of face.edges) if (oc.BRep_Tool.IsClosed(edge.wrapped, own)) seams.add(edge.hashCode);
    }
    return shape.edges.filter((edge) => !oc.BRep_Tool.Degenerated(edge.wrapped) && !seams.has(edge.hashCode));
  }

  // Edges split into chains that run end to end, each from a corner where other than two edges
  // meet to the next, or round a loop: { edges, joints }, joints the corners where three edges or
  // more meet, by name ({ name, point }).
  const pointName = (point) => tuple(point).map((v) => Math.round(v * 1e4)).join(',');
  function chainsOf(edges) {
    const ends = edges.map((edge) => [pointName(edge.startPoint), pointName(edge.endPoint)]);
    const at = new Map(); // a corner's name -> the edges that end there
    ends.forEach((pair, i) => { for (const one of pair) at.set(one, [...(at.get(one) || []), i]); });
    const points = new Map(edges.flatMap((edge, i) => [[ends[i][0], tuple(edge.startPoint)], [ends[i][1], tuple(edge.endPoint)]]));
    const used = new Set();
    const chains = [];
    const walk = (from, first) => {
      const order = [];
      let corner = from;
      let i = first;
      while (i !== undefined && !used.has(i)) {
        used.add(i);
        order.push(edges[i]);
        corner = ends[i][0] === corner ? ends[i][1] : ends[i][0];
        if (at.get(corner).length !== 2) break;
        i = at.get(corner).find((j) => !used.has(j));
      }
      chains.push(order);
    };
    for (const [corner, list] of at) if (list.length !== 2) for (const i of list) if (!used.has(i)) walk(corner, i);
    edges.forEach((_, i) => { if (!used.has(i)) walk(ends[i][0], i); });
    const joints = new Map([...at].filter(([, list]) => list.length > 2).map(([name]) => [name, points.get(name)]));
    return { chains, joints };
  }

  // Chains joined end to end at a joint where one runs on smoothly into the other, as long as they
  // stay in one plane: where a rounded edge's outline meets the straight edges either side of it, two
  // tubes ended on one circle with their sides touching, and the kernel lost pieces of the frame.
  // Each is a list of the chains it is made of, to be swept one by one where the whole cannot be.
  function smoothRuns(chains, joints) {
    const endsOf = (chain) => {
      const spine = r.assembleWire(chain);
      const [p, q] = [spine.startPoint, spine.endPoint];
      if (near(tuple(p), tuple(q))) return [];
      return [{ name: pointName(p), way: unit(tuple(spine.tangentAt(0))) }, { name: pointName(q), way: mul(unit(tuple(spine.tangentAt(1))), -1) }];
    };
    const ends = chains.map(endsOf);
    const samples = chains.map((chain) => chain.flatMap((edge) => [0, 0.21, 0.5, 0.83, 1].map((t) => tuple(edge.pointAt(t)))));
    const flat = (pts) => {
      const far = pts.reduce((best, p) => (dist(p, pts[0]) > dist(best, pts[0]) ? p : best));
      const d = unit(sub(far, pts[0]));
      const normals = pts.map((p) => cross(d, sub(p, pts[0])));
      const n = normals.reduce((best, v) => (len(v) > len(best) ? v : best));
      return len(n) < TIGHT || pts.every((p) => Math.abs(dot(unit(n), sub(p, pts[0]))) < 1e-5);
    };
    const run = chains.map((_, i) => ({ parts: [i], pts: samples[i] }));
    for (const name of joints.keys()) {
      const here = ends.flatMap((list, i) => list.filter((end) => end.name === name).map(({ way }) => ({ i, way })));
      while (here.length > 1) {
        const { i, way } = here.pop();
        const k = here.findIndex((other) => run[other.i] !== run[i] && dot(other.way, way) < -1 + 1e-8 && flat([...run[i].pts, ...run[other.i].pts]));
        if (k < 0) continue;
        const [{ i: j }] = here.splice(k, 1);
        const joined = { parts: [...run[i].parts, ...run[j].parts], pts: [...run[i].pts, ...run[j].pts] };
        for (const part of joined.parts) run[part] = joined;
      }
    }
    return [...new Set(run)].map(({ parts }) => parts.map((i) => chains[i]));
  }

  // A spine run on straight past each of its ends that lies on a joint, by `by`, so that sections
  // meeting there overlap rather than leave a notch.
  function runOn(spine, joints, by) {
    const [a, b] = [tuple(spine.startPoint), tuple(spine.endPoint)];
    if (near(a, b)) return spine;
    const parts = [];
    if (joints.has(pointName(spine.startPoint))) parts.push(lineEdge(sub(a, mul(unit(tuple(spine.tangentAt(0))), by)), a));
    parts.push(...spine.edges);
    if (joints.has(pointName(spine.endPoint))) parts.push(lineEdge(b, add(b, mul(unit(tuple(spine.tangentAt(1))), by))));
    return parts.length === spine.edges.length ? spine : r.assembleWire(parts);
  }

  // The way a sweep along edges keeps its section's y: square to the plane the edges lie in (the
  // mean plane of a chain that is not flat), upward rather than down. Along a straight chain, as
  // near upward as is square to it.
  function spineUp(spine) {
    const pts = pointsAround(spine, 24);
    let n = pts.reduce((sum, a, i) => add(sum, cross(a, pts[(i + 1) % pts.length])), [0, 0, 0]);
    const reach = len(sub(pts[pts.length - 1], pts[0])) + len(sub(pts[1], pts[0]));
    if (len(n) < 1e-6 * reach * reach) {
      const t = unit(sub(pts[pts.length - 1], pts[0]));
      const z = Math.abs(t[2]) > 0.999 ? [1, 0, 0] : [0, 0, 1];
      n = sub(z, mul(t, dot(z, t)));
    }
    n = unit(n);
    return n[2] < -1e-9 || (Math.abs(n[2]) <= 1e-9 && n[0] + n[1] < 0) ? mul(n, -1) : n;
  }

  // The path of a sweep: a line drawn for it, with two ends or closed; or, in a sweep made before
  // there were lines, the outline of a drawing, one outline with no holes (open: without the side
  // that closes it).
  function pathWire(profile, open) {
    const place = placeOn(HOME);
    if (profile.kind === 'line') return r.assembleWire(profile.closed ? closedEdges(profile, place) : openEdges(profile, place));
    if (open && profile.kind === 'poly') return r.assembleWire(openEdges(profile, place));
    if (open && profile.kind === 'free') return r.assembleWire(profile.runs ? openEdges(profile, place) : [smoothCurve(profile.pts.map(place), false)]);
    const areas = areasOf(profile, HOME);
    if (areas.length !== 1 || areas[0].holes.length) throw new Error('NO_SWEEP');
    return areas[0].outer;
  }

  // The edges of a closed line, begun in the middle of one of its sides, a straight one if it has
  // one: the pipe's seam is then at no corner. The kernel makes corners along a path, but not
  // always the one a path begins and ends on, where an arc meets it.
  function closedEdges({ pts, runs = [], bulges = [] }, place) {
    const n = pts.length;
    const curves = new Map(runs.map(([from, to]) => [from, to]));
    const parts = []; // in order round the line: a curve through points, or a side
    for (let i = 0; i < n;) {
      const to = curves.get(i);
      if (to > i) {
        parts.push({ pts: to >= n ? [...pts.slice(i), pts[0]] : pts.slice(i, to + 1) });
        i = to;
      } else {
        const [a, b] = [pts[i], pts[(i + 1) % n]];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) > TIGHT) parts.push({ a, b, bulge: bulges[i] || 0 });
        i++;
      }
    }
    const edge = (part) => (part.pts ? smoothCurve(part.pts.map(place), false) : sideEdge(part.a, part.b, part.bulge, place));
    // One curve all the way round, as a loop drawn in one stroke is: smooth where it closes too.
    if (parts.length === 1 && parts[0].pts) return [smoothCurve(pts.map(place), true)];
    let at = parts.findIndex((part) => part.a && !part.bulge);
    if (at < 0) at = parts.findIndex((part) => part.a);
    if (at < 0) return parts.map(edge);
    const { a, b, bulge } = parts[at];
    const chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // The middle of the side, and how far each half of an arc bows: less than the whole does.
    const mid = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / chord) * bulge, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / chord) * bulge];
    const radius = bulge ? (chord * chord) / (8 * Math.abs(bulge)) + Math.abs(bulge) / 2 : 0;
    const half = bulge ? Math.sign(bulge) * (radius - Math.sqrt(Math.max(0, radius * radius - ((chord / 2) ** 2 + bulge * bulge) / 4))) : 0;
    return [{ a: mid, b, bulge: half }, ...parts.slice(at + 1), ...parts.slice(0, at), { a, b: mid, bulge: half }].map(edge);
  }

  // The tightest bend of a wire's curved edges: the smallest radius of a circle through three
  // points in a row along one (Infinity for straight sides alone).
  function bendOf(wire) {
    let least = Infinity;
    for (const edge of wire.edges) {
      if (String(edge.geomType) === 'LINE') continue;
      const pts = Array.from({ length: 49 }, (_, k) => tuple(edge.pointAt(k / 48)));
      for (let i = 2; i < pts.length; i++) {
        const [a, b, c] = [dist(pts[i - 2], pts[i - 1]), dist(pts[i - 1], pts[i]), dist(pts[i - 2], pts[i])];
        const twice = len(cross(sub(pts[i - 1], pts[i - 2]), sub(pts[i], pts[i - 2])));
        if (twice > 1e-12) least = Math.min(least, (a * b * c) / (2 * twice));
      }
    }
    return least;
  }

  // A closed wire carried along a spine, as a solid, or null where the kernel makes none. mode:
  // how corners of the spine are made, mitered (RightCorner) or rounded. The section keeps its
  // own y along up, the normal of a flat spine's plane.
  function piped(spine, wire, mode, way = HOME.n) {
    const oc = r.getOC();
    const builder = new oc.BRepOffsetAPI_MakePipeShell(spine.wrapped);
    const up = new oc.gp_Dir(...way);
    try {
      builder.SetTransitionMode(oc.BRepBuilderAPI_TransitionMode[mode]);
      // The side is fitted in pieces along the spine, 100 at most unless told otherwise. A freehand
      // line needs more, and past the limit the far end of the sweep is fitted badly, with no word of it.
      builder.SetMaxSegments(1000);
      builder.SetMode(up); // the section keeps its own y along up all the way: no twisting
      builder.Add(wire.wrapped, false, false);
      builder.Build();
      builder.MakeSolid();
      const solid = fresh(builder.Shape());
      // One that comes back broken, inside out or flat counts as not made.
      return solid instanceof r.Solid && isValid(solid) && r.measureVolume(solid) > TIGHT ? solid : null;
    } catch {
      return null;
    } finally {
      builder.delete();
      up.delete();
    }
  }

  // A flat drawing pulled into a solid. A freehand outline becomes one smooth curve, so the solid
  // gets one side face and not a facet for every point. An outline that crosses itself, as one from
  // a file can, makes no solid.
  function pulled(profile, plane, dist, wall, taper, twist) {
    const areas = areasOf(profile, plane, wall);
    let turn = null;
    if (twist) {
      const pts = areas.flatMap((area) => loopOf(area.outer, plane));
      const span = (i) => [Math.min(...pts.map((pt) => pt[i])), Math.max(...pts.map((pt) => pt[i]))];
      const [[x0, x1], [y0, y1]] = [span(0), span(1)];
      const at = add(plane.o, add(mul(plane.x, (x0 + x1) / 2), mul(cross(plane.n, plane.x), (y0 + y1) / 2)));
      turn = { angle: twist, at, reach: Math.max(TIGHT, Math.min(x1 - x0, y1 - y0) / 2) };
    }
    return firm(together(areas.map((area) => raised(area, plane.n, dist, taper, turn))));
  }

  // A drawing on a face takes its plane from a point tapped on the display mesh, which can lie a
  // few microns inside the solid: a cut from there leaves a skin over the hole. The plane is moved
  // onto the flat face of the solid it lies on, if there is one within ON_FACE.
  const ON_FACE = 1e-3; // millimeters
  const FACE_LAP = 0.01; // millimeters off a face a drawing pulled on it starts (see extrude)
  function onFace(shape, plane) {
    const n = unit(plane.n);
    let best = null;
    for (const face of shape.faces) {
      if (String(face.geomType) !== 'PLANE') continue;
      if (Math.abs(dot(unit(tuple(face.normalAt())), n)) < 1 - 1e-9) continue;
      const gap = dot(sub(tuple(face.center), plane.o), n);
      if (Math.abs(gap) < ON_FACE && (best === null || Math.abs(gap) < Math.abs(best))) best = gap;
    }
    return best ? { ...plane, o: add(plane.o, mul(n, best)) } : plane;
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
  // freehand ones, where the volume enclosed by the display mesh is closer. Below zero for a
  // solid that is inside out.
  function volumeOf(shape, faces, v, triangles) {
    if (faces.every((face) => EXACT_FACES.includes(String(face.geomType)))) return r.measureVolume(shape);
    return meshVolume(v, triangles);
  }
  function meshVolume(v, triangles) {
    let six = 0;
    for (let i = 0; i < triangles.length; i += 3) {
      const a = triangles[i] * 3;
      const b = triangles[i + 1] * 3;
      const c = triangles[i + 2] * 3;
      six += v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]);
    }
    return six / 6;
  }

  // The same of a shape that is not drawn: the kernel's volume of a smooth loft is a sixth out.
  function weighed(shape) {
    if (!shape.faces.some((face) => FREE_FACES.includes(String(face.geomType)))) return r.measureVolume(shape);
    const { positions, indices } = meshAt(shape.wrapped, DISPLAY);
    return meshVolume(positions, indices);
  }

  const isValid = (shape) => isWhole(r, shape);

  // Rounding a freehand edge can come back broken instead of failing: that counts as a failure.
  // Whether the edges picked of a solid (edges: their numbers, as the operation was asked) take a
  // size much smaller than one refused: asked once for each solid, edges and kind, since a drag
  // asks for one size after another. A size of nothing tells nothing, and is not remembered.
  const roundables = new Map();
  // Whether rounding (or chamfering) the picked edges would leave nothing of a flat face with straight
  // sides that is no wider at any corner than along its sides (convex): each picked side eats in by
  // how far the round reaches along the face, radius / tan(half the angle within the solid there), or
  // the radius for a chamfer. With a tenth to spare, as the angle is read at the side's middle.
  function eatenAway(base, picked, radius, chamfer) {
    const faces = base.faces;
    for (const face of faces) {
      if (String(face.geomType) !== 'PLANE') continue;
      const n = tuple(face.normalAt());
      const sides = face.edges.filter((edge) => !r.getOC().BRep_Tool.Degenerated(edge.wrapped));
      if (!sides.some((edge) => picked.some((one) => one.isSame(edge))) || !sides.every(straightEdge)) continue;
      const ends = sides.map((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
      const middle = mul(ends.reduce((sum, [a, b]) => add(sum, add(a, b)), [0, 0, 0]), 1 / (2 * ends.length));
      const lines = [];
      let convex = true;
      sides.forEach((edge, i) => {
        const [a, b] = ends[i];
        let inward = unit(cross(n, sub(b, a)));
        if (dot(inward, sub(middle, a)) < 0) inward = mul(inward, -1);
        if (ends.some(([p, q]) => dot(inward, sub(p, a)) < -1e-6 || dot(inward, sub(q, a)) < -1e-6)) convex = false;
        let eats = 0;
        if (picked.some((one) => one.isSame(edge))) {
          const at = mul(add(a, b), 0.5);
          const other = faces.find((one) => !one.isSame(face) && one.edges.some((own) => own.isSame(edge)));
          if (!other) return;
          const m = tuple(other.normalAt(at));
          // Within the solid, the faces meet at pi less the angle between their ways out; the edge
          // goes in where the other face rises toward this one's way out (a hollow edge): then skip.
          if (dot(m, inward) > 1e-6) convex = false;
          const within = Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(n, m))));
          eats = 0.9 * (chamfer ? radius : radius / Math.tan(within / 2));
        }
        lines.push({ a, inward, eats });
      });
      if (!convex || lines.length < 3) continue;
      // What is left: the face's plane clipped by each side moved in by what it eats.
      const u = unit(sub(ends[0][1], ends[0][0]));
      const v = cross(n, u);
      const flat = (p) => [dot(sub(p, middle), u), dot(sub(p, middle), v)];
      const reach = 4 * Math.max(...ends.flat().map((p) => len(sub(p, middle)))) + 1;
      let left = [[-reach, -reach], [reach, -reach], [reach, reach], [-reach, reach]];
      for (const { a, inward, eats } of lines) {
        const w = [dot(inward, u), dot(inward, v)];
        const [x, y] = flat(a);
        const h = w[0] * x + w[1] * y + eats;
        const side = (p) => w[0] * p[0] + w[1] * p[1] - h;
        const out = [];
        left.forEach((p, k) => {
          const q = left[(k + 1) % left.length];
          const [sp, sq] = [side(p), side(q)];
          if (sp >= 0) out.push(p);
          if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) out.push([p[0] + (sp / (sp - sq)) * (q[0] - p[0]), p[1] + (sp / (sp - sq)) * (q[1] - p[1])]);
        });
        left = out;
        if (left.length < 3) return true;
      }
    }
    return false;
  }

  function roundable(key, edges, picked, radius, chamfer, made) {
    if (!(radius > 0)) return false;
    const id = `${key}|${chamfer ? 'c' : 'r'}|${edges.join(',')}`;
    if (!roundables.has(id)) {
      if (roundables.size > 64) roundables.clear();
      let ok = false;
      try {
        made(picked, Math.min(radius / 10, 0.05)).delete();
        ok = true;
      } catch { /* not even that */ }
      roundables.set(id, ok);
    }
    return roundables.get(id);
  }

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
  // so it then tries joining every inner face to every other. Any of these ways can give back walls
  // that are no closed solid, which are passed over like a failure. facets: the solid was made low
  // poly. The kernel's ways mostly fail there, after seconds at it, so one of flat faces alone has
  // only facetShell's walls; 'cut': it has been reshaped since, where they are worth trying after.
  // part: as partShell takes it, for a solid with some of its faces made low poly.
  function shelled(base, face, wall, facets = false, part = null) {
    const joined = [() => shellJoined(base, face, wall, false), () => shellJoined(base, face, wall, true)];
    const flat = facets && base.faces.every((one) => String(one.geomType) === 'PLANE');
    const ways = flat ? [() => facetShell(base, face, wall), ...(facets === 'cut' ? joined : [])] : [...joined,
      () => flatShell(base, face, wall), () => sideShell(base, face, wall),
      () => cappedShell(base, face, wall, false), () => cappedShell(base, face, wall, true),
      () => cappedShell(base, face, wall, false, { join: 'GeomAbs_Intersection' })];
    if (roundedBy(base, wall)) {
      ways.push(() => cappedShell(base, face, wall, true, { past: OVERSHOOT }),
        () => cappedShell(base, face, wall, true, { join: 'GeomAbs_Intersection', past: OVERSHOOT }));
    }
    ways.push(() => unroundedShell(base, face, wall));
    if (part) ways.splice(flat ? 1 : 0, ways.length, () => partShell(base, face, wall, part));
    if (facets && (part || !flat)) ways.push(() => meshedShell(base, face, wall));
    for (const way of ways) {
      const out = way();
      if (!out) continue;
      if (closedWalls(base, out) && !(facets && runsThrough(out))) return out;
      out.delete();
    }
    return null;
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
      return faceted ? openedAt(out, base, face, wall) : out;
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
  // the hollow, leaving a lip along its sides.
  function openedAt(walls, base, face, wall) {
    const facet = base.faces[face];
    const corners = facet.edges.map((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
    const loop = loopOrder(corners, CORNER_NEAR);
    if (!loop || String(facet.geomType) !== 'PLANE') throw new Error('FAILED');
    const n = unit(trianglesBy(base).filter((one) => one.face === face).reduce((sum, { corners: [a, b, c] }) => add(sum, cross(sub(b, a), sub(c, a))), [0, 0, 0]));
    const middle = mul(loop.reduce(add, [0, 0, 0]), 1 / loop.length);
    // Each side moved in by a lip.
    const way = dot(flatness(loop).n, n) > 0 ? loop : [...loop].reverse();
    const inset = way.map((p, i) => {
      const [a, b] = [way[(i + way.length - 1) % way.length], way[(i + 1) % way.length]];
      const [u, v] = [unit(cross(n, sub(p, a))), unit(cross(n, sub(b, p)))];
      return add(p, mul(add(u, v), (0.2 * wall) / (1 + dot(u, v))));
    });
    if (faceTurns(way, inset) || inset.some((p, i) => dot(cross(sub(way[(i + 1) % way.length], way[i]), sub(middle, way[i])), n) <= 0)) throw new Error('FAILED');
    const front = r.makeFace(loopWire(inset.map((p) => add(p, mul(n, 0.5 * wall)))));
    const before = r.measureVolume(walls);
    for (const depth of [1.15, 1.4, 1.8, 2.5, 3.5]) {
      const out = atOnce('BRepAlgoAPI_Cut', walls, [prismOn(front, mul(n, -(0.5 + depth) * wall), true)]);
      // Through to the hollow: what was two surfaces, outside and in, is one.
      if (out.solids.length === 1 && shellsOf(out.solids[0]).length < shellsOf(walls.solids[0]).length && r.measureVolume(out) < before) return out;
    }
    throw new Error('FAILED');
  }

  // The walls of a low-poly solid, whose corners are moved in rather than its faces (facetWalls).
  function facetShell(base, face, wall) {
    try {
      const walls = facetWalls(uncollapsed(meshAt(base.wrapped, EXPORT[0], true)), face, wall);
      return walls && solidOf(walls, true);
    } catch {
      return null;
    }
  }

  // Walls of a solid with facets and curved faces both, whatever was made of it since: its hollow is
  // worked out from its triangles, a wall or more behind each, and cut out of it. The hollow's own
  // sides are then small facets behind the curved faces too.
  function meshedShell(base, face, wall) {
    const outer = trianglesBy(base).filter((one) => one.face !== face);
    const size = Math.max(...sub(...boundsOf(base).reverse())) / 100;
    const whole = ledgesFolded(base, uncollapsed(meshAt(base.wrapped, { ...FACETED[0], tolerance: FACETED[0].tolerance * size }, true)));
    const curved = base.faces.some((one) => String(one.geomType) !== 'PLANE');
    for (const finer of curved ? [1.5, 0.8, 2.5] : [1]) {
      try {
        const mesh = evenMesh(whole, finer);
        for (let i = 0, by = wall; i < 5; i++) {
          const inside = facetHollow(mesh, face, by);
          if (!inside) break;
          const hollow = solidOf(inside, true);
          const inner = trianglesBy(hollow);
          const cap = capOf(inner, trianglesBy(base).filter((one) => one.face === face));
          const least = thinnest(outer, inner, cap, 1.5 * by);
          if (least < 0.975 * wall) { by += 1.05 * (wall - least); continue; }
          const out = atOnce('BRepAlgoAPI_Cut', base, [hollow]);
          const want = r.measureVolume(base) - r.measureVolume(hollow);
          if (out.solids.length === 1 && Math.abs(r.measureVolume(out) - want) < 1e-3 * r.measureVolume(base)) return out;
          break;
        }
      } catch { /* the next setting */ }
    }
    return null;
  }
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
      const left = r.measureVolume(walls);
      if (!(left > 0 && left < r.measureVolume(base) - 1e-6)) return false;
      return !openSides(uncollapsed(meshAt(walls.wrapped, DISPLAY))) || !closedMesh(walls.wrapped).open;
    } catch {
      return false;
    }
  }

  // fuse: all together. cut: the first minus the rest. intersect: what they all share.
  // Objects that meet nowhere are not joined by a fuse, and a cut that takes nothing away changes
  // nothing: both are refused (APART), since the others would be used up for nothing. So is a
  // result that cannot be right (FAILED): the kernel can give a ring back inside out.
  const BOOL_FUZZ = 2e-6; // millimeters: boxes are given to the nearest millionth, so objects lined up by them can miss by that
  function solidsBool(op, keys) {
    const parts = keys.map(get);
    const volumes = parts.map((part, k) => shown.get(keys[k])?.volume || weighed(part)); // a shape drawn has been measured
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
    const others = parts.slice(1);
    // The same shapes a millionth of a millimeter aside, each another way. Where a round face touches
    // another along a whole line, as a ring and a block that rest on the bed do, the kernel can take one
    // for outside the other, and that much parts them; it is within BOOL_FUZZ, so flush faces stay so.
    const aside = (shape, k = 0) => shape.clone().translate([1e-6, 0.7e-6, 0.4e-6].map((v, i, all) => (k % 2 ? -1 : 1) * all[(i + k) % 3]));
    const made = (first, fuzz = BOOL_FUZZ, rest = others) => {
      if (op !== 'intersect') return atOnce(op === 'fuse' ? 'BRepAlgoAPI_Fuse' : 'BRepAlgoAPI_Cut', first, rest, fuzz);
      return rest.reduce((out, other) => (rest === others ? out.intersect(other) : atOnce('BRepAlgoAPI_Common', out, [other], fuzz)), first);
    };
    const bulk = (shape) => (shape.solids.length ? weighed(shape) : 0);
    // What two share is also the first less what a cut leaves of it, where the cut can be trusted.
    const byCuts = () => parts.reduce((out, other) => {
      const left = out.cut(other);
      const [whole, rest] = [bulk(out), bulk(left)];
      if (rest < whole - weighed(other) - whole * 0.01) throw new Error('FAILED');
      const common = rest ? out.cut(left) : out;
      if (Math.abs(bulk(common) + rest - whole) > whole * 0.01 || !isValid(common)) throw new Error('FAILED');
      return common;
    });
    // Whether two shapes share more than least, by the ways of asking that are not op's own, whose answer
    // is in doubt: the kernel can be wrong and say nothing.
    const share = (a, b, least) => [...(op === 'intersect' ? [] : [() => bulk(a.intersect(b))]), () => bulk(a.intersect(aside(b))), ...(op === 'cut' ? [] : [() => bulk(a) - bulk(a.cut(b))])]
      .some((ask) => { try { return ask() > least; } catch { return false; } });
    const hair = Math.min(...volumes) * 1e-6;
    // Volumes of solids with free faces are measured on a mesh, no finer than its triangles.
    const exact = !parts.some((part) => part.faces.some((face) => FREE_FACES.includes(String(face.geomType))));
    const lost = (out) => volumes[0] - sizeOf(out);
    const took = (out) => lost(out) > volumes[0] * (exact ? 1e-9 : 1e-4) || (!exact && others.some((other) => share(parts[0], other, hair)));
    // Where it is wrong shows in what it claims: that a cut took next to nothing, that nothing is
    // shared, or that all but the largest lies inside it. Each is asked the other way.
    let broken = null; // the first of the right volume that fails the kernel's check: kept where no way passes it
    const believed = (out) => {
      if (!out.solids.length) return op === 'intersect' ? parts.length > 2 || !share(...parts, hair) : op === 'cut' && around();
      if (!right(out)) return false;
      if (!passed.has(out) && !isValid(out)) {
        broken ||= out;
        return false;
      }
      if (op === 'cut') return lost(out) > volumes[0] * 1e-3 || !others.some((other) => share(parts[0], other, Math.max(hair, 2 * lost(out))));
      if (op !== 'fuse' || sizeOf(out) > least * (1 + 1e-6)) return true;
      const largest = volumes.indexOf(least);
      return parts.every((part, k) => k === largest || bulk(part.cut(parts[largest])) < volumes[k] * 1e-3);
    };
    let out = null;
    try {
      out = made(parts[0]);
    } catch { /* it may yet work in halves */ }
    if (op === 'fuse' && out && out.solids.length >= parts.reduce((sum, part) => sum + part.solids.length, 0)) throw new Error('APART');
    // Nothing left of a cut is believed only where the others reach round all of the first.
    const around = () => {
      const [low, high] = boundsOf(parts[0]);
      const boxes = others.map(boundsOf);
      return [0, 1, 2].every((k) => Math.min(...boxes.map((box) => box[0][k])) <= low[k] + 1e-3 && Math.max(...boxes.map((box) => box[1][k])) >= high[k] - 1e-3);
    };
    if (!out || !believed(out)) {
      // Now and then the kernel loses a whole ball, or leaves a ring open, where it works a hair aside
      // or without the tolerance, or each half of it does.
      const halved = [[0, 0, 1], [1, 0, 0], [0, 1, 0]].map((way) => () => inHalves(parts[0], way, (half) => made(half)));
      let found = null;
      for (const way of [() => made(parts[0], BOOL_FUZZ, others.map(aside)), () => made(parts[0], 0), ...(op === 'intersect' ? [byCuts] : []), ...halved]) {
        let again = null;
        try {
          again = way();
        } catch { /* the next way */ }
        if (!again || !again.solids.length || !believed(again)) continue;
        found = again;
        break;
      }
      out = found || broken;
      if (!out) throw new Error('FAILED');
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
      const made = [shape.intersect(box), shape.cut(box)].map((half) => work(half)).filter((one) => one.solids.length);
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

  // The first shape merged with, or cut by, all the others in one go. One after another, each step
  // worked on all that had been merged so far: twenty overlapping gears took 8 s rather than 1.8.
  function atOnce(maker, first, others, fuzzy = 0) {
    const oc = r.getOC();
    const args = new oc.NCollection_List_TopoDS_Shape();
    const tools = new oc.NCollection_List_TopoDS_Shape();
    const builder = new oc[maker]();
    try {
      args.Append(first.wrapped);
      for (const other of others) tools.Append(other.wrapped);
      builder.SetArguments(args);
      builder.SetTools(tools);
      if (fuzzy && how.near) builder.SetFuzzyValue(fuzzy);
      builder.Build();
      if (builder.HasErrors() || !builder.IsDone()) throw new Error('FAILED');
      return tidiedResult(r, builder);
    } finally {
      builder.delete();
      args.delete();
      tools.delete();
    }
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

  // A solid of one curved side between two flat ends, as a loft is, hollowed through one end. The
  // kernel's walls fail where that side is creased along its length (a smooth loft's side is
  // straight pieces round) or its seam is a curve (a loft between two circles). Such a side, cut
  // across square to the ends, is sampled in sections, and each section moved in within its own
  // plane (insetSection). Those sections, from a wall short of the end that stays to the open end,
  // make the inner side, and the walls are made of the faces. Null for any other solid, and where
  // the walls would not be a wall thick everywhere.
  function sideShell(base, face, wall) {
    const oc = r.getOC();
    const faces = base.faces;
    const flats = faces.filter((one) => String(one.geomType) === 'PLANE');
    if (faces.length !== 3 || flats.length !== 2 || String(faces[face].geomType) !== 'PLANE') return null;
    const side = faces.find((one) => String(one.geomType) !== 'PLANE');
    const open = faces[face];
    const keep = flats.find((one) => one !== open);
    const e = unit(tuple(open.normalAt())); // out of the open end
    if (dot(e, unit(tuple(keep.normalAt()))) > -1 + 1e-9) return null;
    const level = (p) => dot(e, p);
    let outer;
    const surface = new oc.BRepAdaptor_Surface(side.wrapped, true);
    try {
      // Round the side is u and along it v, or the other way about.
      const closedIn = (d) => surface[`Is${d}Closed`]() || surface[`Is${d}Periodic`]();
      const [round, along] = closedIn('U') ? ['U', 'V'] : closedIn('V') ? ['V', 'U'] : [];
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
      const us = params(round, 96).slice(0, -1);
      outer = params(along, straight(along) ? 12 : 48).map((v) => us.map((u) => {
        const p = surface.Value(...(round === 'U' ? [u, v] : [v, u]));
        const out = [p.X(), p.Y(), p.Z()];
        p.delete();
        return out;
      }));
    } finally {
      surface.delete();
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
          if (middle < wall * 0.99) {
            push(m, i - 1, i + 1, middle);
            push(m + 1, i - 1, i + 1, middle);
          }
        }
      }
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
      const walls = welded([side.clone(), keep.clone(), ring, innerSide, r.makeFace(r.assembleWire([cap]))]);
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
    const tool = prismOn(best.face, new r.Vector(mul(best.n, best.dist)));
    return best.dist > 0 ? base.fuse(tool) : base.cut(tool);
  }

  // A straight edge made longer or shorter on its own, kept centered over the edge across the face
  // it shares with the viewer: that face becomes a symmetric trapezoid, and the flat face at each
  // end of the edge tilts about its far side, so only what lies along the edge changes. toward:
  // a direction from the edge to the viewer, which chooses the face.
  function taperLine(base, target, value, toward) {
    const a = tuple(target.startPoint);
    const b = tuple(target.endPoint);
    const length = len(sub(b, a));
    const d = mul(sub(b, a), 1 / length);
    const planar = (face) => String(face.geomType) === 'PLANE';
    const sides = base.faces.filter((face) => planar(face) && face.edges.some((edge) => edge.isSame(target)));
    if (!sides.length) throw new Error('NO_EDGE_TAPER');
    const facing = sides.map((face) => ({ face, n: tuple(face.normalAt()) })).sort((p, q) => dot(q.n, toward) - dot(p.n, toward))[0];
    const n = facing.n;
    // Across the face, from the edge into it.
    let w = unit(cross(n, d));
    if (dot(sub(tuple(facing.face.center), a), w) < 0) w = mul(w, -1);
    const corners = (face) => face.edges.flatMap((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
    // The flat face square to the edge at each end, found before anything changes.
    const ends = [[b, d], [a, mul(d, -1)]].map(([at, out]) => {
      const face = base.faces.find((one) => planar(one) && dot(tuple(one.normalAt()), out) > 1 - TIGHT && corners(one).some((p) => len(sub(p, at)) < TIGHT));
      if (!face) throw new Error('NO_EDGE_TAPER');
      const reach = Math.max(...corners(face).map((p) => dot(sub(p, at), w)));
      if (reach < TIGHT) throw new Error('NO_EDGE_TAPER');
      return { face, at, out, reach };
    });
    const half = (value - length) / 2;
    const box = base.boundingBox.bounds;
    const size = 4 * len(sub(box[1], box[0])) + 4 * Math.abs(half) + 10;
    let out = base;
    for (const { face, at, out: way, reach } of ends) {
      // The face tilts about the line across it, furthest from the edge, so the edge's end moves
      // by half the change.
      const hinge = add(at, mul(w, reach));
      const moved = add(at, mul(way, half));
      let m = unit(cross(n, sub(moved, hinge)));
      if (dot(m, way) < 0) m = mul(m, -1);
      if (half > 0) out = out.fuse(prismOn(face, new r.Vector(mul(way, half))));
      // What lies beyond the tilted face, within the prism of the face it replaces.
      const prism = prismOn(face, new r.Vector(mul(way, Math.max(half, 0) + 1)))
        .fuse(prismOn(face, new r.Vector(mul(way, -(Math.abs(half) + 1)))));
      const beyond = r.drawRectangle(size, size).sketchOnPlane(new r.Plane(hinge, n, m)).extrude(size);
      out = out.cut(prism.intersect(beyond));
    }
    return tidy(out);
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

  // ---------- Text wrapped round a cylinder ----------
  // Text on a round face keeps the plane that touches the cylinder at the middle of the words (n
  // out of the material, so toward the axis on a hole's wall; x the way the words read; y along the
  // axis), and wrap: { r, inner }, the radius and whether the face is a hole's wall. The profile's
  // cx and cy are measured over the surface: cx round it, from plane.o, and cy along the axis.
  const WRAP_OVERLAP = 0.02; // mm raised letters reach into what they stand on, or engraved ones start above it
  const WRAP_NEAR = 1e-4; // mm, how near a face must be to the cylinder the words were put on
  function wrapAxis(plane, { r: radius, inner }) {
    const n = unit(plane.n);
    return { n, y: unit(cross(n, plane.x)), center: add(plane.o, mul(n, inner ? radius : -radius)) };
  }
  // Whether shape still has a round face on the cylinder the words were put on: one that a typed
  // size, say, has not moved.
  function onCylinder(shape, plane, wrap) {
    const { y, center } = wrapAxis(plane, wrap);
    const oc = r.getOC();
    return shape.faces.some((face) => {
      if (String(face.geomType) !== 'CYLINDRE') return false;
      const surface = new oc.BRepAdaptor_Surface(face.wrapped, true);
      const cylinder = surface.Cylinder();
      const axis = cylinder.Axis();
      const [at, way] = [axis.Location(), axis.Direction()];
      try {
        const d = [way.X(), way.Y(), way.Z()];
        const off = sub([at.X(), at.Y(), at.Z()], center);
        return Math.abs(cylinder.Radius() - wrap.r) < WRAP_NEAR && len(cross(d, y)) < 1e-6 && len(sub(off, mul(y, dot(off, y)))) < WRAP_NEAR;
      } finally {
        for (const made of [at, way, axis, cylinder, surface]) made.delete();
      }
    });
  }
  // The letters of text wrapped round a cylinder, each a solid that stands dist out of the material
  // (raised) or reaches -dist into it (engraved), straight out from the surface.
  function wrappedLetters(profile, plane, wrap, dist) {
    const oc = r.getOC();
    const { r: radius, inner } = wrap;
    const { n, y, center } = wrapAxis(plane, wrap);
    const raise = dist > 0;
    // The surface the letters are drawn on: a hair inside the material for raised ones, outside it
    // for engraved ones, so they never meet the face exactly.
    const sink = raise ? -WRAP_OVERLAP : WRAP_OVERLAP; // along n
    const rad = inner ? radius - sink : radius + sink;
    if (!(rad > 0.5)) throw new Error('NO_WRAP');
    // The angle 0 of the surface is straight behind the words (u = π at plane.o), so they never
    // cross its seam. Round a hole's wall the surface runs the other way to the words.
    const made = [];
    const keep = (value) => (made.push(value), value);
    try {
      const ax3 = keep(new oc.gp_Ax3(keep(new oc.gp_Pnt(...center)), keep(new oc.gp_Dir(...y)), keep(new oc.gp_Dir(...(inner ? n : mul(n, -1))))));
      const face = fresh(keep(new oc.BRepBuilderAPI_MakeFace(keep(new oc.Geom_CylindricalSurface(ax3, rad)), 0, TAU, -1e5, 1e5, 1e-7)).Face());
      let flat = textDrawing(profile);
      // Mirrored across the line x = 0 (replicad mirrors across a line through origin along the direction given).
      if (inner) flat = flat.mirror([0, 1], [0, 0], 'plane');
      // A letter keeps its angle round the axis whatever radius it is drawn at.
      flat = flat.stretch(rad / radius, [1, 0], [0, 0]).translate(Math.PI * rad, 0);
      const out = [];
      for (const sketch of flat.sketchOnFace(face, 'original').sketches) {
        let letter = sketch.face();
        // Thickened along its normal: away from the material for raised letters, into it for engraved ones.
        const c = tuple(letter.center);
        const along = sub(c, center);
        const radial = unit(sub(along, mul(y, dot(along, y))));
        const want = mul(radial, (inner ? -1 : 1) * (raise ? 1 : -1));
        if (dot(tuple(letter.normalAt(letter.center)), want) < 0) letter = fresh(letter.wrapped.Reversed());
        const maker = new oc.BRepOffsetAPI_MakeThickSolid();
        try {
          maker.MakeThickSolidBySimple(letter.wrapped, Math.abs(dist) + WRAP_OVERLAP);
          let solid = fresh(maker.Shape());
          if (r.measureVolume(solid) < 0) solid = fresh(solid.wrapped.Reversed());
          out.push(solid);
        } finally {
          maker.delete();
        }
      }
      if (!out.length) throw new Error('EMPTY');
      return out;
    } finally {
      for (const value of made) value.delete();
    }
  }
  // The host with the wrapped text pulled out of it (dist > 0) or pushed into it. The letters go on
  // one at a time: all at once, a fuse of letters that reach into the host changed nothing.
  function wrappedInto(host, profile, plane, wrap, dist) {
    if (host == null || profile.kind !== 'text') throw new Error('NO_WRAP');
    const base = get(host);
    if (!onCylinder(base, plane, wrap)) throw new Error('WRAP_MOVED');
    let out = base;
    for (const letter of wrappedLetters(profile, plane, wrap, dist)) out = dist > 0 ? out.fuse(letter) : out.cut(letter);
    out = tidy(out);
    // Raised letters that reach off the face stand apart from it: not one solid.
    if (!(out instanceof r.Solid)) throw new Error('WRAP_OFF');
    const was = r.measureVolume(base);
    const now = r.measureVolume(out);
    if (dist > 0 ? !(now > was + TIGHT) : !(now < was - TIGHT)) throw new Error('FAILED');
    return pulledInto(host, dist, out);
  }

  // ---------- Moving corners ----------
  // Each face that meets a moved corner is made again, and the faces are then sewn back into a solid.
  // A face with straight edges and no hole is made from its corners where they now are, flat where
  // they still lie in one plane, a twisted (bilinear) patch where four do not, and flat triangles
  // where more do not. One with curved edges or holes follows as corners.js plans it.
  const CORNER_NEAR = 1e-5; // mm, how near a point must be to a corner to name it
  const CORNER_FLAT = 1e-5; // mm, how far from a plane a corner may be for its face to stay flat
  const CORNER_FACES = 2000; // faces, beyond which a solid (an imported mesh) offers no corners
  // An edge that runs straight: a line, or a curve every point of which is on its chord (as the
  // sides of a twisted patch are). It is read at uneven places: a wave that crosses its chord at
  // each quarter of its length (two whole waves, or twelve) is no line.
  const STRAIGHT_AT = [0.11, 0.3, 0.5, 0.73, 0.89];
  function straightEdge(edge) {
    if (String(edge.geomType) === 'LINE') return true;
    const [a, b] = [tuple(edge.startPoint), tuple(edge.endPoint)];
    const span = len(sub(b, a));
    if (span < TIGHT) return false;
    const d = mul(sub(b, a), 1 / span);
    return STRAIGHT_AT.every((t) => {
      const p = sub(tuple(edge.pointAt(t)), a);
      return len(sub(p, mul(d, dot(p, d)))) < CORNER_FLAT;
    });
  }
  // A face's outlines: loops, its outer one first and then its holes with straight edges, each as
  // its corners in order; and kept, its holes with curved edges (the outlines of letters cut into
  // it or standing on it), as they are, to be kept whole. Null where its outer outline is not straight.
  function faceOutlines(face) {
    const loopOf = (wire) => {
      const edges = wire.edges;
      return edges.every(straightEdge) ? loopOrder(edges.map((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]), CORNER_NEAR) : null;
    };
    const outer = loopOf(face.clone().outerWire());
    if (!outer) return null;
    const loops = [outer];
    const kept = [];
    for (const wire of face.clone().innerWires()) {
      const loop = loopOf(wire);
      if (loop) loops.push(loop);
      else kept.push(wire);
    }
    return { loops, kept };
  }
  const facePoints = (face) => face.edges.flatMap((edge) => [tuple(edge.startPoint), tuple(edge.endPoint)]);
  // A cone's side that comes to a point at one of its corners: { tip, base }, the point and the
  // edges of its outline that do not reach it (its round foot); or null.
  function coneTip(face) {
    // A cone, or one whose point has been moved already, which is a ruled spline surface.
    if (!['CONE', 'BSPLINE_SURFACE'].includes(String(face.geomType))) return null;
    // The point is where all its straight edges (its seam) meet, and no curved one reaches: the
    // kernel's own apex of a cone cannot be read in this build.
    const edges = face.clone().outerWire().edges;
    const ends = (edge) => [tuple(edge.startPoint), tuple(edge.endPoint)];
    const near = (p, q) => len(sub(p, q)) < CORNER_NEAR;
    const lines = edges.filter((edge) => edge.length > TIGHT && straightEdge(edge));
    const curves = edges.filter((edge) => edge.length > TIGHT && !straightEdge(edge));
    if (!lines.length || !curves.length) return null;
    const tip = ends(lines[0]).find((p) => lines.every((line) => ends(line).some((q) => near(p, q))) && curves.every((curve) => !ends(curve).some((q) => near(p, q))));
    return tip ? { tip, base: curves } : null;
  }

  // The corners of a solid that can move: those where every face that meets has straight edges, a
  // cone's point, and any other point where sharp edges meet (sharpCorners).
  const listed = new WeakMap(); // a shape -> its corners, once listed
  function movableCorners(shape) {
    if (!listed.has(shape)) listed.set(shape, listCorners(shape));
    return listed.get(shape);
  }
  function listCorners(shape) {
    const faces = shape.faces;
    if (faces.length > CORNER_FACES) return [];
    const key = (p) => p.map((x) => Math.round(x / CORNER_NEAR)).join(',');
    const good = new Map();
    const bad = new Set();
    for (const face of faces) {
      const outlines = faceOutlines(face);
      const cone = !outlines && coneTip(face);
      if (cone) {
        // A cone's point can move; nothing else of its side can.
        good.set(key(cone.tip), cone.tip);
        for (const p of facePoints(face)) if (len(sub(p, cone.tip)) >= CORNER_NEAR) bad.add(key(p));
        continue;
      }
      if (!outlines) {
        for (const p of facePoints(face)) bad.add(key(p));
        continue;
      }
      for (const p of outlines.loops.flat()) good.set(key(p), p);
      for (const wire of outlines.kept) for (const p of facePoints(wire)) bad.add(key(p));
    }
    const plain = [...good].filter(([k]) => !bad.has(k)).map(([, p]) => p);
    return bad.size ? [...plain, ...sharpCorners(faces, plain)] : plain;
  }
  // The points besides those known where sharp edges meet, or one turns a corner: not where an edge
  // only starts and ends (the seam of a round face), runs smoothly on into the next, or lies
  // between two faces that run smoothly on into each other (the border of a rounding). Those on
  // an edge too winding to follow a move (a thread) are left out.
  const SMOOTH = 0.01; // radians two faces, or two edges, may turn and still run smoothly on
  function sharpCorners(faces, known) {
    const oc = r.getOC();
    const edges = new Map(); // hash -> [{ edge, uses: [face number, the edge as that face has it] }]
    const { TopAbs_EDGE, TopAbs_SHAPE } = oc.TopAbs_ShapeEnum;
    faces.forEach((face, f) => {
      const explorer = new oc.TopExp_Explorer(face.wrapped, TopAbs_EDGE, TopAbs_SHAPE);
      for (; explorer.More(); explorer.Next()) {
        const edge = lent(oc.TopoDS.Edge(explorer.Current()));
        if (oc.BRep_Tool.Degenerated(edge)) continue;
        const hash = oc.ReplicadShapeHasher.HashCode(edge, 2147483647);
        if (!edges.has(hash)) edges.set(hash, []);
        const had = edges.get(hash).find((one) => one.edge.IsSame(edge));
        if (had) had.uses.push([f, edge]);
        else edges.get(hash).push({ edge, uses: [[f, edge]] });
      }
      explorer.delete();
    });
    const key = (p) => p.map((x) => Math.round(x / 1e-4)).join(',');
    const done = new Set(known.map(key));
    const ends = new Map(); // point -> { p, ways: the ways sharp edges leave it, edges }
    const normalAt = ([f, edge], s) => {
      const surface = new oc.BRepAdaptor_Surface(faces[f].wrapped, true);
      const curve = new oc.BRepAdaptor_Curve2d(edge, faces[f].wrapped);
      const [p, du, dv] = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
      try {
        const q = curve.Value(curve.FirstParameter() + (curve.LastParameter() - curve.FirstParameter()) * s);
        surface.D1(q.X(), q.Y(), p, du, dv);
        q.delete();
        return mul(unit(cross([du.X(), du.Y(), du.Z()], [dv.X(), dv.Y(), dv.Z()])), reversedIn(faces[f].wrapped) ? -1 : 1);
      } finally {
        for (const temp of [surface, curve, p, du, dv]) temp.delete();
      }
    };
    for (const { edge, uses } of [...edges.values()].flat()) {
      if (uses.length !== 2 || uses[0][0] === uses[1][0]) continue;
      const curve = new oc.BRepAdaptor_Curve(edge);
      const [a, b] = [curve.FirstParameter(), curve.LastParameter()];
      const at = (s) => { const q = curve.Value(a + (b - a) * s); const p = [q.X(), q.Y(), q.Z()]; q.delete(); return p; };
      for (const [end, next] of [[0, 1e-3], [1, 1 - 1e-3]]) {
        const p = at(end);
        const k = key(p);
        if (done.has(k)) continue;
        const [m, n] = uses.map((use) => normalAt(use, end ? 0.99 : 0.01));
        if (dot(m, n) > Math.cos(SMOOTH)) continue;
        if (!ends.has(k)) ends.set(k, { p, ways: [], edges: new Set() });
        ends.get(k).ways.push(unit(sub(at(next), p)));
        ends.get(k).edges.add(edge);
      }
      curve.delete();
    }
    const follows = new Map(); // edge -> whether a curve can be put through it
    const followed = (edge) => {
      if (!follows.has(edge)) {
        const side = edgeLine(edge);
        follows.set(edge, side.straight || spansFor(side) > 0);
        side.done();
      }
      return follows.get(edge);
    };
    return [...ends.values()]
      .filter(({ ways, edges: own }) => (ways.length > 2 || (ways.length === 2 && len(cross(...ways)) > SMOOTH)) && [...own].every(followed))
      .map(({ p }) => p);
  }

  // ---------- Faces that follow a corner (corners.js) ----------
  const FOLLOW_NEAR = 2e-5; // mm a face made again may be from the one it was
  const END_NEAR = 2e-4; // mm the ends of two edges that meet at a corner may be apart
  // An edge of the kernel's as one of replicad's, which deletes what it is given in its own time.
  const ownEdge = (edge) => new r.Edge(r.getOC().TopoDS.Edge(lent(edge.Oriented(edge.Orientation()))));
  // The corner an edge starts at (end 0) or ends at (end 1), the way it runs round its face: the
  // kernel's own (a TopoDS_Vertex), or null. An edge made anew beside it has to end on that very
  // corner, not on another at the same place: a hole that touches the outline there shares it,
  // and a face whose hole and outline meet without a corner in common is no face to the kernel
  // (a corner of such a face moved on one side of the touch and not on the other, as the order
  // of its edges had it).
  function cornerOn(edge, end) {
    const oc = r.getOC();
    const want = end ? oc.TopAbs_Orientation.TopAbs_REVERSED : oc.TopAbs_Orientation.TopAbs_FORWARD;
    const explorer = new oc.TopExp_Explorer(edge, oc.TopAbs_ShapeEnum.TopAbs_VERTEX, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    try {
      for (; explorer.More(); explorer.Next()) {
        const found = explorer.Current();
        if (found.Orientation() === want) return lent(oc.TopoDS.Vertex(found));
      }
      return null;
    } finally {
      explorer.delete();
    }
  }
  const cornerPoint = (corner) => {
    const at = r.getOC().BRep_Tool.Pnt(corner);
    try {
      return [at.X(), at.Y(), at.Z()];
    } finally {
      at.delete();
    }
  };
  // That corner where it is at p, to within what a corner may be off (else null).
  const cornerAt = (edge, end, p) => {
    const corner = cornerOn(edge, end);
    return corner && len(sub(cornerPoint(corner), p)) < CORNER_NEAR ? corner : null;
  };
  // An edge as a side of an outline: { to(s), straight, done() }, s from 0 to 1 the way it runs.
  function edgeLine(edge) {
    const oc = r.getOC();
    const curve = new oc.BRepAdaptor_Curve(edge);
    const [a, b] = [curve.FirstParameter(), curve.LastParameter()];
    const back = reversedIn(edge);
    const held = new Map();
    const to = (s) => {
      const f = back ? 1 - s : s;
      if (!held.has(f)) {
        const q = curve.Value(a + (b - a) * f);
        held.set(f, [q.X(), q.Y(), q.Z()]);
        q.delete();
      }
      return held.get(f);
    };
    return { to, straight: straightEdge(ownEdge(edge)), done: () => curve.delete() };
  }
  // The fewest spans a smooth curve follows a side in, or 0 where none does.
  const spansFor = (side) => SPANS.find((n) => splineMiss(Array.from({ length: n + 1 }, (_, i) => side.to(i / n)), side.to) < FOLLOW_NEAR) || 0;

  // A face read for planFace: { flat, loops, point }, with the kernel's own in each side (edge, and
  // order, its place among the face's edges) and done() to let go of it all. moveOf(p): how far the
  // corner at p moves, or null.
  function readFace(face, moveOf) {
    const oc = r.getOC();
    const { TopAbs_EDGE, TopAbs_WIRE, TopAbs_SHAPE } = oc.TopAbs_ShapeEnum;
    // Seen from its surface's own front, so that its outline runs with the face on its left.
    const front = lent(oc.TopoDS.Face(lent(face.wrapped.Oriented(oc.TopAbs_Orientation.TopAbs_FORWARD))));
    const surface = new oc.BRepAdaptor_Surface(front, true);
    const held = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
    const ends = [surface, ...held];
    const read = (u, v) => { surface.D1(u, v, ...held); return held.map((one) => [one.X(), one.Y(), one.Z()]); };
    const flat = String(face.geomType) === 'PLANE';
    const [o, x, y] = flat ? read(0, 0) : [];
    const middle = flat ? null : read((surface.FirstUParameter() + surface.LastUParameter()) / 2, (surface.FirstVParameter() + surface.LastVParameter()) / 2);
    const [su, sv] = flat ? [1, 1] : [len(middle[1]) || 1, len(middle[2]) || 1];
    const point = flat ? ([u, v]) => add(o, add(mul(x, u), mul(y, v))) : ([u, v]) => read(u / su, v / sv)[0];
    const loops = [];
    let order = 0;
    const wires = new oc.TopExp_Explorer(front, TopAbs_WIRE, TopAbs_SHAPE);
    for (; wires.More(); wires.Next()) {
      const sides = [];
      const explorer = new oc.TopExp_Explorer(wires.Current(), TopAbs_EDGE, TopAbs_SHAPE);
      for (; explorer.More(); explorer.Next()) {
        const edge = lent(oc.TopoDS.Edge(explorer.Current()));
        const tip = oc.BRep_Tool.Degenerated(edge);
        let line = null;
        if (!tip) {
          line = edgeLine(edge);
          ends.push({ delete: line.done });
        }
        let at;
        if (flat) at = (s) => { const q = sub(line.to(s), o); return [dot(q, x), dot(q, y)]; };
        else {
          const curve = new oc.BRepAdaptor_Curve2d(edge, front);
          ends.push(curve);
          const [a, b] = [curve.FirstParameter(), curve.LastParameter()];
          const back = reversedIn(edge);
          at = (s) => { const q = curve.Value(back ? b - (b - a) * s : a + (b - a) * s); const uv = [q.X() * su, q.Y() * sv]; q.delete(); return uv; };
        }
        const one = tip ? point(at(0)) : null;
        const to = tip ? () => one : line.to;
        const [da, db] = [0, 1].map((s) => moveOf(to(s)) || [0, 0, 0]);
        sides.push({ at, to, da, db, straight: !tip && line.straight, point: tip, edge, order: order++ });
      }
      explorer.delete();
      // In order round the outline: each side from where the last ended.
      const loop = sides.splice(0, 1);
      while (sides.length) {
        const end = loop[loop.length - 1].at(1);
        const far = sides.map((side) => { const q = side.at(0); return Math.hypot(q[0] - end[0], q[1] - end[1]); });
        loop.push(...sides.splice(far.indexOf(Math.min(...far)), 1));
      }
      loops.push(loop);
    }
    wires.delete();
    return { face, front, flat, loops, point, scale: [su, sv], done: () => { for (const temp of ends) temp.delete(); } };
  }
  // Where along a curved side its points are read: at n even steps, and, for an outline that is
  // tested for crossing itself, at `ends` more beside each end, each half as far from it as the
  // one before. A curved side can touch its neighbor where they meet (a round hole that just
  // touches a straight edge), and a move then takes one across the other within a hair of the
  // corner, which the even steps step over: the kernel made the face, found it no face, and
  // refused, where the preview had shown the move.
  const ENDS = 8;
  const stepsAlong = (n, ends = 0) => {
    const beside = Array.from({ length: ends }, (_, k) => 2 ** (k - ends) / n);
    return [0, ...beside, ...Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), ...beside.map((s) => 1 - s).reverse(), 1];
  };
  const sidePoints = (side, n, ends = 0) => (side.straight || side.point ? [0, 1] : stepsAlong(n, ends)).map((s) => ({ p: side.to(s), d: add(mul(side.da, 1 - s), mul(side.db, s)) }));
  // A loop's points round it and how far each moves, none twice.
  const loopPoints = (loop, n, ends = 0) => loop.filter((side) => !side.point).flatMap((side) => sidePoints(side, n, ends).slice(0, -1));

  // Arrays for OpenCascade, kept in temps to be deleted.
  function filled(kind, values, temps) {
    const array = new (r.getOC()[`NCollection_Array1_${kind}`])(1, values.length);
    temps.push(array);
    values.forEach((v, i) => array.SetValue(i + 1, v));
    return array;
  }
  const pointArray = (kind, pts, temps) => filled(kind, pts.map((p) => { const q = new (r.getOC()[kind])(...p); temps.push(q); return q; }), temps);
  const knotsFor = (count) => (count === 2 ? [[0, 2], [1, 2]] : splineKnots(count - 1));
  const splineTerms = (count, temps) => { const list = knotsFor(count); return [filled('double', list.map(([k]) => k), temps), filled('int', list.map(([, m]) => m), temps)]; };
  // A smooth edge through points.
  // from, to: as lineEdge takes them; the curve then ends on those corners' own points.
  function splineEdge(given, from = null, to = null) {
    const oc = r.getOC();
    const temps = [];
    const pts = given.slice();
    if (from) pts[0] = cornerPoint(from);
    if (to) pts[pts.length - 1] = cornerPoint(to);
    try {
      const curve = new oc.Geom_BSplineCurve(pointArray('gp_Pnt', polesThrough(pts), temps), ...splineTerms(pts.length, temps), pts.length === 2 ? 1 : 3, false);
      let maker = null;
      if (from || to) {
        const corner = (own, at) => {
          if (own) return own;
          const pnt = new oc.gp_Pnt(...at);
          temps.push(pnt);
          return lent(new oc.BRepBuilderAPI_MakeVertex(pnt).Vertex());
        };
        maker = new oc.BRepBuilderAPI_MakeEdge(curve, corner(from, pts[0]), corner(to, pts[pts.length - 1]));
      }
      if (!maker?.IsDone()) maker = new oc.BRepBuilderAPI_MakeEdge(curve);
      if (!maker.IsDone()) throw new Error('CORNER_FOLD');
      return new r.Edge(maker.Edge());
    } finally {
      for (const temp of temps) temp.delete();
    }
  }
  // A smooth face through a grid of points; flat where they are.
  function gridPatch(rows) {
    const oc = r.getOC();
    const flat = flatness([...rows[0], ...rows.slice(1).map((row) => row[row.length - 1]), ...[...rows[rows.length - 1]].reverse().slice(1), ...rows.slice(1, -1).map((row) => row[0]).reverse()]);
    if (rows.flat().every((p) => Math.abs(dot(sub(p, flat.o), flat.n)) < CORNER_FLAT)) {
      const sides = [rows[0], rows.map((row) => row[row.length - 1]), [...rows[rows.length - 1]].reverse(), rows.map((row) => row[0]).reverse()];
      const reach = (pts) => pts.reduce((most, p) => Math.max(most, len(sub(p, pts[0]))), 0);
      try {
        return r.makeFace(r.assembleWire(sides.filter((pts) => reach(pts) > TIGHT).map((pts) => splineEdge(pts))));
      } catch { /* not flat enough for the kernel: a surface through them, then */ }
    }
    const across = rows.map(polesThrough);
    const up = across[0].map((_, i) => polesThrough(across.map((row) => row[i])));
    const temps = [];
    try {
      const poles = new oc.NCollection_Array2_gp_Pnt(1, up.length, 1, rows.length);
      temps.push(poles);
      up.forEach((line, i) => line.forEach((p, j) => {
        const q = new oc.gp_Pnt(...p);
        poles.SetValue(i + 1, j + 1, q);
        q.delete();
      }));
      const [[uKnots, uMults], [vKnots, vMults]] = [splineTerms(up.length, temps), splineTerms(rows.length, temps)];
      const surface = new oc.Geom_BSplineSurface(poles, uKnots, vKnots, uMults, vMults, up.length === 2 ? 1 : 3, rows.length === 2 ? 1 : 3, false, false);
      temps.push(surface);
      const maker = new oc.BRepBuilderAPI_MakeFace(surface, TIGHT);
      temps.push(maker);
      if (!maker.IsDone()) throw new Error('CORNER_FOLD');
      return new r.Face(maker.Face());
    } finally {
      for (const temp of temps) temp.delete();
    }
  }
  // A flat face within loops of edges, the outer one first. The kernel takes a hole that runs the
  // wrong way round for the plane it found as no hole, so they are then turned over.
  function flatWithin(loops) {
    const oc = r.getOC();
    const [outer, ...holes] = loops.map((edges) => r.assembleWire(edges));
    let made = null;
    for (const turned of holes.length ? [false, true] : [false]) {
      const maker = new oc.BRepBuilderAPI_MakeFace(outer.wrapped, true);
      try {
        if (!maker.IsDone()) throw new Error('CORNER_FOLD');
        for (const hole of holes) maker.Add(lent(oc.TopoDS.Wire(turned ? lent(hole.wrapped.Reversed()) : hole.wrapped)));
        made = new r.Face(maker.Face());
      } finally {
        maker.delete();
      }
      if (!holes.length || isWhole(r, made)) return made;
    }
    throw new Error('CORNER_FOLD');
  }
  const outerFirst = (read) => {
    const size = (loop) => Math.abs(area2(loop.flatMap((side) => [0, 0.25, 0.5, 0.75].map(side.at))));
    read.loops.sort((a, b) => size(b) - size(a));
    return read;
  };

  // What stays of a face beside its crease (rest, from planFace), n the spans of a crease.
  function restFace(read, rest, n) {
    const oc = r.getOC();
    const places = Array.from({ length: n + 1 }, (_, i) => i / n);
    // What is left of a face cannot be cut off by a crease where the face pinches to nothing at a
    // corner (two of its edges touching there): the crease crosses its neighbor beside the
    // corner, and what is made is no face. Such a face cannot bend to follow: the corner is stiff.
    // Left to the check of the whole solid, it was called a fold, and the preview showed the move.
    const whole = (face) => {
      if (!isWhole(r, face)) throw new Error('CORNER_STIFF');
      return face;
    };
    if (read.flat) {
      const loops = rest.map((loop) => loop.filter((one) => !one.side?.point));
      const creaseOf = ({ at, straight }) => (straight ? [0, 1] : places).map((s) => read.point(at(s)));
      // A crease may cross neither the outline it is part of nor a hole: asked of the points
      // themselves, since the kernel's check of the face lets a crossing by beside a corner that
      // a hole and the outline share, and the face made cannot then be drawn.
      const creases = loops.map(() => []);
      const outlines = loops.map((loop, k) => loop.flatMap((one) => {
        const pts = one.side ? sidePoints(one.side, n, ENDS).map(({ p }) => p) : creaseOf(one);
        return pts.slice(0, -1).map((p) => ({ p, crease: !one.side }));
      }).map(({ p, crease }, i) => {
        if (crease) creases[k].push(i);
        return p;
      }));
      const lay = flatness(outlines[0]).n;
      if (outlines.some((pts, k) => creases[k].length > 0 && loopCrosses(pts, lay, creases[k])) || loopsCross(outlines, lay, creases)) throw new Error('CORNER_STIFF');
      let made = null;
      try {
        made = flatWithin(loops.map((loop) => loop.map((one, i) => {
          if (one.side) return ownEdge(one.side.edge);
          // A crease ends on the corners of the sides it runs between (cornerOn says why).
          const pts = creaseOf(one);
          const [before, after] = [loop[(i + loop.length - 1) % loop.length].side, loop[(i + 1) % loop.length].side];
          const [from, to] = [before ? cornerAt(before.edge, 1, pts[0]) : null, after ? cornerAt(after.edge, 0, pts[pts.length - 1]) : null];
          return one.straight ? lineEdge(pts[0], pts[1], from, to) : splineEdge(pts, from, to);
        })));
      } catch {
        // No face within these edges: the face cannot be creased here, which is not a fold.
        throw new Error('CORNER_STIFF');
      }
      return whole(made);
    }
    // On the face's own surface, with the edges it has there; a crease is drawn on that surface.
    const temps = [];
    const keep = (value) => (temps.push(value), value);
    const place = keep(new oc.TopLoc_Location());
    const surface = oc.BRep_Tool.Surface(read.front, place);
    const home = keep(new oc.TopLoc_Location());
    const own = [];
    const explorer = keep(new oc.TopExp_Explorer(read.front.Located(home), oc.TopAbs_ShapeEnum.TopAbs_EDGE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE));
    for (; explorer.More(); explorer.Next()) own.push(lent(oc.TopoDS.Edge(explorer.Current())));
    try {
      const wires = rest.map((loop) => {
        const maker = keep(new oc.BRepBuilderAPI_MakeWire());
        const sides = loop.filter((one) => !one.side?.point);
        for (const [i, { side, at }] of loop.entries()) {
          if (side) {
            maker.Add(own[side.order]);
            continue;
          }
          const uv = places.map((s) => at(s).map((x, k) => x / read.scale[k]));
          const curve = new oc.Geom2d_BSplineCurve(pointArray('gp_Pnt2d', polesThrough(uv), temps), ...splineTerms(uv.length, temps), 3, false);
          // A crease ends on the corners of the sides it runs between, where the kernel takes
          // them for its ends (cornerOn says why).
          const k = sides.indexOf(loop[i]);
          const [before, after] = [sides[(k + sides.length - 1) % sides.length].side, sides[(k + 1) % sides.length].side];
          const [from, to] = [before && cornerOn(own[before.order], 1), after && cornerOn(own[after.order], 0)];
          // An end that is on no side (it meets another crease) keeps the corner made for it.
          const plain = keep(new oc.BRepBuilderAPI_MakeEdge(curve, surface));
          let made = null;
          if ((from || to) && plain.IsDone()) {
            const loose = plain.Edge();
            made = keep(new oc.BRepBuilderAPI_MakeEdge(curve, surface, from || cornerOn(loose, 0), to || cornerOn(loose, 1)));
          }
          const edge = (made?.IsDone() ? made : plain).Edge();
          if (!oc.BRepLib.BuildCurve3d(edge, 1e-6)) throw new Error('CORNER_STIFF');
          maker.Add(edge);
        }
        if (!maker.IsDone()) throw new Error('CORNER_STIFF');
        return maker.Wire();
      });
      const maker = keep(new oc.BRepBuilderAPI_MakeFace(surface, wires[0], false));
      if (!maker.IsDone()) throw new Error('CORNER_STIFF');
      for (const wire of wires.slice(1)) maker.Add(wire);
      return whole(new r.Face(oc.TopoDS.Face(keep(keep(maker.Face()).Moved(place)))));
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // The spans every face that follows is read in, so that they meet: as many as their edges need.
  function followSpans(reads) {
    let n = SPANS[0];
    for (const { loops } of reads) {
      for (const side of loops.flat()) {
        if (side.straight || side.point || (!sideMoves(side) && (loops.length > 1 || loops[0].length > 4))) continue;
        const own = spansFor(side);
        // A side that stays where it is and that no such curve follows does not make the corner
        // stiff: a face that stays flat keeps that edge as it is (stillFlat), and one that bends
        // is then creased rather than made one patch (planFace), which keeps it too.
        if (!own && !sideMoves(side)) continue;
        if (!own) throw new Error('CORNER_STIFF');
        n = Math.max(n, own);
      }
    }
    return n;
  }
  // The plans of the faces that follow: { n, plans }, a plan null where a face cannot.
  function followPlans(reads) {
    let best = null;
    const from = followSpans(reads);
    for (const n of SPANS.filter((count) => count >= from)) {
      const plans = reads.map((read) => planFace(read, n, FOLLOW_NEAR));
      if (plans.every(Boolean)) return { n, plans };
      best ??= { n, plans };
      if (n >= 64) break;
    }
    return best;
  }
  // Where a face's outline stays in one plane as its corners move, that face made again: its edges
  // moved, its holes as they are or moved too. Null where it bends.
  // Whether a flat face's outline, read at n spans, stays in one plane as its corners move.
  function staysFlat(read, n) {
    if (!read.flat) return false;
    const moved = read.loops.map((loop) => loopPoints(loop, n).map(({ p, d }) => add(p, d)));
    const plane = flatness(moved[0]);
    return !moved.flat().some((p) => Math.abs(dot(sub(p, plane.o), plane.n)) > CORNER_FLAT);
  }
  function stillFlat(read, n) {
    if (!staysFlat(read, n)) return null;
    const fine = read.loops.map((loop) => loopPoints(loop, n, ENDS));
    const now = fine.map((loop) => loop.map(({ p, d }) => add(p, d)));
    if (fine.some((loop, i) => faceTurns(loop.map(({ p }) => p), now[i]))) throw new Error('CORNER_FOLD');
    // Nor may a side that moves cross a hole. The kernel's own check of a face lets such a
    // crossing by beside a corner the hole and the outline share (a hole that touches a side),
    // and the face then made cannot be drawn: the solid showed with that face missing.
    const stirred = (loop) => loop.flatMap(({ d }, i) => (len(d) > 0 || len(loop[(i + 1) % loop.length].d) > 0 ? [i] : []));
    if (loopsCross(now, flatness(now[0]).n, fine.map(stirred))) throw new Error('CORNER_FOLD');
    const face = flatWithin(read.loops.map((loop) => loop.filter((side) => !side.point).map((side) => {
      if (!sideMoves(side)) return ownEdge(side.edge);
      const pts = sidePoints(side, n).map(({ p, d }) => add(p, d));
      const [from, to] = [len(side.da) < TIGHT ? cornerAt(side.edge, 0, pts[0]) : null, len(side.db) < TIGHT ? cornerAt(side.edge, 1, pts[pts.length - 1]) : null];
      return side.straight ? lineEdge(pts[0], pts[pts.length - 1], from, to) : splineEdge(pts, from, to);
    })));
    // An outline that crosses itself by less than its points show makes no face: said here,
    // before the solid is sewn of it and checked.
    if (!isWhole(r, face)) throw new Error('CORNER_FOLD');
    return face;
  }
  // The faces made of one that follows, by its plan.
  function followedFaces(read, plan, n) {
    if (!plan) throw new Error('CORNER_STIFF');
    const out = plan.rest ? [restFace(read, plan.rest, n)] : [];
    for (const { grid, poly, moves } of plan.strips) {
      if (poly) {
        out.push(...remadeFace([poly], [movedPoints(poly, moves)]));
        continue;
      }
      if (gridTurns(grid)) throw new Error('CORNER_FOLD');
      out.push(gridPatch(grid.p.map((row, j) => movedPoints(row, grid.d[j]))));
    }
    return out;
  }
  // Whether a face is made again from its corners alone (remadeFace), or a cone's side from its
  // point, rather than following as corners.js plans it.
  const plainFace = (outlines) => Boolean(outlines) && outlines.loops.length === 1 && !outlines.kept.length;
  const tipOnly = (face, picked) => {
    const cone = coneTip(face);
    return cone && picked(cone.tip) && !cone.base.some((edge) => picked(tuple(edge.startPoint)) || picked(tuple(edge.endPoint))) ? cone : null;
  };

  // What a drag's preview needs to draw the faces that follow (previewMesh in geom.js): faces, each
  // { face, reversed, loops, strips, rest }: its number, whether it faces back from its surface's
  // front, its outlines where it is flat ([{ p, d }]), the
  // patches and flat pieces it becomes where it bends (null where it cannot), and the mesh of what
  // stays; and lines, the curved edges that move, as points ([{ p, d }]). A d is a corner's share of the move.
  const FINE_OUTLINE = 1024; // points
  function followPreview(base, corners) {
    const moveOf = (p) => (corners.some((q) => len(sub(p, q)) < END_NEAR) ? [1, 0, 0] : null);
    const reads = [];
    try {
      base.faces.forEach((face, f) => {
        if (!facePoints(face).some(moveOf) || plainFace(faceOutlines(face)) || tipOnly(face, moveOf)) return;
        reads.push(Object.assign(outerFirst(readFace(face, moveOf)), { number: f }));
      });
      if (!reads.length) return null;
      const { n, plans } = followPlans(reads);
      const shared = ({ p, d }) => ({ p, d: d[0] });
      // A flat face's outline is drawn finely, so its curved edges meet the faces beside them,
      // unless it has so many (a gear's end, a plate of holes) that the preview, which tests and
      // fills the outline at every step of the drag, would be slower than the kernel: then by
      // the fewest points a plan goes by.
      const busy = (read) => read.loops.flat().filter((side) => !side.point && !side.straight).length * 64 > FINE_OUTLINE;
      const fine = (read) => (busy(read) ? Math.min(n, 16) : 64);
      const faces = reads.map((read, i) => {
        let plan = plans[i];
        let rest = null;
        // What stays of a face that bends cannot always be made (a hole that touches the
        // outline): tried again as a move plans it, and failing that the face has no strips,
        // so that the preview refuses a move that bends it, as the kernel will, and shows the
        // moves that keep it flat. Thrown from here, the corner had no preview at all, and a slow
        // solid was built at every step of its drag.
        const made = (one, spans) => (one?.rest ? restFace(read, one.rest, spans).mesh(DISPLAY) : null);
        try {
          rest = made(plan, n);
        } catch {
          try {
            const own = followPlans([read]);
            [plan] = own.plans;
            rest = made(plan, own.n);
          } catch {
            plan = null;
          }
        }
        // Its triangles seen from the front of the face's surface, as the patches run.
        if (rest && read.flat && rest.triangles.length >= 3) {
          const [a, b, c] = rest.triangles.slice(0, 3).map((k) => rest.vertices.slice(k * 3, k * 3 + 3));
          if (dot(cross(sub(b, a), sub(c, a)), cross(sub(read.point([1, 0]), read.point([0, 0])), sub(read.point([0, 1]), read.point([0, 0])))) < 0) rest.triangles.reverse();
        }
        return {
          face: read.number,
          reversed: reversedIn(read.face.wrapped),
          loops: read.flat ? read.loops.map((loop) => loopPoints(loop, fine(read), busy(read) ? 3 : ENDS).map(shared)) : null,
          strips: plan && plan.strips.map(({ grid, poly, moves }) => (poly ? { poly, shares: moves.map((d) => d[0]) } : { p: grid.p, shares: grid.d.map((row) => row.map((d) => d[0])) })),
          rest: rest ? { positions: Array.from(rest.vertices), indices: Array.from(rest.triangles) } : null
        };
      });
      const lines = reads.flatMap((read) => read.loops.flat()).filter((side) => !side.point && sideMoves(side)).map((side) => sidePoints(side, n).map(shared));
      return { faces, lines };
    } finally {
      for (const read of reads) read.done();
    }
  }
  const loopWire = (pts) => r.assembleWire(pts.map((p, i) => lineEdge(p, pts[(i + 1) % pts.length])));
  // A face made again from its loops of corners, moved: flat, a twisted patch, or triangles.
  function remadeFace(loops, moved) {
    if (flatness(moved.flat()).off < CORNER_FLAT) {
      if (loops.some((loop, i) => faceTurns(loop, moved[i]))) throw new Error('CORNER_FOLD');
      // A hole runs round the other way from the outline it is in.
      const way = flatness(moved[0]).n;
      const holes = moved.slice(1).map((hole) => (dot(flatness(hole).n, way) > 0 ? [...hole].reverse() : hole));
      return [r.makeFace(loopWire(moved[0]), holes.map(loopWire))];
    }
    // A face that would turn over on itself, as no test of one face crossing another sees.
    if (faceTurns(loops[0], moved[0])) throw new Error('CORNER_FOLD');
    const [pts] = moved;
    if (pts.length === 4) {
      // Two opposite sides run the same way, so the patch between them does not twist through itself.
      // The kernel's loft turns one round where it thinks that twists less, which joined a wedge's
      // side corner to corner across it, leaving it open (sewnShell): not asked to here.
      const [a, b, c, d] = pts;
      const oc = r.getOC();
      const builder = new oc.BRepOffsetAPI_ThruSections(false, true, 1e-6);
      const [one, two] = [r.assembleWire([lineEdge(a, b)]), r.assembleWire([lineEdge(d, c)])];
      try {
        builder.CheckCompatibility(false);
        builder.AddWire(one.wrapped);
        builder.AddWire(two.wrapped);
        builder.Build();
        if (!builder.IsDone()) throw new Error('CORNER_FOLD');
        return fresh(builder.Shape()).faces;
      } finally {
        builder.delete();
        one.delete();
        two.delete();
      }
    }
    // Cut one way whatever corner the outline starts at, as a drag's preview cuts it.
    const triangles = loopTriangles(loops[0]);
    if (!triangles) throw new Error('CORNER_FOLD');
    return triangles
      .filter((tri) => len(cross(sub(pts[tri[1]], pts[tri[0]]), sub(pts[tri[2]], pts[tri[0]]))) > TIGHT)
      .map((tri) => r.makeFace(loopWire(tri.map((i) => pts[i]))));
  }
  // The faces of one shell sewn into a shell again, refused where they leave a gap. Whether they
  // fold through one another is asked of the solid's display mesh, once it is made (foldsIn).
  function sewnShell(faces) {
    const [shell, more] = sewnShells(faces);
    if (!shell || more) throw new Error('CORNER_FOLD');
    return shell;
  }
  function sewnShells(faces) {
    const oc = r.getOC();
    const sewer = new oc.BRepBuilderAPI_Sewing(CORNER_NEAR * 10, true, true, true, false);
    try {
      for (const face of faces) sewer.Add(face.wrapped);
      sewer.Perform();
      if (sewer.NbFreeEdges() > 0) throw new Error('CORNER_FOLD');
      const sewn = fresh(sewer.SewedShape());
      return sewn instanceof r.Shell ? [sewn] : shellsOf(sewn);
    } finally {
      sewer.delete();
    }
  }
  // A solid of its shells: the outer one and any cavities in it, each turned the right way round.
  function solidOfShells(shells) {
    const oc = r.getOC();
    const fixer = new oc.ShapeFix_Solid();
    const maker = new oc.BRepBuilderAPI_MakeSolid();
    let many = null;
    const temps = [];
    const kept = (value) => { temps.push(value); return value; };
    try {
      let solid;
      if (shells.length === 1) solid = shellSolid(fixer, shells[0]);
      else {
        for (const shell of shells) maker.Add(kept(oc.TopoDS.Shell(shell.wrapped)));
        many = new oc.ShapeFix_Solid(kept(maker.Solid()));
        many.Perform(kept(new oc.Message_ProgressRange()));
        solid = fresh(many.Solid());
      }
      if (!(solid instanceof r.Solid) || !isWhole(r, solid) || !(r.measureVolume(solid) > TIGHT)) throw new Error('CORNER_FOLD');
      return solid;
    } finally {
      for (const temp of temps) temp.delete();
      if (many) many.delete();
      maker.delete();
      fixer.delete();
    }
  }
  // Whether a display mesh (see meshWith) passes through itself within box: its triangles of
  // different faces are compared. It was meshed a second time for this, as finely, which took as
  // long as showing it. Its points are single precision, so a crossing must reach a thousandth of
  // the way into a triangle to count, where any real fold reaches far further.
  const FOLD_EPS = 1e-3;
  function foldsIn(mesh, box, slack = 0) {
    const { positions, indices, faceGroups } = mesh;
    const faceOf = new Int32Array(indices.length / 3);
    for (let f = 0; f < faceGroups.length / 2; f++) faceOf.fill(f, faceGroups[f * 2] / 3, (faceGroups[f * 2] + faceGroups[f * 2 + 1]) / 3);
    return meshFolds(positions, indices, box, FOLD_EPS, faceOf, slack);
  }

  // A solid's mesh as the kernel makes it, its faces meeting at the same points along every edge.
  // The display mesh draws whole patches by rows of their own (gridFace): along a curved edge
  // between two, they cross by as much as each strays from it, which is no fold. So a solid of
  // faces that follow is refused only where this mesh folds too, by more than it strays itself.
  function sharedMesh(solid) {
    const { vertices, triangles, faceGroups } = solid.clone().mesh(DISPLAY);
    return { positions: vertices, indices: triangles, faceGroups: faceGroups.flatMap(({ start, count }) => [start, count]) };
  }

  // A solid with corners moved: moves, [{ p, by }], each the corner at p moved by the vector by.
  // { solid, box, followed }: box, where the change was made, for foldsIn; followed, whether a face
  // followed as corners.js plans it.
  function movedCorners(base, moves) {
    const moveOf = (p, near = CORNER_NEAR) => moves.find((m) => len(sub(p, m.p)) < near);
    // Only corners that are offered: a point where an edge merely starts (a round face's seam) is none.
    const offered = movableCorners(base);
    if (!moves.every((m) => offered.some((p) => len(sub(p, m.p)) < END_NEAR))) throw new Error('NO_CORNER');
    const picked = (p) => Boolean(moveOf(p, END_NEAR));
    const move = (p) => {
      const m = moveOf(p, END_NEAR);
      return m ? add(p, m.by) : p;
    };
    const box = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    const grow = (p) => p.forEach((x, k) => {
      box[0][k] = Math.min(box[0][k], x);
      box[1][k] = Math.max(box[1][k], x);
    });
    // Each shell is made again by itself: the faces of an object of several pieces (the letters of
    // a word), or of a solid with a cavity, sewn all together make no one shell, and every move of
    // their corners was refused. A shell none of whose corners moves stays as it is.
    const pieces = base.solids.length > 1 ? base.solids : [base];
    const groups = pieces.flatMap((piece, at) => shellsOf(piece).map((shell) => ({ at, shell, faces: [], touched: false })));
    const reads = [];
    let touched = 0;
    try {
      for (const group of groups) for (const face of group.shell.faces) {
        const { faces } = group;
        if (!facePoints(face).some(picked)) {
          faces.push(face);
          continue;
        }
        touched++;
        group.touched = true;
        const outlines = faceOutlines(face);
        if (plainFace(outlines)) {
          const { loops } = outlines;
          const moved = loops.map((loop) => loop.map(move));
          [...loops.flat(), ...moved.flat()].forEach(grow);
          faces.push(...remadeFace(loops, moved));
          continue;
        }
        const cone = !outlines && tipOnly(face, picked);
        if (cone) {
          // A cone's side made again from its foot to where its point now is: straight lines from the
          // one to the other.
          const tip = move(cone.tip);
          // Its point may not go through the plane of its foot, which would turn the cone inside out
          // (a drag's preview, previewMesh in geom.js, stops there too).
          const foot = flatness(cone.base.flatMap((edge) => [0, 0.25, 0.5, 0.75].map((t) => tuple(edge.pointAt(t)))));
          if (foot.off < 1e-3 && !(dot(sub(tip, foot.o), foot.n) / dot(sub(cone.tip, foot.o), foot.n) > 1e-3)) throw new Error('CORNER_FOLD');
          [cone.tip, tip, ...cone.base.flatMap((edge) => [0, 0.25, 0.5, 0.75].map((t) => tuple(edge.pointAt(t))))].forEach(grow);
          const side = r.loft([r.assembleWire(cone.base.map((edge) => edge.clone()))], { ruled: true, endPoint: tip }, true);
          faces.push(...side.faces);
          continue;
        }
        reads.push(Object.assign(outerFirst(readFace(face, (p) => moveOf(p, END_NEAR)?.by)), { into: faces }));
      }
      if (!touched) throw new Error('NO_CORNER');
      if (reads.length) {
        const n = followSpans(reads);
        // The box of what changed holds an outline only where it moves, with each moving side's
        // other end: the rest of a face covers what it covered, so nothing can newly cross it
        // there, and held to the whole of a large face (a gear's end) the test for folds
        // (foldsIn) went through every triangle beside it.
        for (const loop of reads.flatMap((read) => read.loops)) {
          const pts = loopPoints(loop, n);
          const moves = pts.map(({ d }) => len(d) > 0);
          pts.forEach(({ p, d }, i) => {
            if (!moves[i] && !moves[(i + 1) % pts.length] && !moves[(i + pts.length - 1) % pts.length]) return;
            grow(p);
            grow(add(p, d));
          });
        }
        // The faces that bend settle the spans every edge that moves is read in (theirs can be
        // more): a face that stays flat reads its own by the same, so that it makes the very
        // curve of an edge that the face beyond it makes, not one a hair off it.
        const bent = reads.filter((read) => !staysFlat(read, n));
        const made = bent.length ? followPlans(bent) : null;
        for (const read of reads) {
          if (bent.includes(read)) continue;
          const flat = (made && made.n !== n && stillFlat(read, made.n)) || stillFlat(read, n);
          if (flat) read.into.push(flat);
        }
        if (made) {
          // A face that bends changes all over its strips, up to the crease they hinge on.
          for (const plan of made.plans) {
            for (const { grid, poly, moves } of plan ? plan.strips : []) {
              const [was, now] = poly ? [poly, movedPoints(poly, moves)] : [grid.p.flat(), grid.p.flatMap((row, j) => movedPoints(row, grid.d[j]))];
              [...was, ...now].forEach(grow);
            }
          }
          bent.forEach((read, i) => read.into.push(...followedFaces(read, made.plans[i], made.n)));
        }
      }
      const solids = pieces.map((piece, at) => {
        const own = groups.filter((group) => group.at === at);
        return own.some((group) => group.touched) ? solidOfShells(own.map((group) => (group.touched ? sewnShell(group.faces) : group.shell))) : piece.clone();
      });
      return { solid: together(solids), box, followed: reads.length > 0 };
    } finally {
      for (const read of reads) read.done();
    }
  }

  // A shape's box as [[min x, y, z], [max x, y, z]], to the nearest millionth of a millimeter. The
  // kernel draws the box of a freehand or ring shape 1e-7 too wide, which would put a solid that
  // stands on the bed a hair below it.
  const rounded = (corner) => corner.map((value) => Math.round(value * 1e6) / 1e6 + 0);
  function boundsOf(shape) {
    return exactBox(shape).map(rounded);
  }

  // The kernel's box of a freeform face is the box of all of its surface that its outline spans,
  // as if nothing had been cut off it: a coil's end turns, cut flat, reach a millimeter or two
  // past the cut. It is slow to work out, too. So on each side of the box, the faces that reach
  // furthest are measured, furthest first: a freeform one by its sweep where it is drawn from one
  // (exact, and quick), or else by its distance from a plane just outside the box, and any other
  // by its box. A face that cannot reach past the furthest point measured so far (by more than
  // SLACK) cannot change that side, and the rest are left. How far a face may reach is read from
  // its triangles where it has them (parts, from partsOf), which lie up to PAD inside it.
  const SLACK = 1e-6;
  const PAD = 0.06;
  function exactBox(shape, parts = null) {
    const faces = parts ? parts.map((part) => part.face) : shape.faces;
    const free = faces.map((face) => ['BSPLINE_SURFACE', 'SPHERE', 'TORUS'].includes(String(face.geomType)));
    if (!free.includes(true)) return shape.boundingBox.bounds;
    const own = new Map();
    const ownBox = (i) => {
      if (!own.has(i)) own.set(i, faces[i].boundingBox.bounds);
      return own.get(i);
    };
    // The box of a face's surface's control points over the face: never smaller than the face, and
    // quick, where its own box is slow (a rounded edge along a flat face meets it within PAD all
    // along, so every face of a rounded gear's top was measured: 1.5 s).
    const hull = new Map();
    const hullBox = (i) => {
      if (!hull.has(i)) {
        const oc = r.getOC();
        const box = new oc.Bnd_Box();
        try {
          oc.BRepBndLib.Add(faces[i].wrapped, box, false);
          box.SetGap(0);
          const [low, high] = [box.CornerMin(), box.CornerMax()];
          hull.set(i, [[low.X(), low.Y(), low.Z()], [high.X(), high.Y(), high.Z()]]);
          low.delete();
          high.delete();
        } finally {
          box.delete();
        }
      }
      return hull.get(i);
    };
    // Each face's furthest reach each way: [[low x, y, z], [high x, y, z]].
    const drawn = faces.map((_, i) => (parts && parts[i].entry.positions && parts[i].entry.positions.length ? meshBox(parts[i]) : null));
    const reachOn = (i, side, axis) => (drawn[i] ? drawn[i][side][axis] + (side ? PAD : -PAD) : ownBox(i)[side][axis]);
    const box = [[0, 1, 2].map((axis) => Math.min(...faces.map((_, i) => reachOn(i, 0, axis)))), [0, 1, 2].map((axis) => Math.max(...faces.map((_, i) => reachOn(i, 1, axis))))];
    const size = 4 * len(sub(box[1], box[0])) + 10;
    const middle = mul(add(box[0], box[1]), 0.5);
    const out = [box[0].slice(), box[1].slice()];
    const gauge = new (r.getOC().BRepExtrema_DistShapeShape)();
    try {
      for (let axis = 0; axis < 3; axis++) {
        for (const side of [0, 1]) {
          const sign = side ? 1 : -1;
          const reach = (i) => sign * reachOn(i, side, axis);
          const order = faces.map((_, i) => i).sort((i, j) => reach(j) - reach(i));
          let plane = null;
          let best = -Infinity;
          for (const i of order) {
            if (reach(i) <= best + SLACK) break;
            if (!free[i]) {
              best = Math.max(best, sign * ownBox(i)[side][axis]);
              continue;
            }
            if (drawn[i] && parts[i].entry.reach) {
              const way = [0, 0, 0];
              way[axis] = sign;
              best = Math.max(best, reachFrom(parts[i], way));
              continue;
            }
            // Its own box, though it can be far too big, is often a close one, and settles it.
            if (sign * hullBox(i)[side][axis] <= best + SLACK) continue;
            if (sign * ownBox(i)[side][axis] <= best + SLACK) continue;
            if (!plane) {
              const n = [0, 0, 0];
              n[axis] = 1;
              const across = [0, 0, 0];
              across[(axis + 1) % 3] = 1;
              const at = middle.slice();
              at[axis] = box[side][axis] + sign;
              // A square across the axis, from its corners: a drawing put on a plane left some
              // forty engine objects behind each time, and this is asked at every mesh.
              const up = cross(n, across);
              const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(at, add(mul(across, (a * size) / 2), mul(up, (b * size) / 2))));
              plane = r.makeFace(r.assembleWire(corners.map((corner, k) => lineEdge(corner, corners[(k + 1) % 4]))));
              gauge.LoadS2(plane.wrapped);
            }
            gauge.LoadS1(faces[i].wrapped);
            gauge.Perform();
            // Where the distance cannot be found, the face's own box is kept.
            best = Math.max(best, gauge.IsDone() ? sign * box[side][axis] + 1 - gauge.Value() : sign * ownBox(i)[side][axis]);
          }
          if (plane) plane.delete();
          // The distance can miss a face that bulges out in its middle, as a twisted smooth loft's
          // does. The triangles' corners lie on the faces, so the box holds them at least.
          for (const one of drawn) if (one) best = Math.max(best, sign * one[side][axis]);
          out[side][axis] = sign * best;
        }
      }
    } finally {
      gauge.delete();
    }
    return out;
  }

  // ---------- Display mesh ----------

  // Triangulating is the slow part of most operations, above all on freeform faces, so it is done
  // once for each face the kernel holds, however many shapes come to show that face: a shape
  // that was moved, a copy, the faces a cut or a merge leaves as they were. A face's triangles
  // (and an edge's points) are kept in the coordinates it was made in, under its hash, along with
  // a handle on it: while that lasts no other face can take its place in memory, and so its
  // hash. They go when the last shape that shows them is freed.
  const HASH_MAX = 2147483647;
  const faceCache = new Map(); // hash -> [{ local, hash, refs, positions, normals, indices, reversed, reach }]
  const edgeCache = new Map(); // hash -> [{ local, hash, refs, points }]
  const shown = new Map(); // a shape's key -> what it shows: { entries, bounds, hint, volume }
  const made = { drawn: 0, meshed: 0, evened: 0 }; // faces drawn from a sweep, triangulated by the kernel, and of those filled again (evened)
  let nowhere = null;

  function entryFor(cache, shape) {
    const oc = r.getOC();
    nowhere ||= new oc.TopLoc_Location();
    const local = shape.Located(nowhere, false);
    const hash = oc.ReplicadShapeHasher.HashCode(local, HASH_MAX);
    let list = cache.get(hash);
    if (!list) cache.set(hash, (list = []));
    let entry = list.find((one) => one.local.IsPartner(local));
    if (entry) local.delete();
    else {
      entry = { local, hash, refs: 0, list };
      list.push(entry);
    }
    return entry;
  }

  function forget(entry) {
    entry.list.splice(entry.list.indexOf(entry), 1);
    try { entry.local.delete(); } catch { /* already released */ }
  }

  // A shape that is shown no longer holds on to its faces and edges.
  function release(key) {
    const held = shown.get(key);
    shown.delete(key);
    for (const entry of (held && held.entries) || []) if (--entry.refs <= 0) forget(entry);
  }

  const reversedIn = (shape) => shape.Orientation() === r.getOC().TopAbs_Orientation.TopAbs_REVERSED;

  // Where a shape is, from where it was made: the rows of a matrix, [xx, xy, xz, x, ...], or null
  // where it has not moved.
  function placeOf(shape) {
    const loc = shape.Location();
    try {
      if (loc.IsIdentity()) return null;
      const trsf = loc.Transformation();
      const m = rowsOf(trsf);
      trsf.delete();
      return m;
    } finally {
      loc.delete();
    }
  }
  function rowsOf(trsf) {
    const m = [];
    for (let i = 1; i <= 3; i++) for (let j = 1; j <= 4; j++) m.push(trsf.Value(i, j));
    return m;
  }
  // Fine triangles for printing, { positions, indices }. At some settings the kernel leaves out a
  // face of a complicated solid, or a few of a face's triangles, and says nothing: the file would
  // have a hole. Other settings close it, so they are tried until one does; if none does, the
  // mesh with the fewest open sides is the one given, mended as far as it can be.
  // want: the volume the shape is shown with, where it is known. The kernel's mesher cut the side of
  // a cone whose point had moved twice with a triangle through the inside, at every setting, as the
  // shape was made; the same shape read back meshed true. So triangles that enclose a volume far
  // from the one shown are made again from the shape read back, and the nearer kept.
  function fineMesh(shape, want = null, faces = false) {
    const free = r.cast(shape).faces.some((face) => FREE_FACES.includes(String(face.geomType)));
    const mesh = closedMesh(shape, faces, free);
    const off = (one) => Math.abs(Math.abs(meshVolume(one.positions, one.indices)) - Math.abs(want));
    if (!(Math.abs(want) > TIGHT) || off(mesh) <= 0.015 * Math.abs(want)) return mesh;
    const copy = r.deserializeShape(r.cast(shape).serialize());
    try {
      const again = closedMesh(copy.wrapped, faces);
      return again.open <= mesh.open && off(again) < off(mesh) ? again : mesh;
    } finally {
      copy.delete();
    }
  }
  // evenly: on a free face the kernel can lay one triangle across a wide turn, a quarter of a millimeter
  // inside the surface of a loft 36 mm across, at one setting and not at the next. Where one does, finer
  // settings are tried, and the mesh whose triangles turn least is kept.
  const FINER = [{ tolerance: 0.01, angularTolerance: 0.1 }, { tolerance: 0.005, angularTolerance: 0.1 }];
  const WIDE = Math.cos(0.25);
  const MANY_TRIANGLES = 30000; // a mesh of more is fine all over, and takes seconds to make finer
  function closedMesh(shape, faces = false, evenly = false) {
    let best = null;
    if (evenly) {
      for (const setting of [EXPORT[0], ...FINER]) {
        const raw = meshAt(shape, setting, faces, true);
        const mesh = uncollapsed(raw);
        if (!openSides(mesh) && (!best || raw.turn > best.turn + 0.003)) best = { ...mesh, open: 0, turn: raw.turn };
        if ((best && best.turn > WIDE) || raw.indices.length > 3 * MANY_TRIANGLES) break;
      }
      if (best) return best;
    }
    for (const setting of EXPORT) {
      const mesh = uncollapsed(meshAt(shape, setting, faces));
      const open = openSides(mesh);
      if (!best || open < best.open) best = { ...mesh, open };
      if (!open) break;
    }
    if (!best.open) return best;
    // What is still open may be no more than hairline gaps, which are filled.
    const { positions, indices } = mended(readStl(stlBytes(best)));
    const filled = { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
    const open = openSides(filled);
    return open < best.open ? { ...filled, open } : best;
  }
  // A shape's triangles at a setting, read straight from the kernel's memory. With faces, also
  // faceOf: for each triangle, the index of its face in the shape's faces (as the display mesh has
  // them), or -1.
  // The furthest a surface turns from corner to corner of one triangle, as the cosine of the angle.
  function widestTurn(normals, indices) {
    let least = 1;
    for (let i = 0; i < indices.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [indices[i + k] * 3, indices[i + ((k + 1) % 3)] * 3];
        const turn = normals[a] * normals[b] + normals[a + 1] * normals[b + 1] + normals[a + 2] * normals[b + 2];
        if (turn < least) least = turn;
      }
    }
    return least;
  }
  // turns: how far the surface turns across a triangle is wanted too (turn).
  function meshAt(shape, { tolerance, angularTolerance }, faces = false, turns = false) {
    const oc = r.getOC();
    const raw = oc.ReplicadMeshExtractor.extract(shape, tolerance, angularTolerance, false);
    let mesh;
    let groups = null;
    try {
      const buffer = oc.wasmMemory.buffer;
      mesh = {
        positions: new Float32Array(buffer, raw.getVerticesPtr() >>> 0, raw.getVerticesSize()).slice(),
        indices: new Uint32Array(buffer, raw.getTrianglesPtr() >>> 0, raw.getTrianglesSize()).slice()
      };
      if (turns) mesh.turn = widestTurn(new Float32Array(buffer, raw.getNormalsPtr() >>> 0, raw.getNormalsSize()), mesh.indices);
      if (faces) groups = new Int32Array(buffer, raw.getFaceGroupsPtr() >>> 0, raw.getFaceGroupsSize()).slice();
    } finally {
      raw.delete();
    }
    if (groups) mesh.faceOf = trianglesFaces(shape, groups, mesh.indices.length / 3);
    return mesh;
  }
  // The extractor's groups ({ start, count, hash } in threes, in the faces' order, none for a face
  // it could not mesh) as the face of each triangle.
  function trianglesFaces(shape, groups, triangles) {
    const oc = r.getOC();
    const explorer = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum.TopAbs_FACE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
    const hashes = []; // of shape.faces, in order
    const seen = new Map();
    const met = [];
    try {
      for (; explorer.More(); explorer.Next()) {
        const item = explorer.Current();
        met.push(item);
        const hash = oc.ReplicadShapeHasher.HashCode(item, HASH_MAX);
        const alike = seen.get(hash);
        if (alike && alike.some((one) => one.IsSame(item))) continue;
        if (alike) alike.push(item);
        else seen.set(hash, [item]);
        hashes.push(hash);
      }
    } finally {
      explorer.delete();
      for (const item of met) item.delete();
    }
    const faceOf = new Int32Array(triangles).fill(-1);
    let f = 0;
    for (let g = 0; g + 2 < groups.length; g += 3) {
      while (f < hashes.length && hashes[f] !== groups[g + 2]) f++;
      if (f >= hashes.length) break;
      faceOf.fill(f, groups[g] / 3, (groups[g] + groups[g + 1]) / 3);
      f++;
    }
    return faceOf;
  }
  // A mesh made where its shape was made, moved by m (placeOf); a mirror turns its triangles over.
  // Always new arrays, since each is handed over to the page.
  function movedMesh({ positions, indices }, m) {
    if (!m) return { positions: positions.slice(), indices: indices.slice() };
    const out = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
      out[i] = m[0] * x + m[1] * y + m[2] * z + m[3];
      out[i + 1] = m[4] * x + m[5] * y + m[6] * z + m[7];
      out[i + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
    }
    const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);
    const turned = indices.slice();
    if (det < 0) for (let t = 0; t < turned.length; t += 3) [turned[t + 1], turned[t + 2]] = [turned[t + 2], turned[t + 1]];
    return { positions: out, indices: turned };
  }
  const movedPoint = (m, [x, y, z]) => (m ? [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]] : [x, y, z]);
  const turnedWay = (m, [x, y, z]) => (m ? [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z] : [x, y, z]);
  // The way back (the matrix is a turn and a move), and one move after another (b, then a).
  const wayBack = (m) => m && [m[0], m[4], m[8], -(m[0] * m[3] + m[4] * m[7] + m[8] * m[11]), m[1], m[5], m[9], -(m[1] * m[3] + m[5] * m[7] + m[9] * m[11]), m[2], m[6], m[10], -(m[2] * m[3] + m[6] * m[7] + m[10] * m[11])];
  function oneAfter(a, b) {
    if (!a || !b) return a || b;
    const out = [];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) out.push(a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0));
    }
    return out;
  }

  // Points along an edge, close enough to draw it, in the edge's own direction.
  function sampled(edge) {
    const oc = r.getOC();
    const one = oc.TopoDS.Edge(edge);
    let curve = null;
    let walk = null;
    try {
      if (oc.BRep_Tool.Degenerated(one)) return [];
      curve = new oc.BRepAdaptor_Curve(one);
      walk = new oc.GCPnts_TangentialDeflection(curve, FINE.angle, FINE.tolerance);
      const pts = [];
      for (let i = 1; i <= walk.NbPoints(); i++) {
        const p = walk.Value(i);
        pts.push([p.X(), p.Y(), p.Z()]);
        p.delete();
      }
      return pts;
    } catch {
      return [];
    } finally {
      if (walk) walk.delete();
      if (curve) curve.delete();
      one.delete();
    }
  }

  // Triangulates faces in the kernel, all in one go, and keeps each one's triangles, and for
  // each of their edges the points the triangles have along it.
  function triangulate(entries, used) {
    if (!entries.length) return;
    const oc = r.getOC();
    let all = entries[0].local;
    let builder = null;
    if (entries.length > 1) {
      all = new oc.TopoDS_Compound();
      builder = new oc.TopoDS_Builder();
      builder.MakeCompound(all);
      for (const entry of entries) builder.Add(all, entry.local);
    }
    const raw = oc.ReplicadMeshExtractor.extract(all, DISPLAY.tolerance, DISPLAY.angularTolerance, false);
    try {
      // Copied out: the engine's memory can grow while the faces are read (r.cast below), which
      // would leave views on the old buffer empty, as edgesOf says.
      const buffer = oc.wasmMemory.buffer;
      const read = (Kind, pointer, size) => new Kind(buffer, pointer >>> 0, size).slice();
      const vertices = read(Float32Array, raw.getVerticesPtr(), raw.getVerticesSize());
      const normals = read(Float32Array, raw.getNormalsPtr(), raw.getNormalsSize());
      const triangles = read(Uint32Array, raw.getTrianglesPtr(), raw.getTrianglesSize());
      const groups = read(Int32Array, raw.getFaceGroupsPtr(), raw.getFaceGroupsSize());
      // Groups come in face order; a face that could not be meshed has no group.
      let g = 0;
      for (const entry of entries) {
        entry.reversed = reversedIn(entry.local);
        made.meshed++;
        if (g * 3 >= groups.length || groups[g * 3 + 2] !== entry.hash) {
          Object.assign(entry, { positions: new Float32Array(0), normals: new Float32Array(0), indices: new Uint32Array(0) });
          continue;
        }
        const [start, count] = [groups[g * 3], groups[g * 3 + 1]];
        g++;
        let [first, last] = [Infinity, -1];
        for (let i = start; i < start + count; i++) {
          first = Math.min(first, triangles[i]);
          last = Math.max(last, triangles[i]);
        }
        if (!count) [first, last] = [0, -1];
        entry.positions = vertices.slice(first * 3, (last + 1) * 3);
        entry.normals = normals.slice(first * 3, (last + 1) * 3);
        entry.indices = triangles.slice(start, start + count);
        for (let i = 0; i < count; i++) entry.indices[i] -= first;
        const kind = String(r.cast(entry.local).geomType);
        if (!SMOOTH_KINDS.includes(kind) && !(FREEFORM.includes(kind) && (evened(entry) || parted(entry)))) splitPoles(entry);
      }
      edgesOf(entries, all, used);
    } finally {
      raw.delete();
      if (builder) {
        builder.delete();
        all.delete();
      }
    }
  }

  // A point where a curved face has no one normal, as a cone's apex, is shared by the triangles
  // that meet there, with a normal the kernel picks, so they shade toward it in a dark streak. Such
  // a point is one where the triangles that meet there face many ways, unlike at a sphere's pole or
  // anywhere else, where they all lie within the angular tolerance of each other. Each of those
  // triangles gets a copy of the point with the normal of its other corners.
  // Planes, cylinders, spheres and ring tori have no such point, and the kernel's normals on them
  // are exact, even at a sphere's poles: a small sphere's few rows of triangles there face far enough
  // apart to pass for a cone's apex, and split, they shaded as dents (SMOOTH_KINDS).
  const SMOOTH_KINDS = ['PLANE', 'CYLINDRE', 'SPHERE', 'TORUS'];
  function splitPoles(entry) {
    const { positions: p, normals: n, indices } = entry;
    const key = (i) => `${p[i * 3].toFixed(4)},${p[i * 3 + 1].toFixed(4)},${p[i * 3 + 2].toFixed(4)}`;
    const keys = Array.from(indices, key);
    const facing = new Map(); // key -> the unit normals of the triangles at that point
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]].map((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]);
      const f = cross(sub(b, a), sub(c, a));
      const l = len(f);
      if (l < 1e-9) continue;
      for (const k of new Set([keys[t], keys[t + 1], keys[t + 2]])) {
        if (!facing.has(k)) facing.set(k, []);
        facing.get(k).push(f.map((v) => v / l));
      }
    }
    const poles = new Set();
    for (const [k, faces] of facing) {
      if (faces.length < 6) continue;
      const m = faces.reduce((sum, f) => [sum[0] + f[0], sum[1] + f[1], sum[2] + f[2]], [0, 0, 0]);
      const l = len(m) || 1;
      if (faces.some((f) => (f[0] * m[0] + f[1] * m[1] + f[2] * m[2]) / l < 0.95)) poles.add(k);
    }
    const normalOf = (corners) => {
      const m = [0, 0, 0];
      for (const i of corners) for (let k = 0; k < 3; k++) m[k] += n[i * 3 + k];
      const l = Math.hypot(...m) || 1;
      return m.map((v) => v / l);
    };
    if (!poles.size) return;
    const added = [];
    let next = p.length / 3;
    for (let t = 0; t < indices.length; t += 3) {
      const corners = [indices[t], indices[t + 1], indices[t + 2]];
      for (let c = t; c < t + 3; c++) {
        if (!poles.has(keys[c])) continue;
        const others = [0, 1, 2].filter((o) => keys[t + o] !== keys[c]).map((o) => corners[o]);
        if (!others.length) continue;
        const x = corners[c - t];
        added.push([p[x * 3], p[x * 3 + 1], p[x * 3 + 2]], normalOf(others));
        indices[c] = next++;
      }
    }
    const positions = new Float32Array(next * 3);
    const normals = new Float32Array(next * 3);
    positions.set(p);
    normals.set(n);
    for (let i = 0; i < added.length; i += 2) {
      const at = p.length + (i / 2) * 3;
      positions.set(added[i], at);
      normals.set(added[i + 1], at);
    }
    Object.assign(entry, { positions, normals });
  }

  // The edges of faces just triangulated (all of them together): the kernel's lines along them,
  // which run through the triangles' points.
  function edgesOf(entries, all, used) {
    const oc = r.getOC();
    const byHash = new Map();
    for (const entry of entries) for (const edge of r.cast(entry.local).edges) if (!byHash.has(edge.hashCode)) byHash.set(edge.hashCode, edge);
    const raw = oc.ReplicadEdgeMeshExtractor.extract(all, DISPLAY.tolerance, DISPLAY.angularTolerance);
    try {
      // Copied out: the kernel's memory can grow, and move, while the edges are placed below.
      const buffer = oc.wasmMemory.buffer;
      const lines = new Float32Array(buffer, raw.getLinesPtr() >>> 0, raw.getLinesSize()).slice();
      const groups = new Int32Array(buffer, raw.getEdgeGroupsPtr() >>> 0, raw.getEdgeGroupsSize()).slice();
      for (let g = 0; g < groups.length; g += 3) {
        const [start, count] = [groups[g], groups[g + 1]];
        const edge = byHash.get(groups[g + 2]);
        if (!edge || count < 2) continue;
        const entry = entryFor(edgeCache, edge.wrapped);
        used.add(entry);
        if (entry.fit) continue;
        // The lines are in the face's coordinates, and the edge may have its own in that.
        const back = wayBack(placeOf(edge.wrapped));
        const point = (i) => movedPoint(back, [lines[(start + i) * 3], lines[(start + i) * 3 + 1], lines[(start + i) * 3 + 2]]);
        // A line is a pair of points for each stretch: the first point, then each stretch's end.
        Object.assign(entry, { points: [point(0), ...Array.from({ length: count / 2 }, (_, i) => point(i * 2 + 1))], fit: 1 });
      }
    } finally {
      raw.delete();
    }
  }

  // A face drawn from the sweep it is part of, if it is: the face must lie on one of the sweep's
  // curves over one of its spans, and every edge of the face on the border of that. sweep is
  // where frame says (a matrix as from placeOf), and the kernel's own faces may lie SEAM
  // millimeters from its points, or as many times that as the sweep has grown since it was made.
  const SEAM = 0.05;
  function drawFace(part, { sweep, frame, grown = 1 }, used) {
    const oc = r.getOC();
    const near = SEAM * Math.max(1, grown);
    const back = wayBack(frame);
    const toSweep = oneAfter(back, part.at); // from the face's own coordinates to the sweep's
    const face = oc.TopoDS.Face(part.entry.local);
    const surface = new oc.BRepAdaptor_Surface(face, true);
    const [p, du, dv] = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
    let found = null;
    let normal = null;
    try {
      const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
      if (![u0, u1, v0, v1].every(Number.isFinite)) return false;
      for (const [fu, fv] of [[0.5, 0.5], [0.31, 0.67], [0.73, 0.23]]) {
        surface.D1(u0 + (u1 - u0) * fu, v0 + (v1 - v0) * fv, p, du, dv);
        const at = locate(sweep, movedPoint(toSweep, [p.X(), p.Y(), p.Z()]));
        if (!at || at.miss > near) return false;
        const span = spanAt(sweep, at.u, near / Math.hypot(at.rho, sweep.k));
        if (span < 0 || (found && (found.j !== at.j || found.span !== span))) return false;
        if (!found) {
          found = { ...at, span };
          const n = turnedWay(toSweep, cross([du.X(), du.Y(), du.Z()], [dv.X(), dv.Y(), dv.Z()]));
          if (len(n) > 1e-12) normal = mul(n, part.reversed ? -1 : 1);
        }
      }
    } catch {
      return false;
    } finally {
      for (const temp of [p, du, dv, surface, face]) temp.delete();
    }
    if (!normal) return false;
    // Every edge of the face must run along the border of the curve over the span.
    const along = [];
    for (const edge of part.face.edges) {
      const entry = edgeEntry(edge.wrapped, used);
      const toHere = oneAfter(back, placeOf(edge.wrapped));
      const line = entry.points.map((point) => movedPoint(toHere, point));
      const checked = line.length === 2 ? [line[0], mul(add(line[0], line[1]), 0.5), line[1]] : line;
      const borders = checked.map((point) => bordersOf(sweep, found.j, found.span, point, near));
      if (borders.some((on) => !on.length)) return false;
      // The border the edge runs along is the one all its points are on. Its ends are on two.
      const same = (a, b) => a.span === b.span && a.end === b.end && a.clip === b.clip;
      const border = borders.length && borders[0].find((one) => borders.every((on) => on.some((other) => same(one, other))));
      if (border) along.push({ entry, toHere, line, border });
    }
    const mesh = faceMesh(sweep, found.j, found.span);
    // Each edge is then drawn through the mesh's own points along it, so that it lies on the
    // mesh. Where the sweep is clipped the edge keeps its own points, which are finer.
    for (const { entry, toHere, line, border } of along) {
      if (entry.fit === 2) continue;
      const fitted = border.clip ? null : borderLine(sweep, found.j, found.span, border, line, mesh.rows);
      if (fitted) entry.points = fitted.map((point) => movedPoint(wayBack(toHere), point));
      if (fitted || border.clip) entry.fit = 2;
    }
    const flip = dot(normalAt(sweep, found.j, found.s, found.u), normal) < 0;
    const toFace = wayBack(toSweep);
    const count = mesh.positions.length / 3;
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions.set(movedPoint(toFace, [mesh.positions[i * 3], mesh.positions[i * 3 + 1], mesh.positions[i * 3 + 2]]), i * 3);
      normals.set(mul(turnedWay(toFace, [mesh.normals[i * 3], mesh.normals[i * 3 + 1], mesh.normals[i * 3 + 2]]), flip ? -1 : 1), i * 3);
    }
    const indices = mesh.indices.slice();
    if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    // How far the face reaches along a direction, in its own coordinates: exact where the
    // sweep's curve is.
    const reach = sweep.curves[found.j].at
      ? (way) => reachOf(sweep, found.j, found.span, mesh, turnedWay(toSweep, way)) + (toFace ? way[0] * toFace[3] + way[1] * toFace[7] + way[2] * toFace[11] : 0)
      : null;
    Object.assign(part.entry, { positions, normals, indices, reversed: part.reversed, reach });
    made.drawn++;
    return true;
  }

  // The points kept for an edge. fit says where they are from: 2 from the mesh of a face drawn
  // from a sweep, 1 from the kernel's triangles of a face, and 0 from the edge alone.
  function edgeEntry(edge, used) {
    const entry = entryFor(edgeCache, edge);
    used.add(entry);
    if (!entry.points) Object.assign(entry, { points: sampled(entry.local), fit: 0 });
    return entry;
  }

  // A freeform face that is a whole patch of its surface (the side of a sweep or a loft: the
  // face is the surface's own rectangle of parameters, cut nowhere; a sweep along one straight
  // line has a curve pulled straight, an extrusion surface) is drawn as a grid of the
  // surface's own lines, with the surface's normals. The kernel's triangles for such a face are
  // many and of every size and shape, which shows as blotches and dents in the shading; rows
  // along the two ways the surface bends shade evenly, with fewer triangles. Rows are set by how
  // far the surface turns and sags between them. False where the face is no whole patch.
  const GRID_MOST = 120000; // triangles
  const GRIDS_KEPT = 48;
  const gridsDrawn = new Map(); // a surface (by what it is like) -> its triangles, the last ones drawn
  function gridFace(part) {
    const kind = String(part.face.geomType);
    if (kind !== 'BSPLINE_SURFACE' && kind !== 'EXTRUSION_SURFACE') return false;
    const oc = r.getOC();
    const face = oc.TopoDS.Face(part.entry.local);
    const surface = new oc.BRepAdaptor_Surface(face, true);
    const [p, du, dv] = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
    try {
      const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
      if (![u0, u1, v0, v1].every(Number.isFinite) || !(u1 > u0) || !(v1 > v0)) return false;
      // Every edge runs along a border of the rectangle; one that is a point (the point of a cone
      // whose point has moved, a ruled loft to it) too.
      const [eu, ev] = [(u1 - u0) * 1e-6, (v1 - v0) * 1e-6];
      for (const edge of r.cast(part.entry.local).edges) {
        const one = oc.TopoDS.Edge(edge.wrapped);
        const curve = new oc.BRepAdaptor_Curve2d(one, face);
        const [first, last] = [curve.FirstParameter(), curve.LastParameter()];
        const at = [0, 0.25, 0.5, 0.75, 1].map((f) => { const q = curve.Value(first + (last - first) * f); const uv = [q.X(), q.Y()]; q.delete(); return uv; });
        curve.delete();
        one.delete();
        const along = (i, value, slack) => at.every((uv) => Math.abs(uv[i] - value) < slack);
        if (!along(0, u0, eu) && !along(0, u1, eu) && !along(1, v0, ev) && !along(1, v1, ev)) return false;
      }
      const at = surfaceAt(surface, [u0, u1, v0, v1], [p, du, dv]);
      // The same surface is often drawn again in a solid made anew, as a twisted one's sides are each
      // time one of them is made low poly: what it came to is kept for it.
      const spots = [[0, 0], [0.13, 0.71], [0.37, 0.29], [0.5, 0.5], [0.61, 0.83], [0.89, 0.17], [1, 1]].map(([f, g]) => at(u0 + (u1 - u0) * f, v0 + (v1 - v0) * g).p);
      const name = [kind, u0, u1, v0, v1, ...(kind === 'EXTRUSION_SURFACE' ? [basisKnots(surface)] : [surface.NbUKnots(), surface.NbVKnots()]), reversedIn(part.entry.local), ...spots.flat().map((x) => x.toFixed(8))].join();
      if (gridsDrawn.has(name)) {
        const known = gridsDrawn.get(name);
        gridsDrawn.delete(name);
        gridsDrawn.set(name, known);
        Object.assign(part.entry, known);
        made.drawn++;
        return true;
      }
      // Finely along a few lines each way, then the fewest rows that keep within the tolerances:
      // the surface turns no more than the angle from one row to the next, and sags no more than
      // the tolerance between them.
      // A small one, as a ledge beside a facet is, needs no such care.
      const small = spots.every((q) => len(sub(q, spots[0])) < 15);
      const fine = (count) => (small ? Math.max(48, Math.min(240, 6 * count)) : Math.max(240, Math.min(4000, 24 * count)));
      // An extrusion surface runs straight along v, and every line along u is the same curve moved:
      // one line along u is enough, and two rows along v. Gears' teeth are such faces, a hundred
      // of them to a gear, and sampling them as any surface tripled the time to merge 100 gears.
      const extruded = kind === 'EXTRUSION_SURFACE';
      const [mu, mv] = !extruded ? [fine(surface.NbUKnots()), fine(surface.NbVKnots())] : [fine(basisKnots(surface)), 1];
      const mids = (n) => Array.from({ length: n }, (_, k) => (k + 0.5) / n);
      const lined = (m, point, across) => across.map((g) => Array.from({ length: m + 1 }, (_, i) => { const q = point(i / m, g); return { p: q.p, n: unit(q.n) }; }));
      const uLines = lined(mu, (f, g) => at(u0 + (u1 - u0) * f, v0 + (v1 - v0) * g), extruded ? [0.5] : mids(5));
      const vLines = extruded ? [] : lined(mv, (f, g) => at(u0 + (u1 - u0) * g, v0 + (v1 - v0) * f), mids(9));
      let us = rowsAlong(mu, uLines).map((i) => u0 + ((u1 - u0) * i) / mu);
      let vs = extruded ? [v0, v1] : rowsAlong(mv, vLines).map((i) => v0 + ((v1 - v0) * i) / mv);
      // A cell of a twisted surface is no flat quad: where its two diagonals pass each other by
      // more than the tolerance, the rows through it are halved.
      for (let pass = 0; pass < 5; pass++) {
        const [nu, nv] = [us.length, vs.length];
        if ((nu - 1) * (nv - 1) * 2 > GRID_MOST) return false;
        const grid = vs.map((v) => us.map((u) => at(u, v).p));
        const [splitU, splitV] = [new Set(), new Set()];
        for (let j = 0; j + 1 < nv; j++) {
          for (let i = 0; i + 1 < nu; i++) {
            // How far apart the middles of the cell's two diagonals are: none for a flat cell.
            const [a, b] = [add(grid[j][i], grid[j + 1][i + 1]), add(grid[j][i + 1], grid[j + 1][i])];
            if (len(sub(a, b)) / 2 <= DISPLAY.tolerance) continue;
            splitU.add(i);
            splitV.add(j);
          }
        }
        if (!splitU.size) break;
        const halved = (list, split) => list.flatMap((value, i) => (split.has(i) ? [value, (value + list[i + 1]) / 2] : [value]));
        [us, vs] = [halved(us, splitU), halved(vs, splitV)];
      }
      const [nu, nv] = [us.length, vs.length];
      if ((nu - 1) * (nv - 1) * 2 > GRID_MOST) return false;
      const reversed = reversedIn(part.entry.local);
      const positions = new Float32Array(nu * nv * 3);
      const normals = new Float32Array(nu * nv * 3);
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const q = at(us[i], vs[j]);
          const n = q.n;
          const l = len(n);
          if (!(l > 1e-12)) return false; // a pole: no one normal there
          positions.set(q.p, (j * nu + i) * 3);
          normals.set(mul(n, (reversed ? -1 : 1) / l), (j * nu + i) * 3);
        }
      }
      const indices = new Uint32Array((nu - 1) * (nv - 1) * 6);
      let k = 0;
      for (let j = 0; j + 1 < nv; j++) {
        for (let i = 0; i + 1 < nu; i++) {
          const a = j * nu + i;
          indices.set(reversed ? [a, a + nu, a + 1, a + 1, a + nu, a + nu + 1] : [a, a + 1, a + nu, a + 1, a + nu + 1, a + nu], k);
          k += 6;
        }
      }
      gridsDrawn.set(name, { positions, normals, indices, reversed });
      if (gridsDrawn.size > GRIDS_KEPT) gridsDrawn.delete(gridsDrawn.keys().next().value);
      Object.assign(part.entry, { positions, normals, indices, reversed });
      made.drawn++;
      return true;
    } catch {
      return false;
    } finally {
      for (const temp of [p, du, dv, surface, face]) temp.delete();
    }
  }

  // Reads a surface over a rectangle of its parameters: the point there and its normal (not of
  // length 1). Where the surface closes to a point it has no one normal: there each line across
  // takes the normal it has a hair inside, so the triangles that meet at the point shade toward it.
  function surfaceAt(surface, [u0, u1, v0, v1], [p, du, dv]) {
    const normalAt = (u, v) => {
      surface.D1(u, v, p, du, dv);
      return cross([du.X(), du.Y(), du.Z()], [dv.X(), dv.Y(), dv.Z()]);
    };
    return (u, v) => {
      let n = normalAt(u, v);
      const q = [p.X(), p.Y(), p.Z()];
      for (const step of [1e-4, 1e-3, 1e-2]) {
        if (len(n) > 1e-9) break;
        n = normalAt(Math.min(u1, Math.max(u0, u + (u < (u0 + u1) / 2 ? 1 : -1) * (u1 - u0) * step)), Math.min(v1, Math.max(v0, v + (v < (v0 + v1) / 2 ? 1 : -1) * (v1 - v0) * step)));
      }
      return { p: q, n };
    };
  }

  // The fewest of m + 1 places along a set of lines (each { p, n } at every place, n of length 1,
  // or null where the line is off the face) that keep within the tolerances: the surface turns no
  // more than half the angle from one to the next, and sags no more than the tolerance between.
  function rowsAlong(m, set) {
    const turn = Math.cos(DISPLAY.angularTolerance / 2);
    const kept = [0];
    let from = 0;
    const within = (j) => set.every((line) => {
      // Between the two, the part of the line that is on the face.
      let [i, k] = [from, j];
      while (i < k && !line[i]) i++;
      while (k > i && !line[k]) k--;
      if (i === k) return true;
      const [a, b] = [line[i], line[k]];
      if (dot(a.n, b.n) < turn) return false;
      const chord = sub(b.p, a.p);
      const l = len(chord) || 1;
      // At every place between them: a surface that waves can be back on the chord at each quarter.
      for (let at = i + 1; at < k; at++) {
        const q = line[at];
        if (q && len(cross(sub(q.p, a.p), chord)) / l > DISPLAY.tolerance) return false;
      }
      return true;
    });
    for (let j = 1; j <= m; j++) {
      if (within(j)) continue;
      from = Math.max(from + 1, j - 1);
      kept.push(from);
      j = from;
    }
    if (kept[kept.length - 1] !== m) kept.push(m);
    return kept;
  }

  // A freeform face its neighbors cut to some other outline than a whole patch (gridFace), as a
  // round that runs into another: the kernel's triangles for it are fans and slivers, whose
  // shading shows as kinks in a surface that is smooth. Its border stays as the kernel has it, so
  // it meets the faces beside it, and the inside is filled again: with the crossings of rows of
  // the surface's own lines, set as gridFace sets them, and with the surface's normals. The
  // triangles are chosen with the rows evenly spaced, so each spans about one row each way,
  // however much closer the rows are one way than the other. False where the kernel's triangles
  // are to stay: where the border is not clear, or the surface folds too much for any rows.
  const meshArea = (p, indices) => {
    let sum = 0;
    const at = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    for (let t = 0; t < indices.length; t += 3) {
      const a = at(indices[t]);
      sum += len(cross(sub(at(indices[t + 1]), a), sub(at(indices[t + 2]), a))) / 2;
    }
    return sum;
  };
  const FREEFORM = ['BSPLINE_SURFACE', 'BEZIER_SURFACE', 'EXTRUSION_SURFACE', 'REVOLUTION_SURFACE', 'OFFSET_SURFACE'];
  const EVENED_MOST = 10000; // places where rows cross
  const evened = (entry) => { const done = evenedBy(entry, true); return done === null ? evenedBy(entry, false) === true : done; };
  function evenedBy(entry, traced) {
    const oc = r.getOC();
    const face = oc.TopoDS.Face(entry.local);
    const place = new oc.TopLoc_Location();
    const temps = [place, face]; // the face's handle too, which keeps its solid alive
    try {
      const mesh = oc.BRep_Tool.Triangulation(face, place, 0);
      if (mesh) temps.push(mesh); // a handle of its own: kept, it holds the triangles after the face is freed
      if (!mesh || !mesh.HasUVNodes() || mesh.NbNodes() * 3 !== entry.positions.length) return false;
      // The border: the sides only one triangle has, the way that triangle runs.
      const open = new Map();
      for (let t = 0; t < entry.indices.length; t += 3) {
        for (let k = 0; k < 3; k++) {
          const [a, b] = [entry.indices[t + k], entry.indices[t + ((k + 1) % 3)]];
          if (!open.delete(`${b},${a}`)) open.set(`${a},${b}`, [a, b]);
        }
      }
      const ends = [...open.values()];
      if (ends.length < 3) return false;
      const surface = new oc.BRepAdaptor_Surface(face, true);
      const held = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
      temps.push(surface, ...held);
      const spots = []; // the border's points, each { uv, p }: where the kernel has them, and between
      const known = new Map();
      for (const [a] of ends) {
        if (known.has(a)) continue;
        const q = mesh.UVNode(a + 1);
        known.set(a, spots.length);
        spots.push({ uv: [q.X(), q.Y()], p: [entry.positions[a * 3], entry.positions[a * 3 + 1], entry.positions[a * 3 + 2]] });
        q.delete();
      }
      if (ends.some(([, b]) => !known.has(b))) return false;
      // The point of the surface nearest to p, from a first guess: its parameters, and how far the
      // guess was from there on the surface. null where none is found near.
      const OFF = 0.5; // millimeters a point of the border may lie from the surface
      const nearest = (point, guess) => {
        let [u, v] = guess;
        for (let k = 0; k < 8; k++) {
          surface.D1(u, v, ...held);
          const [q, du, dv] = held.map((one) => [one.X(), one.Y(), one.Z()]);
          const off = sub(point, q);
          const [a, b, c, d, e] = [dot(du, du), dot(du, dv), dot(dv, dv), dot(off, du), dot(off, dv)];
          const det = a * c - b * b;
          if (!(det > 1e-12 * a * c)) return null;
          const [su, sv] = [(d * c - e * b) / det, (e * a - d * b) / det];
          u += su;
          v += sv;
          if (len(add(mul(du, su), mul(dv, sv))) > 1e-4) continue;
          return len(off) > OFF ? null : { uv: [u, v], moved: len(add(mul(du, u - guess[0]), mul(dv, v - guess[1]))) };
        }
        return null;
      };
      // Between two of the kernel's points the border is a straight line in space, which may run
      // in a curve over the parameters: points are put along it until it runs straight in both.
      // Toward the tip of a needle two sides so traced can cross (null): it is then tried without.
      let sides = [];
      const trace = (a, b, depth) => {
        const [from, to] = [spots[a], spots[b]];
        const way = sub(to.p, from.p);
        if (traced && depth < 6 && len(way) > 4 * DISPLAY.tolerance) {
          const along = (f) => nearest(add(from.p, mul(way, f)), [0, 1].map((k) => from.uv[k] + (to.uv[k] - from.uv[k]) * f));
          const found = [0.5, 0.25, 0.75].map(along);
          if (found[0] && found.some((one) => one && one.moved > DISPLAY.tolerance / 2)) {
            const mid = spots.length;
            spots.push({ uv: found[0].uv, p: add(from.p, mul(way, 0.5)) });
            trace(a, mid, depth + 1);
            trace(mid, b, depth + 1);
            return;
          }
        }
        sides.push([a, b]);
      };
      for (const [a, b] of ends) trace(known.get(a), known.get(b), 0);
      const twice = sides.reduce((sum, [a, b]) => sum + spots[a].uv[0] * spots[b].uv[1] - spots[b].uv[0] * spots[a].uv[1], 0);
      if (twice < 0) sides = sides.map(([a, b]) => [b, a]);
      const [u0, v0, u1, v1] = box2d(spots.map((one) => one.uv));
      if (!(u1 > u0) || !(v1 > v0)) return false;
      const at = surfaceAt(surface, [u0, u1, v0, v1], held);
      // Where a line of one u (way 0) or one v (way 1) is on the face: the border's crossings, in order.
      const crossings = (way, value) => {
        const out = [];
        for (const [a, b] of sides) {
          const [p, q] = [spots[a].uv, spots[b].uv];
          if ((p[way] > value) !== (q[way] > value)) out.push(p[1 - way] + ((value - p[way]) / (q[way] - p[way])) * (q[1 - way] - p[1 - way]));
        }
        return out.sort((a, b) => a - b);
      };
      const within = (cuts, value) => cuts.reduce((count, cut) => count + (cut < value ? 1 : 0), 0) % 2 === 1;
      const lines = (m, way, across) => Array.from({ length: across }, (_, k) => {
        const f = (k + 0.5) / across;
        const fixed = way ? v0 + (v1 - v0) * f : u0 + (u1 - u0) * f;
        const cuts = crossings(way, fixed);
        return Array.from({ length: m + 1 }, (__, i) => {
          const along = way ? u0 + ((u1 - u0) * i) / m : v0 + ((v1 - v0) * i) / m;
          if (!within(cuts, along)) return null;
          const q = way ? at(along, fixed) : at(fixed, along);
          const l = len(q.n);
          return l > 1e-12 ? { p: q.p, n: mul(q.n, 1 / l) } : null;
        });
      });
      const [mu, mv] = [surface.NbUKnots, surface.NbVKnots].map((knots) => {
        let count = 2;
        try { count = knots.call(surface); } catch { /* not a B-spline */ }
        return Math.max(96, Math.min(960, 8 * count));
      });
      let us = rowsAlong(mu, lines(mu, 1, 9)).map((i) => u0 + ((u1 - u0) * i) / mu);
      let vs = rowsAlong(mv, lines(mv, 0, 9)).map((i) => v0 + ((v1 - v0) * i) / mv);
      // Rows are halved where the surface turns more than that, or twists, within a cell.
      const turn = Math.cos(DISPLAY.angularTolerance / 2);
      const read = new Map(); // "u,v" -> { p, n } on the face, or null off it
      const gridOf = () => vs.map((v) => {
        const cuts = crossings(1, v);
        return us.map((u) => {
          const key = `${u},${v}`;
          if (!read.has(key)) {
            const q = within(cuts, u) ? at(u, v) : null;
            const l = q ? len(q.n) : 0;
            read.set(key, l > 1e-12 ? { p: q.p, n: mul(q.n, 1 / l) } : null);
          }
          return read.get(key);
        });
      });
      if (us.length * vs.length > EVENED_MOST) return false;
      let grid = gridOf();
      for (let pass = 0; pass < 4; pass++) {
        const [splitU, splitV] = [new Set(), new Set()];
        for (let j = 0; j + 1 < vs.length; j++) {
          for (let i = 0; i + 1 < us.length; i++) {
            const [a, b, c, d] = [grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1]];
            const bends = (one, other) => one && other && dot(one.n, other.n) < turn;
            if (bends(a, b) || bends(c, d)) splitU.add(i);
            if (bends(a, c) || bends(b, d)) splitV.add(j);
            if (a && b && c && d && len(sub(add(a.p, d.p), add(b.p, c.p))) / 4 > DISPLAY.tolerance) {
              splitU.add(i);
              splitV.add(j);
            }
          }
        }
        if (!splitU.size && !splitV.size) break;
        const halved = (list, split) => list.flatMap((value, i) => (split.has(i) ? [value, (value + list[i + 1]) / 2] : [value]));
        const [more, finer] = [halved(us, splitU), halved(vs, splitV)];
        if (more.length * finer.length > EVENED_MOST) break;
        [us, vs] = [more, finer];
        grid = gridOf();
      }
      // A parameter as a row number, with a fraction between rows.
      const numbered = (list, value) => {
        let [lo, hi] = [0, list.length - 1];
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (list[mid] <= value) lo = mid;
          else hi = mid;
        }
        return lo + (value - list[lo]) / (list[hi] - list[lo]);
      };
      const [flat, points, normals] = [[], [], []];
      const put = (u, v, p, n) => {
        flat.push([numbered(us, u), numbered(vs, v)]);
        points.push(p);
        normals.push(n);
        return flat.length - 1;
      };
      for (const { uv, p } of spots) {
        const q = at(...uv);
        const l = len(q.n);
        if (!(l > 1e-12)) return false;
        put(...uv, p, mul(q.n, 1 / l));
      }
      // The border is cut where it crosses a row too, on its own straight lines, which the faces
      // beside it have as well: at the point of the line nearest to where the surface has it.
      const edges = [];
      for (const [a, b] of sides) {
        const [p, q] = [spots[a].uv, spots[b].uv];
        const cuts = [];
        [us, vs].forEach((list, way) => {
          if (Math.abs(q[way] - p[way]) < 1e-9 * (list[list.length - 1] - list[0])) return;
          for (const value of list) {
            const f = (value - p[way]) / (q[way] - p[way]);
            if (f > 0.02 && f < 0.98) cuts.push(f);
          }
        });
        cuts.sort((f, g) => f - g);
        const [start, way] = [spots[a].p, sub(spots[b].p, spots[a].p)];
        let [from, last, reached] = [a, 0, 0];
        for (const f of cuts) {
          if (f - last < 0.02) continue;
          const [u, v] = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
          const one = at(u, v);
          const l = len(one.n);
          const g = dot(sub(one.p, start), way) / (dot(way, way) || 1);
          const spot = add(start, mul(way, g));
          if (!(l > 1e-12) || !(g > reached + 1e-3 && g < 0.999) || len(sub(one.p, spot)) > OFF) continue;
          const to = put(u, v, spot, mul(one.n, 1 / l));
          edges.push([from, to]);
          [from, last, reached] = [to, f, g];
        }
        edges.push([from, b]);
      }
      // Crossings of rows inside, but for those so near the border that a sliver would be left.
      const CLEAR = 0.3;
      const taken = new Set();
      for (const [a, b] of edges) {
        const [p, q] = [flat[a], flat[b]];
        for (let j = Math.ceil(Math.min(p[1], q[1]) - CLEAR); j <= Math.max(p[1], q[1]) + CLEAR; j++) {
          for (let i = Math.ceil(Math.min(p[0], q[0]) - CLEAR); i <= Math.max(p[0], q[0]) + CLEAR; i++) {
            const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
            const f = Math.max(0, Math.min(1, ((i - p[0]) * dx + (j - p[1]) * dy) / (dx * dx + dy * dy || 1)));
            if (Math.hypot(p[0] + dx * f - i, p[1] + dy * f - j) < CLEAR) taken.add(j * us.length + i);
          }
        }
      }
      grid.forEach((row, j) => row.forEach((one, i) => {
        if (one && !taken.has(j * us.length + i)) put(us[i], vs[j], one.p, one.n);
      }));
      const triangles = fillRegion(flat, edges);
      if (!triangles) return null;
      const facing = entry.reversed ? -1 : 1;
      const indices = Uint32Array.from(triangles);
      if (entry.reversed) for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
      const positions = Float32Array.from(points.flat());
      // Where the surface folds near the border, a part of the face can be lost.
      const [had, has] = [meshArea(entry.positions, entry.indices), meshArea(positions, indices)];
      if (Math.abs(has - had) > 0.02 * had) return false;
      Object.assign(entry, { positions, normals: Float32Array.from(normals.flatMap((n) => mul(n, facing))), indices });
      made.evened++;
      return true;
    } catch {
      return false;
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // Where evened can do nothing (an outline that crosses itself, a surface that folds), the
  // kernel's triangles stay and are parted instead: a side is halved, at the surface's own point
  // and normal there, where that normal is off the one the shading would have between its ends.
  // A side on the border keeps to its straight line, as the faces beside it do.
  const PARTED_MOST = 40000; // triangles
  function parted(entry) {
    const oc = r.getOC();
    const face = oc.TopoDS.Face(entry.local);
    const place = new oc.TopLoc_Location();
    const temps = [place, face]; // the face's handle too, which keeps its solid alive
    try {
      const mesh = oc.BRep_Tool.Triangulation(face, place, 0);
      if (mesh) temps.push(mesh);
      const count = entry.positions.length / 3;
      if (!mesh || !mesh.HasUVNodes() || mesh.NbNodes() !== count) return false;
      const read = (list, i) => [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]];
      const points = Array.from({ length: count }, (_, i) => {
        const q = mesh.UVNode(i + 1);
        const uv = [q.X(), q.Y()];
        q.delete();
        return { uv, p: read(entry.positions, i), n: read(entry.normals, i) };
      });
      const [u0, v0, u1, v1] = box2d(points.map((one) => one.uv));
      const surface = new oc.BRepAdaptor_Surface(face, true);
      const held = [new oc.gp_Pnt(), new oc.gp_Vec(), new oc.gp_Vec()];
      temps.push(surface, ...held);
      const at = surfaceAt(surface, [u0, u1, v0, v1], held);
      const facing = entry.reversed ? -1 : 1;
      let tris = Array.from(entry.indices);
      const near = Math.cos(DISPLAY.angularTolerance / 8);
      for (let pass = 0; pass < 4; pass++) {
        const name = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`);
        const uses = new Map();
        for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) { const side = name(tris[t + k], tris[t + ((k + 1) % 3)]); uses.set(side, (uses.get(side) || 0) + 1); }
        const middles = new Map();
        for (const [side, times] of uses) {
          const [a, b] = side.split(',').map((i) => points[i]);
          const chord = mul(add(a.p, b.p), 0.5);
          if (len(sub(a.p, b.p)) < DISPLAY.tolerance) continue;
          const uv = [(a.uv[0] + b.uv[0]) / 2, (a.uv[1] + b.uv[1]) / 2];
          const q = at(...uv);
          const l = len(q.n);
          const blend = add(a.n, b.n);
          if (!(l > 1e-12)) continue;
          const n = mul(q.n, facing / l);
          if (dot(n, blend) >= near * len(blend) && (times === 1 || len(sub(q.p, chord)) <= DISPLAY.tolerance)) continue;
          middles.set(side, points.length);
          points.push({ uv, p: times === 1 ? chord : q.p, n });
        }
        if (!middles.size) break;
        const out = [];
        for (let t = 0; t < tris.length; t += 3) {
          // Turned so that the sides halved come first: one, two or all three.
          let [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]];
          let [x, y, z] = [middles.get(name(a, b)), middles.get(name(b, c)), middles.get(name(c, a))];
          for (let k = 0; k < 2 && (x === undefined ? y !== undefined || z !== undefined : z !== undefined && y === undefined); k++) [a, b, c, x, y, z] = [b, c, a, y, z, x];
          if (x === undefined) out.push(a, b, c);
          else if (y === undefined) out.push(a, x, c, x, b, c);
          else if (z === undefined) out.push(x, b, y, a, x, y, a, y, c);
          else out.push(a, x, z, x, b, y, z, y, c, x, y, z);
        }
        tris = out;
        if (tris.length / 3 > PARTED_MOST) break;
      }
      Object.assign(entry, { positions: Float32Array.from(points.flatMap((one) => one.p)), normals: Float32Array.from(points.flatMap((one) => one.n)), indices: Uint32Array.from(tris) });
    } catch { /* the kernel's triangles stay as they are */
    } finally {
      for (const temp of temps) temp.delete();
    }
    return false; // a point without one normal is still to be split (splitPoles)
  }

  // How many knots the curve an extrusion surface pulls straight has: 1 where it is no B-spline.
  function basisKnots(surface) {
    const oc = r.getOC();
    const handle = surface.BasisCurve();
    try {
      const curve = handle.get ? handle.get() : handle;
      return curve.GetType() === oc.GeomAbs_CurveType.GeomAbs_BSplineCurve ? curve.NbKnots() : 1;
    } finally {
      handle.delete();
    }
  }

  // A shape's faces, each with the triangles kept for it, where it is and which way it faces.
  // hint: the sweep the shape is, where it is one, { sweep, rel, grown }: rel is where the sweep
  // is from where the shape is, and grown how many times the size it was made.
  function partsOf(shape, used, hint = null) {
    const drawn = hint && { ...hint, frame: oneAfter(placeOf(shape.wrapped), hint.rel) };
    const parts = shape.faces.map((face) => {
      const entry = entryFor(faceCache, face.wrapped);
      used.add(entry);
      return { face, entry, at: placeOf(face.wrapped), reversed: reversedIn(face.wrapped) };
    });
    // A set, not a list looked through for each face: an imported solid has thousands of them.
    const rest = new Set();
    for (const part of parts) {
      if (part.entry.positions || rest.has(part.entry)) continue;
      if (drawn && drawFace(part, drawn, used)) continue;
      if (!gridFace(part)) rest.add(part.entry);
    }
    triangulate([...rest], used);
    return parts;
  }

  // The box round a face's triangles where the face is now, and how far the face itself reaches
  // along a direction there.
  function meshBox({ entry, at }) {
    const p = entry.positions;
    const box = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let i = 0; i < p.length; i += 3) {
      const point = at ? movedPoint(at, [p[i], p[i + 1], p[i + 2]]) : [p[i], p[i + 1], p[i + 2]];
      for (let c = 0; c < 3; c++) {
        if (point[c] < box[0][c]) box[0][c] = point[c];
        if (point[c] > box[1][c]) box[1][c] = point[c];
      }
    }
    return box;
  }
  function reachFrom({ entry, at }, way) {
    if (!at) return entry.reach(way);
    return entry.reach(turnedWay(wayBack(at), way)) + way[0] * at[3] + way[1] * at[7] + way[2] * at[11];
  }

  function meshOf(key, hint = null) {
    const used = new Set();
    try {
      const mesh = meshWith(key, hint, used);
      for (const entry of used) entry.refs++;
      return mesh;
    } catch (error) {
      for (const entry of used) if (!entry.refs) forget(entry);
      throw error;
    }
  }

  function meshWith(key, hint, used) {
    const shape = get(key);
    const parts = partsOf(shape, used, hint);
    const faces = parts.map((part) => part.face);
    const edges = shape.edges;

    let [points, corners] = [0, 0];
    for (const { entry } of parts) {
      points += entry.positions.length;
      corners += entry.indices.length;
    }
    const positions = new Float32Array(points);
    const normals = new Float32Array(points);
    const indices = new Uint32Array(corners);
    const faceGroups = new Uint32Array(faces.length * 2);
    const facePlanar = new Uint8Array(faces.length);
    let hasSplineSurface = false;
    let [pi, ii] = [0, 0];
    parts.forEach(({ face, entry, at, reversed }, f) => {
      const type = String(face.geomType);
      facePlanar[f] = type === 'PLANE' ? 1 : 0;
      if (type === 'BSPLINE_SURFACE') hasSplineSurface = true;
      faceGroups[f * 2] = ii;
      faceGroups[f * 2 + 1] = entry.indices.length;
      const flip = reversed !== entry.reversed;
      const [p, n] = [entry.positions, entry.normals];
      if (!at && !flip) {
        positions.set(p, pi);
        normals.set(n, pi);
      } else {
        for (let i = 0; i < p.length; i += 3) {
          positions.set(movedPoint(at, [p[i], p[i + 1], p[i + 2]]), pi + i);
          normals.set(mul(turnedWay(at, [n[i], n[i + 1], n[i + 2]]), flip ? -1 : 1), pi + i);
        }
      }
      const base = pi / 3;
      for (let i = 0; i < entry.indices.length; i += 3) {
        indices[ii + i] = entry.indices[i] + base;
        indices[ii + i + 1] = entry.indices[i + (flip ? 2 : 1)] + base;
        indices[ii + i + 2] = entry.indices[i + (flip ? 1 : 2)] + base;
      }
      pi += p.length;
      ii += entry.indices.length;
    });

    // Each edge as a run of line segments: its points in pairs.
    const lines = [];
    const edgeGroups = new Uint32Array(edges.length * 2);
    const byHash = new Map();
    edges.forEach((edge, i) => {
      const hash = edge.hashCode;
      if (!byHash.has(hash)) byHash.set(hash, []);
      byHash.get(hash).push(i);
      const { points: pts } = edgeEntry(edge.wrapped, used);
      if (pts.length < 2) return;
      const at = placeOf(edge.wrapped);
      edgeGroups[i * 2] = lines.length / 3;
      edgeGroups[i * 2 + 1] = (pts.length - 1) * 2;
      let last = movedPoint(at, pts[0]);
      for (let k = 1; k < pts.length; k++) {
        const next = movedPoint(at, pts[k]);
        lines.push(...last, ...next);
        last = next;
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
    // A face cannot wrap round more than once, so where a coil is merged with a post the post's side
    // is cut into a face for each turn, which meet along the old seam. An edge between two faces
    // of one round surface is a seam too: it is marked as one, with no face on its other side.
    const rounds = new Map();
    const roundAt = (fi) => {
      if (!rounds.has(fi)) rounds.set(fi, roundOf(faces[fi]));
      return rounds.get(fi);
    };
    for (let ei = 0; ei < edges.length; ei++) {
      const [a, b] = [edgeFaces[ei * 2], edgeFaces[ei * 2 + 1]];
      if (b !== -1 && (sameRound(roundAt(a), roundAt(b)) || smoothJoin(edges[ei], faces[a], faces[b]))) edgeFaces[ei * 2 + 1] = -1;
    }

    const bounds = exactBox(shape, parts).map(rounded);
    const volume = volumeOf(shape, faces, positions, indices);
    shown.set(key, { entries: [...used], bounds, hint, volume });
    const mesh = {
      key,
      positions,
      normals,
      indices,
      faceGroups,
      facePlanar,
      hasSplineSurface,
      edgeLines: new Float32Array(lines),
      edgeGroups,
      edgeFaces,
      bbox: [...bounds[0], ...bounds[1]],
      volume: Math.abs(volume)
    };
    return {
      result: mesh,
      transfer: [mesh.positions.buffer, mesh.normals.buffer, mesh.indices.buffer, mesh.faceGroups.buffer, mesh.facePlanar.buffer,
        mesh.edgeLines.buffer, mesh.edgeGroups.buffer, mesh.edgeFaces.buffer]
    };
  }

  const ROUND_KINDS = ['CYLINDRE', 'CONE', 'SPHERE'];
  // Two curved faces (as a threaded rod's turns) that carry on into each other with no crease
  // where they meet: the edge between them is a seam too.
  function smoothJoin(edge, a, b) {
    if (String(a.geomType) !== 'BSPLINE_SURFACE' || String(b.geomType) !== 'BSPLINE_SURFACE') return false;
    return dot(unit(normalBeside(edge, a)), unit(normalBeside(edge, b))) > 1 - 1e-4;
  }
  // A face's normal halfway along one of its edges, found from where the edge runs on the face:
  // looking for the face's point nearest a point in space takes a hundred times longer.
  function normalBeside(edge, face) {
    const oc = r.getOC();
    const [one, on] = [oc.TopoDS.Edge(edge.wrapped), oc.TopoDS.Face(face.wrapped)];
    const curve = new oc.BRepAdaptor_Curve2d(one, on);
    const props = new oc.BRepGProp_Face(face.wrapped, false);
    const [p, n] = [new oc.gp_Pnt(), new oc.gp_Vec()];
    try {
      const uv = curve.Value((curve.FirstParameter() + curve.LastParameter()) / 2);
      props.Normal(uv.X(), uv.Y(), p, n);
      uv.delete();
      return [n.X(), n.Y(), n.Z()];
    } finally {
      for (const temp of [curve, props, p, n, one, on]) temp.delete();
    }
  }

  // The round surface a face lies on, { kind, at, dir, size } (a cylinder's axis and radius, a
  // cone's apex, axis and half angle, a sphere's center and radius), or null for any other face.
  function roundOf(face) {
    const kind = String(face.geomType);
    if (!ROUND_KINDS.includes(kind)) return null;
    const temps = []; // OpenCascade values made along the way, deleted at the end
    const kept = (value) => { temps.push(value); return value; };
    const point = (p) => [p.X(), p.Y(), p.Z()];
    try {
      const surface = kept(new (r.getOC().BRepAdaptor_Surface)(face.wrapped, true));
      if (kind === 'SPHERE') {
        const ball = kept(surface.Sphere());
        return { kind, at: point(kept(ball.Location())), dir: null, size: ball.Radius() };
      }
      const round = kept(kind === 'CONE' ? surface.Cone() : surface.Cylinder());
      const axis = kept(round.Axis());
      return { kind, at: point(kept(kind === 'CONE' ? round.Apex() : axis.Location())), dir: point(kept(axis.Direction())), size: kind === 'CONE' ? round.SemiAngle() : round.Radius() };
    } catch {
      return null;
    } finally {
      for (const temp of temps) temp.delete();
    }
  }

  // Whether the sides that meet a flat face are twisted: where they meet it, they lean out over the
  // way in at some places and back from it at others, as the sides of a solid do that turns as it
  // rises (a twisted box, a face pulled out with a twist, a twisted loft), or of a loft from a square
  // to a circle that reaches past its sides. A push straight in from
  // such a face leaves a fin wherever a side leans out, and nothing of use. Only sides that are
  // neither flat nor round count: a cylinder cut on the slant leans both ways too, and its end is
  // pushed in cleanly enough. Read from the display mesh (positions, normals, indices, faceGroups).
  const TWIST_LEAN = 0.03; // of a unit normal, along the push: under two degrees is no lean
  function twistedBeside(shape, mesh, face, n) {
    // A spring's wire meets its cut end on the slant, as a round bar does: no twist of this kind.
    if (!mesh.normals || shown.get(mesh.key)?.hint?.sweep) return false;
    const { positions: p, normals: q, indices, faceGroups } = mesh;
    const along = (a, i) => a[3 * i] * n[0] + a[3 * i + 1] * n[1] + a[3 * i + 2] * n[2];
    const level = along(p, indices[faceGroups[face * 2]]);
    let [low, high] = [0, 0];
    shape.faces.forEach((side, f) => {
      if (f === face || !/^(BSPLINE|BEZIER|OTHER|OFFSET)_SURFACE$/.test(String(side.geomType))) return;
      const [start, count] = [faceGroups[f * 2], faceGroups[f * 2 + 1]];
      for (let i = start; i < start + count; i++) {
        if (Math.abs(along(p, indices[i]) - level) > 1e-3) continue;
        const lean = along(q, indices[i]);
        low = Math.min(low, lean);
        high = Math.max(high, lean);
      }
    });
    return low < -TWIST_LEAN && high > TWIST_LEAN;
  }

  // The display mesh can make a straight side look tilted where curved rims were sampled
  // independently. The exact extrusion direction tells us a ray along it cannot leave there.
  function sidesParallelTo(shape, n) {
    const parallel = new Set();
    const oc = r.getOC();
    shape.faces.forEach((face, i) => {
      const kind = String(face.geomType);
      if (kind !== 'CYLINDRE' && kind !== 'EXTRUSION_SURFACE') return;
      const surface = new oc.BRepAdaptor_Surface(face.wrapped, true);
      const cylinder = kind === 'CYLINDRE' ? surface.Cylinder() : null;
      const axis = cylinder?.Axis();
      const dir = axis ? axis.Direction() : surface.Direction();
      try {
        if (len(cross(n, [dir.X(), dir.Y(), dir.Z()])) < TIGHT) parallel.add(i);
      } finally {
        dir.delete();
        axis?.delete();
        cylinder?.delete();
        surface.delete();
      }
    });
    return parallel;
  }

  // How far a flat face's sides run straight back from it, along -n, so the face's own prism
  // fills that stretch exactly: to a floor, a flat face across n (the far side, or the top of what
  // the solid stands on), or to where the straight sides all begin (a rod's end, pulled out from
  // the thread). Measured on the display triangles, as straightBehind does. Only where a side is a
  // drawn outline's curve swept along n (a freehand, ellipse or thread-shaped side), which a fuse
  // cannot join to the new piece of a pull. 0 where anything else (a rounding, a hole) comes
  // first and the sides run on past it: a cut that just touches it is not reliable. With it, the
  // area of the face's own triangles, which the solid's display volume is measured on.
  function straightRun(key, base, face, n) {
    // Only the piece the face is on counts: the other letters of a word are pieces of their own.
    const solids = base.solids;
    const own = solids.length > 1 ? solids.find((solid) => solid.faces.some((f) => f.isSame(base.faces[face]))) : null;
    const mine = own ? new Set(base.faces.flatMap((f, i) => (own.faces.some((g) => g.isSame(f)) ? [i] : []))) : null;
    const parallel = new Set([...sidesParallelTo(base, n)].filter((i) => !mine || mine.has(i)));
    if (![...parallel].some((i) => String(base.faces[i].geomType) === 'EXTRUSION_SURFACE')) return null;
    const across = (f) => {
      if (String(f.geomType) !== 'PLANE') return null;
      const [x, y, z] = tuple(f.normalAt());
      return x * n[0] + y * n[1] + z * n[2];
    };
    const used = new Set();
    try {
      const parts = partsOf(base, used, shown.get(key)?.hint);
      const reach = (i, pick) => {
        const { entry, at } = parts[i];
        const p = entry.positions;
        let out = pick === Math.max ? -Infinity : Infinity;
        for (let j = 0; j < p.length; j += 3) {
          const q = at ? movedPoint(at, [p[j], p[j + 1], p[j + 2]]) : [p[j], p[j + 1], p[j + 2]];
          out = pick(out, n[0] * q[0] + n[1] * q[1] + n[2] * q[2]);
        }
        return out;
      };
      const top = (i) => reach(i, Math.max);
      const level = top(face);
      let run = Infinity;
      let floor = true;
      for (let i = 0; i < parts.length; i++) {
        if (i === face || parallel.has(i) || (mine && !mine.has(i))) continue;
        const way = across(base.faces[i]);
        // A flat side along n changes nothing across the face either.
        if (way !== null && Math.abs(way) < TIGHT) continue;
        const gap = level - top(i);
        const flat = way !== null && Math.abs(way) > 1 - TIGHT;
        if (gap < run - TIGHT) [run, floor] = [gap, flat];
        else if (gap < run + TIGHT) floor &&= flat;
      }
      if (!Number.isFinite(run) || run <= TIGHT) return null;
      // The straight sides begin where the run ends: the face was pulled out there before. A round
      // side (a hole through) may run on, since its pieces join up again.
      const curved = [...parallel].filter((i) => String(base.faces[i].geomType) === 'EXTRUSION_SURFACE');
      const begun = () => curved.every((i) => reach(i, Math.min) >= level - run - 1e-4);
      if (!(floor || begun())) return null;
      const { positions: p, indices: t } = parts[face].entry;
      let area = 0;
      for (let j = 0; j < t.length; j += 3) {
        const [a, b, c] = [t[j], t[j + 1], t[j + 2]].map((v) => [p[3 * v], p[3 * v + 1], p[3 * v + 2]]);
        area += len(cross(sub(b, a), sub(c, a))) / 2;
      }
      return { run, area };
    } finally {
      for (const entry of used) if (!entry.refs) forget(entry);
    }
  }

  // A pull of a face with straight sides, made as one prism from their floor, so each side stays
  // one face: a new piece fused on would keep a seam where the face was, one more each pull. Null
  // where there is no such run, or the result is not the solid plus the pull: the pull is then
  // fused on as before.
  function pulledStraight(key, base, face, n, dist, along) {
    let made = null;
    try {
      const straight = straightRun(key, base, face, n);
      if (!straight) return null;
      const { run, area } = straight;
      if (run + dist <= TIGHT) return null;
      const cap = base.faces[face];
      const prism = prismOn(cap.clone().translate([-run * n[0], -run * n[1], -run * n[2]]), along(run + dist));
      // A solid that is all the face's own prism (a gear) needs no cut and no merge.
      const own = facePrism(cap, along(-run));
      const size = r.measureVolume(base);
      const all = Math.abs(r.measureVolume(own) - size) < 1e-7 * size;
      if (dist < 0 && !all) return null;
      const rest = all ? null : base.cut(own);
      made = emit(rest && rest.solids.length ? rest.fuse(prism) : prism);
      // Both volumes are the display triangles', so the new piece is measured on the face's
      // triangles too. A curved outline's sides are cut into triangles a little differently from
      // the face (text's by under 1%), so 1% of the prism is allowed besides: a pull lost or
      // made twice is out by all of it.
      const want = Math.abs(shown.get(key).volume) + area * dist;
      if (Math.abs(made.result.volume - want) <= 2e-3 * want + 0.01 * area * (run + dist)) return made;
    } catch {
      // Fused on as before.
    }
    if (made) drop([made.result.key]);
    return null;
  }

  // A twisted piece pulled out of a face put on by sewing its other faces to the solid's, in place
  // of the face: the kernel's fuse works out how every pair of winding sides meets, which took 34 s
  // for a gear of 40 teeth, though the piece meets the solid nowhere but in the outline they share.
  // Null where it may (something of the solid stands in front of the face, within the piece's
  // box), for a solid of several pieces or with a cavity (which do not sew into one shell), and
  // where the result is not in good order:
  // the piece is then fused on.
  const SEWN_FACES = 15; // a piece with fewer is fused on as quickly
  function sewnOn(key, base, face, n, tool, least = SEWN_FACES) {
    const [solid, more] = base.solids;
    if (more || !solid || tool.faces.length < least) return null;
    const level = dot(tuple(base.faces[face].center), n);
    const [low, high] = boundsOf(tool);
    const mesh = shown.get(key);
    if (!mesh) return null;
    const used = new Set();
    try {
      for (const { entry, at } of partsOf(base, used, mesh.hint)) {
        const p = entry.positions;
        const t = entry.indices;
        for (let i = 0; i < t.length; i += 3) {
          const tri = [0, 1, 2].map((k) => {
            const q = [p[3 * t[i + k]], p[3 * t[i + k] + 1], p[3 * t[i + k] + 2]];
            return at ? movedPoint(at, q) : q;
          });
          if (tri.every((q) => dot(q, n) < level + 1e-4)) continue;
          if ([0, 1, 2].every((k) => Math.min(...tri.map((q) => q[k])) <= high[k] + 1e-4 && Math.max(...tri.map((q) => q[k])) >= low[k] - 1e-4)) return null;
        }
      }
      const far = tool.faces.filter((f) => String(f.geomType) !== 'PLANE' || Math.abs(dot(tuple(f.center), n) - level) > 1e-5);
      if (far.length !== tool.faces.length - 1) return null;
      const made = tidied(r, solidOfShells([sewnShell([...base.faces.filter((_, i) => i !== face), ...far])]));
      const want = r.measureVolume(base) + r.measureVolume(tool);
      return isValid(made) && Math.abs(r.measureVolume(made) - want) < 1e-5 * want ? made : null;
    } catch {
      return null;
    } finally {
      for (const entry of used) if (!entry.refs) forget(entry);
    }
  }

  // The exact outward normal of a flat face, for n read from its display mesh. That is single
  // precision, a few 1e-7 off: a face pushed in along it is cut by a prism whose sides run a
  // hair off the solid's own (a turned cylinder's end), which leaves a mess of slivers.
  function exactNormal(face, n) {
    if (String(face.geomType) !== 'PLANE') return n;
    const exact = unit(tuple(face.normalAt()));
    const way = dot(exact, n);
    return Math.abs(way) > 1 - 1e-4 ? mul(exact, Math.sign(way)) : n;
  }

  // Whether two faces lie on one round surface: for a cylinder, the same radius about one line.
  function sameRound(a, b) {
    if (!a || !b || a.kind !== b.kind || Math.abs(a.size - b.size) > 1e-6 * Math.max(1, Math.abs(a.size))) return false;
    if (!a.dir) return len(sub(a.at, b.at)) < 1e-6;
    if (len(cross(a.dir, b.dir)) > 1e-7) return false;
    if (a.kind === 'CONE') return dot(a.dir, b.dir) > 0 && len(sub(a.at, b.at)) < 1e-6;
    return len(cross(sub(b.at, a.at), a.dir)) < 1e-6;
  }

  // Shapes whose keys never reach the app are freed here, as it cannot free them.
  function drop(keys) {
    for (const key of keys) {
      const shape = shapes.get(key);
      shapes.delete(key);
      release(key);
      try { if (shape) shape.delete(); } catch { /* already released */ }
    }
  }

  // hint: the sweep the shape is, where it is one (see partsOf).
  function emit(shape, hint = null) {
    const key = nextKey++;
    shapes.set(key, tidy(shape));
    try {
      return meshOf(key, hint);
    } catch (error) {
      drop([key]);
      throw error;
    }
  }

  // How much a pull (dist > 0) adds or a push takes away, read off the display triangles: rays from
  // points spread over the face, along the pull, and how much of each lies in the solid.
  const PULL_RAYS = 200;
  function pullEstimate(key, shape, face, n, dist) {
    const used = new Set();
    try {
      const parts = partsOf(shape, used, shown.get(key)?.hint);
      const [u, v] = acrossOf(n);
      const tris = []; // flattened: the corners across the pull (x, y) and along it (h)
      let own = [];
      parts.forEach(({ entry, at }, f) => {
        const { positions: p, indices: t } = entry;
        for (let i = 0; i < t.length; i += 3) {
          const tri = [0, 1, 2].flatMap((k) => {
            const j = 3 * t[i + k];
            const q = at ? movedPoint(at, [p[j], p[j + 1], p[j + 2]]) : [p[j], p[j + 1], p[j + 2]];
            return [dot(q, u), dot(q, v), dot(q, n)];
          });
          const twice = (tri[3] - tri[0]) * (tri[7] - tri[1]) - (tri[6] - tri[0]) * (tri[4] - tri[1]);
          if (f === face) own.push([tri, Math.abs(twice) / 2]);
          else if (Math.abs(twice) > 1e-12) tris.push([tri, twice]);
        }
      });
      const area = own.reduce((sum, [, one]) => sum + one, 0);
      if (!(area > 0)) return null;
      let inIt = 0;
      const ends = [];
      let [k, past] = [0, 0];
      for (let i = 0; i < PULL_RAYS; i++) {
        const want = ((i + 0.5) / PULL_RAYS) * area;
        while (k < own.length - 1 && past + own[k][1] < want) past += own[k++][1];
        let [a, b] = [(i * 0.7548776662466927 + 0.31) % 1, (i * 0.5698402909980532 + 0.17) % 1];
        if (a + b > 1) [a, b] = [1 - a, 1 - b];
        const t = own[k][0];
        const x = t[0] + a * (t[3] - t[0]) + b * (t[6] - t[0]);
        const y = t[1] + a * (t[4] - t[1]) + b * (t[7] - t[1]);
        const level = t[2] + a * (t[5] - t[2]) + b * (t[8] - t[2]);
        ends.length = 0;
        for (const [q, twice] of tris) {
          const e = ((q[3] - x) * (q[7] - y) - (q[6] - x) * (q[4] - y)) / twice;
          if (e < 0) continue;
          const g = ((q[6] - x) * (q[1] - y) - (q[0] - x) * (q[7] - y)) / twice;
          if (g < 0 || e + g > 1) continue;
          const h = (e * q[2] + g * q[5] + (1 - e - g) * q[8] - level) * (dist > 0 ? 1 : -1);
          if (h > 1e-6) ends.push(h);
        }
        ends.sort((one, other) => one - other);
        const far = Math.abs(dist);
        let inside = dist < 0; // behind its face a solid is solid, before it is not
        let from = 0;
        for (const h of [...ends, Infinity]) {
          const to = Math.min(h, far);
          if (inside) inIt += to - from;
          if (h >= far) break;
          inside = !inside;
          from = to;
        }
      }
      inIt *= area / PULL_RAYS;
      return { change: dist > 0 ? area * dist - inIt : -inIt, most: area * Math.abs(dist), area };
    } finally {
      for (const entry of used) if (!entry.refs) forget(entry);
    }
  }

  // What a pull or push makes, by the first way whose result is sound and changes the volume by what the triangles say.
  function pulledRight(key, base, face, n, dist, tool) {
    const joined = (one, solid = base) => (dist > 0 ? solid.fuse(one) : solid.cut(one));
    if (base.faces.every((one) => String(one.geomType) === 'PLANE')) return pulledInto(key, dist, joined(tool));
    const was = weighed(base);
    const guess = pullEstimate(key, base, face, n, dist);
    const slack = guess && Math.max(0.04 * guess.most, 0.02 * guess.area, 1e-4 * was);
    const lap = dist > 0 ? -FACE_LAP : FACE_LAP;
    // The face a thousandth wider about its middle, and begun a hair off it: the piece's sides then
    // run nowhere along the solid's own, which is what the kernel cannot tell apart.
    const middle = tuple(base.faces[face].center);
    // On a copy: a try that fails can spoil the solid for the next one.
    const copy = () => r.deserializeShape(base.serialize());
    const wider = (by) => joined(prismOn(base.faces[face].clone().scale(1 + by, middle).translate(mul(n, lap)), mul(n, dist - lap), true), copy());
    const ways = [() => joined(tool), () => wider(1e-3), () => wider(3e-3), () => wider(2e-4)];
    // Pushed in beside a curved side that leans, the face's own prism can keep the kernel busy for
    // minutes, which nothing can stop here: it comes last.
    const rim = base.faces[face].edges;
    const straight = sidesParallelTo(base, n);
    const leans = base.faces.some((one, f) => f !== face && !straight.has(f) && String(one.geomType) !== 'PLANE' && one.edges.some((edge) => rim.some((own) => own.isSame(edge))));
    if (dist < 0 && leans) ways.push(ways.shift());
    const until = performance.now() + 3000;
    for (const [k, way] of ways.entries()) {
      if (k > 1 && performance.now() > until) break;
      try {
        const out = way();
        if (guess && Math.abs(weighed(out) - was - guess.change) > slack) continue;
        if (!passed.has(out) && !isValid(out)) continue;
        const made = pulledInto(key, dist, out);
        // Now and then the solid is right and its triangles are not: they are what is seen and printed.
        // A face too thin to draw (the ledge the wider piece can leave) would fail the operation (allDrawn).
        const bare = made.result.faceGroups.some((count, i) => i % 2 && !count);
        if (!bare && (!guess || Math.abs(shown.get(made.result.key).volume - was - guess.change) <= slack + 0.01 * was)) return made;
        drop([made.result.key]);
      } catch { /* the next way */ }
    }
    throw new Error(guess && dist < 0 && was + guess.change <= slack ? 'EMPTY' : 'FAILED'); // EMPTY: all of it pushed away
  }

  // What a pull out of a solid, or a push into it, made of it. It has failed where a pull left much
  // less than there was, or a push took nothing away.
  function pulledInto(key, dist, shape) {
    const before = shown.get(key)?.volume;
    const out = emit(shape);
    const now = shown.get(out.result.key).volume;
    // The volumes known are those of the triangles shown. Where they say a push took nothing, the
    // solids' own are asked, as a cut is (solidsBool).
    const idle = () => {
      const was = r.measureVolume(get(key));
      return !(was - r.measureVolume(get(out.result.key)) > was * 1e-11); // a tiny letter in a big block is something
    };
    if (before > 0 && (dist > 0 ? now < before * 0.95 : now > before * (1 - 1e-6) && idle())) {
      drop([out.result.key]);
      throw new Error('FAILED');
    }
    return out;
  }

  // Several shapes at once: their display meshes, in order.
  // A shape that is another (key) in a new place, kept as place and load make it. It shows the
  // same faces and edges, so it holds on to what is kept for them, and to its volume, which a pull
  // with straight sides is checked against (see pulledStraight). Slid along (slid: by how much),
  // its box slides with it; turned (slid null), the box is measured again. Gives { key, bbox }.
  function standsMoved(shape, key, slid) {
    const next = nextKey++;
    shapes.set(next, shape);
    const held = shown.get(key);
    const used = new Set(held ? held.entries : []);
    let bounds;
    try {
      if (!held) bounds = boundsOf(shape);
      else if (slid) bounds = held.bounds.map((corner) => rounded(add(corner, slid)));
      else bounds = exactBox(shape, partsOf(shape, used)).map(rounded);
    } catch (error) {
      for (const entry of used) if (!entry.refs) forget(entry);
      drop([next]);
      throw error;
    }
    if (held) {
      for (const entry of used) entry.refs++;
      shown.set(next, { entries: [...used], bounds, hint: held.hint, volume: held.volume });
    }
    return { key: next, bbox: [...bounds[0], ...bounds[1]] };
  }

  // The move that takes a shape placed by one matrix (rows of 3 by 4, as placeOf gives) to where
  // another places it, as rows: b after a undone. Null unless it is a turn and a slide alone (a
  // mirror or a change of size is no place a copy could stand in).
  function moveBetween(a, b) {
    const rigid = (m) => {
      const cols = [0, 1, 2].map((j) => [m[j], m[4 + j], m[8 + j]]);
      return cols.every((c, j) => Math.abs(len(c) - 1) < 1e-9 && Math.abs(dot(c, cols[(j + 1) % 3])) < 1e-9) && dot(cross(cols[0], cols[1]), cols[2]) > 0;
    };
    if (!rigid(a) || !rigid(b)) return null;
    // A turn's inverse is it turned over: b's turn after a's undone, then what is left to slide.
    const out = [];
    for (let i = 0; i < 3; i++) {
      const row = [0, 1, 2].map((j) => b[4 * i] * a[4 * j] + b[4 * i + 1] * a[4 * j + 1] + b[4 * i + 2] * a[4 * j + 2]);
      out.push(...row, b[4 * i + 3] - (row[0] * a[3] + row[1] * a[7] + row[2] * a[11]));
    }
    return out;
  }

  // A short name for a long text: two hashes and its length. Texts of a megabyte are compared by
  // it, not kept.
  function digest(text) {
    let [h1, h2] = [0x811c9dc5, 0x1b873593];
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193);
      h2 = Math.imul(h2 + c, 0x85ebca6b) ^ (h2 >>> 13);
    }
    return `${text.length}:${h1 >>> 0}:${h2 >>> 0}`;
  }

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
    const name = `/import-${nextKey}.stl`;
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

  // ---------- Operations ----------

  const ops = {
    ping: () => ({ result: true }),

    // Use the same display triangles the user picked, including a moved body's placement.
    wallBehind({ key, mesh, face, n, straightCap }) {
      // Sides running along the rays are never a way out, but a ray from near the rim can graze
      // their display triangles (a freehand outline's side is tilted a little at the top), which
      // would read as a thin wall and an uneven far side.
      const parallel = sidesParallelTo(get(key), n);
      const { wall, deepest } = wallDepths(mesh, face, n, parallel);
      const straight = straightCap && parallel.size ? straightBehind(mesh, face, n, parallel) : 0;
      return { result: { wall, deepest, straight, twisted: twistedBeside(get(key), { ...mesh, key }, face, n) } };
    },

    // How far one solid can slide along an axis (0, 1 or 2; way 1 up it, -1 down) before its faces
    // (mine) meet another's (theirs), as the surfaces are and not as they are drawn; null where that
    // is not found, or is further than most. Each step goes as far as the two are from each other,
    // or as far as two flat faces there would let them go.
    slideGap({ key, other, mine, theirs, axis, way, most }) {
      const oc = r.getOC();
      const faces = (of, list) => {
        const all = get(of).faces;
        return compoundOf(list.map((face) => r.cast(all[face].wrapped)));
      };
      const [a, b] = [faces(key, mine), faces(other, theirs)];
      // Their distance with the first moved x along the axis, and how straight the way between them runs along it.
      const apart = (x) => {
        const gauge = new oc.BRepExtrema_DistShapeShape();
        const t = [0, 0, 0];
        t[axis] = way * x;
        const at = relocated(a, [{ t }]);
        try {
          gauge.LoadS1(at.wrapped);
          gauge.LoadS2(b.wrapped);
          if (!gauge.Perform() || !gauge.IsDone() || gauge.NbSolution() < 1) return null;
          const d = gauge.Value();
          if (d < 1e-7) return { d: 0, along: 0 };
          const [p, q] = [spares.spare(gauge.PointOnShape1(1)), spares.spare(gauge.PointOnShape2(1))];
          const name = 'XYZ'[axis];
          return { d, along: (way * (q[name]() - p[name]())) / d };
        } finally {
          at.delete();
          gauge.delete();
        }
      };
      try {
        let x = 0;
        let now = apart(0);
        if (!now || now.d === 0) return { result: null };
        for (let tries = 0; tries < 60; tries++) {
          const leap = now.along > 0.05 ? now.d / now.along : now.d;
          let to = x + leap;
          let next = apart(to);
          if (!next) return { result: null };
          // A leap that ends in touch may have gone past it, into the other: it has where the two
          // touch a little before as well.
          if (next.d === 0 && leap > now.d + 1e-7) {
            const before = apart(to - 1e-5);
            if (!before || before.d === 0) {
              to = x + now.d;
              next = apart(to);
              if (!next) return { result: null };
            }
          }
          if (to > most) return { result: null };
          if (next.d === 0 || to - x < 1e-7) return { result: to };
          [x, now] = [to, next];
        }
        return { result: null };
      } finally {
        a.delete();
        b.delete();
      }
    },

    // A primitive in its home pose, then placed by the steps.
    prim({ kind, p, steps = [] }) {
      if (kind === 'lowpoly' && p.only && p.detail !== 0) {
        const told = {};
        const part = lowPolyOf(p, told);
        const out = emit(steps.length ? transformed(part, steps) : part);
        Object.assign(out.result, told);
        return out;
      }
      const home = primitive(kind, p);
      const sweep = steps.every((step) => step.t || step.r) ? swept : null;
      if (!sweep && swept && swept.unweighed) firm(home);
      swept = null;
      // The sweep is where the solid was made, and goes where the solid's location does.
      const hint = sweep && { sweep, rel: null };
      if (!sweep || !sweep.unweighed) return emit(steps.length ? (sweep ? relocated(home, steps) : transformed(home, steps)) : home, hint);
      const out = emit(steps.length ? relocated(home, steps) : home, hint);
      if (!(shown.get(out.result.key).volume > TIGHT)) {
        drop([out.result.key]);
        throw new Error('FAILED');
      }
      return out;
    },

    // Pull a flat drawing into a solid. With a host body, pulling out adds to it and pushing in cuts it.
    extrude({ profile, plane, dist, host, wall, taper, twist, wrap = null }) {
      if (wrap) return wrappedInto(host, profile, plane, wrap, dist);
      if (host == null) return emit(pulled(profile, plane, dist, wall, taper, twist));
      const base = get(host);
      // The drawing pulled from a hair off the face: above it for a cut, into the solid for raised
      // parts. Started exactly on a slanted face, a cut left a skin over part of what it cut, and
      // raised letters left part of the face inside them (a line across a letter). A raised part
      // that reaches past an edge of the face so sinks 0.01 mm below it there, far less than prints.
      const on = onFace(base, plane);
      const lap = dist < 0 ? FACE_LAP : -FACE_LAP;
      const tool = pulled(profile, { ...on, o: add(on.o, mul(unit(on.n), lap)) }, dist - lap, wall, taper, twist);
      return pulledInto(host, dist, dist > 0 ? base.fuse(tool) : base.cut(tool));
    },

    // What a drawing with a wall, or of text, looks like: the outline of each of its areas and of
    // the holes in it, as points in the drawing's own plane.
    // axis: the drawing is beside the Revolve axis, and what lies across it is left out.
    outline({ profile, wall, axis }) {
      const flat = axis ? AXIS_PLANE : HOME;
      const parts = (axis ? axisAreas(profile, wall) : areasOf(profile, flat, wall)).map(({ outer, holes }) => ({ outer: loopOf(outer, flat), holes: holes.map((hole) => loopOf(hole, flat)) }));
      return { result: { parts } };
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
      const halves = [base.intersect(beyond()), base.cut(beyond())].map(tidy);
      const whole = weighed(base);
      const volumes = halves.map(weighed);
      if (!volumes.every((volume) => volume > 0) || Math.abs(volumes[0] + volumes[1] - whole) > whole * 0.1 || !halves.every(isValid)) throw new Error('FAILED');
      return emitAll(halves);
    },

    // A hole for a screw, straight down from a point on a flat face: dia wide and depth deep, and
    // with head, countersunk at 90° from that width at the face.
    hole({ key, plane, at, dia, head, depth }) {
      const from = placeOn(onFace(get(key), plane))(at);
      const down = mul(plane.n, -1);
      let tool = r.makeCylinder(dia / 2, depth, from, down);
      if (head > dia) {
        const sink = (head - dia) / 2;
        const rim = (radius, deep) => add(add(from, mul(plane.x, radius)), mul(down, deep));
        const corners = [rim(0, 0), rim(head / 2, 0), rim(dia / 2, sink), rim(0, sink)];
        const wire = r.assembleWire(corners.map((corner, i) => lineEdge(corner, corners[(i + 1) % 4])));
        tool = tool.fuse(r.revolution(r.makeFace(wire), from, down, 360));
      }
      return emit(sound(get(key).cut(tool)));
    },

    // A threaded hole where a circle was drawn on a face: the threaded rod of that diameter,
    // thread, wire and pitch (or ISO metric thread and pitch), grown by clear as a Threaded hole's
    // is, cut straight through the object, so a rod or bolt of the same thread screws into it. The rod starts a pitch above
    // the face and ends depth plus a pitch below it, so no face of it lies on the object's.
    threadHole({ key, plane, at, thread, wire, pitch, clear, iso = false, depth }) {
      const from = placeOn(onFace(get(key), plane))(at);
      let rod = threadedRod({ dia: thread, wire, pitch, turns: depth / pitch + 2, clear, iso });
      swept = null;
      // The rod rises along z from z = 0: turned to run down into the face.
      const down = mul(plane.n, -1);
      const axis = cross([0, 0, 1], down);
      if (len(axis) > 1e-9) rod = rod.rotate((Math.acos(Math.max(-1, Math.min(1, down[2]))) * 180) / Math.PI, [0, 0, 0], unit(axis));
      else if (down[2] < 0) rod = rod.rotate(180, [0, 0, 0], [1, 0, 0]);
      return emit(sound(get(key).cut(rod.translate(add(from, plane.n.map((v) => v * pitch))))));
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
      const shift = ontoBed(solids);
      return emitAll(solids.map((solid) => solid.clone().translate(shift)));
    },

    // The closed surfaces of an STL file, each made a solid with the cavities in it, moved together so that they stand on
    // the middle of the bed. An STL is triangles with no units: they are read as millimeters.
    // A surface with a gap in it is no solid (OPEN_STL). A face for every triangle (solidsIn)
    // makes each later step slow, so a mesh of more than STL_LIMIT triangles is refused before any
    // of that (STL_TOO_BIG), unless it is to be simplified first: taken down to that many, its
    // shape kept as nearly as they can (js/mesh-simplify.js).
    importStl({ data, simplify = false }) {
      const count = stlTriangles(data);
      if (!count) throw new Error('BAD_STL');
      if (count > STL_LIMIT && !simplify) throw new Error('STL_TOO_BIG');
      const mesh = readStl(data);
      if (!mesh && count > STL_LIMIT) throw new Error('STL_TOO_BIG');
      let less = null;
      if (mesh) {
        // Without its collapsed triangles, which the kernel cannot draw as faces, and its hairline
        // gaps, which it would close with more of them.
        const whole = mended(mesh);
        less = simplified(whole, STL_LIMIT);
        if (less.indices.length / 3 > STL_LIMIT) throw new Error('STL_TOO_BIG');
      }
      const solids = less ? solidsOf(less) : solidsIn(data);
      const shift = ontoBed(solids);
      return emitAll(solids.map((solid) => solid.translate(shift)));
    },

    // The objects of a 3MF file, each a mesh: { name, color, set, positions, indices } (readThreeMf
    // in js/files.js).
    async readThreeMf({ data }) {
      const result = await readThreeMf(data);
      return { result, transfer: result.flatMap((one) => [one.positions.buffer, one.indices.buffer]) };
    },

    // Meshes, in each of which corners that share a place are one point, made solid as an STL's is:
    // each one shape however many pieces it is in, and moved
    // together so that they stand on the middle of the bed. Those that have more triangles than
    // meshShares gives them are simplified to that many, or refused (STL_TOO_BIG) where that was
    // not asked for. A mesh that is not a closed surface is named by its number: OPEN_MESH 2.
    importMeshes({ meshes, simplify = false }) {
      const shares = meshShares(meshes.map(({ indices }) => indices.length / 3));
      if (!simplify && meshes.some(({ indices }, i) => indices.length / 3 > shares[i])) throw new Error('STL_TOO_BIG');
      const solids = meshes.map((mesh, i) => {
        const less = simplified(mended(uncollapsed(mesh)), simplify ? shares[i] : STL_LIMIT);
        if (less.indices.length / 3 > STL_LIMIT) throw new Error('STL_TOO_BIG');
        try {
          return solidOf(less);
        } catch (error) {
          throw error instanceof Error && error.message === 'TOO_MANY' ? error : new Error(`OPEN_MESH ${i}`);
        }
      });
      const shift = ontoBed(solids);
      return emitAll(solids.map((solid) => solid.translate(shift)));
    },

    // Push or pull a flat face along its outward normal n. A twist turns the face's outline by
    // that many degrees as it is pulled out, about the middle of the outline, as a drawing pulled
    // with a twist turns; a push goes straight in, whatever the twist. The twisted piece starts on the face itself, from its own outline: started a
    // hair inside, its twisted sides ran a hair from the solid's own, and the fuse failed.
    pushPull({ key, face, n: rough, dist, twist = 0 }) {
      const base = get(key);
      const n = exactNormal(base.faces[face], rough);
      if (twist && dist > 0) {
        const target = base.faces[face];
        const outer = target.clone().outerWire();
        // The middle of the outline's box, put on the face's own plane: it lies off the plane of
        // a tilted face whose outline is not its own mirror image (a triangle, an L), and the
        // piece then started part-way along, going less far than asked or nowhere.
        const mid = middleOf(outer);
        const at = sub(mid, mul(n, dot(sub(mid, tuple(target.center)), n)));
        const tool = firm(raised({ outer, holes: target.clone().innerWires() }, n, dist, 0, { angle: twist, at, reach: 1 }));
        const piece = r.measureVolume(tool);
        const was = r.measureVolume(base);
        // The result must be a solid in good order, as a dome's is, and the kernel's own volume
        // must have grown by no more than the piece's own.
        const made = sewnOn(key, base, face, n, tool) || sound(base.fuse(tool));
        const change = r.measureVolume(made) - was;
        if (!(change > 1e-6 * was) || change > piece * 1.01 + 1e-6 * was) throw new Error('FAILED');
        return pulledInto(key, dist, made);
      }
      const along = (d) => new r.Vector([n[0] * d, n[1] * d, n[2] * d]);
      const remade = pulledStraight(key, base, face, n, dist, along);
      if (remade) return remade;
      // The first pulls of a solid build on the face itself, so the faces beside it stay the
      // solid's own (the thread at a rod's end stays as it is drawn): only a drag that goes on and
      // on from one solid builds on copies (facePrism).
      if (pulls.size > 64) pulls.clear();
      pulls.set(key, (pulls.get(key) || 0) + 1);
      const tool = pulls.get(key) > PULLS_SHARED ? facePrism(base.faces[face], along(dist)) : prismOn(base.faces[face], along(dist));
      return pulledRight(key, base, face, n, dist, tool);
    },

    // Dome a flat face: its outline rises (height > 0) or sinks (height < 0) to a smooth cap whose
    // top is `height` from the face along its outward normal n. The cap is lofted through copies of
    // the outline shrunk toward its middle (see domeMiddle), or toward top where one was chosen on
    // the face, along the curve domeSection gives, so a round face domed from its middle gets an
    // exact spherical cap. A raised cap leaves the face's holes open.
    dome({ key, face, n, height, top: want = null }) {
      const base = get(key);
      const target = base.faces[face];
      const rim = target.clone().outerWire();
      const middle = tuple(target.center);
      const [u, v] = acrossOf(n);
      const loop = Array.from({ length: 240 }, (_, k) => sub(tuple(rim.pointAt(k / 240)), middle));
      const flat = (p) => [dot(p, u), dot(p, v)];
      const top = domeMiddle(loop.map(flat), want && flat(sub(want, middle)));
      if (!top) throw new Error(want ? 'NO_DOME_TOP' : 'NO_DOME');
      const c = add(middle, add(mul(u, top[0]), mul(v, top[1])));
      const a = loop.reduce((sum, p) => sum + len(sub(add(p, middle), c)), 0) / loop.length;
      const at = (z) => mul(n, z);
      const wires = [rim];
      for (let k = 1; k < DOME_SECTIONS; k++) {
        const [s, z] = domeSection(a, height, k / DOME_SECTIONS);
        wires.push(rim.clone().scale(s, c).translate(at(z)));
      }
      // A loft to a point fails over some outlines with inward corners; those end instead on a
      // copy of the outline too small to see.
      let cap;
      try {
        cap = r.loft(wires.map((w) => w.clone()), { ruled: false, endPoint: add(c, at(height)) });
      } catch {
        cap = r.loft([...wires, rim.clone().scale(0.005, c).translate(at(height))], { ruled: false });
      }
      if (height > 0) {
        for (const hole of target.clone().innerWires()) cap = cap.cut(prismOn(r.makeFace(hole), new r.Vector(at(height * 1.01))));
      }
      return emit(sound(height > 0 ? base.fuse(cap) : base.cut(cap)));
    },

    // Loft from a flat face: the face's outline joined with straight sides to a drawing on it, b
    // ({ profile, wall }, on plane), lifted h along the face's outward normal, and added to the
    // object. A drawing with a wall needs as many holes in the face, which are joined hole to
    // hole; the face's holes are otherwise covered, as a drawing pulled up over them covers them.
    // A twist turns the sides as they rise, about the line up through the drawing's middle;
    // smooth makes the sides one face, as for a loft between drawings.
    loftFace({ key, face, plane, b, h, twist = 0, smooth = false }) {
      const base = get(key);
      const target = base.faces[face];
      if (!target || String(target.geomType) !== 'PLANE') throw new Error('NO_LOFT_FACE');
      const on = onFace(base, plane);
      const n = unit(on.n);
      const [high, ...rest] = areasOf(b.profile, { ...on, o: add(on.o, mul(n, h)) }, b.wall);
      const holes = target.clone().innerWires();
      if (rest.length || (high.holes.length && high.holes.length !== holes.length)) throw new Error('NO_LOFT_FACE');
      const y = cross(n, on.x);
      const flat = (p) => [dot(sub(p, on.o), on.x), dot(sub(p, on.o), y)];
      // The top's middle, in its plane: middleOf is the middle of the box round it in space.
      const [u, v] = flat(middleOf(high.outer));
      const at = add(add(on.o, mul(n, h)), add(mul(on.x, u), mul(y, v)));
      const between = loftJoin({ n, h, twist, at, flat, smooth });
      const solid = firm(holesJoined(between(target.clone().outerWire(), high.outer), high.holes.length ? holes : [], high.holes, between));
      return emit(sewnOn(key, base, face, n, solid, 3) || sound(base.fuse(solid)));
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
        return fresh(new r.Transformation(trsf).transform(shape.wrapped));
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
        if (by > 0) {
          const faces = flatAt(near, 1, at);
          // Where the solid is as it is at the cut for as far again, that slice of it is the piece put
          // between, so that its round sides are those of the solid and are joined again (unified);
          // the cut's own prism has them the other way round, and they keep a ring.
          const slice = base.intersect(beyond(at, at + by));
          const even = Math.abs(r.measureVolume(slice) - by * faces.reduce((sum, face) => sum + r.measureArea(face), 0)) < 1e-6 * r.measureVolume(base);
          if (even) out = out.fuse(slice);
          else for (const face of faces) out = out.fuse(prismOn(face, new r.Vector(along(by))));
        }
        out = out.fuse(base.intersect(beyond(at, BIG)).translate(along(by)));
      } else {
        const [lo, hi] = boundsOf(base).map((p) => p[axis]);
        let faces = flatAt(base, 1, hi);
        if (!faces.length && !keepBottom) {
          faces = flatAt(base, -1, lo);
          grew = -1;
        }
        if (!faces.length) throw new Error('NO_STRETCH');
        out = base;
        // Shorter: what lies past the new end goes. The face's own prism, pushed in, left a pit in an
        // end that widens below it (a tapered prism's), and the solid as long as it was.
        if (by < 0) out = grew > 0 ? base.intersect(beyond(-BIG, hi + by)) : base.intersect(beyond(lo - by, BIG));
        else for (const face of faces) {
          const tool = prismOn(face, new r.Vector(along(grew * by)));
          out = out.fuse(tool);
        }
      }
      if (!keepBottom) out = out.translate(along((-grew * by) / 2));
      const done = sound(turn(out, back));
      // The pieces of round sides joined up again, or a stretched post keeps a ring where it was cut.
      let joined = null;
      // On a copy made from its text: UnifySameDomain can spoil the shape it is given (see the README).
      try { joined = unified(r.deserializeShape(done.serialize())); } catch { /* as it is */ }
      const good = joined && isValid(joined) && Math.abs(r.measureVolume(joined) - r.measureVolume(done)) < 1e-6 * Math.abs(r.measureVolume(done));
      return emit(good ? joined : done);
    },

    // A section carried along edges of an object (edges: their numbers), as a solid of its own,
    // its middle on the edges: they must join end to end in one chain (NO_EDGE_PATH). section:
    // 'round' or 'square' of the size given, or a drawing { profile, wall }.
    sweepEdges({ key, edges, section, size }) {
      const spine = edgeSpine(get(key), edges);
      return emit(pipedAlong(spine, spineUp(spine), sectionShape(section, size)));
    },

    // Where a sweep along edges begins, as the plane a section is drawn on there: o on the edges,
    // x the way the section's x will point, y its up (see pipedAlong).
    edgeStart({ key, edges }) {
      const spine = edgeSpine(get(key), edges);
      const up = spineUp(spine);
      const { start, out } = spineStart(spine, up);
      return { result: { o: start, x: out, n: cross(out, up) } };
    },

    // A frame along every edge (frameOf), and as a BREP string: the page tries it on its second
    // kernel, which it can stop, as it does a boolean (boolBrep).
    sweepAll(args) {
      const { shape, swept, edges } = frameOf(args);
      const out = emit(shape);
      Object.assign(out.result, { swept, edges });
      return out;
    },
    sweepAllBrep(args) {
      const { shape, swept, edges } = frameOf(args);
      const out = tidy(shape);
      try {
        return { result: { brep: textOf(out), swept, edges } };
      } finally {
        out.delete();
      }
    },

    // How many edges that sweeps along at most.
    sweepable({ key }) {
      return { result: sweepableEdges(get(key)).length };
    },

    // Round (or chamfer) the chosen edges. Edges that run into a point where a surface closes up,
    // as the ridges of a dome over an outline with corners meet at its top, are left out:
    // OpenCascade fails on them, or works for minutes first. With nothing else chosen: NO_ROUND.
    // most: round as many of the edges as can be, leaving out those that cannot take the size;
    // the result then says how many were rounded (rounded). The edges are tried all together, and
    // a group that fails is split in two and each half tried again, so a few edges that cannot be
    // rounded cost a few tries each rather than one try for every edge. Past ROUND_SEARCH_MS of
    // trying, the edges not tried yet are left as they are too: on two threaded rods merged, each
    // try took seconds, and the search ran for many minutes.
    // A refusal of the chosen edges says why, as far as a second try can tell: ROUND_TOO_LARGE
    // where a much smaller size works, NO_ROUND_HERE where even that fails.
    fillet({ key, edges, radius, chamfer, most = false }) {
      const base = get(key);
      const all = base.edges;
      const oc = r.getOC();
      const tips = all.filter((edge) => oc.BRep_Tool.Degenerated(edge.wrapped)).map((edge) => tuple(edge.startPoint));
      const pointed = (edge) => tips.some((tip) => [edge.startPoint, edge.endPoint].some((end) => len(sub(tuple(end), tip)) < TIGHT));
      const picked = edges.map((i) => all[i]).filter((edge) => !pointed(edge));
      if (!picked.length) throw new Error('NO_ROUND');
      // The edges are given in the solid's own order, as replicad's fillet gives them (which
      // leaves a handle to every edge of the solid in the engine's memory at each call).
      const made = (list, r0 = radius) => {
        const builder = chamfer ? new oc.BRepFilletAPI_MakeChamfer(base.wrapped) : new oc.BRepFilletAPI_MakeFillet(base.wrapped, oc.ChFi3d_FilletShape.ChFi3d_Rational);
        try {
          for (const edge of all) if (list.some((p) => p.isSame(edge))) builder.Add(r0, edge.wrapped);
          const shape = fresh(builder.Shape());
          if (!(shape instanceof r.Solid || shape instanceof r.Compound || shape instanceof r.CompSolid)) throw new Error('FAILED');
          return sound(shape);
        } finally {
          builder.delete();
        }
      };
      if (!most) {
        // A round that would leave nothing of a flat face is refused at once: the kernel can work at
        // it for half a minute first.
        if (eatenAway(base, picked, radius, chamfer)) throw new Error('ROUND_TOO_LARGE');
        let shape;
        try {
          shape = made(picked);
        } catch {
          throw new Error(roundable(key, edges, picked, radius, chamfer, made) ? 'ROUND_TOO_LARGE' : 'NO_ROUND_HERE');
        }
        return emit(shape);
      }
      const kept = [];
      let shape = null;
      const until = performance.now() + ROUND_SEARCH_MS;
      let tries = 0;
      let unfinished = false;
      const grow = (list) => {
        // The first try, of them all, is always made.
        if (tries++ && performance.now() > until) return void (unfinished = true);
        let next = null;
        try {
          next = made([...kept, ...list]);
        } catch { /* split below */ }
        if (next) {
          if (shape) shape.delete();
          shape = next;
          kept.push(...list);
        } else if (list.length > 1) {
          const half = Math.ceil(list.length / 2);
          grow(list.slice(0, half));
          grow(list.slice(half));
        }
      };
      grow(picked);
      // Out of time before any group could be rounded: ROUND_TIMEOUT, not that none can be.
      if (!shape) throw new Error(unfinished ? 'ROUND_TIMEOUT' : 'NO_ROUND');
      const out = emit(shape);
      out.result.rounded = kept.length;
      if (unfinished) out.result.unfinished = true; // some edges were never tried
      return out;
    },

    // What Face to face (faceToFace in geom.js) needs of a flat face, exact rather than read from
    // the display mesh, whose single precision would leave two faces brought together a hair
    // apart, so that a merge left slivers: the middle of its outline (c: of the area within its
    // outer edge, so a hole off to one side does not pull it over), its outward normal (n, read
    // near the rough one given), the way its longest straight edge runs (e, null for a face with
    // none) and its straight edges (lines, [[start, end]], for the cue when edges run parallel).
    // null for a face that is not flat.
    faceFrame({ key, face, n }) {
      const target = get(key).faces[face];
      if (!target || String(target.geomType) !== 'PLANE') return { result: null };
      const rim = target.clone().outerWire();
      let e = null;
      let longest = 0;
      const lines = [];
      for (const edge of rim.edges) {
        if (String(edge.geomType) !== 'LINE') continue;
        const [a, b] = [tuple(edge.startPoint), tuple(edge.endPoint)];
        lines.push([a, b]);
        const d = sub(b, a);
        if (len(d) > longest + 1e-9) [longest, e] = [len(d), unit(d)];
      }
      return { result: { c: tuple(r.makeFace(rim).center), n: exactNormal(target, n), e, lines } };
    },

    // The exact length of a straight edge, or the radius of a round one.
    // taper: change the edge alone, toward the viewer (see taperLine), rather than move a face.
    resizeEdge({ key, edge, value, taper = null }) {
      const base = get(key);
      const target = base.edges[edge];
      const kind = String(target.geomType);
      if (kind === 'LINE' && taper) return emit(taperLine(base, target, value, taper));
      if (kind === 'LINE') return emit(resizeLine(base, target, value));
      if (kind === 'CIRCLE' && len(sub(tuple(target.startPoint), tuple(target.endPoint))) < TIGHT) return emit(resizeCircle(base, target, value));
      throw new Error('NO_RESIZE');
    },

    // The corners of a solid that can be moved (see movableCorners), as points.
    corners({ key }) {
      return { result: movableCorners(get(key)) };
    },

    // What a preview of a move of corners draws of the faces that follow (see followPreview), or null.
    cornerFollow({ key, corners }) {
      return { result: followPreview(get(key), corners) };
    },

    // The solid with the corners at the points `corners` moved by the vector `by`, or each by its
    // own (bys, in the same order), with the corners it can move next (corners), so the next tap on
    // one need not wait for them. list: false leaves them out, for the steps of a drag, which come
    // too fast to tap between: listed each time, they took an eighth of each step.
    moveCorners({ key, corners, by, bys = null, list = true }) {
      const { solid, box, followed } = movedCorners(get(key), corners.map((p, i) => ({ p, by: bys ? bys[i] : by })));
      // Pieces of a face that was parted to bend (by a crease, or into triangles) that lie in one
      // plane again are joined, once a drag rests.
      const out = emit(list ? tidied(r, solid) : solid);
      if (foldsIn(out.result, box) && (!followed || foldsIn(sharedMesh(get(out.result.key)), box, DISPLAY.tolerance))) {
        drop([out.result.key]);
        throw new Error('CORNER_FOLD');
      }
      // A face that cannot be drawn is no face, whatever the kernel's check of the solid says:
      // the solid would show with a hole in its side where that face is.
      const groups = out.result.faceGroups;
      for (let f = 0; f < groups.length / 2; f++) {
        if (groups[f * 2 + 1] > 0) continue;
        drop([out.result.key]);
        throw new Error('CORNER_STIFF');
      }
      if (list) out.result.corners = movableCorners(get(out.result.key));
      return out;
    },

    // What a curved face measures, for the Ruler: { kind: 'diameter', value } for a whole round
    // (a post, a hole, a ball), { kind: 'tube', value } for the tube of a whole ring, { kind:
    // 'radius', value } for part of a round (a rounded edge or corner), or null for a face that is
    // flat or has no single size. The kernel offers no torus,
    // so a torus's tube is the circle through three points across it. p: a point on the face;
    // center is then the center of the round through it (on a cylinder's axis, a ball's center,
    // or the middle of a ring's tube), so the size can be drawn across or out from there.
    faceSize({ key, face, p = null }) {
      const target = get(key).faces[face];
      if (!target) return { result: null };
      const kind = String(target.geomType);
      const surface = new (r.getOC().BRepAdaptor_Surface)(target.wrapped, true);
      // OpenCascade values made along the way, deleted at the end.
      const made = [];
      const keep = (value) => (made.push(value), value);
      try {
        const whole = (from, to) => to - from > 2 * Math.PI - 1e-6;
        const xyz = (g) => [g.X(), g.Y(), g.Z()];
        // The point of an axis nearest p.
        const nearAxis = (axis) => {
          const o = xyz(keep(axis.Location()));
          const d = xyz(keep(axis.Direction()));
          return add(o, mul(d, dot(sub(p, o), d)));
        };
        const size = (round, radius, center) => ({ result: { ...(round ? { kind: 'diameter', value: radius * 2 } : { kind: 'radius', value: radius }), ...(center ? { center } : {}) } });
        const roundU = whole(surface.FirstUParameter(), surface.LastUParameter());
        if (kind === 'CYLINDRE') {
          const cylinder = keep(surface.Cylinder());
          return size(roundU, cylinder.Radius(), p && nearAxis(keep(cylinder.Axis())));
        }
        if (kind === 'SPHERE') {
          const sphere = keep(surface.Sphere());
          return size(roundU, sphere.Radius(), p && xyz(keep(sphere.Location())));
        }
        if (kind === 'TORUS') {
          const tube = circleThrough(...[0.15, 0.5, 0.85].map((v) => tuple(target.pointOnSurface(0.5, v))));
          if (!tube) return { result: null };
          // The ring's middle line is the circle through the middles of three of its tube's circles.
          let center = null;
          if (p) {
            const middles = [0.15, 0.5, 0.85].map((u) => circleThrough(...[0.15, 0.5, 0.85].map((v) => tuple(target.pointOnSurface(u, v))))?.center);
            const ring = middles.every(Boolean) ? circleThrough(...middles) : null;
            const out = ring && sub(sub(p, ring.center), mul(ring.axis, dot(sub(p, ring.center), ring.axis)));
            if (out && len(out) > 1e-9) center = add(ring.center, mul(out, ring.radius / len(out)));
          }
          if (whole(surface.FirstVParameter(), surface.LastVParameter())) return { result: { kind: 'tube', value: tube.radius * 2, ...(center ? { center } : {}) } };
          return size(false, tube.radius, center);
        }
        return { result: null };
      } finally {
        for (const value of made) value.delete();
        surface.delete();
      }
    },

    // The round face of a solid that text can wrap round, for a point p on it: the plane touching
    // it at the middle of the face's height, round from p where the face goes all the way round
    // and in the middle of it where it does not (see wrappedLetters), wrap, and how far the face
    // reaches round (span) and along the axis (height); or null for a face that is not round.
    faceCylinder({ key, face, p }) {
      const target = get(key).faces[face];
      if (!target || String(target.geomType) !== 'CYLINDRE') return { result: null };
      const oc = r.getOC();
      const surface = new oc.BRepAdaptor_Surface(target.wrapped, true);
      const made = [surface];
      const keep = (value) => (made.push(value), value);
      try {
        const cylinder = keep(surface.Cylinder());
        const radius = cylinder.Radius();
        const xyz = (g) => [g.X(), g.Y(), g.Z()];
        const position = keep(cylinder.Position());
        const at = xyz(keep(position.Location()));
        const d = xyz(keep(position.Direction()));
        const [ex, ey] = [xyz(keep(position.XDirection())), xyz(keep(position.YDirection()))];
        const [u0, u1, v0, v1] = [surface.FirstUParameter(), surface.LastUParameter(), surface.FirstVParameter(), surface.LastVParameter()];
        const whole = u1 - u0 > TAU - 1e-6;
        const off = sub(p, at);
        const u = whole ? Math.atan2(dot(off, ey), dot(off, ex)) : (u0 + u1) / 2;
        const radial = add(mul(ex, Math.cos(u)), mul(ey, Math.sin(u)));
        const o = add(add(at, mul(d, (v0 + v1) / 2)), mul(radial, radius));
        const inner = dot(tuple(target.normalAt(o)), radial) < 0;
        const n = inner ? mul(radial, -1) : radial;
        // The words stand upright whichever way the cylinder was made: up its axis where that
        // rises, and on a level one along +x, else +y.
        const rising = Math.abs(d[2]) > 1e-9 ? d[2] : Math.abs(d[0]) > 1e-9 ? d[0] : d[1];
        const up = rising < 0 ? mul(d, -1) : d;
        return { result: { plane: { o, x: unit(cross(up, n)), n }, wrap: { r: radius, inner }, span: (u1 - u0) * radius, height: v1 - v0 } };
      } finally {
        for (const value of made) value.delete();
      }
    },

    // Merge, subtract or intersect (see solidsBool).
    bool({ op, keys }) {
      return emit(solidsBool(op, keys));
    },

    // The same as a BREP string. The page combines on its second kernel, which it can stop if
    // the kernel takes too long (two messy freehand solids can take many minutes), and loads the
    // result into the main one.
    boolBrep({ op, keys }) {
      const out = tidy(solidsBool(op, keys));
      try {
        return { result: textOf(out) };
      } finally {
        out.delete();
      }
    },

    // The facets of a solid's low-poly faces as lowPolyOf keeps them, read off the solid itself, for
    // one from a file of before they were kept. back: the moves that put it back where its smooth
    // solid is; k: how far it has grown since; from: the smooth solid's face each of its faces is of.
    facets({ key, back, k = 1, from, faces: wanted }) {
      const moved = back.length ? transformed(get(key).clone(), back) : get(key).clone();
      const one = k === 1 ? moved : moved.scale(1 / k, [0, 0, 0]);
      const mesh = uncollapsed(meshAt(one.wrapped, { tolerance: facetedSize(one), angularTolerance: 1 }, true));
      const flat = one.faces.map((face) => String(face.geomType) === 'PLANE');
      const { positions, indices, faceOf } = mesh;
      return { result: Object.fromEntries(wanted.map((face) => {
        const [p, t, at] = [[], [], new Map()];
        // The mesh has its corners to less than their full precision.
        const ends = one.faces.flatMap((side, f) => (from[f] === face && flat[f] ? side.edges.flatMap((edge) => [edge.startPoint, edge.endPoint]) : [])).map((q) => [q.x, q.y, q.z]);
        for (let i = 0; i < indices.length; i += 3) {
          const f = faceOf[i / 3];
          if (from[f] !== face || !flat[f]) continue;
          for (const v of [indices[i], indices[i + 1], indices[i + 2]]) {
            const near = [0, 1, 2].map((x) => positions[3 * v + x]);
            const point = (ends.find((q) => len(sub(q, near)) < 1e-4) || near).map((x) => Math.round(x * 1e9) / 1e9);
            const name = point.map((x) => x.toFixed(5)).join();
            if (!at.has(name)) { at.set(name, p.length / 3); p.push(...point); }
            t.push(at.get(name));
          }
        }
        return [face, { p, t }];
      })) };
    },

    // A solid hollowed to walls of the given thickness, leaving one face open, as a BREP string.
    // The page hollows on its second kernel, which it can stop if the walls take too long, and
    // loads the result into the main one. facets: the solid was made low poly (shelled).
    hollowBrep({ key, face, wall, facets, part }) {
      const out = hollowed(key, face, wall, facets, part);
      try {
        return { result: textOf(out) };
      } finally {
        out.delete();
      }
    },

    // Whether walls of this thickness can be made with this face left open. The page asks a
    // second kernel this when a face is selected, so that Shell is offered only where it can
    // work and the number pad knows the thickest wall that fits; walls inside spline faces (a
    // coil, a thread, a loft) take seconds, which would hold up this kernel. A solid of one
    // face, a ball, has nothing left to keep.
    canHollow({ key, face, wall, facets, part }) {
      const base = get(key);
      return { result: base.faces.length > 1 && Boolean(base.faces[face]) && hollowable(base, face, wall, facets, part) };
    },

    // The outline of a flat face grown (dist > 0), shrunk (dist < 0) or as it is (0) in the plane of a
    // drawing on it, as the parts of that drawing: [{ outer, holes }] of loops. Its holes go the
    // other way, and those that shrink to nothing are left out.
    offsetFace({ key, face, dist, plane }) {
      const target = get(key).faces[face];
      if (!target || String(target.geomType) !== 'PLANE') throw new Error('FAILED');
      if (Math.abs(dot(unit(tuple(target.normalAt())), unit(plane.n))) < 1 - 1e-6) throw new Error('FAILED');
      const grow = dist > 0;
      const by = Math.abs(dist);
      // No offset at all gives the face's own outline.
      const moved = (wire, out) => (by > TIGHT ? offsetWire(wire, by, out, ['arc']) : wire);
      const outer = straightened(target.clone().outerWire());
      const rim = moved(outer, grow);
      // Shrunk by as much as the deepest point inside lies from its edge, nothing of the face is
      // left; any other failure is the kernel's.
      if (!rim) throw new Error(!grow && by >= inradius(outer, tuple(target.normalAt())) * (1 - 1e-3) ? 'NO_OFFSET' : 'FAILED');
      let area = r.makeFace(rim);
      for (const hole of target.clone().innerWires()) {
        const gap = moved(straightened(hole), !grow);
        if (gap) area = faceBool('subtract', area, r.makeFace(gap));
      }
      const areas = areasIn(area);
      if (!areas.length) throw new Error('NO_OFFSET');
      return { result: { parts: areas.map(({ outer, holes }) => ({ outer: loopCurves(outer, plane), holes: holes.map((one) => loopCurves(one, plane)) })) } };
    },

    // Adds a font (TTF, OTF or WOFF data) under a name, for text. The built-in font is loaded first,
    // so that it stays the default.
    async font({ name, data }) {
      await loadFont();
      const added = await r.loadFont(data, `user:${name}`, true);
      if (!added || !added.glyphs || !added.glyphs.length) throw new Error('BAD_FONT');
      return { result: name };
    },

    // A sweep that is moved, turned over or made another size is still a sweep.
    xform({ key, steps }) {
      const from = get(key);
      const out = tidy(transformed(from, steps));
      const held = shown.get(key);
      if (!held || !held.hint) return emit(out);
      const total = totalOf(steps);
      const m = oneAfter(rowsOf(total), oneAfter(placeOf(from.wrapped), held.hint.rel));
      total.delete();
      const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);
      const k = Math.cbrt(Math.abs(det));
      // What is left of the move once the sweep itself is that much bigger, and turned over.
      const frame = m.map((value, i) => (i % 4 === 3 ? value : (value / k) * (det < 0 && i % 4 === 0 ? -1 : 1)));
      const { sweep, grown = 1 } = held.hint;
      return emit(out, { sweep: scaled(sweep, k, det < 0), rel: oneAfter(wayBack(placeOf(out.wrapped)), frame), grown: grown * k });
    },

    // A rigid move that returns only the new key and box: the caller moves the display mesh it
    // already has, since meshing a curved solid again can take a second or more.
    place({ key, steps }) {
      if (!steps.every((step) => step.t || step.r)) throw new Error('NOT_RIGID');
      const shape = steps.length ? relocated(get(key), steps) : get(key).clone();
      const slid = steps.every((step) => step.t) ? steps.reduce((sum, step) => add(sum, step.t), [0, 0, 0]) : null;
      return { result: standsMoved(shape, key, slid) };
    },

    free({ keys }) {
      drop(keys);
      return { result: true };
    },

    // How many faces have been drawn from a sweep and how many triangulated by the kernel so far,
    // how many faces, edges and shapes are kept, and the engine's memory: for tests.
    stats() {
      const kept = (cache) => [...cache.values()].reduce((sum, list) => sum + list.length, 0);
      return { result: { ...made, faces: kept(faceCache), edges: kept(edgeCache), shapes: shapes.size, engineMB: Math.round(r.getOC().wasmMemory.buffer.byteLength / 1048576) } };
    },

    // Saving and loading: one BREP string per shape.
    brep({ keys }) {
      return { result: keys.map((key) => textOf(get(key))) };
    },

    // Copies are saved each as its own text, the same solid in another place. With twins, a shape
    // that is one before it in the list, moved or turned, is not meshed again (a sheet of 1,800
    // rings took 36 s to open, 20 ms a ring) but stands on that one's geometry in its own place,
    // as place makes a copy. It comes back as { key, bbox, twin, m }: twin the index of the one it
    // is a copy of, m the rows of the move from that one to it, by which the caller moves that
    // one's mesh (loadShapes in js/app-kernel.js).
    load({ breps, twins = false }) {
      if (!twins) return emitAll(breps.map(readBrep));
      const oc = r.getOC();
      nowhere ||= new oc.TopLoc_Location();
      const out = { result: [], transfer: [] };
      const keys = [];
      const firsts = new Map(); // what a shape is with no place of its own (digest) -> { index, key, rows }
      try {
        breps.forEach((text, index) => {
          const read = tidy(readBrep(text));
          const local = fresh(read.wrapped.Located(nowhere, false));
          let name;
          try {
            name = digest(textOf(local));
          } finally {
            local.delete();
          }
          const rows = placeOf(read.wrapped) || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
          const first = firsts.get(name);
          const m = first && moveBetween(first.rows, rows);
          if (m) {
            const loc = read.wrapped.Location();
            let shape;
            try {
              shape = fresh(get(first.key).wrapped.Located(loc, false));
            } finally {
              loc.delete();
              read.delete();
            }
            const slid = [0, 1, 2, 4, 5, 6, 8, 9, 10].every((k) => Math.abs(m[k] - (k % 5 ? 0 : 1)) < 1e-12) ? [m[3], m[7], m[11]] : null;
            const one = standsMoved(shape, first.key, slid);
            keys.push(one.key);
            out.result.push({ ...one, twin: first.index, m });
            return;
          }
          const one = emit(read);
          keys.push(one.result.key);
          out.result.push(one.result);
          out.transfer.push(...one.transfer);
          if (!first) firsts.set(name, { index, key: one.result.key, rows });
        });
      } catch (error) {
        drop(keys);
        throw error;
      }
      return out;
    },

    // Shapes kept to be asked about, not shown: their keys, without the triangles load makes.
    adopt({ breps }) {
      return { result: breps.map((text) => {
        const key = nextKey++;
        shapes.set(key, tidy(readBrep(text)));
        return key;
      }) };
    },

    // Fine triangles for printing: one { positions, indices } per shape, with faces also faceOf
    // (meshAt) where it is known.
    // Copies, and shapes moved or turned, share their geometry: each is meshed once, where it was
    // made, and its triangles are moved to each place it is shown (a threaded rod takes a second).
    fine({ keys, faces = false }) {
      const oc = r.getOC();
      nowhere ||= new oc.TopLoc_Location();
      const out = { result: [], transfer: [] };
      const meshed = []; // [{ local, positions, indices }]
      try {
        for (const key of keys) {
          const placed = get(key).wrapped;
          const local = placed.Located(nowhere, false);
          let done = meshed.find((one) => one.local.IsSame(local) && one.local.Orientation() === local.Orientation());
          if (done) local.delete();
          else meshed.push((done = { local, ...fineMesh(local, shown.get(key)?.volume, faces) }));
          const { positions, indices } = movedMesh(done, placeOf(placed));
          const faceOf = done.faceOf ? done.faceOf.slice() : null;
          // open: how many sides of triangles no other meets, where no setting closed the mesh.
          out.result.push({ positions, indices, ...(faceOf ? { faceOf } : {}), ...(done.open ? { open: done.open } : {}) });
          out.transfer.push(positions.buffer, indices.buffer, ...(faceOf ? [faceOf.buffer] : []));
        }
      } finally {
        for (const one of meshed) one.local.delete();
      }
      return out;
    },

    async step({ keys }) {
      // makeCompound deletes the shapes it is given, so it gets clones.
      const list = keys.map(get);
      const blob = (list.length === 1 ? list[0] : compoundOf(list.map((shape) => shape.clone()))).blobSTEP();
      const buffer = await blob.arrayBuffer();
      return { result: buffer, transfer: [buffer] };
    }
  };

  // Runs one operation. Kernel failures surface as WebAssembly exceptions, reported as FAILED.
  let running = 0; // an operation that waits (for a font, a file) lets the next begin
  // A face that cannot be drawn is no face, whatever the kernel's check of the solid says: the
  // solid would show with a hole in its side there, so what an operation made with one is given
  // up and the operation has failed. Files are opened as they are (a solid saved long ago, or
  // someone else's, is shown as well as it can be), and a moved or copied solid is what it was.
  const AS_IT_IS = new Set(['load', 'adopt', 'importStl', 'importMeshes', 'place', 'xform', 'fine']);
  function allDrawn(out) {
    const meshes = [out?.result].flat().filter((one) => one && one.faceGroups && one.key);
    const bare = ({ faceGroups: groups }) => {
      for (let f = 0; f < groups.length / 2; f++) if (!groups[f * 2 + 1]) return true;
      return false;
    };
    if (!meshes.some(bare)) return true;
    drop(meshes.map((one) => one.key));
    return false;
  }

  async function run(op, args) {
    if (!ops[op]) throw new Error('UNKNOWN_OP');
    running++;
    try {
      // Text may come as a sweep's or a loft's section too: a new engine (after Stop) has no font yet.
      const drawings = args ? [args.profile, args.b?.profile, args.section?.profile, args.p?.section?.profile, ...drawnIn(args.p)] : [];
      const lettered = args && ((op === 'prim' && args.kind === 'text') || drawings.some(hasText));
      if (lettered) await loadFont();
      const out = await ops[op](args || {});
      if (AS_IT_IS.has(op) || allDrawn(out)) return out;
      // Faces joined into one can come to a face the mesher leaves out, as the halves of a ring that
      // a cut had parted do, and now and then one is left out for where its edges fell: the operation
      // is made again without the tolerance, with its faces as they came, or both.
      try {
        for (const way of [{ near: false }, { join: false }, { near: false, join: false }]) {
          Object.assign(how, BOOLS, way);
          const again = await ops[op](args || {});
          if (allDrawn(again)) return again;
        }
      } finally {
        Object.assign(how, BOOLS);
      }
      throw new Error('FAILED');
    } catch (error) {
      if (error instanceof Error) throw error;
      throw new Error('FAILED');
    } finally {
      // What the operations made and left in the engine goes, once none is still under way.
      running--;
      if (!running) spares.drain();
    }
  }

  return { run };
}
