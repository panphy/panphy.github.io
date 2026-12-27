// Run with: node --test sandboxes/panphycircuits/tests/*.test.cjs
// Solver checks against independently calculated results.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/units.js');
const registry = require('../js/registry.js');
const circuit = require('../js/circuit.js');
const solver = require('../js/solver.js');

function build(spec) {
  // spec.comps: { label: [type, props] }, spec.wires: [['L.t', 'L.t'], ...]
  const doc = circuit.createDoc();
  const ids = {};
  for (const [label, [type, props]] of Object.entries(spec.comps)) {
    ids[label] = circuit.addComponent(doc, type, { label, props }).id;
  }
  for (const [from, to] of spec.wires) {
    const [la, ta] = from.split('.'), [lb, tb] = to.split('.');
    const r = circuit.addWire(doc, { c: ids[la], t: ta }, { c: ids[lb], t: tb });
    assert.ok(r.wire, r.error);
  }
  const sim = solver.createSim();
  sim.setDoc(doc);
  const read = (label) => solver.reader(sim.result, circuit.getComp(doc, ids[label]));
  return { doc, sim, ids, read, result: () => sim.result };
}

const close = (actual, expected, tol = 1e-6, msg) => {
  assert.ok(Math.abs(actual - expected) <= tol * Math.max(1, Math.abs(expected)), `${msg || ''} expected ${expected}, got ${actual}`);
};

test('single resistor across a DC source obeys V = IR', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 120 }], A1: ['ammeter'] },
    wires: [['B1.p', 'A1.p'], ['A1.n', 'R1.a'], ['R1.b', 'B1.n']]
  });
  assert.ok(c.result().ok);
  close(c.read('A1').i('p'), 0.05);
  close(c.read('R1').v('a', 'b'), 6);
  close(c.read('B1').i('p'), -0.05, 1e-6, 'current enters the + terminal negatively');
});

test('series and parallel networks', () => {
  // 12 V across 100 Ω in series with (200 Ω ∥ 300 Ω = 120 Ω): I = 12/220.
  const c = build({
    comps: { B1: ['battery', { emf: 12 }], R1: ['resistor', { R: 100 }], R2: ['resistor', { R: 200 }], R3: ['resistor', { R: 300 }], V1: ['voltmeter'] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'R2.a'], ['R1.b', 'R3.a'], ['R2.b', 'B1.n'], ['R3.b', 'B1.n'], ['V1.p', 'R2.a'], ['V1.n', 'R2.b']]
  });
  const I = 12 / 220;
  close(c.read('R1').i('a'), I);
  close(c.read('R2').i('a'), I * 300 / 500);
  close(c.read('R3').i('a'), I * 200 / 500);
  close(c.read('V1').v('p', 'n'), I * 120);
});

test('unbalanced Wheatstone bridge (multi-loop) matches hand calculation', () => {
  // 10 V; R1=100 (top-left), R2=200 (top-right), R3=300 (bottom-left), R4=400, galvanometer R5=50.
  const c = build({
    comps: {
      B1: ['dcsupply', { emf: 10 }], R1: ['resistor', { R: 100 }], R2: ['resistor', { R: 200 }],
      R3: ['resistor', { R: 300 }], R4: ['resistor', { R: 400 }], R5: ['resistor', { R: 50 }]
    },
    wires: [['B1.p', 'R1.a'], ['B1.p', 'R2.a'], ['R1.b', 'R3.a'], ['R2.b', 'R4.a'], ['R3.b', 'B1.n'], ['R4.b', 'B1.n'], ['R1.b', 'R5.a'], ['R5.b', 'R2.b']]
  });
  // Nodal: node x (R1/R3), y (R2/R4), top = 10, bottom = 0.
  // (10-x)/100 = x/300 + (x-y)/50 ; (10-y)/200 + (x-y)/50 = y/400
  const A = [[1 / 100 + 1 / 300 + 1 / 50, -1 / 50], [-1 / 50, 1 / 200 + 1 / 50 + 1 / 400]];
  const z = [10 / 100, 10 / 200];
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const x = (z[0] * A[1][1] - A[0][1] * z[1]) / det;
  const y = (A[0][0] * z[1] - z[0] * A[1][0]) / det;
  close(c.read('R5').i('a'), (x - y) / 50);
  close(c.read('R3').v('a', 'b'), x);
  // Kirchhoff's current law at the supply.
  const total = c.read('R1').i('a') + c.read('R2').i('a');
  close(-c.read('B1').i('p'), total);
});

test('open and closed switches', () => {
  const c = build({
    comps: { B1: ['cell'], S1: ['switch', { closed: false }], R1: ['resistor', { R: 10 }], V1: ['voltmeter'] },
    wires: [['B1.p', 'S1.a'], ['S1.b', 'R1.a'], ['R1.b', 'B1.n'], ['V1.p', 'S1.a'], ['V1.n', 'S1.b']]
  });
  close(c.read('R1').i('a'), 0);
  close(c.read('V1').v('p', 'n'), 1.5, 1e-6, 'full EMF across an open switch');
  circuit.getComp(c.doc, c.ids.S1).props.closed = true;
  c.sim.setDoc(c.doc);
  close(c.read('R1').i('a'), 0.15);
  close(c.read('V1').v('p', 'n'), 0);
});

test('reversed source and meter polarity give signed readings', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 60 }], A1: ['ammeter'], V1: ['voltmeter'] },
    // Ammeter's black terminal faces the + of the battery: negative reading.
    wires: [['B1.p', 'A1.n'], ['A1.p', 'R1.a'], ['R1.b', 'B1.n'], ['V1.n', 'R1.a'], ['V1.p', 'R1.b']]
  });
  close(c.read('A1').i('p'), -0.1);
  close(c.read('V1').v('p', 'n'), -6);
});

test('internal resistance: terminal p.d. = EMF − Ir', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 9, r: 1 }], R1: ['resistor', { R: 8 }] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'B1.n']]
  });
  close(c.read('R1').i('a'), 1);
  close(c.read('B1').v('p', 'n'), 8);
});

test('short circuit across an ideal cell is reported, not solved', () => {
  const c = build({
    comps: { B1: ['cell'], A1: ['ammeter'], R1: ['resistor', { R: 10 }] },
    wires: [['B1.p', 'A1.p'], ['A1.n', 'B1.n'], ['B1.p', 'R1.a'], ['R1.b', 'B1.n']]
  });
  const r = c.result();
  assert.equal(r.ok, false);
  assert.match(r.errors[0].msg, /Short circuit/);
  assert.match(r.errors[0].msg, /ammeter/i);
  assert.ok(Number.isNaN(c.read('A1').i('p')), 'no fabricated reading');
  // A wire straight across the cell is also a short.
  const d = build({ comps: { B1: ['cell'] }, wires: [['B1.p', 'B1.n']] });
  assert.equal(d.result().ok, false);
});

test('conflicting ideal sources in parallel are reported; equal ones leave current undefined', () => {
  const c = build({
    comps: { B1: ['cell'], B2: ['battery', { emf: 3 }] },
    wires: [['B1.p', 'B2.p'], ['B1.n', 'B2.n']]
  });
  assert.equal(c.result().ok, false);
  assert.match(c.result().errors[0].msg, /Conflicting ideal sources/);
  const d = build({
    comps: { B1: ['cell'], B2: ['cell'], R1: ['resistor', { R: 3 }] },
    wires: [['B1.p', 'B2.p'], ['B1.n', 'B2.n'], ['B1.p', 'R1.a'], ['R1.b', 'B1.n']]
  });
  assert.ok(d.result().ok);
  close(d.read('R1').i('a'), 0.5);
  assert.ok(Number.isNaN(d.read('B1').i('p')), 'split between ideal cells is undefined');
  assert.match(d.result().warnings[0].msg, /Undefined current/);
});

test('separate networks: voltage between them is undefined; each solves independently', () => {
  const c = build({
    comps: { B1: ['cell'], R1: ['resistor', { R: 1 }], B2: ['battery', { emf: 6 }], R2: ['resistor', { R: 2 }], V1: ['voltmeter'], B3: ['cell'] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'B1.n'], ['B2.p', 'R2.a'], ['R2.b', 'B2.n'], ['V1.p', 'R1.a'], ['V1.n', 'R2.b'], ['B3.p', 'B3.n']]
  });
  // B3 is shorted, but only its own network fails.
  assert.equal(c.result().ok, false);
  close(c.read('R1').i('a'), 1.5);
  close(c.read('R2').i('a'), 3);
  assert.ok(Number.isNaN(c.read('V1').v('p', 'n')));
});

