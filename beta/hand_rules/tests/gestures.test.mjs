import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toScene, handFromLabel, readPose, ruleFrame, describeDirection, dot } from '../gestures.js';

// Hands are built in the scene frame (x to the student's right, y up, z toward them), in meters.
const along = (start, dir, steps) => {
  const points = [start];
  for (const step of steps) {
    const last = points[points.length - 1];
    points.push([last[0] + dir[0] * step, last[1] + dir[1] * step, last[2] + dir[2] * step]);
  }
  return points;
};

// A finger that leaves its knuckle along `out` and bends back toward the wrist along `back`.
const curledFinger = (mcp, out, back) => [
  mcp,
  [mcp[0] + out[0] * 0.035, mcp[1] + out[1] * 0.035, mcp[2] + out[2] * 0.035],
  [mcp[0] + out[0] * 0.04 + back[0] * 0.02, mcp[1] + out[1] * 0.04 + back[1] * 0.02, mcp[2] + out[2] * 0.04 + back[2] * 0.02],
  [mcp[0] + out[0] * 0.02 + back[0] * 0.035, mcp[1] + out[1] * 0.02 + back[1] * 0.035, mcp[2] + out[2] * 0.02 + back[2] * 0.035]
];

// Right hand, Fleming's pose: thumb up, first finger into the screen, second finger to the left.
function rightFleming({ middle = [-1, 0, 0], indexCurled = false } = {}) {
  const wrist = [0, 0, 0.09];
  const thumb = along([0.02, 0.005, 0.06], [0, 1, 0], [0.03, 0.03, 0.025]);
  const index = indexCurled
    ? curledFinger([0.0, 0.0, 0.0], [0, 0, -1], [0, 0, 1])
    : along([0, 0, 0], [0, 0, -1], [0.04, 0.025, 0.02]);
  const mid = along([-0.02, -0.005, 0.0], middle, [0.04, 0.03, 0.02]);
  const ring = curledFinger([-0.035, -0.01, 0.005], [0, 0, -1], [0, -0.4, 1]);
  const pinky = curledFinger([-0.05, -0.015, 0.01], [0, 0, -1], [0, -0.4, 1]);
  return [wrist, ...thumb, ...index, ...mid, ...ring, ...pinky];
}

// Right hand gripping a vertical wire through the origin, thumb up. The fingers wrap counterclockwise
// seen from above, at a radius of 2.5 cm, each from 0° to 300° about the wire.
function rightGrip() {
  const r = 0.025;
  const at = (deg, y) => { const t = deg * Math.PI / 180; return [r * Math.cos(t), y, -r * Math.sin(t)]; };
  const finger = (y) => [at(0, y), at(100, y), at(200, y), at(300, y)];
  const wrist = [0.12, -0.03, 0];
  const thumb = along([0.035, 0.01, -0.012], [0, 1, 0], [0.025, 0.03, 0.025]);
  return [wrist, ...thumb, ...finger(0), ...finger(-0.02), ...finger(-0.04), ...finger(-0.06)];
}

// The mirror image of a hand (x → −x) is the other hand.
const mirror = (points) => points.map(([x, y, z]) => [-x, y, z]);

// What MediaPipe would report for a hand in the scene frame, from each camera.
const fromFrontCamera = (points) => points.map(([x, y, z]) => ({ x: -x, y: -y, z }));
const fromRearCamera = (points) => points.map(([x, y, z]) => ({ x, y: -y, z: -z }));

const close = (a, b) => a.every((value, i) => Math.abs(value - b[i]) < 1e-12);

test('both cameras give back the scene frame', () => {
  const hand = rightFleming();
  assert.ok(toScene(fromFrontCamera(hand), true).every((p, i) => close(p, hand[i])));
  assert.ok(toScene(fromRearCamera(hand), false).every((p, i) => close(p, hand[i])));
});

test('the MediaPipe label names the subject’s own hand in a raw frame', () => {
  assert.equal(handFromLabel('Left'), 'left');
  assert.equal(handFromLabel('Right'), 'right');
});

test('a right hand in Fleming’s pose reads as right-handed', () => {
  const pose = readPose(rightFleming(), 'fleming');
  assert.equal(pose.ok, true);
  assert.equal(pose.chirality, 1);
});

test('a left hand in Fleming’s pose reads as left-handed', () => {
  const pose = readPose(mirror(rightFleming()), 'fleming');
  assert.equal(pose.ok, true);
  assert.equal(pose.chirality, -1);
});

test('Fleming’s pose needs the second finger at about 90° to the first', () => {
  const pose = readPose(rightFleming({ middle: [0, 0, -1] }), 'fleming');
  assert.equal(pose.ok, false);
  assert.equal(pose.reason, 'middle-angle');
});

test('Fleming’s pose needs a straight first finger', () => {
  const pose = readPose(rightFleming({ indexCurled: true }), 'fleming');
  assert.equal(pose.ok, false);
  assert.equal(pose.reason, 'straighten-index');
});

test('a right fist with the thumb out is a right-hand grip', () => {
  const pose = readPose(rightGrip(), 'grip');
  assert.equal(pose.ok, true);
  assert.equal(pose.chirality, 1);
  assert.ok(dot(pose.thumb, [0, 1, 0]) > 0.99);
});

test('a left fist curls the other way', () => {
  const pose = readPose(mirror(rightGrip()), 'grip');
  assert.equal(pose.ok, true);
  assert.equal(pose.chirality, -1);
});

test('an open hand is not a grip', () => {
  const pose = readPose(rightFleming(), 'grip');
  assert.equal(pose.ok, false);
  assert.equal(pose.reason, 'curl-fingers');
});

test('the left-hand rule’s force comes out along a left thumb', () => {
  const hand = readPose(mirror(rightFleming()), 'fleming');
  const { F, B, I } = ruleFrame('left', hand);
  assert.ok(dot(F, hand.thumb) > 0.99);
  assert.ok(Math.abs(dot(B, I)) < 1e-9);
});

test('the right-hand rule’s induced current comes out along a right second finger', () => {
  const hand = readPose(rightFleming(), 'fleming');
  const { I } = ruleFrame('right', hand);
  assert.ok(dot(I, hand.middle) > 0.99);
});

test('a wrong hand gives the opposite force', () => {
  const hand = readPose(rightFleming(), 'fleming');
  assert.ok(dot(ruleFrame('left', hand).F, hand.thumb) < -0.99);
});

test('directions are named from the student’s point of view', () => {
  assert.equal(describeDirection([0, 0, -1]), 'into the screen');
  assert.equal(describeDirection([0, 2, 0]), 'up');
  assert.equal(describeDirection([1, 1, 0]), 'right, up');
});

test('a grip’s frame stays square when the knuckles line up with the thumb', () => {
  const hand = readPose(rightGrip(), 'grip');
  const { axis, across } = ruleFrame('grip', hand);
  assert.ok(Math.abs(dot(axis, across)) < 1e-9);
  assert.ok(Math.abs(Math.hypot(...across) - 1) < 1e-9);
});
