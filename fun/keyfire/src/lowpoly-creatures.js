// lowpoly-creatures.js — faceted, flat-shaded monsters. Each is a handful of simple
// solids on pivots, plus an animate(seconds, enemy) function that moves the pivots.
import * as THREE from 'three';
import { roundSides, polyDetail } from './detail.js?v=62';

const BONE = 0xf3e6c8;

function tone(hex, factor) {
  return new THREE.Color(hex).multiplyScalar(factor).getHex();
}

function mix(hexA, hexB, amount) {
  return new THREE.Color(hexA).lerp(new THREE.Color(hexB), amount).getHex();
}

function pivot(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

// A cut stone, leaf or plate with an authored outline. Both sides taper from the
// rim to a ridge, so even a thin piece keeps its facets when it turns in profile.
function cutFacet(outline, ridge = [0, 0, 0.55]) {
  const vertices = [];
  const clockwise = THREE.ShapeUtils.isClockWise(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const points = clockwise ? outline.slice().reverse() : outline;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    vertices.push(...a, 0, ...b, 0, ...ridge, ...b, 0, ...a, 0, ridge[0], ridge[1], -ridge[2] * 0.55);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const LEAF = [[0, -1], [-0.62, -0.14], [-0.56, 0.6], [-0.14, 0.94], [0.24, 1.12], [0.64, 0.25], [0.48, -0.38]];
const SCUTE = [[0, -1], [-0.91, -0.15], [-1, 0.53], [-0.55, 0.88], [0.58, 0.8], [1, 0.38], [0.8, -0.3]];

// kit: { mesh(geometry, material), mat(color, options), glow(color, intensity) }, supplied
// by enemy-meshes.js so that shadows and stun tinting work as for every other monster.
function builder(kit) {
  const place = (parent, geometry, material, [x, y, z], scale = null, rotation = null) => {
    const mesh = kit.mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    parent.add(mesh);
    return mesh;
  };
  // The builders below name coarse shapes; these raise the facet count of everything
  // round by one step. Three- and four-sided shapes are deliberate (spikes, flat limbs,
  // plates) and stay as written, as do the crystal-like octahedra and dodecahedra.
  const rounder = (sides) => roundSides(sides);
  return {
    place,
    ico: (radius, detail = 0) => new THREE.IcosahedronGeometry(radius, polyDetail(detail + 1)),
    octa: (radius) => new THREE.OctahedronGeometry(radius, 0),
    cone: (radius, height, sides = 4) => new THREE.ConeGeometry(radius, height, rounder(sides)),
    cylinder: (top, bottom, height, sides = 5) => new THREE.CylinderGeometry(top, bottom, height, rounder(sides)),
    box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
    dodeca: (radius) => new THREE.DodecahedronGeometry(radius, 0),
    ring: (radius, tube, sides = 8) => new THREE.TorusGeometry(radius, tube, roundSides(6, 1, 1.5), rounder(sides)),
  };
}

// Mudlug — a squat toad goblin: wide flat head, scowling brow, fangs, pointed ears. It hops
// along, and strikes with a leap, its jaws wide and its tongue out.
function buildMudlug(type, kit) {
  const b = bossBuilder(kit);
  const body = kit.mat(type.body);
  const bodyDark = kit.mat(tone(type.body, 0.66));
  const belly = kit.mat(type.trim);
  const bellyLight = kit.mat(mix(type.trim, 0xffffff, 0.25));
  const wart = kit.mat(mix(type.body, 0x7d8f3a, 0.55));
  const dark = kit.mat(0x2a1512);
  const pink = kit.mat(0xd0676a);
  const bone = kit.mat(BONE);
  const eyeGlow = kit.glow(type.eye, 1.5);
  const group = new THREE.Group();
  const SHIN = 0.31;
  const SQUAT = 1.12;
  const SOLE = 0.06;
  const hipHeight = (bend) => SOLE + 2 * SHIN * Math.cos(bend);
  // The ground covered by a hop, in world units, and the share of it spent on the ground.
  const HOP = 1.35;
  const GROUNDED = 0.4;

  // It pivots at the hips, at the back.
  const hips = pivot(group, 0, hipHeight(SQUAT), -0.24);
  const torso = pivot(hips, 0, 0, 0);
  b.place(torso, b.ico(0.62, 1), body, [0, 0.19, 0.2], [1.15, 0.74, 1]);
  b.place(torso, b.ico(0.5, 1), belly, [0, 0.1, 0.53], [1, 0.62, 0.7]);
  for (const [x, y, z, size] of [[-0.42, 0.5, 0.02, 0.1], [-0.2, 0.62, 0.14, 0.12], [0.24, 0.6, -0.04, 0.13], [0.47, 0.44, 0.16, 0.1], [0.03, 0.55, -0.22, 0.1], [-0.33, 0.44, -0.24, 0.08]]) {
    b.place(torso, b.dodeca(size), wart, [x, y, z], [1.1, 0.75, 1.1]);
  }
  for (const side of [-1, 1]) {
    b.place(torso, cutFacet(LEAF), bodyDark, [side * 0.29, 0.52, 0.02], [0.39, 0.48, 0.41], [-0.9, 0, -side * 0.46]);
  }

  const head = pivot(hips, 0, 0.47, 0.42);
  b.place(head, b.ico(0.5, 1), body, [0, 0.04, 0], [1.2, 0.6, 0.95]);
  b.place(head, b.ico(0.5, 1), dark, [0, -0.08, 0.03], [1.12, 0.18, 0.9]);
  const jaw = pivot(head, 0, -0.08, -0.22);
  b.place(jaw, b.ico(0.47, 1), bellyLight, [0, -0.12, 0.25], [1.16, 0.3, 0.92]);
  b.place(jaw, b.ico(0.42, 1), dark, [0, -0.045, 0.27], [1.1, 0.16, 0.9]);
  const tongue = pivot(jaw, 0, -0.01, 0.16);
  b.place(tongue, b.box(0.2, 0.05, 0.42), pink, [0, 0.02, 0.2]);
  b.place(tongue, b.ico(0.13, 0), pink, [0, 0.02, 0.42], [1, 0.45, 1]);
  for (const side of [-1, 1]) {
    b.spike(jaw, bone, [side * 0.3, 0, 0.55], [side * 0.15, 1, 0.1], 0.18, 0.05);
    const fin = cutFacet([[0,-0.16],[0.4,-0.26],[0.35,-0.07],[0.62,0.08],[0.39,0.14],[0.56,0.4],[0.13,0.31],[0,0.16]], [0.18,0.07,0.12]);
    b.place(head, fin, belly, [side * 0.37, 0, 0.09], [side, 1, 1], [0, side * 0.32, 0]);
  }
  const eyes = pivot(head, 0, 0.27, 0);
  const brows = [];
  for (const side of [-1, 1]) {
    b.place(head, b.ico(0.2, 0), body, [side * 0.3, 0.26, 0.16]);
    b.place(eyes, b.ico(0.13, 0), eyeGlow, [side * 0.3, 0, 0.3]);
    b.place(eyes, b.octa(0.055), dark, [side * 0.28, -0.01, 0.42]);
    const brow = pivot(head, side * 0.31, 0.385, 0.27);
    b.place(brow, b.box(0.36, 0.08, 0.24), bodyDark, [0, 0, 0], null, [0.25, 0, side * 0.25]);
    brows.push({ brow, side });
    b.place(head, b.cone(0.11, 0.36, 4), belly, [side * 0.66, 0.14, -0.02], null, [0, 0, side * -1.15]);
    b.place(head, b.cone(0.05, 0.17, 4), bone, [side * 0.2, -0.05, 0.43], null, [Math.PI, 0, 0]);
    b.place(head, b.octa(0.03), dark, [side * 0.07, 0.1, 0.47]);
  }
  const throat = pivot(hips, 0, 0.16, 0.76);
  b.place(throat, b.ico(0.19, 1), bellyLight, [0, 0, 0]);

  const legs = [];
  const arms = [];
  for (const side of [-1, 1]) {
    const thigh = pivot(hips, side * 0.56, 0, 0);
    b.place(thigh, b.ico(0.22, 0), bodyDark, [0, -SHIN / 2, 0], [0.85, 1.2, 1.1]);
    const knee = pivot(thigh, 0, -SHIN, 0);
    b.place(knee, b.cylinder(0.11, 0.08, SHIN + 0.08, 5), body, [0, -SHIN / 2, 0]);
    const foot = pivot(knee, 0, -SHIN, 0);
    b.place(foot, b.cylinder(0.06, 0.2, 0.5, 4), belly, [side * 0.04, -0.01, 0.2], [1, 1, 0.4], [Math.PI / 2, 0, 0]);
    for (const toe of [-1, 0, 1]) b.spike(foot, belly, [toe * 0.1, -0.02, 0.38], [toe * 0.35, 0, 1], 0.16, 0.05);
    legs.push({ thigh, knee, foot, side });
    const arm = pivot(hips, side * 0.5, 0.12, 0.58);
    b.place(arm, b.cylinder(0.08, 0.1, 0.36, 5), body, [0, -0.15, 0]);
    b.place(arm, b.cylinder(0.04, 0.15, 0.3, 4), belly, [0, -0.36, 0.1], [1, 1, 0.4], [Math.PI / 2, 0, 0]);
    arms.push({ arm, side });
  }

  group.userData.acts = true;
  group.userData.pieces = bodyPieces(group);
  const pacer = gaitClock();
  group.userData.animate = (seconds, enemy) => {
    const phase = enemy.phase || 0;
    const { gait, windup, strike, cast, flinch, landing, airborne } = pacer(seconds, enemy);
    const cycle = ((((enemy.walked || 0) / HOP + phase * 0.16) % 1) + 1) % 1;
    const flight = cycle < GROUNDED ? 0 : (cycle - GROUNDED) / (1 - GROUNDED);
    const push = cycle < GROUNDED ? cycle / GROUNDED : 1;
    // On the ground it stays where it landed; in the air it makes up the distance.
    const slip = HOP * GROUNDED / type.scale;
    const breath = Math.sin(seconds * 3 + phase);
    const leap = Math.sin(strike * Math.PI) * 0.4;
    const hop = 4 * flight * (1 - flight) * 0.62 * gait;
    // Legs drive straight as it takes off, trail, and fold again to land.
    const drive = Math.max(ease(0.7, 1, push) * (1 - ease(0.35, 0.8, flight)) * gait, ease(0, 0.4, strike));
    const crouch = Math.max(Math.sin(push * Math.PI) * 0.16 * gait, ease(0, 0.6, windup) * 0.2 * (1 - strike), landing * 0.22);
    const bend = enemy.flier ? 0.75 : SQUAT + crouch - drive * 0.75 - airborne * 0.5;
    const shake = ease(0.6, 1, windup) * (1 - strike) * Math.sin(seconds * 46) * 0.02;

    hips.position.set(shake, enemy.flier ? 0.42 : hipHeight(flight > 0 || strike > 0 ? Math.max(bend, SQUAT - 0.35) : bend) + hop + leap,
      -0.24 + (cycle < GROUNDED ? 0.5 - push : flight - 0.5) * slip * gait);
    hips.rotation.x = (flight > 0 ? -0.42 + flight * 0.7 : -0.1 * push) * gait - windup * 0.12 * (1 - strike) - strike * 0.12 - flinch * 0.3 + landing * 0.12;
    legs.forEach((leg, index) => poseLeg(leg, bend, -drive * 0.9 + (enemy.flier ? -0.4 + Math.sin(seconds * 2.6 + index * 2 + phase) * 0.14 : 0), 0, leg.side * 0.32));
    for (const { arm, side } of arms) {
      const reach = Math.max(ease(0.35, 0.9, flight) * gait, strike);
      arm.rotation.x = -hips.rotation.x + drive * 0.8 * (1 - reach) - reach * 1.25 + (enemy.flier ? 0.4 : 0) - airborne * 0.6;
      arm.rotation.z = side * (0.22 + airborne * 0.6 + windup * 0.25);
    }
    torso.scale.y = 1 + breath * 0.03;
    head.rotation.x = -hips.rotation.x * 0.6 - strike * 0.35 - flinch * 0.3 + windup * 0.12 * (1 - strike);
    head.rotation.z = Math.sin(seconds * 1.7 + phase) * 0.07;
    const gape = Math.max(ease(0, 0.4, strike) * 0.85, flinch * 0.35, cast * 0.5, Math.max(0, Math.sin(seconds * 1.1 + phase)) ** 10 * 0.3);
    jaw.rotation.x = 0.02 + gape;
    tongue.scale.z = 0.7 + ease(0.1, 0.6, strike) * 1.9;
    tongue.rotation.x = -strike * 0.75;
    const croak = 0.9 + Math.max(0, Math.sin(seconds * 2.2 + phase)) * 0.4 + ease(0, 0.8, windup) * (1 - strike) * 0.75 + cast * 0.5;
    throat.scale.setScalar(croak);
    const blinking = (seconds * 0.31 + phase * 0.16) % 1 < 0.045;
    eyes.scale.y = blinking || flinch > 0.6 ? 0.14 : 1 - windup * 0.2;
    for (const { brow, side } of brows) {
      brow.rotation.z = side * windup * 0.22;
      brow.position.y = 0.385 - windup * 0.03 + flinch * 0.03;
    }
  };
  group.userData.animate(0, {});
  return group;
}

const UP = new THREE.Vector3(0, 1, 0);

// ---- Boss helpers ----

const AIM = new THREE.Vector3();

// builder() plus shapes aimed along a direction, for horns, claws, teeth and limbs.
function bossBuilder(kit) {
  const b = builder(kit);
  // A cone with its base at `base`, pointing along `direction`.
  b.spike = (parent, material, base, direction, length, radius, sides = 4) => {
    const mesh = kit.mesh(b.cone(radius, length, sides), material);
    AIM.set(direction[0], direction[1], direction[2]).normalize();
    mesh.quaternion.setFromUnitVectors(UP, AIM);
    mesh.position.set(base[0] + AIM.x * length / 2, base[1] + AIM.y * length / 2, base[2] + AIM.z * length / 2);
    parent.add(mesh);
    return mesh;
  };
  // A tapered bar from one point to another.
  b.bar = (parent, material, from, to, fromRadius, toRadius = fromRadius, sides = 4) => {
    AIM.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const length = AIM.length();
    AIM.normalize();
    const mesh = kit.mesh(b.cylinder(toRadius, fromRadius, length, sides), material);
    mesh.quaternion.setFromUnitVectors(UP, AIM);
    mesh.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
    parent.add(mesh);
    return mesh;
  };
  return b;
}

// A clock for a boss's idle motion that runs faster as rage rises. It adds up frame steps,
// so a change in rage never makes the motion jump.
function rageClock(gain = 0.7) {
  let last = 0;
  let clock = 0;
  return (seconds, rage) => {
    const step = seconds - last;
    last = seconds;
    clock += step > 0 && step < 0.25 ? step * (1 + rage * gain) : step;
    return clock;
  };
}

// A row of teeth across a jaw, bowed back at the corners, pointing down (direction -1) or up (1).
// The corner teeth are the longest.
function toothRow(b, parent, material, { width, count, length, y, z, direction = -1, bow = 0.08, lean = 0.1 }) {
  for (let index = 0; index < count; index += 1) {
    const across = count === 1 ? 0 : (index / (count - 1)) * 2 - 1;
    const size = length * (0.6 + 0.4 * Math.abs(across));
    b.spike(parent, material, [across * width / 2, y, z - across * across * bow], [0, direction, lean], size, size * 0.3);
  }
}

// A clawed hand hanging below the wrist at `at`: a palm, and fingers on their own pivots so
// that they can curl (rotation.x). Returns the hand pivot and the finger pivots.
function clawHand(b, parent, at, palmMaterial, clawMaterial, size = 1, fingers = 3) {
  const hand = pivot(parent, at[0], at[1], at[2]);
  b.place(hand, b.ico(0.17 * size, 0), palmMaterial, [0, -0.1 * size, 0], [1.15, 0.9, 0.8]);
  const digits = [];
  for (let index = 0; index < fingers; index += 1) {
    const spread = index - (fingers - 1) / 2;
    const digit = pivot(hand, spread * 0.12 * size, -0.2 * size, 0.04 * size);
    digit.rotation.z = spread * 0.3;
    b.bar(digit, palmMaterial, [0, 0, 0], [0, -0.2 * size, 0.03 * size], 0.055 * size, 0.04 * size);
    b.spike(digit, clawMaterial, [0, -0.18 * size, 0.03 * size], [0, -1, 0.5], 0.32 * size, 0.045 * size);
    digits.push(digit);
  }
  return { hand, digits };
}

// A flat membrane of triangles fanned from `joint` to each tip in turn, for wings and torn
// cloaks. The edge between neighbouring tips is cut back toward the joint by that pair's
// notch (0 is a straight edge, 1 reaches the joint), which gives scallops, feathers or
// tatters. With `root`, one more panel joins it to the joint and the last tip. Points are
// for the right-hand side; `side` -1 mirrors them to the left.
function fanGeometry(side, joint, tips, notches, root = null) {
  const point = ([x, y, z]) => new THREE.Vector3(x * side, y, z);
  const hub = point(joint);
  const ends = tips.map(point);
  const positions = [];
  const push = (...vertices) => { for (const vertex of vertices) positions.push(vertex.x, vertex.y, vertex.z); };
  for (let index = 0; index < ends.length - 1; index += 1) {
    const notch = ends[index].clone().add(ends[index + 1]).multiplyScalar(0.5).lerp(hub, notches[index % notches.length]);
    push(hub, ends[index], notch, hub, notch, ends[index + 1]);
  }
  if (root) push(point(root), hub, ends[ends.length - 1]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// ---- Acting ----
// A model with `userData.acts` plays its own attack, flinch and landing with its joints, so
// main.js leaves out the whole-body tilts it gives the others. What it reads from the enemy:
// walked and stride (steps matched to the ground), windup and strike (a blow), charge (a
// caster's bolt), follow (1 just after a boss's throw, falling to 0), landing (1 on touching
// down, falling to 0) and fall (a boss's death, rising to 1).

const blend = (from, to, amount) => from + (to - from) * amount;

function ease(from, to, value) {
  const t = THREE.MathUtils.clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

// A leg on three joints whose foot stays level. `bend` crouches (lower the hips by
// `crouchDrop` to keep the feet down), `swing` steps forward and `lift` raises the shin.
function poseLeg({ thigh, knee, foot }, bend, swing = 0, lift = 0, splay = 0) {
  thigh.rotation.set(-bend - swing, 0, splay);
  knee.rotation.x = 2 * bend + lift;
  foot.rotation.set(-(thigh.rotation.x + knee.rotation.x), 0, -splay);
}

const crouchDrop = (length, bend) => 2 * length * (1 - Math.cos(bend));

// A boss's walk. Each foot stands at a point of the ground until it steps, and the knees bend
// to reach it, so a foot never slides under a moving body. It turns the way it is going, its
// chest a little less and its eyes on the player. Call move() first, then set the trunk, then plant().
// Without a place in the stage (the ending), the legs are only posed.
const STRIDE = 0.36;
const FOOT_REACH = 0.5;

function walkClock(trunk, legs, { hip, shin, toes = 0.2 }) {
  const ankle = hip - 2 * shin;
  const velocity = new THREE.Vector3();
  const before = new THREE.Vector3();
  const home = new THREE.Vector3();
  const point = new THREE.Vector3();
  const hipAt = new THREE.Vector3();
  const inverse = new THREE.Matrix4();
  const turned = new THREE.Quaternion();
  const level = new THREE.Quaternion();
  const facing = new THREE.Euler(0, 0, 0, 'YXZ');
  const motion = { turn: 0, sway: 0, pace: 0 };
  let feet = null;
  let last = null;
  let delta = 0;
  let drop = 0;

  // hold (0 to 1) squares the hips up for a throw or a fall.
  function move(seconds, enemy, hold = 0) {
    const { group } = enemy;
    if (!group) return motion;
    const x = enemy.prowlX ?? group.position.x;
    if (last === null) before.set(x, 0, group.position.z);
    delta = last === null ? 0 : THREE.MathUtils.clamp(seconds - last, 0, 0.1);
    last = seconds;
    if (delta > 0) {
      point.set(x, 0, group.position.z).sub(before).divideScalar(delta).clampLength(0, 5);
      velocity.lerp(point, Math.min(1, delta * 9));
    }
    before.set(x, 0, group.position.z);
    const heading = group.rotation.y;
    const across = velocity.x * Math.cos(heading) - velocity.z * Math.sin(heading);
    const wanted = THREE.MathUtils.clamp(across / 0.8, -1, 1) * 1.15 * (1 - hold);
    motion.turn += (wanted - motion.turn) * Math.min(1, delta * 4.5);
    motion.pace += (Math.min(1, velocity.length() / 1.2) - motion.pace) * Math.min(1, delta * 8);
    return motion;
  }

  // The leg's two joints, set so that its ankle comes to `at` (in the model's own space).
  function reach({ thigh, knee, foot }, at, yaw, pitch) {
    point.copy(at).sub(trunk.position).applyQuaternion(turned.copy(trunk.quaternion).invert()).sub(thigh.position);
    const length = THREE.MathUtils.clamp(point.length(), shin * 0.7, shin * 1.995);
    point.normalize();
    const half = Math.acos(length / (2 * shin));
    const out = Math.asin(THREE.MathUtils.clamp(point.x / Math.cos(half), -1, 1));
    thigh.rotation.set(Math.atan2(point.z, point.y) - Math.atan2(-Math.sin(half), -Math.cos(half) * Math.cos(out)), 0, out);
    knee.rotation.set(2 * half, 0, 0);
    turned.copy(trunk.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion).invert();
    foot.quaternion.copy(turned).multiply(level.setFromEuler(facing.set(pitch, yaw, 0)));
  }

  // stance: how far each leg stands forward (an angle, as poseLeg's swing); splay: how wide.
  function plant({ group }, { bend, stance, splay = 0.1, airborne = 0, tuck = [0.7, 0.7] }) {
    trunk.position.y = -crouchDrop(shin, bend);
    if (!group || airborne) {
      feet = null;
      legs.forEach((leg, index) => {
        poseLeg(leg, bend, stance[index], airborne * tuck[index], leg.side * splay);
        leg.foot.rotation.y = leg.side * toes;
      });
      return;
    }
    const size = group.scale.x;
    const speed = velocity.length();
    const walking = speed > 0.35;
    const stepTime = walking ? THREE.MathUtils.clamp((2 * STRIDE * size) / speed, 0.3, 0.68) : 0.42;
    const placeHome = (leg, index) => {
      const x = leg.thigh.position.x + leg.side * Math.sin(splay) * 2 * shin;
      const z = Math.sin(stance[index]) * 2 * shin;
      const angle = group.rotation.y + motion.turn;
      return home.set(group.position.x + (x * Math.cos(angle) + z * Math.sin(angle)) * size, group.position.y + ankle * size,
        group.position.z + (z * Math.cos(angle) - x * Math.sin(angle)) * size);
    };
    const footYaw = (leg) => group.rotation.y + motion.turn + leg.side * toes;
    if (!feet) feet = legs.map((leg, index) => ({ at: placeHome(leg, index).clone(), from: new THREE.Vector3(), yaw: footYaw(leg), fromYaw: 0, step: 1, time: 0.4, lift: 0 }));

    // One foot at a time: the one left furthest behind.
    if (feet.every((foot) => foot.step >= 1)) {
      let next = null;
      let most = (walking ? 0.1 : 0.06) * size;
      legs.forEach((leg, index) => {
        const gap = placeHome(leg, index).sub(feet[index].at).setY(0);
        const behind = walking ? gap.dot(velocity) / speed + gap.length() * 0.2 : gap.length();
        if (behind > most) { most = behind; next = feet[index]; }
      });
      if (next) {
        next.from.copy(next.at);
        next.fromYaw = next.yaw;
        next.step = 0;
        next.time = stepTime;
      }
    }

    inverse.copy(group.matrix.compose(group.position, group.quaternion, group.scale)).invert();
    let sway = 0;
    let lowest = 0;
    feet.forEach((foot, index) => {
      const leg = legs[index];
      placeHome(leg, index);
      foot.lift = 0;
      if (foot.step < 1) {
        foot.step = Math.min(1, foot.step + delta / foot.time);
        // It comes down ahead, where the body will be half a step later.
        point.copy(velocity).multiplyScalar(foot.time * (1.5 - foot.step)).clampLength(0, STRIDE * 2 * size);
        home.add(point);
        const along = ease(0, 1, foot.step);
        foot.at.lerpVectors(foot.from, home, along);
        foot.yaw = blend(foot.fromYaw, footYaw(leg), along);
        foot.lift = Math.sin(foot.step * Math.PI) * (0.07 + motion.pace * 0.1);
        sway = -leg.side * Math.sin(foot.step * Math.PI) * motion.pace;
      } else {
        // Knocked back further than its leg can reach, it skids.
        const gap = foot.at.clone().sub(home).setY(0);
        if (gap.length() > FOOT_REACH * size) foot.at.copy(home).add(gap.setLength(FOOT_REACH * size));
      }
      foot.at.y = home.y;
      foot.local = foot.at.clone().applyMatrix4(inverse);
      foot.local.y += foot.lift;
      if (foot.step < 1) return;
      hipAt.copy(leg.thigh.position).applyQuaternion(trunk.quaternion).add(trunk.position);
      const spread = Math.hypot(foot.local.x - hipAt.x, foot.local.z - hipAt.z);
      const tall = Math.sqrt(Math.max(0.1, (shin * 1.97) ** 2 - spread * spread));
      lowest = Math.max(lowest, hipAt.y - foot.local.y - tall);
    });
    // The hips sink as the legs spread, which gives the walk its rise and fall.
    drop += (lowest - drop) * Math.min(1, delta * 14);
    trunk.position.y -= drop;
    motion.sway += (sway - motion.sway) * Math.min(1, delta * 9);
    feet.forEach((foot, index) => {
      const pitch = foot.step < 1 ? Math.sin(foot.step * Math.PI * 2) * 0.3 * motion.pace : 0;
      reach(legs[index], foot.local, foot.yaw - group.rotation.y, pitch);
    });
  }

  return { move, plant };
}

// What a monster is doing this frame. `gait` follows its walking, easing in and out, so that
// it never freezes in mid-step.
function gaitClock() {
  let gait = 0;
  let last = 0;
  return (seconds, enemy) => {
    const delta = THREE.MathUtils.clamp(seconds - last, 0, 0.1);
    last = seconds;
    const windup = enemy.windup || 0;
    gait += ((enemy.flier || windup > 0 ? 0 : enemy.stride || 0) - gait) * Math.min(1, delta * 8);
    return {
      gait, windup, strike: enemy.strike || 0, cast: enemy.charge || 0,
      flinch: Math.max(0, enemy.flinch || 0), landing: enemy.landing || 0,
      airborne: enemy.rail?.phase === 'entry' ? 1 : 0,
    };
  };
}

// A boss's throw, from its wind-up (0 to 1, ending as the rock leaves) and the follow-through
// after it. dig: stooping to gather. cock: drawn right back. whip: how far the blow has come
// over, THROW_RELEASE as it lets go and 1 at the end. A wind-up that is called off (a hit, a
// throw withheld) eases back. holding: whether there is a rock in hand.
const THROW_RELEASE = 0.3;

function throwClock() {
  let grip = 0;
  let last = 0;
  return (seconds, enemy) => {
    const delta = THREE.MathUtils.clamp(seconds - last, 0, 0.1);
    last = seconds;
    const follow = enemy.follow || 0;
    const windup = enemy.windup || 0;
    grip = windup > 0 ? windup : Math.max(0, grip - delta * 3.5);
    if (follow > 0) grip = 0;
    const since = 1 - follow;
    return {
      grip, follow, since,
      dig: ease(0, 0.24, grip) * (1 - ease(0.28, 0.52, grip)),
      cock: ease(0.3, 0.66, grip) * (1 - ease(0.8, 1, grip)),
      whip: follow > 0
        ? (THROW_RELEASE + (1 - THROW_RELEASE) * ease(0, 0.28, since)) * (1 - ease(0.4, 1, since))
        : ease(0.82, 1, grip) * THROW_RELEASE,
      holding: !follow && windup > 0.22,
    };
  };
}

// How a boss feels this frame. roar and talk open its mouth.
function bossMood(enemy) {
  return {
    phase: enemy.phase || 0, hurt: enemy.hurt || 0, rage: enemy.rage || 0, landing: enemy.landing || 0,
    fall: enemy.fall || 0, talk: enemy.talk || 0, roar: Math.sin((enemy.roar || 0) * Math.PI),
    airborne: enemy.rail?.phase === 'boss-entry' ? 1 : 0,
  };
}

// The solid pieces of a finished model, for breaking it apart. Taken before main.js adds
// markers, shields and wings, which are not part of the body.
function bodyPieces(group) {
  const pieces = [];
  group.traverse((child) => { if (child.isMesh) pieces.push(child); });
  return pieces;
}

// ---- End of boss helpers ----

// Crimson Bulwark — a war dragon stooping on the player: torn wings, a long neck thrust
// forward, a horned wedge of a head with a furnace in its jaws, fire showing between its
// chest plates, hanging talons and a bladed tail.
function buildCrimsonBulwark(type, kit) {
  const b = bossBuilder(kit);
  const hideColor = mix(type.body, type.trim, 0.22);
  const hide = kit.mat(hideColor);
  const hideDark = kit.mat(tone(hideColor, 0.55));
  const plate = kit.mat(mix(type.body, 0x000000, 0.3));
  const crest = kit.mat(mix(type.body, type.trim, 0.75));
  const membrane = kit.mat(mix(type.body, type.trim, 0.4), { side: THREE.DoubleSide });
  const bone = kit.mat(BONE);
  const maw = kit.mat(0x1a0406);
  const eyeGlow = kit.glow(type.eye, 1.9);
  const fire = kit.glow(0xff7a1a, 1.7);
  const group = new THREE.Group();

  const BODY_Y = 1.4;
  const body = pivot(group, 0, BODY_Y, -0.3);
  b.place(body, b.ico(0.62, 1), hide, [0, 0.1, 0.1], [1.15, 1, 1.2]);
  b.place(body, b.ico(0.48, 1), hideDark, [0, -0.45, -0.3], [0.95, 1.05, 1.1]);
  b.place(body, b.ico(0.36, 0), hideDark, [0, -0.85, -0.55], [0.9, 1, 1]);
  // Dark plates down the chest, with the fire inside showing in the gaps between them.
  const embers = pivot(body, 0, 0.1, 0.1);
  [[0.36, 0.78, 0.66], [0.07, 0.88, 0.76], [-0.22, 0.74, 0.7], [-0.5, 0.5, 0.46]].forEach(([y, width, z], index) => {
    b.place(body, b.box(width, 0.23, 0.1), plate, [0, 0.1 + y, 0.1 + z], null, [-y * 1.3, 0, 0]);
    if (index > 0) b.place(embers, b.box(width * 0.8, 0.08, 0.08), fire, [0, y + 0.145, z + 0.0], null, [-y * 1.3, 0, 0]);
  });
  for (const side of [-1, 1]) {
    b.place(body, b.ico(0.36, 0), hideDark, [side * 0.56, 0.42, -0.1], [1, 0.9, 1.1]);
    b.spike(body, bone, [side * 0.62, 0.62, -0.1], [side * 0.7, 1, -0.2], 0.42, 0.09);
    b.spike(body, bone, [side * 0.8, 0.46, -0.05], [side * 1, 0.35, 0], 0.3, 0.07);
  }
  [[0.66, -0.2, 0.5], [0.5, -0.52, 0.44], [0.12, -0.78, 0.4], [-0.3, -0.92, 0.34]].forEach(([y, z, length]) => {
    b.spike(body, crest, [0, y, z], [0, 0.75, -1], length, 0.1);
  });

  // The neck is a chain of segments, each hinged on the one below, ending in the head.
  const neck = [];
  let neckParent = pivot(body, 0, 0.42, 0.6);
  [0.31, 0.26, 0.22].forEach((radius, index) => {
    const segment = index === 0 ? neckParent : pivot(neckParent, 0, 0.36, 0);
    b.place(segment, b.cylinder(radius * 0.84, radius, 0.44, 6), hide, [0, 0.18, 0]);
    b.place(segment, b.box(radius * 1.2, 0.3, 0.08), plate, [0, 0.18, radius * 0.86]);
    b.spike(segment, crest, [0, 0.16, -radius * 0.8], [0, 0.5, -1], 0.34 - index * 0.04, 0.08);
    neck.push(segment);
    neckParent = segment;
  });

  const head = pivot(neckParent, 0, 0.4, 0);
  head.scale.setScalar(1.3);
  b.place(head, b.ico(0.3, 1), hide, [0, 0.04, 0], [1.2, 0.82, 1.15]);
  b.place(head, b.cylinder(0.11, 0.3, 0.84, 4), hide, [0, 0.02, 0.5], [1.15, 1, 0.55], [Math.PI / 2, 0, 0]);
  b.place(head, b.box(0.4, 0.05, 0.6), maw, [0, -0.1, 0.42]);
  for (const side of [-1, 1]) {
    b.place(head, b.box(0.3, 0.1, 0.34), plate, [side * 0.2, 0.22, 0.2], null, [0.3, 0, side * 0.42]);
    b.place(head, b.octa(0.1), eyeGlow, [side * 0.23, 0.12, 0.3], [1.5, 0.6, 0.8], [0, side * 0.4, side * 0.4]);
    b.place(head, b.octa(0.035), fire, [side * 0.07, 0.08, 0.86]);
    b.spike(head, hideDark, [side * 0.3, 0.02, -0.05], [side * 1, 0.25, -0.7], 0.42, 0.08);
    b.spike(head, hideDark, [side * 0.28, -0.12, 0.05], [side * 1, -0.5, -0.4], 0.3, 0.07);
    [[0.25, 0.2, 0.17], [0.21, 0.4, 0.13], [0.17, 0.58, 0.13], [0.1, 0.78, 0.2]].forEach(([x, z, length]) => {
      b.spike(head, bone, [side * x, -0.09, z], [side * 0.1, -1, 0.1], length, 0.04);
    });
  }
  // Broad sweep-back cheek plates frame the dragon's head against its wings.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      b.place(head, cutFacet(LEAF), i === 1 ? crest : plate, [side * (0.26 + i * 0.075), 0.12 - i * 0.11, -i * 0.055],
        [0.18, 0.43 - i * 0.045, 0.19], [-0.35, side * 0.3, -side * (0.68 + i * 0.35)]);
    }
    b.place(body, cutFacet(SCUTE), crest, [side * 0.58, 0.36, 0.22], [0.47, 0.34, 0.47], [-0.4, side * 0.4, side * 0.32]);
  }
  // One horn is whole and one is snapped off short.
  b.spike(head, bone, [0.2, 0.18, -0.12], [0.3, 0.62, -1], 0.8, 0.11, 5);
  b.bar(head, bone, [-0.2, 0.18, -0.12], [-0.33, 0.44, -0.54], 0.11, 0.075, 5);
  b.spike(head, bone, [-0.33, 0.44, -0.54], [-0.5, 0.3, -1], 0.14, 0.06, 3);
  b.spike(head, crest, [0, 0.24, -0.1], [0, 1, -0.8], 0.3, 0.07);
  b.spike(head, crest, [0, 0.2, 0.12], [0, 1, -0.5], 0.22, 0.06);
  const jaw = pivot(head, 0, -0.12, 0);
  // The fireball it spits, swelling between its jaws.
  const held = b.place(head, b.ico(0.24, 1), fire, [0, -0.14, 0.74]);
  b.place(jaw, b.cylinder(0.09, 0.26, 0.8, 4), hideDark, [0, -0.07, 0.42], [1.1, 1, 0.4], [Math.PI / 2, 0, 0]);
  const blaze = pivot(head, 0, -0.15, 0.2);
  b.place(blaze, b.ico(0.13, 0), fire, [0, 0, 0.1], [1.3, 0.6, 1.9]);
  for (const side of [-1, 1]) {
    [[0.2, 0.3, 0.13], [0.16, 0.5, 0.11], [0.1, 0.72, 0.17]].forEach(([x, z, length]) => {
      b.spike(jaw, bone, [side * x, -0.02, z], [side * 0.1, 1, 0.05], length, 0.035);
    });
    b.spike(jaw, hideDark, [side * 0.2, -0.1, 0.1], [side * 0.6, -1, -0.3], 0.24, 0.06);
  }

  const WING_JOINT = [1.2, 0.72, -0.05];
  const WING_TIPS = [[1.42, 1.28, 0], [2.7, 0.95, -0.14], [2.78, 0.08, -0.1], [2.1, -0.78, -0.06], [1.22, -1.16, 0], [0.3, -0.82, 0.02]];
  const WING_ELBOW = [0.62, 0.1, 0.02];
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = pivot(body, side * 0.5, 0.55, -0.35);
    wing.add(kit.mesh(fanGeometry(side, WING_JOINT, WING_TIPS, [0.1, 0.34, 0.52, 0.3, 0.6]), membrane));
    wing.add(kit.mesh(fanGeometry(side, WING_ELBOW, [[0, 0, 0], WING_JOINT, WING_TIPS[5]], [0, 0]), membrane));
    const mirror = ([x, y, z]) => [x * side, y, z];
    b.bar(wing, hideDark, [0, 0, 0], mirror(WING_ELBOW), 0.1, 0.08);
    b.bar(wing, hideDark, mirror(WING_ELBOW), mirror(WING_JOINT), 0.08, 0.06);
    WING_TIPS.slice(0, 5).forEach((tip) => b.bar(wing, hideDark, mirror(WING_JOINT), mirror(tip), 0.05, 0.015));
    b.spike(wing, bone, mirror(WING_JOINT), [side * -0.2, 1, 0.5], 0.3, 0.05);
    wings.push({ wing, side });
  }

  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const arm = pivot(body, side * 0.52, 0.0, 0.5);
    b.bar(arm, hide, [0, 0, 0], [side * 0.06, -0.32, 0.12], 0.1, 0.075, 5);
    b.bar(arm, hideDark, [side * 0.06, -0.32, 0.12], [side * 0.02, -0.5, 0.42], 0.075, 0.06, 5);
    const claws = clawHand(b, arm, [side * 0.02, -0.5, 0.44], hideDark, bone, 0.7);
    claws.hand.rotation.x = -0.9;
    arms.push({ arm, digits: claws.digits, side });

    const leg = pivot(body, side * 0.42, -0.72, -0.42);
    b.place(leg, b.ico(0.3, 0), hide, [0, -0.08, 0.06], [0.8, 1.2, 1.15]);
    b.bar(leg, hideDark, [0, -0.3, 0.2], [0, -0.66, -0.02], 0.12, 0.08, 5);
    b.place(leg, b.ico(0.13, 0), hideDark, [0, -0.72, 0.02], [1.1, 0.8, 1.3]);
    for (const toe of [-1, 0, 1]) b.spike(leg, bone, [toe * 0.08, -0.74, 0.1], [toe * 0.3, -0.75, 1], 0.32, 0.05);
    b.spike(leg, bone, [0, -0.7, -0.08], [0, -0.6, -1], 0.2, 0.04);
    legs.push(leg);
  }

  const tail = [];
  let tailParent = pivot(body, 0, -0.95, -0.75);
  [0.27, 0.2, 0.14, 0.09].forEach((radius, index) => {
    const segment = index === 0 ? tailParent : pivot(tailParent, 0, 0, -0.42);
    b.place(segment, b.cylinder(radius * 0.72, radius, 0.5, 5), index % 2 ? hide : hideDark, [0, 0, -0.22], null, [-Math.PI / 2, 0, 0]);
    b.spike(segment, crest, [0, radius * 0.7, -0.2], [0, 1, -0.7], 0.2 + radius * 0.5, 0.06);
    tail.push(segment);
    tailParent = segment;
  });
  const tailBlade = pivot(tailParent, 0, 0, -0.42);
  b.place(tailBlade, b.octa(0.22), bone, [0, 0, -0.26], [0.9, 0.22, 1.9]);
  for (const side of [-1, 1]) b.spike(tailBlade, bone, [side * 0.08, 0, -0.1], [side * 1, 0, 0.5], 0.28, 0.05);
  tail.push(tailBlade);

  const NECK_BEND = [0.75, -0.25, -0.1];
  const TAIL_BEND = [-0.7, 0.3, 0.35, 0.3, 0.2];
  group.userData.acts = true;
  group.userData.breathesFire = true;
  group.userData.throwFrom = held;
  group.userData.pieces = bodyPieces(group).filter((piece) => piece !== held);
  const clock = rageClock();
  const throwing = throwClock();
  group.userData.animate = (seconds, enemy) => {
    const { phase, hurt, rage, landing, fall, talk, roar, airborne } = bossMood(enemy);
    const t = clock(seconds, rage) + phase;
    const wide = 1 + rage * 0.5;
    const reel = hurt * (1 - fall);
    // It climbs on spread wings with its neck drawn back, then beats down and spits fire.
    const { grip, dig, cock, whip, holding } = throwing(seconds, enemy);
    const rear = Math.max(dig * 0.5, cock);
    held.visible = holding;
    held.scale.setScalar(0.15 + ease(0.2, 0.9, grip) * 0.95 + Math.sin(seconds * 30) * 0.05);

    const beat = Math.sin(t * 4.2) * (1 - rear * 0.7) * (1 - fall);
    const lift = 0.08 + beat * 0.36 * wide + rear * 0.72 - whip * 0.85 - reel * 0.25 + airborne * 0.75 - landing * 0.5 - fall * 0.75;
    for (const { wing, side } of wings) {
      wing.rotation.z = side * lift;
      wing.rotation.y = side * (-0.3 - beat * 0.14 + rear * 0.3 - whip * 0.4 - reel * 0.3 - fall * 0.35);
    }
    body.position.y = BODY_Y + Math.sin(t * 4.2 - 1.3) * 0.05 * wide + rear * 0.28 - whip * 0.2 - landing * 0.3 - fall * 0.7;
    body.position.z = -0.3 - rear * 0.35 + whip * 0.6;
    body.rotation.x = 0.12 - rear * 0.42 + whip * 0.42 - reel * 0.18 + landing * 0.15 + fall * 0.55;
    body.rotation.z = fall * 0.3 + Math.sin(t * 1.3) * 0.04;
    // A slow roar: the neck rears, the jaw swings open and the fire in it swells.
    const gape = Math.max(Math.pow(Math.max(0, Math.sin(t * 0.9)), 3), rear * 0.6, whip * 1.2, reel * 0.8, roar, talk * 0.7, landing);
    let bend = 0;
    neck.forEach((segment, index) => {
      const sway = Math.sin(t * 1.5 - index * 0.6) * 0.06 * wide;
      const root = index === 0;
      segment.rotation.x = NECK_BEND[index] + sway - rear * (root ? 0.75 : 0.2) + whip * (root ? 0.35 : 0.2) - reel * (root ? 0.2 : 0.12) - roar * 0.12 + fall * 0.3;
      segment.rotation.z = Math.sin(t * 1.1 - index * 0.7) * 0.07 * wide + Math.sin(seconds * 31) * hurt * 0.06 + fall * 0.18;
      bend += segment.rotation.x;
    });
    head.rotation.x = 0.3 - (bend + body.rotation.x) * (1 - fall * 0.5) - gape * 0.22 + fall * 0.25;
    head.rotation.y = Math.sin(t * 0.8) * 0.2 * (1 - Math.max(rear, whip));
    head.rotation.z = Math.sin(seconds * 37) * hurt * 0.12;
    jaw.rotation.x = (0.3 + gape * 0.5) * (1 - fall * 0.4);
    const flare = (0.75 + gape * 0.4 + rage * 0.25 + Math.sin(seconds * 17 + phase) * 0.08) * (1 - fall * 0.6);
    blaze.scale.set(flare, flare, flare);
    const glow = 1 + rage * 0.1 + Math.sin(t * 3.4) * (0.02 + rage * 0.05) + rear * 0.1;
    embers.scale.set(glow, 1 + (glow - 1) * 2, glow);
    for (let index = 0; index < 2; index += 1) {
      const { arm, digits, side } = arms[index];
      arm.rotation.x = -0.15 + Math.sin(t * 1.9 + index * 1.4) * 0.14 * wide - rear * 0.9 + whip * 0.7 - reel * 0.4 - airborne * 0.6;
      arm.rotation.z = side * (0.1 + reel * 0.7 + rear * 0.5 + airborne * 0.5);
      const curl = -0.25 + Math.sin(t * 2.6 + index * 2) * 0.3 - rage * 0.3 + rear * 0.5;
      for (const digit of digits) digit.rotation.x = curl;
      legs[index].rotation.x = 0.2 + Math.sin(t * 2.1 + index * 1.3) * 0.12 * wide - rear * 0.6 + whip * 0.7 + reel * 0.4 - airborne * 0.7 - landing * 0.3;
    }
    for (let index = 0; index < tail.length; index += 1) {
      tail[index].rotation.x = TAIL_BEND[index] + (index === 0 ? rear * 0.5 - whip * 0.4 : rear * 0.12) + fall * 0.12;
      tail[index].rotation.y = Math.sin(t * 2 - index * 0.7) * 0.2 * wide + Math.sin(seconds * 29) * hurt * 0.05;
    }
  };
  group.userData.animate(0, {});
  return group;
}

// Glowmite — a lantern beetle: great faceted eyes, snapping mandibles, six jointed legs and a
// banded abdomen with a lamp in its tail. It rears up on its back legs to strike.
function buildGlowmite(type, kit) {
  const b = bossBuilder(kit);
  const body = kit.mat(mix(type.body, type.trim, 0.18));
  const shell = kit.mat(type.trim);
  const shellDark = kit.mat(mix(type.trim, type.body, 0.55));
  const dark = kit.mat(tone(type.body, 0.55));
  const bone = kit.mat(BONE);
  const eyeGlow = kit.glow(type.eye, 1.5);
  const lampGlow = kit.glow(type.eye, 1.1);
  const group = new THREE.Group();

  const BODY_Y = 0.6;
  const thorax = pivot(group, 0, BODY_Y, 0.02);
  b.place(thorax, b.ico(0.27, 1), body, [0, 0.03, 0.06], [1.05, 0.9, 1]);
  b.place(thorax, cutFacet(SCUTE), shell, [0, 0.2, 0.05], [0.27, 0.27, 0.2], [-1.2, 0, 0]);

  const abdomen = pivot(thorax, 0, -0.02, -0.14);
  for (const [z, size, squash] of [[-0.12, 0.29, 0.75], [-0.3, 0.37, 0.75], [-0.5, 0.35, 0.75], [-0.68, 0.27, 0.8]]) {
    b.place(abdomen, b.ico(size, 1), z === -0.3 || z === -0.68 ? shell : shellDark, [0, 0, z], [1, 0.9, squash]);
  }
  const lamp = pivot(abdomen, 0, -0.03, -0.84);
  b.place(lamp, b.ico(0.21, 1), lampGlow, [0, 0, 0], [1, 0.95, 1.15]);
  b.spike(abdomen, bone, [0, 0.02, -1.0], [0, 0.4, -1], 0.2, 0.05);

  const head = pivot(thorax, 0, 0.14, 0.34);
  head.scale.setScalar(1.3);
  b.place(head, b.ico(0.23, 1), body, [0, 0, 0.02], [1.12, 0.88, 1]);
  b.place(head, cutFacet(SCUTE), shellDark, [0, 0.12, 0.1], [0.17, 0.15, 0.15], [-0.9, 0, 0]);
  const antennae = [];
  const mandibles = [];
  for (const side of [-1, 1]) {
    b.place(head, b.ico(0.135, 0), eyeGlow, [side * 0.19, 0.05, 0.13], [0.85, 1.1, 1]);
    b.place(head, b.octa(0.045), eyeGlow, [side * 0.07, 0.03, 0.24]);
    const mandible = pivot(head, side * 0.09, -0.1, 0.18);
    b.spike(mandible, bone, [0, 0, 0], [side * 0.55, -0.1, 1], 0.16, 0.05);
    b.spike(mandible, bone, [side * 0.075, -0.012, 0.135], [side * -0.65, -0.15, 1], 0.17, 0.038);
    mandibles.push({ mandible, side });
    const antenna = pivot(head, side * 0.1, 0.16, 0.05);
    b.bar(antenna, dark, [0, 0, 0], [side * 0.05, 0.25, 0], 0.02, 0.016, 4);
    b.bar(antenna, dark, [side * 0.05, 0.25, 0], [side * 0.03, 0.42, 0.14], 0.016, 0.01, 4);
    b.place(antenna, b.octa(0.05), lampGlow, [side * 0.03, 0.43, 0.15]);
    antennae.push({ antenna, side });
  }
  const covers = [];
  for (const side of [-1, 1]) {
    const cover = pivot(abdomen, side * 0.07, 0.24, -0.04);
    b.place(cover, cutFacet(LEAF), shell, [side * 0.21, 0, -0.32], [0.37, 0.66, 0.32], [-1.3, 0, side * 0.19]);
    b.place(cover, cutFacet(LEAF), lampGlow, [side * 0.27, 0.13, -0.38], [0.1, 0.26, 0.13], [-1.3, 0, side * 0.19]);
    covers.push({ cover, side });
  }

  // Each leg rises to a knee above the back and comes down to a point.
  const legs = [];
  [-0.16, 0.05, 0.24].forEach((z, row) => {
    for (const side of [-1, 1]) {
      const leg = pivot(group, side * 0.18, BODY_Y, z);
      const reach = row === 1 ? 0.42 : 0.37;
      const splay = (row - 1) * 0.26;
      b.bar(leg, body, [0, 0, 0], [side * reach, 0.17, splay * 0.6], 0.085, 0.058, 5);
      const shin = pivot(leg, side * reach, 0.17, splay * 0.6);
      b.place(shin, b.octa(0.085), shell, [0, 0, 0]);
      b.bar(shin, dark, [0, 0, 0], [side * 0.33, -BODY_Y - 0.14, splay * 0.6], 0.06, 0.018, 5);
      legs.push({ leg, shin, side, front: row === 2, offset: (row + (side > 0 ? 1 : 0)) * Math.PI, turn: -side * splay * 0.4 });
    }
  });

  group.userData.acts = true;
  group.userData.pieces = bodyPieces(group);
  const pacer = gaitClock();
  group.userData.animate = (seconds, enemy) => {
    const phase = enemy.phase || 0;
    const { gait, windup, strike, cast, flinch, landing, airborne } = pacer(seconds, enemy);
    const step = (enemy.walked || 0) * 8.4 + phase;
    const rear = Math.max(ease(0.05, 0.6, windup) * (1 - ease(0, 0.45, strike)), cast * 0.55);
    const snap = ease(0.2, 0.6, strike);
    const shiver = ease(0.6, 1, windup) * (1 - strike) * Math.sin(seconds * 50) * 0.03;
    const idle = Math.sin(seconds * 2.6 + phase) * 0.015;
    const drop = enemy.flier ? 0 : landing * 0.2 + flinch * 0.06;

    thorax.position.y = BODY_Y + rear * 0.16 - drop + idle + Math.abs(Math.sin(step)) * 0.03 * gait;
    thorax.rotation.set(-rear * 0.78 + snap * 0.35 - flinch * 0.25, shiver * 2, Math.sin(step) * 0.05 * gait);
    for (const { leg, shin, side, front, offset, turn } of legs) {
      leg.position.y = thorax.position.y + (front ? rear * 0.12 : 0);
      if (enemy.flier) {
        // Gathered under the body, trembling.
        leg.rotation.set(0, turn + side * 0.5, side * (-0.35 + Math.sin(seconds * 9 + offset + phase) * 0.05));
        shin.rotation.z = -side * 0.75;
        continue;
      }
      const lift = Math.max(0, Math.cos(step + offset)) * 0.28 * gait;
      const raised = front ? rear : 0;
      leg.rotation.y = turn - side * Math.sin(step + offset) * 0.36 * gait - side * raised * 0.7;
      leg.rotation.z = side * (lift + raised * 0.75 + airborne * 0.35 + drop * 0.9 - snap * (front ? 0.2 : 0)) + (front ? shiver * 3 : 0);
      shin.rotation.z = side * (raised * 0.85 + airborne * 0.3 + drop * 0.5);
    }
    // The tail stays level as it rears, then curls under with the blow.
    abdomen.rotation.x = rear * 0.95 - snap * 0.5 + Math.sin(seconds * 2.2 + phase) * 0.05;
    abdomen.rotation.y = Math.sin(step * 0.5) * 0.09 * gait;
    head.rotation.set(rear * 0.7 - snap * 0.3 - flinch * 0.3, Math.sin(seconds * 2.3 + phase) * 0.22 * (1 - windup), 0);
    const bite = windup > 0 ? rear * 0.6 - snap * 0.35 : Math.max(0, Math.sin(seconds * 6 + phase)) * 0.22;
    for (const { mandible, side } of mandibles) mandible.rotation.y = side * (bite + cast * 0.4);
    for (const { antenna, side } of antennae) {
      antenna.rotation.set(-0.25 + Math.sin(seconds * 3 + phase + side) * 0.16 - rear * 0.35 - flinch * 0.5, 0, side * -0.5);
    }
    const lift = enemy.flier ? 0.8 : 0.1 + rear * 0.55 + airborne * 0.6;
    for (const { cover, side } of covers) cover.rotation.z = side * (lift + Math.sin(seconds * (enemy.flier ? 30 : 5) + phase) * 0.05);
    lamp.scale.setScalar(1 + Math.sin(seconds * 4 + phase) * 0.08 + Math.max(rear, cast) * 0.4);
  };
  group.userData.animate(0, {});
  return group;
}

// Ash Oaf — a heavy stone golem with an ember heart: a jutting, tusked face between boulder
// shoulders, basalt shelves stacked on the left one, and fists that hang to its knees.
function buildAshOaf(type, kit) {
  const b = bossBuilder(kit);
  const rock = kit.mat(mix(type.body, type.trim, 0.45));
  const ash = kit.mat(mix(type.trim, 0xd8c8b0, 0.45));
  const basalt = kit.mat(tone(type.body, 0.85));
  const ember = kit.glow(type.eye, 1.6);
  const group = new THREE.Group();
  const SHIN = 0.34;
  const HIP = 0.76;

  const hips = pivot(group, 0, HIP, 0);
  b.place(hips, b.dodeca(0.34), basalt, [0, 0.02, 0], [1.25, 0.75, 0.95], [0.2, 0.5, 0]);

  const chest = pivot(hips, 0, 0.12, 0);
  b.place(chest, b.dodeca(0.42), rock, [0, 0.16, 0.05], [1.15, 0.85, 0.95], [0.1, 0.9, 0]);
  b.place(chest, b.dodeca(0.62), rock, [0, 0.62, -0.06], [1.32, 0.88, 0.92], [0.3, 0.4, 0]);
  b.place(chest, b.dodeca(0.42), basalt, [0, 0.9, -0.4], [1.3, 0.8, 0.8], [0.5, 0.2, 0]);
  // Two breastplates parted by a burning fault.
  for (const side of [-1, 1]) {
    b.place(chest, b.dodeca(0.3), ash, [side * 0.32, 0.56, 0.42], [1.05, 0.95, 0.5], [0.1, side * 0.35, side * 0.2]);
  }
  const heart = b.place(chest, b.octa(0.15), ember, [0, 0.55, 0.5], [0.75, 1.5, 0.6]);
  b.place(chest, b.box(0.05, 0.24, 0.05), ember, [0.06, 0.27, 0.45], null, [-0.2, 0, 0.5]);
  b.place(chest, b.box(0.04, 0.18, 0.05), ember, [-0.05, 0.13, 0.45], null, [0, 0, -0.6]);
  // Embers show between the crags of its back.
  for (const [x, tilt, length] of [[-0.3, -0.4, 0.34], [0.02, 0, 0.46], [0.32, 0.4, 0.3]]) {
    b.spike(chest, basalt, [x, 1.02, -0.46], [tilt, 1, -0.5], length, 0.14);
    b.place(chest, b.octa(0.09), ember, [x + 0.15, 1.12, -0.42], [0.8, 1, 0.8]);
  }

  for (let layer = 0; layer < 3; layer += 1) {
    b.place(chest, cutFacet(SCUTE), layer === 1 ? basalt : ash,
      [-0.72 - layer * 0.08, 1.02 - layer * 0.14, 0.0], [0.5 - layer * 0.04, 0.26, 0.62], [-0.37, -0.36, 0.3]);
  }
  b.place(chest, b.dodeca(0.33), ash, [0.74, 0.86, 0], [1.1, 0.95, 1], [1, 0.5, 0.2]);

  const head = pivot(chest, 0, 0.98, 0.4);
  b.place(head, b.dodeca(0.3), ash, [0, 0.04, 0], [1.15, 0.85, 1], [0.2, 0.6, 0]);
  b.place(head, b.box(0.62, 0.13, 0.22), basalt, [0, 0.16, 0.2], null, [0.35, 0, 0]);
  for (const side of [-1, 1]) {
    b.place(head, b.octa(0.085), ember, [side * 0.15, 0.05, 0.29], [1.35, 0.85, 0.8], [0, 0, side * 0.3]);
    b.place(head, b.box(0.24, 0.09, 0.12), basalt, [side * 0.17, 0.14, 0.31], null, [0.2, 0, side * 0.35]);
  }
  b.place(head, b.box(0.36, 0.14, 0.08), ember, [0, -0.13, 0.2]);
  const jaw = pivot(head, 0, -0.1, 0.0);
  b.place(jaw, b.dodeca(0.28), rock, [0, -0.13, 0.13], [1.25, 0.52, 1], [0.1, 0.3, 0]);
  for (const side of [-1, 1]) b.spike(jaw, ash, [side * 0.22, -0.08, 0.32], [side * 0.25, 1, 0.15], 0.24, 0.07);

  // Arm 0 is the left one, under the basalt shelves.
  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const arm = pivot(chest, side * 0.84, 0.76, 0.04);
    b.place(arm, b.cylinder(0.2, 0.16, 0.5, 5), rock, [0, -0.22, 0]);
    const elbow = pivot(arm, 0, -0.48, 0);
    b.place(elbow, b.dodeca(0.19), basalt, [0, 0, 0]);
    b.place(elbow, b.cylinder(0.17, 0.27, 0.42, 5), rock, [0, -0.24, 0]);
    b.place(elbow, b.cylinder(0.25, 0.25, 0.05, 5), ember, [0, -0.45, 0]);
    b.place(elbow, b.dodeca(0.33), basalt, [0, -0.66, 0.03], [1, 0.95, 1.05], [side * 0.4, 0.3, 0.2]);
    for (const knuckle of [-1, 0, 1]) b.place(elbow, b.dodeca(0.1), ash, [knuckle * 0.17, -0.8, 0.24 - Math.abs(knuckle) * 0.04]);
    arms.push({ arm, elbow, side });

    const thigh = pivot(hips, side * 0.31, 0, 0);
    b.place(thigh, b.cylinder(0.21, 0.18, SHIN, 5), rock, [0, -SHIN / 2, 0]);
    const knee = pivot(thigh, 0, -SHIN, 0);
    b.place(knee, b.dodeca(0.16), ash, [0, 0, 0.07]);
    b.place(knee, b.cylinder(0.16, 0.22, SHIN, 5), rock, [0, -SHIN / 2, 0]);
    const foot = pivot(knee, 0, -SHIN, 0);
    b.place(foot, b.dodeca(0.26), basalt, [0, 0.02, 0.08], [1.05, 0.42, 1.4]);
    legs.push({ thigh, knee, foot, side });
  }

  group.userData.acts = true;
  group.userData.pieces = bodyPieces(group);
  let gait = 0;
  let last = 0;
  group.userData.animate = (seconds, enemy) => {
    const phase = enemy.phase || 0;
    const delta = THREE.MathUtils.clamp(seconds - last, 0, 0.1);
    last = seconds;
    const strike = ease(0, 0.7, enemy.strike || 0); // the fists land just before the damage
    const windup = enemy.windup || 0;
    // Both fists for a smash, only the right one to cast.
    const cast = enemy.charge || 0;
    const flinch = Math.max(0, enemy.flinch || 0);
    const landing = enemy.landing || 0;
    const airborne = enemy.rail?.phase === 'entry' ? 1 : 0;
    const breath = Math.sin(seconds * 1.8 + phase);

    // Heavy steps, tied to the ground it covers. The weight drops onto each landing foot.
    gait += ((enemy.stride || 0) - gait) * Math.min(1, delta * 8);
    const pace = enemy.flier ? 0 : gait * (1 - windup);
    const step = (enemy.walked || 0) * 4.1 + phase;
    const swing = Math.sin(step) * 0.46 * pace;
    const plant = Math.abs(Math.sin(step)) * pace;

    // The smash: crouch, haul the fists up and hold them there shaking, then bring them down.
    const gather = ease(0, 0.3, windup) * (1 - ease(0.35, 0.75, windup));
    const raise = ease(0.15, 0.7, windup) * (1 - strike);
    const tremble = ease(0.7, 1, windup) * (1 - strike) * Math.sin(seconds * 48) * 0.035;
    const bend = 0.16 + gather * 0.5 + strike * 0.55 + landing * 0.85 + plant * 0.12;

    hips.position.y = HIP - (enemy.flier ? 0 : crouchDrop(SHIN, bend)) + breath * 0.008;
    hips.position.z = -raise * 0.1 + strike * 0.25;
    hips.rotation.y = -swing * 0.35;
    hips.rotation.z = Math.cos(step) * 0.05 * pace;
    legs.forEach((leg, index) => {
      if (enemy.flier) {
        // Tucked up and trailing, swaying a little with the wingbeats.
        poseLeg(leg, 0.45, -0.1 + Math.sin(seconds * 2.3 + phase + index) * 0.1, 0.35);
        return;
      }
      const side = index ? 1 : -1;
      const lift = Math.max(0, side * Math.cos(step)) * 0.75 * pace;
      poseLeg(leg, bend, side * swing - strike * side * 0.25, lift + airborne * 0.5, leg.side * (0.06 + bend * 0.12));
    });

    chest.rotation.x = 0.16 + breath * 0.02 + gather * 0.25 - raise * 0.42 + strike * 0.75 + landing * 0.4 - flinch * 0.4 - cast * 0.12;
    chest.rotation.y = swing * 0.6 + cast * 0.35 + flinch * 0.3;
    chest.rotation.z = -Math.cos(step) * 0.05 * pace + tremble;
    head.rotation.x = -0.12 + raise * 0.3 - strike * 0.5 - landing * 0.3 - flinch * 0.35;
    head.rotation.y = Math.sin(seconds * 1.1 + phase) * 0.16 * (1 - windup) - swing * 0.3;
    jaw.rotation.x = 0.05 + Math.max(0, Math.sin(seconds * 1.3 + phase)) ** 6 * 0.2 + Math.max(raise * 0.4, strike * 0.6, flinch * 0.35, cast * 0.3);
    arms.forEach(({ arm, elbow, side }, index) => {
      const hoist = Math.max(raise, index ? cast * 0.85 : 0);
      const down = strike * (1 - hoist);
      arm.rotation.x = -0.12 + side * swing * 0.9 + gather * 0.6 - hoist * 2.65 - down * 1.05 - landing * 0.5 + flinch * 0.3;
      arm.rotation.z = side * (0.16 + airborne * 0.8 + landing * 0.45 + flinch * 0.3 - hoist * 0.34 - strike * 0.3) + tremble;
      elbow.rotation.x = -0.35 - Math.max(0, -side * swing) * 0.7 - hoist * 0.55 + down * 0.25 - landing * 0.3;
    });
    const heat = 1 + Math.sin(seconds * 3.4 + phase) * 0.08 + Math.max(raise, cast) * 0.45;
    heart.scale.set(0.75 * heat, 1.5 * heat, 0.6 * heat);
  };
  group.userData.animate(0, {});
  return group;
}

