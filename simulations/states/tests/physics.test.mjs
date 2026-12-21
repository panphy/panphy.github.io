import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  N, HALF_WIDTH, LID_MIN, LID_MAX, T_MIN, WALL_CONTACT,
  createSim, resetSim, stepSim, temperatureOf, kineticEnergy, analyzeStructure, sampleVolume, BOX_WIDTH
} from '../physics.js';

const DT = 0.004;
function run(sim, time) {
  for (let i = 0; i < Math.round(time / DT); i += 1) stepSim(sim, DT);
}
function checkFinite(sim, label) {
  for (let i = 0; i < N * 3; i += 1) {
    assert.ok(Number.isFinite(sim.pos[i]) && Number.isFinite(sim.vel[i]), `${label}: positions and velocities stay finite`);
  }
  assert.ok(sim.lid >= LID_MIN && sim.lid <= LID_MAX, `${label}: the lid stays inside its limits`);
}

test('the sample starts as a cold, complete crystal resting on the floor', () => {
  const sim = createSim();
  assert.equal(N, 256);
  assert.ok(Math.abs(temperatureOf(sim) - T_MIN) < 1e-9, 'starts at the lowest temperature');
  assert.ok(Math.abs(2 * kineticEnergy(sim) / (3 * N - 3) - T_MIN) < 1e-9);
  let lowest = Infinity;
  for (let i = 0; i < N; i += 1) {
    lowest = Math.min(lowest, sim.pos[i * 3 + 1]);
    assert.ok(Math.abs(sim.pos[i * 3]) < HALF_WIDTH && Math.abs(sim.pos[i * 3 + 2]) < HALF_WIDTH, 'inside the side walls');
  }
  assert.ok(lowest >= WALL_CONTACT, 'above the floor');
  assert.ok(sim.potential / N < -5, 'bound as a close-packed solid');
});

test('a cold solid stays a solid: ordered, in place, at the set temperature', () => {
  const sim = createSim();
  sim.targetT = 0.1;
  run(sim, 12);
  checkFinite(sim, 'solid');
  assert.ok(Math.abs(temperatureOf(sim) - 0.1) < 0.02, `temperature holds near 0.1 (got ${temperatureOf(sim).toFixed(3)})`);
  const structure = analyzeStructure(sim, null);
  assert.ok(structure.isolatedFraction < 0.02, 'no gas');
  assert.ok(structure.mobileFraction < 0.1, 'particles vibrate about fixed places');
  assert.ok(structure.crystalFraction > 0.25, 'the interior keeps its twelve neighbors');
  // The horizontal drift is removed every step.
  let vx = 0, vz = 0;
  for (let i = 0; i < N; i += 1) { vx += sim.vel[i * 3]; vz += sim.vel[i * 3 + 2]; }
  assert.ok(Math.abs(vx / N) < 1e-9 && Math.abs(vz / N) < 1e-9, 'no sideways drift');
});

test('a hot sample becomes a gas that lifts the lid', () => {
  const sim = createSim();
  const coldLid = sim.lid;
  resetSim(sim, 1.6);
  run(sim, 30);
  checkFinite(sim, 'gas');
  assert.ok(Math.abs(temperatureOf(sim) - 1.6) < 0.25, `temperature holds near 1.6 (got ${temperatureOf(sim).toFixed(3)})`);
  assert.ok(sim.lid > coldLid + 3, `the lid rises as the sample boils (from ${coldLid.toFixed(2)} to ${sim.lid.toFixed(2)})`);
  const structure = analyzeStructure(sim, null);
  assert.ok(structure.crystalFraction < 0.02, 'no crystal is left');
  assert.ok(structure.isolatedFraction > 0.3, 'many particles are far from any neighbor');
});

test('bonds are reported as pairs of end points', () => {
  const sim = createSim();
  const buffer = new Float32Array(6 * 4000);
  const { bonds } = analyzeStructure(sim, buffer);
  // A face-centered cubic block of 256 has 12 neighbors inside and fewer on its faces.
  assert.ok(bonds > 1000 && bonds < 256 * 6 + 1, `a plausible number of bonds (${bonds})`);
  const dx = buffer[3] - buffer[0], dy = buffer[4] - buffer[1], dz = buffer[5] - buffer[2];
  const length = Math.hypot(dx, dy, dz);
  assert.ok(length > 1 && length < 1.35, `a bond is about one particle diameter long (${length.toFixed(3)})`);
});

test('the volume is the lump for a solid and the whole container for a gas', () => {
  const sim = createSim();
  const solid = analyzeStructure(sim, null);
  // 256 close-packed particles take about 256 units; the count adds a thin skin.
  assert.ok(solid.condensedVolume > 256 && solid.condensedVolume < 400, `the crystal's volume is plausible (${solid.condensedVolume.toFixed(0)})`);
  assert.equal(sampleVolume(sim, solid.condensedVolume, solid.isolatedFraction), solid.condensedVolume, 'a solid counts only its own volume');
  const container = BOX_WIDTH * BOX_WIDTH * sim.lid;
  assert.ok(solid.condensedVolume < 0.2 * container, 'the crystal is far narrower than the container');

  resetSim(sim, 1.33);
  run(sim, 60);
  const gas = analyzeStructure(sim, null);
  const volume = sampleVolume(sim, gas.condensedVolume, gas.isolatedFraction);
  assert.ok(Math.abs(volume - BOX_WIDTH * BOX_WIDTH * sim.lid) < 1e-6, 'a gas fills the space under the lid');
  assert.ok(volume > 15 * solid.condensedVolume, `the gas takes far more room than the solid (${(volume / solid.condensedVolume).toFixed(0)} times)`);
});

