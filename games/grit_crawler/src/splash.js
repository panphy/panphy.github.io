// Water that answers: waves worked out on a small grid, pushed up by whatever moves in it, and a duck that rides on them.
import * as THREE from 'three/webgpu';
import { texture, vec2 } from 'three/tsl';
const { hypot, min, max, exp, abs, ceil, round, sign, PI } = Math, HALF = THREE.DataUtils.toHalfFloat;
/** One sheet of still water: its middle, half its width and length, its level, and a test that says where it is wet. */
export class Basin {
  constructor({ x, z, a, b, y, wet, cell = .021 }) {
    const nx = this.nx = ceil(2 * a / cell) + 3, nz = this.nz = ceil(2 * b / cell) + 3, n = nx * nz; Object.assign(this, { x0: x - (nx - 1) / 2 * cell, z0: z - (nz - 1) / 2 * cell, x, z, a, b, y, cell });
    this.H = new Float32Array(n); this.V = new Float32Array(n); this.F = new Float32Array(n); this.M = new Uint8Array(n); this.out = new Uint16Array(n * 4); this.busy = 0;
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) this.M[j * nx + i] = wet(this.x0 + i * cell, this.z0 + j * cell) ? 1 : 0;
    const t = this.tex = new THREE.DataTexture(this.out, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  }
  /** for the shaders: height, slope along x, slope along z, foam, at a place in the world */
  look(xz) { const w = this.nx * this.cell, l = this.nz * this.cell; return texture(this.tex, xz.sub(vec2(this.x0 - this.cell / 2, this.z0 - this.cell / 2)).div(vec2(w, l))).level(0); }
  still() { this.H.fill(0); this.V.fill(0); this.F.fill(0); this.busy = 0; this.write(); }
  /** height and slope at a place */
  at(x, z, o) { const { nx, H, M, cell } = this, i = round((x - this.x0) / cell), j = round((z - this.z0) / cell), k = j * nx + i; o[0] = o[1] = o[2] = 0; if (i < 2 || j < 2 || i > nx - 3 || j > this.nz - 3 || !M[k]) return o; const g = (p, q) => M[p] && M[q] ? (H[p] - H[q]) / (4 * cell) : 0; o[0] = H[k]; o[1] = g(k + 2, k - 2); o[2] = g(k + 2 * nx, k - 2 * nx); return o; }
  /** push the water up by this much, in a round patch */
  heap(x, z, r, up, foam = 0) { const { nx, nz, H, F, M, cell } = this, R = r * 1.7, i0 = max(1, ceil((x - R - this.x0) / cell)), i1 = min(nx - 2, (x + R - this.x0) / cell), j0 = max(1, ceil((z - R - this.z0) / cell)), j1 = min(nz - 2, (z + R - this.z0) / cell); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (!M[k]) continue; const dx = this.x0 + i * cell - x, dz = this.z0 + j * cell - z, g = exp(-2.2 * (dx * dx + dz * dz) / (r * r)); H[k] += up * g; if (foam) F[k] = min(1, F[k] + foam * g * (.4 + Math.random() * 1.2)); } this.busy = 1; }
  /** something stands this deep in the water: it lifts the water where it goes, and lets it fall where it was */
  wade(b, x, z, r, deep, foam) { const far = b.on && hypot(x - b.x, z - b.z) > .25; if (b.on && !far && (abs(x - b.x) + abs(z - b.z) + abs(deep - b.d) > 1e-5)) { if (b.d > 0) this.heap(b.x, b.z, r, -b.d); if (deep > 0) this.heap(x, z, r, deep, foam); } else if (foam && deep > 0) this.heap(x, z, r, 0, foam); b.on = 1; b.x = x; b.z = z; b.d = deep; }
  /** always in steps of the same length: with frames of 16, 16 and 33 ms in turn the waves feed on the change of step, and fill the whole pond */
  tick(dt) {
    if (!this.busy) { this.owed = 0; return; } const h = 1 / 90; this.owed = min((this.owed || 0) + dt, 4.5 * h); const n = this.owed / h | 0; if (!n) return; this.owed -= n * h;
    const { nx, nz, H, V, F, M, cell } = this, c = .17 / (cell * cell) * h, ease = exp(-.75 * h), fade = exp(-1.5 * h * n); let top = 0;
    for (let s = 0; s < n; s++) {
      for (let j = 1; j < nz - 1; j++) for (let k = j * nx + 1, e = k + nx - 2; k < e; k++) { if (!M[k]) continue; const y = H[k]; V[k] = (V[k] + c * ((M[k - 1] ? H[k - 1] : y) + (M[k + 1] ? H[k + 1] : y) + (M[k - nx] ? H[k - nx] : y) + (M[k + nx] ? H[k + nx] : y) - 4 * y)) * ease; }
      for (let k = 0; k < H.length; k++) if (M[k]) { let y = (H[k] + V[k] * h) * .9992; if (y > .026) y = .026; else if (y < -.026) y = -.026; H[k] = y; }
    }
    for (let k = 0; k < F.length; k++) { F[k] *= fade; const a = abs(H[k]) + F[k] * .01; if (a > top) top = a; } if (top < 2e-4) { this.still(); return; } this.write();
  }
  write() { const { nx, nz, H, F, M, out, cell } = this, e = .5 / cell; for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (!M[k]) continue; const y = H[k], o = k * 4; out[o] = HALF(y); out[o + 1] = HALF(((M[k + 1] ? H[k + 1] : y) - (M[k - 1] ? H[k - 1] : y)) * e); out[o + 2] = HALF(((M[k + nx] ? H[k + nx] : y) - (M[k - nx] ? H[k - nx] : y)) * e); out[o + 3] = HALF(F[k]); } this.tex.needsUpdate = true; }
  near(p, r) { return abs(p[0] - this.x) < this.a + r && abs(p[2] - this.z) < this.b + r; }
}
/** The wheels and the belly of the truck in the water. */
export function wading(basins) {
  const B = basins.map(() => Array.from({ length: 7 }, () => ({ on: 0, x: 0, z: 0, d: 0 })));
  let beat = 0; return (truck, dt) => { beat += dt * 17; basins.forEach((b, i) => { if (!b.near(truck.ch.p, .5)) { for (const q of B[i]) q.on = 0; return; }
    truck.wheels.forEach((w, k) => { const deep = min(.11, max(0, b.y - (w.c[1] - .058))), spin = min(1, abs(w.w) * .075); b.wade(B[i][k], w.c[0], w.c[2], .058, deep * .24, deep > .004 ? spin * .10 : 0); if (deep > .01 && spin > .08) b.heap(w.c[0] - w.fwd[0] * .055 * sign(w.w), w.c[2] - w.fwd[2] * .055 * sign(w.w), .040, (Math.sin(beat + k * 2.2) * .0016 + (Math.random() - .5) * .0026) * spin * min(2, dt * 60), 0); });
    const { p, R } = truck.ch; for (let k = 0; k < 3; k++) { const e = (k - 1) * .14, x = p[0] + R[2] * e, y = p[1] + R[5] * e - .055, z = p[2] + R[8] * e; b.wade(B[i][4 + k], x, z, .09, min(.05, max(0, b.y - y)) * .3, 0); } }); };
}
/** A duck of bath rubber: o is its group, whose foot is at its origin. It floats, rocks, is pushed about and always comes upright again. */
export function duck(world, o, basin, home, yaw) {
  const r = .078, sit = .035, s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, a: 0, b: 0, da: 0, db: 0 }, g = [0, 0, 0], hit = [0, 0, 1, 0, 1, 0, 0, null], ring = Array.from({ length: 10 }, (_, i) => [Math.cos(i / 10 * 2 * PI), Math.sin(i / 10 * 2 * PI)]), own = { on: 0, x: 0, z: 0, d: 0 }, q = new THREE.Quaternion(), e = new THREE.Euler();
  const show = () => { const t = hypot(s.a, s.b), k = t ? Math.sin(t / 2) / t : 0; o.position.set(s.x, s.y, s.z); o.quaternion.set(s.a * k, 0, s.b * k, Math.cos(t / 2)).multiply(q.setFromEuler(e.set(0, s.yaw, 0))); };
  const reset = () => { Object.assign(s, { x: home[0], y: basin.y - sit, z: home[1], vx: 0, vy: 0, vz: 0, yaw, spin: 0, a: 0, b: 0, da: 0, db: 0 }); own.on = 0; show(); }; reset();
  /** something presses against it from this side, moving at this speed: it goes along, tips over and turns */
  const shove = (nx, nz, d, ux, uz, spring) => { s.x += nx * d; s.z += nz * d; const v = (s.vx - ux) * nx + (s.vz - uz) * nz; if (v >= 0) return 0; const j = -v * (1 + spring); s.vx += nx * j; s.vz += nz * j; s.da += nz * j * 7; s.db -= nx * j * 7; s.spin += (Math.random() - .5) * j * 5; return j; };
  const tick = (dt, truck, t) => {
    const c = truck.ch, R = c.R; let loud = 0; dt = min(dt, .034);
    for (let i = 0; i < 2; i++) {
      const h = dt / 2; basin.at(s.x, s.z, g); s.vx -= 6 * g[1] * h; s.vz -= 6 * g[2] * h; const slow = exp(-1.1 * h); s.vx *= slow; s.vz *= slow; s.spin *= exp(-.9 * h); s.x += s.vx * h; s.z += s.vz * h; s.yaw += (s.spin + .06 * Math.sin(t * .31)) * h;
      const to = basin.y - sit + g[0] + .004 * Math.sin(t * 1.7); s.vy += (150 * (to - s.y) - 5 * s.vy) * h; s.y += s.vy * h;
      s.da += (-85 * (s.a - g[2] * .9 - .04 * Math.sin(t * 1.3)) - 2.6 * s.da) * h; s.db += (-85 * (s.b + g[1] * .9 - .04 * Math.sin(t * 1.1)) - 2.6 * s.db) * h; s.a += s.da * h; s.b += s.db * h; const lean = hypot(s.a, s.b); if (lean > .95) { s.a *= .95 / lean; s.b *= .95 / lean; s.da *= .5; s.db *= .5; }
      if (hypot(s.x - c.p[0], s.z - c.p[2]) < .45) {
        for (const w of truck.wheels) { const dx = s.x - w.c[0], dz = s.z - w.c[2], l = hypot(dx, dz) || 1, d = r + .058 - l; if (d > 0 && w.c[1] < s.y + .17) loud = max(loud, shove(dx / l, dz / l, d, c.v[0], c.v[2], .3)); }
        const X = s.x - c.p[0], Y = s.y + .08 - c.p[1], Z = s.z - c.p[2], a = R[0] * X + R[3] * Y + R[6] * Z, b = R[1] * X + R[4] * Y + R[7] * Z, f = R[2] * X + R[5] * Y + R[8] * Z, A = a - max(-.11, min(.11, a)), F = f - max(-.215, min(.215, f)); if (abs(b) < .15) { let nx, nz, d; const l = hypot(A, F); if (l > 1e-4) { d = r - l; nx = (R[0] * A + R[2] * F) / l; nz = (R[6] * A + R[8] * F) / l; } else { const side = sign(a) || 1; d = r + .11 - abs(a); nx = R[0] * side; nz = R[6] * side; } if (d > 0) { const l2 = hypot(nx, nz) || 1; loud = max(loud, shove(nx / l2, nz / l2, d, c.v[0], c.v[2], .3)); } }
      }
      for (const [x, z] of ring) { hit[0] = -1; world.query(s.x + x * r, s.y + .045, s.z + z * r, hit); if (hit[0] > 0) { const l = hypot(hit[1], hit[3]); if (l > .3) loud = max(loud, shove(hit[1] / l, hit[3] / l, min(hit[0], .02), 0, 0, .45) * .5); else shove(-x, -z, .004, 0, 0, .3); } }
      const dx = s.x - basin.x, dz = s.z - basin.z, l = hypot(dx / (basin.a - r), dz / (basin.b - r)); if (l > 1) { s.x = basin.x + dx / l; s.z = basin.z + dz / l; const m = hypot(dx, dz); shove(-dx / m, -dz / m, 0, 0, 0, .5); }
    }
    basin.wade(own, s.x, s.z, .07, .010 + min(.012, max(0, basin.y - sit - s.y)), 0); show(); return loud;
  };
  return { reset, tick, state: s };
}
