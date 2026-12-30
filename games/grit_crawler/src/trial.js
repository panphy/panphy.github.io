// One run against the clock: gates in order, seconds added for every flag touched, and a recording for the ghost truck.
export const TOUCH = 2, RATE = 10, REC = 21; // 21 numbers a frame: where the body and both axles are, and how they are turned
const RAD = Math.PI / 180;
/** Where the two flags of every gate stand. The first and last gates are the arch, which has none. */
export const posts = c => c.gates.flatMap(([x, z, h, w], i) => i && i < c.gates.length - 1 ? [-1, 1].map(s => ({ i, side: s, h: h * RAD, x: x + Math.cos(h * RAD) * s * w / 2, z: z - Math.sin(h * RAD) * s * w / 2 })) : []);
export class Trial {
  constructor(course) { this.c = course; this.flags = posts(course); this.next = 0; this.state = 'ready'; this.t = 0; this.hit = new Set(); this.was = null; this.rec = []; this.splits = []; this.ev = []; }
  get pen() { return this.hit.size * TOUCH; }
  get total() { return this.t + this.pen; }
  /** Only the gate just passed and the next three are standing, so a course that crosses itself stays readable. */
  out(i) { return i >= this.next - 1 && i < this.next + 3; }
  /** how far past the gate, and how far to its side */
  local(i, p) { const [x, z, h] = this.c.gates[i], s = Math.sin(h * RAD), k = Math.cos(h * RAD), a = p[0] - x, b = p[2] - z; return [a * s + b * k, a * k - b * s]; }
  step(truck, dt) {
    if (this.state === 'done') return; const b = truck.ch, p = b.p, R = b.R; if (this.state === 'ready') { if (Math.abs(truck.in.throttle) > .02) this.state = 'run'; else return; } this.t += dt;
    if (this.rec.length / REC < this.t * RATE && this.rec.length < REC * RATE * 600) for (const o of [b, ...truck.ax]) this.rec.push(...o.p, ...o.q);
    for (const f of this.flags) if (this.out(f.i) && !this.hit.has(f)) { // is the cane inside the truck?
      const dx = f.x - p[0], dy = (f.y ?? p[1] - .1) + .09 - p[1], dz = f.z - p[2], x = R[0] * dx + R[3] * dy + R[6] * dz, y = R[1] * dx + R[4] * dy + R[7] * dz, z = R[2] * dx + R[5] * dy + R[8] * dz;
      if (Math.abs(x) < .129 && Math.abs(z) < .226 && Math.abs(y) < .17) { this.hit.add(f); const v = b.v, l = Math.hypot(v[0], v[2]); f.dir = l > .05 ? [v[0] / l, v[2] / l] : [dx, dz]; this.ev.push(['touch', f]); }
    }
    const g = this.local(this.next, p), w = this.c.gates[this.next][3] / 2; if (this.was && this.was[0] < 0 && g[0] >= 0 && Math.abs(g[1]) < w) { this.splits.push(this.total); this.ev.push(['gate', this.next]); this.next++; this.was = null; if (this.next >= this.c.gates.length) { this.state = 'done'; this.ev.push(['done']); } } else this.was = g;
  }
}
// Ghosts are kept small: places to a quarter of a millimeter, turns to a few thousandths of a degree.
const fine = i => i % 7 < 3 ? 3500 : 32000;
export const pack = a => { const b = Int16Array.from(a, (v, i) => Math.round(v * fine(i))), u = new Uint8Array(b.buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const unpack = s => { const u = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return Float32Array.from(new Int16Array(u.buffer), (v, i) => v / fine(i)); };
/** where the ghost was at a time, between two recorded frames */
export const poseAt = (r, t) => { const n = r.length / REC, k = Math.min(n - 1.001, Math.max(0, t * RATE)), i = k | 0, f = k - i, o = new Array(REC); for (let j = 0; j < REC; j += 7) { let d = 0; for (let q = 3; q < 7; q++) d += r[i * REC + j + q] * r[(i + 1) * REC + j + q]; for (let q = 0; q < 7; q++) { const a = r[i * REC + j + q], b = r[(i + 1) * REC + j + q] * (q > 2 && d < 0 ? -1 : 1); o[j + q] = a + (b - a) * f; } } return o; };
