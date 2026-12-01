// story-scenes.js — how each storyteller's stop is staged: where they stand, which myth
// holds them and how, how they carry themselves, and how they leave. main.js runs the
// story; the words are in story.js and the figures in storyteller.js.
//
// enter: called once, as the story starts. ready: they may begin to speak. hold: each
// frame, while a myth holds them. free: once, as it dies. talk: each frame after that.
// leave: each frame at the end, until they have walked out of view.
import * as THREE from 'three';
import { LEG_LENGTH } from './storyteller.js?v=41';

// Every guarding myth is worth the same, whichever monster it is.
export const GUARD_SCORE = 50;
const MYTH_COLOUR = 0x9a5cff;

const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

function pose(npc, left, right) {
  for (const arm of npc.userData.parts.arms) {
    const [out, forward] = arm.userData.side < 0 ? left : right;
    arm.rotation.z = arm.userData.side * out;
    arm.rotation.x = forward;
  }
}

function struggle(npc, age) {
  pose(npc, [2.6 + Math.sin(age * 14) * 0.2, 0], [2.6 - Math.sin(age * 14) * 0.2, 0]);
}

function stand(npc) {
  for (const leg of npc.userData.parts.legs) leg.rotation.x = 0;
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
  for (const leg of npc.userData.parts.legs) leg.rotation.x = -leg.userData.side * Math.sin(phase) * swing;
  // Skipped in mid-air, they come down as they set off.
  story.walkHeight = Math.max(0, story.walkHeight - 5 * delta);
  npc.position.y = floor + story.walkHeight - legLength * (1 - Math.cos(Math.sin(phase) * swing)) * 0.8 + Math.max(0, swing - 0.6) * 0.3 * Math.abs(Math.cos(phase));
  pose(npc, [0.2, -Math.sin(phase) * arms], [0.2, Math.sin(phase) * arms]);
}

const RUN = { swing: 0.85, arms: 0.95 };
// Off to one side and a little toward the camera, clear of the scenery by the route.
const TO_THE_LEFT = -0.95;
const TO_THE_RIGHT = 0.85;

