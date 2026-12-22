// stage-dressing.js — the life of each place, over its kit (stage-kits.js): small scenes
// beside the road, growth on the verges, things hung over the route and a far skyline.
//
// Everything is painted with vertex colours and merged by stretch of road, so a stage gains
// only a few materials and what is behind the camera is not drawn. It has its own random
// numbers: the route, the hiding spots and the kit's props stay as they are without it.
// Nothing here adds a light.
import * as THREE from 'three';
import { isDetailed } from './detail.js?v=60';
import { keepInSky } from './sky-layers.js?v=60';

const CHUNK = 40; // length of road merged into one set of meshes
const LIVE_REACH = 72; // beyond this the haze hides small moving things, so they are not drawn
const TAU = Math.PI * 2;
const colour = new THREE.Color();

// ── Painting and merging ───────────────────────────────────────────────────

function mesh(geometry, hex, x = 0, y = 0, z = 0, kind = 'paint') {
  const part = new THREE.Mesh(geometry);
  part.position.set(x, y, z);
  part.userData = { hex, kind };
  return part;
}
const box = (hex, w, h, d, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), hex, x, y, z);
const cyl = (hex, top, bottom, h, sides, x, y, z) => mesh(new THREE.CylinderGeometry(top, bottom, h, sides), hex, x, y, z);
const cone = (hex, r, h, sides, x, y, z) => mesh(new THREE.ConeGeometry(r, h, sides), hex, x, y, z);
const lump = (hex, r, x, y, z, detail = 0) => mesh(new THREE.IcosahedronGeometry(r, detail), hex, x, y, z);
const gem = (hex, r, x, y, z) => mesh(new THREE.OctahedronGeometry(r), hex, x, y, z);
const ring = (hex, r, tube, x, y, z, arc = TAU, parts = 20) => mesh(new THREE.TorusGeometry(r, tube, 5, parts, arc), hex, x, y, z);
const glow = (part) => { part.userData.kind = 'glow'; return part; };
const soft = (part) => { part.userData.kind = 'soft'; return part; };
const turned = (part, x = 0, y = 0, z = 0) => { part.rotation.set(x, y, z); return part; };
const scaled = (part, x, y = x, z = x) => { part.scale.set(x, y, z); return part; };
const at = (part, x, y, z) => { part.position.set(x, y, z); return part; };
function groupOf(...children) {
  const group = new THREE.Group();
  group.add(...children);
  return group;
}

// A pole from one point to another.
function beam(hex, a, b, radius = 0.06, sides = 5, end = radius) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const part = cyl(hex, end, radius, from.distanceTo(to), sides, 0, 0, 0);
  part.position.copy(from).lerp(to, 0.5);
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  return part;
}

// Triangles gathered into one buffer, which grows as it fills. `lift` says how far each
// corner sways. A `leafy` soup takes its light mostly from above.
const NO_LIFT = [0, 0, 0];
const corners = [0, 1, 2].map(() => new THREE.Vector3());
const lifts = [0, 0, 0];

class Soup {
  constructor(leafy = 0) {
    this.leafy = leafy;
    this.count = 0; // corners
    this.room(384);
  }

  room(size) {
    const grown = (old, width) => {
      const array = new Float32Array(size * width);
      if (old) array.set(old);
      return array;
    };
    this.size = size;
    this.position = grown(this.position, 3);
    this.normal = grown(this.normal, 3);
    this.color = grown(this.color, 3);
    this.lift = grown(this.lift, 1);
  }

  triangle(a, b, c, tint, lift = NO_LIFT) {
    if (this.count + 3 > this.size) this.room(this.size * 2);
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
    const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const share = (this.leafy || 1) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    nx *= share;
    ny = ny * share + (this.leafy ? 1 : 0);
    nz *= share;
    for (let k = 0; k < 3; k += 1) {
      const p = k === 0 ? a : k === 1 ? b : c;
      const at = this.count * 3;
      this.position[at] = p.x; this.position[at + 1] = p.y; this.position[at + 2] = p.z;
      this.normal[at] = nx; this.normal[at + 1] = ny; this.normal[at + 2] = nz;
      this.color[at] = tint.r; this.color[at + 1] = tint.g; this.color[at + 2] = tint.b;
      this.lift[this.count] = lift[k];
      this.count += 1;
    }
  }

  // Adds a painted part: `local` places it in its object, `world` places the object. Heights
  // for the sway are measured from the object's own foot.
  add(part, local, world, shade) {
    const { index, attributes: { position } } = part.geometry;
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i += 3) {
      for (let k = 0; k < 3; k += 1) {
        const corner = corners[k].fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(local);
        lifts[k] = Math.max(0, corner.y);
        corner.applyMatrix4(world);
      }
      colour.setHex(part.userData.hex).multiplyScalar(0.94 + shade() * 0.12);
      this.triangle(corners[0], corners[1], corners[2], colour, lifts);
    }
  }

  build(material) {
    const geometry = new THREE.BufferGeometry();
    const attribute = (array, width) => new THREE.BufferAttribute(array.slice(0, this.count * width), width);
    geometry.setAttribute('position', attribute(this.position, 3));
    geometry.setAttribute('normal', attribute(this.normal, 3));
    geometry.setAttribute('color', attribute(this.color, 3));
    if (material.userData.sways) geometry.setAttribute('lift', attribute(this.lift, 1));
    const built = new THREE.Mesh(geometry, material);
    built.castShadow = Boolean(material.userData.shadow);
    built.receiveShadow = true;
    return built;
  }
}

const time = { value: 0 };

