// Back Garden: how the ground lies, and what stands on it. How it looks is in scene5.js.
import { fbm, noise, sm, rand, reseed } from './world.js?v=20261231b';
const { abs, hypot, max, min, sin, cos, PI } = Math, mix = (a, b, t) => a + (b - a) * t;
export const YARD = { x: 6.80, z: 6.00 }, PATIO = -2.25;
export const HILLS = [[-1.75, -1.0, .20, .11], [-1.15, -.55, .17, .09], [-2.05, -.35, .22, .13], [-1.40, .08, .19, .10], [-2.45, .30, .16, .08], [-.85, .30, .15, .08], [-2.65, -.85, .17, .10]];
export const PLOT = { x0: -6.2, x1: -3.5, z0: -1.55, z1: 1.35, step: .42 }, POND = { x: 1.75, z: 3.55, a: 1.42, b: .86, y: -.045 }, MUD = { x: .25, z: 1.35, r: .50 }, BED = { x: 3.0, z: -.35, a: .72, b: .46, h: .19 }, POOL = { x: 4.95, z: .95, r: .90, tube: .075, y: .115 }, ROCKS = { x: 5.15, z: 4.35, r: 1.30, h: .56 };
/** the way over the rockery: only half-buried stones lie on it */
export const CLIMB = [[4.95, 2.7], [4.90, 3.55], [4.80, 4.25], [5.35, 4.55], [5.95, 4.05], [6.25, 3.2], [6.25, 2.6]], climb = (x, z) => { let d = 9; for (let i = 1; i < CLIMB.length; i++) { const [a, b] = CLIMB[i - 1], [c, e] = CLIMB[i], u = c - a, v = e - b, t = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = min(d, hypot(x - a - u * t, z - b - v * t)); } return d; };
export const rough = (x, z) => sm(.12, -.12, hypot((x + 2.05) / 1.45, (z - 2.75) / 1.05) - 1 + (noise(x * 3, z * 3) - .5) * .3); // where nobody has mown
export const border = (x, z) => sm(.04, -.04, 4.98 - z + .16 * sin(x * 1.3) + 1.2 * sm(3.2, 4.0, x)) + sm(-6.28, -6.38, x + .12 * sin(z * 1.7)) * sm(1.5, 1.7, z); // the flower border
const inPond = (x, z) => hypot((x - POND.x) / POND.a, (z - POND.z) / POND.b) + (noise(x * 2.3, z * 2.3 + 5) - .5) * .16, inPlot = (x, z, m = 0) => x > PLOT.x0 - m && x < PLOT.x1 + m && z > PLOT.z0 - m && z < PLOT.z1 + m, inBed = (x, z) => max(abs(x - BED.x) - BED.a, abs(z - BED.z) - BED.b);
export const pond = (x, z) => hypot(x - POOL.x, z - POOL.z) < POOL.r ? POOL.y : inPond(x, z) < 1.1 ? POND.y : -99;
export function lawn(x, z) {
  const slab = sm(PATIO + .012, PATIO - .012, z); let h = (fbm(x * .5 + 5, z * .5, 3) - .5) * .10 * sm(PATIO, PATIO + .8, z) + (noise(x * 7, z * 7) - .5) * .006;
  for (const [a, b, r, t] of HILLS) { const d = hypot(x - a, z - b) / r; if (d < 1.2) h += t * (1 - sm(.05, 1.05, d + (noise(x * 11, z * 11) - .5) * .25)); }
  const p = sm(.0, .10, min(x - PLOT.x0, PLOT.x1 - x, z - PLOT.z0, PLOT.z1 - z)); if (p) h = mix(h, .052 * sin((z - PLOT.z0) / PLOT.step * 2 * PI - PI / 2) + (fbm(x * 6, z * 6, 2) - .5) * .05, p); // dug over in ridges
  h += .05 * border(x, z) + (fbm(x * 5, z * 5, 2) - .5) * .05 * border(x, z); { const d = hypot(x - MUD.x, z - MUD.z) / MUD.r; h -= .022 * sm(1.1, .5, d); h += (noise(x * 13, z * 13) - .5) * .02 * sm(1.1, .7, d); }
  { const d = inPond(x, z); h = mix(h, .012, sm(1.35, 1.12, d)); h -= .215 * sm(1.03, .72, d); }
  { const d = inBed(x, z); h = mix(h, 0, sm(.7, .2, d)); if (d < .006) h = max(h, BED.h * sm(.006, -.006, d)) + (d < -.05 ? (fbm(x * 9, z * 9, 2) - .5) * .03 : 0); }
  { const d = hypot(x - POOL.x, z - POOL.z); h = mix(h, 0, sm(1.9, 1.2, d)); }
  { const d = hypot(x - ROCKS.x, z - ROCKS.z) / ROCKS.r; h += ROCKS.h * .8 * (1 - sm(.10, 1.05, d + (fbm(x * 1.6, z * 1.6 + 8, 2) - .5) * .35)); }
  return mix(h, .070, slab);
}
export const ground = (x, z, h) => z < PATIO ? 22 : inPlot(x, z) || inBed(x, z) < 0 || border(x, z) > .5 || HILLS.some(([a, b, r]) => hypot(x - a, z - b) < r * .9) || hypot(x - ROCKS.x, z - ROCKS.z) < ROCKS.r * .85 ? 19 : hypot(x - MUD.x, z - MUD.z) < MUD.r ? 15 : inPond(x, z) < 1 ? 5 : rough(x, z) > .5 ? 20 : 21;
export function place(w) {
  reseed(909); const { side, run, deck, plank } = w.tools(), H = (x, z) => w.height(x, z), P = w.fun = { pots: [], gnomes: [], steps: [], crops: [], hose: [], fence: [] }, B = (x, y, z, a, t, l, yaw = 0, tilt = 0, o = {}) => w.box(x, y, z, a, t, l, yaw, tilt, { kind: 6, grip: .85, ...o }), ring = (x, y, z, ro, h, o = {}) => w.solids.push({ ring: 1, x, y, z, ro, ri: -1, h, r: ro + .05, grip: .8, a: 1, c: 1, kind: 6, ...o });
  w.start(); w.setCones([[.62, -3.18, .4]]);
  // the fence on three sides, and the back of the house
  const X = YARD.x + .08, Z = YARD.z + .08, slat = (x, z, yaw) => { const h = 1.16 + (rand() - .5) * .018; w.boards.push({ x, y: h / 2 - .02, z, w: .136, t: .016, l: h, yaw, tilt: PI / 2 + (rand() - .5) * .012 }); }; for (let x = -X; x < X; x += .146) slat(x, Z, 0); for (let z = -6.0; z < Z; z += .146) { slat(-X, z, PI / 2); slat(X, z, PI / 2); }
  for (const y of [.22, .92]) { w.boards.push({ x: 0, y, z: Z - .028, w: .070, t: .035, l: 2 * X, yaw: PI / 2, tilt: 0 }); for (const s of [-1, 1]) w.boards.push({ x: s * (X - .028), y, z: 0, w: .035, t: .07, l: 2 * Z, yaw: 0, tilt: 0 }); }
  for (const s of [-1, 1]) { B(s * (X + .45), .6, 0, .95, 2.4, 14); B(0, .6, s * (Z + .45), 15, s < 0 ? 6 : 2.4, .95); }
  // a raised bed made of sleepers, with a plank up each end
  { const b = BED, t = .085; for (const s of [-1, 1]) { plank(b.x, b.h / 2 - .01, b.z + s * (b.b + t / 2), 2 * b.a + 2 * t, b.h + .03, t, 0); plank(b.x + s * (b.a + t / 2), b.h / 2 - .01, b.z, t, b.h + .03, 2 * b.b, 0); } const e = b.b + t, y = b.h + .012; deck(b.x, H(b.x, b.z - e - .72) + .010, b.z - e - .72, b.x, y + .012, b.z - e + .05, .40, .022); deck(b.x, y + .012, b.z + e - .05, b.x, H(b.x, b.z + e + .72) + .010, b.z + e + .72, .40, .022); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const q of [.30, .55]) P.crops.push([b.x + s * q, b.z + (i - 1) * .30, .5 + rand() * .25]); }
  // vegetables along the ridges, with a lane left where the gardener walks
  { const p = PLOT; for (let k = 0; k < 7; k++) { const z = p.z0 + (k + .5) * p.step; if (z > p.z1 - .1) break; for (let x = p.x0 + .22; x < p.x1 - .1; x += .27) if (abs(x + 4.75) > .34) P.crops.push([x + (rand() - .5) * .05, z, .62 + rand() * .4]); } P.canes = [-6.0, 2.1]; }
  // the paddling pool, with planks over the side
  { const p = POOL, top = p.tube * 3.35; w.solids.push({ ring: 1, x: p.x, y: 0, z: p.z, ro: p.r + p.tube, ri: p.r - p.tube, h: top, r: p.r + .12, grip: .75, kind: 6 }); const a = p.z - p.r, b = p.z + p.r, y = top + .022; deck(p.x, H(p.x, a - .92) + .010, a - .92, p.x, y, a, .42, .022); deck(p.x, y, a, p.x, .030, a + .70, .42, .022); deck(p.x, .030, b - .70, p.x, y, b, .42, .022); deck(p.x, y, b, p.x, H(p.x, b + .92) + .010, b + .92, .42, .022); P.duck = [p.x - .55, p.z + .05]; }
  // stepping stones over the pond
  for (let i = 0; i < 7; i++) { const x = POND.x + 1.40 - i * .467, z = POND.z + .035 * sin(i * 2.3), r = .242 + rand() * .012, y = .012 + .020 * sin(i * 1.9), lo = H(x, z) - .05; P.steps.push({ x, z, r, y, lo }); ring(x, lo, z, r, y - lo, { kind: 2, grip: 1 }); }
  // the rockery. Of sixty arrangements tried with tools/course.mjs, number 27 is one of the three that can be climbed at any speed
  reseed(27); const big = ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'b0', 'b3', 'b4', 'b5'], small = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'a2']; for (let i = 0, n = 0; i < 9000 && n < 110; i++) { const a = rand() * 6.283, q = Math.sqrt(rand()), x = ROCKS.x + cos(a) * q * 1.30, z = ROCKS.z + sin(a) * q * 1.25, s = i < 900 ? .50 + rand() * .34 : .24 + rand() * .22; const way = climb(x, z), low = way < .16 + s * .42; if (z > 5.72 || x < 4.12 + s * .35 && z < 4.25 || low && (s > .45 || x > 5.1 && s > .37) || w.items.some(p => hypot(p.x - x, p.z - z) < (p.s + s) * .33)) continue; w.add((s > .42 ? big : small)[rand() * (s > .42 ? big : small).length | 0], x, z, s, low ? (x > 5.1 ? .16 + rand() * .06 : .12 + rand() * .06) : .04 + rand() * .10, rand() * 6.28, (rand() - .5) * .3, (rand() - .5) * .3); n++; }
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, k = 1.09 + rand() * .07, x = POND.x + cos(a) * POND.a * k, z = POND.z + sin(a) * POND.b * k; if (abs(z - POND.z) < .36) continue; w.add(small[rand() * 8 | 0], x, z, .18 + rand() * .16, .16, rand() * 6.28); } // stones round the pond, open at both ends
  w.add('log0', -5.35, 2.55, 1.15, .14, 1.3); w.add('log0', -3.1, 4.45, .9, .12, .2);
  // bricks on edge along the flower border
  P.edge = []; for (let x = -6.2; x < 6.7; x += .118) { let z = 4.4; while (border(x, z) < .5 && z < 6) z += .01; if (z > 5.9 || hypot(x - ROCKS.x, z - ROCKS.z) < 1.35) continue; P.edge.push([x, z - .03, (rand() - .5) * .16]); } for (let i = 0; i < P.edge.length; i += 3) { const [x, z] = P.edge[i]; B(x + .12, H(x, z) + .02, z, .36, .09, .07, 0, 0, { kind: 2 }); }
  // pots on the patio, gnomes in the grass
  for (const [x, z, s] of [[-2.0, -2.95, 1.15], [-3.05, -3.55, 1.25], [-4.1, -2.95, 1.1], [2.75, -4.9, 1.5], [3.35, -5.2, 1.1], [-1.25, -5.35, 1.4], [5.9, -3.1, 1.6], [6.2, -3.75, 1.2]]) { P.pots.push([x, z, s, rand() * 6]); ring(x, H(x, z), z, .125 * s, .215 * s); }
  for (const [x, z, yaw] of [[-3.55, 2.35, 2.2], [-4.25, 3.35, 2.6], [-3.35, 3.95, 3.0], [2.45, 2.35, -2.6]]) { P.gnomes.push([x, z, yaw]); ring(x, H(x, z) - .02, z, .070, .36); }
  P.chair = [-5.1, -4.55, .7]; for (const s of [-1, 1]) for (const q of [-1, 1]) { const [x, z] = side(...run(-5.1, -4.55, .7, q * .24), .7, s * .24); ring(x, .07, z, .035, .42); } P.can = [1.65, -2.75, 2.2]; ring(1.65, H(1.65, -2.75), -2.75, .10, .20); P.ball = [.75, -.55]; P.spade = [3.42, .27];
  // the hose, from the tap on the wall to the sprinkler
  { const K = [[2.0, -5.9], [2.05, -5.2], [1.5, -4.6], [2.3, -4.0], [2.2, -3.1], [1.2, -2.5], [1.35, -1.7], [2.05, -1.1], [1.75, -.35], [.95, .05], [1.35, .75], [.85, 1.2], [.42, 1.22]], c = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); for (let i = 0; i < K.length - 1; i++) for (let k = 0; k < 10; k++) { const q = j => K[max(0, min(K.length - 1, i + j))], t = k / 10; P.hose.push([c(q(-1)[0], q(0)[0], q(1)[0], q(2)[0], t), c(q(-1)[1], q(0)[1], q(1)[1], q(2)[1], t)]); } P.hose.push(K.at(-1)); for (let i = 1; i < P.hose.length; i++) { const [a, b] = P.hose[i - 1], [x, z] = P.hose[i], l = hypot(x - a, z - b); B((a + x) / 2, (H(a, b) + H(x, z)) / 2 + .010, (b + z) / 2, .020, .022, l + .01, Math.atan2(x - a, z - b)); } }
  P.spray = [MUD.x, MUD.z]; ring(MUD.x, H(MUD.x, MUD.z), MUD.z, .09, .15);
  w.off = (x, z, r = 0) => hypot(x, z + 3.7) > .7 + r;
}
