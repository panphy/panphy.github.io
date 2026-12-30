// Run with: node --test sandboxes/panphycircuits/tests/*.test.cjs
// Document, layout and view-synchronization checks (no browser needed).
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/units.js');
const registry = require('../js/registry.js');
const circuit = require('../js/circuit.js');
const solver = require('../js/solver.js');
require('../js/art-common.js');
require('../js/art-realistic.js');
require('../js/art-schematic.js');
const layout = require('../js/layout.js');
const examples = require('./examples.cjs');

function place(doc, comp, view, x, y, r = 0, f = false) { doc.layouts[view].comps[comp.id] = { x, y, r, f }; }

test('every component has artwork and the same terminals in both views', () => {
  for (const type of registry.order) {
    const ids = registry.get(type).terminals.map((t) => t.id).sort();
    for (const view of layout.VIEWS) {
      const art = layout.artFor(view, type);
      assert.ok(art, `${view} art for ${type}`);
      assert.deepEqual(Object.keys(art.terms(registry.defaultProps(type))).sort(), ids, `${view} terminals for ${type}`);
    }
  }
});

test('terminal positions follow rotation and mirroring exactly', () => {
  const doc = circuit.createDoc();
  const r = circuit.addComponent(doc, 'resistor');
  for (const [rot, expectA] of [[0, [-40, 0]], [1, [0, -40]], [2, [40, 0]], [3, [0, 40]]]) {
    place(doc, r, 'schematic', 100, 200, rot);
    const a = layout.termWorld(doc, 'schematic', { c: r.id, t: 'a' });
    assert.deepEqual([a.x - 100, a.y - 200], expectA, `rotation ${rot}`);
  }
  place(doc, r, 'schematic', 0, 0, 0, true);
  assert.equal(layout.termWorld(doc, 'schematic', { c: r.id, t: 'a' }).x, 40, 'mirror swaps sides');
});

test('a part placed on a realistic wire or another part moves to the nearest clear spot', () => {
  const doc = circuit.createDoc();
  const a = circuit.addComponent(doc, 'cell'), b = circuit.addComponent(doc, 'lamp');
  place(doc, a, 'realistic', -300, 0);
  place(doc, b, 'realistic', 300, 0);
  circuit.addWire(doc, { c: a.id, t: 'p' }, { c: b.id, t: 'a' });
  const v = circuit.addComponent(doc, 'voltmeter');
  place(doc, v, 'realistic', 0, 0);
  const route = layout.wireRoute(doc, 'realistic', doc.wires[0]);
  const hits = () => { const bb = layout.compBounds(doc, 'realistic', v.id); return route.poly.some((p) => p.x > bb.x && p.x < bb.x2 && p.y > bb.y && p.y < bb.y2); };
  assert.ok(hits(), 'the wire starts under the meter');
  assert.equal(layout.clearSpot(doc, 'realistic', v.id), true);
  assert.ok(!hits(), 'the meter moved off the wire');
  const pl = doc.layouts.realistic.comps[v.id];
  assert.ok(Math.hypot(pl.x, pl.y) <= 240, 'it stays near where it was dropped');
  place(doc, v, 'realistic', 0, 400);
  assert.equal(layout.clearSpot(doc, 'realistic', v.id), false, 'a clear spot is kept');
  assert.deepEqual([doc.layouts.realistic.comps[v.id].x, doc.layouts.realistic.comps[v.id].y], [0, 400]);
  const r2 = circuit.addComponent(doc, 'resistor');
  place(doc, r2, 'realistic', 0, 400);
  assert.equal(layout.clearSpot(doc, 'realistic', r2.id), true, 'parts never land on each other');
});

test('mirroring flips terminals left to right on screen at every rotation and undoes itself', () => {
  for (let step = 0; step < 8; step++) {
    const pl = { x: 100, y: 200, r: step / 2, f: step % 3 === 0 };
    const before = layout.xform(pl, -40, 7);
    const m = layout.mirror({ ...pl });
    const after = layout.xform(m, -40, 7);
    assert.ok(Math.abs(after.x - 100 + (before.x - 100)) < 1e-9 && Math.abs(after.y - before.y) < 1e-9, `rotation ${pl.r}, flip ${pl.f}`);
    assert.deepEqual(layout.mirror(m), pl, `mirror twice at rotation ${pl.r}`);
  }
});

test('mirroring never reverses a control: supply sliders and knobs and sensor sliders rise to the right', () => {
  const doc = circuit.createDoc();
  for (const type of ['dcsupply', 'acsupply', 'ldr', 'thermistor']) {
    const c = circuit.addComponent(doc, type);
    const art = layout.artFor('realistic', type);
    for (const f of [false, true]) for (const r of type.endsWith('supply') ? [0] : [0, 1, 2, 3]) {
      const pl = { x: 300, y: 200, r, f };
      const a = art.actuator(c.props, pl);
      const center = a.upright ? layout.xform(pl, a.cx, a.cy) : layout.xform(pl, (a.x0 + a.x1) / 2, 0);
      const at = (dx) => layout.sliderFraction(pl, a, center.x + dx, center.y);
      assert.ok(at(-200) === 0 && at(200) === 1 && at(-5) < at(5), `${type} r${r} f${f}: drag right raises the value`);
    }
  }
  // The drawn supply slider and knob pointer sit where an unmirrored supply shows them.
  for (const type of ['dcsupply', 'acsupply']) {
    const c = circuit.addComponent(doc, type);
    const draw = (f) => layout.artFor('realistic', type).draw({ c, p: Object.assign({}, c.props, { emf: 7.5, peak: 7.5 }), uid: 'u', r: 0, f, st: {}, display2: '' });
    const dot = (svg) => Number(/<circle cx="([-\d.]+)" cy="8.5"/.exec(svg)[1]);
    const tip = (svg) => Number(/<line x1="48" y1="-19" x2="([-\d.]+)"/.exec(svg)[1]);
    const plain = draw(false), mirrored = draw(true);
    const world = (f, x, y) => layout.xform({ x: 0, y: 0, r: 0, f }, x, y).x;
    assert.equal(world(true, dot(mirrored), 8.5), world(false, dot(plain), 8.5), `${type}: slider position`);
    assert.ok(Math.abs((world(true, tip(mirrored), 0) - world(true, 48, 0)) - (tip(plain) - 48)) < 1e-9, `${type}: knob turns clockwise`);
  }
});

test('45° rotations place terminals on the diagonal, invert exactly and survive a save', () => {
  const doc = circuit.createDoc();
  const r = circuit.addComponent(doc, 'resistor');
  const d = 40 * Math.SQRT1_2;
  for (const [rot, expectA] of [[0.5, [-d, -d]], [1.5, [d, -d]], [2.5, [d, d]], [3.5, [-d, d]]]) {
    place(doc, r, 'schematic', 100, 200, rot);
    const pl = doc.layouts.schematic.comps[r.id];
    const a = layout.termWorld(doc, 'schematic', { c: r.id, t: 'a' });
    assert.ok(Math.abs(a.x - 100 - expectA[0]) < 1e-9 && Math.abs(a.y - 200 - expectA[1]) < 1e-9, `rotation ${rot}`);
    const back = layout.toLocal(pl, a.x, a.y);
    assert.ok(Math.abs(back.x + 40) < 1e-9 && Math.abs(back.y) < 1e-9, `inverse at rotation ${rot}`);
  }
  assert.equal(layout.normRot(-0.5), 3.5);
  assert.equal(layout.normRot(4), 0);
  place(doc, r, 'schematic', 100, 200, 1.5);
  const back = circuit.importDoc(circuit.exportDoc(doc));
  assert.equal(back.doc.layouts.schematic.comps[r.id].r, 1.5, '45° rotation kept on import');
});

test('diagram wires leave a 45° terminal along its diagonal, then run square to the grid', () => {
  const S = Math.SQRT1_2, d = 40 * S;
  const A = { x: 100 - d, y: 200 - d };
  for (const poly of [layout.orthoRoute(A, { x: -S, y: -S }, [], { x: 300, y: 100 }, { x: -1, y: 0 }),
    layout.orthoRoute(A, { x: -S, y: -S }, [], { x: 0, y: 400 }, { x: 0, y: -1 })]) {
    const [p0, p1] = poly;
    assert.ok(Math.abs((p1.x - p0.x) - (p1.y - p0.y)) < 1e-9 && p1.x < p0.x, 'first run is diagonal and outward');
    assert.equal(p1.x % 10, 0, 'diagonal run ends on the grid');
    for (let i = 1; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      assert.ok(Math.abs(a.x - b.x) < 1e-9 || Math.abs(a.y - b.y) < 1e-9, 'rest of the route is square to the grid');
    }
  }
});

test('transistor pinout changes the realistic leg, never the electrical terminal', () => {
  const doc = circuit.createDoc();
  const q = circuit.addComponent(doc, 'npn');
  place(doc, q, 'realistic', 0, 0);
  const cEbc = layout.termWorld(doc, 'realistic', { c: q.id, t: 'c' });
  q.props.pinout = 'cbe';
  const cCbe = layout.termWorld(doc, 'realistic', { c: q.id, t: 'c' });
  assert.equal(cEbc.x, 20);
  assert.equal(cCbe.x, -20);
});

test('splitting a wire creates one junction in both views and keeps connectivity', () => {
  const doc = circuit.createDoc();
  const b = circuit.addComponent(doc, 'cell'), r = circuit.addComponent(doc, 'resistor');
  place(doc, b, 'realistic', 0, 0); place(doc, r, 'realistic', 300, 0);
  place(doc, b, 'schematic', 0, 0); place(doc, r, 'schematic', 200, 0);
  doc.layouts.schematic.ready = true;
  const w = circuit.addWire(doc, { c: b.id, t: 'p' }, { c: r.id, t: 'a' }).wire;
  const s = layout.splitWire(doc, w.id, 'realistic', { x: 150, y: 0 });
  assert.ok(doc.layouts.realistic.comps[s.junction] && doc.layouts.schematic.comps[s.junction]);
  assert.equal(doc.wires.length, 2);
  const { netOf } = circuit.buildNets(doc);
  assert.equal(netOf.get(b.id + ':p'), netOf.get(r.id + ':a'));
});

test('wires that merely cross are not connected', () => {
  const doc = circuit.createDoc();
  const [r1, r2, r3, r4] = [0, 1, 2, 3].map(() => circuit.addComponent(doc, 'resistor'));
  circuit.addWire(doc, { c: r1.id, t: 'b' }, { c: r2.id, t: 'a' });
  circuit.addWire(doc, { c: r3.id, t: 'b' }, { c: r4.id, t: 'a' });
  // Place them so the two wires cross geometrically in the diagram.
  place(doc, r1, 'schematic', -100, 0); place(doc, r2, 'schematic', 100, 0, 0);
  place(doc, r3, 'schematic', 0, -100, 1); place(doc, r4, 'schematic', 0, 100, 1);
  const { netOf } = circuit.buildNets(doc);
  assert.notEqual(netOf.get(r1.id + ':b'), netOf.get(r3.id + ':b'));
});

test('generating a view lays out every part; new parts are synchronized without moving old ones', () => {
  const ex = examples.list[2];
  const doc = examples.build(ex, 'realistic');
  doc.layouts.schematic = { ready: false, comps: {}, wires: {} };
  layout.generateLayout(doc, 'schematic', 'realistic');
  assert.equal(Object.keys(doc.layouts.schematic.comps).length, doc.components.length);
  const before = JSON.stringify(doc.layouts.schematic.comps);
  const c = circuit.addComponent(doc, 'lamp');
  place(doc, c, 'realistic', 500, 0);
  layout.placeInOtherViews(doc, [c.id], 'realistic');
  assert.ok(doc.layouts.schematic.comps[c.id], 'new lamp placed in diagram');
  const after = JSON.parse(JSON.stringify(doc.layouts.schematic.comps));
  delete after[c.id];
  assert.equal(JSON.stringify(after), before, 'existing diagram positions untouched');
  const nb = layout.compBounds(doc, 'schematic', c.id);
  for (const o of doc.components) if (o.id !== c.id && o.type !== 'junction') assert.ok(!layout.overlaps(nb, layout.compBounds(doc, 'schematic', o.id), 0), 'no overlap with ' + o.label);
});

test('deleting a component removes its wires and empty junctions everywhere', () => {
  const doc = examples.build(examples.list[1], 'realistic');
  const a3 = doc.components.find((c) => c.label === 'A3');
  circuit.removeComponents(doc, [a3.id]);
  assert.ok(!doc.wires.some((w) => w.a.c === a3.id || w.b.c === a3.id));
  for (const v of layout.VIEWS) assert.ok(!doc.layouts[v].comps[a3.id]);
  for (const w of doc.wires) for (const v of layout.VIEWS) assert.ok(doc.layouts[v].wires[w.id]);
});

test('every example builds, solves without errors and round-trips through a file', () => {
  for (const ex of examples.list) {
    const doc = examples.build(ex, 'realistic');
    const sim = solver.createSim();
    sim.setDoc(doc);
    assert.equal(sim.result.errors.length, 0, ex.title + ': ' + JSON.stringify(sim.result.errors));
    const text = JSON.stringify(circuit.exportDoc(doc));
    const back = circuit.importDoc(text);
    assert.equal(back.warnings.length, 0, ex.title);
    assert.equal(JSON.stringify(circuit.exportDoc(back.doc)), text, ex.title);
  }
});

test('the electrical result does not depend on the active view or the layout', () => {
  const doc = examples.build(examples.list[5], 'realistic');
  const read = (d) => { const s = solver.createSim(); s.setDoc(d); return JSON.stringify(Object.values(s.result.comp).map((e) => [e.v, e.i])); };
  const r1 = read(doc);
  const moved = circuit.clone(doc);
  moved.view = 'schematic';
  for (const v of layout.VIEWS) for (const pl of Object.values(moved.layouts[v].comps)) { pl.x += 333; pl.r = (pl.r + 1) & 3; }
  assert.equal(read(moved), r1);
});

