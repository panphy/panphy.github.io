import * as THREE from 'three';
import { radialTexture } from '/assets/three-textures.js';
import { createRig } from './rig.js';
import { createMusic } from './music.js';
import { createSfx } from './sfx.js';

/* Measurement rules
   - The delay before release is a truncated exponential, so the chance of release stays nearly
     constant while waiting and the moment cannot be predicted.
   - Release is drawn in one requestAnimationFrame callback. The next callback's timestamp marks
     the vsync at which that frame reached the display, and is the onset time.
   - The response time is the input event's own timeStamp, on the same clock.
   - Under MIN_RT is a false start, over MAX_RT a lapse, and a stalled frame or hidden page voids
     the attempt. A ball that smashes still yields a valid time if the player responds.
   - No sound effect plays between release and the response, and the background music runs on its
     own clock, so only the visual cue is timed.
   The ball falls in real time at the world's g: d = g t^2 / 2 over DROP_M. */
const MIN_RT = 100;
const MAX_RT = 1000;
const FORE_MIN = 1200;
const FORE_MEAN = 1500;
const FORE_MAX = 6000;
const MAX_FRAME_GAP = 50;
const MAX_STALLS = 8;
const BETWEEN_MS = 1900;
const RESULTS_LOCK_MS = 700;
const DROP_M = 0.5;
const RIG_H = 3.04;
const UNITS_PER_M = RIG_H / DROP_M;
const RIG_TOP = 1.62;
const BALL_R = 0.17;
const BEST_KEY = 'panphy-worldfall-best';
const MUTE_KEY = 'panphy-worldfall-muted';

const USGS = 'USGS Astrogeology';
const WORLDS = [
  { id: 'moon', secret: 'Apollo 15', dot: '#b8b8bc', name: 'Moon', g: 1.62, tilt: 6.7, atm: null,
    fact: 'With no air, a hammer and a feather fall together, as Apollo 15 showed.',
    source: 'Map: NASA Lunar Reconnaissance Orbiter (CGI Moon Kit).' },
  { id: 'mercury', secret: 'Iron heart', dot: '#9a8f86', name: 'Mercury', g: 3.70, tilt: 0.03, atm: null, pole: [.8, [.2, .2, .22]],
    fact: 'Its huge iron core gives this small planet almost the same g as much larger Mars.',
    source: `Map: NASA MESSENGER color mosaic via ${USGS}. Colors are processed, and gaps in the mosaic are blended.` },
  { id: 'mars', secret: 'Hello Mars', dot: '#d0643c', name: 'Mars', g: 3.71, tilt: 25.2, atm: [.85, .5, .32],
    fact: 'You would weigh about 38% of your Earth weight. The dark regions are basaltic rock and sand.',
    source: `Map: NASA Viking color mosaic via ${USGS}.` },
  { id: 'venus', secret: 'Retrograde', dot: '#e9c46a', name: 'Venus', g: 8.87, tilt: 177.4, atm: [1, .78, .42],
    fact: 'Thick clouds hide the ground, so this surface was mapped by radar. Venus also spins backward.',
    source: `Radar view: NASA Magellan via ${USGS}. Color is synthetic.` },
  { id: 'earth', secret: 'Home base', dot: '#3d8bfd', name: 'Earth', g: 9.81, tilt: 23.4, atm: [.4, .65, 1],
    fact: 'g is not quite constant: about 9.78 m/s² at the equator and 9.83 m/s² at the poles.',
    source: 'Map: NASA Blue Marble Next Generation, July, cloud-free.' },
  { id: 'saturn', secret: 'I can float', dot: '#e8d3a2', name: 'Saturn', g: 10.44, tilt: 26.7, atm: [.9, .8, .58], giant: true, rings: true,
    fact: 'Saturn is less dense than water, yet its g near the cloud tops is close to Earth’s.',
    source: `Map: NASA Cassini via ${USGS}. Rings drawn to measured radii.` },
  { id: 'jupiter', secret: 'Big storm', dot: '#d79c6a', name: 'Jupiter', g: 24.79, tilt: 3.1, atm: [.9, .75, .55], giant: true,
    fact: 'The strongest g of any planet. The Great Red Spot is a storm wider than Earth.',
    source: 'Map: NASA Cassini (PIA07782).' },
];
// Each boarding pass carries a real Code 128 barcode of the world's secret, for anyone who scans it.
const CODE128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 '
  + '122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 '
  + '322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 '
  + '112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 '
  + '312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 '
  + '142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 '
  + '421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 '
  + '211412 211214 211232 2331112').split(' ');
const QUIET = 10;

// Bar and space widths, in modules, for text in code set B (printable ASCII).
function code128(text) {
  const values = [104, ...[...text].map((ch) => ch.charCodeAt(0) - 32)];
  const check = values.reduce((sum, value, i) => sum + value * (i || 1), 0) % 103;
  return [...values, check, 106].map((value) => CODE128[value]).join('');
}

function drawBarcode(svg, text) {
  let x = QUIET;
  let path = '';
  [...code128(text)].forEach((width, i) => {
    if (i % 2 === 0) path += `M${x} 0h${width}v1h-${width}z`;
    x += Number(width);
  });
  svg.setAttribute('viewBox', `0 0 ${x + QUIET} 1`);
  // Two whole pixels a module keeps every bar crisp enough to scan.
  svg.style.width = `${(x + QUIET) * 2}px`;
  svg.querySelector('path').setAttribute('d', path);
}

