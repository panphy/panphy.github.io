// Hand-pose reading for the hand rules sim. Pure functions: MediaPipe landmarks in, a verdict out,
// so the poses can be tested without a camera (tests/gestures.test.mjs).
//
// Landmarks (MediaPipe hand model): 0 wrist; thumb 1–4; index 5–8; middle 9–12; ring 13–16; pinky 17–20,
// each finger from its knuckle (MCP) to its tip.
//
// Coordinates. MediaPipe's world landmarks are in meters, from the camera's point of view: x right, y down,
// z away from the camera, as in the raw (unmirrored) frame. The scene frame is the student's own view of
// their hand: x to their right, y up, z toward them. Both frames are right-handed, so a right hand stays a
// right hand and the physics keeps its sense:
//   front camera (facing the student):  scene = (−x, −y,  z)
//   rear camera (looking the same way):  scene = ( x, −y, −z)

export const RULES = {
  grip: { hand: 'right', pose: 'grip' },
  left: { hand: 'left', pose: 'fleming' },
  right: { hand: 'right', pose: 'fleming' }
};

// MediaPipe's Hand Landmarker labels the subject's own hand, unless the image it is given is mirrored. The page
// gives it raw camera frames (it mirrors only what it draws), so the label is used as it is. If a real hand is
// always called the other one, set this to true.
export const LABEL_SWAPPED = false;

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = length(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dist = (a, b) => length(sub(a, b));
const angleDeg = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(norm(a), norm(b))))) * 180 / Math.PI;

// The part of a that is at right angles to the unit vector b, as a unit vector. If a is along b, any
// direction at right angles to b will do.
export function orthogonal(a, b) {
  const rest = sub(a, scale(b, dot(a, b)));
  if (length(rest) > 1e-3 * (length(a) || 1)) return norm(rest);
  return norm(cross(b, Math.abs(b[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
}

export function toScene(worldLandmarks, mirrored) {
  return worldLandmarks.map(({ x, y, z }) => mirrored ? [-x, -y, z] : [x, -y, -z]);
}

export function handFromLabel(label) {
  const named = String(label).toLowerCase() === 'left' ? 'left' : 'right';
  if (!LABEL_SWAPPED) return named;
  return named === 'left' ? 'right' : 'left';
}

const FINGERS = { index: [5, 6, 7, 8], middle: [9, 10, 11, 12], ring: [13, 14, 15, 16], pinky: [17, 18, 19, 20] };

// How straight a chain of joints is: 1 when the joints are in a line, less as it bends.
function straightness(p, chain) {
  let path = 0;
  for (let i = 1; i < chain.length; i++) path += dist(p[chain[i]], p[chain[i - 1]]);
  return path ? dist(p[chain[chain.length - 1]], p[chain[0]]) / path : 0;
}

// A curled finger's tip comes back toward the wrist: compare its distance with the knuckle's.
function curled(p, chain) {
  return dist(p[chain[3]], p[0]) < 1.25 * dist(p[chain[0]], p[0]);
}

const THUMB_STRAIGHT = 0.82;
const FINGER_STRAIGHT = 0.82;
const MIN_ANGLE = 55;
const MAX_ANGLE = 125;

// The pose of one hand, from scene-frame points. Returns
//   { pose: 'fleming' | 'grip' | 'none', ok, reason, thumb, index, middle, across, chirality }
// thumb, index and middle are unit vectors along those fingers; palm runs from the wrist to the middle
// knuckle, at right angles to the wire in a grip (the line of the knuckles runs along it). chirality is +1 for the geometry of a right hand and −1 for a left hand in that pose.
export function readPose(p, pose) {
  const thumb = norm(sub(p[4], p[2]));
  const index = norm(sub(p[8], p[5]));
  const middle = norm(sub(p[12], p[9]));
  const palm = norm(sub(p[9], p[0]));
  const base = { thumb, index, middle, palm };

  const thumbOut = straightness(p, [2, 3, 4]) > THUMB_STRAIGHT;

  if (pose === 'fleming') {
    const chirality = Math.sign(dot(cross(thumb, index), middle)) || 1;
    const result = (ok, reason) => ({ ...base, pose, ok, reason, chirality });
    if (straightness(p, FINGERS.index) < FINGER_STRAIGHT) return result(false, 'straighten-index');
    if (!thumbOut) return result(false, 'straighten-thumb');
    if (straightness(p, FINGERS.middle) < FINGER_STRAIGHT - 0.06) return result(false, 'straighten-middle');
    const ti = angleDeg(thumb, index);
    const im = angleDeg(index, middle);
    const tm = angleDeg(thumb, middle);
    if (im < MIN_ANGLE || im > MAX_ANGLE) return result(false, 'middle-angle');
    if (ti < MIN_ANGLE || ti > MAX_ANGLE) return result(false, 'thumb-angle');
    if (tm < MIN_ANGLE || tm > MAX_ANGLE) return result(false, 'thumb-middle-angle');
    return result(true, 'ok');
  }

  // Grip: thumb out, fingers curled around an imagined wire. Seen from the thumb tip, a right hand's fingers
  // curl counterclockwise: each finger's first segment turns into its last about the thumb's direction.
  // Joint by joint, so no single bend passes half a turn.
  let turn = [0, 0, 0];
  for (const chain of [FINGERS.index, FINGERS.middle, FINGERS.ring]) {
    for (let i = 0; i < 2; i++) {
      turn = add(turn, cross(sub(p[chain[i + 1]], p[chain[i]]), sub(p[chain[i + 2]], p[chain[i + 1]])));
    }
  }
  const chirality = Math.sign(dot(turn, thumb)) || 1;
  const result = (ok, reason) => ({ ...base, pose, ok, reason, chirality });
  const curledCount = Object.values(FINGERS).filter(chain => curled(p, chain)).length;
  if (curledCount < 3) return result(false, 'curl-fingers');
  if (!thumbOut) return result(false, 'thumb-out');
  return result(true, 'ok');
}

// The arrows the scene draws for a rule, as unit vectors in the scene frame, worked out from the physics
// rather than copied from every finger, so they are always at right angles:
//   left (motor):       B along the first finger, I along the second (squared up to B), F = I × B
//   right (generator):  B along the first finger, v along the thumb (squared up to B), I = v × B
//   grip:               axis along the thumb (the current in a wire, the field inside a solenoid);
//                       across, at right angles to it, only fixes how the drawing turns about the axis
export function ruleFrame(rule, hand) {
  if (rule === 'grip') {
    const axis = hand.thumb;
    return { axis, across: orthogonal(hand.palm, axis) };
  }
  const B = hand.index;
  if (rule === 'left') {
    const I = orthogonal(hand.middle, B);
    return { B, I, F: cross(I, B) };
  }
  const v = orthogonal(hand.thumb, B);
  return { B, v, I: cross(v, B) };
}

// Directions in the scene frame named for the student: x right, y up, z toward them.
const DIRECTION_NAMES = [
  [[1, 0, 0], 'right'], [[-1, 0, 0], 'left'],
  [[0, 1, 0], 'up'], [[0, -1, 0], 'down'],
  [[0, 0, 1], 'out of the screen'], [[0, 0, -1], 'into the screen']
];

export function describeDirection(v) {
  const u = norm(v);
  const ranked = DIRECTION_NAMES.map(([axis, name]) => [dot(u, axis), name]).sort((a, b) => b[0] - a[0]);
  const [first, second] = ranked;
  if (first[0] > 0.85 || second[0] < 0.4) return first[1];
  return `${first[1]}, ${second[1]}`;
}
