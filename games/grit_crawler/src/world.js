// The woodland hollow: one ground surface and about two hundred scanned rocks, shared by the physics and the picture.
import SHAPES_A from './shapes.js?v=20270101e'; import SHAPES_B from './shapes2.js?v=20270101e';
import { MAPS } from './maps.js?v=20270101e';
export const SX = 7.5, SZ = 6.5, CELL = .02, NX = Math.round(2 * SX / CELL) + 1, NZ = Math.round(2 * SZ / CELL) + 1, WATER = -.088;
/** What a wheel can stand on. grip multiplies the tire's own; soft is how much it drags at a rolling wheel. */
export const KIND = { soil: 1, rock: 2, wood: 3, moss: 4, bed: 5, plastic: 6, snow: 8, ice: 9, sand: 10, slick: 11, floor: 12, oil: 13, track: 14, mud: 15 };
export const GRIP = { 1: .80, 5: .74, 8: .44, 9: .13, 10: .66, 11: 1.10, 12: .92, 13: .16, 14: .60, 15: .46, 16: 1.02, 17: .66, 18: .90, 19: .70, 20: .68, 21: .78, 22: .95, 23: .68 }, SOFT = { 23: .10, 19: .09, 20: .13, 21: .02, 15: .10, 8: .13, 10: .10, 14: .03, 17: .10 };
let seed = 7; export const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; export const reseed = s => { seed = s >>> 0; };
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, y, n = 4) => { { const q = x * .87 - y * .49; y = x * .49 + y * .87; x = q; } let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y); t += a; a *= .5; const q = (x * .8 - y * .6) * 2.03 + 17.1; y = (x * .6 + y * .8) * 2.03 - 9.2; x = q; } return s / t; };
export const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const streamZ = x => .35 + .62 * Math.sin(x * .55 + .4) + .16 * Math.sin(x * 1.7);
export const streamD = (x, z) => { const e = .1, s = (streamZ(x + e) - streamZ(x - e)) / (2 * e); return Math.abs(z - streamZ(x)) / Math.sqrt(1 + s * s); };
/** Smooth shape of the land; the picture adds only millimetres to it. */
export function land(x, z) {
  const d = streamD(x, z), side = z - streamZ(x), away = sm(.55, 1.9, d); let h = (fbm(x * .55 + 3, z * .55, 3) - .5) * .34 * away;
  h += .78 * sm(1.0, 3.1, side + .35 * Math.sin(x * .8)) * (.75 + .5 * fbm(x * .4, 9, 2));        // the rocky hillside to the north
  h += .30 * sm(1.4, 3.4, -side) * sm(-1, 3, x);                                                       // a low bank to the south-east
  h += .42 * Math.exp(-((x + 4.3) ** 2 / 1.3 + (z + 2.2) ** 2 / 1.0));                                   // a mound in the south-west
  const out = Math.max(Math.abs(x) / 7.0, Math.abs(z) / 6.0); h += 1.5 * sm(.92, 1.75, out);              // the hollow rises all round
  const w = .62 + .12 * Math.sin(x * 1.3); h -= .155 * sm(w, w * .35, d); h += (fbm(x * 2.4, z * 2.4, 3) - .5) * .055 + (noise(x * 9, z * 9) - .5) * .012; return h;
}
export class World {
  constructor(bin, id = 'wood') {
    if (!bin) return; // the long trail lays itself out
    const M = this.map = MAPS[id]; this.id = id; this.water = M.water ?? -99; this.pond = M.pond; this.SH = M.shapes === 'b' ? SHAPES_B : SHAPES_A; this.land = M.land || land; this.solids = []; this.clearings = []; this.boards = []; this.cones = []; this.models = []; this.bricks = []; this.off = () => true;
    this.bin = new Int8Array(bin); this.H = new Float32Array(NX * NZ); for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) this.H[k] = this.land(i * CELL - SX, j * CELL - SZ);
    if (M.kind) { this.K = new Uint8Array(NX * NZ); for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) this.K[k] = M.kind(i * CELL - SX, j * CELL - SZ, this.H[k], i && i < NX - 1 && j && j < NZ - 1 ? Math.hypot(this.H[k + 1] - this.H[k - 1], this.H[k + NX] - this.H[k - NX]) / (2 * CELL) : 0); }
    this.items = []; if (M.place) M.place(this); else this.place(); this.settle(); this.grid = new Map(); this.items.forEach((it, i) => { const r = it.s * .72 + .1; for (let a = Math.floor((it.x - r) * 2); a <= Math.floor((it.x + r) * 2); a++) for (let b = Math.floor((it.z - r) * 2); b <= Math.floor((it.z + r) * 2); b++) { const k = a * 1000 + b; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(i); } });
    this.sgrid = new Map(); for (const s of this.solids) for (let a = Math.floor((s.x - s.r) * 2); a <= Math.floor((s.x + s.r) * 2); a++) for (let b = Math.floor((s.z - s.r) * 2); b <= Math.floor((s.z + s.r) * 2); b++) { const k = a * 1000 + b; let l = this.sgrid.get(k); if (!l) this.sgrid.set(k, l = []); l.push(s); }
  }
  height(x, z) { const u = (x + SX) / CELL, v = (z + SZ) / CELL; if (u < 0 || v < 0 || u >= NX - 1 || v >= NZ - 1) return this.land(x, z); const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i, H = this.H; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + NX] * (1 - a) + H[k + NX + 1] * a) * b; }
  /** The lowest ground under a stone, so no edge hangs in the air on a slope. */
  seat(x, z, s, n) { let lo = this.height(x, z), sum = lo; if (/^q?log/.test(n)) return lo; for (let i = 0; i < 10; i++) { const a = i * .628, h = this.height(x + Math.cos(a) * s * .36, z + Math.sin(a) * s * .36); lo = Math.min(lo, h); sum += h; } return lo * .8 + sum / 11 * .2; }
  /** is this point inside the stone? */
  inside(it, x, y, z) { const S = this.SH[it.t], R = it.R, px = x - it.x, py = y - it.y, pz = z - it.z, k = 1 / it.s, D = S.d, i = Math.round(((R[0] * px + R[3] * py + R[6] * pz) * k - S.o[0]) / S.h), j = Math.round(((R[1] * px + R[4] * py + R[7] * pz) * k - S.o[1]) / S.h), q = Math.round(((R[2] * px + R[5] * py + R[8] * pz) * k - S.o[2]) / S.h); return i >= 0 && j >= 0 && q >= 0 && i < D[0] && j < D[1] && q < D[2] && this.bin[S.at + (q * D[1] + j) * D[0] + i] < 0; }
  /** Lower every stone that has air under it until it sits in the ground. A stone placed for the wheels (top) may keep a little more of its height. */
  settle() {
    for (const it of this.items) {
      if (it.loose || it.x9 || it.s < .12 || /^q?log|^s|reel/.test(it.n)) continue; const s = it.s, U = [];
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = it.x + i * s * .14, z = it.z + j * s * .14; for (let y = it.y - s * .6; y < it.y + s; y += s * .03) if (this.inside(it, x, y, z)) { U.push(y - this.height(x, z)); break; } }
      const share = it.top ? .30 : .12, most = s * (it.top ? .18 : .45); let d = 0; while (d < most && U.filter(g => g - d > .012).length > U.length * share) d += s * .02; it.y -= d;
    }
  }
  add(n, x, z, s, sink, yaw, tx = 0, tz = 0) {
    const t = this.SH.findIndex(q => q.n === n), cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tx), sx = Math.sin(tx), cz = Math.cos(tz), sz = Math.sin(tz);
    const R = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]; // yaw, then lean
    const it = { n, t, x, y: this.seat(x, z, s, n) - sink * s, z, s, R, kind: /^q?log|^s/.test(n) ? 3 : 2 }; this.items.push(it); return it;
  }
  place() {
    reseed(20261228); const big = ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'b0', 'b3', 'b4', 'b5', 'c0'], mid = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'a2', 'a3', 'c0'], P = this.items;
    const A = (n, x, z, s, k, y, a, b) => this.add(n, x, z, s, k, y, a, b);
    // the staircase: big slabs up the hillside
    A('a0', .35, 2.05, 1.05, .31, .3, .05, 0); A('b3', 1.15, 2.35, .85, .22, 2.2, 0, .06); A('a4', .15, 2.95, 1.1, .27, 1.9, -.06, .04); A('b5', 1.05, 3.15, .8, .32, .7); A('a5', .55, 3.85, 1.15, .33, 4.1, .04, 0); A('b0', -.55, 2.45, .7, .26, 5.0); A('a2', 1.75, 3.7, .9, .24, 1.0); A('b1', -.35, 3.55, .55, .26, 2.6); A('b2', 1.9, 2.75, .65, .10, .4);
    // the narrows: two tall walls with a crooked floor between them
    A('a3', -2.3, 2.85, 1.0, .36, .5); A('c0', -3.35, 2.75, 1.15, .14, 1.2); A('b4', -2.75, 3.45, .9, .20, 3.3); A('b2', -2.85, 2.25, .42, .20, 1.1, .1, 0); A('b1', -2.82, 2.75, .40, .26, 4.0); A('b6', -3.75, 3.75, .8, .16, .2);
    // stream crossing: stepping stones and a dam of boulders
    A('b1', 2.55, streamZ(2.55) - .30, .50, .10, 1.0); A('b5', 2.75, streamZ(2.75) + .22, .52, .10, 2.0); A('b2', 3.25, streamZ(3.25) - .05, .55, .09, .1); A('a1', 3.95, streamZ(3.95) + .35, .80, .14, .7); A('b0', 3.75, streamZ(3.75) - .5, .60, .14, 3.0);
    A('b4', -1.3, streamZ(-1.3) + .15, .42, .16, .4); A('b6', -.75, streamZ(-.75) - .32, .40, .16, 2.4);
    // the off-camber bank and the log in the south
    A('log0', 3.75, -1.55, 1.55, .165, .35, 0, 0); A('b3', -3.1, -1.35, .7, .10, 1.2); A('stump0', 3.9, -3.1, 1.25, .06, .8); A('a5', 1.35, -2.75, .75, .20, 2.0); A('b5', 2.05, -2.25, .55, .13, 3.6); A('b0', 1.75, -3.35, .6, .14, .9); A('c0', -4.75, -2.75, .85, .15, 2.8); A('a2', -5.35, -1.55, .8, .24, 5.5);
    const clear = (x, z, r) => P.every(p => Math.hypot(p.x - x, p.z - z) > (p.s + r) * .42) && Math.hypot(x, z + 3.6) > .75 + r * .5;
    for (let i = 0, n = 0; i < 4000 && n < 46; i++) { const x = (rand() * 2 - 1) * 6.9, z = (rand() * 2 - 1) * 5.9, s = .22 + rand() * rand() * .6; const hill = z > streamZ(x) + .8 || Math.hypot(x / 6.5, z / 5.6) > .86; if (!hill && rand() < .72) continue; if (clear(x, z, s)) { this.add(mid[rand() * mid.length | 0], x, z, s, .12 + rand() * .12, rand() * 6.28, (rand() - .5) * .3, (rand() - .5) * .3); n++; } }
    for (let i = 0, n = 0; i < 9000 && n < 150; i++) { const x = (rand() * 2 - 1) * 6.6, z = (rand() * 2 - 1) * 5.6, s = .05 + rand() * rand() * .15, d = streamD(x, z); if (rand() > .25 + .75 * sm(.95, .4, d) + .5 * sm(.8, 1.4, z - streamZ(x))) continue; if (Math.hypot(x, z + 3.6) < .45) continue; if (P.some(p => p.s > .2 && Math.hypot(p.x - x, p.z - z) < p.s * .30)) continue; this.add(['b0', 'b1', 'b2', 'b4', 'b5', 'b6', 'a2', 'c0'][rand() * 8 | 0], x, z, s, .16 + rand() * .16, rand() * 6.28, (rand() - .5) * .7, (rand() - .5) * .7); n++; }
    // around the edge, too big to climb
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rand() * .15, r = 1.03 + rand() * .10; this.add(big[rand() * big.length | 0], Math.cos(a) * 7.2 * r, Math.sin(a) * 6.1 * r, .8 + rand() * .9, .14 + rand() * .08, rand() * 6.28, (rand() - .5) * .2, (rand() - .5) * .2); }
    // the club's own woodwork goes in last; loose stones in its way are cleared
    this.timber(); const off = (x, z, r) => this.clearings.every(([a, b, w, l, c, s]) => { const dx = x - a, dz = z - b; return Math.abs(dx * c - dz * s) > w + r || Math.abs(dx * s + dz * c) > l + r; });
    this.items = P.filter(p => p.s > .45 || off(p.x, p.z, p.s * .4)); this.off = off; const N = this.items;
    // rock gardens: fist-sized stones, close enough that every wheel is on something
    reseed(4711); for (const [cx, cz, rx, rz, n, big] of [[.45, 4.75, 1.05, .55, 17, 1], [-4.4, -.05, .85, .58, 24, .72]]) { const g = []; for (let i = 0; i < 900 && g.length < n; i++) { const a = rand() * 6.283, q = Math.sqrt(rand()), x = cx + Math.cos(a) * rx * q, z = cz + Math.sin(a) * rz * q, s = (.20 + rand() * .20) * big; if (g.some(p => Math.hypot(p.x - x, p.z - z) < (p.s + s) * .43) || N.some(p => !g.includes(p) && p.s > .3 && Math.hypot(p.x - x, p.z - z) < (p.s + s) * .36)) continue; g.push(this.add(['b0', 'b1', 'b2', 'b4', 'b5', 'a2'][rand() * 6 | 0], x, z, s, .22 + rand() * .10, rand() * 6.28, (rand() - .5) * .3, (rand() - .5) * .3)); } }
  }
  /** A box: centre, width, thickness, length, heading, nose-up tilt. */
  box(x, y, z, w, t, l, yaw = 0, tilt = 0, o = {}) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(-tilt), sx = Math.sin(-tilt); const b = { x, y, z, a: w / 2, b: t / 2, c: l / 2, r: Math.hypot(w, l) / 2, R: [cy, sy * sx, sy * cx, 0, cx, -sx, -sy, cy * sx, cy * cx], ...o }; this.solids.push(b); return b; }
  /** Everything a club carpenter needs, for any map. */
  tools() {
    if (this.T) return this.T; const H = (x, z) => this.height(x, z);
    const clear = (x, z, w, l, yaw) => this.clearings.push([x, z, w / 2, l / 2, Math.cos(yaw), Math.sin(yaw)]);
    const run = (x, z, yaw, k) => [x + Math.sin(yaw) * k, z + Math.cos(yaw) * k], side = (x, z, yaw, k) => [x + Math.cos(yaw) * k, z - Math.sin(yaw) * k];
    // boards you see lie on one smooth deck you drive on
    const deck = (x0, y0, z0, x1, y1, z1, w, t) => { const yaw = Math.atan2(x1 - x0, z1 - z0), f = Math.hypot(x1 - x0, z1 - z0), l = Math.hypot(f, y1 - y0), tilt = Math.atan2(y1 - y0, f); this.box((x0 + x1) / 2, (y0 + y1) / 2 - t / 2 / Math.cos(tilt), (z0 + z1) / 2, w, t, l, yaw, tilt, { kind: 3 }); const n = Math.round(l / .100), p = l / n; for (let i = 0; i < n; i++) { const k = (i + .5) / n; this.boards.push({ x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k - t / 2, z: z0 + (z1 - z0) * k, w: w + (rand() - .5) * .035, t, l: p - .006 - rand() * .005, yaw: yaw + (rand() - .5) * .03, tilt, across: 1 }); } for (const s of [-1, 1]) { const [ox, oz] = side(0, 0, yaw, s * w * .36); this.boards.push({ x: (x0 + x1) / 2 + ox, y: (y0 + y1) / 2 - t - .022, z: (z0 + z1) / 2 + oz, w: .038, t: .044, l, yaw, tilt }); } };
    const plank = (x, y, z, w, t, l, yaw, tilt = 0, o = {}) => { this.box(x, y, z, w, t, l, yaw, tilt, { kind: 3 }); this.boards.push({ x, y, z, w, t, l, yaw, tilt, ...o }); };
    return this.T = { H, clear, run, side, deck, plank };
  }
  timber() {
    const { H, clear, deck, plank } = this.tools();
    reseed(77);
    { // the bridge over the stream, with a ramp at each end
      const x = -2.2, a = -.66, b = .66, y = Math.max(H(x, a), H(x, b)) + .075; deck(x, y, a, x, y, b, .46, .022); for (const [z, s] of [[a, -1], [b, 1]]) { const e = z + s * .40; if (s < 0) deck(x, H(x, e) + .012, e, x, y, z, .62, .022); else deck(x, y, z, x, H(x, e) + .012, e, .62, .022); } for (const z of [a + .04, -.27, .27, b - .04]) for (const s of [-1, 1]) { const g = H(x + s * .19, z); this.boards.push({ x: x + s * .19, y: (g - .06 + y - .02) / 2, z, w: .05, t: y + .04 - g, l: .05, yaw: 0, tilt: 0, post: 1 }); } clear(x, 0, .6, 2.9, 0); clear(x, 1.72, 2.3, .75, 0); this.bridge = { x, a, b, y };
    }
    { // two planks, a wheel's width apart, over the soft hollow
      const z = -2.72, a = -1.42, b = -3.12, ya = H(a, z), yb = H(b, z), l = Math.hypot(a - b, ya - yb), t = .030; for (const s of [-1, 1]) plank((a + b) / 2, (ya + yb) / 2 + t * .5 + .004, z + s * .104, .105, t, l, -Math.PI / 2, Math.atan2(yb - ya, a - b)); clear((a + b) / 2, z, .4, l + .5, Math.PI / 2);
    }
    this.pallet(2.05, -1.28, .80); this.drain(-1.0, -1.80, 105 / 57.2958); clear(-1.9, -1.6, 1.1, 1.0, 0); clear(.2, -2.1, .8, .9, 0);
    this.start(); this.setCones([[.62, -3.18, .4], [-.62, -1.42, 1.1], [.70, -.10, 2.2], [-.50, 1.30, .3]]);
  }
  /** a plank bridge across a creek, with a flared ramp at each end */
  span(x, a, b) {
    const { H, clear, deck } = this.tools(), y = Math.max(H(x, a), H(x, b)) + .070; deck(x, y, a, x, y, b, .46, .022); for (const [z, s] of [[a, -1], [b, 1]]) { const e = z + s * .42; if (s < 0) deck(x, H(x, e) + .012, e, x, y, z, .62, .022); else deck(x, y, z, x, H(x, e) + .012, e, .62, .022); } for (const z of [a + .04, (a * 2 + b) / 3, (a + b * 2) / 3, b - .04]) for (const s of [-1, 1]) { const g = H(x + s * .19, z); this.boards.push({ x: x + s * .19, y: (g - .06 + y - .02) / 2, z, w: .05, t: y + .04 - g, l: .05, yaw: 0, tilt: 0, post: 1 }); } clear(x, 0, .6, 2.9, 0);
  }
  /** a pallet with planks up one side and down the other */
  pallet(cx, cz, yaw) {
    const { H, clear, run, side, deck, plank } = this.tools(); const y = Math.max(...[[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([p, q]) => { const [x, z] = run(...side(cx, cz, yaw, p * .3), yaw, q * .45); return H(x, z); })) + .080, L = .92, W = .62; const e0 = run(cx, cz, yaw, -L / 2), e1 = run(cx, cz, yaw, L / 2); deck(e0[0], y, e0[1], e1[0], y, e1[1], W, .022); const yy = y - .022; this.box(cx, yy - .040, cz, W - .03, .08, L - .03, yaw, 0, { kind: 3, hide: 1 }); for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) { const [x, z] = run(...side(cx, cz, yaw, p * (W / 2 - .06)), yaw, q * (L / 2 - .07)); this.boards.push({ x, y: yy - .030, z, w: .09, t: .06, l: .10, yaw, tilt: 0 }); } for (const p of [-1, 0, 1]) { const [x, z] = side(cx, cz, yaw, p * (W / 2 - .06)); this.boards.push({ x, y: yy - .068, z, w: .09, t: .02, l: L, yaw, tilt: 0 }); } for (const u of [-1, 1]) { const f = run(cx, cz, yaw, u * (L / 2 + .50)), e = u < 0 ? e0 : e1; for (const s of [-1, 1]) { const o = side(0, 0, yaw, s * .104), h = H(f[0] + o[0], f[1] + o[1]); plank((f[0] + e[0]) / 2 + o[0], (h + y) / 2 - .008, (f[1] + e[1]) / 2 + o[1], .11, .024, Math.hypot(.52, y - h), yaw, -u * Math.atan2(y - h, .50)); } } clear(cx, cz, .85, 2.5, yaw);
    }
  /** a length of drain to drive through */
  drain(x, z, yaw) {
    const { H, clear, run } = this.tools(), g = (H(...run(x, z, yaw, -.4)) + H(...run(x, z, yaw, .4))) / 2; this.pipe = { x, y: g + .125, z, r: .238, o: .262, l: .98, yaw, ys: Math.sin(yaw), yc: Math.cos(yaw), kind: 6, tube: 1, a: .55, c: .55 }; this.solids.push({ ...this.pipe, r2: .238, r: .62 }); clear(x, z, .5, 1.9, yaw);
  }
  /** the start: a low deck and a timber arch, in the same spot on every map */
  start() {
    const { H, clear, deck, plank } = this.tools(); const z0 = -4.12, z1 = -3.30, y = Math.max(H(0, z0), H(0, z1), H(.2, -3.7), H(-.2, -3.7)) + .022; deck(0, y, z0, 0, y, z1, .56, .024); const z = -3.02; this.arch = { x: 0, z, w: .66, h: .46 }; for (const s of [-1, 1]) { const x = s * .33, g = H(x, z); plank(x, g + .22, z, .042, .50, .042, 0, 0, { post: 1, arch: 1 }); plank(x, g + .028, z, .05, .035, .22, 0, 0, { arch: 1 }); } this.arch.y = H(0, z) + .455; clear(0, z, .9, .5, 0); clear(0, -3.7, .7, 1.1, 0);
    }
  setCones(L) {
    const { H, clear } = this.tools(); this.cones = L.map(([x, z, yaw]) => { const c = { x, z, y: H(x, z), yaw, h: .42, r: .2 }; clear(x, z, .3, .3, 0); return c; });
  }
  /** o = [depth, nx, ny, nz, grip, kind, drag, moving thing] at the deepest surface */
  query(x, y, z, o) { o[0] = -1; o[6] = 0; o[7] = null; this.floor(x, y, z, o); this.fixed(x, y, z, o); }
  /** wet stones and boards are slippery, but only where there is water to wet them */
  damp(x, y, z) { return y < this.water + .03 && (!this.pond || this.pond(x, z) > -90); }
  /** the ground itself */
  floor(x, y, z, o) {
    const u = (x + SX) / CELL, v = (z + SZ) / CELL; let g, gx, gz;
    if (u >= 0 && v >= 0 && u < NX - 1 && v < NZ - 1) { const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i, H = this.H, p = H[k], q = H[k + 1], r = H[k + NX], s = H[k + NX + 1]; g = (p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + s * a) * b; if (y < g) { gx = ((q - p) * (1 - b) + (s - r) * b) / CELL; gz = ((r - p) * (1 - a) + (s - q) * a) / CELL; } } else { const land = this.land; g = land(x, z); if (y < g) { gx = (land(x + .02, z) - g) / .02; gz = (land(x, z + .02) - g) / .02; } }
    if (y < g) { const n = 1 / Math.sqrt(1 + gx * gx + gz * gz); o[0] = (g - y) * n; o[1] = -gx * n; o[2] = n; o[3] = -gz * n; if (this.K) { const q = u >= 0 && v >= 0 && u < NX && v < NZ ? this.K[(v | 0) * NX + (u | 0)] : this.map.far; o[4] = GRIP[q]; o[5] = q; o[6] = SOFT[q] || 0; } else { const wet = g < WATER + .012 && Math.abs(z - streamZ(x)) < 1.7; o[4] = wet ? .74 : .80; o[5] = wet ? 5 : 1; } }
  }
  /** boards, stones and everything else that stays put */
  fixed(x, y, z, o) {
    const key = Math.floor(x * 2) * 1000 + Math.floor(z * 2), sl = this.sgrid.get(key);
    if (sl) for (let c = 0; c < sl.length; c++) {
      const s = sl[c], px = x - s.x, py = y - s.y, pz = z - s.z;
      if (s.ring) { const q = Math.hypot(px, pz); if (py <= 0 || py >= s.h || q >= s.ro || q <= s.ri) continue; const R = .040, m = (s.ro + Math.max(0, s.ri)) / 2, out = q > m || s.ri < 0, side = out ? s.ro - q : q - s.ri, top = s.h - py, g = out ? 1 : -1; let d, nr, ny; if (side < R && top < R) { const a = R - side, b = R - top, l = Math.hypot(a, b); d = R - l; if (d <= 0) continue; nr = a / l * g; ny = b / l; } else if (top <= side) { d = top; nr = 0; ny = 1; } else { d = side; nr = g; ny = 0; } if (d <= o[0]) continue; o[0] = d; o[1] = nr * px / (q || 1); o[2] = ny; o[3] = nr * pz / (q || 1); o[4] = s.grip || 1; o[5] = 6; o[6] = 0; continue; }
      if (s.tube) { const al = px * s.ys + pz * s.yc, m = s.l / 2 - Math.abs(al); if (m <= 0) continue; const la = px * s.yc - pz * s.ys, q = Math.hypot(py, la); if (q <= s.r2 || q >= s.r2 + .034) continue; const inside = q < s.r2 + .022, d = Math.min(m, inside ? q - s.r2 : s.r2 + .034 - q); if (d <= o[0]) continue; const e = d === m; o[0] = d; const g = inside ? -1 / q : 1 / q; const sa = Math.sign(al); o[1] = e ? sa * s.ys : la * g * s.yc; o[2] = e ? 0 : py * g; o[3] = e ? sa * s.yc : -la * g * s.ys; o[4] = .72; o[5] = 6; o[6] = 0; continue; }
      if (s.cone) { const q = Math.hypot(px, pz); if (py > s.h || py < -.05 || q > .16) continue; const w = .030 + .085 * (1 - py / s.h), d = (py < .025 && Math.max(Math.abs(px), Math.abs(pz)) < .14) ? Math.max(.025 - py, w - q) : w - q; if (d <= 0 || d <= o[0]) continue; const flat = d !== w - q; o[0] = d; o[1] = flat ? 0 : px / (q || 1); o[2] = flat ? 1 : .18; o[3] = flat ? 0 : pz / (q || 1); o[4] = .8; o[5] = 6; o[6] = 0; continue; }
      const R = s.R, lx = R[0] * px + R[3] * py + R[6] * pz, dx = s.a - Math.abs(lx); if (dx <= 0) continue; const ly = R[1] * px + R[4] * py + R[7] * pz, dy = s.b - ly; if (dy <= 0) continue; const lz = R[2] * px + R[5] * py + R[8] * pz, dz = s.c - Math.abs(lz); if (dz <= 0) continue; const db = ly + s.b; if (db <= 0) continue;
      // a thin board pushes up unless the point is clearly at its edge
      let d = dy, i = 1, g = 1; if (dx < d) { d = dx; i = 0; g = Math.sign(lx); } if (dz < d) { d = dz; i = 2; g = Math.sign(lz); } if (db < d && db < s.b * .5) { d = db; i = 1; g = -1; } if (d <= o[0]) continue; o[0] = d; o[1] = R[i] * g; o[2] = R[3 + i] * g; o[3] = R[6 + i] * g; o[4] = (s.grip || .92) * (this.damp(x, y, z) ? .8 : 1); o[5] = s.kind; o[6] = 0;
    }
    const l = this.grid.get(key); if (!l) return;
    for (let c = 0; c < l.length; c++) {
      const it = this.items[l[c]], S = this.SH[it.t], R = it.R, px = x - it.x, py = y - it.y, pz = z - it.z, is = 1 / it.s, h = S.h, D = S.d; const fx = ((R[0] * px + R[3] * py + R[6] * pz) * is - S.o[0]) / h, fy = ((R[1] * px + R[4] * py + R[7] * pz) * is - S.o[1]) / h, fz = ((R[2] * px + R[5] * py + R[8] * pz) * is - S.o[2]) / h;
      if (fx < 0 || fy < 0 || fz < 0 || fx >= D[0] - 1 || fy >= D[1] - 1 || fz >= D[2] - 1) continue; const i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, e = fz - k, nx = D[0], ny = D[1] * nx, q = S.at + (k * D[1] + j) * nx + i, B = this.bin;
      const c0 = B[q], c1 = B[q + 1], c2 = B[q + nx], c3 = B[q + nx + 1], c4 = B[q + ny], c5 = B[q + ny + 1], c6 = B[q + ny + nx], c7 = B[q + ny + nx + 1], x0 = c0 + (c1 - c0) * a, x1 = c2 + (c3 - c2) * a, x2 = c4 + (c5 - c4) * a, x3 = c6 + (c7 - c6) * a, y0 = x0 + (x1 - x0) * b, y1 = x2 + (x3 - x2) * b, d = (y0 + (y1 - y0) * e) * 8 / 127 * h * it.s;
      if (-d <= o[0] || d >= 0) continue; const dx = ((c1 - c0) * (1 - b) + (c3 - c2) * b) * (1 - e) + ((c5 - c4) * (1 - b) + (c7 - c6) * b) * e, dy = (x1 - x0) * (1 - e) + (x3 - x2) * e, dz = y1 - y0, n = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
      o[0] = -d; o[1] = (R[0] * dx + R[1] * dy + R[2] * dz) * n; o[2] = (R[3] * dx + R[4] * dy + R[5] * dz) * n; o[3] = (R[6] * dx + R[7] * dy + R[8] * dz) * n; o[4] = (it.kind === 3 ? .86 : it.g || this.map.rock || 1) * (this.damp(x, y, z) ? .86 : 1); o[5] = it.kind; o[6] = 0;
    }
  }
}
