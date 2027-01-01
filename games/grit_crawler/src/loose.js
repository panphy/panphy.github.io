// The loose things on the Time Trials maps. Light ones stand where a corner can be cut; heavier ones lie in the way and have to be pushed.
import { Loose, Rigid, Trail, Raft, Hinge, Spin } from './trail.js?v=20270101h';

import { KNOB, FERRY } from './maps.js?v=20270101h';

const { abs, hypot, sin, cos, max, min, sign, PI } = Math, D = PI / 180;
/** box: width, height, length. cyl: radius at the foot, radius at the top, height. cg: how high the weight sits. m: kg, beside a truck of 3. */
export const KIND = {
  cone: { cyl: [.128, .032, .42], cg: .22, m: .22, rub: .75, say: 'pop' },
  carton: { box: [.37, .33, .50], m: .30, rub: .5, say: 'hollow' },
  can: { box: [.34, .46, .16], cg: .4, m: .55, say: 'clunk' },
  toolbox: { box: [.40, .20, .26], m: 2.0, say: 'clunk' },
  stool: { cyl: [.17, .16, .88], cg: .55, m: .9, say: 'clunk' },
  tyre: { cyl: [.30, .30, .165], m: 1.1, rub: .75, say: 'hollow' },
  spray: { cyl: [.033, .024, .22], cg: .4, m: .10, say: 'clunk' },
  pot: { cyl: [.082, .118, .200], cg: .45, m: .35, say: 'stone' },
  wcan: { cyl: [.095, .080, .19], cg: .4, m: .30, say: 'clunk' },
  pail: { cyl: [.080, .117, .20], cg: .45, m: .12, say: 'pop' },
  pin: { cyl: [.040, .020, .29], cg: .36, m: .10, say: 'wood' },
  billet: { cyl: [.078, .078, .21], m: .45, rub: 1, rings: 5, say: 'wood' },
};
/** One thing: kind, x, z, heading, and how high its foot is above the ground. flip turns it upside down, lie puts it on its side. */
const at = (k, x, z, yaw = 0, up = 0, o = {}) => ({ k, x, z, yaw: yaw * D, up, ...o });
/** a row across the way, going at this heading: d is how far to its left, along how far on */
const row = (x, z, head, L) => L.map(([k, d, up = 0, turn = 0, o = {}, along = 0]) => at(k, x + cos(head * D) * d + sin(head * D) * along, z - sin(head * D) * d + cos(head * D) * along, head + turn, up, o));
/** a wall of cylinders on their sides, n at the bottom */
const pile = (k, x, z, head, n) => { const r = KIND[k].cyl[0], L = []; for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) L.push([k, (i - (n - j - 1) / 2) * r * 2.004, j * r * 1.735, (i * 7 + j * 5) % 3 - 1, { lie: 1 }]); return row(x, z, head, L); };
const pins = (x, z, head) => row(x, z, head, [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2]].map(([a, b]) => ['pin', a * .085, 0, 0, {}, b * .14]));
const rocks = L => L.map(([n, x, z, s, yaw = 0, up = 0]) => ({ k: 'rock', n, x, z, s, yaw: yaw * D, up }));
const log = (n, x, z, s, head) => ({ k: 'log', n, x, z, s, yaw: head * D, up: 0 });
const LAYOUT = {
  wood: () => [...pile('billet', 3.30, -2.35, 185, 2), at('billet', 2.97, -2.26, 15), at('billet', 3.60, -2.48, 60), ...pile('billet', 4.70, -3.50, 235, 2), log('log0', -2.95, 4.50, .85, 84),
    ...rocks([['b0', 5.05, -1.30, .24, 20], ['b2', 5.32, -1.42, .22, 130], ['b1', 5.18, -1.68, .26, 250], ['b5', 4.98, -1.02, .19, 80], ['b2', 5.42, -1.12, .18, 310]])],
  canyon: () => [...rocks([['n0', 1.02, -4.74, .22, 20], ['n4', 1.24, -4.46, .20, 100], ['n1', 1.38, -4.84, .24, 220], ['n3', 1.12, -5.02, .21, 60], ['n2', 1.60, -4.60, .20, 10], ['n4', 1.62, -4.98, .21, 170], ['n0', .86, -4.50, .19, 260]]),
    // what has fallen into the narrow gap
    ...rocks([['n1', -3.56, .58, .28, 40], ['n4', -3.88, .30, .25, 150], ['n2', -3.60, -.02, .28, 20], ['n3', -3.80, -.34, .25, 100], ['n1', -3.44, -.70, .28, 200], ['n0', -3.66, -1.06, .27, 75], ['n3', -3.34, -1.34, .24, 165]]),
    ...[[3.42, -3.42], [-4.02, 2.42], [1.55, 3.75], [-3.10, -4.05]].flatMap(([x, z], i) => [['n3', .36], ['n1', .27], ['n0', .22], ['n4', .13]].map(([n, s], j) => ({ k: 'rock', n, x, z, s, yaw: i * 1.3 + j * 2.1, up: 0, stack: 1 })))],
  shop: () => [...row(-.50, 1.60, 130, [['carton', -.26, 0, 90], ['carton', .27, 0, 92], ['carton', .0, .335, 88]]), at('carton', -2.55, 1.1, 23), at('carton', -2.25, 1.62, 86), at('carton', -5.2, 3.3, 6), at('carton', -5.22, 3.28, 28, .335), at('carton', 3.3, 4.35, 17),
    at('tyre', .28, -.98), at('tyre', -1.7, -1.35), at('tyre', .95, 1.55), at('tyre', 4.45, -4.2), at('stool', 5.0, 2.9), at('stool', 2.9, -4.2), at('can', 2.45, .55, 52), at('toolbox', -1.02, .78, -34),
    ...row(3.36, -2.88, 60, [['spray', -.16], ['spray', -.05, 0, 40, {}, .05], ['spray', .06], ['spray', .17, 0, 80, {}, .04]])],
  beach: () => [...pins(-.62, 2.32, 119), log('qlog0', 1.42, 3.17, .95, 175), at('pail', 1.20, .55, 40), at('pail', 1.42, -2.72, 100), at('pail', 1.62, -2.86, 10, 0, { flip: 1 }),
    ...rocks([['n0', 2.28, -2.62, .22, 40], ['n3', 2.42, -2.92, .24, 160], ['n1', 2.10, -2.88, .19, 280]])],
  garden: () => [...row(-1.02, 3.22, 252, [-.25, 0, .25].map(d => ['pot', d, 0, 0, { flip: 1 }]).concat([-.125, .125].map(d => ['pot', d, .203, 0, { flip: 1 }]), [['pot', 0, .406, 0, { flip: 1 }]])), at('wcan', 1.65, -2.75, 126), log('log0', -2.80, 3.02, .95, 100),
    ...row(-2.08, -1.92, 19, [['pot', -.29], ['pot', .0, 0, 30, {}, .07], ['pot', .28, 0, 75]]), ...pile('billet', 5.62, -.10, 220, 2)],
};

