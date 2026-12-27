const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
require('../js/units.js');
const registry = require('../js/registry.js');
const circuit = require('../js/circuit.js');
const solver = require('../js/solver.js');
require('../js/art-common.js');
require('../js/art-realistic.js');
require('../js/art-schematic.js');
require('../js/layout.js');

// Exercise the application and frame loop with the real solver, without UI mounting.
function setup(doc) {
  const source = fs.readFileSync(require.resolve('../js/app.js'), 'utf8');
  const panel = { hidden: true };
  const ui = new Proxy({}, { get: () => () => {} });
  const context = {
    PPC: { ...globalThis.PPC, testUI: ui },
    localStorage: { getItem: () => null },
    performance: { now: () => 0 }, Date: { now: () => 1000 },
    document: { getElementById: () => panel },
    requestAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}
  };
  vm.runInNewContext(source.slice(0, source.indexOf('  // ---------- Startup ----------')) +
    'let ui = PPC.testUI; PPC.testFrame = frame; })(globalThis);', context);
  const app = context.PPC.app;
  app.editor = { abortWiring() {} };
  app.renderer = { renderAll() {}, sampleFlow() {}, updateDynamic() {}, updateFlow() {} };
  app.audio = { sample() {}, update() {} };
  app.graph = { draw() {} };
  app.fit = () => {};
  app.renderAll = () => {};
  for (const v of ['realistic', 'schematic']) {
    doc.layouts[v].ready = true;
    doc.components.forEach((c, i) => { doc.layouts[v].comps[c.id] ||= { x: 200 * i, y: 0, r: 0 }; });
  }
  app.loadDoc(doc);
  const uiSource = fs.readFileSync(require.resolve('../js/ui.js'), 'utf8');
  const fields = { app, registry, circuit };
  vm.runInNewContext(uiSource.slice(uiSource.indexOf('    function changeField(e)'), uiSource.indexOf("    insp.addEventListener('change', changeField);")), fields);
  return { app, frame: context.PPC.testFrame, changeField: fields.changeField };
}

function wire(doc, a, at, b, bt) {
  const result = circuit.addWire(doc, { c: a.id, t: at }, { c: b.id, t: bt });
  assert.ok(result.wire, result.error);
}

test('AC fuses blow by r.m.s. heating, at the same time whatever the frame length', () => {
  // 10 V peak across 1 Ω and the fuse's 0.01 Ω: 7.00 A r.m.s. heats a 5 A fuse past its rating after 0.714 s
  // (heat = I² averaged over 1 s). Steps are checked inside frames, so the frame length does not matter.
  for (const frameMs of [10, 20, 40]) {
    const doc = circuit.createDoc();
    const source = circuit.addComponent(doc, 'acsupply', { props: { peak: 10, freq: 50 } });
    const fuse = circuit.addComponent(doc, 'fuse', { props: { rating: 5 } });
    const load = circuit.addComponent(doc, 'resistor', { props: { R: 1 } });
    wire(doc, source, 'p', fuse, 'a'); wire(doc, fuse, 'b', load, 'a'); wire(doc, load, 'b', source, 'n');
    const { app, frame } = setup(doc);
    let blownAt = null, now = 0;
    while (app.sim.t < 2 && blownAt === null) { frame(now += frameMs); if (fuse.props.blown) blownAt = app.sim.t; }
    assert.ok(blownAt !== null, `${frameMs} ms frame: the fuse never blew`);
    assert.ok(Math.abs(blownAt - 0.7145) < 0.005 + frameMs / 1000, `${frameMs} ms frame: blew at ${blownAt} s`);
    assert.ok(app.sim.result.ok);
    assert.ok(Math.abs(solver.reader(app.sim.result, load).i('a')) < 1e-8);
  }
  // 0.8 A r.m.s. (peak 1.13 A) through a 1 A fuse: the peak is over the rating, the r.m.s. is not.
  const doc = circuit.createDoc();
  const source = circuit.addComponent(doc, 'acsupply', { props: { peak: 0.8 * Math.SQRT2 * 10, freq: 50 } });
  const fuse = circuit.addComponent(doc, 'fuse', { props: { rating: 1 } });
  const load = circuit.addComponent(doc, 'resistor', { props: { R: 10 } });
  wire(doc, source, 'p', fuse, 'a'); wire(doc, fuse, 'b', load, 'a'); wire(doc, load, 'b', source, 'n');
  const { app, frame } = setup(doc);
  for (let now = 40; app.sim.t < 3; now += 40) frame(now);
  assert.equal(fuse.props.blown, false);
});