test('imports are validated and cannot carry markup', () => {
  assert.throws(() => circuit.importDoc('not json'), /not valid JSON/);
  assert.throws(() => circuit.importDoc('{"format":"other"}'), /not a PanPhyCircuits file/);
  const doc = examples.build(examples.list[0], 'realistic');
  const data = circuit.exportDoc(doc);
  data.components[0].label = '"><script>alert(1)</script>';
  data.components[1].type = 'flux-capacitor';
  data.wires.push({ id: 'w99', a: { c: 'nope', t: 'x' }, b: { c: data.components[0].id, t: 'p' }, color: 'red' });
  const r = circuit.importDoc(JSON.stringify(data));
  assert.ok(!/[<>"]/.test(r.doc.components[0].label));
  assert.ok(r.warnings.some((w) => /unsupported type/.test(w)));
  assert.ok(r.warnings.some((w) => /missing terminal/.test(w)));
});

test('legacy files skip removed parts and attached wires while preserving the supported circuit', () => {
  const original = circuit.exportDoc(examples.build(examples.list[0], 'realistic'));
  const data = circuit.clone(original);
  const source = data.components[0].id;
  data.components.push(
    { id: 'legacyRelay', type: 'relay', label: 'K1', props: { R: 120, L: 0.2, pickup: 0.03 } },
    { id: 'legacyOpamp', type: 'opamp', label: 'U1', props: { gain: 100000 } }
  );
  data.wires.push(
    { id: 'legacyW1', a: { c: source, t: 'p' }, b: { c: 'legacyRelay', t: 'cp' }, color: 'red' },
    { id: 'legacyW2', a: { c: 'legacyRelay', t: 'no' }, b: { c: 'legacyOpamp', t: 'plus' }, color: 'blue' },
    { id: 'legacyW3', a: { c: 'legacyOpamp', t: 'vn' }, b: { c: source, t: 'n' }, color: 'black' }
  );
  for (const view of layout.VIEWS) {
    for (const id of ['legacyRelay', 'legacyOpamp']) data.layouts[view].comps[id] = { x: 400, y: 0, r: 0, f: false };
    for (const id of ['legacyW1', 'legacyW2', 'legacyW3']) data.layouts[view].wires[id] = { pts: [] };
  }
  const result = circuit.importDoc(JSON.stringify(data));
  assert.deepEqual(circuit.exportDoc(result.doc), original);
  assert.equal(result.warnings.filter(w => /unsupported type/.test(w)).length, 2);
  assert.equal(result.warnings.filter(w => /missing terminal/.test(w)).length, 3);
  const sim = solver.createSim();
  sim.setDoc(result.doc);
  assert.equal(sim.result.errors.length, 0);
});

test('tidy up never makes a layout worse, keeps every connection and leaves no overlaps', () => {
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const otherView = (v) => (v === 'realistic' ? 'schematic' : 'realistic');
  const check = (doc, view, label) => {
    const wiresBefore = JSON.stringify(doc.wires);
    const other = JSON.stringify(doc.layouts[otherView(view)]);
    const beforeReport = {};
    const before = layout.tidyCost(doc, view, null, null, beforeReport);
    const drawingBefore = view === 'schematic' ? layout.schematicQuality(doc) : null;
    const changed = layout.tidy(doc, view);
    if (drawingBefore) {
      const drawingAfter = layout.schematicQuality(doc);
      assert.ok(drawingAfter.defects <= drawingBefore.defects, `${label}: rendered drawing does not gain crossings or obstructions`);
    }
    assert.equal(JSON.stringify(doc.wires), wiresBefore, `${label}: connections unchanged`);
    assert.equal(JSON.stringify(doc.layouts[otherView(view)]), other, `${label}: other view untouched`);
    // When tidy changes a layout, bends are kept only at the corners of the
    // textbook layout: every step between them is horizontal or vertical.
    // (A tidy that would make things worse keeps the original, bends and all.)
    for (const w of changed ? doc.wires : []) {
      const pts = doc.layouts[view].wires[w.id].pts;
      if (!pts.length) continue;
      const A = layout.termWorld(doc, view, w.a), B = layout.termWorld(doc, view, w.b);
      const chain = [[A.x, A.y]].concat(pts, [[B.x, B.y]]);
      for (let i = 0; i < chain.length - 1; i++) assert.ok(Math.abs(chain[i][0] - chain[i + 1][0]) < 0.5 || Math.abs(chain[i][1] - chain[i + 1][1]) < 0.5, `${label}: square bends`);
    }
    const report = {};
    const after = layout.tidyCost(doc, view, null, null, report);
    // Spreading a small circuit to the minimum size lengthens wires, so the
    // check is on what makes a layout untidy, not on the total cost.
    const untidy = (r) => r.overlaps + r.crossings + r.overParts;
    assert.ok(untidy(report) <= untidy(beforeReport), `${label}: ${JSON.stringify(beforeReport)} -> ${JSON.stringify(report)}`);
    assert.equal(report.overlaps, 0, `${label}: overlapping parts`);
    return { before, after };
  };
  for (const ex of examples.list) {
    for (const view of layout.VIEWS) {
      check(examples.build(ex, view), view, `${ex.title} (${view}, neat)`);
      const doc = examples.build(ex, view);
      for (const pl of Object.values(doc.layouts[view].comps)) { pl.x += Math.round((rand() - 0.5) * 160); pl.y += Math.round((rand() - 0.5) * 160); pl.r = Math.floor(rand() * 4); }
      for (const w of doc.wires) doc.layouts[view].wires[w.id] = { pts: [[rand() * 300, rand() * 300]] };
      const r = check(doc, view, `${ex.title} (${view}, messy)`);
      assert.ok(r.after < r.before, `${ex.title} (${view}): messy layout improved (${r.before} -> ${r.after})`);
    }
  }
});

test('tidy up keeps small circuits at a readable size', () => {
  for (const view of layout.VIEWS) {
    const doc = examples.build(examples.list[0], view);
    for (const pl of Object.values(doc.layouts[view].comps)) { pl.x = Math.round(pl.x * 0.3); pl.y = Math.round(pl.y * 0.3); }
    layout.tidy(doc, view);
    // The drawing's extent: parts and the wires out to the corners.
    const b = layout.viewBounds(doc, view);
    for (const r of layout.routeAll(doc, view).values()) for (const p of r.poly) { b.x = Math.min(b.x, p.x); b.x2 = Math.max(b.x2, p.x); b.y = Math.min(b.y, p.y); b.y2 = Math.max(b.y2, p.y); }
    const [w, h] = view === 'schematic' ? [280, 200] : [360, 240];
    assert.ok(b.x2 - b.x >= w - 20 && b.y2 - b.y >= h - 20, `${view}: ${b.x2 - b.x} x ${b.y2 - b.y}`);
  }
});

test('tidy up keeps a neat circuit diagram as drawn, however many wires turn a corner', () => {
  for (const title of [/Cell, switch/, /Ammeter and voltmeter/, /Capacitor charging/, /NPN/]) {
    const doc = examples.build(examples.list.find((e) => title.test(e.title)), 'schematic');
    const before = JSON.stringify(doc.layouts.schematic);
    assert.equal(layout.tidy(doc, 'schematic'), false, String(title));
    assert.equal(JSON.stringify(doc.layouts.schematic), before, String(title));
  }
});

test('tidy up draws a potential divider with the source on the left and the output out to the right', () => {
  let seed = 3;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const ex = examples.list.find((e) => /Potentiometer/.test(e.title));
  for (let k = 0; k < 3; k++) {
    const doc = examples.build(ex, 'schematic');
    for (const pl of Object.values(doc.layouts.schematic.comps)) { pl.x = Math.round(rand() * 500); pl.y = Math.round(rand() * 400); pl.r = Math.floor(rand() * 4); }
    for (const w of doc.wires) doc.layouts.schematic.wires[w.id] = { pts: [] };
    tidiesCleanly(doc, 'schematic', `potential divider ${k}`);
    const byType = (t) => doc.components.find((c) => c.type === t);
    const T = (c, t) => layout.termWorld(doc, 'schematic', { c: byType(c).id, t });
    assert.equal(T('battery', 'p').x, T('battery', 'n').x, 'the battery stands on the left');
    assert.equal(T('potentiometer', 'a').x, T('potentiometer', 'b').x, 'the potentiometer stands on the right');
    assert.ok(T('battery', 'p').x < T('potentiometer', 'a').x, 'source left of the potentiometer');
    assert.ok(T('potentiometer', 'w').dx > 0.5, 'the wiper points out of the loop');
    assert.ok(Math.min(T('voltmeter', 'p').x, T('voltmeter', 'n').x) > T('potentiometer', 'a').x, 'the voltmeter outside, to the right');
  }
});

test('tidy up on the bench follows the arrangement of the circuit diagram where the parts allow', () => {
  let seed = 9;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const upright = (doc, view, c, a, b) => {
    const p = layout.termWorld(doc, view, { c: c.id, t: a }), q = layout.termWorld(doc, view, { c: c.id, t: b });
    return Math.abs(p.x - q.x) < Math.abs(p.y - q.y);
  };
  for (const [title, type, a, b] of [[/Cell, switch/, 'switch', 'a', 'b'], [/Cell, switch/, 'lamp', 'a', 'b'], [/Capacitor charging/, 'battery', 'p', 'n'], [/Capacitor charging/, 'resistor', 'a', 'b']]) {
    const doc = examples.build(examples.list.find((e) => title.test(e.title)), 'realistic');
    for (const pl of Object.values(doc.layouts.realistic.comps)) { pl.x = Math.round(rand() * 500); pl.y = Math.round(rand() * 400); pl.r = Math.floor(rand() * 4); }
    for (const w of doc.wires) doc.layouts.realistic.wires[w.id] = { pts: [] };
    tidiesCleanly(doc, 'realistic', `${title} on the bench`);
    const c = doc.components.find((x) => x.type === type);
    assert.equal(upright(doc, 'realistic', c, a, b), upright(doc, 'schematic', c, a, b), `${title}: the ${type} stands as it does in the diagram`);
  }
});

test('tidy up on the bench faces the way the circuit diagram does', () => {
  // The cell, switch and lamp diagram as drawn, mirrored, upside down, and both.
  for (const [fx, fy] of [[false, false], [true, false], [false, true], [true, true]]) {
    const doc = examples.build(examples.list.find((e) => /Cell, switch/.test(e.title)), 'realistic');
    const S = doc.layouts.schematic;
    for (const pl of Object.values(S.comps)) {
      if (fx) { layout.mirror(pl); pl.x = -pl.x; }
      if (fy) Object.assign(pl, { y: -pl.y, r: layout.normRot(2 - (pl.r || 0)), f: !pl.f });
    }
    for (const w of Object.values(S.wires)) w.pts = (w.pts || []).map(([x, y]) => [fx ? -x : x, fy ? -y : y]);
    tidiesCleanly(doc, 'realistic', `flipped ${fx} ${fy}`);
    const T = (view, type, t) => layout.termWorld(doc, view, { c: doc.components.find((c) => c.type === type).id, t });
    const facing = (view) => [T(view, 'cell', 'p').y < T(view, 'lamp', 'a').y, T(view, 'switch', 'a').x > T(view, 'cell', 'p').x, T(view, 'cell', 'p').x > T(view, 'cell', 'n').x];
    assert.deepEqual(facing('realistic'), facing('schematic'), `flipped ${fx} ${fy}: cell above or below, switch left or right, + left or right`);
  }
});

test('tidy up untangles a switch dropped on top of a cell', () => {
  // The cell, switch and lamp loop with the switch overlapping the cell and a
  // wire running across the lamp, as reported from the realistic view.
  const doc = examples.build(examples.list[0], 'realistic');
  const byType = (t) => doc.components.find((c) => c.type === t);
  const lay = doc.layouts.realistic.comps;
  const cell = doc.components.find((c) => /cell|battery/.test(c.type)), sw = byType('switch'), lamp = doc.components.find((c) => /lamp/.test(c.type));
  Object.assign(lay[lamp.id], { x: 120, y: 260, r: 0, f: false });
  Object.assign(lay[cell.id], { x: 400, y: 170, r: 0, f: false });
  Object.assign(lay[sw.id], { x: 390, y: 110, r: 1, f: false });
  const messy = {};
  layout.tidyCost(doc, 'realistic', null, null, messy);
  assert.ok(messy.overlaps > 0, 'the starting layout has an overlap');
  layout.tidy(doc, 'realistic');
  const report = {};
  layout.tidyCost(doc, 'realistic', null, null, report);
  assert.deepEqual({ overlaps: report.overlaps, crossings: report.crossings, overParts: report.overParts }, { overlaps: 0, crossings: 0, overParts: 0 });
});

test('tidy up draws a series loop as a textbook rectangle with even spacing', () => {
  for (const view of layout.VIEWS) {
    const doc = circuit.createDoc();
    doc.layouts.schematic.ready = true;
    let seed = 4;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const add = (t) => { const c = circuit.addComponent(doc, t); for (const v of layout.VIEWS) doc.layouts[v].comps[c.id] = { x: Math.round(rand() * 500), y: Math.round(rand() * 300), r: Math.floor(rand() * 4), f: false }; return c; };
    const B = add('battery'), R1 = add('resistor'), R2 = add('resistor'), R3 = add('resistor'), L1 = add('lamp');
    const chain = [[B, 'p'], [R1, 'a'], [R1, 'b'], [R2, 'a'], [R2, 'b'], [R3, 'a'], [R3, 'b'], [L1, 'a'], [L1, 'b'], [B, 'n']];
    for (let i = 0; i < chain.length; i += 2) circuit.addWire(doc, { c: chain[i][0].id, t: chain[i][1] }, { c: chain[i + 1][0].id, t: chain[i + 1][1] });
    assert.ok(layout.seriesParallel(doc, view), `${view}: recognized as series-parallel`);
    layout.tidy(doc, view);
    const T = (c, t) => layout.termWorld(doc, view, { c: c.id, t });
    // Battery along the top; first and last parts on the sides; the middle two along the bottom.
    assert.equal(T(B, 'p').y, T(B, 'n').y, `${view}: battery horizontal`);
    assert.equal(T(R1, 'a').x, T(R1, 'b').x, `${view}: R1 upright on a side`);
    assert.equal(T(L1, 'a').x, T(L1, 'b').x, `${view}: L1 upright on a side`);
    const yb = T(R2, 'a').y;
    for (const p of [T(R2, 'b'), T(R3, 'a'), T(R3, 'b')]) assert.equal(p.y, yb, `${view}: bottom row on one line`);
    // Equal gaps along the bottom: corner to R2, R2 to R3, R3 to corner.
    const xl = T(R1, 'a').x, xr = T(L1, 'a').x;
    const gaps = [T(R2, 'a').x - xl, T(R3, 'a').x - T(R2, 'b').x, xr - T(R3, 'b').x];
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 1, `${view}: even gaps ${gaps}`);
    // The battery sits midway between the sides.
    assert.ok(Math.abs((T(B, 'p').x + T(B, 'n').x) / 2 - (xl + xr) / 2) < 1, `${view}: battery centered`);
    const report = {};
    layout.tidyCost(doc, view, null, null, report);
    assert.deepEqual([report.overlaps, report.crossings, report.overParts], [0, 0, 0], view);
  }
});

// Parts scattered about (the same in both views) and wired as listed: 'B.p R1.a'.
function sketch(parts, wires, seed = 5) {
  const doc = circuit.createDoc(), ids = {};
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [name, type] of Object.entries(parts)) {
    const c = circuit.addComponent(doc, type);
    ids[name] = c.id;
    const at = { x: Math.round(rand() * 60) * 10, y: Math.round(rand() * 40) * 10 };
    doc.layouts.realistic.comps[c.id] = { ...at, r: 0, f: false };
    doc.layouts.schematic.comps[c.id] = { ...at, r: type === 'junction' || layout.artFor('schematic', type).bodyBounds ? 0 : Math.floor(rand() * 4), f: false };
  }
  for (const wire of wires) {
    const [[a, at], [b, bt]] = wire.split(' ').map((end) => end.split('.'));
    assert.ok(circuit.addWire(doc, { c: ids[a], t: at }, { c: ids[b], t: bt }).wire, wire);
  }
  doc.layouts.realistic.ready = true; doc.layouts.schematic.ready = true;
  const T = (view, end) => { const [name, t] = end.split('.'); return layout.termWorld(doc, view, { c: ids[name], t }); };
  return { doc, ids, T };
}

// Tidy must leave nothing overlapping, crossing or drawn over a part, change
// no connection, and find nothing more to do on a second click.
function tidiesCleanly(doc, view, label, crossings = 0) {
  const wires = JSON.stringify(doc.wires);
  layout.tidy(doc, view);
  assert.equal(JSON.stringify(doc.wires), wires, `${label}: connections unchanged`);
  if (view === 'schematic') {
    const q = layout.schematicQuality(doc);
    assert.deepEqual([q.overlaps, q.overParts, q.wireConflicts, q.crossings], [0, 0, 0, crossings], `${label}: ${JSON.stringify(q)}`);
    assert.equal(layout.strayWires(doc), 0, `${label}: every wire is drawn where Tidy put it`);
  } else {
    // Bench leads of one net may part where they leave a shared rail (sameNet); no others may cross.
    const report = {};
    layout.tidyCost(doc, view, null, null, report);
    assert.deepEqual([report.overlaps, report.crossings - report.sameNet, report.overParts], [0, 0, 0], `${label}: ${JSON.stringify(report)}`);
  }
  const once = JSON.stringify(doc.layouts[view]);
  assert.equal(layout.tidy(doc, view), false, `${label}: a second click changes nothing`);
  assert.equal(JSON.stringify(doc.layouts[view]), once, `${label}: stable`);
}

const WHEATSTONE = [{ B: 'battery', R1: 'resistor', R2: 'resistor', R3: 'resistor', R4: 'resistor', G: 'ammeter' },
  ['B.p R1.a', 'B.p R2.a', 'R1.b R3.a', 'R2.b R4.a', 'R3.b B.n', 'R4.b B.n', 'G.p R1.b', 'G.n R2.b']];

test('textbook layout recognition: series and parallel, three-terminal parts, bridges and transformers', () => {
  const example = (title) => examples.build(examples.list.find((e) => title.test(e.title)), 'schematic');
  for (const title of [/Series and parallel/, /NPN/, /Potentiometer/, /Capacitor charging/, /bridge rectifier/]) {
    assert.ok(layout.seriesParallel(example(title), 'schematic'), String(title));
  }
  assert.ok(layout.seriesParallel(sketch(...WHEATSTONE).doc, 'schematic'), 'Wheatstone bridge');
  assert.ok(layout.seriesParallel(sketch({ S: 'acsupply', T: 'transformer', L: 'lamp' }, ['S.p T.p1', 'S.n T.p2', 'T.s1 L.a', 'T.s2 L.b']).doc, 'schematic'), 'transformer');
  // Anything else is left to the search: a Darlington pair, two bridges
  // sharing a link, a transformer with a supply on both coils.
  const not = (parts, wires, why) => assert.equal(layout.seriesParallel(sketch(parts, wires).doc, 'schematic'), null, why);
  not({ B: 'battery', T1: 'npn', T2: 'npn', R: 'resistor', L: 'lamp' }, ['B.p R.a', 'R.b T1.b', 'B.p L.a', 'L.b T2.c', 'L.b T1.c', 'T1.e T2.b', 'T2.e B.n'], 'Darlington pair');
  not({ B: 'battery', R1: 'resistor', R2: 'resistor', R3: 'resistor', R4: 'resistor', R5: 'resistor', R6: 'resistor', R7: 'resistor', R8: 'resistor' },
    ['B.p R1.a', 'B.p R2.a', 'B.p R3.a', 'R1.b R4.a', 'R2.b R5.a', 'R3.b R6.a', 'R4.b B.n', 'R5.b B.n', 'R6.b B.n', 'R7.a R1.b', 'R7.b R2.b', 'R8.a R2.b', 'R8.b R3.b'], 'three rows cross-linked');
  not({ S1: 'acsupply', S2: 'acsupply', T: 'transformer' }, ['S1.p T.p1', 'S1.n T.p2', 'S2.p T.s1', 'S2.n T.s2'], 'a supply on each coil');
});

