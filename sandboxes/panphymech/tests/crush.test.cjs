// Crushable objects, against F × d = ½mv² and momentum: node --test sandboxes/panphymech/tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.planck = require(path.join(__dirname, '../js/vendor/planck.min.js'));
require(path.join(__dirname, '../js/scene.js'));
require(path.join(__dirname, '../js/physics.js'));
require(path.join(__dirname, 'examples.cjs'));
const { scene: S, physics: P, shapes: H } = globalThis.PPM;

const SMOOTH = { friction: 0, staticFriction: 0 };
function build(world = {}) {
  const scene = S.createScene();
  Object.assign(scene.world, { dragModel: 'none', floor: false, gravity: 0, floorFriction: 0, floorStaticFriction: 0 }, world);
  return scene;
}
function add(scene, type, x, y, options = {}) {
  const b = Object.assign(S.makeBody(scene, type, x, y), SMOOTH, options);
  scene.bodies.push(b);
  return b;
}
const soft = (force) => ({ crushable: true, crushForce: force });
function run(sim, t, each) { while (sim.t < t) { sim.step(); if (each) each(); } }
function near(value, ideal, share, what) {
  assert.ok(Math.abs(value - ideal) <= share * Math.abs(ideal), `${what}: ${value}, expected ${ideal}`);
}
// The lowest or rightmost point of an object as drawn.
function edge(sim, b, axis, pick) {
  const { paths } = sim.crushOf(b.id) || {};
  return pick(...H.worldOutline(paths ? { kind: 'custom', paths } : b, sim.pose(b.id)).flat(2).map((p) => p[axis]));
}
const wall = (scene, x, options) => add(scene, 'wall', x, 0, { w: 1, h: 4, fixed: true, ...options });

test('a crushable object stops at a wall in d = ½mv²/F and does not bounce', () => {
  for (const [type, size] of [['box', { w: 0.5, h: 0.5 }], ['ball', { r: 0.25 }], ['polygon', { r: 0.3, sides: 6 }]]) {
    for (const [v, F] of [[5, 200], [2, 50], [12, 900]]) {
      const scene = build();
      wall(scene, 5);
      const b = add(scene, type, 3, 0, { mass: 1, vx: v, ...size, ...soft(F) }), sim = P.createSim(scene);
      run(sim, 2);
      const now = sim.crushOf(b.id);
      near(now.depth, v * v / 2 / F, 0.015, `${type} at ${v} m/s, depth`);
      near(now.energy, v * v / 2, 0.01, `${type} at ${v} m/s, energy`);
      assert.ok(sim.readBody(b.id).speed < 0.01);
      assert.ok(Math.abs(edge(sim, b, 0, Math.max) - 4.5) < 0.003, `${type} ends flush with the wall`);
    }
  }
});

test('the contact force is F while the object crushes', () => {
  const scene = build();
  wall(scene, 5);
  const b = add(scene, 'box', 3, 0, { mass: 1, vx: 5, w: 0.5, h: 0.5, ...soft(200) }), sim = P.createSim(scene);
  let impulse = 0, before = 5, most = 0, time = 0;
  run(sim, 1, () => {
    const v = sim.readBody(b.id).vx, F = (before - v) / sim.lastH;
    before = v; impulse += F * sim.lastH; most = Math.max(most, F);
    if (F > 1) time += sim.lastH;
  });
  near(most, 200, 0.001, 'peak force');
  near(impulse, 5, 0.001, 'impulse');
  near(time, 0.025, 0.1, 'time to stop');
});

test('a crumple zone glued to a car sets the force on the car', () => {
  const scene = build({ floor: true, gravity: 9.81 });
  add(scene, 'wall', 10, 2, { w: 1, h: 4, fixed: true });
  const car = add(scene, 'box', 3, 0.5, { w: 3, h: 1, mass: 1000, vx: 10, restitution: 0 });
  const zone = add(scene, 'box', 4.9, 0.5, { w: 0.8, h: 1, mass: 50, vx: 10, ...soft(2e5) });
  scene.links.push(S.makeLink(scene, 'weld', car.id, { x: 1.5, y: 0 }, zone.id, { x: -0.4, y: 0 }));
  const sim = P.createSim(scene);
  run(sim, 2);
  near(sim.crushOf(zone.id).depth, 0.5 * 1050 * 100 / 2e5, 0.01, 'depth');
  assert.ok(Math.abs(sim.readBody(car.id).vx) < 0.15);
});

