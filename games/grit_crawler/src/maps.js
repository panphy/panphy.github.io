// The four places. Each one says how its land lies, what the ground is made of, and what people have left there.
import { SEA, sand, ground as beachKind, place as beachPlace } from './beach.js?v=20270101h';
import { lawn, ground as gardenKind, place as gardenPlace, pond, YARD } from './garden.js?v=20270101h';
import { fbm, noise, sm, rand, reseed, streamZ } from './world.js?v=20270101h';
const { abs, hypot, max, min, sin, cos, floor, PI } = Math, D = PI / 180;
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };
const dome = (x, z, cx, cz, rx, rz, h, e = .35) => h * sm(1, e, hypot((x - cx) / rx, (z - cz) / rz));
const terr = (h, s, w) => { const q = h / s, n = floor(q); return (n + sm(.5 - w, .5 + w, q - n)) * s; };
/** distance to a line of points [x, z, y], and the height it asks for there */
const along = (x, z, P, o) => { let d = 99, y = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], t = min(1, max(0, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz))), q = hypot(x - a[0] - ux * t, z - a[1] - uz * t); if (q < d) { d = q; y = a[2] + (b[2] - a[2]) * t; } } o[0] = d; o[1] = y; return o; };
const O = [0, 0];

/* ---------- canyon: bare sandstone, smooth and steep */
const SLOT = [[-3.62, -2.1, 0], [-3.42, -1.0, 0], [-3.80, 0, 0], [-3.50, 1.3, 0]], FIN = [[1.15, 2.25, .42], [.3, 2.55, .25], [-1.2, 3.1, .62], [-2.3, 3.28, .58], [-3.15, 3.3, .06]];
/** the ledge: a shelf along a rock wall that leans out over the drop. Its middle winds a little, and it is highest halfway. */
export const SHELF = { a: -3.05, b: .15, mid: x => -5.0 + .10 * sin(x * 2.9), up: x => .34 * sm(-3.05, -2.25, x) * sm(.15, -.65, x), lean: x => .50 * sm(-2.75, -2.1, x) * sm(-.05, -.75, x), nose: x => Math.exp(-(((x + 1.15) / .30) ** 2)),
  /** loose sand lies on the outer half of it */
  sand: (x, z) => x > -2.45 && x < -.35 && z - SHELF.mid(x) > .02 + .05 * sin(x * 7) + .07 * sin(x * 3.1) && z - SHELF.mid(x) < .36 };
