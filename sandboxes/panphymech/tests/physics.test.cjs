// PanPhyMech physics checks against textbook results: node --test sandboxes/panphymech/tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.planck = require(path.join(__dirname, '../js/vendor/planck.min.js'));
require(path.join(__dirname, '../js/scene.js'));
require(path.join(__dirname, '../js/physics.js'));
require(path.join(__dirname, 'examples.cjs'));
const { scene: S, physics: P, examples: E } = globalThis.PPM;

function emptyScene(floor = false) {
  const scene = S.createScene();
  scene.world.floor = floor;
  return scene;
}

// Step lengths to check: the app's own, and a shorter one as stiff springs need.
const STEPS = [1 / 480, 1 / 1000];

function run(sim, seconds, onStep) {
  while (sim.t < seconds - 1e-12) {
    sim.step();
    if (onStep) onStep(sim);
  }
}

// Times when y passes upward through its mean value, linearly interpolated.
function upwardCrossings(samples, mean) {
  const out = [];
  for (let i = 1; i < samples.length; i++) {
    const [t0, y0] = samples[i - 1];
    const [t1, y1] = samples[i];
    if (y0 < mean && y1 >= mean) out.push(t0 + ((mean - y0) / (y1 - y0)) * (t1 - t0));
  }
  return out;
}

test('free fall matches s = ½gt² and v = gt, and GPE is mg × the height shown', () => {
  const scene = emptyScene();
  scene.bodies.push(S.makeBody(scene, 'ball', 0, 100));
  const sim = P.createSim(scene);
  run(sim, 2);
  const r = sim.readBody(scene.bodies[0].id);
  assert.ok(Math.abs(r.vy + 9.81 * sim.t) < 1e-6, `vy ${r.vy}`);
  assert.ok(Math.abs(100 - 0.5 * 9.81 * sim.t * sim.t - r.y) < 1e-6, `y ${r.y}`);
  assert.ok(Math.abs(r.GPE - scene.bodies[0].mass * 9.81 * r.y) < 1e-6, `GPE ${r.GPE}`);
});

test('a ball thrown up reads its true height in flight and after it lands', () => {
  for (const e of [0, 0.5, 1]) {
    const scene = S.createScene();
    scene.world.floorRestitution = 1;
    const ball = Object.assign(S.makeBody(scene, 'ball', 0, 1), { vy: 10, restitution: e });
    scene.bodies.push(ball);
    const sim = P.createSim(scene), start = sim.totals().E;
    run(sim, 1);
    assert.ok(Math.abs(sim.readBody(ball.id).y - (1 + 10 * sim.t - 0.5 * 9.81 * sim.t * sim.t)) < 1e-6, 'in flight');
    run(sim, 20);
    const r = sim.readBody(ball.id);
    if (e === 1) assert.ok(Math.abs(sim.totals().E / start - 1) < 5e-3, `bounces without loss: ${sim.totals().E / start}`);
    else assert.ok(Math.abs(r.y - ball.r) < 0.005 && Math.abs(r.GPE - ball.mass * 9.81 * r.y) < 1e-9, `e ${e}: lies at ${r.y}`);
  }
});

test('projectile range matches v² sin 2θ / g', () => {
  const scene = emptyScene();
  const b = S.makeBody(scene, 'ball', 0, 0);
  b.r = 0.05;
  b.vx = 10 * Math.cos(Math.PI / 4);
  b.vy = 10 * Math.sin(Math.PI / 4);
  scene.bodies.push(b);
  const sim = P.createSim(scene);
  let last = sim.readBody(b.id);
  let range = null;
  run(sim, 3, () => {
    const r = sim.readBody(b.id);
    if (range === null && last.y > 0 && r.y <= 0) range = last.x + ((0 - last.y) / (r.y - last.y)) * (r.x - last.x);
    last = r;
  });
  assert.ok(Math.abs(range - 100 / 9.81) < 0.05, `range ${range}`);
});

test('mass on a spring has period 2π√(m/k) and conserves energy', () => {
  const scene = emptyScene();
  const box = S.makeBody(scene, 'box', 0, 2);
  box.mass = 0.5;
  scene.bodies.push(box);
  const spring = S.makeLink(scene, 'spring', null, { x: 0, y: 4 }, box.id, { x: 0, y: 0 });
  spring.k = 20; spring.rest = 1.5;
  scene.links.push(spring);
  const sim = P.createSim(scene);
  const samples = [];
  const e0 = sim.totals().E;
  let drift = 0;
  run(sim, 6, () => {
    const r = sim.readBody(box.id);
    samples.push([sim.t, r.y]);
    drift = Math.max(drift, Math.abs(sim.totals().E - e0));
  });
  const eq = 4 - 1.5 - (0.5 * 9.81) / 20;
  const cross = upwardCrossings(samples, eq);
  const period = (cross[cross.length - 1] - cross[0]) / (cross.length - 1);
  const expected = 2 * Math.PI * Math.sqrt(0.5 / 20);
  assert.ok(Math.abs(period - expected) / expected < 0.005, `period ${period} vs ${expected}`);
  assert.ok(drift / Math.abs(e0 || 1) < 0.01, `energy drift ${drift}`);
});

test('simple pendulum on a rod has period close to 2π√(L/g) for small swings', () => {
  const scene = emptyScene();
  const L = 2;
  const theta = 5 * Math.PI / 180;
  const bob = S.makeBody(scene, 'ball', L * Math.sin(theta), 5 - L * Math.cos(theta));
  bob.r = 0.05;
  scene.bodies.push(bob);
  const rod = S.makeLink(scene, 'rod', null, { x: 0, y: 5 }, bob.id, { x: 0, y: 0 });
  rod.length = L;
  scene.links.push(rod);
  const sim = P.createSim(scene);
  const samples = [];
  run(sim, 12, () => samples.push([sim.t, sim.readBody(bob.id).x]));
  const cross = upwardCrossings(samples, 0);
  const period = (cross[cross.length - 1] - cross[0]) / (cross.length - 1);
  const expected = 2 * Math.PI * Math.sqrt(L / 9.81) * (1 + theta * theta / 16);
  assert.ok(Math.abs(period - expected) / expected < 0.01, `period ${period} vs ${expected}`);
});

test('elastic collision of carts conserves momentum and kinetic energy', () => {
  const scene = emptyScene(true);
  scene.world.floorFriction = 0;
  const a = S.makeBody(scene, 'box', -2, 0.25);
  const b = S.makeBody(scene, 'box', 2, 0.25);
  [a, b].forEach((x) => { x.friction = 0; x.restitution = 1; x.lockRotation = true; });
  a.mass = 1; b.mass = 2; a.vx = 3; b.vx = -1;
  scene.bodies.push(a, b);
  const sim = P.createSim(scene);
  run(sim, 3);
  const ra = sim.readBody(a.id);
  const rb = sim.readBody(b.id);
  const p = ra.px + rb.px;
  assert.ok(Math.abs(p - (3 - 2)) < 0.02, `momentum ${p}`);
  // 1-D elastic result: v1 = -7/3 m/s, v2 = 5/3 m/s.
  assert.ok(Math.abs(ra.vx + 7 / 3) < 0.05, `va ${ra.vx}`);
  assert.ok(Math.abs(rb.vx - 5 / 3) < 0.05, `vb ${rb.vx}`);
});

// Peak heights of a ball dropped onto the floor, as fractions of the drop height.
function bounceHeights(e, count) {
  const scene = emptyScene(true);
  const ball = S.makeBody(scene, 'ball', 0, 2.1);
  ball.r = 0.1; ball.restitution = e; ball.friction = 0;
  scene.bodies.push(ball);
  const sim = P.createSim(scene);
  const peaks = [];
  let prev = sim.readBody(ball.id);
  while (sim.t < 10 && peaks.length < count) {
    sim.step();
    const r = sim.readBody(ball.id);
    if (prev.vy > 0 && r.vy <= 0) peaks.push((Math.max(prev.y, r.y) - ball.r) / 2);
    prev = r;
  }
  return peaks;
}

test('bounce heights below restitution 1 fall as e^2n', () => {
  for (const e of [0.8, 0.5]) {
    const peaks = bounceHeights(e, 3);
    assert.equal(peaks.length, 3, `e = ${e}: three bounces`);
    peaks.forEach((h, i) => {
      const expected = e ** (2 * (i + 1));
      assert.ok(Math.abs(h - expected) < 0.005, `e = ${e}, bounce ${i + 1}: ${h.toFixed(4)} vs ${expected.toFixed(4)}`);
    });
  }
});

test('an inelastic collision separates at e times the closing speed', () => {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const a = S.makeBody(scene, 'ball', -1, 5);
  const b = S.makeBody(scene, 'ball', 1, 5);
  [a, b].forEach((x) => { x.r = 0.2; x.friction = 0; });
  a.restitution = 1; b.restitution = 0.5; // the pair bounces with e = 1 × 0.5
  a.mass = 1; b.mass = 2; a.vx = 2;
  scene.bodies.push(a, b);
  const sim = P.createSim(scene);
  run(sim, 3);
  // 1-D result for e = 0.5: v1 = [(m1 − e m2) u1] / (m1 + m2) = 0, v2 = (1 + e) m1 u1 / (m1 + m2) = 1 m/s.
  assert.ok(Math.abs(sim.readBody(a.id).vx) < 0.005, `va ${sim.readBody(a.id).vx}`);
  assert.ok(Math.abs(sim.readBody(b.id).vx - 1) < 0.005, `vb ${sim.readBody(b.id).vx}`);
});

// Gravity slows the approach to a ceiling, so the bounce correction scales e above 1 there.
test('a ball hitting a ceiling rebounds at e times its speed, e = 1 included', () => {
  for (const e of [1, 0.9]) {
    const scene = emptyScene();
    const ceiling = S.makeBody(scene, 'box', 0, 3);
    ceiling.w = 4; ceiling.h = 0.2; ceiling.fixed = true; ceiling.restitution = 1;
    const ball = S.makeBody(scene, 'ball', 0, 1);
    ball.r = 0.1; ball.restitution = e; ball.friction = 0; ball.vy = 8;
    scene.bodies.push(ceiling, ball);
    const sim = P.createSim(scene);
    let before = sim.readBody(ball.id).vy;
    let ratio = null;
    while (sim.t < 1 && ratio === null) {
      sim.step();
      const v = sim.readBody(ball.id).vy;
      if (before > 0 && v <= 0) ratio = -v / before;
      before = v;
    }
    assert.ok(ratio !== null, `e = ${e}: the ball never reached the ceiling`);
    assert.ok(Math.abs(ratio - e) < 0.001, `e = ${e}: rebound ratio ${ratio.toFixed(4)}`);
  }
});

test('block on a ramp accelerates at g(sin θ − μ cos θ)', () => {
  const scene = emptyScene();
  const theta = 30 * Math.PI / 180;
  const ramp = S.makeBody(scene, 'plank', 0, 0);
  ramp.w = 20; ramp.h = 0.5; ramp.fixed = true; ramp.angle = -theta; ramp.friction = 0.2;
  const block = S.makeBody(scene, 'box', 0, 0);
  block.friction = 0.2; block.restitution = 0; block.angle = -theta;
  // Rest the block on the ramp's top surface, 6 m up the slope.
  const n = { x: Math.sin(theta), y: Math.cos(theta) };
  const along = { x: -Math.cos(theta), y: Math.sin(theta) };
  block.x = n.x * 0.5 + along.x * 6; block.y = n.y * 0.5 + along.y * 6;
  scene.bodies.push(ramp, block);
  const sim = P.createSim(scene);
  run(sim, 0.5);
  const v0 = sim.readBody(block.id).speed; const t0 = sim.t;
  run(sim, 1.5);
  const a = (sim.readBody(block.id).speed - v0) / (sim.t - t0);
  const expected = 9.81 * (Math.sin(theta) - 0.2 * Math.cos(theta));
  assert.ok(Math.abs(a - expected) / expected < 0.02, `a ${a} vs ${expected}`);
});

test('quadratic drag gives terminal velocity √(mg/k)', () => {
  const scene = emptyScene();
  const b = S.makeBody(scene, 'ball', 0, 500);
  b.mass = 0.2; b.drag = 0.05; b.dragModel = 'quadratic';
  scene.bodies.push(b);
  const sim = P.createSim(scene);
  run(sim, 8);
  const vt = Math.sqrt((0.2 * 9.81) / 0.05);
  assert.ok(Math.abs(-sim.readBody(b.id).vy - vt) / vt < 0.01, `v ${sim.readBody(b.id).vy}`);
});