test('tidy up keeps meters and AC/DC supplies upright on the bench', () => {
  let seed = 21;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const ex of examples.list) {
    const doc = examples.build(ex, 'realistic');
    const meters = doc.components.filter((c) => ['ammeter', 'voltmeter', 'scope', 'acsupply', 'dcsupply'].includes(c.type));
    if (!meters.length) continue;
    for (const pl of Object.values(doc.layouts.realistic.comps)) { pl.x += Math.round((rand() - 0.5) * 200); pl.y += Math.round((rand() - 0.5) * 200); pl.r = Math.floor(rand() * 4); }
    for (const w of doc.wires) doc.layouts.realistic.wires[w.id] = { pts: [] };
    layout.tidy(doc, 'realistic');
    for (const m of meters) assert.equal(doc.layouts.realistic.comps[m.id].r, 0, `${ex.title}: ${m.label} upright`);
  }
});

test('tidy up never turns the oscilloscope in the circuit diagram', () => {
  let seed = 33;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const ex of examples.list) {
    const doc = examples.build(ex, 'schematic');
    const scopes = doc.components.filter((c) => c.type === 'scope');
    if (!scopes.length) continue;
    for (const pl of Object.values(doc.layouts.schematic.comps)) { pl.x += Math.round((rand() - 0.5) * 200); pl.y += Math.round((rand() - 0.5) * 200); pl.r = Math.floor(rand() * 4); }
    for (const w of doc.wires) doc.layouts.schematic.wires[w.id] = { pts: [] };
    layout.tidy(doc, 'schematic');
    for (const s of scopes) assert.equal(doc.layouts.schematic.comps[s.id].r, 0, `${ex.title}: ${s.label} upright`);
  }
});

test('sensor bounds contain upright slider pills clear of the body in every orientation', () => {
  for (const type of ['ldr', 'thermistor']) {
    const doc = circuit.createDoc();
    const c = circuit.addComponent(doc, type);
    const art = layout.artFor('realistic', type);
    const bodyRadius = type === 'ldr' ? 17.5 : 14;
    for (const r of [0, 1, 2, 3]) for (const f of [false, true]) {
      place(doc, c, 'realistic', 100, 200, r, f);
      const pl = doc.layouts.realistic.comps[c.id];
      const act = art.actuator(c.props, pl);
      const center = layout.xform(pl, act.cx, act.cy);
      const [x, y, w, h] = act.rect;
      const pill = { x: center.x + x, y: center.y + y, x2: center.x + x + w, y2: center.y + y + h };
      const bounds = layout.compBounds(doc, 'realistic', c.id);
      assert.ok(bounds.x <= pill.x && bounds.y <= pill.y && bounds.x2 >= pill.x2 && bounds.y2 >= pill.y2, `${type}, rotation ${r}, flip ${f}: pill inside bounds`);
      assert.ok(pill.x >= pl.x + bodyRadius + 4 || pill.x2 <= pl.x - bodyRadius - 4 || pill.y >= pl.y + bodyRadius + 1 || pill.y2 <= pl.y - bodyRadius - 1, `${type}, rotation ${r}, flip ${f}: pill clear of sensor`);
    }
  }
});

test('vertical meter reading pills leave a gap from the symbol for every reading width', () => {
  for (const type of ['ammeter', 'voltmeter']) {
    const art = layout.artFor('schematic', type);
    for (const r of [1, 3]) for (const f of [false, true]) {
      for (const display of ['0.00 A', '935 mV', '−999.999 mA', '—', '?']) {
        const reading = art.readingPill({ r, f, display });
        const center = layout.xform({ x: 0, y: 0, r, f }, reading.cx, reading.cy);
        assert.ok(Math.abs(center.x) - reading.width / 2 >= 24 - 1e-9, `${type}, ${display}, rotation ${r}, flip ${f}: gap from 16-unit symbol`);
      }
    }
  }
});

test('moving diagram parts reroutes stale corners instead of drawing apparent shorts', () => {
  const doc = examples.build({
    comps: [
      ['B1', 'battery', { emf: 6 }, [0, -130, 0], [0, -100, 2]],
      ['R1', 'rheostat', {}, [220, 0, 0], [-100, 100, 0]],
      ['L1', 'lamp', {}, [0, 130, 0], [100, 100, 0]]
    ],
    wires: [
      ['B1.p', 'R1.a', 'red', { s: [[-200, -100], [-200, 100]] }],
      ['R1.b', 'L1.a', 'blue'],
      ['L1.b', 'B1.n', 'black', { s: [[200, 100], [200, -100]] }]
    ]
  }, 'schematic');
  const savedWires = JSON.stringify(doc.wires), savedBends = JSON.stringify(doc.layouts.schematic.wires);
  const bench = JSON.stringify(doc.layouts.realistic);
  const rheostat = doc.components.find((c) => c.type === 'rheostat');
  const lamp = doc.components.find((c) => c.type === 'lamp');
  const check = () => {
    const routes = [...layout.routeAll(doc, 'schematic').values()];
    const segments = [];
    for (const r of routes) {
      const a = r.poly[1], b = r.poly[r.poly.length - 2];
      assert.ok((a.x - r.a.x) * r.a.dx + (a.y - r.a.y) * r.a.dy > 0, 'leaves along the outward lead');
      assert.ok((b.x - r.b.x) * r.b.dx + (b.y - r.b.y) * r.b.dy > 0, 'arrives from outside the lead');
      for (let i = 1; i < r.poly.length; i++) {
        const a = r.poly[i - 1], b = r.poly[i];
        assert.ok(a.x === b.x || a.y === b.y, 'orthogonal wire');
        for (const c of doc.components) {
          const box = layout.compBounds(doc, 'schematic', c.id);
          assert.ok(!(Math.min(a.x, b.x) < box.x2 - 3 && Math.max(a.x, b.x) > box.x + 3 &&
            Math.min(a.y, b.y) < box.y2 - 3 && Math.max(a.y, b.y) > box.y + 3), 'wire clears symbol and leads');
        }
        for (const [c, d] of segments) {
          if (a.y === b.y && c.y === d.y && a.y === c.y) {
            assert.ok(Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) <= Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)), `no horizontal retracing: ${JSON.stringify([a,b,c,d])}`);
          }
          if (a.x === b.x && c.x === d.x && a.x === c.x) {
            assert.ok(Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) <= Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)), 'no vertical retracing');
          }
        }
        segments.push([a, b]);
      }
    }
    assert.equal(JSON.stringify(doc.wires), savedWires, 'connections unchanged');
    assert.equal(JSON.stringify(doc.layouts.schematic.wires), savedBends, 'saved bends are not mutated by rendering');
    assert.equal(JSON.stringify(doc.layouts.realistic), bench, 'bench unchanged');
    return routes;
  };
  const original = check();
  assert.ok(original.some((r) => r.pts.length), 'valid manual corners are retained');
  for (const [rx, ry, lx, ly] of [[-220, 100, 100, 110], [-240, 100, 100, 110], [-220, 100, 200, 60], [-100, 100, 130, -100]]) {
    place(doc, rheostat, 'schematic', rx, ry);
    place(doc, lamp, 'schematic', lx, ly);
    check();
  }
  place(doc, rheostat, 'schematic', -100, 100);
  place(doc, lamp, 'schematic', 100, 100);
  assert.deepEqual(check(), original, 'returning parts restores valid manual corners');
});

test('diagram routing clears other terminals and corners even without a collinear overlap', () => {
  const doc = examples.build({
    comps: [
      ['B1', 'battery', { emf: 6 }, [0, -130, 0], [0, -100, 2]],
      ['R1', 'rheostat', {}, [220, 0, 0], [-180, -20, 0]],
      ['L1', 'lamp', {}, [0, 130, 0], [160, 30, 0]]
    ],
    wires: [
      ['B1.p', 'R1.a', 'red', { s: [[-140, -100], [-140, 100], [-230, 100], [-230, -20]] }],
      ['R1.b', 'L1.a', 'blue'],
      ['L1.b', 'B1.n', 'black', { s: [[210, 30], [210, -100]] }]
    ]
  }, 'schematic');
  const before = JSON.stringify(doc);
  const on = (p, a, b) => layout.nearestOnPoly([a, b], p).dist < 1e-6;
  // Both wire orderings must work: the first wire must reserve terminals that
  // later wires will use, and later wires must avoid earlier corners.
  for (const wires of [doc.wires.slice(), doc.wires.slice().reverse()]) {
    doc.wires = wires;
    const routes = layout.routeAll(doc, 'schematic');
    assert.deepEqual(layout.branchPoints(doc, routes), [], 'a series loop has no junction dots');
    const list = [...routes.values()];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      for (const p of list[i].poly) for (let k = 1; k < list[j].poly.length; k++) {
        assert.ok(!on(p, list[j].poly[k - 1], list[j].poly[k]), 'a vertex must not touch another wire');
      }
      for (const p of list[j].poly) for (let k = 1; k < list[i].poly.length; k++) {
        assert.ok(!on(p, list[i].poly[k - 1], list[i].poly[k]), 'an earlier corner must not lie on a later wire');
      }
    }
  }
  doc.wires.reverse();
  assert.equal(JSON.stringify(doc), before, 'routing does not mutate the circuit');
});

test('junction dots require an explicit shared terminal and three distinct directions', () => {
  const doc = circuit.createDoc();
  const j = circuit.addComponent(doc, 'junction');
  place(doc, j, 'schematic', 0, 0);
  const routes = new Map();
  for (const [x, y] of [[-140, 0], [140, 0], [0, 140]]) {
    const r = circuit.addComponent(doc, 'resistor');
    place(doc, r, 'schematic', x, y, x ? 0 : 1);
    const w = circuit.addWire(doc, { c: j.id, t: 'j' }, { c: r.id, t: 'a' }).wire;
    routes.set(w.id, layout.wireRoute(doc, 'schematic', w));
  }
  assert.deepEqual(layout.branchPoints(doc, layout.routeAll(doc, 'schematic')), [{ x: 0, y: 0 }], 'real three-way junction retained');
  // An unrelated wire touching the middle of another route used to fabricate
  // a dot. The dot calculation must never infer a connection from those pixels.
  const r = circuit.addComponent(doc, 'resistor');
  place(doc, r, 'schematic', 300, 300);
  const w = circuit.addWire(doc, { c: r.id, t: 'a' }, { c: r.id, t: 'b' }).wire;
  const a = layout.termWorld(doc, 'schematic', w.a), b = layout.termWorld(doc, 'schematic', w.b);
  routes.set(w.id, { a, b, poly: [a, { x: -70, y: 0 }, { x: -70, y: 200 }, b], pts: [] });
  assert.deepEqual(layout.branchPoints(doc, routes), [{ x: 0, y: 0 }], 'incidental bend contact never adds a dot');
});

test('diagram moves reject overlapping symbols while preserving group moves and the realistic view', () => {
  const doc = circuit.createDoc();
  const battery = circuit.addComponent(doc, 'battery'), lamp = circuit.addComponent(doc, 'lamp');
  place(doc, battery, 'schematic', 0, -100);
  place(doc, lamp, 'schematic', 160, 30);
  const before = JSON.stringify(doc);
  assert.equal(layout.canMove(doc, 'schematic', [lamp.id], -130, -130), false, 'lamp cannot cover battery');
  assert.equal(layout.canMove(doc, 'schematic', [lamp.id], 0, -130), true, 'clear position on the same row remains allowed');
  assert.equal(layout.canMove(doc, 'schematic', [battery.id, lamp.id], 300, 100), true, 'group spacing is preserved');
  assert.equal(layout.canMove(doc, 'realistic', [lamp.id], -130, -130), true, 'bench behavior is unchanged');
  assert.equal(JSON.stringify(doc), before, 'collision checks never mutate placements');
});

test('independent wire corners cannot touch, while ordinary interior crossings remain available', () => {
  const doc = circuit.createDoc();
  const ends = [[0, 0], [100, 100], [200, 0], [100, -100]].map(([x, y]) => {
    const j = circuit.addComponent(doc, 'junction');
    place(doc, j, 'schematic', x, y);
    return { c: j.id, t: 'j' };
  });
  const w1 = circuit.addWire(doc, ends[0], ends[1]).wire;
  const w2 = circuit.addWire(doc, ends[2], ends[3]).wire;
  for (const w of [w1, w2]) doc.layouts.schematic.wires[w.id] = { pts: [[100, 0]] };
  const routes = layout.routeAll(doc, 'schematic');
  const first = routes.get(w1.id), second = routes.get(w2.id);
  for (const p of first.poly) assert.ok(layout.nearestOnPoly(second.poly, p).dist > 0.5, 'second wire avoids the first corner');
  for (const p of second.poly) assert.ok(layout.nearestOnPoly(first.poly, p).dist > 0.5, 'new corners avoid the first wire');
  assert.deepEqual(layout.branchPoints(doc, routes), []);
  // Two straight wires crossing in their interiors can still be drawn with a
  // hop by the renderer, rather than needing a long detour or a junction dot.
  place(doc, doc.components[0], 'schematic', -100, 0);
  place(doc, doc.components[1], 'schematic', 100, 0);
  place(doc, doc.components[2], 'schematic', 0, -100);
  place(doc, doc.components[3], 'schematic', 0, 100);
  for (const w of [w1, w2]) doc.layouts.schematic.wires[w.id].pts = [];
  const crossing = layout.routeAll(doc, 'schematic');
  assert.equal(crossing.get(w1.id).poly.length, 2);
  assert.equal(crossing.get(w2.id).poly.length, 2);
  assert.deepEqual(layout.branchPoints(doc, crossing), []);
});

test('diagram wires cannot cross or touch their own earlier segments', () => {
  const doc = examples.build({
    comps: [
      ['B1', 'battery', { emf: 6 }, [0, -130, 0], [0, -100, 2]],
      ['R1', 'rheostat', {}, [220, 0, 0], [-200, -10, 0]],
      ['L1', 'lamp', {}, [0, 130, 0], [-110, -20, 0]]
    ],
    wires: [
      ['B1.p', 'R1.a', 'red', { s: [[-250, -100], [-250, -10]] }],
      ['R1.b', 'L1.a', 'blue', { s: [[-150, -10], [-150, -30], [-160, -30], [-160, -20]] }],
      ['L1.b', 'B1.n', 'black', { s: [[70, -20], [70, -100]] }]
    ]
  }, 'schematic');
  const before = JSON.stringify(doc);
  const assertSimple = (poly) => {
    for (let i = 1; i < poly.length; i++) for (let j = 1; j < i - 1; j++) {
      const a = poly[i - 1], b = poly[i], c = poly[j - 1], d = poly[j];
      const on = (p, q, r) => layout.nearestOnPoly([q, r], p).dist < 1e-6;
      assert.ok(!on(a, c, d) && !on(b, c, d) && !on(c, a, b) && !on(d, a, b), 'nonadjacent segments never touch');
      const orient = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
      assert.ok(!(orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0), 'a wire never crosses itself');
    }
  };
  for (const r of layout.routeAll(doc, 'schematic').values()) assertSimple(r.poly);
  assert.equal(JSON.stringify(doc), before, 'rendering keeps the saved circuit intact');
  const w = doc.wires[1];
  // A proper interior crossing, rather than an end landing on an earlier run.
  doc.layouts.schematic.wires[w.id].pts = [[-140, -10], [-140, -40], [-170, -40], [-170, -20]];
  assertSimple(layout.wireRoute(doc, 'schematic', w).poly);
  // Exercise automatic candidates around the close, slightly offset leads too.
  doc.layouts.schematic.wires[w.id].pts = [];
  for (const y of [-30, -20, 0, 10]) {
    place(doc, doc.components[2], 'schematic', -110, y);
    for (const r of layout.routeAll(doc, 'schematic').values()) assertSimple(r.poly);
  }
});