test('the gas is nearly as dense at the top of the container as at the bottom', () => {
  const sim = createSim();
  resetSim(sim, 1.33);
  run(sim, 60);
  let lower = 0, upper = 0;
  for (let k = 0; k < 400; k += 1) {
    run(sim, 0.2);
    for (let i = 0; i < N; i += 1) { if (sim.pos[i * 3 + 1] < sim.lid / 2) lower += 1; else upper += 1; }
  }
  assert.ok(lower / upper < 1.2, `gravity barely layers the gas (lower half holds ${(lower / upper).toFixed(2)} times the upper half)`);
});

test('the heater adds energy at a steady rate, and none when it is set to zero', () => {
  const sim = createSim();
  sim.targetT = 0.2;
  run(sim, 20);
  const energy = () => (kineticEnergy(sim) + sim.potential) / N;

  sim.heaterPower = 0;
  const start = energy();
  run(sim, 20);
  assert.ok(Math.abs(energy() - start) < 0.03, `at zero power the energy stays put (changed by ${(energy() - start).toFixed(3)})`);

  sim.heaterPower = 0.03;
  const before = energy();
  run(sim, 10);
  const gained = energy() - before;
  assert.ok(Math.abs(gained - 0.3) < 0.06, `ten time units at 0.03 add 0.3 per particle (added ${gained.toFixed(3)})`);

  sim.heaterPower = -0.03;
  run(sim, 10);
  assert.ok(Math.abs(energy() - before) < 0.06, `ten time units of cooling take it out again (left ${(energy() - before).toFixed(3)})`);

  resetSim(sim, 0.2);
  assert.equal(sim.heaterPower, null, 'a reset hands control back to the thermostat');
});

test('the heater warms the lump and leaves a lone particle to the collisions', () => {
  const sim = createSim();
  // Cold enough for nothing else to have left the lump.
  resetSim(sim, 0.3);
  run(sim, 10);
  analyzeStructure(sim, null);
  // Move one particle far from the lump and send it straight up: alone, it
  // gets no share of the heater's energy.
  let loner = 0;
  for (let i = 0; i < N; i += 1) if (sim.coordination[i] > sim.coordination[loner]) loner = i;
  sim.pos[loner * 3] = HALF_WIDTH - 1;
  sim.pos[loner * 3 + 1] = sim.lid - 2;
  sim.pos[loner * 3 + 2] = HALF_WIDTH - 1;
  sim.vel[loner * 3] = 0;
  sim.vel[loner * 3 + 1] = 1;
  sim.vel[loner * 3 + 2] = 0;
  // A step at zero power first, so the forces belong to the new positions.
  sim.heaterPower = 0;
  stepSim(sim, DT);
  const before = sim.vel[loner * 3 + 1];
  const lumpBefore = kineticEnergy(sim);
  // Then one at a power high enough to add 20 to the lump's kinetic energy,
  // far more than it trades with its potential energy in a step.
  sim.heaterPower = 20;
  stepSim(sim, DT);
  const change = sim.vel[loner * 3 + 1] - before;
  assert.ok(Math.abs(change) < 0.0005, `the lone particle is not heated (its speed changed by ${change.toFixed(5)})`);
  const gained = kineticEnergy(sim) - lumpBefore;
  assert.ok(gained > 15 && gained < 26, `the lump is (it gained ${gained.toFixed(1)} of ${(20 * N * DT).toFixed(1)})`);
});

test('the pair list keeps every pair in reach, whatever the particles do between updates', () => {
  // Checks the potential energy behind the forces against a count over all pairs, in a liquid, where neighbors change most.
  const sim = createSim();
  resetSim(sim, 0.6);
  const shift = 4 * (2.5 ** -12 - 2.5 ** -6);
  for (let k = 0; k < 40; k += 1) {
    run(sim, 0.25);
    let potential = 0;
    for (let i = 0; i < N; i += 1) {
      for (let j = i + 1; j < N; j += 1) {
        const dx = sim.pos[j * 3] - sim.pos[i * 3], dy = sim.pos[j * 3 + 1] - sim.pos[i * 3 + 1], dz = sim.pos[j * 3 + 2] - sim.pos[i * 3 + 2];
        const r2 = dx * dx + dy * dy + dz * dz;
        if (r2 < 6.25) potential += 4 * (Math.max(r2, 0.36) ** -6 - Math.max(r2, 0.36) ** -3) - shift;
      }
    }
    assert.ok(Math.abs(potential - sim.potential) < 1e-8, `potential energy ${sim.potential} against ${potential}`);
  }
});