test('every example builds and runs without errors', () => {
  E.list.forEach((ex) => {
    const built = ex.build();
    const { scene, skipped } = S.parse(S.serialize(built));
    assert.equal(skipped, 0, `${ex.title}: every object and connector loads`);
    assert.equal(scene.bodies.length, JSON.parse(ex.text).bodies.length, `${ex.title}: every object loads`);
    const sim = P.createSim(scene);
    run(sim, 1);
    scene.bodies.forEach((b) => {
      const r = sim.readBody(b.id);
      assert.ok(Number.isFinite(r.x) && Number.isFinite(r.y), `${ex.title}: ${b.name}`);
    });
  });
});

test('scene files round-trip and reject other files', () => {
  const scene = E.list[0].build();
  const { scene: back, skipped } = S.parse(S.serialize(scene));
  assert.equal(skipped, 0);
  assert.equal(back.bodies.length, scene.bodies.length);
  assert.equal(back.links.length, scene.links.length);
  assert.throws(() => S.parse('{"format":"other"}'));
});

test('objects resting in the examples do not pop up when time starts', () => {
  ['ramp', 'collision', 'horizontal-spring', 'dominoes'].forEach((id) => {
    const scene = E.list.find((e) => e.id === id).build();
    const sim = P.createSim(scene);
    const start = new Map(scene.bodies.map((b) => [b.id, sim.readBody(b.id)]));
    run(sim, 0.05);
    scene.bodies.forEach((b) => {
      if (b.fixed || b.vx || b.vy) return;
      const r = sim.readBody(b.id);
      const s = start.get(b.id);
      // Free fall over 0.05 s would be 12 mm; a pop out of a surface would be about 15 mm upward.
      assert.ok(r.y - s.y < 0.001, `${id}: ${b.name} rose ${((r.y - s.y) * 1000).toFixed(1)} mm`);
    });
  });
});

// The Newton's cradle example with the first `out` balls pulled 1 m aside.
function cradle(out, edit) {
  const scene = E.list.find((e) => e.id === 'newtons-cradle').build();
  const balls = scene.bodies.filter((b) => b.kind === 'ball');
  const hang = balls.map((b, i) => 0.4 * (i - 2));
  const aside = balls[0].y;
  const low = balls[1].y;
  balls.forEach((b, i) => { b.x = hang[i] - (i < out ? 1 : 0); b.y = i < out ? aside : low; });
  if (edit) edit(scene, balls);
  const sim = P.createSim(scene);
  const energy = () => balls.reduce((sum, b) => { const r = sim.readBody(b.id); return sum + r.KE + r.GPE; }, 0);
  const reachOver = (seconds) => {
    const reach = balls.map(() => 0);
    run(sim, sim.t + seconds, () => balls.forEach((b, i) => {
      reach[i] = Math.max(reach[i], Math.abs(sim.readBody(b.id).x - hang[i]));
    }));
    return reach;
  };
  return { sim, scene, balls, energy, reachOver };
}

test("the Newton's cradle example is ideal: touching balls, no drag, elastic", () => {
  const { scene, balls } = cradle(1);
  assert.equal(scene.world.dragModel, 'none');
  balls.forEach((b) => assert.deepEqual([b.restitution, b.friction, b.dragModel], [1, 0, 'world']));
  for (let i = 2; i < balls.length; i++) assert.ok(Math.abs(balls[i].x - balls[i - 1].x - 2 * balls[i].r) < 1e-9);
});

test("an ideal Newton's cradle keeps its pattern and energy, however many balls start it", () => {
  for (const step of STEPS) {
    for (const out of [1, 2, 3, 4]) {
      const c = cradle(out);
      c.sim.h = step;
      const start = c.energy();
      run(c.sim, 60);
      const reach = c.reachOver(3);
      reach.forEach((r, i) => {
        // Balls that neither start nor end a swing never move; with 3 or 4 out, all of them do.
        const still = i >= out && i < 5 - out;
        assert.ok(still ? r < 1e-3 : Math.abs(r - 1) < 0.005, `step ${step}, ${out} out: ball ${i + 1} reached ${r.toFixed(4)} m`);
      });
      assert.ok(Math.abs(c.energy() / start - 1) < 0.005, `step ${step}, ${out} out: energy × ${(c.energy() / start).toFixed(4)}`);
    }
  }
});

test("losses leave a Newton's cradle swinging all together", () => {
  const c = cradle(1, (scene, balls) => { scene.world.dragModel = 'quadratic'; balls.forEach((b) => { b.restitution = 0.975; }); });
  const first = c.reachOver(1.4);
  assert.ok(first[4] > 0.8 && first[4] < 0.95, `ball 5 reached ${first[4].toFixed(3)} m`);
  run(c.sim, 60);
  const late = c.reachOver(3);
  assert.ok(Math.max(...late) - Math.min(...late) < 0.02, `late swings ${late.map((r) => r.toFixed(3)).join(', ')}`);
});

test("a Newton's cradle's impacts show in the force readings", () => {
  const { sim, balls, scene } = cradle(1);
  let impulse = 0, shown = 0, tension = 0;
  run(sim, 1, () => {
    const N = (opts) => sim.forcesOn(balls[4].id, opts).filter((f) => f.label === 'N');
    N().forEach((f) => { impulse += f.fx * sim.h; });
    if (N({ hold: true }).some((f) => f.fx > 10)) shown += sim.h;
    tension = Math.max(tension, sim.readLink(scene.links[4].id).force);
  });
  const v = Math.sqrt(2 * 9.81 * (balls[0].y - balls[1].y));
  assert.ok(Math.abs(impulse - v) < 0.01, `impulse ${impulse} N s on ball 5, 1 kg leaving at ${v} m/s`);
  assert.ok(Math.abs(shown - 0.15) < 0.01, `arrow shown for ${shown} s`);
  assert.ok(Math.abs(tension / (9.81 + v * v / 2) - 1) < 0.08, `greatest tension ${tension} N`); // mg + mv²/L
});

// A frictionless ball released from rest on half a cycloid of 160 planks, then a flat one: a brachistochrone.
function brachistochrone(x = 0.02, y = 2.51) {
  const scene = emptyScene();
  const h = 0.06, r = 0.08, pieces = 160;
  const at = (i) => { const q = (i * Math.PI) / pieces; return { x: q - Math.sin(q), y: 1.4 + Math.cos(q) }; };
  const plank = (a, b, extra) => {
    const w = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / w, uy = (b.y - a.y) / w;
    const p = S.makeBody(scene, 'plank', (a.x + b.x) / 2 + (uy * h) / 2, (a.y + b.y) / 2 - (ux * h) / 2);
    Object.assign(p, { angle: Math.atan2(uy, ux), w: w + extra, h, fixed: true, friction: 0, staticFriction: 0, restitution: 0 });
    scene.bodies.push(p);
  };
  for (let i = 0; i < pieces; i++) plank(at(i), at(i + 1), 0.036);
  plank(at(pieces), { x: at(pieces).x + 1.5, y: at(pieces).y }, 0.036);
  const ball = S.makeBody(scene, 'ball', x, y);
  Object.assign(ball, { r, mass: 0.2, friction: 0, staticFriction: 0, restitution: 0 });
  scene.bodies.push(ball);
  return { scene, ball, mg: 0.2 * 9.81 };
}

test('a ball on a track of many planks shows one normal force arrow, which moves with it', () => {
  const { scene, ball, mg } = brachistochrone();
  STEPS.forEach((step) => {
    const sim = P.createSim(scene);
    sim.h = step;
    let shown = 0, steps = 0;
    run(sim, 1.3, () => {
      const N = sim.forcesOn(ball.id, { hold: true }).filter((f) => f.label === 'N' && Math.hypot(f.fx, f.fy) > 0.01 * mg);
      const c = sim.readBody(ball.id);
      if (sim.t < 0.55) return; // it hops at first, where the track is steep
      steps++;
      assert.ok(N.length <= 1, `step ${step}, t = ${sim.t.toFixed(3)} s: ${N.length} arrows`);
      N.forEach((f) => {
        const away = Math.hypot(f.x - c.x, f.y - c.y);
        assert.ok(away < 1.2 * ball.r, `t = ${sim.t.toFixed(3)} s: arrow ${away.toFixed(3)} m from the ball`);
        const size = Math.hypot(f.fx, f.fy) / mg;
        // On a cycloid N = 2mg cos(slope), released from rest.
        const theta = Math.acos(Math.max(-1, Math.min(1, 1 - (2.51 - c.y))));
        if (c.x > 1 && c.x < 3) assert.ok(Math.abs(size / (2 * Math.sin(theta / 2)) - 1) < 0.25, `t = ${sim.t.toFixed(3)} s: N = ${size.toFixed(2)} mg`);
        shown++;
      });
    });
    assert.ok(shown > 0.98 * steps, `step ${step}: shown for ${shown} of ${steps} steps`);
  });
});

test('the normal force arrow goes as soon as the ball leaves the end of the track, not at a small hop', () => {
  const { scene, ball, mg } = brachistochrone(0.08, 2.4); // touching the track from the start
  const end = Math.PI + 1.5 + 0.018;
  STEPS.forEach((step) => {
    const sim = P.createSim(scene);
    sim.h = step;
    const arrows = (opts) => sim.forcesOn(ball.id, opts).filter((f) => f.label === 'N' && Math.hypot(f.fx, f.fy) > 0.01 * mg).length;
    let hops = 0, past = 0; // a contact point is up to one step (at 6.2 m/s) behind the ball
    run(sim, 1.5, () => {
      const { x } = sim.readBody(ball.id), touching = arrows(), shown = arrows({ hold: true });
      const at = `step ${step}, t = ${sim.t.toFixed(4)} s, x = ${x.toFixed(3)} m`;
      if (x > 0.5 && x < end) { assert.equal(shown, 1, `${at}: ${shown} arrows on the track`); if (!touching) hops++; }
      if (x > end + 7 * step && !touching) { assert.equal(shown, 0, `${at}: an arrow off the track`); past++; }
    });
    assert.ok(past > 0, 'the ball left the track');
    if (step === STEPS[0]) assert.ok(hops > 2, `it hops on the way: ${hops} steps`);
  });
});

test('where the next plank takes over, the normal force arrow is the mean force of the last 1/30 s', () => {
  STEPS.forEach((step) => {
    // Each plank slopes 2° more than the last, and they overlap.
    const scene = emptyScene();
    let x = -0.5, y = 0;
    for (let i = 0; i < 6; i++) {
      const angle = (i * 2 * Math.PI) / 180, w = 0.5, h = 0.1;
      const p = S.makeBody(scene, 'plank', x + (w / 2) * Math.cos(angle) + (h / 2) * Math.sin(angle), y + (w / 2) * Math.sin(angle) - (h / 2) * Math.cos(angle));
      Object.assign(p, { angle, w: w + 0.036, h, fixed: true, friction: 0, staticFriction: 0, restitution: 0 });
      scene.bodies.push(p);
      x += w * Math.cos(angle); y += w * Math.sin(angle);
    }
    const ball = S.makeBody(scene, 'ball', -0.4, 0.1);
    Object.assign(ball, { r: 0.1, mass: 1, vx: 2, friction: 0, staticFriction: 0, restitution: 0 });
    scene.bodies.push(ball);
    const sim = P.createSim(scene);
    sim.h = step;
    const size = (opts) => {
      const N = sim.forcesOn(ball.id, opts).filter((f) => f.label === 'N' && Math.hypot(f.fx, f.fy) > 0.1);
      if (opts) assert.ok(N.length <= 1, `step ${step}, t = ${sim.t.toFixed(3)} s: ${N.length} arrows`);
      return Math.hypot(N.reduce((sum, f) => sum + f.fx, 0), N.reduce((sum, f) => sum + f.fy, 0));
    };
    const window = Math.ceil(1 / 30 / step - 1e-6), raw = [];
    run(sim, 1.2, () => {
      raw.push(size());
      if (sim.t < 0.05) return;
      const mean = raw.slice(-window).reduce((sum, n) => sum + n, 0) / window, shown = size({ hold: true });
      assert.ok(Math.abs(shown - mean) < 0.15 * 9.81, `step ${step}, t = ${sim.t.toFixed(3)} s: shown ${shown.toFixed(2)} N, mean ${mean.toFixed(2)} N`);
    });
    assert.ok(sim.readBody(ball.id).x > 1, 'the ball crossed at least three joints');
  });
});

test('a bounce keeps its arrow for 0.15 s', () => {
  const scene = emptyScene(true);
  const ball = S.makeBody(scene, 'ball', 0, 1);
  Object.assign(ball, { r: 0.1, mass: 1, restitution: 1 });
  scene.bodies.push(ball);
  scene.world.floorRestitution = 1;
  const sim = P.createSim(scene);
  let shown = 0;
  run(sim, 0.8, () => { if (sim.forcesOn(ball.id, { hold: true }).some((f) => f.label === 'N' && f.fy > 100)) shown += sim.h; });
  assert.ok(Math.abs(shown - 0.15) < 0.01, `bounce arrow shown for ${shown} s`);
});