// The menu and results screens show a random world.
const randomWorldIndex = () => Math.floor(Math.random() * WORLDS.length);

const $ = (id) => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (value) => `${Math.round(value)} ms`;
const fallMs = (g) => Math.sqrt(2 * DROP_M / g) * 1000;
const fallenCm = (g, t) => Math.min(DROP_M, .5 * g * (t / 1000) ** 2) * 100;

function store(action, key, value) {
  try {
    if (action === 'get') return localStorage.getItem(key);
    if (action === 'set') localStorage.setItem(key, value);
    if (action === 'remove') localStorage.removeItem(key);
  } catch { /* Storage can be unavailable; the game still works. */ }
  return null;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function foreperiod() {
  const span = FORE_MAX - FORE_MIN;
  return FORE_MIN - FORE_MEAN * Math.log(1 - Math.random() * (1 - Math.exp(-span / FORE_MEAN)));
}

const game = {
  state: 'menu', index: 0, results: [], falseStarts: 0, goAt: 0, goFrame: 0, onset: null, nextAt: 0,
  resultsAt: 0, lastFrame: 0, stalls: 0, smashed: false, advance: false, choice: false, slowStreak: 0, token: 0,
  muted: store('get', MUTE_KEY) === '1', best: Number(store('get', BEST_KEY)) || null,
};
const world = () => WORLDS[game.index];

/* ---------- Sound: effects only ever follow the response ---------- */
let audio = null;
const music = createMusic();
const sfx = createSfx();
function unlockAudio() {
  if (game.muted) return;
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    sfx.attach(audio);
  }
  // Safari has a third state, 'interrupted', after a call.
  if (audio.state !== 'running') audio.resume().then(() => { if (!game.muted) music.start(audio); });
  else music.start(audio);
}
const playSfx = (name, value) => { if (!game.muted && audio) sfx[name](value); };

/* ---------- Scene ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
} catch {
  $('menu').querySelector('p').textContent = 'This game needs WebGL, which is unavailable here.';
  $('startBtn').disabled = true;
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03040a);
const camera = new THREE.PerspectiveCamera(40, 1, .1, 140);
const SUN = new THREE.Vector3(-.72, .46, .52).normalize();
scene.add(new THREE.AmbientLight(0x8fa0c8, .55));
const sunLight = new THREE.DirectionalLight(0xffffff, 2.4);
sunLight.position.copy(SUN).multiplyScalar(10);
scene.add(sunLight);

const glowTex = radialTexture(THREE, 128, [[0, 1], [.5, .55], [.72, .16], [1, 0]]);
const dotTex = radialTexture(THREE, 32, [[0, 1], [.5, .8], [1, 0]]);
const additive = { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true };

function pointCloud(count, fill, size) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) fill(i, positions, colors);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size, map: dotTex, vertexColors: true, ...additive }));
}

scene.add(pointCloud(1600, (i, p, c) => {
  const r = 45 + Math.random() * 45;
  const a = Math.random() * Math.PI * 2;
  const z = Math.random() * 2 - 1;
  const s = Math.sqrt(1 - z * z);
  p.set([r * s * Math.cos(a), r * s * Math.sin(a), r * z - 20], i * 3);
  const b = .3 + Math.random() ** 3 * .7;
  c.set([b, b * .95, b], i * 3);
}, .3));

/* Planet */
const planet = new THREE.Group();
scene.add(planet);
const spinner = new THREE.Group();
planet.add(spinner);

const planetMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uMap: { value: null }, uSun: { value: SUN }, uAtm: { value: new THREE.Vector3() },
    uPoleStart: { value: 2 }, uPole: { value: new THREE.Vector3() }, uFade: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
    void main() {
      vUv = uv;
      vNormal = normalize(mat3(modelMatrix) * normal);
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vView = normalize(cameraPosition - worldPos.xyz);
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }`,
  fragmentShader: `
    uniform sampler2D uMap; uniform vec3 uSun; uniform vec3 uAtm; uniform float uPoleStart; uniform vec3 uPole; uniform float uFade;
    varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
    float noData(vec2 uv) {
      float level = dot(texture2D(uMap, uv, -1.0).rgb, vec3(.333));
      return max(step(.9, level), step(level, .006));
    }
    void main() {
      vec3 albedo = texture2D(uMap, vUv).rgb;
      if (uPoleStart < 1.0) {
        // Only true no-data pixels (near pure white or black) and their JPEG fringe are filled.
        float gap = noData(vUv);
        vec2 step = vec2(3.0 / 2048.0, 3.0 / 1024.0);
        for (int i = 0; i < 8; i++) {
          float a = float(i) * .7854;
          gap = max(gap, noData(vUv + step * vec2(cos(a), sin(a))));
        }
        albedo = mix(albedo, uPole, gap);
      }
      float polar = (.5 - vUv.y) * 2.0;
      albedo = mix(albedo, uPole, smoothstep(uPoleStart, uPoleStart + .07, polar));
      vec3 n = normalize(vNormal);
      float sun = dot(n, uSun);
      float day = smoothstep(-.06, .3, sun);
      vec3 color = albedo * (.012 + day * (.45 + .75 * max(sun, 0.0)));
      float rim = pow(1.0 - max(dot(n, normalize(vView)), 0.0), 3.2);
      color += uAtm * rim * smoothstep(-.25, .35, sun) * .62;
      gl_FragColor = vec4(color * uFade, 1.0);
      #include <colorspace_fragment>
    }`,
});
const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), planetMaterial);
spinner.add(globe);

const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, opacity: 0, ...additive }));
halo.scale.setScalar(2.62);
halo.renderOrder = -1;
planet.add(halo);

/* Saturn's rings, in units of Saturn's equatorial radius (C, B, Cassini Division, A). */
const ringMaterial = new THREE.ShaderMaterial({
  uniforms: { uSun: { value: SUN }, uCenter: { value: new THREE.Vector3() }, uRadius: { value: 1 }, uFade: { value: 0 } },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: `
    varying float vR; varying vec3 vWorld;
    void main() {
      vR = length(position.xy);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `
    uniform vec3 uSun; uniform vec3 uCenter; uniform float uRadius; uniform float uFade;
    varying float vR; varying vec3 vWorld;
    float band(float r, float a, float b) { return smoothstep(a - .006, a + .006, r) * (1.0 - smoothstep(b - .006, b + .006, r)); }
    void main() {
      float fine = .78 + .22 * sin(vR * 190.0) * sin(vR * 67.0 + 1.3);
      float alpha = band(vR, 1.239, 1.527) * .2 + band(vR, 1.527, 1.951) * .92 * fine + band(vR, 1.951, 2.027) * .05 + band(vR, 2.027, 2.269) * .62 * fine;
      vec3 p = vWorld - uCenter;
      float along = dot(p, uSun);
      float shadow = along < 0.0 ? smoothstep(uRadius * .97, uRadius * 1.03, length(p - along * uSun)) : 1.0;
      vec3 color = vec3(.86, .77, .62) * (.05 + .95 * shadow);
      gl_FragColor = vec4(color * uFade, alpha * uFade);
      #include <colorspace_fragment>
    }`,
});
const rings = new THREE.Mesh(new THREE.RingGeometry(1.22, 2.29, 160, 1), ringMaterial);
rings.rotation.x = -Math.PI / 2;
// Hidden until applyWorld() has a map, tilt and layout for the first world.
rings.visible = false;
spinner.add(rings);