test('colliding trolleys keep their momentum, and the weaker one is crushed', () => {
  for (const [Fa, Fb, da, db] of [[100, 100, 0.02, 0.02], [100, 150, 0.04, 0], [150, 100, 0, 0.04], [100, 0, 0.04, 0]]) {
    const scene = build(), size = { w: 0.8, h: 0.5, mass: 1, restitution: 0 };
    const a = add(scene, 'box', -2, 0, { ...size, vx: 4, ...soft(Fa) }), b = add(scene, 'box', 0, 0, { ...size, ...(Fb ? soft(Fb) : {}) });
    const sim = P.createSim(scene);
    run(sim, 2);
    [a, b].forEach((o) => near(sim.readBody(o.id).vx, 2, 1e-6, 'common velocity'));
    [[a, da], [b, db]].forEach(([o, d]) => assert.ok(Math.abs(((sim.crushOf(o.id) || {}).depth || 0) - d) < 0.0005));
  }
});

test('a hard ball leaves a hole in clay', () => {
  const scene = build(), ball = add(scene, 'ball', -2, 0, { r: 0.1, mass: 1, vx: 6 });
  const clay = add(scene, 'box', 0, 0, { w: 0.8, h: 0.8, mass: 4, ...soft(100) }), sim = P.createSim(scene);
  run(sim, 2);
  near(sim.crushOf(clay.id).depth, 0.144, 0.01, 'depth'); // ½ × (1 × 4 / 5) × 6² = 14.4 J
  near(sim.readBody(clay.id).vx, 1.2, 0.001, 'common velocity');
  const { paths } = sim.crushOf(clay.id);
  assert.ok(!H.inside(paths, -0.39, 0) && H.inside(paths, -0.39, 0.2), 'a hole, not a flat');
  assert.ok(sim.readBody(ball.id).x > -0.5 + (sim.readBody(clay.id).x - 0), 'the ball sits in it');
});

test('below the crush force it is an ordinary rigid object', () => {
  // On the floor, sliding to rest: v²/2μg.
  const slide = build({ floor: true, gravity: 9.81, floorFriction: 0.4, floorStaticFriction: 0.5 });
  const rough = { w: 0.5, h: 0.5, mass: 1, friction: 0.4, staticFriction: 0.5, ...soft(200) };
  const b = add(slide, 'box', 0, 0.25, { ...rough, vx: 3 }), sim = P.createSim(slide);
  run(sim, 5);
  near(sim.readBody(b.id).x, 9 / (2 * 0.4 * 9.81), 0.01, 'sliding distance');
  assert.equal(sim.crushOf(b.id).paths, null);
  assert.ok(Math.abs(sim.pose(b.id).y - 0.25) < 1e-4, 'it does not sink');
  // On a slope that static friction just holds.
  const slope = build({ gravity: 9.81 }), a = 0.42;
  add(slope, 'box', 0.5 * Math.sin(a), -0.5 * Math.cos(a), { w: 20, h: 1, fixed: true, angle: a, friction: 0.4, staticFriction: 0.5 });
  const c = add(slope, 'box', -0.25 * Math.sin(a), 0.25 * Math.cos(a), { ...rough, angle: a }), held = P.createSim(slope);
  run(held, 10);
  assert.ok(Math.abs(held.pose(c.id).x - c.x) < 1e-3, 'it stays on the slope');
});

test('a dropped clay ball gets a flat and rests on it', () => {
  const scene = build({ floor: true, gravity: 9.81 }), F = 200;
  const b = add(scene, 'ball', 0, 2.25, { mass: 1, r: 0.25, ...soft(F) }), sim = P.createSim(scene);
  run(sim, 3);
  near(sim.crushOf(b.id).depth, 9.81 * 2 / (F - 9.81), 0.01, 'depth');
  assert.ok(Math.abs(edge(sim, b, 1, Math.min)) < 0.003);
  assert.ok(sim.readBody(b.id).speed < 1e-6);
});

test('crushing stops short of the center of mass, and the object is then rigid', () => {
  const scene = build();
  wall(scene, 5);
  const b = add(scene, 'box', 3, 0, { mass: 1, vx: 5, w: 0.5, h: 0.5, ...soft(20) }), sim = P.createSim(scene);
  run(sim, 2);
  const { depth, energy } = sim.crushOf(b.id);
  assert.ok(depth > 0.2 && depth < 0.25, `depth ${depth}`);
  near(energy, 20 * depth, 0.02, 'energy');
  assert.ok(sim.pose(b.id).x < 4.5 && sim.readBody(b.id).speed < 0.05);
});