// Balls in a row, touching unless given an x, with nothing else acting.
function row(specs) {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const balls = specs.map((spec, i) => {
    const b = S.makeBody(scene, 'ball', 0.4 * i, 2);
    Object.assign(b, { r: 0.2, mass: 1, friction: 0, staticFriction: 0, restitution: 1 }, spec);
    scene.bodies.push(b);
    return b;
  });
  const sim = P.createSim(scene);
  run(sim, 1);
  return balls.map((b) => sim.readBody(b.id));
}

test('a ball hitting a row of touching balls passes its momentum on pair by pair', () => {
  const near = (specs, want) => row(specs).forEach((r, i) => assert.ok(Math.abs(r.vx - want[i]) < 1e-6, `ball ${i + 1}: ${r.vx} m/s, not ${want[i]}`));
  const fast = { x: -1, vx: 3 };
  near([fast, {}, {}, {}], [0, 0, 0, 3]);
  near([{ x: 0, vx: 3 }, {}, {}, {}], [0, 0, 0, 3]); // touching from the start
  near([fast, {}, {}, { mass: 3 }], [-1.5, 0, 0, 1.5]);
  near([{ ...fast, mass: 2 }, {}, {}, {}], [1 / 9, 4 / 9, 4 / 3, 4]);
});

test('a ball on a taut rod or rope is struck as part of it', () => {
  for (const kind of ['rod', 'rope']) {
    for (const top of [-1, 1]) {
      const scene = emptyScene();
      scene.world.gravity = 0;
      const [a, b] = [-1, 0].map((x) => { const q = S.makeBody(scene, 'ball', x, 3); Object.assign(q, { r: 0.2, mass: 1, friction: 0, staticFriction: 0, restitution: 1 }); scene.bodies.push(q); return q; });
      a.vx = 3;
      const l = S.makeLink(scene, kind, null, { x: top, y: 5 }, b.id, { x: 0, y: 0 });
      l.length = S.linkLength(scene, l);
      scene.links.push(l);
      const sim = P.createSim(scene);
      while (sim.readBody(b.id).speed < 1e-6) sim.step();
      // The rope to the right goes slack and lets go; the rest take away the push along the line.
      const L = Math.hypot(top, 2), u = { x: -top / L, y: -2 / L };
      const hold = kind === 'rod' || u.x > 0 ? u.x : 0;
      const J = 6 / (2 - hold * hold);
      const got = [sim.readBody(a.id).vx, sim.readBody(b.id).vx, sim.readBody(b.id).vy];
      [3 - J, J * (1 - hold * u.x), -J * hold * u.y].forEach((v, i) => assert.ok(Math.abs(got[i] - v) < 0.02, `${kind} from ${top}: ${got[i]} m/s, not ${v}`));
    }
  }
});

test('balls struck on slack or taut ropes and rods never gain energy', () => {
  let seed = 7;
  const pick = (a, b) => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647; };
  for (let k = 0; k < 120; k++) {
    const scene = emptyScene();
    scene.world.gravity = 0;
    const ball = (x, y, vx) => { const b = S.makeBody(scene, 'ball', x, y); Object.assign(b, { r: pick(0.1, 0.4), mass: pick(0.3, 4), restitution: pick(0.3, 1), vx }); scene.bodies.push(b); return b; };
    ball(-1.5, 3 + pick(-0.25, 0.25), pick(2, 6));
    const hung = ball(0, 3, 0);
    const l = S.makeLink(scene, k % 3 ? 'rope' : 'rod', null, { x: pick(-1.5, 1.5), y: 4.5 }, hung.id, { x: 0, y: 0 });
    l.length = S.linkLength(scene, l) + (k % 3 === 2 ? pick(0, 0.02) : 0);
    scene.links.push(l);
    const sim = P.createSim(scene);
    sim.h = STEPS[k % 2];
    const start = sim.totals().E;
    let most = 0;
    run(sim, 1, () => { most = Math.max(most, sim.totals().E / start); });
    assert.ok(most <= 1 + 1e-3, `case ${k} (${l.kind}): energy rose to ${most} of its start`);
  }
});

test('friction in a glancing impact turns both balls and keeps the angular momentum', () => {
  const spin = (r) => r.reduce((sum, q) => sum + 0.5 * 0.04 * q.omega + (q.x * q.vy - (q.y - 2) * q.vx), 0);
  const r = row([{ x: -1, y: 2.1, vx: 3, friction: 0.4, staticFriction: 0.4 }, { friction: 0.4, staticFriction: 0.4 }]);
  assert.ok(Math.abs(r[0].omega) > 1 && Math.abs(r[0].omega - r[1].omega) < 1e-6, `spins ${r[0].omega}, ${r[1].omega}`);
  assert.ok(Math.abs(spin(r) - -0.3) < 1e-3, `angular momentum ${spin(r)}, not −0.3`);
  assert.ok(Math.abs(r[0].vx + r[1].vx - 3) < 1e-9 && Math.abs(r[0].vy + r[1].vy) < 1e-9);
});

test('steps are 1/480 s, shortened only by stiff springs; an old file’s accuracy is ignored', () => {
  const stepFor = (extra) => {
    const scene = emptyScene();
    const ball = S.makeBody(scene, 'ball', 0, 2);
    scene.bodies.push(ball);
    if (extra) extra(scene, ball);
    return P.createSim(scene).h;
  };
  assert.equal(stepFor(), 1 / 480);
  const solidRope = (scene, ball) => {
    const l = S.makeLink(scene, 'rope', null, { x: 0, y: 3 }, ball.id, { x: 0, y: 0 });
    l.length = S.linkLength(scene, l); l.solid = true; scene.links.push(l);
  };
  assert.equal(stepFor(solidRope), 1 / 480);
  const stiffSpring = (scene, ball) => {
    const l = S.makeLink(scene, 'spring', null, { x: 0, y: 3 }, ball.id, { x: 0, y: 0 });
    l.k = 100000; scene.links.push(l);
  };
  assert.ok(stepFor(stiffSpring) < 1 / 1000);
  const old = JSON.parse(S.serialize(emptyScene()));
  old.world.accuracy = 'veryFine';
  const { scene } = S.parse(JSON.stringify(old));
  assert.ok(!('accuracy' in scene.world));
  assert.equal(P.createSim(scene).h, 1 / 480);
});

test('fitting the view leaves out an object far from the rest', () => {
  const scene = E.list.find((e) => e.id === 'pendulum').build();
  const runaway = S.makeBody(scene, 'ball', 800, 40);
  runaway.name = 'Runaway';
  scene.bodies.push(runaway);
  const { box, far } = S.fitBox(scene);
  assert.deepEqual(far.map((f) => f.name), ['Runaway']);
  assert.ok(box.maxX < 10 && box.minY === 0, JSON.stringify(box));
});

// ---------- Merged and cut shapes ----------

globalThis.earcut = require(path.join(__dirname, '../js/vendor/earcut.min.js'));
globalThis.polygonClipping = require(path.join(__dirname, '../js/vendor/polygon-clipping.min.js'));
require(path.join(__dirname, '../js/shapes.js'));
const SH = globalThis.PPM.shapes;

function customFrom(scene, multi, props = {}) {
  const placed = SH.placeOutline(multi);
  const b = S.makeBody(scene, 'box', 0, 0);
  ['w', 'h'].forEach((k) => delete b[k]);
  Object.assign(b, placed, props);
  delete b.area;
  scene.bodies.push(b);
  return b;
}

test('merging two overlapping boxes gives the union area, total mass and the right centroid', () => {
  const scene = emptyScene();
  const a = S.makeBody(scene, 'box', 0, 0); a.w = 2; a.h = 1;
  const b = S.makeBody(scene, 'box', 1, 0.5); b.w = 1; b.h = 2;
  const multi = SH.union([a, b]);
  const placed = SH.placeOutline(multi);
  // The boxes overlap where x is 0.5 to 1 and y is −0.5 to 0.5, so the union is 2 + 2 − 0.5 m².
  assert.ok(Math.abs(placed.area - 3.5) < 1e-9, `area ${placed.area}`);
  const m = customFrom(scene, multi, { mass: 3 });
  const sim = P.createSim(scene);
  const pb = sim.bodies.get(m.id);
  assert.ok(Math.abs(pb.getMass() - 3) < 1e-9, `mass ${pb.getMass()}`);
  assert.ok(Math.hypot(pb.getLocalCenter().x, pb.getLocalCenter().y) < 1e-6, 'centroid at the body origin');
});

test('a hollow box cut with subtract holds a ball inside it', () => {
  const scene = emptyScene(true);
  const outer = S.makeBody(scene, 'box', 0, 1.015); outer.w = 2; outer.h = 2;
  const inner = S.makeBody(scene, 'box', 0, 1.1); inner.w = 1.6; inner.h = 1.6;
  const frame = SH.difference(outer, inner);
  assert.equal(frame.length, 1);
  assert.equal(frame[0].length, 2, 'outer ring and one hole');
  const box = customFrom(scene, frame, { mass: 5 });
  const ball = S.makeBody(scene, 'ball', 0, 1.5); ball.r = 0.2; ball.vx = 6; ball.restitution = 0.8;
  scene.bodies.push(ball);
  const sim = P.createSim(scene);
  for (let i = 0; i < 240 * 3; i++) {
    sim.step();
    const r = sim.readBody(ball.id);
    const bx = sim.readBody(box.id);
    assert.ok(Math.abs(r.x - bx.x) < 0.8 && r.y - bx.y < 0.8 && r.y - bx.y > -0.8, `ball escaped at t = ${sim.t.toFixed(2)}`);
  }
});

test('custom shapes survive saving and opening', () => {
  const scene = emptyScene();
  const ring = SH.difference(Object.assign(S.makeBody(scene, 'ball', 0, 2), { r: 1 }), Object.assign(S.makeBody(scene, 'ball', 0, 2), { r: 0.7 }));
  customFrom(scene, ring, { name: 'Ring' });
  const { scene: back, skipped } = S.parse(S.serialize(scene));
  assert.equal(skipped, 0);
  const r = back.bodies.find((b) => b.name === 'Ring');
  assert.ok(r && r.kind === 'custom' && Math.abs(S.area(r) - Math.PI * (1 - 0.49)) < 0.02, 'ring area');
  assert.ok(!S.containsPoint(r, { x: 0, y: 2 }), 'the hole is empty');
  assert.ok(S.containsPoint(r, { x: 0.85, y: 2 }), 'the ring is solid');
});

// ---------- Solid rods and ropes ----------

function bridge(solid) {
  const scene = emptyScene();
  const left = S.makeBody(scene, 'wall', -1.5, 1); left.fixed = true;
  const right = S.makeBody(scene, 'wall', 1.5, 1); right.fixed = true;
  const pin = S.makeBody(scene, 'ball', -1.2, 2); pin.r = 0.05; pin.mass = 0.1;
  scene.bodies.push(left, right, pin);
  // A rod from the background at (-1.2, 2) to the background at (1.2, 2) needs one body end,
  // so pin one end to a small ball hinged to the background.
  const hinge = S.makeLink(scene, 'hinge', pin.id, { x: 0, y: 0 }, null, { x: -1.2, y: 2 });
  const rod = S.makeLink(scene, 'rod', pin.id, { x: 0, y: 0 }, null, { x: 1.2, y: 2 });
  rod.length = 2.4; rod.solid = solid; rod.mass = 1;
  scene.links.push(hinge, rod);
  const ball = S.makeBody(scene, 'ball', 0, 3); ball.r = 0.15;
  scene.bodies.push(ball);
  return { scene, ball };
}

test('a ball lands on a solid rod but falls through an ideal one', () => {
  [true, false].forEach((solid) => {
    const { scene, ball } = bridge(solid);
    const sim = P.createSim(scene);
    run(sim, 1.5);
    const y = sim.readBody(ball.id).y;
    if (solid) assert.ok(y > 2, `ball should rest on the rod, y = ${y}`);
    else assert.ok(y < 1.5, `ball should fall through, y = ${y}`);
  });
});

test('a solid rod pivoted at one end swings with period 2π√(2L/3g)', () => {
  const scene = emptyScene();
  const L = 1.5;
  const theta = 4 * Math.PI / 180;
  const tip = S.makeBody(scene, 'ball', L * Math.sin(theta), 5 - L * Math.cos(theta)); tip.r = 0.01; tip.mass = 0.0001;
  scene.bodies.push(tip);
  const rod = S.makeLink(scene, 'rod', null, { x: 0, y: 5 }, tip.id, { x: 0, y: 0 });
  rod.length = L; rod.solid = true; rod.mass = 2;
  scene.links.push(rod);
  const sim = P.createSim(scene);
  const samples = [];
  run(sim, 10, () => samples.push([sim.t, sim.readBody(tip.id).x]));
  const cross = upwardCrossings(samples, 0);
  const period = (cross[cross.length - 1] - cross[0]) / (cross.length - 1);
  const expected = 2 * Math.PI * Math.sqrt((2 * L) / (3 * 9.81));
  assert.ok(Math.abs(period - expected) / expected < 0.01, `period ${period} vs ${expected}`);
});