test('diode conducts forward, blocks reverse', () => {
  const fwd = build({
    comps: { B1: ['battery', { emf: 5 }], R1: ['resistor', { R: 1000 }], D1: ['diode'] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'D1.a'], ['D1.k', 'B1.n']]
  });
  const vd = fwd.read('D1').v('a', 'k');
  assert.ok(vd > 0.5 && vd < 0.7, `forward drop ${vd}`);
  close(fwd.read('R1').i('a'), (5 - vd) / 1000, 1e-6);
  const rev = build({
    comps: { B1: ['battery', { emf: 5 }], R1: ['resistor', { R: 1000 }], D1: ['diode'] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'D1.k'], ['D1.a', 'B1.n']]
  });
  assert.ok(Math.abs(rev.read('R1').i('a')) < 1e-8);
  close(rev.read('D1').v('a', 'k'), -5, 1e-4);
});

test('LED with a current-limiting resistor', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 220 }], D1: ['led', { color: 'red' }] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'D1.a'], ['D1.k', 'B1.n']]
  });
  const i = c.read('D1').i('a');
  const v = c.read('D1').v('a', 'k');
  assert.ok(v > 1.75 && v < 2.0, `red LED drop ${v}`);
  close(i, (6 - v) / 220, 1e-6);
  assert.ok(i > 0.015 && i < 0.02);
});

test('filament lamp is non-ohmic: resistance rises with current', () => {
  const at = (emf) => {
    const c = build({ comps: { B1: ['dcsupply', { emf }], L1: ['lamp', { ratedV: 2.5, ratedI: 0.3 }] }, wires: [['B1.p', 'L1.a'], ['L1.b', 'B1.n']] });
    while (c.sim.t < 2) c.sim.step(); // warmed up: 20 warm-up time constants
    return c.read('L1').i('a');
  };
  close(at(2.5), 0.3, 1e-6, 'rated point');
  const r1 = 0.25 / at(0.25), r2 = 2.5 / at(2.5);
  assert.ok(r2 > 2 * r1, `R rises: ${r1} → ${r2}`);
  // Odd symmetry: reversing the p.d. reverses the current.
  close(at(-1), -at(1));
});

test('RC charging and discharging match V = E(1 − e^(−t/RC)) and V0 e^(−t/RC)', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 1000 }], C1: ['ecap', { C: 1e-3 }], S1: ['switch2', { toB: false }] },
    wires: [['B1.p', 'S1.a'], ['S1.c', 'R1.a'], ['R1.b', 'C1.p'], ['C1.n', 'B1.n'], ['S1.b', 'B1.n']]
  });
  const tau = 1;
  c.sim.running = true;
  while (c.sim.t < tau - 1e-12) c.sim.step();
  const v1 = c.read('C1').v('p', 'n');
  close(v1, 6 * (1 - Math.exp(-c.sim.t / tau)), 2e-4, 'charging at t = RC');
  while (c.sim.t < 5 * tau - 1e-12) c.sim.step();
  close(c.read('C1').v('p', 'n'), 6 * (1 - Math.exp(-c.sim.t / tau)), 2e-4, 'charging at 5RC');
  // Switch to discharge.
  const vStart = c.read('C1').v('p', 'n');
  const t0 = c.sim.t;
  circuit.getComp(c.doc, c.ids.S1).props.toB = true;
  c.sim.setDoc(c.doc);
  close(c.read('C1').v('p', 'n'), vStart, 1e-2, 'edit keeps stored charge');
  while (c.sim.t < t0 + tau - 1e-12) c.sim.step();
  close(c.read('C1').v('p', 'n'), vStart * Math.exp(-(c.sim.t - t0) / tau), 2e-3, 'discharge at t = RC');
  // Current direction reverses on discharge.
  assert.ok(c.read('C1').i('p') < 0);
});

test('NPN switch: base current turns the lamp on; PNP mirrors it', () => {
  const npn = (closed) => build({
    comps: { B1: ['battery', { emf: 6 }], S1: ['switch', { closed }], RB: ['resistor', { R: 4.7e3 }], Q1: ['npn', { beta: 100 }], RL: ['resistor', { R: 100 }] },
    wires: [['B1.p', 'S1.a'], ['S1.b', 'RB.a'], ['RB.b', 'Q1.b'], ['B1.p', 'RL.a'], ['RL.b', 'Q1.c'], ['Q1.e', 'B1.n']]
  });
  const off = npn(false), on = npn(true);
  assert.ok(Math.abs(off.read('RL').i('a')) < 1e-6, 'cut-off');
  const ic = on.read('RL').i('a');
  const ib = on.read('RB').i('a');
  close(ib, (6 - on.read('Q1').v('b', 'e') - ib * 10) / 4.7e3, 1e-3);
  assert.ok(ic > 0.05, `saturated collector current ${ic}`);
  assert.ok(on.read('Q1').v('c', 'e') < 0.3);
  // Active region: large base resistor, small load: Ic ≈ β Ib.
  const act = build({
    comps: { B1: ['battery', { emf: 6 }], RB: ['resistor', { R: 1e6 }], Q1: ['npn', { beta: 100 }], RL: ['resistor', { R: 100 }] },
    wires: [['B1.p', 'RB.a'], ['RB.b', 'Q1.b'], ['B1.p', 'RL.a'], ['RL.b', 'Q1.c'], ['Q1.e', 'B1.n']]
  });
  const ratio = act.read('Q1').i('c') / act.read('Q1').i('b');
  close(ratio, 100, 0.02, 'Ic/Ib ≈ hFE in the active region');
  // PNP: emitter to +, load from collector to −, base pulled low through RB.
  const pnp = build({
    comps: { B1: ['battery', { emf: 6 }], RB: ['resistor', { R: 10e3 }], Q1: ['pnp', { beta: 100 }], RL: ['resistor', { R: 100 }] },
    wires: [['B1.p', 'Q1.e'], ['Q1.b', 'RB.a'], ['RB.b', 'B1.n'], ['Q1.c', 'RL.a'], ['RL.b', 'B1.n']]
  });
  assert.ok(pnp.read('RL').i('a') > 0.05, 'PNP conducts with base below emitter');
  assert.ok(pnp.read('Q1').v('e', 'b') > 0.55);
});

test('logic gate truth tables', () => {
  const table = {
    and: [0, 0, 0, 1], or: [0, 1, 1, 1], nand: [1, 1, 1, 0], nor: [1, 0, 0, 0], xor: [0, 1, 1, 0], xnor: [1, 0, 0, 1]
  };
  for (const [gate, expect] of Object.entries(table)) {
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b], row) => {
      const c = build({
        comps: { IA: ['logic_in', { high: !!a }], IB: ['logic_in', { high: !!b }], G1: ['gate_' + gate], OUT: ['logic_out'] },
        wires: [['IA.q', 'G1.a'], ['IB.q', 'G1.b'], ['G1.q', 'OUT.a']]
      });
      assert.equal(c.read('OUT').logicIn('a'), !!expect[row], `${gate} ${a}${b}`);
      const vq = c.read('G1').vg('q');
      close(vq, expect[row] ? 5 * 100e3 / (100e3 + 50) : 0, 1e-6);
    });
  }
  const not = build({ comps: { IA: ['logic_in', { high: true }], G1: ['gate_not'], OUT: ['logic_out'] }, wires: [['IA.q', 'G1.a'], ['G1.q', 'OUT.a']] });
  assert.equal(not.read('OUT').logicIn('a'), false);
  // An unconnected input is pulled LOW: NOT of nothing is HIGH.
  const floating = build({ comps: { G1: ['gate_not'], OUT: ['logic_out'] }, wires: [['G1.q', 'OUT.a']] });
  assert.equal(floating.read('OUT').logicIn('a'), true);
});

test('gate output drives an LED to the 0 V rail', () => {
  const c = build({
    comps: { IA: ['logic_in', { high: true }], R1: ['resistor', { R: 330 }], D1: ['led'], G0: ['rail_0v'] },
    wires: [['IA.q', 'R1.a'], ['R1.b', 'D1.a'], ['D1.k', 'G0.t']]
  });
  const i = c.read('D1').i('a');
  assert.ok(i > 0.007 && i < 0.01, `LED current ${i}`);
});

