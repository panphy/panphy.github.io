// Things that stand still until the truck knocks them over: they tip, tumble and lie where they fall. The truck never feels them.
/**
 * things: [{ o, x, y, z, yaw, s }], an object and where its feet stand. h and r are the height and half width at scale 1.
 * tick() returns how hard something was hit just now, from 0.
 */
export function topple(world, things, h, r) {
  const BOX = [.135, .055, .225], hit = [0, 0, 1, 0, 1, 0, 0, null], F = [];
  for (const t of things) {
    const H = h * t.s, R = r * t.s, c = H * .27, k = 1 / (H * H * .075), P = []; // the weight sits low; k is one over the inertia for a mass of 1
    for (const [y, q, n] of [[0, .52, 6], [.30, 1, 6], [.62, .62, 4], [.985, .08, 1]]) for (let i = 0; i < n; i++) P.push([Math.cos(i / n * 6.2832) * R * q, y * H - c, Math.sin(i / n * 6.2832) * R * q]);
    F.push({ ...t, P, c, H, R, k, p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], up: true, still: 0 });
  }
  /** a local point turned the way the thing is turned */
  const turn = (q, a, o) => { const [x, y, z, w] = q, X = 2 * (y * a[2] - z * a[1]), Y = 2 * (z * a[0] - x * a[2]), Z = 2 * (x * a[1] - y * a[0]); o[0] = a[0] + w * X + y * Z - z * Y; o[1] = a[1] + w * Y + z * X - x * Z; o[2] = a[2] + w * Z + x * Y - y * X; return o; };
  const show = f => { const a = turn(f.q, [0, -f.c, 0], [0, 0, 0]); f.o.position.set(f.p[0] + a[0], f.p[1] + a[1], f.p[2] + a[2]); f.o.quaternion.set(...f.q); };
  /** stop a point r moving into a surface with normal n, that itself moves at u. Returns the push. */
  const press = (f, r, n, u, bounce, rub) => {
    const { v, w, k } = f, V = [v[0] + w[1] * r[2] - w[2] * r[1] - u[0], v[1] + w[2] * r[0] - w[0] * r[2] - u[1], v[2] + w[0] * r[1] - w[1] * r[0] - u[2]], s = V[0] * n[0] + V[1] * n[1] + V[2] * n[2]; if (s >= 0) return 0;
    const give = (d, m) => { v[0] += d[0] * m; v[1] += d[1] * m; v[2] += d[2] * m; w[0] += (r[1] * d[2] - r[2] * d[1]) * m * k; w[1] += (r[2] * d[0] - r[0] * d[2]) * m * k; w[2] += (r[0] * d[1] - r[1] * d[0]) * m * k; }, ease = d => { const a = r[1] * d[2] - r[2] * d[1], b = r[2] * d[0] - r[0] * d[2], c = r[0] * d[1] - r[1] * d[0]; return 1 + (a * a + b * b + c * c) * k; };
    const j = -s * (1 + (s < -.35 ? bounce : 0)) / ease(n), t = [V[0] - n[0] * s, V[1] - n[1] * s, V[2] - n[2] * s], l = Math.hypot(...t); give(n, j); if (l > 1e-4) { const d = t.map(x => x / l); give(d, -Math.min(rub * j, l / ease(d))); } return j;
  };
  const reset = () => { for (const f of F) { f.p = [f.x, f.y + f.c, f.z]; f.v = [0, 0, 0]; f.w = [0, 0, 0]; f.q = [0, Math.sin(f.yaw / 2), 0, Math.cos(f.yaw / 2)]; f.up = true; f.still = 9; show(f); } }; reset();
  const a = [0, 0, 0], NO = [0, 0, 0];
  const tick = (dt, truck) => {
    const c = truck.ch, M = c.R; let loud = 0;
    for (const f of F) {
      const { p, v, w, q } = f, near = Math.hypot(p[0] - c.p[0], p[1] - c.p[1], p[2] - c.p[2]) < f.H + .30; if (!near && f.still > .4) continue;
      for (let i = 0; i < 4; i++) {
        const g = dt / 4;
        if (near) for (const e of [.30, .50, .70, .88]) { // four balls up its middle, against the box of the truck
          const m = f.R * (e > .7 ? .5 : 1); turn(q, [0, e * f.H - f.c, 0], a); const X = p[0] + a[0] - c.p[0], Y = p[1] + a[1] - c.p[1], Z = p[2] + a[2] - c.p[2], L = [M[0] * X + M[3] * Y + M[6] * Z, M[1] * X + M[4] * Y + M[7] * Z - .035, M[2] * X + M[5] * Y + M[8] * Z], D = L.map((x, n) => x - Math.max(-BOX[n], Math.min(BOX[n], x))); let l = Math.hypot(...D);
          if (l >= m) continue; if (l < 1e-4) { const s = L[0] < 0 ? -1 : 1; D[0] = s; D[1] = D[2] = 0; l = 1; } const n = [0, 1, 2].map(n => (M[n * 3] * D[0] + M[n * 3 + 1] * D[1] + M[n * 3 + 2] * D[2]) / l), r9 = [a[0] - n[0] * m, a[1] - n[1] * m, a[2] - n[2] * m];
          const j = press(f, r9, n, c.v, .25, .08); if (f.still > .4 && j <= .02) continue; const out = Math.min(l === 1 ? .01 : m - l, .02); for (let n9 = 0; n9 < 3; n9++) p[n9] += n[n9] * out; f.still = 0; f.up = false; loud = Math.max(loud, j);
        }
        if (f.still > .4) break;
        v[1] -= 9.8 * g; const air = Math.exp(-.25 * g), spin = Math.exp(-1.1 * g); for (let n = 0; n < 3; n++) { v[n] *= air; w[n] *= spin; p[n] += v[n] * g; } { const [x, y, z, s] = q, k = g / 2; q[0] += k * (w[0] * s + w[1] * z - w[2] * y); q[1] += k * (w[1] * s + w[2] * x - w[0] * z); q[2] += k * (w[2] * s + w[0] * y - w[1] * x); q[3] -= k * (w[0] * x + w[1] * y + w[2] * z); const l = Math.hypot(...q); for (let n = 0; n < 4; n++) q[n] /= l; }
        let deep = 0, dn = null, thud = 0; for (const b of f.P) { turn(q, b, a); hit[0] = -1; world.query(p[0] + a[0], p[1] + a[1], p[2] + a[2], hit); if (!(hit[0] > 0)) continue; const l = Math.hypot(hit[1], hit[2], hit[3]) || 1, n = [hit[1] / l, hit[2] / l, hit[3] / l]; thud = Math.max(thud, press(f, a, n, NO, .22, .95)); if (hit[0] > deep) { deep = hit[0]; dn = n; } }
        if (dn) { const m = Math.min(Math.max(0, deep - .002) * .4, .02); for (let n = 0; n < 3; n++) p[n] += dn[n] * m; if (thud > .5) loud = Math.max(loud, thud * .5); }
      }
      if (f.still > .4) continue; f.still = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 < .0016 && w[0] ** 2 + w[1] ** 2 + w[2] ** 2 < .12 ? f.still + dt : 0; if (p[1] < f.y - 4) f.still = 9; show(f);
    }
    return loud;
  };
  return { reset, tick, all: F };
}
