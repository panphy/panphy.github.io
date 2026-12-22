/* PanPhy3D kernel: a section carried along a line, or along the edges of a solid. Part of
   kernel-core.js. */

import { add, cross, dot, len, mul, sub, unit } from './geom.js?v=20261222p';
import { barFrame, sidePoint, widest } from './frame.js?v=20261222p';
import { how, passed, tidied, tidiedResult } from './kernel-engine.js?v=20261222p';
import { DISPLAY, TIGHT, tuple } from './kernel-base.js?v=20261222p';

export function sweepParts(kernel) {
  const {
    r, lent, get, fresh, lineEdge, placeOn, areaIn, sideEdge, smoothCurve, walled, areasOf, together, openEdges, HOME, dist, near, pointsAround, isValid,
    sound, straightEdge, sewnShells, solidOfShells, boundsOf, meshAt
  } = kernel;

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
  // corners: the names of the corners each piece reaches. slack: how far the balls reach past the
  // bars, a sliver that merging can take off.
  function framed(pieces, parts = 1, along = [], patient = true, corners = [], meet = 0, slack = 0) {
    if (pieces.length === 1) return sound(pieces[0]);
    const reach = pieces.map(boundsOf).reduce(([a, b], [c, d]) => [a.map((v, k) => Math.min(v, c[k])), b.map((v, k) => Math.max(v, d[k]))]);
    const total = pieces.reduce((sum, piece) => sum + r.measureVolume(piece), 0);
    const whole = (shape) => {
      if (!isValid(shape) || shape.solids.length > parts) return false;
      const [low, high] = boundsOf(shape);
      return [0, 1, 2].every((k) => Math.abs(low[k] - reach[0][k]) < 1e-3 + slack && Math.abs(high[k] - reach[1][k]) < 1e-3 + slack) && r.measureVolume(shape) > total / 2 && holds(shape, along);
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
      const entry = (shape, at, balls, boxes) => ({ shape, at, balls, boxes, size: shape.faces.length, volume: r.measureVolume(shape) });
      const list = pieces.map((shape, i) => entry(shape, new Set(corners[i]), new Set(shape.faces.length === 1 ? corners[i] : []), [boundsOf(shape)]));
      const done = [];
      const merged = (one, other) => {
        const met = [...one.at].filter((name) => other.at.has(name) && (one.balls.has(name) || other.balls.has(name))).length;
        for (const by of [[0, 0, 0], [1, 0.7, 0.4], [-0.4, 1, 0.7], [0.7, -0.4, -1], [-3, -2, 5]].map((way) => mul(way, 1e-5))) {
          try {
            const shape = one.shape.fuse(by[0] ? other.shape.clone().translate(by) : other.shape);
            const out = entry(shape, new Set([...one.at, ...other.at]), new Set([...one.balls, ...other.balls]), [...one.boxes, ...other.boxes]);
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
        if (!out) done.push(one);
      }
      // What shares no corner can still run into each other, as wide bars round holes close together do.
      const shapes = done.map(({ shape }) => shape.clone()); // the pieces are kept for the next way
      const meets = ([a, b], [c, d]) => [0, 1, 2].every((k) => a[k] < d[k] && c[k] < b[k]);
      const apart = done.every((one, i) => done.slice(i + 1).every((other) => !one.boxes.some((a) => other.boxes.some((b) => meets(a, b)))));
      return apart ? together(shapes) : atOnce('BRepAlgoAPI_Fuse', shapes[0], shapes.slice(1));
    };
    const inOrder = () => pieces.reduce((out, piece) => out.fuse(piece));
    const allAtOnce = () => atOnce('BRepAlgoAPI_Fuse', pieces[0], pieces.slice(1));
    const ways = pieces.length <= FEW_PIECES ? [inOrder, ...(corners.length ? [inTurn] : []), allAtOnce]
      : corners.length ? [inTurn, ...(patient ? [allAtOnce] : [])] : [allAtOnce, inPairs, ...(patient ? [inOrder] : [])];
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
  // or 'square' of the size given, or a drawing { profile, wall }. edges: the numbers of those to
  // sweep along, wherever they are, in place of all of them; where they join end to end they are one
  // path, refused if any of it is too tight.
  const MANY_BARS = 60;
  function frameOf({ key, section, size, edges = null }) {
    const shape = sectionShape(section, size);
    const { chains, joints } = chainsOf(edges ? pickedEdges(get(key), edges) : sweepableEdges(get(key)));
    if (edges && chains.length === 1) {
      const spine = r.assembleWire(chains[0]);
      try {
        return { shape: pipedAlong(spine, spineUp(spine), shape), swept: chains[0].length, edges: chains[0].length };
      } catch (error) {
        if (error.message === 'TIGHT_SWEEP' || atCorners(chains[0]).runs.length < 2) throw error;
      }
    }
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
    // Where two bars of one curved section cross, their sides touch along whole curves, and a merge of them
    // can go on for minutes: each is first a hair aside of the last, one way or another, and as they are
    // only after. One with straight sides has flat faces in one plane at a corner, which are to stay so.
    const allCurved = [flat[0].outer, ...flat[0].holes].every((wire) => wire.edges.every((edge) => String(edge.geomType) !== 'LINE'));
    // The chains of each run as one spine, or each by itself where that cannot be swept, and in
    // pieces from one corner to the next where that cannot either (inPieces: at once).
    const aside = !round && allCurved ? [[1e-5, 0.7e-5, -0.4e-5], [-2e-5, 1.4e-5, 0.8e-5], null] : [null];
    const made = (runs, jitter = 0, inPieces = false, by = null) => {
      const joined = new Map(joints);
      const pieces = [];
      const groups = []; // the corners each piece reaches
      const middles = []; // points along the middle of each piece, which the frame must hold
      let swept = 0;
      const along = (chain) => {
        const spine = r.assembleWire(chain);
        pieces.push(pipedAlong(round ? spine : runOn(spine, joined, half), spineUp(spine), jitter && solidMiddle && typeof section === 'string' ? sectionShape(section, 2 * half * (1 - jitter * (pieces.length % 5))) : shape));
        if (solidMiddle) for (const edge of chain) middles.push(...[0.2, 0.5, 0.8].map((t) => tuple(edge.pointAt(t))));
        swept += chain.length;
        groups.push(new Set(chain.flatMap((edge) => [pointName(edge.startPoint), pointName(edge.endPoint)])));
      };
      for (const run of runs) {
        const whole = run.length > 1 ? chainsOf(run.flat()).chains : run;
        try {
          if (whole.length > 1 || (inPieces && atCorners(whole[0]).runs.length > 1)) throw new Error('FAILED');
          along(whole[0]);
          continue;
        } catch { /* each by itself */ }
        for (const chain of run) {
          const { runs: parts, corners } = atCorners(chain);
          try {
            if (run.length < 2 || (inPieces && parts.length > 1)) throw new Error('FAILED');
            along(chain);
            continue;
          } catch { /* in pieces */ }
          if (parts.length < 2) continue; // left out
          for (const [name, point] of corners) joined.set(name, point);
          for (const part of parts) {
            try {
              along(part);
            } catch { /* left out */ }
          }
        }
      }
      if (!pieces.length) throw new Error('NO_SWEEP_EDGES');
      if (by) for (let i = 1; i < pieces.length; i++) pieces[i] = pieces[i].translate(mul(by, i));
      // A ball a hundredth larger than the section crosses the tubes cleanly (see beaded).
      const balls = [];
      if (round) for (const [name, point] of joined) if (groups.some((group) => group.has(name))) { pieces.push(r.makeSphere(half * 1.01).translate(point)); balls.push([name]); }
      const corners = [...groups.map((group) => [...group]), ...balls];
      // How many separate frames there are: pieces that share a corner are of one.
      let parts = 0;
      for (const left = groups.slice(); left.length; parts++) {
        const one = left.pop();
        for (let i = 0; i < left.length;) {
          if ([...left[i]].some((name) => one.has(name))) { for (const name of left.splice(i, 1)[0]) one.add(name); i = 0; } else i++;
        }
      }
      const frame = framed(pieces, parts, middles, most === null, !round || (most !== null && 2 * half > most) ? [] : corners, 1.1 * half ** 3, balls.length ? 0.01 * half : 0);
      // A hair aside can leave a face too thin to draw, for which all of it would be refused after (allDrawn).
      if (by && new Set(meshAt(frame.wrapped, DISPLAY, true).faceOf.filter((f) => f >= 0)).size < frame.faces.length) throw new Error('FAILED');
      return { shape: frame, swept, edges: bars.length };
    };
    const smooth = smoothRuns(chains, joints);
    try {
      // Bars exactly as wide as one another touch along whole circles where they meet, and the kernel
      // loses pieces there: each is made a thousandth narrower than the last, over and over in fives.
      if (smooth.length < chains.length) {
        for (const way of aside.length > 1 ? aside.map((by) => [0, false, by]) : [[1e-3], [2.7e-3], [0]]) {
          try {
            return made(smooth, ...way);
          } catch { /* the next way */ }
        }
      }
      const each = chains.map((chain) => [chain]);
      // A few are tried other ways too, where merging them fails.
      const ways = aside.length > 1 ? (bars.length <= MANY_BARS ? [false, true] : [false]).flatMap((inPieces) => aside.map((by) => [0, inPieces, by]))
        : bars.length <= MANY_BARS ? [[0], [1e-3], [2.7e-3], [0, true], [1e-3, true]] : [[0]];
      for (const [i, way] of ways.entries()) {
        try {
          return made(each, ...way);
        } catch (error) {
          if (i === ways.length - 1 || error.message === 'NO_SWEEP_EDGES') throw error;
        }
      }
    } catch (error) {
      if (most !== null && 2 * half > most && error.message !== 'NO_SWEEP_EDGES') throw new Error(`THICK_FRAME ${most}`);
      throw error;
    }
  }

  // Where a spine begins, the way it sets off (t), and the way a section's x points there (out):
  // to the right of t seen from up, or to the outside of a closed spine. across is the normal of the
  // plane the section stands on, along t one way or the other, so that its y is up on either side.
  function spineStart(spine, up) {
    const start = tuple(spine.startPoint);
    const t = unit(tuple(spine.tangentAt(0)));
    if (len(cross(t, up)) < 1e-6) up = squareTo(t); // a path that sets off along its own up
    let out = unit(cross(t, up));
    let across = mul(t, -1);
    if (near(start, tuple(spine.endPoint))) {
      // Counterclockwise seen from up, the outside is on the right of the way round; clockwise, on
      // the left. The points are taken along the spine as it runs, which an edge of a solid can
      // do backwards from its own curve.
      const pts = Array.from({ length: 96 }, (_, k) => tuple(spine.pointAt(k / 96)));
      const area = pts.reduce((sum, a, i) => sum + dot(cross(a, pts[(i + 1) % pts.length]), up), 0);
      if (area < 0) [out, across] = [mul(out, -1), t];
    }
    return { start, out, across };
  }

  // A sweep's section as a drawing: one of the user's ({ profile, wall }), or a round or square
  // one by its name and size.
  const sectionShape = (section, size) => (typeof section === 'object' ? section
    : { profile: section === 'square' ? { kind: 'rect', cx: 0, cy: 0, w: size, h: size } : { kind: 'circle', cx: 0, cy: 0, r: size / 2 } });

  // A closed outline with its offset curves, which a wall leaves for an ellipse or a freehand curve,
  // drawn again as splines through so many points of each (0: left as it is). The kernel closes the ends of
  // a pipe swept from offset curves with broken faces, at nearly every size. Those that run on
  // smoothly into one another become one spline, a closed one where they go all the way round;
  // every other edge is kept.
  const isOffset = (edge) => String(edge.geomType) === 'OFFSET_CURVE';
  function splined(wire, points) {
    if (!points || !wire.edges.some(isOffset)) return wire;
    // The edges in order round the outline, each as points along the way round.
    const left = wire.edges.map((edge) => ({ edge, pts: Array.from({ length: points + 1 }, (_, i) => tuple(edge.pointAt(i / points))) }));
    const round = [left.shift()];
    while (left.length) {
      const end = round[round.length - 1].pts[points];
      const gaps = left.map(({ pts }) => Math.min(dist(end, pts[0]), dist(end, pts[points])));
      const [next] = left.splice(gaps.indexOf(Math.min(...gaps)), 1);
      if (dist(end, next.pts[points]) < dist(end, next.pts[0])) next.pts.reverse();
      round.push(next);
    }
    const count = round.length;
    const way = ({ pts }, i) => unit(sub(pts[i + 1], pts[i]));
    // Smoothly: within 18 degrees, as these are the ways of the short chords beside the joint.
    const runsOn = (one, next) => isOffset(one.edge) && isOffset(next.edge) && dot(way(one, points - 1), way(next, 0)) > 0.95;
    const starts = round.map((_, i) => i).filter((i) => !runsOn(round[(i + count - 1) % count], round[i]));
    try {
      if (!starts.length) return r.assembleWire([smoothCurve(round.flatMap(({ pts }) => pts.slice(0, -1)))]);
      return r.assembleWire(starts.map((from, k) => {
        if (!isOffset(round[from].edge)) return round[from].edge;
        const to = k + 1 < starts.length ? starts[k + 1] : starts[0] + count;
        const run = Array.from({ length: to - from }, (_, i) => round[(from + i) % count]);
        return smoothCurve([run[0].pts[0], ...run.flatMap(({ pts }) => pts.slice(1))], false);
      }));
    } catch {
      return wire; // no spline goes through them
    }
  }

  // A section (shape) carried along a spine, its middle on the spine and its own y kept along up,
  // which is square to a flat spine. The section's x points to the right of the way the spine
  // sets off, or to the outside of a closed one.
  const pipedAlong = (...args) => walled(() => pipedWith(...args));
  function pipedWith(spine, up, shape) {
    const { start, out, across } = spineStart(spine, up);
    const flat = areasOf(shape.profile, HOME, shape.wall);
    if (flat.length !== 1) throw new Error('NO_SWEEP');
    const [[x0, y0], [x1, y1]] = flat[0].outer.boundingBox.bounds;
    const reach = Math.max(x1 - x0, 0) / 2;
    if (bendOf(spine) < reach + 1e-6) throw new Error('TIGHT_SWEEP');
    // Square to the spine where it starts, with its y as near up as that allows.
    const y = cross(across, out);
    const plane = { o: sub(sub(start, mul(out, (x0 + x1) / 2)), mul(y, (y0 + y1) / 2)), x: out, n: across };
    const [{ outer, holes }] = areasOf(shape.profile, plane, shape.wall);
    // The outlines as they are swept, in the order tried: the kernel cannot miter every one of them.
    const drawn = [outer, ...holes].some((wire) => wire.edges.some(isOffset))
      ? [32, 0, 16].map((points) => ({ outer: splined(outer, points), holes: holes.map((hole) => splined(hole, points)) }))
      : [{ outer, holes }];
    // The solid holds about the section's area along the path's length: less where its bends
    // overlap, a little more at mitered corners. The kernel can hand back a valid solid that
    // holds next to nothing, or one many times too big; those count as not made.
    const wanted = (areaIn(flat[0].outer) - flat[0].holes.reduce((sum, hole) => sum + areaIn(hole), 0)) * r.measureLength(spine);
    // One can also lose a stretch of the path: the middle of the path is looked for in a section
    // that has its middle in it.
    const middles = holes.length || !['circle', 'rect'].includes(shape.profile.kind) ? [] : spine.edges.flatMap((edge) => [0.2, 0.5, 0.8].map((at) => tuple(edge.pointAt(at))));
    const good = (solid, [least, most] = [0.3, 2]) => {
      if (!solid || !isValid(solid)) return null;
      const volume = r.measureVolume(solid);
      return volume > least * wanted && volume < most * wanted && holds(solid, middles) ? solid : null;
    };
    const circular = shape.profile.kind === 'circle' && !shape.profile.ry;
    const flatPath = spine.edges.every((edge) => [0, 0.21, 0.5, 0.83, 1].every((at) => Math.abs(dot(sub(tuple(edge.pointAt(at)), start), up)) < 1e-4));
    const cornered = (mode, thin = false) => {
      // Along a path that turns out of its plane, keeping the section's y along up shears it, thinner
      // the steeper the path: there it turns with the path instead, a round one always.
      for (const way of flatPath || !circular ? [up, null] : [null, up]) {
        for (const area of drawn) {
          let solid = piped(spine, area.outer, mode, way);
          for (const hole of area.holes) {
            const bore = solid && piped(spine, hole, mode, way);
            solid = bore ? solid.cut(bore) : null;
          }
          solid = good(solid, (flatPath || thin) && way ? undefined : [0.9, 1.1]);
          if (solid) return solid;
        }
      }
      return null;
    };
    const mitered = () => cornered('BRepBuilderAPI_RightCorner');
    // A round section, and a tube, can be made a side at a time where that fails too.
    const radiusOf = (wire) => { const [[left], [right]] = wire.boundingBox.bounds; return (right - left) / 2; };
    const balled = () => {
      let solid = beaded(spine, radiusOf(flat[0].outer));
      for (const hole of flat[0].holes) {
        const bore = solid && beaded(spine, radiusOf(hole));
        solid = bore ? solid.cut(bore) : null;
      }
      return good(solid, flatPath ? undefined : [0.9, 1.1]);
    };
    // Never the kernel's round corners out of a plane: they can write over its memory, which spoils
    // every operation after.
    const rounded = () => (flatPath && cornered('BRepBuilderAPI_RoundCorner')) || (circular ? balled() : null);
    // Corners are mitered, and rounded where the kernel cannot miter them. A corner sharper than
    // SHARP would be mitered into a long spike, so there rounding is tried first.
    const sharp = sharpest(spine) < SHARP;
    const solid = (sharp ? rounded() || mitered() : mitered() || rounded())
      // The steepest curves, with no corner to be made in pieces from, are made a little thin rather than not at all.
      || (!flatPath && atCorners(spine.edges).runs.length < 2 ? cornered('BRepBuilderAPI_RightCorner', true) : null);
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
  function beaded(spine, radius) {
    let solid = null;
    const ends = new Map(); // where edges end, and how many do there
    for (const edge of spine.edges) {
      const start = tuple(edge.startPoint);
      const ring = r.assembleWire([r.makeCircle(radius, start, unit(tuple(edge.tangentAt(0))))]);
      const alone = r.assembleWire([edge]);
      const tube = piped(alone, ring, 'BRepBuilderAPI_RightCorner', spineUp(alone));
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

  // The selected edges of a shape. One that has shrunk to a point, as at the pole of a ball, is no
  // path; none but such: NO_EDGE_PATH.
  function pickedEdges(shape, edges) {
    const all = shape.edges;
    const oc = r.getOC();
    const picked = [...new Set(edges)].map((i) => all[i]).filter((edge) => edge && !oc.BRep_Tool.Degenerated(edge.wrapped));
    if (!picked.length) throw new Error('NO_EDGE_PATH');
    return picked;
  }

  // Selected edges of a shape as a spine: the first, of several (see chainsOf).
  const edgeSpine = (shape, edges) => r.assembleWire(chainsOf(pickedEdges(shape, edges)).chains[0]);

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

  // A chain cut at its corners into runs of edges that go on smoothly, and those corners by name.
  function atCorners(chain) {
    const runs = [[]];
    const corners = new Map();
    const leaving = (edge, name) => (pointName(edge.startPoint) === name ? unit(tuple(edge.tangentAt(0))) : mul(unit(tuple(edge.tangentAt(1))), -1));
    const between = (one, two, shared) => {
      const point = [one.startPoint, one.endPoint].find((end) => shared(pointName(end)));
      return { name: pointName(point), point: tuple(point), smooth: dot(leaving(one, pointName(point)), leaving(two, pointName(point))) < -1 + 1e-4 };
    };
    const endsOf = (edge) => [pointName(edge.startPoint), pointName(edge.endPoint)];
    let last = null;
    chain.forEach((edge, i) => {
      if (i) {
        const corner = between(chain[i - 1], edge, (name) => endsOf(edge).includes(name) && (chain.length === 2 || name !== last));
        last = corner.name;
        if (!corner.smooth) { corners.set(corner.name, corner.point); runs.push([]); }
      }
      runs[runs.length - 1].push(edge);
    });
    // A loop's end is a corner too, or its last run goes on into its first.
    const [first, end] = [chain[0], chain[chain.length - 1]];
    const shared = chain.length > 1 ? endsOf(first).find((name) => endsOf(end).includes(name) && (chain.length > 2 || name !== last)) : null;
    if (shared && runs.length > 1) {
      const corner = between(end, first, (name) => name === shared);
      if (corner.smooth) runs[0] = [...runs.pop(), ...runs[0]];
      else corners.set(corner.name, corner.point);
    }
    return { runs, corners };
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
  // meeting there overlap rather than leave a notch. A straight edge there is made longer: with
  // another in line with it, the kernel cannot miter the corner at its other end.
  function runOn(spine, joints, by) {
    if (near(tuple(spine.startPoint), tuple(spine.endPoint))) return spine;
    const parts = spine.edges;
    const longer = (point, way) => {
      if (!joints.has(pointName(point))) return;
      const [from, to] = [tuple(point), add(tuple(point), mul(unit(way), by))];
      const i = parts.findIndex((edge) => [edge.startPoint, edge.endPoint].some((end) => near(tuple(end), from)));
      if (i < 0 || !straightEdge(parts[i])) return void parts.push(lineEdge(from, to)); // last: a wire takes only edges that meet it
      const [p, q] = [tuple(parts[i].startPoint), tuple(parts[i].endPoint)];
      parts[i] = near(p, from) ? lineEdge(to, q) : lineEdge(p, to);
    };
    longer(spine.startPoint, mul(tuple(spine.tangentAt(0)), -1));
    longer(spine.endPoint, tuple(spine.tangentAt(1)));
    return r.assembleWire(parts);
  }

  // The way nearest upward that is square to t.
  function squareTo(t) {
    const z = Math.abs(t[2]) > 0.999 ? [1, 0, 0] : [0, 0, 1];
    return unit(sub(z, mul(t, dot(z, t))));
  }

  // The way a sweep along edges keeps its section's y: square to the plane the edges lie in (the
  // mean plane of a chain that is not flat), upward rather than down. Along a straight chain, as
  // near upward as is square to it.
  function spineUp(spine) {
    const pts = pointsAround(spine, 24);
    let n = pts.reduce((sum, a, i) => add(sum, cross(a, pts[(i + 1) % pts.length])), [0, 0, 0]);
    const reach = len(sub(pts[pts.length - 1], pts[0])) + len(sub(pts[1], pts[0]));
    if (len(n) < 1e-6 * reach * reach) {
      n = squareTo(unit(sub(pts[pts.length - 1], pts[0])));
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
  // own y along up, the normal of a flat spine's plane; or, where that is null, turns with the spine
  // as little as it can.
  function piped(spine, wire, mode, way = HOME.n) {
    const oc = r.getOC();
    const builder = new oc.BRepOffsetAPI_MakePipeShell(spine.wrapped);
    const up = way && new oc.gp_Dir(...way);
    try {
      builder.SetTransitionMode(oc.BRepBuilderAPI_TransitionMode[mode]);
      // The side is fitted in pieces along the spine, 100 at most unless told otherwise. A freehand
      // line needs more, and past the limit the far end of the sweep is fitted badly, with no word of it.
      builder.SetMaxSegments(1000);
      if (up) builder.SetMode(up); // the section keeps its own y along up all the way: no twisting
      else builder.SetDiscreteMode();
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
      up?.delete();
    }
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
      builder.SetNonDestructive(true); // it widens the tolerances of the shapes it is given otherwise, which are kept, and one that fails spoils the next try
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

  return { alongPath, frameOf, spineStart, sectionShape, pipedAlong, edgeSpine, sweepableEdges, spineUp, atOnce };
}