test('diagram routes stay clear and simple across 1,569 valid lamp positions, including narrow lead gaps', () => {
  const doc = examples.build({
    comps: [
      ['B1', 'battery', { emf: 6 }, [0, -130, 0], [0, -100, 2]],
      ['R1', 'rheostat', {}, [220, 0, 0], [-180, 100, 0]],
      ['L1', 'lamp', {}, [0, 130, 0], [110, -100, 0]]
    ],
    wires: [
      ['B1.p', 'R1.a', 'red', { s: [[-240, -100], [-240, 100]] }],
      ['R1.b', 'L1.a', 'blue'],
      ['L1.b', 'B1.n', 'black', { s: [[200, 100], [200, -100]] }]
    ]
  }, 'schematic');
  const on = (p, a, b) => layout.nearestOnPoly([a, b], p).dist < 1e-6;
  const orient = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  let count = 0;
  for (let x = -290; x <= 240; x += 10) for (let y = -160; y <= 180; y += 10) {
    place(doc, doc.components[2], 'schematic', 2000, 2000);
    if (!layout.canMove(doc, 'schematic', [doc.components[2].id], x - 2000, y - 2000)) continue;
    place(doc, doc.components[2], 'schematic', x, y);
    count++;
    const routes = [...layout.routeAll(doc, 'schematic').values()];
    const where = `lamp at ${x}, ${y}`;
    for (const r of routes) {
      const next = r.poly[1], prev = r.poly[r.poly.length - 2];
      assert.ok((next.x - r.a.x) * r.a.dx + (next.y - r.a.y) * r.a.dy > 0, `leaves outward: ${where}`);
      assert.ok((prev.x - r.b.x) * r.b.dx + (prev.y - r.b.y) * r.b.dy > 0, `arrives from outside: ${where}`);
      for (let i = 1; i < r.poly.length; i++) {
        const a = r.poly[i - 1], b = r.poly[i];
        for (const c of doc.components) {
          const box = layout.compBounds(doc, 'schematic', c.id);
          assert.ok(!(Math.min(a.x, b.x) < box.x2 - 3 && Math.max(a.x, b.x) > box.x + 3 &&
            Math.min(a.y, b.y) < box.y2 - 3 && Math.max(a.y, b.y) > box.y + 3), `clears ${c.type}: ${where}`);
        }
        for (let j = 1; j < i - 1; j++) {
          const c = r.poly[j - 1], d = r.poly[j];
          assert.ok(!on(a, c, d) && !on(b, c, d) && !on(c, a, b) && !on(d, a, b), `no self-contact: ${where}`);
          assert.ok(!(orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0), `no self-crossing: ${where}`);
        }
      }
    }
    for (let i = 0; i < routes.length; i++) for (let j = 0; j < routes.length; j++) if (i !== j) {
      for (const p of routes[i].poly) for (let k = 1; k < routes[j].poly.length; k++) {
        assert.ok(!on(p, routes[j].poly[k - 1], routes[j].poly[k]), `no accidental wire contact: ${where}`);
      }
    }
  }
  assert.equal(count, 1569);
});

test('saved AC supplies below 1 Hz open at the supported minimum with a warning', () => {
  const doc = circuit.createDoc();
  circuit.addComponent(doc, 'acsupply', { props: { freq: 0.1 } });
  const opened = circuit.importDoc(circuit.exportDoc(doc));
  assert.equal(opened.doc.components[0].props.freq, 1);
  assert.ok(opened.warnings.some(w => w.includes('Frequency') && w.includes('outside')));
});

test('Tidy preserves clean AND and bridge diagrams, including symmetry and diagonal routes, on every click', () => {
  for (const title of ['Logic gate: AND', 'Full-wave bridge rectifier and oscilloscope']) {
    const doc = examples.build(examples.list.find(ex => ex.title === title), 'schematic');
    const before = JSON.stringify(doc);
    const routes = JSON.stringify([...layout.routeAll(doc, 'schematic')].map(([id, route]) => [id, route.poly]));
    for (let click = 0; click < 3; click++) {
      assert.equal(layout.tidy(doc, 'schematic'), false, title);
      assert.equal(JSON.stringify(doc), before, 'preserve both layouts and every connection');
      assert.equal(JSON.stringify([...layout.routeAll(doc, 'schematic')].map(([id, route]) => [id, route.poly])), routes);
    }
  }
});

test('Tidy fixes bridge meter leads without bundling in conflicting component moves', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const saved = fs.readFileSync(path.join(__dirname, 'fixtures/wheatstone-bridge.ppcir'), 'utf8');
  const { doc } = circuit.importDoc(saved);
  doc.view = 'schematic';
  const before = JSON.parse(JSON.stringify(doc));
  assert.equal(layout.schematicQuality(doc).crossings, 1, 'reproduce the crossed meter leads');
  assert.equal(layout.tidy(doc, 'schematic'), true);
  const q = layout.schematicQuality(doc);
  assert.equal(q.defects, 0, 'no crossings, overlaps or wire conflicts');
  assert.equal(q.backwards, 0);
  assert.equal(q.detour, 0);
  const routes = layout.routeAll(doc, 'schematic');
  for (const wire of doc.wires.filter(w => w.a.c === 'c6' || w.b.c === 'c6')) {
    assert.equal(routes.get(wire.id).poly.length, 2, 'both ammeter leads are straight');
  }
  for (const c of doc.components) {
    const old = before.layouts.schematic.comps[c.id];
    const now = doc.layouts.schematic.comps[c.id];
    assert.deepEqual([now.x, now.y], [old.x, old.y], 'keep the authored bridge positions');
    if (c.id !== 'c6') assert.deepEqual(now, old, 'other components keep their orientation');
  }
  assert.deepEqual(doc.components, before.components);
  assert.deepEqual(doc.wires, before.wires, 'terminal polarity and connections are unchanged');
  assert.deepEqual(doc.layouts.realistic, before.layouts.realistic);
  const once = JSON.stringify(doc);
  assert.equal(layout.tidy(doc, 'schematic'), false);
  assert.equal(JSON.stringify(doc), once, 'a second click is stable');
});

test('parallel-resistor example has straight meter leads and positive branch readings', () => {
  const doc = examples.build(examples.list.find(ex => ex.title === 'Series and parallel resistors'), 'schematic');
  const byLabel = Object.fromEntries(doc.components.map(c => [c.label, c]));
  const routes = layout.routeAll(doc, 'schematic');
  const branch = doc.wires.filter(w => w.a.c === byLabel.A3.id || w.b.c === byLabel.A3.id);
  for (const wire of branch) assert.equal(routes.get(wire.id).poly.length, 2, 'no turn-back loop around the branch meter');
  const sim = solver.createSim(); sim.setDoc(doc);
  for (const [label, expected] of [['A1', .02], ['A2', .09], ['A3', .06]]) {
    const current = solver.reader(sim.result, byLabel[label]).i('p');
    assert.ok(Math.abs(current - expected) < 1e-9, label + ' keeps the correct polarity and current');
  }
  const quality = layout.schematicQuality(doc);
  assert.equal(quality.overParts, 0);
  assert.equal(quality.crossings, 0);
});


test('old rotated supply boxes open upright without rotating schematic symbols or changing connections', () => {
  for (const type of ['acsupply', 'dcsupply']) {
    const doc = circuit.createDoc();
    const supply = circuit.addComponent(doc, type);
    const load = circuit.addComponent(doc, 'resistor');
    for (const view of layout.VIEWS) {
      place(doc, supply, view, -200, 0, 3);
      place(doc, load, view, 100, 0);
      doc.layouts[view].ready = true;
    }
    const wire = circuit.addWire(doc, { c: supply.id, t: 'p' }, { c: load.id, t: 'a' }).wire;
    for (const view of layout.VIEWS) doc.layouts[view].wires[wire.id] = { pts: [[-100, -100]] };
    const restored = circuit.importDoc(circuit.exportDoc(doc)).doc;
    assert.equal(restored.layouts.realistic.comps[supply.id].r, 0);
    assert.equal(restored.layouts.schematic.comps[supply.id].r, 3);
    assert.deepEqual(restored.wires, doc.wires);
    assert.deepEqual(restored.layouts.realistic.wires[wire.id].pts, [], 'reroute only the straightened box leads');
    assert.deepEqual(restored.layouts.schematic.wires[wire.id].pts, [[-100, -100]]);
  }
});

test('generating or extending a bench view keeps supplies upright despite rotated schematic sources', () => {
  for (const type of ['acsupply', 'dcsupply']) {
    const doc = circuit.createDoc();
    const source = circuit.addComponent(doc, type);
    place(doc, source, 'schematic', 0, 0, 3);
    doc.layouts.schematic.ready = true;
    layout.generateLayout(doc, 'realistic', 'schematic');
    assert.equal(doc.layouts.realistic.comps[source.id].r, 0);
    const second = circuit.addComponent(doc, type);
    place(doc, second, 'schematic', 300, 0, 1.5);
    layout.placeInOtherViews(doc, [second.id], 'schematic');
    assert.equal(doc.layouts.realistic.comps[second.id].r, 0);
    assert.equal(doc.layouts.schematic.comps[second.id].r, 1.5);
  }
});


test('old yellow wires become purple on import and copy while connections are preserved', () => {
  const doc = circuit.createDoc();
  const supply = circuit.addComponent(doc, 'acsupply');
  const load = circuit.addComponent(doc, 'resistor');
  const wire = circuit.addWire(doc, { c: supply.id, t: 'p' }, { c: load.id, t: 'a' }, { color: 'yellow' }).wire;
  assert.equal(wire.color, 'purple', 'copy/add cannot reintroduce yellow wires');
  const old = circuit.exportDoc(doc);
  old.wires[0].color = 'yellow';
  const opened = circuit.importDoc(old).doc;
  assert.equal(opened.wires[0].color, 'purple');
  assert.deepEqual(opened.wires[0].a, wire.a);
  assert.deepEqual(opened.wires[0].b, wire.b);
  assert.ok(circuit.WIRE_COLORS.includes(opened.wires[0].color));
  assert.equal(circuit.WIRE_COLORS.includes('yellow'), false);
});

function scopedRlcLayout(channel = 'ch1') {
  const doc = circuit.createDoc(), parts = {};
  for (const [name, type, props, x, y] of [
    ['B', 'acsupply', { freq: 1 }, 0, -180], ['R', 'resistor', { R: 100 }, -180, 0],
    ['L', 'inductor', { L: 1 }, 0, 0], ['C', 'capacitor', { C: 1e-7 }, 180, 0],
    ['S1', 'scope', {}, -180, 200], ['S2', 'scope', {}, 0, 240], ['S3', 'scope', {}, 220, 200]
  ]) {
    parts[name] = circuit.addComponent(doc, type, { props });
    for (const view of layout.VIEWS) place(doc, parts[name], view, x, y);
  }
  for (const [from, to] of [
    ['B.p', 'R.a'], ['R.b', 'L.a'], ['L.b', 'C.p'], ['C.n', 'B.n'],
    [`S1.${channel}`, 'R.a'], ['S1.com', 'R.b'], [`S2.${channel}`, 'L.a'], ['S2.com', 'L.b'],
    [`S3.${channel}`, 'C.p'], ['S3.com', 'C.n']
  ]) {
    const [a, at] = from.split('.'), [b, bt] = to.split('.');
    circuit.addWire(doc, { c: parts[a].id, t: at }, { c: parts[b].id, t: bt });
  }
  return { doc, parts };
}

function assertScopeWireClearance(doc) {
  const routes = layout.routeAll(doc, 'schematic');
  for (const scope of doc.components.filter(c => c.type === 'scope')) {
    const pl = doc.layouts.schematic.comps[scope.id];
    // The rendered screen box is [-50,-34] to [50,30]; require space outside
    // its full stroke, including the border adjacent to its own socket leads.
    const corners = [[-52, -36], [52, -36], [-52, 32], [52, 32]].map(([x, y]) => layout.xform(pl, x, y));
    const box = { x: Math.min(...corners.map(p => p.x)), y: Math.min(...corners.map(p => p.y)),
      x2: Math.max(...corners.map(p => p.x)), y2: Math.max(...corners.map(p => p.y)) };
    for (const route of routes.values()) for (let i = 1; i < route.poly.length; i++) {
      const a = route.poly[i - 1], b = route.poly[i];
      assert.ok(!(Math.min(a.x, b.x) < box.x2 && Math.max(a.x, b.x) > box.x &&
        Math.min(a.y, b.y) < box.y2 && Math.max(a.y, b.y) > box.y), `wire clears all of ${scope.label}'s frame: ${JSON.stringify([a, b])}`);
    }
  }
}

for (const channel of ['ch1', 'ch2']) test(`single-channel ${channel} scopes use the series-parallel layout and clear their frames`, () => {
  for (const view of layout.VIEWS) {
    const { doc, parts } = scopedRlcLayout(channel);
    const wires = JSON.stringify(doc.wires), other = view === 'schematic' ? 'realistic' : 'schematic';
    const otherBefore = JSON.stringify(doc.layouts[other]);
    assert.ok(layout.seriesParallel(doc, view), 'probe branches take the fast path');
    assert.ok(layout.tidy(doc, view));
    assert.equal(JSON.stringify(doc.wires), wires, 'connections are unchanged');
    assert.equal(JSON.stringify(doc.layouts[other]), otherBefore, 'other view is unchanged');
    for (const name of ['S1', 'S2', 'S3']) assert.equal(doc.layouts[view].comps[parts[name].id].r, 0);
    if (view === 'schematic') {
      assertScopeWireClearance(doc);
      assert.equal(layout.schematicQuality(doc).defects, 0);
      const once = JSON.stringify(doc.layouts[view]);
      assert.equal(layout.tidy(doc, view), false);
      assert.equal(JSON.stringify(doc.layouts[view]), once, 'repeated Tidy is stable');
      assertScopeWireClearance(doc);
    }
  }
});

test('a scope whose COM is between its two channels is still tidied cleanly', () => {
  // Its middle socket cannot reach past the others over the row, so one wire goes round the scope.
  for (const view of ['schematic', 'realistic']) {
    const { doc, parts } = scopedRlcLayout();
    circuit.addWire(doc, { c: parts.S1.id, t: 'ch2' }, { c: parts.L.id, t: 'b' });
    assert.ok(layout.seriesParallel(doc, view), 'recognized');
    tidiesCleanly(doc, view, view);
  }
});

test('routing and Tidy scoring reject wires on every oscilloscope frame edge', () => {
  for (const [a, b] of [
    [[-50, -100], [-50, 100]], [[50, -100], [50, 100]],
    [[-120, -34], [120, -34]], [[-120, 30], [120, 30]]
  ]) {
    const doc = circuit.createDoc();
    const scope = circuit.addComponent(doc, 'scope');
    const j1 = circuit.addComponent(doc, 'junction'), j2 = circuit.addComponent(doc, 'junction');
    place(doc, scope, 'schematic', 0, 0);
    place(doc, j1, 'schematic', ...a); place(doc, j2, 'schematic', ...b);
    const wire = circuit.addWire(doc, { c: j1.id, t: 'j' }, { c: j2.id, t: 'j' }).wire;
    doc.layouts.schematic.wires[wire.id] = { pts: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]] };
    const report = {};
    layout.tidyCost(doc, 'schematic', null, null, report);
    assert.ok(report.overParts > 0, 'candidate scoring includes the entire frame');
    const before = JSON.stringify(doc);
    assertScopeWireClearance(doc);
    assert.equal(layout.routeAll(doc, 'schematic').get(wire.id).pts.length, 0, 'overlapping saved bends are rerouted');
    assert.equal(JSON.stringify(doc), before, 'rendering preserves stored layout and wiring');
  }
});

function directlyWiredParallel() {
  // Lamp and voltmeter wired straight onto the resistor's terminals, with no
  // junction parts, as students often build it.
  const doc = circuit.createDoc(), parts = {};
  for (const [name, type, x, y, r] of [['B', 'battery', 0, -100, 0], ['R', 'resistor', 0, 100, 0], ['A', 'ammeter', 150, 0, 1], ['V', 'voltmeter', 30, 200, 0], ['L', 'lamp', -200, 60, 1]]) {
    parts[name] = circuit.addComponent(doc, type);
    for (const view of layout.VIEWS) place(doc, parts[name], view, x, y, r);
  }
  for (const view of layout.VIEWS) doc.layouts[view].ready = true;
  for (const [from, to] of [['B.p', 'A.p'], ['A.n', 'R.b'], ['R.a', 'B.n'], ['V.p', 'R.b'], ['V.n', 'R.a'], ['L.a', 'R.a'], ['L.b', 'R.b']]) {
    const [a, at] = from.split('.'), [b, bt] = to.split('.');
    circuit.addWire(doc, { c: parts[a].id, t: at }, { c: parts[b].id, t: bt });
  }
  return { doc, parts };
}

test('Tidy draws branches wired straight onto terminals as a textbook diagram with junction dots', () => {
  const { doc } = directlyWiredParallel();
  const wires = JSON.stringify(doc.wires);
  assert.ok(layout.tidy(doc, 'schematic'));
  assert.equal(JSON.stringify(doc.wires), wires, 'connections unchanged');
  const quality = layout.schematicQuality(doc);
  assert.equal(quality.defects, 0, JSON.stringify(quality));
  const routes = layout.routeAll(doc, 'schematic');
  for (const w of doc.wires) assert.deepEqual(routes.get(w.id).pts, doc.layouts.schematic.wires[w.id].pts, 'the textbook bends are drawn as planned');
  assert.equal(layout.branchPoints(doc, routes).length, 4, 'a dot where each branch leaves the rail');
  assert.equal(layout.tidy(doc, 'schematic'), false, 'a second click changes nothing');
});