test('a NOR latch settles and holds its state', () => {
  const c = build({
    comps: { S: ['logic_in', { high: true }], R: ['logic_in', { high: false }], N1: ['gate_nor'], N2: ['gate_nor'], Q: ['logic_out'] },
    wires: [['R.q', 'N1.a'], ['N2.q', 'N1.b'], ['S.q', 'N2.a'], ['N1.q', 'N2.b'], ['N1.q', 'Q.a']]
  });
  assert.equal(c.read('Q').logicIn('a'), true, 'set');
  circuit.getComp(c.doc, c.ids.S).props.high = false;
  c.sim.setDoc(c.doc);
  assert.equal(c.read('Q').logicIn('a'), true, 'holds after S released');
  circuit.getComp(c.doc, c.ids.R).props.high = true;
  c.sim.setDoc(c.doc);
  assert.equal(c.read('Q').logicIn('a'), false, 'reset');
  assert.equal(c.result().warnings.length, 0);
});

test('a NOT gate fed back on itself is reported as not settling', () => {
  const c = build({ comps: { G1: ['gate_not'] }, wires: [['G1.q', 'G1.a']] });
  assert.match(c.result().warnings[0].msg, /does not settle/);
});

test('potentiometer potential divider', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], P1: ['potentiometer', { R: 10e3, pos: 25 }], V1: ['voltmeter'] },
    wires: [['B1.p', 'P1.a'], ['P1.b', 'B1.n'], ['V1.p', 'P1.w'], ['V1.n', 'P1.b']]
  });
  close(c.read('V1').v('p', 'n'), 4.5);
  const p = circuit.getComp(c.doc, c.ids.P1);
  p.props.pos = 0;
  c.sim.setDoc(c.doc);
  close(c.read('V1').v('p', 'n'), 6, 1e-6, 'wiper at A');
});

test('AC source: r.m.s. meter reading over a cycle', () => {
  const c = build({
    comps: { AC1: ['acsupply', { peak: 10, freq: 50 }], R1: ['resistor', { R: 100 }], V1: ['voltmeter', { mode: 'ac' }] },
    wires: [['AC1.p', 'R1.a'], ['R1.b', 'AC1.n'], ['V1.p', 'R1.a'], ['V1.n', 'R1.b']]
  });
  c.sim.running = true;
  while (c.sim.t < 0.05) c.sim.step();
  const v1 = circuit.getComp(c.doc, c.ids.V1);
  const m = c.sim.meterValue(v1, c.read('V1').v('p', 'n'), v1.id + ':V');
  assert.ok(m.averaged);
  close(m.value, 10 / Math.SQRT2, 2e-3);
});

test('ideal ammeter shorted by a wire: its reading is undefined, not invented', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 60 }], A1: ['ammeter'] },
    wires: [['B1.p', 'A1.p'], ['A1.n', 'R1.a'], ['R1.b', 'B1.n'], ['A1.p', 'A1.n']]
  });
  assert.ok(c.result().ok);
  close(c.read('R1').i('a'), 0.1);
  assert.ok(Number.isNaN(c.read('A1').i('p')));
});

test('logic supply rails: +5 V wired to 0 V is a short circuit', () => {
  const c = build({ comps: { P: ['rail_5v'], G: ['rail_0v'] }, wires: [['P.t', 'G.t']] });
  assert.equal(c.result().ok, false);
  assert.match(c.result().errors[0].msg, /logic supply/);
});

test('thermistor and LDR follow their models', () => {
  close(registry.models.thermistorR(10e3, 3950, 25), 10e3);
  assert.ok(registry.models.thermistorR(10e3, 3950, 60) < 3e3);
  assert.ok(registry.models.ldrR(20e3, 0) > 9.9e5);
  assert.ok(registry.models.ldrR(20e3, 1000) < 1e3);
});

test('a motor at rest and a loudspeaker act as their coil resistance', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], M1: ['motor', { R: 5 }], LS1: ['speaker', { R: 8 }] },
    wires: [['B1.p', 'M1.a'], ['M1.b', 'LS1.a'], ['LS1.b', 'B1.n']]
  });
  close(c.read('M1').i('a'), 6 / 13);
  close(c.read('LS1').v('a', 'b'), 8 * 6 / 13);
  const st = registry.get('motor').state(circuit.getComp(c.doc, c.ids.M1), c.read('M1'));
  assert.equal(st.speed, 0, 'not yet turning');
});

test('a motor spins up against its back EMF: stall current at first, then the current its load needs', () => {
  const motorCircuit = (emf, load) => build({
    comps: { B1: ['dcsupply', { emf }], M1: ['motor', { ratedV: 6, R: 5, load }] },
    wires: [['B1.p', 'M1.a'], ['M1.b', 'B1.n']]
  });
  const def = registry.get('motor');
  const W0 = 300, k = 0.9 * 6 / W0, stall = 6 / 5, b = 0.1 * stall * k / W0;
  // No load at the rated 6 V: V/R at the start, then a tenth of it at full speed (300 rad/s).
  const c = motorCircuit(6, 0);
  close(c.read('M1').i('a'), stall, 1e-9, 'stall current at the start');
  while (c.sim.t < 0.1 - 1e-12) c.sim.step();
  let s = def.state(circuit.getComp(c.doc, c.ids.M1), c.read('M1'));
  close(s.rpm * 2 * Math.PI / 60, W0 * (1 - Math.exp(-1)), 0.02, 'spin-up time constant 0.1 s');
  while (c.sim.t < 1.5) c.sim.step();
  s = def.state(circuit.getComp(c.doc, c.ids.M1), c.read('M1'));
  close(s.rpm * 2 * Math.PI / 60, W0, 1e-3, 'full speed');
  close(c.read('M1').i('a'), 0.1 * stall, 1e-3, 'no-load current');
  close(s.emf, 6 - 0.1 * stall * 5, 1e-3, 'back EMF = V − IR');
  // Held (paused or edited) it keeps its speed and current.
  c.sim.trial();
  close(c.read('M1').i('a'), 0.1 * stall, 1e-3, 'held');
  // Half load: k I = b ω + τ and V = I R + k ω, so I = (V + k τ / b) / (R + k² / b).
  const half = motorCircuit(6, 50);
  while (half.sim.t < 1.5) half.sim.step();
  const tau = 0.5 * k * stall;
  close(half.read('M1').i('a'), (6 + k * tau / b) / (5 + k * k / b), 1e-3, 'current at half load');
  // Full load at the rated voltage: it cannot start, so it draws its stall current.
  const full = motorCircuit(6, 100);
  while (full.sim.t < 0.5) full.sim.step();
  assert.equal(def.state(circuit.getComp(full.doc, full.ids.M1), full.read('M1')).speed, 0);
  close(full.read('M1').i('a'), stall, 1e-6, 'stalled');
  // Reversed, it turns the other way.
  const rev = motorCircuit(-6, 0);
  while (rev.sim.t < 0.5) rev.sim.step();
  assert.equal(def.state(circuit.getComp(rev.doc, rev.ids.M1), rev.read('M1')).dir, -1);
});

test('a fuse conducts below its rating and opens the circuit once blown', () => {
  const spec = (rating, blown) => ({
    comps: { B1: ['battery', { emf: 6 }], F1: ['fuse', { rating, blown }], R1: ['resistor', { R: 10 }] },
    wires: [['B1.p', 'F1.a'], ['F1.b', 'R1.a'], ['R1.b', 'B1.n']]
  });
  const fuse = registry.get('fuse');
  const ok = build(spec(1, false));
  close(ok.read('R1').i('a'), 6 / 10.01, 1e-6, 'a 0.01 Ω fuse barely changes the current');
  assert.equal(fuse.blows(circuit.getComp(ok.doc, ok.ids.F1), ok.read('F1')), false, '0.6 A is under a 1 A rating');
  const over = build(spec(0.5, false));
  assert.equal(fuse.blows(circuit.getComp(over.doc, over.ids.F1), over.read('F1')), true, '0.6 A is over a 0.5 A rating');
  const blown = build(spec(0.5, true));
  close(blown.read('R1').i('a'), 0, 1e-9, 'no current through a blown fuse');
});

test('pause preserves the exact transient result and history; resume continues from it', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 1000 }], C1: ['capacitor', { C: 0.001 }] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'C1.p'], ['C1.n', 'B1.n']]
  });
  c.sim.setRunning(true);
  c.sim.advance(0.1, Infinity, () => 0);
  const time = c.sim.t, result = c.sim.result;
  const history = JSON.stringify([c.sim.capHist, c.sim.traces, c.sim.scopes]);
  c.sim.setRunning(false);
  assert.equal(c.sim.advance(0.1, Infinity, () => 0), 0);
  assert.equal(c.sim.t, time);
  assert.equal(c.sim.result, result);
  assert.equal(JSON.stringify([c.sim.capHist, c.sim.traces, c.sim.scopes]), history);
  c.sim.setRunning(true);
  c.sim.advance(0.1, Infinity, () => 0);
  assert.ok(c.sim.t > time);
  assert.ok(c.read('C1').v('p', 'n') > solver.reader(result, circuit.getComp(c.doc, c.ids.C1)).v('p', 'n'));
});