test('a load above the crush force crushes the object under it', () => {
  for (const [F, crushed] of [[60, false], [20, true]]) {
    const scene = build({ floor: true, gravity: 9.81 });
    const b = add(scene, 'box', 0, 0.25, { w: 0.5, h: 0.5, mass: 1, ...soft(F) });
    add(scene, 'box', 0, 0.75, { w: 0.5, h: 0.5, mass: 3, restitution: 0 });
    const sim = P.createSim(scene);
    run(sim, 3);
    assert.equal(!!sim.crushOf(b.id).paths, crushed, `F = ${F} N`);
  }
});

test('energy only falls, and nothing sinks or gains speed, in heaps of crushable objects', () => {
  for (let seed = 1; seed <= 6; seed++) {
    let r = seed * 7919;
    const u = (a, b) => { r = (r * 16807) % 2147483647; return a + (b - a) * r / 2147483647; };
    const scene = build({ floor: true, gravity: 9.81, floorFriction: 0.5, floorStaticFriction: 0.5 });
    const list = [0, 1, 2, 3].map((i) => {
      const mass = u(0.2, 5), mu = u(0, 0.8);
      return add(scene, ['ball', 'box', 'polygon', 'plank'][i], (i - 1.5) * 1.2, u(1, 2), { mass, angle: u(-3, 3), vx: u(-4, 4) - 2 * (i - 1.5), omega: u(-5, 5), friction: mu, staticFriction: mu, ...soft(mass * u(30, 400)) });
    });
    const sim = P.createSim(scene);
    const total = () => sim.totals().E + list.reduce((sum, b) => sum + sim.crushOf(b.id).energy, 0);
    const start = total();
    let last = start, gain = 0;
    run(sim, 2.5, () => { const E = total(); gain = Math.max(gain, E - last); last = E; });
    assert.ok(gain < 0.002 * start, `seed ${seed}: gained ${gain} J of ${start}`);
    list.forEach((b) => assert.ok(edge(sim, b, 1, Math.min) > -0.02, `seed ${seed}: ${b.kind} at ${edge(sim, b, 1, Math.min)}`));
  }
});

test('a crushing run leaves other simulations as they were', () => {
  const plain = () => {
    const scene = build({ floor: true, gravity: 9.81 });
    [0, 1, 2].forEach((i) => add(scene, 'box', 0.1 * i, 0.4 + 0.7 * i, { w: 0.5, h: 0.5, mass: 1, restitution: 0.3, friction: 0.4, staticFriction: 0.4 }));
    const sim = P.createSim(scene);
    run(sim, 2);
    return scene.bodies.map((b) => sim.pose(b.id));
  };
  const before = plain(), scene = build();
  wall(scene, 5);
  add(scene, 'ball', 3, 0, { mass: 1, vx: 5, r: 0.25, ...soft(200) });
  run(P.createSim(scene), 1);
  assert.deepEqual(plain(), before);
});

test('cutting copes with sides that differ only by rounding', () => {
  // This cut made the clipping library fail.
  const s = 0.12128903873227333, e = 0.12128903873227335;
  const square = [[[[-s, -e], [e, -s], [e, s], [-s, e]]]];
  const floor = [[[[-60.708348045572734, -81.98156743793457], [87.73175851692471, 52.054005316891974], [74.32820124144206, 66.89801597314172], [-74.11190532105539, -67.13755678168482]]]];
  const out = H.cutAway(square, [floor]);
  assert.ok(out && H.outlineArea(out) < H.outlineArea(square));
});

// ---------- Dents kept in the scene ----------

// A 1 kg clay box on its way into a wall at 5 m/s, F = 200 N: it stops after 0.0625 m.
function clayAtWall(t) {
  const scene = build();
  wall(scene, 5);
  const b = add(scene, 'box', 3, 0, { mass: 1, vx: 5, w: 0.5, h: 0.5, ...soft(200) }), sim = P.createSim(scene);
  run(sim, t);
  return { scene, b, sim };
}
// What an edit during a run does: the moment becomes the new start.
function commit(scene, sim) {
  const now = sim.capture();
  scene.bodies.forEach((b) => {
    const { dents, ...motion } = now[b.id];
    if (dents) b.dents = dents;
    if (!b.fixed) Object.assign(b, motion);
  });
}
const reopen = (scene) => S.parse(S.serialize(scene)).scene;

