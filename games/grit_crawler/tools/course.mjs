/**
 * Drives the Time Trials courses with the game's own code, to check that every gate can be reached and passed.
 *
 *   node course.mjs                    every course, a few speeds
 *   node course.mjs --map wood         one map
 *   node course.mjs --from 5           start at a gate, to look at one place
 *   node course.mjs --log              where the truck was, twice a second
 *
 * The driver plans the easiest way between gates over a height map, so a course it finishes is possible, not fast.
 */
import fs from 'node:fs';
// The same copies of the code that the game's own files ask for. Without the version there would be two of each, and the rocks would land elsewhere.
const src = async name => import(`../src/${name}.js${fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/\?v=\w+/)[0]}`);
const { World } = await src('world');
const { Truck } = await src('physics');
const { COURSES, START, FERRY } = await src('maps');
const { loosen } = await src('loose');
const { Trial, pack, unpack, poseAt, posts } = await src('trial');

const args = process.argv.slice(2);
const opt = (name, or) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1] ?? ''; };
const file = name => { const b = fs.readFileSync(new URL('../' + name, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
const CELL = .05, X = 7.5, Z = 6.5, NX = Math.round(2 * X / CELL), NZ = Math.round(2 * Z / CELL);
const FRAME = .02, STEPS = 24; // 24 physics steps in every 1/50 s
/** Spots the driver has to go through on the way to a gate, where the cheapest way is not the one meant. */
const VIA = { garden: { 21: [[5.35, 4.55]], 22: [[6.32, .7], [4.0, -2.0]] }, wood: { 19: [[-2.2, 1.35]], 20: [[-2.2, -1.3]] }, canyon: { 2: [[3.0, -.65], [3.0, .2]], 3: [[2.95, .95], [2.75, 1.4], [2.2, 1.9], [1.5, 2.15]], 4: [[.65, 2.42], [.3, 2.55], [-.1, 2.70], [-.6, 2.88]], 5: [[-1.7, 3.18], [-2.3, 3.28], [-2.7, 3.3]], 11: [[3.75, -5.0], [4.25, -4.92], [4.52, -4.62], [4.60, -4.25], [4.62, -3.8], [4.80, -3.45], [5.32, -3.05]], 15: [[.95, 3.95]], 16: [[-.9, 1.5], [-.92, .9]], 17: [[-.9, -.15], [-.9, -1.0]] } };
/** Narrow things to keep to the middle of, from one end to the other: x, z, x, z, and how far out to stay away from the edge. */
const LANES = {
  wood: [[-2.2, -1.35, -2.2, 1.35, .30], [-1.65, -1.626, -.42, -1.955, .34], [1.55, -1.77, 2.85, -.50, .30], [-1.6, -2.70, -3.2, -2.70, .24]],
  canyon: [[1.0, 2.3, .3, 2.55, .3], [.3, 2.55, -1.2, 3.1, .3], [-1.2, 3.1, -2.3, 3.28, .3], [-2.3, 3.28, -3.1, 3.3, .3], [-3.5, 1.3, -3.8, 0, .02], [-3.8, 0, -3.42, -1, .02], [-3.42, -1, -3.62, -2.1, .02],
    [-2.9, -4.94, -1.5, -4.98, .24], [-1.5, -4.98, 0, -4.97, .24], [5.3, -.65, 5.3, .95, .26]],
  beach: [[2.6, -2.7, 2.6, 1.7, .36], [-.65, 1.45, -.85, -.25, .28], [-4.2, 1.75, -3.1, 1.75, .30]],
  garden: [[3.0, -1.7, 3.0, 1.0, .30], [4.95, -.95, 4.95, 2.75, .30], [3.25, 3.55, .15, 3.55, .24]],
  shop: [[3.9, -2.15, 3.9, 2.9, .30], [-4.2, -.1, -4.2, 3.1, .36], [-2.75, 3.7, -1.2, 3.7, .34], [2.7, 3.66, .5, 3.66, .2], [-4.2, -2.0, -4.2, -.5, .2], [-.89, -1.38, -1.61, .16, .20], [2.45, -.64, .3, -1.83, .22]],
};

/** Gates where the truck is meant to go over something, by number. */
const OVER = { wood: [2, 6, 15, 17, 19, 20], canyon: [2, 6, 10, 11, 12, 13, 15, 16], beach: [3, 9, 14], garden: [3, 4, 5, 9, 18], shop: [4, 6, 7, 8, 9, 10, 13, 17] };
/** Gates with something 15 cm tall in the way, leaving less than a truck's width to pass beside it. */
function blocked(world, course) {
  const o = [0, 0, 1, 0, 1, 0, 0, null], tall = (x, z) => { const g = world.height(x, z); for (let y = g + .7; y > g + .15; y -= .01) { world.query(x, y, z, o); if (o[0] > 0) return true; } return false; }; world.around = world.mov;
  return course.gates.map(([x, z, h], i) => { const S = Math.sin(h * RAD), C = Math.cos(h * RAD); for (let f = -.65; f < .66; f += .05) { let free = 0, most = 0; for (let s = -.28; s < .29; s += .04) { free = tall(x + S * f + C * s, z + C * f - S * s) ? 0 : free + .04; most = Math.max(most, free); } if (most < .30) return i; } return 0; }).filter(i => i && i < course.gates.length - 1 && !OVER[course.id]?.includes(i));
}

/** How hard each spot is to cross: 1 is flat ground, hundreds is a wall. */
function survey(world, course) {
  const top = new Float32Array(NX * NZ), cost = new Float32Array(NX * NZ).fill(1e6), o = [0, 0, 1, 0, 1, 0];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = i * CELL - X, z = j * CELL - Z, g = world.height(x, z); let y = g;
    for (let t = g + 1.1; t > g; t -= .012) { world.query(x, t, z, o); if (o[0] > 0) { y = t; break; } }
    top[j * NX + i] = y;
  }
  for (let j = 3; j < NZ - 3; j++) for (let i = 3; i < NX - 3; i++) {
    const k = j * NX + i; let m = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) for (const n of [1, NX]) m = Math.max(m, Math.abs(top[k + b * NX + a] - top[k + b * NX + a + n]));
    cost[k] = 1 + m * 28 + (m > .075 ? 25 : 0) + (m > .13 ? 400 : 0);
  }
  for (const [a, b, c, d, wide] of [[0, -4.2, 0, -2.7, .36], ...LANES[course.id]]) {
    const L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L;
    for (let k = 0; k < cost.length; k++) { const x = k % NX * CELL - X - a, z = (k / NX | 0) * CELL - Z - b, l = x * u + z * v, q = Math.abs(x * v - z * u); if (l > 0 && l < L && q < wide) cost[k] = q < .045 ? 1 : l > .2 && l < L - .2 ? 900 : 30; }
  }
  // keep clear of the flags
  for (const p of posts(course)) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    const a = Math.round((p.x + X) / CELL) + i, b = Math.round((p.z + Z) / CELL) + j, d = Math.hypot(i, j) * CELL; if (d < .19) cost[b * NX + a] += 60;
  }
  return cost;
}

