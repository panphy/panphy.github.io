// story-scenes.js — how each storyteller's stop is staged: where they stand, which myth
// holds them and how, how they carry themselves, and how they leave. main.js runs the
// story; the words are in story.js and the figures in storyteller.js.
//
// enter: called once, as the story starts. ready: they may begin to speak. hold: each
// frame, while a myth holds them. free: once, as it dies. talk: each frame after that.
// leave: each frame at the end, until they have walked out of view.
import * as THREE from 'three';
import { LEG_LENGTH, crouch, holdBook } from './storyteller.js?v=64';

// Every guarding myth is worth the same, whichever monster it is.
export const GUARD_SCORE = 50;
const MYTH_COLOUR = 0x9a5cff;

const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

// An arm is [out from the side, forward (negative), elbow bend, elbow turn]. A turn above
// zero brings a raised hand to the head; one below zero brings a lowered hand to the chest.
const ELBOW = 0.36;

function pose(npc, left, right) {
  const { arms, forearms } = npc.userData.parts;
  arms.forEach((arm, index) => {
    const { side } = arm.userData;
    const [out, forward, bend = ELBOW, turn = 0] = side < 0 ? left : right;
    arm.rotation.z = side * out;
    arm.rotation.x = forward;
    forearms[index].rotation.x = -bend;
    forearms[index].rotation.z = side * turn;
  });
}

// What a face shows, for setFace. The land is overrun, so nobody is merely cheerful: each
// line of the story has its own, held while the player reads it.
const CALM = {};
const SCARED = { worry: 1 };
const ANXIOUS = { worry: 0.7 };
const RELIEVED = { worry: 0.55, joy: 0.95 };
const EARNEST = { stern: 0.3, joy: 0.35 };
const GRAVE = { worry: 0.45, stern: 0.25 };
const CROSS = { stern: 1 };
const WRY = { stern: 0.25, joy: 0.6 };
const HOPEFUL = { worry: 0.2, joy: 0.6 };
// Off they go, with the boss still ahead.
const RESOLUTE = { stern: 0.45, joy: 0.45 };

// story.face is what main.js gives to setFace.
function easeFace(story, delta, face) {
  story.face ||= { ...SCARED };
  const reach = 1 - Math.exp(-7 * delta);
  for (const key of ['worry', 'stern', 'joy']) {
    const now = story.face[key] || 0;
    story.face[key] = now + ((face[key] || 0) - now) * reach;
  }
}

// Eases every joint toward a gesture, so that one runs into the next.
function act(story, delta, { left, right, nod = 0, turn = 0, tilt = 0, sway = 0, bend = 0.03, face = CALM }) {
  const { figure, head, arms, forearms } = story.npc.userData.parts;
  const reach = 1 - Math.exp(-9 * delta);
  const move = (rotation, axis, to) => { rotation[axis] += (to - rotation[axis]) * reach; };
  arms.forEach((arm, index) => {
    const { side } = arm.userData;
    const [out, forward, elbow = ELBOW, twist = 0] = side < 0 ? left : right;
    move(arm.rotation, 'z', side * out);
    move(arm.rotation, 'x', forward);
    move(forearms[index].rotation, 'x', -elbow);
    move(forearms[index].rotation, 'z', side * twist);
  });
  move(head.rotation, 'x', nod);
  move(head.rotation, 'y', turn);
  move(head.rotation, 'z', tilt);
  move(figure.rotation, 'x', 0);
  move(figure.rotation, 'z', sway);
  crouch(story.npc.userData.parts, bend);
  easeFace(story, delta, face);
}