// Cinder Imp — a slim, quick little devil: a fire of a mane between swept horns, a glowing grin,
// claws on long arms, hooves and an ember-tipped tail. It runs low and pounces.
function buildCinderImp(type, kit) {
  const b = bossBuilder(kit);
  const skin = kit.mat(mix(type.body, type.trim, 0.25));
  const skinDark = kit.mat(tone(type.body, 0.9));
  const accent = kit.mat(type.trim);
  const dark = kit.mat(0x2a0d10);
  const bone = kit.mat(BONE);
  const eyeGlow = kit.glow(type.eye, 1.4);
  const ember = kit.glow(type.trim, 1.5);
  const flame = kit.glow(0xffb347, 1.5);
  const group = new THREE.Group();
  const SHIN = 0.29;
  const HOOF = 0.07;

  const hips = pivot(group, 0, HOOF + 2 * SHIN, 0);
  b.place(hips, b.dodeca(0.19), skinDark, [0, 0.02, 0], [1.1, 0.85, 0.95]);
  const torso = pivot(hips, 0, 0.08, 0);
  b.place(torso, b.ico(0.25, 1), skin, [0, 0.12, 0.01], [0.85, 1, 0.8]);
  b.place(torso, b.ico(0.32, 1), skin, [0, 0.33, 0], [1.05, 0.72, 0.85]);
  // Fire shows through the ribs.
  const heart = b.place(torso, b.octa(0.1), flame, [0, 0.27, 0.24], [0.8, 1.35, 0.5]);
  for (const side of [-1, 1]) {
    b.place(torso, cutFacet(SCUTE), skinDark, [side * 0.16, 0.36, 0.2], [0.17, 0.15, 0.2], [0, side * 0.3, side * 0.3]);
    b.place(torso, b.box(0.17, 0.035, 0.05), accent, [side * 0.12, 0.16, 0.2], null, [0, side * 0.35, side * 0.4]);
    b.spike(torso, accent, [side * 0.27, 0.42, -0.04], [side * 1, 0.9, -0.4], 0.2, 0.06);
  }

  const head = pivot(torso, 0, 0.58, 0.08);
  b.place(head, b.ico(0.31, 1), skin, [0, 0.05, 0], [1.25, 0.95, 1.02]);
  for (const side of [-1, 1]) {
    b.place(head, b.octa(0.09), eyeGlow, [side * 0.15, 0.09, 0.27], [1.35, 0.8, 0.8], [0, side * 0.25, side * 0.4]);
    b.place(head, b.box(0.2, 0.055, 0.09), skinDark, [side * 0.16, 0.175, 0.28], null, [0.2, side * 0.2, side * 0.42]);
    const horn = cutFacet([[0,0],[-0.06,0.18],[0.09,0.43],[0.35,0.68],[0.27,0.35],[0.2,0.02]], [0.12,0.22,0.13]);
    b.place(head, horn, accent, [side * 0.17, 0.23, -0.02], [side, 1, 1]);
    b.place(head, b.cone(0.09, 0.42, 3), skinDark, [side * 0.48, 0.09, -0.05], null, [0, 0, side * -1.25]);
    b.place(head, b.octa(0.025), dark, [side * 0.035, 0.0, 0.325]);
  }
  // The mane: tongues of flame that flicker.
  const mane = [];
  for (const [x, z, length, lean] of [[0, 0.06, 0.34, 0], [-0.1, -0.04, 0.28, -0.3], [0.1, -0.05, 0.3, 0.3], [0, -0.16, 0.36, 0], [0, -0.26, 0.26, 0]]) {
    const lick = pivot(head, x, 0.3 + z * 0.35, z);
    b.spike(lick, mane.length % 2 ? ember : flame, [0, 0, 0], [lean, 1, -0.45], length, 0.085);
    mane.push(lick);
  }
  b.place(head, b.box(0.36, 0.1, 0.05), ember, [0, -0.085, 0.255]);
  const jaw = pivot(head, 0, -0.08, 0.02);
  b.place(jaw, b.ico(0.24, 1), skin, [0, -0.09, 0.07], [1.15, 0.45, 0.95]);
  toothRow(b, head, bone, { width: 0.32, count: 5, length: 0.075, y: -0.045, z: 0.3 });
  toothRow(b, jaw, bone, { width: 0.28, count: 4, length: 0.07, y: -0.035, z: 0.28, direction: 1 });

  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const arm = pivot(torso, side * 0.31, 0.38, 0);
    b.place(arm, b.dodeca(0.11), skin, [0, -0.02, 0]);
    b.bar(arm, skin, [0, 0, 0], [0, -0.27, 0], 0.075, 0.06, 5);
    const elbow = pivot(arm, 0, -0.27, 0);
    b.place(elbow, b.dodeca(0.085), skinDark, [0, 0, 0]);
    b.bar(elbow, skinDark, [0, 0, 0], [0, -0.24, 0], 0.06, 0.085, 5);
    const claws = clawHand(b, elbow, [0, -0.24, 0], skinDark, bone, 0.62);
    arms.push({ arm, elbow, digits: claws.digits, side });

    const thigh = pivot(hips, side * 0.15, 0, 0);
    b.place(thigh, b.dodeca(0.125), skin, [0, -0.11, 0], [0.95, 1.4, 1.05]);
    const knee = pivot(thigh, 0, -SHIN, 0);
    b.place(knee, b.dodeca(0.08), skinDark, [0, 0, 0.02]);
    b.bar(knee, skinDark, [0, 0, 0], [0, -SHIN, 0], 0.065, 0.055, 5);
    const foot = pivot(knee, 0, -SHIN, 0);
    b.place(foot, b.cylinder(0.075, 0.105, 0.12, 5), dark, [0, 0, 0.04], [0.9, 1, 1.25]);
    legs.push({ thigh, knee, foot, side });
  }
  const tail = [];
  let tailParent = pivot(hips, 0, 0.02, -0.16);
  [0.055, 0.04, 0.03].forEach((radius, index) => {
    const segment = index === 0 ? tailParent : pivot(tailParent, 0, 0, -0.3);
    b.place(segment, b.cylinder(radius * 0.7, radius, 0.32, 4), skinDark, [0, 0, -0.15], null, [-Math.PI / 2, 0, 0]);
    tail.push(segment);
    tailParent = segment;
  });
  b.place(pivot(tailParent, 0, 0, -0.3), b.octa(0.11), flame, [0, 0, -0.04], [0.8, 0.8, 1.5]);

  group.userData.acts = true;
  group.userData.pieces = bodyPieces(group);
  const pacer = gaitClock();
  group.userData.animate = (seconds, enemy) => {
    const phase = enemy.phase || 0;
    const { gait, windup, strike, cast, flinch, landing, airborne } = pacer(seconds, enemy);
    // A bounding run, on its toes.
    const step = (enemy.walked || 0) * 5.6 + phase;
    const swing = Math.sin(step) * 0.72 * gait;
    const bound = Math.abs(Math.cos(step)) * gait;
    const coil = ease(0, 0.6, windup) * (1 - ease(0, 0.3, strike));
    const pounce = ease(0, 0.4, strike);
    const slash = ease(0.35, 0.95, strike);
    const quiver = ease(0.5, 1, windup) * (1 - strike) * Math.sin(seconds * 54) * 0.025;
    const bend = 0.24 + coil * 0.7 + landing * 0.95 + (1 - bound) * 0.14 * gait;

    hips.position.set(quiver, HOOF + 2 * SHIN - (enemy.flier ? 0 : crouchDrop(SHIN, bend)) + bound * 0.13 + Math.sin(strike * Math.PI) * 0.35, -coil * 0.14);
    hips.rotation.x = 0.12 + gait * 0.2 + coil * 0.35 + pounce * 0.3 - flinch * 0.35 + landing * 0.25;
    hips.rotation.y = -swing * 0.22;
    legs.forEach((leg, index) => {
      const side = index ? 1 : -1;
      if (enemy.flier) poseLeg(leg, 0.5, -0.5 + Math.sin(seconds * 4 + phase + index * 2) * 0.2, 0.3);
      else poseLeg(leg, bend * (1 - pounce * 0.6), side * swing + hips.rotation.x * 0.8 - pounce * 0.8, Math.max(0, side * Math.cos(step)) * 1.0 * gait + airborne * 0.7, leg.side * (0.05 + bend * 0.15));
    });
    torso.rotation.y = swing * 0.35 + cast * 0.3;
    torso.rotation.z = Math.sin(seconds * 2.1 + phase) * 0.04;
    head.rotation.x = -hips.rotation.x * 0.85 - flinch * 0.3 - pounce * 0.15;
    head.rotation.z = Math.sin(seconds * 3 + phase) * 0.12 * (1 - windup);
    jaw.rotation.x = 0.06 + Math.max(coil * 0.28, pounce * 0.6, flinch * 0.4, cast * 0.4, Math.max(0, Math.sin(seconds * 1.9 + phase)) ** 8 * 0.35);
    arms.forEach(({ arm, elbow, digits, side }, index) => {
      // Claws drawn back and wide, then raked forward and across.
      const throwing = index ? cast : 0;
      arm.rotation.x = side * swing * 1.1 + coil * 0.75 - pounce * 2.3 + slash * 1.35 - throwing * 2.4 - airborne * 1.2 + flinch * 0.4;
      arm.rotation.z = side * (0.28 + coil * 0.65 + pounce * 0.35 - slash * 0.75 + airborne * 0.5 + (enemy.flier ? 0.25 : 0));
      elbow.rotation.x = -0.55 - Math.abs(swing) * 0.6 - coil * 1.0 + slash * 0.4 - throwing * 0.5;
      for (const digit of digits) digit.rotation.x = 0.25 - Math.max(coil, throwing) * 0.9 - pounce * 0.5 + Math.sin(seconds * 4 + phase + index) * 0.12;
    });
    tail.forEach((segment, index) => {
      segment.rotation.x = 0.42 + coil * 0.25 - (index ? 0 : hips.rotation.x);
      segment.rotation.y = Math.sin(seconds * 5 + phase - index * 0.8) * (0.35 + windup * 0.2);
    });
    const heat = 1 + Math.max(coil, cast) * 0.5;
    mane.forEach((lick, index) => {
      lick.scale.y = heat * (0.9 + Math.sin(seconds * (9 + index * 1.7) + phase + index * 2) * 0.22);
      lick.rotation.z = Math.sin(seconds * (6 + index) + phase) * 0.14;
      lick.rotation.x = -gait * 0.3 - pounce * 0.4;
    });
    heart.scale.set(0.8 * heat, 1.35 * heat, 0.5);
  };
  group.userData.animate(0, {});
  return group;
}