class Thing extends Rigid {
  constructor(w, o, K) {
    const B = K.box, C = K.cyl, h = B ? B[1] : C[2], cg = (K.cg ?? .5) * h, m = K.m, r = C && (C[0] + C[1]) / 2; super(m, ...(B ? [m / 12 * (h * h + B[2] ** 2), m / 12 * (B[0] ** 2 + B[2] ** 2), m / 12 * (B[0] ** 2 + h * h)] : [m / 12 * (3 * r * r + h * h), m / 2 * r * r, m / 12 * (3 * r * r + h * h)]));
    this.w0 = w; this.k = o.k; this.it = o; this.say = K.say; this.rub = K.rub; this.lo = -cg; this.hi = h - cg; this.B = B && [B[0] / 2, B[2] / 2]; this.C = C; this.slope = C ? (C[0] - C[1]) / h : 0; this.nn = 1 / hypot(1, this.slope); const P = [];
    if (B) for (const y of [this.lo, this.hi]) for (const [a, b] of [[1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]]) P.push([a * B[0] / 2, y, b * B[2] / 2]); else { const n = max(C[0], C[1]) > .06 ? 16 : 8; const N = K.rings || 2; for (let j = 0; j < N; j++) { const t = j / (N - 1), q = C[0] + (C[1] - C[0]) * t; for (let i = 0; i < n; i++) P.push([cos(i / n * 2 * PI) * q, this.lo + h * t, sin(i / n * 2 * PI) * q]); } }
    this.pts = P.map(l => ({ l, on: 0, an: [0, 0, 0] })); this.r = max(...P.map(p => hypot(...p))) + .01; this.still = 0; this.asleep = false; this.hit = 0; this.k9 = 700 + 3200 * m; this.c9 = 3 + 14 * m; if (m < .5) { const e = 2 / (K.rings || 2); this.k9 = 3000 * m * e; this.c9 = 25 * m * e; }
    const a = o.yaw / 2, e = o.lie ? PI / 4 : o.flip ? PI / 2 : 0; this.q = [sin(e) * cos(a), cos(e) * sin(a), -sin(e) * sin(a), cos(e) * cos(a)]; this.rot(); this.p = [o.x, w.height(o.x, o.z) + o.up + (o.lie ? C[0] : o.flip ? this.hi : cg) + .004, o.z];
  }
  sync() { }
  probe(x, y, z, o) {
    const p = this.p, px = x - p[0], py = y - p[1], pz = z - p[2], r = this.r; if (abs(px) > r || abs(py) > r || abs(pz) > r) return; const R = this.R, ly = R[1] * px + R[4] * py + R[7] * pz, top = this.hi - ly, low = ly - this.lo; if (top <= 0 || low <= 0) return; const lx = R[0] * px + R[3] * py + R[6] * pz, lz = R[2] * px + R[5] * py + R[8] * pz; let d, a, b, c;
    if (this.B) { const dx = this.B[0] - abs(lx), dz = this.B[1] - abs(lz); if (dx <= 0 || dz <= 0) return; if (dx < dz) { d = dx; a = sign(lx); b = c = 0; } else { d = dz; c = sign(lz); a = b = 0; } } else { const q = hypot(lx, lz), s = (this.C[0] - this.slope * low - q) * this.nn; if (s <= 0) return; d = s; const g = this.nn / (q || 1); a = lx * g; c = lz * g; b = this.slope * this.nn; }
    if (top < d) { d = top; a = c = 0; b = 1; } if (low < d) { d = low; a = c = 0; b = -1; } if (d <= o[0]) return; o[0] = d; o[1] = R[0] * a + R[1] * b + R[2] * c; o[2] = R[3] * a + R[4] * b + R[5] * c; o[3] = R[6] * a + R[7] * b + R[8] * c; o[4] = .82; o[5] = 6; o[6] = 0; o[7] = this;
  }
}

