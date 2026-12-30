/* PanPhy3D kernel: what is put right in replicad before it is used: its lists, its booleans, and
   what it leaves behind in the engine's memory. */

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
export function quickLists(r) {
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
export function sparePool(r) {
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
export const castOnce = (r, raw) => {
  try {
    return r.cast(raw);
  } finally {
    raw.delete();
  }
};

export const isWhole = (r, shape) => {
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
export const tidiedResult = (r, builder) => tidied(r, castOnce(r, builder.Shape()));
// The same of a shape, which is given up: it comes back itself, or is deleted for the tidied one.
// How booleans are made, changed while an operation is made again (run): join, whether faces and edges
// that run on into one another are joined; near, whether what misses by BOOL_FUZZ meets. walls: whether
// the kernel's own outline of a drawing's wall is used where it can be (wallLoops). aside: whether all but the
// first of the solids are moved a hundred-thousandth of a millimeter (solidsBool).
export const BOOLS = { join: true, near: true, walls: true, aside: false };
export const how = { ...BOOLS };
export const passed = new WeakSet(); // shapes tidied gave back that pass the kernel's check, which takes a while on many faces
export function tidied(r, plain) {
  if (!how.join) return plain;
  const once = joined(r, plain);
  // An end of a round edge that has gone, as where a face with rounded corners was pulled on from, parts
  // the straight edges there no longer: they are joined in turn.
  return once !== plain && partedLine(once) ? joined(r, once) : once;
}
// Whether two straight edges of a shape run on into one another where no other edge meets them.
function partedLine(shape) {
  const ends = new Map(); // a corner -> the ways its edges leave it (null for one that is not straight)
  for (const edge of shape.edges) {
    const line = String(edge.geomType) === 'LINE';
    const [a, b] = [edge.startPoint, edge.endPoint].map((p) => [p.x, p.y, p.z]);
    const d = [0, 1, 2].map((k) => b[k] - a[k]);
    const size = Math.hypot(...d) || 1;
    for (const [p, way] of [[a, 1], [b, -1]]) {
      const name = p.map((x) => Math.round(x * 1e4)).join();
      if (!ends.has(name)) ends.set(name, []);
      ends.get(name).push(line ? d.map((x) => (way * x) / size) : null);
    }
  }
  return [...ends.values()].some((ways) => ways.length === 2 && ways[0] && ways[1] && Math.hypot(...ways[0].map((x, k) => x + ways[1][k])) < 1e-6);
}
function joined(r, plain) {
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
export function onceBooleans(r) {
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