test('full-wave bridge example rectifies both half-cycles and measures only across the load', () => {
  const examples = require('./examples.cjs');
  const example = examples.list.find(ex => ex.title === 'Full-wave bridge rectifier and oscilloscope');
  assert.ok(example);
  for (const view of ['realistic', 'schematic']) {
    const doc = examples.build(example, view);
    const byLabel = Object.fromEntries(doc.components.map(c => [c.label, c]));
    const sim = solver.createSim(); sim.setDoc(doc);
    const read = label => solver.reader(sim.result, byLabel[label]);
    const loadVoltages = [];
    for (let step = 1; step <= 200; step++) {
      sim.step();
      assert.equal(sim.result.errors.length, 0);
      const voltage = read('R1').v('a', 'b');
      loadVoltages.push(voltage);
      assert.ok(voltage > -1e-6, 'load polarity never reverses');
      close(sim.scopes[byLabel.OS1.id].ch1.at(-1), voltage, 1e-9, 'CH1 measures the load');
      assert.ok(Number.isNaN(sim.scopes[byLabel.OS1.id].ch2.at(-1)), 'CH2 is unconnected');
      if (step % 50 === 25) {
        assert.ok(voltage > 8.5 && voltage < 9.1, 'peak includes two forward diode drops');
        const conducting = step % 100 === 25 ? ['D1', 'D2'] : ['D3', 'D4'];
        const blocked = step % 100 === 25 ? ['D3', 'D4'] : ['D1', 'D2'];
        for (const label of conducting) assert.ok(read(label).i('a') > .008, `${label} conducts`);
        for (const label of blocked) assert.ok(Math.abs(read(label).i('a')) < 1e-6, `${label} blocks`);
      }
      if (step % 50 === 0) assert.ok(Math.abs(voltage) < .05, 'output returns to zero at each input zero crossing');
    }
    const peaks = loadVoltages.filter((v, i, a) => i > 0 && i < a.length - 1 && v > a[i - 1] && v > a[i + 1] && v > 8.5);
    assert.equal(peaks.length, 4, '2 Hz input produces four output pulses per second');
  }
});

test('RL growth and decay follow the L/R time constant, including winding resistance', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 8 }], L1: ['inductor', { L: 2, R: 2 }], S1: ['switch2', { toB: false }] },
    wires: [['B1.p', 'S1.a'], ['S1.c', 'R1.a'], ['R1.b', 'L1.a'], ['L1.b', 'B1.n'], ['S1.b', 'B1.n']]
  });
  assert.equal(c.sim.compiled.hasInductors, true);
  close(c.sim.dt, 0.002, 1e-10, 'automatic L/R time step');
  const tau = 0.2;
  for (const end of [tau, 5 * tau]) {
    while (c.sim.t < end - 1e-12) c.sim.step();
    assert.ok(c.result().ok);
    const expected = 0.6 * (1 - Math.exp(-c.sim.t / tau));
    close(c.read('L1').i('a'), expected, 1e-4, 'growing current');
    close(c.read('L1').i('b'), -expected, 1e-4, 'terminal current balance');
    close(c.read('L1').v('a', 'b'), 6 - 8 * expected, 1e-3, 'terminal p.d. includes winding loss');
  }
  const start = c.sim.indHist[c.ids.L1].i1, t0 = c.sim.t;
  circuit.getComp(c.doc, c.ids.S1).props.toB = true;
  c.sim.setDoc(c.doc);
  assert.equal(c.sim.indHist[c.ids.L1].i1, start, 'switching preserves stored current');
  while (c.sim.t < t0 + tau - 1e-12) c.sim.step();
  close(c.read('L1').i('a'), start * Math.exp(-(c.sim.t - t0) / tau), 1e-4, 'decaying current');
  assert.ok(c.read('L1').v('a', 'b') < 0, 'induced p.d. reverses while the current keeps its direction');
});

test('an ideal inductor across a DC source ramps at V/L and keeps signed initial current', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], L1: ['inductor', { L: 2, i0: -0.1 }] },
    wires: [['B1.p', 'L1.a'], ['L1.b', 'B1.n']]
  });
  for (let n = 0; n < 100; n++) c.sim.step();
  assert.ok(c.result().ok, 'an inductor is not treated as an ideal short');
  close(c.read('L1').i('a'), -0.1 + 3 * c.sim.t, 1e-10);
  close(c.read('B1').i('p'), -c.read('L1').i('a'), 1e-10);
});

test('LC oscillation exchanges electric and magnetic energy without numerical growth', () => {
  const c = build({
    comps: { C1: ['capacitor', { C: 0.01, v0: 3 }], L1: ['inductor', { L: 1 }] },
    wires: [['C1.p', 'L1.a'], ['C1.n', 'L1.b']]
  });
  c.sim.dt = 0.0001;
  for (let n = 1; n <= 12000; n++) {
    c.sim.step();
    if (n % 1000) continue;
    assert.ok(c.result().ok);
    const v = c.read('C1').v('p', 'n'), i = c.read('L1').i('a');
    close(v, 3 * Math.cos(10 * c.sim.t), 3e-5, 'capacitor voltage');
    close(i, 0.3 * Math.sin(10 * c.sim.t), 3e-5, 'inductor current');
    close(0.5 * 0.01 * v * v + 0.5 * i * i, 0.045, 2e-6, 'total stored energy');
  }
});

test('AC RL current has the expected amplitude and phase lag', () => {
  const c = build({
    comps: { B1: ['acsupply', { peak: 5, freq: 5 }], R1: ['resistor', { R: 10 }], L1: ['inductor', { L: 0.1 }] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'L1.a'], ['L1.b', 'B1.n']]
  });
  const omega = 10 * Math.PI, xl = omega * 0.1;
  while (c.sim.t < 0.4) {
    c.sim.step();
    if (c.sim.t < 0.1) continue;
    const expected = 5 * (10 * Math.sin(omega * c.sim.t) - xl * Math.cos(omega * c.sim.t) + xl * Math.exp(-100 * c.sim.t)) / (100 + xl * xl);
    close(c.read('L1').i('a'), expected, 3e-5);
  }
});

test('inductor history survives pause and edits, restarts after a time-step change, and resets on loading', () => {
  const c = build({
    comps: { L1: ['inductor', { L: 1, i0: 0.4 }], R1: ['resistor', { R: 10 }] },
    wires: [['L1.a', 'R1.a'], ['L1.b', 'R1.b']]
  });
  for (let n = 0; n < 10; n++) c.sim.step();
  c.sim.setRunning(false);
  const history = JSON.stringify(c.sim.indHist), t = c.sim.t;
  assert.equal(c.sim.advance(1), 0);
  assert.equal(JSON.stringify(c.sim.indHist), history);
  assert.equal(c.sim.t, t);
  c.sim.setDoc(c.doc);
  assert.equal(JSON.stringify(c.sim.indHist), history);
  const start = c.sim.indHist[c.ids.L1].i1;
  c.sim.dt *= 0.5;
  c.sim.step();
  close(c.read('L1').i('a'), start / (1 + 10 * c.sim.dt), 1e-10, 'restart with backward Euler');
  const loaded = solver.createSim();
  loaded.setDoc(circuit.importDoc(circuit.exportDoc(c.doc)).doc);
  assert.equal(loaded.indHist[c.ids.L1].i1, 0.4, 'saved circuits contain initial current, not transient state');
  c.sim.reset();
  assert.equal(c.sim.indHist[c.ids.L1].i1, 0.4);
  const comp = circuit.getComp(c.doc, c.ids.L1);
  const readings = registry.get('inductor').readings(comp, c.read('L1'));
  close(readings.find((r) => r.key === 'e').value, 0.5 * comp.props.L * c.read('L1').i('a') ** 2);
  circuit.removeComponents(c.doc, [c.ids.L1]);
  c.sim.setDoc(c.doc);
  assert.equal(c.sim.indHist[c.ids.L1], undefined, 'deleted inductors leave no history');
});