// Bog Shambler — a drowned giant in a rotting cloak: eyes in the black of its hood, dead
// branches for a crown, arms that drag on the ground, and pale fungus glowing on its back.
function buildBogShambler(type, kit) {
  const b = bossBuilder(kit);
  const cloak = kit.mat(mix(type.body, type.trim, 0.3));
  const cloakDark = kit.mat(mix(type.body, type.trim, 0.1));
  const accent = kit.mat(type.trim);
  const voidDark = kit.mat(0x0d0716);
  const moss = kit.mat(0x657650);
  const branch = kit.mat(0x4a3a35);
  const eyeGlow = kit.glow(type.eye, 1.6);
  const spore = kit.glow(type.eye, 0.9);
  const group = new THREE.Group();
  const HIP = 0.62;
  const ROBE_Y = 0.96;

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = pivot(group, side * 0.31, HIP, 0);
    b.place(leg, b.dodeca(0.25), cloak, [0, -0.2, -0.02], [0.85, 1.5, 0.97]);
    const foot = pivot(leg, 0, 0.19 - HIP, 0.12);
    b.place(foot, b.dodeca(0.24), cloakDark, [0, 0, 0], [1.05, 0.75, 1.5]);
    for (const toe of [-1, 0, 1]) b.spike(foot, accent, [toe * 0.12, -0.08, 0.26], [toe * 0.25, -0.15, 1], 0.17, 0.05);
    legs.push({ leg, foot, side });
  }

  const robe = pivot(group, 0, ROBE_Y, 0);
  b.place(robe, b.dodeca(0.61), cloak, [0, 0.12, -0.05], [1.3, 1.05, 0.88], [0.2, 0.3, 0]);
  b.place(robe, b.dodeca(0.4), cloakDark, [0, 0.42, -0.34], [1.35, 0.9, 0.9], [0.4, 0.1, 0]);
  // Tatters round the hem, each swinging on its own.
  const tatters = [];
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2 + 0.2;
    const tatter = pivot(robe, Math.sin(angle) * 0.56, -0.16, Math.cos(angle) * 0.4 - 0.05);
    tatter.rotation.y = angle;
    const strip = pivot(tatter, 0, 0, 0);
    b.place(strip, cutFacet(LEAF), index % 3 === 1 ? moss : index % 2 ? cloak : cloakDark, [0, -0.2, 0.04], [0.27, -(0.36 + (index % 3) * 0.07), 0.2]);
    tatters.push(strip);
  }
  // Fungus and moss on the hump.
  for (const [x, y, z, size] of [[-0.4, 0.66, -0.3, 0.13], [-0.22, 0.77, -0.38, 0.09], [0.45, 0.62, -0.32, 0.11], [0.26, 0.78, -0.42, 0.07]]) {
    b.place(robe, b.cylinder(0.025, 0.035, 0.12, 5), moss, [x, y, z]);
    b.place(robe, b.cone(size, size * 0.9, 7), spore, [x, y + 0.08, z]);
  }

  const head = pivot(robe, 0, 0.65, 0.28);
  b.place(head, cutFacet(SCUTE, [0, 0.44, 0.83]), cloakDark, [0, 0.02, 0.02], [0.45, 0.52, 0.61]);
  b.place(head, cutFacet(SCUTE), voidDark, [0, -0.02, 0.34], [0.32, 0.36, 0.18]);
  const maw = pivot(head, 0, -0.14, 0.4);
  b.place(maw, b.octa(0.11), spore, [0, 0, 0], [1.15, 1, 0.35]);
  for (const x of [-0.07, 0, 0.07]) b.spike(maw, voidDark, [x, 0.1, 0.05], [0, -1, 0], 0.15, 0.035);
  const eyes = [];
  for (const side of [-1, 1]) {
    eyes.push(b.place(head, b.octa(0.095), eyeGlow, [side * 0.135, 0.075, 0.44], [1.25, 0.62, 0.4], [0, 0, side * 0.42]));
    // A crown of dead branches.
    b.bar(head, branch, [side * 0.2, 0.3, 0.02], [side * 0.42, 0.68, -0.06], 0.05, 0.032, 5);
    b.spike(head, branch, [side * 0.42, 0.67, -0.06], [side * 0.15, 1, -0.2], 0.34, 0.032);
    b.spike(head, branch, [side * 0.33, 0.53, -0.03], [side * 1, 0.45, 0.2], 0.27, 0.028);
    b.spike(head, branch, [side * 0.4, 0.64, -0.05], [side * -0.6, 1, 0.3], 0.2, 0.025);
  }

  const arms = [];
  for (const side of [-1, 1]) {
    b.place(robe, cutFacet(LEAF), cloakDark, [side * 0.31, -0.4, 0.19], [0.39, 0.52, 0.42], [0.1, side * 0.24, -side * 0.23]);
    const arm = pivot(robe, side * 0.61, 0.36, -0.02);
    b.place(arm, b.dodeca(0.31), accent, [side * 0.08, -0.04, 0], [1.25, 1, 1]);
    b.place(arm, cutFacet(LEAF), moss, [side * 0.13, 0, 0.19], [0.33, 0.43, 0.25], [0, side * 0.42, side * 0.2]);
    b.place(arm, b.cylinder(0.18, 0.13, 0.53, 5), cloak, [side * 0.08, -0.32, 0]);
    const elbow = pivot(arm, side * 0.08, -0.57, 0);
    b.place(elbow, b.dodeca(0.22), cloak, [0, -0.25, 0.03], [0.86, 1.65, 0.9]);
    b.place(elbow, cutFacet(LEAF), cloakDark, [side * 0.1, -0.24, -0.1], [0.2, -0.4, 0.2], [0.2, side * 0.8, 0]);
    const claws = clawHand(b, elbow, [0, -0.46, 0.06], cloakDark, accent, 1.05);
    arms.push({ arm, elbow, digits: claws.digits, side });
  }

  group.userData.acts = true;
  group.userData.pieces = bodyPieces(group);
  const pacer = gaitClock();
  group.userData.animate = (seconds, enemy) => {
    const phase = enemy.phase || 0;
    const { gait, windup, strike, cast, flinch, landing, airborne } = pacer(seconds, enemy);
    const climb = enemy.rail?.kind === 'climb' && airborne ? Math.sin(Math.PI * enemy.rail.t) : 0;
    const idle = Math.sin(seconds * 1.6 + phase);
    const step = (enemy.walked || 0) * 4.6 + phase;
    const swing = Math.sin(step) * gait;
    // It rises to its full height with both arms spread, then falls on the player.
    const loom = ease(0.05, 0.7, windup) * (1 - ease(0, 0.55, strike));
    const fallOn = ease(0.15, 0.8, strike);
    const shudder = ease(0.6, 1, windup) * (1 - strike) * Math.sin(seconds * 40) * 0.03;

    robe.position.y = ROBE_Y + loom * 0.2 - fallOn * 0.12 - landing * 0.22 + Math.abs(Math.sin(step)) * 0.05 * gait + idle * 0.012;
    robe.rotation.x = 0.2 + climb * 0.34 - loom * 0.42 + fallOn * 0.5 + landing * 0.3 - flinch * 0.35 - cast * 0.15;
    robe.rotation.y = -swing * 0.16 + flinch * 0.25;
    robe.rotation.z = Math.cos(step) * 0.11 * gait + idle * 0.03 + shudder;
    for (const { leg, foot, side } of legs) {
      const lift = Math.max(0, side * Math.cos(step)) * 0.12 * gait;
      leg.position.y = HIP + lift - landing * 0.05;
      leg.rotation.x = enemy.flier ? 0.5 + Math.sin(seconds * 2 + side + phase) * 0.12 : -side * swing * 0.42;
      foot.rotation.x = enemy.flier ? 0.3 : -leg.rotation.x * 0.8;
    }
    head.rotation.x = -0.14 - climb * 0.28 + loom * 0.28 - fallOn * 0.35 - flinch * 0.3 - landing * 0.2;
    head.rotation.y = Math.sin(seconds * 0.9 + phase) * 0.2 * (1 - windup);
    head.rotation.z = idle * 0.07;
    const howl = Math.max(loom, fallOn * 0.8, cast * 0.8, flinch * 0.5);
    maw.scale.set(1 + howl * 0.4, 0.35 + howl * 1.5, 1);
    for (const eye of eyes) eye.scale.y = 0.62 * (1 + howl * 0.5) * ((seconds * 0.23 + phase * 0.2) % 1 < 0.03 ? 0.15 : 1);
    arms.forEach(({ arm, elbow, digits, side }, index) => {
      const reach = index ? 0.42 : 1;
      const casting = index ? cast : 0;
      arm.rotation.x = -0.26 + side * swing * 0.62 - climb * reach * 1.9 - loom * 1.35 - fallOn * 1.0 - casting * 1.6 - landing * 0.4 + flinch * 0.3;
      arm.rotation.z = side * (0.2 + loom * 1.15 - fallOn * 0.15 + airborne * 0.5 * (1 - climb) + flinch * 0.4);
      elbow.rotation.x = -0.4 - Math.max(0, -side * swing) * 0.5 - climb * (1 - reach) * 1.3 - loom * 0.9 + fallOn * 0.2 - casting * 0.4;
      const curl = Math.sin(seconds * 2.3 + phase + index * 2) * 0.18 - Math.max(loom, casting) * 0.7 + fallOn * 0.6;
      for (const digit of digits) digit.rotation.x = curl;
    });
    tatters.forEach((strip, index) => {
      strip.rotation.x = -0.12 - Math.sin(seconds * 2.4 + index * 1.3 + phase) * (0.1 + gait * 0.08) - loom * 0.3 - airborne * 0.7;
      strip.rotation.z = Math.sin(seconds * 1.9 + index * 2.1) * 0.08;
    });
  };
  group.userData.animate(0, {});
  return group;
}

