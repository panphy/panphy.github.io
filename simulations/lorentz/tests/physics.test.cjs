const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../physics.js');
const { DEFAULT_SHOW, SCENARIOS } = require('../scenarios.js');

const close = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not within ${tolerance} of ${expected}`);

test('gamma is 1 at rest and 1.25 at 0.6c', () => {
  close(P.gammaOf(0), 1, 1e-12, 'v = 0');
  close(P.gammaOf(0.6), 1.25, 1e-12, 'v = 0.6');
  close(P.gammaOf(-0.6), 1.25, 1e-12, 'v = -0.6');
});

test('a boost and the opposite boost give back the event', () => {
  for (const v of [-0.9, -0.3, 0.45, 0.95]) {
    const event = { x: 1.7, t: -2.4 };
    const back = P.boost(P.boost(event, v), -v);
    close(back.x, event.x, 1e-12, `x after ±${v}`);
    close(back.t, event.t, 1e-12, `t after ±${v}`);
    assert.deepEqual(P.frameToS(event, 0), event);
  }
});

test('the interval and the light cone are the same in every frame', () => {
  const a = { x: -1, t: 0.5 };
  const b = { x: 2.2, t: 3.1 };
  for (const v of [-0.8, 0.2, 0.7]) {
    const m = P.pairMeasure(a, b, v);
    close(m.dtp * m.dtp - m.dxp * m.dxp, m.s2, 1e-9, `s² at v = ${v}`);
    const light = P.boost({ x: 3, t: 3 }, v);
    close(light.x, light.t, 1e-12, `light ray at v = ${v}`);
  }
});

test('velocity addition never reaches c and keeps light at c', () => {
  close(P.velocityInFrame(0.8, 0.6), 0.2 / 0.52, 1e-12, 'u = 0.8, v = 0.6');
  close(P.velocityInFrame(0.9, 0.9), 0, 1e-12, 'riding along');
  close(P.velocityInFrame(1, 0.7), 1, 1e-12, 'light');
  for (const u of [-0.95, 0.95]) {
    for (const v of [-0.95, 0.95]) assert.ok(Math.abs(P.velocityInFrame(u, v)) < 1, `u = ${u}, v = ${v}`);
  }
});

test('pairs are classified, and only spacelike pairs can change order', () => {
  const origin = { x: 0, t: 0 };
  assert.equal(P.pairMeasure(origin, { x: 1, t: 3 }, 0.6).kind, 'timelike');
  assert.equal(P.pairMeasure(origin, { x: 2, t: 2 }, 0.6).kind, 'lightlike');
  assert.equal(P.pairMeasure(origin, { x: 3, t: 1 }, 0.6).kind, 'spacelike');
  assert.equal(P.pairMeasure(origin, { x: 3, t: 1 }, 0.6).orderReverses, true);
  for (const v of [-0.95, 0.5, 0.95]) {
    assert.equal(P.pairMeasure(origin, { x: 1, t: 3 }, v).orderReverses, false, `timelike at v = ${v}`);
  }
});

test('a clock ticks its proper time, which every frame agrees on', () => {
  for (const u of [-0.7, 0, 0.6]) {
    const tick = P.clockTick(u, 3);
    close(Math.sqrt(tick.t * tick.t - tick.x * tick.x), 3, 1e-12, `proper time at u = ${u}`);
    close(P.boost(tick, u).t, 3, 1e-12, `the clock's own time at u = ${u}`);
    close(P.boost(tick, u).x, 0, 1e-12, `the clock stays put in its own frame at u = ${u}`);
  }
});

test('a rod at rest in S′ measures L0 / γ in S and L0 in S′', () => {
  const L0 = 2;
  const v = 0.6;
  for (const T of [0, 1, -2.5]) {
    const rod = P.rodMeasures(L0, v, T);
    close(rod.L, 1.6, 1e-12, 'L');
    // S: both ends at t = T, L apart, and on the end worldlines x′ = 0 and x′ = L0
    assert.equal(rod.inS.from.t, T);
    assert.equal(rod.inS.to.t, T);
    close(rod.inS.to.x - rod.inS.from.x, 1.6, 1e-12, 'length in S');
    close(P.boost(rod.inS.from, v).x, 0, 1e-12, 'rear end');
    close(P.boost(rod.inS.to, v).x, L0, 1e-12, 'front end');
    // S′: both ends at t′ = T, L0 apart
    const from = P.boost(rod.inSp.from, v);
    const to = P.boost(rod.inSp.to, v);
    close(from.t, T, 1e-12, 'rear end at t′ = T');
    close(to.t, T, 1e-12, 'front end at t′ = T');
    close(to.x - from.x, L0, 1e-12, 'length in S′');
  }
});

