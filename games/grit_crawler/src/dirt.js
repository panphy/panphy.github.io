// What the truck's body picks up on the way: dust all over, splashes behind the wheels, snow on top. It is only for looks.
import { Color } from 'three/webgpu';
import { vec2, vec3, float, mix, smoothstep, positionGeometry, normalGeometry, uniform, clamp, max, abs, length, exp, mx_fractal_noise_float, mx_noise_float } from 'three/tsl';
const { min, hypot } = Math, hold = (v, a = 0, b = 1) => min(b, Math.max(a, v)), KEYS = ['dust', 'splat', 'rinse', 'tide', 'washed', 'snow', 'pack'];
/** The amounts all run from 0 to 1, but for tide: how high up the body the water last stood, in meters. */
export class Dirt {
  constructor() { for (const k of KEYS) this[k] = uniform(0); this.dustC = uniform(new Color(.3, .26, .2)); this.splatC = uniform(new Color(.085, .055, .032)); this.c = new Color(); this.was = null; }
  save() { return [...KEYS.map(k => this[k].value), ...this.dustC.value.toArray(), ...this.splatC.value.toArray()].map(v => +v.toFixed(3)); }
  load(a) { if (a?.length !== KEYS.length + 6 || !a.every(Number.isFinite)) return; KEYS.forEach((k, i) => { this[k].value = a[i]; }); this.dustC.value.fromArray(a, KEYS.length); this.splatC.value.fromArray(a, KEYS.length + 3); }
  /**
   * wet: how high the water stands on the body, or a low number. mud: the color of the ground. snowy: 0 to 1, whether this is the land of snow. fall: how hard it rains or snows.
   * Gives back how much snow a knock has just shaken off.
   */
  step(dt, truck, { water, mud, snowy, fall, wetGround, slow }) {
    const c = truck.ch, R = .0595, speed = hypot(...c.v), D = this.dust, S = this.splat, turn = min(1.5, Math.abs(truck.spin) / 6); let slip = 0; for (const w of truck.wheels) if (w.load > .3) slip += min(1.2, Math.max(0, Math.abs(w.w) * R - speed - .05)) / 4;
    if (snowy < .5) { // dust settles while it drives; spinning wheels throw mud, more so on wet ground
      const d = (1 - D.value) * dt * .0062 * turn * slow * (1 - .7 * wetGround), s = (1 - S.value) * dt * (.0030 * turn + .035 * slip) * slow * (1 + wetGround); D.value += d; S.value += s; const l = .3 * mud[0] + .59 * mud[1] + .11 * mud[2], k = (.24 / Math.max(.02, l)) ** .62;
      this.dustC.value.lerp(this.c.setRGB(...mud.map(v => min(.7, v * k))), min(1, d * 1.6 / Math.max(.02, D.value))); this.splatC.value.lerp(this.c.setRGB(...mud.map(v => v * .9)), min(1, s * 1.6 / Math.max(.02, S.value))); this.washed.value = hold(this.washed.value - (d + s) * 1.1); this.rinse.value = hold(this.rinse.value - d * .9);
      if (fall > .02) { this.rinse.value = hold(this.rinse.value + dt * fall / 75); D.value *= 1 - dt * fall / 260; }
    } else this.pack.value += (1 - this.pack.value) * dt * (.009 * turn + .06 * slip);
    if (water > -.02 && c.R[4] > .4) { if (this.washed.value < .15 || water > this.tide.value) this.tide.value = this.washed.value < .15 ? water : min(water, this.tide.value + dt * .1); this.washed.value = hold(this.washed.value + dt * .4); this.pack.value *= 1 - min(1, dt * .8); }
    const most = snowy * (.40 + .42 * fall), s = this.snow; if (snowy > .5) { if (s.value < most) s.value += (most - s.value) * (1 - Math.exp(-dt * (.03 + .03 * fall))); } else { const m = dt / 30 * (1 - snowy); s.value = hold(s.value - m); this.pack.value = hold(this.pack.value - m); if (s.value > 0) this.rinse.value = hold(this.rinse.value + m * .25); }
    let off = 0; const was = this.was; this.was = [...c.v, ...c.p]; if (was && hypot(c.p[0] - was[3], c.p[1] - was[4], c.p[2] - was[5]) < .2) { const g = hypot(c.v[0] - was[0], c.v[1] - was[1], c.v[2] - was[2]) / Math.max(dt, .004) / 9.8; off = s.value * min(.8, c.R[4] < .1 ? 1 : 1 - Math.exp(-Math.max(0, g - 1.5) * dt * 15)); s.value -= off; } return off;
  }
  /** covers a material of the body. o.spare: this is the spare tire, which has its own middle. o.glass: less of everything. */
  cover(k, o) {
    const L = positionGeometry, M = normalGeometry, B = o.spare ? vec3(L.z.add(.012), L.y.add(.066), L.x.negate().sub(.232)) : L, N = o.spare ? vec3(M.z, M.y, M.x.negate()) : M, cloud = mx_fractal_noise_float(B.mul(vec3(15, 19, 13)), 3).mul(.5).add(.5), grain = mx_noise_float(B.mul(vec3(210, 210, 150))).mul(.5).add(.5), blob = mx_noise_float(B.mul(vec3(74, 82, 62)).add(5)).mul(.5).add(.5), up = smoothstep(.45, .85, N.y);
    // where the wheels throw things: behind each arch, along the sills and up the back
    const at = (z, y, a, b) => exp(length(vec2(B.z.sub(z).div(a), B.y.sub(y).div(b))).pow(2).negate()), side = smoothstep(.035, .075, abs(B.x)), thrown = clamp(max(max(at(.075, .012, .060, .046).mul(side), at(-.232, .055, .034, .060)), max(at(-.075, .0, .13, .024).mul(.75), at(.225, .012, .03, .03).mul(.55))), 0, 1);
    const clean = float(1).sub(smoothstep(this.tide.add(.010), this.tide.sub(.010), B.y.add(cloud.sub(.5).mul(.03))).mul(this.washed).mul(.92)), rain = float(1).sub(this.rinse.mul(max(up, .35)).mul(.9)), some = o.glass ? smoothstep(.55, .2, N.z).mul(.55).add(.06) : float(1);
    const film = clamp(this.dust.mul(max(smoothstep(.115, .0, B.y).mul(.85), smoothstep(-.10, -.235, B.z).mul(.80)).add(up.mul(.34)).add(.12)).mul(smoothstep(.22, .74, cloud).mul(1.15).add(.35)).mul(grain.mul(.3).add(.85)), 0, .66).mul(clean).mul(rain).mul(some);
    const m = this.splat.mul(thrown.pow(.7)), T = mix(float(.80), float(.36), m), spots = max(smoothstep(T, T.add(.07), blob.mul(.62).add(grain.mul(.38))), smoothstep(T.add(.06), T.add(.11), grain)).mul(smoothstep(.02, .12, m)).mul(.88).mul(clean).mul(rain).mul(some);
    const w = float(1).sub(this.snow.mul(1.12)), lying = smoothstep(w, w.add(.26), cloud.sub(.25).mul(1.7).add(grain.sub(.5).mul(.55)).add(blob.sub(.5).mul(.35))).mul(up).mul(smoothstep(0, .05, this.snow)), p = this.pack.mul(thrown.pow(.6)), U = mix(float(.82), float(.38), p), clump = smoothstep(U, U.add(.13), blob.mul(.48).add(cloud.mul(.24)).add(grain.mul(.28))).mul(smoothstep(.02, .12, p)), white = max(lying, clump).mul(o.glass ? smoothstep(.45, .1, N.z).mul(.8) : float(1)).mul(.94);
    const all = max(max(film, spots), white), bare = float(1).sub(all); k.colorNode = mix(mix(mix(k.colorNode, this.dustC.mul(cloud.mul(.3).add(.85)), film), this.splatC.mul(grain.mul(.5).add(.75)), spots), vec3(.74, .80, .88).mul(blob.mul(.30).add(grain.mul(.18)).add(.74)), white);
    k.roughnessNode = mix(k.roughnessNode, float(.95), clamp(all.mul(1.4), 0, 1)); k.metalnessNode = k.metalnessNode.mul(bare); if (k.clearcoatNode) k.clearcoatNode = k.clearcoatNode.mul(clamp(float(1).sub(all.mul(1.5)), 0, 1)); if (k.emissiveNode) k.emissiveNode = k.emissiveNode.mul(bare); return k;
  }
}
