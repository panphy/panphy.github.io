// Draws the loose things of a Time Trials map wherever loose.js has them, and says when something is knocked.
import * as THREE from 'three/webgpu';
import { texture, uv, vec2, vec3, float, mix, smoothstep, sin, abs, length, positionGeometry, mx_noise_float, normalGeometry } from 'three/tsl';
import { bake, nrm } from './scene.js?v=20270101d';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plain } from './scene2.js?v=20270101d'; import { surfboard } from './scene4.js?v=20270101d';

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
  // a plate of sandstone, split from its bed: its edges are broken and its layers show along them
  slab: (T, { a, b, c }) => {
    const n = 128, N = 14, v = [], ix = [], nz = (x, k) => Math.sin(x * 3 + k) * .5 + Math.sin(x * 7 + k * 2.3) * .3 + Math.sin(x * 17 + k * 5) * .2, rim = (t, y) => { const C = Math.cos(t), S = Math.sin(t), e = (Math.abs(C) ** 6 + Math.abs(S) ** 6) ** (-1 / 6), k = 1 + .022 * nz(t, 1) + .010 * nz(t * 2, y * 260); return [C * e * a * k, S * e * c * k]; };
    const ring = (q, y, h) => { for (let i = 0; i < n; i++) { const [x, z] = rim(i / n * 6.28319, h); v.push(x * q, y + (q < .97 ? .0016 * nz(x * q * 9 + z * q * 7, 3) : 0), z * q); } }, Y = [[.0, b], [.25, b], [.5, b], [.75, b], [.93, b], [.985, b - .002], [1, b - .008], [.992, b * .35], [1.004, b * .2], [.990, -b * .45], [1, -b * .6], [.97, -b + .004], [.9, -b], [0, -b]]; for (const [q, y] of Y) ring(q, y, y);
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, p = j * n; ix.push(p + i, p + k, p + n + i, p + k, p + n + k, p + n + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap((q, i) => i % 3 === 1 ? [] : [q * .9]), 2)); g.setIndex(ix.reverse()); g.computeVertexNormals();
    const P = positionGeometry, E = normalGeometry, top = smoothstep(.5, .8, abs(E.y)), l = mix(texture(T.ss, vec2(P.x.add(P.z), P.y.mul(1.4))).g, texture(T.ss, P.xz.mul(.9)).g, top), bed = mx_noise_float(vec3(P.y.mul(95), P.x.mul(.7), 4)).mul(.5).add(.5), big = mx_noise_float(P.mul(vec3(4.5, 1, 4.5))).mul(.5).add(.5), sand = smoothstep(.50, .78, big.add(l.mul(.25))).mul(smoothstep(.85, .98, E.y)).mul(.7);
    const m = new THREE.MeshStandardNodeMaterial(); m.colorNode = mix(mix(mix(vec3(.34, .105, .045), vec3(.58, .235, .10), smoothstep(.25, .75, big)), mix(vec3(.34, .11, .05), vec3(.84, .54, .32), bed), top.oneMinus().mul(.8)).mul(l.mul(1.5).add(.42)), vec3(.50, .25, .13), sand.mul(.75)).mul(smoothstep(.0, .05, abs(mx_noise_float(P.mul(vec3(2.1, 1, 3.3)).add(7)))).mul(.22).add(.78)); m.roughnessNode = float(.9); m.normalNode = nrm(T.ss_n, P.xz.mul(.9), top.mul(1.2)); return [[g, m]];
  },
  // a fallen trunk in the water: bark with moss on one side, and the stubs of its branches
  trunk: (T, { a, b: r }) => {
    const g = new THREE.CylinderGeometry(r * .97, r, a * 2, 44, 24), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = Math.atan2(q.getZ(i), q.getX(i)), y = q.getY(i), k = Math.hypot(q.getX(i), q.getZ(i)) > r * .5 ? 1 + .020 * Math.sin(t * 3 + y * 2.1) + .014 * Math.sin(t * 7 + y * 5) + .010 * Math.sin(y * 11 + t) : 1; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g.computeVertexNormals(); const L = [g]; for (const [y, t, s] of [[-.50, .6, .020], [.46, 2.9, .024], [.56, 4.6, .016], [-.40, 4.0, .015]]) { const o = new THREE.CylinderGeometry(s * .8, s * 1.15, .07, 12, 1); o.rotateZ(-Math.PI / 2); o.translate(r + .018, 0, 0); o.rotateY(t); o.translate(0, y, 0); L.push(o); }
    const G = mergeGeometries(L); G.rotateZ(-Math.PI / 2); const P = positionGeometry, E = normalGeometry, end = smoothstep(.75, .9, abs(E.x)), u = uv().mul(vec2(2, 2.6)), d = length(P.yz), ring = sin(d.add(mx_noise_float(P.mul(14)).mul(.006)).mul(620)).mul(.12).add(.9), moss = smoothstep(.35, .8, E.y.mul(.6).add(mx_noise_float(P.mul(vec3(7, 9, 9)))).add(.15)).mul(end.oneMinus());
    const m = new THREE.MeshStandardNodeMaterial(); m.colorNode = mix(mix(texture(T.bark, u).rgb.mul(vec3(.82, .72, .62)), vec3(.34, .22, .12).mul(ring), end), vec3(.085, .125, .025).mul(mx_noise_float(P.mul(160)).mul(.5).add(1)), moss.mul(.8)); m.roughnessNode = float(.62).add(moss.mul(.3)); m.normalNode = nrm(T.bark_n, u, end.oneMinus().mul(1.2)); return [[G, m]];
  },
  // three boards on two battens
  plank: (T, { a, b, c }) => { const L = [], w = a * 2 / 3, box = (x, y, z, X, Y, Z) => { const g = new THREE.BoxGeometry(x, y, z), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv; g.translate(X, Y, Z); for (let i = 0; i < p.count; i++) Math.abs(n.getY(i)) > .5 ? t.setXY(i, p.getX(i) * 1.5 + Z, p.getZ(i) * 1.5) : Math.abs(n.getX(i)) > .5 ? t.setXY(i, p.getY(i) * 1.5, p.getZ(i) * 1.5) : t.setXY(i, p.getX(i) * 1.5, p.getY(i) * 1.5); L.push(g); }; for (const i of [-1, 0, 1]) box(w - .006, b * 2, c * 2 - [.012, 0, .02][i + 1], i * w, 0, 0); for (const z of [-.72, .72]) box(a * 2 - .03, .016, .05, 0, -b - .008, z * c); const m = new THREE.MeshStandardNodeMaterial(); m.colorNode = texture(T.wood, uv()).rgb.mul(vec3(1.08, .96, .80)); m.roughnessNode = float(.8); m.normalNode = nrm(T.wood_n, uv(), 1.3); return [[mergeGeometries(L), m]]; },
  // a length of steel pipe
  pipe: (T, { a, b }) => { const g = new THREE.LatheGeometry([[b - .007, -a], [b - .001, -a], [b, -a + .002], [b, a - .002], [b - .001, a], [b - .007, a], [b - .007, -a]].map(q => new THREE.Vector2(...q)), 56); g.rotateZ(Math.PI / 2); const P = positionGeometry, rust = smoothstep(.50, .72, mx_noise_float(P.mul(vec3(6, 15, 15))).mul(.5).add(.5).add(mx_noise_float(P.mul(70)).mul(.12))), m = new THREE.MeshStandardNodeMaterial(); m.colorNode = mix(vec3(.34, .35, .36), vec3(.20, .075, .028), rust); m.roughnessNode = mix(float(.34), float(.9), rust); m.metalnessNode = rust.oneMinus().mul(.9); return [[g, m]]; },
  // a platform trolley: a ribbed rubber mat on a red frame, with four casters
  cart9: (T, { a, b, c, y }) => {
    const frame = [], dark = [], put = (L, g, X, Y, Z) => L.push(g.translate(X, Y, Z)), B = (x, y, z) => new THREE.BoxGeometry(x, y, z); for (const s of [-1, 1]) { put(frame, B(.022, b * 2 - .008, c * 2), s * (a - .011), -.004, 0); put(frame, B(a * 2, b * 2 - .008, .022), 0, -.004, s * (c - .011)); for (const e of [-1, 1]) { const X = s * (a - .055), Z = e * (c - .075), r = (y - b) / 2 + .008, f = B(.026, .010, .030); put(frame, f, X, -b - .003, Z); for (const k of [-1, 1]) put(frame, B(.003, r * 1.3, .016), X + k * .0125, -b - r * .55, Z); const w = new THREE.CylinderGeometry(r, r, .019, 26); w.rotateZ(Math.PI / 2); put(dark, w, X, -y + r, Z); } }
    const mat = B(a * 2 - .046, .012, c * 2 - .046).translate(0, b - .006, 0), rib = sin(positionGeometry.x.mul(520)).mul(.5).add(.5), F = paint(vec3(.50, .030, .018).mul(mx_noise_float(positionGeometry.mul(40)).mul(.12).add(1)), .38), M = paint(vec3(.030).mul(rib.mul(.8).add(.55)), .85); return [[mergeGeometries(frame), F], [mergeGeometries(dark), paint(vec3(.022), .6)], [mat, M]];
  },
};
const shop = (T, n, metal) => T.shopG[n].map(q => [bake(q), plain(T, n, { metal, side: THREE.DoubleSide })]);

export function things(world, kit, T, scene, props) {
  const by = new Map(), M = new THREE.Matrix4(), Z = new THREE.Matrix4(); for (const q of world.mov) { const k = q.k === 'rock' || q.k === 'log' ? q.it.n : q.k; if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
  const sets = []; for (const [k, L] of by) {
    let parts; if (k === 'cone') parts = [props.cones]; else { const look = LOOK[k] ? LOOK[k](T, L[0]) : [kit.rock(k)]; parts = look.map(([g, m]) => { m.shadowSide = THREE.FrontSide; /* so the shadow starts right at its foot */ const o = new THREE.InstancedMesh(g, m, L.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (!LOOK[k]) o.name = 'rock'; scene.add(o); return o; }); }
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
