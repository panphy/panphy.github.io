// Draws the loose things of a Time Trials map wherever loose.js has them, and says when something is knocked.
import * as THREE from 'three/webgpu';
import { texture, uv, vec2, vec3, float, mix, smoothstep, step, sin, abs, length, positionGeometry, mx_noise_float, normalGeometry } from 'three/tsl';
import { bake, nrm } from './scene.js?v=20261231n';
import { plain } from './scene2.js?v=20261231n'; import { surfboard } from './scene4.js?v=20261231n';

const lathe = (L, n = 40) => new THREE.LatheGeometry(L.map(q => new THREE.Vector2(...q)), n), paint = (c, r, two) => { const m = new THREE.MeshStandardNodeMaterial({ side: two ? THREE.DoubleSide : THREE.FrontSide }); m.colorNode = c; m.roughnessNode = float(r); return m; };
/** what each kind looks like: [shape, material], its foot at 0 */
const LOOK = {
  carton: T => shop(T, 'carton'), can: T => shop(T, 'can', .2), toolbox: T => shop(T, 'toolbox', .3), stool: T => shop(T, 'stool', .5), tyre: T => shop(T, 'tyre'), spray: T => { const [g, m] = shop(T, 'spray', .3)[0]; g.computeBoundingBox(); g.translate(-(g.boundingBox.min.x + g.boundingBox.max.x) / 2, 0, 0); return [[g, m]]; }, // the scan is a pair, one is enough
 
  pot: T => T.gardenG.cpot.map(q => [bake(q).scale(.92, .92, .92), plain(T, 'cpot', { side: THREE.DoubleSide, tint: vec3(1.2, 1.1, 1.05) })]),
  wcan: T => T.gardenG.wcan.map(q => [bake(q), plain(T, 'wcan', { metal: .75, side: THREE.DoubleSide, tint: vec3(1.4) })]),
  board: () => { const o = surfboard(); return [[o.geometry, o.material]]; },
  pail: () => { const c = vec3(.78, .105, .055), s = vec3(.86, .50, .045), h = new THREE.TorusGeometry(.112, .005, 8, 40, Math.PI); h.rotateX(-1.25); h.translate(0, .188, 0); return [[lathe([[0, .004], [.078, .004], [.083, .02], [.108, .185], [.119, .188], [.119, .200], [.106, .200], [.080, .02], [0, .014]], 48), paint(c, .36, 1)], [h, paint(s, .4)]]; },
  pin: () => { const y = positionGeometry.y, w = vec3(.80, .77, .70), r = vec3(.72, .075, .045), b = smoothstep(.0008, -.0008, abs(y.sub(.205)).sub(.007)).add(smoothstep(.0008, -.0008, abs(y.sub(.184)).sub(.004))); return [[lathe([[0, 0], [.026, 0], [.029, .006], [.040, .060], [.043, .088], [.038, .130], [.022, .180], [.0175, .205], [.020, .228], [.0265, .255], [.0255, .275], [.016, .290], [0, .294]]), paint(mix(w, r, b.clamp(0, 1)), .28)]]; },
  billet: T => { // sawn firewood: bark round it, rings on its ends
    const m = new THREE.MeshStandardNodeMaterial(), P = positionGeometry, end = smoothstep(.7, .8, abs(normalGeometry.y)), q = length(P.xz), t = T.bark || T.wood, tn = T.bark_n || T.wood_n, u = uv().mul(T.bark ? vec2(2, .8) : vec2(1.4, .25)), ring = sin(q.add(mx_noise_float(P.mul(18)).mul(.006)).mul(820)).mul(.10).add(.92), cut = mix(vec3(.62, .42, .22), vec3(.42, .25, .12), smoothstep(.0, .05, q).oneMinus().mul(.5)).mul(ring); m.colorNode = mix(texture(t, u).rgb.mul(T.bark ? vec3(1.2, 1.05, .9) : vec3(.42, .33, .25)), mix(cut, vec3(.12, .075, .04), smoothstep(.0715, .0745, q)), end); m.roughnessNode = float(.85); m.normalNode = nrm(tn, u, end.oneMinus().mul(1.1)); return [[new THREE.CylinderGeometry(.078, .078, .21, 28, 1).translate(0, .105, 0), m]]; },
};
const shop = (T, n, metal) => T.shopG[n].map(q => [bake(q), plain(T, n, { metal, side: THREE.DoubleSide })]);

export function things(world, kit, T, scene, props) {
  const by = new Map(), M = new THREE.Matrix4(), Z = new THREE.Matrix4(); for (const q of world.mov) { const k = q.k === 'rock' || q.k === 'log' ? q.it.n : q.k; if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
  const sets = []; for (const [k, L] of by) {
    let parts; if (k === 'cone') parts = [props.cones]; else { const look = LOOK[k] ? LOOK[k](T) : [kit.rock(k)]; parts = look.map(([g, m]) => { m.shadowSide = THREE.FrontSide; /* so the shadow starts right at its foot */ const o = new THREE.InstancedMesh(g, m, L.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (!LOOK[k]) o.name = 'rock'; scene.add(o); return o; }); }
    sets.push({ L, parts, was: L.map(() => 0), done: L.map(() => false) });
  }
  const tick = () => {
    let loud = 0, say = null; for (const s of sets) { let moved = false; s.L.forEach((q, i) => {
      const v = Math.hypot(...q.v), hit = Math.abs(v - s.was[i]); s.was[i] = v; if (!q.asleep && hit > .16) { const g = Math.min(1, hit * .5) * Math.min(1, .45 + q.m * .4); if (g > loud) { loud = g; say = q.say; } } if (q.asleep && s.done[i]) return; s.done[i] = q.asleep; moved = true;
      const R = q.R, p = q.p, it = q.it; if (q.sync && it.R === R) { const c = it.s; M.set(R[0] * c, R[1] * c, R[2] * c, it.x, R[3] * c, R[4] * c, R[5] * c, it.y, R[6] * c, R[7] * c, R[8] * c, it.z, 0, 0, 0, 1); } else M.set(R[0], R[1], R[2], p[0], R[3], R[4], R[5], p[1], R[6], R[7], R[8], p[2], 0, 0, 0, 1).multiply(Z.makeTranslation(0, q.lo, 0)); for (const o of s.parts) o.setMatrixAt(i, M);
    }); if (moved) for (const o of s.parts) o.instanceMatrix.needsUpdate = true; } return { loud, say };
  }; tick();
  return { tick, reset: () => { world.tidy(); for (const s of sets) { s.done.fill(false); s.was.fill(0); } tick(); } };
}