/* Experiment rig */
const apparatus = createRig({ renderer, scene, height: RIG_H, top: RIG_TOP, ballRadius: BALL_R });
const { group: rig, ball, floorY: FLOOR_Y, clampY: CLAMP_Y } = apparatus;

// The smash: fine spray, heavier red chunks, a flash at the impact and a shock ring across the base.
const SHARDS = 260;
const CHUNKS = 44;
const debris = [[SHARDS, .075], [CHUNKS, .17]].map(([count, size]) => {
  const cloud = pointCloud(count, () => {}, size);
  cloud.visible = false;
  cloud.material.opacity = 0;
  rig.add(cloud);
  return { cloud, count, vel: new Float32Array(count * 3) };
});
const impactFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc58a, ...additive }));
impactFlash.visible = false;
rig.add(impactFlash);
const shockRing = new THREE.Mesh(
  new THREE.RingGeometry(.86, 1, 72),
  new THREE.MeshBasicMaterial({ color: 0xff9a5c, side: THREE.DoubleSide, ...additive }),
);
shockRing.rotation.x = -Math.PI / 2;
shockRing.visible = false;
rig.add(shockRing);
// Highest and lowest points of the apparatus, in rig coordinates, so layout() can keep it clear of the HUD
// and on the screen.
const { max: { y: RIG_TIP_Y }, min: { y: RIG_BASE_Y } } = new THREE.Box3().setFromObject(rig);
const HUD_GAP_PX = 32;
const BASE_GAP_PX = 8;
// #hud's own offset below the top strip (game.css).
const HUD_TOP_PX = 8;

const fx = { shard: 0, flash: 0, wave: 0, shake: 0, fade: 0, ring: 0, ready: false };
const textures = new Map();
const loader = new THREE.TextureLoader();

function plainTexture(item) {
  const color = parseInt(item.dot.slice(1), 16);
  const texture = new THREE.DataTexture(new Uint8Array([color >> 16, (color >> 8) & 255, color & 255, 255]), 1, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function loadWorldTexture(item) {
  if (!textures.has(item.id)) {
    textures.set(item.id, loader.loadAsync(`worldfall/maps/${item.id}.webp`).then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return texture;
    }, () => {
      // Without its map a world is a plain globe, so the tour goes on; the map is asked for again next time.
      textures.delete(item.id);
      return plainTexture(item);
    }));
  }
  return textures.get(item.id);
}

async function applyWorld(index) {
  const token = ++game.token;
  const item = WORLDS[index];
  const texture = await loadWorldTexture(item);
  if (token !== game.token) return false;
  renderer.initTexture(texture);
  planetMaterial.uniforms.uMap.value = texture;
  // Keep only the current and next maps on the GPU so phones do not run out of memory.
  const keep = new Set([item.id, WORLDS[index + 1]?.id]);
  textures.forEach((pending, id) => {
    if (keep.has(id)) return;
    textures.delete(id);
    pending.then((old) => old.dispose());
  });
  planetMaterial.uniforms.uAtm.value.set(...(item.atm || [0, 0, 0]));
  planetMaterial.uniforms.uPoleStart.value = item.pole ? item.pole[0] : 2;
  if (item.pole) planetMaterial.uniforms.uPole.value.set(...item.pole[1]);
  halo.material.opacity = item.atm ? .3 : 0;
  if (item.atm) halo.material.color.setRGB(...item.atm, THREE.SRGBColorSpace);
  planet.rotation.set(0, 0, THREE.MathUtils.degToRad(-item.tilt));
  spinner.rotation.y = Math.random() * Math.PI * 2;
  rings.visible = Boolean(item.rings);
  fx.fade = 0;
  fx.ready = true;
  layout();
  return true;
}

