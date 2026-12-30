import * as THREE from 'three/webgpu';
import { pass, mrt, screenUV, normalView, vec3, vec4, float, uniform, packNormalToRGB, unpackRGBToNormal, sample, builtinAOContext, mix, smoothstep, dot, fract, sin, length, clamp, luminance, renderOutput, max, min, texture, uv, instancedBufferAttribute, positionView, exp } from 'three/tsl';
import { ssao } from 'three/addons/tsl/display/SSAONode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { load, forget, build, OWN } from './scene.js?v=20261230j'; import * as MORE from './scene2.js?v=20261230j'; import { trail } from './scene3.js?v=20261230j'; import { Trail, LEN, COUNT, DONE, deal, trophyOf } from './trail.js?v=20261230j'; import { badge, toCode, fromCode, TROPHIES, trophyName } from './badges.js?v=20261230j'; import POOL from './pool.js?v=20261230j'; import GRIT from './grit.js?v=20261230j'; import { foils } from './foil.js?v=20261230j'; import { CREDITS } from './credits.js?v=20261230j'; import { Trial, TOUCH as FLAG, pack, unpack, poseAt } from './trial.js?v=20261230j'; import { World, streamD } from './world.js?v=20261230j'; import { MAPS, START, COURSES } from './maps.js?v=20261230j'; import { Truck, STEP } from './physics.js?v=20261230j'; import { Rig } from './rig.js?v=20261230j'; import { Sound } from './sound.js?v=20261230j';
import { truckAt, truckUp, solidK, thinK, openUp } from './see.js?v=20261230j'; import { Props } from './props.js?v=20261230j';
const $ = i => document.getElementById(i), Qs = new URLSearchParams(location.search), coarse = matchMedia('(pointer:coarse)').matches, phone = coarse && Math.min(innerWidth, innerHeight) < 600, clamp1 = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x));
const save = { esc: 'trail', light: 'mix', music: 'on', sound: 'on', thumb: 'spring', stick: 'one', hand: 'left', clock: 'on', ghost: 'on', tro: {} }; try { Object.assign(save, JSON.parse(localStorage.getItem('gritCrawler') || '{}')); } catch (e) { } for (const k of ['best', 'met', 'map', 'bestTrail', 'seen9', 'bestTrip']) delete save[k]; for (const k in save.tro) save.tro[k] = 1; /* there used to be a gold kind */ const keep = () => { try { localStorage.setItem('gritCrawler', JSON.stringify(save)); } catch (e) { } };
const TIER = { high: { shadow: 4096, ground: .028, ferns: 95, small: 170, grass: 5200, leaves: 5200, pebbles: 3200, moss: 15000, canopy: 5200, leafShadow: true, ratio: 1.6, msaa: 4, dof: 1, ao: 1 }, low: { shadow: 2048, ground: .05, ferns: 55, small: 70, grass: 1800, leaves: 1800, pebbles: 1100, moss: 4000, canopy: 3200, leafShadow: false, ratio: 1.1, msaa: 4, dof: 0, ao: 0, tex: 1024 } };
save.q ||= phone ? 'low' : 'high'; const Q = {};
/** What to draw with. A tablet's Full keeps the scenery and drops the costly camera effects. */
const tier = () => { for (const k in Q) delete Q[k]; Object.assign(Q, TIER[Qs.get('q') || save.q]); if (coarse && !Q.tex) Object.assign(Q, { tex: 1024, shadow: 2048, ratio: 1.3, dof: 0, ao: 0, ground: .036, grass: 2800, leaves: 2800, moss: 7000, canopy: 3800, ferns: 75, leafShadow: false }); }; tier();
let props;
let renderer, scene, cam, world, truck, rig, kit, pipe, focus = uniform(1), range = uniform(.5), blurK = uniform(1), started = false, busy = true, paused = false, tm = 0, acc = 0;
const snd = new Sound(); snd.set(save);
const PAD = { t: { id: null, v: 0 }, s: { id: null, v: 0 } }; const LOCK = [false, false]; /* axles start open; what the driver chooses stays chosen */ let cruise = 0; const keys = {}, C = { behind: !!save.behind, mode: 0, yaw: .55, pit: .30, dist: .95, p: new THREE.Vector3(), t: new THREE.Vector3(), idle: 9, zoom: 1, lift: 0 }, IN = { th: 0, st: 0 };
const LD = window.LD; const err = e => { console.error(e); LD.fail(); const m = $('msg'); m.textContent = 'The game stopped while loading: ' + (e && e.message || 'unknown problem') + '. '; const b = document.createElement('button'); b.textContent = 'Try again'; b.style.cssText = 'font:inherit;padding:8px 18px;margin-left:8px;border:2px solid;border-radius:10px;background:#fff;color:inherit;pointer-events:auto;cursor:pointer'; b.onclick = () => location.reload(); m.append(b); };