test('initial-energy slider updates apply the newest signed value without advancing time', () => {
  for (const [type, key, terminalA, terminalB, history, stored] of [
    ['capacitor', 'v0', 'p', 'n', 'capHist', 'v1'],
    ['inductor', 'i0', 'a', 'b', 'indHist', 'i1']
  ]) {
    const doc = circuit.createDoc();
    const part = circuit.addComponent(doc, type);
    const load = circuit.addComponent(doc, 'resistor', { props: { R: 10 } });
    wire(doc, part, terminalA, load, 'a'); wire(doc, part, terminalB, load, 'b');
    const { app } = setup(doc);
    app.paused = true; app.sim.setRunning(false);
    for (const value of [2, -1, 0.5]) {
      part.props[key] = value;
      app.applyInitialEnergy(part.id);
      assert.equal(app.sim[history][part.id][stored], value);
      const r = solver.reader(app.sim.result, part);
      const shown = type === 'capacitor' ? r.v(terminalA, terminalB) : r.i(terminalA);
      assert.ok(Math.abs(shown - value) < 1e-8);
      assert.equal(app.sim.t, 0);
      assert.equal(app.sim.running, false);
    }
    app.commit('Release initial-energy slider');
    assert.equal(app.sim[history][part.id][stored], 0.5);
  }
});

test('undoing or redoing an initial voltage or current sets the charge or current with it', () => {
  for (const [type, key, a, b, history, stored] of [['capacitor', 'v0', 'p', 'n', 'capHist', 'v1'], ['inductor', 'i0', 'a', 'b', 'indHist', 'i1']]) {
    const doc = circuit.createDoc();
    const part = circuit.addComponent(doc, type), load = circuit.addComponent(doc, 'resistor', { props: { R: 10 } });
    wire(doc, part, a, load, 'a'); wire(doc, part, b, load, 'b');
    const { app } = setup(doc);
    app.paused = true; app.sim.setRunning(false);
    part.props[key] = 2; app.commit('Initial'); app.applyInitialEnergy(part.id);
    app.undo();
    assert.equal(app.sim[history][part.id][stored], 0, `${type} undone`);
    app.redo();
    assert.equal(app.sim[history][part.id][stored], 2, `${type} redone`);
    // Undoing anything else leaves the stored charge or current alone.
    app.sim[history][part.id][stored] = 1.5;
    circuit.getComp(app.doc, load.id).props.R = 20; app.commit('Resistance'); app.undo();
    assert.equal(app.sim[history][part.id][stored], 1.5);
  }
});

test('new slider edits after undo discard redo and create their own undo step', () => {
  const doc = circuit.createDoc(); const resistor = circuit.addComponent(doc, 'resistor');
  const { app } = setup(doc);
  const set = value => { circuit.getComp(app.doc, resistor.id).props.R = value; app.commit('Resistance', { merge: resistor.id + 'R' }); };
  set(200); set(300);
  assert.equal(app.history.stack.length, 2, 'continuous slider edits still coalesce');
  circuit.addComponent(app.doc, 'cell'); app.commit('Add cell');
  app.undo();
  set(400);
  assert.equal(app.canRedo(), false);
  app.undo();
  assert.equal(circuit.getComp(app.doc, resistor.id).props.R, 300);
  app.redo();
  assert.equal(circuit.getComp(app.doc, resistor.id).props.R, 400);
  set(500);
  app.undo();
  assert.equal(circuit.getComp(app.doc, resistor.id).props.R, 400, 'redo ends the previous slider gesture');
  app.redo();
  assert.equal(circuit.getComp(app.doc, resistor.id).props.R, 500);
});