test('wires from one terminal may share a trunk and split at a dot; other wires may not run along it', () => {
  const make = (shareTerminal) => {
    const doc = circuit.createDoc();
    const r = circuit.addComponent(doc, 'resistor'), up = circuit.addComponent(doc, 'junction'), down = circuit.addComponent(doc, 'junction');
    const other = circuit.addComponent(doc, 'resistor');
    place(doc, r, 'schematic', 0, 0); place(doc, up, 'schematic', 100, -100); place(doc, down, 'schematic', 100, 100);
    place(doc, other, 'schematic', 0, 200);
    const w1 = circuit.addWire(doc, { c: r.id, t: 'b' }, { c: up.id, t: 'j' }).wire;
    const w2 = circuit.addWire(doc, shareTerminal ? { c: r.id, t: 'b' } : { c: other.id, t: 'b' }, { c: down.id, t: 'j' }).wire;
    doc.layouts.schematic.wires[w1.id] = { pts: [[100, 0]] };
    doc.layouts.schematic.wires[w2.id] = { pts: shareTerminal ? [[100, 0]] : [[60, 200], [60, 0], [100, 0]] };
    return { doc, w2 };
  };
  const shared = make(true);
  const routes = layout.routeAll(shared.doc, 'schematic');
  assert.deepEqual(routes.get(shared.w2.id).pts, [[100, 0]], 'the shared trunk is kept');
  assert.deepEqual(layout.branchPoints(shared.doc, routes), [{ x: 100, y: 0 }]);
  assert.equal(layout.schematicQuality(shared.doc).wireConflicts, 0);
  const unrelated = make(false);
  assert.equal(layout.routeAll(unrelated.doc, 'schematic').get(unrelated.w2.id).pts.length, 0, 'an unrelated wire along it is rerouted');
});

test('Tidy gives each junction of a series chain of parallel groups its own point', () => {
  const doc = circuit.createDoc(), p = {};
  for (const name of ['B', 'R1', 'R2', 'R3', 'R4', 'J1', 'J2', 'J3', 'J4']) {
    p[name] = circuit.addComponent(doc, name === 'B' ? 'battery' : name[0] === 'J' ? 'junction' : 'resistor');
    for (const view of layout.VIEWS) place(doc, p[name], view, (Object.keys(p).length * 70) % 400, Object.keys(p).length * 37);
  }
  for (const [from, to] of [['B.p', 'J1.j'], ['J1.j', 'R1.a'], ['J1.j', 'R2.a'], ['R1.b', 'J2.j'], ['R2.b', 'J2.j'], ['J2.j', 'J3.j'],
    ['J3.j', 'R3.a'], ['J3.j', 'R4.a'], ['R3.b', 'J4.j'], ['R4.b', 'J4.j'], ['J4.j', 'B.n']]) {
    const [a, at] = from.split('.'), [b, bt] = to.split('.');
    circuit.addWire(doc, { c: p[a].id, t: at }, { c: p[b].id, t: bt });
  }
  layout.tidy(doc, 'schematic');
  const at = (id) => doc.layouts.schematic.comps[id];
  assert.ok(at(p.J2.id).x !== at(p.J3.id).x || at(p.J2.id).y !== at(p.J3.id).y, 'J2 and J3 apart');
  assert.equal(layout.schematicQuality(doc).defects, 0);
});

test('Tidy finishes promptly and a second click leaves a tidied diagram alone', () => {
  let seed = 11;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const ex of examples.list) {
    const doc = examples.build(ex, 'schematic');
    for (const pl of Object.values(doc.layouts.schematic.comps)) { pl.x += Math.round((rand() - 0.5) * 200); pl.y += Math.round((rand() - 0.5) * 200); pl.r = Math.floor(rand() * 4); }
    for (const w of doc.wires) doc.layouts.schematic.wires[w.id] = { pts: [] };
    const start = Date.now();
    layout.tidy(doc, 'schematic');
    assert.ok(Date.now() - start < 5000, `${ex.title}: ${Date.now() - start} ms`);
    const once = JSON.stringify(doc.layouts.schematic);
    assert.equal(layout.tidy(doc, 'schematic'), false, ex.title);
    assert.equal(JSON.stringify(doc.layouts.schematic), once, ex.title);
  }
});

test('Tidy draws a potential divider with its load hanging from the wiper', () => {
  for (const view of layout.VIEWS) {
    const { doc, T } = sketch({ B: 'battery', P: 'potentiometer', A: 'ammeter', L: 'lamp', V: 'voltmeter' },
      ['B.p P.a', 'B.n P.b', 'P.w A.p', 'A.n L.a', 'L.b P.b', 'V.p L.a', 'V.n L.b']);
    tidiesCleanly(doc, view, `divider, ${view}`);
    const t = (end) => T(view, end);
    assert.equal(t('P.a').y, t('P.b').y, `${view}: track along the row`);
    assert.ok(t('P.a').x < t('P.w').x && t('P.w').x < t('P.b').x && t('P.w').dy > 0.5, `${view}: wiper between the ends, pointing down`);
    assert.ok(t('B.p').y < t('P.a').y && t('A.p').y > t('P.w').y && t('V.p').y > t('L.a').y, `${view}: battery, track, load, voltmeter from the top down`);
    assert.ok(t('A.p').x >= t('P.w').x && t('L.b').x > t('A.n').x, `${view}: the load runs on from under the wiper`);
  }
});

test('Tidy stands a transistor upright, its base toward the supply and what feeds the base in between', () => {
  // A light-dependent divider switching a lamp: the classic two-column drawing.
  const { doc, T } = sketch({ B: 'battery', R1: 'ldr', R2: 'resistor', L: 'lamp', Q: 'npn' },
    ['B.p R1.a', 'R1.b R2.a', 'R2.b B.n', 'R1.b Q.b', 'B.p L.a', 'L.b Q.c', 'Q.e B.n']);
  tidiesCleanly(doc, 'schematic', 'transistor switch');
  const t = (end) => T('schematic', end);
  assert.ok(t('Q.c').x === t('Q.e').x && t('Q.c').y < t('Q.e').y && t('Q.b').x < t('Q.c').x, 'collector above emitter, base on the left');
  assert.ok(t('B.p').x === t('B.n').x && t('B.p').y < t('B.n').y && t('B.p').x < t('R1.a').x, 'battery on the left, positive end up');
  assert.ok(t('R1.a').x === t('R1.b').x && t('R1.a').x === t('R2.b').x && t('R1.a').x < t('Q.b').x, 'the divider is one column between battery and transistor');
  assert.ok(t('L.a').x === t('Q.c').x && t('L.b').y <= t('Q.c').y, 'lamp above the collector');
  assert.ok(t('R1.b').y < t('Q.b').y && t('Q.b').y < t('R2.a').y, 'base level with the join of the divider');
  // On the bench nothing is turned on its side for it; the drawing stays in rows.
  const bench = sketch({ B: 'battery', R: 'resistor', K: 'pushswitch', L: 'lamp', Q: 'pnp' }, ['B.p Q.e', 'Q.c L.a', 'L.b B.n', 'Q.b R.a', 'R.b K.a', 'K.b B.n']);
  tidiesCleanly(bench.doc, 'realistic', 'transistor switch on the bench');
  tidiesCleanly(bench.doc, 'schematic', 'PNP switch');
  assert.ok(bench.T('schematic', 'Q.e').y < bench.T('schematic', 'Q.c').y, 'PNP emitter up, toward the positive rail');
});

test('Tidy draws a two-way switch as a bypass, and a pair of them facing each other', () => {
  for (const view of layout.VIEWS) {
    // Charge and discharge: contact B is wired back to the battery, so it
    // bypasses the whole loop. The switch stands beside the battery and the
    // spare contact's wire runs round the outside of the battery (on the
    // bench too, which follows the diagram).
    const cap = sketch({ B: 'battery', S: 'switch2', R: 'resistor', C: 'capacitor', V: 'voltmeter' },
      ['B.p S.a', 'S.c R.a', 'R.b C.p', 'C.n B.n', 'S.b B.n', 'V.p C.p', 'V.n C.n']);
    tidiesCleanly(cap.doc, view, `charge and discharge, ${view}`);
    const c = (end) => cap.T(view, end);
    {
      const ends = ['B.p', 'B.n', 'S.c', 'R.a', 'R.b', 'C.p', 'C.n'].map(c);
      const box = { x: Math.min(...ends.map((p) => p.x)), x2: Math.max(...ends.map((p) => p.x)), y: Math.min(...ends.map((p) => p.y)), y2: Math.max(...ends.map((p) => p.y)) };
      const spare = cap.doc.wires.find((w) => [w.a, w.b].some((e) => e.c === cap.ids.S && e.t === 'b'));
      const inside = (p) => p.x > box.x + 0.5 && p.x < box.x2 - 0.5 && p.y > box.y + 0.5 && p.y < box.y2 - 0.5;
      const poly = layout.routeAll(cap.doc, view).get(spare.id).poly;
      // Bench wires are curves that round the corners, so there it is enough that the wire goes out past the battery.
      if (view === 'schematic') assert.ok(!poly.some(inside), `${view}: the spare contact's wire runs round the outside`);
      else assert.ok(poly.some((p) => p.x < box.x - 10 || p.x > box.x2 + 10 || p.y < box.y - 10 || p.y > box.y2 + 10), `${view}: the spare contact's wire runs round the outside`);
      assert.ok(Math.abs(c('S.a').x - c('S.b').x) < 0.5 || Math.abs(c('S.a').y - c('S.b').y) < 0.5, `${view}: the switch stands along a side`);
    }
    // The same with the switch on the battery's other terminal, with and without a voltmeter.
    for (const meter of [false, true]) {
      const flip = sketch(Object.assign({ B: 'battery', S: 'switch2', R: 'resistor', C: 'capacitor' }, meter ? { V: 'voltmeter' } : {}),
        ['B.n S.a', 'S.c R.a', 'R.b C.p', 'C.n B.p', 'S.b B.p'].concat(meter ? ['V.p C.p', 'V.n C.n'] : []));
      tidiesCleanly(flip.doc, view, `charge and discharge from the negative terminal${meter ? ', with a voltmeter' : ''}, ${view}`);
      if (view !== 'schematic') continue;
      const f = (end) => flip.T(view, end);
      const ends = ['B.p', 'B.n', 'S.c', 'R.a', 'R.b', 'C.p', 'C.n'].map(f);
      const box = { x: Math.min(...ends.map((p) => p.x)), x2: Math.max(...ends.map((p) => p.x)), y: Math.min(...ends.map((p) => p.y)), y2: Math.max(...ends.map((p) => p.y)) };
      const spare = flip.doc.wires.find((w) => [w.a, w.b].some((e) => e.c === flip.ids.S && e.t === 'b'));
      const inside = (p) => p.x > box.x + 0.5 && p.x < box.x2 - 0.5 && p.y > box.y + 0.5 && p.y < box.y2 - 0.5;
      assert.ok(!layout.routeAll(flip.doc, view).get(spare.id).poly.some(inside), `${view}: the spare contact's wire runs round the outside (other terminal)`);
    }
    // Two-way lighting: the switches face each other, joined contact to contact.
    for (const cross of [false, true]) {
      const pair = sketch({ B: 'battery', S1: 'switch2', S2: 'switch2', L: 'lamp' },
        ['B.p S1.c', cross ? 'S1.a S2.b' : 'S1.a S2.a', cross ? 'S1.b S2.a' : 'S1.b S2.b', 'S2.c L.a', 'L.b B.n']);
      tidiesCleanly(pair.doc, view, `two-way pair, ${view}`);
      const p = (end) => pair.T(view, end);
      assert.equal(p('S1.c').y, p('S2.c').y, `${view}: both switches on the row`);
      assert.ok(p('S1.c').x < p('S1.a').x && p('S2.a').x < p('S2.c').x, `${view}: contacts face each other`);
      assert.equal(p('S1.a').y, p(cross ? 'S2.b' : 'S2.a').y, `${view}: one strap straight across`);
      assert.equal(p('S1.b').y, p(cross ? 'S2.a' : 'S2.b').y, `${view}: and the other`);
    }
    // One switch choosing between two branches, each needing room for a meter.
    const choose = sketch({ B: 'battery', S: 'switch2', A1: 'ammeter', A2: 'ammeter', R: 'resistor', L: 'lamp' },
      ['B.p S.c', 'S.a A1.p', 'S.b A2.p', 'A1.n R.a', 'A2.n L.a', 'R.b B.n', 'L.b B.n']);
    tidiesCleanly(choose.doc, view, `selector, ${view}`);
    const level = choose.T(view, 'S.c').y;
    assert.ok((choose.T(view, 'A1.p').y - level) * (choose.T(view, 'A2.p').y - level) < 0, `${view}: a branch each side of the switch`);
  }
});

test('Tidy draws a bridge as two rows of two arms with the link between them', () => {
  const { doc, T } = sketch(...WHEATSTONE);
  tidiesCleanly(doc, 'schematic', 'Wheatstone bridge');
  const t = (end) => T('schematic', end);
  for (const [left, right] of [['R1', 'R3'], ['R2', 'R4']]) {
    assert.ok(new Set([`${left}.a`, `${left}.b`, `${right}.a`, `${right}.b`].map((end) => t(end).y)).size === 1, `${left} and ${right} in one row`);
  }
  assert.equal(t('G.p').x, t('G.n').x, 'meter upright');
  const rows = [t('R1.b').y, t('R2.b').y].sort((a, b) => a - b);
  assert.ok(Math.min(t('G.p').y, t('G.n').y) > rows[0] && Math.max(t('G.p').y, t('G.n').y) < rows[1], 'between the rows');
  assert.equal(t('G.p').x, (t('R1.b').x + t('R3.a').x) / 2, 'on the middle of the rows');
  // A bench meter is not stood on end: it lies between the rows instead.
  const bench = sketch(...WHEATSTONE);
  tidiesCleanly(bench.doc, 'realistic', 'Wheatstone bridge on the bench');
  assert.equal(bench.doc.layouts.realistic.comps[bench.ids.G].r, 0);
  // So does a link that is more than one part: the load and scope of the rectifier.
  const rectifier = examples.build(examples.list.find((e) => /bridge rectifier/.test(e.title)), 'schematic');
  let seed = 9;
  for (const pl of Object.values(rectifier.layouts.schematic.comps)) { seed = (seed * 16807) % 2147483647; pl.x = seed % 600; pl.y = (seed >> 8) % 400; }
  for (const w of rectifier.wires) rectifier.layouts.schematic.wires[w.id] = { pts: [] };
  tidiesCleanly(rectifier, 'schematic', 'bridge rectifier');
});

test('Tidy keeps a hand-drawn bridge when turning a part is all it needs', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { doc } = circuit.importDoc(fs.readFileSync(path.join(__dirname, 'fixtures/wheatstone-bridge.ppcir'), 'utf8'));
  doc.view = 'schematic';
  const places = JSON.stringify(Object.values(doc.layouts.schematic.comps).map((pl) => [pl.x, pl.y]));
  assert.ok(layout.seriesParallel(doc, 'schematic'), 'a bridge the textbook layout could redraw');
  assert.equal(layout.tidy(doc, 'schematic'), true);
  assert.equal(JSON.stringify(Object.values(doc.layouts.schematic.comps).map((pl) => [pl.x, pl.y])), places, 'no part moved');
});