async function init() {
  renderer = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance', forceWebGL: Qs.has('webgl') }); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; $('view').appendChild(renderer.domElement); await renderer.init();
  cam = new THREE.PerspectiveCamera(38, 1, .02, 90); size(); addEventListener('resize', size); let id = Qs.get('map'); if (!MAPS[id]) id = 'trail'; await go(id); if (!window.__test) renderer.setAnimationLoop(loop); window.__ready = 1; new Image().src = './grit_crawler/img/t1.webp';
}
const hzC = uniform(new THREE.Color()), hzK = uniform(.3), soft = [], wait = ms => new Promise(r => setTimeout(r, ms));
/** Leave one map and set up another. */
const saved = () => save.trail?.v === 6 && POOL.some(p => p[0] === save.trail.seed) ? save.trail : null; // a half-driven trail from an older version no longer exists
let kinds; /** Deal a trail not driven lately, leaning toward the trophies still missing. */
const deck = () => { kinds ||= POOL.map(p => deal(p[0]).map(trophyOf)); const was = [saved()?.seed, ...(save.dealt || [])]; let best = null, bs = -1; POOL.forEach((p, i) => { if (POOL.length > 1 && was.includes(p[0])) return; const v = kinds[i].reduce((a, t) => a + (save.tro[t] ? 0 : 1), 0) + Math.random() * 3; if (v > bs) { bs = v; best = p; } }); best ||= POOL[0]; save.dealt = [best[0], ...(save.dealt || [])].slice(0, POOL.length >> 1); return best; };
async function go(id, card) {
  busy = true; $('load').className = 'busy'; LD.start(); const T = await load(window.ASSETS || './', f => LD.to(f * .38), Q.tex, id); LD.to(.40); await wait(30);
  if (scene) { scene.traverse(o => { o.geometry?.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); if (o.isLight) o.shadow?.dispose?.(); if (o.isInstancedMesh) o.dispose(); }); soft.forEach(n => n.dispose?.()); soft.length = 0; pipe.dispose?.(); }
  OWN.splice(0).forEach(t => t.dispose()); scene = new THREE.Scene(); if (id === 'trail') { const q = +Qs.get('seed'); card ||= POOL.find(p => p[0] === (q || saved()?.seed)) || (q ? [q, {}, []] : deck()); await wait(30); world = new Trail([T.shapes, T.more[2]], card[0], { soft: card[1], swap: card[2], order: card[3], closed: !!card[3] }); world.card = card; world.night = nightFor(save.light, card[0]); LD.to(.47); await wait(30); kit = trail(scene, T, world, Q, world.night); } else { world = new World(T.shapes, id); kit = id === 'wood' ? build(scene, T, world, Q) : MORE[id](scene, T, world, Q); } truck = new Truck(world, { grip: 1.25 }); truck.locked = LOCK; rig = new Rig(scene, T, truck); props = new Props(scene, T, world, kit, rig); truck.esc = save.esc; rig.mudC.value.setRGB(...kit.mud); rig.mud.value = id === 'shop' ? .10 : .25; hzC.value.setRGB(...kit.haze); hzK.value = kit.hazeK; renderer.toneMappingExposure = kit.exposure; snd.amb = kit.amb; snd.level = world.water; fx(); openUp(scene, [rig.root, bits]); post(); lamps = !!kit.lamps; if (world.night) rig.spot.forEach(l => { l.distance = 8; l.decay = 1.15; }); rig.lamps.value = lamps ? 1 : 0; rig.spot.forEach(l => l.intensity = lamps ? 3.2 : 0); trek = null; spawn(); size();
  C.p.set(1.2, .6, -4.6); C.snap = 1; started = false; camera(1, true); rig.update(); LD.to(.54); await wait(30); if (kit.all) { props.gates(world.night); kit.all(); props.all(); solidK.value = 1; } await ready(T); if (kit.all) { kit.follow(truck.ch.p); props.near(0, -3.7); solidK.value = 0; } pipe.render(); await LD.end(); busy = false; setTimeout(() => LD.clear(), 900); menu();
}
/** Draw everything once before anyone drives, one material at a time, with a breath between: a single great gulp would freeze the whole page. */
async function ready(T) {
  const q0 = renderer.backend.device?.queue, tex = [...new Set([...Object.values(T), ...OWN].filter(t => t?.isTexture && t.image))], t9 = performance.now(); let k9 = 0, w9 = 0; for (const t of tex) { const a = performance.now(); renderer.initTexture(t); if (q0) await q0.onSubmittedWorkDone(); w9 = Math.max(w9, performance.now() - a); LD.to(.54 + .12 * ++k9 / tex.length); await wait(4); } // the pictures first, one by one
  const by = new Map(), q = renderer.backend.device?.queue, all = []; scene.traverse(o => { if (!(o.isMesh || o.isSprite || o.isPoints) || !o.visible) return; for (let p = o.parent; p; p = p.parent) if (!p.visible) return; const k = Array.isArray(o.material) ? o.material[0] : o.material; by.has(k) ? by.get(k).push(o) : by.set(k, [o]); all.push(o); }); for (const o of all) o.visible = false;
  const slow = []; let n = 0, worst = 0; const t0 = performance.now(); for (const L of by.values()) { const t = performance.now(), on = []; for (const o of L) for (let p = o; p; p = p.parent) if (!p.visible) { p.visible = true; on.push(p); } pipe.render(); for (const o of on) o.visible = false; if (q) await q.onSubmittedWorkDone(); worst = Math.max(worst, performance.now() - t); slow.push(Math.round(performance.now() - t)); LD.to(.66 + .30 * ++n / by.size); await wait(12); }
  for (const o of all) { o.visible = true; if (o.userData.cull) { o.isInstancedMesh ? o.computeBoundingSphere() : o.geometry.computeBoundingSphere(); o.frustumCulled = true; } } pipe.render(); if (q) await q.onSubmittedWorkDone(); stat.load = `${by.size} steps in ${((performance.now() - t0) / 1000).toFixed(1)} s, longest ${slow.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(v => v.join(' ms at ')).join(', ')}; ${tex.length} pictures, longest ${Math.round(w9)} ms, in ${((t0 - t9) / 1000).toFixed(1)} s`;
}
function post() {
  pipe = new THREE.RenderPipeline(renderer); const sp = pass(scene, cam, { samples: Q.msaa }); soft.push(sp); if (Q.ao) { const pre = pass(scene, cam, { type: THREE.UnsignedByteType }); pre.transparent = false; pre.setMRT(mrt({ output: packNormalToRGB(normalView) })); const nn = sample(u => unpackRGBToNormal(pre.getTextureNode().sample(u))), a = ssao(pre.getTextureNode('depth'), nn, cam); a.radius.value = .085; a.intensity.value = 1.9; a.bias.value = .002; a.resolutionScale = .6; sp.contextNode = builtinAOContext(a.getTextureNode().sample(screenUV).r); soft.push(pre, a); }
  let c = sp.getTextureNode('output'), z = sp.getViewZNode(); const far = z.negate(), haze = float(1).sub(exp(max(far.sub(1.2), 0).mul(-.045))); let col = mix(c.rgb, hzC, haze.mul(hzK)); let o = vec4(min(col, vec3(7)), 1); if (Q.dof) { o = dof(o, z, focus, range, blurK); soft.push(o); } const bl = bloom(o, .13, .42, 1.35); soft.push(bl); let f = o.rgb.add(bl.rgb); const v = screenUV.sub(.5), r2 = dot(v, v); f = f.mul(float(1).sub(r2.mul(.85))); const lum = luminance(f); f = mix(vec3(lum), f, 1.22); f = mix(f, f.mul(vec3(1.06, 1.0, .90)), smoothstep(.1, 1.2, lum)); pipe.outputNode = vec4(max(f, 0), 1);
}
function size() { const w = innerWidth || 800, h = innerHeight || 600; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.ratio) * (size.k || 1)); renderer.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 54 : 38; cam.updateProjectionMatrix(); }
const O7 = [0, 0, 1, 0, 1, 0], blocked = (x, y, z, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); for (const [a, b] of [[0, 0], [.1, .16], [-.1, .16], [.1, -.16], [-.1, -.16]]) { world.query(x + a * c + b * s, y, z - a * s + b * c, O7); if (O7[0] > 0) return true; } return false; };
/** Set the truck down on whatever is under it, starting from a hand's height so a roof overhead is not mistaken for ground. */
function put(x, y, z, yaw) { let h = y, n = 0; while (blocked(x, h, z, yaw) && n++ < 70) h += .02; n = 0; while (!blocked(x, h, z, yaw) && n++ < 400) h -= .01; truck.reset(x, h + .135, z, yaw); acc = 0; }
function spawn() { put(START[0], world.height(START[0], START[1]) + .3, START[1], START[2]); }
const strayed = q => Math.abs(q.u) > 2.4 || q.s < -6.4 || q.s > world.end + 5, lost = p => !isFinite(p[0]) || p[1] < -3 || (world.L ? strayed(world.loc(p[0], p[2])) : Math.abs(p[0]) > 9.5 || Math.abs(p[2]) > 8.5);
function right() { const p = truck.ch.p; put(p[0], p[1] + .10, p[2], Math.atan2(truck.ch.R[2], truck.ch.R[8])); }

/* ---------- things that fly up: water, dirt, dust */
let bits, BN = 420, bi = 0, bv, ba, bc, bs; function fx() {
  bv = Array.from({ length: BN }, () => ({ p: [0, -9, 0], v: [0, 0, 0], t: 0, m: 1, k: 0, s: 0 })); ba = new THREE.InstancedBufferAttribute(new Float32Array(BN * 4), 4); bc = new THREE.InstancedBufferAttribute(new Float32Array(BN * 4), 4); ba.setUsage(THREE.DynamicDrawUsage); bc.setUsage(THREE.DynamicDrawUsage); const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }); const a = instancedBufferAttribute(ba), k = instancedBufferAttribute(bc), d = length(uv().sub(.5)).mul(2); m.positionNode = a.xyz; m.scaleNode = a.w; m.colorNode = k.rgb; m.opacityNode = smoothstep(1, .25, d).mul(k.a); bits = new THREE.Sprite(m); bits.count = BN; bits.frustumCulled = false; bits.renderOrder = 8; scene.add(bits);
}
const emit = (x, y, z, vx, vy, vz, t, s, k, c) => { const b = bv[bi++ % BN]; b.p = [x, y, z]; b.v = [vx, vy, vz]; b.t = b.m = t; b.s = s; b.k = k; b.c = c; }, KC = [[.75, .78, .72, .55], [.055, .036, .02, 1], [.42, .34, .22, .13]];
function bitsStep(dt) {
  if (started) truck.wheels.forEach((w, i) => { const wet = w.c[1] - .055 < world.water, om = Math.abs(w.w), r = Math.random; const speed = Math.hypot(...truck.ch.v); if (wet && (om > 1 || speed > .1)) { const n = Math.min(4, (om * .10 + speed * 2)) * dt * 60 * .5; for (let q = r(); q < n; q++) { const s = Math.sign(w.w) || 1; emit(w.c[0] + (r() - .5) * .05 - w.fwd[0] * .045 * s, world.water + .004, w.c[2] + (r() - .5) * .05 - w.fwd[2] * .045 * s, -w.fwd[0] * w.w * .02 + (r() - .5) * .3, .15 + r() * (.2 + om * .035), -w.fwd[2] * w.w * .02 + (r() - .5) * .3, .35 + r() * .3, .0025 + r() * .0045, 0); } } const dl = kit.dust[w.kind]; if (kit.paint && w.load > .6 && kit.trackKinds[w.kind]) kit.paint(w.hit[0], w.hit[2], kit.trackKinds[w.kind]); if (!wet && dl && w.load > 1 && w.slip > .12 && r() < w.slip * dt * 40) { const s = Math.sign(w.w) || 1; if (dl[0]) for (let q = 0; q < 2; q++) emit(w.hit[0], w.hit[1] + .004, w.hit[2], -w.fwd[0] * s * (.2 + r() * w.slip * .8) + (r() - .5) * .25, .25 + r() * .7, -w.fwd[2] * s * (.2 + r() * w.slip * .8) + (r() - .5) * .25, .5, .003 + r() * .005, 1, dl[0]); emit(w.hit[0], w.hit[1] + .01, w.hit[2], (r() - .5) * .12, .05 + r() * .1, (r() - .5) * .12, 1.2, .06 + r() * .05, 2, dl[1]); } if (!kit.up.wheelW) return; const u = kit.up.wheelW[i].value; u.set(w.c[0], world.water, w.c[2], u.w + ((w.c[1] - .0595 < world.water && w.c[1] + .06 > world.water ? .05 + Math.min(.30, om * .02 + speed * .3) : 0) - u.w) * Math.min(1, dt * 5)); });
  const A = ba.array, B = bc.array; for (let i = 0; i < BN; i++) { const b = bv[i]; if (b.t > 0) { b.t -= dt; b.v[1] -= (b.k === 2 ? .02 : 9.8 * .55) * dt; for (let q = 0; q < 3; q++) b.p[q] += b.v[q] * dt; if (b.k < 2 && b.v[1] < 0 && b.p[1] < Math.max(b.k ? -9 : world.water, world.height(b.p[0], b.p[2]))) b.t = 0; } const f = Math.max(0, b.t / b.m), c = b.c || KC[b.k]; A[i * 4] = b.p[0]; A[i * 4 + 1] = b.t > 0 ? b.p[1] : -9; A[i * 4 + 2] = b.p[2]; A[i * 4 + 3] = b.s * (b.k === 2 ? 2.4 - f * 1.6 : 1); B.set([c[0], c[1], c[2], c[3] * (b.k === 2 ? f * (1 - f) * 3 : Math.min(1, f * 3))], i * 4); } ba.needsUpdate = bc.needsUpdate = true; kit.flush?.(performance.now() / 1000);
}