test('a hanging solid rope keeps its length and counts its own energy', () => {
  const scene = emptyScene();
  const weight = S.makeBody(scene, 'box', 0.8, 3.5); weight.mass = 1;
  scene.bodies.push(weight);
  const rope = S.makeLink(scene, 'rope', null, { x: 0, y: 4 }, weight.id, { x: 0, y: 0 });
  rope.length = 2; rope.solid = true; rope.mass = 0.5;
  scene.links.push(rope);
  const sim = P.createSim(scene);
  run(sim, 4);
  const r = sim.readBody(weight.id);
  const d = Math.hypot(r.x, r.y - 4);
  assert.ok(d <= 2 * 1.01, `rope stretched to ${d}`);
  assert.ok(sim.solidPoints(rope.id).length > 10, 'made of many links');
  const e = sim.connectorEnergy();
  assert.ok(e.GPE !== 0, 'the rope has gravitational energy of its own');
});

test('a solid rope slung between two fixed pegs catches a falling ball', () => {
  const scene = emptyScene(true);
  const p1 = S.makeBody(scene, 'ball', -2, 3); p1.r = 0.1; p1.fixed = true;
  const p2 = S.makeBody(scene, 'ball', 2, 3); p2.r = 0.1; p2.fixed = true;
  const ball = S.makeBody(scene, 'ball', 0.3, 4.5); ball.r = 0.3; ball.mass = 1;
  scene.bodies.push(p1, p2, ball);
  const rope = S.makeLink(scene, 'rope', p1.id, { x: 0, y: 0 }, p2.id, { x: 0, y: 0 });
  rope.length = 4.6; rope.solid = true; rope.mass = 0.3;
  scene.links.push(rope);
  const sim = P.createSim(scene);
  run(sim, 4);
  assert.ok(sim.readBody(ball.id).y > 1, `ball should hang in the rope, y = ${sim.readBody(ball.id).y}`);
});

test('objects attached to the background still land on the floor', () => {
  ['rope', 'rod', 'hinge'].forEach((kind) => {
    const scene = emptyScene(true);
    const box = S.makeBody(scene, 'box', 2.5, 1); box.w = 0.6; box.h = 0.6;
    scene.bodies.push(box);
    // Hung from a point whose reach (3 m) goes below the floor, so the swing must hit it.
    const l = kind === 'hinge'
      ? S.makeLink(scene, 'hinge', box.id, { x: -0.3, y: 0.3 }, null, { x: 2.2, y: 1.3 })
      : S.makeLink(scene, kind, null, { x: 0, y: 2.5 }, box.id, { x: 0, y: 0 });
    if (kind !== 'hinge') l.length = 3;
    scene.links.push(l);
    const sim = P.createSim(scene);
    let lowest = Infinity;
    run(sim, 3, () => {
      const pose = sim.pose(box.id);
      S.vertices(box).forEach((v) => { lowest = Math.min(lowest, S.toWorld(pose, v).y); });
    });
    assert.ok(lowest > -0.02, `${kind}: went ${(-lowest).toFixed(2)} m below the floor`);
  });
});

test('world viscosity defaults to zero and old files preserve drag-free motion', () => {
  const scene = emptyScene(); scene.world.gravity = 0;
  assert.equal(scene.world.viscosity, 0);
  const b = S.makeBody(scene, 'ball', 0, 0); b.vx = 2; scene.bodies.push(b);
  delete scene.world.viscosity;
  const restored = S.parse(S.serialize(scene)).scene;
  assert.equal(restored.world.viscosity, 0);
  const sim = P.createSim(restored); run(sim, 1);
  assert.ok(Math.abs(sim.readBody(b.id).vx - 2) < 1e-9);
});

test('Stokes drag gives terminal speed mg/(6πrη) and the expected velocity decay', () => {
  const scene = emptyScene(); scene.world.dragModel = 'linear'; scene.world.linearDragSource = 'stokes'; scene.world.viscosity = 0.2;
  const b = S.makeBody(scene, 'ball', 0, 500); b.r = 0.2; b.mass = 0.2; scene.bodies.push(b);
  const sim = P.createSim(scene); run(sim, 5);
  const vt = b.mass * scene.world.gravity / (6 * Math.PI * b.r * scene.world.viscosity);
  assert.ok(Math.abs(-sim.readBody(b.id).vy - vt) / vt < 0.001);
  const free = emptyScene(); free.world.gravity = 0; free.world.dragModel = 'linear'; free.world.linearDragSource = 'stokes'; free.world.viscosity = 0.05;
  const ball = S.makeBody(free, 'ball', 0, 0); ball.r = 0.25; ball.mass = 1; ball.vx = 3; free.bodies.push(ball);
  const decay = P.createSim(free); run(decay, 1);
  const expected = 3 * Math.exp(-6 * Math.PI * ball.r * free.world.viscosity / ball.mass * decay.t);
  assert.ok(Math.abs(decay.readBody(ball.id).vx - expected) / expected < 0.001);
});

test('maximum Stokes viscosity is stable and inactive quadratic settings do not interfere', () => {
  for (const drag of [0, S.LIMITS.drag[1]]) {
    const scene = emptyScene(); scene.world.gravity = 0; scene.world.dragModel = 'linear'; scene.world.linearDragSource = 'stokes'; scene.world.viscosity = S.LIMITS.viscosity[1];
    const b = S.makeBody(scene, 'ball', 0, 0); b.r = S.LIMITS.r[1]; b.mass = S.LIMITS.mass[0]; b.vx = 500; b.drag = drag;
    scene.bodies.push(b); const sim = P.createSim(scene); let previous = b.vx;
    for (let i = 0; i < 240; i++) {
      sim.step(); const r = sim.readBody(b.id);
      assert.ok(Number.isFinite(r.x) && Number.isFinite(r.vx));
      assert.ok(r.vx >= 0 && r.vx <= previous); previous = r.vx;
    }
  }
});

test('viscosity updates live without resetting time and tracks mass changes', () => {
  const scene = emptyScene(); scene.world.gravity = 0;
  const b = S.makeBody(scene, 'box', 0, 0); b.vx = 2; scene.bodies.push(b);
  const sim = P.createSim(scene); run(sim, 0.1); const time = sim.t;
  scene.world.dragModel = 'linear'; scene.world.linearDragSource = 'stokes'; scene.world.viscosity = 0.5; sim.syncParams(); assert.equal(sim.t, time);
  const c = 6 * Math.PI * Math.sqrt(S.area(b) / Math.PI) * scene.world.viscosity;
  assert.ok(Math.abs(sim.bodies.get(b.id).getLinearDamping() - c / b.mass) < 1e-9);
  b.mass *= 2; sim.syncParams();
  assert.ok(Math.abs(sim.bodies.get(b.id).getLinearDamping() - c / b.mass) < 1e-9);
  run(sim, sim.t + 0.1); assert.ok(sim.readBody(b.id).vx < 2);
  scene.world.viscosity = 0; sim.syncParams(); const vx = sim.readBody(b.id).vx;
  run(sim, sim.t + 0.1); assert.ok(Math.abs(sim.readBody(b.id).vx - vx) < 1e-9);
});

test('viscosity files round-trip and invalid or out-of-range values are normalized', () => {
  for (const [value, expected] of [[0.123, 0.123], [-1, 0], [100, 1], ['bad', 0], [null, 0]]) {
    const scene = emptyScene(); scene.world.viscosity = value;
    assert.equal(S.parse(S.serialize(scene)).scene.world.viscosity, expected);
  }
});

test('solid connectors receive world drag and update it live', () => {
  const { scene } = bridge(true); scene.world.dragModel = 'linear'; scene.world.linearDragSource = 'stokes'; scene.world.viscosity = 1;
  const sim = P.createSim(scene);
  let coefficient = 0;
  for (let pb = sim.world.getBodyList(); pb; pb = pb.getNext()) {
    if (pb.isDynamic() && !pb.getUserData()) coefficient += pb.getLinearDamping() * pb.getMass();
  }
  const rod = scene.links.find(l => l.kind === 'rod');
  const expected = 6 * Math.PI * Math.sqrt(rod.length * 0.06 / Math.PI);
  assert.ok(Math.abs(coefficient - expected) < 1e-9);
  run(sim, 0.5);
  scene.world.viscosity = 0; sim.syncParams();
  for (let pb = sim.world.getBodyList(); pb; pb = pb.getNext()) assert.equal(pb.getLinearDamping(), 0);
});

test('terminal-velocity example reaches 99% speed after about one-third of the drop', () => {
  const example = E.list.find(ex => ex.id === 'terminal-velocity');
  const scene = example.build();
  assert.equal(scene.bodies.length, 2); assert.equal(scene.links.length, 0);
  const [free, drag] = scene.bodies;
  const physicalProperties = b => Object.fromEntries(Object.entries(b).filter(([key]) => !['id', 'name', 'x', 'color', 'dragModel'].includes(key)));
  assert.deepEqual(physicalProperties(free), physicalProperties(drag), 'only their positions, names, IDs, colors and drag choices differ');
  assert.equal(free.dragModel, 'none'); assert.equal(drag.dragModel, 'world');
  assert.equal(scene.world.dragModel, 'quadratic');
  assert.equal(example.track.name, drag.name); assert.equal(example.track.group, 'velocity');
  const terminalSpeed = Math.sqrt(drag.mass * scene.world.gravity / scene.world.drag);
  assert.equal(terminalSpeed, 3);
  const height = drag.y - drag.r;
  assert.equal(height, 6);
  const sim = P.createSim(scene);
  let thresholdFraction = null, atThird = null, checkedPlateau = false;
  while (sim.t < 4) {
    sim.step(); const d = sim.readBody(drag.id), f = sim.readBody(free.id);
    const fraction = (drag.y - d.y) / height;
    if (thresholdFraction === null && -d.vy >= 0.99 * terminalSpeed) thresholdFraction = fraction;
    if (!atThird && fraction >= 1 / 3) atThird = { drag: d.vy, free: f.vy };
    if (fraction > 0.5 && fraction < 0.9) {
      assert.ok(Math.abs(-d.vy - terminalSpeed) / terminalSpeed < 0.002);
      checkedPlateau = true;
    }
  }
  assert.ok(thresholdFraction > 0.29 && thresholdFraction < 0.36, `99% reached at ${thresholdFraction} of the drop`);
  assert.ok(Math.abs(-atThird.drag - terminalSpeed) / terminalSpeed < 0.01);
  assert.ok(-atThird.free > 2 * terminalSpeed, 'the drag-free ball is still accelerating');
  assert.equal(checkedPlateau, true);
  for (const b of [free, drag]) {
    const reading = sim.readBody(b.id);
    assert.ok(Math.abs(reading.vy) < 0.01, `${b.name} should stop after landing`);
    assert.ok(reading.y < b.r + 0.03);
  }
});

function addBody(scene, type, x, y, props) {
  const b = Object.assign(S.makeBody(scene, type, x, y), props);
  scene.bodies.push(b);
  return b;
}

// Box2D collides polygons with a thin skin, so physics.js insets their pieces. Objects must
// still have their exact mass and inertia, rest on their drawn outlines, and not jump.
test('inset collision pieces keep exact mass, center and rotational inertia', () => {
  const scene = emptyScene(false); scene.world.gravity = 0;
  const box = addBody(scene, 'box', 0, 0, { w: 0.4, h: 0.4, mass: 2, vx: 1, omega: 3 });
  const wedge = addBody(scene, 'wedge', 3, 0, { w: 1, h: 0.6, mass: 1, omega: 2, fixed: false });
  const locked = addBody(scene, 'box', 6, 0, { w: 0.3, h: 0.3, mass: 0.5, vx: 2, lockRotation: true });
  const sim = P.createSim(scene);
  const rb = sim.readBody(box.id);
  assert.ok(Math.abs(rb.px - 2) < 1e-9);
  assert.ok(Math.abs(rb.KEr - 0.5 * (2 * (0.16 + 0.16) / 12) * 9) < 1e-9);
  const rw = sim.readBody(wedge.id);
  assert.ok(Math.abs(rw.x - 3) < 1e-9 && Math.abs(rw.y) < 1e-9, 'center of mass stays at the centroid');
  assert.ok(Math.abs(rw.KEr - 0.5 * (1 * (1 + 0.36) / 18) * 4) < 1e-9);
  assert.ok(Math.abs(sim.readBody(locked.id).px - 1) < 1e-9);
  box.mass = 4; sim.updateBody(box);
  assert.ok(Math.abs(sim.readBody(box.id).px - 4) < 1e-9, 'editing a property keeps the exact mass');
});