/** the boulder that the slab lies balanced on, and how high its top stands */
export const KNOB = { x: 5.30, z: .15, h: .150 };
/** The cracks in the big dome, where the rock has split: lines of x, z, and half the width at the top. One runs up the climb, the others across it. */
const CRACKS = [[[2.70, -.45, .060], [2.48, .05, .060], [2.66, .45, .062], [2.42, .95, .060], [2.58, 1.55, .050]], [[1.45, .12, .045], [2.05, .02, .050], [2.48, .05, .050], [3.05, .33, .050], [3.60, .30, .045]], [[1.50, .95, .045], [2.0, .62, .050], [2.66, .45, .050]], [[2.42, .95, .050], [2.95, .80, .050], [3.65, 1.05, .045]], [[1.55, 1.50, .045], [2.10, 1.22, .050], [2.42, .95, .050]]];
/** Two broken ledges, one above the other: z of each, and the x where its edge has crumbled and lets a truck up. */
export const STAIR = { x: 5.0, half: .92, rise: .22, steps: [[-4.12, 4.60], [-2.78, 5.38]] };
/** A gully winding through a block of rock: x, z and the height of its floor. Its walls take turns at being the steep one. */
export const GULLY = [[5.30, 1.95, 0], [5.36, 2.55, .09], [5.12, 3.10, .22], [5.18, 3.65, .30], [4.78, 4.22, .24], [4.10, 4.55, .10], [3.15, 4.70, 0]];
/** A low shelf of rock that water has drilled full of holes: x, z and radius */
export const POTS = { x: -1.20, z: .30, rx: 1.20, rz: 1.15, h: .24, holes: [[-1.22, .86, .24], [-.60, .74, .21], [-1.84, .72, .21], [-.84, .24, .20], [-1.54, .20, .24], [-.34, .16, .15], [-2.10, .12, .15], [-1.22, -.30, .17], [-.52, -.24, .14], [-1.78, -.36, .18]] };
const canyon = (x, z) => {
  const wx = x + (fbm(x * .9, z * .9 + 30, 2) - .5) * .35, wz = z + (fbm(x * .9 + 40, z * .9, 2) - .5) * .35; let h = (fbm(x * .5, z * .5 + 7, 3) - .5) * .10 * sm(.6, 1.4, hypot(x, z + 3.5)) + (noise(x * 5, z * 5) - .5) * .008;
  let a = dome(wx, wz, 2.5, 1.75, 2.5, 2.10, .74, .25); const led = sm(1.2, .75, abs(x - 2.5)) * sm(1.75, 1.35, z); a += (terr(a, .078, .17) - a) * led * .25; h = smax(h, a - .03, .16);
  if (x > 1.2 && x < 3.9 && z > -.7 && z < 1.8 && h > .03) { let c = 0; for (const C of CRACKS) for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], t = min(1, max(0, ((wx - a[0]) * ux + (wz - a[1]) * uz) / (ux * ux + uz * uz))), w = a[2] + (b[2] - a[2]) * t; c = max(c, sm(w + .018, w - .018, hypot(wx - a[0] - ux * t, wz - a[1] - uz * t))); } h -= c * min(.085, h * .7); }
  { const P = POTS; const e = .30 * (noise(x * 1.5 + 20, z * 1.5) - .5); let a = dome(wx + e, wz - e, P.x, P.z, P.rx, P.rz, P.h, .64); if (a > .01) { for (const [X, Z, r] of P.holes) a -= .205 * min(1, a / P.h) * sm(r, r - .05, hypot(wx - X, wz - Z)); h = max(h, a); } }
  { const S = STAIR, out = abs(wx - S.x) / (S.half + .34 * (noise(z * 1.9 + 11, x > S.x ? 3.5 : 8.5) - .5)), side = sm(1.07, .95, out) * sm(-.70, -1.98, z); if (side > 0) { let a = 0; S.steps.forEach(([q, g], i) => { const on = z - q - .05 * sin(x * 5 + i * 2) - .09 * (noise(x * 3.3, i * 7 + 2) - .5) - .24 * min(1, out) ** 6, low = Math.exp(-(((x - g) / .28) ** 4)), ramp = sm(0, 1, on / .46); a += S.rise * (sm(0, .035, on) * (1 - low) + (ramp + (terr(ramp, .3334, .30) - ramp) * .6) * low); }); h = max(h, a * side); } }
  { const q = hypot((wx - 4.85) / 1.68, (wz - 3.62) / 1.55); if (q < 1) { const m = .66 * sm(1, .80, q); let d = 99, y = 0, u = 0, len = 0, s = 0; for (let i = 0; i < GULLY.length - 1; i++) { const a = GULLY[i], b = GULLY[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], l = hypot(ux, uz), t = min(1, max(0, ((x - a[0]) * ux + (z - a[1]) * uz) / (l * l))), k = hypot(x - a[0] - ux * t, z - a[1] - uz * t); if (k < d) { d = k; y = a[2] + (b[2] - a[2]) * t; u = ux * (z - a[1]) - uz * (x - a[0]); s = len + l * t; } len += l; } const v = .62 + .42 * sin(s * 3.1) * (u > 0 ? 1 : -1); h = max(h, min(m + (terr(m, .16, .16) - m) * .5, y + v * hypot(d, .025) + 2.6 * max(0, d - .24))); } }
  h = smax(h, dome(wx, wz, -5.6, -3.7, 1.3, 1.0, .5, .2), .15);
  along(x, z, FIN, O); h = smax(h, O[1] * sm(.80, .19, O[0]), .06);
  along(x, z, SLOT, O); const wall = (.92 + .25 * (fbm(x * 2, z * 2, 2) - .5)) * sm(.33, .47, O[0]) * sm(1.18, .75, O[0]) * sm(-2.0, -1.55, z) * sm(1.2, .8, z); h = smax(h, wall + (terr(wall, .16, .16) - wall) * .55, .05);
  if (x > SHELF.a - .1 && x < SHELF.b + .1 && z < -3.9) { const y = SHELF.up(x), o = z - SHELF.mid(x), q = y - SHELF.lean(x) * o + .55 * y / .34 * sm(-.27 + .30 * SHELF.nose(x), -.62 + .30 * SHELF.nose(x), o); h = max(h, h + (q - h) * sm(.44, .24, o) * sm(-1.25, -.85, o) * sm(0, .03, y)); } // down toward +z
  const e = max(abs(x) / 7.0, abs(z) / 6.1) + (fbm(x * .7 + 5, z * .7, 3) - .5) * .20, up = (1.0 + 2.6 * sm(.35, .75, fbm(Math.atan2(z, x) * 1.6 + 9, 4, 2))) * sm(.93, 1.30, e); if (up > 0) h += up + (terr(up, .27, .13) - up) * .75; return h;
};
/* ---------- workshop */
const ROOM = { x: 5.6, z: 4.72 };
/** The trolley's crossing: its middle, its heading, how far apart the decks are, and how high. */
export const FERRY = { x: 1.35, z: -1.25, yaw: -119 * D, gap: 1.16, y: .11 };