/* ---------- hands on the radio */
const NAMES = ['Chase', 'Low rider', 'Trailside', 'Driver'];
// thumbs: small moves do little, big moves do everything, and the middle is dead
const curve = v => { const a = Math.abs(v); return a < .05 ? 0 : Math.sign(v) * (.42 * (a - .05) / .95 + .58 * ((a - .05) / .95) ** 2.4); }, near1 = (v, to, k) => v + (to - v) * k;
function input(dt) {
  let th = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), st = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0); const fast = keys.ShiftLeft || keys.ShiftRight, P = PAD, pad = P.t.id !== null || P.s.id !== null || P.t.v !== 0; let direct = false; const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (p) { const g = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0), s = -p.axes[0]; if (Math.abs(g) > .03 || Math.abs(s) > .09) { th = g; st = Math.abs(s) > .09 ? s : 0; direct = true; } const b = i => p.buttons[i]?.pressed; for (const [i, f] of [[0, 'gear'], [2, 'lockF'], [1, 'lockR'], [3, 'cam'], [9, 'pause'], [13, 'flip'], [12, 'lamp'], [11, 'behind']]) { if (b(i) && !IN['b' + i]) act(f); IN['b' + i] = b(i); } if (Math.hypot(p.axes[2], p.axes[3]) > .12) { C.yaw -= p.axes[2] * dt * 2; C.pit = clamp1(C.pit + p.axes[3] * dt, .04, 1.3); C.idle = 0; } }
  if (pad) { // on glass: eased, so a twitchy thumb does not become a twitchy truck
    th = curve(P.t.v); st = -curve(P.s.v); IN.th = near1(IN.th, th, 1 - Math.exp(-dt * (Math.abs(th) < Math.abs(IN.th) ? 16 : 8))); if (!th && Math.abs(IN.th) < .02) IN.th = 0; IN.st = near1(IN.st, st, 1 - Math.exp(-dt * 13));
  } else if (direct) { IN.th = th; IN.st += clamp1(st - IN.st, -dt * 9, dt * 9); }
  else { const top = fast ? 1 : .52; IN.th += clamp1(th * top - IN.th, -dt * (th ? 1.5 : 6), dt * (th ? 1.5 : 6)); IN.st += clamp1(st - IN.st, -dt * (st ? 3.6 : 6), dt * (st ? 3.6 : 6)); } // a held key squeezes the trigger the way a finger does
  if (cruise && !th) IN.th = cruise; truck.in.throttle = Math.abs(IN.th) < .015 ? 0 : IN.th; truck.in.steer = IN.st;
}
let noteT = 0; const note = (s, long) => { $('note').textContent = s; $('note').className = 'on'; clearTimeout(noteT); noteT = setTimeout(() => $('note').className = '', long ? 3600 : 1900); };
let lamps = false; const shine = on => { lamps = on; rig.lamps.value = on ? 1 : 0; rig.spot.forEach(l => l.intensity = on ? 3.2 : 0); };
function act(a) {
  if (!started) return; if (a === 'pause') { paused ? resume() : pause(); return; } if (paused) return;
  if (a === 'gear') { truck.gear = truck.gear === 'low' ? 'high' : 'low'; note(truck.gear === 'low' ? 'Low gear: slow and strong' : 'High gear: fast, less pull'); }
  else if (a === 'lockF' || a === 'lockR') { const i = a === 'lockF' ? 0 : 1; truck.locked[i] = !truck.locked[i]; note(`${i ? 'Rear' : 'Front'} axle ${truck.locked[i] ? 'locked: both wheels turn together' : 'open: turns tighter, slips sooner'}`); }
  else if (a === 'behind') { C.behind = C.mode > 1 ? true : !C.behind; if (C.mode > 1) { C.mode = 0; C.snap = 1; } C.idle = 9; if (!C.behind) C.yaw = .42; save.behind = C.behind; keep(); note(C.behind ? 'Straight behind the truck' : 'Angled view'); }
  else if (a === 'cam') { C.mode = (C.mode + 1) % 4; C.idle = 9; note(NAMES[C.mode] + ' view'); C.snap = 1; }
  else if (a === 'flip') { if (trek) trek.reset(); else { right(); note('Back on its wheels'); } }
  else if (a === 'again') { if (trek?.run) setOff({ time: 1 }); return; }
  else if (a === 'lamp') shine(!lamps);
  a === 'gear' ? snd.hit('clunk', .5, truck.gear === 'low' ? .8 : 1.1) : a === 'lockF' || a === 'lockR' ? snd.hit('clunk', .5, 1.35) : a === 'lamp' ? snd.hit('snap', .4, lamps ? 1.1 : .8) : a === 'flip' ? snd.pop() : snd.hit('snap', .25, 1.5); hud(true);
}
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (started && !paused && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!started || e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if ($('sheet').dataset.k === 'done') return; act('pause'); return; } if (paused) return; keys[e.code] = 1; const f = { KeyQ: 'gear', Digit1: 'lockF', Digit2: 'lockR', KeyC: 'cam', KeyR: 'flip', KeyL: 'lamp', Space: 'behind', Backspace: 'again' }[e.code]; if (f) { e.preventDefault(); act(f); } if (e.code === 'Backquote') $('fps').classList.toggle('on'); if (e.code === 'KeyN') snd.skip(); if (e.code === 'KeyT') { cruise = cruise ? 0 : .5; note(cruise ? 'Holding half throttle' : 'Throttle back to you'); } });
addEventListener('keyup', e => { keys[e.code] = 0; }); const letGo = () => { for (const k in keys) keys[k] = 0; for (const s of ['t', 's']) { PAD[s].id = null; PAD[s].v = 0; PAD[s].draw?.(); } JOY.id = null; joyDraw(); IN.th = IN.st = 0; cruise = 0; if (truck) truck.in.throttle = truck.in.steer = 0; }; addEventListener('blur', letGo);

/* ---------- one thumb on glass: the joypad appears where the finger lands. Its range is a square, so full lock and a whisper of throttle go together. */
const JOY = { id: null, x: 0, y: 0, vx: 0, vy: 0, R: 74 }, dead = (v, d) => { const a = Math.abs(v); return a < d ? 0 : Math.sign(v) * (a - d) / (1 - d); };
const joyDraw = () => { const b = $('jb'), on = JOY.id !== null; b.classList.toggle('held', on); b.style.transform = on ? `translate(${JOY.x}px,${JOY.y}px)` : ''; $('jk').style.transform = on ? `translate(${(JOY.vx * 46).toFixed(1)}px,${(JOY.vy * 46).toFixed(1)}px)` : ''; };
{ const box = $('joy'), feed = () => { PAD.s.v = dead(JOY.vx, .08); PAD.t.v = -dead(JOY.vy, .13); PAD.t.id = PAD.s.id = JOY.id; joyDraw(); };
  box.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (JOY.id !== null) return; Object.assign(JOY, { id: e.pointerId, x: e.clientX, y: e.clientY, vx: 0, vy: 0 }); try { box.setPointerCapture(e.pointerId); } catch (x) { } feed(); });
  box.addEventListener('pointermove', e => { if (e.pointerId !== JOY.id) return; for (const [q, v, at] of [['x', 'vx', e.clientX], ['y', 'vy', e.clientY]]) { let d = (at - JOY[q]) / JOY.R; if (Math.abs(d) > 1) { const s = Math.sign(d); JOY[q] = at - s * JOY.R; d = s; } JOY[v] = d; } feed(); }); // past the edge the middle comes along, so turning back answers at once
  const off = e => { if (e.pointerId !== JOY.id) return; JOY.id = null; JOY.vx = JOY.vy = 0; PAD.t.v = PAD.s.v = 0; PAD.t.id = PAD.s.id = null; joyDraw(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, off); }
const hands = () => { document.body.classList.toggle('two9', save.stick === 'two'); document.body.classList.toggle('rhand', save.hand === 'right'); }; hands();