test('a block snapped onto a ramp or the floor rests there without jumping', () => {
  const scene = emptyScene(true);
  const theta = Math.PI / 6;
  addBody(scene, 'wedge', -2.5 + 5 / 3, 5 * Math.tan(theta) / 3, { w: 5, h: 5 * Math.tan(theta), fixed: true, friction: 1 });
  const onRamp = addBody(scene, 'box', -1.2, 2.2, { w: 0.4, h: 0.4, angle: -theta, friction: 1, restitution: 0 });
  const onFloor = addBody(scene, 'box', 4, 0.21, { w: 0.4, h: 0.4, friction: 1, restitution: 0 });
  for (const b of [onRamp, onFloor]) {
    const d = S.contactSnap(scene, new Set([b.id]), 0.5);
    assert.ok(d, 'snaps into contact');
    b.x += d.x; b.y += d.y;
  }
  const sim = P.createSim(scene);
  const n = { x: Math.sin(theta), y: Math.cos(theta) }; // the ramp's outward normal
  const start = { x: onRamp.x, y: onRamp.y };
  // A contact may settle a little within Box2D's slop, but nothing may push the block out.
  for (let i = 0; i < 30; i++) {
    sim.step();
    const p = sim.readBody(onRamp.id);
    const off = (p.x - start.x) * n.x + (p.y - start.y) * n.y;
    assert.ok(off < 1e-5 && off > -3e-3, `no jump off the slope (${off})`);
    const dy = sim.readBody(onFloor.id).y - onFloor.y;
    assert.ok(dy < 1e-5 && dy > -3e-3, `no jump off the floor (${dy})`);
    assert.ok(Math.hypot(p.vx, p.vy) < 0.02, 'the block stays at rest on the slope');
  }
});

test('objects settle exactly on their drawn outlines, and thin planks keep their shape', () => {
  const scene = emptyScene(true);
  const box = addBody(scene, 'box', 0, 0.3, { w: 0.4, h: 0.4, restitution: 0 });
  const plank = addBody(scene, 'plank', 2, 0.1, { w: 1, h: 0.02, restitution: 0 });
  const top = addBody(scene, 'box', 0, 0.75, { w: 0.3, h: 0.3, restitution: 0 });
  const sim = P.createSim(scene);
  run(sim, 2);
  const yb = sim.readBody(box.id).y, yp = sim.readBody(plank.id).y, yt = sim.readBody(top.id).y;
  // Within Box2D's resting band, so the outlines look flush.
  assert.ok(Math.abs(yb - 0.2) < 2e-3, `box rests on the floor (${yb})`);
  // A plank this thin cannot be inset fully, so it may rest up to linearSlop (5 mm) high.
  assert.ok(Math.abs(yp - 0.01) < 5e-3, `thin plank rests on the floor (${yp})`);
  assert.ok(Math.abs(yt - (yb + 0.35)) < 2e-3, `box rests on the box below (${yt - yb})`);
});

test('a merged shape keeps its exact mass and inertia and stays smooth across its seams', () => {
  globalThis.earcut = globalThis.earcut || require(path.join(__dirname, '../js/vendor/earcut.min.js'));
  globalThis.polygonClipping = globalThis.polygonClipping || require(path.join(__dirname, '../js/vendor/polygon-clipping.min.js'));
  require(path.join(__dirname, '../js/shapes.js'));
  // An L made of two rectangles: mass and inertia from their parts and the parallel-axis theorem.
  const scene = emptyScene(false); scene.world.gravity = 0;
  const L = addBody(scene, 'custom', 0, 0, { paths: [[[[0.5, -0.5], [0.5, -0.3], [-0.3, -0.3], [-0.3, 0.5], [-0.5, 0.5], [-0.5, -0.5]]]], mass: 3, omega: 2, vx: 1 });
  const parts = [{ a: 0.2, c: [0, -0.4], I: 0.2 * (1 + 0.04) / 12 }, { a: 0.16, c: [-0.4, 0.1], I: 0.16 * (0.04 + 0.64) / 12 }];
  const area = 0.36, cx = (0.2 * 0 + 0.16 * -0.4) / area, cy = (0.2 * -0.4 + 0.16 * 0.1) / area;
  const I = (3 / area) * parts.reduce((sum, p) => sum + p.I + p.a * ((p.c[0] - cx) ** 2 + (p.c[1] - cy) ** 2), 0);
  const sim = P.createSim(scene); const r = sim.readBody(L.id);
  assert.ok(Math.abs(r.px / r.vx - 3) < 1e-9, 'mass');
  assert.ok(Math.abs(r.x - cx) < 1e-9 && Math.abs(r.y - cy) < 1e-9);
  assert.ok(Math.abs(r.KEr - 0.5 * I * 4) < 1e-9);
  // A box sliding over a platform whose cut-outs put seams under its top stays flush.
  const s2 = emptyScene(false);
  addBody(s2, 'custom', 0, 1, { fixed: true, friction: 0, paths: [[[[-2, -0.2], [-0.8, -0.2], [-0.8, 0.05], [-0.6, 0.05], [-0.6, -0.2], [0.5, -0.2], [0.5, 0.1], [0.7, 0.1], [0.7, -0.2], [2, -0.2], [2, 0.2], [-2, 0.2]]]] });
  const box = addBody(s2, 'box', -1.8, 1.3, { w: 0.2, h: 0.2, friction: 0, restitution: 0, vx: 2 });
  const sim2 = P.createSim(s2);
  while (sim2.readBody(box.id).x < 1.8) {
    sim2.step();
    const q = sim2.readBody(box.id);
    assert.ok(Math.abs(q.y - 1.3) < 2e-3, `rides flush on the platform (${q.y - 1.3})`);
    assert.ok(q.vx > 1.99, 'keeps its speed across the seams');
  }
});

test('objects joined by a rope or rod still collide with each other', () => {
  for (const [kind, solid] of [['rope', false], ['rope', true], ['rod', false]]) {
    const scene = emptyScene(false); scene.world.gravity = 0;
    const a = addBody(scene, 'box', 0, 0, { w: 0.4, h: 0.4, restitution: 0 });
    // The rod is attached to the far sides, so it lets the boxes meet; the rope is slack.
    const b = addBody(scene, 'box', 1, 0, { w: 0.4, h: 0.4, restitution: 0, vx: kind === 'rod' ? 0 : -2 });
    const la = kind === 'rod' ? { x: -0.2, y: 0 } : { x: 0, y: 0.1 };
    const lb = kind === 'rod' ? { x: 0.2, y: 0 } : { x: 0, y: 0.1 };
    const l = S.makeLink(scene, kind, a.id, la, b.id, lb);
    if (kind === 'rod') l.length = 0.9; else l.length = 2;
    l.solid = solid;
    scene.links.push(l);
    if (kind === 'rod') { b.x = 1.4; } // anchors 1.4 − 0.2 − 0.2 = 1.0 apart; the rod pulls them to 0.9
    const sim = P.createSim(scene);
    run(sim, 1);
    const gap = sim.readBody(b.id).x - sim.readBody(a.id).x;
    assert.ok(gap > 0.4 - 3e-3, `${solid ? 'solid ' : ''}${kind}: the boxes do not pass through each other (${gap})`);
  }
});

test('slow restitution-1 collisions still bounce', () => {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const a = S.makeBody(scene, 'ball', -1, 0); a.r = 0.1; a.restitution = 1; a.vx = 0.05;
  const b = S.makeBody(scene, 'ball', 1, 0); b.r = 0.1; b.restitution = 1; b.vx = -0.05;
  scene.bodies.push(a, b);
  const sim = P.createSim(scene);
  run(sim, 25);
  assert.ok(Math.abs(sim.readBody(a.id).vx + 0.05) < 1e-3, `a vx ${sim.readBody(a.id).vx}`);
  assert.ok(Math.abs(sim.readBody(b.id).vx - 0.05) < 1e-3, `b vx ${sim.readBody(b.id).vx}`);
});

test('a restitution-1 ball bounces back to its drop height every time', () => {
  for (const step of STEPS) {
    const scene = S.createScene();
    const ball = S.makeBody(scene, 'ball', 0, 2); ball.r = 0.2; ball.restitution = 1;
    scene.bodies.push(ball);
    const sim = P.createSim(scene);
    sim.h = step;
    const peaks = [];
    let last = sim.readBody(ball.id);
    run(sim, 10, () => { const r = sim.readBody(ball.id); if (last.vy > 0 && r.vy <= 0) peaks.push(r.y); last = r; });
    assert.ok(peaks.length >= 4, `step ${step}: ${peaks.length} bounces`);
    peaks.forEach((y) => assert.ok(Math.abs(y - 2) < 0.005, `step ${step}: peak ${y}`));
  }
});

test('a pendulum on an ideal rod or rope keeps its energy', () => {
  for (const kind of ['rod', 'rope']) {
    const scene = emptyScene();
    const a = Math.PI / 3;
    const ball = S.makeBody(scene, 'ball', Math.sin(a), -Math.cos(a)); ball.r = 0.05;
    scene.bodies.push(ball);
    scene.links.push(S.makeLink(scene, kind, ball.id, { x: 0, y: 0 }, null, { x: 0, y: 0 }));
    const sim = P.createSim(scene);
    const E0 = sim.totals().E;
    const swing = ball.mass * 9.81 * (1 - Math.cos(a));
    run(sim, 20);
    assert.ok(Math.abs(sim.totals().E - E0) < 0.02 * swing, `${kind}: ${E0} → ${sim.totals().E}`);
  }
});

test('a ball drifting out through the last of an ideal rope’s slack never gains kinetic energy', () => {
  const length = 1.77;
  for (const step of STEPS) {
    for (const speed of [0.05, 0.5, 4, 15]) for (const angle of [0.01, 0.05, 0.15, 0.4]) for (const slack of [0.0005, 0.003, 0.0099]) {
      const scene = emptyScene();
      scene.world.gravity = 0;
      const ball = S.makeBody(scene, 'ball', 0, slack - length);
      ball.r = 0.05; ball.vx = speed * Math.cos(angle); ball.vy = -speed * Math.sin(angle);
      scene.bodies.push(ball);
      const rope = S.makeLink(scene, 'rope', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 0 });
      rope.length = length;
      scene.links.push(rope);
      const sim = P.createSim(scene);
      sim.h = step;
      const what = `step ${step}, ${speed} m/s at ${angle} rad, ${slack} m of slack`;
      let most = 0, taut = false, now = 1;
      for (let i = 0; i < 1500; i++) {
        sim.step();
        const r = sim.readBody(ball.id);
        now = (r.vx * r.vx + r.vy * r.vy) / (speed * speed);
        most = Math.max(most, now);
        // Free until the rope pulls: still in a straight line at its own speed.
        taut = taut || sim.readLink(rope.id).force > 0;
        if (!taut) assert.ok(Math.abs(r.vx - ball.vx) < 1e-9 && Math.abs(r.vy - ball.vy) < 1e-9, `${what}: deflected while free`);
      }
      assert.ok(most <= 1 + 1e-9, `${what}: kinetic energy rose to ${most} of its start`);
      // The jerk takes at most the outward part (sin² 0.4 = 0.15); the circling after it takes nothing.
      if (taut) assert.ok(now > Math.cos(angle) ** 2 - 0.02, `${what}: circling lost energy, down to ${now}`);
    }
  }
});

// A ball (radius r) swinging on a solid rope from the origin, released at angle a from straight down.
function ropePendulum({ a = Math.PI / 3, mass = 1, ropeMass = 0.1, length = 1, r = 0.25, step } = {}) {
  const scene = emptyScene();
  const ball = S.makeBody(scene, 'ball', length * Math.sin(a), -length * Math.cos(a));
  ball.mass = mass; ball.r = r;
  scene.bodies.push(ball);
  const rope = S.makeLink(scene, 'rope', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 0 });
  rope.length = length; rope.solid = true; rope.mass = ropeMass;
  scene.links.push(rope);
  const sim = P.createSim(scene);
  if (step) sim.h = step;
  return { scene, ball, rope, sim };
}