test('Tidy draws a logic circuit with its signals running left to right', () => {
  for (const view of layout.VIEWS) {
    const { doc, ids } = sketch({ A: 'logic_in', B: 'logic_in', C: 'logic_in', D: 'logic_in', G1: 'gate_and', G2: 'gate_and', G3: 'gate_or', N: 'gate_not', G5: 'gate_nand', Q1: 'logic_out', Q2: 'logic_out' },
      ['A.q G1.a', 'B.q G1.b', 'C.q G2.a', 'D.q G2.b', 'G1.q G3.a', 'G2.q G3.b', 'G3.q N.a', 'N.q Q1.a', 'G3.q G5.a', 'D.q G5.b', 'G5.q Q2.a']);
    tidiesCleanly(doc, view, `logic, ${view}`);
    const at = (name) => doc.layouts[view].comps[ids[name]];
    const col = (...names) => { const xs = new Set(names.map((n) => at(n).x)); assert.equal(xs.size, 1, `${view}: ${names} in one column`); return [...xs][0]; };
    const xs = [col('A', 'B', 'C', 'D'), col('G1', 'G2'), col('G3'), col('N', 'G5'), col('Q1', 'Q2')];
    assert.deepEqual(xs, xs.slice().sort((a, b) => a - b), `${view}: columns in signal order`);
    assert.ok(at('A').y < at('B').y && at('B').y < at('C').y && at('C').y < at('D').y, `${view}: inputs in the order of the gates they feed`);
    assert.ok(doc.components.every((c) => doc.layouts[view].comps[c.id].r === 0), `${view}: every symbol upright`);
  }
  // A latch has to cross its wires once; its gates share a column, each
  // input on the outer side of its gate, and it is still drawn left to right.
  const latch = sketch({ S: 'logic_in', R: 'logic_in', G1: 'gate_nor', G2: 'gate_nor', Q: 'logic_out', Qn: 'logic_out', J1: 'junction', J2: 'junction' },
    ['R.q G1.a', 'S.q G2.b', 'G1.q J1.j', 'J1.j Q.a', 'J1.j G2.a', 'G2.q J2.j', 'J2.j Qn.a', 'J2.j G1.b']);
  tidiesCleanly(latch.doc, 'schematic', 'latch', 1);
  const at = (name) => latch.doc.layouts.schematic.comps[latch.ids[name]];
  assert.ok(at('R').x < at('G1').x && at('G1').x === at('G2').x && at('G1').x < at('Q').x && at('Q').x === at('Qn').x);
  assert.ok(at('G1').y < at('G2').y && at('R').y < at('S').y && at('Q').y < at('Qn').y);
  // An indicator on a gate's output follows on from it, part by part, to its rail.
  for (const view of layout.VIEWS) {
    const lit = sketch({ A: 'logic_in', B: 'logic_in', G: 'gate_and', Q: 'logic_out', R: 'resistor', D: 'led', Z: 'rail_0v' },
      ['A.q G.a', 'B.q G.b', 'G.q Q.a', 'G.q R.a', 'R.b D.k', 'D.a Z.t']);
    tidiesCleanly(lit.doc, view, `gate with an indicator, ${view}`);
    const x = (name) => lit.doc.layouts[view].comps[lit.ids[name]].x;
    assert.ok(x('A') < x('G') && x('G') < x('R') && x('R') < x('D') && x('D') < x('Z') && x('Q') === x('R'), `${view}: left to right`);
    assert.ok(lit.T(view, 'D.k').x < lit.T(view, 'D.a').x, `${view}: the LED is turned to face the way it is wired`);
  }
  // A part with three terminals among the gates: not a logic diagram.
  assert.equal(layout.layoutLogic(sketch({ A: 'logic_in', G: 'gate_not', R: 'resistor', Q: 'npn' }, ['A.q G.a', 'G.q R.a', 'R.b Q.b']).doc, 'schematic'), false);
});

test('Tidy puts a transformer between the loops of its two coils', () => {
  const parts = { S: 'acsupply', K: 'switch', T: 'transformer', V1: 'voltmeter', L: 'lamp', R: 'resistor', V2: 'voltmeter' };
  const wires = ['S.p K.a', 'K.b T.p1', 'S.n T.p2', 'V1.p T.p1', 'V1.n T.p2', 'T.s1 L.a', 'L.b R.a', 'R.b T.s2', 'V2.p T.s1', 'V2.n T.s2'];
  const { doc, ids, T } = sketch(parts, wires);
  tidiesCleanly(doc, 'schematic', 'transformer');
  const t = (end) => T('schematic', end);
  assert.equal(doc.layouts.schematic.comps[ids.T].r % 2, 0, 'transformer upright');
  assert.ok(t('T.p1').x < t('T.s1').x && t('T.p1').dx < -0.5 && t('T.s1').dx > 0.5, 'primary on the left');
  for (const end of ['S.p', 'S.n', 'K.a', 'K.b', 'V1.p', 'V1.n']) assert.ok(t(end).x < t('T.p1').x, `${end} left of the transformer`);
  for (const end of ['L.a', 'L.b', 'R.a', 'R.b', 'V2.p', 'V2.n']) assert.ok(t(end).x > t('T.s1').x, `${end} right of the transformer`);
  // Bench supplies stay upright, so there the loops are stacked instead.
  const bench = sketch(parts, wires);
  tidiesCleanly(bench.doc, 'realistic', 'transformer on the bench');
  assert.equal(bench.doc.layouts.realistic.comps[bench.ids.S].r, 0);
});

test('Tidy hangs a loudspeaker from the loop and steps the wire to a part whose ends are not in line', () => {
  const speaker = sketch({ S: 'acsupply', P: 'speaker', R: 'resistor' }, ['S.p P.a', 'P.b R.a', 'R.b S.n']);
  tidiesCleanly(speaker.doc, 'schematic', 'loudspeaker');
  const routes = layout.routeAll(speaker.doc, 'schematic');
  for (const w of speaker.doc.wires) assert.deepEqual(routes.get(w.id).pts, speaker.doc.layouts.schematic.wires[w.id].pts, 'wires drawn as planned');
  // Both leads face the loop from the same side, whichever side of the loop it hangs from.
  const [pa, pb] = [speaker.T('schematic', 'P.a'), speaker.T('schematic', 'P.b')];
  assert.ok(pa.dx === pb.dx && pa.dy === pb.dy && (Math.abs(pa.dy) > 0.5 ? pa.y === pb.y : pa.x === pb.x), 'both leads up to the loop');
  const rheostat = sketch({ B: 'battery', R: 'rheostat', L: 'lamp', A: 'ammeter' }, ['B.p R.a', 'R.b L.a', 'L.b A.p', 'A.n B.n']);
  assert.ok(layout.layoutSeriesParallel(rheostat.doc, 'realistic', layout.seriesParallel(rheostat.doc, 'realistic')), 'the bench rheostat, whose ends are at different heights');
  tidiesCleanly(rheostat.doc, 'realistic', 'bench rheostat');
});

test('Tidy stands a loudspeaker beside a ladder on two short wires, drawn as planned', () => {
  // Both ends of a loudspeaker face one way, so it cannot sit on the side of the loop itself.
  const side = sketch({ B: 'battery', P: 'speaker', R: 'resistor', L: 'lamp', C: 'capacitor' },
    ['B.p P.a', 'P.b R.a', 'R.a L.a', 'R.a C.p', 'R.b L.b', 'R.b C.n', 'R.b B.n']);
  tidiesCleanly(side.doc, 'schematic', 'loudspeaker beside a ladder');
  assert.equal(side.T('schematic', 'P.a').x, side.T('schematic', 'P.b').x, 'standing upright');
});

test('Tidy joins a loudspeaker across a bridge by two short wires', () => {
  const link = sketch({ B: 'battery', R1: 'resistor', R2: 'resistor', R3: 'resistor', R4: 'resistor', G: 'speaker' },
    ['B.p R1.a', 'B.p R2.a', 'R1.b R3.a', 'R2.b R4.a', 'R3.b B.n', 'R4.b B.n', 'G.a R1.b', 'G.b R2.b']);
  tidiesCleanly(link.doc, 'schematic', 'loudspeaker across a bridge');
  const box = (name) => layout.compBounds(link.doc, 'schematic', link.ids[name]);
  for (const arm of ['R1', 'R2', 'R3', 'R4']) assert.ok(!layout.overlaps(box('G'), box(arm), 15), `room for the label of ${arm}`);
});

test('Tidy keeps wires where it planned them: past a longer wire on the same line, and at gaps that are thirds', () => {
  // Two wires from one end share a line for a while; the straight one must stay straight.
  const past = sketch({ P0: 'battery', P1: 'switch', P2: 'switch', P3: 'resistor', P4: 'switch', P5: 'rheostat', P6: 'ldr', P7: 'fuse', P8: 'ammeter', P9: 'rheostat', P10: 'motor', P11: 'ammeter', P12: 'fuse' },
    ['P2.a P0.p', 'P2.a P1.a', 'P12.b P0.n', 'P2.b P1.b', 'P2.b P3.a', 'P2.b P4.a', 'P3.b P5.b', 'P3.b P6.a', 'P4.b P5.a', 'P8.n P10.a', 'P10.a P9.a', 'P7.a P6.b', 'P8.p P7.b', 'P11.p P10.b', 'P10.b P9.b', 'P12.a P11.n']);
  tidiesCleanly(past.doc, 'schematic', 'wires on one line');
  const thirds = sketch({ S: 'acsupply', P: 'speaker', M: 'motor', L: 'inductor', F: 'fuse', A: 'ammeter', N: 'motor' },
    ['L.a A.p', 'A.p P.a', 'P.a N.b', 'N.b S.p', 'S.n A.n', 'S.n N.a', 'P.b M.a', 'M.b S.n', 'L.b F.a', 'F.b S.n']);
  tidiesCleanly(thirds.doc, 'schematic', 'gaps in thirds');
});

// Three lamps in parallel, an ammeter in each branch and one each side of the
// battery. The left rail always has its two junctions in a chain; `right` is
// how the ammeters' far ends are joined.
const LADDER_PARTS = { B: 'battery', Am: 'ammeter', L1: 'lamp', L2: 'lamp', L3: 'lamp', A1: 'ammeter', A2: 'ammeter', A3: 'ammeter', At: 'ammeter', J1: 'junction', J2: 'junction' };
const LADDER_LEFT = ['B.p Am.p', 'Am.n J1.j', 'J1.j L1.a', 'J1.j J2.j', 'J2.j L2.a', 'J2.j L3.a', 'L1.b A1.p', 'L2.b A2.p', 'L3.b A3.p'];
const LADDER_RIGHT = {
  'wires stacked on the first ammeter': ['At.p A1.n', 'A1.n A2.n', 'A1.n A3.n'],
  'wires stacked on the middle ammeter': ['At.p A2.n', 'A2.n A1.n', 'A2.n A3.n'],
  'a chain from the first ammeter': ['At.p A1.n', 'A1.n A2.n', 'A2.n A3.n'],
  'a chain from the last ammeter': ['At.p A3.n', 'A3.n A2.n', 'A2.n A1.n'],
  'every ammeter wired to the return': ['At.p A1.n', 'At.p A2.n', 'At.p A3.n']
};
const ladder = (right, seed) => sketch(LADDER_PARTS, LADDER_LEFT.concat(LADDER_RIGHT[right], ['At.n B.n']), seed);

test('Tidy draws parallel branches as a ladder across the loop, the same however they are wired', () => {
  let shape = null;
  for (const right of Object.keys(LADDER_RIGHT)) {
    const { doc, ids, T } = ladder(right);
    tidiesCleanly(doc, 'schematic', right);
    const at = (name) => doc.layouts.schematic.comps[ids[name]];
    const xl = at('Am').x, xr = at('At').x;
    // Symmetry: source over the middle, a meter standing on each side, rails under the sides.
    assert.ok(Math.abs(at('B').x - (xl + xr) / 2) < 0.01 && at('Am').y === at('At').y, `${right}: battery centered, side meters level`);
    for (const n of ['L1', 'L2', 'L3']) assert.ok(Math.abs((T('schematic', n + '.a').x - xl) - (xr - T('schematic', 'A' + n[1] + '.n').x)) < 0.02, `${right}: ${n} is as far from one rail as its ammeter from the other`);
    assert.ok(at('L1').x === at('L2').x && at('L2').x === at('L3').x && at('A1').x === at('A2').x && at('A2').x === at('A3').x, `${right}: lamps in a column, ammeters in a column`);
    const rows = ['L1', 'L2', 'L3'].map((n) => at(n).y).sort((a, b) => a - b);
    assert.ok(rows[1] - rows[0] === rows[2] - rows[1] && rows[0] > at('Am').y, `${right}: equally spaced lines below the side meters`);
    for (const n of ['1', '2', '3']) assert.equal(at('L' + n).y, at('A' + n).y, `${right}: each ammeter on its lamp's line`);
    // One dot where each of the upper two lines leaves each rail, and nowhere else.
    const dots = layout.branchPoints(doc, layout.routeAll(doc, 'schematic')).map((d) => `${d.x},${d.y}`).sort();
    assert.deepEqual(dots, [xl, xr].flatMap((x) => rows.slice(0, 2).map((y) => `${x},${y}`)).sort(), `${right}: dots`);
    // The left rail's junctions sit at its branches, in the order the wires join them.
    assert.deepEqual([at('J1').x, at('J1').y, at('J2').x, at('J2').y], [xl, at('L1').y, xl, [at('L2').y, at('L3').y].sort((a, b) => a - b)[0]], `${right}: junctions`);
    const drawn = JSON.stringify({ w: xr - xl, rows: rows.map((y) => y - at('B').y), lamp: at('L1').x - xl, meter: at('A1').x - xl });
    if (shape) assert.equal(drawn, shape, `${right}: the same drawing`);
    shape = drawn;
  }
});

test('where wires share a line of the ladder, the current animation shows what the line carries', () => {
  require('../js/render.js');
  const { wireCurrents } = globalThis.PPC.render;
  for (const right of ['wires stacked on the middle ammeter', 'a chain from the last ammeter']) {
    const { doc, ids, T } = ladder(right);
    layout.tidy(doc, 'schematic');
    const sim = solver.createSim();
    sim.setDoc(doc); sim.setRunning(true);
    sim.advance(1, Infinity, () => 0, () => {});
    const currents = wireCurrents({ doc, sim });
    const xr = doc.layouts.schematic.comps[ids.At].x;
    const rows = ['L1', 'L2', 'L3'].map((n) => doc.layouts.schematic.comps[ids[n]].y).sort((a, b) => a - b);
    const one = Math.abs(currents.get(doc.wires.find((w) => w.a.c === ids.L1 && w.b.c === ids.A1).id));
    assert.ok(one > 0.01, 'the lamps are lit');
    const pieces = layout.flowPieces(doc, layout.routeAll(doc, 'schematic'));
    const carried = (piece) => Math.abs(piece.terms.reduce((sum, t) => sum + t.sign * currents.get(t.id), 0));
    const starts = (piece, x, y) => piece.d.startsWith(`M ${x} ${y} `) || piece.d.endsWith(` L ${x} ${y}`);
    // The right rail: one lamp's current below the middle line, two between the upper lines, three above.
    const between = (y0, y1) => pieces.filter((p) => starts(p, xr, y0) && starts(p, xr, y1));
    assert.deepEqual(between(rows[0], rows[1]).map((p) => Math.round(carried(p) / one)), [2], `${right}: two lamps' current between the upper lines`);
    const top = T('schematic', 'At.p');
    assert.deepEqual(pieces.filter((p) => starts(p, top.x, top.y)).map((p) => Math.round(carried(p) / one)), [3], `${right}: all three into the return ammeter`);
    for (const p of pieces) assert.ok(Math.round(carried(p) / one) >= 1 && Math.abs(carried(p) / one - Math.round(carried(p) / one)) < 0.01, `${right}: every line carries a whole number of lamp currents`);
  }
});

test('on the bench the ladder also spans the loop, with series meters either side of the supply', () => {
  for (const right of ['wires stacked on the first ammeter', 'a chain from the last ammeter']) {
    const { doc, ids, T } = ladder(right);
    tidiesCleanly(doc, 'realistic', right);
    const at = (name) => doc.layouts.realistic.comps[ids[name]];
    assert.ok(at('Am').x < at('B').x && at('B').x < at('At').x && Math.abs((at('B').x - at('Am').x) - (at('At').x - at('B').x)) < 0.01, `${right}: a meter each side of the battery`);
    assert.ok([at('Am'), at('At'), at('A1'), at('A2'), at('A3')].every((pl) => pl.r === 0), `${right}: meters upright`);
    assert.ok(at('L1').x === at('L2').x && at('L2').x === at('L3').x && at('A1').x === at('A2').x && at('A2').x === at('A3').x, `${right}: lamps in a column, ammeters in a column`);
    const rows = ['L1', 'L2', 'L3'].map((n) => at(n).y).sort((a, b) => a - b);
    assert.ok(rows[1] - rows[0] === rows[2] - rows[1] && rows[0] > at('B').y, `${right}: equally spaced lines below the supply`);
    assert.ok(T('realistic', 'L1.a').x - at('J1').x > 40 && at('J1').x === at('J2').x, `${right}: the junctions on the left rail`);
  }
});