test('paused scope scale edits and undo retain acquisition; source edits still clear it', () => {
  const doc = circuit.importDoc(fs.readFileSync(require.resolve('../examples/full-wave-bridge-rectifier-and-oscilloscope.ppcir'), 'utf8')).doc;
  const scopeId = doc.components.find(c => c.type === 'scope').id;
  const { app, changeField } = setup(doc);
  app.selection.comps.add(scopeId);
  for (let i = 0; i < 300; i++) app.sim.step();
  app.paused = true; app.sim.setRunning(false);
  const samples = app.sim.scopes[scopeId], time = app.sim.t;
  assert.ok(samples.t.length > 100);
  for (const [key, value] of [['v1', '2'], ['v2', '5'], ['tdiv', '0.01']]) {
    changeField({ target: { dataset: { prop: key }, value } });
    app.undo(); app.redo();
    assert.equal(app.sim.scopes[scopeId], samples);
    assert.equal(app.sim.t, time);
    assert.equal(app.sim.running, false);
  }
  for (const key of ['autoScale', 'autoTime']) {
    changeField({ target: { dataset: { prop: key }, checked: false } });
    assert.equal(app.sim.scopes[scopeId], samples);
  }
  app.doc.components.find(c => c.type === 'acsupply').props.peak = 4;
  app.commit('Source voltage');
  assert.equal(app.sim.scopes[scopeId].t.length, 0);
});

test('mirroring a part moves each wire to the terminal now where its old one was, in both views', () => {
  const layout = globalThis.PPC.layout;
  const doc = circuit.createDoc();
  const cell = circuit.addComponent(doc, 'cell');
  const res = circuit.addComponent(doc, 'resistor', { props: { R: 10 } });
  wire(doc, cell, 'p', res, 'a'); wire(doc, res, 'b', cell, 'n');
  const { app } = setup(doc);
  const current = () => solver.reader(app.sim.result, res).i('a');
  assert.ok(current() > 0, 'current flows a → b through the resistor');
  const ends = () => app.doc.wires.map((w) => [w.a, w.b].find((e) => e.c === cell.id).t).sort().join();
  const where = (view, t) => { const p = layout.termWorld(app.doc, view, { c: cell.id, t }); return `${p.x},${p.y}`; };
  const before = { schematic: [where('schematic', 'p'), where('schematic', 'n')], realistic: [where('realistic', 'p'), where('realistic', 'n')] };
  const wireOnP = app.doc.wires.find((w) => w.a.c === cell.id ? w.a.t === 'p' : w.b.t === 'p').id;
  app.doc.view = 'schematic';
  app.selection.comps = new Set([cell.id]);
  app.mirrorSelection();
  assert.equal(ends(), 'n,p', 'still one wire on each terminal');
  const moved = app.doc.wires.find((w) => w.id === wireOnP);
  assert.equal(moved.a.c === cell.id ? moved.a.t : moved.b.t, 'n', 'the wire that was on + is now on −');
  assert.ok(current() < 0, 'the cell is reversed in the circuit');
  // Both views keep each wire's end where it was: the terminals swapped places.
  for (const view of ['schematic', 'realistic']) {
    assert.equal(where(view, 'n'), before[view][0], `${view}: − is where + was`);
    assert.equal(where(view, 'p'), before[view][1], `${view}: + is where − was`);
  }
  app.undo();
  assert.ok(current() > 0, 'undo restores the connections');
  // A part standing upright has nothing to swap: mirroring leaves its wires alone.
  app.doc.layouts.schematic.comps[res.id].r = 1;
  const wiresBefore = JSON.stringify(app.doc.wires);
  app.selection.comps = new Set([res.id]);
  app.mirrorSelection();
  assert.equal(JSON.stringify(app.doc.wires), wiresBefore);
});

test('moving, renaming or recoloring keeps the scope trace; a new part never takes a deleted one’s id', () => {
  const doc = circuit.createDoc();
  const source = circuit.addComponent(doc, 'acsupply', { props: { freq: 50 } });
  const load = circuit.addComponent(doc, 'resistor');
  const scope = circuit.addComponent(doc, 'scope');
  wire(doc, source, 'p', load, 'a'); wire(doc, source, 'n', load, 'b'); wire(doc, scope, 'ch1', load, 'a'); wire(doc, scope, 'com', load, 'b');
  const { app } = setup(doc);
  for (let i = 0; i < 50; i++) app.sim.step();
  const trace = app.sim.scopes[scope.id];
  app.doc.components.push(app.doc.components.shift()); app.commit('Move component'); // to the front
  load.label = 'Rx'; app.commit('Rename');
  app.doc.wires[0].color = 'green'; app.commit('Recolor wire');
  app.setSetting('speed', 0.25);
  assert.equal(app.sim.scopes[scope.id], trace);
  load.props.R = 50; app.commit('Change resistance');
  assert.notEqual(app.sim.scopes[scope.id], trace, 'an electrical change starts afresh');
  circuit.removeComponents(app.doc, [scope.id]); app.commit('Delete');
  assert.notEqual(circuit.addComponent(app.doc, 'scope').id, scope.id);
});