const place = {
  canyon(w) {
    reseed(515); const A = (n, x, z, s, k, y, a = 0, b = 0) => w.add(n, x, z, s, k, y, a, b);
    w.start(); w.setCones([[.62, -3.18, .4]]);
    A('n1', 1.25, -.35, .62, .16, .6); A('n2', 4.35, .2, .9, .16, 2); A('n3', 3.7, -.65, .55, .12, 1); A('n0', -2.05, -.75, .7, .10, 2.2); A('n3', -5.1, 2.3, 1.1, .14, .5); A('n2', -5.4, .3, 1.0, .18, 1.2); A('n0', .4, 4.5, 1.3, .12, .2); A('n1', -4.7, -3.2, .7, .16, 4); A('qlog0', 1.75, -1.25, 1.25, .035, .95);
    const N = ['n0', 'n1', 'n2', 'n3', 'n4'], lane = (x, z) => { let d = 9, p = START; for (const g of COURSES.canyon.gates) { const ux = g[0] - p[0], uz = g[1] - p[1], t = min(1, max(0, ((x - p[0]) * ux + (z - p[1]) * uz) / (ux * ux + uz * uz + 1e-6))); d = min(d, hypot(x - p[0] - ux * t, z - p[1] - uz * t)); p = g; } return d; },
      shaped = (x, z, r) => abs(x - STAIR.x) < STAIR.half + r && z > -4.7 - r && z < -.7 + r || x > SHELF.a - 1.1 - r && x < SHELF.b + .6 + r && z < -4.1 + r || hypot((x - 4.85) / (1.68 + r), (z - 3.62) / (1.55 + r)) < 1 || hypot((x - POTS.x) / (POTS.rx + r), (z - POTS.z) / (POTS.rz + r)) < 1 || abs(x - 2.5) < 1.3 + r && z > -.6 - r && z < 1.9; // nothing lies about on the worked pieces
    for (let i = 0, n = 0; i < 3000 && n < 30; i++) { const x = (rand() * 2 - 1) * 6.6, z = (rand() * 2 - 1) * 5.6, s = .16 + rand() * rand() * .5; if (lane(x, z) < .42 + s * .5 || shaped(x, z, s * .5) || hypot(x, z + 3.5) < 1 || along(x, z, SLOT, O)[0] < .9) continue; if (w.items.some(p => hypot(p.x - x, p.z - z) < (p.s + s) * .5)) continue; A(N[rand() * 5 | 0], x, z, s, .12 + rand() * .1, rand() * 6.28, (rand() - .5) * .3, (rand() - .5) * .3); n++; }
    w.items = w.items.filter(p => p.n === 'qlog0' || !inGate(COURSES.canyon, p) && !(p.x > SHELF.a - .6 && p.x < SHELF.b + .6 && abs(p.z + 4.9) < .8) && hypot(p.x - KNOB.x, p.z - KNOB.z) > .55 + p.s * .5); // the scatter keeps off the routes, but not off every gate
    for (let i = 0, n = 0; i < 6000 && n < 110; i++) { const x = (rand() * 2 - 1) * 6.4, z = (rand() * 2 - 1) * 5.5, s = .035 + rand() * rand() * .10; if (shaped(x, z, .03) || canyon(x, z) > .16 || lane(x, z) < .16 || hypot(x, z + 3.7) < .5) continue; A(N[rand() * 5 | 0], x, z, s, .14, rand() * 6.28, (rand() - .5) * .8, (rand() - .5) * .8); n++; }
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + rand() * .2, r = 1.0 + rand() * .16, clear = !shaped(cos(a) * 7.1 * r, sin(a) * 6.1 * r, .45); if (!clear) continue; const q = A(N[rand() * 5 | 0], cos(a) * 7.1 * r, sin(a) * 6.1 * r, .6 + rand() * .9, .14, rand() * 6.28, (rand() - .5) * .2, (rand() - .5) * .2); if (w.seat(q.x, q.z, q.s, q.n) > .15) w.items.pop(); } // a boulder stands at the foot of the wall, never stuck halfway up it
    { const { x, z, h } = KNOB, y = w.height(x, z) + h, it = A('n0', x, z, .40, 0, 0, -1, .5), o = [0, 0, 1, 0, 1, 0, 0, null], peak = () => { let b = [-9, 0, 0]; for (let i = -12; i < 13; i++) for (let j = -12; j < 13; j++) { const X = it.x + i * .015, Z = it.z + j * .015; for (let Y = it.y + .4; Y > it.y - .1 && Y > b[0]; Y -= .003) { o[0] = -1; if (w.inside(it, X, Y, Z)) { b = [Y, X, Z]; break; } } } return b; }, q = peak(); it.x -= q[1] - x; it.z -= q[2] - z; it.y += y - q[0] - .004; it.fix = 1; }
    w.off = (x, z, r = 0) => hypot(x, z + 3.7) > .6 + r && lane(x, z) > .2 + r;
  },
  shop(w) {
    reseed(717); const { side, run, deck, plank } = w.tools(), M = (n, x, y, z, yaw = 0, s = 1) => w.models.push({ n, x, y, z, yaw, s }), B = (x, y, z, a, t, l, yaw = 0, tilt = 0, o = {}) => w.box(x, y, z, a, t, l, yaw, tilt, { kind: 6, grip: .9, ...o });
    w.start(); const wh = 3, X = ROOM.x, Z = ROOM.z; for (const s of [-1, 1]) { B(s * (X + .5), 1.5, 0, 1, wh, 2 * Z + 2); B(0, 1.5, s * (Z + .5), 2 * X + 2, wh, 1); }
    const twin = (x, z, yaw, y0, y1, l) => { const e = run(x, z, yaw, l); for (const s of [-1, 1]) { const o = side(0, 0, yaw, s * .112); plank((x + e[0]) / 2 + o[0], (y0 + y1) / 2 - .010, (z + e[1]) / 2 + o[1], .158, .024, hypot(l, y1 - y0) + .02, yaw, Math.atan2(y1 - y0, l)); } };
    const brick = (x, y, z, yaw, tilt = 0, up = 0) => { const t = up, a = .1025; w.box(x, y + t / 2, z, a, t, .215, yaw, tilt, { kind: 2, grip: 1 }); w.bricks.push({ x, y: y + t / 2, z, w: a, t, l: .215, yaw, tilt }); };
    // the brick field
    { const L = []; for (let i = 0; i < 2000 && L.length < 22; i++) { const x = -4.2 + (rand() - .5) * 1.25, z = -1.28 + (rand() - .5) * .95; if (L.some(p => hypot(p[0] - x, p[1] - z) < .225)) continue; L.push([x, z]); brick(x, 0, z, rand() * 3.14, (rand() - .5) * .16, [.030, .042, .052, .065][rand() * 4 | 0]); } }
    // a staircase of old encyclopedias, a landing, and planks back down
    { const x = -4.2, dz = .326, h = .039; for (let k = 1; k <= 4; k++) { const z = .15 + (k - .5) * dz; w.box(x, h * k / 2, z, .474, h * k, dz, 0, 0, { kind: 3, grip: .95 }); for (let j = 0; j < k; j++) for (const a of [-1, 1]) for (const b of [-1, 1]) M('books', x + a * .1185, j * h, z + b * .0815, (rand() < .5 ? 0 : PI) + (rand() - .5) * .05); } const z = .15 + 4 * dz; deck(x, .156, z, x, .156, z + .82, .48, .022); w.box(x, .06, z + .41, .44, .12, .78, 0, 0, { kind: 3 }); for (const s of [-1, 1]) for (const q of [.1, .72]) w.boards.push({ x: x + s * .17, y: .056, z: z + q, w: .08, t: .112, l: .12, yaw: 0, tilt: 0 }); twin(x, z + .82, 0, .156, .012, .72); }
    // up to the ladder bridge
    { const x = 3.9, h = .350; twin(x, -1.98, 0, .012, h, 1.22); for (const z of [-.555, 1.405]) { w.box(x, h / 2, z, .82, h, .405, 0, 0, { kind: 3 }); M('crate1', x, 0, z, 0); } const a = -.40, b = 1.25, y = h + .030; for (const s of [-1, 1]) plank(x + s * .108, y - .022, (a + b) / 2, .068, .044, b - a); for (let z = a + .12; z < b; z += .165) { w.boards.push({ x, y: y - .018, z, w: .034, t: .030, l: .20, yaw: PI / 2, tilt: 0 }); w.box(x, y - .018, z, .034, .030, .20, PI / 2, 0, { kind: 3 }); } twin(x, 1.60, 0, h, .012, 1.22); }
    // two low decks with a trolley between them
    { const { x, z, yaw, gap, y } = FERRY; for (const e of [-1, 1]) { const [a, b] = run(x, z, yaw, e * gap / 2), [c, d] = run(x, z, yaw, e * (gap / 2 + .32)), [f, g] = run(x, z, yaw, e * (gap / 2 + .58)); w.box((a + c) / 2, (y - .022) / 2, (b + d) / 2, .48, y - .022, .31, yaw, 0, { kind: 3 }); for (const s of [-.20, 0, .20]) { const p = side((a + c) / 2, (b + d) / 2, yaw, s); w.boards.push({ x: p[0], y: (y - .022) / 2, z: p[1], w: .05, t: y - .024, l: .30, yaw, tilt: 0 }); } if (e < 0) { deck(c, y, d, a, y, b, .50, .022); deck(f, .012, g, c, y, d, .50, .022); } else { deck(a, y, b, c, y, d, .50, .022); deck(c, y, d, f, .012, g, .50, .022); } } }
    // beams to climb over
    for (const [x, h, r] of [[2.0, .05, .05], [1.55, .070, -.04], [1.1, .05, .03]]) plank(x, h / 2, 3.66, h * 1.3, h, 1.1, r);
    w.drain(-2.0, 3.70, 90 * D);
    // things that were here already
    const solid = (n, x, z, yaw, a, t, l, o) => { M(n, x, 0, z, yaw); B(x, t / 2, z, a, t, l, yaw, 0, o); };
    solid('chest', 1.35, -.2, .5 + PI, .66, .42, .30); solid('crate2', 2.25, 1.9, 1.35, .52, .40, 1.14); solid('cart', 1.2, -4.15, 0, 1.25, .9, .7); M('spray', 1.0, .35, -4.05, .4); M('hammer', -2.35, 0, -.35, .9); B(-2.35, .012, -.35, .05, .022, .29, .9); M('wrench', 1.9, 0, -1.55, 2.2); B(1.9, .015, -1.55, .06, .03, .38, 2.2);
    const cyl = (n, x, z, ro, h) => { M(n, x, 0, z, rand() * 6); w.solids.push({ ring: 1, x, y: 0, z, ro, ri: -1, h, r: ro + .05, grip: .8, a: 1, c: 1 }); }; cyl('barrel', 5.05, 4.15, .31, .92); cyl('barrel', 4.35, 4.3, .31, .92); cyl('barrel', -5.1, -4.2, .31, .92);
    for (const [x, y, z] of [[5.1, 0, -3.9], [5.1, .165, -3.9], [5.12, .33, -3.88]]) { M('tyre', x, y, z, rand() * 6); w.solids.push({ ring: 1, x, y, z, ro: .30, ri: .175, h: .165, r: .34, grip: 1.05 }); }
    // the bench along the back wall: you drive under it
    { const y = .86; for (const x of [-5.2, -2.95, -.2, 2.2]) plank(x, y / 2, 4.62, .09, y, .09); for (const q of [-.2, 0, .2]) plank(-1.5, y + .02, 4.42 + q, .195, .04, 7.6, PI / 2); plank(-1.5, .22, 4.55, .30, .025, 7.4, PI / 2); M('toolbox', -3.3, y + .04, 4.42, .2); M('can', -.9, y + .04, 4.45, .3); M('books', .3, y + .04, 4.4, .5); M('spray', -2.4, y + .04, 4.35, 1); }
    for (const [x, z] of [[-1.9, -2.72], [-2.75, -2.12], [-3.35, -3.0]]) w.cone0 = [x, z]; w.setCones([[.62, -3.18, .4], [-1.45, -2.95, .4], [-2.05, -2.05, 1.1], [-2.95, -3.15, 2], [1.0, .55, .7]]);
    M('lamp', .35, 1.78, .1, 0); M('lamp', 3.9, 1.78, .4, 1); M('wlamp', -4.2, 1.55, Z - .08, PI); M('wlamp', 1.2, 1.55, -Z + .08, 0); // lumber leaning on the wall, a stack of pallets, more tires and boxes
    for (let i = 0; i < 6; i++) { const z = -.3 + i * .21 + rand() * .05, l = 1.7 + rand() * .7, a = 1.30 + rand() * .07; w.boards.push({ x: X - .06 - Math.cos(a) * l / 2, y: Math.sin(a) * l / 2, z, w: .10 + rand() * .06, t: .024, l, yaw: PI / 2, tilt: a }); } B(X - .22, .5, .25, .5, 1, 1.5);
    for (let k = 0; k < 5; k++) { const y = .144 * k, a = 1.57 + (rand() - .5) * .10; for (let j = 0; j < 7; j++) w.boards.push({ x: 4.85 + Math.sin(a) * 0 + (j - 3) * .165, y: y + .133, z: -2.55, w: .125, t: .020, l: .80, yaw: a - 1.57, tilt: 0 }); for (const s of [-1, 0, 1]) w.boards.push({ x: 4.85, y: y + .062, z: -2.55 + s * .34, w: .09, t: .12, l: 1.15, yaw: a, tilt: 0 }); } B(4.85, .36, -2.55, 1.2, .72, .82);
    solid('crate1', -4.0, -4.35, .05, .81, .34, .40); w.off = () => false;
  },
};

