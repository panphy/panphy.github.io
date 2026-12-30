// Where forces act, starting forces, impacts off the center, connectors with mass and energy
// readings, against textbook results: node --test sandboxes/panphymech/tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.planck = require(path.join(__dirname, '../js/vendor/planck.min.js'));
require(path.join(__dirname, '../js/scene.js'));
require(path.join(__dirname, '../js/physics.js'));
require(path.join(__dirname, 'examples.cjs'));
const { scene: S, physics: P, examples: E } = globalThis.PPM;
const g = 9.81;

function build({ floor = false, gravity = g, ...world } = {}) {
  const scene = S.createScene();
  Object.assign(scene.world, { floor, gravity }, world);
  return scene;
}
function add(scene, kind, x, y, props = {}) {
  const b = Object.assign(S.makeBody(scene, kind, x, y), props);
  scene.bodies.push(b);
  return b;
}
function join(scene, kind, a, la, b, lb, props = {}) {
  const l = Object.assign(S.makeLink(scene, kind, a && a.id, { x: la[0], y: la[1] }, b && b.id, { x: lb[0], y: lb[1] }), props);
  scene.links.push(l);
  return l;
}
function run(sim, seconds, onStep) {
  while (sim.t < seconds - 1e-12) { sim.step(); if (onStep) onStep(sim); }
}
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: ${got}, expected ${want} ± ${tol}`);
const force = (sim, b, label) => sim.forcesOn(b.id).find((f) => f.label === label);
const size = (f) => Math.hypot(f.fx, f.fy);
// The run goes on from its state now, saved and read back, as when it is edited.
function restart(scene, sim) {
  const state = sim.capture(), next = S.parse(S.serialize(scene)).scene;
  next.bodies.forEach((b) => { if (state[b.id]) Object.assign(b, state[b.id]); });
  next.links.forEach((l) => { if (state[l.id]) l.start = state[l.id]; });
  const again = S.parse(S.serialize(next)).scene;
  return { scene: again, sim: P.createSim(again) };
}

// ---------- Where the normal force acts ----------

test('the normal force acts at the center of pressure', () => {
  // On a slope it acts below the center of the box, so that nothing turns it.
  const slope = E.list.find((e) => e.id === 'ramp').build(), block = slope.bodies.find((b) => !b.fixed), sim = P.createSim(slope);
  run(sim, 0.1);
  const p = sim.pose(block.id);
  const torque = sim.forcesOn(block.id).filter((f) => f.label !== 'W').reduce((sum, f) => sum + (f.x - p.x) * f.fy - (f.y - p.y) * f.fx, 0);
  near(torque, 0, 0.01, 'torque of N and friction');
  // Under a load off to one side: (1 kg at 0, 9 kg at 0.4 m) → 0.36 m.
  const loaded = build({ floor: true }), base = add(loaded, 'box', 0, 0.1, { w: 1, h: 0.2, mass: 1, restitution: 0 });
  add(loaded, 'box', 0.4, 0.3, { w: 0.2, h: 0.2, mass: 9, restitution: 0 });
  const still = P.createSim(loaded);
  run(still, 0.5);
  near(still.forcesOn(base.id).find((f) => f.label === 'N' && f.fy > 0).x, 0.36, 0.002, 'N under the load');
  // Braking by friction moves it forward by μh / 2.
  const braking = build({ floor: true, floorFriction: 0.5, floorStaticFriction: 0.5 });
  const box = add(braking, 'box', 0, 0.5, { w: 1, h: 1, vx: 4, friction: 0.5, staticFriction: 0.5, restitution: 0 });
  const slide = P.createSim(braking);
  run(slide, 0.2);
  near(force(slide, box, 'N').x - slide.pose(box.id).x, 0.25, 0.005, 'N ahead of a braking box');
});

// ---------- Impacts ----------

test('a ball that grips as it bounces leaves with the speed and spin of the textbook', () => {
  for (const r of [0.05, 0.1, 0.3]) {
    const scene = build({ floor: true, floorFriction: 1, floorStaticFriction: 1 });
    const ball = add(scene, 'ball', 0, r + 1, { r, vx: 3, friction: 1, staticFriction: 1, restitution: 0.8 });
    const sim = P.createSim(scene);
    const I = sim.bodies.get(ball.id).getInertia() / (ball.mass * r * r);
    run(sim, 2);
    const v = sim.readBody(ball.id);
    near(v.vx, 3 / (1 + I), 0.01, `speed, r = ${r}`);
    near(v.omega * r, -3 / (1 + I), 0.01, `spin, r = ${r}`);
  }
});

test('small balls roll as fast as large ones', () => {
  for (const r of [0.02, 0.2]) {
    const slope = 20 * Math.PI / 180, scene = build();
    add(scene, 'box', 0, 0, { w: 6, h: 0.2, angle: -slope, fixed: true, friction: 1, staticFriction: 1 });
    const d = 0.1 + r, ball = add(scene, 'ball', d * Math.sin(slope), d * Math.cos(slope), { r, friction: 1, staticFriction: 1, restitution: 0 });
    const sim = P.createSim(scene), I = sim.bodies.get(ball.id).getInertia() / (ball.mass * r * r);
    run(sim, 1);
    const want = g * Math.sin(slope) / (1 + I), v = sim.readBody(ball.id);
    near(v.speed, want, 0.005 * want, `speed after 1 s, r = ${r}`);
    near(Math.abs(v.omega * r), v.speed, 0.005 * v.speed, `rolling, r = ${r}`);
  }
});

// The same impact followed through 20,000 small impulses with Coulomb friction, ending at e times
// the approach speed or when e² of the work has been given back.
function followImpact(b, angle, e, mu) {
  const { w: W, h: H, mass: m } = b, I = m * (W * W + H * H) / 12, c = Math.cos(angle), s = Math.sin(angle);
  const [rx, ry] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * W / 2 * c - j * H / 2 * s, i * W / 2 * s + j * H / 2 * c]).sort((p, q) => p[1] - q[1])[0];
  let { vx, vy, omega } = b, taken = 0, back = 0, closing = true;
  const first = vy + omega * rx, dJ = -first * m / 20000, kt = 1 / m + ry * ry / I, kc = -rx * ry / I;
  for (let i = 0; i < 400000; i++) {
    const un = vy + omega * rx, ut = vx - omega * ry;
    if (closing && un >= 0) closing = false;
    if (!closing && (un >= -e * first || back >= -e * e * taken)) break;
    if (closing) taken += un * dJ; else back += un * dJ;
    const f = Math.max(-mu, Math.min(mu, (-ut / dJ - kc) / kt));
    vx += f * dJ / m; vy += dJ / m; omega += (rx - ry * f) * dJ / I;
  }
  return { vx, vy, omega };
}

test('a box bouncing on its corner matches the impact followed bit by bit, and gains no energy', () => {
  for (const [angle, vx, vy, omega, e, mu, w, h] of [
    [0.6, 0, -4, 0, 1, 0.5, 0.5, 0.5], [1, -5, -3, 0, 0.95, 0.5, 0.6, 0.4], [1.2, -6, -4, 1, 0.9, 0.3, 0.8, 0.3],
    [0.5, 4, -3, -1, 1, 0.2, 0.5, 0.3], [0.9, 0.5, -5, 0, 0.8, 0.1, 0.9, 0.2], [0.3, -4, -4, 2, 0.7, 0.8, 0.4, 0.6]
  ]) {
    const scene = build({ floor: true, gravity: 0, floorFriction: mu, floorStaticFriction: mu });
    const box = add(scene, 'box', 0, 0, { w, h, angle, vx, vy, omega, mass: 1, friction: mu, staticFriction: mu, restitution: e });
    box.y = 0.002 - Math.min(...S.vertices(box).map((v) => S.toWorld(box, v).y));
    const sim = P.createSim(scene), before = sim.readBody(box.id).KE;
    let at = angle, hit = false;
    while (!hit && sim.t < 0.1) { at = sim.pose(box.id).angle; sim.step(); hit = !!force(sim, box, 'N'); }
    assert.ok(hit);
    const got = sim.readBody(box.id), want = followImpact(box, at, e, mu), tol = 0.05 * Math.hypot(vx, vy), what = `tilt ${angle}, e ${e}, μ ${mu}`;
    near(got.vx, want.vx, tol, `vx, ${what}`);
    near(got.vy, want.vy, tol, `vy, ${what}`);
    near(got.omega * Math.max(w, h) / 2, want.omega * Math.max(w, h) / 2, tol, `spin, ${what}`);
    assert.ok(got.KE <= before * 1.0005, `${what}: energy ${before} → ${got.KE}`);
  }
});

test('tossed bouncy boxes never gain energy', () => {
  let seed = 48;
  const u = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (b - a) * seed / 2147483648; };
  for (let q = 0; q < 25; q++) {
    const mu = u(0.1, 1), scene = build({ floor: true, floorFriction: mu, floorStaticFriction: mu });
    for (let i = 0; i < 3; i++) {
      add(scene, 'box', i * 1.4, 1.2 + u(0, 1), { w: u(0.2, 1), h: u(0.1, 0.8), mass: u(0.3, 5), angle: u(0, 6), vx: u(-8, 8), vy: u(-5, 3), omega: u(-15, 15), friction: mu, staticFriction: mu, restitution: u(0.9, 1) });
    }
    const sim = P.createSim(scene), start = sim.totals().E;
    let last = start;
    run(sim, 2, () => { const now = sim.totals().E; assert.ok(now - last < 0.006 * start, `scene ${q}: ${last} → ${now} J at ${sim.t} s`); last = now; });
  }
});

test('contacts between other objects do not stop a scene with gears', () => {
  for (let q = 0; q < 6; q++) {
    const scene = E.list.find((e) => e.id === 'gear-train').build();
    add(scene, 'ball', 5, 8, { r: 0.2, vx: 2 + 0.13 * q, restitution: 1 });
    const other = add(scene, 'ball', 6, 8, { r: 0.2, restitution: 1 }), sim = P.createSim(scene);
    run(sim, 0.5);
    assert.ok(sim.readBody(other.id).vx > 1);
  }
});

test('a crushable object hit near its edge gives way with its whole crush force', () => {
  const F = 2000, scene = build({ gravity: 0 });
  const target = add(scene, 'box', 0, 0, { w: 1, h: 0.6, mass: 2, vx: 5, friction: 0, staticFriction: 0, crushable: true, crushForce: F });
  add(scene, 'box', 2, 0.4, { w: 1, h: 1, mass: 3, restitution: 0, friction: 0, staticFriction: 0 });
  const sim = P.createSim(scene);
  const start = sim.totals().KE;
  run(sim, 0.5);
  const { depth, energy } = sim.crushOf(target.id);
  near(sim.totals().KE + energy, start, 0.01 * start, 'energy');
  near(depth, energy / F, 0.15 * energy / F, 'depth, from the work done at the crush force');
});

// ---------- Solid rods and ropes ----------

test('objects on a solid rod keep the speed they are given', () => {
  for (const mass of [0.1, 0.5, 2]) {
    const scene = build(), ball = add(scene, 'ball', 0, 0, { r: 0.1, mass: 1, vx: 4 });
    join(scene, 'rod', ball, [0, 0], null, [0, 1.5], { length: 1.5, solid: true, mass });
    const sim = P.createSim(scene);
    near(sim.totals().KE, 8 + mass * 16 / 6, 0.05, 'the rod turns from the start');
    sim.step();
    near(sim.readBody(ball.id).speed, 4, 0.01, `speed with a ${mass} kg rod`);
  }
  const scene = build({ gravity: 0 }), a = add(scene, 'ball', 0, 0, { vx: 3, r: 0.1 }), b = add(scene, 'ball', 1, 0, { vx: 3, r: 0.1 });
  join(scene, 'rod', a, [0, 0], b, [0, 0], { length: 1, solid: true, mass: 0.5 });
  const sim = P.createSim(scene);
  run(sim, 1);
  near(sim.readBody(a.id).vx, 3, 1e-3, 'a gliding dumbbell');
});

test('editing a run keeps the motion of solid rods and the shape of solid ropes', () => {
  for (const kind of ['rod', 'rope']) {
    const L = 1.5, scene = build(), ball = add(scene, 'ball', L * Math.sin(1.2), -L * Math.cos(1.2), { r: 0.1, mass: 1 });
    const link = join(scene, kind, ball, [0, 0], null, [0, 0], { length: L, solid: true, mass: 0.5 });
    const sim = P.createSim(scene);
    while (sim.t < 0.2 || sim.pose(ball.id).x > 0) sim.step();
    const next = restart(scene, sim);
    near(next.sim.totals().KE, sim.totals().KE, 1e-3 * sim.totals().KE, `kinetic energy on a solid ${kind}`);
    next.sim.step(); sim.step();
    near(next.sim.readBody(ball.id).speed, sim.readBody(ball.id).speed, 0.02, `speed on a solid ${kind}`);
    if (kind === 'rod') continue;
    const now = next.sim.solidPoints(link.id), was = sim.solidPoints(link.id);
    now.forEach((p, i) => near(Math.hypot(p.x - was[i].x, p.y - was[i].y), 0, 2e-3, `point ${i} of the rope`));
    // Changed in length, the rope is laid out afresh.
    next.scene.links[0].length = 2;
    const fresh = P.createSim(next.scene), again = P.createSim({ ...next.scene, links: [{ ...next.scene.links[0], start: undefined }] });
    assert.deepEqual(fresh.solidPoints(link.id), again.solidPoints(link.id));
  }
});

// ---------- Forces before Play ----------

test('the starting tension includes the centripetal force', () => {
  const m = 1, v = 4, L = 1.5, want = m * (g + v * v / L);
  for (const props of [{ kind: 'rod' }, { kind: 'rope' }, { kind: 'rod', solid: true, mass: 0.01 }, { kind: 'rope', solid: true, mass: 0.01 }]) {
    const { kind, ...rest } = props, scene = build(), ball = add(scene, 'ball', 0, 0, { r: 0.1, mass: m, vx: v });
    const link = join(scene, kind, ball, [0, 0], null, [0, L], { length: L, ...rest });
    const sim = P.createSim(scene), what = `${rest.solid ? 'solid ' : ''}${kind}`;
    near(size(force(sim, ball, 'T')), want, 0.01 * want, `${what} before Play`);
    sim.step();
    near(size(force(sim, ball, 'T')), want, rest.solid ? 0.2 * want : 0.01 * want, `${what} after one step`);
    assert.ok(sim.readLink(link.id));
  }
});

test('the Inspector shows a joint its starting force', () => {
  const scene = build(), ball = add(scene, 'ball', 0, 0, { r: 0.1, mass: 2 });
  const hinge = join(scene, 'hinge', ball, [0, 0], null, [0, 0]);
  near(P.createSim(scene).readLink(hinge.id).force, 2 * g, 0.01, 'force on a hinge');
});

test('the bottom box of a tall stack carries the whole weight before Play', () => {
  for (const n of [3, 6, 10, 20]) {
    const scene = build({ floor: true });
    for (let i = 0; i < n; i++) add(scene, 'box', 0, 0.25 + 0.5 * i, { w: 0.5, h: 0.5, mass: 1, restitution: 0 });
    const up = P.createSim(scene).forcesOn(scene.bodies[0].id).find((f) => f.label === 'N' && f.fy > 0);
    near(up.fy, n * g, 0.01 * n * g, `N under ${n} boxes`);
  }
  const scene = build(), bob = add(scene, 'ball', 0, 0, { r: 0.2, mass: 50 });
  join(scene, 'rod', bob, [0, 0], null, [0, 2], { length: 2, solid: true, mass: 0.5 });
  near(size(force(P.createSim(scene), bob, 'T')), 50 * g, 0.01 * 50 * g, 'a heavy bob on a solid rod');
});

// ---------- Energy of a spring ----------

test('the total energy of an undamped spring holds steady', () => {
  for (const k of [50, 500, 5000]) {
    const scene = build(), bob = add(scene, 'ball', 0, 0, { r: 0.1, mass: 1 });
    const spring = join(scene, 'spring', bob, [0, 0], null, [0, 1.5], { k, rest: 1.2, damping: 0 });
    const sim = P.createSim(scene), start = sim.totals().E;
    let low = Infinity, high = -Infinity, most = 0;
    run(sim, 3, () => {
      const { E: now, EPE } = sim.totals(), read = sim.readLink(spring.id);
      low = Math.min(low, now); high = Math.max(high, now); most = Math.max(most, EPE);
      near(size(force(sim, bob, 'F_s')), Math.abs(k * read.extension), 1e-6 * k, 'the arrow and the reading');
    });
    assert.ok(high - low < 0.003 * most, `k ${k}: ${low} to ${high} J, spring up to ${most} J`);
    near(low, start, 0.003 * most, `k ${k}, against the start`);
  }
});

test('two springs in a row, or a spring joined to a rope, keep their total energy', () => {
  for (const kind of ['spring', 'rope']) {
    const scene = build(), bob = add(scene, 'ball', 0, 0, { r: 0.1, mass: 1 });
    const upper = join(scene, 'spring', null, [0, 3], null, [0, 1.8], { k: 100, rest: 1, damping: 0 });
    const lower = join(scene, kind, bob, [0, 0], null, [0, 1.8], kind === 'spring' ? { k: 200, rest: 1.5, damping: 0 } : { length: 1.8 });
    S.joinLinks(scene, upper, 'b', lower, 'b');
    const sim = P.createSim(scene);
    assert.ok(S.joinPair(scene, upper), 'joined');
    let low = Infinity, high = -Infinity, most = 0;
    run(sim, 3, () => { const t = sim.totals(); low = Math.min(low, t.E); high = Math.max(high, t.E); most = Math.max(most, t.EPE); });
    assert.ok(high - low < 0.005 * Math.max(most, 1), `${kind}: ${low} to ${high} J, springs up to ${most} J`);
  }
});

test('an object on a slack solid rope falls freely until the rope is taut, straight below its support too', () => {
  for (const dx of [0, 0.002, 0.1]) for (const swap of [false, true]) {
    const scene = build(), ball = add(scene, 'ball', dx, 3, { r: 0.1, mass: 1 });
    const top = [null, [0, 3.8]], end = [ball, [0, 0]];
    const rope = join(scene, 'rope', ...(swap ? end : top), ...(swap ? top : end), { length: 1, solid: true, mass: 0.1 });
    const sim = P.createSim(scene), start = sim.totals().E;
    run(sim, 0.15);
    // The rope's own weight pulls on it a little.
    near(sim.readBody(ball.id).y, 3 - g * sim.t ** 2 / 2, 0.012, `height, ${dx} m to the side`);
    const pulls = [];
    run(sim, 4, () => {
      assert.ok(sim.totals().E <= start + 0.02, `energy ${sim.totals().E} of ${start}`);
      if (sim.t > 1) pulls.push(sim.readLink(rope.id).force);
    });
    const { x, y } = sim.readBody(ball.id);
    near(Math.hypot(x, y - 3.8), 1, 0.02, 'hangs at the rope’s length');
    // Nothing damps the rope, so its pull at its first end wavers about the weight below that end.
    near(pulls.reduce((sum, f) => sum + f, 0) / pulls.length, swap ? g : 1.1 * g, 0.3, 'mean pull');
  }
});

test('a slack solid rope starts at its own length with its links joined, whichever way it runs', () => {
  for (const length of [0.3, 1, 8]) for (const share of [0, 0.02, 0.5, 0.9, 0.97, 0.995, 0.9995]) for (const degrees of [0, 0.1, 5, 60, 90, 150, 180, -30]) {
    const a = degrees * Math.PI / 180, scene = build();
    const ball = add(scene, 'ball', share * length * Math.sin(a), 50 - share * length * Math.cos(a), { r: 0.05, mass: 1 });
    const rope = join(scene, 'rope', null, [0, 50], ball, [0, 0], { length, solid: true, mass: 0.1 * length });
    const sim = P.createSim(scene), what = `${length} m, ends ${share} of it apart at ${degrees}°`;
    const pts = sim.solidPoints(rope.id);
    near(pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0), length, 1e-6 * length, `length, ${what}`);
    sim.step();
    const p = sim.pose(ball.id);
    near(Math.hypot(p.x - ball.x, p.y - ball.y), 0, 0.001, `first step, ${what}`);
  }
});
