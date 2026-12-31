// A 1:10 crawler: three rigid bodies (chassis, two solid axles) held together by eight links and four shocks,
// four soft tires, a brushed motor with two gears, and diffs that lock. SI units, y up, truck faces +z, x is left.
export const STEP = 1 / 1200;
const G = 9.81, hyp = Math.hypot;

export class Body {
  constructor(m, ix, iy, iz) { this.m = m; this.I = [ix, iy, iz]; this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.w = [0, 0, 0]; this.f = [0, 0, 0]; this.t = [0, 0, 0]; this.R = new Float64Array(9); this.rot(); }
  rot() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  dir(o, l) { const R = this.R, a = l[0], b = l[1], c = l[2]; o[0] = R[0] * a + R[1] * b + R[2] * c; o[1] = R[3] * a + R[4] * b + R[5] * c; o[2] = R[6] * a + R[7] * b + R[8] * c; return o; }
  /** world point of a local point, and how fast it moves */
  at(o, l) { this.dir(o, l); const p = this.p; o[0] += p[0]; o[1] += p[1]; o[2] += p[2]; return o; }
  vel(o, P) { const p = this.p, v = this.v, w = this.w, x = P[0] - p[0], y = P[1] - p[1], z = P[2] - p[2]; o[0] = v[0] + w[1] * z - w[2] * y; o[1] = v[1] + w[2] * x - w[0] * z; o[2] = v[2] + w[0] * y - w[1] * x; return o; }
  push(P, fx, fy, fz) { const p = this.p, f = this.f, t = this.t, x = P[0] - p[0], y = P[1] - p[1], z = P[2] - p[2]; f[0] += fx; f[1] += fy; f[2] += fz; t[0] += y * fz - z * fy; t[1] += z * fx - x * fz; t[2] += x * fy - y * fx; }
  step(h) {
    const { f, t, v, w, p, q, R, I, m } = this; v[0] += f[0] / m * h; v[1] += (f[1] / m - G) * h; v[2] += f[2] / m * h; p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h;
    // spin in the body's own frame, where its inertia is simple
    let a = R[0] * w[0] + R[3] * w[1] + R[6] * w[2], b = R[1] * w[0] + R[4] * w[1] + R[7] * w[2], c = R[2] * w[0] + R[5] * w[1] + R[8] * w[2];
    const ta = R[0] * t[0] + R[3] * t[1] + R[6] * t[2], tb = R[1] * t[0] + R[4] * t[1] + R[7] * t[2], tc = R[2] * t[0] + R[5] * t[1] + R[8] * t[2];
    const na = a + (ta - (I[2] - I[1]) * b * c) / I[0] * h, nb = b + (tb - (I[0] - I[2]) * c * a) / I[1] * h, nc = c + (tc - (I[1] - I[0]) * a * b) / I[2] * h; a = na; b = nb; c = nc;
    w[0] = R[0] * a + R[1] * b + R[2] * c; w[1] = R[3] * a + R[4] * b + R[5] * c; w[2] = R[6] * a + R[7] * b + R[8] * c;
    const [x, y, z, s] = q, k = h * .5; q[0] += k * (w[0] * s + w[1] * z - w[2] * y); q[1] += k * (w[1] * s + w[2] * x - w[0] * z); q[2] += k * (w[2] * s + w[0] * y - w[1] * x); q[3] += k * (-w[0] * x - w[1] * y - w[2] * z);
    const sp = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]; if (sp > 25) { const c = 5 / Math.sqrt(sp); v[0] *= c; v[1] *= c; v[2] *= c; } // nothing this size goes faster than a hard fall
    const n = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= n; q[1] *= n; q[2] *= n; q[3] *= n; this.rot(); f[0] = f[1] = f[2] = t[0] = t[1] = t[2] = 0;
  }
}

/** Every number a garage could change later. */
export const TRUCK = {
  wheelbase: .324, track: .206, radius: .0595, width: .046, chassisM: 1.95, axleM: .56, ballast: 0,
  spring: 215, damp: 7.5, stop: 5200, travel: .046,            // each shock: N/m, N s/m, bump stop, metres either way
  foam: 150, foamDamp: 1.5, side: 170, grip: 1.12,             // per tire sample
  low: { stall: 5.2, top: 15 }, high: { stall: 2.1, top: 40 }, // torque at the wheels, wheel speed rad/s
  drag: .85, servo: 5.2, servoT: .95, lock: .66,                // servo speed rad/s, strength N m, steering angle
};
const SP = 30, ROWS = [-.36, 0, .36], NS = SP * ROWS.length;
export const TIRE = { SP, ROWS, NS };