export const MAPS = {
  trail: { id: 'trail', name: 'The Trail' },
  wood: { id: 'wood', name: 'The Wood', say: 'Moss, mud and a creek', files: ['shapes.bin'], water: -.088, pond: (x, z) => abs(z - streamZ(x)) < 1.7 ? -.088 : -99, shapes: 'a' },
  canyon: { id: 'canyon', name: 'Slickrock', say: 'Bare sandstone. It grips like glue, so the danger is tipping over', shapes: 'b', land: canyon, kind: (x, z, h, s) => s < .30 && h < (hypot((x - POTS.x) / POTS.rx, (z - POTS.z) / POTS.rz) < .9 ? .06 : .115) || SHELF.sand(x, z) ? 10 : 11, far: 11, place: place.canyon, rock: 1.06 },
  beach: { id: 'beach', name: 'Summer Beach', say: 'Soft dry sand, a sandcastle and the tide', shapes: 'b', land: sand, water: SEA, kind: beachKind, far: 10, place: beachPlace },
  garden: { id: 'garden', name: 'Back Garden', say: 'A lawn, a pond, a paddling pool and three gnomes', shapes: 'a', land: lawn, kind: gardenKind, far: 21, place: gardenPlace, pond, room: YARD },
  shop: { id: 'shop', name: 'Night Shift', say: 'A workshop after hours: bricks, books, a ladder and one oil spill', shapes: 'a', land: () => 0, kind: (x, z) => hypot((x + .05) / .50, (z - .85) / .36) < 1 + (noise(x * 4, z * 4) - .5) * .6 ? 13 : 12, far: 12, place: place.shop, room: ROOM, night: 1 },
};