// Healing Flask — the healer: a corked potion bottle on feathered wings, strapped in leather,
// with a ruby heart beating in it. `type.grand` is the big one, bound in gold. Its glass
// cracks as its word is typed (enemy.cheer), and breaking it sets the heart free (main.js):
// `heart` is what is left, `shell` the parts that fall and `shard` what the splinters are made of.
const GEM_HEART = [[0, 0.49], [-0.32, 0.78], [-0.64, 0.74], [-0.83, 0.47], [-0.78, 0.1], [-0.54, -0.26], [0, -0.9], [0.54, -0.26], [0.78, 0.1], [0.83, 0.47], [0.64, 0.74], [0.32, 0.78]];

export function buildHealingFlask(type, kit) {
  const b = bossBuilder(kit);
  const ruby = kit.glow(type.body, 0.7);
  const ember = kit.glow(type.trim, 1.5);
  const potion = kit.glow(0xc4143c, 0.6);
  const clear = kit.mat(0x9fe6dc, { transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.2, emissive: 0x4fb8b0, emissiveIntensity: 0.35 });
  const shard = kit.glow(0xc4f4ee, 0.6);
  const neckGlass = kit.mat(0x9fc9c2);
  const band = kit.mat(type.grand ? 0xd9a02e : 0x6a3f24);
  const cork = kit.mat(0xb98a55);
  const paper = kit.mat(0xe6c88f);
  const cream = kit.glow(0xf8efdc, 0.22);
  const creamDark = kit.glow(0xdccbb0, 0.15);
  const white = kit.glow(0xffffff, 0.9);
  const group = new THREE.Group();
  const REST = 1.4;
  const flight = pivot(group, 0, REST, 0);
  const bottle = pivot(flight, 0, 0, 0);
  bottle.scale.setScalar(1.25);
  const shell = [];
  const part = (...args) => { const mesh = b.place(...args); shell.push(mesh); return mesh; };

  // The heart, a cut ruby with a brighter one at its core.
  const heart = pivot(flight, 0, 0.05, 0.12);
  const GEM = 0.46;
  b.place(heart, cutFacet(GEM_HEART, [-0.06, 0.08, 0.42]), ruby, [0, 0, 0]);
  b.place(heart, cutFacet(GEM_HEART, [0, 0.05, 0.3]), ember, [0, 0.02, 0.24], [0.5, 0.5, 0.75]);

  // Clear glass above, and the potion below, filling the bottle to its belt.
  b.place(bottle, new THREE.SphereGeometry(0.62, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.52), clear, [0, 0, 0]);
  const level = pivot(bottle, 0, 0, 0);
  b.place(level, new THREE.SphereGeometry(0.605, 10, 5, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), potion, [0, 0, 0]);
  part(bottle, b.cylinder(0.2, 0.27, 0.34, 8), neckGlass, [0, 0.72, 0]);
  part(bottle, b.ring(0.235, 0.05, 8), band, [0, 0.61, 0], null, [Math.PI / 2, 0, 0]);
  part(bottle, b.ring(0.21, 0.035, 8), neckGlass, [0, 0.88, 0], null, [Math.PI / 2, 0, 0]);
  const stopper = pivot(bottle, 0, 0.98, 0);
  part(stopper, b.cylinder(0.19, 0.15, 0.24, 7), cork, [0, 0, 0]);
  // A harness: a belt, two straps under the flask, and a buckle.
  part(bottle, b.ring(0.635, 0.045, 14), band, [0, 0, 0], null, [Math.PI / 2, 0, 0]);
  for (const turn of [0.9, -0.9]) b.place(bottle, new THREE.TorusGeometry(0.635, 0.035, 5, 12, Math.PI), band, [0, 0, 0], null, [0, turn, Math.PI]);
  // Light caught on the shoulder of the glass.
  for (const [x, y, long, lean] of [[-0.33, 0.36, 0.2, -0.75], [-0.45, 0.18, 0.09, -0.4]]) {
    b.place(bottle, b.box(0.045, long, 0.02), white, [x, y, Math.sqrt(0.62 ** 2 - x * x - y * y)], null, [-0.5, -0.6, lean]);
  }
  if (type.grand) part(bottle, b.octa(0.12), ember, [0, 0, 0.67], [1, 1.2, 0.5]);
  // The label on its string, marked with a cross.
  const tag = pivot(bottle, 0.2, 0.6, 0.2);
  part(tag, b.box(0.27, 0.34, 0.03), paper, [0.06, -0.16, 0.2]);
  part(tag, b.box(0.18, 0.055, 0.02), ruby, [0.06, -0.17, 0.225]);
  part(tag, b.box(0.055, 0.18, 0.02), ruby, [0.06, -0.17, 0.225]);

  // Cracks run across the glass, one after another.
  const cracks = [
    [[-0.3, 0.32], [-0.17, 0.2], [-0.2, 0.06], [-0.06, -0.06]],
    [[0.38, 0.14], [0.24, 0.1], [0.2, -0.06], [0.32, -0.2]],
    [[-0.42, -0.1], [-0.26, -0.16], [-0.18, -0.34], [0.02, -0.4], [0.1, -0.24]],
  ].map((points) => {
    const crack = pivot(bottle, 0, 0, 0);
    const onGlass = ([x, y]) => [x, y, Math.sqrt(0.62 ** 2 - x * x - y * y)];
    for (let index = 1; index < points.length; index += 1) b.bar(crack, white, onGlass(points[index - 1]), onGlass(points[index]), 0.012, 0.009, 4);
    return crack;
  });

  // Each wing is a row of feathers on the arm and a fan of longer ones on the hand.
  const wings = [];
  const SPAN = 0.92;
  for (const side of [-1, 1]) {
    const wing = pivot(bottle, side * 0.55, 0.12, -0.15);
    const tip = pivot(wing, side * 0.5 * SPAN, 0.12 * SPAN, 0);
    shell.push(b.bar(wing, cream, [0, 0, 0], [side * 0.5 * SPAN, 0.12 * SPAN, 0], 0.09, 0.066, 5));
    shell.push(b.bar(tip, cream, [0, 0, 0], [side * 0.45 * SPAN, 0.02, 0], 0.066, 0.028, 5));
    for (let index = 0; index < 4; index += 1) {
      part(wing, cutFacet(LEAF, [0, 0, 0.3]), index % 2 ? creamDark : cream, [side * (0.06 + index * 0.14) * SPAN, (-0.17 + index * 0.02) * SPAN, -0.02 * index],
        [0.13, 0.3, 0.12], [0, 0, side * 0.1]);
    }
    for (let index = 0; index < 5; index += 1) {
      const lean = side * (0.2 + index * 0.3);
      const long = (0.3 + index * 0.035) * SPAN;
      part(tip, cutFacet(LEAF, [0, 0, 0.3]), index % 2 ? creamDark : cream, [side * index * 0.09 * SPAN + Math.sin(lean) * long * 0.7, -Math.cos(lean) * long * 0.7, -0.02 * index],
        [0.105, long, 0.12], [0, 0, lean]);
    }
    wings.push({ wing, tip, side });
  }

  group.userData.acts = true;
  Object.assign(group.userData, { flight, bottle, heart, shell, shard });
  let last = 0;
  let wingbeat = 0;
  let pulse = 0;
  let cheer = 0;
  group.userData.animate = (seconds, enemy) => {
    const delta = THREE.MathUtils.clamp(seconds - last, 0, 0.1);
    last = seconds;
    const t = seconds + (enemy.phase || 0);
    const rail = enemy.rail || {};
    const way = rail.crossTo !== undefined ? Math.sign(rail.crossTo - (rail.to?.x ?? 0)) : 0;
    const flinch = Math.max(0, enemy.flinch || 0);
    cheer += ((enemy.cheer || 0) - cheer) * Math.min(1, delta * 12);
    // Its heart quickens as its time runs out, and as its word is typed.
    const hurry = Math.max(cheer, ease(0.5, 0.9, rail.phase === 'cross' ? rail.crossT : 0));

    const swoop = t * 2.3;
    wingbeat += delta * (9 + Math.max(0, Math.cos(swoop)) * 5 + hurry * 6);
    const flap = Math.sin(wingbeat);
    for (const { wing, tip, side } of wings) {
      wing.rotation.set(0, side * -0.15, side * (0.15 + flap * 0.6));
      tip.rotation.set(0, 0, side * Math.sin(wingbeat - 0.9) * 0.5);
    }
    // The bottle hangs from its wings and swings; the potion in it stays nearly level.
    flight.position.y = REST + Math.sin(swoop) * 0.14 - flap * 0.035;
    const swing = Math.sin(t * 1.9) * 0.07 - way * 0.14 + Math.sin(seconds * 46) * flinch * 0.09;
    flight.rotation.set(0.04 - Math.cos(swoop) * 0.08 - flinch * 0.14, Math.sin(t * 0.9) * 0.16, swing);
    level.rotation.z = -swing * 0.8 + Math.sin(t * 5.2) * 0.05;
    tag.rotation.set(-0.12, 0.2, -swing * 1.6 + Math.sin(t * 4.1) * 0.1);
    stopper.position.y = 0.98 + Math.abs(Math.sin(seconds * 24)) * cheer * 0.03 + flinch * 0.05;
    cracks.forEach((crack, index) => { crack.visible = cheer > 0.5 + index * 0.17; });

    pulse = (pulse + delta * (1.05 + hurry * 0.9)) % 1;
    const beat = Math.exp(-(((pulse - 0.12) / 0.06) ** 2)) + 0.6 * Math.exp(-(((pulse - 0.34) / 0.07) ** 2));
    heart.scale.setScalar(GEM * (1 + beat * 0.16 + cheer * 0.08));
    heart.rotation.y = Math.sin(t * 1.3) * 0.3;
  };
  group.userData.animate(0, {});
  return group;
}

