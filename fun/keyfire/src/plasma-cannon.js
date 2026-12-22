// plasma-cannon.js — the player's weapon: a plasma machine gun, part machine and part
// crystal, held low and a little right of the middle, angled in toward the centre of
// the view, so only its top rises into the picture. Six barrels spin up as the player types,
// a crystal core feeds them, and every letter kicks it back with a muzzle flash.
//
// It hangs from the camera, so it draws in front of the world. It adds no lights:
// everything that glows is an emissive or unlit material.
import * as THREE from 'three';
import { radialTexture } from '../../../assets/three-textures.js';

const DEPTH = -1.55;
const GUN_Y = -0.98;
const GUN_SCALE = 1.5;
// How far right of centre it sits, as a share of half the view's width.
const GUN_OFFSET = 0.3;
// At rest it points at the middle of the view, a short way ahead, which turns it in
// at an angle. While typing it points right at the target, so every shot leaves the
// barrel along the line it flies; it turns fast enough to be on target by the shot.
const REST_AIM = new THREE.Vector3(0, 0.1, -5.5);
const AIM_TURN_RATE = 28;
const BARREL_LENGTH = 0.5;
const BARREL_RADIUS = 0.062;
const MUZZLE_Z = 0.3 + BARREL_LENGTH;

// Skins a run of cross-sections, each { z, points } with the same number of points,
// listed clockwise as seen from the muzzle, and closes both ends.
function skin(sections) {
  const positions = [];
  const count = sections[0].points.length;
  const corner = (section, index) => [...section.points[index % count], section.z];
  for (let at = 0; at < sections.length - 1; at += 1) {
    const near = sections[at];
    const far = sections[at + 1];
    for (let index = 0; index < count; index += 1) {
      positions.push(
        ...corner(near, index), ...corner(far, index), ...corner(far, index + 1),
        ...corner(near, index), ...corner(far, index + 1), ...corner(near, index + 1),
      );
    }
  }
  const first = sections[0];
  const last = sections[sections.length - 1];
  for (let index = 1; index < count - 1; index += 1) {
    positions.push(
      ...corner(first, 0), ...corner(first, index), ...corner(first, index + 1),
      ...corner(last, 0), ...corner(last, index + 1), ...corner(last, index),
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// `w` and `h` are half the width and height at that point along the gun.
function bodySection(z, w, h) {
  return { z, points: [
    [-w * 0.4, h], [w * 0.4, h], [w, h * 0.38], [w, -h * 0.5],
    [w * 0.5, -h], [-w * 0.5, -h], [-w, -h * 0.5], [-w, h * 0.38],
  ] };
}

function shellSection(side, z, w, h) {
  const points = [
    [w * 0.42, h + 0.01], [w * 1.06, h * 0.4], [w * 1.06, -h * 0.35],
    [w * 0.9, -h * 0.35], [w * 0.88, h * 0.25], [w * 0.36, h - 0.012],
  ];
  return { z, points: side > 0 ? points : points.map(([x, y]) => [-x, y]).reverse() };
}

// Everything is built with the muzzle along +z, which is where lookAt points an object.
export function buildCannon(materials, crystalMaterial) {
  const gun = new THREE.Group();
  const add = (geometry, material, x, y, z, parent = gun) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // A tapered body, with a smooth shell over each side and a dark channel down the spine.
  // Its back end stays below the view.
  add(skin([
    bodySection(-0.2, 0.1, 0.095),
    bodySection(-0.12, 0.124, 0.112),
    bodySection(0.04, 0.128, 0.114),
    bodySection(0.15, 0.106, 0.1),
    bodySection(0.27, 0.088, 0.086),
  ]), materials.metal, 0, 0, 0);
  for (const side of [-1, 1]) {
    add(skin([
      shellSection(side, -0.2, 0.112, 0.106),
      shellSection(side, -0.1, 0.13, 0.118),
      shellSection(side, 0.06, 0.128, 0.116),
      shellSection(side, 0.215, 0.096, 0.094),
    ]), materials.plate, 0, 0, 0);
  }
  const channel = add(new THREE.BoxGeometry(0.07, 0.012, 0.2), materials.dark, 0, 0.105, 0.13);
  channel.rotation.x = 0.15;
  // A lit line runs along it, from the crystal to the coils.
  const line = add(new THREE.BoxGeometry(0.016, 0.014, 0.17), materials.glow, 0, 0.108, 0.14);
  line.rotation.x = 0.15;
  add(new THREE.CylinderGeometry(0.06, 0.076, 0.03, 10), materials.dark, 0, 0.118, -0.02);
  add(new THREE.TorusGeometry(0.095, 0.011, 6, 16), materials.metal, 0, 0, 0.262);

  // Worn brass along the shoulders, bolted down, with cooling vents cut in the plates below.
  const trim = materials.trim || materials.barrel;
  for (const side of [-1, 1]) {
    const rail = add(new THREE.BoxGeometry(0.014, 0.012, 0.2), trim, side * 0.064, 0.117, -0.02);
    rail.rotation.z = -side * 0.5;
    for (const z of [-0.085, 0.045]) add(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), materials.dark, side * 0.064, 0.126, z);
    for (let slot = 0; slot < 4; slot += 1) {
      const vent = add(new THREE.BoxGeometry(0.052, 0.01, 0.013), slot === 3 ? materials.glow : materials.dark, side * 0.097, 0.086, 0.01 + slot * 0.032);
      vent.rotation.z = -side * 0.92;
    }
  }
  // A piston on each side slides back with the shots.
  const pistons = [-1, 1].map((side) => {
    const piston = new THREE.Group();
    piston.position.set(side * 0.052, 0.108, 0.2);
    gun.add(piston);
    const rod = add(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 6), materials.barrel, 0, 0, 0, piston);
    rod.rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.03, 0.026, 0.05), trim, 0, 0, -0.03, piston);
    return piston;
  });

  // The collar: dark fins, with the plasma's light showing only in the gaps between them.
  const disc = (radius, length, material, at) => {
    const mesh = add(new THREE.CylinderGeometry(radius, radius, length, 14), material, 0, 0, at);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  const coils = [];
  for (let index = 0; index < 4; index += 1) {
    disc(0.118 - index * 0.006, 0.021, index % 3 ? materials.metal : materials.plate, 0.285 + index * 0.045);
    if (index < 3) coils.push(disc(0.099 - index * 0.006, 0.026, materials.glow, 0.3075 + index * 0.045));
  }

  // The barrels turn together about the bore.
  const barrels = new THREE.Group();
  barrels.position.z = 0.3;
  gun.add(barrels);
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const barrel = add(new THREE.CylinderGeometry(0.02, 0.022, BARREL_LENGTH, 6), materials.barrel,
      Math.cos(angle) * BARREL_RADIUS, Math.sin(angle) * BARREL_RADIUS, BARREL_LENGTH / 2, barrels);
    barrel.rotation.x = Math.PI / 2;
  }
  for (const z of [0.16, 0.34, BARREL_LENGTH - 0.02]) {
    const band = add(new THREE.CylinderGeometry(0.094, 0.094, 0.03, 12), materials.plate, 0, 0, z, barrels);
    band.rotation.x = Math.PI / 2;
  }
  const spindle = add(new THREE.CylinderGeometry(0.022, 0.022, BARREL_LENGTH, 6), materials.glow, 0, 0, BARREL_LENGTH / 2, barrels);
  spindle.rotation.x = Math.PI / 2;

  // A ring of runes floats just ahead of the muzzle, turning against the barrels.
  const runes = new THREE.Group();
  runes.position.z = MUZZLE_Z + 0.05;
  gun.add(runes);
  add(new THREE.TorusGeometry(0.13, 0.008, 4, 20), materials.glow, 0, 0, 0, runes);
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    const rune = add(new THREE.BoxGeometry(0.03, index % 2 ? 0.012 : 0.03, 0.006), materials.glow,
      Math.cos(angle) * 0.13, Math.sin(angle) * 0.13, 0, runes);
    rune.rotation.z = angle;
  }

  // The crystal core floats above its seat, with two rings turning round it.
  const cage = new THREE.Group();
  cage.position.set(0, 0.17, -0.02);
  cage.scale.setScalar(0.75);
  gun.add(cage);
  const core = add(new THREE.OctahedronGeometry(0.058, 0), crystalMaterial, 0, 0.02, 0, cage);
  const ringA = add(new THREE.TorusGeometry(0.095, 0.006, 4, 16), materials.glow, 0, 0.02, 0, cage);
  const ringB = add(new THREE.TorusGeometry(0.078, 0.006, 4, 16), materials.glow, 0, 0.02, 0, cage);

  // Muzzle flash, hidden until a shot: soft-edged streaks round a hot middle, and two long
  // tongues along the bore.
  const flash = new THREE.Group();
  flash.position.z = MUZZLE_Z + 0.03;
  gun.add(flash);
  materials.flash.map ||= radialTexture(THREE, 64, [[0, 1], [0.25, 0.8], [0.6, 0.22], [1, 0]]);
  add(new THREE.PlaneGeometry(0.44, 0.44), materials.flash, 0, 0, 0.01, flash);
  for (let index = 0; index < 3; index += 1) {
    const ray = add(new THREE.PlaneGeometry(0.72 - index * 0.13, 0.085), materials.flash, 0, 0, 0.02, flash);
    ray.rotation.z = (index / 3) * Math.PI;
  }
  for (const roll of [0, Math.PI / 2]) {
    const tongue = add(new THREE.PlaneGeometry(0.17, 0.72).rotateX(Math.PI / 2), materials.flash, 0, 0, 0.17, flash);
    tongue.rotation.z = roll;
  }
  flash.visible = false;

  const muzzle = new THREE.Object3D();
  muzzle.position.z = MUZZLE_Z + 0.04;
  gun.add(muzzle);

  return { gun, pistons, barrels, runes, coils, core, ringA, ringB, flash, muzzle, rail: buildRailCoils(materials, gun) };
}