test('one part in series with a ladder stands on the side next to it; a voltmeter across one part stays tucked under it', () => {
  const one = sketch({ B: 'cell', A: 'ammeter', L1: 'lamp', L2: 'lamp', J1: 'junction', J2: 'junction' }, ['B.p A.p', 'A.n J1.j', 'J1.j L1.a', 'J1.j L2.a', 'L1.b J2.j', 'L2.b J2.j', 'J2.j B.n']);
  tidiesCleanly(one.doc, 'schematic', 'ammeter and two lamps');
  const at = (name) => one.doc.layouts.schematic.comps[one.ids[name]];
  assert.ok(at('A').r % 2 === 1 && at('A').y > at('B').y && at('A').y < at('L1').y, 'the ammeter stands on a side');
  assert.equal(at('J1').x, at('A').x, 'the rail is that side');
  assert.ok(Math.abs((at('L1').x - at('A').x) - (at('J2').x - at('L1').x)) < 0.01 && at('L1').x === at('L2').x, 'lamps midway between the rails');
  assert.ok(Math.abs(at('B').x - at('L1').x) < 0.01, 'the cell over the middle');
  const meter = sketch({ B: 'battery', L: 'lamp', V: 'voltmeter' }, ['B.p L.a', 'L.a V.p', 'B.n L.b', 'L.b V.n']);
  tidiesCleanly(meter.doc, 'schematic', 'lamp and voltmeter');
  const lamp = meter.doc.layouts.schematic.comps[meter.ids.L], volt = meter.doc.layouts.schematic.comps[meter.ids.V];
  // Below the lamp, or beside it once the drawing is turned (source on the left).
  const turned = volt.y === lamp.y;
  const [u, v] = turned ? ['y', 'x'] : ['x', 'y'];
  assert.ok(volt[v] > lamp[v] && volt[u] === lamp[u], 'the voltmeter below the lamp');
  const routes = layout.routeAll(meter.doc, 'schematic');
  const reach = Math.max(...meter.doc.wires.flatMap((w) => routes.get(w.id).poly.map((p) => p[u]))) - Math.min(...meter.doc.wires.flatMap((w) => routes.get(w.id).poly.map((p) => p[u])));
  const rail = Math.abs(meter.T('schematic', 'V.p')[u] - routes.get(meter.doc.wires[1].id).poly.find((p) => p[v] === volt[v] && p[u] !== meter.T('schematic', 'V.p')[u])[u]);
  assert.ok(rail < reach / 4, 'its rails hug the lamp instead of the sides of the loop');
});

test('saved bends may run along a wire of the same net, with a dot where they part', () => {
  const doc = circuit.createDoc();
  const r = circuit.addComponent(doc, 'resistor'), o = circuit.addComponent(doc, 'resistor');
  const P = circuit.addComponent(doc, 'junction'), Q = circuit.addComponent(doc, 'junction');
  place(doc, r, 'schematic', 0, 0); place(doc, o, 'schematic', 200, -100, 0, true);
  place(doc, P, 'schematic', 100, -100); place(doc, Q, 'schematic', 100, 100);
  const up = circuit.addWire(doc, { c: r.id, t: 'b' }, { c: P.id, t: 'j' }).wire;
  circuit.addWire(doc, { c: P.id, t: 'j' }, { c: o.id, t: 'b' });
  const down = circuit.addWire(doc, { c: o.id, t: 'b' }, { c: Q.id, t: 'j' }).wire;
  doc.layouts.schematic.wires[up.id] = { pts: [[100, 0]] };
  // Back along the wire to P, through P, and down the line the first wire came up.
  doc.layouts.schematic.wires[down.id] = { pts: [[100, -100]] };
  assert.equal(layout.termWorld(doc, 'schematic', { c: o.id, t: 'b' }).x, 160, 'the second resistor faces the junction');
  const routes = layout.routeAll(doc, 'schematic');
  assert.deepEqual(routes.get(down.id).pts, [[100, -100]], 'the bend is kept');
  assert.equal(layout.schematicQuality(doc).wireConflicts, 0);
  assert.deepEqual(layout.branchPoints(doc, routes), [{ x: 100, y: 0 }], 'a dot where the first wire leaves the line');
  const pieces = layout.flowPieces(doc, routes);
  assert.ok(pieces.some((piece) => piece.terms.length === 2 && piece.d === 'M 100 0 L 100 -100'), 'the shared stretch is one piece for both wires');
  // The same bends on a wire of another net are still rejected.
  const other = circuit.addComponent(doc, 'resistor'), far = circuit.addComponent(doc, 'junction');
  place(doc, other, 'schematic', 0, 200); place(doc, far, 'schematic', 100, -200);
  const stray = circuit.addWire(doc, { c: other.id, t: 'b' }, { c: far.id, t: 'j' }).wire;
  doc.layouts.schematic.wires[stray.id] = { pts: [[60, 200], [60, 0], [100, 0]] };
  assert.equal(layout.routeAll(doc, 'schematic').get(stray.id).pts.length, 0, 'an unrelated wire along it is rerouted');
});

test('a circuit outside the textbook layouts is tidied by the search, which settles in one click', () => {
  // A current mirror. A generous budget keeps a slow machine from cutting the search short.
  const mirror = [{ B: 'battery', T1: 'npn', T2: 'npn', R: 'resistor', L: 'lamp' }, ['B.p R.a', 'R.b T1.c', 'T1.c T1.b', 'T1.b T2.b', 'B.p L.a', 'L.b T2.c', 'T1.e B.n', 'T2.e B.n']];
  for (const seed of [5, 7, 11]) {
    const { doc } = sketch(...mirror, seed);
    assert.ok(!layout.seriesParallel(doc, 'schematic') && !layout.layoutPair(sketch(...mirror, seed).doc, 'schematic'), 'not a textbook circuit');
    const wires = JSON.stringify(doc.wires), before = layout.schematicQuality(doc);
    assert.ok(before.defects >= 5, 'starts tangled');
    assert.equal(layout.tidy(doc, 'schematic', { budget: 20000 }), true);
    assert.equal(JSON.stringify(doc.wires), wires, 'connections unchanged');
    // Moving parts and turning them alternate, so one click does all it can.
    assert.equal(layout.schematicQuality(doc).defects, 0, `seed ${seed}: nothing crossing, overlapping or drawn over a part`);
    const once = JSON.stringify(doc.layouts.schematic);
    assert.equal(layout.tidy(doc, 'schematic', { budget: 20000 }), false, `seed ${seed}: a second click changes nothing`);
    assert.equal(JSON.stringify(doc.layouts.schematic), once);
  }
  for (const seed of [7, 11]) {
    const { doc } = sketch(...mirror, seed);
    const wires = JSON.stringify(doc.wires), before = {}, after = {};
    layout.tidyCost(doc, 'realistic', null, null, before);
    layout.tidy(doc, 'realistic', { budget: 20000 });
    layout.tidyCost(doc, 'realistic', null, null, after);
    assert.equal(JSON.stringify(doc.wires), wires, 'connections unchanged');
    assert.deepEqual([after.overlaps, after.overParts], [0, 0], `bench, seed ${seed}`);
    assert.ok(after.crossings <= before.crossings, `bench, seed ${seed}: no more crossings than before`);
    const once = JSON.stringify(doc.layouts.realistic);
    assert.equal(layout.tidy(doc, 'realistic', { budget: 20000 }), false, `bench, seed ${seed}: a second click changes nothing`);
    assert.equal(JSON.stringify(doc.layouts.realistic), once);
  }
});

test('bench leads of one net that cross are counted, and reported apart for the textbook layout', () => {
  const make = (joined) => {
    // Two straight leads that cross away from the points their curves are sampled at.
    const doc = circuit.createDoc(), j = [[0, 0], [200, 200], [200, 0], [0, 130]].map(([x, y]) => {
      const c = circuit.addComponent(doc, 'junction');
      place(doc, c, 'realistic', x, y);
      return c;
    });
    const wire = (a, b) => circuit.addWire(doc, { c: j[a].id, t: 'j' }, { c: j[b].id, t: 'j' });
    wire(0, 1); wire(2, 3);
    if (joined) wire(1, 2);
    doc.layouts.realistic.ready = true;
    const report = {};
    layout.tidyCost(doc, 'realistic', null, null, report);
    return report;
  };
  assert.deepEqual([make(true).crossings, make(true).sameNet], [1, 1], 'two leads of one net');
  assert.deepEqual([make(false).crossings, make(false).sameNet], [1, 0], 'two leads of different nets');
});

test('Tidy places a rail\'s junctions at its branches when there are too many to try every arrangement', () => {
  const parts = { B: 'battery', R1: 'resistor', R2: 'resistor', R3: 'resistor', R4: 'resistor', R5: 'resistor', J1: 'junction', J2: 'junction', J3: 'junction', J4: 'junction', K1: 'junction', K2: 'junction', K3: 'junction', K4: 'junction' };
  const wires = ['B.p J1.j', 'J1.j R1.a', 'J1.j J2.j', 'J2.j R2.a', 'J2.j J3.j', 'J3.j R3.a', 'J3.j J4.j', 'J4.j R4.a', 'J4.j R5.a',
    'B.n K1.j', 'K1.j R1.b', 'K1.j K2.j', 'K2.j R2.b', 'K2.j K3.j', 'K3.j R3.b', 'K3.j K4.j', 'K4.j R4.b', 'K4.j R5.b'];
  for (const view of layout.VIEWS) {
    const { doc, ids } = sketch(parts, wires);
    tidiesCleanly(doc, view, `five branches, ${view}`);
    const at = (name) => doc.layouts[view].comps[ids[name]];
    const rows = ['R1', 'R2', 'R3', 'R4', 'R5'].map((n) => at(n).y);
    assert.ok(rows.every((y, i) => i === 0 || Math.abs(y - rows[i - 1] - (rows[1] - rows[0])) < 0.01) && rows[1] > rows[0], `${view}: equally spaced lines, in order`);
    for (const rail of ['J', 'K']) {
      assert.deepEqual([1, 2, 3, 4].map((i) => at(rail + i).y), rows.slice(0, 4), `${view}: rail ${rail} has a junction at each of its upper branches`);
      assert.ok([2, 3, 4].every((i) => at(rail + i).x === at(rail + 1).x), `${view}: rail ${rail} is straight`);
    }
  }
});

test('Tidy draws a two-way switch before or after the group it bypasses, at an end of the row or inside it, and as a selector', () => {
  const circuits = {
    // Charging and discharging a capacitor: the switch, then R and C with the spare contact wired round them.
    'bypass, switch first': [{ B: 'battery', S: 'switch2', R: 'resistor', C: 'capacitor' }, ['B.p S.a', 'S.c R.a', 'R.b C.p', 'C.n B.n', 'S.b C.n']],
    'bypass, switch first, inside the row': [{ B: 'battery', L1: 'lamp', L2: 'lamp', S: 'switch2', R: 'resistor', C: 'capacitor', L3: 'lamp' }, ['B.p L1.a', 'L1.b L2.a', 'L2.b S.a', 'S.c R.a', 'R.b C.p', 'C.n L3.a', 'S.b C.n', 'L3.b B.n']],
    // The supply the other way round puts the group first and the switch after it.
    'bypass, switch last': [{ B: 'battery', S: 'switch2', R: 'resistor', C: 'capacitor' }, ['B.n S.a', 'S.c R.a', 'R.b C.p', 'C.n B.p', 'S.b C.n']],
    'bypass, switch last, inside the row': [{ B: 'battery', L1: 'lamp', L2: 'lamp', S: 'switch2', R: 'resistor', C: 'capacitor', L3: 'lamp' }, ['B.n L1.a', 'L1.b L2.a', 'L2.b S.a', 'S.c R.a', 'R.b C.p', 'C.n L3.a', 'S.b C.n', 'L3.b B.p']],
    // A switch choosing between a branch and a plain wire, and between two of three branches.
    'selector, a branch or a wire': [{ B: 'battery', R: 'resistor', C: 'capacitor', S: 'switch2' }, ['B.p R.a', 'R.b C.p', 'C.n S.a', 'R.b S.b', 'S.c B.n']],
    'selector with a voltmeter across': [{ B: 'battery', S: 'switch2', L1: 'lamp', L2: 'lamp', V: 'voltmeter' }, ['B.p S.c', 'S.a L1.a', 'S.b L2.a', 'L1.b B.n', 'L2.b B.n', 'V.p B.p', 'V.n B.n']],
    'selector with a lamp across': [{ B: 'battery', S: 'switch2', L1: 'lamp', L2: 'lamp', L3: 'lamp', R: 'resistor' }, ['B.p R.a', 'R.b S.c', 'S.a L1.a', 'S.b L2.a', 'L1.b B.n', 'L2.b B.n', 'L3.a R.b', 'L3.b B.n']]
  };
  for (const [label, [parts, wires]] of Object.entries(circuits)) for (const view of layout.VIEWS) {
    const { doc } = sketch(parts, wires);
    assert.ok(layout.seriesParallel(doc, view), `${label}: a textbook circuit`);
    tidiesCleanly(doc, view, `${label}, ${view}`);
  }
});

test('on the bench a meter beside an AC or DC supply clears the supply\'s box', () => {
  const circuits = {
    'meter, ladder, meter': [{ A1: 'ammeter', L1: 'lamp', L2: 'lamp', A2: 'ammeter' }, ['B.p A1.p', 'A1.n L1.a', 'L1.a L2.a', 'L1.b A2.p', 'L2.b A2.p', 'A2.n B.n']],
    'meter, ladder': [{ A1: 'ammeter', L1: 'lamp', L2: 'lamp' }, ['B.p A1.p', 'A1.n L1.a', 'L1.a L2.a', 'B.n L1.b', 'L1.b L2.b']],
    'ladder, meter': [{ A2: 'ammeter', L1: 'lamp', L2: 'lamp' }, ['B.p L1.a', 'L1.a L2.a', 'L1.b A2.p', 'L2.b A2.p', 'A2.n B.n']]
  };
  for (const source of ['dcsupply', 'acsupply', 'battery', 'cell']) for (const [label, [parts, wires]] of Object.entries(circuits)) {
    const { doc, ids } = sketch(Object.assign({ B: source }, parts), wires);
    tidiesCleanly(doc, 'realistic', `${source}: ${label}`);
    const at = (name) => doc.layouts.realistic.comps[ids[name]], box = (name) => layout.compBounds(doc, 'realistic', ids[name]);
    // The textbook layout was kept: lamps in a column under the supply, each meter level with it.
    assert.ok(at('L1').x === at('L2').x && Math.abs(at('L1').x - at('B').x) < 0.01 && at('L1').y > at('B').y, `${source}: ${label}: ladder under the supply`);
    for (const meter of ['A1', 'A2'].filter((name) => ids[name])) {
      assert.ok(!layout.overlaps(box(meter), box('B'), 20), `${source}: ${label}: ${meter} is clear of the supply`);
      assert.ok(meter === 'A1' ? at(meter).x < at('B').x : at(meter).x > at('B').x, `${source}: ${label}: ${meter} on its side of the supply`);
      assert.ok(box(meter).y2 < box('L1').y, `${source}: ${label}: ${meter} above the ladder`);
    }
  }
});

test('display settings missing from a file match a new circuit; saved ones are kept', () => {
  const def = circuit.createDoc().settings;
  const bare = circuit.exportDoc(circuit.createDoc());
  delete bare.settings;
  const s = circuit.importDoc(bare).doc.settings;
  for (const key of ['showLabels', 'showValues', 'wireColorsInDiagram', 'currentFlow']) assert.equal(s[key], def[key], key);
  const saved = circuit.exportDoc(circuit.createDoc());
  saved.settings = { showLabels: true, showValues: false, currentFlow: false, wireColorsInDiagram: true };
  const t = circuit.importDoc(saved).doc.settings;
  assert.deepEqual([t.showLabels, t.showValues, t.currentFlow, t.wireColorsInDiagram], [true, false, false, true]);
  const old = circuit.exportDoc(circuit.createDoc());
  old.settings = { showLabels: false };
  assert.equal(circuit.importDoc(old).doc.settings.showValues, false, 'older files used one switch for labels and values');
});

test('files with impossible types or ids are read without them', () => {
  const file = (over) => JSON.stringify({ format: 'panphy-circuits', version: 1, components: [{ id: 'c1', type: 'resistor', props: {} }, over], wires: [] });
  for (const over of [{ id: 'c2', type: 'constructor' }, { id: 'c2', type: '__proto__' }, { id: 'constructor', type: 'cell' }, { id: 'c1', type: 'cell' }, null, 5]) {
    const { doc, warnings } = circuit.importDoc(file(over));
    assert.equal(doc.components.length, 1, JSON.stringify(over));
    assert.equal(warnings.length, 1);
  }
  // An id with a number too long to count from.
  const { doc } = circuit.importDoc(file({ id: 'c99999999999999999999', type: 'cell' }));
  assert.equal(circuit.addComponent(doc, 'lamp').id, 'c2');
});

test('typed values are read exactly, and shown to the figures asked for', () => {
  const { parseSI, fmtSI, fmtInput } = globalThis.PPC.units;
  for (const [text, unit, value] of [['100n', 'F', 1e-7], ['4k7', 'Ω', 4700], ['2.2 µF', 'F', 2.2e-6], ['1,000', 'Ω', 1000], ['12,345.6', 'Ω', 12345.6], ['1,5', 'V', 1.5], ['0,500', 'V', 0.5], ['1.5e3k', 'Ω', 1.5e6]]) assert.equal(parseSI(text, unit), value, text);
  for (const text of ['', '1,2,3', '1.5,5', 'x', 'Infinity']) assert.ok(Number.isNaN(parseSI(text, 'V')), text);
  assert.deepEqual([9.996, 99.96, 999.96, 0.09996].map((v) => fmtSI(v, 'V')), ['10.0 V', '100 V', '1.00 kV', '100 mV']);
  assert.equal(fmtInput(12345), '12.345 k');
});