export class Truck {
  /** ground(x,y,z,out): out = [depth, nx,ny,nz, gripScale, kind]; depth > 0 is inside */
  constructor(ground, spec = {}) {
    this.k = structuredClone(TRUCK); Object.assign(this.k, spec); this.ground = ground; const k = this.k;
    this.ch = new Body(k.chassisM, .0135, .0165, .0048); this.ax = [new Body(k.axleM, .0011, .0052, .0052), new Body(k.axleM, .0011, .0052, .0052)];
    this.astray = [0, 0]; this.spin = 0; this.diff = [0, 0]; this.angle = [0, 0, 0, 0]; this.steer = 0; this.locked = [true, true]; this.gear = 'low'; this.esc = 'trail'; this.stopT = 0; this.in = { throttle: 0, steer: 0 }; this.time = 0;
    this.wheels = [0, 1, 2, 3].map(i => ({ c: [0, 0, 0], axis: [1, 0, 0], fwd: [0, 0, 1], up: [0, 1, 0], load: 0, slip: 0, kind: 0, dent: new Float32Array(NS), on: new Uint8Array(NS), anchor: new Float64Array(NS * 3), tq: 0, hit: [0, 0, 0], w: 0 }));
    const L = k.wheelbase / 2;
    // links: chassis end, axle end (axle at its own centre). Lower ones run from the skid plate, uppers lean in to hold the axle sideways.
    this.links = []; for (const e of [0, 1]) { const s = e ? -1 : 1; for (const x of [-1, 1]) { this.links.push({ e, a: [x * .030, -.034, s * .052], b: [x * .056, -.012, -s * .006] }); this.links.push({ e, a: [x * .044, .004, s * .058], b: [x * .015, .030, -s * .004] }); } }
    this.shocks = []; for (const e of [0, 1]) { const s = e ? -1 : 1; for (const x of [-1, 1]) this.shocks.push({ e, a: [x * .046, .072, s * (L - .030)], b: [x * .062, .000, -s * .016], len: 0, v: 0 }); }
    this.home = [[0, -.026, L], [0, -.026, -L]]; // where each axle sits under the chassis at rest
    for (const l of this.links) { const h = this.home[l.e]; l.len = hyp(l.a[0] - l.b[0], l.a[1] - l.b[1] - h[1], l.a[2] - l.b[2] - h[2]); l.f = 0; }
    for (const s of this.shocks) { const h = this.home[s.e]; s.rest = hyp(s.a[0] - s.b[0], s.a[1] - s.b[1] - h[1], s.a[2] - s.b[2] - h[2]) + .026; s.len = s.rest; }
    // hard parts that can scrape: body corners, sliders, bumpers, skid; and under each axle
    this.scrapes = [[0, -.046, 0], [.035, -.046, .05], [-.035, -.046, .05], [.035, -.046, -.05], [-.035, -.046, -.05], [.088, -.026, .075], [-.088, -.026, .075], [.088, -.026, 0], [-.088, -.026, 0], [.088, -.026, -.075], [-.088, -.026, -.075], [.05, .0, .235], [-.05, .0, .235], [0, .0, .24], [.05, .0, -.232], [-.05, .0, -.232], [0, .0, -.236], [.088, .062, .2], [-.088, .062, .2], [.088, .075, -.2], [-.088, .075, -.2], [.074, .152, .03], [-.074, .152, .03], [.074, .152, -.19], [-.074, .152, -.19], [0, .156, -.08], [.082, .085, .07], [-.082, .085, .07]].map(p => ({ b: this.ch, p }));
    for (const a of this.ax) for (const p of [[.012, -.026, 0], [.040, -.018, 0], [-.040, -.016, 0], [.076, -.030, 0], [-.076, -.030, 0], [.012, .0, .026], [.012, 0, -.026]]) this.scrapes.push({ b: a, p });
    for (const s of this.scrapes) { s.on = 0; s.an = [0, 0, 0]; } this.scrape = 0; this.impact = 0;
    // wheel samples around the rubber, in the wheel's own frame (x across, angle around)
    this.sx = new Float32Array(NS); this.sr = new Float32Array(NS); this.ca = new Float32Array(NS); this.sa = new Float32Array(NS); let i = 0;
    for (let r = 0; r < ROWS.length; r++) for (let j = 0; j < SP; j++, i++) { const a = (j + (r & 1) * .5) / SP * Math.PI * 2; this.sx[i] = ROWS[r] * k.width; this.sr[i] = k.radius - (r === 1 ? 0 : .0035); this.ca[i] = Math.cos(a); this.sa[i] = Math.sin(a); }
    this.reset(0, .2, 0, 0);
  }
  reset(x, y, z, yaw) {
    const s = Math.sin(yaw / 2), c = Math.cos(yaw / 2); for (const b of [this.ch, ...this.ax]) { b.q = [0, s, 0, c]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.rot(); } this.ch.p = [x, y, z];
    for (const e of [0, 1]) { this.ch.at(this.ax[e].p, this.home[e]); } this.spin = 0; this.diff = [0, 0]; for (const w of this.wheels) { w.on.fill(0); w.dent.fill(0); } for (const q of this.scrapes) q.on = 0; this.steer = 0; this.kick = this.stopT = this.scrape = this.impact = 0; this.astray = [0, 0];
  }
  step(h = STEP) {
    const k = this.k, ch = this.ch, A = T1, B = T2, VA = T3, VB = T4, n = T5, Wh = this.wheels; this.time += h;
    // links: very stiff rods
    for (const l of this.links) { const ax = this.ax[l.e]; ch.at(A, l.a); ax.at(B, l.b); let x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2]; const d = hyp(x, y, z); x /= d; y /= d; z /= d; ch.vel(VA, A); ax.vel(VB, B); const v = (VB[0] - VA[0]) * x + (VB[1] - VA[1]) * y + (VB[2] - VA[2]) * z, f = 62000 * (d - l.len) + 42 * v; l.f = f; ch.push(A, f * x, f * y, f * z); ax.push(B, -f * x, -f * y, -f * z); }
    for (const s of this.shocks) { const ax = this.ax[s.e]; ch.at(A, s.a); ax.at(B, s.b); let x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2]; const d = hyp(x, y, z); x /= d; y /= d; z /= d; ch.vel(VA, A); ax.vel(VB, B); const v = (VB[0] - VA[0]) * x + (VB[1] - VA[1]) * y + (VB[2] - VA[2]) * z; const c = s.rest - d; let f = -k.spring * Math.max(0, c) + k.damp * v; const lo = s.rest - 2 * k.travel; if (d < lo) f -= k.stop * (lo - d); if (d > s.rest) f += k.stop * (d - s.rest); s.len = d; s.v = v; ch.push(A, f * x, f * y, f * z); ax.push(B, -f * x, -f * y, -f * z); }
    // an axle can only go so far: up into the frame, along it, or round against its links. Past that it meets metal.
    for (const e of [0, 1]) {
      const ax = this.ax[e], H = this.home[e], R = ch.R, Q = ax.R, dx = ax.p[0] - ch.p[0], dy = ax.p[1] - ch.p[1], dz = ax.p[2] - ch.p[2], lx = R[0] * dx + R[3] * dy + R[6] * dz - H[0], ly = R[1] * dx + R[4] * dy + R[7] * dz - H[1], lz = R[2] * dx + R[5] * dy + R[8] * dz - H[2]; const ox = past(lx, -.024, .024), oy = past(ly, -.080, .044), oz = past(lz, -.030, .030);
      if (ox || oy || oz) { ch.vel(VA, ax.p); ax.vel(VB, ax.p); const a = VB[0] - VA[0], b = VB[1] - VA[1], c = VB[2] - VA[2], g = (o, i) => o ? clamp(-9000 * o - 26 * (R[i] * a + R[3 + i] * b + R[6 + i] * c), -260, 260) : 0, fx = g(ox, 0), fy = g(oy, 1), fz = g(oz, 2); B[0] = R[0] * fx + R[1] * fy + R[2] * fz; B[1] = R[3] * fx + R[4] * fy + R[5] * fz; B[2] = R[6] * fx + R[7] * fy + R[8] * fz; A[0] = ax.p[0]; A[1] = ax.p[1]; A[2] = ax.p[2]; ax.push(A, B[0], B[1], B[2]); ch.push(A, -B[0], -B[1], -B[2]); }
      // turned against the frame: pitch, yaw, roll, read off the axle's own axes as the frame sees them
      const m = (i, j) => R[i] * Q[j] + R[3 + i] * Q[3 + j] + R[6 + i] * Q[6 + j], up = m(1, 1), pitch = Math.atan2(m(2, 1), up), roll = Math.atan2(m(1, 0), m(0, 0)), yaw = Math.atan2(-m(2, 0), m(0, 0)), op = past(pitch, -.42, .42), ow = past(yaw, -.24, .24), or = past(roll, -.72, .72);
      if (op || ow || or) { const a = ax.w[0] - ch.w[0], b = ax.w[1] - ch.w[1], c = ax.w[2] - ch.w[2], g = (o, i) => o ? clamp(-30 * o - .10 * (R[i] * a + R[3 + i] * b + R[6 + i] * c), -7, 7) : 0, tx = g(op, 0), ty = g(ow, 1), tz = g(or, 2); for (let q = 0; q < 3; q++) { const v = R[q * 3] * tx + R[q * 3 + 1] * ty + R[q * 3 + 2] * tz; ax.t[q] += v; ch.t[q] -= v; } }
      // and if some blow has still knocked it out of its place, it goes back at once instead of locking there
      if (Math.abs(lx) > .06 || ly > .085 || ly < -.13 || Math.abs(lz) > .062 || up < .35) { this.astray[e] += h; if (this.astray[e] > .05) { ch.at(ax.p, H); ax.q = ch.q.slice(); ax.rot(); ax.w = ch.w.slice(); ch.vel(ax.v, ax.p); for (const w of [Wh[e * 2], Wh[e * 2 + 1]]) { w.on.fill(0); w.dent.fill(0); } this.astray[e] = 0; this.reseat = (this.reseat || 0) + 1; } } else this.astray[e] = 0;
    }
    // servo: quick, but not endlessly strong
    // a locked axle wants to go straight on: its wheels cannot turn at different speeds, so the front ones scrub and give up part of the angle
    const want = this.in.steer * k.lock * (this.locked[0] ? .76 : 1) * (this.locked[1] ? .88 : 1), load = Math.min(1, Math.abs(this.kick || 0) / k.servoT), ds = clamp(want - this.steer, -k.servo * h * (1 - .8 * load), k.servo * h * (1 - .8 * load)); this.steer += ds;
    // tires
    let sum = 0, kick = 0; const Rw = this.wheels, shaft = this.spin; let work = 0;
    for (let i = 0; i < 4; i++) {
      const w = Rw[i], e = i >> 1, ax = this.ax[e], left = (i & 1) ? -1 : 1, st = e ? 0 : this.steer;
      // the inside wheel turns a little more
      const s = st + (st ? st * st * .28 * (st * left > 0 ? 1 : -1) * Math.sign(st) : 0), c = Math.cos(s), sn = Math.sin(s);
      const kn = T6; ax.at(kn, [left * (k.track / 2 - .012), -.013, 0]); // king pin, below the axle because of the portal gears
      ax.dir(w.axis, [c, 0, -sn]); ax.dir(w.fwd, [sn, 0, c]); ax.dir(w.up, [0, 1, 0]); const C = w.c, X = w.axis, F = w.fwd, U = w.up; C[0] = kn[0] + X[0] * left * .012; C[1] = kn[1] + X[1] * left * .012; C[2] = kn[2] + X[2] * left * .012;
      const om = shaft + (i & 1 ? -1 : 1) * this.diff[e]; w.w = om; this.angle[i] = (this.angle[i] + om * h) % (Math.PI * 2); const co = Math.cos(this.angle[i]), si = Math.sin(this.angle[i]);
      let tq = 0, soft = 0, Fn = 0, sl = 0, sk = 0, kind = 0, hx = 0, hy = 0, hz = 0; const near = this.ground.near ? this.ground.near(C, k.radius + .02) : true; w.load = 0;
      if (near) for (let j = 0; j < NS; j++) {
        const a = this.ca[j] * co - this.sa[j] * si, b = this.sa[j] * co + this.ca[j] * si, r = this.sr[j], xo = this.sx[j]; // forward and up parts of the sample; positive spin rolls forward
        const f = b * r, u = a * r; const px = C[0] + X[0] * xo + F[0] * f + U[0] * u, py = C[1] + X[1] * xo + F[1] * f + U[1] * u, pz = C[2] + X[2] * xo + F[2] * f + U[2] * u;
        this.ground.query(px, py, pz, O); const d = Math.min(O[0], .034); if (d <= 0) { if (w.on[j]) { w.on[j] = 0; } w.dent[j] = 0; continue; }
        const nx = O[1], ny = O[2], nz = O[3], P = T7; P[0] = px; P[1] = py; P[2] = pz; ax.vel(VA, P); const mv = O[7]; if (mv) { mv.vel(VB, P); VA[0] -= VB[0]; VA[1] -= VB[1]; VA[2] -= VB[2]; } const sx = om * (F[0] * u - U[0] * f), sy = om * (F[1] * u - U[1] * f), sz = om * (F[2] * u - U[2] * f), vx = VA[0] + sx, vy = VA[1] + sy, vz = VA[2] + sz, vn = vx * nx + vy * ny + vz * nz;
        let N = k.foam * d + (d > .020 ? 2600 * (d - .020) : 0) - k.foamDamp * vn; if (N < 0) N = 0; w.dent[j] = d; const m3 = j * 3, an = w.anchor; if (!w.on[j]) { w.on[j] = 1; an[m3] = px; an[m3 + 1] = py; an[m3 + 2] = pz; } else if (mv) { an[m3] += VB[0] * h; an[m3 + 1] += VB[1] * h; an[m3 + 2] += VB[2] * h; } // the spot rides on whatever it is part of
        // rubber sticks to a spot until the pull is too much, then drags that spot along
        let dx = px - an[m3], dy = py - an[m3 + 1], dz = pz - an[m3 + 2]; const dn = dx * nx + dy * ny + dz * nz; dx -= dn * nx; dy -= dn * ny; dz -= dn * nz; const tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; let fx = -k.side * dx - .55 * tx, fy = -k.side * dy - .55 * ty, fz = -k.side * dz - .55 * tz; const ft = hyp(fx, fy, fz), mx = k.grip * O[4] * N;
        if (ft > mx) { const q = ft > 0 ? mx / ft : 0; fx *= q; fy *= q; fz *= q; const g = mx / k.side, l = hyp(dx, dy, dz) || 1, t = Math.min(1, g / l); an[m3] = px - dx * t; an[m3 + 1] = py - dy * t; an[m3 + 2] = pz - dz * t; sl += N * hyp(tx, ty, tz); }
        fx += N * nx; fy += N * ny; fz += N * nz; ax.push(P, fx, fy, fz); if (mv) mv.take(P, -fx, -fy, -fz); Fn += N; soft += N * (O[6] || 0); hx += N * px; hy += N * py; hz += N * pz; if (O[5] > kind || !kind) kind = O[5];
        tq += fx * (F[0] * u - U[0] * f) + fy * (F[1] * u - U[1] * f) + fz * (F[2] * u - U[2] * f); // turning effect about the axle
        if (!e) { const rx = px - kn[0], ry = py - kn[1], rz = pz - kn[2]; kick += (ry * fz - rz * fy) * U[0] + (rz * fx - rx * fz) * U[1] + (rx * fy - ry * fx) * U[2]; }
      } else { w.on.fill(0); w.dent.fill(0); }
      w.load = Fn; w.slip = Fn > .01 ? sl / Fn : 0; w.kind = kind; w.tq = tq; if (Fn > 0) { w.hit[0] = hx / Fn; w.hit[1] = hy / Fn; w.hit[2] = hz / Fn; } sum += tq;
      // sand and snow give way under a wheel and hold it back
      w.soft = Fn > .01 ? soft / Fn : 0; if (soft > 0) { ax.vel(VA, C); const l = hyp(VA[0], VA[2]), f = soft / (l + .04); ax.push(C, -VA[0] * f, 0, -VA[2] * f); }
      // the ground turned this wheel through the axle; the axle must not feel that part directly
      ax.t[0] -= X[0] * tq; ax.t[1] -= X[1] * tq; ax.t[2] -= X[2] * tq;
    }
    this.kick = (this.kick || 0) * .98 + kick * .02;
    // motor: volts in, torque out, and it holds the truck when you let go
    const g = k[this.gear], lo = this.gear === 'low', th = this.in.throttle, J = lo ? .046 : .0105; let M, hold;
    if (this.esc === 'crawl') { M = clamp(g.stall * (th - shaft / g.top), -g.stall, g.stall); hold = th === 0 ? k.drag * (lo ? 1.6 : 1) : .08; }
    else { // trail: rolls on at neutral with a light drag; pulling back brakes to a stop before it reverses
      if (th < 0 && shaft > .35) this.stopT = .28; else if (this.stopT > 0) this.stopT = th < 0 ? this.stopT - h : 0;
      if (th === 0) { M = -(lo ? .055 : .012) * shaft; hold = Math.abs(shaft) < .6 ? (lo ? .62 : .12) : lo ? .30 : .075; } else if (this.stopT > 0) { M = 0; hold = Math.min(1, .25 - th * 1.3) * (lo ? 3.6 : 1.5); } else { const s = Math.sign(th); M = s * clamp(g.stall * (Math.abs(th) - s * shaft / g.top), 0, g.stall * (s * shaft < 0 ? .35 + .5 * Math.abs(th) : 1)); hold = lo ? .16 : .05; }
    }
    this.braking = this.stopT > 0;
    let sp = shaft + (M + sum) / J * h; const fr = hold / J * h; sp = Math.abs(sp) <= fr ? 0 : sp - Math.sign(sp) * fr; const drive = (sp - shaft) * J / h - sum; this.spin = sp; this.motor = M; this.pull = sum;
    // the axles push back against the torque they pass on, and the chassis twists
    for (const e of [0, 1]) { const ax = this.ax[e], T = -drive * .5; const X = T8; ax.dir(X, UX); ax.t[0] += X[0] * T; ax.t[1] += X[1] * T; ax.t[2] += X[2] * T; const l = Rw[e * 2].tq, r = Rw[e * 2 + 1].tq; if (this.locked[e]) this.diff[e] *= .8; else this.diff[e] = (this.diff[e] + (l - r) / .0030 * h) * .9995; }
    { const Z = T8, tw = drive / 7.5; ch.dir(Z, UZ); ch.t[0] += Z[0] * tw; ch.t[1] += Z[1] * tw; ch.t[2] += Z[2] * tw; for (const a of this.ax) { a.t[0] -= Z[0] * tw / 2; a.t[1] -= Z[1] * tw / 2; a.t[2] -= Z[2] * tw / 2; } }
    // metal and plastic on rock
    let scr = 0; for (const s of this.scrapes) { s.b.at(A, s.p); this.ground.query(A[0], A[1], A[2], O); const d = Math.min(O[0], .016); if (d <= 0) { s.on = 0; continue; } const nx = O[1], ny = O[2], nz = O[3]; s.b.vel(VA, A); const mv = O[7]; if (mv) { mv.vel(VB, A); VA[0] -= VB[0]; VA[1] -= VB[1]; VA[2] -= VB[2]; if (s.on) { s.an[0] += VB[0] * h; s.an[1] += VB[1] * h; s.an[2] += VB[2] * h; } } const vn = VA[0] * nx + VA[1] * ny + VA[2] * nz; let N = 5200 * d - 9 * vn; if (N < 0) N = 0; if (!s.on) { s.on = 1; s.an[0] = A[0]; s.an[1] = A[1]; s.an[2] = A[2]; if (vn < -.25) this.impact = Math.max(this.impact, -vn); } let dx = A[0] - s.an[0], dy = A[1] - s.an[1], dz = A[2] - s.an[2]; const dn = dx * nx + dy * ny + dz * nz; dx -= dn * nx; dy -= dn * ny; dz -= dn * nz; const tx = VA[0] - vn * nx, ty = VA[1] - vn * ny, tz = VA[2] - vn * nz; let fx = -2500 * dx - 5 * tx, fy = -2500 * dy - 5 * ty, fz = -2500 * dz - 5 * tz; const ft = hyp(fx, fy, fz), mx = .34 * N; if (ft > mx) { const q = mx / ft; fx *= q; fy *= q; fz *= q; const l = hyp(dx, dy, dz) || 1, t = Math.min(1, mx / 2500 / l); s.an[0] = A[0] - dx * t; s.an[1] = A[1] - dy * t; s.an[2] = A[2] - dz * t; scr += N * hyp(tx, ty, tz); } s.b.push(A, fx + N * nx, fy + N * ny, fz + N * nz); if (mv) mv.take(A, -fx - N * nx, -fy - N * ny, -fz - N * nz); } this.scrape = this.scrape * .99 + scr * .01;
    // still air and rubber bushings take the edge off
    for (const b of [ch, ...this.ax]) { const q = 1 - .12 * h; b.w[0] *= q; b.w[1] *= q; b.w[2] *= q; b.step(h); }
    this.ground.move?.(h, ch.p, ch);
  }
  get speed() { return this.ch.v[0] * this.ch.R[2] + this.ch.v[1] * this.ch.R[5] + this.ch.v[2] * this.ch.R[8]; }
}
const UX = [1, 0, 0], UZ = [0, 0, 1], v3 = () => [0, 0, 0], T1 = v3(), T2 = v3(), T3 = v3(), T4 = v3(), T5 = v3(), T6 = v3(), T7 = v3(), T8 = v3(), O = [0, 0, 1, 0, 1, 0, 0, null];
const past = (x, a, b) => x < a ? x - a : x > b ? x - b : 0;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
