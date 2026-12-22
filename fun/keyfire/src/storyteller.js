// The same five articulated figures appear at the story stops and in the ending.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// From the hip to the ground, before the figure is scaled.
export const LEG_LENGTH = 0.6;
const SHIN = LEG_LENGTH / 2;

const LOOKS = {
  professor: { skin: 0xcf9877, hair: 0x6e3d2a, cloth: 0x3c3558, shoulders: 0.27, height: 1.05 },
  miller: { skin: 0xd49a72, hair: 0x69412f, cloth: 0x677255, shoulders: 0.35, height: 0.95 },
  miner: { skin: 0xb77556, hair: 0x402d36, cloth: 0x424a5b, shoulders: 0.32, height: 0.93 },
  captain: { skin: 0xc58972, hair: 0xd3cebe, cloth: 0x263b51, shoulders: 0.35, height: 1.04 },
  stargazer: { skin: 0xc98f6c, hair: 0x302638, cloth: 0xe8dcc0, shoulders: 0.29, height: 1.07 },
};

// A pierced brass instrument, with a slanted sighting rule and a suspension ring.
export function createAstrolabe(brass, inlay) {
  const dial = new THREE.Group();
  const ring = (radius, tube, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 5, 20), brass);
    mesh.position.set(x, y, z);
    dial.add(mesh);
    return mesh;
  };
  ring(1, 0.076, 0, 0, 0);
  ring(0.66, 0.038, 0, 0.12, 0);
  ring(0.15, 0.047, 0, 1.19, 0);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.045, i % 3 ? 0.13 : 0.25, 0.07), brass);
    tick.position.set(Math.sin(a) * 0.91, Math.cos(a) * 0.91, 0);
    tick.rotation.z = -a;
    dial.add(tick);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.084, 1.87, 0.09), brass);
  bar.rotation.z = -0.64;
  bar.position.z = 0.06;
  const hub = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), inlay);
  hub.position.z = 0.11;
  dial.add(bar, hub);
  batchRigidParts(dial);
  return dial;
}

// Each pivot moves as one piece. Draw its brass fittings, cloth panels, etc.
// together per material, keeping the head and arms independent.
function batchRigidParts(parent) {
  const buckets = new Map();
  for (const part of parent.children) {
    if (!part.isMesh) continue;
    if (!buckets.has(part.material)) buckets.set(part.material, []);
    buckets.get(part.material).push(part);
  }
  for (const [material, parts] of buckets) {
    if (parts.length < 2) continue;
    const geometries = parts.map(part => {
      part.updateMatrix();
      const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
      geometry.deleteAttribute('uv');
      geometry.applyMatrix4(part.matrix);
      return geometry;
    });
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = parts[0].castShadow;
    parent.add(mesh);
    for (const part of parts) { parent.remove(part); part.geometry.dispose(); }
    for (const geometry of geometries) geometry.dispose();
  }
}

const SMILE_ARC = Math.PI * 0.66;

const shadeOf = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();