test('part markings follow the value, at the edges of their codes too', () => {
  const { capCode, colorCode } = globalThis.PPC.artRealistic;
  assert.deepEqual([99.7e-9, 995e-12, 100e-9, 4.7e-9, 1e-6].map(capCode), ['104', '102', '104', '472', '105']);
  assert.ok(Math.abs(colorCode(0.155).shown - 0.16) < 1e-9, 'the nearest code below 1 Ω');
});

test('a diagram copy that overlaps its original can be moved clear, but not further onto it', () => {
  for (const type of registry.order.filter((t) => t !== 'junction')) {
    const doc = circuit.createDoc();
    const a = circuit.addComponent(doc, type), b = circuit.addComponent(doc, type);
    place(doc, a, 'schematic', 200, 200);
    place(doc, b, 'schematic', 240, 240);
    const can = (dx, dy) => layout.canMove(doc, 'schematic', [b.id], dx, dy);
    assert.ok(can(20, 0) || can(0, 20), `${type}: a nudge away is allowed`);
    assert.ok(layout.canMove(doc, 'schematic', [a.id, b.id], 20, 0), `${type}: both move together`);
    assert.equal(can(-40, -40), false, `${type}: cannot cover the original`);
  }
});

test('tidy up draws cells in series side by side, and a meter across the source over it', () => {
  const cells = [{ B1: 'cell', B2: 'cell', B3: 'cell', A: 'ammeter', L: 'lamp', V: 'voltmeter' },
    ['B1.p A.p', 'A.n L.a', 'L.b B3.n', 'B3.p B2.n', 'B2.p B1.n', 'V.p L.a', 'V.n L.b']];
  const resistance = [{ B: 'cell', S: 'switch', A: 'ammeter', R: 'rheostat', V: 'voltmeter' },
    ['B.p S.a', 'S.b A.p', 'A.n R.a', 'R.b B.n', 'V.p B.p', 'V.n B.n']];
  for (const seed of [5, 11]) for (const view of layout.VIEWS) {
    const { doc, T } = sketch(...cells, seed);
    tidiesCleanly(doc, view, `cells ${view} ${seed}`);
    const ends = ['B1.p', 'B1.n', 'B2.p', 'B2.n', 'B3.p', 'B3.n'].map((end) => T(view, end));
    const line = ends.every((p) => Math.abs(p.y - ends[0].y) < 1) ? 'x' : 'y';
    assert.ok(ends.every((p) => Math.abs(p[line === 'x' ? 'y' : 'x'] - ends[0][line === 'x' ? 'y' : 'x']) < 1), 'the cells are in one line');
    const along = ends.map((p) => p[line]), sorted = along.slice().sort((a, b) => a - b);
    assert.ok(along.every((v, i) => v === sorted[i]) || along.every((v, i) => v === sorted[5 - i]), 'in the order they are connected');
    const other = sketch(...resistance, seed);
    tidiesCleanly(other.doc, view, `internal resistance ${view} ${seed}`);
    assert.ok(Math.max(other.T(view, 'V.p').y, other.T(view, 'V.n').y) < other.T(view, 'B.p').y, 'the voltmeter is above the cell');
  }
});

test('tidy up draws scopes with two channels, base resistors, meter bridges and reversing switches', () => {
  for (const [name, [parts, wires]] of Object.entries({
    'two-channel scope': [{ E: 'acsupply', R: 'resistor', C: 'capacitor', O: 'scope' }, ['E.p R.a', 'R.b C.p', 'C.n E.n', 'O.ch1 E.p', 'O.ch2 C.p', 'O.com E.n']],
    'sensor and transistor': [{ B: 'battery', L: 'ldr', R: 'resistor', Rb: 'resistor', Q: 'npn', Lp: 'lamp' }, ['B.p L.a', 'L.b R.a', 'R.b B.n', 'L.b Rb.a', 'Rb.b Q.b', 'B.p Lp.a', 'Lp.b Q.c', 'Q.e B.n']],
    'meter bridge': [{ B: 'battery', R1: 'resistor', R2: 'resistor', P: 'potentiometer', G: 'ammeter', S: 'switch' }, ['B.p S.a', 'S.b R1.a', 'R1.b R2.a', 'R2.b B.n', 'S.b P.a', 'P.b B.n', 'G.p R1.b', 'G.n P.w']],
    'motor reversing': [{ B: 'battery', S1: 'switch2', S2: 'switch2', M: 'motor' }, ['S1.c M.a', 'S2.c M.b', 'B.p S1.a', 'B.p S2.a', 'B.n S1.b', 'B.n S2.b']]
  })) for (const view of layout.VIEWS) {
    const shapes = new Set();
    for (const seed of [5, 7, 11]) {
      const { doc, ids } = sketch(parts, wires, seed);
      assert.ok(layout.seriesParallel(doc, view), `${name}: recognized`);
      tidiesCleanly(doc, view, `${name}, ${view}, seed ${seed}`);
      const at = Object.values(ids).map((id) => doc.layouts[view].comps[id]);
      shapes.add(at.map((p) => [p.x - at[0].x, p.y - at[0].y, p.r].map(Math.round).join()).join(' '));
    }
    assert.equal(shapes.size, 1, `${name}, ${view}: one drawing, however the parts were scattered`);
  }
});

test('tidy up lays out unfinished circuits, and puts unwired parts underneath', () => {
  for (const [name, [parts, wires]] of Object.entries({
    'open series': [{ B: 'battery', S: 'switch', L1: 'lamp', L2: 'lamp', A: 'ammeter' }, ['B.p S.a', 'S.b L1.a', 'L1.b L2.a', 'L2.b A.p']],
    'voltmeter with one lead': [{ B: 'battery', S: 'switch', L1: 'lamp', L2: 'lamp', V: 'voltmeter' }, ['B.p S.a', 'S.b L1.a', 'L1.b L2.a', 'L2.b B.n', 'V.p L1.a']],
    'variable resistor': [{ B: 'battery', P: 'potentiometer', L: 'lamp', A: 'ammeter' }, ['B.p P.a', 'P.w A.p', 'A.n L.a', 'L.b B.n']],
    'one contact unused': [{ B: 'battery', S: 'switch2', L: 'lamp' }, ['B.p S.c', 'S.a L.a', 'L.b B.n']],
    'shorted lamp': [{ B: 'battery', L1: 'lamp', L2: 'lamp' }, ['B.p L1.a', 'L1.b L2.a', 'L2.b B.n', 'L1.a L1.b']]
  })) for (const view of layout.VIEWS) for (const seed of [5, 7]) {
    const { doc } = sketch(parts, wires, seed), before = JSON.stringify(doc.components);
    tidiesCleanly(doc, view, `${name}, ${view}, seed ${seed}`);
    assert.equal(JSON.stringify(doc.components), before, 'no part is added');
  }
  for (const view of layout.VIEWS) {
    const { doc, ids } = sketch({ B: 'battery', S: 'switch', L: 'lamp', R: 'resistor', V: 'voltmeter' }, ['B.p S.a', 'S.b L.a', 'L.b B.n']);
    tidiesCleanly(doc, view, `spare parts, ${view}`);
    const box = (name) => layout.compBounds(doc, view, ids[name]);
    const floor = Math.max(...['B', 'S', 'L'].map((name) => box(name).y2));
    for (const name of ['R', 'V']) assert.ok(box(name).y > floor, `${view}: ${name} is under the circuit`);
  }
});

test('tidy up keeps a rough drawing the way it was arranged', () => {
  const [parts, wires] = [{ B: 'battery', S: 'switch', R: 'resistor', L: 'lamp' }, ['B.p S.a', 'S.b L.a', 'L.b R.a', 'R.b B.n']];
  for (const turns of [0, 1, 2, 3]) {
    const { doc, ids } = sketch(parts, wires);
    layout.tidy(doc, 'schematic');
    const lay = doc.layouts.schematic;
    for (const w of Object.values(lay.wires)) w.pts = [];
    const nudge = { B: [10, -10], S: [-10, 10], R: [10, 10], L: [0, -10] };
    for (const [name, id] of Object.entries(ids)) {
      const p = lay.comps[id];
      for (let k = 0; k < turns; k++) [p.x, p.y, p.r] = [-p.y, p.x, (p.r + 1) % 4];
      p.x += nudge[name][0]; p.y += nudge[name][1];
    }
    // The side of the drawing each part is on.
    const sides = () => {
      const all = Object.values(ids).map((id) => lay.comps[id]), mid = (k) => (Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2;
      return Object.entries(ids).map(([name, id]) => { const p = doc.layouts.schematic.comps[id]; return name + (p.r % 2 ? (p.x < mid('x') ? 'left' : 'right') : (p.y < mid('y') ? 'top' : 'bottom')); }).join(' ');
    };
    const was = sides();
    tidiesCleanly(doc, 'schematic', `turned ${turns}`);
    assert.equal(sides(), was);
  }
});

test('tidy up keeps labels off the wires, the parts and each other', () => {
  const [parts, wires] = [{ B: 'battery', S: 'switch', A: 'ammeter', S1: 'switch', S2: 'switch', L1: 'lamp', L2: 'lamp' },
    ['B.p S.a', 'S.b A.p', 'A.n S1.a', 'A.n S2.a', 'S1.b L1.a', 'S2.b L2.a', 'L1.b B.n', 'L2.b B.n']];
  for (const seed of [5, 7, 11]) {
    const { doc } = sketch(parts, wires, seed), report = {};
    tidiesCleanly(doc, 'schematic', `seed ${seed}`);
    layout.tidyCost(doc, 'schematic', null, null, report);
    assert.equal(report.labels, 0);
  }
});

// Moves every part up to two squares each way, as a hand-drawn version would be.
function roughen(doc, view, seed, bends = true) {
  const next = () => { seed = (seed * 16807) % 2147483647; return Math.round((seed / 2147483647 * 2 - 1) * 2) * 10; };
  for (const c of doc.components) { const p = doc.layouts[view].comps[c.id]; p.x += next(); p.y += next(); }
  if (!bends) for (const w of Object.values(doc.layouts[view].wires)) w.pts = [];
}

test('tidy up lines up a rough drawing it has another layout for, without redrawing it', () => {
  const npn = examples.list.find((e) => /NPN/.test(e.title));
  for (const seed of [3, 9, 15, 27]) for (const bends of [true, false]) {
    const doc = examples.build(npn, 'schematic'), turns = () => doc.components.map((c) => doc.layouts.schematic.comps[c.id].r).join();
    roughen(doc, 'schematic', seed, bends);
    const was = turns();
    tidiesCleanly(doc, 'schematic', `seed ${seed}`);
    assert.equal(turns(), was, 'the switch and the resistor stay lying down');
  }
});

test('tidy up squares up a bridge rectifier drawn as a diamond, in both views', () => {
  const bridge = examples.list.find((e) => /bridge rectifier/i.test(e.title));
  for (const view of ['schematic', 'realistic']) for (const seed of [3, 9, 15, 27]) {
    const doc = examples.build(bridge, view);
    roughen(doc, view, seed);
    layout.tidy(doc, view);
    const at = doc.components.filter((c) => c.type === 'diode').map((c) => doc.layouts[view].comps[c.id]);
    const mid = { x: at.reduce((n, p) => n + p.x, 0) / 4, y: at.reduce((n, p) => n + p.y, 0) / 4 };
    const side = Math.abs(at[0].x - mid.x);
    for (const p of at) assert.deepEqual([p.r % 1, Math.abs(p.x - mid.x), Math.abs(p.y - mid.y)], [0.5, side, side], `${view}, seed ${seed}: a square diamond`);
    // One lead has to cross another to get out of the diamond.
    const report = {};
    layout.tidyCost(doc, view, null, null, report);
    assert.deepEqual([report.overlaps, report.overParts, report.crossings], [0, 0, 1], `${view}, seed ${seed}`);
    assert.equal(layout.tidy(doc, view), false, `${view}, seed ${seed}: a second click changes nothing`);
  }
});

test('tidy up draws circuits of two transistors between two rails, the same however they are scattered', () => {
  const Q = { Q1: 'npn', Q2: 'npn' }, out = ['Q1.e B.n', 'Q2.e B.n'];
  const cross = ['R1.b Q1.c', 'R4.b Q2.c', 'R2.b C1.n', 'R3.b C2.n', 'C1.p Q1.c', 'C1.n Q2.b', 'C2.p Q2.c', 'C2.n Q1.b'];
  const arms = { R1: 'resistor', R2: 'resistor', R3: 'resistor', R4: 'resistor', C1: 'ecap', C2: 'ecap' };
  const circuits = {
    flasher: [{ B: 'battery', ...arms, ...Q }, [...['R1', 'R2', 'R3', 'R4'].map((r) => `B.p ${r}.a`), ...cross, ...out], 1],
    'pnp flasher': [{ B: 'battery', ...arms, Q1: 'pnp', Q2: 'pnp' }, [...['R1', 'R2', 'R3', 'R4'].map((r) => `B.n ${r}.a`), ...cross, 'Q1.e B.p', 'Q2.e B.p'], 1],
    latch: [{ B: 'dcsupply', R1: 'lamp', R4: 'lamp', RA: 'resistor', RB: 'resistor', S1: 'switch', S2: 'switch', ...Q },
      ['B.p R1.a', 'B.p R4.a', 'R1.b Q1.c', 'R4.b Q2.c', 'RA.a Q1.c', 'RA.b Q2.b', 'RB.a Q2.c', 'RB.b Q1.b', 'S1.a Q1.b', 'S1.b B.n', 'S2.a Q2.b', 'S2.b B.n', ...out], 1],
    Darlington: [{ B: 'battery', R: 'resistor', L: 'lamp', ...Q }, ['B.p R.a', 'R.b Q1.b', 'B.p L.a', 'L.b Q2.c', 'L.b Q1.c', 'Q1.e Q2.b', 'Q2.e B.n'], 0],
    'light switch': [{ B: 'battery', D: 'ldr', V: 'resistor', R: 'resistor', L: 'lamp', ...Q },
      ['B.p D.a', 'D.b V.a', 'V.b B.n', 'R.a D.b', 'R.b Q1.b', 'B.p L.a', 'L.b Q2.c', 'Q1.c Q2.c', 'Q1.e Q2.b', 'Q2.e B.n'], 0],
    'two stages': [{ B: 'battery', R: 'resistor', RC: 'resistor', RB: 'resistor', L: 'lamp', O: 'scope', ...Q },
      ['B.p R.a', 'R.b Q1.b', 'B.p RC.a', 'RC.b Q1.c', 'RB.a Q1.c', 'RB.b Q2.b', 'B.p L.a', 'L.b Q2.c', 'O.ch1 Q2.c', 'O.com B.n', ...out], 0],
    'npn driving pnp': [{ B: 'battery', R: 'resistor', RB: 'resistor', L: 'lamp', Q1: 'npn', Q2: 'pnp' },
      ['B.p R.a', 'R.b Q1.b', 'Q1.c RB.a', 'RB.b Q2.b', 'Q2.e B.p', 'Q2.c L.a', 'L.b B.n', 'Q1.e B.n'], 0]
  };
  for (const [name, [parts, wires, crossings]] of Object.entries(circuits)) for (const view of ['schematic', 'realistic']) {
    const lengths = new Set();
    for (const seed of [5, 7, 11]) {
      const { doc, ids } = sketch(parts, wires, seed), label = `${name}, ${view}, seed ${seed}`;
      layout.tidy(doc, view);
      const report = {}, at = (id) => doc.layouts[view].comps[ids[id]];
      layout.tidyCost(doc, view, null, null, report);
      assert.deepEqual([report.overlaps, report.overParts, report.crossings - report.sameNet], [0, 0, crossings], `${label}: ${JSON.stringify(report)}`);
      if (view === 'schematic') assert.deepEqual([layout.schematicQuality(doc).defects, layout.strayWires(doc)], [crossings, 0], label);
      assert.equal(layout.tidy(doc, view), false, `${label}: a second click changes nothing`);
      if (crossings) {
        assert.equal(at('Q1').y, at('Q2').y, `${label}: transistors level`);
        assert.notEqual(at('Q1').f, at('Q2').f, `${label}: facing each other`);
      }
      lengths.add(Math.round(report.wireLength));
    }
    assert.equal(lengths.size, 1, `${name}, ${view}: one drawing`);
  }
});

test('wires of a net that run together cross another line once', () => {
  const { doc, ids } = sketch({ J1: 'junction', J2: 'junction', J3: 'junction', J4: 'junction', J5: 'junction' }, ['J1.j J2.j', 'J2.j J3.j', 'J4.j J5.j']);
  const lay = doc.layouts.schematic, spots = { J1: [0, 0], J2: [200, 0], J3: [60, 60], J4: [100, -100], J5: [100, 100] };
  for (const [name, [x, y]] of Object.entries(spots)) lay.comps[ids[name]] = { x, y, r: 0, f: false };
  lay.wires[doc.wires[1].id] = { pts: [[60, 0]] };
  const report = {};
  layout.tidyCost(doc, 'schematic', null, null, report);
  assert.equal(report.crossings, 1);
});
