// Summer Beach: how the sand lies, and what people have left on it. How it looks is in scene4.js.
import { fbm, noise, sm, rand, reseed } from './world.js?v=20261231s';
const { abs, hypot, max, min, sin, cos, PI } = Math, mix = (a, b, t) => a + (b - a) * t;
export const SEA = -.10;
/** how far down the beach a place is: 0 is level sand, 3 is the edge of the water */
export const down = (x, z) => z - .24 * sin(x * .62 + 1) - .09 * sin(x * 1.7);
/* the sandcastle: a mound with a moat, a causeway up the front, a higher yard behind it, and a slide down to the sea */
export const FORT = { x: 2.6, z: -.45, a: .98, h: .25, x2: 2.6, z2: -.02, a2: .52, h2: .43 };
const box = (x, z, a, r) => { const p = max(0, abs(x) - a + r), q = max(0, abs(z) - a + r); return hypot(p, q) + min(0, max(abs(x) - a + r, abs(z) - a + r)) - r; };
export const HOLE = { x: -.75, z: .62, r: .40, d: .04 }, POOLS = { x: 5.35, z: 2.75 };
const dune = (x, z, a, b, r, s, h) => h * sm(1, .1, hypot((x - a) / r, (z - b) / s));
export function sand(x, z) {
  const t = down(x, z), q = max(0, t - 1.2) / 4.2, wet = sm(1.4, 2.1, t); let h = -.30 * min(2.4, q ** 1.3);
  h += (1 - wet) * ((fbm(x * .7 + 3, z * .7, 3) - .5) * .11 + (fbm(x * 3.1, z * 3.1 + 40, 2) - .5) * .045) * sm(.5, 1.3, hypot(x, z + 3.6)); h += wet * (noise(x * 2.2, z * 1.4 + 9) - .5) * .018;
  const wob = (fbm(x * .55 + 11, z * .55, 3) - .5); // the dunes, behind and to both sides
  h += 1.05 * sm(-4.35, -6.9, z + wob * 1.8) * (.70 + .7 * fbm(x * .42, 5, 2)); h += (.80 * sm(-5.0, -7.4, x + wob) + .75 * sm(5.7, 7.9, x + wob)) * sm(2.2, .2, t);
  h += dune(x, z, -4.35, -2.0, 1.05, .85, .44) + dune(x, z, -5.35, -.25, 1.0, 1.0, .40) + dune(x, z, 5.1, -2.6, 1.0, .95, .36);
  const F = FORT, d = box(x - F.x, z - F.z, F.a, .30), near = sm(1.1, .55, d); if (near) {
    h = mix(h, 0, near); h -= .10 * sm(.10, .19, d) * sm(.46, .33, d); h = max(h, F.h * sm(.10, -.045, d));
    const d2 = box(x - F.x2, z - F.z2, F.a2, .16); h = max(h, F.h2 * sm(.06, -.05, d2));
    const lane = (a, w) => sm(w + .07, w - .02, abs(x - F.x - a)); h = max(h, mix(-.1, F.h * sm(-2.35, -1.36, z - 0), lane(0, .33 - .05 * sm(-1.75, -1.4, z)) * sm(.1, 0, z))); // up to the gate
    h = max(h, mix(-.1, F.h + (F.h2 - F.h) * sm(-1.02, -.48, z) * (z < -.4 ? 1 : 0), lane(0, .23) * sm(-1.4, -1.25, z) * sm(.1, 0, z)));
    h = max(h, mix(-.1, mix(F.h2, -.01, sm(.44, 1.55, z)), lane(0, .31) * sm(.2, .3, z) * sm(1.75, 1.5, z)));
  }
  { const a = hypot(x - HOLE.x, z - HOLE.z), n = (noise(x * 6, z * 6) - .5) * .05; h -= HOLE.d * sm(HOLE.r + .05 + n, HOLE.r - .13 + n, a); h += .15 * sm(.36, .02, hypot(x - HOLE.x + .78, (z - HOLE.z + .12) * .8)); } // a hole someone dug, and what came out of it
  { const c = 2.6 + .05 * sin(z * 7), g = sm(.13, .04, abs(x - c)) * sm(1.62, 1.8, z) * sm(3.4, 3.0, z); h -= .055 * g; } // a channel for the tide
  return h;
}
export const ground = (x, z, h) => { const t = down(x, z), F = FORT; return h < SEA + .004 ? 5 : t > 1.75 || box(x - F.x, z - F.z, F.a, .3) < .50 || abs(x - F.x) < .42 && z > -2.45 && z < 1.8 || hypot(x - HOLE.x, z - HOLE.z) < HOLE.r - .04 ? 18 : 10; };
export function place(w) {
  reseed(808); const { side, run, deck, plank } = w.tools(), F = FORT, H = (x, z) => w.height(x, z), P = w.fun = { towers: [], walls: [], shells: [], stars: [], posts: [], grass: null };
  const B = (x, y, z, a, t, l, yaw = 0, tilt = 0, o = {}) => w.box(x, y, z, a, t, l, yaw, tilt, { kind: 18, grip: .86, ...o }), ring = (x, y, z, ro, h, o = {}) => w.solids.push({ ring: 1, x, y, z, ro, ri: -1, h, r: ro + .05, grip: .8, a: 1, c: 1, ...o });
  w.start(); w.setCones([[.62, -3.18, .4]]);
  // sandcastle towers, turned out of buckets, and the walls between them
  const tower = (x, z, r, h, y) => { P.towers.push({ x, y, z, r, h }); ring(x, y - .06, z, r, h + .06); }; for (const s of [-1, 1]) { tower(F.x + s * .84, F.z - .84, .150, .27, F.h); tower(F.x + s * .84, F.z + .84, .150, .27, F.h); tower(F.x + s * .40, F.z - .86, .105, .33, F.h); tower(F.x2 + s * .41, F.z2 + .38, .095, .22, F.h2); }
  const wall = (x, z, l, yaw, y = F.h, h = .10) => { P.walls.push({ x, y, z, l, yaw, h }); B(x, y + h / 2 - .02, z, .07, h + .04, l, yaw); }; for (const s of [-1, 1]) { wall(F.x + s * .89, F.z, 1.42, 0); wall(F.x + s * .62, F.z - .88, .26, PI / 2); wall(F.x + s * .60, F.z + .88, .32, PI / 2); }
  // the hole, and in it a boulder with a surfboard balanced on top. The board itself is in loose.js, since it moves
  { const y = (H(HOLE.x - .08, HOLE.z - .76) + H(HOLE.x + .08, HOLE.z + .76)) / 2 + .105, it = w.add('n2', HOLE.x, HOLE.z, .48, 0, PI / 6); it.x9 = 1; let P0 = [0, 0, -9]; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) for (let q = it.y + .5; q > it.y + .2 && q > P0[2]; q -= .003) if (w.inside(it, it.x + i * .02, q, it.z + j * .02)) { P0 = [i * .02, j * .02, q]; break; }
    it.x -= P0[0]; it.z -= P0[1]; it.y += y - P0[2]; P.surf = { x: HOLE.x, y, z: HOLE.z, yaw: .10 + PI }; } // its highest point is what the board lies on
  // a groyne: old timber running out into the sea, with one bay broken down
  for (let i = 0; i < 13; i++) { const z = .35 + i * .56, x = -3.65 + sin(i * 2.1) * .012, top = .30 - .012 * i + sin(i * 5) * .03, low = H(x, z); P.posts.push({ x, z, y0: low - .1, y1: top }); B(x, (low + top) / 2, z, .105, top - low, .105, 0, 0, { kind: 3 }); if (i === 12 || i === 2) continue; const zz = z + .28, g = H(x, zz); for (let y = g + .02, k = 0; y < top - .07 && k < 4; y += .098, k++) plank(x + .066, y, zz, .030, .092, .57, 0, 0); }
  { const z = .35 + 2.5 * .56, x = -3.65, g = H(x, z); plank(x - .20, g + .035, z - .10, .16, .030, .86, PI / 2 + .10, .07); plank(x + .16, g + .030, z + .11, .16, .030, .80, PI / 2 - .08, -.05); }
  // someone's afternoon: parasol, towel, deckchair, cool box
  P.shade = { x: -2.05, z: -1.15, h: 1.55, r: .92 }; ring(P.shade.x, H(-2.05, -1.15) - .1, P.shade.z, .020, 1.7, { kind: 6 });
  P.towels = [{ x: -1.45, z: -.95, yaw: .22, a: .74, l: 1.36, c: 0 }, { x: 4.55, z: -.35, yaw: -.5, a: .70, l: 1.30, c: 1 }];
  P.chair = { x: -2.75, z: -.55, yaw: 2.55 }; for (const s of [-1, 1]) { const [x, z] = side(P.chair.x, P.chair.z, P.chair.yaw, s * .27); B(x, H(x, z) + .17, z, .05, .36, .86, P.chair.yaw, 0, { kind: 3 }); }
  P.box = { x: -2.62, z: -1.72, yaw: 3.1 }; { const b = P.box, g = H(b.x, b.z), [x, z] = run(b.x, b.z, b.yaw, .19); B(b.x, g + .12, b.z, .50, .26, .30, b.yaw, 0, { kind: 6, grip: .8 }); B(x, g + .37, z, .50, .28, .05, b.yaw, .35, { kind: 6 }); } // the box, open toward the chair, and its lid behind
  P.ball = { x: .62, z: -.10, r: .165 }; // it rolls, so it is not one of the fixed things
   P.spade = { x: 1.02, z: 1.02, yaw: 1.2 }; { const y = H(1.02, 1.02); B(1.02, y + .012, 1.02, .032, .028, .52, 1.2, 0, { kind: 6 }); }
  // the way down through the dunes
  { const y0 = H(0, -6.6) + .06, y1 = H(0, -4.35) + .02; deck(0, y0, -6.6, 0, y1, -4.35, .86, .024); }
  // rock pools at one end, driftwood at the other
  const N = ['n0', 'n1', 'n2', 'n3', 'n4'], A = (n, x, z, s, k, y, a = 0, b = 0) => w.add(n, x, z, s, k, y, a, b);
  for (let i = 0, n = 0; i < 3000 && n < 46; i++) { const a = rand() * 6.283, r = Math.sqrt(rand()), x = POOLS.x + cos(a) * r * 1.6, z = POOLS.z + sin(a) * r * 1.75, s = .16 + rand() * rand() * .62; if (w.items.some(p => hypot(p.x - x, p.z - z) < (p.s + s) * .37)) continue; const it = A(N[rand() * 5 | 0], x, z, s, .16 + rand() * .12, rand() * 6.28, (rand() - .5) * .3, (rand() - .5) * .3); it.wet = 1; n++; }
  w.items = w.items.filter(p => p.s < .3 || hypot(p.x - 6.05, p.z - 2.85) > .5); // nothing big in the way at the gate in the surf, where the foam hides it
  A('qlog0', -1.25, 1.95, 1.05, .05, 1.25); A('qlog0', 4.35, -1.55, .85, .05, 2.3); A('qlog0', -5.45, .95, 1.1, .10, 1.45); A('qlog0', .85, 2.35, .62, .05, 2.6);
  for (const [n, x, z, s] of [['n1', -5.6, -3.5, .7], ['n3', 6.3, -.9, .8], ['n0', 1.35, -2.85, .30], ['n2', -.9, -2.4, .22]]) A(n, x, z, s, .2, rand() * 6);
  for (let i = 0, n = 0; i < 900 && n < 44; i++) { const x = (rand() * 2 - 1) * 6.4, t = 1.45 + rand() * 1.3, z = t + (rand() - .5) * .3, s = .030 + rand() * rand() * .085; if (abs(x - F.x) < .5) continue; (n % 7 === 3 ? P.stars : P.shells).push({ x, z, s: n % 7 === 3 ? .055 + rand() * .03 : s, yaw: rand() * 6.28 }); n++; } P.shells.push({ x: .35, z: 1.35, s: .17, yaw: 2 });
  w.off = (x, z, r = 0) => hypot(x, z + 3.7) > .7 + r && (abs(x) > .5 + r || z > -4) && box(x - F.x, z - F.z, F.a, .3) > .5 + r;
}