/** The surfboard balanced on a boulder: it tips end over end and rocks from side to side, but stays where it is. The end the run comes from hangs down. */
class Board extends Raft {
  constructor(w, s) {
    super({ x: s.x, y: s.y + .030, z: s.z, yaw: s.yaw, a: .23, b: .030, c: .86, up: 0, lim: 0, rest: 0, grip: .80, kind: 6 }); this.w0 = w; this.k = 'board'; this.sort = 'plank'; /* it creaks and knocks like one */ this.m = 2; this.lo = 0; this.v = [0, 0, 0]; this.r = .92;
    const gap = e => { let g = 9; for (const f of [.72, .80, .85]) { const x = s.x + sin(s.yaw) * f * e, z = s.z + cos(s.yaw) * f * e, [up, t] = this.form(f * e / .86, 0); g = min(g, (this.y + up - t - w.height(x, z)) / f); } return g; }; this.hi = gap(1); this.low = -gap(-1); this.lim = min(this.hi, -this.low); this.reset();
  }
  get self() { return 0; }
  /** at v from tail to nose (-1 to 1) and u across: how far its middle is bent up there, and half its thickness */
  form(v, u) { const q = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; return [.055 * q(.45, 1, v) + .012 * q(-.6, -1, v), .030 * (1 - .55 * u * u) * (1 - .7 * v ** 4)]; }
  reset() { this.pt = [this.low ?? 0, 0]; this.w9 = [0, 0]; this.vy = 0; this.F = [0, 0, 0]; this.turn(); this.asleep = true; this.hit = 0; this.om = 0; this.an = this.pt[0]; }
  probe(x, y, z, o) {
    const px = x - this.x, py = y - this.y, pz = z - this.z; if (abs(px) > this.r || abs(py) > .4 || abs(pz) > this.r) return; const R = this.R, lz = R[2] * px + R[5] * py + R[8] * pz, v = lz / this.c, dz = this.c - abs(lz); if (dz <= 0) return; const lx = R[0] * px + R[3] * py + R[6] * pz, W = this.a * (1 - abs(v) ** 2.6) ** .55 * (1 - .10 * v), dx = W - abs(lx); if (dx <= 0) return;
    const [up, t] = this.form(v, lx / W), ly = R[1] * px + R[4] * py + R[7] * pz - up, dy = t - ly, db = t + ly; if (dy <= 0 || db <= 0) return; let d = dy, i = 1, g = 1; if (dx < d) { d = dx; i = 0; g = sign(lx); } if (db < d && db < t * .8) { d = db; i = 1; g = -1; } if (d <= o[0]) return; o[0] = d; o[1] = R[i] * g; o[2] = R[3 + i] * g; o[3] = R[6 + i] * g; o[4] = this.grip; o[5] = this.kind; o[6] = 0; o[7] = this;
  }
  /** Its edge against the body of the truck. The truck feels with points, and a thin edge would slip in between them. */
  edge(c) {
    if (hypot(c.p[0] - this.x, c.p[1] - this.y, c.p[2] - this.z) > 1.25) return; const B = this.R, Q = c.R, P = [0, 0, 0], va = [0, 0, 0], vb = [0, 0, 0];
    for (let i = -20; i <= 20; i++) for (let e = -1; e < 1.1; e += .5) {
      const v = i / 20.2, lx = e * this.a * (1 - abs(v) ** 2.6) ** .55 * (1 - .10 * v), lz = v * this.c, ly = this.form(v, 1)[0]; P[0] = this.x + B[0] * lx + B[1] * ly + B[2] * lz; P[1] = this.y + B[3] * lx + B[4] * ly + B[5] * lz; P[2] = this.z + B[6] * lx + B[7] * ly + B[8] * lz;
      const a = P[0] - c.p[0], b = P[1] - c.p[1], d = P[2] - c.p[2], X = Q[0] * a + Q[3] * b + Q[6] * d, Y = Q[1] * a + Q[4] * b + Q[7] * d, Z = Q[2] * a + Q[5] * b + Q[8] * d, cab = Y > .066, w = cab ? .082 : .090, f = cab ? .072 : .240, g = cab ? -.20 : -.236, top = Z < .072 ? .156 : .066;
      const S = [w - abs(X), min(top - Y, Y + .046), min(f - Z, Z - g)]; if (S[0] <= 0 || S[1] <= 0 || S[2] <= 0) continue; const k = S[0] < S[1] ? S[0] < S[2] ? 0 : 2 : S[1] < S[2] ? 1 : 2, s = k === 0 ? sign(X) : k === 1 ? top - Y < Y + .046 ? 1 : -1 : f - Z < Z - g ? 1 : -1; // the way out of the truck
      const n = [Q[k] * s, Q[3 + k] * s, Q[6 + k] * s]; c.vel(va, P); this.vel(vb, P); const r = [vb[0] - va[0], vb[1] - va[1], vb[2] - va[2]], vn = r[0] * n[0] + r[1] * n[1] + r[2] * n[2], N = max(0, 5000 * min(S[k], .03) - 12 * vn); if (!N) continue; const t = r.map((x, j) => x - vn * n[j]), l = hypot(...t), m = min(.3 * N, 6 * l) / (l || 1), G = n.map((x, j) => x * N - t[j] * m); this.take(P, 2 * G[0], 2 * G[1], 2 * G[2]); c.push(P, -2 * G[0], -2 * G[1], -2 * G[2]); // the truck takes two steps to each of its own
    }
  }
  run(h) {
    if (this.w0.body) this.edge(this.w0.body); if (this.asleep && !this.hit) return; this.asleep = false; const F = this.F, w = this.w9, P = this.pt; let A = F[1] - .9 - .55 * w[0], B = F[2] - 5 * P[1] - .20 * w[1]; const stop = (p, v, k, lo, hi) => p > hi ? k * (hi - p) - k * .03 * max(0, v) : p < lo ? k * (lo - p) - k * .03 * min(0, v) : 0;
    A += stop(P[0], w[0], 700, this.low, this.hi); B += stop(P[1], w[1], 260, -.11, .11); w[0] += A / .20 * h; w[1] += B / .045 * h; P[0] += w[0] * h; P[1] += w[1] * h; F[0] = F[1] = F[2] = 0; this.turn(); this.om = w[0]; this.an = P[0]; if (!this.hit && abs(w[0]) < .004 && abs(w[1]) < .004) { this.quiet = (this.quiet || 0) + h; if (this.quiet > .3) { this.asleep = true; w[0] = w[1] = this.om = 0; } } else this.quiet = 0; this.hit = 0;
  }
}