test('finite ammeter resistance contributes to the automatic inductor time step', () => {
  const c = build({
    comps: { L1: ['inductor', { L: 0.1, i0: 0.5 }], A1: ['ammeter', { rin: '1' }] },
    wires: [['L1.a', 'A1.n'], ['L1.b', 'A1.p']]
  });
  close(c.sim.dt, 0.001, 1e-10);
  while (c.sim.t < 0.1 - 1e-12) c.sim.step();
  close(c.read('A1').i('p'), 0.5 / Math.E, 1e-4);
});

function transformerCircuit(np, ns, load = 1000, source = 'acsupply') {
  return build({
    comps: { AC: [source, source === 'acsupply' ? { peak: 5, freq: 5 } : { emf: 5 }],
      T: ['transformer', { np, ns }], R: ['resistor', { R: load }] },
    wires: [['AC.p', 'T.p1'], ['AC.n', 'T.p2'], ['T.s1', 'R.a'], ['T.s2', 'R.b']]
  });
}

for (const [np, ns] of [[100, 200], [200, 100], [100, 100]]) {
  test(`transformer ${np}:${ns}: AC turns ratio, load current and isolation`, () => {
    const c = transformerCircuit(np, ns);
    // Whole cycles in equal steps; the automatic step starts far shorter.
    c.doc.settings.dt = 0.002;
    c.sim.setDoc(c.doc);
    let vp2 = 0, vs2 = 0, power = 0;
    for (let k = 0; k < 1000; k++) {
      c.sim.step();
      assert.ok(c.result().ok);
      const r = c.read('T');
      if (k >= 800) {
        vp2 += r.v('p1', 'p2') ** 2; vs2 += r.v('s1', 's2') ** 2;
        power += r.v('p1', 'p2') * r.i('p1');
      }
      close(r.i('s1'), -c.read('R').i('a'), 1e-7, 'secondary KCL');
      close(r.i('p1'), -r.i('p2'), 1e-7, 'primary KCL');
      assert.ok(Number.isNaN(r.v('p1', 's1')), 'no invented voltage across isolated windings');
    }
    close(Math.sqrt(vs2 / vp2), ns / np, 0.01, 'r.m.s. voltage ratio');
    assert.ok(power > 0, 'source supplies real power to the secondary load');
  });
}

test('transformer loading is reflected back to the primary; shorted secondary stays solvable', () => {
  const light = transformerCircuit(100, 200, 1000), heavy = transformerCircuit(100, 200, 10);
  let lightI = 0, heavyI = 0;
  for (let k = 0; k < 1000; k++) {
    light.sim.step(); heavy.sim.step();
    if (k > 800) { lightI += light.read('T').i('p1') ** 2; heavyI += heavy.read('T').i('p1') ** 2; }
  }
  assert.ok(heavyI > lightI * 10);
  circuit.addWire(heavy.doc, { c: heavy.ids.T, t: 's1' }, { c: heavy.ids.T, t: 's2' });
  heavy.sim.setDoc(heavy.doc);
  for (let k = 0; k < 100; k++) { heavy.sim.step(); assert.ok(heavy.result().ok); }
  close(heavy.read('T').v('s1', 's2'), 0);
});

test('open-secondary DC transformer transient decays instead of sustaining secondary voltage', () => {
  const c = transformerCircuit(100, 200, 1000, 'dcsupply');
  // Remove the load component and all its wires, leaving an open secondary.
  circuit.removeComponents(c.doc, [c.ids.R]);
  c.sim.setDoc(c.doc);
  c.sim.dt = 0.1;
  for (let k = 0; k < 10000; k++) c.sim.step();
  assert.ok(c.result().ok);
  close(c.read('T').i('p1'), 50 * (1 - Math.exp(-10)), 1e-5);
  close(c.read('T').v('s1', 's2'), 9.99 * Math.exp(-10), 1e-5);
});

test('open-secondary transformer stays solvable when paused and AC peak or frequency changes', () => {
  // Ideal voltmeters stamp nothing, so the secondary has no conductive path.
  // Hold mode must freeze that winding's p.d. instead of injecting current into
  // an open circuit (which made peak/frequency edits while paused fail).
  const c = build({
    comps: {
      AC: ['acsupply', { peak: 15, freq: 210 }],
      T: ['transformer', { np: 100, ns: 200 }],
      V1: ['voltmeter', { mode: 'ac' }],
      V2: ['voltmeter', { mode: 'ac' }]
    },
    wires: [
      ['AC.p', 'T.p1'], ['AC.n', 'T.p2'],
      ['V1.n', 'T.p1'], ['V1.p', 'T.s2'],
      ['V2.n', 'T.s1'], ['V2.p', 'T.s2']
    ]
  });
  assert.ok(c.result().ok);
  for (let k = 0; k < 100; k++) c.sim.step();
  assert.ok(c.result().ok);
  const vs = c.read('T').v('s1', 's2');
  c.sim.setRunning(false);
  c.sim.trial();
  assert.ok(c.result().ok);
  close(c.read('T').v('s1', 's2'), vs, 1e-9, 'paused secondary holds its p.d.');
  circuit.getComp(c.doc, c.ids.AC).props.peak = 4.5;
  c.sim.setDoc(c.doc);
  assert.ok(c.result().ok, 'peak edit while paused');
  circuit.getComp(c.doc, c.ids.AC).props.freq = 100;
  c.sim.setDoc(c.doc);
  assert.ok(c.result().ok, 'frequency edit while paused');
  assert.equal(c.result().errors.length, 0);
});

test('transformer turn edits, pause, import and reset preserve the expected state lifecycle', () => {
  const c = transformerCircuit(100, 200);
  for (let k = 0; k < 20; k++) c.sim.step();
  const hist = { ...c.sim.indHist[c.ids.T] };
  c.sim.setRunning(false);
  const t = circuit.getComp(c.doc, c.ids.T);
  t.props.ns = 100;
  c.sim.setDoc(c.doc);
  assert.deepEqual(c.sim.indHist[c.ids.T], hist);
  assert.ok(c.result().ok);
  const imported = circuit.importDoc(circuit.exportDoc(c.doc));
  assert.equal(imported.warnings.length, 0);
  assert.equal(circuit.getComp(imported.doc, c.ids.T).props.ns, 100);
  c.sim.reset();
  close(c.sim.indHist[c.ids.T].i1, 0);
  close(c.sim.indHist[c.ids.T].j1, 0);
  assert.equal(registry.get('transformer').category, 'core');
  for (const [np, ns] of [[10, 2000], [2000, 10]]) {
    const edge = transformerCircuit(np, ns);
    for (let k = 0; k < 100; k++) edge.sim.step();
    assert.ok(edge.result().ok, `${np}:${ns} extreme ratio remains solvable`);
  }
});

test('ohmmeter reads R = V / I across a resistor, OL when open, and its test current is at most 1 mA', () => {
  const def = registry.get('ohmmeter');
  const c = build({ comps: { R1: ['resistor', { R: 220 }], O1: ['ohmmeter'] }, wires: [['O1.p', 'R1.a'], ['R1.b', 'O1.n']] });
  assert.ok(c.result().ok);
  close(def.meter.value(c.read('O1')), 220, 1e-6, 'resistance');
  const i = def.readings(null, c.read('O1')).find((x) => x.key === 'i').value;
  close(i, 1 / 1220, 1e-6, 'test current');
  assert.ok(i <= 1e-3);
  const series = build({ comps: { R1: ['resistor', { R: 1000 }], R2: ['resistor', { R: 4700 }], O1: ['ohmmeter'] }, wires: [['O1.p', 'R1.a'], ['R1.b', 'R2.a'], ['R2.b', 'O1.n']] });
  close(def.meter.value(series.read('O1')), 5700, 1e-6, 'series resistors add');
  const open = build({ comps: { O1: ['ohmmeter'] }, wires: [] });
  assert.equal(def.meter.value(open.read('O1')), Infinity, 'open circuit is over range');
  const short = build({ comps: { O1: ['ohmmeter'] }, wires: [['O1.p', 'O1.n']] });
  close(def.meter.value(short.read('O1')), 0, 1e-9, 'a short reads 0 Ω');
});