// Verdant Colossus — a hunched timber giant: bark hide under a mantle of moss, a tusked head
// between huge shoulders, one horn snapped off, a spined hump, one arm swollen into a clawed
// fist that rips rocks out of the ground to throw, the other holding a spiked club.
function buildVerdantColossus(type, kit) {
  const b = bossBuilder(kit);
  const hide = kit.mat(type.body);
  const hideDark = kit.mat(tone(type.body, 0.55));
  const accent = kit.mat(type.trim);
  const mossDark = kit.mat(tone(type.trim, 0.6));
  const wood = kit.mat(0x3d2a1a);
  const dark = kit.mat(0x0c120c);
  const bone = kit.mat(BONE);
  const eyeGlow = kit.glow(type.eye, 1.8);
  const group = new THREE.Group();

  const LEAN = 0.38;
  const SHIN = 0.42;
  const HIP = 0.96;
  // Everything above the legs, so that it can crouch.
  const trunk = pivot(group, 0, 0, 0);
  b.place(trunk, b.ico(0.42, 0), hideDark, [0, 0.98, -0.12], [1.3, 0.7, 1]);
  b.place(trunk, b.cylinder(0.5, 0.46, 0.14, 6), accent, [0, 1.04, -0.1], [1.15, 1, 0.9]);
  for (const [x, length] of [[-0.2, 0.52], [0.02, 0.62], [0.24, 0.46]]) {
    b.place(trunk, b.box(0.2, length, 0.04), dark, [x, 1.0 - length / 2, 0.36], null, [-0.12, 0, x * 0.3]);
  }
  for (const x of [-0.42, 0.44]) {
    b.place(trunk, b.ico(0.1, 0), bone, [x, 0.98, 0.34], [1, 1.1, 0.9]);
    b.place(trunk, b.box(0.12, 0.04, 0.04), dark, [x, 0.99, 0.43]);
  }

  const torso = pivot(trunk, 0, 1.0, -0.1);
  b.place(torso, b.ico(0.5, 1), hide, [0, 0.28, 0.06], [1.25, 0.9, 1]);
  b.place(torso, b.ico(0.72, 1), hide, [0, 0.85, 0], [1.42, 0.95, 1.05]);
  b.place(torso, b.ico(0.52, 0), hideDark, [0, 1.12, -0.34], [1.5, 0.8, 0.9]);
  // Moss hangs over the hump and shoulders in overlapping clumps.
  [[0, 1.42, -0.2, 0.62], [-0.55, 1.3, -0.12, 0.44], [0.55, 1.28, -0.12, 0.42], [-0.3, 1.38, 0.2, 0.32], [0.32, 1.36, 0.18, 0.3], [0, 1.05, -0.72, 0.46]].forEach(([x, y, z, size], index) => {
    b.place(torso, b.dodeca(size), index % 2 ? mossDark : accent, [x, y - 0.1, z], [1.15, 0.5, 1], [index * 0.7, index, x * -0.5]);
  });
  // Slabs of chest and belly.
  for (const side of [-1, 1]) {
    b.place(torso, b.dodeca(0.34), hideDark, [side * 0.36, 0.78, 0.6], [1.15, 0.85, 0.5], [0.1, side * 0.3, 0]);
    b.place(torso, b.box(0.3, 0.17, 0.1), hideDark, [side * 0.18, 0.36, 0.5], null, [-0.25, 0, 0]);
    b.place(torso, b.box(0.28, 0.15, 0.1), hideDark, [side * 0.17, 0.16, 0.4], null, [-0.5, 0, 0]);
  }
  [[-0.5, 1.36, 0.42, -0.5], [-0.18, 1.5, 0.6, -0.15], [0.2, 1.48, 0.5, 0.2], [0.52, 1.34, 0.36, 0.55], [0, 1.2, 0.44, 0]].forEach(([x, y, length, tilt], index) => {
    b.spike(torso, index === 4 ? accent : bone, [x, y - 0.1, index === 4 ? -0.7 : -0.4], [tilt, 1, index === 4 ? -1.2 : -0.5], length, 0.11);
  });

  // A pollarded tree grows from the heavy shoulder, with long bronze-green leaves.
  const copperLeaf = kit.mat(0xbca458);
  for (const [x, y, dx] of [[-0.64,1.18,-0.58],[0.68,1.09,0.38]]) {
    const fork = [x + dx, y + 0.49, -0.12];
    b.bar(torso, wood, [x,y,-0.14], fork, 0.17, 0.085, 5);
    b.bar(torso, wood, fork, [x + dx * 1.35,y + 0.91,-0.16], 0.087, 0.025);
    b.bar(torso, wood, fork, [x + dx * 1.8,y + 0.62,-0.06], 0.077, 0.03);
    for (let i = 0; i < 3; i++) b.place(torso, cutFacet(LEAF), i === 1 ? copperLeaf : accent,
      [x + dx * (1.24 + 0.32 * i), y + 0.76 - i * 0.08, -0.08], [0.18, 0.3, 0.13], [0.12, 0.2, -Math.sign(x) * (0.38 + i * 0.35)]);
  }
  const head = pivot(torso, 0, 1.22, 0.72);
  head.scale.setScalar(1.14);
  b.place(head, b.ico(0.3, 1), hide, [0, 0, 0], [1.1, 0.9, 1]);
  b.place(head, b.box(0.62, 0.13, 0.3), hideDark, [0, 0.14, 0.2], null, [0.35, 0, 0]);
  b.place(head, b.box(0.14, 0.14, 0.12), hideDark, [0, -0.02, 0.3]);
  b.place(head, b.box(0.4, 0.1, 0.2), dark, [0, -0.16, 0.2]);
  toothRow(b, head, bone, { width: 0.34, count: 4, length: 0.11, y: -0.11, z: 0.3 });
  for (const side of [-1, 1]) {
    b.place(head, b.box(0.28, 0.1, 0.12), hideDark, [side * 0.17, 0.09, 0.3], null, [0.2, 0, side * 0.4]);
    b.place(head, b.octa(0.085), eyeGlow, [side * 0.16, 0.02, 0.27], [1.5, 0.6, 0.8], [0, 0, side * 0.4]);
    b.spike(head, accent, [side * 0.3, 0, -0.02], [side * 1, 0.1, -0.4], 0.32, 0.09);
  }
  // Bull horns sweeping forward; the left one is a broken stump.
  b.bar(head, bone, [0.24, 0.16, -0.04], [0.6, 0.34, 0.04], 0.13, 0.1, 5);
  b.spike(head, bone, [0.58, 0.32, 0.04], [0.3, 0.7, 0.75], 0.6, 0.1, 5);
  b.bar(head, bone, [-0.24, 0.16, -0.04], [-0.5, 0.3, 0.02], 0.13, 0.11, 5);
  b.spike(head, bone, [-0.48, 0.28, 0.02], [-0.9, 0.7, 0.1], 0.16, 0.08, 3);
  const jaw = pivot(head, 0, -0.14, -0.02);
  b.place(jaw, b.box(0.58, 0.2, 0.46), hideDark, [0, -0.1, 0.22]);
  toothRow(b, jaw, bone, { width: 0.3, count: 3, length: 0.1, y: -0.02, z: 0.4, direction: 1, bow: 0 });
  for (const side of [-1, 1]) b.spike(jaw, bone, [side * 0.25, -0.04, 0.38], [side * 0.22, 1, 0.12], 0.42, 0.075, 5);

  // Arm 0 is the swollen fist arm, arm 1 carries the club.
  const arms = [];
  for (const side of [-1, 1]) {
    const big = side === -1;
    const girth = big ? 1.3 : 1;
    const arm = pivot(torso, side * 1.02, 0.98, 0.04);
    b.place(arm, b.dodeca(0.36 * girth), accent, [side * 0.06, 0.08, 0], [1, 0.8, 1], [0.3, 0.4, side * 0.3]);
    b.spike(arm, bone, [side * 0.1, 0.22, 0], [side * 0.6, 1, -0.1], big ? 0.5 : 0.36, 0.1);
    b.spike(arm, bone, [side * 0.26, 0.12, 0.06], [side * 1, 0.45, 0.1], big ? 0.38 : 0.28, 0.08);
    if (big) b.spike(arm, bone, [side * 0.02, 0.26, -0.18], [side * 0.2, 1, -0.6], 0.34, 0.08);
    b.place(arm, b.cylinder(0.2 * girth, 0.24 * girth, 0.66, 5), hide, [0, -0.36, 0]);
    const elbow = pivot(arm, 0, -0.7, 0);
    b.place(elbow, b.ico(0.2 * girth, 0), hideDark, [0, 0, 0]);
    b.spike(elbow, bone, [0, 0, -0.12 * girth], [0, 0.2, -1], 0.26 * girth, 0.07);
    b.place(elbow, b.cylinder(0.27 * girth, 0.19 * girth, 0.66, 5), hideDark, [0, -0.36, 0]);
    b.place(elbow, b.cylinder(0.3 * girth, 0.3 * girth, 0.16, 5), accent, [0, -0.56, 0]);
    const claws = clawHand(b, elbow, [0, -0.66, 0], hide, bone, big ? 1.55 : 1.0, big ? 4 : 3);
    arms.push({ arm, elbow, hand: claws.hand, digits: claws.digits, side });
  }
  const club = pivot(arms[1].hand, 0, -0.16, 0.06);
  b.bar(club, wood, [0, -0.3, 0], [0, 1.5, 0], 0.07, 0.22, 6);
  b.place(club, b.cylinder(0.2, 0.18, 0.12, 6), accent, [0, 0.74, 0]);
  b.place(club, b.dodeca(0.24), wood, [0, 1.5, 0], [1, 0.8, 1]);
  [[1, 0, 0, 1.0], [-1, 0, 0.2, 1.22], [0, 0, 1, 1.12], [0, 0, -1, 1.34], [0.7, 0, 0.7, 1.4], [-0.7, 0, -0.7, 1.02], [-0.6, 0.2, 0.8, 1.46], [0, 1, 0, 1.62]].forEach(([x, y, z, height]) => {
    b.spike(club, bone, [x * 0.14, height, z * 0.14], [x, y + 0.15, z], 0.3, 0.07);
  });

  const legs = [];
  for (const side of [-1, 1]) {
    const thigh = pivot(trunk, side * 0.46, HIP, -0.1);
    b.place(thigh, b.cylinder(0.29, 0.23, SHIN + 0.06, 5), hide, [0, -SHIN / 2, 0]);
    const knee = pivot(thigh, 0, -SHIN, 0);
    b.place(knee, b.ico(0.22, 0), accent, [0, 0.02, 0.06]);
    b.place(knee, b.cylinder(0.19, 0.27, SHIN, 5), hideDark, [0, -SHIN / 2, 0]);
    const foot = pivot(knee, 0, -SHIN, 0);
    b.place(foot, b.dodeca(0.29), hide, [0, 0, 0.12], [1.05, 0.42, 1.5]);
    for (const toe of [-1, 0, 1]) b.spike(foot, bone, [toe * 0.15, -0.04, 0.42], [toe * 0.2, -0.1, 1], 0.24, 0.07);
    legs.push({ thigh, knee, foot, side });
  }
  const tail = [];
  let tailParent = pivot(trunk, 0, 0.9, -0.44);
  [0.09, 0.07, 0.05].forEach((radius, index) => {
    const segment = index === 0 ? tailParent : pivot(tailParent, 0, 0, -0.4);
    b.place(segment, b.cylinder(radius * 0.75, radius, 0.44, 4), hideDark, [0, 0, -0.2], null, [-Math.PI / 2, 0, 0]);
    tail.push(segment);
    tailParent = segment;
  });
  const fork = pivot(tailParent, 0, 0, -0.4);
  for (const side of [-1, 1]) b.spike(fork, accent, [0, 0, 0], [side * 0.6, 0, -1], 0.36, 0.07);

  // The rock it tears up and throws: main.js launches the real one from this point.
  const held = b.place(arms[0].hand, b.dodeca(0.55 / type.scale), kit.mat(0x8a7f72), [0, -0.42, 0.14]);
  held.visible = false;

  group.userData.acts = true;
  group.userData.throwFrom = held;
  group.userData.pieces = bodyPieces(group).filter((piece) => piece !== held);
  const clock = rageClock();
  const throwing = throwClock();
  group.userData.marches = true;
  const walk = walkClock(trunk, legs, { hip: HIP, shin: SHIN });
  group.userData.animate = (seconds, enemy) => {
    const { phase, hurt, rage, landing, fall, talk, roar, airborne } = bossMood(enemy);
    const t = clock(seconds, rage) + phase;
    const wide = 1 + rage * 0.5;
    const breath = Math.sin(t * 1.7);
    const shake = Math.sin(seconds * 34) * hurt;

    // The throw: dig the fist in, tear a rock out, haul it back over the shoulder and whip it
    // forward.
    const { grip, dig, cock, whip, follow, since, holding } = throwing(seconds, enemy);
    held.visible = holding;

    const { turn, sway } = walk.move(seconds, enemy, Math.max(dig, cock, whip, fall));
    const sidle = sway * 0.17;
    const bend = 0.2 + breath * 0.02 + dig * 0.5 + whip * 0.32 + landing * 0.8 + rage * 0.08 + ease(0.1, 0.8, fall) * 0.85;
    trunk.position.z = -cock * 0.16 + whip * 0.25;
    trunk.rotation.y = turn - dig * 0.25 - cock * 0.4 + whip * 0.45;
    const step = cock * 0.2 - whip * 0.3;
    walk.plant(enemy, { bend, stance: [-step, step], splay: 0.1 + bend * 0.12, airborne });

    torso.rotation.x = LEAN + breath * 0.03 * wide + dig * 0.42 - cock * 0.55 + whip * 0.55 - hurt * 0.4 * (1 - fall) + landing * 0.4 + fall * 0.35;
    torso.rotation.z = sidle * 0.4 + shake * 0.03 + dig * 0.2 - cock * 0.12;
    torso.rotation.y = -turn * 0.4;
    torso.scale.z = 1 + breath * 0.03;
    head.rotation.x = -LEAN - 0.05 + Math.sin(t * 1.3) * 0.05 - dig * 0.3 + cock * 0.45 - whip * 0.35 - hurt * 0.45 * (1 - fall) - landing * 0.3 + fall * 0.5;
    head.rotation.y = -turn * 0.55 + Math.sin(t * 0.9) * 0.25 * wide * (1 - Math.max(dig, cock, whip)) + cock * 0.35 - whip * 0.4;
    head.rotation.z = shake * 0.12;
    // An idle snarl; the jaw drops for a roar as it heaves, or on a hit or a landing.
    const snarl = Math.pow(Math.max(0, Math.sin(t * 0.7 + 1)), 4);
    jaw.rotation.x = 0.06 + Math.max(snarl * 0.3, cock * 0.35, whip * 0.75, hurt * 0.45, landing * 0.7, roar * 0.7, talk * 0.55) + rage * 0.1;

    const fist = arms[0];
    const rest = -LEAN - 0.1 + breath * 0.04 + sidle * 0.6 - hurt * 0.3;
    // Raised overhead, then swept down across the body, then back to rest.
    const OVERHEAD = -3.0;
    const LOW = -0.75;
    fist.arm.rotation.x = follow > 0
      ? blend(rest, blend(OVERHEAD, LOW, THROW_RELEASE + (1 - THROW_RELEASE) * ease(0, 0.28, since)), 1 - ease(0.4, 1, since))
      : blend(rest - dig * 0.55, blend(OVERHEAD, LOW, whip), ease(0.3, 0.66, grip));
    fist.arm.rotation.z = -0.08 - hurt * 0.6 - breath * 0.03 - airborne * 1.1 - landing * 0.5 + whip * 0.35;
    fist.elbow.rotation.x = -0.25 - rage * 0.2 - cock * 0.95 + dig * 0.15 - landing * 0.2;
    const clench = -0.5 + Math.sin(t * 2.2) * 0.25 * wide - rage * 0.3;
    for (const digit of fist.digits) digit.rotation.x = held.visible ? -0.45 : follow > 0.4 ? 0.35 : dig > 0.1 ? 0.2 : clench;

    // The club rests on the shoulder and swings out as a counterweight.
    const clubArm = arms[1];
    clubArm.arm.rotation.x = -LEAN - 0.35 - sidle * 0.3 - cock * 0.5 + whip * 0.9 + hurt * 0.3 + fall * 0.5;
    clubArm.arm.rotation.z = 0.25 + hurt * 0.6 + breath * 0.03 + airborne * 0.9 + Math.max(dig, cock, whip, landing) * 0.45;
    clubArm.elbow.rotation.x = -1.15 + Math.sin(t * 1.7 + 1) * 0.06 * wide + Math.max(cock, whip) * 0.4 + fall * 0.8;
    clubArm.hand.rotation.x = -0.2;
    club.rotation.x = 1.35 + Math.sin(t * 1.7) * 0.06 * wide;
    club.rotation.z = -0.18;
    for (const digit of clubArm.digits) digit.rotation.x = -1.2;
    for (let index = 0; index < tail.length; index += 1) {
      tail[index].rotation.x = 0.3 - Math.max(cock, landing) * 0.35;
      tail[index].rotation.y = Math.sin(t * 2.6 - index * 0.8) * 0.35 * wide - whip * 0.3;
    }
  };
  group.userData.animate(0, {});
  return group;
}