/* ---------- or two sticks: throttle on the left, steering on the right */
for (const [k, el, axis, reach] of [['t', 'padT', 'y', 105], ['s', 'padS', 'x', 105]]) {
  const q = PAD[k], box = $(el), knob = box.querySelector('b'); let from = 0, base = 0; q.draw = () => { knob.style.transform = axis === 'x' ? `translateX(${(q.v * 62).toFixed(1)}px)` : `translateY(${(-q.v * 62).toFixed(1)}px)`; box.classList.toggle('held', q.id !== null); box.classList.toggle('set', q.id === null && q.v !== 0); }; const at = e => axis === 'x' ? e.clientX : -e.clientY;
  box.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (q.id !== null) return; q.id = e.pointerId; try { box.setPointerCapture(e.pointerId); } catch (x) { } base = q.v; from = at(e) - base * reach; q.draw(); });
  box.addEventListener('pointermove', e => { if (e.pointerId !== q.id) return; const p = at(e); let v = (p - from) / reach; if (v > 1) { from = p - reach; v = 1; } if (v < -1) { from = p + reach; v = -1; } q.v = v; q.draw(); }); // past the end the middle comes along, so turning back answers at once
  const off = e => { if (e.pointerId !== q.id) return; q.id = null; if (k === 's' || save.thumb !== 'stay' || Math.abs(q.v) < .12) q.v = 0; q.draw(); }; box.addEventListener('pointerup', off); box.addEventListener('pointercancel', off); box.addEventListener('lostpointercapture', off);
}
for (const t of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => { if (e.target.closest?.('#view,#hud')) if (e.cancelable && !e.target.closest('button')) e.preventDefault(); }, { passive: false });
addEventListener('contextmenu', e => e.preventDefault());

/* ---------- looking round */
const zoomBy = k => { C.zoom = clamp1(C.zoom * k, .3, 2.2); save.zoom = +C.zoom.toFixed(2); clearTimeout(zoomBy.t); zoomBy.t = setTimeout(keep, 600); };
const view = $('view'); let drag = null, pinch = null;
view.addEventListener('pointerdown', e => { if (!started || paused) return; if (drag && e.pointerType === 'touch') { if (!pinch) pinch = { id: e.pointerId, x: e.clientX, y: e.clientY, d: Math.hypot(e.clientX - drag.x, e.clientY - drag.y) }; return; } drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { view.setPointerCapture(e.pointerId); } catch (x) { } });
view.addEventListener('pointermove', e => { if (pinch && drag && (e.pointerId === pinch.id || e.pointerId === drag.id)) { const q = e.pointerId === pinch.id ? pinch : drag; q.x = e.clientX; q.y = e.clientY; const d = Math.hypot(pinch.x - drag.x, pinch.y - drag.y); if (d > 20 && pinch.d > 20) zoomBy(pinch.d / d); pinch.d = d; C.idle = 0; return; } if (drag?.id !== e.pointerId) return; C.yaw -= (e.clientX - drag.x) * .006; C.pit = clamp1(C.pit + (e.clientY - drag.y) * .005, .03, 1.35); if (C.behind && Math.abs(C.yaw) > .25) { C.behind = false; save.behind = false; } drag.x = e.clientX; drag.y = e.clientY; C.idle = 0; });
const up = e => { if (pinch && (pinch.id === e.pointerId || drag?.id === e.pointerId)) { drag = pinch.id === e.pointerId ? drag : { id: pinch.id, x: pinch.x, y: pinch.y }; pinch = null; } else if (drag?.id === e.pointerId) drag = null; }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * .0012)); }, { passive: false });
const touchy = on => document.body.classList.toggle('touch', on); if (coarse) touchy(true); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchy(true); }, true); addEventListener('keydown', () => { if (!coarse) touchy(false); });

/* ---------- sound wakes on the first tap or key, and again whenever the browser has put it to sleep */
addEventListener('click', e => { const b = e.target.closest?.('button'); if (b && !b.dataset.a) snd.hit('tick', b.classList.contains('card') || b.classList.contains('main') ? .5 : .32, b.classList.contains('main') || b.classList.contains('card') ? .8 : 1.1); }); const rouse = () => snd.wake(); for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, rouse, true); document.addEventListener('visibilitychange', () => { if (document.hidden) { snd.sleep(); if (started && !paused && !$('sheet').className) pause(); } else snd.wake(true); });