// The myth goes for its captive again and again: it draws itself up (windup), strikes, and
// steps back. The guard's own model plays the blow. Returns how close the blow is (dread)
// and how hard the last one still shakes them (jolt), from 0 to 1. story.blow is set as it
// lands, for main.js to show and sound.
const RAISE = 0.85;
const HIT = 0.16;
const RECOVER = 0.5;
function menace(story, { first = 0.6, every = 2.5 } = {}) {
  const { guard, age } = story;
  const last = story.menaceAge ?? age;
  story.menaceAge = age;
  if (!guard || guard.dying || guard.stunTimer > 0) return { dread: 0, jolt: 0 };
  // Each word letter that hits it makes it falter.
  if (!(guard.flinch > 0.3)) story.menaceClock = (story.menaceClock ?? -first) + age - last;
  const beat = story.menaceClock < 0 ? every : story.menaceClock % every;
  const raising = beat < RAISE;
  const hitting = !raising && beat < RAISE + HIT;
  guard.windup = raising ? beat / RAISE : hitting ? 1 : 0;
  guard.strike = raising ? 0 : hitting ? (beat - RAISE) / HIT : Math.max(0, 1 - (beat - RAISE - HIT) / RECOVER);
  if (story.hitting && !hitting && !raising) {
    story.blow = true;
    story.blowAt = age;
  }
  story.hitting = hitting;
  return {
    dread: raising ? ease(guard.windup * 1.2) : hitting ? 1 : 0,
    jolt: story.blowAt === undefined ? 0 : Math.exp(-(age - story.blowAt) * 4.5),
  };
}

// Caught in mid-air or held to the spot: arms up, legs kicking, looking about for help. As
// a blow comes they duck away from it, arms over the head and knees drawn up.
function struggle({ npc, age, guard }, kick = 0.55, { dread = 0, jolt = 0 } = {}) {
  const { figure, head, legs } = npc.userData.parts;
  const { lerp } = THREE.MathUtils;
  const cower = Math.max(dread, Math.min(1, jolt * 1.4));
  const flail = [Math.sin(age * 9) * 0.3, Math.sin(age * 9 + 1) * 0.3];
  const arm = (way) => [lerp(2.45 + way * flail[0], 1.75, cower), lerp(0, -0.55, cower), lerp(0.3 + way * flail[1], 0.25, cower), lerp(0, 2.05, cower)];
  pose(npc, arm(1), arm(-1));
  for (const { rotation, userData: { side, knee, foot } } of legs) {
    const beat = Math.sin(age * 8) * side;
    rotation.x = lerp((beat * 0.7 - 0.35) * kick, -1.5 * kick, cower);
    knee.rotation.x = lerp((1 - beat) * kick, 2.6 * kick, cower);
    foot.rotation.x = 0.4 * kick;
  }
  // Eyes on the myth, but for a glance round now and then.
  const toward = guard ? Math.sign(guard.group.position.x - npc.position.x) : 0;
  const glance = Math.sin(age * 1.1) > 0.75 ? -0.3 : 0.5;
  head.rotation.set(lerp(-0.1, 0.28, cower), toward * glance + Math.sin(age * 2.3) * 0.12, Math.sin(age * 3.1) * 0.1 * (1 - cower));
  figure.rotation.z = Math.sin(age * 5) * 0.05 * (1 - cower) + toward * cower * 0.16;
}

function stand(npc) {
  npc.userData.parts.skirt?.rotation.set(0, 0, 0);
  crouch(npc.userData.parts, 0.03);
}