test('Undo across an opened circuit goes back to the first one’s switches, charge and settings', () => {
  const build = (closed, v0) => {
    const doc = circuit.createDoc();
    circuit.addComponent(doc, 'switch', { props: { closed } });
    circuit.addComponent(doc, 'capacitor', { props: { v0 } });
    return doc;
  };
  const { app } = setup(build(false, 0));
  const [sw, cap] = app.doc.components;
  sw.props.closed = true;
  app.sim.capHist[cap.id] = { v1: 7 };
  app.doc.settings.speed = 0.5;
  const other = build(false, 2);
  app.loadDoc(other, { label: 'Open', before: 'Before' });
  assert.equal(app.doc.components[0].id, sw.id, 'ids are reused between circuits');
  app.sim.capHist[cap.id] = { v1: 2 };
  app.undo();
  assert.equal(app.doc.components[0].props.closed, true);
  assert.equal(app.sim.capHist[cap.id].v1, 7);
  assert.equal(app.doc.settings.speed, 0.5);
  app.redo();
  assert.equal(app.doc.components[0].props.closed, false);
  assert.equal(app.sim.capHist[cap.id].v1, 2);
});

test('undoing a delete brings a switch back as it was last set', () => {
  const doc = circuit.createDoc();
  const sw = circuit.addComponent(doc, 'switch');
  const { app } = setup(doc);
  sw.props.closed = true;
  app.selection.comps.add(sw.id);
  app.deleteSelection();
  assert.equal(app.doc.components.length, 0);
  app.undo();
  assert.equal(app.doc.components[0].props.closed, true);
});

// Run a circuit for a while, checking every step.
function runFor(doc, seconds, onStep) {
  const sim = solver.createSim();
  sim.setDoc(doc);
  sim.setRunning(true);
  while (sim.t < seconds) sim.advance(0.01, 1e9, () => 0, (result) => onStep(sim, result));
  return sim;
}

test('a new fuse starts cold: a lamp’s inrush does not blow it, a steady overload does', () => {
  const blownAt = (type, props) => {
    const doc = circuit.createDoc();
    const source = circuit.addComponent(doc, 'battery', { props: { emf: 3 } });
    const fuse = circuit.addComponent(doc, 'fuse', { props: { rating: 1 } });
    const load = circuit.addComponent(doc, type, { props });
    circuit.addComponent(doc, 'capacitor'); // so that time matters
    wire(doc, source, 'p', fuse, 'a'); wire(doc, fuse, 'b', load, 'a'); wire(doc, load, 'b', source, 'n');
    let at = null;
    runFor(doc, 1, (sim) => { if (at === null && registry.get('fuse').blows(fuse, null, sim.heat[fuse.id])) at = sim.t; });
    return at;
  };
  assert.equal(blownAt('lamp', { ratedV: 2.5, ratedI: 0.3 }), null);
  const at = blownAt('resistor', { R: 1.49 }); // 2 A
  assert.ok(Math.abs(at - Math.log(4 / 3)) < 0.02, `blew at ${at} s`);
});

test('a coil switched off discharges through a lamp far over its rating', () => {
  const doc = circuit.createDoc();
  const coil = circuit.addComponent(doc, 'inductor', { props: { L: 1, R: 2, i0: 3 } });
  const lamp = circuit.addComponent(doc, 'lamp', { props: { ratedV: 6, ratedI: 0.06 } });
  wire(doc, coil, 'a', lamp, 'a'); wire(doc, coil, 'b', lamp, 'b');
  let failed = 0, last = NaN;
  runFor(doc, 1.5, (sim, result) => { if (result.errors.length) failed++; last = Math.abs(solver.reader(result, coil).i('a')); });
  assert.equal(failed, 0, 'steps with no solution');
  assert.ok(last < 1e-3, `coil current ${last} A`);
});

test('a view still as Fit left it is fitted again when the workspace changes size; one the user moved is kept', () => {
  const { app } = setup(circuit.createDoc());
  let fits = 0; app.fit = () => { fits++; };
  app.renderer.applyCamera = () => {};
  const k = app.cameras[app.doc.view];
  Object.assign(k, { tx: 10, ty: 20, z: 0.5, fit: '10,20,0.5' });
  app.workspaceResized();
  assert.equal(fits, 1);
  k.tx = 60;
  app.workspaceResized();
  assert.equal(fits, 1);
});
