const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
globalThis.planck = require('../js/vendor/planck.min.js');
require('../js/scene.js');
require('../js/physics.js');
require('../js/graph.js');
const S = PPM.scene;

// Run the application state and edit methods without mounting its browser UI.
function createApp(elementProps) {
  const source = fs.readFileSync(require.resolve('../js/app.js'), 'utf8');
  const element = { textContent: '', style: {}, ...elementProps };
  const window = { PPM: { ...PPM } };
  let fetch = null;
  vm.runInNewContext(source.slice(0, source.indexOf('  (function graphResizer()')) + 'PPM.app = app; })(window);', {
    window, document: { getElementById: () => element },
    localStorage: { getItem: () => null, setItem() {} },
    performance: { now: () => 0 }, setTimeout: () => 0, clearTimeout() {}, fetch: (url) => fetch(url)
  });
  const app = window.PPM.app;
  app.ui = new Proxy({}, { get: () => () => {} });
  app.testFetch = (f) => { fetch = f; };
  app.scene.world.floor = false;
  app.scene.world.gravity = 0;
  return app;
}

function start(app) {
  app.sim = PPM.physics.createSim(app.scene);
  app.recorder.reset(app.scene, app.sim);
  app.sim.advance(0.1, sim => app.recorder.sample(sim));
  app.running = true;
}

test('live undo and redo retain joined-pair references, forces, energies and recordings', () => {
  for (const kind of ['spring', 'rod', 'rope']) {
    const app = createApp(), scene = app.scene;
    const ball = S.makeBody(scene, 'ball', 0, 2.5);
    scene.bodies.push(ball);
    const spring = Object.assign(S.makeLink(scene, 'spring', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 4 }), { k: 50, rest: 1, damping: 0 });
    const top = S.makeLink(scene, kind, null, { x: 0, y: 5 }, null, { x: 0, y: 4 });
    if (kind === 'spring') Object.assign(top, { k: 50, rest: 1, damping: 0 });
    else top.length = 1;
    scene.links.push(spring, top);
    S.joinLinks(scene, top, 'b', spring, 'b');
    start(app);
    const sim = app.sim, time = sim.t, samples = app.recorder.t.length;
    app.editParam(() => { spring.k = 100; }, null);
    for (const [action, k] of [['undo', 50], ['redo', 100], ['undo', 50]]) {
      app[action]();
      assert.equal(app.sim, sim);
      assert.equal(sim.t, time);
      assert.equal(app.running, true);
      assert.equal(app.recorder.t.length, samples);
      assert.equal(scene.links[0], spring);
      assert.equal(spring.k, k);
      const reading = sim.readLink(spring.id);
      assert.ok(Number.isFinite(reading.extension));
      assert.ok(Number.isFinite(reading.EPE));
      assert.ok(Math.abs(reading.tension - k * reading.extension) < 1e-8);
      assert.ok(Number.isFinite(sim.totals().E));
    }
    // The restored connector remains live for later edits and recorded samples too.
    app.editParam(() => { spring.rest = 0.8; }, null);
    sim.advance(0.02, s => app.recorder.sample(s));
    assert.ok(app.recorder.cols.get(`${spring.id}:EPE`).every(Number.isFinite));
  }
});

test('motor direction undo/redo preserve time, pose, running state and samples', () => {
  const app = createApp(), scene = app.scene;
  const ball = S.makeBody(scene, 'ball', 0, 3); scene.bodies.push(ball);
  const motor = S.makeLink(scene, 'motor', ball.id, { x: 0, y: 0 }, null, { x: 0, y: 3 }); scene.links.push(motor);
  start(app);
  const sim = app.sim, time = sim.t, samples = app.recorder.t.length;
  const pose = sim.pose(ball.id), dir = motor.dir;
  app.editParam(() => { motor.dir *= -1; motor.speed *= -1; }, null);
  for (const [action, expected] of [['undo', dir], ['redo', -dir]]) {
    app[action]();
    assert.equal(app.sim, sim);
    assert.equal(sim.t, time);
    assert.deepEqual(sim.pose(ball.id), pose);
    assert.equal(app.running, true);
    assert.equal(app.recorder.t.length, samples);
    assert.equal(motor.dir, expected);
  }
});

test('PNG export encodes the clean export canvas instead of the editor canvas', () => {
  const app = createApp();
  let encoded = false;
  app.renderer = { exportCanvas: () => ({ toBlob(callback, type) { assert.equal(type, 'image/png'); encoded = true; callback(null); } }) };
  app.exportPng();
  assert.equal(encoded, true);
});

