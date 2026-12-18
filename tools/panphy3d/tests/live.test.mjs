import assert from 'node:assert/strict';
import test from 'node:test';
import { SLOW_STEP_MS, createLiveSteps, previewsDrag } from '../js/live.js';

// A kernel whose answers arrive only when a test says so.
function fakeKernel({ resolve = (v) => v } = {}) {
  const calls = [];
  const log = [];
  let clock = 0;
  const hooks = {
    resolve: async (v) => resolve(v),
    compute: (value) => new Promise((ok, fail) => calls.push({ value, ok, fail })),
    apply: (value, result) => log.push(['apply', value, result]),
    same: (value, had) => log.push(['same', value, had]),
    discard: (result) => log.push(['discard', result]),
    fail: (error, value, had) => (log.push(['fail', error.message, value, had]), undefined),
    checked: (value, error) => log.push(['checked', value, error ? error.message : null]),
    busy: () => (log.push(['busy']), () => log.push(['idle'])),
    now: () => clock
  };
  const tick = () => new Promise((r) => setImmediate(r));
  return {
    hooks, calls, log, tick,
    advance: (ms) => { clock += ms; },
    // Answer the oldest open call and let the loop move on.
    async answer(result = `mesh${calls[0].value}`) {
      calls.shift().ok(result);
      await tick();
    }
  };
}

test('requests made while the kernel works are coalesced to the newest', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(1);
  await k.tick();
  steps.request(2);
  steps.request(3);
  assert.equal(k.calls.length, 1);
  await k.answer();
  assert.deepEqual(k.calls.map((c) => c.value), [3]);
  await k.answer();
  await steps.idle();
  assert.deepEqual(k.log, [['busy'], ['apply', 1, 'mesh1'], ['apply', 3, 'mesh3'], ['idle']]);
  assert.equal(steps.value, 3);
  assert.equal(steps.busy, false);
});

test('a release while a cut is running builds what the preview shows, then idles', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(1);
  await k.tick();
  steps.drag(4);
  steps.drag(5);
  const released = steps.release();
  assert.equal(steps.preview, 5, 'the preview stays on screen until its replacement is ready');
  // The answer for 1 is older than the preview: thrown away, not shown.
  await k.answer();
  assert.deepEqual(k.calls.map((c) => c.value), [5]);
  await k.answer();
  await released;
  assert.deepEqual(k.log.filter(([kind]) => kind !== 'busy' && kind !== 'idle'), [['discard', 'mesh1'], ['apply', 5, 'mesh5']]);
  assert.equal(steps.preview, null);
  assert.equal(steps.value, 5);
});

test('a drag that starts after a request supersedes its answer', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(2);
  await k.tick();
  steps.drag(3);
  await k.answer();
  await steps.idle();
  assert.deepEqual(k.log, [['busy'], ['discard', 'mesh2'], ['idle']]);
  assert.equal(steps.value, 0);
  assert.equal(steps.preview, 3);
});

test('closing mid-cut (Escape, another selection) shows nothing that arrives later', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.drag(6);
  steps.release();
  await k.tick();
  steps.close();
  assert.equal(steps.preview, null);
  await k.answer();
  await steps.idle();
  assert.deepEqual(k.log, [['busy'], ['discard', 'mesh6'], ['idle']]);
  steps.request(7);
  assert.equal(k.calls.length, 0, 'a closed operation asks for nothing more');
});

test('a failure after close is not reported', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(2);
  await k.tick();
  steps.close();
  k.calls.shift().fail(new Error('EMPTY'));
  await steps.idle();
  assert.deepEqual(k.log, [['busy'], ['idle']]);
});

test('a release that lands on the shown value only drops the preview', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(2);
  await k.tick();
  await k.answer();
  steps.drag(2);
  await steps.release();
  assert.deepEqual(k.log.slice(-3), [['busy'], ['same', 2, true], ['idle']]);
  assert.equal(k.calls.length, 0);
});

test('a wall measurement that fails is reported before any cut runs', async () => {
  const k = fakeKernel({ resolve: (v) => { if (v < 0) throw new Error('MEASURE'); return v; } });
  const steps = createLiveSteps(k.hooks);
  steps.drag(-2);
  await steps.release();
  assert.equal(k.calls.length, 0);
  assert.deepEqual(k.log, [['busy'], ['fail', 'MEASURE', -2, true], ['idle']]);
  assert.equal(steps.failed, true);
  assert.equal(steps.preview, null);
});

