/* PanPhy3D: a closed outline moved in or out by a wall's thickness, for the outlines the kernel
   cannot move: where a curve bends more tightly than the wall is thick, the moved outline folds
   over itself, and the fold has to be cut away to leave a corner.

   No DOM and no kernel: it runs in the kernel's worker, and alone in Node for its tests. Points
   are [x, y], in millimeters. */

const FINE = (3 * Math.PI) / 180; // the most a curve turns between the points it is followed by
const COARSE = (8 * Math.PI) / 180; // and between the points of the outline handed back
const SMOOTH = (1 * Math.PI) / 180; // sides that meet at less than this run on into one another
const PIECES = 256; // each curve is followed by at least so many points
const PARTS = 24; // and handed back as at least so many

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const turn = (a, b) => Math.atan2(cross(a, b), dot(a, b)); // from the way a to the way b, to the left
const areaOf = (pts) => pts.reduce((sum, p, i) => sum + cross(p, pts[(i + 1) % pts.length]), 0) / 2;

// One side of the outline as points { u, p, d }: where it is and which way it runs at u, 0 to 1.
function followed({ kind, at, way }, pieces) {
  const point = (u) => ({ u, p: at(u), d: way(u) });
  if (kind === 'line') return [point(0), point(1)];
  const out = [point(0)];
  const between = (a, b, depth) => {
    if (depth && Math.abs(turn(a.d, b.d)) > FINE) {
      const mid = point((a.u + b.u) / 2);
      between(a, mid, depth - 1);
      between(mid, b, depth - 1);
    } else out.push(b);
  };
  let last = out[0];
  for (let i = 1; i <= pieces; i++) {
    const next = point(i / pieces);
    between(last, next, 6);
    last = next;
  }
  return out;
}

// The outline moved by s to its right (outward, as it runs counterclockwise), folds and all, as
// parts that join end to end: { kind, pts: [{ u, q }], q(u) }. The gap at a corner is rounded, as
// the kernel nearly always rounds it in an outline with curves.
function movedParts(sides, s) {
  const by = Math.abs(s);
  const moved = (p, d) => [p[0] + s * d[1], p[1] - s * d[0]];
  const parts = sides.map(({ side, points }) => ({
    kind: side.kind, pts: points.map(({ u, p, d }) => ({ u, q: moved(p, d) })), q: (u) => moved(side.at(u), side.way(u))
  }));
  return parts.flatMap((part, k) => {
    const next = parts[(k + 1) % parts.length];
    const { p, d } = sides[k].points[sides[k].points.length - 1];
    const angle = turn(d, sides[(k + 1) % parts.length].points[0].d);
    const [end, start] = [part.pts[part.pts.length - 1], next.pts[0]];
    if (Math.abs(angle) < SMOOTH) {
      start.q = end.q = add(end.q, d, s * Math.tan(angle / 2)); // where the two ways cross
      return [part];
    }
    // The corner of a fold: straight across, to be cut away with it.
    if (angle * s < 0) return [part, { kind: 'line', pts: [{ u: 0, q: end.q }, { u: 1, q: start.q }] }];
    const q = (u) => { const [c, w] = [Math.cos(angle * u), Math.sin(angle * u)]; return moved(p, [d[0] * c - d[1] * w, d[0] * w + d[1] * c]); };
    const steps = Math.ceil(Math.abs(angle) / FINE);
    return [part, { kind: 'arc', q, pts: Array.from({ length: steps + 1 }, (_, i) => ({ u: i / steps, q: i ? (i < steps ? q(i / steps) : start.q) : end.q })) }];
  });
}