test('an AC supply only averages meters in its own network; zero peak is idle', () => {
  const c = build({
    comps: {
      B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 1000 }], C1: ['capacitor', { C: 100e-6 }], V1: ['voltmeter', { mode: 'dc' }],
      AC: ['acsupply', { peak: 5, freq: 1 }], R2: ['resistor', { R: 100 }], V2: ['voltmeter', { mode: 'ac' }]
    },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'C1.p'], ['C1.n', 'B1.n'], ['V1.p', 'C1.p'], ['V1.n', 'C1.n'],
      ['AC.p', 'R2.a'], ['R2.b', 'AC.n'], ['V2.p', 'R2.a'], ['V2.n', 'R2.b']]
  });
  assert.equal(c.sim.meterPeriod(circuit.getComp(c.doc, c.ids.V1)), 0, 'DC network is not averaged');
  assert.equal(c.sim.meterPeriod(circuit.getComp(c.doc, c.ids.V2)), 1, 'AC network averages over 1 s');
  const acNet = c.sim.compiled.networks[c.sim.compiled.networkOf[c.sim.compiled.netOf.get(c.ids.AC + ':p')]];
  assert.equal(acNet.acMin, 1);
  const dcNet = c.sim.compiled.networks[c.sim.result.comp[c.ids.V1].net.p];
  assert.ok(!Number.isFinite(dcNet.acMin));
  c.sim.running = true;
  while (c.sim.t < 0.99) c.sim.step();
  const inst = c.read('V1').v('p', 'n');
  const m = c.sim.meterValue(circuit.getComp(c.doc, c.ids.V1), inst, c.ids.V1 + ':V');
  assert.equal(m.averaged, false);
  close(m.value, inst, 1e-9);
  const idle = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 100 }], V1: ['voltmeter'], AC: ['acsupply', { peak: 0, freq: 50 }] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'B1.n'], ['V1.p', 'R1.a'], ['V1.n', 'R1.b']]
  });
  assert.ok(!Number.isFinite(idle.sim.compiled.acMin));
  assert.equal(idle.sim.meterPeriod(circuit.getComp(idle.doc, idle.ids.V1)), 0);
});

test('a voltmeter as the only inductor load sets a fine automatic time step', () => {
  const c = build({
    comps: { L1: ['inductor', { L: 1, i0: 0.1 }], V1: ['voltmeter', { rin: '1e4' }] },
    wires: [['L1.a', 'V1.p'], ['L1.b', 'V1.n']]
  });
  assert.ok(c.sim.dt <= 1e-5, `dt ${c.sim.dt} tracks L/R = 0.1 ms`);
  while (c.sim.t < 0.0005) c.sim.step();
  close(c.read('L1').i('a'), 0.1 * Math.exp(-c.sim.t / 0.0001), 5e-3);
});

test('paused edits hold capacitor voltage; changing v0 applies after applyInitialConditions', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 1000 }], C1: ['capacitor', { C: 1e-3 }] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'C1.p'], ['C1.n', 'B1.n']]
  });
  while (c.sim.t < 1) c.sim.step();
  const stored = c.sim.capHist[c.ids.C1].v1;
  const shown = c.read('C1').v('p', 'n');
  close(shown, stored, 1e-9, 'hold mode shows stored p.d.');
  c.sim.setDoc(c.doc);
  close(c.read('C1').v('p', 'n'), stored, 1e-9, 're-solve does not advance charge');
  close(c.sim.capHist[c.ids.C1].v1, stored, 1e-9);
  circuit.getComp(c.doc, c.ids.C1).props.v0 = 1.25;
  c.sim.setDoc(c.doc);
  assert.ok(Math.abs(c.sim.capHist[c.ids.C1].v1 - stored) < 1e-9, 'hist kept until initial conditions applied');
  c.sim.applyInitialConditions([c.ids.C1]);
  c.sim.trial();
  close(c.sim.capHist[c.ids.C1].v1, 1.25);
  close(c.read('C1').v('p', 'n'), 1.25, 1e-6);
});

test('keepAcquisition preserves scope samples across setDoc', () => {
  const c = build({
    comps: { AC: ['acsupply', { peak: 5, freq: 50 }], R: ['resistor', { R: 100 }], S: ['scope'] },
    wires: [['AC.p', 'R.a'], ['R.b', 'AC.n'], ['S.ch1', 'R.a'], ['S.com', 'R.b']]
  });
  for (let i = 0; i < 40; i++) c.sim.step();
  const n = c.sim.scopes[c.ids.S].t.length;
  assert.ok(n > 10);
  c.sim.setDoc(c.doc, { keepAcquisition: true });
  assert.equal(c.sim.scopes[c.ids.S].t.length, n);
  c.sim.setDoc(c.doc);
  assert.equal(c.sim.scopes[c.ids.S].t.length, 0);
});

test('open inductor with stored current reports that current at zero p.d.', () => {
  const c = build({ comps: { L1: ['inductor', { L: 1, i0: 0.5 }] }, wires: [] });
  assert.ok(c.result().ok);
  close(c.read('L1').i('a'), 0.5);
  close(c.read('L1').v('a', 'b'), 0);
});

test('a circuit faster than the time step can follow is flagged, and an ordinary one is not', () => {
  const lc = (L, C) => build({
    comps: { C1: ['capacitor', { C, v0: 3 }], L1: ['inductor', { L }] },
    wires: [['C1.p', 'L1.a'], ['C1.n', 'L1.b']]
  });
  assert.equal(solver.stepNote(lc(1, 0.01).sim), null, '1.6 Hz LC circuit');
  const fast = lc(1e-5, 1e-6); // about 50 kHz: the step needs 32 ns but stops at 1 µs
  assert.equal(fast.sim.dt, solver.MIN_DT);
  const note = solver.stepNote(fast.sim);
  assert.ok(note && /L1 and C1 change faster/.test(note.msg), note && note.msg);
  assert.deepEqual(note.comps.sort(), [fast.ids.C1, fast.ids.L1].sort());
  const slow = lc(0.1, 0.001); // 16 Hz: needs 0.1 ms steps
  slow.doc.settings.dt = 0.01;
  slow.sim.setDoc(slow.doc);
  assert.ok(/Choose the Auto time step/.test(solver.stepNote(slow.sim).msg), 'a manual step that is too long');
});

test('the automatic step resolves an RC time constant behind an ideal ammeter or a closed switch', () => {
  for (const middle of [['ammeter', {}, 'p', 'n'], ['switch', { closed: true }, 'a', 'b']]) {
    const c = build({
      comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 1000 }], X1: [middle[0], middle[1]], C1: ['capacitor', { C: 10e-6 }] },
      wires: [['B1.p', 'R1.a'], ['R1.b', `X1.${middle[2]}`], [`X1.${middle[3]}`, 'C1.p'], ['C1.n', 'B1.n']]
    });
    assert.ok(c.sim.dt <= 1e-4, `${middle[0]}: dt ${c.sim.dt}`);
    while (c.sim.t < 0.01 - 1e-12) c.sim.step();
    close(c.read('C1').v('p', 'n'), 6 * (1 - Math.exp(-c.sim.t / 0.01)), 1e-3, middle[0]);
  }
});

test('a capacitor discharging through a filament lamp gets a step from the lamp’s resistance', () => {
  const c = build({
    comps: { L1: ['lamp', { ratedV: 6, ratedI: 0.3 }], C1: ['ecap', { C: 1e-3, v0: 6 }] },
    wires: [['C1.p', 'L1.a'], ['L1.b', 'C1.n']]
  });
  close(c.sim.dt, 1e-3 * 20 / 100, 1e-9, 'C × R(hot) / 100');
});

test('an LDR’s resistance at 10 lx is its “Resistance at 10 lx” setting', () => {
  for (const R10 of [1e3, 20e3, 1e6]) close(registry.models.ldrR(R10, 10), R10, 1e-9, `R10 ${R10}`);
  close(registry.models.ldrR(20e3, 0), 1e6, 1e-9, 'dark resistance');
});

test('held parallel capacitors share current in proportion to C, without warnings', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 100 }], C1: ['capacitor', { C: 10e-6, v0: 3 }], C2: ['capacitor', { C: 30e-6, v0: 3 }] },
    wires: [['B1.p', 'R1.a'], ['R1.b', 'C1.p'], ['C1.n', 'B1.n'], ['C1.p', 'C2.p'], ['C2.n', 'C1.n']]
  });
  const r = c.result();
  assert.equal(r.errors.length + r.warnings.length, 0, JSON.stringify(r.warnings));
  const i1 = c.read('C1').i('p'), i2 = c.read('C2').i('p');
  close(i2 / i1, 3, 1e-9, 'current ratio');
  close(i1 + i2, 0.03, 0.01, 'total current from the resistor');
});