test('an edit in the middle of a crush, saved and opened again, changes nothing', () => {
  for (const t of [0.255, 0.26, 0.268, 1]) {
    let { scene, b, sim } = clayAtWall(t);
    commit(scene, sim);
    scene = reopen(scene);
    const c = S.bodyById(scene, b.id);
    assert.ok(c.dents.depth > 0 && c.crushable && c.crushForce === 200, `dented at ${t} s`);
    assert.deepEqual([c.w, c.h, c.mass], [0.5, 0.5, 1]);
    sim = P.createSim(scene);
    near(sim.crushOf(c.id).energy, c.dents.energy, 1e-12, 'energy carried over');
    run(sim, 1);
    near(sim.crushOf(c.id).depth, 0.0625, 0.002, `depth, edited at ${t} s`);
    near(sim.crushOf(c.id).energy, 12.5, 0.002, `energy, edited at ${t} s`);
    assert.ok(Math.abs(edge(sim, c, 0, Math.max) - 4.5) < 0.003);
  }
});

test('a dented object keeps its dents and their collision shape when no longer crushable', () => {
  const { scene, b, sim } = clayAtWall(1);
  commit(scene, sim);
  b.crushable = false; b.vx = 3;
  const x = b.x, again = P.createSim(scene);
  run(again, 0.5);
  assert.equal(again.pose(b.id).dents, b.dents);
  assert.ok(again.pose(b.id).x < x + 0.003, 'the flat side still meets the wall');
});

test('dents follow a mirror and a change of size, and leave with a change of sides', () => {
  const { scene, b, sim } = clayAtWall(1);
  commit(scene, sim);
  const width = (x) => { const e = H.localOutline(x).flat(2).map((p) => p[0]); return [Math.min(...e), Math.max(...e)]; };
  const [lo, hi] = width(b), area = H.outlineArea(b.dents.paths);
  assert.ok(hi < 0.2 && lo < -0.249);
  S.mirrorBodies(scene, new Set([b.id]), b.x);
  assert.deepEqual(width(b), [-hi, -lo]);
  assert.ok(H.ringArea(b.dents.paths[0][0]) > 0, 'still counterclockwise');
  S.resizeBody(scene, b.id, (x) => { x.w *= 2; });
  near(H.outlineArea(b.dents.paths), 2 * area, 1e-9, 'area');
  const hex = add(scene, 'polygon', 0, 0, { r: 0.3, sides: 6, dents: { paths: b.dents.paths, depth: 0.1, energy: 1 } });
  S.resizeBody(scene, hex.id, (x) => { x.sides = 5; });
  assert.equal(hex.dents, undefined);
});

test('pointing, snapping, fitting and copying go by the dented outline', () => {
  const { scene, b, sim } = clayAtWall(1), pose = sim.pose(b.id);
  const live = S.drawn(b, pose), gone = S.toWorld(pose, { x: 0.24, y: 0 });
  assert.equal(S.containsPoint(live, gone), false);
  assert.equal(S.containsPoint({ ...b, ...pose }, gone), false);
  assert.equal(S.containsPoint(live, { x: pose.x, y: pose.y }), true);
  assert.ok(Math.abs(S.closestSurface({ ...b, ...pose }, { x: 9, y: 0 }).x - 4.5) < 0.003);
  const copy = S.copyFragment(scene, { type: 'body', id: b.id }, [], (x) => sim.pose(x.id));
  assert.deepEqual(copy.bodies[0].dents.paths, pose.dents.paths);
  commit(scene, sim);
  scene.bodies = scene.bodies.filter((x) => x === b);
  assert.ok(Math.abs(S.bounds(scene).maxX - 4.5) < 0.003);
});