// Glacial Titan — a hunched ice golem: a slit-eyed head sunk under a brow of shards, a
// cracked chest lit from inside, one shoulder overgrown with crystal, a boulder fist on
// one arm and a jagged ice blade for the other.
function buildGlacialTitan(type, kit) {
  const b = bossBuilder(kit);
  const rock = kit.mat(mix(type.body, type.trim, 0.24));
  const rockDark = kit.mat(mix(type.body, type.trim, 0.06));
  const frost = kit.mat(mix(type.body, type.trim, 0.72));
  const crystal = kit.glow(type.trim, 0.45);
  const coreGlow = kit.glow(mix(type.trim, 0xffffff, 0.4), 1.5);
  const eyeGlow = kit.glow(type.eye, 1.9);
  const group = new THREE.Group();

  // The trunk carries everything above the feet, so that it can crouch.
  const SHIN = 0.36;
  const HIP = 0.86;
  const trunk = pivot(group, 0, 0, 0);
  b.place(trunk, b.dodeca(0.42), rockDark, [0, 0.86, -0.04], [1.45, 0.7, 1], [0.2, 0.4, 0]);
  const legs = [];
  for (const side of [-1, 1]) {
    const thigh = pivot(trunk, side * 0.54, HIP, -0.02);
    b.place(thigh, b.dodeca(0.31), rock, [0, -0.12, 0.02], [1, 1.15, 1], [0.4, side * 0.5, 0]);
    const knee = pivot(thigh, 0, -SHIN, 0);
    b.place(knee, b.dodeca(0.22), frost, [0, 0.02, 0.12], [1.05, 0.95, 0.8]);
    b.spike(knee, crystal, [0, 0.06, 0.24], [side * 0.3, 0.7, 1], 0.3, 0.09);
    b.place(knee, b.cylinder(0.23, 0.32, SHIN, 5), rockDark, [0, -SHIN / 2, 0]);
    const foot = pivot(knee, 0, -SHIN, 0);
    b.place(foot, b.dodeca(0.34), frost, [0, 0, 0.1], [1.1, 0.42, 1.5]);
    for (const toe of [-1, 1]) b.spike(foot, crystal, [toe * 0.14, -0.02, 0.5], [toe * 0.2, 0.2, 1], 0.26, 0.09);
    legs.push({ thigh, knee, foot, side });
  }

  const LEAN = 0.3;
  const torso = pivot(trunk, 0, 0.94, -0.06);
  b.place(torso, b.dodeca(0.44), rockDark, [0, 0.3, 0.04], [1.25, 0.9, 0.95], [0.3, 0.2, 0]);
  b.place(torso, b.dodeca(0.8), rock, [0, 0.98, -0.04], [1.42, 0.92, 0.95], [0.2, 0.3, 0.1]);
  b.place(torso, b.dodeca(0.5), rockDark, [0, 1.3, -0.4], [1.6, 0.8, 0.9], [0.5, 0, 0]);
  // The chest is split down the middle; light comes through the crack and its branches.
  const core = pivot(torso, 0, 0.84, 0.6);
  for (const [x, y, turn, size] of [[0.05, 0.2, -0.4, 0.12], [-0.05, -0.06, 0.5, 0.13], [0.05, -0.32, -0.35, 0.11], [0.2, 0.1, -1.2, 0.07], [-0.2, -0.2, 1.1, 0.07]]) {
    b.place(core, b.octa(size), coreGlow, [x, y, 0.04], [0.55, 2.2, 0.45], [0, 0, turn]);
  }
  for (const side of [-1, 1]) {
    b.place(torso, b.dodeca(0.4), frost, [side * 0.43, 0.96, 0.52], [1.02, 1.1, 0.42], [0.1, side * 0.35, side * 0.2]);
    b.place(torso, b.dodeca(0.26), frost, [side * 0.26, 0.42, 0.46], [1, 0.9, 0.4], [-0.2, side * 0.3, 0]);
  }
  [[-0.3, 1.5, 0.5, -0.3], [0.1, 1.56, 0.62, 0.1], [0.42, 1.46, 0.4, 0.4]].forEach(([x, y, length, tilt]) => {
    b.spike(torso, crystal, [x, y - 0.1, -0.5], [tilt, 1, -0.7], length, 0.13);
  });

  // A glacier calving at one shoulder: tall sapphire prisms, tipped in milky ice.
  for (const [x,y,lean,height] of [[-0.68,1.17,0.42,0.74],[-0.91,1.03,0.75,0.64],[-1.08,0.92,1.02,0.46],[0.76,1.09,-0.5,0.43]]) {
    const shard = pivot(torso, x, y, -0.07);
    shard.rotation.z = lean;
    b.place(shard, b.cylinder(0.16, 0.22, height, 5), crystal, [0, height / 2, 0]);
    b.place(shard, b.cone(0.17, 0.27, 5), frost, [0, height + 0.13, 0]);
  }
  const head = pivot(torso, 0, 1.44, 0.52);
  b.place(head, b.dodeca(0.26), rockDark, [0, 0, 0], [1.2, 0.95, 1], [0.3, 0.5, 0]);
  b.place(head, b.box(0.56, 0.13, 0.3), frost, [0, 0.11, 0.14], null, [0.35, 0, 0]);
  b.place(head, b.box(0.34, 0.1, 0.1), kit.mat(0x05080c), [0, -0.12, 0.22]);
  toothRow(b, head, crystal, { width: 0.34, count: 4, length: 0.15, y: -0.07, z: 0.26, bow: 0.03, lean: 0 });
  for (const side of [-1, 1]) {
    b.place(head, b.box(0.28, 0.09, 0.12), frost, [side * 0.16, 0.05, 0.25], null, [0.2, 0, side * 0.42]);
    b.place(head, b.box(0.19, 0.07, 0.06), eyeGlow, [side * 0.15, -0.02, 0.3], null, [0, 0, side * 0.4]);
  }
  [[-0.2, 0.3, -0.5], [-0.05, 0.42, -0.1], [0.12, 0.34, 0.3], [0.25, 0.22, 0.7]].forEach(([x, length, tilt]) => {
    b.spike(head, crystal, [x, 0.14, 0], [tilt, 1, -0.15], length, 0.07);
  });
  const jaw = pivot(head, 0, -0.14, 0);
  b.place(jaw, b.box(0.5, 0.14, 0.36), frost, [0, -0.08, 0.14]);
  toothRow(b, jaw, crystal, { width: 0.4, count: 4, length: 0.22, y: -0.04, z: 0.28, direction: 1, bow: 0.03, lean: 0.1 });

  // Arm 0 ends in the boulder fist, arm 1 in the blade.
  const arms = [];
  for (const side of [-1, 1]) {
    const heavy = side === -1;
    const arm = pivot(torso, side * 1.16, 1.2, 0);
    b.place(arm, b.dodeca(heavy ? 0.5 : 0.4), frost, [side * 0.02, 0.06, 0], null, [side * 0.4, 0.2, 0.3]);
    const shards = heavy
      ? [[0, 0.84, 0.1, 0], [0.26, 0.66, 0.55, 0.1], [-0.22, 0.64, -0.3, -0.1], [0.12, 0.56, 0.2, 0.5], [0.4, 0.44, 1.1, -0.1], [-0.05, 0.5, -0.1, -0.6]]
      : [[0.05, 0.56, 0.25, 0], [0.26, 0.4, 0.8, 0.2], [-0.1, 0.2, -0.2, -0.3]];
    shards.forEach(([dx, height, tilt, depth]) => {
      b.spike(arm, crystal, [side * dx, 0.16, depth * 0.3], [side * tilt, 1, depth], height, 0.07 + height * 0.09);
    });
    b.place(arm, b.cylinder(0.2, 0.27, 0.56, 5), rockDark, [0, -0.4, 0]);
    const elbow = pivot(arm, 0, -0.7, 0);
    b.place(elbow, b.dodeca(0.24), rock, [0, 0, 0]);
    arms.push({ arm, elbow, side });
  }
  const fist = arms[0].elbow;
  b.place(fist, b.cylinder(0.24, 0.34, 0.6, 5), rock, [0, -0.32, 0]);
  b.place(fist, b.dodeca(0.46), frost, [0, -0.82, 0.04], [1, 0.95, 1], [0.3, 0.6, 0]);
  [[-0.3, -0.9, 0.2, -1, -0.3, 0.6], [0, -1.02, 0.34, 0, -0.5, 1], [0.28, -0.94, 0.2, 1, -0.4, 0.6], [-0.1, -1.16, 0, -0.2, -1, 0.2], [0.2, -0.6, 0.3, 0.6, 0.3, 1]].forEach(([x, y, z, dx, dy, dz]) => {
    b.spike(fist, crystal, [x, y, z], [dx, dy, dz], 0.34, 0.1);
  });
  // The lump of ice it tears up to throw, frozen to the knuckles.
  const held = b.place(fist, b.dodeca(0.46), crystal, [0, -1.42, 0.12]);
  const blade = arms[1].elbow;
  b.place(blade, b.cylinder(0.22, 0.2, 0.4, 5), rock, [0, -0.2, 0]);
  b.place(blade, b.octa(0.3), crystal, [0, -0.86, 0.04], [0.42, 2.3, 0.95]);
  b.place(blade, b.octa(0.2), crystal, [0, -0.5, 0.2], [0.4, 1.6, 0.8], [0.5, 0, 0]);
  b.spike(blade, crystal, [0, -0.36, -0.1], [0, -0.3, -1], 0.36, 0.09);

  // Chips of ice turning slowly around the shoulders.
  const chips = pivot(torso, 0, 1.3, -0.1);
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    b.place(chips, b.octa(index % 2 ? 0.07 : 0.1), crystal, [Math.cos(angle) * 1.5, Math.sin(index * 2.1) * 0.2, Math.sin(angle) * 1.1], [0.7, 1.8, 0.7], [index, 0, index * 0.7]);
  }

  group.userData.acts = true;
  group.userData.throwFrom = held;
  group.userData.pieces = bodyPieces(group).filter((piece) => piece !== held);
  const clock = rageClock();
  const throwing = throwClock();
  group.userData.marches = true;
  const walk = walkClock(trunk, legs, { hip: HIP, shin: SHIN, toes: 0.18 });
  group.userData.animate = (seconds, enemy) => {
    const { phase, hurt, rage, landing, fall, talk, roar, airborne } = bossMood(enemy);
    const t = clock(seconds, rage) + phase;
    const wide = 1 + rage * 0.5;
    const breath = Math.sin(t * 1.4);
    const shake = Math.sin(seconds * 36) * hurt;
    const reel = hurt * (1 - fall);
    // It drives its fist into the ground, tears up a lump of ice and brings it over.
    const { grip, dig, cock, whip, follow, since, holding } = throwing(seconds, enemy);
    held.visible = holding;

    const { turn, sway } = walk.move(seconds, enemy, Math.max(dig, cock, whip, fall));
    const sidle = sway * 0.18;
    const bend = 0.18 + breath * 0.02 + dig * 0.55 + whip * 0.3 + landing * 0.8 + ease(0.1, 0.8, fall) * 0.9;
    trunk.position.z = -cock * 0.18 + whip * 0.28;
    trunk.rotation.y = turn - dig * 0.25 - cock * 0.4 + whip * 0.45;
    trunk.rotation.z = -sway * 0.06;
    const step = cock * 0.2 - whip * 0.3;
    walk.plant(enemy, { bend, stance: [-step, step], splay: 0.06 + bend * 0.12, airborne, tuck: [0.6, 0.6] });

    torso.rotation.x = LEAN + breath * 0.03 * wide + dig * 0.4 - cock * 0.55 + whip * 0.55 - reel * 0.4 + landing * 0.4 - roar * 0.2 + fall * 0.4;
    torso.rotation.z = sidle * 0.4 + shake * 0.03 + dig * 0.2 - cock * 0.12;
    torso.rotation.y = Math.sin(t * 0.7) * 0.06 - turn * 0.4;
    head.rotation.x = -LEAN + 0.02 - dig * 0.3 + cock * 0.45 - whip * 0.35 - reel * 0.4 - landing * 0.3 - roar * 0.15 + fall * 0.45;
    head.rotation.y = -turn * 0.55 + Math.sin(t * 0.8) * 0.26 * wide * (1 - Math.max(dig, cock, whip)) + cock * 0.35 - whip * 0.4;
    head.rotation.z = shake * 0.1;
    const groan = Math.pow(Math.max(0, Math.sin(t * 0.6 + 2)), 4);
    jaw.rotation.x = 0.05 + Math.max(groan * 0.3, cock * 0.35, whip * 0.7, hurt * 0.4, landing * 0.6, roar * 0.65, talk * 0.5) + rage * 0.08;
    const pulse = (1 + rage * 0.35 + Math.sin(t * 2.6) * (0.08 + rage * 0.25) + cock * 0.4) * (1 - fall * 0.7);
    core.scale.set(pulse, (1 + (pulse - 1) * 0.3), 1);

    const heavy = arms[0];
    const rest = -LEAN - 0.05 + breath * 0.05 + sidle * 0.7 - reel * 0.3;
    const OVERHEAD = -2.95;
    const LOW = -0.7;
    heavy.arm.rotation.x = follow > 0
      ? blend(rest, blend(OVERHEAD, LOW, THROW_RELEASE + (1 - THROW_RELEASE) * ease(0, 0.28, since)), 1 - ease(0.4, 1, since))
      : blend(rest - dig * 0.5, blend(OVERHEAD, LOW, whip), ease(0.3, 0.66, grip));
    heavy.arm.rotation.z = -0.1 - reel * 0.6 - airborne * 0.9 - landing * 0.4 + whip * 0.35 + cock * 0.12;
    heavy.elbow.rotation.x = -0.3 - rage * 0.2 - cock * 0.75 + dig * 0.2 - landing * 0.2 + fall * 0.2;
    // The blade is carried low and forward, and thrown out behind as a counterweight.
    const bladeArm = arms[1];
    bladeArm.arm.rotation.x = -LEAN - 0.3 - sidle * 0.6 - cock * 0.6 + whip * 1.1 + reel * 0.3 - landing * 0.3 + fall * 0.3;
    bladeArm.arm.rotation.z = 0.16 + reel * 0.6 + airborne * 0.9 + Math.max(dig, cock, whip, landing) * 0.45 + roar * 0.4;
    bladeArm.elbow.rotation.x = -0.7 + Math.sin(t * 1.4 + 1) * 0.08 * wide + Math.max(cock, whip) * 0.3 + fall * 0.5;
    chips.rotation.y = t * 0.5;
    chips.position.y = 1.3 + Math.sin(t * 1.1) * 0.06 - fall * 0.8;
    const scatter = 1 + hurt * 0.25 + rage * 0.08 + landing * 0.4;
    chips.scale.set(scatter, 1, scatter);
  };
  group.userData.animate(0, {});
  return group;
}