export const START = [0, -3.72, 0];

/**
 * Time Trials: one long course a map, start to finish under the arch. Each gate is x, z, heading in degrees (0 is
 * away from the start, 90 is toward +x), the gap between its flags and, where the truck could not stand in the gate, how
 * far before it a reset puts it. A gate belongs on the thing to be driven over, not after it, or there is a way round. tools/course.mjs drives them all.
 */
export const COURSES = {
  wood: { gates: [[-1.02, -2.70, -92, .56], [-2.40, -2.70, -90, .50], [-4.30, -2.20, -45, .62], [-4.35, .82, 10, .60], [-5.0, 2.6, -10, .64], [-2.95, 4.50, 88, .62], [.4, 4.75, 180, .60], [.42, 2.1, 180, .58], [2.6, 1.75, 85, .60], [4.6, 3.0, 60, .64], [5.7, 1.9, 170, .62], [5.2, -.3, 190, .62], [5.2, -2.4, 180, .62], [2.7, -4.6, -80, .62], [2.05, -1.28, 46, .58], [.85, .98, -100, .62], [.10, .65, -120, .62], [-1.25, 1.55, -55, .60], [-2.2, .05, 180, .44], [-1.455, -1.68, 105, .60, .45]] },
  canyon: { gates: [[1.78, -1.22, 40, .62], [2.50, .55, 0, 1.30], [.95, 2.32, -70, .56], [-1.2, 3.1, -75, .54], [-3.0, 3.3, -95, .60], [-3.74, -.05, 180, .50, 1.45], [-3.60, -1.9, 185, .52], [-3.45, -4.90, 95, .60], [-1.45, -4.9, 90, .56], [1.95, -4.72, 88, .84, 1.15], [5.36, -2.62, 0, .64], [5.30, .15, 0, .64, 1.0], [5.14, 3.35, 0, .60], [3.60, 4.64, -82, .60], [.28, 2.56, 205, .60], [-1.18, .30, 185, .64]] },
  beach: { gates: [[1.45, -3.35, 80, .62], [2.6, -2.55, 0, .66], [2.6, -.10, 0, .62], [2.6, 2.0, 0, .66], [6.1, 2.7, 0, .64], [4.6, 3.75, -95, .64], [.4, 3.05, -95, .66], [-.67, 1.62, 186, .60], [-.77, .68, 186, .56], [-1.5, -2.35, -100, .62], [-4.35, -2.0, -70, .62], [-5.35, -.25, 0, .62], [-4.85, 1.75, 90, .62], [-3.62, 1.75, 90, .58], [-1.4, 2.65, 85, .62], [.75, 1.45, 95, .62], [1.0, -1.3, 170, .62], [4.35, -2.0, 95, .62], [5.35, -2.95, 180, .62], [3.3, -3.55, -85, .62], [1.35, -1.75, -80, .62]] },
  garden: { gates: [[1.7, -2.05, 60, .62], [3.0, -1.80, 0, .64], [3.0, -.34, 0, .64], [3.36, 3.52, -90, .60], [1.80, 3.57, -90, .52], [-2.05, 2.9, -100, .64], [-3.55, 3.15, -90, .64], [-4.75, 1.72, 180, .62], [-4.75, -.08, 180, .62], [-4.75, -1.92, 180, .62], [-3.58, -3.25, 30, .62], [-2.52, -3.25, 150, .62], [-1.62, -.62, 0, .60], [-.35, 1.62, 65, .60], [1.55, .60, 130, .62], [2.0, -1.55, 170, .62], [4.95, -1.25, 0, .64], [4.95, .95, 0, .64], [4.95, 2.92, 0, .66], [4.88, 4.0, -8, .64], [6.12, 3.45, 160, .64], [1.55, -1.95, -90, .62]] },
  shop: { gates: [[1.25, -2.50, 80, .60], [2.75, -3.05, 82, .60], [3.80, -2.55, 5, .60], [3.90, 1.40, 0, .60], [2.75, 3.68, -90, .60], [1.55, 3.66, -92, .60], [-1.53, 3.70, -90, .60, .45], [-4.2, 1.86, 180, .44], [-4.2, .31, 180, .46], [-4.2, -1.28, 180, .60], [-3.72, -3.42, 50, .60], [-.66, -1.88, -25, .60], [-1.27, -.57, -25, .54], [-1.2, 2.2, 60, .60], [.2, 1.0, 150, .60], [2.72, -.32, 222, .60], [1.35, -1.25, -119, .60], [-.08, -2.25, 205, .62]] },
};
for (const [id, c] of Object.entries(COURSES)) { c.id = id; c.gates.unshift([0, -3.02, 0, .66]); c.gates.push([0, -3.02, 180, .66]); }
/** Whether a rock stands between the flags of a gate, or just before or behind it. */
export const inGate = (c, { x, z, s }) => c.gates.some(([a, b, h, w]) => { const S = sin(h * D), C = cos(h * D), on = (x - a) * S + (z - b) * C, off = (x - a) * C - (z - b) * S; return s > .2 && abs(on) < .55 + s * .4 && abs(off) < w * .3 + s * .25; });