const RAIL_GLOW = 0xff5ad2;
const RAIL_PALE = 0xffd2f4;
const RAIL_SPENT = 0x1b1420;
const RAIL_SPARKS = 22;
const railCoilZ = (index) => 0.3 + index * 0.085;

// The railgun's accelerator, hidden until it is armed: three big coils at the back, one
// for each shot left, then five that taper to the muzzle and pulse in a wave toward it,
// held by three spars. Two strands of sparks race in a helix up the stack.
function buildRailCoils(materials, gun) {
  const stack = new THREE.Group();
  stack.visible = false;
  gun.add(stack);
  const add = (geometry, material, x, y, z, parent) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const shotCoils = [];
  for (let index = 0; index < 3; index += 1) {
    const material = new THREE.MeshBasicMaterial({ color: RAIL_GLOW });
    shotCoils.push(add(new THREE.TorusGeometry(0.13, 0.02, 6, 14), material, 0, 0, railCoilZ(index), stack));
  }
  const waveCoils = [];
  for (let index = 0; index < 5; index += 1) {
    const material = new THREE.MeshBasicMaterial({ color: RAIL_GLOW, transparent: true });
    waveCoils.push(add(new THREE.TorusGeometry(0.115 - index * 0.006, 0.012, 5, 12), material, 0, 0, 0.56 + index * 0.065, stack));
  }
  for (const angle of [Math.PI / 2, Math.PI / 2 + 2.1, Math.PI / 2 - 2.1]) {
    add(new THREE.BoxGeometry(0.018, 0.018, 0.56), materials.dark, Math.cos(angle) * 0.14, Math.sin(angle) * 0.14, 0.6, stack);
  }

  const swirl = new THREE.Group();
  swirl.visible = false;
  gun.add(swirl);
  const sparkGeometry = new THREE.OctahedronGeometry(0.019, 0);
  const sparks = [];
  for (let index = 0; index < RAIL_SPARKS; index += 1) {
    const material = new THREE.MeshBasicMaterial({ color: index % 3 ? RAIL_GLOW : RAIL_PALE, transparent: true, depthWrite: false });
    const mesh = add(sparkGeometry, material, 0, 0, 0, swirl);
    sparks.push({ mesh, offset: index / RAIL_SPARKS, strand: index % 2 });
  }
  return { stack, shotCoils, waveCoils, swirl, sparks };
}