function layout() {
  const w = innerWidth;
  const h = innerHeight;
  const aspect = w / h;
  const wide = aspect > 1.2;
  renderer.setSize(w, h, false);
  camera.aspect = aspect;
  camera.position.set(0, 0, Math.max(7.2, 3 / aspect));
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  rig.position.x = wide ? -Math.min(2.55, 2.15 * aspect - 1.35) : 0;
  // Lower the stand until its tip sits a little below the world name and g readout,
  // then center the card between the top of the screen and the tip.
  const pxPerUnit = h / (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const hudLeft = $('hudLeft');
  hudLeft.style.transform = '';
  const card = hudLeft.getBoundingClientRect();
  // Where that would push its base off a short screen, the whole stand shrinks to fit.
  const roomPx = h - card.bottom - HUD_GAP_PX - BASE_GAP_PX;
  const scale = Math.min(1, Math.max(.4, roomPx / ((RIG_TIP_Y - RIG_BASE_Y) * pxPerUnit)));
  rig.scale.setScalar(scale);
  rig.position.y = Math.min(0, (h / 2 - card.bottom - HUD_GAP_PX) / pxPerUnit - RIG_TIP_Y * scale);
  const tipY = h / 2 - (rig.position.y + RIG_TIP_Y * scale) * pxPerUnit;
  const drop = Math.max(0, (tipY - card.bottom - HUD_TOP_PX) / 2);
  if (drop) hudLeft.style.transform = `translateY(${drop}px)`;
  const item = WORLDS[game.index];
  const radius = item?.rings ? (wide ? 3.1 : 1.45) : (wide ? 5 : 4.1);
  planet.scale.setScalar(radius);
  if (item?.rings) planet.position.set(wide ? 1.2 : .25, wide ? 0 : -1.5, -7);
  else planet.position.set(wide ? .6 : 1.3, wide ? -.5 : -2.5, -7);
  planet.updateMatrixWorld(true);
  ringMaterial.uniforms.uCenter.value.copy(planet.position);
  ringMaterial.uniforms.uRadius.value = radius;
}
addEventListener('resize', layout);
addEventListener('resize', () => drawPips());
document.fonts?.ready.then(layout);

function resetRig() {
  ball.visible = true;
  ball.position.set(0, CLAMP_Y, 0);
  apparatus.reset();
  clearDebris();
  game.smashed = false;
}

function releaseClamp() {
  apparatus.release();
}

function setBall(t) {
  const d = Math.min(DROP_M, .5 * world().g * (t / 1000) ** 2);
  ball.position.y = CLAMP_Y - d * UNITS_PER_M;
}

function clearDebris() {
  fx.shard = 0;
  fx.flash = 0;
  fx.wave = 0;
  debris.forEach(({ cloud }) => { cloud.visible = false; });
  impactFlash.visible = false;
  shockRing.visible = false;
}

function burstShards() {
  game.smashed = true;
  ball.visible = false;
  debris.forEach(({ cloud, count, vel }, heavy) => {
    const position = cloud.geometry.attributes.position;
    const colors = cloud.geometry.attributes.color;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const speed = heavy ? .4 + Math.random() * 1.6 : .8 + Math.random() * 3.4;
      const up = heavy ? .6 + Math.random() * 2.2 : .8 + Math.random() * 4;
      position.setXYZ(i, Math.random() * .12 - .06, FLOOR_Y + .05, Math.random() * .12 - .06);
      vel.set([Math.cos(a) * speed, up, Math.sin(a) * speed * .6], i * 3);
      const b = .65 + Math.random() * .35;
      if (heavy) colors.setXYZ(i, b * .78, b * .1, b * .06);
      else colors.setXYZ(i, b, b * (.28 + Math.random() * .34), b * .16);
    }
    position.needsUpdate = true;
    colors.needsUpdate = true;
    cloud.visible = true;
    cloud.material.opacity = 1;
  });
  impactFlash.position.set(0, FLOOR_Y + .12, .15);
  shockRing.position.set(0, FLOOR_Y + .004, 0);
  impactFlash.visible = true;
  shockRing.visible = true;
  fx.shard = 1;
  fx.flash = 1;
  fx.wave = 1;
  fx.shake = reducedMotion ? 0 : .17;
  if (!reducedMotion) {
    const flash = $('smashFlash');
    flash.classList.remove('on');
    void flash.offsetWidth;
    flash.classList.add('on');
  }
}