test('a file with a bad crush force or bad dents still opens', () => {
  const { scene, b, sim } = clayAtWall(1);
  commit(scene, sim);
  const open = (change) => {
    const data = JSON.parse(S.serialize(scene));
    Object.assign(data.bodies.find((x) => x.id === b.id), change);
    const { scene: out, skipped } = S.parse(data);
    assert.equal(skipped, 0);
    assert.doesNotThrow(() => run(P.createSim(out), 0.1));
    return S.bodyById(out, b.id);
  };
  assert.equal(open({ crushForce: 'much' }).crushable, undefined);
  assert.equal(open({ crushForce: -5 }).crushForce, S.LIMITS.crushForce[0]);
  assert.equal(open({ dents: { paths: [[[0, 0]]] } }).dents, undefined);
  assert.equal(open({ dents: 7 }).dents, undefined);
  assert.equal(open({ dents: { ...b.dents, depth: null, energy: -1 } }).dents.energy, 0);
});

test('snapping, lifting and removing dents go by the shape as it is', () => {
  const scene = build({ floor: true, gravity: 9.81 });
  const b = add(scene, 'ball', 0, 2.4, { r: 0.4, mass: 2, ...soft(120) }), sim = P.createSim(scene);
  run(sim, 2);
  commit(scene, sim);
  assert.ok(b.y < 0.1 && Math.abs(S.bodyBottom(b)) < 0.003);
  b.y += 0.03;
  const d = S.contactSnap(scene, new Set([b.id]), 0.05);
  assert.ok(d && Math.abs(S.bodyBottom(b) + d.y) < 1e-6, 'its flat side snaps to the floor');
  delete b.dents;
  S.clearOverlaps(scene, b.id);
  near(b.y, 0.4, 1e-9, 'whole again, it stands on the floor');
});

test('whole again, a crumple zone takes the car it is glued to back from the wall', () => {
  const scene = build();
  wall(scene, 5);
  const car = add(scene, 'box', 2, 0, { w: 1, h: 0.5, mass: 5, vx: 5 }), zone = add(scene, 'box', 2.8, 0, { w: 0.6, h: 0.5, mass: 0.5, vx: 5, ...soft(400) });
  scene.links.push(S.makeLink(scene, 'weld', car.id, { x: 0.5, y: 0 }, zone.id, { x: -0.3, y: 0 }));
  const sim = P.createSim(scene);
  run(sim, 1.5);
  commit(scene, sim);
  assert.ok(zone.dents.depth > 0.1);
  delete zone.dents;
  S.clearOverlaps(scene, zone.id);
  near(Math.max(...H.worldOutline(zone).flat(2).map((p) => p[0])), 4.5, 1e-9, 'its front meets the wall');
  assert.ok(Math.abs(car.x - 3.4) < 0.01, `car at ${car.x}`);
});

test('a light crumple zone brings a heavy car to rest without a rebound', () => {
  for (const F of [1e5, 4e5]) {
    const scene = build();
    wall(scene, 5);
    const zone = add(scene, 'box', 2.8, 0, { w: 1.4, h: 1, mass: 50, vx: 10, ...soft(F) }), car = add(scene, 'box', 0.9, 0, { w: 2.4, h: 1, mass: 1000, vx: 10 });
    scene.links.push(S.makeLink(scene, 'weld', zone.id, { x: -0.7, y: 0 }, car.id, { x: 1.2, y: 0 }));
    const sim = P.createSim(scene);
    run(sim, 1);
    near(sim.crushOf(zone.id).depth, 0.5 * 1050 * 100 / F, 0.002, 'depth');
    assert.ok(sim.readBody(car.id).speed < 1e-3, `car at ${sim.readBody(car.id).speed} m/s`);
  }
});

test('the look of a dent knows its face, how far it was pushed in and the layers behind it', () => {
  const whole = [[[[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]]]], paths = [[[[-1, -0.5], [0.4, -0.5], [0.4, 0.5], [-1, 0.5]]]];
  const look = H.crumple(whole, paths);
  assert.equal(look.dents.length, 1);
  near(look.dents[0].depth, 0.6, 1e-9, 'depth');
  assert.ok(look.dents[0].points.every(([x]) => x === 0.4));
  assert.ok(look.dents[0].reach > 0.6 && look.dents[0].reach < 1.4);
  const reached = look.rings.flat().filter((p) => p.dent);
  assert.ok(reached.length > 40);
  // Only the free sides next to the dent wrinkle, outward, and never its face.
  assert.ok(reached.every((p) => Math.abs(p.y) === 0.5 && p.ny === Math.sign(p.y) && p.d > 0));
  assert.equal(H.crumple(whole, paths), look, 'worked out once per outline');
  assert.equal(H.crumple(whole, whole).dents.length, 0);
});