test('held capacitors with different p.d.s in parallel share charge instead of reporting a conflict', () => {
  const c = build({
    comps: { C1: ['capacitor', { C: 10e-6, v0: 5 }], C2: ['capacitor', { C: 10e-6, v0: 0 }] },
    wires: [['C1.p', 'C2.p'], ['C2.n', 'C1.n']]
  });
  assert.equal(c.result().errors.length, 0);
  close(c.read('C1').v('p', 'n'), 2.5, 1e-9, 'shared p.d.');
});

test('a charged capacitor across an ideal battery reads zero current while held', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], C1: ['capacitor', { C: 10e-6, v0: 6 }] },
    wires: [['B1.p', 'C1.p'], ['C1.n', 'B1.n']]
  });
  const r = c.result();
  assert.equal(r.errors.length + r.warnings.length, 0);
  close(c.read('C1').i('p'), 0, 1e-12, 'held current');
});

test('opening an RL circuit while held keeps the stored current and explains the coming spike', () => {
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], S1: ['switch', { closed: true }], L1: ['inductor', { L: 1 }], R1: ['resistor', { R: 60 }] },
    wires: [['B1.p', 'S1.a'], ['S1.b', 'L1.a'], ['L1.b', 'R1.a'], ['R1.b', 'B1.n']]
  });
  for (let k = 0; k < 20000; k++) c.sim.step();
  circuit.getComp(c.doc, c.ids.S1).props.closed = false;
  c.sim.setDoc(c.doc);
  const r = c.result();
  assert.equal(r.errors.length, 0, JSON.stringify(r.errors));
  assert.ok(r.warnings.some((w) => w.comps.includes(c.ids.L1) && /cannot flow/.test(w.msg)));
  close(c.read('L1').i('a'), 0.1, 1e-6, 'stored current');
  c.sim.step();
  close(c.read('L1').i('a'), 0, 1e-9, 'current after one step');
});

test('series inductors holding different currents solve while held and share flux when time runs', () => {
  const c = build({
    comps: { L1: ['inductor', { L: 1, i0: 1 }], L2: ['inductor', { L: 1, i0: 0 }], R1: ['resistor', { R: 10 }] },
    wires: [['L1.b', 'L2.a'], ['L2.b', 'R1.a'], ['R1.b', 'L1.a']]
  });
  assert.equal(c.result().errors.length, 0);
  c.sim.step();
  close(c.read('L1').i('a'), c.read('L2').i('a'), 1e-9, 'one series current');
});

test('a short circuit across an AC supply is reported at t = 0 and at zero crossings', () => {
  const c = build({
    comps: { S1: ['acsupply', { peak: 5, freq: 50 }], A1: ['ammeter'] },
    wires: [['S1.p', 'A1.p'], ['A1.n', 'S1.n']]
  });
  assert.ok(c.result().errors.some((e) => /Short circuit/.test(e.msg)));
  c.sim.t = 0.01; // a zero crossing of the 50 Hz sine
  c.sim.trial();
  assert.ok(c.result().errors.some((e) => /Short circuit/.test(e.msg)));
});

test('a rectifier diode does not force the 1 µs step on its smoothing capacitor', () => {
  // The diode's 0.1 Ω inside its model only conducts while the supply drives the capacitor:
  // the step follows the 50 Hz supply (0.2 ms), and the smoothed p.d. matches a much finer step.
  const spec = () => ({
    comps: { S: ['acsupply', { peak: 10, freq: 50 }], D: ['diode'], C1: ['capacitor', { C: 1e-3, v0: 0 }], R1: ['resistor', { R: 100 }] },
    wires: [['S.p', 'D.a'], ['D.k', 'C1.p'], ['C1.p', 'R1.a'], ['R1.b', 'S.n'], ['C1.n', 'S.n']]
  });
  const range = (c) => {
    let lo = Infinity, hi = -Infinity;
    while (c.sim.t < 0.5) c.sim.step();
    while (c.sim.t < 0.6) { c.sim.step(); const v = c.read('C1').v('p', 'n'); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return [lo, hi];
  };
  const auto = build(spec());
  close(auto.sim.dt, 2e-4, 1e-9, 'automatic step');
  const fine = build(spec());
  fine.doc.settings.dt = 1e-5; fine.sim.setDoc(fine.doc);
  const [a, b] = [range(auto), range(fine)];
  close(a[0], b[0], 5e-3, 'lowest smoothed p.d.'); close(a[1], b[1], 5e-3, 'highest smoothed p.d.');
});

test('an inductor’s step follows the resistance it sees, not unrelated resistors', () => {
  // 10 Ω and 1 H: τ = 0.1 s, so a 1 ms step. A 10 kΩ resistor across the ideal battery changes nothing.
  for (const extra of [false, true]) {
    const comps = { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 10 }], L1: ['inductor', { L: 1 }] };
    const wires = [['B1.p', 'R1.a'], ['R1.b', 'L1.a'], ['L1.b', 'B1.n']];
    if (extra) { comps.R2 = ['resistor', { R: 10000 }]; wires.push(['B1.p', 'R2.a'], ['R2.b', 'B1.n']); }
    close(build({ comps, wires }).sim.dt, 1e-3, 1e-6, extra ? 'with a 10 kΩ across the battery' : 'alone');
  }
  // A 10 Ω ∥ 10 Ω pair in the loop halves the resistance, so τ doubles.
  const c = build({
    comps: { B1: ['battery', { emf: 6 }], R1: ['resistor', { R: 10 }], R2: ['resistor', { R: 10 }], L1: ['inductor', { L: 1 }] },
    wires: [['B1.p', 'R1.a'], ['B1.p', 'R2.a'], ['R1.b', 'L1.a'], ['R2.b', 'L1.a'], ['L1.b', 'B1.n']]
  });
  close(c.sim.dt, 2e-3, 1e-6, 'parallel pair');
});

test('a cold lamp draws a switch-on surge, warms up in about 0.1 s, and holds its temperature while paused', () => {
  const c = build({ comps: { B1: ['dcsupply', { emf: 2.5 }], L1: ['lamp', { ratedV: 2.5, ratedI: 0.3 }] }, wires: [['B1.p', 'L1.a'], ['L1.b', 'B1.n']] });
  const p = registry.models.lampParams(2.5, 0.3);
  close(c.read('L1').i('a'), 2.5 / p.Rcold, 1e-9, 'cold filament before time runs');
  assert.ok(c.read('L1').i('a') > 10 * 0.3, 'the surge is over ten times the rated current');
  // The current falls toward 0.3 A; its last 1% takes a few time constants.
  let tNear = null;
  while (c.sim.t < 1) { c.sim.step(); if (tNear === null && c.read('L1').i('a') < 0.3 * 1.01) tNear = c.sim.t; }
  assert.ok(tNear > 0.05 && tNear < 0.5, `within 1% of rated after ${tNear} s`);
  close(c.read('L1').i('a'), 0.3, 1e-4, 'rated current once warm');
  // Held (paused or edited): the temperature stays, so the current does too.
  const T = c.sim.dyn[c.ids.L1].T;
  c.sim.trial();
  assert.equal(c.sim.dyn[c.ids.L1].T, T);
  close(c.read('L1').i('a'), 0.3, 1e-4, 'held');
});

test('a cell is always 1.5 V, even in an older file that set another EMF', () => {
  const c = build({ comps: { B1: ['cell', { emf: 3 }], R1: ['resistor', { R: 10 }] }, wires: [['B1.p', 'R1.a'], ['R1.b', 'B1.n']] });
  close(c.read('R1').v('a', 'b'), 1.5);
  assert.ok(!registry.get('cell').props.some((p) => p.key === 'emf'), 'no EMF setting');
});

test('a lamp glows like a tungsten filament: light ∝ V^3.4, and it goes dark within a third of a second when switched off', () => {
  const lamp = registry.get('lamp');
  const lampAt = (emf) => {
    const c = build({ comps: { B1: ['dcsupply', { emf }], S1: ['switch', { closed: true }], L1: ['lamp', { ratedV: 2.5, ratedI: 0.3 }] },
      wires: [['B1.p', 'S1.a'], ['S1.b', 'L1.a'], ['L1.b', 'B1.n']] });
    while (c.sim.t < 1) c.sim.step();
    return c;
  };
  const glow = (c) => lamp.state(circuit.getComp(c.doc, c.ids.L1), c.read('L1')).brightness;
  // The glow is light^(1/2.2): at half voltage the light is about 0.5^3.4.
  const light = Math.pow(glow(lampAt(1.25)), 2.2) / Math.pow(glow(lampAt(2.5)), 2.2);
  assert.ok(Math.abs(Math.log(light) / Math.log(0.5) - 3.4) < 0.15, `light ratio ${light}`);
  // Switched off, the filament cools by radiation and through its supports.
  const c = lampAt(2.5);
  circuit.getComp(c.doc, c.ids.S1).props.closed = false;
  c.sim.setDoc(c.doc);
  const t0 = c.sim.t;
  while (c.sim.t < t0 + 0.1) c.sim.step();
  assert.ok(glow(c) < 0.3, `still ${glow(c)} after 0.1 s`);
  while (c.sim.t < t0 + 0.3) c.sim.step();
  assert.ok(glow(c) < 0.07, `still ${glow(c)} after 0.3 s`);
});