test('a request made while the wall is measured replaces the measured one', async () => {
  let measured;
  const wall = new Promise((r) => { measured = r; });
  const k = fakeKernel();
  k.hooks.resolve = async (v) => { await wall; return v; };
  const steps = createLiveSteps(k.hooks);
  steps.request(-1);
  await k.tick();
  steps.request(-2);
  measured();
  await k.tick();
  assert.deepEqual(k.calls.map((c) => c.value), [-2]);
  await k.answer();
  await steps.idle();
  assert.equal(steps.value, -2);
});

test('a failed push through is tried again at the value fail offers', async () => {
  const k = fakeKernel();
  let tries = 0;
  k.hooks.fail = (error, value) => (k.log.push(['fail', error.message, value]), tries++ ? undefined : -1);
  const steps = createLiveSteps(k.hooks);
  steps.request(-9);
  await k.tick();
  k.calls.shift().fail(new Error('EMPTY'));
  await k.tick();
  assert.deepEqual(k.calls.map((c) => c.value), [-1]);
  await k.answer();
  await steps.idle();
  assert.equal(steps.value, -1);
  assert.equal(steps.failed, false);
});

test('a slow kernel step marks the operation slow; a quick one does not', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(1);
  await k.tick();
  k.advance(SLOW_STEP_MS - 1);
  await k.answer();
  assert.equal(steps.slow, false);
  steps.request(2);
  await k.tick();
  k.advance(SLOW_STEP_MS + 1);
  await k.answer();
  await steps.idle();
  assert.equal(steps.slow, true);
  assert.equal(createLiveSteps(k.hooks, { slow: true }).slow, true);
});

test('going back to zero asks the kernel nothing and applies no result', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(3);
  await k.tick();
  await k.answer();
  steps.request(0);
  await steps.idle();
  assert.equal(k.calls.length, 0);
  assert.deepEqual(k.log.at(-2), ['apply', 0, null]);
  assert.equal(steps.value, 0);
});

test('a cancelled drag goes back to where it started, not to the preview', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.drag(5);
  steps.request(0);
  const done = steps.release();
  await k.tick();
  assert.equal(k.calls.length, 0);
  await done;
  assert.equal(steps.value, 0);
  assert.equal(steps.preview, null);
  assert.deepEqual(k.log, [['busy'], ['same', 0, true], ['idle']]);
});

test('a request made as the last step is applied still runs', async () => {
  const k = fakeKernel();
  let once = true;
  const steps = createLiveSteps({
    ...k.hooks,
    apply(value, result) {
      k.log.push(['apply', value, result]);
      if (once) queueMicrotask(() => steps.request(9));
      once = false;
    }
  });
  steps.request(1);
  await k.tick();
  await k.answer();
  await k.tick();
  assert.deepEqual(k.calls.map((c) => c.value), [9]);
  const done = steps.idle();
  await k.answer();
  await done;
  assert.equal(steps.value, 9);
});

test('which drags preview: a slow operation, a rod end pulled out, never a leaning drawing or twisted face', () => {
  assert.equal(previewsDrag({ kind: 'pull', slow: false }, 3), false);
  assert.equal(previewsDrag({ kind: 'pull', slow: true }, -3), true);
  assert.equal(previewsDrag({ kind: 'pull', slow: false, cap: true }, 3), true);
  assert.equal(previewsDrag({ kind: 'pull', slow: false, cap: true }, -3), false);
  // A twisted face does not go straight, so a prism cannot show it.
  assert.equal(previewsDrag({ kind: 'pull', slow: true, twist: 30 }, 3), false);
  assert.equal(previewsDrag({ kind: 'extrude', slow: true }, 5), true);
  assert.equal(previewsDrag({ kind: 'extrude', slow: true, taper: 10 }, 5), false);
  assert.equal(previewsDrag({ kind: 'extrude', slow: true, twist: 90 }, 5), false);
  assert.equal(previewsDrag({ kind: 'extrude', slow: false }, 5), false);
  assert.equal(previewsDrag({ kind: 'fillet', slow: true }, 1), true);
  // Moved corners preview once slow, as the rest do.
  assert.equal(previewsDrag({ kind: 'corners', slow: true }, 3), true);
  assert.equal(previewsDrag({ kind: 'corners', slow: false }, 3), false);
  assert.equal(previewsDrag({ kind: 'fillet', slow: false }, 1), false);
});

test('a changed profile rebuilds at the same height and keeps the last successful value on failure', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(5);
  await k.tick();
  await k.answer();
  steps.request(5, true);
  await k.tick();
  k.calls.shift().fail(new Error('NO_DOME_TOP'));
  await steps.idle();
  assert.equal(steps.value, 5);
  assert.equal(steps.failed, true);
  steps.request(5, true);
  await k.tick();
  await k.answer('new profile');
  assert.deepEqual(k.log.filter(([kind]) => kind === 'apply'), [['apply', 5, 'mesh5'], ['apply', 5, 'new profile']]);
});