// How a storyteller moves with each line they say; `t` is seconds since it began.
const wave = (t, speed) => Math.sin(t * speed);
const nodding = (t) => 0.05 + Math.max(0, wave(t, 5)) * 0.12;
const HAND_ON_HEART = [0.35, -0.45, 0.9, -1.3];
const GESTURES = {
  professor: [
    // Relieved, a hand held out; then a lesson, looked up in her book and told with one
    // finger raised; then a warning.
    (t) => ({ right: [0.45, -0.5 + wave(t, 2.4) * 0.08, 0.95, 0.3], nod: 0.04 + wave(t, 2.4) * 0.05, tilt: 0.12, face: RELIEVED }),
    (t) => (t < 1.7
      ? { right: [0.2, -0.62, 0.95 + wave(t, 6) * 0.06, -0.75], nod: 0.34, turn: wave(t, 3) * 0.08, face: EARNEST }
      : { right: [0.42, -0.5 + wave(t, 5) * 0.12, 1.75 + wave(t, 5) * 0.2], nod: nodding(t), sway: 0.02, face: EARNEST }),
    (t) => (t < 1.6
      ? { right: [1.45, -0.1 + wave(t, 4) * 0.05, 0.12], turn: 0.45, nod: -0.05, face: ANXIOUS }
      : { right: [0.55, -0.2, 1.2, 0.4], turn: wave(t, 4.5) * 0.28 * Math.exp(-Math.max(0, t - 5)), tilt: -0.08, face: GRAVE }),
  ],
  miller: [
    // Wipes his brow, shrugs at the thought of it, and shakes his fist.
    (t) => (t < 1.5
      ? { left: [0.2, -0.1], right: [1.75, -0.5, 0.2, 2.15 + wave(t, 7) * 0.14], tilt: -0.14, nod: 0.1, face: RELIEVED }
      : { left: [0.4, -0.3, 1.0, 0.3], right: [0.4, -0.3, 1.0 + wave(t, 6) * 0.25, 0.3], turn: wave(t, 3) * 0.15, face: GRAVE }),
    (t) => ({ left: [0.6, -0.2, 1.15 + wave(t, 3) * 0.12, 0.55], right: [0.6, -0.2, 1.15 + wave(t, 3) * 0.12, 0.55], tilt: wave(t, 1.6) * 0.16, nod: nodding(t), face: EARNEST }),
    (t) => (t < 1.7
      ? { left: [0.25, 0.1, 0.5], right: [1.5, -0.1, 0.12], turn: 0.4, face: GRAVE }
      : { left: [0.35, 0.1, 1.3], right: [0.25, -1.35 + wave(t, 8) * 0.22, 1.35], nod: 0.08, bend: 0.12, face: CROSS }),
  ],
  miner: [
    // Rubs a cold arm, shows the heat moving along, and points a thumb down the tunnel.
    (t) => (t < 2.2
      ? { right: [0.3, -0.75, 0.6 + wave(t, 11) * 0.18, -1.35], tilt: wave(t, 24) * 0.02, nod: 0.08, face: RELIEVED }
      : { right: [0.5, -0.4, 0.9, 0.3], turn: wave(t, 5) * 0.26, face: CROSS }),
    (t) => ({ right: [0.55 + wave(t, 2.2) * 0.6, -0.95, 0.35], turn: wave(t, 2.2) * 0.22, nod: 0.04, face: EARNEST }),
    (t) => (t < 1.6
      ? { right: [1.5, -0.1, 0.15 + wave(t, 6) * 0.1], turn: 0.4, face: GRAVE }
      : { right: [0.3, -1.1 + wave(t, 6) * 0.2, 1.2], nod: nodding(t), face: CROSS }),
  ],
  captain: [
    // Salutes; weighs things up in both hands; points out over the lake and laughs.
    (t) => (t < 1.7
      ? { left: [0.1, 0, 0.12], right: [1.85, -0.3, 0.1, 2.05], nod: -0.05, face: EARNEST }
      : { left: [0.35, -0.6, 0.9], right: [0.35, -0.6, 0.9], nod: nodding(t), face: WRY }),
    (t) => ({ left: [0.4, -0.5 + wave(t, 2.6) * 0.28, 1.1], right: [0.4, -0.5 - wave(t, 2.6) * 0.28, 1.1], tilt: wave(t, 2.6) * 0.1, face: EARNEST }),
    (t) => (t < 2
      ? { left: [0.15, 0, 0.3], right: [1.5, -0.12, 0.1], turn: 0.42, face: GRAVE }
      : { left: HAND_ON_HEART, right: [0.5, -0.2, 1.1, 0.4], nod: -0.1 + wave(t, 12) * 0.05, sway: wave(t, 12) * 0.012, face: WRY }),
  ],
  stargazer: [
    // Traces the curve of the Earth, counts one on a raised hand, and reaches for the stars.
    (t) => ({ right: [1.7 + wave(t, 1.9) * 0.55, -0.45, 0.2], turn: 0.1 + wave(t, 1.9) * 0.14, nod: -0.06, face: RELIEVED }),
    (t) => (t < 2
      ? { right: [0.4, -0.55, 1.85 + wave(t, 5) * 0.14], nod: nodding(t), face: GRAVE }
      : { right: [0.6, -0.2, 1.15, 0.5], turn: wave(t, 4.5) * 0.24, tilt: 0.1, face: ANXIOUS }),
    (t) => ({ right: t < 1.4 ? HAND_ON_HEART : [2.4 + wave(t, 1.4) * 0.16, -0.25, 0.15], nod: t < 1.4 ? 0.05 : -0.2, turn: t < 1.4 ? wave(t, 5) * 0.2 : 0.15, face: HOPEFUL }),
  ],
};
// What each carries in the left hand is held clear of the body.
const CARRY = {
  miner: [0.35, -1.05, 0.55],
  stargazer: [0.5, -0.3, 0.5],
};
const AT_REST = { right: [0.15, -0.1], face: ANXIOUS };

