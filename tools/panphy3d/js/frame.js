/* PanPhy3D: the surface of a frame of straight round bars that meet at corners, for Sweep along
   all edges. Merging the bars takes the kernel about a tenth of a second for every bar, since it
   works out where each crosses every other at a corner. Bars of one radius that run out from one
   point cross in the plane half way between them, so the curves are known: this works them out,
   and kernel-sweep.js makes the faces from them and sews them.

   No DOM and no kernel, so Node can test it. */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => mul(a, 1 / len(a));
const TAU = 2 * Math.PI;
const SHORT = 1e-7; // an arc that turns less than this is none
const turned = (angle) => ((angle % TAU) + TAU) % TAU;

// How near two straight pieces come to each other (Ericson, Real-Time Collision Detection).
export function apart(p1, q1, p2, q2) {
  const [d1, d2, w] = [sub(q1, p1), sub(q2, p2), sub(p1, p2)];
  const [a, e, f] = [dot(d1, d1), dot(d2, d2), dot(d2, w)];
  const [b, c] = [dot(d1, d2), dot(d1, w)];
  const hold = (v) => Math.max(0, Math.min(1, v));
  const along = a * e - b * b;
  let s = along > 1e-12 * a * e ? hold((b * f - c * e) / along) : 0;
  let t = (b * s + f) / e;
  if (t < 0 || t > 1) {
    t = hold(t);
    s = hold((b * t - c) / a);
  }
  return len(sub(add(p1, mul(d1, s)), add(p2, mul(d2, t))));
}

// Round a bar that sets off along d from a corner, with the others setting off along the
// directions in `others`: where its side begins. Its angle is measured from x toward d × x, and
// its side begins at t = max(0, k cos(angle - at)) for each other, k radii along it, since a point
// of it is the bar's own where no other bar's line is nearer. Returns the arcs of that edge in
// order, { from, to, other, k, at }: other is the index of the bar it meets there, or -1 where it
// runs onto the ball at the corner (k 0).
export function rim(d, x, others) {
  const y = cross(d, x);
  const waves = others.map((other, index) => {
    const c = dot(d, other);
    const side = sub(other, mul(d, c));
    const s = len(side);
    return { other: index, k: s / (1 - c), at: s > 1e-12 ? Math.atan2(dot(side, y), dot(side, x)) : 0 };
  }).filter(({ k }) => k > 1e-9);
  const value = ({ k, at }, angle) => k * Math.cos(angle - at);
  const cuts = [];
  waves.forEach((one, i) => {
    cuts.push(one.at + Math.PI / 2, one.at - Math.PI / 2);
    for (const two of waves.slice(i + 1)) {
      const [a, b] = [one.k * Math.cos(one.at) - two.k * Math.cos(two.at), one.k * Math.sin(one.at) - two.k * Math.sin(two.at)];
      if (Math.hypot(a, b) < 1e-12) continue;
      const angle = Math.atan2(-a, b);
      cuts.push(angle, angle + Math.PI);
    }
  });
  const none = { other: -1, k: 0, at: 0 };
  if (!cuts.length) return [{ from: 0, to: TAU, ...none }];
  const sorted = cuts.map(turned).sort((a, b) => a - b);
  const arcs = [];
  sorted.forEach((from, i) => {
    const to = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + TAU;
    if (to - from < SHORT) return;
    const mid = (from + to) / 2;
    const top = waves.reduce((best, one) => (value(one, mid) > value(best, mid) ? one : best), none);
    const last = arcs[arcs.length - 1];
    if (last && last.other === top.other) last.to = to;
    else arcs.push({ from, to, ...top });
  });
  // The arc the count began part-way along is one with the last.
  if (arcs.length > 1 && arcs[0].other === arcs[arcs.length - 1].other) {
    const first = arcs.shift();
    arcs[arcs.length - 1].to = first.to + TAU;
  }
  return arcs;
}

const name = (p) => p.map((v) => Math.round(v * 1e4)).join(',');

// The corners of a frame of bars by name, each { o, rays }, a ray for each bar that sets off from it:
// { index, d }. Null where a bar has no length or an end meets fewer than three.
function cornersOf(bars) {
  const corners = new Map();
  for (const [index, { a, b }] of bars.entries()) {
    if (!(len(sub(b, a)) > 1e-6)) return null;
    for (const [p, q] of [[a, b], [b, a]]) {
      if (!corners.has(name(p))) corners.set(name(p), { o: p, rays: [] });
      corners.get(name(p)).rays.push({ index, d: unit(sub(q, p)) });
    }
  }
  return [...corners.values()].some(({ rays }) => rays.length < 3) ? null : corners;
}

