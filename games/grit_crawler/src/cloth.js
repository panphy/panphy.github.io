// A towel on the sand: a net of small weights that hang together. A rolling tire holds it down, a spinning one drags it along and rucks it up.
import { fbm } from './world.js?v=20270101b';
const { abs, hypot, max, min, sin, cos, sqrt, round } = Math, STEP = 1 / 90, LIFT = .008, WIDE = .030;
/** where: { x, z, yaw, a, l }, its middle, heading, width and length. cell is the mesh of the net. */
export class Cloth {
  constructor(world, { x, z, yaw, a, l, c = 0 }, cell = .022) {
    const nx = this.nx = round(a / cell) + 1, nz = this.nz = round(l / cell) + 1, n = this.n = nx * nz, P = this.P = new Float32Array(n * 3), S = sin(yaw), C = cos(yaw); this.x = x; this.z = z; this.far = hypot(a, l) / 2 + .35;
    this.Q = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.held = new Uint8Array(n); this.prop = new Float32Array(n); this.dim = new Float32Array(n); const L = [], dx = a / (nx - 1), dz = l / (nz - 1);
    const M = 96, E = this.far + .25, G = new Float32Array(M * M), K = (M - 1) / (2 * E); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) G[j * M + i] = world.height(x - E + i / K, z - E + j / K); // the ground around it, read once
    this.ground = (X, Z) => { const u = min(M - 1.001, max(0, (X - x + E) * K)), v = min(M - 1.001, max(0, (Z - z + E) * K)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * M + i; return (G[k] * (1 - f) + G[k + 1] * f) * (1 - g) + (G[k + M] * (1 - f) + G[k + M + 1] * f) * g; };
    // prop is how high the thick cloth holds itself up in a fold, until a tire squashes it. Someone has got up from it: soft folds run across it, one corner is turned up a little
    const F = []; for (let i = 0; i < 9; i++) { const r = q => fbm(q * 7.3 + i * 3.7 + c * 11.9, i * 5.1 + q, 1), t = (r(1) - .5) * 2.6 + (i % 3 ? .1 : 1.2); F.push([(r(2) - .5) * a * 1.3, ((i + .5) / 9 - .5) * l * .95, cos(t), sin(t), .10 + r(3) * .22, .013 + r(4) * .012, .020 + r(5) * .024]); }
    const fold = (u, v) => { let h = 0; for (const [U, V, C, S, L, W, H] of F) { const p = (u - U) * C + (v - V) * S, q = (v - V) * C - (u - U) * S + sin(p * 9 + U * 20) * .014, e = p / L, g = q / W; h += H * Math.exp(-e * e * 1.4 - g * g * .5); } const k = (u / a + .5) + (v / l + .5); return h + max(0, k - 1.80) ** 2 * 1.6; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3, u = i * dx - a / 2, v = j * dz - l / 2, U = u + (fbm(v * 3 + c * 9, 4, 2) - .5) * .05, V = v + (fbm(u * 4 + 40 + c * 9, 8, 2) - .5) * .05, X = x + U * C + V * S, Z = z - U * S + V * C; P[k] = X; const h = this.prop[j * nx + i] = fold(u, v); P[k + 1] = this.ground(X, Z) + LIFT + h; P[k + 2] = Z; }
    // threads, then slants, then every second one along a thread, which keep it from folding sharply. The last number is how firmly they pull
    const tie = (i, j, p, q, k) => { if (p < 0 || p >= nx || q >= nz) return; const A = (j * nx + i) * 3, B = (q * nx + p) * 3; L.push(j * nx + i, q * nx + p, hypot(P[A] - P[B], P[A + 1] - P[B + 1], P[A + 2] - P[B + 2]), k); }; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { tie(i, j, i + 1, j, .9); tie(i, j, i, j + 1, .9); tie(i, j, i + 1, j + 1, .35); tie(i, j, i - 1, j + 1, .35); tie(i, j, i + 2, j, .25); tie(i, j, i, j + 2, .25); }
    this.T = Float32Array.from(L); this.Q.set(P); for (let i = 0; i < 150; i++) this.step(null); this.Q.set(P); this.home = P.slice(); this.set = this.prop.slice(); this.calm = 9; this.owed = 0; this.was = null; this.normals();
  }
  reset() { this.prop.set(this.set); this.P.set(this.home); this.Q.set(this.home); this.calm = 9; this.owed = 0; this.was = null; this.normals(); return true; }
  /** W: the wheels for this step, or null */
  step(W) {
    const { P, Q, T, n, held, prop } = this; let most = 0; held.fill(0);
    for (let i = 0; i < n; i++) { const k = i * 3; for (let q = 0; q < 3; q++) { const p = P[k + q], v = (p - Q[k + q]) * .985; Q[k + q] = p; P[k + q] = p + v; } P[k + 1] -= 9.8 * STEP * STEP; }
    if (W) for (const o of W) { const { c, ax, f, v, R } = o; for (let i = 0; i < n; i++) { // the tires
      const k = i * 3, x = Q[k] - c[0], y = Q[k + 1] - c[1], z = Q[k + 2] - c[2]; if (abs(x) > .1 || abs(z) > .1 || y > .1) continue; const s = x * ax[0] + y * ax[1] + z * ax[2]; if (abs(s) > WIDE) continue; const e = x - s * ax[0], g = y - s * ax[1], h = z - s * ax[2], r = hypot(e, g, h); if (r > R + .010) continue;
      const u = e * f[0] + h * f[2], low = c[1] - sqrt(max(0, R * R - u * u)), H = this.ground(Q[k], Q[k + 2]);
      if (low - H < .016) { held[i] = 1; prop[i] = 0; P[k] = Q[k] + v[0] * STEP; P[k + 2] = Q[k + 2] + v[2] * STEP; } // pressed against the sand: it goes where the rubber goes
      else if (r < R + .006 && r > 1e-4) { const d = (R + .006 - r) / r, t = o.spin * R * STEP * .6; P[k] += e * d - f[0] * t * -g / r; P[k + 1] += g * d - t * u / r; P[k + 2] += h * d - f[2] * t * -g / r; } // a fold that touches the tread is carried along with it
    } }
    for (let q = 0; q < 2; q++) for (let i = 0; i < T.length; i += 4) { const a = T[i] * 3, b = T[i + 1] * 3, L = T[i + 2], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = sqrt(x * x + y * y + z * z) || 1e-6, A = held[T[i]] ? .1 : 1, B = held[T[i + 1]] ? .1 : 1; const m = (d - L) / d / (A + B) * T[i + 3] , X = x * m, Y = y * m, Z = z * m; P[a] += X * A; P[a + 1] += Y * A; P[a + 2] += Z * A; P[b] -= X * B; P[b + 1] -= Y * B; P[b + 2] -= Z * B; }
    const rub = .85 * 9.8 * STEP * STEP; for (let i = 0; i < n; i++) { const k = i * 3; if (held[i]) P[k + 1] = this.ground(P[k], P[k + 2]) + .004; else { const g = this.ground(P[k], P[k + 2]) + LIFT; prop[i] = max(prop[i], min(.040, (P[k + 1] - g) * .7)); const H = g + prop[i]; if (P[k + 1] < H) { P[k + 1] = H; const x = P[k] - Q[k], z = P[k + 2] - Q[k + 2], l = hypot(x, z), s = l > rub ? 1 - rub / l : 0; P[k] = Q[k] + x * s; P[k + 2] = Q[k + 2] + z * s; if (Q[k + 1] < H) Q[k + 1] = H; } } const d = abs(P[k] - Q[k]) + abs(P[k + 1] - Q[k + 1]) + abs(P[k + 2] - Q[k + 2]); if (d > .02) { const s = .02 / d; for (let q = 0; q < 3; q++) P[k + q] = Q[k + q] + (P[k + q] - Q[k + q]) * s; } if (d > most) most = d; }
    return most;
  }
  /** says whether it has moved */
  tick(dt, truck) {
    const p = truck.ch.p, near = hypot(p[0] - this.x, p[2] - this.z) < this.far + .6; if (!near && this.calm > .6) { this.was = null; return false; } const now = truck.wheels.map(q => q.c.slice()), was = this.was || now; this.was = now; this.owed = min(this.owed + dt, STEP * 5); const m = this.owed / STEP | 0; if (!m) return false; this.owed -= m * STEP;
    const R = truck.k.radius, hop = was.some((q, i) => hypot(q[0] - now[i][0], q[1] - now[i][1], q[2] - now[i][2]) > .25), from = hop ? now : was, span = max(dt, 1e-3); let most = 0;
    for (let s = 1; s <= m; s++) { const W = near && !hop ? truck.wheels.map((q, i) => { const a = from[i], b = now[i], t = s / m, V = [0, 1, 2].map(j => (b[j] - a[j]) / span), back = R * (1 + .24 * abs(truck.in.throttle)); return { c: [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * t), ax: q.axis, f: q.fwd, R, spin: q.w, v: V.map((y, j) => y - q.fwd[j] * q.w * back) }; }).filter(o => hypot(o.c[0] - this.x, o.c[2] - this.z) < this.far) : null; most = max(most, this.step(W)); }
    this.calm = most < .00025 ? this.calm + dt : 0; if (this.calm > .6 && !this.touched(truck)) { this.Q.set(this.P); if (this.calm - dt > .6) return false; } this.normals(); return true;
  }
  touched(t) { return t.wheels.some(q => hypot(q.c[0] - this.x, q.c[2] - this.z) < this.far && abs(q.w) > .05); }
  /** which way each part faces, and how much light reaches it: less in the hollow of a fold */
  normals() { const { P, N, nx, nz, dim } = this; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = (j * nx + max(0, i - 1)) * 3, b = (j * nx + min(nx - 1, i + 1)) * 3, c = (max(0, j - 1) * nx + i) * 3, d = (min(nz - 1, j + 1) * nx + i) * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[d] - P[c], v = P[d + 1] - P[c + 1], w = P[d + 2] - P[c + 2], X = v * z - w * y, Y = w * x - u * z, Z = u * y - v * x, l = hypot(X, Y, Z) || 1, k = (j * nx + i) * 3; N[k] = X / l; N[k + 1] = Y / l; N[k + 2] = Z / l; dim[j * nx + i] = 1 - min(.42, max(-.10, ((P[a + 1] + P[b + 1] + P[c + 1] + P[d + 1]) / 4 - P[k + 1]) * 55)); } }
}