test('undoing a Show chip mid-run keeps the run going, whether it set, changed or reset the object’s own display', () => {
  const app = createApp(), scene = app.scene;
  const ball = S.makeBody(scene, 'ball', 0, 3); scene.bodies.push(ball);
  start(app);
  const sim = app.sim, time = sim.t, samples = app.recorder.t.length;
  app.editParam(() => S.setShow(ball, 'forces', true, app.display), null);
  app.editParam(() => S.setShow(ball, 'trails', false, app.display), null);
  app.editParam(() => { delete ball.show; }, null);
  for (const [action, expected] of [['undo', { forces: true, trails: false }], ['undo', { forces: true }], ['undo', undefined], ['redo', { forces: true }]]) {
    app[action]();
    assert.equal(JSON.stringify(scene.bodies[0].show), JSON.stringify(expected));
    assert.equal(app.sim, sim);
    assert.equal(sim.t, time);
    assert.equal(app.running, true);
    assert.equal(app.recorder.t.length, samples);
  }
});

test('typed numbers: thousands and decimal commas, a unit, and nothing at all', () => {
  const ui = fs.readFileSync(require.resolve('../js/ui.js'), 'utf8');
  const start = ui.indexOf('  function parseTyped('), end = ui.indexOf('\n  }\n', start) + 4;
  const parseTyped = vm.runInNewContext(`(${ui.slice(start, end).trim()})`);
  for (const [text, unit, value] of [['1,500', 'kg', 1500], ['1,5', 'm', 1.5], ['2.5 kg', 'kg', 2.5], ['−3', 'm/s', -3], ['1e3', 'N/m', 1000], ['45°', '°', 45], ['.5', '', 0.5], ['', 'kg', null], ['  ', 'kg', null], ['x', '', null], ['1,2,3', '', null]]) assert.equal(parseTyped(text, unit), value, JSON.stringify(text));
});

test('a file with impossible numbers and names opens with usable ones', () => {
  const scene = S.createScene();
  scene.bodies.push(S.makeBody(scene, 'ball', 0, 1));
  const data = JSON.parse(S.serialize(scene));
  Object.assign(data.bodies[0], { color: 'constructor', inertia: 'toString', angle: 1e300, id: 'b99999999999999999999' });
  Object.assign(data, { nextId: 1e308, camera: { cx: 1e300, cy: 0, scale: 80 } });
  const back = S.parse(data).scene;
  assert.equal(back.bodies[0].color, 'blue');
  assert.equal(back.bodies[0].inertia, 'disk');
  assert.ok(Math.abs(back.camera.cx) <= 1e5 && Math.abs(back.bodies[0].angle) <= 1e4);
  const ids = [0, 1, 2].map(() => S.newId(back, 'b'));
  assert.equal(new Set(ids).size, 3, ids.join());
});

test('a copy made during a run moves as its original does', () => {
  const app = createApp();
  app.scene.world.gravity = 9.81;
  const ball = S.makeBody(app.scene, 'ball', 0, 20);
  app.scene.bodies.push(ball);
  app.sim = PPM.physics.createSim(app.scene);
  app.sim.advance(1);
  app.selection = { type: 'body', id: ball.id };
  app.duplicateSelection();
  const [a, b] = app.scene.bodies;
  assert.ok(a.vy < -9 && Math.abs(a.vy - b.vy) < 1e-9, `${a.vy} and ${b.vy}`);
});

test('a merged shape always survives a reload', () => {
  globalThis.earcut = globalThis.earcut || require('../js/vendor/earcut.min.js');
  globalThis.polygonClipping = globalThis.polygonClipping || require('../js/vendor/polygon-clipping.min.js');
  require('../js/shapes.js');
  const merge = (count, gap) => {
    const app = createApp();
    for (let i = 0; i < count; i++) app.scene.bodies.push(S.makeBody(app.scene, 'box', i * gap, 1));
    app.selection = { type: 'body', id: app.scene.bodies[0].id };
    app.extra = app.scene.bodies.slice(1).map((b) => b.id);
    app.mergeSelection();
    assert.equal(S.parse(S.serialize(app.scene)).scene.bodies.length, app.scene.bodies.length);
    return app.scene.bodies.length;
  };
  assert.equal(merge(60, 1), 1);
  assert.equal(merge(2, 250), 2, 'too far apart: left as they were');
});

test('a readout shows solver rounding as zero, and real small values as they are', () => {
  const ui = fs.readFileSync(require.resolve('../js/ui.js'), 'utf8');
  const start = ui.indexOf('const fmt = ') + 12, end = ui.indexOf('\n  };\n', start) + 4;
  const fmt = vm.runInNewContext(`(${ui.slice(start, end)})`);
  for (const [v, text] of [[1.4e-18, '0.000'], [-3.8e-8, '0.000'], [0, '0.000'], [6.8e-7, '6.80e−7'], [-2e-4, '−2.00e−4'], [-1.5, '−1.500'], [123.456, '123.5'], [NaN, '—']]) assert.equal(fmt(v), text);
});