test('a mass swinging on a solid rope keeps its energy and length, never gaining any', () => {
  const cases = [
    {}, { a: Math.PI / 2 }, { mass: 0.01 }, { mass: 100 }, { ropeMass: 1 }, { ropeMass: 0.01 },
    { length: 4.8, ropeMass: 0.48 }, { length: 0.3, ropeMass: 0.03, r: 0.05 }, { step: 1 / 960 }, { step: 1 / 2000 }
  ];
  for (const c of cases) {
    const { sim, rope, scene } = ropePendulum(c);
    const E0 = sim.totals().E;
    const a = c.a || Math.PI / 3, L = c.length || 1;
    const swing = 9.81 * ((c.mass || 1) + (c.ropeMass || 0.1) / 2) * L * (1 - Math.cos(a));
    let gain = 0, stretch = 0;
    run(sim, 20, () => {
      gain = Math.max(gain, sim.totals().E - E0);
      const p = sim.solidPoints(rope.id);
      stretch = Math.max(stretch, Math.hypot(p[0].x - p[p.length - 1].x, p[0].y - p[p.length - 1].y) / L);
    });
    const label = JSON.stringify(c);
    assert.ok(Math.abs(sim.totals().E - E0) < 0.01 * swing, `${label}: energy changed by ${((sim.totals().E - E0) / swing * 100).toFixed(2)}% of the swing`);
    assert.ok(gain < 0.001 * swing, `${label}: energy rose by ${(gain / swing * 100).toFixed(3)}%`);
    assert.ok(stretch < 1.003, `${label}: stretched to ${stretch}`);
    assert.ok(scene.links.length === 1);
  }
});

test('a solid rope pulls with T = mg cos θ + mv²/L and swings with the compound pendulum’s period', () => {
  const { sim, ball, rope } = ropePendulum({ ropeMass: 0.001, r: 0.1 });
  let worst = 0;
  run(sim, 6, () => {
    const p = sim.readBody(ball.id);
    const T = sim.readLink(rope.id).force; // end a is the ball
    worst = Math.max(worst, Math.abs(T - (9.81 * Math.cos(Math.atan2(p.x, -p.y)) + p.speed * p.speed)));
  });
  assert.ok(worst < 0.01 * 9.81, `tension off by up to ${worst} N`);

  const m = 1, rm = 0.5, L = 2, r = 0.25, a = 0.14;
  const swing = ropePendulum({ a, ropeMass: rm, length: L, r });
  const ups = [];
  let last = null;
  run(swing.sim, 20, () => {
    const x = swing.sim.readBody(swing.ball.id).x;
    if (last !== null && last < 0 && x >= 0) ups.push(swing.sim.t - swing.sim.h * x / (x - last));
    last = x;
  });
  const period = (ups[ups.length - 1] - ups[0]) / (ups.length - 1);
  const I = m * L * L + 0.5 * m * r * r + rm * L * L / 3, M = m + rm, d = (m * L + rm * L / 2) / M;
  const expected = 2 * Math.PI * Math.sqrt(I / (M * 9.81 * d)) * (1 + a * a / 16);
  assert.ok(Math.abs(period / expected - 1) < 0.005, `period ${period} s, expected ${expected} s`);
});

test('a solid rope that is snatched taut loses energy and never gains any', () => {
  const scene = emptyScene();
  const ball = S.makeBody(scene, 'ball', 0, -0.3); ball.r = 0.1;
  scene.bodies.push(ball);
  const rope = S.makeLink(scene, 'rope', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 0 });
  rope.length = 1; rope.solid = true;
  scene.links.push(rope);
  const sim = P.createSim(scene);
  const E0 = sim.totals().E;
  let most = -Infinity;
  run(sim, 30, () => { most = Math.max(most, sim.totals().E - E0); });
  assert.ok(most < 0.005, `energy rose by ${most} J`);
  assert.ok(sim.totals().E - E0 < -1, 'the snatch costs energy');
});

test('solid ropes: two masses spinning in space, and a rope pulled straight between two pegs', () => {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const a = S.makeBody(scene, 'ball', -0.5, 0), b = S.makeBody(scene, 'ball', 0.5, 0);
  a.vy = -2; b.vy = 2;
  scene.bodies.push(a, b);
  const rope = S.makeLink(scene, 'rope', a.id, { x: 0, y: 0 }, b.id, { x: 0, y: 0 });
  rope.length = 1; rope.solid = true;
  scene.links.push(rope);
  const sim = P.createSim(scene);
  run(sim, 0.5);
  const E0 = sim.totals().E;
  const spin = () => { const p = sim.readBody(a.id), q = sim.readBody(b.id); return (p.x * p.vy - p.y * p.vx) + (q.x * q.vy - q.y * q.vx); };
  const L0 = spin();
  run(sim, 20);
  assert.ok(Math.abs(sim.totals().E / E0 - 1) < 0.005, `energy ${E0} → ${sim.totals().E}`);
  assert.ok(Math.abs(spin() / L0 - 1) < 0.01, `angular momentum ${L0} → ${spin()}`);

  // Pulled straight, a rope cannot sag without stretching: it stretches a little and holds.
  const bridge = emptyScene(true);
  const p1 = S.makeBody(bridge, 'ball', -2, 3); p1.r = 0.1; p1.fixed = true;
  const p2 = S.makeBody(bridge, 'ball', 2, 3); p2.r = 0.1; p2.fixed = true;
  const ball = S.makeBody(bridge, 'ball', 0.3, 4.5); ball.r = 0.3;
  bridge.bodies.push(p1, p2, ball);
  const line = S.makeLink(bridge, 'rope', p1.id, { x: 0, y: 0 }, p2.id, { x: 0, y: 0 });
  line.length = 4; line.solid = true;
  bridge.links.push(line);
  const held = P.createSim(bridge);
  run(held, 8);
  assert.ok(held.readBody(ball.id).y > 3, `the ball rests on the rope, y = ${held.readBody(ball.id).y}`);
  const pts = held.solidPoints(line.id);
  assert.ok(Math.hypot(pts[0].x + 2, pts[0].y - 3) < 0.005 && Math.hypot(pts[pts.length - 1].x - 2, pts[pts.length - 1].y - 3) < 0.005, 'both ends stay on their pegs');
  assert.ok(held.readLink(line.id).force < 5000, `tension ${held.readLink(line.id).force} N`);

  // A box dropped on it rests there too, and the rope never comes apart at a pin.
  const boxed = emptyScene(true);
  const q1 = S.makeBody(boxed, 'ball', -2, 3); q1.r = 0.1; q1.fixed = true;
  const q2 = S.makeBody(boxed, 'ball', 2, 3); q2.r = 0.1; q2.fixed = true;
  const box = S.makeBody(boxed, 'box', 0.2, 4);
  boxed.bodies.push(q1, q2, box);
  const line2 = S.makeLink(boxed, 'rope', q1.id, { x: 0, y: 0 }, q2.id, { x: 0, y: 0 });
  line2.length = 4; line2.solid = true;
  boxed.links.push(line2);
  const sim2 = P.createSim(boxed);
  const pins = [];
  for (let j = sim2.world.getJointList(); j; j = j.getNext()) if (j.getType() === 'revolute-joint') pins.push(j);
  let gap = 0;
  run(sim2, 8, () => pins.forEach((j) => { const a = j.getAnchorA(), b = j.getAnchorB(); gap = Math.max(gap, Math.hypot(a.x - b.x, a.y - b.y)); }));
  assert.ok(sim2.readBody(box.id).y > 3, `the box rests on the rope, y = ${sim2.readBody(box.id).y}`);
  assert.ok(gap < 0.01, `a pin opened by ${gap} m`);
});

test('force arrows: a block on a ramp feels W, N = mg cos θ and friction μN, each where it acts', () => {
  const scene = E.list.find((e) => /ramp/i.test(e.title)).build();
  const block = scene.bodies.find((b) => b.name === 'Block');
  const sim = P.createSim(scene);
  const atStart = Object.fromEntries(sim.forcesOn(block.id).map((f) => [f.label, f]));
  assert.deepEqual(Object.keys(atStart).sort(), ['N', 'W', 'f'], 'every force shows before time starts');
  assert.equal(sim.t, 0, 'reading the starting forces does not advance the simulation');
  run(sim, 0.5);
  const forces = Object.fromEntries(sim.forcesOn(block.id).map((f) => [f.label, f]));
  assert.ok(Math.abs(Math.hypot(atStart.N.fx, atStart.N.fy) - Math.hypot(forces.N.fx, forces.N.fy)) < 0.02 * block.mass * 9.81, 'the starting normal reaction matches the running one');
  const mag = (f) => Math.hypot(f.fx, f.fy);
  const theta = Math.PI / 6;
  const W = block.mass * 9.81;
  assert.ok(Math.abs(mag(forces.W) - W) < 1e-9);
  assert.ok(Math.abs(mag(forces.N) - W * Math.cos(theta)) < 0.01 * W, `N ${mag(forces.N)}`);
  assert.ok(Math.abs(mag(forces.f) - 0.25 * W * Math.cos(theta)) < 0.01 * W, `friction ${mag(forces.f)}`);
  const c = sim.pose(block.id);
  assert.ok(Math.hypot(forces.W.x - c.x, forces.W.y - c.y) < 1e-9, 'weight at the center of mass');
  assert.ok(Math.hypot(forces.N.x - c.x, forces.N.y - c.y) > 0.15, 'normal reaction at the contact');
});

test('force arrows: tension and spring force balance a hanging mass at its attachment', () => {
  for (const kind of ['rope', 'rod', 'spring']) {
    const scene = emptyScene();
    const ball = S.makeBody(scene, 'ball', 0, -1); ball.mass = 1;
    scene.bodies.push(ball);
    const l = S.makeLink(scene, kind, ball.id, { x: 0, y: 0 }, null, { x: 0, y: 0 });
    if (kind === 'spring') Object.assign(l, { k: 50, rest: 1 - 9.81 / 50, damping: 2 });
    scene.links.push(l);
    const sim = P.createSim(scene);
    run(sim, 1);
    const f = sim.forcesOn(ball.id).find((x) => x.label === (kind === 'spring' ? 'F_s' : 'T'));
    assert.ok(f && Math.abs(f.fy - 9.81) < 0.01 && Math.abs(f.fx) < 1e-6, `${kind}: ${f && f.fy}`);
  }
});

test('force arrows: a rod or rope tied to a ball center pulls at the ball surface', () => {
  for (const id of ['pendulum', 'newtons-cradle']) {
    const scene = E.list.find((e) => e.id === id).build();
    const ball = scene.bodies.find((b) => b.kind === 'ball' && !b.fixed);
    const sim = P.createSim(scene);
    run(sim, 0.5);
    const c = sim.readBody(ball.id);
    const t = sim.forcesOn(ball.id).find((f) => f.label === 'T');
    const d = Math.hypot(t.x - c.x, t.y - c.y);
    assert.ok(Math.abs(d - ball.r) < 1e-3, `${id}: tension acts ${d} m from the center, radius ${ball.r}`);
    assert.ok((t.x - c.x) * t.fx + (t.y - c.y) * t.fy > 0, `${id}: on the side the string pulls toward`);
  }
});

test('motor car: the driven back wheel pushes the car along and the free front wheel takes no drive', () => {
  const scene = E.list.find((e) => e.id === 'car').build();
  const [chassis, back, front] = scene.bodies;
  const sim = P.createSim(scene);
  const fx = (id, label) => sim.forcesOn(id).filter((f) => f.label === label).reduce((sum, f) => sum + f.fx, 0);
  const weight = sim.forcesOn(chassis.id).find((f) => f.label === 'W');
  assert.ok(Math.abs(weight.fy + chassis.mass * 9.81) < 0.01 * chassis.mass * 9.81, 'the cut-out chassis has its own mass (no sliver turned into a box)');
  assert.ok(fx(back.id, 'f') > 5, 'speeding up: friction drives the back wheel forward');
  run(sim, 1);
  assert.ok(Math.abs(fx(back.id, 'f')) < 0.5 && Math.abs(fx(front.id, 'f')) < 0.5, 'steady on the flat: almost no friction');
  sim.forcesOn(chassis.id).filter((f) => f.label === 'R').forEach((f) => assert.ok(Math.abs(f.fx) < 0.5, `axle force ${f.fx}`));
});

test('the fastest allowed start speed and spin are not capped by Box2D’s per-step limits', () => {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const ball = S.makeBody(scene, 'ball', 0, 0); ball.vx = S.LIMITS.velocity[1];
  const box = S.makeBody(scene, 'box', 0, 50); box.omega = S.LIMITS.omega[1];
  scene.bodies.push(ball, box);
  const sim = P.createSim(scene);
  run(sim, 0.5);
  const r = sim.readBody(ball.id);
  assert.ok(Math.abs(r.vx - S.LIMITS.velocity[1]) < 1e-9, `vx ${r.vx}`);
  assert.ok(Math.abs(r.x - S.LIMITS.velocity[1] * sim.t) < 1e-6, `x ${r.x}`);
  assert.ok(Math.abs(sim.readBody(box.id).omega - S.LIMITS.omega[1]) < 1e-9);
});