/** The cheapest way between two spots. */
function route(cost, x0, z0, x1, z1) {
  const at = (x, z) => Math.round((z + Z) / CELL) * NX + Math.round((x + X) / CELL), from = at(x0, z0), to = at(x1, z1), best = new Float64Array(NX * NZ).fill(1e9), prev = new Int32Array(NX * NZ).fill(-1), heap = [];
  const push = v => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
  best[from] = 0; push([0, from]);
  while (heap.length) {
    const [c, k] = pop(); if (c > best[k]) continue; if (k === to) break;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = k + b * NX + a; if (!(cost[n] < 1e6)) continue; const v = c + cost[n] * (a && b ? 1.414 : 1); if (v < best[n]) { best[n] = v; prev[n] = k; push([v, n]); } }
  }
  const p = []; for (let k = to; k >= 0; k = prev[k]) p.push([k % NX * CELL - X, (k / NX | 0) * CELL - Z]);
  return { cost: best[to], points: p.reverse() };
}

function drive(world, course, cost, throttle, from = 0) {
  const gates = course.gates, truck = new Truck(world, { grip: 1.25 }), run = new Trial(course); run.world = world;
  const [sx, sz, sh] = from ? [gates[from - 1][0], gates[from - 1][1], gates[from - 1][2] * RAD] : START;
  truck.locked = [false, false]; truck.reset(sx, world.height(sx, sz) + .13, sz, sh); for (let i = 0; i < 900; i++) truck.step(); run.next = from;
  const way = []; let px = sx, pz = sz;
  for (let i = from; i < gates.length; i++) {
    let [x, z, h, w] = gates[i]; const s = Math.sin(h * RAD), c = Math.cos(h * RAD); if (w > 1) { x += c * .5; z -= s * .5; } const a = [x - s * .36, z - c * .36], b = [x + s * .28, z + c * .28];
    const stops = [...(VIA[course.id]?.[i] || []), a]; for (const q of stops) { const r = route(cost, px, pz, q[0], q[1]); if (r.cost > 400) console.log(`   on the way to gate ${i}: hard going (${r.cost.toFixed(0)})`); for (let k = 3; k < r.points.length; k += 4) way.push(r.points[k]); way.push(q);[px, pz] = q; }
    way.push([x, z, i], b);[px, pz] = b;
  }
  let k = 0, time = 0, back = 0, reverses = 0, still = 0, tries = 0, mark = [...truck.ch.p], log = [], lean = 0, ride = 0;
  while (time < 420 && run.state !== 'done') {
    const p = truck.ch.p, R = truck.ch.R, d = q => Math.hypot(way[q][0] - p[0], way[q][1] - p[2]);
    while (k < way.length - 1 && d(k) < .17) k++;
    while (k < way.length - 1 && way[k][2] === undefined && d(k) < .5 && (way[k][0] - p[0]) * R[2] + (way[k][1] - p[2]) * R[8] < 0) k++;
    const turn = Math.atan2(way[k][0] - p[0], way[k][1] - p[2]) - Math.atan2(R[2], R[8]), e = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (back > 0) { back -= FRAME; truck.in.throttle = -.6; truck.in.steer = clamp(-e * 2); }
    else {
      if (Math.abs(e) > 2.1) { back = .9; reverses++; }
      truck.in.steer = clamp(e * 2.4);
      truck.in.throttle = clamp(throttle * (1 - Math.min(.45, Math.abs(R[3]) * 1.3)) * (1 - .25 * Math.min(1, Math.abs(e))) + (still > .8 ? .4 : 0) + Math.max(0, R[5]) * .8 - Math.max(0, -R[5]) * .7, .06, 1);
    }
    if (course.id === 'shop') { // the trolley: on at full speed, brake early, and let it carry the truck across
      const S = Math.sin(FERRY.yaw), C = Math.cos(FERRY.yaw), a = p[0] - FERRY.x, b = p[2] - FERRY.z, on = a * S + b * C, off = a * C - b * S;
      if (on < -1.3 || on > 1 || Math.abs(off) > .3) ride = 0; else if (R[2] * S + R[8] * C > .8 && back <= 0) { if (on < -.2 && !ride) truck.in.throttle = 1; else if (ride < 1.3) { ride += FRAME; truck.in.throttle = 0; still = 0; } }
    }
    truck.locked[0] = truck.locked[1] = still > .6 || (truck.locked[1] && Math.abs(e) < .5 && Math.abs(R[5]) > .12); // locked axles climb better but turn wide
    for (let i = 0; i < STEPS; i++) truck.step(); time += FRAME; run.step(truck, FRAME); lean = Math.max(lean, Math.acos(clamp(R[4])) / RAD);
    if (Math.round(time / FRAME) % 25 === 0) log.push(`${time.toFixed(1)} s  gate ${run.next}  at ${p.map(v => v.toFixed(2)).join(' ')}  tilt ${(Math.acos(clamp(R[4])) / RAD).toFixed(0)}`);
    if (Math.hypot(p[0] - mark[0], p[1] - mark[1], p[2] - mark[2]) > .05) { mark = [...p]; still = 0; } else still += FRAME;
    if (still > 2.2 && back <= 0) { back = 1; reverses++; still = 0; if (++tries > 9) return { ok: false, why: 'stuck', run, time, log, at: p, lean }; }
    if (R[4] < .1) return { ok: false, why: 'rolled', run, time, log, at: p, lean };
  }
  return { ok: run.state === 'done', why: 'too slow', run, time, log, at: truck.ch.p, reverses, lean };
}