test('Fit keeps the whole scene in view and clear of the arrow sliders, however short the scene is', () => {
  for (const h of [160, 250, 520]) {
    for (const floor of [true, false]) {
      const app = createApp({ offsetHeight: 46 });
      app.renderer = { w: 480, h, forceArrows: () => [], arrowLength: () => 1 };
      app.scene.world.floor = floor;
      const low = S.makeBody(app.scene, 'ball', 0, 0.25);
      const high = S.makeBody(app.scene, 'ball', 0, 6);
      app.scene.bodies.push(low, high);
      app.fit();
      const { cy, scale } = app.scene.camera;
      const fromBottom = (y) => h / 2 + (y - cy) * scale;
      assert.ok(fromBottom(low.y - low.r) >= 52, `clear of the sliders at ${h} px`);
      assert.ok(fromBottom(high.y + high.r) <= h, `in view at ${h} px`);
    }
  }
});

test('an edit during a run keeps dents, undo and Reset bring back the shape before it', () => {
  const app = createApp(), scene = app.scene;
  scene.bodies.push(Object.assign(S.makeBody(scene, 'box', 1, 0), { w: 1, h: 4, fixed: true }));
  const clay = Object.assign(S.makeBody(scene, 'box', -1, 0), { w: 0.5, h: 0.5, mass: 1, vx: 5, crushable: true, crushForce: 200 });
  scene.bodies.push(clay);
  const now = () => S.bodyById(app.scene, clay.id);
  app.sim = PPM.physics.createSim(scene); app.simStale = false;
  app.sim.advance(1);
  const depth = app.sim.crushOf(clay.id).depth;
  assert.ok(depth > 0.06);
  app.edit(() => { now().lockRotation = true; });
  assert.equal(now().dents.depth, depth);
  assert.equal(app.poseOf(now()).dents.depth, depth);
  app.reset();
  assert.equal(now().dents.depth, depth); // the edit made this the start
  app.undo();
  assert.equal(now().dents, undefined);
  assert.equal(app.poseOf(now()).dents, undefined);
  app.redo();
  assert.equal(now().dents.depth, depth);
  app.removeDents(clay.id);
  assert.equal(now().dents, undefined);
  assert.ok(Math.abs(now().x - 0.25) < 1e-6, 'and out of the wall');
  app.undo();
  assert.equal(now().dents.depth, depth);
});

test('an example with its own speed gives the usual one back with the next scene', async () => {
  const app = createApp();
  app.fit = () => {};
  app.cameraChanged = () => {};
  app.graph = { hidden: new Set() };
  const files = { 'quick.ppmech': S.serialize(S.createScene()), 'plain.ppmech': S.serialize(S.createScene()) };
  app.examples = [{ file: 'quick.ppmech', speed: 0.1 }, { file: 'plain.ppmech' }];
  app.testFetch(async (url) => ({ ok: true, text: async () => files[url.split('/').pop()] }));
  app.setSpeed(0.5);
  await app.openExample(0);
  assert.equal(app.speed, 0.1);
  app.setSpeed(0.25); // changed for this scene only
  await app.openExample(1);
  assert.equal(app.speed, 0.5);
  app.undo();
  assert.equal(app.speed, 0.25);
  app.undo();
  assert.equal(app.speed, 0.5);
  app.redo(); app.redo();
  assert.equal(app.speed, 0.5);
  app.setSpeed(2);
  await app.openExample(1);
  assert.equal(app.speed, 2);
});

test('the crumple zone example runs slowly enough to watch both fronts give way', () => {
  const list = JSON.parse(fs.readFileSync(require.resolve('../examples/index.json'), 'utf8'));
  const ex = list.find((e) => e.file === 'crumple-zone.ppmech');
  const { scene } = S.parse(fs.readFileSync(require.resolve('../examples/crumple-zone.ppmech'), 'utf8'));
  const sim = PPM.physics.createSim(scene), seen = {};
  for (let frame = 0; frame < 300; frame++) {
    sim.advance(ex.speed / 60, () => {});
    scene.bodies.filter((b) => b.crushable).forEach((b) => {
      const { depth = 0 } = sim.crushOf(b.id) || {}, s = seen[b.name] || (seen[b.name] = { depth: 0, frames: 0 });
      if (depth > s.depth + 1e-6) s.frames++;
      s.depth = depth;
    });
  }
  assert.ok(seen['Soft front'].frames > 55, `soft: ${seen['Soft front'].frames} frames`);
  assert.ok(seen['Stiff front'].frames > 13, `stiff: ${seen['Stiff front'].frames} frames`);
});