test('a free motor spins a lone ball from the start, keeps it spinning in free fall, and rolls it on landing', () => {
  const scene = emptyScene(true);
  const ball = S.makeBody(scene, 'ball', 0, 3);
  scene.bodies.push(ball);
  const motor = S.makeLink(scene, 'motor', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 3 });
  motor.free = true; // clockwise at 3 rad/s by default
  scene.links.push(motor);
  S.setFreeMotorSpin(scene, motor); // as the editor does on placing it
  const sim = P.createSim(scene);
  assert.ok(Math.abs(sim.readBody(ball.id).omega - motor.speed) < 1e-9, 'spinning at the motor speed at t = 0');
  run(sim, 0.4);
  const falling = sim.readBody(ball.id);
  assert.ok(falling.y < 3 && falling.y > ball.r, 'still in the air');
  assert.ok(Math.abs(falling.vx) < 1e-9, 'falls straight down: nothing pins or pushes it sideways');
  assert.ok(Math.abs(falling.omega - motor.speed) < 1e-6, 'keeps its spin');
  assert.equal(sim.forcesOn(ball.id).filter((f) => f.label === 'R').length, 0, 'no reaction force from the motor');
  run(sim, 4);
  const rolling = sim.readBody(ball.id);
  assert.ok(Math.abs(rolling.y - ball.r) < 0.02, 'on the floor');
  assert.ok(rolling.vx > 0, 'a clockwise wheel drives to the right');
  assert.ok(Math.abs(rolling.vx + rolling.omega * ball.r) < 0.02, 'rolling without slipping at the motor speed');
});

test('a motor without the free flag still pins a lone ball to the background', () => {
  const scene = emptyScene(false);
  const ball = S.makeBody(scene, 'ball', 0, 3);
  scene.bodies.push(ball);
  scene.links.push(S.makeLink(scene, 'motor', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 3 }));
  const sim = P.createSim(scene);
  run(sim, 1);
  const r = sim.readBody(ball.id);
  assert.ok(Math.abs(r.y - 3) < 1e-3 && Math.abs(r.x) < 1e-3, 'stays where it was pinned');
  assert.ok(Math.abs(r.omega + 3) < 1e-3);
});

test('a stalled free motor keeps its stall after a new start, and a locked object never turns', () => {
  // A weak free motor drives a ball into a wall, where it stalls.
  const scene = emptyScene(true);
  const ball = S.makeBody(scene, 'ball', 0, 0); ball.y = ball.r;
  const wall = S.makeBody(scene, 'wall', 1, 1); wall.fixed = true;
  scene.bodies.push(ball, wall);
  const motor = S.makeLink(scene, 'motor', ball.id, { x: 0, y: 0 }, null, { x: 0, y: ball.r });
  motor.free = true; motor.torque = 0.5;
  scene.links.push(motor);
  S.setFreeMotorSpin(scene, motor);
  let sim = P.createSim(scene);
  run(sim, 4);
  const stalled = sim.capture()[ball.id];
  assert.ok(Math.abs(stalled.omega) < 0.05, 'stalled against the wall');
  // Editing mid-run makes the current state the new start: no spin appears from nothing.
  Object.assign(ball, stalled);
  sim = P.createSim(scene);
  assert.equal(sim.readBody(ball.id).omega, stalled.omega);
  // With Lock rotation, the motor never turns the object.
  const s2 = emptyScene(false); s2.world.gravity = 0;
  const box = S.makeBody(s2, 'box', 0, 0); box.lockRotation = true; s2.bodies.push(box);
  const m2 = S.makeLink(s2, 'motor', box.id, { x: 0, y: 0 }, null, { x: 0, y: 0 }); m2.free = true; s2.links.push(m2);
  S.setFreeMotorSpin(s2, m2);
  const sim2 = P.createSim(s2);
  run(sim2, 1);
  assert.equal(sim2.readBody(box.id).angle, 0);
});

test('force arrows keep the whole contact impulse when a fast ball hits a resting box', () => {
  // The hit runs a Box2D time-of-impact sub-step that reports the box's floor contact again.
  const scene = emptyScene(true);
  const box = S.makeBody(scene, 'box', 0, 0); box.y = box.h / 2; box.friction = 0;
  const ball = S.makeBody(scene, 'ball', -6, 0); ball.y = box.h / 2; ball.vx = 300; ball.restitution = 0.5;
  scene.bodies.push(box, ball);
  const sim = P.createSim(scene);
  let J = 0;
  run(sim, 0.25, () => sim.forcesOn(box.id).forEach((f) => { if ((f.label === 'N' && f.y < 0.01) || f.label === 'W') J += f.fy * sim.lastH; }));
  // The box stays on the floor, so the floor's push and its weight cancel over the run.
  assert.ok(Math.abs(J - box.mass * sim.readBody(box.id).vy) < 1e-6, `vertical impulse ${J}`);
});

test('force arrows keep a one-step impact on screen, equal and opposite, for 0.15 s', () => {
  const scene = emptyScene();
  const a = S.makeBody(scene, 'box', -2, 0); a.vx = 3; a.restitution = 1; a.lockRotation = true;
  const b = S.makeBody(scene, 'box', 0, 0); b.mass = 2; b.vx = -1; b.restitution = 1; b.lockRotation = true;
  scene.bodies.push(a, b);
  const sim = P.createSim(scene);
  const pushOn = (id, hold) => sim.forcesOn(id, { hold }).filter((f) => f.label === 'N').reduce((sum, f) => sum + f.fx, 0);
  let steps = 0, from = null, to = null;
  run(sim, 2, () => {
    if (pushOn(a.id, false) !== 0) steps++;
    const onA = pushOn(a.id, true);
    if (onA === 0) return;
    assert.equal(pushOn(b.id, true), -onA);
    from ??= sim.t; to = sim.t;
  });
  assert.ok(steps <= 2, `impact lasts ${steps} steps`);
  assert.ok(Math.abs(to - from - 0.15) < 2 * sim.h, `shown for ${to - from} s`);
});

test('total energy stays flat in free fall and in flight, and gravitational energy is mgh at the start', () => {
  for (const [vx, vy] of [[0, 0], [6, 9]]) {
    const scene = emptyScene();
    const b = S.makeBody(scene, 'box', 0, 50); b.vx = vx; b.vy = vy; b.omega = 2;
    scene.bodies.push(b);
    const sim = P.createSim(scene);
    const r0 = sim.readBody(b.id);
    assert.ok(Math.abs(r0.GPE - b.mass * 9.81 * 50) < 1e-9);
    const e0 = sim.totals().E;
    run(sim, 3);
    assert.ok(Math.abs(sim.totals().E - e0) < 1e-6 * e0, `drift ${sim.totals().E - e0} J`);
  }
});

function rampRoll(theta, inertia) {
  const scene = emptyScene();
  const ramp = S.makeBody(scene, 'plank', 0, 0);
  ramp.w = 20; ramp.h = 0.5; ramp.fixed = true; ramp.angle = -theta; ramp.friction = ramp.staticFriction = 0.8;
  const ball = S.makeBody(scene, 'ball', 0, 0);
  ball.inertia = inertia; ball.friction = ball.staticFriction = 0.8; ball.restitution = 0;
  const n = { x: Math.sin(theta), y: Math.cos(theta) }, along = { x: -Math.cos(theta), y: Math.sin(theta) };
  ball.x = n.x * (0.25 + ball.r) + along.x * 6; ball.y = n.y * (0.25 + ball.r) + along.y * 6;
  scene.bodies.push(ramp, ball);
  const sim = P.createSim(scene);
  run(sim, 0.5);
  const v0 = sim.readBody(ball.id).speed, t0 = sim.t;
  run(sim, 1.5);
  return (sim.readBody(ball.id).speed - v0) / (sim.t - t0);
}

test('a ball rolls down a slope at g sin θ / (1 + k) for a disk, solid sphere or hollow sphere', () => {
  const theta = Math.PI / 6;
  for (const [inertia, k] of [['disk', 1 / 2], ['solid', 2 / 5], ['hollow', 2 / 3]]) {
    const a = rampRoll(theta, inertia);
    const expected = 9.81 * Math.sin(theta) / (1 + k);
    assert.ok(Math.abs(a - expected) / expected < 0.01, `${inertia}: a ${a} vs ${expected}`);
  }
});

test('static friction holds a block until tan θ exceeds μs; it then slides with dynamic friction μd', () => {
  const theta = 25 * Math.PI / 180; // tan θ = 0.466
  const slide = (mus, mud) => {
    const scene = emptyScene();
    const ramp = S.makeBody(scene, 'plank', 0, 0);
    ramp.w = 20; ramp.h = 0.5; ramp.fixed = true; ramp.angle = -theta;
    const block = S.makeBody(scene, 'box', 0, 0);
    block.restitution = 0; block.angle = -theta;
    [ramp, block].forEach((x) => { x.staticFriction = mus; x.friction = mud; });
    const n = { x: Math.sin(theta), y: Math.cos(theta) }, along = { x: -Math.cos(theta), y: Math.sin(theta) };
    block.x = n.x * 0.5 + along.x * 6; block.y = n.y * 0.5 + along.y * 6;
    scene.bodies.push(ramp, block);
    const sim = P.createSim(scene);
    run(sim, 0.5);
    const v0 = sim.readBody(block.id).speed, t0 = sim.t;
    run(sim, 1.5);
    return { v: sim.readBody(block.id).speed, a: (sim.readBody(block.id).speed - v0) / (sim.t - t0) };
  };
  assert.ok(slide(0.6, 0.3).v < 1e-3, 'μs = 0.6 holds it, though μd = 0.3 alone would not');
  const { a } = slide(0.4, 0.3);
  const expected = 9.81 * (Math.sin(theta) - 0.3 * Math.cos(theta));
  assert.ok(Math.abs(a - expected) / expected < 0.02, `sliding a ${a} vs ${expected}`);
  // Old files have one friction value: it becomes both.
  const parsed = S.parse(JSON.stringify({ format: 'panphy-mech', version: 1, world: { floorFriction: 0.7 }, bodies: [{ id: 'b1', kind: 'box', friction: 0.3 }], links: [] }));
  assert.equal(parsed.scene.bodies[0].staticFriction, 0.3);
  assert.equal(parsed.scene.world.floorStaticFriction, 0.7);
});

test('in a viscous fluid a spinning ball slows as ω = ω0 e^(−t / τ), τ = I / 8πηr³', () => {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const ball = S.makeBody(scene, 'ball', 0, 0);
  ball.omega = 10; ball.dragModel = 'linear'; ball.linearDragSource = 'stokes'; ball.viscosity = 0.05; ball.inertia = 'solid';
  scene.bodies.push(ball);
  const sim = P.createSim(scene);
  run(sim, 1);
  const tau = (0.4 * ball.mass * ball.r ** 2) / (8 * Math.PI * 0.05 * ball.r ** 3);
  const expected = 10 * Math.exp(-1 / tau);
  assert.ok(Math.abs(sim.readBody(ball.id).omega - expected) / expected < 0.01, `ω ${sim.readBody(ball.id).omega} vs ${expected}`);
});

test('the floor has its own restitution, multiplied by the object’s', () => {
  const scene = emptyScene(true);
  scene.world.floorRestitution = 0.5;
  const ball = S.makeBody(scene, 'ball', 0, 2); ball.restitution = 1; ball.friction = ball.staticFriction = 0;
  scene.bodies.push(ball);
  const sim = P.createSim(scene);
  let before = 0, ratio = null;
  while (sim.t < 2 && ratio === null) { sim.step(); const v = sim.readBody(ball.id).vy; if (before < 0 && v >= 0) ratio = -v / before; before = v; }
  assert.ok(Math.abs(ratio - 0.5) < 0.005, `rebound ratio ${ratio}`);
});

test('planks swinging on hinges, one or two in a chain, keep their energy', () => {
  for (const links of [1, 2]) {
    const scene = emptyScene();
    for (let i = 0; i < links; i++) {
      const b = S.makeBody(scene, 'plank', 0.5 + i, 0);
      b.w = 1;
      scene.bodies.push(b);
      scene.links.push(S.makeLink(scene, 'hinge', b.id, { x: -0.5, y: 0 }, i ? scene.bodies[i - 1].id : null, i ? { x: 0.5, y: 0 } : { x: 0, y: 0 }));
    }
    const sim = P.createSim(scene);
    const E0 = sim.totals().E, drop = 2 * 9.81 * 0.5 * links * links; // energy to the lowest point
    run(sim, 20);
    assert.ok(Math.abs(sim.totals().E - E0) < 0.01 * drop, `${links}: energy changed by ${(sim.totals().E - E0) / drop} of the drop`);
  }
});