test('scenarios set up what their questions describe', () => {
  for (const [key, scenario] of Object.entries(SCENARIOS)) {
    assert.ok(scenario.prompt, `${key} has a prompt`);
    assert.ok(Math.abs(scenario.v) <= P.SPEED_LIMIT, `${key} v`);
    for (const name of Object.keys(scenario.show || {})) assert.ok(name in DEFAULT_SHOW, `${key} shows ${name}`);
    for (const i of scenario.select || []) assert.ok(scenario.events[i], `${key} selects event ${i}`);
  }

  // Time dilation: B is the clock's third tick, so Δt′ = 3 and Δt = γ · 3
  const td = SCENARIOS['time-dilation'];
  const [a, b] = td.events.map(([x, t]) => ({ x, t }));
  const tick = P.clockTick(td.clock, 3);
  close(b.x, tick.x, 1e-12, 'B on the clock');
  close(b.t, tick.t, 1e-12, 'B on the clock');
  const m = P.pairMeasure(a, b, td.v);
  close(m.dtp, 3, 1e-12, 'Δt′');
  close(m.dt, 3 * P.gammaOf(td.v), 1e-12, 'Δt');

  // Simultaneity: A and B share t but not t′
  const sim = SCENARIOS.simultaneity;
  const pair = P.pairMeasure(...sim.events.map(([x, t]) => ({ x, t })), sim.v);
  assert.equal(pair.dt, 0);
  assert.ok(Math.abs(pair.dtp) > 1);

  // Causality: the selected pair is spacelike and changes order
  const cause = SCENARIOS.causality;
  const selected = cause.select.map(i => ({ x: cause.events[i][0], t: cause.events[i][1] }));
  assert.equal(P.pairMeasure(selected[0], selected[1], cause.v).orderReverses, true);
});

test('free exploration opens on one event off the light lines, in S', () => {
  const free = SCENARIOS.free;
  assert.equal(free.events.length, 1);
  const [[x, t]] = free.events;
  assert.notEqual(Math.abs(x), Math.abs(t));
  assert.equal(free.show.axes, 'S');
});

test('every guide belongs to a scenario and every step says something', () => {
  const { GUIDES } = require('../guides.js');
  for (const [key, guide] of Object.entries(GUIDES)) {
    assert.ok(SCENARIOS[key], `${key} is a scenario`);
    assert.ok(guide.title && guide.steps.length, `${key} has steps`);
    for (const step of guide.steps) {
      assert.ok(step.title && step.spotlight.length && step.points.length, `${key}: ${step.title}`);
      for (const point of step.points) assert.ok(point.text, `${key}: ${step.title} point`);
      if (step.try) assert.equal(typeof step.try.isDone, 'function', `${key}: ${step.title} try`);
    }
  }
});

test('a speed below c never reads as 1.00c', () => {
  // 0.95c seen from a frame moving the other way at 0.95c: 1.9 / 1.9025
  assert.equal(P.speedText(P.velocityInFrame(0.95, -0.95)), '0.999');
  assert.equal(P.speedText(P.velocityInFrame(-0.95, 0.95)), '-0.999');
  assert.equal(P.speedText(0.385), '0.39');
  for (let i = -95; i <= 95; i++) {
    for (let j = -95; j <= 95; j++) {
      const w = P.velocityInFrame(i / 100, j / 100);
      assert.ok(Math.abs(Number(P.speedText(w))) < 1, `u = ${i / 100}, v = ${j / 100}`);
    }
  }
});

test('a lightlike pair has no proper time', () => {
  const pair = P.pairMeasure({ x: 0, t: 0 }, { x: 0.005, t: 0.01 }, 0.6);
  assert.equal(pair.kind, 'lightlike');
  assert.equal(pair.proper, 0);
});
