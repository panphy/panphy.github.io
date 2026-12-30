// Springs stretched past their elastic limit, and snapping, against the force law they follow:
// node --test sandboxes/panphymech/tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.planck = require(path.join(__dirname, '../js/vendor/planck.min.js'));
require(path.join(__dirname, '../js/scene.js'));
require(path.join(__dirname, '../js/physics.js'));
const { scene: S, physics: P } = globalThis.PPM;
const g = 9.81;

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: ${got}, expected ${want} ± ${tol}`);
function run(sim, seconds, onStep) { while (sim.t < seconds - 1e-12) { sim.step(); if (onStep) onStep(sim); } }

// A ball hung from a spring at its natural length, and let go.
function hung(mass, props = {}, world = {}) {
  const scene = S.createScene();
  Object.assign(scene.world, { floor: false, gravity: g }, world);
  const ball = Object.assign(S.makeBody(scene, 'ball', 0, 4.5), { r: 0.1, mass });
  scene.bodies.push(ball);
  const spring = Object.assign(S.makeLink(scene, 'spring', null, { x: 0, y: 5 }, ball.id, { x: 0, y: 0 }), { k: 50, rest: 0.5, damping: 0, overstretch: true, elasticLimit: 12, breakForce: 25 }, props);
  scene.links.push(spring);
  return { scene, ball, spring };
}
// The force law: the pull at a first stretch x, and the work done to get there.
const pull = (x, { k, elasticLimit: F }) => (x <= F / k ? k * x : F + (k / 5) * (x - F / k));
const work = (x, l) => { const F = l.elasticLimit, y = F / l.k; return x <= y ? (l.k * x * x) / 2 : (F * y) / 2 + ((F + pull(x, l)) * (x - y)) / 2; };
// How far a mass let go at the natural length falls: where its weight's work equals the spring's.
function drop(mass, l) {
  let lo = 0, hi = 50;
  for (let i = 0; i < 80; i++) { const x = (lo + hi) / 2; if (mass * g * x > work(x, l)) lo = x; else hi = x; }
  return lo;
}

test('below its elastic limit an overstretchable spring is an ordinary one, step for step', () => {
  const a = hung(0.5), b = hung(0.5, { overstretch: false });
  const A = P.createSim(a.scene), B = P.createSim(b.scene);
  run(A, 5); run(B, 5);
  assert.deepEqual(A.pose(a.ball.id), B.pose(b.ball.id));
  assert.equal(A.readLink(a.spring.id).set, 0);
  assert.equal(A.wornOf(a.spring.id), undefined);
});

test('past the limit it follows the softer line, then swings about a longer natural length', () => {
  const { scene, spring } = hung(1), sim = P.createSim(scene);
  const x = drop(1, spring), F = pull(x, spring);
  let far = 0, most = 0, low = Infinity;
  run(sim, 6, () => {
    const r = sim.readLink(spring.id);
    far = Math.max(far, r.extension); most = Math.max(most, r.tension);
    if (sim.t > 2) low = Math.min(low, r.extension);
  });
  near(far, x, 0.003, 'greatest extension');
  near(most, F, 0.03, 'greatest pull');
  const r = sim.readLink(spring.id);
  near(r.set, x - F / spring.k, 0.003, 'permanent stretch');
  near((far + low) / 2, r.set + g / spring.k, 0.003, 'swings about the weight’s stretch from the new length');
  near(r.absorbed, work(x, spring) - (F * F) / (2 * spring.k), 0.03, 'energy absorbed');
  assert.ok(!r.snapped);
});

test('no energy appears or goes missing while it gives way', () => {
  for (const props of [{}, { k: 2000, elasticLimit: 40, breakForce: 200 }, { k: 20000, elasticLimit: 300, breakForce: 900 }]) {
    const { scene, spring } = hung(1, props), sim = P.createSim(scene);
    const start = sim.totals(), swing = Math.max(work(drop(1, spring), spring), 1);
    run(sim, 3, () => { const e = sim.totals(); near(e.E + e.absorbed, start.E, 0.01 * swing, `k ${spring.k}, t ${sim.t}`); });
  }
});

test('it snaps at its breaking force, and what it held falls freely', () => {
  const { scene, ball, spring } = hung(2), sim = P.createSim(scene);
  assert.ok(pull(drop(2, spring), spring) > spring.breakForce);
  let most = 0, at = null;
  run(sim, 2, () => {
    const r = sim.readLink(spring.id);
    most = Math.max(most, r.tension);
    if (r.snapped && !at) at = { t: sim.t, ...sim.readBody(ball.id) };
  });
  near(most, spring.breakForce, 0.2, 'greatest pull');
  near(4.5 - at.y, 12 / 50 + (25 - 12) / 10, 0.01, 'stretch at which it snaps');
  const now = sim.readBody(ball.id), dt = sim.t - at.t;
  near(now.vy, at.vy - g * dt, 0.03, 'speed after');
  const r = sim.readLink(spring.id);
  assert.equal(r.tension, 0); assert.equal(r.EPE, 0);
  near(r.set, 13 / 12.5, 0.001, 'permanent stretch of its pieces');
  near(r.absorbed, work(1.54, spring), 0.02, 'all the work done on it');
  assert.equal(sim.forcesOn(ball.id).filter((f) => f.label === 'F_s' && Math.hypot(f.fx, f.fy) > 0).length, 0);
});

test('a breaking force below the limit snaps it with no permanent stretch', () => {
  const { scene, spring } = hung(1, { elasticLimit: 100, breakForce: 15 }), sim = P.createSim(scene);
  let most = 0;
  run(sim, 1, () => { most = Math.max(most, sim.readLink(spring.id).tension); });
  const r = sim.readLink(spring.id);
  assert.ok(r.snapped); assert.equal(r.set, 0);
  near(most, 15, 0.2, 'greatest pull');
});

test('squashing never wears it out', () => {
  const { scene, ball, spring } = hung(1, { elasticLimit: 1, breakForce: 2 }, { gravity: 0 });
  ball.vy = 3; // up, towards the fixed end
  const sim = P.createSim(scene);
  let least = 0;
  while (sim.t < 5 && sim.readLink(spring.id).tension <= 0) { sim.step(); least = Math.min(least, sim.readLink(spring.id).tension); }
  assert.ok(least < -15); // far more than either force
  near(sim.readBody(ball.id).vy, -3, 0.03, 'thrown back at full speed');
});

test('the time step does not decide whether it snaps', () => {
  // A stiff spring elsewhere shortens every step; the pull read on this one stays the same.
  const peaks = [null, 1e4, 1e5].map((k) => {
    const { scene, spring } = hung(1);
    if (k) {
      const b = Object.assign(S.makeBody(scene, 'ball', 9, 4), { r: 0.1, mass: 1 });
      scene.bodies.push(b);
      scene.links.push(Object.assign(S.makeLink(scene, 'spring', null, { x: 9, y: 5 }, b.id, { x: 0, y: 0 }), { k, rest: 1 }));
    }
    const sim = P.createSim(scene);
    let most = 0;
    run(sim, 1, () => { most = Math.max(most, sim.readLink(spring.id).tension); });
    return most;
  });
  near(peaks[1], peaks[0], 0.02, 'k 10000'); near(peaks[2], peaks[0], 0.02, 'k 100000');
});

test('a spring too stiff for its step still gives way at its limit and snaps', () => {
  for (const breakForce of [1000, 60]) {
    const { scene, ball, spring } = hung(0.001, { k: 1e5, elasticLimit: 50, breakForce }, { gravity: 0 });
    ball.vy = -400;
    const sim = P.createSim(scene), start = sim.totals().E;
    let most = 0;
    run(sim, 0.05, () => { most = Math.max(most, sim.readLink(spring.id).tension); const e = sim.totals(); assert.ok(e.E <= start * 1.02, `energy ${e.E} of ${start}`); });
    assert.equal(sim.readLink(spring.id).snapped, breakForce === 60);
    assert.ok(most > 50 && most < 1.05 * breakForce, `pull ${most}`);
  }
});

// A 1 kg ball on a spring joined below another connector fixed at (0, 9).
function joined(kind, mass, props = {}, other = {}) {
  const scene = S.createScene();
  Object.assign(scene.world, { floor: false, gravity: g });
  const ball = Object.assign(S.makeBody(scene, 'ball', 0, 7.5), { r: 0.1, mass });
  scene.bodies.push(ball);
  const spring = Object.assign(S.makeLink(scene, 'spring', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 8 }), { k: 50, rest: 0.5, overstretch: true, elasticLimit: 12, breakForce: 25 }, props);
  const top = Object.assign(S.makeLink(scene, kind, null, { x: 0, y: 9 }, null, { x: 0, y: 8 }), kind === 'spring' ? { k: 50, rest: 1 } : { length: 1 }, other);
  scene.links.push(spring, top);
  assert.equal(S.joinProblem(scene, top, 'b', spring, 'b'), '');
  S.joinLinks(scene, top, 'b', spring, 'b');
  return { scene, ball, spring, top };
}

test('on a rope or rod it gives way and snaps as it does alone', () => {
  for (const kind of ['rope', 'rod']) {
    for (const mass of [1, 2]) {
      const alone = hung(mass), pair = joined(kind, mass);
      const A = P.createSim(alone.scene), B = P.createSim(pair.scene);
      run(A, 1.2); run(B, 1.2);
      const a = A.readLink(alone.spring.id), b = B.readLink(pair.spring.id);
      assert.equal(b.snapped, mass === 2);
      near(b.set, a.set, 1e-6, `${kind}, ${mass} kg: permanent stretch`);
      near(b.absorbed, a.absorbed, 1e-6, `${kind}, ${mass} kg: energy absorbed`);
      near(B.readBody(pair.ball.id).y - 3, A.readBody(alone.ball.id).y, 1e-6, `${kind}, ${mass} kg: height`);
      if (mass === 2) assert.equal(B.readLink(pair.top.id).force, 0);
    }
  }
});

test('of two springs in line the weaker gives way first, and both share one pull', () => {
  const { scene, spring, top } = joined('spring', 1, { elasticLimit: 12, breakForce: 100 }, { overstretch: true, elasticLimit: 14, breakForce: 100 });
  const sim = P.createSim(scene), start = sim.totals().E;
  let most = 0;
  run(sim, 3, () => {
    const a = sim.readLink(spring.id), b = sim.readLink(top.id), e = sim.totals();
    most = Math.max(most, a.tension);
    near(a.tension, b.tension, 1e-9, 'one pull');
    near(a.length + b.length, 9 - sim.readBody(sim.scene.bodies[0].id).y, 0.05, 'lengths');
    near(e.E + e.absorbed, start, 0.15, 'energy');
  });
  const a = sim.readLink(spring.id), b = sim.readLink(top.id);
  assert.ok(most > 14);
  near(a.set, (most - 12) / 12.5, 0.004, 'the weaker'); near(b.set, (most - 14) / 12.5, 0.004, 'the stronger');
});

test('on a pulley’s rope it snaps and both masses fall freely', () => {
  const scene = S.createScene();
  Object.assign(scene.world, { floor: false, gravity: g });
  const [a, b] = [-0.2, 0.2].map((x) => Object.assign(S.makeBody(scene, 'ball', x, 3), { r: 0.1, mass: 3 }));
  scene.bodies.push(a, b);
  const spring = Object.assign(S.makeLink(scene, 'spring', a.id, { x: 0, y: 0 }, null, { x: -0.2, y: 3.5 }), { k: 50, rest: 0.5, overstretch: true, elasticLimit: 12, breakForce: 25 });
  const rope = Object.assign(S.makeLink(scene, 'pulley', null, { x: -0.2, y: 3.5 }, b.id, { x: 0, y: 0 }), { px: 0, py: 5, r: 0.2 });
  scene.links.push(spring, rope);
  S.joinLinks(scene, spring, 'b', rope, 'a');
  rope.length = 1.5 + Math.PI * 0.2 + 2;
  const sim = P.createSim(scene);
  run(sim, 2);
  assert.ok(sim.readLink(spring.id).snapped);
  assert.equal(sim.readLink(rope.id).force, 0);
  const v = [a, b].map((x) => sim.readBody(x.id).vy);
  run(sim, 2.5);
  [a, b].forEach((x, i) => near(sim.readBody(x.id).vy, v[i] - g * 0.5, 0.03, x.name));
});

test('an edit part-way keeps the permanent stretch, and saving and loading keep it too', () => {
  for (const mass of [1, 2]) {
    const { scene, ball, spring } = hung(mass), sim = P.createSim(scene);
    run(sim, 1);
    const state = sim.capture(), next = S.parse(S.serialize(scene)).scene;
    Object.assign(next.bodies[0], state[ball.id]);
    next.links[0].worn = state[spring.id].worn;
    const again = S.parse(S.serialize(next)).scene, sim2 = P.createSim(again);
    assert.deepEqual(again.links[0].worn, state[spring.id].worn);
    run(sim, 2); run(sim2, 1);
    near(sim2.readBody(ball.id).y, sim.readBody(ball.id).y, 0.01, `${mass} kg: height`);
    near(sim2.readLink(spring.id).set, sim.readLink(spring.id).set, 1e-6, `${mass} kg: permanent stretch`);
    assert.equal(sim2.readLink(spring.id).snapped, mass === 2);
    assert.equal(scene.links[0].worn, undefined, 'the setup is untouched, so Reset gives a whole spring');
  }
});

test('bad values in a file are put right, and old files are ordinary springs', () => {
  const { scene } = hung(1);
  Object.assign(scene.links[0], { elasticLimit: -5, breakForce: 1e20, worn: { set: 'x', energy: -1, snapped: 'yes', a: null } });
  const l = S.parse(S.serialize(scene)).scene.links[0];
  assert.deepEqual([l.elasticLimit, l.breakForce], S.LIMITS.springForce);
  assert.deepEqual(l.worn, { set: 0, energy: 0, snapped: false, a: 0, b: 0 });
  delete scene.links[0].overstretch; delete scene.links[0].elasticLimit;
  assert.equal(S.canOverstretch(S.parse(S.serialize(scene)).scene.links[0]), false);
});

test('a snapped spring is two pieces of half its length, left on what they were tied to', () => {
  const { scene, ball, spring } = hung(2), sim = P.createSim(scene);
  run(sim, 1.5);
  const poseOf = Object.assign((b) => sim.pose(b.id), { spring: (l) => sim.wornOf(l.id) });
  const { a, b } = S.snappedPieces(scene, spring, poseOf), half = (0.5 + sim.wornOf(spring.id).set) / 2;
  near(a[0].y, 5, 1e-9, 'top piece'); near(a[1].y, 5 - half, 1e-6, 'hangs down');
  const at = sim.pose(ball.id);
  near(b[0].y, at.y, 1e-9, 'bottom piece'); near(b[1].y, at.y + half, 1e-6, 'stands on the ball');
  // Joined to a rope, the rope hangs from its own object and carries the other piece.
  const p = joined('rope', 2), sim2 = P.createSim(p.scene);
  run(sim2, 1.5);
  const pose2 = Object.assign((x) => sim2.pose(x.id), { spring: (l) => sim2.wornOf(l.id) });
  const end = S.endPoint(p.scene, p.top.b, p.top.lb, pose2);
  near(end.x, 0, 1e-9, 'join x'); near(end.y, 8, 1e-9, 'join y');
});

test('mirroring an object turns the piece on it', () => {
  const { scene, ball, spring } = hung(1);
  spring.worn = { set: 0, energy: 0, snapped: true, a: 0.3, b: 0.4 };
  S.mirrorBodies(scene, new Set([ball.id]), 0);
  assert.equal(spring.worn.a, 0.3); near(spring.worn.b, Math.PI - 0.4, 1e-12, 'end on the ball');
});

test('the pieces of a snapped spring meet as it snaps, spring back and settle, and nothing else changes', () => {
  const { scene, spring } = hung(2), sim = P.createSim(scene);
  const poseOf = Object.assign((b) => sim.pose(b.id), { spring: (l) => sim.wornOf(l.id) });
  while (!(sim.wornOf(spring.id) || {}).snapped) sim.step();
  const size = ([p, q]) => Math.hypot(q.x - p.x, q.y - p.y), pieces = () => S.snappedPieces(scene, spring, poseOf);
  const first = pieces(), rest = (0.5 + sim.wornOf(spring.id).set) / 2, t = sim.t, energy = sim.wornOf(spring.id).energy;
  near(first.a[1].y, first.b[1].y, 0.03, 'they start where it broke');
  assert.ok(size(first.a) > rest * 1.1, 'stretched');
  // Saved part-way, the piece goes on from where it was.
  while (sim.t < t + 0.1) sim.step();
  const next = S.parse(S.serialize({ ...scene, links: [{ ...spring, worn: { ...sim.wornOf(spring.id) } }] })).scene;
  assert.deepEqual(next.links[0].worn, sim.wornOf(spring.id));
  let least = Infinity, turns = 0, side = 1;
  while (sim.t < t + 0.8) {
    sim.step();
    const more = size(pieces().a) - rest;
    least = Math.min(least, more);
    if (Math.abs(more) > 1e-3 && Math.sign(more) !== side) { side = -side; turns++; }
  }
  assert.ok(least < -0.01 && least >= -rest / 2, `overshoot ${least}`);
  assert.ok(turns >= 3, `${turns} turns`);
  near(size(pieces().a), rest, 1e-9, 'settled');
  assert.deepEqual(Object.keys(sim.wornOf(spring.id)).sort(), ['a', 'b', 'energy', 'set', 'snapped']);
  assert.equal(sim.wornOf(spring.id).energy, energy);
});