test('a hinge reads m(g + v²/r) at the bottom of a swing, and exactly the weight at rest', () => {
  const swing = emptyScene();
  const plank = S.makeBody(swing, 'plank', 0.5, 0); plank.w = 1;
  swing.bodies.push(plank);
  const pin = S.makeLink(swing, 'hinge', plank.id, { x: -0.5, y: 0 }, null, { x: 0, y: 0 });
  swing.links.push(pin);
  const sim = P.createSim(swing);
  let bottom = null;
  run(sim, 1.5, () => { const b = sim.readBody(plank.id); if (!bottom || b.y < bottom.y) bottom = { y: b.y, F: sim.readLink(pin.id).force, expected: plank.mass * (9.81 + b.speed * b.speed / 0.5) }; });
  assert.ok(Math.abs(bottom.F / bottom.expected - 1) < 0.01, `hinge force ${bottom.F} N, expected ${bottom.expected} N`);

  // Hanging still, and a wheel spinning on its axle: the weight, at every step.
  for (const [kind, spin] of [['plank', 0], ['ball', 20]]) {
    const still = emptyScene();
    const body = S.makeBody(still, kind, 0, kind === 'plank' ? -0.5 : 0);
    if (kind === 'plank') { body.w = 1; body.angle = -Math.PI / 2; }
    body.omega = spin;
    still.bodies.push(body);
    const axle = S.makeLink(still, 'hinge', body.id, kind === 'plank' ? { x: 0.5, y: 0 } : { x: 0, y: 0 }, null, { x: 0, y: 0 });
    still.links.push(axle);
    const s2 = P.createSim(still);
    run(s2, 2, () => assert.ok(Math.abs(s2.readLink(axle.id).force - body.mass * 9.81) < 1e-9, `${kind}: ${s2.readLink(axle.id).force} N at ${s2.t} s`));
  }
});

test('hinged planks tumbling in free flight keep momentum, angular momentum and energy', () => {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const a = S.makeBody(scene, 'plank', -0.5, 0), b = S.makeBody(scene, 'plank', 0.5, 0);
  Object.assign(a, { w: 1, vx: 1, vy: 3 }); Object.assign(b, { w: 1, vy: -2, omega: 6 });
  scene.bodies.push(a, b);
  scene.links.push(S.makeLink(scene, 'hinge', a.id, { x: 0.5, y: 0 }, b.id, { x: -0.5, y: 0 }));
  const sim = P.createSim(scene);
  const state = () => scene.bodies.reduce((s, x) => {
    const r = sim.readBody(x.id), I = sim.bodies.get(x.id).getInertia();
    return [s[0] + r.px, s[1] + r.py, s[2] + x.mass * (r.x * r.vy - r.y * r.vx) + I * r.omega, s[3] + r.KE];
  }, [0, 0, 0, 0]);
  sim.step(); // the hinge first makes the two halves move together
  const before = state();
  run(sim, 20);
  state().forEach((v, i) => assert.ok(Math.abs(v - before[i]) < 0.005 * Math.abs(before[i]), `${['px', 'py', 'L', 'KE'][i]}: ${before[i]} became ${v}`));
});

test('boxes closing at up to 1000 m/s hit each other instead of passing through', () => {
  for (const v of [150, 300, 500]) {
    const scene = emptyScene();
    scene.world.gravity = 0;
    const [a, b] = [-5, 5].map((x) => Object.assign(S.makeBody(scene, 'box', x, 0), { restitution: 1, friction: 0, staticFriction: 0, vx: -Math.sign(x) * v }));
    scene.bodies.push(a, b);
    const sim = P.createSim(scene);
    run(sim, 12 / v);
    assert.ok(sim.readBody(a.id).vx < -0.9 * v && sim.readBody(b.id).vx > 0.9 * v, `at ${v} m/s`);
  }
});

test('a very stiff undamped spring keeps oscillating', () => {
  const scene = emptyScene();
  scene.world.gravity = 0;
  const b = S.makeBody(scene, 'ball', 0, 1.05);
  scene.bodies.push(b);
  scene.links.push(Object.assign(S.makeLink(scene, 'spring', b.id, { x: 0, y: 0 }, null, { x: 0, y: 0 }), { k: 1e5, rest: 1 }));
  const sim = P.createSim(scene);
  run(sim, 5);
  let top = 0;
  run(sim, 5.1, () => { top = Math.max(top, sim.readBody(b.id).y); });
  assert.ok(Math.abs(top - 1.05) < 0.002, `amplitude ${top - 1} m, from 0.05 m`);
});

// Total energy after `seconds`, as a share of the swing: the start's energy above the lowest reached.
function energyKept(scene, seconds) {
  const sim = P.createSim(scene), start = sim.totals().E;
  let low = Infinity;
  while (sim.t < seconds) { sim.step(); const e = sim.totals(); low = Math.min(low, e.GPE + e.EPE); }
  return 1 + (sim.totals().E - start) / (start - low);
}
function chain(kind, n, angle) {
  const scene = S.createScene();
  scene.world.floor = false;
  let last = null;
  for (let i = 1; i <= n; i++) {
    const ball = Object.assign(S.makeBody(scene, 'ball', i * Math.sin(angle), 5 - i * Math.cos(angle)), { r: 0.1 });
    scene.bodies.push(ball);
    const l = S.makeLink(scene, kind, ball.id, { x: 0, y: 0 }, last && last.id, last ? { x: 0, y: 0 } : { x: 0, y: 5 });
    l.length = 1;
    scene.links.push(l);
    last = ball;
  }
  return scene;
}

test('a block on a ramp just too steep for static friction slides with the dynamic one, and sticks where it turns back', () => {
  const ramp = (deg, mus, mud, up) => {
    const t = deg * Math.PI / 180, scene = emptyScene();
    const rough = { friction: mud, staticFriction: mus, restitution: 0 };
    const wedge = Object.assign(S.makeBody(scene, 'wedge', 0, 0), { w: 18, h: 18 * Math.tan(t), fixed: true }, rough);
    const top = S.vertices(wedge)[2], along = 8;
    const block = Object.assign(S.makeBody(scene, 'box', top.x + along * Math.cos(t) + 0.25 * Math.sin(t), top.y - along * Math.sin(t) + 0.25 * Math.cos(t)), { angle: -t, vx: -up * Math.cos(t), vy: up * Math.sin(t) }, rough);
    scene.bodies.push(wedge, block);
    const sim = P.createSim(scene);
    run(sim, 1);
    return sim.readBody(block.id).speed;
  };
  const t = 31.2 * Math.PI / 180, v = 9.81 * (Math.sin(t) - 0.3 * Math.cos(t));
  const mus = Math.tan(31 * Math.PI / 180);
  assert.ok(Math.abs(ramp(31.2, mus, 0.3, 0) / v - 1) < 1e-4, `slides at ${ramp(31.2, mus, 0.3, 0)}, not ${v}`);
  assert.ok(ramp(30.8, mus, 0.3, 0) < 1e-6, 'held just below');
  assert.ok(ramp(20, 0.37, 0.1, 3) < 1e-6 && ramp(20, 0.6, 0, 3) < 1e-6, 'sent up, it sticks at the top');
  assert.ok(ramp(20, 0.36, 0.1, 3) > 0.5, 'sent up a ramp too steep to hold it, it comes back');
});

test('a stack that static friction can hold on a slope stays still while it settles', () => {
  const t = 20 * Math.PI / 180;
  for (const [n, w, mus, mud] of [[4, 0.8, 0.45, 0.1], [5, 1, 0.42, 0.05], [3, 0.6, 0.4, 0.2]]) {
    const scene = emptyScene(), rough = { angle: t, friction: mud, staticFriction: mus, restitution: 0 };
    const boxes = Array.from({ length: n }, (_, i) => Object.assign(S.makeBody(scene, 'box', -Math.sin(t) * (0.3 + 0.4 * i), 2 + Math.cos(t) * (0.3 + 0.4 * i)), { w, h: 0.4 }, rough));
    scene.bodies.push(Object.assign(S.makeBody(scene, 'plank', 0, 2), { w: 6, h: 0.2, fixed: true }, rough), ...boxes);
    const sim = P.createSim(scene);
    run(sim, 1.5);
    boxes.forEach((b, i) => { const r = sim.readBody(b.id); assert.ok(Math.hypot(r.x - b.x, r.y - b.y) < 0.01, `box ${i} of ${n} moved`); });
  }
});

test('a merged shape has exactly the mass given, whatever corners its outline has', () => {
  const scene = S.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '../examples/car.ppmech'), 'utf8')).scene;
  const chassis = scene.bodies.find((b) => b.kind === 'custom');
  chassis.vx = 1;
  assert.ok(Math.abs(P.createSim(scene).readBody(chassis.id).px - chassis.mass) < 1e-9);
});

test('objects hung off-center on one rod or rope keep their energy', () => {
  for (const kind of ['rod', 'rope']) {
    for (const [shape, x, y, angle] of [['box', 0, 0.25, 60], ['box', 0.25, 0.25, 60], ['plank', 0.6, 0, 45]]) {
      const scene = emptyScene(), a = angle * Math.PI / 180;
      const body = Object.assign(S.makeBody(scene, shape, 0, 0), { angle: a });
      const hook = S.toWorld(body, { x, y });
      body.x = 2 * Math.sin(a) - hook.x; body.y = -2 * Math.cos(a) - hook.y;
      scene.bodies.push(body);
      scene.links.push(Object.assign(S.makeLink(scene, kind, null, { x: 0, y: 0 }, body.id, { x, y }), { length: 2 }));
      const sim = P.createSim(scene), start = sim.totals().E;
      let swing = 0;
      run(sim, 20, () => { swing = Math.max(swing, sim.totals().KE); });
      assert.ok(Math.abs(sim.totals().E - start) < 0.01 * swing, `${shape} on a ${kind}: ${((sim.totals().E - start) / swing * 100).toFixed(2)}%`);
    }
  }
});

test('pendulums chained on ideal rods and ropes keep their energy', () => {
  for (const [kind, n, angle] of [['rod', 2, Math.PI / 2], ['rod', 2, 0.4], ['rope', 2, 0.4], ['rod', 3, 0.4], ['rope', 3, 0.4]]) {
    const kept = energyKept(chain(kind, n, angle), 20);
    assert.ok(Math.abs(kept - 1) < 0.01, `${n} on ${kind}s from ${angle} rad kept ${kept}`);
  }
});

test('an ideal rope sharing objects with a solid rope and a hinge runs', () => {
  const scene = S.createScene();
  scene.world.floor = false;
  const a = S.makeBody(scene, 'box', 0, 4), b = S.makeBody(scene, 'ball', 1, 4);
  scene.bodies.push(a, b);
  const solid = S.makeLink(scene, 'rope', a.id, { x: 0, y: 0 }, b.id, { x: 0, y: 0 });
  solid.solid = true; solid.length = 1.1; solid.mass = 0.1;
  const hinge = S.makeLink(scene, 'hinge', a.id, { x: 0, y: 0 }, null, { x: 0, y: 4 });
  const rope = S.makeLink(scene, 'rope', b.id, { x: 0, y: 0 }, null, { x: 1, y: 6 });
  rope.length = 2;
  scene.links.push(solid, hinge, rope);
  const sim = P.createSim(scene);
  sim.advance(2);
  assert.ok(Number.isFinite(sim.totals().E));
});

test('a spring pressing on a bouncing contact feeds it no energy', () => {
  for (const [k, gravity] of [[50, 0], [1000, 0], [50, 9.81]]) {
    const scene = S.createScene();
    scene.world.gravity = gravity;
    const ball = Object.assign(S.makeBody(scene, 'ball', 0, 1), { restitution: 1, friction: 0, staticFriction: 0 });
    scene.bodies.push(ball);
    scene.links.push(Object.assign(S.makeLink(scene, 'spring', ball.id, { x: 0, y: 0 }, null, { x: 0, y: -0.75 }), { k, rest: 0.5, damping: 0 }));
    const sim = P.createSim(scene), start = sim.totals().E;
    sim.advance(20, null, Infinity);
    const ratio = sim.totals().E / start;
    assert.ok(ratio > 0.9 && ratio < 1.03, `k ${k}, g ${gravity}: energy ${ratio} of its start`);
  }
});

test('the floor catches a throw that lands kilometers away', () => {
  const scene = S.createScene();
  const ball = Object.assign(S.makeBody(scene, 'ball', 0, 1), { vx: 150, vy: 150, restitution: 0 });
  scene.bodies.push(ball);
  const sim = P.createSim(scene);
  sim.advance(35, null, Infinity);
  const now = sim.readBody(ball.id);
  assert.ok(now.x > 4000 && Math.abs(now.y - ball.r) < 0.005, `at ${now.x}, ${now.y}`);
});