export const STORY_SCENES = {
  // Nobody holds the professor: she walks in from the left with her book, and back out.
  professor: {
    spot: [-2.5, 0, -4.2],
    enter(story) { story.npc.position.x -= 9; },
    ready: (story) => story.arrived,
    talk(story, floor, delta) {
      const { npc, age } = story;
      if (npc.position.x < -2.5) {
        walk(story, floor, Math.PI / 2, 6, delta);
        return;
      }
      if (story.walkFrom !== undefined) {
        story.walkFrom = undefined;
        story.arrived = true;
        npc.position.y = floor;
        stand(npc);
      }
      pose(npc, [0.15, -0.65], [0.5 + Math.sin(age * 4) * 0.35, -0.3]);
    },
    leave(story, floor, delta) {
      walk(story, floor, TO_THE_LEFT, 5.5, delta);
    },
  },

  // The miller hangs in the air on the left, caught in the myth's bubble. Freed, he drops
  // with a bump, and runs off past the player.
  miller: {
    spot: [-2.4, 0, -4.8],
    guard: { name: 'Ash Oaf', at: [1.9, 0, -5.6] },
    hold({ npc, age }, floor) {
      npc.position.y = floor + 1.5 + Math.sin(age * 1.8) * 0.18;
      npc.rotation.z = Math.sin(age * 1.3) * 0.22;
      struggle(npc, age);
    },
    free(story) { story.dropFrom = story.npc.position.y; },
    talk({ npc, age, freedAt, dropFrom }, floor) {
      const t = age - freedAt;
      const fall = Math.max(floor, dropFrom - 4.9 * t * t * 1.6);
      npc.position.y = fall;
      npc.rotation.z = fall > floor ? npc.rotation.z * 0.9 : 0;
      // A knee-bend as he lands.
      const landed = t - Math.sqrt(Math.max(0, dropFrom - floor) / 7.84);
      if (landed > 0 && landed < 0.3) npc.scale.y *= 1 - 0.22 * Math.sin((landed / 0.3) * Math.PI);
      const shrug = 0.55 + Math.sin(age * 3.2) * 0.3;
      pose(npc, [shrug, -0.5], [shrug, -0.5]);
    },
    leave(story, floor, delta) {
      walk(story, floor, -0.5, 9, delta, RUN);
    },
  },

  // A myth prowls round and round the miner. Freed, she holds up her lantern to talk and
  // to light her way off to the right.
  miner: {
    spot: [1.0, 0, -6.6],
    guard: { name: 'Cinder Imp', at: [-1.2, 0, -6.2] },
    hold({ npc, age, guard }, floor) {
      npc.position.y = floor + Math.abs(Math.sin(age * 9)) * 0.05;
      struggle(npc, age);
      if (!guard) return;
      guard.rail.to.set(npc.position.x + Math.cos(age * 0.8 + Math.PI) * 2.4, 0, npc.position.z + 1.2 + Math.sin(age * 0.8 + Math.PI) * 1.1);
    },
    talk({ npc, age }, floor) {
      npc.position.y = floor + Math.abs(Math.sin(age * 3)) * 0.03;
      pose(npc, [0.35, -1.5 + Math.sin(age * 2) * 0.12], [0.2 + Math.sin(age * 4.4) * 0.15, -0.4]);
    },
    leave(story, floor, delta) {
      walk(story, floor, TO_THE_RIGHT, 5.2, delta);
      // The lantern stays up, to light the way.
      const [left] = story.npc.userData.parts.arms;
      left.rotation.set(-1.3, 0, left.userData.side * 0.3);
    },
  },

  // The captain is frozen in a block of ice, with a myth hovering over him. Freed, he
  // salutes, and marches off to the left.
  captain: {
    spot: [0.3, 0, -5.4],
    guard: { name: 'Glowmite', at: [2.9, 2.0, -5.8] },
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
    hold({ npc, age }, floor) {
      npc.position.y = floor;
      npc.rotation.z = Math.sin(age * 38) * 0.012;
      pose(npc, [0.5, -0.6], [1.1, -0.5]);
    },
    free({ ice, npc }) {
      ice.visible = false;
      npc.rotation.z = 0;
    },
    burst: 0xbfe8ff,
    talk({ npc, age, freedAt }, floor) {
      npc.position.y = floor + Math.abs(Math.sin(age * 2.4)) * 0.02;
      const salute = age - freedAt < 1.6;
      pose(npc, [0.12, -0.15], salute ? [0.9, -2.1] : [0.35 + Math.sin(age * 2.6) * 0.2, -0.5]);
    },
    leave(story, floor, delta) {
      // A brisk march, arms swinging high.
      walk(story, floor, TO_THE_LEFT, 6.2, delta, { swing: 0.62, arms: 1.1 });
    },
  },

  // The stargazer floats far back on a leash of dark light, with the myth that holds it in
  // front. Freed, she sinks gently to the ground, points at the stars, and walks off waving.
  stargazer: {
    spot: [2.2, 0, -7.6],
    guard: { name: 'Bog Shambler', at: [-2.3, 0, -3.8] },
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
    hold({ npc, age, guard, leash }, floor) {
      npc.position.y = floor + 1.3 + Math.sin(age * 1.6) * 0.25;
      struggle(npc, age);
      if (!guard) return;
      leash.position.copy(guard.group.position);
      leash.position.y += 1.5;
      const to = npc.position.clone();
      to.y += 1.1;
      leash.lookAt(to);
      const thick = 1 + Math.sin(age * 11) * 0.3;
      leash.scale.set(thick, thick, leash.position.distanceTo(to));
    },
    free(story) { story.leash.visible = false; },
    talk({ npc, age, freedAt }, floor) {
      const settle = ease((age - freedAt) / 1.2);
      npc.position.y = floor + 1.3 * (1 - settle);
      // One arm stays pointing at the sky.
      pose(npc, [0.5 + Math.sin(age * 2) * 0.15, -0.2], [2.45 + Math.sin(age * 1.4) * 0.12, -0.2]);
    },
    leave(story, floor, delta) {
      walk(story, floor, TO_THE_RIGHT, 5.5, delta);
      // A wave goodbye.
      const right = story.npc.userData.parts.arms[1];
      right.rotation.set(0, 0, 2.5 + Math.sin(story.leaving * 9) * 0.3);
    },
  },
};