function updateScene(dt) {
  if (!reducedMotion) spinner.rotation.y += dt * .035;
  if (fx.ready) fx.fade = Math.min(1, fx.fade + dt * 2.4);
  planetMaterial.uniforms.uFade.value = fx.fade;
  ringMaterial.uniforms.uFade.value = fx.fade;

  if (fx.shard > 0) {
    fx.shard = Math.max(0, fx.shard - dt * .55);
    const gravity = world().g * UNITS_PER_M * .22;
    debris.forEach(({ cloud, count, vel }) => {
      const p = cloud.geometry.attributes.position.array;
      for (let i = 0; i < count; i += 1) {
        const j = i * 3;
        vel[j + 1] -= gravity * dt;
        p[j] += vel[j] * dt;
        p[j + 1] += vel[j + 1] * dt;
        p[j + 2] += vel[j + 2] * dt;
        if (p[j + 1] < FLOOR_Y + .01) {
          p[j + 1] = FLOOR_Y + .01;
          vel[j + 1] *= -.32;
          vel[j] *= .6;
        }
      }
      cloud.geometry.attributes.position.needsUpdate = true;
      cloud.material.opacity = Math.min(1, fx.shard * 2);
      cloud.visible = fx.shard > 0;
    });
  }
  if (fx.flash > 0) {
    fx.flash = Math.max(0, fx.flash - dt * 3);
    impactFlash.material.opacity = fx.flash;
    impactFlash.scale.setScalar(.5 + (1 - fx.flash) * 2.6);
    impactFlash.visible = fx.flash > 0;
  }
  if (fx.wave > 0) {
    fx.wave = Math.max(0, fx.wave - dt * 1.9);
    shockRing.material.opacity = fx.wave * .9;
    shockRing.scale.setScalar(.15 + (1 - fx.wave) ** .6 * 1.05);
    shockRing.visible = fx.wave > 0;
  }

  apparatus.sync();

  if (fx.shake > .001) {
    camera.position.x = (Math.random() - .5) * fx.shake;
    camera.position.y = (Math.random() - .5) * fx.shake;
    fx.shake *= Math.exp(-dt * 7);
  } else {
    camera.position.x = 0;
    camera.position.y = 0;
  }
}