if (import.meta.main ?? process.argv[1].endsWith('course.mjs')) {
  let failed = 0; const from = +opt('from', 0);
  for (const [id, course] of Object.entries(COURSES)) {
    if (opt('map') && opt('map') !== id) continue;
    const world = loosen(new World(file(id === 'canyon' || id === 'beach' ? 'shapes2.bin' : 'shapes.bin'), id)), cost = survey(world, course); let ok = 0;
    let long = 0, p = START; for (const g of course.gates) { long += Math.hypot(g[0] - p[0], g[1] - p[1]); p = g; }
    console.log(`${id}: ${course.gates.length - 2} gates, ${long.toFixed(0)} m from gate to gate`); const shut = blocked(world, course); if (shut.length) { failed++; console.log(`  something stands in gate ${shut.join(', ')}`); }
    for (const t of (opt('speed') || '.45,.55,.65').split(',').map(Number)) {
      const r = drive(world, course, cost, t, from); if (r.ok) ok++;
      const g = r.ok ? unpack(pack(r.run.rec)) : 0, e = g && poseAt(g, r.run.t);
      console.log(`  throttle ${t}: ${r.ok ? `done in ${r.run.t.toFixed(0)} s, ${r.run.hit.size} flags touched, ${r.reverses} reverses, most tilt ${r.lean.toFixed(0)}, ghost ${(pack(r.run.rec).length / 1024).toFixed(0)} KB and ${(Math.hypot(e[0] - r.at[0], e[2] - r.at[2]) * 100).toFixed(1)} cm off` : `${r.why} before gate ${r.run.next}, at ${r.at.map(v => v.toFixed(2)).join(' ')}`}`);
      console.log(`    splits ${r.run.splits.map(v => v.toFixed(0)).join(' ')}`); if (args.includes('--log')) console.log(r.log.slice(r.ok ? 0 : -24).join('\n'));
    }
    if (!ok) failed++;
  }
  console.log(failed ? `${failed} could not be finished` : 'Every course can be finished'); process.exit(failed ? 1 : 0);
}