// Where a closed line of points crosses itself: { i, t, j, u } for the pieces that start at points i
// and j and how far along each, and rise: whether the second crosses to the left of the first.
function crossings(path) {
  const n = path.length;
  const pieces = path.map((a, i) => {
    const b = path[(i + 1) % n];
    return { i, a, d: sub(b, a), x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) };
  }).sort((one, two) => one.x0 - two.x0);
  const found = [];
  pieces.forEach((one, k) => {
    for (let m = k + 1; m < n && pieces[m].x0 <= one.x1; m++) {
      const two = pieces[m];
      if (two.y0 > one.y1 || two.y1 < one.y0) continue;
      const apart = Math.abs(one.i - two.i);
      if (apart === 1 || apart === n - 1) continue;
      const den = cross(one.d, two.d);
      if (!den) continue;
      const gap = sub(two.a, one.a);
      const t = cross(gap, two.d) / den;
      const u = cross(gap, one.d) / den;
      if (t >= 0 && t < 1 && u >= 0 && u < 1) found.push({ i: one.i, t, j: two.i, u, rise: den > 0 });
    }
  });
  return found;
}

// The stretches of the path with the outline's area on their left and nothing on their right, by
// how many times the path winds round what is on its right: that changes by one at each crossing.
// Each stretch runs from one crossing to another. Null where the count does not come out.
function keptStretches(path, found) {
  const n = path.length;
  let first = 0;
  path.forEach((p, i) => { if (p[0] < path[first][0]) first = i; });
  // Nothing lies beyond the leftmost point, so the winding there is 0 on one side.
  const [before, here, after] = [path[(first + n - 1) % n], path[first], path[(first + 1) % n]];
  const start = cross(sub(here, before), sub(after, here)) >= 0 ? 0 : -1;
  const from = (at) => (at - first + n) % n;
  const events = found.flatMap((c) => [{ at: from(c.i + c.t), c, step: c.rise ? -1 : 1 }, { at: from(c.j + c.u), c, step: c.rise ? 1 : -1 }])
    .sort((a, b) => a.at - b.at);
  if (!events.length) return start === 0 ? [{ whole: true }] : [];
  let wind = start;
  const kept = [];
  events.forEach((event, k) => {
    wind += event.step;
    const next = events[(k + 1) % events.length];
    if (wind === 0) kept.push({ from: event.c, to: next.c, at: event.at + first, end: next.at + first + (k + 1 < events.length ? 0 : n) });
  });
  return wind === start ? kept : null;
}

// The stretches joined end to end into closed loops.
function joined(kept) {
  if (kept[0]?.whole) return [kept];
  const left = new Set(kept);
  const loops = [];
  for (const one of kept) {
    if (!left.has(one)) continue;
    const loop = [];
    for (let next = one; next && left.has(next); next = kept.find((k) => left.has(k) && k.from === loop[loop.length - 1].to)) {
      left.delete(next);
      loop.push(next);
    }
    if (loop[loop.length - 1].to !== one.from) return null;
    loops.push(loop);
  }
  return loops;
}

// A point's distance from a closed outline, by the points along it (line).
export function distanceTo(p, line) {
  let least = Infinity;
  for (let i = 0; i < line.length; i++) {
    const a = line[i];
    const d = sub(line[(i + 1) % line.length], a);
    const t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1)));
    least = Math.min(least, dist(p, add(a, d, t)));
  }
  return least;
}

// Few enough of a curve's points to draw a calm spline through, closer where it bends.
function thinned(pts, closed) {
  const total = pts.reduce((sum, p, i) => sum + (i ? dist(p, pts[i - 1]) : 0), 0);
  const out = [pts[0]];
  let [bend, run] = [0, 0];
  for (let i = 1; i + 1 < pts.length; i++) {
    const [a, b] = [sub(pts[i], pts[i - 1]), sub(pts[i + 1], pts[i])];
    run += Math.hypot(...a);
    bend += Math.abs(turn(a, b));
    // The spline is least sure of its way at an open end, so it is held more closely there.
    const near = closed ? 1 : Math.min(1, 0.25 + (4 * Math.min(i, pts.length - 1 - i)) / pts.length);
    if (run > total * 1e-4 && (bend > COARSE * near || run > (total / PARTS) * near)) {
      out.push(pts[i]);
      [bend, run] = [0, 0];
    }
  }
  if (closed) return out;
  if (out.length > 1 && run < total * 1e-4) out.pop();
  return [...out, pts[pts.length - 1]];
}