function createMaterials() {
  const flat = (extra) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, ...extra });
  const paint = flat();
  paint.userData.shadow = true;
  // Grass and cloth are lit from above on both sides, like the ground they stand on.
  const softly = flat({ side: THREE.DoubleSide, flatShading: false });
  softly.userData.sways = true;
  softly.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = `attribute float lift;\nuniform float uTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float bend = min(lift, 2.0) * 0.11;
      transformed.x += sin(uTime * 1.7 + position.x * 0.45 + position.z * 0.3) * bend;
      transformed.z += cos(uTime * 1.3 + position.x * 0.3 + position.z * 0.5) * bend * 0.6;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n      normal = normalize(vNormal);');
  };
  softly.customProgramCacheKey = () => 'keyfire-verge';
  const glowing = flat({ roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 1.8 });
  glowing.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;');
  };
  glowing.customProgramCacheKey = () => 'keyfire-painted-glow';
  // The far skyline, lights in it, what floats before it and figures among the stars.
  const unlit = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  return {
    paint, soft: softly, glow: glowing,
    far: keepInSky(flat({ side: THREE.DoubleSide }), 'skyline'),
    farGlow: keepInSky(unlit(), 'skyline'),
    afloat: keepInSky(flat({ side: THREE.DoubleSide }), 'clouds'),
    starry: keepInSky(unlit(), 'heavens'),
  };
}

// Made once and shared by every stage, so a new stage compiles no shaders for them.
const mats = createMaterials();
export const DRESSING_MATERIALS = Object.values(mats);

// ── Small things used in several places ────────────────────────────────────

const WOOD = 0x6b4a2c;
const PLANK = 0x9a7446;
const STONE = 0xa79d8a;
const IRON = 0x4b4f58;

function animal({ body, head = body, legs = head, size = 1, long = 1.5, tall = 0.62, neck = 0.25, horns = 0, antlers = false, woolly = false, tail = false }) {
  const group = new THREE.Group();
  const y = tall + 0.35;
  group.add(scaled(lump(body, 0.48, 0, y, 0, 1), long, woolly ? 1.05 : 0.85, woolly ? 1.0 : 0.72));
  for (const x of [-0.42, 0.42]) for (const z of [-0.2, 0.2]) group.add(cyl(legs, 0.07, 0.055, tall + 0.1, 5, x * long * 0.75, tall / 2, z));
  const hx = 0.66 * long;
  if (neck > 0.3) group.add(beam(body, [hx * 0.72, y, 0], [hx, y + neck, 0], 0.2, 5, 0.13));
  group.add(scaled(lump(head, 0.24, hx + 0.12, y + neck, 0, 1), 1.35, 0.95, 0.85));
  for (const z of [-0.16, 0.16]) group.add(turned(cone(head, 0.07, 0.22, 4, hx, y + neck + 0.2, z), z * 4, 0, 0));
  if (horns) for (const z of [-0.09, 0.09]) group.add(beam(0xd9c9a4, [hx + 0.05, y + neck + 0.16, z], [hx - 0.28, y + neck + 0.16 + horns, z * 2.4], 0.06, 4, 0.01));
  if (antlers) for (const z of [-1, 1]) {
    const tip = [hx - 0.2, y + neck + 0.85, z * 0.5];
    group.add(beam(0xbfa888, [hx, y + neck + 0.15, z * 0.1], tip, 0.045, 4, 0.02));
    group.add(beam(0xbfa888, [hx - 0.1, y + neck + 0.5, z * 0.3], [hx + 0.22, y + neck + 0.8, z * 0.36], 0.035, 4, 0.01));
    group.add(beam(0xbfa888, [hx - 0.15, y + neck + 0.65, z * 0.38], [hx - 0.5, y + neck + 0.92, z * 0.42], 0.035, 4, 0.01));
  }
  if (tail) group.add(beam(body, [-0.5 * long, y, 0], [-0.95 * long, y + 0.22, 0], 0.15, 5, 0.04));
  group.scale.setScalar(size);
  return group;
}

function campfire(d) {
  const group = new THREE.Group();
  for (let i = 0; i < 8; i += 1) group.add(lump(0x77706c, 0.2, Math.cos(i / 8 * TAU) * 0.72, 0.1, Math.sin(i / 8 * TAU) * 0.72));
  for (let i = 0; i < 4; i += 1) group.add(beam(0x3a281b, [Math.cos(i * 1.57) * 0.5, 0.08, Math.sin(i * 1.57) * 0.5], [0, 0.55, 0], 0.08));
  const flames = groupOf(
    glow(scaled(gem(0xff7a22, 0.32, 0, 0.55, 0), 1, 1.9, 1)),
    glow(scaled(gem(0xffc24a, 0.2, 0.06, 0.5, 0.06), 1, 1.8, 1)),
  );
  const turn = d.random() * TAU;
  return { group, flames, step: (s) => { flames.scale.set(1 + Math.sin(s * 11) * 0.12, 1 + Math.sin(s * 8.3) * 0.18, 1 + Math.cos(s * 9.7) * 0.12); flames.rotation.y = s * 1.2 + turn; } };
}

function tuft(hexes, random, { blades = 6, height = 0.5, spread = 0.28, width = 0.07 } = {}) {
  const positions = [];
  for (let i = 0; i < blades; i += 1) {
    const a = (i / blades) * TAU + random();
    const reach = spread * (0.3 + random() * 0.7);
    const x = Math.cos(a) * reach * 0.5, z = Math.sin(a) * reach * 0.5;
    const h = height * (0.6 + random() * 0.6);
    positions.push(x - Math.sin(a) * width, 0, z + Math.cos(a) * width, x + Math.sin(a) * width, 0, z - Math.cos(a) * width, x + Math.cos(a) * reach, h, z + Math.sin(a) * reach);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return soft(mesh(geometry, hexes[Math.floor(random() * hexes.length)]));
}

function flower(stem, petal, random, height = 0.45, size = 0.1) {
  const lean = (random() - 0.5) * 0.15;
  return groupOf(soft(beam(stem, [0, 0, 0], [lean, height, 0], 0.018, 3)), soft(scaled(gem(petal, size, lean, height, 0), 1, 0.55, 1)), soft(gem(0xf7d35a, size * 0.45, lean, height + size * 0.45, 0)));
}

function pond(hex, rim, radius, random) {
  const group = groupOf(scaled(cyl(hex, 1, 1, 0.05, 14, 0, 0.05, 0), radius, 1, radius * 0.72));
  for (let i = 0; i < 16; i += 1) {
    const a = i / 16 * TAU;
    group.add(scaled(lump(rim, 0.34 + random() * 0.22, Math.cos(a) * radius * 1.02, 0.05, Math.sin(a) * radius * 0.75), 1.2, 0.6, 1));
  }
  return group;
}

// Mushrooms that light the dark: pale stems, glowing caps with spots.
function glowMushrooms(random, caps, count = 5, size = 1) {
  const group = new THREE.Group();
  for (let i = 0; i < count; i += 1) {
    const s = size * (i === 0 ? 1 : 0.35 + random() * 0.4);
    const a = random() * TAU;
    const reach = i === 0 ? 0 : size * (0.8 + random() * 0.7);
    const x = Math.cos(a) * reach, z = Math.sin(a) * reach;
    const h = s * 1.9;
    group.add(cyl(0xcfc6d6, 0.13 * s, 0.24 * s, h, 7, x, h / 2, z));
    const hex = caps[i % caps.length];
    const cap = glow(mesh(new THREE.SphereGeometry(0.85 * s, 9, 4, 0, TAU, 0, Math.PI / 2), hex, x, h - 0.1 * s, z));
    cap.scale.y = 0.7;
    group.add(cap, cyl(0xe9dff0, 0.8 * s, 0.3 * s, 0.14 * s, 9, x, h - 0.15 * s, z));
  }
  return group;
}

// A sagging line from a to b, with something hung along it.
function garland(hex, a, b, sag, count, hang) {
  const group = new THREE.Group();
  const point = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  const parts = count + 1;
  for (let i = 0; i < parts; i += 1) group.add(beam(hex, point(i / parts), point((i + 1) / parts), 0.03, 3));
  for (let i = 1; i < parts; i += 1) group.add(at(hang(i), ...point(i / parts)));
  return group;
}

function pennant(hex, w = 0.42, h = 0.62) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, -h, 0], 3));
  return mesh(geometry, hex, 0, 0, 0, 'far-free');
}
const flag = (hex, w, h) => { const part = pennant(hex, w, h); part.userData.kind = 'cloth'; return part; };

function lanternHang(hex) {
  return () => groupOf(cyl(0x2c2730, 0.02, 0.02, 0.3, 3, 0, -0.15, 0), glow(scaled(gem(hex, 0.19, 0, -0.48, 0), 1, 1.3, 1)), cone(0x2c2730, 0.2, 0.14, 6, 0, -0.26, 0));
}

// ── The meadow ─────────────────────────────────────────────────────────────

const MEADOW = {
  wheat(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (let row = 0; row < 8; row += 1) for (let i = 0; i < 15; i += 1) {
      const x = -3.6 + i * 0.52 + random() * 0.2, z = -2.8 + row * 0.75;
      if (Math.hypot(x - 0.2, z) < 0.7) continue;
      group.add(at(tuft([0xe2b64c, 0xd29c38, 0xefcb6b], random, { blades: 5, height: 1.15, spread: 0.3, width: 0.06 }), x, 0, z));
    }
    const coat = 0x9c4a35;
    group.add(cyl(WOOD, 0.07, 0.09, 2.6, 5, 0.2, 1.3, 0), box(WOOD, 2.0, 0.1, 0.1, 0.2, 1.85, 0), box(coat, 0.75, 0.85, 0.35, 0.2, 1.6, 0),
      box(coat, 1.7, 0.26, 0.26, 0.2, 1.87, 0), lump(0xe5c78a, 0.28, 0.2, 2.4, 0, 1), cyl(0x7c5a2e, 0.48, 0.5, 0.06, 9, 0.2, 2.56, 0), cone(0x7c5a2e, 0.3, 0.45, 8, 0.2, 2.8, 0));
    group.add(lump(0x26262c, 0.16, 1.05, 2.1, 0), turned(cone(0x26262c, 0.1, 0.3, 4, 0.85, 2.12, 0), 0, 0, 1.6));
    return { group, r: 3.8 };
  },
  sheep(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (let i = 0; i < 11; i += 1) {
      if (i === 2) continue; // the gate
      const a = i / 11 * TAU, b = (i + 1) / 11 * TAU, r = 3.4;
      const p = [Math.cos(a) * r, 0, Math.sin(a) * r], q = [Math.cos(b) * r, 0, Math.sin(b) * r];
      group.add(box(0x8a6a44, 0.15, 1.0, 0.15, p[0], 0.5, p[2]));
      for (const y of [0.45, 0.82]) group.add(beam(0x8a6a44, [p[0], y, p[2]], [q[0], y, q[2]], 0.05, 4));
    }
    const live = [];
    for (let i = 0; i < 5; i += 1) {
      const sheep = animal({ body: 0xf4ecdc, head: 0x3d3434, woolly: true, long: 1.15, tall: 0.42, size: i === 4 ? 0.65 : 0.95 });
      const a = i * 1.3 + random(), r = 1.0 + random() * 1.2;
      sheep.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      sheep.rotation.y = random() * TAU;
      const phase = random() * 9;
      live.push({ object: sheep, step: (s) => { sheep.rotation.z = -Math.max(0, Math.sin(s * 0.5 + phase)) * 0.13; sheep.position.y = Math.abs(Math.sin(s * 2 + phase)) * 0.02; } });
    }
    return { group, live, r: 3.9 };
  },
  duckPond(d) {
    const { random } = d;
    const group = pond(0x5fa9b8, STONE, 3.3, random);
    for (let i = 0; i < 9; i += 1) {
      const a = 2.2 + i * 0.24;
      group.add(at(tuft([0x6f9440, 0x86a64c], random, { blades: 7, height: 1.5, spread: 0.4, width: 0.05 }), Math.cos(a) * 3.1, 0, Math.sin(a) * 2.2));
      if (i % 2) group.add(soft(cyl(0x7a4c2a, 0.07, 0.07, 0.35, 5, Math.cos(a) * 2.9, 1.35, Math.sin(a) * 2.1)));
    }
    for (let i = 0; i < 6; i += 1) group.add(cyl(0x5c8f46, 0.28, 0.28, 0.03, 7, 0.4 + random() * 1.8, 0.1, -1.4 + random() * 1.6));
    group.add(box(PLANK, 1.1, 0.1, 2.0, 1.6, 0.4, 2.2));
    for (const x of [1.15, 2.05]) group.add(cyl(WOOD, 0.07, 0.07, 0.7, 5, x, 0.2, 1.4));
    const live = [0, 1, 2].map((i) => {
      const s = i ? 0.6 : 1;
      const duck = groupOf(scaled(lump(i ? 0xf2d36a : 0xfbf6ea, 0.3 * s, 0, 0.2 * s, 0, 1), 1.4, 0.8, 0.9), lump(i ? 0xf2d36a : 0x2f7a5a, 0.16 * s, 0.34 * s, 0.5 * s, 0, 1), turned(cone(0xf0a030, 0.07 * s, 0.2 * s, 4, 0.53 * s, 0.48 * s, 0), 0, 0, -1.57));
      return { object: duck, step: (t) => { const a = t * 0.22 - i * 0.42; duck.position.set(Math.cos(a) * 1.5 - 0.3, 0.06, Math.sin(a) * 0.95); duck.rotation.y = -a - Math.PI / 2; } };
    });
    return { group, live, r: 3.9 };
  },
  well(d) {
    const group = new THREE.Group();
    for (let row = 0; row < 3; row += 1) for (let i = 0; i < 9; i += 1) {
      const a = (i + (row % 2) / 2) / 9 * TAU;
      group.add(turned(box(i % 3 ? STONE : 0x8f8676, 0.72, 0.32, 0.3, Math.cos(a) * 0.95, 0.18 + row * 0.33, Math.sin(a) * 0.95), 0, -a + Math.PI / 2, 0));
    }
    group.add(cyl(0x35525c, 0.8, 0.8, 0.05, 10, 0, 0.75, 0));
    for (const x of [-1, 1]) group.add(box(WOOD, 0.15, 2.6, 0.15, x, 1.4, 0), turned(box(0xa5482c, 1.5, 0.1, 1.9, x * 0.56, 2.9, 0), 0, 0, -x * 0.62));
    group.add(turned(cyl(PLANK, 0.1, 0.1, 2.1, 6, 0, 2.15, 0), 0, 0, Math.PI / 2), cyl(0xc9b27c, 0.02, 0.02, 0.6, 3, 0.1, 1.8, 0), cyl(PLANK, 0.2, 0.16, 0.32, 7, 0.1, 1.4, 0));
    // A cart of pumpkins beside it.
    group.add(box(PLANK, 2.0, 0.12, 1.2, 2.9, 0.75, 0.7));
    for (const z of [0.12, 1.28]) group.add(box(PLANK, 2.0, 0.4, 0.08, 2.9, 1.0, z));
    for (const z of [-0.02, 1.42]) { const wheel = ring(WOOD, 0.5, 0.07, 2.7, 0.52, z, TAU, 10); group.add(wheel, box(WOOD, 0.95, 0.07, 0.07, 2.7, 0.52, z), box(WOOD, 0.07, 0.95, 0.07, 2.7, 0.52, z)); }
    for (const z of [0.3, 1.1]) group.add(beam(WOOD, [3.8, 0.75, z], [5, 0.2, z], 0.05));
    for (let i = 0; i < 7; i += 1) group.add(scaled(lump(i % 3 ? 0xe07a24 : 0xd9a034, 0.32, 2.2 + (i % 4) * 0.45, 1.05 + (i > 3 ? 0.35 : 0), 0.4 + (i % 2) * 0.5, 1), 1.1, 0.8, 1.1));
    return { group, r: 3.6 };
  },
  sunflowers(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (let row = 0; row < 3; row += 1) for (let i = 0; i < 9; i += 1) {
      const x = -3 + i * 0.75 + random() * 0.2, z = -1.6 + row * 0.95, h = 1.7 + random() * 0.8;
      const head = groupOf(soft(turned(cyl(0xf5bd2b, 0.36, 0.28, 0.07, 9, 0, 0, 0), 1.3, 0, 0)), soft(turned(cyl(0x5a3820, 0.18, 0.18, 0.1, 8, 0, 0.01, 0.05), 1.3, 0, 0)));
      head.position.set(x, h, z + 0.08);
      group.add(soft(beam(0x5f8a35, [x, 0, z], [x, h, z], 0.04, 4)), head);
      for (const s of [-1, 1]) group.add(soft(turned(scaled(gem(0x6d9a3c, 0.3, x + s * 0.25, h * 0.5, z), 1, 0.2, 0.5), 0, 0, s * 0.4)));
    }
    // Beehives in front.
    for (let i = 0; i < 3; i += 1) {
      const x = -2 + i * 1.7;
      group.add(box(WOOD, 1.0, 0.12, 0.8, x, 0.45, 2));
      for (const s of [-0.35, 0.35]) group.add(box(WOOD, 0.1, 0.45, 0.6, x + s, 0.22, 2));
      [0.46, 0.44, 0.36, 0.22].forEach((r, n) => group.add(cyl(n % 2 ? 0xe0b152 : 0xcf9b3c, r * 0.93, r, 0.24, 9, x, 0.62 + n * 0.23, 2)));
      group.add(cyl(0x3a281b, 0.1, 0.1, 0.06, 6, x, 0.66, 2.44));
    }
    const bees = groupOf(...Array.from({ length: 9 }, (_, i) => gem(i % 2 ? 0xf6c33c : 0x33261c, 0.05, Math.cos(i * 2.3) * (0.6 + i * 0.16), Math.sin(i * 1.7) * 0.4, Math.sin(i * 2.3) * 0.7)));
    return { group, live: [{ object: bees, step: (s) => { bees.position.set(-0.4 + Math.sin(s) * 0.5, 1.7 + Math.sin(s * 2.3) * 0.2, 2); bees.rotation.y = s * 1.6; } }], r: 3.6 };
  },
  market(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (const x of [-1.8, 1.8]) for (const z of [-0.9, 0.9]) group.add(box(WOOD, 0.13, z > 0 ? 2.4 : 2.9, 0.13, x, z > 0 ? 1.2 : 1.45, z));
    for (let i = 0; i < 8; i += 1) group.add(turned(box(i % 2 ? 0xf5ead2 : 0xc3513a, 0.52, 0.07, 2.4, -1.82 + i * 0.52, 2.7, 0.05), 0.26, 0, 0), box(i % 2 ? 0xf5ead2 : 0xc3513a, 0.5, 0.3, 0.05, -1.82 + i * 0.52, 2.28, 1.2));
    group.add(box(PLANK, 3.8, 0.14, 1.2, 0, 1.0, 0.5), box(WOOD, 3.6, 0.8, 0.1, 0, 0.5, 0.95));
    const goods = [0xc23a2c, 0xe59a2c, 0x7ba23c, 0xd9c24a];
    for (let c = 0; c < 4; c += 1) {
      const x = -1.4 + c * 0.93;
      group.add(turned(box(0xb48a52, 0.78, 0.22, 0.75, x, 1.2, 0.55), 0.2, 0, 0));
      for (let i = 0; i < 9; i += 1) group.add(lump(goods[c], 0.14, x - 0.24 + (i % 3) * 0.24, 1.38 + random() * 0.05 - Math.floor(i / 3) * 0.05, 0.32 + Math.floor(i / 3) * 0.23));
    }
    for (const [x, z] of [[2.6, 0.6], [2.9, -0.4], [-2.6, 0.8]]) group.add(cyl(0x8a6038, 0.36, 0.36, 0.95, 9, x, 0.48, z), cyl(IRON, 0.39, 0.39, 0.08, 9, x, 0.7, z), cyl(IRON, 0.39, 0.39, 0.08, 9, x, 0.26, z));
    return { group, r: 3.0 };
  },
  laundry(d) {
    const group = new THREE.Group();
    const cloth = [0xf7f1e2, 0x86b3c9, 0xe9a7a0, 0xf7f1e2, 0xe6c86a];
    for (const x of [-2.6, 2.6]) group.add(cyl(WOOD, 0.07, 0.09, 2.5, 5, x, 1.25, 0), box(WOOD, 0.1, 0.1, 0.9, x, 2.4, 0));
    group.add(beam(0xd9c9a4, [-2.6, 2.35, 0], [2.6, 2.35, 0], 0.02, 3));
    cloth.forEach((hex, i) => { const sheet = mesh(new THREE.PlaneGeometry(0.75, 1.15, 3, 4), hex, -1.9 + i * 0.95, 1.76, 0, 'cloth'); group.add(sheet); });
    group.add(cyl(0xb48a52, 0.4, 0.3, 0.4, 8, -1, 0.2, 0.9), lump(0xf7f1e2, 0.3, -1, 0.42, 0.9));
    // Two hens scratch about under the line.
    const live = [0, 1].map((i) => {
      const hen = groupOf(scaled(lump(i ? 0xf3e7d0 : 0xa5542c, 0.24, 0, 0.34, 0, 1), 1.3, 1, 0.9), lump(i ? 0xf3e7d0 : 0xa5542c, 0.13, 0.3, 0.6, 0, 1), gem(0xd03a2c, 0.08, 0.3, 0.75, 0), turned(cone(0xf0a030, 0.04, 0.12, 4, 0.45, 0.6, 0), 0, 0, -1.57), cyl(0xe0a040, 0.02, 0.02, 0.2, 3, 0, 0.1, 0.08), cyl(0xe0a040, 0.02, 0.02, 0.2, 3, 0, 0.1, -0.08));
      hen.position.set(0.8 + i * 1.2, 0, 1.2 - i * 0.5); hen.rotation.y = i * 2.4;
      return { object: hen, step: (s) => { hen.rotation.z = Math.sin(s * 2.2 + i * 2) > 0.55 ? -0.5 : 0; } };
    });
    return { group, live, r: 2.9 };
  },
};

// Balloons drift over the valley.
function hotAirBalloon(a, b) {
  const group = new THREE.Group();
  for (let i = 0; i < 12; i += 1) {
    const geometry = new THREE.LatheGeometry([[0.5, -2.5], [1.5, -1.4], [2.2, 0], [2.1, 1.1], [1.3, 2], [0, 2.4]].map(([x, y]) => new THREE.Vector2(x, y)), 1, i / 12 * TAU, TAU / 12);
    group.add(mesh(geometry, i % 2 ? a : b));
  }
  group.add(box(0x8a6038, 0.75, 0.6, 0.75, 0, -3.8, 0));
  for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.33]) group.add(beam(0x4a3a2a, [x, -3.5, z], [x * 1.3, -2.45, z * 1.3], 0.025, 3));
  return group;
}

// ── The river wood ─────────────────────────────────────────────────────────

const FOREST = {
  mushroomRing(d) {
    const group = glowMushrooms(d.random, [0x4fd6c8, 0x7aa8ff, 0xb886f2], 7, 1.6);
    for (let i = 0; i < 12; i += 1) group.add(at(glowMushrooms(d.random, [0x4fd6c8], 1, 0.28), Math.cos(i / 12 * TAU) * 2.7, 0, Math.sin(i / 12 * TAU) * 2.7));
    return { group, r: 3 };
  },
  stoneCircle(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const a = i / 8 * TAU, h = 1.9 + random() * 0.9;
      const stone = groupOf(scaled(cyl(0x77788a, 0.42, 0.56, h, 5, 0, h / 2, 0), 1, 1, 0.6), lump(0x4f7468, 0.34, 0.1, h - 0.08, 0), glow(scaled(gem(0x62d8ff, 0.2, 0, h * 0.64, 0.32), 0.8, 1.3, 0.3)), glow(box(0x62d8ff, 0.07, 0.4, 0.06, 0, h * 0.38, 0.4)));
      stone.position.set(Math.cos(a) * 2.8, 0, Math.sin(a) * 2.8);
      stone.rotation.set((random() - 0.5) * 0.15, -a - Math.PI / 2 + Math.PI, (random() - 0.5) * 0.15);
      group.add(stone);
    }
    group.add(cyl(0x77788a, 1.0, 1.15, 0.45, 7, 0, 0.22, 0));
    const orb = groupOf(glow(gem(0x7fe4ff, 0.34, 0, 0, 0)), ...[0, 1, 2, 3].map((i) => glow(gem(0xbaf1ff, 0.08, Math.cos(i * 1.57) * 0.8, 0, Math.sin(i * 1.57) * 0.8))));
    return { group, live: [{ object: orb, step: (s) => { orb.position.y = 1.5 + Math.sin(s * 1.2) * 0.2; orb.rotation.y = s * 0.8; } }], r: 3.4 };
  },
  camp(d) {
    const fire = campfire(d);
    const group = groupOf(at(fire.group, 0.8, 0, 1.2));
    const tent = new THREE.BufferGeometry();
    const p = { a: [-1.3, 0, 1.4], b: [1.3, 0, 1.4], c: [-1.3, 0, -1.4], e: [1.3, 0, -1.4], t: [0, 1.9, 1.2], u: [0, 1.9, -1.2] };
    tent.setAttribute('position', new THREE.Float32BufferAttribute(['a', 't', 'u', 'a', 'u', 'c', 'b', 'u', 't', 'b', 'e', 'u', 'c', 'u', 'e'].flatMap((k) => p[k]), 3));
    const canvas = at(mesh(tent, 0xb98a5a), -1.2, 0, -0.9);
    canvas.userData.kind = 'cloth';
    group.add(canvas, glow(turned(cone(0xd98a3a, 0.75, 1.5, 3, -1.2, 0.75, -0.2), 0, 0.5, 0)), beam(WOOD, [-1.2, 0, 0.35], [-1.2, 2.1, 0.35], 0.05));
    for (const a of [0.2, 1.9]) group.add(turned(cyl(0x4a3a35, 0.24, 0.24, 1.7, 7, 0.8 + Math.cos(a) * 1.8, 0.24, 1.2 + Math.sin(a) * 1.5), Math.PI / 2, 0, a));
    group.add(beam(0x3a302c, [0, 0, 1.2], [0.75, 1.6, 1.2], 0.04), beam(0x3a302c, [1.6, 0, 1.2], [0.85, 1.6, 1.2], 0.04), cyl(0x26262c, 0.22, 0.18, 0.3, 7, 0.8, 1.15, 1.2));
    return { group, live: [{ object: groupOf(fire.flames), step: fire.step, home: [0.8, 0, 1.2] }], r: 2.9 };
  },
  ruin(d) {
    const { random } = d;
    const group = new THREE.Group();
    const stone = [0x80808e, 0x6f7080, 0x8e8c96];
    // A pointed arch of a lost chapel with its broken wall.
    for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) group.add(turned(box(stone[i % 3], 0.85, 0.62, 0.85, s * 1.6, 0.3 + i * 0.6, 0), 0, (random() - 0.5) * 0.1, 0));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) { const t = (i + 0.5) / 4; group.add(turned(box(stone[(i + 1) % 3], 0.8, 0.62, 0.8, s * 1.6 * (1 - t * t * 0.95), 3.75 + t * 1.6, 0), 0, 0, s * t * 0.95)); }
    for (let i = 0; i < 5; i += 1) group.add(box(stone[i % 3], 0.95, 0.8 + (4 - i) * 0.5, 0.7, 2.5 + i * 0.75, (0.8 + (4 - i) * 0.5) / 2, 0));
    for (let i = 0; i < 9; i += 1) group.add(lump(0x2f6b54, 0.24 + random() * 0.22, (random() < 0.5 ? -1 : 1) * (1.45 + random() * 0.5), 1 + random() * 4, 0.35));
    for (let i = 0; i < 5; i += 1) group.add(turned(box(stone[i % 3], 0.6, 0.4, 0.5, -2.4 + random() * 4, 0.18, 1.2 + random()), 0.2, random() * 3, 0.2));
    group.add(glow(scaled(gem(0xffbf62, 0.24, 0, 3.0, 0), 1, 1.4, 1)), cyl(0x26262c, 0.02, 0.02, 1.4, 3, 0, 3.95, 0));
    return { group, r: 3.2 };
  },
  treeHouse(d) {
    const group = groupOf(cyl(0x463946, 0.75, 1.15, 5.4, 8, 0, 2.7, 0));
    for (let i = 0; i < 4; i += 1) group.add(beam(0x463946, [Math.cos(i * 1.57) * 0.8, 2.1, Math.sin(i * 1.57) * 0.8], [Math.cos(i * 1.57) * 1.9, 3.3, Math.sin(i * 1.57) * 1.9], 0.13));
    group.add(cyl(0x7a6460, 2.2, 2.2, 0.18, 8, 0, 3.4, 0), cyl(0x8a6f62, 1.45, 1.5, 1.9, 8, 0, 4.4, 0), cone(0x455774, 2.15, 1.7, 8, 0, 6.15, 0));
    for (let i = 0; i < 4; i += 1) { const a = i * 1.57 + 0.4; group.add(glow(turned(box(0xffb45a, 0.55, 0.65, 0.12, Math.cos(a) * 1.4, 4.5, Math.sin(a) * 1.4), 0, -a + Math.PI / 2, 0))); }
    for (let i = 0; i < 10; i += 1) { const a = i / 10 * TAU; group.add(cyl(0x5a4748, 0.05, 0.05, 0.8, 4, Math.cos(a) * 2.1, 3.85, Math.sin(a) * 2.1)); }
    group.add(turned(ring(0x5a4748, 2.1, 0.05, 0, 4.2, 0), Math.PI / 2, 0, 0));
    for (const x of [-0.25, 0.25]) group.add(beam(0x7a6460, [x, 0, 2.7], [x, 3.4, 2.1], 0.05, 4));
    for (let i = 0; i < 9; i += 1) group.add(box(0x7a6460, 0.5, 0.06, 0.08, 0, 0.3 + i * 0.36, 2.65 - i * 0.06));
    for (const [x, y, z, r] of [[0, 8.2, 0, 2.1], [1.8, 7.4, 0.6, 1.4], [-1.7, 7.5, -0.5, 1.5], [0.2, 7.3, -1.9, 1.4]]) group.add(lump(0x255752, r, x, y, z, 1));
    return { group, r: 2.7 };
  },
  lilyPond(d) {
    const { random } = d;
    const group = pond(0x2a5f88, 0x55606c, 3.4, random);
    for (let i = 0; i < 12; i += 1) {
      const a = random() * TAU, r = random() * 2.5, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7;
      group.add(cyl(0x3c8468, 0.34, 0.34, 0.04, 8, x, 0.1, z));
      if (i % 2 === 0) group.add(glow(cone(0xf2a6dc, 0.17, 0.26, 6, x, 0.24, z)), glow(gem(0xfff0b0, 0.07, x, 0.36, z)));
    }
    for (let i = 0; i < 7; i += 1) group.add(at(tuft([0x3f8274, 0x4f9480], random, { blades: 7, height: 1.6, spread: 0.45, width: 0.05 }), Math.cos(3.4 + i * 0.28) * 3.2, 0, Math.sin(3.4 + i * 0.28) * 2.3));
    return { group, r: 3.9 };
  },
  deer(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (let i = 0; i < 9; i += 1) group.add(at(tuft([0x3f7a6c, 0x58907a], random, { height: 0.8 }), (random() - 0.5) * 4, 0, (random() - 0.5) * 3));
    const live = [[0, 0, 1.35, true], [1.9, 1.0, 1.05, false], [-1.7, 1.2, 0.7, false]].map(([x, z, size, antlers], i) => {
      const deer = animal({ body: 0x9c7a68, head: 0x8a6a5c, legs: 0x6a5450, size, long: 1.3, tall: 0.95, neck: 0.62, antlers });
      deer.position.set(x, 0, z); const facing = i * 1.9 + random(); deer.rotation.y = facing;
      return { object: deer, step: (s) => { deer.rotation.y = facing + Math.sin(s * 0.4 + i * 2) * 0.12; deer.rotation.z = Math.sin(s * 0.7 + i * 3) * 0.025; } };
    });
    return { group, live, r: 2.9 };
  },
  gnomeStump(d) {
    const group = groupOf(cyl(0x5d4850, 1.35, 1.8, 2.2, 10, 0, 1.1, 0), cyl(0x9a8078, 1.22, 1.22, 0.06, 10, 0, 2.22, 0), cyl(0x84696a, 0.75, 0.75, 0.07, 10, 0, 2.25, 0));
    for (let i = 0; i < 6; i += 1) { const a = i / 6 * TAU; group.add(beam(0x5d4850, [Math.cos(a) * 1.3, 0.6, Math.sin(a) * 1.3], [Math.cos(a) * 2.5, -0.1, Math.sin(a) * 2.5], 0.36, 6, 0.12)); }
    const front = new THREE.Group();
    front.add(turned(cyl(0x3a4f78, 0.5, 0.5, 0.12, 10, 0, 1.15, 1.58), Math.PI / 2, 0, 0), box(0x3a4f78, 1.0, 0.9, 0.12, 0, 0.65, 1.63), gem(0xe9c65a, 0.07, 0.3, 0.8, 1.74));
    for (const s of [-1, 1]) front.add(glow(turned(cyl(0xffb45a, 0.23, 0.23, 0.14, 8, s * 1.0, 1.35, 1.2), Math.PI / 2, 0, s * -0.65)));
    for (let i = 0; i < 4; i += 1) front.add(scaled(cyl(0x7c7c8a, 0.36, 0.4, 0.1, 7, Math.sin(i) * 0.2, 0.05, 2.1 + i * 0.6), 1, 1, 0.8));
    group.add(front, cyl(0x6f7080, 0.18, 0.2, 0.9, 6, -0.5, 2.6, -0.4), at(glowMushrooms(d.random, [0xe86a5a, 0xf0a05a], 4, 0.55), 1.9, 0, 1.4));
    return { group, r: 2.5 };
  },
};

// Pairs of eyes in the dark between the trees; they blink.
function owl(d) {
  const body = groupOf(scaled(lump(0x4a4250, 0.42, 0, 0, 0, 1), 0.9, 1.25, 0.8), lump(0x554c5a, 0.34, 0, 0.55, 0.04, 1), cone(0x554c5a, 0.1, 0.26, 4, -0.2, 0.9, 0), cone(0x554c5a, 0.1, 0.26, 4, 0.2, 0.9, 0), turned(cone(0xd8a04a, 0.05, 0.14, 4, 0, 0.5, 0.4), 1.4, 0, 0));
  const eyes = groupOf(glow(scaled(lump(0xffd24a, 0.11, -0.13, 0.6, 0.3), 1, 1, 0.5)), glow(scaled(lump(0xffd24a, 0.11, 0.13, 0.6, 0.3), 1, 1, 0.5)));
  const phase = d.random() * 20;
  return { body, eyes, step: (s) => { eyes.scale.y = (s + phase) % 4.3 < 0.16 ? 0.1 : 1; } };
}

// ── The mountain pass and the mine ─────────────────────────────────────────

const PASS = {
  goats(d) {
    const { random } = d;
    const group = new THREE.Group();
    const ledges = [[0, 0.7, 0, 2.0], [1.4, 1.9, -0.7, 1.4], [-1.5, 1.3, -0.5, 1.3]];
    for (const [x, y, z, r] of ledges) group.add(turned(cyl(0xa3836f, r, r * 1.2, y * 2, 6, x, y, z), 0, random(), 0), cyl(0xc08a4a, r * 0.96, r, 0.14, 6, x, y * 2, z));
    const live = ledges.map(([x, y, z], i) => {
      const goat = animal({ body: i === 2 ? 0x6d5248 : 0xece2d2, head: i === 2 ? 0x5a443c : 0xd9cdb8, legs: 0x6d5a50, long: 1.15, tall: 0.6, neck: 0.4, horns: 0.42, size: i === 2 ? 0.75 : 1.05 });
      goat.position.set(x, y * 2 + 0.06, z); goat.rotation.y = -0.8 + random() * 1.6;
      return { object: goat, step: (s) => { goat.rotation.z = Math.sin(s * 0.8 + i * 2.1) * 0.05; } };
    });
    return { group, live, r: 2.6 };
  },
  prospector(d) {
    const { random } = d;
    const fire = campfire(d);
    const group = groupOf(at(fire.group, 1.5, 0, 1));
    const canvas = cyl(0xe6d3a8, 0.01, 1.7, 1.9, 4, -0.9, 0.95, -0.6); canvas.userData.kind = 'cloth';
    group.add(turned(canvas, 0, Math.PI / 4, 0), box(0x3a281b, 0.6, 1.0, 0.05, -0.9, 0.5, 0.45));
    group.add(box(PLANK, 1.8, 0.1, 0.8, 1.6, 0.8, -1.1));
    for (const x of [0.85, 2.35]) group.add(box(WOOD, 0.1, 0.8, 0.6, x, 0.4, -1.1));
    for (let i = 0; i < 5; i += 1) group.add(lump(0xf0bd3c, 0.11, 1.1 + i * 0.22, 0.92, -1.1 + random() * 0.3));
    for (const [x, lean] of [[-2.2, 0.3], [-2.5, 0.5]]) group.add(beam(PLANK, [x, 0, 0.6], [x + lean, 1.5, 0.2], 0.045), turned(cone(IRON, 0.1, 0.95, 4, x + lean, 1.45, 0.2), 0, 0, 1.45));
    group.add(cyl(0x8a6038, 0.38, 0.38, 1, 9, 2.9, 0.5, 0.2), cyl(0x8a6038, 0.38, 0.38, 1, 9, 2.9, 0.5, -0.65));
    return { group, live: [{ object: groupOf(fire.flames), step: fire.step, home: [1.5, 0, 1] }], r: 2.9 };
  },
  headframe(d) {
    const group = new THREE.Group();
    for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) group.add(beam(0x6a4526, [x * 1.5, 0, z * 1.5], [x * 0.6, 6, z * 0.6], 0.16, 4));
    for (const y of [1.6, 3.4, 5]) { const w = 1.65 * (1 - y / 10); for (const s of [-1, 1]) group.add(beam(0x8f6a3e, [-w, y, s * w], [w, y, s * w], 0.09, 4), beam(0x8f6a3e, [s * w, y, -w], [s * w, y, w], 0.09, 4)); }
    group.add(box(0x8f6a3e, 1.7, 0.16, 1.7, 0, 6, 0), scaled(turned(cone(0xa5482c, 1.5, 1.1, 4, 0, 8.4, 0), 0, Math.PI / 4, 0), 1, 1, 1));
    for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) group.add(box(0x6a4526, 0.12, 1.9, 0.12, x, 7, z));
    group.add(beam(0x2c2c32, [0, 7.2, 0], [0, 0.8, 0], 0.03, 3), cyl(IRON, 0.5, 0.4, 0.8, 8, 0, 1.1, 0), box(0x2a2026, 2.0, 0.2, 2.0, 0, 0.08, 0));
    const wheel = groupOf(ring(IRON, 0.85, 0.08, 0, 0, 0, TAU, 14), ...[0, 1, 2].map((i) => turned(box(IRON, 1.65, 0.07, 0.07, 0, 0, 0), 0, 0, i * Math.PI / 3)));
    return { group, live: [{ object: wheel, home: [0, 7.1, 0], step: (s) => { wheel.rotation.z = s * 0.7; } }], r: 2.6 };
  },
  shrine(d) {
    const group = groupOf(box(0x9a8a80, 2.4, 0.5, 2.0, 0, 0.25, 0), box(0xb0a092, 1.5, 1.6, 1.2, 0, 1.3, 0), box(0x2a2026, 0.8, 0.9, 0.1, 0, 1.4, 0.6), glow(scaled(gem(0xffb04a, 0.2, 0, 1.35, 0.68), 1, 1.5, 1)), turned(cone(0xa5482c, 1.65, 0.9, 4, 0, 2.6, 0), 0, Math.PI / 4, 0), cyl(0xe0b04a, 0.08, 0.2, 0.6, 6, 0, 3.2, 0));
    const hues = [0xd8452e, 0xf2c14a, 0x3f9a8a, 0xf4ead2, 0x4a78b8];
    for (const [x, z] of [[-3, 1.5], [3, 1.2], [0.2, -2.8]]) group.add(cyl(WOOD, 0.05, 0.07, 2.2, 5, x, 1.1, z), garland(0xd9c9a4, [0, 3.4, 0], [x, 2.1, z], 0.35, 8, (i) => flag(hues[i % 5], 0.34, 0.42)));
    return { group, r: 2.9 };
  },
  lookout(d) {
    const group = new THREE.Group();
    for (const x of [-1, 1]) for (const z of [-1, 1]) group.add(box(0x6a4526, 0.2, 4.4, 0.2, x, 2.2, z));
    for (const s of [-1, 1]) group.add(beam(0x8f6a3e, [-1, 0.6, s], [1, 3.6, s], 0.07, 4), beam(0x8f6a3e, [1, 0.6, s], [-1, 3.6, s], 0.07, 4));
    group.add(box(0x8f6a3e, 2.9, 0.2, 2.9, 0, 4.3, 0));
    for (const s of [-1, 1]) group.add(box(0x8f6a3e, 2.9, 0.12, 0.1, 0, 5.1, s * 1.4), box(0x8f6a3e, 0.1, 0.12, 2.9, s * 1.4, 5.1, 0));
    for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) group.add(box(0x6a4526, 0.14, 2.2, 0.14, x, 5.4, z));
    group.add(turned(cone(0xa5482c, 2.6, 1.4, 4, 0, 7.1, 0), 0, Math.PI / 4, 0), cyl(WOOD, 0.04, 0.04, 1.5, 4, 0, 8.4, 0), box(IRON, 0.5, 0.35, 0.5, 0, 4.6, 0), glow(scaled(gem(0xffb04a, 0.28, 0, 5.1, 0), 1, 1.4, 1)));
    const banner = mesh(new THREE.PlaneGeometry(1.2, 0.6, 4, 1), 0xd8452e, 0.62, 8.8, 0, 'cloth');
    group.add(banner);
    for (let i = 0; i < 11; i += 1) group.add(box(0x8f6a3e, 0.6, 0.07, 0.07, 0, 0.3 + i * 0.38, 1.5));
    for (const x of [-0.3, 0.3]) group.add(box(0x8f6a3e, 0.08, 4.4, 0.08, x, 2.2, 1.5));
    return { group, r: 2.3 };
  },
  autumnGrove(d) {
    const { random } = d;
    const group = new THREE.Group();
    const leaves = [0xe8a32c, 0xd95f22, 0xf0c44a, 0xc23f22];
    for (let i = 0; i < 4; i += 1) {
      const x = (i - 1.5) * 1.35 + random() * 0.4, z = (random() - 0.5) * 2.2, h = 2.6 + random() * 1.6;
      group.add(cyl(0xe9ddc8, 0.1, 0.16, h, 6, x, h / 2, z));
      for (let k = 0; k < 4; k += 1) group.add(box(0x4a3a35, 0.2, 0.05, 0.2, x, 0.5 + k * 0.55, z));
      for (let k = 0; k < 4; k += 1) group.add(lump(leaves[(i + k) % 4], 0.62 + random() * 0.35, x + (random() - 0.5) * 0.9, h + random() * 1.1 - 0.2, z + (random() - 0.5) * 0.9, 1));
    }
    for (let i = 0; i < 46; i += 1) { const a = random() * TAU, r = random() * 3.2; group.add(turned(scaled(gem(leaves[i % 4], 0.13, Math.cos(a) * r, 0.05, Math.sin(a) * r), 1, 0.2, 0.7), 0, random() * 3, 0)); }
    return { group, r: 2.9 };
  },
};

const MINE = {
  mushroomCave(d) { return { group: glowMushrooms(d.random, [0x46d8c2, 0xff9a4a, 0xb48cff], 6, 1.25), r: 2.1 }; },
  scaffold(d) {
    const group = new THREE.Group();
    for (const x of [-1.5, 0, 1.5]) for (const z of [-0.6, 0.6]) group.add(box(0x8a5f36, 0.16, 5.4, 0.16, x, 2.7, z));
    for (const y of [1.8, 3.6, 5.3]) group.add(box(0xa87c48, 3.5, 0.12, 1.5, 0, y, 0));
    for (const y of [0.9, 2.7, 4.4]) group.add(beam(0x8a5f36, [-1.5, y - 0.8, 0.66], [1.5, y + 0.8, 0.66], 0.06, 4));
    for (let i = 0; i < 14; i += 1) group.add(box(0xa87c48, 0.55, 0.06, 0.06, -0.8, 0.3 + i * 0.37, 0.85));
    for (const x of [-1.08, -0.52]) group.add(box(0xa87c48, 0.07, 5.5, 0.07, x, 2.75, 0.85));
    for (const [x, y] of [[0.8, 2.15], [-0.9, 3.95], [1.1, 3.95]]) group.add(box(IRON, 0.3, 0.08, 0.3, x, y - 0.2, 0.3), glow(scaled(gem(0xffa84a, 0.17, x, y + 0.02, 0.3), 1, 1.3, 1)));
    group.add(cyl(0x8a6038, 0.32, 0.32, 0.8, 8, 0.4, 5.75, -0.1), box(0xa87c48, 0.7, 0.6, 0.6, 1.1, 2.17, -0.2));
    return { group, r: 1.9 };
  },
  fossil(d) {
    // The bones of something long gone, half out of the rock.
    const group = new THREE.Group();
    const bone = 0xe6d8bc;
    group.add(scaled(lump(0x5b4d6c, 2.0, 0, 0.2, -0.6, 1), 1.5, 0.7, 0.8));
    for (let i = 0; i < 11; i += 1) {
      const t = i / 10, x = -2 + t * 3.8, y = 1.5 + Math.sin(t * 3) * 0.8;
      group.add(lump(bone, 0.2 - t * 0.02, x, y, 0.3));
      if (i > 1 && i < 8) for (const s of [0, 1]) group.add(turned(ring(bone, 0.72 - Math.abs(i - 4.5) * 0.08, 0.055, x, y - 0.62, 0.35 + s * 0.02, Math.PI * 0.95, 7), 0, 1.25 + s * 0.6, 1.57));
    }
    const skull = groupOf(scaled(lump(bone, 0.55, 0, 0, 0, 1), 1.35, 0.85, 0.85), scaled(box(bone, 0.95, 0.24, 0.5, 0.75, -0.08, 0), 1), turned(scaled(box(bone, 1.0, 0.14, 0.45, 0.62, -0.42, 0), 1), 0, 0, -0.22), lump(0x2a2233, 0.15, 0.3, 0.12, 0.42), ...[0, 1, 2, 3, 4].map((i) => cone(0xfaf2de, 0.05, 0.18, 4, 0.42 + i * 0.17, -0.26, 0.22)));
    skull.children.forEach((part, i) => { if (i > 3) part.rotation.x = Math.PI; });
    skull.position.set(2.3, 2.0, 0.35); skull.rotation.set(0, -0.25, -0.12);
    group.add(skull);
    return { group, r: 2.3 };
  },
  pool(d) {
    const { random } = d;
    const group = pond(0x2e6f88, 0x5c4f70, 1.9, random);
    group.add(glow(scaled(cyl(0x2f9fb0, 1, 1, 0.03, 12, 0, 0.09, 0), 1.35, 1, 0.95)));
    for (let i = 0; i < 6; i += 1) { const a = random() * TAU; group.add(glow(turned(scaled(gem(i % 2 ? 0x58e6d4 : 0xb48cff, 0.2, Math.cos(a) * 1.9, 0.5, Math.sin(a) * 1.4), 1, 3.2, 1), (random() - 0.5) * 0.6, 0, (random() - 0.5) * 0.6))); }
    const drops = groupOf(...[0, 1, 2].map((i) => glow(gem(0xaef4ff, 0.06, (i - 1) * 0.7, 0, (i % 2) * 0.4))));
    return { group, live: [{ object: drops, step: (s) => { const t = (s * 0.8) % 1; drops.position.y = 8 * (1 - t * t) + 0.1; } }], r: 2.2 };
  },
  hopper(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (const x of [-1, 1]) for (const z of [-0.8, 0.8]) group.add(box(0x8a5f36, 0.2, 2.6, 0.2, x, 1.3, z));
    group.add(turned(cyl(0x5f5a66, 1.75, 0.6, 1.7, 4, 0, 3.2, 0), 0, Math.PI / 4, 0), beam(IRON, [0, 2.35, 0], [0.1, 1.1, 1.2], 0.3, 6));
    for (let i = 0; i < 12; i += 1) group.add((i % 3 === 0 ? glow : (p) => p)(lump(i % 3 === 0 ? 0xffc44d : 0x6b5d78, 0.3, (random() - 0.5) * 1.7, 4.05 + random() * 0.25, (random() - 0.5) * 1.7)));
    for (let i = 0; i < 9; i += 1) group.add((i % 4 === 0 ? glow : (p) => p)(lump(i % 4 === 0 ? 0xffc44d : 0x6b5d78, 0.24, 0.1 + (random() - 0.5) * 0.9, 0.15 + random() * 0.4, 1.5 + random() * 0.5)));
    return { group, r: 1.9 };
  },
  blasting(d) {
    const { random } = d;
    const group = new THREE.Group();
    for (const [x, y, z] of [[-0.8, 0.4, 0], [0.2, 0.4, 0.1], [-0.3, 1.15, 0]]) group.add(box(0xa87c48, 0.9, 0.7, 0.8, x, y, z), box(0xb8392c, 0.5, 0.3, 0.02, x, y, z + 0.42));
    for (let i = 0; i < 6; i += 1) group.add(turned(cyl(0xc8402e, 0.08, 0.08, 0.6, 6, -0.6 + i * 0.14, 1.65 + (i % 2) * 0.1, 0.1), 1.5, 0, 0.1 * i));
    group.add(cyl(0x8a6038, 0.45, 0.45, 1.1, 9, 1.5, 0.55, -0.2), cyl(IRON, 0.48, 0.48, 0.1, 9, 1.5, 0.85, -0.2));
    group.add(box(0x7c3026, 0.5, 0.5, 0.4, 1.4, 0.25, 1.1), box(IRON, 0.06, 0.4, 0.06, 1.4, 0.65, 1.1), box(IRON, 0.5, 0.07, 0.07, 1.4, 0.85, 1.1));
    for (const x of [-1.7, -1.95]) group.add(beam(0x9a7446, [x, 0, 0.5], [x + 0.35, 1.6, 0], 0.05), turned(cone(IRON, 0.1, 0.9, 4, x + 0.34, 1.55, 0), 0, 0, 1.45));
    return { group, r: 1.9 };
  },
};

// ── The frozen lake ────────────────────────────────────────────────────────

const SNOW = 0xf0f5fc;
const ICE = 0x8fd2ea;

function pineWithLights(random) {
  const group = groupOf(cyl(0x5a4636, 0.16, 0.22, 0.9, 6, 0, 0.45, 0));
  const bulbs = [0xffc45a, 0xff6a5a, 0x7ad8ff, 0x9aec7a];
  for (let t = 0; t < 4; t += 1) {
    const r = 1.35 - t * 0.3, y = 1.35 + t * 0.72;
    group.add(cone(0x3d6f63, r, 1.25, 8, 0, y, 0), cone(SNOW, r * 0.62, 0.62, 8, 0, y + 0.34, 0));
    for (let i = 0; i < 6 - t; i += 1) { const a = i / (6 - t) * TAU + t; group.add(glow(gem(bulbs[(i + t) % 4], 0.1, Math.cos(a) * r * 0.86, y - 0.42, Math.sin(a) * r * 0.86))); }
  }
  group.add(glow(gem(0xffe08a, 0.26, 0, 4.4, 0)));
  return group;
}

const WINTER = {
  penguins(d) {
    const { random } = d;
    const group = groupOf(cyl(0x2c5f86, 1.1, 1.1, 0.04, 10, 0, 0.08, 0));
    for (let i = 0; i < 11; i += 1) group.add(scaled(lump(i % 2 ? SNOW : ICE, 0.3, Math.cos(i / 11 * TAU) * 1.25, 0.08, Math.sin(i / 11 * TAU) * 1.25), 1.2, 0.6, 1));
    const live = Array.from({ length: 6 }, (_, i) => {
      const s = i === 5 ? 0.6 : 0.95 + random() * 0.2;
      const bird = groupOf(scaled(lump(0x2a3042, 0.42, 0, 0.62, 0, 1), 0.85, 1.4, 0.8), scaled(lump(0xf6f3ea, 0.36, 0, 0.56, 0.11, 1), 0.78, 1.3, 0.75), lump(0x2a3042, 0.25, 0, 1.28, 0, 1), turned(cone(0xf0a030, 0.07, 0.24, 4, 0, 1.25, 0.32), 1.57, 0, 0), scaled(box(0xf0a030, 0.4, 0.06, 0.3, 0, 0.04, 0.1), 1));
      for (const x of [-1, 1]) bird.add(turned(scaled(lump(0x2a3042, 0.3, x * 0.4, 0.72, 0), 0.28, 1.15, 0.6), 0, 0, x * 0.3));
      const a = i * 0.95 + 0.4, r = 2.0 + random() * 0.6;
      bird.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); bird.rotation.y = -a - Math.PI / 2 + random(); bird.scale.setScalar(s);
      const phase = random() * 7;
      return { object: bird, step: (t) => { bird.rotation.z = Math.sin(t * 2.4 + phase) * 0.1; bird.position.y = Math.max(0, Math.sin(t * 1.1 + phase) - 0.85) * 1.6; } };
    });
    return { group, live, r: 3.0 };
  },
  shipwreck(d) {
    // A tall ship held fast in the ice, its bow to the sky.
    const group = new THREE.Group();
    const hull = 0x6a4a38;
    const ship = new THREE.Group();
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8, w = Math.sin(Math.min(1, 0.3 + t * 0.9) * Math.PI * 0.95) * 1.7 + 0.25, x = -4 + i;
      for (const s of [-1, 1]) for (let p = 0; p < 4; p += 1) if (!(i === 3 && p > 1 && s > 0)) ship.add(turned(box(p % 2 ? hull : 0x7c5943, 1.06, 0.6, 0.16, x, 0.2 + p * 0.56, s * w * (0.55 + p * 0.15)), s * -0.25, 0, 0));
      ship.add(box(0x8a7458, 1.0, 0.1, w * 1.9, x, 1.9, 0));
    }
    for (const [x, h] of [[-1.8, 6.5], [1.4, 7.6]]) {
      ship.add(cyl(0x5a4636, 0.1, 0.16, h, 6, x, 1.9 + h / 2, 0), beam(0x5a4636, [x, h * 0.85, -1.9], [x, h * 0.85, 1.9], 0.07), beam(0x5a4636, [x, h * 0.5, -2.2], [x, h * 0.5, 2.2], 0.07));
      const sail = mesh(new THREE.PlaneGeometry(3.4, h * 0.33, 4, 3), 0xd9d2c0, x + 0.12, h * 0.67, 0, 'cloth'); sail.rotation.y = Math.PI / 2; ship.add(sail);
    }
    ship.add(beam(0x5a4636, [4.2, 2.2, 0], [6.6, 3.6, 0], 0.12), box(0x7c5943, 1.8, 1.1, 2.0, -3.6, 2.5, 0), glow(box(0xffb84a, 0.1, 0.45, 0.5, -4.52, 2.6, 0)));
    ship.rotation.set(0.14, 0, 0.16);
    ship.position.y = 0.3;
    group.add(ship);
    for (let i = 0; i < 16; i += 1) { const a = i / 16 * TAU; group.add(turned(scaled(gem(i % 3 ? ICE : SNOW, 0.8 + d.random() * 0.5, Math.cos(a) * 4.6, 0.2, Math.sin(a) * 1.9), 0.7, 1.3, 0.7), d.random(), d.random() * 3, d.random())); }
    return { group, r: 4.6 };
  },
  mammoth(d) {
    // Frozen mid-stride in a block of ice.
    const beast = animal({ body: 0x7a523c, head: 0x6d4836, legs: 0x5f3e30, size: 1.5, long: 1.45, tall: 0.75, neck: 0.3, woolly: true });
    beast.add(scaled(lump(0x6d4836, 0.46, 0.98, 1.42, 0, 1), 0.95, 1.15, 0.9), scaled(lump(0x7a523c, 0.42, 0.45, 1.5, 0, 1), 1.2, 0.8, 0.9));
    beast.add(beam(0x6d4836, [1.2, 1.2, 0], [1.5, 0.35, 0], 0.14, 6, 0.07));
    for (const z of [-0.2, 0.2]) beast.add(beam(0xf4e9cc, [1.15, 1.1, z], [1.75, 0.8, z * 2], 0.07, 5), beam(0xf4e9cc, [1.75, 0.8, z * 2], [1.95, 1.25, z * 1.6], 0.06, 5, 0.01));
    const group = groupOf(at(beast, 0, 0.25, 0));
    // Ice edges and corners read as a block without any see-through surface.
    for (const x of [-2.1, 2.9]) for (const z of [-1.1, 1.1]) group.add(turned(cyl(ICE, 0.22, 0.34, 3.7, 4, x, 1.8, z), 0, 0.6, 0));
    group.add(box(ICE, 5.5, 0.35, 2.7, 0.4, 0.15, 0), box(ICE, 5.5, 0.3, 2.6, 0.4, 3.6, 0), scaled(lump(SNOW, 1, 0.4, 3.8, 0, 1), 2.7, 0.3, 1.3), box(0xbfe6f2, 5.0, 3.2, 0.08, 0.4, 1.9, -1.15));
    for (let i = 0; i < 5; i += 1) group.add(turned(cone(0xc4ecf7, 0.1, 0.5 + d.random() * 0.5, 4, -1.7 + i * 1.05, 3.15, 1.2), Math.PI, 0, 0));
    return { group, r: 3.2 };
  },
  sledge(d) {
    const group = new THREE.Group();
    for (const z of [-0.5, 0.5]) group.add(box(0x8a4a34, 2.6, 0.1, 0.1, 0, 0.12, z), beam(0x8a4a34, [1.3, 0.12, z], [1.75, 0.6, z], 0.06));
    group.add(box(0xa8623c, 2.2, 0.12, 1.1, -0.1, 0.45, 0), turned(box(0xa8623c, 0.12, 0.9, 1.1, -1.2, 0.9, 0), 0, 0, 0.2));
    for (const [x, y, z, s, a, b] of [[-0.6, 0.85, 0.1, 0.7, 0xc8323c, 0xffd76a], [0.25, 0.8, -0.15, 0.6, 0x3f8a6a, 0xf6f3ea], [-0.2, 1.4, 0, 0.5, 0x3f6fb0, 0xffd76a]]) group.add(box(a, s, s, s, x, y, z), box(b, s * 1.03, s * 1.03, s * 0.18, x, y, z), box(b, s * 0.18, s * 1.04, s * 1.03, x, y, z));
    group.add(at(pineWithLights(d.random), -2.6, 0, -1.0));
    const live = [0, 1, 2].map((i) => {
      const dog = animal({ body: i % 2 ? 0xd9d6d4 : 0x6d7280, head: 0xeceae6, legs: 0xeceae6, size: 0.8, long: 1.15, tall: 0.5, neck: 0.34, tail: true });
      dog.position.set(2.8 + (i >> 1) * 1.3, 0, i === 2 ? 0 : (i - 0.5) * 1.1);
      return { object: dog, step: (s) => { dog.rotation.z = Math.sin(s * 3 + i * 2) * 0.03; } };
    });
    return { group, live, r: 3.3 };
  },
  skating(d) {
    const fire = campfire(d);
    const group = groupOf(at(fire.group, 0, 0.05, 0));
    for (const a of [0.5, 2.6, 4.7]) group.add(turned(cyl(0x5a4636, 0.26, 0.26, 1.8, 7, Math.cos(a) * 1.9, 0.28, Math.sin(a) * 1.9), Math.PI / 2, 0, a), turned(box(SNOW, 0.36, 1.7, 0.1, Math.cos(a) * 1.9, 0.53, Math.sin(a) * 1.9), Math.PI / 2, 0, a));
    for (const a of [1.5, 3.7, 5.8]) group.add(at(pineWithLights(d.random), Math.cos(a) * 2.9, 0, Math.sin(a) * 2.9));
    return { group, live: [{ object: groupOf(fire.flames), step: fire.step, home: [0, 0.05, 0] }], r: 3.5 };
  },
  snowFort(d) {
    const group = new THREE.Group();
    for (let i = 0; i < 9; i += 1) { const a = 0.1 + i / 8 * 2.9; for (let k = 0; k < (i % 2 ? 4 : 3); k += 1) group.add(turned(box(k % 2 ? 0xe2ecf8 : SNOW, 1.05, 0.5, 0.6, Math.cos(a) * 2.6, 0.25 + k * 0.5, Math.sin(a) * 2.6), 0, -a + Math.PI / 2, 0)); }
    group.add(cyl(0x5a4636, 0.05, 0.06, 3.4, 5, 0, 1.7, 2.6));
    group.add(mesh(new THREE.PlaneGeometry(1.3, 0.75, 4, 1), 0xc8323c, 0.68, 3.0, 2.6, 'cloth'));
    for (let i = 0; i < 10; i += 1) group.add(lump(SNOW, 0.2, -0.4 + (i % 4) * 0.36 + (i > 3 ? 0.18 : 0), i > 6 ? 0.72 : i > 3 ? 0.46 : 0.18, 0.8, 1));
    return { group, r: 3.0, flip: true };
  },
  seals(d) {
    const { random } = d;
    const group = groupOf(scaled(cyl(ICE, 2.5, 2.8, 0.5, 8, 0, 0.1, 0), 1, 1, 0.75), scaled(cyl(SNOW, 2.35, 2.5, 0.14, 8, 0, 0.42, 0), 1, 1, 0.75));
    const live = [0, 1, 2].map((i) => {
      const seal = groupOf(scaled(lump(i === 2 ? 0xf0ece6 : 0x66748a, 0.5, 0, 0.32, 0, 1), 1.9, 0.8, 0.85), lump(i === 2 ? 0xf0ece6 : 0x66748a, 0.32, 0.95, 0.72, 0, 1), gem(0x2a2f3a, 0.08, 1.25, 0.74, 0), turned(scaled(gem(0x55627a, 0.4, -1.05, 0.2, 0), 1, 0.25, 1), 0, 0, -0.3));
      for (const z of [-0.45, 0.45]) seal.add(turned(scaled(gem(0x55627a, 0.36, 0.35, 0.15, z), 0.6, 0.2, 1.1), 0, 0, 0.2));
      seal.position.set((i - 1) * 1.45, 0.48, (i % 2) * 0.7 - 0.3); seal.rotation.y = -0.6 + i * 0.9 + random() * 0.4; seal.scale.setScalar(i === 2 ? 0.65 : 1);
      return { object: seal, step: (s) => { seal.rotation.z = Math.max(0, Math.sin(s * 0.6 + i * 2.2)) * 0.12; } };
    });
    return { group, live, r: 2.9 };
  },
};

function snowHouse(random) {
  const w = 3 + random() * 1.4, h = 2.2 + random() * 1.1;
  const wall = [0x9c5a40, 0x6f7f96, 0xb08a58, 0x7d5a4a][Math.floor(random() * 4)];
  const group = groupOf(box(0x6a7280, w + 0.3, 3, 3.1, 0, -1.2, 0), box(wall, w, h, 2.9, 0, h / 2, 0));
  const slope = 0.82, half = 1.95;
  for (const s of [-1, 1]) group.add(turned(box(SNOW, w + 0.7, 0.28, half / Math.cos(slope) + 0.3, 0, h + Math.tan(slope) * half / 2 - 0.05, s * half / 2), s * slope, 0, 0));
  for (let i = 0; i < 4; i += 1) group.add(box(wall, w, 0.52, 2.6 - i * 0.72, 0, h + 0.2 + i * 0.46, 0));
  group.add(box(0x4a3328, 0.75, 1.4, 0.1, -w * 0.25, 0.7, 1.48), box(0x55504e, 0.5, 1.8, 0.5, w * 0.28, h + 1.8, -0.4), box(SNOW, 0.62, 0.16, 0.62, w * 0.28, h + 2.72, -0.4));
  for (const x of [w * 0.1, w * 0.34]) group.add(glow(box(0xffbf5e, 0.5, 0.62, 0.1, x, h * 0.62, 1.48)));
  group.add(glow(box(0xffbf5e, 0.1, 0.62, 0.6, w / 2 + 0.01, h * 0.6, 0)), glow(box(0xffbf5e, 0.1, 0.62, 0.6, -w / 2 - 0.01, h * 0.6, 0)));
  return group;
}

// ── The night sky ──────────────────────────────────────────────────────────

const MARBLE = 0xb8a9c8;
const DARK = 0x6a5c7c;
const GOLD = 0xd9a95e;

const SKY = {
  colonnade(d) {
    const { random } = d;
    const group = groupOf(box(DARK, 7, 0.35, 3.0, 0, 0.17, 0), box(MARBLE, 6.5, 0.3, 2.6, 0, 0.47, 0));
    const heights = [4.4, 4.4, 2.6, 4.4, 1.5];
    heights.forEach((h, i) => {
      const x = -2.7 + i * 1.35;
      group.add(cyl(MARBLE, 0.3, 0.36, h, 8, x, 0.6 + h / 2, 0), box(MARBLE, 0.9, 0.22, 0.9, x, 0.72, 0));
      if (h > 4) group.add(box(MARBLE, 0.9, 0.25, 0.9, x, 0.7 + h, 0));
      else group.add(turned(cyl(MARBLE, 0.3, 0.32, 1.3, 8, x + 0.3, 0.9, 1.3), 1.57, 0, 0.4 + random()));
    });
    group.add(box(MARBLE, 2.5, 0.5, 0.95, -2.0, 5.5, 0), glow(gem(0xffe08a, 0.22, -2.7, 6.1, 0)), glow(gem(0xffe08a, 0.22, -1.35, 6.1, 0)));
    for (let i = 0; i < 9; i += 1) group.add(lump(0x4e46a0, 0.26 + random() * 0.2, -2.7 + (i % 2) * 1.35 + (random() - 0.5) * 0.5, 1 + random() * 3.5, 0.35));
    return { group, r: 3.5 };
  },
  observatory(d) {
    const group = groupOf(cyl(DARK, 2.5, 2.7, 0.5, 12, 0, 0.25, 0), cyl(MARBLE, 2.0, 2.15, 2.3, 12, 0, 1.6, 0), cyl(GOLD, 2.2, 2.2, 0.22, 12, 0, 2.85, 0));
    group.add(mesh(new THREE.SphereGeometry(2.05, 14, 6, 0.35, TAU - 0.7, 0, Math.PI / 2), 0x5f86b8, 0, 2.95, 0));
    for (let i = 0; i < 5; i += 1) { const a = i / 5 * TAU + 0.5; group.add(glow(turned(box(0xffcf7a, 0.42, 0.8, 0.12, Math.cos(a) * 2.07, 1.75, Math.sin(a) * 2.07), 0, -a + Math.PI / 2, 0))); }
    const scope = new THREE.Group();
    scope.add(turned(cyl(GOLD, 0.36, 0.28, 2.6, 9, 0, 0, 0), 0, 0, 0), cyl(DARK, 0.42, 0.42, 0.25, 9, 0, 1.3, 0), cyl(DARK, 0.2, 0.2, 0.6, 8, 0, -1.5, 0), glow(cyl(0x9fe8ff, 0.32, 0.32, 0.06, 9, 0, 1.44, 0)));
    scope.position.set(-1.1, 4.0, 0); scope.rotation.z = 0.85;
    group.add(scope);
    return { group, r: 2.9 };
  },
  orrery(d) {
    const group = groupOf(cyl(DARK, 1.7, 1.9, 0.4, 10, 0, 0.2, 0), cyl(MARBLE, 0.4, 0.7, 1.5, 8, 0, 1.15, 0));
    const sun = groupOf(glow(lump(0xffc65a, 0.6, 0, 2.8, 0, 1)), cyl(GOLD, 0.06, 0.06, 1.2, 5, 0, 2.1, 0));
    const worlds = [[1.15, 0.16, 0xc9a68a, 1.6], [1.75, 0.25, 0x5fa9d8, 1.0], [2.4, 0.2, 0xd8694a, 0.66], [3.2, 0.42, 0xe0b98a, 0.36]];
    const live = [{ object: sun, step: (s) => { sun.rotation.y = s * 0.3; } }];
    for (const [r, size, hex, speed] of worlds) {
      const arm = groupOf(beam(GOLD, [0, 2.0, 0], [r, 2.0, 0], 0.035, 4), beam(GOLD, [r, 2.0, 0], [r, 2.8, 0], 0.03, 4), lump(hex, size, r, 2.8, 0, 1));
      if (size > 0.4) arm.add(turned(scaled(ring(0xf0dcae, size * 1.65, 0.06, r, 2.8, 0), 1, 1, 0.4), 1.2, 0.2, 0));
      live.push({ object: arm, step: (s) => { arm.rotation.y = s * speed + r * 3; } });
    }
    return { group, live, r: 3.4 };
  },
  starGarden(d) {
    const { random } = d;
    const group = new THREE.Group();
    const petals = [0x7af0ff, 0xff9ae8, 0xffe08a];
    for (let i = 0; i < 13; i += 1) {
      const a = i * 2.4, r = Math.sqrt(i) * 0.82, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1 + random() * 1.7, lean = (random() - 0.5) * 0.5;
      group.add(soft(beam(0x5a64b8, [x, 0, z], [x + lean, h, z], 0.055, 4)));
      const hex = petals[i % 3];
      const bloom = new THREE.Group();
      for (let p = 0; p < 5; p += 1) bloom.add(glow(turned(scaled(gem(hex, 0.3, Math.cos(p / 5 * TAU) * 0.28, 0.1, Math.sin(p / 5 * TAU) * 0.28), 1, 0.32, 0.5), 0, -p / 5 * TAU, 0.35)));
      bloom.add(glow(gem(0xfff6d0, 0.14, 0, 0.16, 0)));
      bloom.position.set(x + lean, h, z); bloom.rotation.set(0.4, random() * 3, 0.2);
      group.add(bloom, soft(turned(scaled(gem(0x5a64b8, 0.4, x + lean * 0.4, h * 0.4, z), 1, 0.15, 0.4), 0, random() * 6, 0.4)));
    }
    return { group, r: 3.0 };
  },
  stairs(d) {
    // Steps that climb to nowhere, and a door of light at the top.
    const group = new THREE.Group();
    const live = [];
    for (let i = 0; i < 11; i += 1) {
      const a = i * 0.36;
      const step = groupOf(turned(box(MARBLE, 1.6, 0.22, 0.85, 0, 0, 0), 0, 0, 0), scaled(cone(DARK, 0.6, 0.7, 5, 0, -0.45, 0), 1, 1, 1));
      step.children[1].rotation.x = Math.PI;
      const x = Math.cos(a) * 2.1, z = Math.sin(a) * 2.1, y = 0.35 + i * 0.5;
      step.rotation.y = -a;
      live.push({ object: step, step: (s) => { step.position.set(x, y + Math.sin(s * 1.1 + i * 0.6) * 0.08, z); } });
    }
    const door = groupOf(box(MARBLE, 0.3, 2.6, 0.4, -0.8, 1.3, 0), box(MARBLE, 0.3, 2.6, 0.4, 0.8, 1.3, 0), box(MARBLE, 2.1, 0.35, 0.5, 0, 2.75, 0), glow(box(0x9fe0ff, 1.3, 2.5, 0.06, 0, 1.3, 0)));
    door.position.set(Math.cos(4.1) * 2.1, 5.9, Math.sin(4.1) * 2.1); door.rotation.y = 0.5;
    group.add(door, cyl(DARK, 2.9, 3.0, 0.2, 10, 0, 0.1, 0));
    return { group, live, r: 3.1 };
  },
  moonPool(d) {
    const { random } = d;
    const group = groupOf(cyl(MARBLE, 2.3, 2.5, 0.55, 14, 0, 0.27, 0), glow(cyl(0x5aa8e8, 2.0, 2.0, 0.06, 14, 0, 0.56, 0)), cyl(MARBLE, 0.35, 0.5, 1.6, 8, 0, 1.2, 0));
    group.add(glow(turned(ring(0xfff0b8, 0.75, 0.15, 0, 2.95, 0, Math.PI * 1.35, 14), 0, 0, 0.95)));
    for (let i = 0; i < 6; i += 1) group.add(cyl(MARBLE, 0.16, 0.2, 1.0, 6, Math.cos(i / 6 * TAU) * 3.0, 0.5, Math.sin(i / 6 * TAU) * 3.0), glow(gem(0xffe08a, 0.17, Math.cos(i / 6 * TAU) * 3.0, 1.25, Math.sin(i / 6 * TAU) * 3.0)));
    const sparks = groupOf(...Array.from({ length: 12 }, () => glow(gem(0xcdf4ff, 0.06, (random() - 0.5) * 3, random() * 2, (random() - 0.5) * 3))));
    return { group, live: [{ object: sparks, step: (s) => { sparks.position.y = 0.8 + Math.sin(s * 0.7) * 0.3; sparks.rotation.y = s * 0.3; } }], r: 3.2 };
  },
};

// A whale made of night, with stars along its side, that swims between the islands.
function starWhale(random) {
  const skin = 0x40549c;
  const body = new THREE.Group();
  const spine = [[-5.4, 0.35, 0.32], [-4, 0.2, 0.75], [-2.4, 0, 1.3], [-0.4, 0, 1.85], [1.6, 0.05, 1.95], [3.4, 0.1, 1.6], [4.8, 0.15, 0.95]];
  spine.slice(0, -1).forEach(([x, y, r], i) => { const [nx, ny, nr] = spine[i + 1]; body.add(scaled(beam(skin, [x, y, 0], [nx, ny, 0], r, 10, nr), 1, 1, 1)); });
  body.add(scaled(lump(skin, 0.97, 4.8, 0.15, 0, 1), 0.9, 1, 1), scaled(lump(0x9fb0e6, 1.75, 1.7, -0.5, 0, 1), 1.9, 0.82, 0.9));
  for (const z of [-1, 1]) {
    body.add(turned(scaled(gem(0x34458a, 1.5, 1.3, -0.9, z * 2.3), 0.62, 0.14, 1.25), z * 0.35, z * 0.5, 0), glow(lump(0xfff2c0, 0.13, 3.9, 0.2, z * 1.32)));
    for (let i = 0; i < 12; i += 1) { const t = random(), x = -3 + t * 6.5, r = 1.35 + Math.sin(t * 3) * 0.6; const a = 0.1 + random() * 0.9; body.add(glow(gem([0x9fe8ff, 0xffe9a8, 0xd9b4ff][i % 3], 0.05 + random() * 0.08, x, Math.sin(a) * r, z * Math.cos(a) * r))); }
  }
  const tail = groupOf(...[-1, 1].map((z) => turned(scaled(gem(0x34458a, 1.3, -0.7, 0, z * 0.95), 0.6, 0.13, 1.1), 0, z * -0.5, 0)));
  return { body, tail };
}

// ── Verges ─────────────────────────────────────────────────────────────────

// What grows or lies beside the road: [share, build]. `count` is per unit of road.
const VERGES = {
  meadow: {
    count: 14, reach: 17,
    kinds: (random) => [
      [0.7, () => tuft([0x8fb03c, 0xa5c24c, 0x7a9e38], random, { height: 0.42, blades: 7, width: 0.06 })],
      [0.1, () => flower(0x6f9436, 0xe2452f, random, 0.5, 0.15)],
      [0.1, () => flower(0x6f9436, 0xfffaf0, random, 0.4, 0.12)],
      [0.1, () => flower(0x6f9436, 0x6f86d8, random, 0.5, 0.12)],
    ],
  },
  forest: {
    count: 12, reach: 17,
    kinds: (random) => [
      [0.62, () => tuft([0x2f7268, 0x3d8577, 0x27605f], random, { height: 0.5, blades: 7, width: 0.06 })],
      [0.26, () => flower(0x2f7268, 0x8a94f0, random, 0.6, 0.12)],
      [0.07, () => glowMushrooms(random, [0x4fd6c8, 0x7aa8ff], 2, 0.2)],
      [0.05, () => scaled(lump(0x4f6a72, 0.3 + random() * 0.3, 0, 0.08, 0), 1.3, 0.6, 1)],
    ],
  },
  mountain: {
    count: 7, reach: 15,
    kinds: (random) => [
      [0.6, () => tuft([0xd2a245, 0xc08a35, 0xb8762e], random, { height: 0.6, blades: 6 })],
      [0.14, () => groupOf(lump([0xc2502a, 0xdb8a2c, 0x9c3f28][Math.floor(random() * 3)], 0.42, 0, 0.26, 0, 1), lump(0xd8752c, 0.3, 0.42, 0.18, 0.1, 1))],
      [0.12, () => flower(0xa8822f, 0xb05ac0, random, 0.45, 0.12)],
      [0.14, () => scaled(lump(0xa3836f, 0.2 + random() * 0.25, 0, 0.06, 0), 1.2, 0.7, 1)],
    ],
  },
  mine: {
    count: 2.6, reach: 12,
    kinds: (random) => [
      [0.4, () => scaled(lump(0x66587a, 0.2 + random() * 0.3, 0, 0.06, 0), 1.2, 0.75, 1)],
      [0.2, () => glowMushrooms(random, [0x46d8c2, 0xff9a4a], 3, 0.3)],
      [0.22, () => cone(0x5d4f70, 0.2, 0.6 + random() * 0.6, 5, 0, 0.3, 0)],
      [0.18, () => groupOf(...[0, 1, 2].map((i) => glow(turned(scaled(gem([0x58e6d4, 0xb48cff, 0xffc44d][i], 0.1, i * 0.14, 0.16, 0), 1, 2.4, 1), 0, 0, i * 0.4 - 0.4))))],
    ],
  },
  winter: {
    count: 4.5, reach: 24,
    kinds: (random) => [
      [0.42, () => tuft([0xc3b48c, 0xd8cca8, 0xa99a78], random, { height: 0.85, blades: 6, spread: 0.2, width: 0.035 })],
      [0.3, () => groupOf(...[0, 1, 2].map((i) => turned(scaled(gem(i ? ICE : 0xc4ecf7, 0.16, i * 0.2, 0.16, random() * 0.2), 1, 1.7, 1), random() * 0.6, 0, random() * 0.6)))],
      [0.28, () => scaled(lump(SNOW, 0.3 + random() * 0.35, 0, 0.03, 0, 1), 1.5, 0.45, 1.1)],
    ],
  },
  sky: {
    count: 6, reach: 14,
    kinds: (random) => [
      [0.64, () => tuft([0x6a5cc8, 0x4f7fc0, 0x8a6ad0], random, { height: 0.6, blades: 6 })],
      [0.2, () => groupOf(soft(beam(0x5a64b8, [0, 0, 0], [0, 0.5, 0], 0.02, 3)), glow(gem([0x7af0ff, 0xff9ae8, 0xffe08a][Math.floor(random() * 3)], 0.09, 0, 0.55, 0)))],
      [0.16, () => scaled(lump(0x7d6f92, 0.22 + random() * 0.25, 0, 0.06, 0), 1.2, 0.7, 1)],
    ],
  },
};

// ── The skyline ────────────────────────────────────────────────────────────

// One ring of far hills or peaks around the player, faceted, with snow above `snowAt`.
function skylineRing(soup, random, { radius, base = -8, height, rough, parts, hex, snow = null, snowAt = Infinity, ends = null }) {
  const salt = random() * 100;
  const wave = (a) => height + rough * (Math.sin(a * 3 + salt) * 0.4 + Math.sin(a * 7 + salt * 2) * 0.32 + Math.sin(a * 17 + salt * 3) * 0.28);
  const rows = 4;
  const grid = [];
  for (let i = 0; i <= parts; i += 1) {
    const a = (i % parts) / parts * TAU;
    const zig = ends ? (i % 2 ? ends : -ends) : 0;
    const top = Math.max(base + 2, wave(a) + zig * (0.5 + 0.5 * Math.sin(a * 5 + salt)));
    const column = [];
    for (let row = 0; row <= rows; row += 1) {
      const t = row / rows;
      const shift = ((Math.sin((i % parts) * 12.9 + row * 78.2 + salt) * 43758.5) % 1) * 0.5;
      const reach = radius - t * 5 + shift * 4 * (row < rows ? 1 : 0);
      const turn = a + (row > 0 && row < rows ? shift * (TAU / parts) * 0.5 : 0);
      column.push(new THREE.Vector3(Math.cos(turn) * reach, base + (top - base) * t, Math.sin(turn) * reach));
    }
    grid.push(column);
  }
  for (let i = 0; i < parts; i += 1) for (let row = 0; row < rows; row += 1) {
    for (const [p, q, r] of [[grid[i][row], grid[i + 1][row], grid[i + 1][row + 1]], [grid[i][row], grid[i + 1][row + 1], grid[i][row + 1]]]) {
      const y = (p.y + q.y + r.y) / 3;
      colour.setHex(snow && y > snowAt + (random() - 0.5) * 3 ? snow : hex).multiplyScalar(0.9 + random() * 0.2);
      soup.triangle(p, q, r, colour);
    }
  }
}

function onSkyline(object, angle, radius, y, scale = 1) {
  const mount = groupOf(object);
  mount.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
  mount.rotation.y = angle + Math.PI;
  mount.scale.setScalar(scale);
  return mount;
}

function castle() {
  const wall = 0xb9ad9c, roof = 0x7a5a78;
  const group = groupOf(box(wall, 14, 5, 5, 0, 2.5, 0), box(wall, 6, 10, 6, 1, 5, 0));
  for (const [x, h, r] of [[-7, 9, 1.8], [7, 8, 1.7], [-2.6, 13, 1.5], [4.2, 15, 1.7]]) group.add(cyl(wall, r, r * 1.1, h, 8, x, h / 2, 0), cone(roof, r * 1.35, r * 2.6, 8, x, h + r * 1.3, 0));
  for (let i = 0; i < 7; i += 1) group.add(box(wall, 1, 1, 5.2, -6 + i * 2, 5.4, 0));
  return group;
}

const SKYLINES = {
  meadow(d, { far }) {
    skylineRing(far, d.random, { radius: 102, height: 24, rough: 11, parts: 60, hex: 0x6d93a0 });
    skylineRing(far, d.random, { radius: 92, height: 14, rough: 7, parts: 72, hex: 0x7aa06a });
    d.skyline(onSkyline(castle(), Math.PI - 0.42, 97, 11, 1.15), 'far');
    const hues = [[0xd8553a, 0xf6ead0], [0x3f8fa0, 0xf2c14a], [0xc24a78, 0xf6ead0], [0x5a6ab8, 0xf2a04a]];
    hues.forEach(([a, b], i) => {
      const balloon = hotAirBalloon(a, b);
      const angle = Math.PI + [-0.36, 0.3, 0.62, -0.9][i], r = [58, 72, 52, 66][i], y = [21, 27, 19, 25][i];
      const mount = onSkyline(balloon, angle, r, y, 1.15);
      d.skyLive(mount, (s) => { mount.position.y = y + Math.sin(s * 0.25 + i * 2) * 1.2; mount.rotation.y = s * 0.06 + i; });
    });
  },
  forest(d, { far }) {
    skylineRing(far, d.random, { radius: 102, height: 27, rough: 14, parts: 46, hex: 0x41618f, snow: 0x9db8e0, snowAt: 28 });
    skylineRing(far, d.random, { radius: 90, height: 15, rough: 6, parts: 190, hex: 0x1f4a58, ends: 2.6 });
    const tower = groupOf(cyl(0x4a5a78, 2.1, 2.6, 15, 8, 0, 7.5, 0), cyl(0x4a5a78, 2.7, 2.2, 1.6, 8, 0, 15.6, 0), cone(0x2c3c5c, 3.1, 5.4, 8, 0, 19, 0), cyl(0x4a5a78, 1.3, 1.5, 9, 7, 4, 4.5, 0), cone(0x2c3c5c, 1.9, 3.4, 7, 4, 10.6, 0));
    d.skyline(onSkyline(tower, Math.PI + 0.46, 96, 7, 1.15), 'far');
    d.skyline(onSkyline(groupOf(box(0xffc46a, 0.9, 1.7, 0.4, 0, 12, 2.3), box(0xffc46a, 0.7, 1.2, 0.4, 3.8, 7, 1.5)), Math.PI + 0.46, 95.2, 7, 1.15), 'farGlow');
  },
  mountain(d, { far }) {
    skylineRing(far, d.random, { radius: 103, height: 35, rough: 18, parts: 44, hex: 0x8a6a86, snow: 0xf2dfd6, snowAt: 33, ends: 5 });
    skylineRing(far, d.random, { radius: 90, height: 24, rough: 13, parts: 56, hex: 0xa06a52, ends: 3 });
  },
  winter(d, { far }) {
    skylineRing(far, d.random, { radius: 103, height: 24, rough: 14, parts: 44, hex: 0x6f88b0, snow: 0xf4f7ff, snowAt: 16, ends: 4.5 });
    skylineRing(far, d.random, { radius: 90, height: 12, rough: 7, parts: 150, hex: 0x5f7f98, snow: 0xdfe9f6, snowAt: 11, ends: 1.6 });
  },
  sky(d) {
    const { random } = d;
    // Constellations; the game's own sky has the planets.
    const figures = [[[0, 0], [4, 3], [8, 2], [12, 5], [17, 4], [19, 9], [14, 10], [12, 5]], [[0, 0], [3, 6], [8, 7], [11, 2], [7, -2], [3, 6]], [[0, 4], [5, 0], [10, 4], [15, 0], [20, 4]]];
    figures.concat(figures).forEach((points, index) => {
      const sign = new THREE.Group();
      points.forEach(([x, y], i) => {
        sign.add(gem(0xe8f4ff, 0.42, x, y, 0));
        if (i) sign.add(beam(0x4a6a9c, [...points[i - 1], 0], [x, y, 0], 0.06, 3));
      });
      d.skyline(onSkyline(sign, Math.PI - 1.0 + index * 1.05, 98, 26 + (index % 3) * 8 + random() * 4), 'starry', 1.2);
    });
  },
};

// ── Putting it together ────────────────────────────────────────────────────

const DECKS = { meadow: MEADOW, forest: FOREST, mountain: PASS, mine: MINE, winter: WINTER, sky: SKY };
// Too striking to meet twice in one stage.
const ONCE = new Set([WINTER.shipwreck, WINTER.mammoth, MINE.fossil, SKY.observatory, SKY.stairs, FOREST.treeHouse, PASS.headframe]);
// How far out the scenes may stand from the middle of the road, and how much the ground
// under one may slope.
const SITES = {
  meadow: { near: 12.5, far: 22, step: 12, slope: 3.3 }, forest: { near: 12.5, far: 22, step: 12, slope: 2.2 },
  mountain: { near: 10.8, far: 15, step: 11, slope: 6.5 }, mine: { near: 9, far: 12.5, step: 9, slope: 7, clear: 9.6 },
  winter: { near: 12.5, far: 24, step: 11, slope: 1.6 }, sky: { near: 11.5, far: 16, step: 12, slope: 1.6 },
};
// Scenes keep this far from the middle of a stop's view, behind its hiding spots.
const STOP_CLEAR = 10.8;

export function dressStage(ctx, kitName, { random, group }) {
  const chunks = new Map();
  const steps = [];
  const lives = []; // small moving things: { mount, step }
  const backdrop = new THREE.Group();
  const skySoups = { far: new Soup(), farGlow: new Soup(), starry: new Soup() };
  const inverse = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  // The slight change of shade from face to face has random numbers of its own, so leaving
  // plants out (battery saver) moves nothing that comes after them.
  let shadeState = 1;
  const shade = () => {
    shadeState = (shadeState * 48271) % 2147483647;
    return shadeState / 2147483647;
  };

  const soupsAt = (arc) => {
    const key = Math.floor(arc / CHUNK);
    if (!chunks.has(key)) chunks.set(key, { paint: new Soup(), soft: new Soup(0.35), glow: new Soup() });
    return chunks.get(key);
  };
  // Paints an object into a set of soups. A cloth sways without counting its height.
  const pour = (soups, object, gain = 1) => {
    object.updateMatrixWorld(true);
    inverse.copy(object.matrixWorld).invert();
    object.traverse((part) => {
      if (!part.isMesh) return;
      const cloth = part.userData.kind === 'cloth';
      const soup = soups[soups.only || (cloth ? 'soft' : part.userData.kind)];
      const from = soup.count;
      soup.add(part, local.multiplyMatrices(inverse, part.matrixWorld), object.matrixWorld, shade);
      if (cloth) for (let i = from; i < soup.count; i += 1) soup.lift[i] = 0.9 * Math.abs(Math.sin(i * 2.1));
      if (gain !== 1) for (let i = from * 3; i < soup.count * 3; i += 1) soup.color[i] *= gain;
      part.geometry.dispose();
    });
  };
  // Turns a painted group into a few meshes that can move as one.
  const firm = (object) => {
    const soups = { paint: new Soup(), soft: new Soup(0.35), glow: new Soup() };
    const inner = groupOf(...object.children.slice());
    pour(soups, inner);
    object.clear();
    for (const kind of Object.keys(soups)) if (soups[kind].count) object.add(soups[kind].build(mats[kind]));
    return object;
  };

  const d = {
    random,
    skyline: (object, kind, gain = 1) => pour({ only: kind, [kind]: skySoups[kind] }, object, gain),
    skyLive: (mount, step) => {
      const soup = new Soup();
      const inner = mount.children[0];
      mount.clear();
      pour({ only: 'afloat', afloat: soup }, inner);
      mount.add(soup.build(mats.afloat));
      backdrop.add(mount);
      steps.push(step);
    },
  };

  const put = (object, x, y, z, yaw, arc) => {
    object.position.set(x, y, z);
    object.rotation.y = yaw;
    pour(soupsAt(arc), object);
  };
  const putLive = (object, step, x, y, z, yaw, home = [0, 0, 0]) => {
    const mount = new THREE.Group();
    mount.position.set(x, y, z);
    mount.rotation.y = yaw;
    const seat = groupOf(firm(object));
    seat.position.set(...home);
    mount.add(seat);
    group.add(mount);
    lives.push({ mount, step });
  };

  const inStop = (stop, x, z) => {
    const dx = x - stop.pose.x, dz = z - stop.pose.z;
    const c = Math.cos(stop.pose.yaw), s = Math.sin(stop.pose.yaw);
    return { x: dx * c - dz * s, z: dx * s + dz * c };
  };
  // Healers and chests run right across a stop here (findCrossing in main.js).
  const inLane = (x, z, r) => ctx.stops.some((stop) => {
    const p = inStop(stop, x, z);
    return !stop.isBoss && p.z < r - 3 && p.z > -16 - r && Math.abs(p.x) < 12 + r;
  });
  const besidePlayer = (x, z) => ctx.stops.some((stop) => {
    const p = inStop(stop, x, z);
    return p.z > -4 && p.z < 11 && Math.abs(p.x) < 18;
  });
  const stopsClear = (x, z, r, clear = STOP_CLEAR) => !inLane(x, z, r * 1.3 + 0.8) && ctx.stops.every((stop) => {
    const p = inStop(stop, x, z);
    return p.z > 8 || p.z < (stop.isBoss ? -60 : -30) || Math.abs(p.x) > (stop.isBoss ? Math.max(12, clear + 3) : clear) + r * 0.4;
  });
  // The nearest arc to `arc` where something can span the road: its feet, `reach` to either
  // side, stand on free ground, out of the runners' lanes and not right beside the player at
  // a stop. Null if there is none.
  const spanArc = (arc, reach, r, highest = last) => {
    for (let step = 0; step <= 32; step += 1) {
      const spot = arc + Math.ceil(step / 2) * (step % 2 ? 1 : -1);
      if (spot < 8 || spot > highest) continue;
      if (ctx.crossing && Math.abs(spot - ctx.crossing.arc) < ctx.crossing.halfWidth + 6) continue;
      const pose = ctx.poseAtArc(spot);
      const fits = [-reach, reach].every((x) => {
        const p = ctx.at(pose, x, 0);
        return ctx.isFree(p.x, p.z, r) && !inLane(p.x, p.z, r) && !besidePlayer(p.x, p.z) && ctx.heightAt(p.x, p.z) > -0.6;
      });
      if (!fits) continue;
      for (const x of [-reach, reach]) { const p = ctx.at(pose, x, 0); ctx.occupy(p.x, p.z, Math.min(r, 1.4)); }
      return spot;
    }
    return null;
  };
  const shuffled = (list) => {
    const deck = list.slice();
    for (let i = deck.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return deck;
  };

  const last = ctx.bossStop.arc;
  const placeAt = (arc) => (kitName === 'mountain' && arc > ctx.lateArc ? 'mine' : kitName);

  // 1. Scenes beside the road, dealt from a shuffled deck so neighbours always differ.
  const decks = {};
  const used = new Set();
  const deal = (name) => {
    if (!decks[name] || decks[name].length === 0) decks[name] = shuffled(Object.values(DECKS[name]).filter((build) => !(ONCE.has(build) && used.has(build))));
    return decks[name].pop();
  };
  // Stands a scene at a point if there is room, turned by `yaw`.
  const tryScene = (build, built, site, p, yaw, arc) => {
    if (ctx.routeDistance(p.x, p.z) < site.near - 2 + built.r * 0.4 || !stopsClear(p.x, p.z, built.r, site.clear) || !ctx.isFree(p.x, p.z, built.r * (site.slope > 5 ? 0.7 : 0.9))) return false;
    if (ctx.crossing && Math.abs(ctx.crossing.across(p.x, p.z)) < ctx.crossing.halfWidth + built.r + 1.5) return false;
    const heights = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ctx.heightAt(p.x + x * built.r * 0.75, p.z + z * built.r * 0.75));
    const low = Math.min(...heights), high = Math.max(...heights);
    if (high - low > site.slope || low < -0.45) return false;
    const y = site.slope > 5 ? low + 0.05 : heights[0] * 0.6 + low * 0.4;
    const facing = yaw + (built.flip ? Math.PI : 0);
    put(built.group, p.x, y, p.z, facing, arc);
    for (const live of built.live || []) putLive(live.object, live.step, p.x, y, p.z, facing, live.home);
    ctx.occupy(p.x, p.z, built.r);
    used.add(build);
    return true;
  };
  // Each stop has scenes of its own where the player looks: beyond the runners' lanes on
  // both sides of the road, and out past the lanes' ends.
  const atStops = () => {
    for (const stop of ctx.stops) {
      const name = placeAt(stop.arc);
      const site = SITES[name];
      const flanks = random() < 0.5 ? [-1, 1] : [1, -1];
      for (const [zone, flank] of [['beyond', flanks[0]], ['beyond', flanks[1]], ['aside', flanks[0]], ['aside', flanks[1]]]) {
        const build = deal(name);
        const built = build(d);
        const solid = built.r * 1.3 + 0.8;
        const spots = [];
        if (zone === 'beyond') for (let z = -16.6 - solid; z > -31; z -= 1.5) for (let x = STOP_CLEAR - 1 + built.r * 0.4; x < 17; x += 1.3) spots.push([x, z]);
        else for (let x = 12.4 + solid; x < 24; x += 1.2) for (let z = -5; z > -17; z -= 2) spots.push([x, z]);
        const done = spots.some(([x, z]) => {
          const p = ctx.at(stop.pose, flank * x, z);
          // Scenes look back at whoever stands at the stop.
          return tryScene(build, built, site, p, stop.pose.yaw + Math.atan2(-flank * x, 10 - z), stop.arc - z);
        });
        if (!done) decks[name].unshift(build);
      }
    }
  };
  const scenes = () => {
    atStops();
    let arc = 18;
    let side = random() < 0.5 ? -1 : 1;
    while (arc < last + 44) {
      const name = placeAt(arc);
      const site = SITES[name];
      for (const flank of [side, -side]) {
        const spot = arc + (flank === side ? 0 : site.step * 0.5);
        if (name !== placeAt(spot + 6) || (kitName === 'mountain' && Math.abs(spot - ctx.lateArc) < 14)) continue;
        if (ctx.crossing && Math.abs(spot - ctx.crossing.arc) < ctx.crossing.halfWidth + (kitName === 'forest' ? 17 : 5)) continue;
        const build = deal(name);
        const built = build(d);
        const pose = ctx.poseAtArc(Math.min(spot, ctx.length - 1));
        // Scenes face the road, and a little toward whoever is coming along it.
        const yaw = pose.yaw + flank * -Math.PI / 2 + flank * 0.75;
        let done = false;
        for (let reach = site.near + built.r * 0.3; reach <= site.far && !done; reach += 1.2) done = tryScene(build, built, site, ctx.at(pose, flank * reach, 0), yaw, spot);
        if (!done) decks[name].unshift(build);
      }
      side = -side;
      arc += site.step;
    }
  };

  // 2. Larger things further off, and what crosses over the road.
  const FAR_AND_OVER = {
    meadow() {
      for (let wanted = 26; wanted < last; wanted += 62) {
        const arc = spanArc(wanted, 9.4, 0.5);
        if (arc === null) continue;
        const pose = ctx.poseAtArc(arc);
        const hues = [0xd8452e, 0xf2c14a, 0x3f9a8a, 0xf4ead2, 0x4a78b8];
        const span = groupOf(cyl(WOOD, 0.1, 0.14, 7.6, 6, -9.4, 3.8, 0), cyl(WOOD, 0.1, 0.14, 7.6, 6, 9.4, 3.8, 0), garland(0xf0e2c0, [-9.4, 7.5, 0], [9.4, 7.5, 0], 1.3, 26, (i) => flag(hues[i % 5], 0.5, 0.72)));
        put(span, pose.x, -0.1, pose.z, pose.yaw, arc);
      }
    },
    forest() {
      for (let wanted = 30; wanted < last; wanted += 27) {
        const arc = spanArc(wanted, 10, 1);
        if (arc === null || (ctx.crossing && Math.abs(arc - ctx.crossing.arc) < 16)) continue;
        const pose = ctx.poseAtArc(arc);
        const span = groupOf(garland(0x3a3340, [-10, 7.6, 0], [10, 7.9, 0.5], 1.4, 11, lanternHang(0xffb55a)));
        for (const [x, lean] of [[-10, 0.4], [10, -0.4]]) {
          span.add(beam(0x463946, [x, -0.2, 0], [x + lean, 9.4, 0], 0.55, 7, 0.3), beam(0x463946, [x + lean * 0.8, 6.4, 0], [x + lean * 5, 9.2, -0.6], 0.2, 5, 0.06));
          for (let i = 0; i < 5; i += 1) span.add(lump(0x255752, 1.5 + random() * 0.6, x + lean + (random() - 0.5) * 3, 9.8 + random() * 1.4, (random() - 0.5) * 2.6, 1));
        }
        put(span, pose.x, 0, pose.z, pose.yaw, arc);
        const bird = owl(d);
        const perch = ctx.at(pose, -7.9, 0.3);
        put(bird.body, perch.x, 8.45, perch.z, pose.yaw, arc);
        putLive(bird.eyes, bird.step, perch.x, 8.45, perch.z, pose.yaw);
      }
    },
    mountain() {
      const hues = [0xd8452e, 0xf2c14a, 0x3f9a8a, 0xf4ead2, 0x4a78b8];
      for (let wanted = 27; wanted < ctx.lateArc - 14; wanted += 25) {
        const arc = spanArc(wanted, 15, 0.3, ctx.lateArc - 14);
        if (arc === null) continue;
        const pose = ctx.poseAtArc(arc);
        put(groupOf(garland(0xd9c9a4, [-15, 11.5, 0], [15, 12.5, 2], 2.8, 26, (i) => flag(hues[i % 5], 0.62, 0.7)), beam(WOOD, [-15, 0, 0], [-15, 11.7, 0], 0.16), beam(WOOD, [15, 0, 2], [15, 12.7, 2], 0.16)), pose.x, 0, pose.z, pose.yaw, arc);
      }
      // A waterfall comes down the cliff on each side, at the first free foot of a cliff.
      const cliffAt = (arc, flank) => {
        const pose = ctx.poseAtArc(arc);
        const rise = (reach) => { const p = ctx.at(pose, flank * reach, 0); return ctx.heightAt(p.x, p.z); };
        let top = 12;
        while (top < 40 && rise(top) < 13) top += 0.6;
        if (top >= 40) return null;
        let low = top;
        while (low > 9.5 && rise(low) > 0.5) low -= 0.4;
        const foot = ctx.at(pose, flank * (low - 0.6), 0);
        return top - low < 14 && ctx.isFree(foot.x, foot.z, 1.2) && stopsClear(foot.x, foot.z, 1.4) ? { arc, flank, pose, top, low, foot } : null;
      };
      for (const [from, flank] of [[30, -1], [44, 1]]) {
        let site = null;
        for (let arc = from; arc < ctx.lateArc - 14 && !site; arc += 1.5) site = cliffAt(arc, flank);
        if (!site) continue;
        const { arc, pose, top, low, foot } = site;
        const { soft: foam } = soupsAt(arc);
        const tint = new THREE.Color();
        const rowsDown = 16, across = 6;
        const water = (row, i) => {
          const t = row / rowsDown;
          const p = ctx.at(pose, flank * (low - 0.5 + (top - low + 2) * t), (i / across - 0.5) * (3.6 - t * 1.4) + Math.sin(row * 1.3) * 0.15);
          return new THREE.Vector3(p.x, Math.max(0.05, ctx.heightAt(p.x, p.z)) + 0.55 + (i % 2) * 0.22, p.z);
        };
        for (let row = 0; row < rowsDown; row += 1) for (let i = 0; i < across; i += 1) {
          tint.setHex((i + (row >> 2)) % 3 === 0 ? 0xf4fcfd : i % 2 ? 0x9ed3de : 0xc6e8ee);
          const q = [water(row, i), water(row, i + 1), water(row + 1, i + 1), water(row + 1, i)];
          foam.triangle(q[0], q[1], q[2], tint);
          foam.triangle(q[0], q[2], q[3], tint);
        }
        const fall = groupOf(scaled(cyl(0x7fc0cc, 1, 1, 0.1, 12, 0, 0.12, 0.6), 3, 1, 1.9));
        for (let i = 0; i < 12; i += 1) { const a = i / 12 * TAU; fall.add(scaled(lump(i % 3 ? 0xa3836f : 0x8a6d60, 0.45 + random() * 0.35, Math.cos(a) * 3.1, 0.1, 0.6 + Math.sin(a) * 2), 1.2, 0.8, 1)); }
        for (let i = 0; i < 8; i += 1) fall.add(lump(0xf2fbfc, 0.3 + random() * 0.35, (i - 3.5) * 0.45, 0.25, -0.4 + random() * 0.5, 1));
        put(fall, foot.x, Math.max(-0.1, ctx.heightAt(foot.x, foot.z) - 0.1), foot.z, pose.yaw - flank * Math.PI / 2, arc);
        // Claimed in two small parts, which do not count as solid for runners.
        for (const along of [-1.5, 1.5]) { const p = ctx.at(pose, flank * (low - 0.6), along); ctx.occupy(p.x, p.z, 1.4); }
        const spray = groupOf(...Array.from({ length: 12 }, () => lump(0xffffff, 0.1 + random() * 0.1, (random() - 0.5) * 2.4, random() * 1.4, random())));
        putLive(spray, (s) => { spray.position.y = ((s * 1.3) % 1) * 0.5; spray.scale.setScalar(1 - ((s * 1.3) % 1) * 0.5); }, foot.x, 0.6, foot.z, pose.yaw - flank * Math.PI / 2, [0, 0, 1]);
      }
      // Underground: stalactites, roots of crystal and hanging lanterns.
      if (Number.isFinite(ctx.lateArc)) {
        for (let arc = ctx.lateArc + 8; arc < last + 40; arc += 2.2) {
          const pose = ctx.poseAtArc(Math.min(arc, ctx.length - 1));
          const p = ctx.at(pose, (random() - 0.5) * 20, 0);
          const h = 1.2 + random() * 2.4;
          const shard = groupOf(turned(cone(0x5d4f70, 0.28 + h * 0.13, h, 6, 0, 0, 0), Math.PI, 0, 0), turned(cone(0x5d4f70, 0.25, h * 0.6, 5, 0.6, h * 0.2, 0.2), Math.PI, 0, 0));
          if (random() < 0.3) shard.add(glow(scaled(gem([0x58e6d4, 0xb48cff][Math.floor(random() * 2)], 0.22, -0.5, 0, 0), 1, 2.6, 1)));
          // Its root is sunk into the roof, which rises and falls.
          put(shard, p.x, ctx.roofAt(p.x, p.z) + 0.5 - h * 0.5, p.z, random() * 6, arc);
        }
        for (let arc = ctx.lateArc + 14; arc < last; arc += 11) {
          const pose = ctx.poseAtArc(arc);
          put(garland(0x2c2730, [-8.8, 8.2, 0], [8.8, 8.2, 0], 1.0, 8, lanternHang(0xffa84a)), pose.x, 0, pose.z, pose.yaw, arc);
        }
      }
    },
    winter() {
      // Warm windows along the shore.
      for (let arc = 14; arc < last + 30; arc += 15) {
        const pose = ctx.poseAtArc(arc);
        for (const flank of [-1, 1]) {
          for (let reach = 24; reach < 42; reach += 1.5) {
            const p = ctx.at(pose, flank * reach, random() * 6);
            const y = ctx.heightAt(p.x, p.z);
            if (y < 0.8 || y > 4.5 || !ctx.isFree(p.x, p.z, 2.6) || ctx.arenaDistance(p.x, p.z) < 6) continue;
            put(snowHouse(random), p.x, y + 0.2, p.z, pose.yaw - flank * Math.PI / 2 + flank * 0.6, arc);
            ctx.occupy(p.x, p.z, 2.6);
            break;
          }
        }
      }
      // Arches of ice span the safe line.
      for (let wanted = 50; wanted < last - 8; wanted += 72) {
        const arc = spanArc(wanted, 10.4, 1.9, last - 8);
        if (arc === null) continue;
        const pose = ctx.poseAtArc(arc);
        const arch = new THREE.Group();
        const parts = 14;
        const rim = (i) => { const a = i / parts * Math.PI; return [Math.cos(a) * (10.4 + (i % 2) * 0.35), Math.sin(a) * (9 + (i % 3) * 0.3), (i % 2 - 0.5) * 0.5]; };
        const girth = (i) => 1.75 - Math.sin(i / parts * Math.PI) * 0.95;
        for (let i = 0; i < parts; i += 1) {
          const from = rim(i), to = rim(i + 1);
          arch.add(beam(i % 3 ? ICE : 0xa9def0, from, to, girth(i) * 1.02, 6, girth(i + 1)), lump(i % 2 ? ICE : 0xa9def0, girth(i) * 1.04, ...from));
          if (i > 2 && i < parts - 2) arch.add(scaled(lump(SNOW, girth(i), from[0], from[1] + girth(i) * 0.62, from[2], 1), 1.5, 0.5, 1.05));
          if (i > 1) for (const k of [0, 0.5]) arch.add(turned(cone(0xc4ecf7, 0.16, 0.7 + random() * 1.3, 5, from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - girth(i) - 0.25, from[2]), Math.PI, 0, 0));
        }
        put(arch, pose.x, -0.2, pose.z, pose.yaw, arc);
      }
    },
    sky() {
      // Broken arches over the road.
      for (let wanted = 30; wanted < last - 6; wanted += 38) {
        const arc = spanArc(wanted, 9.8, 1.4, last - 6);
        if (arc === null) continue;
        const pose = ctx.poseAtArc(arc);
        const arch = new THREE.Group();
        for (let i = 0; i <= 14; i += 1) {
          const a = i / 14 * Math.PI;
          const block = turned(box(i % 2 ? MARBLE : 0xa294b8, 1.5, 1.75, 1.3, Math.cos(a) * 9.8, Math.sin(a) * 9.2, 0), 0, 0, a);
          // The crown has come apart and hangs in the air.
          if (i > 7 && i < 12) { block.position.y += 0.6 + random() * 0.7; block.rotation.z += (random() - 0.5) * 0.5; }
          arch.add(block);
          if (i % 2 === 0) arch.add(glow(turned(box(0xca72ea, 0.5, 0.5, 1.4, Math.cos(a) * 9.8, block.position.y, 0), 0, 0, a + 0.78)));
        }
        put(arch, pose.x, -0.4, pose.z, pose.yaw, arc);
      }
      // Star whales swim slow circles off either side of the road.
      for (const [arc, flank] of [[48, 1], [104, -1], [last - 6, 1]]) {
        const pose = ctx.poseAtArc(arc);
        const centre = ctx.at(pose, flank * 20, -44);
        const { body, tail } = starWhale(random);
        const whale = groupOf(firm(body), firm(tail));
        tail.position.set(-5.5, 0.4, 0);
        group.add(whale);
        const phase = random() * 6;
        steps.push((s) => {
          const a = s * 0.07 * flank + phase;
          whale.position.set(centre.x + Math.cos(a) * 15, 15 + Math.sin(s * 0.35 + phase) * 1.6, centre.z + Math.sin(a) * 15);
          whale.rotation.set(0, -a - flank * Math.PI / 2, Math.cos(s * 0.35 + phase) * 0.08, 'YXZ');
          tail.rotation.z = Math.sin(s * 1.1 + phase) * 0.3;
        });
      }
    },
  };

  // 3. Grass, flowers, stones and the rest of the verge. Only low things, so nothing
  // hides a monster coming up from the ground.
  const verge = () => {
    const places = {};
    for (let arc = 2; arc < Math.min(ctx.length, last + 46); arc += 1) {
      const name = placeAt(arc);
      const { count, reach } = VERGES[name];
      places[name] ||= VERGES[name].kinds(random);
      const pose = ctx.poseAtArc(arc);
      for (let i = 0; i < count; i += 1) {
        // Thicker beside the road, where the camera looks down on it; in clumps.
        const out = 3.3 + (reach - 3.3) * random() ** 1.35;
        const p = ctx.at(pose, (random() < 0.5 ? -1 : 1) * out, (random() - 0.5) * 1.6);
        if (Math.sin(p.x * 0.55) + Math.cos(p.z * 0.6 + p.x * 0.2) < -0.35 + (random() - 0.5) * 0.8) continue;
        if (ctx.routeDistance(p.x, p.z) < 3.2 || !ctx.isFree(p.x, p.z, 0.15)) continue;
        const y = ctx.heightAt(p.x, p.z);
        if (y < -0.3 || y > 7) continue;
        let pick = random();
        const [, build] = places[name].find(([share]) => (pick -= share) < 0) || places[name][0];
        const plant = build();
        const turn = random() * TAU;
        // Battery saver grows half as much; the rest stays where it was.
        if (i % 2 && !isDetailed()) continue;
        put(plant, p.x, y - 0.03, p.z, turn, arc);
      }
    }
  };

  // 4. Wings overhead.
  const birds = () => {
    const specs = { meadow: [0xfdf6e8, 7, 13], mountain: [0x4a3430, 4, 17], winter: [0xf6f8fc, 6, 15] }[kitName];
    if (!specs) return;
    const [hex, count, height] = specs;
    for (let i = 0; i < count; i += 1) {
      const wings = new THREE.Group();
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.28, 0, 0, -0.28, 1.15, 0.42, -0.1, 0, 0, -0.28, 0, 0, 0.28, -1.15, 0.42, -0.1], 3));
      wings.add(mesh(geometry, hex, 0, 0, 0, 'soft'), scaled(gem(hex, 0.2, 0, 0, 0.05), 0.6, 0.6, 2.4));
      firm(wings);
      const phase = random() * TAU, r = 14 + random() * 12, arcAt = 30 + (i % 3) * 42;
      const pose = ctx.poseAtArc(arcAt);
      const centre = ctx.at(pose, 0, -22);
      group.add(wings);
      steps.push((s) => {
        const a = s * 0.16 + phase;
        wings.position.set(centre.x + Math.cos(a) * r, height + Math.sin(s * 0.5 + phase) * 1.5, centre.z + Math.sin(a) * r);
        wings.rotation.y = -a;
        wings.scale.y = Math.sin(s * (count === 4 ? 2.2 : 7) + phase) * (count === 4 ? 0.5 : 1) + 0.2;
      });
    }
  };

  // The deck of scenes goes first: it needs the most room.
  if (kitName === 'mountain' || kitName === 'winter') FAR_AND_OVER[kitName]();
  scenes();
  if (kitName !== 'mountain' && kitName !== 'winter') FAR_AND_OVER[kitName]();

  const finish = () => {
    verge();
    birds();
    const centre = new THREE.Vector3();
    for (const soups of chunks.values()) {
      for (const kind of ['paint', 'soft', 'glow']) if (soups[kind].count) group.add(soups[kind].build(mats[kind]));
    }
    SKYLINES[kitName](d, skySoups);
    for (const kind of Object.keys(skySoups)) if (skySoups[kind].count) backdrop.add(skySoups[kind].build(mats[kind]));
    backdrop.traverse((part) => { if (part.isMesh) { part.frustumCulled = false; part.receiveShadow = false; } });
    group.add(backdrop);
    ctx.animate((seconds) => {
      time.value = seconds % 3600;
      for (const step of steps) step(seconds);
      // The skyline keeps its distance: it stays centred on the player, who stands at the
      // world's origin while the stage moves. Underground there is none.
      group.updateWorldMatrix(true, false);
      group.worldToLocal(centre.set(0, 0, 0));
      for (const { mount, step } of lives) {
        mount.visible = (mount.position.x - centre.x) ** 2 + (mount.position.z - centre.z) ** 2 < LIVE_REACH ** 2;
        if (mount.visible) step(seconds);
      }
      backdrop.position.set(centre.x, 0, centre.z);
      backdrop.visible = !(kitName === 'mountain' && ctx.isLate(centre.x, centre.z));
    });
  };
  return { finish };
}

// ── For the ending film (ending-cinematic.js) ───────────────────────────────
// The film borrows the stages' skylines and scenes, each baked into a few meshes on its own.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let shadeSeed = 7;
const endShade = () => { shadeSeed = (shadeSeed * 48271) % 2147483647; return shadeSeed / 2147483647; };
const endInverse = new THREE.Matrix4();
const endLocal = new THREE.Matrix4();
function bake(object, only = null) {
  const soups = { paint: new Soup(), soft: new Soup(0.35), glow: new Soup() };
  object.updateMatrixWorld(true);
  endInverse.copy(object.matrixWorld).invert();
  const parts = [];
  object.traverse((part) => { if (part.isMesh) parts.push(part); });
  for (const part of parts) {
    const kind = only || (part.userData.kind === 'cloth' ? 'soft' : part.userData.kind) || 'paint';
    const soup = soups[kind] || (soups[kind] = new Soup());
    soup.add(part, endLocal.multiplyMatrices(endInverse, part.matrixWorld), new THREE.Matrix4(), endShade);
    part.geometry.dispose();
  }
  const out = new THREE.Group();
  for (const kind of Object.keys(soups)) if (soups[kind].count) out.add(soups[kind].build(mats[kind]));
  return out;
}
export function endingScene(deck, name, seed = 1) {
  const built = DECKS[deck][name]({ random: rng(seed) });
  const group = new THREE.Group();
  group.add(bake(built.group));
  const steps = [];
  for (const live of built.live || []) {
    const mount = new THREE.Group();
    const seat = groupOf(bake(live.object));
    seat.position.set(...(live.home || [0, 0, 0]));
    mount.add(seat);
    group.add(mount);
    // The step moves the original object; mirror its transform onto the baked copy.
    const source = live.object;
    steps.push((s) => { live.step(s); seat.position.copy(source.position).add(new THREE.Vector3(...(live.home || [0, 0, 0]))); seat.rotation.copy(source.rotation); seat.scale.copy(source.scale); });
  }
  if (built.flip) group.rotation.y = Math.PI;
  return { group, r: built.r, update: (s) => { time.value = s; for (const step of steps) step(s); } };
}
export function endingSkyline(kitName, seed = 1) {
  const skySoups = { far: new Soup(), farGlow: new Soup(), starry: new Soup() };
  const backdrop = new THREE.Group();
  const steps = [];
  const d = {
    random: rng(seed),
    skyline: (object, kind, gain = 1) => {
      const soup = skySoups[kind];
      object.updateMatrixWorld(true);
      object.traverse((part) => {
        if (!part.isMesh) return;
        const from = soup.count;
        soup.add(part, new THREE.Matrix4(), part.matrixWorld, endShade);
        if (gain !== 1) for (let i = from * 3; i < soup.count * 3; i += 1) soup.color[i] *= gain;
      });
    },
    skyLive: (mount, step) => {
      const inner = mount.children[0];
      mount.clear();
      const soup = new Soup();
      inner.updateMatrixWorld(true);
      inner.traverse((part) => { if (part.isMesh) soup.add(part, new THREE.Matrix4(), part.matrixWorld, endShade); });
      mount.add(soup.build(mats.afloat));
      backdrop.add(mount);
      steps.push(step);
    },
  };
  SKYLINES[kitName](d, skySoups);
  for (const kind of Object.keys(skySoups)) if (skySoups[kind].count) backdrop.add(skySoups[kind].build(mats[kind]));
  backdrop.traverse((part) => { if (part.isMesh) { part.frustumCulled = false; part.receiveShadow = false; } });
  return { group: backdrop, update: (s) => { for (const step of steps) step(s); } };
}
export function endingTufts(hexes, count, seed, area) {
  const random = rng(seed);
  const group = new THREE.Group();
  for (let i = 0; i < count; i += 1) {
    const [x, z] = area(random);
    const t = random() < 0.25 ? flower(0x4f7a32, [0xffffff, 0xffd84a, 0xff9ac0, 0xb48cff][i % 4], random) : tuft(hexes, random, { blades: 5, height: 0.35 + random() * 0.3 });
    t.position.set(x, 0, z);
    group.add(t);
  }
  return bake(group);
}