/** A mechanic's trolley: a padded board on four casters. It rolls along one line from one stop to the other, and carries whatever stands on it: brake on it, and the trolley rolls on. */
class Cart extends Hinge {
  turn() { const c = cos(this.yaw), s = sin(this.yaw); this.R.set([c, 0, s, 0, 1, 0, -s, 0, c]); }
  reset() { this.s = this.sp = this.F = this.om = 0; this.x = this.p[0] = this.x0; this.z = this.p[2] = this.z0; this.turn(); this.asleep = true; this.hit = 0; }
  vel(o) { o[0] = sin(this.yaw) * this.sp; o[1] = 0; o[2] = cos(this.yaw) * this.sp; return o; }
  take(P, x, y, z) { this.F += .5 * (x * sin(this.yaw) + z * cos(this.yaw)); this.hit = 1; }
  run(h) {
    if (this.asleep && !this.hit) return; this.asleep = false; let v = this.sp + this.F / this.m * h; if (this.s) v -= .28 / this.m * h; /* an elastic cord pulls it home, too weak to move it with a truck on it */ const f = ((this.hit ? .30 : .08) + .30 * abs(v)) / this.m * h; v = abs(v) <= f ? 0 : v - sign(v) * f; this.F = 0; let s = this.s + v * h; if (s < 0 || s > this.reach) { s = s < 0 ? 0 : this.reach; v *= -.15; }
    this.s = s; this.sp = v; this.om = v * 9; /* for its sound */ this.x = this.p[0] = this.x0 + sin(this.yaw) * s; this.z = this.p[2] = this.z0 + cos(this.yaw) * s; if (!this.hit && !v && !s) this.asleep = true; this.hit = 0;
  }
}
/** The bigger things that move, one or two a map. Each belongs to a gate, so there is no way round. */
const tips = (o, hold) => { const q = new Hinge({ pitch: 1, up: 0, back: 0, kind: 3, hold: -hold, ...o }); q.lim = Math.asin((o.y - o.b - o.g + .008) / o.c); q.rest = -q.lim; q.reset(); return q; }; // its near end comes back down by itself
const PARTS = {
  canyon: w => { const g = w.height(KNOB.x, KNOB.z - .7); return [tips({ k: 'slab', sort: 'slab', x: KNOB.x, y: g + KNOB.h + .026, z: KNOB.z, g, yaw: 16 * D, a: .33, b: .026, c: .66, J: 15, damp: 5, stop: 20000, grip: 1, kind: 2 }, 1.5)]; },
  wood: w => { const x = .10, z = .65, r = .12; return [new Spin({ k: 'trunk', sort: 'spin', x, z, y: w.height(x, z) + .115 - r, yaw: -120 * D, pitch: 1, up: 0, a: .68, b: r, c: r, lim: 9, rest: 0, J: .28, damp: .38, grip: .9, kind: 3 })]; },
  shop: () => { const F = FERRY, l = .46, k = F.gap - 2 * l - .012, e = -k / 2, x = F.x + sin(F.yaw) * e, z = F.z + cos(F.yaw) * e; return [new Spin({ k: 'pipe', sort: 'spin', x: -1.27, z: -.57, y: .081, yaw: -25 * D, pitch: 1, up: 0, a: .33, b: .081, c: .081, lim: 9, rest: 0, J: 1e6, damp: 0, grip: .7, kind: 6 }), tips({ k: 'plank', sort: 'plank', x: -1.27, y: .162 + .016, z: -.57, g: 0, yaw: -25 * D, a: .235, b: .016, c: .76, J: 1.6, damp: 1.2, stop: 5000, grip: .92 }, .35), new Cart({ k: 'cart9', sort: 'spin', x, z, x0: x, z0: z, y: F.y - .027, yaw: F.yaw, up: 0, a: .23, b: .027, c: l, m: 3, reach: k, lim: 0, grip: .9, kind: 6 })]; },
};