function gesture(story, delta) {
  const { role } = story.beat;
  const t = story.age - (story.lineAt || 0);
  const goal = story.line < 0 ? AT_REST : GESTURES[role][Math.min(story.line, 2)](t);
  act(story, delta, { left: CARRY[role] || [0.15, -0.1], bend: 0.05 + Math.sin(story.age * 2.1) * 0.03, sway: Math.sin(story.age * 1.05) * 0.018, ...goal });
}

// Walks along a heading. The legs are driven by the ground covered, so the feet never
// slide. `swing` is how far the legs reach: more for a run. `arms` is how far the arms do.
function walk(story, floor, heading, speed, delta, { swing = 0.55, arms = 0.6 } = {}) {
  const { npc } = story;
  if (story.walkFrom === undefined) {
    story.walkFrom = npc.rotation.y;
    story.walkAge = 0;
    story.walked = 0;
    story.walkHeight = Math.max(0, npc.position.y - floor);
  }
  story.walkAge += delta;
  const turn = Math.atan2(Math.sin(heading - story.walkFrom), Math.cos(heading - story.walkFrom));
  npc.rotation.y = story.walkFrom + turn * Math.min(1, story.walkAge / 0.25);
  npc.rotation.z = 0;
  const step = speed * Math.min(1, story.walkAge / 0.3) * delta;
  npc.position.x += Math.sin(heading) * step;
  npc.position.z += Math.cos(heading) * step;
  story.walked += step;
  // A full cycle is two steps, each as long as the spread of the legs.
  const legLength = LEG_LENGTH * npc.scale.y;
  const phase = (story.walked / (4 * legLength * Math.sin(swing))) * Math.PI * 2;
  const { figure, head, legs, skirt } = npc.userData.parts;
  skirt?.rotation.set(Math.cos(phase * 2) * 0.03 - 0.05, 0, Math.sin(phase) * 0.05);
  // Each knee folds as its leg comes forward.
  for (const { rotation, userData: { side, knee, foot } } of legs) {
    rotation.x = -side * Math.sin(phase) * swing;
    knee.rotation.x = Math.max(0, side * Math.cos(phase)) * swing * 1.5;
    foot.rotation.x = Math.max(0, -side * Math.sin(phase)) * -swing * 0.5;
  }
  // A lean into the run, and a level look ahead.
  figure.position.y = 0;
  figure.rotation.set(Math.max(0, swing - 0.5) * 0.4, 0, Math.sin(phase) * 0.03);
  head.rotation.set(-figure.rotation.x, 0, 0);
  // Skipped in mid-air, they come down as they set off.
  story.walkHeight = Math.max(0, story.walkHeight - 5 * delta);
  npc.position.y = floor + story.walkHeight - legLength * (1 - Math.cos(Math.sin(phase) * swing)) * 0.8 + Math.max(0, swing - 0.6) * 0.3 * Math.abs(Math.cos(phase));
  easeFace(story, delta, story.leaving > 0 ? RESOLUTE : ANXIOUS);
  const elbow = swing > 0.7 ? 1.35 : 0.6;
  pose(npc, [0.2, -Math.sin(phase) * arms, elbow], [0.2, Math.sin(phase) * arms, elbow]);
}

const RUN = { swing: 0.85, arms: 0.95 };
// Off to one side and a little toward the camera, clear of the scenery by the route.
const TO_THE_LEFT = -0.95;
const TO_THE_RIGHT = 0.85;

// The professor's hiding place: how far behind its middle she is and how low (the haystack is
// shorter than she is), how far across she comes to look out, how wide she goes round it, and
// how long she looks before she sets off.
const HIDE = { back: 1.7, low: 1.5, edge: 1.35, clear: 2.5, look: 1.5 };
const EYE_Z = 10.5;
const SPOT_OF_ADA = new THREE.Vector3(-2.5, 0, -4.2);