/* ---------- the menu */
const esc9 = s => s.replace(/&/g, '&amp;');
function menu() {
  started = paused = false; trek = null; letGo(); snd.quiet(); sheet(null); if (truck.time > 0) spawn(); C.snap = 1; props.race(null); document.body.classList.remove('play', 'trek', 'grit', 'time'); $('load').className = 'ready'; if (world.L) world.tidy(); const s = saved();
  $('go').querySelector('b').textContent = s ? 'Carry On' : 'Trophy Hunt'; $('go').querySelector('small').textContent = s ? `${s.j} of ${COUNT} done` : 'Twelve obstacles, new every time'; $('go').onclick = () => { if (!busy) drive(s ? 'on' : 'new'); };
  $('grit').querySelector('small').textContent = save.grit?.best ? `Best run: ${save.grit.best} cleared` : 'Three trucks, hard sides only'; $('new').style.display = s ? '' : 'none'; $('new').onclick = () => { if (!busy) drive('new'); }; const n = have(); $('tro').innerHTML = `${TROPHIES.filter(t => save.tro[t]).slice(-3).map(t => badge(t, save.tro[t])).join('')}<b>${n ? `${n} of ${TROPHIES.length}` : 'Trophies'}</b>`; setTimeout(() => $('go').focus({ preventScroll: true }), 30);
}
const PLACES = [['wood', 'The Wood', 'A hollow with a stream'], ['canyon', 'Slickrock', 'Bare sandstone, all grip'], ['shop', 'Night Shift', 'A workshop after dark']];
function where() {
  const timed = save.clock === 'on', row = (k, n, O) => `<div class="row"><span>${n}</span><div>${O.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${save[k] === v}">${t}</button>`).join('')}</div></div>`;
  sheet('free', 'Time Trials', `<div id="where">${PLACES.map(([k, n, d]) => `<button class="card" data-map="${k}"><img src="./grit_crawler/img/${k}.webp" alt=""><b>${n}</b><small>${timed && bestOf(k) ? `Best ${clock(bestOf(k).total)}` : d}</small></button>`).join('')}</div>${row('clock', 'Clock', [['on', 'On'], ['off', 'No clock']])}${timed ? row('ghost', 'Ghost of your best run', [['on', 'On'], ['off', 'Off']]) : ''}<div class="acts one"><button id="wB"><svg viewBox="0 0 24 24"><path d="M14.500 5l-7 7 7 7"/></svg>Back</button></div>`); on('wB', menu);
  $('sheet').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { save[b.dataset.k] = b.dataset.v; keep(); where(); });
  $('sheet').querySelectorAll('[data-map]').forEach(b => b.onclick = async () => { if (busy) return; sheet(null); try { if (world.id !== b.dataset.map) await go(b.dataset.map); save.clock === 'on' ? setOff({ time: 1 }) : begin(); } catch (e) { err(e); } });
}
document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { act(b.dataset.a); b.blur(); }); 
// Full screen for the whole page: the landing page's, when it plays the game in its own frame. iPhones cannot do it, so the buttons stay hidden there.
const PAGE = window.frameElement?.id === 'game' ? parent.document : document, fullNow = () => PAGE.fullscreenElement || PAGE.webkitFullscreenElement, canFull = PAGE.fullscreenEnabled || PAGE.webkitFullscreenEnabled;
function fullScreen() { if (!canFull) return; const d = PAGE, r = d.documentElement; try { const p = fullNow() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (r.requestFullscreen || r.webkitRequestFullscreen).call(r); p?.catch?.(() => { }); } catch (e) { } }
if (canFull) { addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat && !e.metaKey && !e.ctrlKey && e.target.tagName !== 'INPUT') fullScreen(); }); for (const b of document.querySelectorAll('.full')) { b.hidden = false; b.onclick = () => { fullScreen(); b.blur(); }; } const look = () => { const on = !!fullNow(); document.body.classList.toggle('isfull', on); for (const b of document.querySelectorAll('.full')) b.ariaLabel = b.title = on ? 'Leave full screen' : 'Full screen'; }; for (const k of ['fullscreenchange', 'webkitfullscreenchange']) PAGE.addEventListener(k, look); look(); }
$('bSet').onclick = () => settings(menu); $('bCred').onclick = () => credits(); $('tro').onclick = () => cabinet(menu); $('roam').onclick = () => { if (!busy) where(); }; $('grit').onclick = () => { if (!busy) leg({ grit: 1 }); };
async function drive(how) { try { const s = how === 'on' ? saved() : null; if (s ? world.seed !== s.seed : !world.L || world.used) await go('trail', s ? POOL.find(p => p[0] === s.seed) : deck()); setOff(s); } catch (e) { err(e); } }

/* ---------- one panel for everything that stops the game */
function sheet(k, title, html) { const s = $('sheet'); s.className = k ? 'on' : ''; s.dataset.k = k || ''; $('veil').className = k ? 'on' : ''; if (!k) return; s.innerHTML = `<h2>${title}</h2>${html}`; s.scrollTop = 0; setTimeout(() => s.querySelector('button')?.focus({ preventScroll: true }), 30); }
const on = (id, f) => { const b = $(id); if (b) b.onclick = f; }, KEYS = [['W S', 'Throttle and reverse'], ['A D', 'Steer'], ['Shift', 'Full throttle'], ['Space', 'View from behind'], ['C', 'Change view'], ['Q', 'Gear'], ['1 2', 'Lock front, rear axle'], ['L', 'Lights'], ['R', 'Reset'], ['Delete', 'Restart a Time Trial'], ['F', 'Full screen'], ['N', 'Next song'], ['Mouse', 'Drag to look, scroll to zoom']], TOUCH = [['Driving', 'Rest a thumb on the driving side and push the way you want to go'], ['Looking', 'Drag on the other side, or pinch to zoom'], ['Buttons', 'Reset, change view, straight behind, lights, gear, front and rear axle lock']];
function pause() {
  paused = true; letGo(); snd.quiet(); const o = trek?.run ? null : trek?.now; sheet('pause', 'Paused', `<div class="two"><div class="acts"><button id="pR" class="main">Keep driving</button>${trek?.run ? `<button id="pB">Back to the last gate</button><button id="pX">Start again</button><button id="pH">Ghost truck: ${save.ghost}</button>` : trek?.tip ? '<button id="pG">Reset (costs a truck)</button><button id="pE">End this run</button><button id="pT">Trophies</button>' : trek ? `${o ? '<button id="pB">Try this one again</button>' : ''}${trek.j ? '<button id="pL">Back to the last one</button>' : ''}${o ? '<button id="pS">Skip this one</button>' : ''}<button id="pX">Start this trail again</button><button id="pT">Trophies</button>` : '<button id="pX">Back to the start</button>'}<button id="pO">Settings</button>${trek?.tip ? '' : '<button id="pM">Leave</button>'}</div><dl>${(document.body.classList.contains('touch') ? TOUCH : KEYS).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`);
  on('pR', resume); on('pG', () => { resume(); trek.lose('Truck reset'); }); on('pE', () => trek.over()); on('pH', () => { save.ghost = save.ghost === 'on' ? 'off' : 'on'; keep(); $('pH').textContent = `Ghost truck: ${save.ghost}`; }); on('pB', () => { resume(); trek.back(); }); on('pS', () => { resume(); trek.skip(); }); on('pL', () => { resume(); trek.last(); }); on('pT', () => cabinet(pause)); on('pX', () => { resume(); if (trek?.run) setOff({ time: 1 }); else if (trek) setOff(); else { spawn(); C.snap = 1; } }); on('pO', () => settings(pause)); on('pM', menu);
}
function resume() { paused = false; acc = 0; sheet(null); document.activeElement?.blur(); }
const SET = [['light', 'Light on the trail', [['mix', 'Surprise'], ['day', 'Day'], ['night', 'Night']]], ['music', 'Music', [['on', 'On'], ['off', 'Off']]], ['sound', 'Sound effects', [['on', 'On'], ['off', 'Off']]], ['q', 'Graphics', [['low', 'Fast'], ['high', 'Full']]], ['esc', 'When you let go', [['trail', 'Coast'], ['crawl', 'Hold']]], ['stick', 'Touch controls', [['one', 'One joypad'], ['two', 'Two sticks']], () => 1], ['hand', 'Joypad side', [['left', 'Left'], ['right', 'Right']], () => save.stick === 'one'], ['thumb', 'Left stick', [['spring', 'Springs back'], ['stay', 'Stays put']], () => save.stick === 'two']];
const nightFor = (v, seed) => v === 'night' || v === 'mix' && seed % 4 === 0;
function settings(back) {
  const was = { light: save.light, q: save.q }, paint = () => { sheet('set', 'Settings', SET.filter(r => !r[3] || document.body.classList.contains('touch') && r[3]()).map(([k, n, O]) => `<div class="row"><span>${n}</span><div>${O.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${save[k] === v}">${t}</button>`).join('')}</div></div>`).join('') + '<div class="acts one"><button id="sD" class="main">Done</button></div>'); $('sheet').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const { k, v } = b.dataset; save[k] = v; keep(); if (k === 'esc') truck.esc = v; hands(); snd.set(save); const y = $('sheet').scrollTop; paint(); $('sheet').scrollTop = y; }); on('sD', done); };
  const done = async () => { const q = save.q !== was.q, light = world.L && !!world.night !== nightFor(save.light, world.seed); if (!q && !light) { back(); return; } const t = trek && { ...trek.save(), }, play = started; sheet(null); if (q) { tier(); size.k = 1; forget(); } try { await go(world.id, world.card); if (play) { if (t) setOff(t); else begin(); } } catch (e) { err(e); } }; paint(); // a change of light or detail means laying the place out again, then carrying on from the same spot
}
const credits = () => { sheet('cred', 'Credits', `<div class="cred">${CREDITS.map(([n, u, t]) => `<p><b>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc9(n)}</a>` : esc9(n)}</b><br>${esc9(t)}</p>`).join('')}</div><div class="acts one"><button id="cD" class="main">Done</button></div>`); on('cD', menu); };

/* ---------- trophies: one for the hard side of every obstacle */
const have = () => TROPHIES.filter(t => save.tro[t]).length;
function cabinet(back, said = '') {
  const n = have(); sheet('tro', 'Trophies', `<p>${n ? `${n} of ${TROPHIES.length}. ` : ''}Drive the hard side of an obstacle, between the ribbons, to win its trophy.</p><div class="case">${TROPHIES.map(t => `<div>${badge(t, save.tro[t] || 0)}<span>${save.tro[t] ? trophyName(t) : t === 'grit' ? `Clear ${PURE} in one Grit Run` : ''}</span></div>`).join('')}</div><div class="carry"><h3>Take them to another device</h3><p>Everything is kept in this browser. To carry your trophies over, type this code on the other device.</p><div class="code"><output id="cO">${toCode(save.tro)}</output><button id="cC">Copy</button></div><div class="code"><input id="cI" placeholder="Code from another device" aria-label="Code from another device" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24"><button id="cA">Add</button></div><p id="cS" role="status">${said}</p></div>`); $('sheet').insertAdjacentHTML('afterbegin', '<button id="cD" class="ib shut" aria-label="Close"><svg viewBox="0 0 28 28"><path d="M8 8l12 12M20 8 8 20"/></svg></button>'); on('cD', back); on('cC', async () => { try { await navigator.clipboard.writeText($('cO').textContent); $('cS').textContent = 'Copied'; } catch (e) { getSelection().selectAllChildren($('cO')); $('cS').textContent = 'Selected. Copy it from here'; } });
  on('cA', () => { const o = fromCode($('cI').value); if (!o) { $('cS').textContent = 'That code has a slip in it. Check it and try again.'; return; } let up = 0; for (const t in o) if (o[t] > (save.tro[t] || 0)) { save.tro[t] = o[t]; up++; } keep(); const y = $('sheet').scrollTop; cabinet(back, up ? `${up} added` : 'You already have all of those'); $('sheet').scrollTop = y; }); $('cI').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('cA').click(); };
}
let winT = 0; const won = t => { $('win').innerHTML = `${badge(t, 1)}<span><b>${trophyName(t)}</b><small>${t === 'grit' ? `${PURE} cleared in one run` : 'Trophy won'}</small></span>`; $('win').className = 'on'; clearTimeout(winT); winT = setTimeout(() => $('win').className = '', t === 'grit' ? 8000 : 4200); };