function tried(outline, s, pieces) {
  const by = Math.abs(s);
  const sides = outline.map((side) => ({ side, points: followed(side, pieces) }));
  const line = sides.flatMap(({ points }) => points.slice(0, -1).map(({ p }) => p));
  // How far the outline can bow from the points it is followed by.
  const bow = Math.max(...sides.flatMap(({ side, points }) => (side.kind === 'line' ? [0] : points.slice(1).map((b, i) => (dist(b.p, points[i].p) * Math.abs(turn(points[i].d, b.d))) / 8))));
  const parts = movedParts(sides, s);
  // The path: every part's points but its last, which starts the next one.
  const path = [];
  const owner = [];
  parts.forEach((part, k) => part.pts.slice(0, -1).forEach(({ q }, i) => { path.push(q); owner.push([k, i]); }));
  const n = path.length;
  const kept = keptStretches(path, crossings(path));
  const loops = kept && joined(kept);
  if (!loops) return null;

  // The part a place on the path is on, and how far along that.
  const placed = (at) => {
    const i = Math.floor(at) % n;
    const [part, k] = owner[i];
    const [a, b] = [parts[part].pts[k], parts[part].pts[k + 1]];
    return { part: parts[part], u: a.u + (b.u - a.u) * (at - Math.floor(at)), step: b.u - a.u };
  };
  // Just where two parts cross: by Newton's method, from where the lines between their points do.
  const meets = new Map();
  const meeting = (c) => {
    if (meets.has(c)) return meets.get(c);
    const start = mix(path[c.i], path[(c.i + 1) % n], c.t);
    const ends = [placed(c.i + c.t), placed(c.j + c.u)].map((end) => ({ ...end, first: end.u, spot: (u) => (end.part.kind === 'line' ? mix(end.part.pts[0].q, end.part.pts[1].q, u) : end.part.q(u)) }));
    let best = start;
    try {
      const rate = ({ spot, u, step }) => { const h = Math.min(step / 8, u, 1 - u) || step / 64; const k = 1 / (2 * h); return sub(spot(Math.min(1, u + h)), spot(Math.max(0, u - h))).map((v) => v * k); };
      const [a, b] = ends;
      for (let i = 0; i < 6; i++) {
        const gap = sub(b.spot(b.u), a.spot(a.u));
        if (Math.hypot(...gap) < by * 1e-9) break;
        const [da, db] = [rate(a), rate(b)];
        const den = cross(da, db);
        a.u += cross(gap, db) / den;
        b.u += cross(gap, da) / den;
      }
      const [p, q] = [a.spot(a.u), b.spot(b.u)];
      const stayed = ends.every(({ u, first, step }) => u >= 0 && u <= 1 && Math.abs(u - first) <= 2 * step);
      if (stayed && dist(p, q) < by * 1e-6) best = mix(p, q, 0.5);
    } catch { /* where the lines cross will do */ }
    meets.set(c, best);
    return best;
  };

  const out = [];
  for (const loop of loops) {
    // The loop as sides in order, each a line or the points of a curve, from corner to corner.
    const sidesOut = [];
    const push = (part, pts) => {
      if (pts.length > 1) sidesOut.push({ kind: part.kind, pts });
    };
    for (const stretch of loop) {
      const at = stretch.whole ? 0 : stretch.at;
      const end = stretch.whole ? n : stretch.end;
      let run = stretch.whole ? [path[0]] : [meeting(stretch.from)];
      let part = owner[Math.floor(at) % n][0];
      for (let i = Math.floor(at) + 1; i <= end; i++) {
        const [k, inPart] = owner[i % n];
        run.push(path[i % n]);
        if (inPart === 0 && i < end) {
          push(parts[part], run);
          run = [path[i % n]];
          part = k;
        }
      }
      if (!stretch.whole) run.push(meeting(stretch.to));
      push(parts[part], run);
    }
    const pts = sidesOut.flatMap((side) => side.pts.slice(0, -1));
    // An outline moved in so far that it closes up and opens again inside out is no outline.
    const every = Math.max(1, Math.floor(pts.length / 200));
    if (pts.some((p, i) => i % every === 0 && distanceTo(p, line) < by * (1 - 1e-4) - 2 * bow)) continue;
    const area = areaOf(pts);
    const ring = Math.abs(area) > by * by * 1e-4 && drawn(sidesOut, by); // no more than a speck is nothing
    if (ring) out.push({ sides: ring, area });
  }
  return out;
}