// She leans out, looks about, and brightens as she sees who it is.
function peek(story, floor, delta) {
  const { npc, age } = story;
  const { smoothstep } = THREE.MathUtils;
  const out = smoothstep(age, 0.15, 0.6);
  const seen = age > 0.95;
  npc.position.lerpVectors(story.hidden, story.edge, out).setY(floor - HIDE.low * (1 - smoothstep(age, 0.15, 0.5)));
  npc.rotation.z = -0.16 * out * (1 - smoothstep(age, 1.15, HIDE.look));
  act(story, delta, {
    left: [0.15, -0.1], right: seen ? [0.75, -0.5, 1.5] : [0.3, -0.7, 1.2, -0.6],
    nod: seen ? -0.06 : 0.06, turn: seen ? 0 : Math.sin(age * 8) * 0.35, bend: seen ? 0.05 : 0.3, face: seen ? HOPEFUL : SCARED,
  });
}

// Hurries along a path of points, turning smoothly from one to the next.
function hurryTo(story, floor, delta, path) {
  const { npc } = story;
  story.leg ??= 0;
  const to = path[story.leg];
  const dx = to.x - npc.position.x;
  const dz = to.z - npc.position.z;
  const heading = Math.atan2(dx, dz);
  story.heading ??= heading;
  const off = Math.atan2(Math.sin(heading - story.heading), Math.cos(heading - story.heading));
  story.heading += off * (1 - Math.exp(-14 * delta));
  walk(story, floor, story.heading, 6, delta, { swing: 0.7, arms: 0.6 });
  const last = story.leg === path.length - 1;
  if (Math.hypot(dx, dz) > (last ? 0.2 : 0.7)) return;
  if (last) story.arrived = true;
  else story.leg += 1;
}

// The professor's book: hugged to her chest, but for the lesson she reads from it. It and
// the arm that has it do not swing as she walks.
function carryBook(story, read, delta) {
  // Skipped with the book open, she snaps it shut as she goes.
  story.bookRead = THREE.MathUtils.damp(story.bookRead || 0, read, story.leaving > 0 ? 12 : 5, delta);
  holdBook(story.npc.userData.parts, story.bookRead);
}

// The bubble rings and flares as a blow lands on it.
function shakeDome(npc, jolt) {
  const { dome } = npc.userData.parts;
  dome.scale.setScalar(1 - jolt * 0.14);
  dome.material.opacity = 0.28 + jolt * 0.55;
}

