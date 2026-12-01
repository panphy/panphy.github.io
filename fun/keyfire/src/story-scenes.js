// story-scenes.js — how each storyteller's stop is staged: where they stand, which myth
// holds them and how, how they carry themselves, and how they leave. main.js runs the
// story; the words are in story.js and the figures in storyteller.js.
//
// enter: called once, as the story starts. ready: they may begin to speak. hold: each
// frame, while a myth holds them. free: once, as it dies. talk: each frame after that.
// leave: each frame at the end; returns true once they are out of the way.
import * as THREE from 'three';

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

// Running on the spot they are at: bobbing, arms pumping.
function stride(npc, time, floor, rate = 15) {
  npc.position.y = floor + Math.abs(Math.sin(time * rate)) * 0.14;
  const swing = Math.sin(time * rate) * 0.9;
  pose(npc, [0.25, -swing], [0.25, swing]);
}

function turnTo(npc, story, heading, time) {
  if (story.runFrom === undefined) story.runFrom = npc.rotation.y;
  const turn = Math.atan2(Math.sin(heading - story.runFrom), Math.cos(heading - story.runFrom));
  npc.rotation.y = story.runFrom + turn * Math.min(1, time / 0.18);
}

function move(npc, heading, speed, delta) {
  npc.position.x += Math.sin(heading) * speed * delta;
  npc.position.z += Math.cos(heading) * speed * delta;
}

const runSpeed = (time) => (time < 0.18 ? 0 : Math.min(9, 3 + (time - 0.18) * 10));

const IN_FROM_LEFT = 1.5;

export const STORY_SCENES = {
  // Nobody holds the professor: she strolls in from the left with her book, and back out.
  professor: {
    spot: [-2.5, 0, -4.2],
    enter(story) { story.npc.position.x -= 9; },
    ready: (story) => story.age > IN_FROM_LEFT + 0.1,
    talk({ npc, age }, floor) {
      const t = Math.min(1, age / IN_FROM_LEFT);
      npc.position.x = -11.5 + 9 * (1 - (1 - t) ** 2);
      if (t < 1) {
        npc.rotation.y = Math.PI / 2 - 0.3;
        stride(npc, age, floor, 10);
      } else {
        pose(npc, [0.15, -0.65], [0.5 + Math.sin(age * 4) * 0.35, -0.3]);
      }
    },
    leave(story, floor, delta) {
      const heading = -Math.PI / 2 + 0.25;
      turnTo(story.npc, story, heading, story.leaving);
      move(story.npc, heading, Math.min(7, runSpeed(story.leaving)), delta);
      stride(story.npc, story.leaving, floor, 11);
      return story.leaving > 1.9;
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
      const heading = -0.42;
      turnTo(story.npc, story, heading, story.leaving);
      move(story.npc, heading, runSpeed(story.leaving), delta);
      stride(story.npc, story.leaving, floor);
      return story.npc.position.z > 9.5;
    },
  },

  // A myth prowls round and round the miner. Freed, she holds up her lantern to talk, and
  // runs on ahead down the tunnel.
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
      const heading = Math.PI + Math.atan2(story.npc.position.x, 40);
      turnTo(story.npc, story, heading, story.leaving);
      move(story.npc, heading, runSpeed(story.leaving) * 1.5, delta);
      stride(story.npc, story.leaving, floor);
      // Far enough off to be lost in the gloom.
      story.npc.scale.multiplyScalar(1 - ease((story.leaving - 1.5) / 0.4));
      return story.leaving > 1.9;
    },
  },

  // The captain is frozen in a block of ice, with a myth hovering over him. Freed, he
  // salutes, and skates away across the lake.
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
      const { npc, leaving } = story;
      const heading = Math.PI / 2 - 0.3;
      turnTo(npc, story, heading + (leaving > 0.18 ? Math.sin(leaving * 6) * 0.35 : 0), leaving);
      move(npc, heading, Math.min(13, leaving * 10), delta);
      npc.position.y = floor;
      // Skating: leaning from one leg to the other, arms out.
      npc.rotation.z = Math.sin(leaving * 6) * 0.16;
      const swing = Math.sin(leaving * 6) * 0.5;
      pose(npc, [0.9, -swing], [0.9, swing]);
      return leaving > 2.1;
    },
  },

  // The stargazer floats far back on a leash of dark light, with the myth that holds it in
  // front. Freed, she stays weightless, points at the stars, and rises away among them.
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
      npc.position.y = floor + 1.3 - 0.9 * settle + Math.sin(age * 1.6) * 0.14;
      // One arm stays pointing at the sky.
      pose(npc, [0.5 + Math.sin(age * 2) * 0.15, -0.2], [2.45 + Math.sin(age * 1.4) * 0.12, -0.2]);
    },
    leave(story, floor, delta) {
      const { npc, leaving } = story;
      npc.position.y += Math.min(9, leaving * leaving * 7) * delta;
      npc.rotation.y += delta * (1 + leaving * 5);
      pose(npc, [2.7, 0], [2.7, 0]);
      npc.scale.multiplyScalar(1 - ease((leaving - 1.5) / 0.4));
      if (leaving > 1.9) story.sparkle = true;
      return leaving > 1.9;
    },
  },
};
