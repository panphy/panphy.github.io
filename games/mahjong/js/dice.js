/* Three dice thrown on the table: they fall, bounce off it, off each other and off the walls of tiles, and come to rest. The numbers
   are known beforehand, so a die is turned within its own tumbling shape until the right side ends on top.
     throwDice(values, { size, from, to, box, random })   from, to: [x, y]; box: [left, right, near, far]
       → { frames, knocks }   frames, 60 a second: for each die { p: [x, y, z], q: [x, y, z, w] }; knocks: [{ at, hard }] in seconds
     SIDES: which way each number faces on a die. 1, 2 and 3 run clockwise round their corner, as on Chinese dice. */
export const SIDES = { 1: [0, 0, 1], 2: [0, 1, 0], 3: [1, 0, 0], 4: [-1, 0, 0], 5: [0, -1, 0], 6: [0, 0, -1] };
const STEP = 1 / 960; const EVERY = 16; const LONGEST = 2.3; // seconds
const GRAVITY = 2.6; const BOUNCE = .58; const RUB = .26; // lighter than real ones, so that the eye can follow them

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - dot(a, b)];
export const rotate = (q, v) => { const t = cross(q, v).map((x) => 2 * x); const u = cross(q, t); return [0, 1, 2].map((i) => v[i] + q[3] * t[i] + u[i]); };
const unit = (q) => { const l = Math.hypot(...q); return q.map((x) => x / l); };

// The 24 ways a cube can stand.
const WAYS = (() => {
  const list = []; const h = Math.SQRT1_2; const seen = new Set();
  const grow = (q) => { const key = [[1, 0, 0], [0, 1, 0]].flatMap((v) => rotate(q, v).map(Math.round)).map((x) => x + 0).join(); if (seen.has(key)) return; seen.add(key); list.push(q); grow(unit(times(q, [h, 0, 0, h]))); grow(unit(times(q, [0, h, 0, h]))); };
  grow([0, 0, 0, 1]); return list;
})();

function tumble({ size, from, to, box, random }) {
  const half = size / 2; const round = size * .2; const arm = half - round; const spin = 6 / (size * size); // 1 over the moment of inertia, for a mass of 1
  const corners = Array.from({ length: 8 }, (_, i) => [i & 1 ? arm : -arm, i & 2 ? arm : -arm, i & 4 ? arm : -arm]);
  const way = [to[0] - from[0], to[1] - from[1]]; const far = Math.hypot(...way); const along = way.map((x) => x / far);
  const dice = [-1, 0, 1].map((side) => {
    const fast = far * (.75 + random() * .5) + .03; const aside = side * .10 + (random() - .5) * .10; // thrown together, and they spread a little
    return { p: [from[0] - along[1] * side * size * 1.5, from[1] + along[0] * side * size * 1.5, size * (3.2 + random() * 1.6)], v: [along[0] * fast - along[1] * aside, along[1] * fast + along[0] * aside, .10 + random() * .2],
      q: unit([0, 0, 0, 0].map(() => random() - .5)), w: [-along[1] * 24 + (random() - .5) * 26, along[0] * 24 + (random() - .5) * 26, (random() - .5) * 26] };
  });
  const planes = [[[0, 0, 1], 0], [[1, 0, 0], box[0]], [[-1, 0, 0], -box[1]], [[0, 1, 0], box[2]], [[0, -1, 0], -box[3]]];
  const frames = []; const knocks = []; let still = 0;
  for (let n = 0; n * STEP < LONGEST; n++) {
    for (const d of dice) {
      d.v[2] -= GRAVITY * STEP; for (let i = 0; i < 3; i++) d.p[i] += d.v[i] * STEP;
      const turn = times([...d.w, 0], d.q); d.q = unit(d.q.map((x, i) => x + turn[i] * .5 * STEP));
      const near = planes.filter(([up, at]) => dot(up, d.p) - at < size * .9); if (!near.length) continue;
      for (const c of corners) {
        const arm3 = rotate(d.q, c);
        for (const [up, at] of near) {
          const deep = at + round - dot(up, arm3) - dot(up, d.p); if (deep <= 0) continue;
          const r = arm3.map((x, i) => x - up[i] * round); const pull = cross(d.w, r); const v = d.v.map((x, i) => x + pull[i]); const into = dot(up, v);
          for (let i = 0; i < 3; i++) d.p[i] += up[i] * deep * .4;
          if (into >= 0) continue;
          const push = -into * (1 + (into < -.07 ? BOUNCE : 0)) / (1 + spin * (dot(r, r) - dot(up, r) ** 2));
          const slide = v.map((x, i) => x - up[i] * into); const speed = Math.hypot(...slide); const grip = speed < 1e-6 ? 0 : Math.min(RUB * push, speed / (1 + spin * dot(r, r))) / speed;
          const hit = up.map((x, i) => x * push - slide[i] * grip); const twist = cross(r, hit);
          for (let i = 0; i < 3; i++) { d.v[i] += hit[i]; d.w[i] += twist[i] * spin; }
          if (into < -.12) knocks.push({ at: n * STEP, hard: Math.min(1, -into / 1.1) });
        }
      }
    }
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { // against each other they are round
      const gap = dice[b].p.map((x, i) => x - dice[a].p[i]); const l = Math.hypot(...gap); const over = size * 1.32 - l; if (over <= 0) continue;
      const u = gap.map((x) => x / l); const closing = dot(dice[a].v, u) - dot(dice[b].v, u);
      for (let i = 0; i < 3; i++) { dice[a].p[i] -= u[i] * over * .1; dice[b].p[i] += u[i] * over * .1; if (closing > 0) { dice[a].v[i] -= u[i] * closing * .7; dice[b].v[i] += u[i] * closing * .7; } }
      if (closing > .12) knocks.push({ at: n * STEP, hard: Math.min(1, closing) });
    }
    if (n % EVERY) continue;
    frames.push(dice.map((d) => ({ p: [...d.p], q: [...d.q] })));
    still = dice.every((d) => Math.hypot(...d.v) < .012 && Math.hypot(...d.w) < 1) ? still + 1 : 0;
    if (still > 5) break;
  }
  const flat = dice.every((d) => d.p[2] < half * 1.04 && Math.max(...Object.values(SIDES).map((s) => rotate(d.q, s)[2])) > .9995);
  // In the middle, where they can be seen whole.
  const open = [0, 1].every((i) => { const long = box[i * 2 + 1] - box[i * 2]; const mid = (box[i * 2] + box[i * 2 + 1]) / 2; return Math.abs(dice.reduce((sum, d) => sum + d.p[i] / 3, 0) - mid) < long * .2 && dice.every((d) => Math.abs(d.p[i] - mid) < long / 2 - size * 1.1); });
  return still > 5 && flat && open ? { frames, knocks } : null;
}

export function throwDice(values, { random = Math.random, ...place }) {
  let roll = null; for (let i = 0; !roll; i++) roll = tumble({ ...place, random: i < 200 ? random : Math.random });
  const last = roll.frames.at(-1);
  const turns = values.map((value, i) => { // the sides that would end on top, in each of four ways round
    const fits = WAYS.filter((way) => rotate(last[i].q, rotate(way, SIDES[value]))[2] > .99); return fits[Math.floor(random() * fits.length)];
  });
  const knocks = []; for (const k of roll.knocks) { const p = knocks.at(-1); if (p && k.at - p.at < .018) p.hard = Math.max(p.hard, k.hard); else knocks.push({ at: k.at, hard: k.hard }); }
  return { knocks, frames: roll.frames.map((frame) => frame.map(({ p, q }, i) => ({ p, q: times(q, turns[i]) }))) };
}