// Magma Sovereign — a molten king cobra reared over the player: spiked rock coils with
// lava in the seams, a jagged veined hood, a horned head with long fangs and a burning
// throat, a raised tail blade and embers rising from the coils.
function buildMagmaSovereign(type, kit) {
  const b = bossBuilder(kit);
  const rock = kit.mat(mix(type.body, 0x8a5a40, 0.36));
  const rockDark = kit.mat(mix(type.body, 0x140806, 0.35));
  const hoodRock = kit.mat(mix(type.body, 0x8a5a40, 0.14), { side: THREE.DoubleSide });
  const belly = kit.mat(mix(type.trim, 0x6a2a1a, 0.62));
  const lava = kit.glow(type.trim, 1.5);
  const bone = kit.mat(BONE);
  const maw = kit.mat(0x140403);
  const eyeGlow = kit.glow(type.eye, 1.9);
  const group = new THREE.Group();

  // One tapering coil runs from the tail to the raised neck. Slightly uneven
  // radii leave a broken line of fire visible between turns.
  const coils = pivot(group, 0, 0, 0);
  const spine = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const angle = t * Math.PI * 4.4 + 0.7;
    const r = 0.99 - 0.63 * t + 0.055 * Math.sin(angle * 3);
    spine.push(new THREE.Vector3(r * Math.cos(angle), 0.28 + t * 0.71, r * Math.sin(angle) - 0.08 * t));
  }
  const coil = new THREE.CatmullRomCurve3(spine);
  b.place(coils, new THREE.TubeGeometry(coil, 54, 0.29, 7, false), rock, [0,0,0]);
  const seam = pivot(coils, 0, 0.02, 0);
  for (let i = 1; i < spine.length; i += 2) {
    const point = spine[i];
    const angle = Math.atan2(point.x, point.z);
    b.place(seam, cutFacet(SCUTE), i % 4 === 1 ? belly : lava,
      [point.x + 0.27 * Math.sin(angle), point.y, point.z + 0.27 * Math.cos(angle)],
      [0.19, 0.095, 0.075], [0, angle, 0.22]);
  }
  for (let index = 0; index < 11; index += 1) {
    const angle = (index / 11) * Math.PI * 2 + 0.3;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    if (index % 2) b.place(coils, b.octa(0.1), lava, [x * 1.14, 0.28, z * 1.14], [0.5, 1.5, 0.5], [0, -angle, 0.5]);
    else b.spike(coils, rockDark, [x * 1.02, 0.36, z * 1.02], [x, 0.55, z], 0.4, 0.13);
  }

  const tail = [];
  let tailParent = pivot(group, 0.72, 0.3, 0.66);
  [0.24, 0.18, 0.12].forEach((radius, index) => {
    const segment = index === 0 ? tailParent : pivot(tailParent, 0.4, 0, 0);
    b.place(segment, b.cylinder(radius * 0.72, radius, 0.46, 5), rockDark, [0.2, 0, 0], null, [0, 0, -Math.PI / 2]);
    b.spike(segment, rock, [0.2, radius * 0.7, 0], [0.3, 1, 0], 0.2, 0.07);
    tail.push(segment);
    tailParent = segment;
  });
  const tailBlade = pivot(tailParent, 0.4, 0, 0);
  b.place(tailBlade, b.octa(0.16), lava, [0.2, 0, 0], [2.2, 0.8, 0.5]);
  for (const side of [-1, 1]) b.spike(tailBlade, rockDark, [0.02, 0, 0], [0.5, side, 0], 0.26, 0.06);
  tail.push(tailBlade);

  // The neck is a chain of segments, each hinged on the one below so the whole column can sway.
  const neck = [];
  let neckParent = pivot(group, 0, 0.9, -0.2);
  [0.35, 0.33, 0.3, 0.27, 0.24].forEach((radius, index) => {
    const segment = index === 0 ? neckParent : pivot(neckParent, 0, 0.35, 0);
    b.place(segment, b.cylinder(radius * 0.92, radius, 0.42, 6), rock, [0, 0.175, 0]);
    b.place(segment, b.box(radius * 1.3, 0.26, 0.1), belly, [0, 0.175, radius * 0.84]);
    b.place(segment, b.box(radius * 1.4, 0.06, 0.08), lava, [0, 0.35, radius * 0.86]);
    b.spike(segment, rockDark, [0, 0.18, -radius * 0.8], [0, 0.6, -1], 0.3, 0.09);
    neck.push(segment);
    neckParent = segment;
  });

  const HOOD_TIPS = [[0.1, 1.0, 0], [0.62, 0.9, 0.08], [1.02, 0.5, 0.16], [1.08, -0.02, 0.16], [0.78, -0.5, 0.08], [0.28, -0.78, 0], [0, -0.6, 0]].map(([x, y, z]) => [x * 0.9, y * 0.9, z]);
  const hood = pivot(neck[3], 0, 0.16, -0.14);
  for (const side of [-1, 1]) {
    hood.add(kit.mesh(fanGeometry(side, [0, 0.05, -0.02], HOOD_TIPS, [0.1, 0.2, 0.2, 0.2, 0.16, 0]), hoodRock));
    HOOD_TIPS.slice(0, 6).forEach(([x, y, z], index) => {
      b.spike(hood, rockDark, [side * x * 0.97, y * 0.97, z], [side * x, y - 0.05, 0.1], 0.2, 0.06);
      if (index > 0) b.bar(hood, lava, [side * 0.16, 0.05, 0.04], [side * x * 0.8, y * 0.8, z + 0.05], 0.035, 0.012);
    });
  }

  // A pair of furnace eyes cut into the cobra's hood, visible behind the real head.
  for (const side of [-1, 1]) {
    const eye = pivot(hood, side * 0.58, 0.31, 0.17);
    eye.rotation.z = side * 0.48;
    b.place(eye, cutFacet(SCUTE), belly, [0, 0, 0], [0.38, 0.31, 0.17]);
    b.place(eye, b.octa(0.2), lava, [0, 0, 0.1], [1.4, 0.7, 0.24]);
    b.place(eye, b.octa(0.13), rockDark, [0, 0, 0.15], [0.32, 0.91, 0.18]);
  }
  const head = pivot(neckParent, 0, 0.38, 0);
  head.scale.setScalar(1.25);
  b.place(head, b.ico(0.3, 1), rock, [0, 0.05, 0.12], [1.2, 0.7, 1.35]);
  b.place(head, b.cylinder(0.14, 0.3, 0.6, 4), rock, [0, 0.02, 0.46], [1.2, 1, 0.5], [Math.PI / 2, 0, 0]);
  b.place(head, b.box(0.36, 0.05, 0.56), maw, [0, -0.08, 0.36]);
  for (const side of [-1, 1]) {
    b.place(head, b.box(0.28, 0.09, 0.26), rockDark, [side * 0.19, 0.2, 0.3], null, [0.2, 0, side * 0.42]);
    b.place(head, b.box(0.19, 0.06, 0.07), eyeGlow, [side * 0.21, 0.12, 0.4], null, [0, side * 0.5, side * 0.38]);
    b.spike(head, bone, [side * 0.13, -0.06, 0.62], [side * 0.05, -1, 0.15], 0.4, 0.055, 5);
    b.spike(head, bone, [side * 0.2, -0.06, 0.42], [0, -1, 0.05], 0.14, 0.035);
    b.spike(head, bone, [side * 0.22, -0.06, 0.24], [0, -1, 0], 0.12, 0.035);
    b.spike(head, rockDark, [side * 0.3, 0.1, 0.02], [side * 1, 0.55, -0.6], 0.5, 0.09);
    b.place(head, b.octa(0.045), lava, [side * 0.67, 0.31, -0.2]);
  }
  [[-0.2, 0.3, -0.45], [-0.1, 0.4, -0.2], [0, 0.5, 0], [0.1, 0.4, 0.2], [0.2, 0.3, 0.45]].forEach(([x, length, tilt]) => {
    b.spike(head, rockDark, [x, 0.2, 0.02], [tilt, 1, -0.55], length, 0.075);
    b.place(head, b.octa(0.04), lava, [x + tilt * length * 0.82, 0.2 + length * 0.86, 0.02 - length * 0.48]);
  });
  const jaw = pivot(head, 0, -0.1, 0.02);
  b.place(jaw, b.cylinder(0.1, 0.26, 0.6, 4), rockDark, [0, -0.06, 0.34], [1.1, 1, 0.35], [Math.PI / 2, 0, 0]);
  const throat = pivot(head, 0, -0.12, 0.12);
  b.place(throat, b.ico(0.1, 0), lava, [0, 0, 0.1], [1.3, 0.5, 1.8]);
  for (const side of [-1, 1]) {
    b.spike(jaw, bone, [side * 0.1, -0.02, 0.56], [0, 1, 0.05], 0.2, 0.04);
    b.spike(jaw, bone, [side * 0.17, -0.02, 0.38], [0, 1, 0], 0.11, 0.03);
  }
  // The gob of lava it spits.
  const held = b.place(head, b.ico(0.2, 1), lava, [0, -0.13, 0.62]);
  const tongue = pivot(jaw, 0, 0.0, 0.42);
  b.place(tongue, b.box(0.04, 0.02, 0.3), lava, [0, 0, 0.15]);
  for (const side of [-1, 1]) b.place(tongue, b.box(0.03, 0.02, 0.14), lava, [side * 0.04, 0, 0.35], null, [0, side * 0.45, 0]);

  // Embers that rise from the coils and burn out.
  const embers = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = index * 2.4;
    const ember = b.place(group, b.octa(0.06), lava, [Math.cos(angle) * 1.05, 0.5, Math.sin(angle) * 0.9]);
    embers.push(ember);
  }

  const NECK_BEND = [-0.25, 0.15, 0.3, 0.35, 0.3];
  // What each part of the neck adds as it lashes forward, and as it collapses.
  const NECK_LASH = [0.55, 0.4, 0.05, -0.15, -0.25];
  const NECK_FALL = [0.35, 0.3, 0.3, 0.3, 0.25];
  group.userData.acts = true;
  group.userData.breathesFire = true;
  group.userData.throwFrom = held;
  group.userData.pieces = bodyPieces(group).filter((piece) => piece !== held);
  const clock = rageClock();
  const throwing = throwClock();
  group.userData.animate = (seconds, enemy) => {
    const { phase, hurt, rage, landing, fall, talk, roar, airborne } = bossMood(enemy);
    const t = clock(seconds, rage) + phase;
    const wide = 1 + rage * 0.6;
    const shake = Math.sin(seconds * 35) * hurt;
    const reel = hurt * (1 - fall);
    // It draws back into an S with its hood spread and its throat filling, then lashes out.
    const { grip, dig, cock, whip, holding } = throwing(seconds, enemy);
    const rear = Math.max(dig * 0.5, cock);
    held.visible = holding;
    held.scale.setScalar(0.15 + ease(0.2, 0.9, grip) * 1.0 + Math.sin(seconds * 28) * 0.05);

    // The coils slide as it moves, and bunch up when it lands.
    const squash = 1 - landing * 0.28 - fall * 0.2 + rear * 0.05;
    coils.scale.set(1 + (1 - squash) * 0.4, squash, 1 + (1 - squash) * 0.4);
    coils.rotation.y = Math.sin((enemy.walked || 0) * 0.55 + t * 0.35) * 0.3 - rear * 0.2 + whip * 0.25;
    neck[0].position.y = 0.9 * squash;
    neck[0].position.z = -0.2 - rear * 0.2 + whip * 0.25;
    let bend = 0;
    neck.forEach((segment, index) => {
      // Rearing back for a strike straightens the column; a hit throws it back further.
      segment.rotation.x = NECK_BEND[index] + Math.sin(t * 1.3 - index * 0.5) * 0.06 * wide
        - (rear * 0.26 + reel * 0.2 + roar * 0.08) * (index > 0 ? 1 : 0.6) + whip * NECK_LASH[index]
        + landing * (index % 2 ? 0.3 : -0.1) + fall * NECK_FALL[index] - airborne * 0.1;
      segment.rotation.z = Math.sin(t * 1.6 - index * 0.7) * 0.11 * wide * (1 - Math.max(rear, whip) * 0.7) + shake * 0.03 + fall * 0.1;
      bend += segment.rotation.x;
    });
    // A hiss every few seconds: the jaw drops and the tongue darts out.
    const hiss = Math.max(Math.pow(Math.max(0, Math.sin(t * 1.1)), 4), rear * 0.7, whip * 1.2, reel * 0.8, roar, talk * 0.7, landing * 0.8);
    head.rotation.x = 0.4 - bend * (1 - fall * 0.55) + Math.sin(t * 1.3) * 0.06 - hiss * 0.2 + fall * 0.2;
    head.rotation.y = Math.sin(t * 0.9) * 0.3 * wide * (1 - Math.max(rear, whip));
    head.rotation.z = shake * 0.1;
    jaw.rotation.x = (0.26 + hiss * 0.55) * (1 - fall * 0.4);
    tongue.scale.z = holding ? 0.2 : 0.35 + hiss * 0.9 + Math.sin(seconds * 14 + phase) * 0.08;
    const heat = (0.8 + hiss * 0.5 + rage * 0.3 + Math.sin(seconds * 16 + phase) * 0.07) * (1 - fall * 0.5);
    throat.scale.set(heat, heat, heat);
    const flare = 1 + Math.sin(t * 1.8) * 0.06 * wide + rear * 0.26 - whip * 0.12 + roar * 0.18 + rage * 0.06 - reel * 0.1 - fall * 0.45 + landing * 0.15;
    hood.scale.set(flare, 1 + (flare - 1) * 0.5, 1);
    seam.scale.setScalar(1 + rage * 0.024 + Math.sin(t * 2.8) * 0.012);
    for (let index = 0; index < tail.length; index += 1) {
      tail[index].rotation.y = (index === 0 ? 0.5 : 0.1) + Math.sin(t * 2.4 - index * 0.9) * 0.22 * wide;
      tail[index].rotation.z = ((index === 0 ? 0.1 : 0.42) + rear * 0.2 - whip * 0.15) * (1 - fall * 0.8) + Math.sin(seconds * 40) * (hurt + rage * 0.3 + rear * 0.5) * (index === 3 ? 0.12 : 0);
    }
    for (let index = 0; index < embers.length; index += 1) {
      const rise = (t * (0.22 + index * 0.03) + index * 0.37) % 1;
      const size = (1 - rise) * (1 + rage * 0.8);
      embers[index].position.y = 0.5 + rise * (1.6 + rage * 0.8);
      embers[index].rotation.y = t * 3 + index;
      embers[index].scale.set(size, size * 1.6, size);
    }
  };
  group.userData.animate(0, {});
  return group;
}

// Stellar Dreadnought — a towering star knight in black plate: a horned helm with a
// slanted visor sunk in its gorget, stacked spiked pauldrons, a star burning in the
// breastplate, a spiked tower shield, a great morning star held high and a torn cape.
export function buildStellarDreadnought(type, kit) {
  const b = bossBuilder(kit);
  const plate = kit.mat(mix(type.body, 0x4a5a7c, 0.5));
  const plateDark = kit.mat(mix(type.body, 0x4a5a7c, 0.22));
  const gold = kit.mat(type.trim);
  const goldDark = kit.mat(tone(type.trim, 0.55));
  const cloth = kit.mat(tone(type.trim, 0.38), { side: THREE.DoubleSide });
  const dark = kit.mat(0x020408);
  const eyeGlow = kit.glow(type.eye, 1.9);
  const lamp = kit.glow(type.trim, 1.3);
  const group = new THREE.Group();

  // The trunk carries everything above the greaves, so that it can bend its knees.
  const SHIN = 0.43;
  const HIP = 0.99;
  const trunk = pivot(group, 0, 0, 0);
  b.place(trunk, b.cylinder(0.46, 0.52, 0.34, 6), plateDark, [0, 1.04, 0], [1.05, 1, 0.78]);
  b.place(trunk, b.box(1.06, 0.1, 0.78), gold, [0, 1.2, 0]);
  b.place(trunk, b.octa(0.1), lamp, [0, 1.2, 0.4], [1, 1, 0.4]);
  for (const [x, z, turn, length] of [[0, 0.4, 0, 0.5], [-0.36, 0.34, -0.5, 0.4], [0.36, 0.34, 0.5, 0.4], [-0.54, 0.06, -1.4, 0.34], [0.54, 0.06, 1.4, 0.34]]) {
    b.place(trunk, b.box(0.3, length, 0.07), plate, [x, 1.14 - length / 2, z], null, [-0.14, turn, 0]);
    b.place(trunk, b.cone(0.15, 0.2, 3), gold, [x, 1.14 - length - 0.08, z + 0.03], [1, 1, 0.3], [Math.PI - 0.14, turn, 0]);
  }
  const legs = [];
  for (const side of [-1, 1]) {
    const thigh = pivot(trunk, side * 0.4, HIP, 0);
    b.place(thigh, b.cylinder(0.24, 0.19, 0.46, 5), plate, [0, -0.2, 0]);
    const knee = pivot(thigh, 0, -SHIN, 0);
    b.place(knee, b.ico(0.18, 0), gold, [0, 0, 0.06]);
    b.spike(knee, gold, [0, 0.02, 0.18], [0, 0.5, 1], 0.24, 0.07);
    b.place(knee, b.cylinder(0.17, 0.23, SHIN, 5), plateDark, [0, -SHIN / 2, 0]);
    const foot = pivot(knee, 0, -SHIN, 0);
    b.place(foot, b.box(0.38, 0.18, 0.56), plate, [0, -0.04, 0.1]);
    b.spike(foot, gold, [0, -0.06, 0.36], [0, 0.15, 1], 0.24, 0.1);
    legs.push({ thigh, knee, foot, side });
  }

  const TORSO_Y = 1.24;
  const torso = pivot(trunk, 0, TORSO_Y, 0);
  b.place(torso, b.ico(0.66, 1), plate, [0, 0.46, 0], [1.3, 1.04, 0.88]);
  b.place(torso, b.cylinder(0.36, 0.46, 0.3, 6), plateDark, [0, 0.98, 0.0]);
  b.place(torso, b.cylinder(0.4, 0.38, 0.08, 6), gold, [0, 1.12, 0.0]);
  // The star in the breastplate, behind a gold collar of plates.
  const star = pivot(torso, 0, 0.48, 0.57);
  b.place(star, b.octa(0.16), lamp, [0, 0, 0], [0.5, 2.1, 0.3]);
  b.place(star, b.octa(0.16), lamp, [0, 0, 0], [1.7, 0.5, 0.3]);
  b.place(star, b.octa(0.1), eyeGlow, [0, 0, 0.03], [1, 1, 0.4]);
  for (const side of [-1, 1]) {
    b.place(torso, b.box(0.42, 0.12, 0.1), gold, [side * 0.34, 0.82, 0.46], null, [-0.3, 0, side * 0.5]);
    b.place(torso, b.box(0.36, 0.1, 0.1), goldDark, [side * 0.3, 0.14, 0.5], null, [0.2, 0, side * -0.45]);
  }
  const cape = pivot(torso, 0, 0.92, -0.5);
  cape.add(kit.mesh(fanGeometry(1, [0, 0, 0], [[-1.0, 0.0, 0.2], [-1.05, -1.2, 0], [-0.7, -2.0, -0.2], [-0.3, -1.55, -0.3], [0.1, -2.05, -0.3], [0.5, -1.5, -0.24], [0.85, -1.95, -0.14], [1.05, -1.0, 0], [1.0, 0.0, 0.2]], [0.04, 0.2, 0.4, 0.36, 0.42, 0.36, 0.2, 0.04]), cloth));

  const head = pivot(torso, 0, 1.08, 0.06);
  b.place(head, b.cylinder(0.23, 0.27, 0.44, 6), plate, [0, 0.2, 0]);
  b.place(head, b.ico(0.25, 0), plateDark, [0, 0.42, 0], [1, 0.7, 1]);
  b.place(head, b.box(0.34, 0.12, 0.06), dark, [0, 0.27, 0.24]);
  b.place(head, b.box(0.07, 0.3, 0.08), gold, [0, 0.14, 0.26]);
  b.place(head, b.box(0.4, 0.08, 0.16), plateDark, [0, 0.37, 0.2], null, [0.5, 0, 0]);
  for (const side of [-1, 1]) {
    b.place(head, b.box(0.17, 0.05, 0.05), eyeGlow, [side * 0.11, 0.28, 0.27], null, [0, 0, side * 0.4]);
    for (const y of [0.04, 0.12]) b.place(head, b.box(0.1, 0.025, 0.04), dark, [side * 0.1, y, 0.26]);
    // Great horns rising from the temples.
    b.bar(head, goldDark, [side * 0.22, 0.38, -0.02], [side * 0.5, 0.5, 0], 0.09, 0.07, 5);
    b.spike(head, goldDark, [side * 0.49, 0.48, 0], [side * 0.25, 1, 0.2], 0.52, 0.075, 5);
  }
  for (const [z, length] of [[0.18, 0.26], [0.0, 0.36], [-0.18, 0.28]]) {
    b.place(head, b.cone(0.09, length, 4), gold, [0, 0.56 + length / 2, z], [0.4, 1, 1.3], [-0.3, 0, 0]);
  }

  // Arm 0 carries the shield, arm 1 the morning star.
  const arms = [];
  for (const side of [-1, 1]) {
    const big = side === -1;
    [[0, 0.86, 0.42, 1], [0.16, 0.7, 0.36, 0.86], [0.28, 0.54, 0.3, 0.7]].forEach(([dx, y, radius, depth], index) => {
      b.place(torso, b.dodeca(radius * (big ? 1.12 : 1)), index === 1 ? plate : plateDark, [side * (0.86 + dx), y, 0], [1.25, 0.5, 1.2 * depth], [0, side * 0.3, side * -(0.25 + index * 0.25)]);
    });
    b.spike(torso, gold, [side * 0.84, 0.96, 0], [side * 0.35, 1, -0.1], big ? 0.56 : 0.42, 0.1);
    b.spike(torso, gold, [side * 1.06, 0.9, 0.04], [side * 1, 0.6, 0], big ? 0.44 : 0.34, 0.09);
    b.spike(torso, gold, [side * 0.9, 0.92, 0.3], [side * 0.5, 0.5, 1], 0.26, 0.08);
    const arm = pivot(torso, side * 0.98, 0.7, 0);
    b.place(arm, b.cylinder(0.16, 0.19, 0.52, 5), plate, [0, -0.3, 0]);
    const elbow = pivot(arm, 0, -0.58, 0);
    b.place(elbow, b.ico(0.17, 0), gold, [0, 0, 0]);
    b.spike(elbow, gold, [0, 0, -0.1], [0, 0.2, -1], 0.26, 0.07);
    b.place(elbow, b.cylinder(0.2, 0.15, 0.46, 5), plateDark, [0, -0.28, 0]);
    b.place(elbow, b.ico(0.19, 0), gold, [0, -0.58, 0.02], [1, 1, 1.1]);
    arms.push({ arm, elbow });
  }
  // The gauntlet grips the shield from behind: the shield sits out along its own face
  // (it is tilted 0.96 about x) so the hand and forearm stay clear of the plate.
  const shield = pivot(arms[0].elbow, -0.08, -0.66, 0.443);
  b.place(shield, b.cylinder(0.6, 0.6, 0.06, 6), gold, [0, 0, 0], [0.84, 1, 1.42], [Math.PI / 2, 0, 0]);
  b.place(shield, b.cylinder(0.53, 0.53, 0.1, 6), plateDark, [0, 0, 0.02], [0.84, 1, 1.42], [Math.PI / 2, 0, 0]);
  b.place(shield, b.octa(0.15), lamp, [0, 0.06, 0.1], [0.5, 2.4, 0.3]);
  b.place(shield, b.octa(0.15), lamp, [0, 0.06, 0.1], [1.8, 0.5, 0.3]);
  b.spike(shield, gold, [0, -0.8, 0], [0, -1, 0.1], 0.4, 0.1);
  for (const [x, y, dx, dy] of [[0, 0.82, 0, 1], [-0.44, 0.44, -1, 0.7], [0.44, 0.44, 1, 0.7], [-0.44, -0.44, -1, -0.7], [0.44, -0.44, 1, -0.7]]) {
    b.spike(shield, gold, [x, y, 0], [dx, dy, 0.2], 0.26, 0.08);
  }
  const mace = pivot(arms[1].elbow, 0, -0.6, 0.06);
  b.bar(mace, plateDark, [0, -0.3, 0], [0, 1.05, 0], 0.05, 0.06, 5);
  b.place(mace, b.cylinder(0.09, 0.09, 0.1, 5), gold, [0, 0.8, 0]);
  b.place(mace, b.ico(0.27, 0), goldDark, [0, 1.15, 0]);
  for (const direction of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [0.7, -0.5, 0.5], [-0.7, -0.5, 0.5], [0.6, -0.4, -0.6], [-0.6, -0.4, -0.6]]) {
    const length = Math.hypot(direction[0], direction[1], direction[2]);
    b.spike(mace, lamp, [direction[0] / length * 0.2, 1.15 + direction[1] / length * 0.2, direction[2] / length * 0.2], direction, 0.38, 0.08);
  }

  // Its comets are struck from the head of the morning star.
  const strikeFrom = pivot(mace, 0, 1.15, 0);

  // An eclipsed astrolabe rides behind the knight, its brass crescents turning
  // on the same axis as the star in the breastplate.
  const dial = pivot(torso, 0, 1.2, -0.46);
  for (const turn of [0.23, Math.PI + 0.23]) {
    const arc = new THREE.TorusGeometry(0.91, 0.045, 5, 16, Math.PI * 0.82);
    b.place(dial, arc, gold, [0, 0, 0], null, [0, 0, turn]);
    b.place(dial, b.octa(0.105), lamp, [0.91 * Math.cos(turn), 0.91 * Math.sin(turn), 0], [0.7, 1, 0.55]);
  }
  for (const side of [-1,1]) b.place(torso, cutFacet(SCUTE), plateDark, [side * 0.44, 0.62, 0.43],
    [0.36, 0.45, 0.32], [0, side * 0.36, side * 0.38]);
  group.userData.acts = true;
  group.userData.throwFrom = strikeFrom;
  group.userData.pieces = bodyPieces(group);
  const clock = rageClock();
  const throwing = throwClock();
  group.userData.marches = true;
  const walk = walkClock(trunk, legs, { hip: HIP, shin: SHIN });
  group.userData.animate = (seconds, enemy) => {
    const { phase, hurt, rage, landing, fall, talk, roar, airborne } = bossMood(enemy);
    const t = clock(seconds, rage) + phase;
    const wide = 1 + rage * 0.5;
    const breath = Math.sin(t * 1.5);
    const shake = Math.sin(seconds * 35) * hurt;
    const reel = hurt * (1 - fall);
    // The morning star is swung back over the shoulder and brought down behind its shield.
    const { grip, dig, cock, whip, follow, since } = throwing(seconds, enemy);
    const swinging = follow > 0 ? 1 - ease(0.4, 1, since) : ease(0.15, 0.6, grip);
    const over = follow > 0 ? THROW_RELEASE + (1 - THROW_RELEASE) * ease(0, 0.28, since) : whip;

    const { turn, sway } = walk.move(seconds, enemy, Math.max(dig, cock, whip, fall));
    const sidle = sway * 0.17;
    const kneel = Math.max(landing, ease(0.1, 0.75, fall));
    const bend = 0.12 + breath * 0.015 + dig * 0.25 + whip * 0.35 + kneel * 0.85;
    trunk.position.z = -cock * 0.18 + whip * 0.35;
    trunk.rotation.y = turn - cock * 0.35 + whip * 0.4;
    // It strides into the blow, and comes down on one knee.
    const step = 0.08 + cock * 0.15 + whip * 0.35 + kneel * 0.35;
    walk.plant(enemy, { bend, stance: [step, -step], airborne, tuck: [0.3, 0.8] });

    torso.position.y = TORSO_Y + breath * 0.01;
    torso.rotation.x = 0.14 + breath * 0.025 * wide - cock * 0.35 + whip * 0.5 - reel * 0.35 + landing * 0.35 - roar * 0.2 + fall * 0.4;
    torso.rotation.z = sidle * 0.35 + shake * 0.03;
    torso.rotation.y = Math.sin(t * 0.7) * 0.06 - turn * 0.4 - cock * 0.25 + whip * 0.35;
    head.rotation.x = -0.06 - reel * 0.4 + cock * 0.25 - whip * 0.3 - landing * 0.15 - roar * 0.3 + talk * 0.14 + fall * 0.45;
    head.rotation.y = -turn * 0.55 + Math.sin(t * 0.8) * 0.3 * wide * (1 - Math.max(cock, whip)) + cock * 0.4 - whip * 0.5;
    head.rotation.z = shake * 0.1 + Math.sin(t * 1.9) * 0.03;
    const pulse = (1 + rage * 0.35 + Math.sin(t * 2.8) * (0.07 + rage * 0.2) + cock * 0.5 + Math.max(roar, talk) * 0.4) * (1 - fall * 0.6);
    star.scale.set(pulse, pulse, 1);
    dial.rotation.z = 0.15 * t + grip * 0.5 + whip * 0.8;
    star.rotation.z = Math.sin(t * 0.9) * 0.1 + rage * Math.sin(t * 2.8) * 0.2;
    // The shield stays braced in front, and is knocked wide by a hit.
    const guard = arms[0];
    guard.arm.rotation.x = -0.5 + sidle * 0.3 + reel * 0.3 - cock * 0.4 + whip * 0.5 + landing * 0.2;
    guard.arm.rotation.z = -0.14 - reel * 0.8 - whip * 0.4 - roar * 0.5 - airborne * 0.5 - fall * 0.5;
    guard.elbow.rotation.x = -0.6 - breath * 0.04 - cock * 0.2 + fall * 0.4;
    shield.rotation.x = 0.96 - reel * 0.3;
    shield.rotation.y = 0.2 - reel * 0.6;
    const swing = arms[1];
    const heft = breath * wide;
    swing.arm.rotation.x = blend(-0.7 - heft * 0.12 + reel * 0.5 - landing * 0.2 - roar * 0.9 - airborne * 1.4 + fall * 0.6, blend(-2.45, -0.8, over), swinging);
    swing.arm.rotation.z = 0.36 + reel * 0.5 + roar * 0.3 - whip * 0.45 + airborne * 0.3;
    swing.elbow.rotation.x = blend(-1.2 - heft * 0.08 + roar * 0.6 + fall * 0.8, blend(-0.85, -0.15, over), swinging);
    mace.rotation.x = blend(1.5 + Math.sin(t * 1.5 + 0.7) * 0.1 * wide + landing * 0.6 + fall * 0.4, blend(2.3, 1.9, over), swinging);
    mace.rotation.z = blend(-0.3, 0.05, swinging) + shake * 0.1;
    cape.rotation.x = 0.14 + Math.sin(t * 2 + 0.6) * 0.07 * wide + reel * 0.3 + cock * 0.15 + whip * 0.3 + airborne * 0.9 + landing * 0.3;
    cape.scale.x = 1 + Math.sin(t * 2.4) * 0.04;
  };
  group.userData.animate(0, {});
  return group;
}