/* ---------- the trail: twelve obstacles, and the side is up to you */
let trek = null; const MARKS = [1.2, 2.1, 3.0];
class Trek {
  /** got: 0 skipped, 1 easy side, 2 hard side */
  constructor(s) { s = s || {}; this.j = s.j || 0; this.got = s.got || []; this.won = s.won || []; this.tries = s.tries || 0; this.shown = ''; this.done = false; this.fresh(); }
  get now() { return world.L[this.j]; }
  fresh() { this.at = [null, null, null]; this.lv = -9; this.fell = false; }
  save() { return { v: 6, seed: world.seed, j: this.j, got: this.got, won: this.won, tries: this.tries }; }
  store() { save.trail = this.done || !this.j ? null : this.save(); keep(); }
  /** set the truck down just before the obstacle, with everything loose back in its place */
  place() { const o = this.now, s = o ? o.z0 - .55 : world.end - .45, [x, z] = world.at(s, 0); if (o) world.tidy(o); put(x, world.height(x, z) + .3, z, world.dir(s)); IN.th = IN.st = 0; C.snap = 1; this.fresh(); }
  back() { const o = this.now; if (o) this.tries++; this.place(); note(o ? 'Another go at ' + o.name : 'Back on the trail'); }
  /** what the reset button does, and what happens to a truck that leaves the trail */
  reset() { this.back(); }
  gone() { this.back(); }
  last() { if (!this.j) return; this.j--; this.got.length = this.j; this.tries = 0; this.store(); this.place(); note('Back to ' + this.now.name); }
  skip() { const o = this.now; if (!o) return; this.got[this.j] = 0; note(o.name + ' skipped'); this.on(); this.place(); }
  on() { this.j++; this.tries = 0; this.fresh(); this.store(); }
  step() {
    const at = world.loc(truck.ch.p[0], truck.ch.p[2]), S = at.s, o = this.now; if (o) {
      const v = S - o.z0, u = at.u * o.m; MARKS.forEach((m, i) => { if (this.lv < m && v >= m) this.at[i] = u > .1 ? 1 : 0; }); this.lv = v;
      // fallen off a bridge or slipped below the shelf: no trophy, unless the driver backs up and has another go
      if (v < 1.1) this.fell = false; else if (!this.fell && this.at[0] === 1 && !world.hard(o, v, u, truck.ch.p[1])) { this.fell = true; note('Off the hard line. Back up to try again'); }
      if (v > LEN - .1) this.past(o, !this.fell && this.at.every(q => q === 1), v);
    } else if (!this.done && S > world.end + DONE) this.finish();
    const q = this.now, s = [this.j, this.done].join(); if (s !== this.shown) { this.shown = s; const k = q && trophyOf(q); $('plate').className = q ? '' : 'u'; $('mini').innerHTML = q ? badge(k, save.tro[k] || 0) : ''; $('what').textContent = q ? q.name : 'On to the flag'; $('count').textContent = q ? this.tally() : 'Last stretch'; }
  }
  tally() { return `${this.j + 1} of ${COUNT}`; }
  /** the hard side is behind the truck: a trophy, the first time */
  prize(o) { const k = trophyOf(o); this.got[this.j] = 2; if (save.tro[k]) { snd.good(this.j + 1); return false; } save.tro[k] = 1; this.won.push(k); won(k); snd.trophy(); return true; }
  past(o, hard) { if (hard) { if (!this.prize(o)) note(o.name + ' done, the hard side'); } else { this.got[this.j] = 1; snd.good(0); note(o.name + ' done, the easy side'); } this.on(); }
  finish() {
    this.done = true; const n = k => this.got.filter(k).length, new9 = [...new Set(this.won)], left = TROPHIES.length - have(); this.store(); paused = true; letGo(); snd.quiet(); snd.home();
    sheet('done', 'Trail done', `<p class="big"><b>${n(x => x > 1)}</b> on the hard side, <b>${n(x => x === 1)}</b> on the easy side${n(x => !x) ? `, <b>${n(x => !x)}</b> skipped` : ''}</p>${new9.length ? `<div class="case won${new9.length > 6 ? ' many' : ''}">${new9.map(t => `<div>${badge(t, save.tro[t])}<span>${trophyName(t)}</span></div>`).join('')}</div>` : ''}<p>${left ? `${left} ${left > 1 ? 'trophies' : 'trophy'} still out there.` : 'Every trophy is yours.'}</p><div class="acts"><button id="dN" class="main">New trail</button><button id="dA">This one again</button><button id="dT">Trophies</button><button id="dM">Menu</button></div>`); const back = () => { this.done = false; this.finish(); }; on('dN', () => { sheet(null); drive('new'); }); on('dA', () => setOff()); on('dT', () => cabinet(back)); on('dM', menu);
  }
}

/* ---------- a Grit Run: three trucks, hard sides only, and every trail tougher than the last */
const RIG = '<svg viewBox="0 0 66 42" aria-hidden="true"><path class="r1" d="M3 27V15l3.500-1.500L12 4h25l8 9.500L60 16c2 .4 3 1.500 3 3.500V27z"/><path class="r2" d="M14 7.500h7.500v6.500H10zM25 7.500h10.500l5.500 6.500H25z"/><path class="r3" d="M10 1h27v2H10zM60 21h5v5h-5z"/><circle class="r3" cx="16" cy="30" r="10.500"/><circle class="r3" cx="50" cy="30" r="10.500"/><circle class="r4" cx="16" cy="30" r="4.200"/><circle class="r4" cx="50" cy="30" r="4.200"/></svg>', TRUCKS = 3, PURE = 20, some = n => `${n} truck${n === 1 ? '' : 's'}`;
class Run extends Trek {
  constructor(s) { super(s); this.lives = s.lives ?? TRUCKS; this.leg = s.leg || 0; this.n = s.n || 0; this.asked = 0; this.was = s.was ?? (save.grit?.best || 0); this.draw(); }
  save() { return { grit: 1, j: this.j, got: this.got, won: this.won, lives: this.lives, leg: this.leg, n: this.n, was: this.was }; }
  /** the best is kept as the run goes, so closing the page cannot lose it */
  store() { const g = save.grit ||= { best: 0, runs: 0 }; g.best = Math.max(g.best, this.n); keep(); }
  draw(hit) { $('lives').innerHTML = Array.from({ length: TRUCKS }, (_, i) => `<i class="${i < this.lives ? '' : 'out'}${hit && i === this.lives ? ' hit' : ''}">${RIG}</i>`).join(''); $('lives').setAttribute('aria-label', some(this.lives) + ' left'); }
  tally() { return `${this.n} cleared`; }
  /** a slip of the finger should not cost a truck, so the button has to be meant */
  reset() { const t = performance.now(); if (t - this.asked < 3000) this.lose('Truck reset'); else { this.asked = t; note(document.body.classList.contains('touch') ? 'Tap Reset again to give up a truck' : 'Press R again to give up a truck'); } }
  gone() { this.lose('Off the trail'); }
  tip() { this.lose('Rolled over'); }
  back() { this.place(); }
  lose(why) { if (this.done) return; this.asked = 0; this.lives--; this.draw(true); if (!this.lives) { this.over(); return; } snd.good(0); this.place(); note(`${why}. ${some(this.lives)} left`, 1); }
  past(o, hard, v) {
    if (!hard) { if (!this.wrong) { this.wrong = true; note('That was not the hard side. Back up and try again', 1); } return; }
    this.n++; const new9 = this.prize(o); if (!new9) note(o.name + ' cleared'); this.on();
    if (this.n >= PURE && !save.tro.grit) { save.tro.grit = 1; this.won.push('grit'); keep(); setTimeout(() => { won('grit'); snd.trophy(); }, new9 ? 4300 : 900); }
  }
  fresh() { super.fresh(); this.wrong = false; }
  step() { super.step(); if (this.wrong && this.lv < 1) this.wrong = false; }
  finish() {
    this.done = true; paused = true; letGo(); snd.quiet(); snd.home(); this.store();
    sheet('done', 'Trail cleared', `<p class="big"><b>${this.n}</b> cleared so far, with <b>${some(this.lives)}</b> left</p><p>The next trail is ${this.leg < GRIT.length - 1 ? 'tougher' : 'as tough as they come'}.</p><div class="acts"><button id="dN" class="main">Next trail</button><button id="dE">End this run</button></div>`);
    on('dN', () => leg({ ...this.save(), j: 0, got: [], leg: this.leg + 1 })); on('dE', () => this.over());
  }
  over() {
    this.done = true; paused = true; letGo(); snd.quiet(); this.n > this.was ? snd.trophy() : snd.home(); this.store(); save.grit.runs++; keep(); const new9 = [...new Set(this.won)], best = this.n > this.was;
    sheet('done', best ? 'New best!' : 'Run over', `<p class="big"><b>${this.n}</b> cleared${best ? this.was ? `, up from <b>${this.was}</b>` : '' : `. Your best is <b>${this.was}</b>`}</p>${new9.length ? `<div class="case won${new9.length > 6 ? ' many' : ''}">${new9.map(t => `<div>${badge(t, 1)}<span>${trophyName(t)}</span></div>`).join('')}</div>` : ''}<div class="acts"><button id="dN" class="main">New run</button><button id="dM">Menu</button></div>`);
    on('dN', () => leg({ grit: 1 })); on('dM', menu);
  }
}
/* ---------- a Time Trial: one long course a map, two seconds for every flag touched, and the best run as a ghost */
const clock = t => { t = Math.round(t * 10) / 10; return `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}`; }, gap = d => `${d < 0 ? '-' : '+'}${Math.abs(d).toFixed(1)} s`;
/** a time counts only for the course it was driven on, so moving a gate starts that map afresh */
const mapKey = id => { let h = 7; for (const c of JSON.stringify(COURSES[id].gates)) h = (h * 31 + c.charCodeAt(0)) % 999983; return h; }, bestOf = id => save.times?.[id]?.key === mapKey(id) ? save.times[id] : null;
const NEXT = '<svg id="way" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27"/><path d="M28 9 44 41 28 33 12 41z"/></svg>';
class Race {
  constructor() { this.run = new Trial(COURSES[world.id]); this.best = bestOf(world.id); this.pale = null; if (this.best) try { this.pale = unpack(localStorage.getItem('gritGhost.' + world.id) || ''); } catch (e) { } if (!this.pale?.length) this.pale = null; props.race(this.run); $('plate').className = ''; $('mini').innerHTML = NEXT; $('split').className = ''; this.shown = ''; }
  save() { return { time: 1 }; }
  /** back to the last gate, with the clock still running. Before the first gate it is simply a new start. */
  reset() { const r = this.run; if (r.next < 2) { setOff({ time: 1 }); return; } const [x, z, h] = r.c.gates[r.next - 1]; put(x, world.height(x, z) + .3, z, h * Math.PI / 180); IN.th = IN.st = 0; C.snap = 1; r.was = null; note(`Back to gate ${r.next - 1}`); }
  gone() { this.reset(); }
  back() { this.reset(); }
  step(dt) {
    const r = this.run; r.step(truck, dt); for (const [e, x] of r.ev.splice(0)) {
      if (e === 'touch') { snd.hit('snap', .5, .8); snd.hit('plank', .25, 1.2); note(`Flag touched, +${FLAG} s`); }
      else if (e === 'gate' && r.state !== 'done') { props.mark(r); snd.tune(x ? [7, 12] : [12], .08, .3); const b = this.best?.splits?.[x]; if (x && b) { const d = r.splits[x] - b; $('split').textContent = gap(d); $('split').className = 'on ' + (d < 0 ? 'up' : 'down'); clearTimeout(this.wait); this.wait = setTimeout(() => $('split').className = '', 2600); } }
      else if (e === 'done') { this.finish(); return; }
    }
    if (this.pale && save.ghost === 'on' && r.state === 'run') { const g = poseAt(this.pale, r.t), p = truck.ch.p; props.pose(g, Math.hypot(g[0] - p[0], g[1] - p[1], g[2] - p[2])); } else props.pose(null);
    const g = r.c.gates[r.next], p = truck.ch.p, turn = Math.atan2(g[0] - p[0], g[1] - p[2]) - Math.atan2(p[0] - C.p.x, p[2] - C.p.z); $('way').style.transform = `rotate(${(-turn * 57.2958).toFixed(1)}deg)`;
    const n = r.c.gates.length - 1, s = clock(r.total), k = r.next < 1 ? `${n - 1} gates` : r.next < n ? `Gate ${r.next} of ${n - 1}` : 'To the finish'; if (s + k !== this.shown) { this.shown = s + k; $('what').textContent = s; $('count').textContent = k; }
  }
  finish() {
    const r = this.run, id = world.id, old = this.best, t = r.total, best = !old || t < old.total, n = r.hit.size; paused = true; letGo(); snd.quiet(); best ? snd.trophy() : snd.home(); props.pose(null);
    if (best) { (save.times ||= {})[id] = { key: mapKey(id), total: +t.toFixed(2), splits: r.splits.map(v => +v.toFixed(2)) }; keep(); try { localStorage.setItem('gritGhost.' + id, pack(r.rec)); } catch (e) { } }
    sheet('done', best && old ? 'New best!' : 'Finished', `<p class="big"><b>${clock(t)}</b></p><p>${n ? `${clock(r.t)} on the clock, and ${n * FLAG} s for ${n} flag${n > 1 ? 's' : ''} touched. ` : 'No flags touched. '}${old ? best ? `That is ${(old.total - t).toFixed(1)} s off your old best.` : `Your best is ${clock(old.total)}, ${(t - old.total).toFixed(1)} s faster.` : 'That is the time to beat, and its ghost will be waiting.'}</p><div class="acts"><button id="dN" class="main">Go again</button><button id="dW">Another map</button><button id="dF">Drive without the clock</button><button id="dM">Menu</button></div>`);
    on('dN', () => setOff({ time: 1 })); on('dW', () => { menu(); where(); }); on('dF', begin); on('dM', menu);
  }
}
/** lay out the next trail of a run and set off on it */
async function leg(s) { const L = GRIT[Math.min(s.leg || 0, GRIT.length - 1)], was = save.grit?.dealt || [], free = L.filter(c => !was.includes(c[0])), card = (free.length ? free : L)[Math.random() * (free.length || L.length) | 0]; (save.grit ||= { best: 0, runs: 0 }).dealt = [card[0], ...was].slice(0, 9); keep(); sheet(null); try { await go('trail', card); setOff(s); } catch (e) { err(e); } }
function setOff(s) { begin(); if (s?.time) { trek = new Race(); document.body.classList.add('trek', 'time'); trek.step(0); note('The clock starts when you do', 1); return; } world.used = 1; trek = s?.grit ? new Run(s) : new Trek(s); document.body.classList.add('trek'); document.body.classList.toggle('grit', !!s?.grit); if (s?.grit) { world.tidy(); if (s.j) trek.place(); note(s.leg ? 'A new trail, a little tougher' : 'Three trucks. A reset or a rollover costs one', 1); return; } world.tidy(); if (s) trek.place(); note(s ? 'Where you left off' : 'The ribbons mark the hard side', 1); }
function begin() { $('load').className = 'gone'; sheet(null); started = true; paused = false; trek = null; props.race(null); document.body.classList.remove('trek', 'grit', 'time'); snd.amb = kit.amb; snd.level = world.water; C.yaw = C.behind ? 0 : .42; C.pit = C.behind ? .34 : .40; C.zoom = clamp1(+save.zoom || 1, .3, 2.2); C.idle = 9; C.snap = 1; document.body.classList.add('play'); document.activeElement?.blur(); spawn(); letGo(); over = 0; hud(true); }