/** Stand a stone on whatever is under it, its weight over the middle. It would not stay there long, but it sleeps until something touches it. */
function rest(w, q, o) { const P = [0, 0, 0], O = [0, 0, 0, 0, 0, 0, 0, null]; q.p[0] = o.x; q.p[2] = o.z; q.p[1] = w.height(o.x, o.z) + .7; for (let i = 0, in9 = 0; i < 500 && in9 < 3; i++) { q.p[1] -= .002; in9 = 0; for (const p of q.pts) { q.at(P, p.l); w.others(P[0], P[1], P[2], O, q); if (O[0] > (O[6] ? .015 : .001)) { in9++; if (O[7] && !(q.under ||= []).includes(O[7])) q.under.push(O[7]); } } } q.sync(); }
/** Put a map's loose things in it, let them settle, and have the truck meet them. */
export function loosen(w) {
  const T = Trail.prototype, L = w.mov = []; w.around = L; w.yonder = []; w.tick2 = 0; for (const k of ['query', 'others', 'stoneAt', 'measure', 'move']) w[k] = T[k];
  for (const c of w.cones) L.push(new Thing(w, { ...c, k: 'cone', up: 0 }, KIND.cone));
  for (const o of LAYOUT[w.id]?.() || []) {
    if (KIND[o.k]) { L.push(new Thing(w, o, KIND[o.k])); continue; }
    const it = w.add(o.n, o.x, o.z, o.s, 0, o.yaw); w.items.pop(); const M = w.measure(it.t); it.y = w.height(o.x, o.z) + o.up - M.lo[1] * o.s + .01; const q = new Loose(w, it, o.k === 'log' ? 1.5 * o.s : 28 * o.s ** 3 + .22, M); q.k = o.k; q.rub = .5; q.say = o.k === 'log' ? 'wood' : 'stone'; if (o.stack) { rest(w, q, o); q.asleep = true; } L.push(q);
  }
  for (const q of PARTS[w.id]?.(w) || []) { q.v = [0, 0, 0]; q.m ||= 3; q.lo = 0; L.push(q); }
  if (w.fun?.surf) L.push(new Board(w, w.fun.surf));
  for (const q of L) { q.sinks = 1; q.at0 = q.p.slice(); } // things settle a little into soft sand
  let t = 0; for (; t < 900 && L.some(q => !q.asleep); t++) for (const q of L) q.run(1 / 600); w.took = t;
  for (const q of L) { q.keep(); q.reset(); }
  w.gather = at => { w.around = L.filter(m => !(m.far = hypot(m.p[0] - at[0], m.p[2] - at[2]) >= (m.asleep && !m.hit ? 2.7 : 7))); /* what is still rolling rolls on */ }; w.tidy = () => { for (const q of L) q.reset(); }; w.around = [];
  return w;
}