// The edges of a bar's side at its two ends, as rim gives them, seen along one way round from x; each
// arc's other is the index of the bar it is beside.
function rimsOf(bars, corners, index) {
  const { a, b } = bars[index];
  const d = unit(sub(b, a));
  const x = unit(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  const at = (p, way) => {
    const others = corners.get(name(p)).rays.filter((ray) => ray.index !== index);
    return rim(mul(d, way), x, others.map((ray) => ray.d)).map((arc) => ({ ...arc, other: arc.other < 0 ? -1 : others[arc.other].index }));
  };
  const low = at(a, 1);
  const high = at(b, -1).map((arc) => ({ ...arc, from: turned(-arc.to), to: turned(-arc.to) + arc.to - arc.from, at: -arc.at })).sort((p, q) => p.from - q.from);
  return { d, x, low, high, length: len(sub(b, a)) };
}

// How wide the bars of a frame can be before they touch away from the corners they share, or what is
// cut off a bar's two ends meets; null where their ends do not meet three or more at a corner.
export function widest(bars) {
  const corners = cornersOf(bars);
  if (!corners) return null;
  const names = bars.map(({ a, b }) => [name(a), name(b)]);
  let most = Infinity;
  for (let i = 0; i < bars.length; i++) {
    for (let j = i + 1; j < bars.length; j++) {
      if (!names[i].some((one) => names[j].includes(one))) most = Math.min(most, apart(bars[i].a, bars[i].b, bars[j].a, bars[j].b) * 0.999);
    }
    const { low, high, length } = rimsOf(bars, corners, i);
    const cut = (arcs) => Math.max(...arcs.map(({ k }) => k));
    most = Math.min(most, (2 * length * 0.999) / (cut(low) + cut(high) || 1e-9));
  }
  return most;
}

// The faces of a frame of bars, each { a, b } from one point to another with radius r, whose ends
// meet three or more at a corner; or null where this does not describe it: an end that meets fewer,
// or bars too wide (widest).
//   sides   half of a bar's side each: { o, axis, x, low, high, from, length }. o is the bar's
//           start, and x the direction angles are measured from; low and high are the arcs of its
//           two edges, as rim gives them, cut to the half turn that begins at `from`.
//   balls   the part of the ball at each corner that shows: { o, arcs }, each { side, arc, way }, a
//           side that ends on it, its arc there, and which end: 1 its start, -1 the other.
// Two sides that meet, or a side and a ball, have the same arcs where they do.
export function barFrame(bars, r) {
  const most = widest(bars);
  if (most === null || 2 * r > most) return null;
  const corners = cornersOf(bars);
  const balls = new Map([...corners].map(([key, { o }]) => [key, { o, arcs: [] }]));
  const made = [];
  for (const [index, { a, b }] of bars.entries()) {
    const { d, x: start, low, high, length } = rimsOf(bars, corners, index);
    // Two halves, parted as far as can be from where its arcs end.
    const ends = [...low, ...high].flatMap(({ from, to }) => [from, to]);
    let [from, room] = [0, -1];
    for (let i = 0; i < 36; i++) {
      const angle = (i * Math.PI) / 36;
      const least = Math.min(...ends.map((end) => Math.abs(Math.sin(end - angle))));
      if (least > room + 1e-9) [from, room] = [angle, least];
    }
    made.push({ o: a, axis: d, x: start, y: cross(d, start), length, from, low, high, keys: [name(a), name(b)] });
  }
  // Where a bar's halves part, on its edge at a corner, the bar beside it there has a point too.
  const within = (arcs, angle) => arcs.map((arc) => [-TAU, 0, TAU].map((by) => ({ arc, angle: angle + by })).find((one) => one.angle > arc.from && one.angle < arc.to)).find(Boolean);
  const parts = new Map(); // corner, bar, bar beside it -> points
  for (const [index, bar] of made.entries()) {
    bar.keys.forEach((key, end) => {
      for (const angle of [bar.from, bar.from + Math.PI]) {
        const on = within(end ? bar.high : bar.low, angle);
        if (!on || on.arc.other < 0) continue;
        const t = on.arc.k * r * Math.cos(on.angle - on.arc.at);
        const to = `${key}|${on.arc.other}|${index}`;
        parts.set(to, [...(parts.get(to) || []), sidePoint(bar, r, angle, end ? bar.length - t : t)]);
      }
    });
  }
  const sides = [];
  for (const [index, bar] of made.entries()) {
    const cut = (arcs, end) => arcs.flatMap((arc) => {
      const points = arc.other < 0 ? [] : parts.get(`${bar.keys[end]}|${index}|${arc.other}`) || [];
      const at = points.map((p) => within([arc], turned(Math.atan2(dot(sub(p, bar.o), bar.y), dot(sub(p, bar.o), bar.x))))?.angle).filter((angle) => angle !== undefined);
      const stops = [arc.from, ...at.sort((p, q) => p - q), arc.to];
      return stops.slice(1).map((to, i) => ({ ...arc, from: stops[i], to }));
    });
    const half = (arcs, begin) => arcs.flatMap((arc) => [-TAU, 0, TAU].map((by) => ({ ...arc, from: Math.max(arc.from + by, begin), to: Math.min(arc.to + by, begin + Math.PI), at: arc.at + by }))).filter((arc) => arc.to - arc.from > SHORT).sort((p, q) => p.from - q.from);
    const [low, high] = [cut(bar.low, 0), cut(bar.high, 1)];
    for (const begin of [bar.from, bar.from + Math.PI]) {
      const side = { o: bar.o, axis: bar.axis, x: bar.x, y: bar.y, length: bar.length, from: begin, low: half(low, begin), high: half(high, begin) };
      sides.push(side);
      for (const [end, arcs] of [side.low, side.high].entries()) for (const arc of arcs) if (arc.other < 0) balls.get(bar.keys[end]).arcs.push({ side, arc, way: end ? -1 : 1 });
    }
  }
  // Where two bars run on in one line, all that is left of the ball is the circle between them.
  const shows = ({ o, arcs }) => arcs.some(({ side, arc }) => [arc.from, (arc.from + arc.to) / 2, arc.to].some((angle) => Math.abs(dot(sub(sidePoint({ ...side, o }, 1, angle, 0), o), arcs[0].side.axis)) > 1e-6));
  return { sides, balls: [...balls.values()].filter((ball) => ball.arcs.length && shows(ball)) };
}

// A point of a bar's side at an angle round it, t along it.
export const sidePoint = ({ o, axis, x, y = cross(axis, x) }, r, angle, t) => add(add(o, mul(axis, t)), add(mul(x, r * Math.cos(angle)), mul(y, r * Math.sin(angle))));