/* ---------- cameras */
const SPOTS = [[0, .05, 0], [.07, .03, .17], [-.07, .03, .17], [.07, .03, -.17], [-.07, .03, -.17], [0, .13, 0]], SP3 = [0, 0, 0], O9 = [0, 0, 1, 0, 1, 0, 0];
/** Does the lie of the land hide the truck from here? */
const hillFrom = (x, y, z) => { const b = truck.ch; let n = 0; for (const l of SPOTS) { b.at(SP3, l); const dx = SP3[0] - x, dy = SP3[1] - y, dz = SP3[2] - z, d = Math.hypot(dx, dy, dz); for (let s = .05; s < d - .15; s += .06) { const k = s / d; if (world.height(x + dx * k, z + dz * k) > y + dy * k + .004) { n++; break; } } } return n > 1; };
/** How much of the truck is behind something solid. */
const hidden = (x, y, z) => { const b = truck.ch; let n = 0; for (const l of SPOTS) { b.at(SP3, l); const dx = SP3[0] - x, dy = SP3[1] - y, dz = SP3[2] - z, d = Math.hypot(dx, dy, dz); for (let s = .04; s < d - .20; s += .04) { const k = s / d; world.query(x + dx * k, y + dy * k, z + dz * k, O9); if (O9[0] > .004) { n++; break; } } } return n / SPOTS.length; };
const VA = new THREE.Vector3(), VB = new THREE.Vector3(), O6 = [0, 0, 1, 0, 1, 0]; let heading = 0, tripod = null;
function above(p, m) { const R = kit.room; if (R) { p.x = clamp1(p.x, -R.x + .06, R.x - .06); p.z = clamp1(p.z, -R.z + .06, R.z - .06); p.y = Math.min(p.y, 2.9); } for (let i = 0; i < 14; i++) { world.query(p.x, p.y - m, p.z, O6); if (O6[0] <= 0) break; p.y += Math.max(.012, O6[0] * .6); } }
function camera(dt, snap) {
  const b = truck.ch, P = VA.set(b.p[0], b.p[1] + .035, b.p[2]); const h = Math.atan2(b.R[2], b.R[8]), sp = Math.hypot(...b.v); const tail = C.behind && started && C.mode < 2; heading += Math.atan2(Math.sin(h - heading), Math.cos(h - heading)) * (snap || C.snap ? 1 : 1 - Math.exp(-dt * (tail ? 2.6 : .6 + sp * 1.6))); C.idle += dt; if (tail && !drag) { const k = C.snap ? 1 : 1 - Math.exp(-dt * 6); C.yaw -= Math.atan2(Math.sin(C.yaw), Math.cos(C.yaw)) * k; C.pit += ((C.mode ? .13 : .34) - C.pit) * k * .7; } else if (!drag && C.idle > 4 && sp > .05 && C.mode < 2) { const k = 1 - Math.exp(-dt * .7); C.yaw += Math.atan2(Math.sin(.42 - C.yaw), Math.cos(.42 - C.yaw)) * k; C.pit += ((C.mode ? .13 : .40) - C.pit) * k; }
  const pi = world.pipe, tw = pi && started && C.mode < 2 ? clamp1((.95 - Math.abs((P.x - pi.x) * pi.ys + (P.z - pi.z) * pi.yc)) / .35, 0, 1) * clamp1((.34 - Math.abs((P.x - pi.x) * pi.yc - (P.z - pi.z) * pi.ys)) / .08, 0, 1) * (P.y < pi.y + .12 ? 1 : 0) : 0; C.tn = (C.tn || 0) + (tw - (C.tn || 0)) * (snap ? 1 : 1 - Math.exp(-dt * 5)); const yw = C.yaw * (1 - C.tn), pt = C.pit * (1 - C.tn) + .07 * C.tn;
  if (!started) { tm += dt; heading = .1; C.yaw = 2.75 + Math.sin(tm * .07) * .5; C.pit = .16; } const D = (!started ? 1.15 : C.mode === 1 ? 1.25 : 2.0) * (started ? C.zoom : 1) * (innerWidth < innerHeight ? 1.12 : 1);
  let want = VB, fov = innerWidth < innerHeight ? 54 : 38; if (C.mode < 2 || !started) { const k0 = started ? yw : C.yaw, k1 = started ? pt : C.pit, a = heading + Math.PI + k0; let up = 0; const place = () => { const q = Math.min(1.45, k1 + up); want.set(P.x + Math.sin(a) * Math.cos(q) * D, P.y + Math.sin(q) * D, P.z + Math.cos(a) * Math.cos(q) * D); above(want, .045); }; if (started) { place(); while (up < 1.1 && hillFrom(want.x, want.y, want.z)) { up += .07; place(); } C.lift += (up - C.lift) * (snap || C.snap ? 1 : 1 - Math.exp(-dt * (up > C.lift ? 6 : 1.2))); up = C.lift; } place(); const k = snap || C.snap ? 1 : 1 - Math.exp(-dt * 7); C.p.lerp(want, k); above(C.p, .035); C.t.lerp(P, snap || C.snap ? 1 : 1 - Math.exp(-dt * 12)); tripod = null; }
  else if (C.mode === 2) { C.blind = (C.blind || 0) + (tripod && hidden(tripod.x, tripod.y, tripod.z) > .5 ? dt : -(C.blind || 0)); if (!tripod || tripod.distanceTo(P) > 3.8 * C.zoom || C.blind > .8 || C.snap) { C.blind = 0; let best = null, bs = 9; for (let i = 0; i < 14 && bs > 0; i++) { const s = Math.random() < .5 ? 1 : -1, a = h + s * (.4 + Math.random() * .9), r = 2.3 * C.zoom * (.8 + Math.random() * .4), q = new THREE.Vector3(P.x + Math.sin(a) * r, P.y + .16, P.z + Math.cos(a) * r); q.y = Math.max(q.y, world.height(q.x, q.z) + .14 + i * .05); above(q, .06); const v = hidden(q.x, q.y, q.z); if (v < bs) { bs = v; best = q; } } tripod = best; } C.p.copy(tripod); C.t.lerp(P, C.snap ? 1 : 1 - Math.exp(-dt * 9)); fov *= .82; }
  else { const q = [0, 0, 0]; b.at(q, [0, .118, .038]); C.p.fromArray(q); b.at(q, [Math.sin(-C.yaw + .42) * -.6, .10 - (C.pit - .3) * .5, .7]); C.t.fromArray(q); fov = 62; }
  truckAt.value.copy(P); { const R = truck.ch.R; truckUp.value.set(R[1], R[4], R[7]); } { const b = started && C.mode !== 3 && hidden(C.p.x, C.p.y, C.p.z) > .15 ? 1 : 0; solidK.value += (b - solidK.value) * (C.snap ? 1 : 1 - Math.exp(-dt * (b ? 9 : 4))); thinK.value = started && C.mode !== 3 ? 1 : 0; } C.snap = 0; { const W = innerWidth, H = innerHeight, k = [started, W, H].join(); if (C.off !== k) { C.off = k; started ? cam.clearViewOffset() : W > H * 1.15 ? cam.setViewOffset(W, H, -W * .21, 0, W, H) : cam.setViewOffset(W, H, 0, H * .30, W, H); } } cam.position.copy(C.p); cam.up.set(0, 1, 0); if (C.mode === 3 && started) cam.up.set(b.R[1], b.R[4], b.R[7]); cam.lookAt(C.t); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } rig.shell.visible = !(C.mode === 3 && started) || true; const d = C.p.distanceTo(P); focus.value = C.mode === 3 ? 1.1 : d; range.value = C.mode === 3 ? 2.5 : .34 + d * .42; blurK.value = C.mode === 3 ? .5 : 1.0;
}