test('a cell with internal resistance shorted by a wire carries E / r', () => {
  const c = build({ comps: { B: ['cell', { r: 0.5 }] }, wires: [['B.p', 'B.n']] });
  assert.ok(c.sim.result.ok);
  close(c.read('B').i('n'), 3, 1e-9, 'current through the cell');
  close(c.read('B').v('p', 'n'), 0, 1e-12, 'terminal p.d.');
});

test('a circuit still being wired up solves: one lead of a winding, a floating transistor, a tiny internal resistance', () => {
  // The first wire to a lamp from a transformer's secondary, with the primary already supplied.
  const T = build({ comps: { S: ['acsupply'], T: ['transformer'], L: ['lamp'] }, wires: [['S.p', 'T.p1'], ['S.n', 'T.p2'], ['T.s1', 'L.a']] });
  assert.deepEqual(T.sim.result.errors, []);
  // A transistor joined by its collector alone, and by its base alone to a stiff supply.
  for (const [comps, wires] of [
    [{ V: ['rail_5v'], A: ['ammeter'], Q: ['npn'] }, [['V.t', 'A.p'], ['A.n', 'Q.c']]],
    [{ V: ['dcsupply', { r: 0.001 }], Q: ['pnp'] }, [['V.p', 'Q.b']]],
    [{ G: ['gate_not'], Q: ['npn'] }, [['G.q', 'Q.c']]],
    [{ V: ['battery', { r: 0.001 }], C: ['ecap', { C: 0.01 }], D: ['diode'] }, [['V.p', 'C.p'], ['C.n', 'D.k'], ['D.a', 'V.n']]]
  ]) {
    const c = build({ comps, wires });
    assert.deepEqual(c.sim.result.errors, [], Object.keys(comps).join());
    for (let i = 0; i < 20; i++) assert.deepEqual(c.sim.step().errors, [], Object.keys(comps).join());
  }
});

test('a small capacitor does not hold a slow circuit back: the automatic step grows once its decay is over', () => {
  // The default resistor, capacitor and AC supply: RC = 10 µs beside a period of 1 s.
  const c = build({ comps: { S: ['acsupply'], R: ['resistor'], C: ['capacitor'] }, wires: [['S.p', 'R.a'], ['R.b', 'C.p'], ['C.n', 'S.n']] });
  assert.equal(c.sim.dt, solver.MIN_DT);
  c.sim.setRunning(true);
  let steps = 0, worst = 0;
  while (c.sim.t < 1) steps += c.sim.advance(1 / 60, 1e9, () => 0, (r) => { worst = Math.max(worst, Math.abs(c.read('C').v('p', 'n') - 5 * Math.sin(2 * Math.PI * r.t))); });
  assert.ok(steps < 2000, `${steps} steps for one second`);
  assert.ok(worst < 1e-3, `${worst} V off the supply`);
  // An edit starts again from the short step.
  c.sim.setDoc(c.doc);
  assert.equal(c.sim.dt, solver.MIN_DT);
});

test('the growing step keeps a two-stage RC and a transistor multivibrator on time', () => {
  const rc = build({ comps: { S: ['battery', { emf: 6 }], R: ['resistor', { R: 1e4 }], C: ['ecap', { C: 1e-4 }], r: ['resistor', { R: 1e4 }], c: ['capacitor', { C: 1e-9 }] },
    wires: [['S.p', 'R.a'], ['R.b', 'C.p'], ['C.n', 'S.n'], ['C.p', 'r.a'], ['r.b', 'c.p'], ['c.n', 'S.n']] });
  rc.sim.setRunning(true);
  while (rc.sim.t < 2) rc.sim.advance(1 / 60, 1e9, () => 0, (r) => close(rc.read('C').v('p', 'n'), 6 * (1 - Math.exp(-r.t)), 2e-3, `t = ${r.t}`));
  // An astable multivibrator switches by itself, with no edit to shorten the step again: T = 2 ln 2 · RC.
  const m = build({ comps: { S: ['battery', { emf: 6 }], R1: ['resistor', { R: 1000 }], R2: ['resistor', { R: 1100 }], B1: ['resistor', { R: 47e3 }], B2: ['resistor', { R: 47e3 }], C1: ['ecap', { C: 1e-5 }], C2: ['ecap', { C: 1e-5 }], Q1: ['npn'], Q2: ['npn'] },
    wires: ['S.p R1.a', 'S.p R2.a', 'S.p B1.a', 'S.p B2.a', 'R1.b Q1.c', 'R2.b Q2.c', 'B1.b Q1.b', 'B2.b Q2.b', 'C1.p Q1.c', 'C1.n Q2.b', 'C2.p Q2.c', 'C2.n Q1.b', 'Q1.e S.n', 'Q2.e S.n'].map((w) => w.split(' ')) });
  m.sim.setRunning(true);
  const rises = [];
  let was = 0;
  while (m.sim.t < 6) m.sim.advance(1 / 60, 1e9, () => 0, (r) => { const v = m.read('Q1').v('c', 'e'); if (was < 2 && v >= 2) rises.push(r.t); was = v; });
  assert.ok(rises.length > 5, `${rises.length} cycles`);
  const period = (rises.at(-1) - rises[1]) / (rises.length - 2);
  assert.ok(period > 0.6 && period < 0.7, `period ${period} s`);
});

// The largest difference from a run in short equal steps, as a share of the largest value.
function autoStepError(spec, value, end, fine) {
  const run = (dt) => {
    const c = build(spec);
    c.doc.settings.dt = dt;
    c.sim.setDoc(c.doc);
    c.sim.setRunning(true);
    const out = [[0, value(c)]];
    while (c.sim.t < end) c.sim.advance(1 / 60, 1e9, () => 0, (r) => out.push([r.t, value(c)]));
    return out;
  };
  const auto = run('auto'), exact = run(fine);
  let worst = 0, peak = 0, k = 1;
  for (const [t, v] of auto) {
    if (t > end) break;
    while (exact[k][0] < t) k++;
    const [t0, v0] = exact[k - 1], [t1, v1] = exact[k];
    const want = v0 + (v1 - v0) * (t - t0) / (t1 - t0);
    worst = Math.max(worst, Math.abs(v - want));
    peak = Math.max(peak, Math.abs(want));
  }
  return worst / peak;
}

test('the automatic step resolves a transformer’s leakage and its ringing with a capacitor', () => {
  const comps = { S: ['battery', { emf: 6, r: 1 }], T: ['transformer', { np: 146, ns: 55 }], R: ['resistor', { R: 1000 }], C: ['capacitor', { C: 1e-5 }] };
  const wires = [['S.p', 'T.p1'], ['S.n', 'T.p2'], ['T.s1', 'R.a'], ['T.s2', 'R.b']];
  const load = (c) => c.read('R').v('a', 'b');
  const { C, ...plain } = comps;
  assert.ok(autoStepError({ comps: { ...plain, R: ['resistor', { R: 100 }] }, wires }, load, 0.03, 5e-6) < 0.01, 'leakage');
  assert.ok(autoStepError({ comps, wires: [...wires, ['C.p', 'T.s1'], ['C.n', 'T.s2']] }, load, 0.03, 5e-6) < 0.01, 'ringing');
});

test('the automatic step counts a motor’s coil resistance beside a capacitor or an inductor', () => {
  assert.ok(autoStepError({ comps: { C: ['ecap', { C: 1e-3, v0: 6 }], M: ['motor'] }, wires: [['C.p', 'M.a'], ['C.n', 'M.b']] }, (c) => c.read('C').v('p', 'n'), 0.1, 1e-5) < 0.01);
  assert.ok(autoStepError({ comps: { S: ['battery'], L: ['inductor', { L: 0.01 }], M: ['motor'] }, wires: [['S.p', 'L.a'], ['L.b', 'M.a'], ['M.b', 'S.n']] }, (c) => c.read('L').i('a'), 0.05, 1e-5) < 0.01);
});