/* ---------- Results stamps ---------- */
const STAMP_INKS = ['teal', 'blue', 'plum', 'ochre'];
// Outlines in a 100-unit box, drawn twice (outer and inset) for a double-ruled stamp.
const scallop = Array.from({ length: 121 }, (_, i) => {
  const a = (i / 120) * Math.PI * 2;
  const r = 44 + 3 * Math.cos(a * 15);
  return `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
}).join('') + 'Z';
const STAMP_SHAPES = [
  '<rect x="3" y="3" width="94" height="94" rx="14"/>',
  '<circle cx="50" cy="50" r="47"/>',
  '<path d="M31 3h38l28 28v38L69 97H31L3 69V31z"/>',
  `<path d="${scallop}"/>`,
];

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const stampOutline = (shape) => '<svg class="stampOutline" viewBox="0 0 100 100" aria-hidden="true">'
  + `<g>${shape}</g><g transform="translate(50 50) scale(.86) translate(-50 -50)">${shape}</g></svg>`;

/* ---------- Game flow ---------- */
/* Little illustrated worlds for the route maps, drawn in a 40-unit box centered on the world. */
const WORLD_ART = {
  moon: '<circle cx="-6" cy="-5" r="4.5" fill="#97979e"/><circle cx="7" cy="4" r="3.6" fill="#97979e"/>'
    + '<circle cx="-3" cy="9.5" r="2.6" fill="#a2a2a8"/><circle cx="8" cy="-9" r="2" fill="#a2a2a8"/>',
  mercury: '<circle cx="-7" cy="-3" r="3.2" fill="#80766e"/><circle cx="5" cy="-8" r="2.4" fill="#80766e"/>'
    + '<circle cx="6" cy="6" r="3.6" fill="#857b73"/><circle cx="-2" cy="10" r="2" fill="#80766e"/><circle cx="-11" cy="7" r="1.6" fill="#857b73"/>',
  mars: '<ellipse cx="0" cy="-16.5" rx="10" ry="5" fill="#f6efe6"/>'
    + '<path d="M-11 2C-6-2 2 1 1 5S-7 10-11 2Z" fill="#a8452a" opacity=".75"/><path d="M6-5C10-7 15-3 12 0S6-1 6-5Z" fill="#a8452a" opacity=".75"/>',
  venus: '<path d="M-20-7C-10-11 0-3 20-8" stroke="#f7e2a8" stroke-width="4.5" fill="none"/>'
    + '<path d="M-20 3C-8-1 4 8 20 2" stroke="#cf9f40" stroke-width="3.5" fill="none"/><path d="M-20 12C-6 9 6 15 20 11" stroke="#f7e2a8" stroke-width="3" fill="none"/>',
  earth: '<path d="M-12-8C-6-14 2-12 1-6S-6 0-5 5-10 9-13 4-15-5-12-8Z" fill="#43a047"/>'
    + '<path d="M6 2C11 0 15 4 13 9S6 12 5 8 4 3 6 2Z" fill="#43a047"/><path d="M4-14C8-15 12-12 10-9S5-9 4-14Z" fill="#43a047"/>'
    + '<path d="M-14 11C-8 13-2 12 2 14M3-3C7-4 11-2 15-3" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".85"/>',
  saturn: '<rect x="-20" y="-9" width="40" height="3.5" fill="#d2b67a"/><rect x="-20" y="4" width="40" height="3" fill="#d2b67a"/>',
  jupiter: '<rect x="-20" y="-12" width="40" height="3.5" fill="#b97d4e"/><rect x="-20" y="-4" width="40" height="4" fill="#ecc9a0"/>'
    + '<rect x="-20" y="3" width="40" height="3.5" fill="#b97d4e"/><rect x="-20" y="11" width="40" height="3" fill="#c48a5a"/>'
    + '<ellipse cx="6" cy="7.5" rx="5.5" ry="3.2" fill="#b5452a" stroke="#8a2f1a" stroke-width="1"/>',
};
// Saturn's rings: broad, flat bands (the bright B ring, the Cassini gap, the darker A ring), tilted
// and well clear of the world. The whole set sits behind the world; the near half is drawn again in front.
const ellipse = (rx, k = .36) => `M${-rx} 0a${rx} ${rx * k} 0 1 0 ${2 * rx} 0a${rx} ${rx * k} 0 1 0 ${-2 * rx} 0Z`;
const RINGS = `<path d="${ellipse(28)}${ellipse(22.5)}" fill="#dcc48e" fill-rule="evenodd"/>`
  + `<path d="${ellipse(25.5)}${ellipse(24.5)}" fill="#ecdcb0" fill-rule="evenodd"/>`
  + `<path d="${ellipse(33)}${ellipse(29)}" fill="#b8955e" fill-rule="evenodd"/>`
  + `<path d="${ellipse(33)}${ellipse(22.5)}" fill="none" stroke="#1c2541" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
const ringSet = (clip, front) => `<g transform="rotate(-18)">${front ? `<clipPath id="${clip}"><rect x="-40" y="0" width="80" height="20"/></clipPath>` : ''}`
  + `<g${front ? ` clip-path="url(#${clip})"` : ''}>${RINGS}</g></g>`;
let artCount = 0;
function worldArt(item, size) {
  const px = 40 / size;
  artCount += 1;
  const clip = `worldClip${artCount}`;
  const ringed = item.id === 'saturn';
  return `<svg viewBox="-20 -20 40 40" aria-hidden="true"><circle class="status" r="${20 + 1.5 * px}" stroke-width="${3 * px}"/>`
    + `${ringed ? ringSet(`${clip}b`, false) : ''}`
    + `<clipPath id="${clip}"><circle r="18"/></clipPath>`
    + `<g clip-path="url(#${clip})"><circle r="18" fill="${item.dot}"/>${WORLD_ART[item.id] || ''}</g>`
    + '<path d="M-12.5-7.5A14 14 0 0 1-3-14" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".45"/>'
    + `<circle r="18" fill="none" stroke="#1c2541" stroke-width="${2 * px}"/>`
    + `${ringed ? ringSet(`${clip}f`, true) : ''}</svg>`;
}
const routeStop = (list, item, i) => {
  const stop = $(list).appendChild(document.createElement('li'));
  stop.style.setProperty('--size', `${14 + i * 2.6}px`);
  stop.innerHTML = worldArt(item, 14 + i * 2.6);
  return stop;
};
const pips = WORLDS.map((item, i) => routeStop('pips', item, i));
WORLDS.forEach((item, i) => routeStop('menuRoute', item, i));

function setState(state) {
  game.state = state;
  document.body.dataset.state = state;
  rig.visible = state !== 'menu' && state !== 'results';
}

// The stamp and slip shown after an attempt. They only ever appear after the response.
function showReadout(stamp, { kind = 'bad', sub = '', fields = [], note = '', next = '', leave = false } = {}) {
  const readout = $('readout');
  readout.className = stamp ? kind : 'blank';
  $('stampText').textContent = stamp;
  $('stampSub').textContent = sub;
  $('slipFields').replaceChildren(...fields.map(([label, value, tone]) => {
    const field = document.createElement('div');
    const term = field.appendChild(document.createElement('dt'));
    const detail = field.appendChild(document.createElement('dd'));
    term.textContent = label;
    detail.textContent = value;
    if (tone) detail.className = tone;
    return field;
  }));
  $('slipNote').textContent = note;
  // After a recorded world, the player moves on with this button. It arms after RESULTS_LOCK_MS
  // so a second tap on the catch cannot skip the result.
  $('nextBtn').hidden = !next;
  $('nextBtn').disabled = true;
  $('nextLabel').textContent = next;
  $('leaveBtn').hidden = !leave;
  $('leaveBtn').disabled = true;
  // Restart the stamp animation for each new stamp.
  void readout.offsetWidth;
  if (stamp) readout.classList.add('stamped');
}

const flightCode = (index) => `WF-0${index + 1}`;
const stampSub = () => `${world().name} · ${flightCode(game.index)}`;

function drawPips() {
  pips.forEach((pip, i) => {
    const result = game.results[i];
    const current = i === game.index && game.state !== 'results';
    pip.className = result ? (result.caught ? 'caught' : 'smashed') : current ? 'current' : '';
    pip.setAttribute('aria-label', `${WORLDS[i].name}${result ? (result.caught ? ', caught' : ', smashed') : ''}`);
  });
  // The solid line runs from the first stop's center to the reached stop's; stops differ in size.
  const reached = pips[game.state === 'results' ? WORLDS.length - 1 : Math.min(game.index, WORLDS.length - 1)];
  const start = pips[0].offsetLeft + pips[0].offsetWidth / 2;
  $('pips').style.setProperty('--reach', `${reached.offsetLeft + reached.offsetWidth / 2 - start}px`);
}

function drawBest() {
  $('menuBest').hidden = !game.best;
  if (game.best) $('menuBestValue').textContent = ms(game.best);
}

function drawTag() {
  const item = world();
  $('worldTag').innerHTML = `<span><b>${item.name}</b><i>g</i> = <span class="g">${item.g.toFixed(2)}&nbsp;m/s²</span></span>`
    + `<span class="count">${game.index + 1}/${WORLDS.length}</span>`;
}

async function showIntro() {
  resetRig();
  game.slowStreak = 0;
  const item = world();
  $('readyBtn').disabled = true;
  $('introName').textContent = item.name;
  $('introCode').textContent = flightCode(game.index);
  drawBarcode($('introBarcode'), item.secret);
  $('introG').innerHTML = `${item.g.toFixed(2)}<small> m/s²</small>`;
  $('introFall').innerHTML = `${Math.round(fallMs(item.g))}<small> ms</small>`;
  $('introFact').textContent = item.fact;
  $('introSource').textContent = item.source;
  drawTag();
  setState('intro');
  drawPips();
  const applied = await applyWorld(game.index);
  if (applied && game.state === 'intro') {
    $('readyBtn').disabled = false;
    if (WORLDS[game.index + 1]) loadWorldTexture(WORLDS[game.index + 1]);
  }
}

function beginRun() {
  unlockAudio();
  document.activeElement?.blur?.();
  game.index = 0;
  game.results = [];
  game.falseStarts = 0;
  showIntro();
}

function beginAttempt() {
  if ($('readyBtn').disabled && game.state === 'intro') return;
  unlockAudio();
  document.activeElement?.blur?.();
  resetRig();
  game.onset = null;
  game.stalls = 0;
  game.goAt = performance.now() + foreperiod();
  showReadout('');
  setState('wait');
}

function retryAfter(stamp, note) {
  resetAfterVoid();
  showReadout(stamp, { sub: stampSub(), note });
  game.advance = false;
  game.choice = false;
  game.nextAt = performance.now() + BETWEEN_MS;
  setState('between');
}

function resetAfterVoid() {
  clearDebris();
}

// A second slow attempt in a row on one world stops the automatic retry: the player tries again or leaves.
function tooSlow() {
  game.slowStreak += 1;
  if (game.slowStreak < 2) {
    retryAfter('Too slow', 'Over a second. Same world again.');
    return;
  }
  resetAfterVoid();
  showReadout('Too slow', { sub: stampSub(), note: 'Over a second again.', next: 'Try again', leave: true });
  game.advance = false;
  game.choice = true;
  game.nextAt = performance.now() + RESULTS_LOCK_MS;
  setState('between');
}

function falseStart() {
  game.falseStarts += 1;
  playSfx('falseStart');
  fx.shake = reducedMotion ? 0 : .05;
  retryAfter('Too soon', 'Wait for the release.');
}

function recordResult(rt) {
  const item = world();
  const limit = fallMs(item.g);
  const caught = rt < limit;
  game.results[game.index] = { rt, caught, cm: fallenCm(item.g, rt) };
  game.slowStreak = 0;
  game.choice = false;
  if (caught) {
    if (game.smashed) {
      game.smashed = false;
      clearDebris();
      ball.visible = true;
    }
    setBall(rt);
    apparatus.mark();
    playSfx('catch', rt);
    showReadout('Caught', {
      kind: 'caught',
      sub: stampSub(),
      fields: [['Your time', ms(rt), 'good'], ['Fell', `${fallenCm(item.g, rt).toFixed(1)} cm`]],
      note: `${Math.max(1, Math.round(limit - rt))} ms to spare.`,
      next: nextLabel(),
    });
  } else {
    if (!game.smashed) burstShards();
    playSfx('smash', item.g);
    showReadout('Smashed', {
      sub: stampSub(),
      fields: [['Your time', ms(rt), 'bad'], ['Ball hit floor at', ms(limit)]],
      note: `${Math.max(1, Math.round(rt - limit))} ms too slow.`,
      next: nextLabel(),
    });
  }
  drawPips();
  game.advance = true;
  game.nextAt = performance.now() + RESULTS_LOCK_MS;
  setState('between');
}

const nextLabel = () => (WORLDS[game.index + 1] ? `Next: ${WORLDS[game.index + 1].name}` : 'Mission log');

function nextWorld() {
  if (game.state !== 'between' || $('nextBtn').disabled) return;
  if (game.choice) {
    game.choice = false;
    beginAttempt();
    return;
  }
  if (!game.advance) return;
  showReadout('');
  if (game.index >= WORLDS.length - 1) {
    finishRun();
  } else {
    game.index += 1;
    showIntro();
  }
}

function finishRun() {
  const times = game.results.map((result) => result.rt);
  const result = median(times);
  const caught = game.results.filter((item) => item.caught).length;
  const isBest = !game.best || result < game.best;
  if (isBest) {
    game.best = result;
    store('set', BEST_KEY, String(result));
  }
  drawBest();
  $('resultTitle').textContent = isBest ? 'New best!' : 'Tour complete';
  $('median').textContent = ms(result);
  // Stamps take a random shape and ink each run; each appears at most twice, and red is kept for smashes.
  const shapes = shuffle([...STAMP_SHAPES, ...STAMP_SHAPES]);
  const inks = shuffle([...STAMP_INKS, ...STAMP_INKS]);
  $('stamps').replaceChildren(...WORLDS.map((item, i) => {
    const entry = game.results[i];
    const stamp = document.createElement('li');
    if (!entry.caught) stamp.className = 'smashed';
    else stamp.style.setProperty('--stamp', `var(--wf-ink-${inks[i]})`);
    stamp.style.setProperty('--tilt', `${Math.round(Math.random() * 22 - 11)}deg`);
    stamp.insertAdjacentHTML('afterbegin', stampOutline(shapes[i]));
    const name = document.createElement('b');
    const time = document.createElement('span');
    const detail = document.createElement('small');
    name.textContent = item.name;
    time.textContent = ms(entry.rt);
    detail.textContent = entry.caught ? `${entry.cm.toFixed(1)}\u00a0cm` : 'Smashed';
    stamp.append(name, time, detail);
    return stamp;
  }), Object.assign(document.createElement('li'), {
    className: 'tally',
    innerHTML: `<span>${caught}/${WORLDS.length}</span><small>CAUGHT</small>`,
  }));
  $('resultExtra').innerHTML = `<span>False starts ${game.falseStarts}</span><span>Best ${ms(game.best)}</span>`;
  game.resultsAt = performance.now();
  game.index = randomWorldIndex();
  applyWorld(game.index);
  resetRig();
  setState('results');
  drawPips();
}

function quit() {
  game.choice = false;
  game.slowStreak = 0;
  game.index = randomWorldIndex();
  game.results = [];
  resetRig();
  drawPips();
  showReadout('');
  setState('menu');
  applyWorld(game.index);
}

function pauseAttempt() {
  if (game.state !== 'wait' && game.state !== 'go') return;
  resetRig();
  showReadout('Paused', { kind: 'paused', note: 'Tap to continue.' });
  setState('paused');
}

function respond(event) {
  if (game.state === 'paused') {
    beginAttempt();
  } else if (game.state === 'wait') {
    falseStart();
  } else if (game.state === 'go') {
    const t = event.timeStamp;
    if (game.onset === null) {
      if (t - game.goFrame > MAX_FRAME_GAP) retryAfter('Stutter', 'The screen skipped a frame. Same world again.');
      else falseStart();
      return;
    }
    const rt = t - game.onset;
    if (rt < MIN_RT) falseStart();
    else if (rt > MAX_RT) tooSlow();
    else recordResult(rt);
  }
}

function frame(ts) {
  requestAnimationFrame(frame);
  const gap = ts - game.lastFrame;
  game.lastFrame = ts;

  if (game.state === 'wait' && ts >= game.goAt) {
    if (gap > MAX_FRAME_GAP) {
      game.stalls += 1;
      game.goAt = ts + 300;
      if (game.stalls >= MAX_STALLS) {
        showReadout('Screen too slow', { kind: 'paused', note: 'Close other apps, then tap.' });
        setState('paused');
      }
    } else {
      releaseClamp();
      game.goFrame = ts;
      game.onset = null;
      setState('go');
    }
  } else if (game.state === 'go') {
    if (game.onset === null) {
      if (gap > MAX_FRAME_GAP) retryAfter('Stutter', 'The screen skipped a frame. Same world again.');
      else game.onset = ts;
    } else {
      const elapsed = ts - game.onset;
      if (elapsed > MAX_RT) {
        tooSlow();
      } else {
        if (!game.smashed) setBall(elapsed);
        if (!game.smashed && elapsed >= fallMs(world().g)) burstShards();
      }
    }
  } else if (game.state === 'between' && ts >= game.nextAt) {
    if (!game.advance && !game.choice) beginAttempt();
    else {
      $('nextBtn').disabled = false;
      $('leaveBtn').disabled = false;
    }
    game.nextAt = Infinity;
  }

  updateScene(Math.min(gap / 1000, .05) || 0);
  renderer.render(scene, camera);
}

// Worldfall is always a night scene, so the browser bar stays dark in either site theme.
const keepDarkBar = () => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#05060f');
keepDarkBar();
window.addEventListener('panphy:theme-change', keepDarkBar);

/* ---------- Input ---------- */
document.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button, a, .panel')) return;
  respond(event);
});

