// Passing showers for the Trophy Hunt. They come and go by the clock, not by where the truck is.
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, to = (v, d) => Math.min(1, Math.max(0, v + d));
/**
 * gloom: how gray the sky is. fall: how hard it rains. wet: how wet the ground is. pool: how far the puddles have filled. All from 0 to 1.
 * Clouds gather for 20 seconds before the first drops, and the ground is still shining when the sun comes back.
 */
export class Weather {
  constructor(soon) { this.soon = soon; this.deal(); }
  /** a new run: when it rains, and for how long */
  deal() {
    const r = Math.random; this.t = 0; this.fall = this.gloom = this.wet = this.pool = 0; const first = this.soon ? { at: 14, len: 70 } : r() < .25 ? { at: -70, len: 150 + r() * 70 } : { at: 35 + r() * 150, len: 110 + r() * 70 }; this.plan = [first]; if (!this.soon && r() < .35) this.plan.push({ at: first.at + first.len + 150 + r() * 120, len: 90 + r() * 60 });
    if (first.at < 0) { this.t = first.at - 25; while (this.t < 0) this.step(.5); }
  }
  step(dt) {
    this.t += dt; let g = 0, f = 0; for (const { at, len } of this.plan) { const t = this.t - at; g = Math.max(g, Math.min(sm(-20, 3, t), 1 - sm(len - 6, len + 28, t))); f = Math.max(f, Math.min(sm(0, 22, t), 1 - sm(len - 14, len + 14, t))); }
    this.gloom = g; this.fall = f; this.wet = to(this.wet, f > .02 ? f * dt / 20 : -dt / 75 * (1 - g * .7)); this.pool = to(this.pool, f > .02 ? f * dt / 50 : -dt / 120);
  }
}