/* ---------- gauges */
let hs = ''; function hud(f) {
  const s = [truck.gear, ...truck.locked, lamps, C.behind, C.mode].join(); if (s === hs && !f) return; hs = s;
  const g = (a, on) => { const e = document.querySelector(`[data-a=${a}]`); e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); }; $('gearT').textContent = truck.gear === 'low' ? 'LO' : 'HI'; g('gear', truck.gear === 'low'); g('lockF', truck.locked[0]); g('lockR', truck.locked[1]); g('lamp', lamps); g('behind', C.behind && C.mode < 2);
}

let last = 0, slowN = 0, fn = 0, ft = 0, over = 0; export const stat = { ms: 0, load: '', err: '' }; for (const t of ['error', 'unhandledrejection']) addEventListener(t, e => { stat.err ||= String(e.message || e.reason).slice(0, 160); });
function sim(dt) { acc += dt; let n = 0; while (acc >= STEP && n < 90) { truck.step(); acc -= STEP; n++; } if (n >= 90) acc = 0; }
const stuck = { p: null, t: 0, wait: 0 }, mudWant = new THREE.Color(); 
function tick(dt) {
  if (started) {
    input(dt); sim(dt); const p = truck.ch.p, tap = document.body.classList.contains('touch') ? 'Tap Reset' : 'Press R';
    if (Math.abs(truck.in.throttle) > .3 && !(truck.locked[0] && truck.locked[1])) { if (!stuck.p || Math.hypot(p[0] - stuck.p[0], p[2] - stuck.p[2]) > .06) { stuck.p = [...p]; stuck.t = 0; } else if ((stuck.t += dt) > 2.4 && stuck.wait <= 0) { stuck.t = 0; stuck.wait = 45; note(document.body.classList.contains('touch') ? 'Stuck? Lock the axles with the two lowest buttons' : 'Stuck? Lock the axles with 1 and 2', 1); } } else stuck.p = null; stuck.wait -= dt;
    if (truck.ch.R[4] < .1 && Math.hypot(...truck.ch.v) < .05) { if ((over += dt) > 1.2) { over = -6; if (trek?.tip) { over = 0; trek.tip(); } else note(trek?.run ? tap + ' to go back to the last gate' : trek ? tap + ' to try this one again' : tap + ' to put it back on its wheels'); } } else if (over > 0) over = 0;
    if (lost(p)) { if (trek) trek.gone(); else { spawn(); note('Back to the start'); } C.snap = 1; }
    if (Math.min(...truck.wheels.map(w => w.c[1])) - .058 < world.water) rig.mud.value = Math.max(.02, rig.mud.value - dt * .004 * Math.abs(truck.spin)); else rig.mud.value = Math.min(1, rig.mud.value + dt * .0016 * Math.abs(truck.spin));
    if (kit.mudBy) { let n = 0, a = 0, b = 0, c = 0; for (const w of truck.wheels) { const sn = w.kind === 8 || w.kind === 14, m = w.load > .3 && !sn && w.kind !== 9 && kit.mudBy[w.kind]; if (w.load > .3) rig.frost.value = clamp1(rig.frost.value + (sn ? .0022 : -.004) * dt * Math.abs(truck.spin), 0, .8); if (m) { n++; a += m[0]; b += m[1]; c += m[2]; } } if (n) rig.mudC.value.lerp(mudWant.setRGB(a / n, b / n, c / n), 1 - Math.exp(-dt * .055 * Math.abs(truck.spin))); } // tires pick up what they roll in, a turn at a time
  } else sim(Math.min(dt, .02));
  rig.update(); if (started) trek?.step(dt); if (kit.follow) { const n = kit.follow(truck.ch.p, 1); hzC.value.setRGB(...n.haze); hzK.value = n.hazeK; renderer.toneMappingExposure = n.exposure; props.near(truck.ch.p[0], truck.ch.p[2]); if (!started) rig.mudC.value.setRGB(...kit.mudBy[1]); }
  props.update(dt, started ? C.p : null); if (!started) props.archK.value = 1; camera(dt); bitsStep(dt); if (started && !paused) { hud(); snd.level = world.water; snd.update(truck, dt, world.id === 'wood' ? streamD(cam.position.x, cam.position.z) : kit.stream ? kit.stream(cam.position.x, cam.position.z) : 9, world.around, world.night && scene.environmentIntensity < .3); }
}
function loop(t) {
  foils(t);
  if (busy) { last = t; return; } const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (paused) { pipe.render(); return; } tick(dt); pipe.render(); fn++; ft += dt; if (fn < 50) return; stat.ms = ft / fn * 1000; fn = 0; ft = 0; $('fps').innerText = `${Math.round(1000 / stat.ms)} frames a second, ${renderer.domElement.width} x ${renderer.domElement.height}, ${renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'}\nLoading: ${stat.load}\nErrors: ${stat.err || 'none'}`;
  if (started && !document.hidden) { if (stat.ms > (coarse ? 21 : 24) && (size.k || 1) > .55) { if (++slowN > 1) { size.k = (size.k || 1) * .84; size(); slowN = 0; } } else slowN = 0; } // keep it smooth before keeping it sharp
}
window.__c = { see: { solidK, thinK }, get rigRoot() { return rig.root; }, get rig() { return rig; }, get truck() { return truck; }, get world() { return world; }, get renderer() { return renderer; }, get scene() { return scene; }, get C() { return C; }, get IN() { return IN; }, PAD, keys, tick, act, right, stat, Q, size, draw: () => pipe.render(), get cam() { return cam; }, begin, get props() { return props; }, menu, pause, resume, settings, credits, cabinet, JOY, save, setOff, drive, put, snd, get trek() { return trek; }, go, get kit() { return kit; }, get busy() { return busy; }, get paused() { return paused; }, note };
init().catch(err);