test('a check of a preview reports the refusal, and a release on it fails without asking again', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks, { slow: true });
  steps.drag(9);
  steps.check(9);
  steps.check(9);
  assert.equal(k.calls.length, 1, 'one check at a time');
  k.calls.shift().fail(new Error('ROUND_TOO_LARGE'));
  await k.tick();
  await k.tick();
  assert.deepEqual(k.log, [['checked', 9, 'ROUND_TOO_LARGE']]);
  await steps.release();
  assert.equal(k.calls.length, 0, 'the refusal checked is not asked for again');
  assert.equal(steps.failed, true);
  assert.deepEqual(k.log.filter(([kind]) => kind === 'fail'), [['fail', 'ROUND_TOO_LARGE', 9, true]]);
});

test('a release on the value checked uses its build; a release elsewhere throws it away', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks, { slow: true });
  steps.drag(4);
  steps.check(4);
  const released = steps.release(); // while the check is still being built
  await k.answer('built4');
  await released;
  assert.equal(k.calls.length, 0, 'built once');
  assert.deepEqual(k.log.filter(([kind]) => kind === 'apply'), [['apply', 4, 'built4']]);

  const other = fakeKernel();
  const later = createLiveSteps(other.hooks, { slow: true });
  later.drag(4);
  later.check(4);
  await other.answer('built4');
  later.drag(6);
  const done = later.release();
  await other.tick();
  assert.deepEqual(other.calls.map((c) => c.value), [6]);
  await other.answer();
  await done;
  assert.deepEqual(other.log.filter(([kind]) => kind !== 'busy' && kind !== 'idle'), [['checked', 4, null], ['discard', 'built4'], ['apply', 6, 'mesh6']]);
});

test('a rebuild or a close throws away a check made before it', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks, { slow: true });
  steps.drag(3);
  steps.check(3);
  await k.answer('old3');
  steps.request(3, true);
  await k.tick();
  assert.deepEqual(k.calls.map((c) => c.value), [3], 'built again with what changed');
  await k.answer('new3');
  await steps.idle();
  steps.drag(5);
  steps.check(5);
  steps.close();
  await k.answer('late5');
  assert.deepEqual(k.log.filter(([kind]) => kind === 'discard' || kind === 'apply' || kind === 'checked'),
    [['checked', 3, null], ['discard', 'old3'], ['apply', 3, 'new3'], ['discard', 'late5']]);
});

test('a rebuild may take a check made after the change, and forget throws one away', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks, { slow: true });
  steps.request(4);
  await k.tick();
  await k.answer();
  // A dome's top moves: what was built is checked again from the new top.
  steps.forget();
  steps.check(4);
  assert.equal(steps.checking, true);
  await k.answer('top A');
  steps.forget();
  steps.check(4);
  await k.answer('top B');
  steps.request(4, true, true);
  await steps.idle();
  assert.equal(k.calls.length, 0, 'the check of the new top is the build');
  assert.deepEqual(k.log.filter(([kind]) => kind === 'apply' || kind === 'discard'),
    [['apply', 4, 'mesh4'], ['discard', 'top A'], ['apply', 4, 'top B']]);
});

test('a release just after a rebuild that takes a check keeps the check for it', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks, { slow: true });
  steps.request(4);
  await k.tick();
  await k.answer();
  steps.forget();
  steps.check(4);
  await k.answer('new top');
  steps.request(4, true, true);
  await steps.release();
  assert.equal(k.calls.length, 0);
  assert.deepEqual(k.log.filter(([kind]) => kind === 'apply').at(-1), ['apply', 4, 'new top']);
});

test('a refusal of a request a newer one has replaced is not reported', async () => {
  const k = fakeKernel();
  const steps = createLiveSteps(k.hooks);
  steps.request(9);
  await k.tick();
  // The drag has moved on to a value that works before the kernel refuses the old one.
  steps.request(4);
  k.calls.shift().fail(new Error('CORNER_FOLD'));
  await k.tick();
  assert.deepEqual(k.calls.map((c) => c.value), [4]);
  await k.answer();
  await steps.idle();
  assert.deepEqual(k.log.filter(([kind]) => kind !== 'busy' && kind !== 'idle'), [['apply', 4, 'mesh4']]);
  assert.equal(steps.failed, false);
  // With nothing asked after it, a refusal is reported as before.
  steps.request(9);
  await k.tick();
  k.calls.shift().fail(new Error('CORNER_FOLD'));
  await steps.idle();
  assert.deepEqual(k.log.at(-2), ['fail', 'CORNER_FOLD', 9, false]);
  assert.equal(steps.failed, true);
});