// Space only ever catches. Enter (or a click) starts, readies, resumes and moves to the next world.
const isTimedState = () => game.state === 'wait' || game.state === 'go';
const blocksSpace = (event) => isTimedState() || Boolean(event.target.closest?.('.primaryBtn'));

document.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    const onControl = event.target.closest?.('button, a');
    if (blocksSpace(event) || !onControl) event.preventDefault();
    if (isTimedState() && !event.repeat) respond(event);
    return;
  }
  if (event.code !== 'Enter' || event.repeat || event.target.closest?.('button, a')) return;
  if (game.state === 'menu') beginRun();
  else if (game.state === 'intro' || game.state === 'paused') beginAttempt();
  else if (game.state === 'between' && (game.advance || game.choice) && !$('nextBtn').disabled) nextWorld();
  else if (game.state === 'results' && performance.now() - game.resultsAt > RESULTS_LOCK_MS) beginRun();
  else return;
  event.preventDefault();
});

// Browsers activate a focused button when Space is released, so block that too.
document.addEventListener('keyup', (event) => {
  if (event.code === 'Space' && blocksSpace(event)) event.preventDefault();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pauseAttempt();
    audio?.suspend();
  } else if (audio && !game.muted) {
    audio.resume();
  }
});
addEventListener('blur', pauseAttempt);

$('startBtn').addEventListener('click', beginRun);
$('readyBtn').addEventListener('click', beginAttempt);
$('nextBtn').addEventListener('click', nextWorld);
$('againBtn').addEventListener('click', () => {
  if (performance.now() - game.resultsAt > RESULTS_LOCK_MS) beginRun();
});
$('quitBtn').addEventListener('click', quit);
$('leaveBtn').addEventListener('click', quit);
$('clearBtn').addEventListener('click', () => {
  game.best = null;
  store('remove', BEST_KEY);
  drawBest();
});

function drawSound() {
  $('soundBtn').setAttribute('aria-pressed', String(game.muted));
  $('soundBtn').setAttribute('aria-label', game.muted ? 'Unmute sound' : 'Mute sound');
}
$('soundBtn').addEventListener('click', () => {
  game.muted = !game.muted;
  store('set', MUTE_KEY, game.muted ? '1' : '0');
  drawSound();
  if (game.muted) music.stop();
  unlockAudio();
});

game.index = randomWorldIndex();
setState('menu');
drawSound();
drawBest();
drawPips();
resetRig();
layout();
applyWorld(game.index);
requestAnimationFrame(frame);