export const STORY_SCENES = {
  // Nobody holds the professor: she is hiding from the myths behind a haystack. She looks
  // out, sees the player, and hurries round it with her book; and walks out to the left.
  professor: {
    spot: [-2.5, 0, -4.2],
    enter(story) {
      const { x, z } = story.shelter || { x: -8, z: -5 };
      // Away from the camera, and across toward the road.
      const away = new THREE.Vector3(x, 0, z - EYE_Z).normalize();
      const across = new THREE.Vector3(-away.z, 0, away.x);
      const beside = (back, over) => new THREE.Vector3(x, 0, z).addScaledVector(away, back).addScaledVector(across, over);
      Object.assign(story, { hides: true, hidden: beside(HIDE.back, 0), edge: beside(HIDE.back, HIDE.edge), corner: beside(0.2, HIDE.clear) });
      story.npc.position.copy(story.hidden).y -= HIDE.low;
      story.npc.scale.setScalar(1.26);
      holdBook(story.npc.userData.parts, 0);
    },
    ready: (story) => story.arrived,
    talk(story, floor, delta) {
      const { npc } = story;
      if (!story.arrived) {
        if (story.age < HIDE.look) peek(story, floor, delta);
        else hurryTo(story, floor, delta, [story.corner, SPOT_OF_ADA]);
        carryBook(story, 0, delta);
        return;
      }
      if (story.walkFrom !== undefined) {
        story.walkFrom = undefined;
        npc.position.y = floor;
        stand(npc);
      }
      gesture(story, delta);
      // It is shut on her arrival, and she opens it for the lesson.
      carryBook(story, story.line === 1 ? 1 : 0, delta);
    },
    leave(story, floor, delta) {
      walk(story, floor, TO_THE_LEFT, 5.5, delta);
      carryBook(story, 0, delta);
    },
  },

  // The miller is caught in the myth's bubble, and the myth beats on it with both fists.
  // Freed, he drops with a bump, and runs off past the player.
  miller: {
    spot: [-2.2, 0, -4.8],
    guard: { name: 'Ash Oaf', at: [0.65, 0, -5.3] },
    hold(story, floor) {
      const { npc, age, guard } = story;
      const threat = menace(story);
      // Each blow knocks the bubble down and away, and it swings back.
      const swing = threat.jolt * Math.cos((age - (story.blowAt || 0)) * 9);
      npc.position.x = -2.2 - swing * 0.4;
      npc.position.y = floor + 0.75 + Math.sin(age * 1.8) * 0.12 - swing * 0.3;
      npc.rotation.z = Math.sin(age * 1.3) * 0.12 + swing * 0.35;
      struggle(story, 0.55, threat);
      shakeDome(npc, threat.jolt);
      if (guard) guard.rail.look = npc.position;
    },
    free(story) { story.dropFrom = story.npc.position.y; },
    talk(story, floor, delta) {
      const { npc, dropFrom } = story;
      const t = story.age - story.freedAt;
      gesture(story, delta);
      const fall = Math.max(floor, dropFrom - 4.9 * t * t * 1.6);
      npc.position.y = fall;
      npc.rotation.z = fall > floor ? npc.rotation.z * 0.9 : 0;
      // A knee-bend as he lands.
      const landed = t - Math.sqrt(Math.max(0, dropFrom - floor) / 7.84);
      if (landed > 0 && landed < 0.42) crouch(npc.userData.parts, 0.95 * Math.sin((landed / 0.42) * Math.PI));
    },
    leave(story, floor, delta) {
      walk(story, floor, -0.5, 9, delta, RUN);
    },
  },

  // A myth prowls round the miner, and pounces at her. Freed, she holds up her lantern to talk and
  // to light her way off to the right.
  miner: {
    spot: [0.8, 0, -5.8],
    guard: { name: 'Cinder Imp', at: [-1.6, 0, -5.2] },
    hold(story, floor) {
      const { npc, age, guard } = story;
      const threat = menace(story, { every: 2.2 });
      npc.position.y = floor + Math.abs(Math.sin(age * 9)) * 0.05 * (1 - threat.dread);
      struggle(story, 0.12, threat);
      shakeDome(npc, threat.jolt);
      if (!guard) return;
      // To and fro in front of her, still while it strikes, and in close for the blow.
      story.prowl = (story.prowl || 0) + (guard.windup || guard.strike ? 0 : age - (story.prowlAge ?? age));
      story.prowlAge = age;
      const angle = Math.PI / 2 + Math.cos(story.prowl * 1.5) * 1.3;
      const reach = 2.35 - (guard.strike || 0) * 0.55;
      guard.rail.to.set(npc.position.x + Math.cos(angle) * reach, guard.baseY, npc.position.z + Math.sin(angle) * reach * 0.75);
      guard.rail.look = npc.position;
    },
    talk(story, floor, delta) {
      story.npc.position.y = floor;
      gesture(story, delta);
    },
    leave(story, floor, delta) {
      walk(story, floor, TO_THE_RIGHT, 5.2, delta);
      // The lantern stays up, to light the way.
      const [left] = story.npc.userData.parts.arms;
      left.rotation.set(-1.3, 0, left.userData.side * 0.3);
    },
  },

  // The captain is frozen in a block of ice, with a myth on the wing that dives to bite at it. Freed, he
  // salutes, and marches off to the left.
  captain: {
    spot: [0.3, 0, -5.4],
    guard: { name: 'Glowmite', at: [2.3, 0.85, -5.0], flies: true },
    enter(story) {
      const ice = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), new THREE.MeshStandardMaterial({
        color: 0xbfe8ff, emissive: 0x3a90c0, emissiveIntensity: 0.35, roughness: 0.15,
        transparent: true, opacity: 0.5, flatShading: true, depthWrite: false,
      }));
      ice.scale.set(0.85, 1.1, 0.75);
      ice.position.y = 1.05;
      ice.rotation.set(0.2, 0.5, 0.1);
      story.npc.add(ice);
      story.npc.userData.parts.dome.visible = false;
      story.ice = ice;
    },
    // He can barely shiver.
    hold(story, floor) {
      const { npc, age, guard } = story;
      const { dread, jolt } = menace(story);
      npc.position.y = floor;
      npc.rotation.z = Math.sin(age * 38) * (0.012 + dread * 0.012) + jolt * Math.sin(age * 26) * 0.09;
      pose(npc, [0.5, -0.6], [1.1 + dread * 0.3, -0.5]);
      if (!guard) return;
      npc.userData.parts.head.rotation.set(0, 0.35 + dread * 0.15, -dread * 0.08);
      const dive = guard.strike || 0;
      const back = ease(guard.windup || 0) * (1 - dive);
      guard.rail.to.set(2.3 + back * 0.5 - dive * 1.05, guard.baseY + back * 0.45 - dive * 0.55 + Math.sin(age * 2.4) * 0.12, -5.0 - dive * 0.1);
      guard.rail.look = npc.position;
    },
    free({ ice, npc }) {
      ice.visible = false;
      npc.rotation.z = 0;
    },
    burst: 0xbfe8ff,
    talk(story, floor, delta) {
      story.npc.position.y = floor;
      gesture(story, delta);
    },
    leave(story, floor, delta) {
      // A brisk march, arms swinging high.
      walk(story, floor, TO_THE_LEFT, 6.2, delta, { swing: 0.62, arms: 1.1 });
    },
  },

  // The stargazer floats on a leash of dark light, and the myth that holds it in front hauls
  // her in. Freed, she sinks gently to the ground, points at the stars, and walks off waving.
  stargazer: {
    spot: [2.1, 0, -6.6],
    guard: { name: 'Bog Shambler', at: [-1.7, 0, -4.6] },
    enter(story) {
      // Unit length along +z; hold() stretches it from the myth to its captive.
      const geometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 5, 1, true);
      geometry.rotateX(Math.PI / 2);
      geometry.translate(0, 0, 0.5);
      story.leash = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        color: new THREE.Color(MYTH_COLOUR).multiplyScalar(1.4), transparent: true, opacity: 0.6,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      }));
      story.npc.parent.add(story.leash);
    },
    hold(story, floor) {
      const { npc, age, guard, leash } = story;
      const threat = menace(story, { every: 2.8 });
      // Hauled in with each heave, she drifts back to the end of the leash.
      const pull = guard?.strike || 0;
      npc.position.x = 2.1 - pull * 1.35;
      npc.position.z = -6.6 + pull * 0.7;
      npc.position.y = floor + 0.95 + Math.sin(age * 1.6) * 0.2 - pull * 0.3;
      npc.rotation.z = pull * 0.3;
      struggle(story, 0.55, threat);
      shakeDome(npc, threat.jolt);
      if (!guard) return;
      guard.rail.look = npc.position;
      leash.position.copy(guard.group.position);
      leash.position.y += 1.5;
      const to = npc.position.clone();
      to.y += 1.1;
      leash.lookAt(to);
      const thick = 1 + Math.sin(age * 11) * 0.3 + threat.dread * 1.2;
      leash.scale.set(thick, thick, leash.position.distanceTo(to));
    },
    free(story) {
      story.leash.visible = false;
      story.dropFrom = story.npc.position.y;
    },
    talk(story, floor, delta) {
      const settle = ease((story.age - story.freedAt) / 1.2);
      story.npc.position.y = floor + (story.dropFrom - floor) * (1 - settle);
      story.npc.rotation.z *= 1 - settle;
      gesture(story, delta);
    },
    leave(story, floor, delta) {
      walk(story, floor, TO_THE_RIGHT, 5.5, delta);
      // A wave goodbye.
      const right = story.npc.userData.parts.arms[1];
      right.rotation.set(0, 0, 2.3);
      const hand = story.npc.userData.parts.forearms[1];
      hand.rotation.set(-0.2, 0, 0.3 + Math.sin(story.leaving * 9) * 0.5);
    },
  },
};