// A loop's sides made ready to draw: those that run on smoothly become one curve, slivers go, and a
// curve keeps only the points it needs. One closed curve where there is no corner.
function drawn(sides, by) {
  const long = ({ pts }) => pts.reduce((sum, p, i) => sum + (i ? dist(p, pts[i - 1]) : 0), 0);
  const sliver = by * 1e-4;
  const whole = sides.filter((side) => long(side) > sliver);
  if (!whole.length) return null;
  const spots = whole.map(({ kind, pts }) => ({ kind, pts: pts.filter((p, i) => i === 0 || i === pts.length - 1 || (dist(p, pts[i - 1]) > 1e-7 && dist(p, pts[pts.length - 1]) > 1e-7)) }));
  spots.forEach((side, i) => { spots[(i + 1) % spots.length].pts[0] = side.pts[side.pts.length - 1]; });
  const runsOn = (a, b) => a.kind === 'curve' && b.kind === 'curve' && Math.abs(turn(sub(a.pts[a.pts.length - 1], a.pts[a.pts.length - 2]), sub(b.pts[1], b.pts[0]))) < 6 * SMOOTH;
  const starts = spots.map((_, i) => i).filter((i) => !runsOn(spots[(i + spots.length - 1) % spots.length], spots[i]));
  if (!starts.length) return [{ kind: 'ring', pts: thinned([...spots.flatMap(({ pts }) => pts.slice(0, -1)), spots[0].pts[0]], true) }];
  return starts.map((from, k) => {
    const to = k + 1 < starts.length ? starts[k + 1] : starts[0] + spots.length;
    const run = Array.from({ length: to - from }, (_, i) => spots[(from + i) % spots.length]);
    const pts = [run[0].pts[0], ...run.flatMap((side) => side.pts.slice(1))];
    const ends = [pts[0], pts[pts.length - 1]];
    if (run[0].kind === 'line' || pts.length < 3) return { kind: 'line', pts: ends };
    return run[0].kind === 'arc' ? { kind: 'arc', pts: [ends[0], pts[pts.length >> 1], ends[1]] } : { kind: 'curve', pts: thinned(pts, false) };
  });
}

// A closed outline moved by a distance, outward (out) or inward, as the closed loops that are left:
// [{ sides, area }], the largest first. A side is { kind, pts }: a line between two points, an arc
// through three, a smooth curve through all of them, or a ring, one that closes on itself. There can
// be more than one loop: a narrow neck moved in closes up and leaves an outline either side of it,
// and a gap moved out closes up and leaves a hole. None where nothing is left.
// outline: its sides in order, each { kind, at(u), way(u) }: a line, arc or curve, the point u of the way
// along it, 0 to 1, and the way it runs there, one long. The loops run the way it does, and holes
// the other way.
export function movedOutline(outline, by, out) {
  const round = outline.flatMap(({ kind, at }) => (kind === 'line' ? [at(0)] : Array.from({ length: 32 }, (_, i) => at(i / 32))));
  const clockwise = areaOf(round) < 0;
  const facing = clockwise ? outline.map(({ kind, at, way }) => ({ kind, at: (u) => at(1 - u), way: (u) => way(1 - u).map((v) => -v) })).reverse() : outline;
  // Where a crossing falls just on a point, the winding does not come out: other points then do.
  let loops = null;
  for (const pieces of [PIECES, PIECES + 13, PIECES + 37]) if (!loops) loops = tried(facing, out ? by : -by, pieces);
  if (!loops) return [];
  if (clockwise) for (const { sides } of loops) { sides.reverse(); for (const side of sides) side.pts.reverse(); }
  return loops.sort((a, b) => Math.abs(b.area) - Math.abs(a.area));
}
