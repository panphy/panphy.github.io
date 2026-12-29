const test = require('node:test');
const assert = require('node:assert/strict');
require('../../../assets/graph-range.js');
require('../js/scene.js');
require('../js/graph.js');
const { scene: S, graph: G } = globalThis.PPM;
function setup() {
  const scene = S.createScene(), body = S.makeBody(scene, 'ball', 0, 1); scene.bodies.push(body);
  const t = Array.from({ length: 10001 }, (_, i) => i / 100);
  const cols = new Map(['x','y','vx','vy','KE','GPE','EPE'].map(q=>[body.id+':'+q,t.map((v,i)=>i+0.125)]));
  return { scene, track: { type: 'body', id: body.id }, recorder: { t, cols }, graphGroup: 'position', graphRange: null };
}
const payload = app => JSON.parse(decodeURIComponent(G.panPhyPlotUrl(app).split('#import=')[1]));
test('Mech CSV and PanPhyPlot use the selected original samples across every quantity', () => {
  const app = setup(); app.graphRange = { start: 25.25, end: 25.75 };
  const csv = G.toCSV(app).trim().split('\n');
  assert.equal(csv.length, 52); assert.match(csv[1], /^"25.25","2525.13"/); assert.match(csv.at(-1), /^"25.75"/);
  const p = payload(app); assert.equal(p.columns[0].cells.length, 51);
  assert.equal(p.columns[0].cells[0], '25.25'); assert.equal(p.columns[0].cells.at(-1), '25.75');
  assert.ok(p.columns.some(c=>c.unit==='J')); assert.equal(app.recorder.t.length, 10001);
  app.graphRange = null;
  assert.equal(G.toCSV(app).trim().split('\n').length, 10002);
  assert.equal(payload(app).columns[0].cells.at(-1), '100');
});
test('Mech export of an empty recording contains no invented sample or negative index', () => {
  const app = setup(); app.recorder.t=[];
  assert.equal(G.toCSV(app).trim().split('\n').length, 1);
  assert.deepEqual(payload(app).columns[0].cells, []);
});

// ---------- Crushable objects ----------

globalThis.planck = require('../js/vendor/planck.min.js');
require('../js/physics.js');
require('./examples.cjs');

// A 1 kg box at 5 m/s into a wall, crushing at 200 N: 25 ms, 12.5 J.
function crash(seconds) {
  const scene = S.createScene();
  Object.assign(scene.world, { floor: false, gravity: 0 });
  scene.bodies.push(Object.assign(S.makeBody(scene, 'box', 5, 0), { w: 1, h: 4, fixed: true }));
  const b = Object.assign(S.makeBody(scene, 'box', 3, 0), { w: 0.5, h: 0.5, mass: 1, vx: 5, friction: 0, crushable: true, crushForce: 200 });
  scene.bodies.push(b);
  const sim = PPM.physics.createSim(scene), rec = G.createRecorder();
  rec.reset(scene, sim);
  const groups = G.groupsFor(scene, { type: 'body', id: b.id });
  const first = G.values(rec, groups.contact[0]);
  while (sim.t < seconds) { sim.step(); rec.sample(sim); }
  return { scene, b, sim, rec, groups, first };
}
const area = (rec, v) => v.reduce((sum, F, i) => sum + (i ? F * (rec.t[i] - rec.t[i - 1]) : 0), 0);

test('the contact force graph shows a crush as a flat stretch whose area is the change of momentum', () => {
  const { rec, groups, first } = crash(1);
  assert.deepEqual(first, [null]);
  const [Fx, Fy] = groups.contact.map((s) => G.values(rec, s));
  assert.ok(Math.abs(rec.t[1] - 0.001) < 1e-9);
  const flat = Fx.filter((F) => Math.abs(F + 200) < 0.01).length;
  assert.ok(flat >= 23 && flat <= 26, `${flat} samples at F`);
  assert.ok(Math.min(...Fx) > -200.01);
  assert.ok(Math.abs(area(rec, Fx) + 5) < 1e-6, `area ${area(rec, Fx)}`);
  assert.ok(Fy.every((F) => Math.abs(F) < 1e-6));
});

test('a long run drops samples but keeps the area', () => {
  const { rec, groups } = crash(30);
  assert.ok(rec.interval > 0.0015 && rec.t.length <= 24000);
  assert.ok(Math.abs(area(rec, G.values(rec, groups.contact[0])) + 5) < 1e-6);
});

test('energy absorbed is graphed beside a total that falls by as much', () => {
  const { scene, sim, rec, groups } = crash(1), system = G.groupsFor(scene, { type: 'system' });
  for (const list of [groups.energy, system.energy]) {
    const by = (q) => G.values(rec, list.find((s) => s.q === q));
    assert.ok(Math.abs(by('abs').at(-1) - 12.5) < 0.02 && by('abs')[0] === 0);
    by('E').forEach((E, i) => assert.ok(Math.abs(E + by('abs')[i] - 12.5) < 0.02));
  }
  assert.ok(Math.abs(sim.totals().absorbed - 12.5) < 0.02);
  const csv = G.toCSV({ scene, track: { type: 'body', id: scene.bodies[1].id }, recorder: rec, graphRange: null }).split('\n')[0];
  assert.match(csv, /"Absorbed \(J\)","Fx \(N\)","Fy \(N\)"/);
});

test('scenes without a crushable object record and graph as before', () => {
  const scene = S.createScene(), b = S.makeBody(scene, 'ball', 0, 1);
  scene.bodies.push(b);
  const rec = G.createRecorder();
  rec.reset(scene, PPM.physics.createSim(scene));
  assert.equal(rec.interval, 0.01);
  assert.deepEqual(Object.keys(G.groupsFor(scene, { type: 'body', id: b.id })), ['position', 'velocity', 'energy']);
  assert.ok(!rec.keys.some((k) => /J|abs/.test(k)));
});