// Mimic Chest — a treasure chest that is alive: heaped with gold, with eyes in the dark
// under its lid, a lolling tongue and four clawed paws. It gallops along in hops, its lid
// clapping. `enemy.gape` holds the mouth open; enemy.lidOpenProgress is how open it is.
export function buildMimicChest(type, kit) {
  const b = builder(kit);
  const plank = [0x9a5a33, 0x8a4e2c, 0xa5633a].map((color) => kit.mat(color));
  const woodDark = kit.mat(0x5a3019);
  const gold = kit.mat(type.trim);
  const goldDark = kit.mat(tone(type.body, 0.8));
  const coin = kit.glow(0xffc93c, 0.35);
  const inside = kit.mat(0x2a0f24);
  const bone = kit.mat(BONE);
  const pink = kit.mat(0xd8567e);
  const eyeGlow = kit.glow(type.eye, 1.8);
  const gem = kit.glow(type.eye, 1.2);
  const teal = kit.glow(0x58dfcf, 0.9);
  const group = new THREE.Group();
  // Squash and stretch are about the ground; the hop lifts and tilts it all.
  const body = pivot(group, 0, 0, 0);
  const W = 1.24, D = 0.88, FLOOR = 0.12, RIM = 0.62;

  // The box: three planks to a side, the upper ones set a little further out.
  for (let row = 0; row < 3; row += 1) {
    const y = FLOOR + 0.08 + row * 0.16;
    const out = row * 0.025;
    b.place(body, b.box(W - 0.08 + out, 0.15, D - 0.08 + out), plank[row], [0, y, 0]);
  }
  b.place(body, b.box(W, 0.07, D), goldDark, [0, FLOOR + 0.02, 0]);
  // The rim is four rails, so that the treasure shows between them.
  for (const side of [-1, 1]) {
    b.place(body, b.box(W + 0.05, 0.08, 0.08), gold, [0, RIM - 0.03, side * (D / 2 - 0.02)]);
    b.place(body, b.box(0.08, 0.08, D), gold, [side * (W / 2 - 0.015), RIM - 0.03, 0]);
  }
  b.place(body, b.box(W - 0.12, 0.04, D - 0.12), inside, [0, RIM - 0.05, 0]);
  // Iron straps with studs, and corner caps.
  for (const x of [-0.4, 0.4]) {
    b.place(body, b.box(0.12, 0.44, 0.05), gold, [x, FLOOR + 0.24, D / 2 - 0.005]);
    for (const y of [0.1, 0.36]) b.place(body, b.octa(0.032), goldDark, [x, FLOOR + y, D / 2 + 0.025]);
  }
  for (const side of [-1, 1]) {
    for (const z of [-1, 1]) b.place(body, b.box(0.12, 0.17, 0.12), gold, [side * (W / 2 - 0.045), FLOOR + 0.07, z * (D / 2 - 0.045)]);
  }
  // The treasure: a heap of gold with coins and jewels standing out of it.
  b.place(body, b.ico(0.46, 0), coin, [0, RIM - 0.09, -0.02], [1.12, 0.42, 0.75], [0, 0.4, 0]);
  const coins = [[-0.38, 0.03, 0.12, 0.5], [-0.2, 0.1, 0.16, -0.4], [0.02, 0.1, 0.22, 1.1], [0.22, 0.09, 0.14, 0.3], [0.4, 0.03, 0.08, -0.7], [-0.3, 0.07, -0.12, 0.9], [0.32, 0.06, -0.12, -0.2]];
  for (const [x, y, z, tilt] of coins) b.place(body, b.cylinder(0.1, 0.1, 0.03, 8), coin, [x, RIM + y, z], null, [0.7 + tilt * 0.4, 0, tilt]);
  b.place(body, b.octa(0.095), teal, [-0.1, RIM + 0.12, 0.02], [1, 1.2, 1], [0.2, 0.4, 0.3]);
  b.place(body, b.octa(0.08), gem, [0.3, RIM + 0.11, 0.02], [1, 1.2, 1], [0, 0.2, -0.4]);

  // The lower teeth, long at the corners.
  for (const [x, size] of [[-0.5, 1.5], [-0.3, 0.9], [-0.15, 0.8], [0.17, 0.8], [0.32, 0.9], [0.5, 1.5]]) {
    b.place(body, b.cone(0.06 * Math.sqrt(size), 0.16 * size, 4), bone, [x, RIM + 0.07 * size, D / 2 - 0.03], null, [0.14, 0, 0]);
  }
  // The tongue comes out over the rim, in two joints.
  const tongue = pivot(body, 0.02, RIM + 0.05, D / 2 - 0.16);
  b.place(tongue, b.box(0.24, 0.05, 0.24), pink, [0, 0, 0.1]);
  const tip = pivot(tongue, 0, 0, 0.21);
  b.place(tip, b.box(0.22, 0.05, 0.2), pink, [0, 0, 0.09]);
  b.place(tip, b.octa(0.12), pink, [0, 0, 0.19], [0.92, 0.24, 0.8]);

  const lid = pivot(body, 0, RIM + 0.02, -D / 2 + 0.02);
  const mid = D / 2 - 0.02;
  // The domed lid: half a drum of planks, bound with gold.
  const arch = (radius, width) => new THREE.CylinderGeometry(radius, radius, width, 8, 1, false, 0, Math.PI);
  for (const [index, x] of [-0.4, 0, 0.4].entries()) {
    b.place(lid, arch(0.435, 0.4), plank[index], [x, 0.03, mid], null, [0, 0, Math.PI / 2]);
  }
  for (const x of [-0.6, 0.6]) b.place(lid, arch(0.47, 0.1), gold, [x, 0.03, mid], null, [0, 0, Math.PI / 2]);
  for (const x of [-0.2, 0.2]) b.place(lid, arch(0.453, 0.05), goldDark, [x, 0.03, mid], null, [0, 0, Math.PI / 2]);
  b.place(lid, b.box(W + 0.05, 0.07, D), gold, [0, 0.02, mid]);
  b.place(lid, b.box(W - 0.12, 0.05, D - 0.12), inside, [0, -0.012, mid]);
  // The lock, with a jewel for a keyhole.
  b.place(lid, b.box(0.27, 0.27, 0.07), gold, [0, 0.02, D - 0.015]);
  b.place(lid, b.box(0.2, 0.2, 0.05), woodDark, [0, 0.02, D + 0.01]);
  b.place(lid, b.octa(0.085), gem, [0, 0.03, D + 0.04], [0.9, 1.25, 0.6]);
  for (const [x, size] of [[-0.42, 1.25], [-0.24, 0.9], [-0.08, 0.75], [0.09, 0.75], [0.25, 0.9], [0.42, 1.25]]) {
    b.place(lid, b.cone(0.058 * Math.sqrt(size), 0.16 * size, 4), bone, [x, -0.07 * size, D - 0.09], null, [Math.PI - 0.12, 0, 0]);
  }
  // Two eyes in the dark behind the gold, under heavy lids.
  const eyes = pivot(body, 0, RIM + 0.27, 0);
  for (const side of [-1, 1]) {
    b.place(eyes, b.octa(0.125), eyeGlow, [side * 0.24, 0, 0], [1.25, 0.85, 0.5], [0, 0, side * 0.35]);
    b.place(eyes, b.octa(0.05), inside, [side * 0.22, -0.005, 0.055], [0.6, 1.4, 0.5]);
    b.place(eyes, b.box(0.32, 0.08, 0.13), woodDark, [side * 0.24, 0.1, 0.01], null, [0, 0, side * 0.4]);
  }

  // Four stubby legs with clawed paws.
  const paws = [];
  for (const side of [-1, 1]) {
    for (const z of [-1, 1]) {
      const paw = pivot(body, side * 0.47, 0.16, z * 0.3);
      b.place(paw, b.cylinder(0.1, 0.12, 0.16, 5), woodDark, [0, -0.04, 0]);
      b.place(paw, b.dodeca(0.12), goldDark, [0, -0.1, 0.04], [1.05, 0.6, 1.3]);
      for (const toe of [-1, 1]) b.place(paw, b.cone(0.03, 0.09, 4), bone, [toe * 0.05, -0.12, 0.2], null, [Math.PI / 2, 0, 0]);
      paws.push({ paw, side, z });
    }
  }

  // The ground covered by a hop, in world units, and the share of it spent on the ground.
  const HOP = 1.7;
  const GROUNDED = 0.32;
  Object.assign(group.userData, { acts: true, pieces: bodyPieces(group), body, lid, eyes, tongue });
  const pacer = gaitClock();
  let gape = 0;
  let last = 0;
  group.userData.animate = (seconds, enemy) => {
    const phase = enemy.phase || 0;
    const delta = THREE.MathUtils.clamp(seconds - last, 0, 0.1);
    last = seconds;
    const { gait, windup, strike, flinch, landing, airborne } = pacer(seconds, enemy);
    const beat = ((enemy.walked || 0) / HOP + phase) % 1;
    const push = beat < GROUNDED ? beat / GROUNDED : 0;
    const flight = beat < GROUNDED ? 0 : (beat - GROUNDED) / (1 - GROUNDED);
    const air = Math.sin(flight * Math.PI) * gait;
    const crouch = Math.max(Math.sin(push * Math.PI) * gait, landing, ease(0, 0.7, windup) * 0.8 * (1 - strike));
    const spring = ease(0, 0.3, flight) * (1 - ease(0.3, 0.8, flight)) * gait;
    const breath = Math.sin(seconds * 2.6 + phase);
    const shake = ease(0.5, 1, windup) * (1 - strike) * Math.sin(seconds * 46) * 0.03;
    // It rears for the bite, then throws itself forward.
    const rear = ease(0.1, 0.8, windup) * (1 - ease(0, 0.5, strike));

    const squash = 1 - crouch * 0.24 + spring * 0.14 + breath * 0.012 * (1 - gait);
    body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    body.position.set(shake, air * 0.42 + Math.sin(strike * Math.PI) * 0.4 + rear * 0.15, -rear * 0.12);
    body.rotation.set((flight > 0 ? (flight - 0.45) * 0.42 : -0.12 * push) * gait - rear * 0.4 + strike * 0.35 - flinch * 0.25,
      0, Math.sin(((enemy.walked || 0) / HOP + phase) * Math.PI) * 0.07 * gait + flinch * 0.08);

    // The lid flies up in the air and claps to on landing. Standing, it lifts to peep out.
    const peep = Math.max(0, Math.sin(seconds * 1.7 + phase)) ** 4 * 0.35 * (1 - gait);
    const bite = ease(0.45, 1, strike);
    const want = Math.max(enemy.gape || 0, 0.16 + air * 0.55 + peep, airborne * 0.7, flinch * 0.6, ease(0, 0.6, windup) * 1.15) * (1 - bite * 0.95);
    gape += (want - gape) * Math.min(1, delta * (want < gape ? 26 : 16));
    enemy.lidOpenProgress = Math.min(1, gape);
    lid.rotation.x = -gape * 1.5 - Math.sin(seconds * 31) * 0.03 * (enemy.gape || 0);

    // Its eyes look out once there is room, and blink.
    const room = ease(0.28, 0.55, gape);
    const blink = (seconds * 0.31 + phase * 0.2) % 1 < 0.04 ? 0.1 : 1;
    eyes.visible = room > 0.02;
    eyes.scale.set(1, Math.max(0.05, room * blink * (1 - flinch * 0.5)), 1);
    eyes.position.y = RIM + 0.09 + room * 0.2;
    tongue.rotation.x = 0.18 + gape * 0.25 - air * 0.5 + breath * 0.05 - strike * 0.3;
    tongue.rotation.y = Math.sin(seconds * 5 + phase) * 0.16;
    tongue.scale.z = 0.35 + ease(0.1, 0.6, gape) * 0.75 + strike * 0.5;
    tip.rotation.x = 0.85 - air * 1.3 + Math.sin(seconds * 7 + phase) * 0.18 - strike * 0.7;

    for (const { paw, z } of paws) {
      // Reaching ahead with the front pair and kicking off with the back one.
      paw.rotation.x = air * (z > 0 ? -0.8 : 0.9) - rear * (z > 0 ? 0.9 : 0) + strike * (z > 0 ? -0.6 : 0.6);
    }
  };
  group.userData.animate(0, {});
  return group;
}

// What flies out of an opened chest: gold coins, with a jewel here and there.
export function buildLootPiece(kit, index) {
  const b = builder(kit);
  if (index % 5 === 4) return kit.mesh(b.octa(0.11), kit.glow(index % 2 ? 0x58dfcf : 0xef44fb, 1.2));
  return kit.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 8), kit.glow(0xffc93c, 0.35));
}

export const LOW_POLY_CREATURES = {
  'Mudlug': buildMudlug,
  'Glowmite': buildGlowmite,
  'Ash Oaf': buildAshOaf,
  'Cinder Imp': buildCinderImp,
  'Bog Shambler': buildBogShambler,
  'Crimson Bulwark': buildCrimsonBulwark,
  'Verdant Colossus': buildVerdantColossus,
  'Glacial Titan': buildGlacialTitan,
  'Magma Sovereign': buildMagmaSovereign,
  'Stellar Dreadnought': buildStellarDreadnought,
};