const CHARGED_GLOW = 0xffd24a;
const GOLDEN_GLOW = 0xfff0a0;
const ARC_POINTS = 10;
// How often the arcs jump to a new path. Between jumps they only thin out.
const ARC_INTERVAL = 0.085;
const ARC_CORE = new THREE.Vector3(0, 0.185, -0.02);

// Jagged bolts drawn as thin three-sided tubes in one mesh, rebuilt each time they jump.
// Each has a start and an end, how far it strays and how thick it is.
function createArcs() {
  const near = (z, radius, angle) => new THREE.Vector3(Math.sin(angle) * radius, Math.cos(angle) * radius, z);
  const pick = (min, max) => min + Math.random() * (max - min);
  const routes = [
    // From the crystal to the coils, one to each side and one down the middle.
    () => [ARC_CORE, near(pick(0.3, 0.4), 0.112, pick(-1.3, -0.5)), 0.05, 0.0062],
    () => [ARC_CORE, near(pick(0.3, 0.4), 0.112, pick(0.5, 1.3)), 0.05, 0.0062],
    () => [ARC_CORE, near(pick(0.28, 0.36), 0.115, pick(-0.4, 0.4)), 0.04, 0.0075],
    // Along the barrels to the muzzle's ring.
    () => { const a = pick(-1.6, 1.6); return [near(0.42, 0.1, a), near(0.82, 0.125, a + pick(-0.6, 0.6)), 0.035, 0.0055]; },
    () => { const a = pick(-1.6, 1.6); return [near(0.42, 0.1, a), near(0.82, 0.125, a + pick(-0.6, 0.6)), 0.035, 0.0055]; },
    // Short forks that spit out round the crystal.
    () => { const a = pick(-1.5, 1.5); return [ARC_CORE, near(pick(-0.12, 0.1), pick(0.24, 0.33), a), 0.03, 0.0042]; },
    () => { const a = pick(-1.5, 1.5); return [ARC_CORE, near(pick(-0.12, 0.1), pick(0.24, 0.33), a), 0.03, 0.0042]; },
  ];
  const SIDES = 3;
  const positions = new Float32Array(routes.length * ARC_POINTS * SIDES * 3);
  const index = [];
  routes.forEach((_, arc) => {
    for (let point = 0; point < ARC_POINTS - 1; point += 1) {
      for (let side = 0; side < SIDES; side += 1) {
        const a = (arc * ARC_POINTS + point) * SIDES + side;
        const b = (arc * ARC_POINTS + point) * SIDES + ((side + 1) % SIDES);
        index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(index);
  // Bright enough to bloom; a pale yellow, so the hottest parts read as white.
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff0a8).multiplyScalar(2.4), transparent: true, depthWrite: false,
    side: THREE.DoubleSide, fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  const direction = new THREE.Vector3();
  const across = new THREE.Vector3();
  const over = new THREE.Vector3();
  const point = new THREE.Vector3();
  let jumpedAt = -1;

  function rebuild() {
    routes.forEach((route, arc) => {
      const [from, to, stray, thickness] = route();
      direction.copy(to).sub(from).normalize();
      across.set(direction.y, direction.z, direction.x).cross(direction).normalize();
      over.crossVectors(direction, across);
      for (let step = 0; step < ARC_POINTS; step += 1) {
        const t = step / (ARC_POINTS - 1);
        // Free to stray in the middle, and held at both ends. It arches away from the gun.
        const loose = Math.sin(t * Math.PI);
        point.lerpVectors(from, to, t)
          .addScaledVector(across, (Math.random() - 0.5) * 2 * stray * loose)
          .addScaledVector(over, (Math.random() - 0.5) * 2 * stray * loose);
        point.y += loose * stray * 0.9;
        const width = thickness * (1 - 0.75 * t);
        for (let side = 0; side < SIDES; side += 1) {
          const angle = (side / SIDES) * Math.PI * 2;
          const at = ((arc * ARC_POINTS + step) * SIDES + side) * 3;
          positions[at] = point.x + (across.x * Math.cos(angle) + over.x * Math.sin(angle)) * width;
          positions[at + 1] = point.y + (across.y * Math.cos(angle) + over.y * Math.sin(angle)) * width;
          positions[at + 2] = point.z + (across.z * Math.cos(angle) + over.z * Math.sin(angle)) * width;
        }
      }
    });
    geometry.attributes.position.needsUpdate = true;
  }

  return {
    mesh,
    update(seconds) {
      if (seconds - jumpedAt > ARC_INTERVAL || seconds < jumpedAt) {
        jumpedAt = seconds;
        rebuild();
      }
      material.opacity = 1 - 0.45 * ((seconds - jumpedAt) / ARC_INTERVAL);
    },
  };
}

export function createPlasmaCannon({ camera, crystalMaterial }) {
  const lit = (color, emissive, intensity, extra = {}) => new THREE.MeshStandardMaterial({
    color, emissive, emissiveIntensity: intensity, flatShading: true, ...extra,
  });
  const materials = {
    // A little of their own light keeps the gun readable at night and underground.
    metal: lit(0x3b4252, 0x141a2a, 0.9, { roughness: 0.62, metalness: 0.27 }),
    plate: lit(0x6f7c93, 0x1c2740, 0.8, { roughness: 0.62, metalness: 0.33 }),
    barrel: lit(0x8a94a6, 0x1a2233, 0.7, { roughness: 0.62, metalness: 0.42 }),
    dark: lit(0x1b2130, 0x080b14, 1, { roughness: 0.7, metalness: 0.3 }),
    trim: lit(0xb98a4a, 0x3a2408, 0.8, { roughness: 0.55, metalness: 0.4 }),
    glow: new THREE.MeshBasicMaterial({ color: 0x7ff5e6 }),
    flash: new THREE.MeshBasicMaterial({
      color: 0xd8fff8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide,
    }),
  };

  // The gilded gun: the same parts in gold, with warm light in the line and coils.
  const GOLD = {
    metal: [0xb8862b, 0x4a3008],
    plate: [0xf2c14e, 0x5a3d08],
    barrel: [0xffd970, 0x5a4210],
    trim: [0xfff0c0, 0x6a5020],
  };
  const plain = {};
  for (const key of Object.keys(GOLD)) plain[key] = [materials[key].color.getHex(), materials[key].emissive.getHex()];
  const plainGlow = materials.glow.color.getHex();

  const group = new THREE.Group();
  const mount = new THREE.Group();
  group.add(mount);
  const parts = buildCannon(materials, crystalMaterial);
  mount.add(parts.gun);

  // Primed for chain lightning: arcs crackle between the crystal, the coils and the muzzle.
  const arcs = createArcs();
  parts.gun.add(arcs.mesh);
  let golden = false;
  let charged = false;
  let railShots = 0;
  const tintGlow = () => materials.glow.color.setHex(
    charged ? CHARGED_GLOW : railShots > 0 ? RAIL_GLOW : golden ? GOLDEN_GLOW : plainGlow,
  );
  const plainFlash = materials.flash.color.getHex();

  group.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = false;
    child.receiveShadow = false;
    child.frustumCulled = false;
  });
  camera.add(group);

  const aim = new THREE.Vector3();
  const wanted = new THREE.Vector3();
  let aimReady = false;
  // A shot that kills on the spot (the railgun's) leaves no target to follow, so the gun
  // holds on the point it hit for a moment before it turns back.
  const heldAim = new THREE.Vector3();
  let holdTimer = 0;
  let recoil = 0;
  let recoilStrength = 0;
  let flashLife = 0;
  let spin = 0;
  let spinSpeed = 1.5;
  let surge = 0;
  // Quick typing heats the barrels until they glow; they cool in a couple of seconds.
  let barrelHeat = 0;
  const HOT = new THREE.Color(0xff5a1e);
  const barrelEmissive = materials.barrel.emissive.clone();
  // Which way this shot kicks, and which piston it drives back.
  let kickSide = 1;
  // The railgun: how far its coils are out (0 to 1), the white flash through them when a
  // shot is spent, and the sparks' surge.
  let railOut = 0;
  let discharge = 0;
  let sparkSurge = 0;
  const sparkTangent = new THREE.Vector3();
  const SPARK_AXIS = new THREE.Vector3(0, 0, 1);

  function updateRail(seconds, delta) {
    const rail = parts.rail;
    railOut = THREE.MathUtils.damp(railOut, railShots > 0 ? 1 : 0, 6, delta);
    discharge = Math.max(0, discharge - delta / 0.35);
    sparkSurge = Math.max(0, sparkSurge - delta / 0.5);
    rail.stack.visible = railOut > 0.01;
    for (const coil of parts.coils) coil.visible = railOut < 0.5;
    if (!rail.stack.visible) {
      rail.swirl.visible = false;
      return;
    }
    rail.stack.scale.set(0.6 + railOut * 0.4, 0.6 + railOut * 0.4, Math.max(0.001, railOut));
    // The back coils count the shots left: the spent ones go dark, from the back.
    rail.shotCoils.forEach((coil, index) => {
      const live = index >= 3 - railShots;
      coil.material.color.setHex(discharge > 0.5 ? 0xffffff : live ? RAIL_GLOW : RAIL_SPENT);
      coil.scale.setScalar(live ? 1 + Math.sin(seconds * 8 - index) * 0.04 + discharge * 0.2 : 0.8);
    });
    rail.waveCoils.forEach((coil, index) => {
      const phase = (seconds * 2.2 - index * 0.18) % 1;
      const pulse = Math.max(discharge, 1 - Math.abs(phase - 0.5) * 4);
      coil.material.opacity = 0.35 + pulse * 0.65;
      coil.material.color.setHex(pulse > 0.5 ? RAIL_PALE : RAIL_GLOW);
      coil.scale.setScalar(1 + pulse * 0.18 + discharge * 0.25);
    });
    // The sparks run faster with more shots, and surge when one is fired.
    rail.swirl.visible = railOut > 0.5;
    const speed = 0.55 + railShots * 0.12 + sparkSurge * 2;
    for (const spark of rail.sparks) {
      const u = (seconds * speed + spark.offset) % 1;
      const z = 0.26 + u * 0.75;
      const radius = u < 0.78 ? 0.16 - u * 0.04 : 0.13 + (u - 0.78) * 1.1;
      const angle = u * Math.PI * 6 + spark.strand * Math.PI + seconds * 2;
      spark.mesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
      // Stretched along the helix.
      sparkTangent.set(-Math.sin(angle) * radius * 0.6, Math.cos(angle) * radius * 0.6, 0.05).normalize();
      spark.mesh.quaternion.setFromUnitVectors(SPARK_AXIS, sparkTangent);
      spark.mesh.scale.set(railOut * (1 + sparkSurge), railOut * (1 + sparkSurge), 2.4 * railOut * (1 + sparkSurge));
      spark.mesh.material.opacity = Math.min(1, u * 6) * (u > 0.85 ? (1 - u) / 0.15 : 1);
    }
  }

  return {
    // The railgun's shots left: while there are any, the coils stand out and the glow turns magenta.
    setRailgun(shots) {
      if (shots === railShots) return;
      // A shot spent flashes white through the coils and sends the sparks surging.
      if (shots < railShots) {
        discharge = 1;
        sparkSurge = 1;
      }
      railShots = shots;
      tintGlow();
    },
    setCharged(on) {
      charged = on;
      arcs.mesh.visible = on;
      tintGlow();
    },
    setGolden(on) {
      for (const key of Object.keys(GOLD)) {
        const [color, emissive] = on ? GOLD[key] : plain[key];
        materials[key].color.setHex(color);
        materials[key].emissive.setHex(emissive);
      }
      barrelEmissive.copy(materials.barrel.emissive);
      golden = on;
      tintGlow();
    },
    // What pulses with the plasma: scaled by the game along with its other crystals.
    glows: [parts.core],
    // 1 is the muzzle, where bolts leave; 0 is the core, where chain lightning leaps from.
    origin(side, target = new THREE.Vector3()) {
      return (side === 0 ? parts.core : parts.muzzle).getWorldPosition(target);
    },
    // Turns the gun onto a world point at once, so a shot fired this frame leaves the
    // muzzle along the line to it. With `hold`, it stays on that point for that many
    // seconds unless something else is being typed at.
    pointAt(point, hold = 0) {
      aim.copy(point);
      heldAim.copy(point);
      holdTimer = hold;
      aimReady = true;
      parts.gun.lookAt(aim);
      parts.gun.updateMatrixWorld(true);
    },
    // A shot: the barrels spin up, the gun kicks back and the muzzle flashes.
    cast(side, strength = 1) {
      if (side === 0) {
        surge = Math.max(surge, strength);
        return;
      }
      recoil = 1;
      recoilStrength = strength;
      flashLife = 1;
      kickSide = -kickSide;
      barrelHeat = Math.min(1, barrelHeat + 0.05 + strength * 0.05);
      materials.flash.color.setHex(railOut > 0.5 ? RAIL_PALE : plainFlash);
      spinSpeed = Math.min(34, spinSpeed + 7 + strength * 6);
    },
    // `target` is the world position being typed at, or null. `walk` is 0 to 1 while
    // travelling, and `lowered` 0 to 1 as the gun is put down out of view.
    update(seconds, delta, { target = null, walk = 0, walkPhase = 0, lowered = 0 } = {}) {
      // On a narrow screen the gun shrinks, so it does not crowd the view.
      const size = THREE.MathUtils.clamp(camera.aspect * 0.62, 0.55, 0.95);
      const bob = Math.sin(walkPhase) * 0.024 * walk;
      mount.scale.setScalar(size * GUN_SCALE);
      const halfWidth = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * -DEPTH * camera.aspect;
      mount.position.set(halfWidth * GUN_OFFSET + Math.sin(walkPhase * 0.5) * 0.02 * walk, GUN_Y + bob + Math.sin(seconds * 0.9) * 0.008 - lowered * 1.3, DEPTH);

      camera.updateMatrixWorld();
      holdTimer = Math.max(0, holdTimer - delta);
      if (target) {
        wanted.copy(target);
      } else if (holdTimer > 0) {
        wanted.copy(heldAim);
      } else {
        wanted.copy(REST_AIM);
        camera.localToWorld(wanted);
      }
      if (!aimReady) {
        aim.copy(wanted);
        aimReady = true;
      } else {
        aim.lerp(wanted, Math.min(1, delta * AIM_TURN_RATE));
      }
      // The kick below moves the gun, so it starts each frame from home.
      parts.gun.position.set(0, 0, 0);
      parts.gun.lookAt(aim);

      // Recoil: straight back and a little up, then easing home.
      recoil = Math.max(0, recoil - delta / 0.16);
      const kick = recoil * recoil * (0.5 + recoilStrength * 0.5);
      parts.gun.translateZ(-kick * 0.075);
      parts.gun.rotateX(-kick * 0.07);
      parts.gun.rotateY(kickSide * kick * 0.028);
      parts.gun.rotateZ(kickSide * kick * 0.05);
      parts.pistons.forEach((piston, index) => {
        piston.position.z = 0.2 - (index === (kickSide > 0 ? 1 : 0) ? 0.05 : 0.018) * recoil * recoil;
      });
      barrelHeat = Math.max(0, barrelHeat - delta * 0.34);
      materials.barrel.emissive.copy(barrelEmissive).lerp(HOT, barrelHeat ** 2 * 0.85);

      // The barrels keep turning slowly, and wind down from each burst.
      // Armed, the railgun's barrels wind down and hold still.
      spinSpeed = Math.max(railShots > 0 ? 0 : 1.5, spinSpeed - delta * 16);
      spin += spinSpeed * delta;
      parts.barrels.rotation.z = spin;
      parts.runes.rotation.z = -seconds * 1.4 - spin * 0.25;
      parts.runes.scale.setScalar(1 + kick * 0.5);

      flashLife = Math.max(0, flashLife - delta / 0.09);
      parts.flash.visible = flashLife > 0;
      if (parts.flash.visible) {
        parts.flash.scale.setScalar(0.5 + flashLife * (0.6 + recoilStrength * 0.6));
        parts.flash.rotation.z = spin * 1.7;
        materials.flash.opacity = flashLife;
      }

      if (charged) arcs.update(seconds);
      updateRail(seconds, delta);

      // The core turns in its cage; its rings tumble faster when a charge surges through.
      surge = Math.max(0, surge - delta / 0.5);
      const heat = Math.min(1, (spinSpeed - 1.5) / 20);
      parts.core.rotation.y = seconds * 1.8;
      parts.core.position.y = 0.02 + Math.sin(seconds * 2.3) * 0.008 + surge * 0.03;
      parts.ringA.rotation.set(seconds * (1.3 + surge * 4), seconds * 0.7, 0);
      parts.ringB.rotation.set(0.6, seconds * (-1.9 - surge * 4), seconds * 0.5);
      parts.coils.forEach((coil, index) => {
        coil.scale.setScalar(1 + heat * 0.12 + Math.sin(seconds * 9 - index * 1.1) * 0.03 * (0.4 + heat));
      });
    },
  };
}