export function createStoryteller(beat) {
  const look = LOOKS[beat.role];
  const materials = new Map();
  function paint(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({
      color, roughness: 0.86, flatShading: true, emissive: color, emissiveIntensity: color === look.skin ? 0.28 : 0.12,
    }));
    return materials.get(color);
  }
  const brass = 0xe0b55f, ivory = 0xf3e2bf, ink = 0x302a36;
  const leather = 0x5b3a27, red = 0xc2423a;
  const group = new THREE.Group();
  const pivot = (parent, x, y, z) => {
    const node = new THREE.Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  };
  const figure = pivot(group, 0, 0, 0);
  figure.scale.y = look.height;
  const head = pivot(figure, 0, 1.56, 0.015);
  const arms = [-1, 1].map(side => {
    const arm = pivot(figure, side * look.shoulders, 1.2, 0);
    arm.userData.side = side;
    return arm;
  });
  function part(parent, geometry, color, x, y, z) {
    const mesh = new THREE.Mesh(geometry, paint(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (p, c, x, y, z, w, h, d) => part(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
  const drum = (p, c, x, y, z, top, base, h, n = 12) => part(p, new THREE.CylinderGeometry(top, base, h, n), c, x, y, z);
  const lump = (p, c, x, y, z, w, h, d, detail = 1) => {
    const mesh = part(p, new THREE.IcosahedronGeometry(1, detail), c, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  };
  const ring = (p, c, x, y, z, r, tube, arc = Math.PI * 2) => part(p, new THREE.TorusGeometry(r, tube, 5, 14, arc), c, x, y, z);
  const cone = (p, c, x, y, z, r, h, n = 10) => part(p, new THREE.ConeGeometry(r, h, n), c, x, y, z);
  // A body of revolution from [radius, height] pairs, a little flattened front to back.
  const lathe = (p, c, profile, depth = 0.78, n = 14) => {
    const points = profile[0][1] > profile[profile.length - 1][1] ? profile.slice().reverse() : profile;
    const mesh = part(p, new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n), c, 0, 0, 0);
    mesh.scale.z = depth;
    return mesh;
  };
  // Cloth that wraps round the front of the body, `half` radians to each side.
  const wrap = (p, c, y, top, base, h, half) => {
    const mesh = part(p, new THREE.CylinderGeometry(top, base, h, 8, 1, true, -half, half * 2), c, 0, y, 0);
    mesh.scale.z = 0.8;
    return mesh;
  };
  const star = (p, c, x, y, z, r) => {
    const mesh = part(p, new THREE.OctahedronGeometry(r), c, x, y, z);
    mesh.scale.z = 0.4;
    return mesh;
  };
  const role = beat.role;
  const boots = role === 'miller' || role === 'miner' ? leather : ink;
  const gloved = role === 'miner';
  const hand = gloved ? 0x8a5a36 : look.skin;
  const trousers = look.cloth;
  const coatDark = shadeOf(beat.coat, 0.78);

  // Legs: tapered trousers with a turned-up hem, and boots with a rounded toe.
  const legs = [-1, 1].map(side => {
    const leg = pivot(figure, side * 0.15, LEG_LENGTH, 0);
    leg.userData.side = side;
    const knee = pivot(leg, 0, -SHIN, 0);
    const foot = pivot(knee, 0, -SHIN + 0.1, 0);
    drum(leg, trousers, 0, -0.1, 0, 0.12, 0.108, 0.42);
    lump(knee, trousers, 0, 0, 0, 0.108, 0.1, 0.108);
    drum(knee, trousers, 0, -0.08, 0, 0.107, 0.098, 0.17);
    drum(knee, shadeOf(trousers, 0.82), 0, 0.19 - SHIN, 0, 0.104, 0.104, 0.05);
    drum(foot, boots, 0, 0.015, -0.005, 0.098, 0.106, 0.13);
    lump(foot, boots, 0, -0.025, 0.085, 0.105, 0.075, 0.14);
    Object.assign(leg.userData, { knee, foot });
    return leg;
  });

  // The body: a tapered torso, rounded shoulders, a collar and a neck. The professor's is
  // slighter, with a waist.
  const S = look.shoulders;
  if (role === 'professor') {
    lathe(figure, beat.coat, [[0, 0.7], [0.24, 0.72], [0.205, 0.84], [0.215, 0.92], [0.262, 1.06], [0.268, 1.14], [S - 0.02, 1.22],
      [S * 0.72, 1.29], [0.11, 1.335], [0, 1.335]], 0.78);
  } else lathe(figure, beat.coat, [[0, 0.56], [0.3, 0.565], [0.345, 0.64], [0.34, 0.76], [0.305, 0.88], [0.315, 0.98],
    [S + 0.01, 1.12], [S - 0.01, 1.23], [S * 0.78, 1.3], [0.15, 1.335], [0, 1.335]], 0.76);
  drum(figure, look.skin, 0, 1.36, 0, role === 'professor' ? 0.082 : 0.1, role === 'professor' ? 0.094 : 0.12, 0.2);

  // The head: the original face, with a smoother skull.
  lump(head, look.skin, 0, 0, 0, 0.255, 0.288, 0.24, 2);
  lump(head, look.hair, 0, 0.12, -0.06, 0.257, 0.206, 0.209, 2);
  if (role === 'professor') lump(head, look.skin, 0, -0.022, 0.232, 0.036, 0.042, 0.044);
  else lump(head, look.skin, 0, -0.015, 0.225, 0.061, 0.071, 0.071);
  for (const side of [-1, 1]) {
    lump(head, look.skin, side * 0.245, -0.01, 0.01, 0.054, 0.078, 0.05);
  }
  // The moving face: eyes that blink, brows, and a mouth that curves and opens. The brows
  // clear the professor's glasses and stand out from the captain's cap. A beard
  // stands proud of the skin, so the captain's mouth sits further out.
  const [mouthY, mouthZ] = look === LOOKS.captain ? [-0.095, 0.252] : [-0.142, 0.213];
  const [browY, browZ, browH, browColor] = look === LOOKS.professor ? [0.158, 0.206, 0.019, 0x54301f]
    : look === LOOKS.captain ? [0.106, 0.232, 0.036, look.hair] : [0.104, 0.212, 0.024, look.hair];
  const eyes = [];
  const brows = [];
  for (const side of [-1, 1]) {
    const eye = pivot(head, side * 0.103, 0.044, 0.221);
    lump(eye, ink, 0, 0, 0, 0.031, 0.042, 0.02);
    lump(eye, 0xffffff, 0.009, 0.015, 0.017, 0.009, 0.011, 0.006, 0);
    if (role === 'professor') box(eye, ink, side * 0.03, 0.034, 0.002, 0.034, 0.011, 0.012).rotation.z = side * 0.5;
    eyes.push(eye);
    const brow = pivot(head, side * 0.109, browY, browZ);
    Object.assign(brow.userData, { side, y: browY });
    box(brow, browColor, 0, 0, 0, 0.092, browH, 0.029);
    brows.push(brow);
  }
  const smile = pivot(head, 0, mouthY, mouthZ + 0.006);
  smile.userData.y = mouthY;
  ring(smile, 0x774d48, 0, 0, 0, 0.066, 0.0095, SMILE_ARC).rotation.z = -(Math.PI + SMILE_ARC) / 2;
  const mouth = pivot(head, 0, mouthY, mouthZ + 0.003);
  lump(mouth, 0x5a2626, 0, 0, 0, 0.052, 0.046, 0.017);
  lump(mouth, 0xc9605a, 0, -0.017, 0.007, 0.031, 0.02, 0.012);

  // Arms: a rounded shoulder, a sleeve that tapers to a cuff, and a low-poly round hand.
  // The professor's sleeves are slim under a puffed shoulder.
  const slim = role === 'professor' ? 0.78 : 1;
  const forearms = arms.map(arm => {
    if (slim < 1) lump(arm, beat.coat, 0, -0.005, 0, 0.122, 0.115, 0.12, 2);
    else lump(arm, beat.coat, 0, -0.02, 0, 0.12, 0.13, 0.12, 2);
    drum(arm, beat.coat, 0, -0.13, 0, 0.108 * slim, 0.09 * slim, 0.24);
    lump(arm, beat.coat, 0, -0.245, 0, 0.092 * slim, 0.07, 0.092 * slim);
    const elbow = pivot(arm, 0, -0.24, 0);
    elbow.rotation.x = -0.36;
    drum(elbow, beat.coat, 0, -0.10, 0, 0.09 * slim, 0.084 * slim, 0.22);
    drum(elbow, role === 'miller' ? look.skin : role === 'professor' ? ivory : coatDark, 0, -0.205, 0, 0.1 * slim, 0.094 * slim, 0.06);
    lump(elbow, hand, 0, -0.3 + (1 - slim) * 0.09, 0.03 * slim, 0.085 * slim, 0.085 * slim, 0.085 * slim);
    return elbow;
  });
  const left = forearms[0];
  // What hangs from the left hand; settleLantern keeps it upright.
  let lanternHandle;
  let book;
  let skirt;
  switch (role) {
    case 'professor': {
      // Chestnut hair in two wings from a centre parting, gathered into a
      // high plaited bun with a pencil through it, and curls at the temples.
      for (const side of [-1, 1]) {
        lump(head, look.hair, side * 0.125, 0.2, 0.075, 0.175, 0.1, 0.14, 2).rotation.z = -side * 0.62;
        lump(head, look.hair, side * 0.222, 0.055, 0.0, 0.066, 0.165, 0.15, 2);
        lump(head, look.hair, side * 0.226, -0.115, 0.055, 0.04, 0.07, 0.042);
        lump(head, look.hair, side * 0.218, -0.2, 0.065, 0.028, 0.046, 0.03);
        lump(head, brass, side * 0.242, -0.075, 0.11, 0.019, 0.026, 0.019, 0);
      }
      lump(head, look.hair, 0, 0.0, -0.17, 0.2, 0.22, 0.12, 2);
      const bun = [0, 0.35, -0.08];
      lump(head, look.hair, ...bun, 0.135, 0.12, 0.13, 2);
      ring(head, shadeOf(look.hair, 1.35), bun[0], bun[1] - 0.045, bun[2], 0.128, 0.036).rotation.x = Math.PI / 2 - 0.12;
      ring(head, shadeOf(look.hair, 1.18), bun[0], bun[1] + 0.03, bun[2], 0.1, 0.034).rotation.x = Math.PI / 2 - 0.12;
      drum(head, 0xf2c14e, 0.01, 0.37, -0.08, 0.013, 0.013, 0.42, 6).rotation.z = 1.15;
      drum(head, 0xe98f88, 0.186, 0.45, -0.08, 0.015, 0.015, 0.045, 6).rotation.z = 1.15;
      // Fine round gold glasses, and some colour in her cheeks.
      for (const side of [-1, 1]) {
        ring(head, beat.hat, side * 0.106, 0.044, 0.252, 0.08, 0.0125);
        box(head, beat.hat, side * 0.2, 0.05, 0.15, 0.009, 0.009, 0.18).rotation.y = side * 0.3;
        lump(head, 0xd98a74, side * 0.145, -0.075, 0.186, 0.044, 0.026, 0.02);
      }
      box(head, beat.hat, 0, 0.05, 0.254, 0.056, 0.01, 0.012);
      // A fitted jacket over a cream blouse: lapels, a ruffled front, a high collar with a
      // cameo, a belt with a gold buckle, and a short flared tail.
      drum(figure, ivory, 0, 1.345, 0, 0.1, 0.108, 0.09);
      for (const [y, w] of [[1.245, 0.062], [1.185, 0.075], [1.12, 0.066], [1.06, 0.05]]) lump(figure, ivory, 0, y, 0.19 + (1.25 - y) * 0.06, w, 0.042, 0.035);
      lump(figure, brass, 0, 1.315, 0.112, 0.038, 0.044, 0.018);
      lump(figure, 0x85d7d0, 0, 1.315, 0.126, 0.023, 0.029, 0.012);
      for (const side of [-1, 1]) {
        box(figure, coatDark, side * 0.098, 1.14, 0.202, 0.062, 0.25, 0.024).rotation.set(-0.08, side * 0.3, side * 0.3);
        for (const y of [0.98, 0.9]) lump(figure, brass, side * 0.055, y, 0.185, 0.015, 0.015, 0.01, 0);
      }
      lathe(figure, beat.coat, [[0.205, 0.85], [0.265, 0.78], [0.335, 0.69], [0.32, 0.685], [0, 0.72]], 0.82);
      drum(figure, leather, 0, 0.845, 0, 0.226, 0.234, 0.055).scale.z = 0.82;
      box(figure, brass, 0, 0.845, 0.194, 0.06, 0.055, 0.016);
      // A long bell skirt with a banded hem. It swings a little as she walks.
      skirt = pivot(figure, 0, 0.8, 0);
      lathe(skirt, look.cloth, [[0.2, 0], [0.27, -0.1], [0.34, -0.3], [0.39, -0.5], [0.425, -0.655], [0.4, -0.665], [0, -0.6]], 0.86, 16);
      lathe(skirt, shadeOf(look.cloth, 1.45), [[0.397, -0.52], [0.413, -0.575], [0.408, -0.58], [0.39, -0.53]], 0.865, 16);
      // A thick old book. Its two halves are hinged at the spine; holdBook opens it, and moves
      // it between her chest and her forearm.
      const held = pivot(figure, 0, 0, 0);
      const cover = 0x1f6a63;
      drum(held, shadeOf(cover, 0.8), 0, 0, -0.012, 0.03, 0.03, 0.38, 8);
      const halves = [-1, 1].map(side => {
        const half = pivot(held, 0, 0, 0);
        half.userData.side = side;
        box(half, cover, side * 0.142, 0, -0.018, 0.284, 0.38, 0.02);
        box(half, ivory, side * 0.133, 0, 0.018, 0.25, 0.345, 0.052);
        // Gilt on both covers: corners, and a sun; print and pictures inside.
        for (const y of [-1, 1]) box(half, brass, side * 0.262, y * 0.166, -0.02, 0.046, 0.046, 0.026);
        lump(half, brass, side * 0.145, 0.02, -0.029, 0.05, 0.05, 0.008);
        for (let i = 0; i < 4; i++) box(half, brass, side * 0.145, 0.02, -0.029, 0.15, 0.01, 0.007).rotation.z = i * Math.PI / 4;
        for (let i = 0; i < 6; i++) box(half, 0x6b6258, side * (i === 5 ? 0.1 : 0.133), 0.11 - i * 0.044, 0.045, i === 5 ? 0.11 : 0.18, 0.013, 0.004);
        return half;
      });
      // The ribbon shows below the pages.
      box(held, red, 0.004, -0.205, 0.045, 0.02, 0.07, 0.008);
      book = { held, halves };
      break;
    }
    case 'miller': {
      // A flat cap, a moustache, a neckerchief and rolled-up sleeves.
      drum(head, beat.hat, 0, 0.185, 0.04, 0.29, 0.27, 0.08);
      lump(head, beat.hat, -0.05, 0.246, 0, 0.33, 0.13, 0.255, 2);
      box(head, shadeOf(beat.hat, 0.8), 0, 0.16, 0.203, 0.37, 0.045, 0.24);
      lump(head, shadeOf(beat.hat, 0.8), 0, 0.3, 0.02, 0.03, 0.02, 0.03, 0);
      for (const side of [-1, 1]) {
        lump(head, look.hair, side * 0.071, -0.075, 0.238, 0.09, 0.036, 0.034);
        box(figure, ivory, side * 0.145, 1.19, 0.302, 0.056, 0.27, 0.045).rotation.z = -side * 0.22;
        lump(figure, brass, side * 0.145, 1.08, 0.33, 0.022, 0.022, 0.012, 0);
      }
      cone(figure, red, 0, 1.24, 0.22, 0.09, 0.14, 3).rotation.set(Math.PI, 0, 0);
      lump(figure, red, 0, 1.3, 0.15, 0.15, 0.04, 0.1);
      // The flour-dusted apron, with a pocket and a scoop in it, over a belt.
      drum(figure, leather, 0, 0.62, 0, 0.352, 0.357, 0.06).scale.z = 0.8;
      box(figure, brass, 0, 0.62, 0.285, 0.07, 0.055, 0.02);
      wrap(figure, 0xdbc7a3, 0.83, 0.372, 0.41, 0.70, 0.8);
      wrap(figure, 0xa88e6a, 0.72, 0.406, 0.414, 0.155, 0.36);
      drum(figure, 0x8a6a44, 0.07, 0.8, 0.31, 0.04, 0.03, 0.12, 6);
      for (const [x, y, size] of [[-0.12, 0.82, 0.06], [0.075, 0.64, 0.043], [-0.09, 0.95, 0.034], [0.14, 1.0, 0.03], [-0.17, 0.6, 0.04]]) {
        lump(figure, ivory, x, y, 0.8 * Math.sqrt(0.4 ** 2 - x * x), size, 0.025, 0.014);
      }
      break;
    }
    case 'miner': {
      // A hard hat with a lamp and goggles, a ponytail and a smudge of soot.
      drum(head, beat.hat, 0, 0.192, 0.038, 0.34, 0.35, 0.064);
      lump(head, beat.hat, 0, 0.222, -0.014, 0.283, 0.222, 0.255, 2);
      drum(head, ink, 0, 0.24, 0, 0.274, 0.28, 0.067);
      box(head, shadeOf(beat.hat, 0.8), 0, 0.37, -0.01, 0.05, 0.05, 0.42);
      ring(head, brass, 0, 0.26, 0.258, 0.091, 0.021);
      const lamp = lump(head, 0xffda80, 0, 0.26, 0.26, 0.076, 0.077, 0.04);
      lamp.material.emissiveIntensity = 1.3;
      lump(head, look.hair, 0, 0.02, -0.27, 0.07, 0.07, 0.07);
      lump(head, look.hair, 0, -0.14, -0.29, 0.065, 0.16, 0.06);
      for (const side of [-1, 1]) {
        ring(head, ink, side * 0.19, 0.25, 0.24, 0.05, 0.016);
        lump(head, 0x85d7d0, side * 0.19, 0.25, 0.245, 0.042, 0.042, 0.012);
      }
      // Dungarees with brass buttons, a tool belt and a hammer.
      lathe(figure, look.cloth, [[0.3, 0.55], [0.352, 0.64], [0.347, 0.77], [0.3, 0.79]], 0.78);
      wrap(figure, look.cloth, 0.93, 0.354, 0.358, 0.42, 0.68);
      wrap(figure, shadeOf(look.cloth, 0.8), 0.95, 0.363, 0.365, 0.12, 0.27);
      for (const side of [-1, 1]) {
        box(figure, look.cloth, side * 0.166, 1.17, 0.215, 0.08, 0.24, 0.075);
        box(figure, look.cloth, side * 0.166, 1.17, -0.215, 0.08, 0.24, 0.075);
        box(figure, brass, side * 0.164, 1.10, 0.273, 0.071, 0.044, 0.022);
      }
      drum(figure, leather, 0, 0.6, 0, 0.35, 0.355, 0.07);
      box(figure, brass, 0, 0.6, 0.29, 0.07, 0.06, 0.02);
      box(figure, leather, -0.24, 0.52, 0.2, 0.1, 0.13, 0.06);
      drum(figure, 0x8a6a44, 0.29, 0.5, 0.1, 0.018, 0.018, 0.26, 6);
      box(figure, 0x6a6e78, 0.29, 0.62, 0.1, 0.05, 0.05, 0.13);
      lanternHandle = pivot(left, 0, -0.31, 0.08);
      const lantern = pivot(lanternHandle, 0, -0.20, 0);
      ring(lantern, ink, 0, 0.13, 0, 0.088, 0.013);
      drum(lantern, 0xffda80, 0, -0.034, 0, 0.086, 0.101, 0.17, 6);
      for (const side of [-1, 1]) {
        box(lantern, brass, side * 0.082, -0.026, 0.049, 0.017, 0.21, 0.018);
      }
      drum(lantern, ink, 0, -0.145, 0, 0.124, 0.112, 0.055, 6);
      drum(lantern, ink, 0, 0.077, 0, 0.069, 0.12, 0.06, 6);
      break;
    }
    case 'captain': {
      // A full beard, a pipe and a peaked cap with a badge.
      lump(head, look.hair, 0, -0.13, 0.094, 0.22, 0.19, 0.16, 2);
      lump(head, look.skin, 0, -0.077, 0.214, 0.102, 0.044, 0.037);
      drum(head, ink, 0, 0.18, 0.018, 0.275, 0.256, 0.113);
      drum(head, beat.hat, 0, 0.273, -0.025, 0.35, 0.29, 0.12);
      box(head, ink, 0, 0.148, 0.22, 0.39, 0.048, 0.237);
      lump(head, brass, 0, 0.24, 0.283, 0.047, 0.053, 0.018);
      // A double-breasted greatcoat with a turned-up collar, epaulettes and a belt.
      lathe(figure, beat.coat, [[0.32, 0.9], [0.36, 0.76], [0.4, 0.58], [0.45, 0.34], [0.46, 0.3], [0.41, 0.29], [0, 0.29]], 0.8);
      drum(figure, beat.coat, 0, 1.34, 0, 0.16, 0.2, 0.12).scale.z = 0.9;
      drum(figure, ink, 0, 0.72, 0, 0.383, 0.39, 0.06).scale.z = 0.8;
      box(figure, brass, 0, 0.72, 0.308, 0.08, 0.065, 0.02);
      for (const side of [-1, 1]) {
        box(figure, look.cloth, side * 0.135, 1.175, 0.25, 0.13, 0.29, 0.03).rotation.set(-0.12, side * 0.42, -side * 0.5);
        for (let i = 0; i < 3; i++) lump(figure, brass, side * 0.128, 0.84 + i * 0.12, 0.281, 0.029, 0.033, 0.022);
        lump(figure, brass, side * 0.128, 0.55, 0.36, 0.025, 0.028, 0.02);
        drum(figure, brass, side * (look.shoulders - 0.02), 1.31, 0, 0.08, 0.08, 0.03).scale.z = 0.7;
        for (let i = -1; i <= 1; i++) drum(figure, brass, side * (look.shoulders + 0.05), 1.27, i * 0.045, 0.01, 0.01, 0.06, 4);
      }
      break;
    }
    case 'stargazer': {
      // Long hair, a tall, bent hat the blue of night, and a cape, with a star brooch.
      lump(head, look.hair, -0.18, -0.07, -0.10, 0.14, 0.35, 0.17, 2);
      lump(head, look.hair, 0.18, -0.1, -0.08, 0.11, 0.28, 0.15, 2);
      lump(head, look.hair, 0, -0.05, -0.2, 0.22, 0.3, 0.1, 2);
      const night = 0x34479f;
      drum(head, night, 0, 0.17, -0.01, 0.45, 0.48, 0.035, 14);
      drum(head, brass, 0, 0.215, -0.01, 0.272, 0.285, 0.06);
      drum(head, night, -0.012, 0.36, -0.015, 0.175, 0.268, 0.26).rotation.z = 0.08;
      drum(head, night, -0.052, 0.58, -0.03, 0.09, 0.176, 0.22).rotation.z = 0.25;
      drum(head, night, -0.138, 0.735, -0.05, 0.02, 0.092, 0.2).rotation.z = 0.75;
      star(head, brass, -0.225, 0.81, -0.05, 0.062);
      for (const [x, y, z, r] of [[0.07, 0.33, 0.215, 0.045], [-0.1, 0.4, 0.172, 0.032], [0.02, 0.53, 0.125, 0.034], [-0.17, 0.3, 0.175, 0.026], [0.17, 0.42, 0.105, 0.026]]) {
        star(head, 0xfff1b8, x, y, z, r);
      }
      lathe(figure, look.cloth, [[0.33, 0.92], [0.365, 0.76], [0.4, 0.5], [0.44, 0.26], [0.46, 0.22], [0.4, 0.21], [0, 0.21]], 0.8);
      lathe(figure, beat.coat, [[0, 0.86], [0.36, 0.87], [0.44, 0.95], [0.4, 1.1], [S + 0.05, 1.22], [S * 0.8, 1.3], [0.14, 1.34], [0, 1.34]], 0.76);
      drum(figure, night, 0, 0.85, -0.13, 0.3, 0.46, 0.9, 10).scale.z = 0.5;
      for (const [x, y] of [[-0.19, 1.14], [0.15, 1.05], [0.05, 1.19]]) {
        lump(figure, brass, x, y, 0.254, 0.028, 0.039, 0.018);
      }
      star(figure, 0xfff1b8, 0, 1.3, 0.17, 0.05);
      for (const [x, y] of [[-0.2, 0.4], [0.18, 0.55], [-0.05, 0.3], [0.25, 0.32], [-0.26, 0.62]]) {
        star(figure, 0xfff1b8, x, y, 0.31 - Math.abs(x) * 0.25, 0.028);
      }
      const dial = createAstrolabe(paint(brass), paint(0x85d7d0));
      dial.scale.setScalar(0.225);
      // It hangs by its ring from her hand.
      lanternHandle = pivot(left, 0, -0.33, 0.06);
      dial.position.set(0, -0.29, 0.03);
      dial.rotation.y = 0.12;
      lanternHandle.add(dial);
      break;
    }
  }
  const joints = legs.flatMap(({ userData: { knee, foot } }) => [knee, foot]);
  for (const p of [figure, head, mouth, ...eyes, ...arms, ...forearms, ...legs, ...joints, ...(book ? [book.held, ...book.halves, skirt] : [])]) batchRigidParts(p);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1),
    new THREE.MeshBasicMaterial({ color: 0x9a5cff, transparent: true, opacity: 0.28, depthWrite: false, wireframe: true }));
  dome.position.y = 0.95;
  dome.visible = false;
  group.add(dome);
  group.userData.parts = { figure, eyes, brows, smile, mouth, head, arms, forearms, legs, dome, lanternHandle, book, skirt };
  holdBook(group.userData.parts, 0);
  return group;
}

// The face at a moment: `open` how wide the mouth is; `worry`, `stern` and `joy` from 0 to 1.
// With none of them the mouth is level. Worry lifts the inner ends of the brows, and being
// stern lowers them; both turn the mouth down.
export function setFace({ eyes, brows, smile, mouth }, seconds, { open = 0, worry = 0, stern = 0, joy = 0 } = {}) {
  // A blink every few seconds, now and then a double one.
  const beat = seconds % 3.7;
  const blink = beat < 0.13 || (seconds % 11.1 > 3.7 && beat > 0.26 && beat < 0.38);
  for (const eye of eyes) eye.scale.y = blink ? 0.12 : 1 + worry * 0.14 - joy * 0.08 - stern * 0.16;
  for (const { rotation, position, userData: { side, y } } of brows) {
    rotation.z = side * (stern * 0.42 - worry * 0.42 - joy * 0.08 - 0.05);
    position.y = y + worry * 0.012 + joy * 0.014 - stern * 0.01;
  }
  mouth.visible = open > 0.12;
  smile.visible = !mouth.visible;
  mouth.scale.set(1 - open * 0.2, Math.max(0.2, open), 1);
  // The curve flattens and turns over about the middle of the mouth.
  const curve = THREE.MathUtils.clamp(joy - worry * 0.75 - stern * 0.55, -0.7, 1);
  smile.scale.set(0.85 + Math.max(0, joy) * 0.2, (curve < 0 ? -1 : 1) * Math.max(0.28, Math.abs(curve)), 1);
  smile.position.y = smile.userData.y + 0.052 * curve;
}

// The professor's book and the arm that holds it, which always move together. `read` is 0
// with the book closed and hugged to her chest, its cover to the front, and 1 with it lying
// open along her forearm, for her to read from.
const HUG = {
  arm: [0.01, -0.84, 0.14, -0.78],
  at: new THREE.Vector3(-0.075, 1.03, 0.275),
  turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0.12, 'YXZ')),
};
const READ = {
  arm: [0.22, -0.55, 0.61, -1],
  at: new THREE.Vector3(-0.06, 1.035, 0.365),
  // The pages face up and back to her; the top of the page is the far edge.
  turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.95, Math.PI, 0, 'YXZ')),
};
export function holdBook({ book, arms, forearms }, read) {
  if (!book) return;
  const { lerp, smoothstep } = THREE.MathUtils;
  const { held, halves } = book;
  // It swings clear of her before it opens, and closes before it comes back.
  const move = smoothstep(read, 0, 0.75);
  const shut = 1 - smoothstep(read, 0.35, 1);
  held.position.lerpVectors(HUG.at, READ.at, move);
  held.position.z += Math.sin(move * Math.PI) * 0.12;
  held.quaternion.slerpQuaternions(HUG.turn, READ.turn, move);
  for (const { rotation, position, userData: { side } } of halves) {
    rotation.y = -side * (0.2 + shut * (Math.PI / 2 - 0.2));
    // Room for the pages between the covers.
    position.x = side * shut * 0.045;
  }
  const [out, forward, bend, turn] = HUG.arm.map((angle, i) => lerp(angle, READ.arm[i], move));
  arms[0].rotation.set(forward, 0, -out);
  forearms[0].rotation.set(-bend, 0, -turn);
}

// Bends both knees by the same angle, with the feet flat and still on the ground.
export function crouch({ figure, legs }, bend) {
  for (const { rotation, userData: { knee, foot } } of legs) {
    rotation.x = -bend;
    knee.rotation.x = 2 * bend;
    foot.rotation.x = -bend;
  }
  figure.position.y = -2 * SHIN * figure.scale.y * (1 - Math.cos(bend));
}

// What hangs from the left hand hangs straight down, however the arm is turned.
export function settleLantern({ arms, forearms, lanternHandle }) {
  if (lanternHandle) lanternHandle.quaternion.copy(arms[0].quaternion).multiply(forearms[0].quaternion).invert();
}
