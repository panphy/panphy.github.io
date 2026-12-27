import * as THREE from 'three';
import { radialTexture } from '../../assets/three-textures.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MODES, PARTICLES, MODE_PARTICLES, STEPPERS, CONTROLS, PARTS } from './content.js';
const { setMath, mathHtml, onMathReady } = window.PanPhyMath;

const $ = id => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  mode: 'efield',
  playing: !reducedMotion,
  visible: true,
  particle: { efield: 'electron', bfield: 'proton', selector: 'proton', cyclotron: 'proton' },
  swap: false,
  reverseB: false,
  autotune: true,
  showE: true,
  showB: true,
  beam: false,
  values: {}
};

const TRANSITION_TIME = 0.6;
// Real geometry in meters.
const PLATE_LENGTH = 0.10;
const SELECTOR_GAP = 0.02;
const SLIT_X = 0.065;
const SLIT_HALF = 0.0015;
const LIGHT_SPEED = 2.998e8;
const SCREEN_X = 0.12;
const SCREEN_HALF = 0.06;
// A particle this close to a plate has hit it: the same limit ends the track and sets the prediction.
const PLATE_HIT_MARGIN = 0.0012;
const DEE_RADIUS = 0.5;
const DEE_GAP = 0.03;
// Scene units per meter: centimeters for the bench experiments, tens of centimeters for the cyclotron.
const SCALE = { efield: 100, bfield: 100, selector: 100, cyclotron: 10 };
// How far a particle travels per on-screen second, so every track is easy to follow.
const DISPLAY_DISTANCE = { efield: 0.05, bfield: 0.06, selector: 0.05 };
const CYCLOTRON_TURN_TIME = 0.8;
const AC_BOX = { w: 2.8, h: 1.65 };
const B_REGION = { x: 9, y: 9, zMin: -30, zMax: 3 };
const B_SOURCE_Z = (B_REGION.zMin + B_REGION.zMax) / 2;
const SPEED_SPREAD = [0.3, 1.7];
const HISTOGRAM_BINS = 14;

const HOME = {
  efield: { extent: { w: 12, h: 7.4 }, target: [2.4, 0, 0], direction: [0.35, 0.3, 1.25] },
  bfield: { extent: { w: 7.5, h: 7.5 }, target: [0, 0, B_SOURCE_Z], direction: [0.3, 0.22, 1.2] },
  selector: { extent: { w: 10, h: 4.4 }, target: [1.2, 0, 0], direction: [0.4, 0.35, 1.25] },
  cyclotron: { extent: { w: 6.6, h: 7.0 }, target: [0, -0.6, 0.8], direction: [0.25, 0.85, 1.0] }
};

const viewer = $('viewer');
const workspace = $('workspace');
const readout = $('particle-readout');

// ---------- Fullscreen ----------
const fullscreenButton = $('fullscreen');
let fallbackFullscreen = false;
function updateFullscreen() {
  const expanded = document.fullscreenElement === workspace || fallbackFullscreen;
  // The banner's button puts the whole page in fullscreen, which changes nothing here.
  if (expanded === workspace.classList.contains('is-fullscreen')) return;
  workspace.classList.toggle('is-fullscreen', expanded);
  document.body.classList.toggle('viewer-expanded', expanded);
  fullscreenButton.classList.toggle('is-fullscreen', expanded);
  fullscreenButton.setAttribute('aria-label', expanded ? 'Exit fullscreen' : 'Enter fullscreen');
  fullscreenButton.title = expanded ? 'Exit fullscreen' : 'Enter fullscreen';
  fullscreenButton.querySelector('path').setAttribute('d', expanded
    ? 'M20 4l-6 6M14 5.5V10h4.5M4 20l6-6M10 18.5V14H5.5'
    : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5');
  fullscreenButton.setAttribute('aria-pressed', String(expanded));
  fullscreenButton.focus({ preventScroll: true });
}
fullscreenButton.addEventListener('click', async () => {
  if (document.fullscreenElement === workspace) {
    await document.exitFullscreen();
  } else if (fallbackFullscreen) {
    fallbackFullscreen = false;
    updateFullscreen();
  } else {
    try {
      await workspace.requestFullscreen();
    } catch {
      // Keep an expanded viewer available on browsers without element fullscreen.
      fallbackFullscreen = true;
      updateFullscreen();
    }
  }
});
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && fallbackFullscreen) {
    fallbackFullscreen = false;
    updateFullscreen();
  }
});

// ---------- Scene ----------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
camera.position.set(0, 1.2, 20);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
viewer.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe7f4ff, 0x32415a, 2.2));
const light = new THREE.DirectionalLight(0xffffff, 2.5);
light.position.set(4, 8, 7);
scene.add(light);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.minDistance = 2;
controls.maxDistance = 80;
controls.enableDamping = true;
controls.saveState();
// The wheel zooms only once the model has been clicked (or in fullscreen), so it never traps page scrolling.
viewer.addEventListener('wheel', event => {
  if (!(workspace.classList.contains('is-fullscreen') || event.ctrlKey || document.activeElement === viewer)) event.stopPropagation();
}, { capture: true, passive: true });
renderer.domElement.addEventListener('pointerdown', () => viewer.focus({ preventScroll: true }));
const stage = new THREE.Group();
scene.add(stage);

// Blend glows and shadows against the viewer color, not a transparent canvas.
let palette = readPalette();
scene.background = palette.background;
let buildTextures = [];
let pickables = [];
let lab = null;
let cameraTween = null;
let fadeIn = null;
let selected = null;

function readPalette() {
  const styles = getComputedStyle(document.documentElement);
  const css = name => styles.getPropertyValue(name).trim();
  const names = ['positive', 'negative', 'alpha', 'field', 'e-field', 'force', 'velocity', 'copper', 'steel', 'carbon', 'gun', 'gun-tip', 'north', 'south', 'current', 'text-secondary'];
  const result = {
    dark: document.documentElement.getAttribute('data-theme') === 'dark',
    background: new THREE.Color(css('--viewer-bg')),
    css: {}
  };
  for (const name of names) {
    const key = name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
    result[key] = new THREE.Color(css(`--${name}`));
    result.css[key] = css(`--${name}`);
  }
  for (const name of ['text-main', 'card-border', 'brand-primary', 'correct-border', 'font-mono']) result.css[name] = css(`--${name}`);
  result.accent = new THREE.Color(css('--scene-accent'));
  return result;
}

// ---------- Textures and helpers ----------
function canvasTexture(width, height, draw, track = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (track) buildTextures.push(texture);
  return texture;
}
const glowTexture = radialTexture(THREE, 128, [[0, 1], [0.35, 0.45], [1, 0]]);
const shadowTexture = radialTexture(THREE, 128, [[0, 0.5], [1, 0]], [0, 0, 0]);
// A flat label stuck to a surface, so it never clips into it.
function faceLabel(text, color, size = 0.6) {
  const texture = canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.font = '700 92px Figtree, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 6);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  mesh.raycast = () => {};
  return mesh;
}
// A row of charge signs along a plate, sized to the face so each sign keeps its shape.
function signTexture(symbol, background, length, depth) {
  const count = Math.max(4, Math.round(length / (depth * 0.45)));
  const cell = 64;
  const height = Math.max(cell, Math.round(cell * depth / (length / count)));
  const texture = canvasTexture(count * cell, height, (ctx, w, h) => {
    ctx.fillStyle = `#${background.getHexString()}`;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `700 ${cell}px Figtree, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let x = cell / 2; x < w; x += cell) ctx.fillText(symbol, x, h / 2 + 2);
  });
  return texture;
}
const UP = new THREE.Vector3(0, 1, 0);
function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.2, ...options });
}
function part(mesh, key) {
  mesh.userData.part = key;
  pickables.push(mesh);
  return mesh;
}
function makeArrow(color, radius = 0.04, opacity = 1) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.5, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.7, 1, 18), mat);
  group.add(shaft, head);
  group.userData = { shaft, head, radius };
  return group;
}
function setArrow(arrow, origin, direction, length) {
  if (!(length > 0.02) || !(direction.lengthSq() > 0)) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  const { shaft, head, radius } = arrow.userData;
  const headLength = Math.min(length * 0.45, radius * 7);
  arrow.position.copy(origin);
  arrow.quaternion.setFromUnitVectors(UP, direction.clone().normalize());
  shaft.scale.y = length - headLength;
  shaft.position.y = (length - headLength) / 2;
  head.scale.y = headLength;
  head.position.y = length - headLength / 2;
}
function glow(color, size, opacity = palette.dark ? 0.7 : 0.4) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, opacity, depthWrite: false, blending: palette.dark ? THREE.AdditiveBlending : THREE.NormalBlending }));
  sprite.scale.set(size, size, 1);
  sprite.raycast = () => {};
  return sprite;
}
function ease(k) {
  return k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
}
function disposeObject(object) {
  object.traverse(child => {
    child.geometry?.dispose();
    if (child.isInstancedMesh) child.dispose();
    if (child.material) (Array.isArray(child.material) ? child.material : [child.material]).forEach(mat => mat.dispose());
  });
}
const floorShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
floorShadow.rotation.x = -Math.PI / 2;
floorShadow.raycast = () => {};
scene.add(floorShadow);

function particleData(mode = state.mode) {
  return PARTICLES[state.particle[mode]];
}
function particleColor(key) {
  return palette[PARTICLES[key].color];
}
// The velocity selector's particles, from slow (0) to fast (1).
function speedColor(fraction) {
  return palette.south.clone().lerp(palette.current, fraction);
}
function stepperSpec(key) {
  const spec = STEPPERS[key];
  return spec.from ? { ...spec, ...particleData()[spec.from], label: spec.from === 'speed' ? particleData().speed.label : spec.label } : spec;
}

// ---------- Particle motion ----------
const E = new THREE.Vector3();
const B = new THREE.Vector3();
const vMinus = new THREE.Vector3();
const vPrime = new THREE.Vector3();
const tVec = new THREE.Vector3();
const sVec = new THREE.Vector3();
// The magnetic field region turns about the vertical axis through the source, so that the field
// makes the chosen angle with the launch velocity (along +x). At 90° it points into the screen.
// The field turns smoothly to a new angle, so bAngle (degrees) is where it is now; both the drawing
// and the physics use it, and it follows state.values.angle.
const B_TURN_RATE = 60;
let bAngle = 90;
function bTilt() {
  return THREE.MathUtils.degToRad(bAngle) - Math.PI / 2;
}
function turnBField(delta) {
  const target = state.values.angle;
  if (lab?.kind !== 'bfield' || target === undefined || bAngle === target) return;
  const step = reducedMotion ? Infinity : B_TURN_RATE * delta;
  bAngle = Math.abs(target - bAngle) <= step ? target : bAngle + Math.sign(target - bAngle) * step;
  applyBTilt();
}
// A point (meters) in the frame of the turned field region.
const bPoint = new THREE.Vector3();
function bLocal(position) {
  const tilt = bTilt();
  const pivot = B_SOURCE_Z / SCALE.bfield;
  const x = position.x;
  const z = position.z - pivot;
  return bPoint.set(x * Math.cos(tilt) - z * Math.sin(tilt), position.y, x * Math.sin(tilt) + z * Math.cos(tilt) + pivot);
}
function insideBRegion(position) {
  const p = bLocal(position);
  return Math.abs(p.x) < B_REGION.x / 100 && Math.abs(p.y) < B_REGION.y / 100 && p.z > B_REGION.zMin / 100 && p.z < B_REGION.zMax / 100;
}
function applyBTilt() {
  if (lab?.kind !== 'bfield') return;
  const tilt = bTilt();
  const group = lab.fieldGroups.B;
  group.rotation.y = tilt;
  group.position.set(-B_SOURCE_Z * Math.sin(tilt), 0, B_SOURCE_Z * (1 - Math.cos(tilt)));
}
// Fields in SI units at a point (meters) and time (seconds).
function fields(position, time) {
  E.set(0, 0, 0);
  B.set(0, 0, 0);
  const { x, y, z } = position;
  const v = state.values;
  if (state.mode === 'efield') {
    const d = v.separation / 100;
    if (Math.abs(x) <= PLATE_LENGTH / 2 && Math.abs(y) < d / 2) E.set(0, -(v.voltage / d) * (state.swap ? -1 : 1), 0);
  } else if (state.mode === 'bfield') {
    if (insideBRegion(position)) {
      const strength = (v.field / 1000) * (state.reverseB ? -1 : 1);
      const angle = THREE.MathUtils.degToRad(bAngle);
      B.set(strength * Math.cos(angle), 0, -strength * Math.sin(angle));
    }
  } else if (state.mode === 'selector') {
    if (Math.abs(x) <= PLATE_LENGTH / 2 && Math.abs(y) < SELECTOR_GAP / 2) {
      E.set(0, -v.selectorVoltage / SELECTOR_GAP, 0);
      B.set(0, 0, -v.selectorField / 1000);
    }
  } else if (state.mode === 'cyclotron') {
    const r = Math.hypot(x, z);
    if (r < DEE_RADIUS) {
      B.set(0, v.cycField, 0);
      if (Math.abs(x) < DEE_GAP / 2) E.set(gapVoltage(time) / DEE_GAP, 0, 0);
    }
  }
}
// The dee on the left is positive when this is positive, so the field in the gap points to the right.
function gapVoltage(time) {
  return state.values.gap * 1000 * Math.cos(2 * Math.PI * state.values.frequency * 1e6 * time + lab.oscillatorPhase);
}
// A new frequency carries on from the point the oscillator has reached in its cycle. Without this the voltage
// would jump, and a particle in step would be thrown out of it.
function setOscillatorFrequency(frequency) {
  const tracer = lab?.kind === 'cyclotron' ? lab.tracers.find(t => t.alive) : null;
  if (tracer) lab.oscillatorPhase += 2 * Math.PI * (state.values.frequency - frequency) * 1e6 * tracer.t;
  state.values.frequency = frequency;
}
// The plates' edges and the screen. A step that would pass one stops there first, so the field acts for exactly
// the time spent between the plates and the particle lands exactly on the screen.
const E_FIELD_EDGES = [-PLATE_LENGTH / 2, PLATE_LENGTH / 2, SCREEN_X];
function push(p, dt) {
  if (state.mode === 'efield') {
    const edge = E_FIELD_EDGES.find(x => p.pos.x < x && p.pos.x + p.vel.x * dt > x);
    if (edge !== undefined) {
      const first = (edge - p.pos.x) / p.vel.x;
      borisStep(p, first);
      p.pos.x = edge;
      if (edge === SCREEN_X) return;
      dt -= first;
    }
  }
  borisStep(p, dt);
}
// Boris step: stable and energy-conserving for the Lorentz force F = q(E + v × B), with the fields taken half-way.
function borisStep(p, dt) {
  const qm = p.q / p.m;
  p.pos.addScaledVector(p.vel, dt / 2);
  fields(p.pos, p.t + dt / 2);
  vMinus.copy(p.vel).addScaledVector(E, qm * dt / 2);
  tVec.copy(B).multiplyScalar(qm * dt / 2);
  sVec.copy(tVec).multiplyScalar(2 / (1 + tVec.lengthSq()));
  vPrime.copy(vMinus).add(new THREE.Vector3().crossVectors(vMinus, tVec));
  vMinus.add(new THREE.Vector3().crossVectors(vPrime, sVec));
  p.vel.copy(vMinus).addScaledVector(E, qm * dt / 2);
  p.pos.addScaledVector(p.vel, dt / 2);
  p.t += dt;
}
function cyclotronFrequency(key = state.particle.cyclotron) {
  const data = PARTICLES[key];
  return Math.abs(data.q) * state.values.cycField / (2 * Math.PI * data.m);
}

// A particle with its glowing marker, a trail line and time-lapse dots.
const MAX_DOTS = 400;
function makeTracer({ key, pos, vel, color, realPerDisplay, maxStep, trailSize = 6000, dots = true, dotInterval = 0.12 }) {
  const data = PARTICLES[key];
  const scale = SCALE[state.mode];
  const size = 0.16;
  const mesh = part(new THREE.Mesh(new THREE.SphereGeometry(size, 24, 16), material(color, { emissive: color, emissiveIntensity: 0.35, roughness: 0.3 })), 'particle');
  mesh.add(glow(color, size * 5));
  const positions = new Float32Array(trailSize * 3);
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.85 }));
  line.frustumCulled = false;
  line.userData.part = 'track';
  let dotMesh = null;
  if (dots) {
    dotMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: color }), MAX_DOTS);
    dotMesh.count = 0;
    dotMesh.frustumCulled = false;
    dotMesh.raycast = () => {};
  }
  const group = new THREE.Group();
  group.add(line, mesh);
  if (dotMesh) group.add(dotMesh);
  lab.tracks.add(group);
  const tracer = {
    key, data, q: data.q, m: data.m, pos: pos.clone(), vel: vel.clone(), t: 0, displayTime: 0, alive: true,
    realPerDisplay, maxStep, scale, mesh, line, positions, count: 0, trailSize, dotMesh, dotClock: 0, dotsPlaced: 0, dotInterval,
    group, last: new THREE.Vector3(Infinity, 0, 0), history: [], vel0: vel.clone(), speed0: vel.length(), outcome: null
  };
  record(tracer, true);
  lab.tracers.push(tracer);
  return tracer;
}
const scenePoint = new THREE.Vector3();
function record(tracer, force = false) {
  scenePoint.copy(tracer.pos).multiplyScalar(tracer.scale);
  tracer.mesh.position.copy(scenePoint);
  if (force || scenePoint.distanceToSquared(tracer.last) > 0.0009) {
    // A full trail drops its older half, which an orbit has long since drawn over.
    if (tracer.count === tracer.trailSize) {
      const kept = Math.floor(tracer.trailSize / 2);
      tracer.positions.copyWithin(0, (tracer.count - kept) * 3);
      tracer.count = kept;
    }
    tracer.positions.set([scenePoint.x, scenePoint.y, scenePoint.z], tracer.count * 3);
    tracer.count += 1;
    tracer.line.geometry.setDrawRange(0, tracer.count);
    tracer.line.geometry.attributes.position.needsUpdate = true;
    tracer.last.copy(scenePoint);
  }
}
const dotMatrix = new THREE.Matrix4();
function advance(tracer, displayDelta) {
  if (!tracer.alive) return;
  let remaining = displayDelta * tracer.realPerDisplay;
  const steps = Math.min(6000, Math.ceil(remaining / tracer.maxStep));
  const dt = remaining / steps;
  for (let i = 0; i < steps && tracer.alive; i++) {
    push(tracer, dt);
    tracer.displayTime += displayDelta / steps;
    checkBounds(tracer);
    if (state.mode === 'cyclotron') cyclotronStep(tracer);
    if (i % 4 === 0 || !tracer.alive) record(tracer);
    if (tracer.dotMesh) {
      tracer.dotClock += displayDelta / steps;
      if (tracer.dotClock >= tracer.dotInterval) {
        tracer.dotClock -= tracer.dotInterval;
        dotMatrix.makeTranslation(tracer.pos.x * tracer.scale, tracer.pos.y * tracer.scale, tracer.pos.z * tracer.scale);
        // Once all the dots are used, each new one replaces the oldest.
        tracer.dotMesh.setMatrixAt(tracer.dotsPlaced % MAX_DOTS, dotMatrix);
        tracer.dotsPlaced += 1;
        tracer.dotMesh.count = Math.min(tracer.dotsPlaced, MAX_DOTS);
        tracer.dotMesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
  record(tracer);
  tracer.history.push([tracer.displayTime, tracer.vel.x, tracer.vel.y, tracer.vel.z, tracer.vel.length()]);
  if (tracer.history.length > 1500) tracer.history.shift();
}
function finish(tracer, outcome) {
  tracer.alive = false;
  tracer.outcome = outcome;
  tracer.mesh.visible = false;
  onFinish(tracer, outcome);
}
function checkBounds(tracer) {
  const { x, y, z } = tracer.pos;
  if (state.mode === 'efield') {
    const d = state.values.separation / 100;
    if (Math.abs(x) <= PLATE_LENGTH / 2 && Math.abs(y) >= d / 2 - PLATE_HIT_MARGIN) {
      finish(tracer, y > 0 ? 'top' : 'bottom');
    } else if (x >= SCREEN_X) {
      finish(tracer, Math.abs(y) <= SCREEN_HALF ? 'screen' : 'missed');
    }
  } else if (state.mode === 'bfield') {
    if (!insideBRegion(tracer.pos)) finish(tracer, 'left');
  } else if (state.mode === 'selector') {
    if (Math.abs(x) <= PLATE_LENGTH / 2 && Math.abs(y) >= SELECTOR_GAP / 2 - 0.0008) finish(tracer, 'plate');
    else if (x >= SLIT_X && tracer.slit !== true) {
      if (Math.abs(y) > SLIT_HALF) finish(tracer, 'blocked');
      else tracer.slit = true;
    }
    if (tracer.alive && x >= 0.095) finish(tracer, 'passed');
    if (tracer.alive && (Math.abs(y) > 0.05 || x < -0.12)) finish(tracer, 'lost');
  } else if (state.mode === 'cyclotron') {
    if (Math.hypot(x, z) > 0.72) finish(tracer, 'out');
    else if (tracer.displayTime > 60) finish(tracer, 'stalled');
  }
}

// ---------- Lab builders ----------
function clearStage() {
  for (const child of [...stage.children]) {
    disposeObject(child);
    stage.remove(child);
  }
  buildTextures.forEach(texture => texture.dispose());
  buildTextures = [];
  pickables = [];
  selected = null;
  lab = null;
}
function newLab(kind) {
  const group = new THREE.Group();
  const tracks = new THREE.Group();
  group.add(tracks);
  stage.add(group);
  const force = makeArrow(palette.force, 0.045);
  force.visible = false;
  group.add(force);
  // Everything drawn for a field (lines and region tint) sits in its group, so it can be hidden as one.
  const fieldGroups = { E: new THREE.Group(), B: new THREE.Group() };
  fieldGroups.E.visible = state.showE;
  fieldGroups.B.visible = state.showB;
  group.add(fieldGroups.E, fieldGroups.B);
  lab = { kind, group, tracks, fieldGroups, fieldDrawn: {}, tracers: [], arrows: { force }, spots: [], time: 0, oscillatorPhase: 0, spawnClock: 0, emitted: new Array(HISTOGRAM_BINS).fill(0), passed: new Array(HISTOGRAM_BINS).fill(0) };
  return group;
}
function plates(group, halfGap, length, { swap = false } = {}) {
  const make = (sign, y) => {
    const isPlus = sign > 0;
    const color = isPlus ? palette.positive : palette.negative;
    const depth = 3.2;
    const texture = signTexture(isPlus ? '+' : '−', color, length, depth);
    const mesh = part(new THREE.Mesh(new THREE.BoxGeometry(length, 0.16, depth), [
      material(color), material(color), material(0xffffff, { map: texture }), material(0xffffff, { map: texture }), material(color), material(color)
    ]), isPlus ? 'plus' : 'minus');
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  };
  const top = make(swap ? -1 : 1, halfGap + 0.08);
  const bottom = make(swap ? 1 : -1, -halfGap - 0.08);
  return { top, bottom };
}
// ---------- Field lines ----------
// The closer the lines, the stronger the field, so each set is redrawn when its field changes.
// Electric fields share one scale: one line per centimeter of plate in each row for every 6250 V/m.
const E_PER_LINE = 6250;
const E_LINE_Z = [-1, 1];
// The particles need very different magnetic fields, so those are drawn relative to the slider's maximum.
const B_LINES = { bfield: 80, selector: 12 };
// Grids for the field region, by number of lines. Never odd by odd, which would put a line through the source.
const B_GRIDS = [[2, 1], [2, 2], [3, 2], [4, 3], [4, 4], [5, 4], [6, 5], [6, 6], [7, 6], [8, 7], [8, 8], [9, 8]];
// Cyclotron: spacing of the square grid of lines at 1 T. Lines per area go as B, so the spacing goes as 1/√B.
const CYCLOTRON_SPACING = 2;
const GAP_KV_PER_LINE = 10;

// `count` evenly spaced positions filling `length`, centered on zero.
function spread(count, length) {
  return Array.from({ length: count }, (_, i) => ((i + 0.5) / count - 0.5) * length);
}
// Lines in each row along the plates: none without a field, and at least one with it.
function eLineCount(field) {
  return field > 0 ? Math.max(1, Math.round(field / E_PER_LINE * PLATE_LENGTH * 100)) : 0;
}
function bFraction(key) {
  return state.values[key] / stepperSpec(key).max;
}
// A set of parallel, equal field lines, each from one of `starts` along `span`, with arrowheads for the direction.
// Unlit, so each field is exactly its legend color in every experiment.
function fieldLines(kind, starts, span, partKey, { radius = 0.025, heads = 1, headScale = 1 } = {}) {
  const set = new THREE.Group();
  lab.fieldGroups[kind].add(set);
  if (!starts.length) return set;
  const mat = new THREE.MeshBasicMaterial({ color: kind === 'E' ? palette.eField : palette.field });
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, span.clone().normalize());
  const add = (geometry, fractions) => {
    const mesh = part(new THREE.InstancedMesh(geometry.applyQuaternion(turn), mat, starts.length * fractions.length), partKey);
    const matrix = new THREE.Matrix4();
    const at = new THREE.Vector3();
    starts.forEach((start, i) => fractions.forEach((fraction, k) => {
      mesh.setMatrixAt(i * fractions.length + k, matrix.setPosition(at.copy(start).addScaledVector(span, fraction)));
    }));
    set.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(radius, radius, span.length(), 10), [0.5]);
  set.userData.heads = add(new THREE.ConeGeometry(radius * 3.6 * headScale, radius * 10 * headScale, 16), Array.from({ length: heads }, (_, i) => (i + 0.5) / heads));
  return set;
}
// Swap one field's lines for a new set when its layout (`key`) has changed.
function redrawField(kind, key, draw) {
  const drawn = lab.fieldDrawn[kind];
  if (drawn?.key === key) return;
  if (drawn) {
    pickables = pickables.filter(mesh => mesh.parent !== drawn.set);
    disposeObject(drawn.set);
    drawn.set.removeFromParent();
  }
  lab.fieldDrawn[kind] = { key, set: draw() };
}
// Electric field lines from the positive plate to the negative plate, either side of the beam.
function plateLines(xs, halfGap, down = true) {
  const starts = xs.flatMap(x => E_LINE_Z.map(z => new THREE.Vector3(x, down ? halfGap : -halfGap, z)));
  return fieldLines('E', starts, new THREE.Vector3(0, (down ? -2 : 2) * halfGap, 0), 'efield');
}
function updateFieldLines() {
  if (!lab) return;
  const v = state.values;
  const length = PLATE_LENGTH * 100;
  if (lab.kind === 'efield') {
    const count = eLineCount(v.voltage / (v.separation / 100));
    redrawField('E', count, () => plateLines(spread(count, length), v.separation / 2, !state.swap));
  } else if (lab.kind === 'bfield') {
    // Into the screen, or out of it when reversed, from one face of the region to the other.
    const target = B_LINES.bfield * bFraction('field');
    const [nx, ny] = B_GRIDS.reduce((best, grid) => (Math.abs(grid[0] * grid[1] - target) < Math.abs(best[0] * best[1] - target) ? grid : best));
    const { x, y, zMin, zMax } = B_REGION;
    const [from, to] = state.reverseB ? [zMin, zMax] : [zMax, zMin];
    // Long lines seen almost end-on need bigger arrowheads to show which way the field points. A crowded set
    // is drawn a little thinner, so the tracks stay easy to see.
    const radius = 0.025 * Math.min(1, (16 / (nx * ny)) ** 0.35);
    redrawField('B', nx * ny, () => fieldLines('B', spread(nx, 2 * x).flatMap(px => spread(ny, 2 * y).map(py => new THREE.Vector3(px, py, from))),
      new THREE.Vector3(0, 0, to - from), 'bfield', { radius, heads: 3, headScale: 1.5 }));
  } else if (lab.kind === 'selector') {
    const eCount = eLineCount(v.selectorVoltage / SELECTOR_GAP);
    const bCount = Math.max(1, Math.round(B_LINES.selector * bFraction('selectorField')));
    const eXs = spread(eCount, length);
    redrawField('E', eCount, () => plateLines(eXs, SELECTOR_GAP * 100 / 2));
    redrawField('B', `${bCount} ${eCount}`, () => {
      // Moved just clear of any electric field line in the way, so the two sets never touch.
      const clearance = 0.08;
      const xs = spread(bCount, length).map(x => {
        const near = eXs.find(other => Math.abs(other - x) < clearance);
        return near === undefined ? x : near + (x < near ? -clearance : clearance);
      });
      return fieldLines('B', xs.flatMap(x => [-0.5, 0.5].map(y => new THREE.Vector3(x, y, 1.6))), new THREE.Vector3(0, 0, -3.2), 'bfield');
    });
  } else if (lab.kind === 'cyclotron') {
    // Across the gap, above and below the plane of the orbit, for the peak voltage. The arrowheads follow the alternating voltage.
    const halfGap = DEE_GAP * 10 / 2;
    const count = Math.round(v.gap / GAP_KV_PER_LINE);
    redrawField('E', count, () => {
      const set = fieldLines('E', spread(count, DEE_RADIUS * 20).flatMap(z => [-0.22, 0.22].map(y => new THREE.Vector3(-halfGap, y, z))),
        new THREE.Vector3(2 * halfGap, 0, 0), 'gapRegion', { radius: 0.018 });
      set.userData.heads.visible = false;
      return set;
    });
    const spacing = CYCLOTRON_SPACING / Math.sqrt(v.cycField);
    redrawField('B', spacing, () => {
      const reach = DEE_RADIUS * 10 + 0.3;
      const ticks = spread(2 * Math.ceil(reach / spacing), 2 * Math.ceil(reach / spacing) * spacing);
      const starts = ticks.flatMap(x => ticks.map(z => new THREE.Vector3(x, -1, z))).filter(({ x, z }) => Math.hypot(x, z) < reach);
      return fieldLines('B', starts, new THREE.Vector3(0, 2, 0), 'bfieldUp');
    });
  }
}
// A particle gun pointing along +x, with particles leaving its nozzle at `position`. It is light in dark mode and glows a
// little, so it stands out against the dark background and the field region.
function source(group, position, size = 1) {
  const glowing = palette.dark ? { emissive: palette.gun, emissiveIntensity: 0.25 } : {};
  const gun = part(new THREE.Mesh(new THREE.CylinderGeometry(0.3 * size, 0.38 * size, 1.2 * size, 24), material(palette.gun, { metalness: palette.dark ? 0.2 : 0.4, ...glowing })), 'gun');
  gun.rotation.z = -Math.PI / 2;
  gun.position.copy(position).add(new THREE.Vector3(-0.6 * size, 0, 0));
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * size, 0.12 * size, 0.3 * size, 16), material(palette.gunTip, { metalness: palette.dark ? 0.3 : 0.7, ...glowing }));
  nozzle.rotation.z = -Math.PI / 2;
  nozzle.position.copy(position).add(new THREE.Vector3(0.05 * size, 0, 0));
  group.add(gun, nozzle);
}

function buildEField() {
  const group = newLab('efield');
  const halfGap = state.values.separation / 2;
  const length = PLATE_LENGTH * 100;
  lab.plates = plates(group, halfGap, length, { swap: state.swap });
  source(group, new THREE.Vector3(-8, 0, 0));
  const screen = part(new THREE.Mesh(new THREE.BoxGeometry(0.12, SCREEN_HALF * 200, 4), material(palette.alpha, { transparent: true, opacity: palette.dark ? 0.25 : 0.2, roughness: 0.9, depthWrite: false })), 'screen');
  screen.position.x = SCREEN_X * 100 + 0.06;
  group.add(screen);
  const marks = new THREE.Group();
  for (let y = -5; y <= 5; y += 1) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, y === 0 ? 1.2 : 0.5), new THREE.MeshBasicMaterial({ color: palette.textSecondary }));
    tick.position.set(SCREEN_X * 100 - 0.01, y, 0);
    marks.add(tick);
  }
  group.add(marks);
}
function buildBField() {
  const group = newLab('bfield');
  const { x, y, zMin, zMax } = B_REGION;
  const box = new THREE.Mesh(new THREE.BoxGeometry(2 * x, 2 * y, zMax - zMin), new THREE.MeshBasicMaterial({ color: palette.field, transparent: true, opacity: palette.dark ? 0.05 : 0.04, depthWrite: false, side: THREE.BackSide }));
  box.position.z = (zMax + zMin) / 2;
  box.raycast = () => {};
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: palette.field, transparent: true, opacity: 0.4 }));
  edges.position.copy(box.position);
  lab.fieldGroups.B.add(box, edges);
  source(group, new THREE.Vector3(0, 0, B_SOURCE_Z), 0.65);
  // A newly built field starts at the chosen angle.
  bAngle = state.values.angle ?? 90;
  applyBTilt();
}
function buildSelector() {
  const group = newLab('selector');
  const halfGap = SELECTOR_GAP * 100 / 2;
  const length = PLATE_LENGTH * 100;
  plates(group, halfGap, length);
  // Shaded region where the magnetic field acts (into the screen).
  const region = new THREE.Mesh(new THREE.BoxGeometry(length, halfGap * 2, 3.2), new THREE.MeshBasicMaterial({ color: palette.field, transparent: true, opacity: palette.dark ? 0.08 : 0.06, depthWrite: false }));
  region.raycast = () => {};
  lab.fieldGroups.B.add(region);
  source(group, new THREE.Vector3(-8, 0, 0));
  const wall = new THREE.Group();
  const wallMaterial = material(palette.carbon, { roughness: 0.7 });
  const top = part(new THREE.Mesh(new THREE.BoxGeometry(0.12, 3, 3), wallMaterial), 'slit');
  top.position.set(SLIT_X * 100, SLIT_HALF * 100 + 1.5, 0);
  const bottom = part(new THREE.Mesh(new THREE.BoxGeometry(0.12, 3, 3), wallMaterial), 'slit');
  bottom.position.set(SLIT_X * 100, -SLIT_HALF * 100 - 1.5, 0);
  wall.add(top, bottom);
  group.add(wall);
  const detector = part(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 24), material(palette.alpha, { emissive: palette.alpha, emissiveIntensity: 0.15 })), 'detector');
  detector.rotation.z = Math.PI / 2;
  detector.position.x = 9.85;
  group.add(detector);
  lab.detector = detector;
}
// ---------- AC supply oscilloscope ----------
// The AC supply's front panel works like a CRO: a beam sweeps across the screen at a fixed time base,
// plotting the gap voltage against slowed time. The fixed time base means a higher frequency shows more cycles,
// and the fixed vertical scale means a bigger peak shows a taller wave. The previous sweep fades out ahead of the beam.
const SCOPE = { width: 512, height: 288, columns: 240, sweep: 2.5, screen: { x: 22, y: 18, w: 468, h: 206 } };
function scopeFace() {
  const canvas = document.createElement('canvas');
  canvas.width = SCOPE.width;
  canvas.height = SCOPE.height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  buildTextures.push(texture);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(AC_BOX.w - 0.06, (AC_BOX.w - 0.06) * SCOPE.height / SCOPE.width), new THREE.MeshBasicMaterial({ map: texture }));
  mesh.raycast = () => {};
  mesh.userData.scope = { ctx: canvas.getContext('2d'), texture, samples: new Float32Array(SCOPE.columns), clock: 0, column: 0, value: 0 };
  drawScope(mesh.userData.scope);
  return mesh;
}
// Advance the beam by `elapsed` model seconds, writing `value` (−1 to 1) into the columns it passes.
function advanceScope(scope, elapsed, value) {
  if (!(elapsed > 0)) return;
  scope.clock += elapsed;
  const column = Math.floor(scope.clock / SCOPE.sweep * SCOPE.columns);
  const count = Math.min(column - scope.column, SCOPE.columns);
  for (let k = 1; k <= count; k++) {
    scope.samples[(column - count + k) % SCOPE.columns] = scope.value + (value - scope.value) * k / count;
  }
  scope.column = column;
  scope.value = value;
  if (count > 0) drawScope(scope);
}
function drawScope(scope) {
  const { ctx, samples } = scope;
  const { width, height, columns } = SCOPE;
  const { x, y, w, h } = SCOPE.screen;
  const phosphor = '124, 255, 178';
  ctx.fillStyle = '#1C2025';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#06140D';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  // Graticule: 10 by 6 divisions, with brighter axes.
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    ctx.strokeStyle = `rgba(${phosphor}, ${i === 5 ? 0.22 : 0.1})`;
    ctx.beginPath();
    ctx.moveTo(x + w * i / 10, y + 4);
    ctx.lineTo(x + w * i / 10, y + h - 4);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i++) {
    ctx.strokeStyle = `rgba(${phosphor}, ${i === 3 ? 0.3 : 0.1})`;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + h * i / 6);
    ctx.lineTo(x + w - 4, y + h * i / 6);
    ctx.stroke();
  }
  const beam = scope.column % columns;
  const px = c => x + 8 + (w - 16) * c / (columns - 1);
  const py = v => y + h / 2 - v * h * 0.42;
  const trace = (from, to, alpha, glow) => {
    if (to - from < 1) return;
    ctx.strokeStyle = `rgba(${phosphor}, ${alpha})`;
    ctx.shadowColor = `rgba(${phosphor}, ${alpha})`;
    ctx.shadowBlur = glow;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let c = from; c <= to; c++) c === from ? ctx.moveTo(px(c), py(samples[c])) : ctx.lineTo(px(c), py(samples[c]));
    ctx.stroke();
    ctx.shadowBlur = 0;
  };
  // The previous sweep, fading, ahead of the beam; then the current sweep up to the beam.
  trace(Math.min(beam + 6, columns - 1), columns - 1, 0.4, 0);
  trace(0, beam, 0.95, 10);
  ctx.fillStyle = `rgb(${phosphor})`;
  ctx.shadowColor = `rgb(${phosphor})`;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(px(beam), py(samples[beam]), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Panel lettering.
  ctx.fillStyle = '#D7DCE1';
  ctx.font = '700 30px Figtree, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('~ AC SUPPLY', x + 4, height - 32);
  ctx.fillStyle = '#9AA3AD';
  ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('gap voltage / time', x + w - 4, height - 32);
  scope.texture.needsUpdate = true;
}

function buildCyclotron() {
  const group = newLab('cyclotron');
  const R = DEE_RADIUS * 10;
  const halfGap = DEE_GAP * 10 / 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, -R);
  shape.absarc(0, 0, R, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(0, -R);
  const deeGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false, curveSegments: 48 });
  deeGeometry.rotateX(-Math.PI / 2);
  deeGeometry.translate(halfGap, -0.35, 0);
  lab.dees = [1, -1].map(side => {
    const mat = material(palette.copper, { transparent: true, opacity: 0.22, metalness: 0.5, roughness: 0.4, depthWrite: false, side: THREE.DoubleSide, emissive: 0x000000 });
    const dee = part(new THREE.Mesh(deeGeometry.clone(), mat), 'dee');
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(dee.geometry, 20), new THREE.LineBasicMaterial({ color: palette.copper }));
    dee.add(edges);
    if (side < 0) dee.rotation.y = Math.PI;
    group.add(dee);
    return dee;
  });
  deeGeometry.dispose();
  const gap = part(new THREE.Mesh(new THREE.BoxGeometry(halfGap * 2, 0.7, R * 2), new THREE.MeshBasicMaterial({ color: palette.eField, transparent: true, opacity: 0.12, depthWrite: false })), 'gapRegion');
  lab.fieldGroups.E.add(gap);
  // Magnet poles above and below: the field points up, from the N pole to the S pole.
  for (const [y, kind] of [[1.25, 'south'], [-1.25, 'north']]) {
    const pole = part(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 0.5, 64), material(palette[kind], { transparent: true, opacity: y > 0 ? 0.07 : 0.35, depthWrite: false })), 'pole');
    pole.position.y = y;
    group.add(pole);
  }
  const label = faceLabel('N', '#ffffff', 0.6);
  label.rotation.x = -Math.PI / 2;
  label.position.set(-(R - 0.4), -0.99, R * 0.55);
  group.add(label);
  const oscillator = part(new THREE.Mesh(new THREE.BoxGeometry(AC_BOX.w, AC_BOX.h, 0.8), material(palette.carbon, { roughness: 0.5 })), 'oscillator');
  oscillator.position.set(0, -0.6, R + 1.8);
  const face = scopeFace();
  face.position.z = 0.401;
  oscillator.add(face);
  lab.scope = face.userData.scope;
  group.add(oscillator);
  const wireMat = material(palette.carbon, { roughness: 0.6 });
  for (const side of [1, -1]) {
    const path = new THREE.CurvePath();
    const points = [new THREE.Vector3(side * (AC_BOX.w / 2 + 0.02), -0.6, R + 1.8), new THREE.Vector3(side * 2.2, -0.6, R + 1.8), new THREE.Vector3(side * 2.2, 0, R - 0.4)];
    for (let i = 0; i < points.length - 1; i++) path.add(new THREE.LineCurve3(points[i], points[i + 1]));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 20, 0.05, 8, false), wireMat));
  }
  lab.energy = [];
  lab.crossings = 0;
}

// ---------- Firing ----------
function fireTracer(mode = state.mode) {
  const key = state.particle[mode];
  const data = PARTICLES[key];
  const color = particleColor(key);
  if (mode === 'efield') {
    const speed = state.values.speed * data.speed.unit;
    if (lab.tracers.length >= 8) removeTracer(lab.tracers[0]);
    return makeTracer({ key, pos: new THREE.Vector3(-0.08, 0, 0), vel: new THREE.Vector3(speed, 0, 0), color, realPerDisplay: DISPLAY_DISTANCE.efield / speed, maxStep: 0.0004 / speed, dotInterval: 0.12 });
  }
  if (mode === 'bfield') {
    const speed = state.values.speed * data.speed.unit;
    // The source always fires along +x; the angle control turns the field instead.
    const vel = new THREE.Vector3(speed, 0, 0);
    const period = 2 * Math.PI * data.m / (Math.abs(data.q) * state.values.field / 1000);
    // Every track stays until Clear tracks or Reset.
    return makeTracer({ key, pos: new THREE.Vector3(0, 0, B_SOURCE_Z / SCALE.bfield), vel, color, realPerDisplay: DISPLAY_DISTANCE.bfield / speed, maxStep: Math.min(0.0004 / speed, period / 300), trailSize: 9000, dotInterval: 0.15 });
  }
  if (mode === 'selector') {
    const reference = selectorReference(key);
    const fraction = Math.random();
    const speed = reference * (SPEED_SPREAD[0] + (SPEED_SPREAD[1] - SPEED_SPREAD[0]) * fraction);
    const bin = Math.min(HISTOGRAM_BINS - 1, Math.floor(fraction * HISTOGRAM_BINS));
    lab.emitted[bin] += 1;
    // Only finished tracks make room for new ones: a slow particle takes longer than this to reach the slit.
    if (lab.tracers.length >= 28) {
      const finished = lab.tracers.find(t => !t.alive);
      if (finished) removeTracer(finished);
    }
    const tracer = makeTracer({ key, pos: new THREE.Vector3(-0.08, 0, 0), vel: new THREE.Vector3(speed, 0, 0), color: speedColor(fraction), realPerDisplay: DISPLAY_DISTANCE.selector / reference, maxStep: 0.0003 / speed, trailSize: 900, dots: false });
    tracer.bin = bin;
    tracer.fraction = fraction;
    tracer.mesh.scale.setScalar(0.7);
    return tracer;
  }
  if (mode === 'cyclotron') {
    while (lab.tracers.length) removeTracer(lab.tracers[0]);
    lab.energy = [];
    lab.crossings = 0;
    lab.oscillatorPhase = 0;
    const fc = cyclotronFrequency(key);
    const tracer = makeTracer({ key, pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector3(0, 0, 0), color, realPerDisplay: CYCLOTRON_TURN_TIME === 0 ? 1 : 1 / fc / CYCLOTRON_TURN_TIME, maxStep: 1 / fc / 700, trailSize: 40000, dots: false });
    // A new injection starts a fresh trace at the same phase as the gap voltage.
    lab.scope.samples.fill(0);
    lab.scope.clock = 0;
    lab.scope.column = 0;
    lab.scope.value = gapVoltage(0) / (STEPPERS.gap.max * 1000);
    drawScope(lab.scope);
    tracer.lastSide = 0;
    return tracer;
  }
  return null;
}
// The speed that crossed fields would select for the default settings: the middle of the beam's spread.
function selectorReference(key) {
  const data = PARTICLES[key];
  return data.selectorVoltage.value / SELECTOR_GAP / (data.selectorField.value / 1000);
}
function removeTracer(tracer) {
  disposeObject(tracer.group);
  tracer.group.removeFromParent();
  lab.tracers.splice(lab.tracers.indexOf(tracer), 1);
  pickables = pickables.filter(mesh => mesh !== tracer.mesh);
}
function cyclotronStep(tracer) {
  // Past the edge of the dees there is no gap to cross.
  if (Math.hypot(tracer.pos.x, tracer.pos.z) > DEE_RADIUS) return;
  const side = Math.sign(tracer.pos.x);
  if (side !== 0 && tracer.lastSide !== 0 && side !== tracer.lastSide) lab.crossings += 1;
  if (side !== 0) tracer.lastSide = side;
}
const article = data => /^[aeiou]/i.test(data.name) ? 'an' : 'a';
function onFinish(tracer, outcome) {
  const name = tracer.data.name.toLowerCase();
  if (state.mode === 'efield') {
    if (outcome === 'screen') {
      const y = tracer.pos.y * 100;
      addSpot(tracer);
      setMath(readout, `${tracer.data.name.toUpperCase()} · ${y === 0 ? 'Landed at the center of the screen: with no field there is no force.' : `Landed ${Math.abs(y).toFixed(2)} cm ${y > 0 ? 'above' : 'below'} the center of the screen. ${tracer.q < 0 ? 'Negative charges are pulled towards the positive plate.' : 'Positive charges are pushed towards the negative plate.'}`}`);
    } else if (outcome === 'missed') {
      setMath(readout, `${tracer.data.name.toUpperCase()} · Missed the screen, passing its ${tracer.pos.y > 0 ? 'top' : 'bottom'} edge: the deflection was too big. Try a lower voltage, plates further apart or a faster particle.`);
    } else if (outcome === 'top' || outcome === 'bottom') {
      const plusOnTop = !state.swap;
      const hitPlus = (outcome === 'top') === plusOnTop;
      setMath(readout, `${tracer.data.name.toUpperCase()} · Hit the ${hitPlus ? 'positive' : 'negative'} plate: the deflection was too big. Try a lower voltage, plates further apart or a faster particle.`);
    }
  } else if (state.mode === 'bfield' && outcome === 'left') {
    // Judged from where and how it left, because the field may have been turned since it was fired.
    const { z } = bLocal(tracer.pos);
    const throughAnEnd = z <= B_REGION.zMin / 100 || z >= B_REGION.zMax / 100;
    const straight = tracer.vel.angleTo(tracer.vel0) < 1e-6;
    setMath(readout, `${tracer.data.name.toUpperCase()} · Left the field region. ${straight ? 'It moved along the field, so there was no force and its path was straight.' : throughAnEnd ? 'Its velocity along the field carried it away in a helix.' : 'Its circle was too big to fit inside the field.'}`);
  } else if (state.mode === 'selector') {
    if (outcome === 'passed') {
      lab.passed[tracer.bin] += 1;
      lab.flash = 1;
    }
  } else if (state.mode === 'cyclotron') {
    const energy = 0.5 * tracer.m * tracer.vel.lengthSq() / 1.602177e-13;
    setMath(readout, outcome === 'out'
      ? `${tracer.data.name.toUpperCase()} OUT · It left the edge of the dees with ${energy.toFixed(2)} MeV after ${Math.floor(lab.crossings / 2)} turns. Inject another, or change the field or gap voltage.`
      : `OUT OF STEP · After a minute the ${name} is still inside with only ${energy.toFixed(2)} MeV. Tune the oscillator to the cyclotron frequency.`);
    updateFireButton();
  }
}
function addSpot(tracer) {
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: particleColor(tracer.key) }));
  spot.rotation.y = -Math.PI / 2;
  spot.position.set(SCREEN_X * 100 - 0.02, tracer.pos.y * 100, tracer.pos.z * 100);
  spot.add(glow(particleColor(tracer.key), 1.2));
  spot.raycast = () => {};
  tracer.group.add(spot);
  tracer.spot = spot;
}

// ---------- Force arrow on the newest particle ----------
// Only the force is drawn, so it cannot be mistaken for the direction of motion.
// The velocity selector shows only the beam: its particles are colored by speed instead.
const arrowOrigin = new THREE.Vector3();
const forceVector = new THREE.Vector3();
function updateArrows() {
  const { force } = lab.arrows;
  force.visible = false;
  if (state.mode === 'selector') return;
  const tracer = [...lab.tracers].reverse().find(t => t.alive);
  if (!tracer) return;
  arrowOrigin.copy(tracer.pos).multiplyScalar(tracer.scale);
  fields(tracer.pos, tracer.t);
  const size = state.mode === 'cyclotron' ? 1.1 : 1.3;
  forceVector.crossVectors(tracer.vel, B).add(E).multiplyScalar(tracer.q);
  if (forceVector.lengthSq() > 0) setArrow(force, arrowOrigin, forceVector, size * 0.85);
}

// ---------- Readouts ----------
const sci = (value, digits = 2) => {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  // The exponent of the rounded value, so that 9.96 × 10⁵ reads 1.0 × 10⁶.
  const exponent = Number(value.toExponential(digits - 1).split('e')[1]);
  if (exponent >= -2 && exponent < 4) return value.toFixed(Math.max(0, digits - 1 - exponent)).replace('-', '−');
  const mantissa = value / 10 ** exponent;
  const superscript = String(exponent).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  return `${mantissa.toFixed(digits - 1).replace('-', '−')} × 10${superscript}`;
};
function row(label, value) {
  return `<div class="row"><span>${label}</span><span>${value}</span></div>`;
}
onMathReady(() => updateEquation());
document.addEventListener('sim-tab', () => { updateEquation(); drawGraph(); });
let shownEquation = '';
function updateEquation() {
  if (!lab) return;
  const data = particleData();
  const q = Math.abs(data.q);
  const v = state.values;
  let html = '';
  if (state.mode === 'efield') {
    const d = v.separation / 100;
    const field = v.voltage / d;
    const accel = q * field / data.m;
    const speed = v.speed * data.speed.unit;
    const time = PLATE_LENGTH / speed;
    const deflection = 0.5 * accel * time * time;
    // Beyond the plates there is no field, so the particle carries on in a straight line to the screen.
    const onScreen = deflection + accel * time * (SCREEN_X - PLATE_LENGTH / 2) / speed;
    const clears = deflection < d / 2 - PLATE_HIT_MARGIN;
    html = `<div class="formula">${mathHtml(String.raw`\(E = \dfrac{V}{d}\) · \(F = qE\) · \(a = \dfrac{F}{m}\)`, 'E = V/d · F = qE · a = F/m')}</div>`
      + row(mathHtml(String.raw`Field \(E\)`, 'Field E'), `${sci(field)} V/m`)
      + row(mathHtml(String.raw`Force \(F\)`, 'Force F'), `${sci(q * field)} N`)
      + row(mathHtml(String.raw`Acceleration \(a\)`, 'Acceleration a'), `${sci(accel)} m/s²`)
      + row('Time between plates', `${sci(time)} s`)
      + row(mathHtml(String.raw`Deflection at the end of the plates, \(\dfrac{1}{2}at^2\)`, 'Deflection at the end of the plates, ½at²'), clears ? `<b>${(deflection * 100).toFixed(2)} cm</b>` : `<b>hits the plate</b>`)
      + (clears ? row('Position on the screen', onScreen <= SCREEN_HALF ? `${(onScreen * 100).toFixed(2)} cm from the center` : 'misses the screen') : '');
  } else if (state.mode === 'bfield') {
    const field = v.field / 1000;
    const speed = v.speed * data.speed.unit;
    const angle = THREE.MathUtils.degToRad(v.angle);
    const radius = data.m * speed * Math.sin(angle) / (q * field);
    const period = 2 * Math.PI * data.m / (q * field);
    html = `<div class="formula">${mathHtml(String.raw`\(r = \dfrac{mv}{qB}\) · \(T = \dfrac{2\pi m}{qB}\)`, 'r = mv/(qB) · T = 2πm/(qB)')}</div>`
      + row(mathHtml(String.raw`Force \(qvB\sin\theta\)`, 'Force qvB sin θ'), `${sci(q * speed * field * Math.sin(angle))} N`)
      + row(mathHtml(String.raw`Radius \(r\)`, 'Radius r'), `<b>${(radius * 100).toFixed(2)} cm</b>`)
      + row(mathHtml(String.raw`Period \(T\)`, 'Period T'), `${sci(period)} s`)
      + row(mathHtml(String.raw`Frequency \(f\)`, 'Frequency f'), `${sci(1 / period)} Hz`)
      + (v.angle < 90 ? row(mathHtml(String.raw`Pitch \(v\cos\theta \times T\)`, 'Pitch v cos θ × T'), `${(speed * Math.cos(angle) * period * 100).toFixed(1)} cm`) : '');
  } else if (state.mode === 'selector') {
    const field = v.selectorVoltage / SELECTOR_GAP;
    const flux = v.selectorField / 1000;
    const selected = field / flux;
    const passed = lab.passed.reduce((a, b) => a + b, 0);
    const emitted = lab.emitted.reduce((a, b) => a + b, 0);
    html = `<div class="formula">${mathHtml(String.raw`\(qE = qvB \;\Rightarrow\; v = \dfrac{E}{B}\)`, 'qE = qvB  ⇒  v = E/B')}</div>`
      + row(mathHtml(String.raw`\(E = \dfrac{V}{d}\)`, 'E = V/d'), `${sci(field)} V/m`)
      + row(mathHtml(String.raw`\(B\)`, 'B'), `${sci(flux)} T`)
      + row('Selected speed', `<b>${sci(selected)} m/s</b>`)
      + row('Through the slit', `${passed} of ${emitted}`);
    const reference = selectorReference(state.particle.selector);
    const ratio = selected / reference;
    if (ratio < SPEED_SPREAD[0] || ratio > SPEED_SPREAD[1]) html += `<div class="status warn">No particle in the beam has this speed.</div>`;
  } else if (state.mode === 'cyclotron') {
    const fc = cyclotronFrequency();
    const tracer = lab.tracers[0];
    const energy = tracer ? 0.5 * tracer.m * tracer.vel.lengthSq() / 1.602177e-13 : 0;
    const radius = tracer ? Math.hypot(tracer.pos.x, tracer.pos.z) : 0;
    const maxEnergy = (q * v.cycField * DEE_RADIUS) ** 2 / (2 * data.m) / 1.602177e-13;
    // Shown as a fraction of the speed of light: this model ignores relativity, which starts to
    // matter (a 1% longer orbit time) at about 0.14c.
    const edgeSpeed = q * v.cycField * DEE_RADIUS / data.m;
    const tuned = Math.abs(v.frequency * 1e6 - fc) / fc < 0.002;
    html = `<div class="formula">${mathHtml(String.raw`\(f = \dfrac{qB}{2\pi m}\) · \(E_{\mathrm{k}} = \dfrac{q^2B^2R^2}{2m}\)`, 'f = qB/2πm · Eₖ = q²B²R²/2m')}</div>`
      + row(mathHtml(String.raw`Cyclotron \(f\)`, 'Cyclotron f'), `${(fc / 1e6).toFixed(2)} MHz`)
      + row(mathHtml(String.raw`Oscillator \(f\)`, 'Oscillator f'), `${v.frequency.toFixed(2)} MHz`)
      + row('Kinetic energy', `<b>${energy.toFixed(2)} MeV</b>`)
      + row('Radius · turns', `${(radius * 100).toFixed(1)} cm · ${Math.floor(lab.crossings / 2)}`)
      + row(mathHtml(String.raw`Maximum \(E_{\mathrm{k}}\) (\(R = 50\) cm)`, 'Maximum Eₖ (R = 50 cm)'), `${maxEnergy.toFixed(2)} MeV`)
      + row(mathHtml(String.raw`Speed at the edge, \(\dfrac{qBR}{m}\)`, 'Speed at the edge, qBR/m'), `${sci(edgeSpeed)} m/s = ${(edgeSpeed / LIGHT_SPEED).toFixed(2)}c`)
      + `<div class="status ${tuned ? 'good' : 'warn'}">${tuned ? '✓ Tuned: in step with the particle.' : 'Not tuned: the particle will drift out of step.'}</div>`
      + (edgeSpeed / LIGHT_SPEED > 0.14 ? `<div class="status warn">At this speed a real particle’s orbit time grows by more than 1%, so a real cyclotron would fall out of step. This model leaves relativity out.</div>` : '');
  }
  // Rewritten only when it changes, so the text can be selected.
  if (html === shownEquation) return;
  shownEquation = html;
  $('equation').innerHTML = html;
}

// ---------- Graphs ----------
function prepareCanvas(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return null;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}
function drawGraph() {
  const prepared = prepareCanvas($('graph-canvas'));
  if (!prepared || !lab) return;
  const { ctx, w, h } = prepared;
  const c = palette.css;
  const box = { x0: 30, x1: w - 8, y0: 18, y1: h - 18 };
  const X = (value, min, max) => box.x0 + (value - min) / (max - min || 1) * (box.x1 - box.x0);
  const Y = (value, min, max) => box.y1 - (value - min) / (max - min || 1) * (box.y1 - box.y0);
  ctx.font = `600 10px ${c['font-mono']}`;
  ctx.lineWidth = 1;
  ctx.strokeStyle = c.textSecondary;
  ctx.beginPath();
  ctx.moveTo(box.x0, box.y0);
  ctx.lineTo(box.x0, box.y1);
  ctx.lineTo(box.x1, box.y1);
  ctx.stroke();
  const legend = items => {
    let x = box.x0 + 4;
    ctx.textAlign = 'left';
    for (const [label, color] of items) {
      ctx.fillStyle = color;
      ctx.fillText(label, x, 11);
      x += ctx.measureText(label).width + 12;
    }
  };
  const plot = (points, color, dashed = false) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  ctx.fillStyle = c.textSecondary;
  ctx.textAlign = 'right';
  if (state.mode === 'efield' || state.mode === 'bfield') {
    const tracer = [...lab.tracers].reverse()[0];
    const span = state.mode === 'efield' ? 5 : 8;
    ctx.fillText('time →', box.x1, box.y1 + 13);
    if (state.mode === 'efield') {
      legend([['v across', c.velocity], ['v towards a plate', c.force]]);
      ctx.fillText('0', box.x0 - 4, box.y1);
    } else {
      legend([['speed |v|', c.velocity], ['vₓ', c.force], ['kinetic energy', c.alpha]]);
      ctx.fillText('0', box.x0 - 4, (box.y0 + box.y1) / 2 + 3);
      ctx.strokeStyle = c['card-border'];
      ctx.beginPath();
      ctx.moveTo(box.x0, (box.y0 + box.y1) / 2);
      ctx.lineTo(box.x1, (box.y0 + box.y1) / 2);
      ctx.stroke();
    }
    if (!tracer || tracer.history.length < 2) return;
    const t1 = Math.max(span, tracer.displayTime);
    const t0 = t1 - span;
    const v0 = tracer.speed0;
    const points = tracer.history.filter(p => p[0] >= t0);
    if (state.mode === 'efield') {
      const top = Math.max(1.2, ...points.map(p => Math.abs(p[2]) / v0 * 1.1));
      plot(points.map(p => [X(p[0], t0, t1), Y(p[1] / v0, 0, top)]), c.velocity);
      plot(points.map(p => [X(p[0], t0, t1), Y(Math.abs(p[2]) / v0, 0, top)]), c.force);
    } else {
      plot(points.map(p => [X(p[0], t0, t1), Y(p[4] / v0, -1.2, 1.2)]), c.velocity);
      plot(points.map(p => [X(p[0], t0, t1), Y(p[1] / v0, -1.2, 1.2)]), c.force);
      plot(points.map(p => [X(p[0], t0, t1), Y((p[4] / v0) ** 2 * 0.9, -1.2, 1.2)]), c.alpha, true);
    }
    return;
  }
  if (state.mode === 'selector') {
    const reference = selectorReference(state.particle.selector);
    const [lo, hi] = SPEED_SPREAD;
    const top = Math.max(4, ...lab.emitted);
    legend([['emitted', c.textSecondary], ['through the slit', c.alpha], ['E/B', c.force]]);
    ctx.fillStyle = c.textSecondary;
    ctx.textAlign = 'left';
    ctx.fillText(`${sci(reference * lo)}`, box.x0, box.y1 + 13);
    ctx.textAlign = 'right';
    ctx.fillText(`${sci(reference * hi)} m/s`, box.x1, box.y1 + 13);
    const barWidth = (box.x1 - box.x0) / HISTOGRAM_BINS;
    for (let i = 0; i < HISTOGRAM_BINS; i++) {
      const x = box.x0 + i * barWidth + 1;
      const emittedHeight = box.y1 - Y(lab.emitted[i], 0, top);
      const passedHeight = box.y1 - Y(lab.passed[i], 0, top);
      ctx.strokeStyle = c.textSecondary;
      ctx.strokeRect(x, box.y1 - emittedHeight, barWidth - 2, emittedHeight);
      ctx.fillStyle = c.alpha;
      ctx.fillRect(x, box.y1 - passedHeight, barWidth - 2, passedHeight);
    }
    const selected = state.values.selectorVoltage / SELECTOR_GAP / (state.values.selectorField / 1000) / reference;
    if (selected >= lo && selected <= hi) {
      const x = X(selected, lo, hi);
      ctx.strokeStyle = c.force;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, box.y0);
      ctx.lineTo(x, box.y1);
      ctx.stroke();
    }
    return;
  }
  if (state.mode === 'cyclotron') {
    const data = particleData();
    const maxEnergy = (Math.abs(data.q) * state.values.cycField * DEE_RADIUS) ** 2 / (2 * data.m) / 1.602177e-13;
    const points = lab.energy;
    const t1 = Math.max(10, points.length ? points[points.length - 1][0] : 0);
    const top = maxEnergy * 1.15;
    legend([['kinetic energy / MeV', c.alpha], ['maximum', c.force]]);
    ctx.fillStyle = c.textSecondary;
    ctx.textAlign = 'right';
    ctx.fillText('time →', box.x1, box.y1 + 13);
    ctx.fillText(`${maxEnergy.toFixed(1)}`, box.x0 - 3, Y(maxEnergy, 0, top) + 3);
    ctx.fillText('0', box.x0 - 3, box.y1);
    plot([[box.x0, Y(maxEnergy, 0, top)], [box.x1, Y(maxEnergy, 0, top)]], c.force, true);
    if (points.length > 1) plot(points.map(([t, k]) => [X(t, 0, t1), Y(k, 0, top)]), c.alpha);
  }
}

// ---------- Camera ----------
function flyTo({ direction, distance, target = controls.target }) {
  const offset = camera.position.clone().sub(controls.target);
  const from = new THREE.Spherical().setFromVector3(offset);
  const dir = (direction || offset).clone().normalize();
  const to = new THREE.Spherical().setFromVector3(dir.multiplyScalar(THREE.MathUtils.clamp(distance, controls.minDistance, controls.maxDistance)));
  to.phi = THREE.MathUtils.clamp(to.phi, 0.1, Math.PI - 0.1);
  let turn = to.theta - from.theta;
  turn = ((turn + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  to.theta = from.theta + turn;
  cameraTween = { from, to, fromTarget: controls.target.clone(), toTarget: target.clone(), t: 0, duration: reducedMotion ? 0 : 0.9 };
  stepCamera(0);
}
function stepCamera(delta) {
  if (!cameraTween) return;
  cameraTween.t += delta;
  const k = cameraTween.duration ? ease(Math.min(1, cameraTween.t / cameraTween.duration)) : 1;
  const { from, to, fromTarget, toTarget } = cameraTween;
  controls.target.lerpVectors(fromTarget, toTarget, k);
  const spherical = new THREE.Spherical(
    THREE.MathUtils.lerp(from.radius, to.radius, k),
    THREE.MathUtils.lerp(from.phi, to.phi, k),
    THREE.MathUtils.lerp(from.theta, to.theta, k)
  );
  camera.position.setFromSpherical(spherical).add(controls.target);
  camera.lookAt(controls.target);
  if (k < 1) return;
  cameraTween = null;
  // The viewer may have changed shape on the way.
  if (!userMoved) resetView();
}
function nudgeCamera(dTheta, dPhi, zoom = 1) {
  cameraTween = null;
  userMoved = true;
  const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  spherical.theta += dTheta;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi + dPhi, 0.1, Math.PI - 0.1);
  spherical.radius = THREE.MathUtils.clamp(spherical.radius * zoom, controls.minDistance, controls.maxDistance);
  camera.position.setFromSpherical(spherical).add(controls.target);
  controls.update();
}
// Until the user moves the camera, keep the home view fitted to the viewer as it resizes.
let userMoved = false;
// Pressing on the view is not moving it: a tap on a part leaves the view the home one.
let dragging = false;
controls.addEventListener('start', () => {
  dragging = true;
  if (!cameraTween) return;
  cameraTween = null;
  userMoved = true;
});
controls.addEventListener('change', () => { if (dragging) userMoved = true; });
controls.addEventListener('end', () => { dragging = false; });
// A drag that is still coasting must not carry the view on after something else has moved it.
function stopCoasting() {
  const position = camera.position.clone();
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  camera.position.copy(position);
}
function fitDistance({ w, h }) {
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max(h / tan, w / (tan * camera.aspect));
}
function homeView() {
  const home = HOME[state.mode];
  return { direction: new THREE.Vector3(...home.direction).normalize(), target: new THREE.Vector3(...home.target), distance: fitDistance(home.extent) };
}
function resetView(animate = false) {
  stopCoasting();
  userMoved = false;
  const { direction, target, distance } = homeView();
  if (animate) {
    flyTo({ direction, distance, target });
    return;
  }
  cameraTween = null;
  controls.reset();
  controls.target.copy(target);
  camera.position.copy(direction.multiplyScalar(distance)).add(target);
  controls.update();
}

// ---------- Selection and picking ----------
const raycaster = new THREE.Raycaster();
raycaster.params.Line.threshold = 0.1;
const pointer = new THREE.Vector2();
// A mesh inside a hidden group keeps its own visible flag, so check its ancestors too.
function isShown(object) {
  for (let current = object; current; current = current.parent) {
    if (!current.visible) return false;
  }
  return true;
}
function pick(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables.filter(isShown), false);
  return hits.find(hit => PARTS[hit.object.userData.part])?.object || null;
}
function select(mesh) {
  if (selected?.material?.emissive) {
    selected.material.emissive.copy(selected.userData.savedEmissive);
    selected.material.emissiveIntensity = selected.userData.savedIntensity;
  }
  selected = null;
  if (!mesh) return;
  const key = mesh.userData.part;
  setMath(readout, describe(key));
  highlight(mesh);
}
function highlight(mesh) {
  const key = mesh?.userData.part;
  const mat = Array.isArray(mesh?.material) ? null : mesh?.material;
  if (mat?.emissive && !['particle', 'efield', 'bfield', 'dee', 'pole'].includes(key)) {
    mesh.userData.savedEmissive = mat.emissive.clone();
    mesh.userData.savedIntensity = mat.emissiveIntensity;
    selected = mesh;
  }
}
// Rebuild the scene with the same part highlighted.
function keepHighlight(rebuildAll) {
  const alike = key => pickables.filter(mesh => mesh.userData.part === key);
  const key = selected?.userData.part;
  const nth = key ? alike(key).indexOf(selected) : -1;
  rebuildAll();
  if (nth >= 0) highlight(alike(key)[nth]);
}
function describe(key) {
  if (key === 'particle') {
    const data = particleData();
    return `${data.name.toUpperCase()} · Charge ${data.q > 0 ? '+' : '−'}${sci(Math.abs(data.q))} C · Mass ${sci(data.m)} kg. ${PARTS[state.mode === 'selector' ? 'particleSelector' : 'particle'].split('· ')[1]}`;
  }
  if (key === 'bfield' && state.mode === 'bfield' && state.reverseB) return PARTS.bfieldOut;
  return PARTS[key];
}
let pointerStart = null;
// A second finger makes it a pinch, not a tap.
renderer.domElement.addEventListener('pointerdown', event => { pointerStart = event.isPrimary ? [event.clientX, event.clientY] : null; });
renderer.domElement.addEventListener('pointerup', event => {
  if (!pointerStart || Math.hypot(event.clientX - pointerStart[0], event.clientY - pointerStart[1]) > 6) return;
  pointerStart = null;
  const mesh = pick(event.clientX, event.clientY);
  if (mesh) select(mesh);
});
renderer.domElement.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || event.buttons) return;
  viewer.classList.toggle('is-hovering', Boolean(pick(event.clientX, event.clientY)));
});
renderer.domElement.addEventListener('pointerleave', () => viewer.classList.remove('is-hovering'));

// ---------- Controls ----------
function setPlaying(playing) {
  state.playing = playing;
  const button = $('motion');
  button.setAttribute('aria-pressed', String(state.playing));
  $('motion-label').textContent = state.playing ? 'Pause motion' : 'Play motion';
  $('motion-icon').setAttribute('d', state.playing ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5v14l11-7z');
}
$('motion').addEventListener('click', () => setPlaying(!state.playing));
const FIRE_ICON = 'M5 12h12M12 6l6 6-6 6';
const STOP_ICON = 'M7 7h10v10H7z';
function updateFireButton() {
  const button = $('fire');
  const data = particleData();
  const name = `${article(data)} ${data.name.toLowerCase()}`;
  const beamOn = state.mode === 'selector' && state.beam;
  if (state.mode === 'selector') $('fire-label').textContent = state.beam ? 'Stop the beam' : 'Start the beam';
  else $('fire-label').textContent = state.mode === 'cyclotron' ? `Inject ${name}` : `Fire ${name}`;
  button.setAttribute('aria-pressed', String(beamOn));
  $('fire-icon').setAttribute('d', beamOn ? STOP_ICON : FIRE_ICON);
}
$('fire').addEventListener('click', () => {
  if (!lab) return;
  if (!state.playing) setPlaying(true);
  if (state.mode === 'selector') {
    state.beam = !state.beam;
    lab.spawnClock = 1;
    updateFireButton();
    setMath(readout, state.beam
      ? 'BEAM ON · Particles leave the source with a spread of speeds, colored from slow (blue) to fast (orange). Watch which ones reach the detector.'
      : 'BEAM OFF · The histogram keeps the count. Change E or B, then start the beam again.');
    return;
  }
  fireTracer();
  const data = particleData();
  setMath(readout, state.mode === 'cyclotron'
    ? `${data.name.toUpperCase()} INJECTED · It starts at rest in the gap. Each time it crosses the gap it gains up to ${state.values.gap * Math.abs(data.q / 1.602177e-19)} keV.`
    : `${data.name.toUpperCase()} FIRED · The magenta arrow is the force on it. The dots mark equal time intervals.`);
});
function clearTracks() {
  if (!lab) return;
  while (lab.tracers.length) removeTracer(lab.tracers[0]);
  lab.emitted.fill(0);
  lab.passed.fill(0);
  if (lab.energy) lab.energy = [];
  lab.crossings = 0;
  updateEquation();
  drawGraph();
}
$('clear').addEventListener('click', () => {
  clearTracks();
  setMath(readout, 'TRACKS CLEARED · Ready for the next particle.');
});
// Reset is a full reset of this tab: tracks cleared, every control back to its starting value,
// motion resumed and the starting view and readout restored.
const DEFAULT_PARTICLE = { ...state.particle };
function resetScene() {
  const mode = state.mode;
  state.particle[mode] = DEFAULT_PARTICLE[mode];
  if (mode === 'efield') state.swap = false;
  if (mode === 'bfield') state.reverseB = false;
  if (mode === 'cyclotron') state.autotune = true;
  state.showE = true;
  state.showB = true;
  for (const key of CONTROLS[mode].steppers) state.values[key] = stepperSpec(key).value;
  setPlaying(!reducedMotion);
  selectMode(mode, false);
}
$('reset').addEventListener('click', resetScene);

// The sliders move in whole steps; a typed value is kept to this many more decimal places than are usually shown.
const EXTRA_DECIMALS = 2;
// A setting's value as text: its usual decimal places, or more if a finer value was typed.
function valueText(key) {
  const spec = stepperSpec(key);
  const value = state.values[key];
  let decimals = spec.decimals;
  while (decimals < spec.decimals + EXTRA_DECIMALS && Math.abs(value - Number(value.toFixed(decimals))) > 1e-9) decimals += 1;
  return value.toFixed(decimals);
}
function setValue(key, value, { user = false } = {}) {
  const spec = stepperSpec(key);
  const previous = state.values[key];
  // An empty or unreadable entry leaves the value as it was.
  if (Number.isFinite(value)) {
    const next = Number(THREE.MathUtils.clamp(value, spec.min, spec.max).toFixed(spec.decimals + EXTRA_DECIMALS));
    if (key === 'frequency') setOscillatorFrequency(next);
    else state.values[key] = next;
  }
  const input = $(`input-${key}`);
  if (input) {
    const tuned = key === 'frequency' && state.autotune && !user;
    input.value = tuned ? state.values[key].toFixed(spec.decimals) : valueText(key);
    $(`slider-${key}`).value = state.values[key];
  }
  onValueChange(key, user, previous !== state.values[key]);
}
function onValueChange(key, user, changed) {
  if (!lab) return;
  if (key === 'separation' && lab.kind === 'efield' && changed) rebuild();
  if (key === 'frequency' && user && changed && state.autotune) {
    state.autotune = false;
    const button = document.querySelector('[data-toggle=autotune]');
    button?.setAttribute('aria-pressed', 'false');
  }
  if (key === 'cycField' && state.autotune) tune();
  if (key === 'angle') {
    if (user && changed && lab.kind === 'bfield') {
      const angle = state.values.angle;
      setMath(readout, angle === 90
        ? 'FIELD AT 90° · The field is at right angles to the velocity, so the path is a circle.'
        : angle === 0
          ? 'FIELD AT 0° · The field is parallel to the velocity, so there is no magnetic force and the path is straight.'
          : `FIELD AT ${angle}° · The field now makes ${angle}° with the velocity. The part of the velocity along the field is unchanged, so the path is a helix.`);
    }
  }
  updateFieldLines();
  updateEquation();
  drawGraph();
}
function tune() {
  if (state.mode !== 'cyclotron') return;
  setValue('frequency', cyclotronFrequency() / 1e6);
}
function buildControls() {
  const container = $('controls');
  container.replaceChildren();
  const config = CONTROLS[state.mode];
  const particles = MODE_PARTICLES[state.mode];
  const chooser = document.createElement('div');
  chooser.className = 'field section';
  chooser.setAttribute('role', 'group');
  chooser.setAttribute('aria-labelledby', 'label-particle');
  chooser.innerHTML = '<span class="section-title" id="label-particle">Particle</span>';
  const choices = document.createElement('div');
  choices.className = 'choice-row segmented';
  for (const key of particles) {
    const data = PARTICLES[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = `<i class="chip" style="background:var(--${data.color});color:var(--${data.color}-ink)">${data.symbol}</i>${data.name}`;
    button.setAttribute('aria-pressed', String(state.particle[state.mode] === key));
    button.addEventListener('click', () => chooseParticle(key));
    choices.appendChild(button);
  }
  chooser.appendChild(choices);
  container.appendChild(chooser);
  const settings = document.createElement('div');
  settings.className = 'section';
  settings.innerHTML = '<span class="section-title">Settings</span>';
  container.appendChild(settings);
  for (const key of config.steppers) {
    const spec = stepperSpec(key);
    const field = document.createElement('div');
    field.className = 'field setting ranged';
    field.dataset.setting = key;
    field.setAttribute('role', 'group');
    field.setAttribute('aria-labelledby', `label-${key}`);
    field.innerHTML = `<span class="setting-label" id="label-${key}"></span><input type="number" id="input-${key}" min="${spec.min}" max="${spec.max}" step="${spec.step}" inputmode="decimal" aria-label="${spec.aria}"><input type="range" id="slider-${key}" min="${spec.min}" max="${spec.max}" step="${spec.step}" aria-label="${spec.aria}">`;
    settings.appendChild(field);
    setMath($(`label-${key}`), spec.label);
    $(`slider-${key}`).addEventListener('input', event => setValue(key, Number(event.target.value), { user: true }));
    $(`input-${key}`).addEventListener('change', event => setValue(key, event.target.value.trim() === '' ? NaN : Number(event.target.value), { user: true }));
    if (state.values[key] === undefined) state.values[key] = spec.value;
    setValue(key, state.values[key]);
  }
  if (config.toggles.length) {
    const field = document.createElement('div');
    field.className = 'field section';
    field.innerHTML = '<span class="section-title">Try this</span>';
    const rowElement = document.createElement('div');
    rowElement.className = 'switch-list';
    for (const [key, label] of config.toggles) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'switch';
      button.dataset.toggle = key;
      button.innerHTML = `<span class="switch-label">${label}</span><span class="switch-track" aria-hidden="true"></span>`;
      button.setAttribute('aria-pressed', String(Boolean(state[key])));
      button.addEventListener('click', () => toggle(key, button));
      rowElement.appendChild(button);
    }
    field.appendChild(rowElement);
    container.appendChild(field);
  }
  const show = document.createElement('div');
  show.className = 'field section';
  show.setAttribute('role', 'group');
  show.setAttribute('aria-labelledby', 'label-show');
  show.innerHTML = '<span class="section-title" id="label-show">Show field lines</span>';
  const showRow = document.createElement('div');
  showRow.className = 'switch-list';
  for (const kind of MODE_FIELDS[state.mode]) {
    const { name, color } = FIELD_KINDS[kind];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'switch';
    button.dataset.show = kind;
    button.innerHTML = `<span class="switch-label"><i class="chip" style="background:var(--${color});color:var(--${color}-ink)">${kind}</i>${name} field</span><span class="switch-track" aria-hidden="true"></span>`;
    button.addEventListener('click', () => showField(kind, !state[`show${kind}`]));
    showRow.appendChild(button);
  }
  show.appendChild(showRow);
  container.appendChild(show);
  updateFieldToggles();
  if (state.mode === 'cyclotron' && state.autotune) tune();
}
// Hiding a field only hides its drawing: it still acts on the particles.
const FIELD_KINDS = { E: { name: 'Electric', color: 'e-field', legend: 'efield' }, B: { name: 'Magnetic', color: 'field', legend: 'bfield' } };
const MODE_FIELDS = { efield: ['E'], bfield: ['B'], selector: ['E', 'B'], cyclotron: ['E', 'B'] };
function updateFieldToggles() {
  for (const [kind, { legend }] of Object.entries(FIELD_KINDS)) {
    const shown = state[`show${kind}`];
    document.querySelector(`[data-show=${kind}]`)?.setAttribute('aria-pressed', String(shown));
    document.querySelector(`[data-legend=${legend}]`).classList.toggle('is-off', !shown);
  }
}
function showField(kind, shown) {
  state[`show${kind}`] = shown;
  if (lab) lab.fieldGroups[kind].visible = shown;
  updateFieldToggles();
  const name = FIELD_KINDS[kind].name.toUpperCase();
  setMath(readout, shown
    ? `${name} FIELD SHOWN · The arrows show the direction of the field. The closer the lines, the stronger the field.`
    : `${name} FIELD HIDDEN · Only the drawing is hidden: the field still acts on the particles.`);
}
// Each particle needs its own ranges, so choosing one resets its settings to sensible values.
function chooseParticle(key) {
  if (key === state.particle[state.mode]) return;
  // Keep magnetic paths for comparison, but end their motion before applying the new
  // species' field strength: an electron would curl into a tiny orbit in a proton's field.
  if (state.mode === 'bfield') {
    for (const tracer of lab.tracers) {
      if (tracer.alive) finish(tracer, 'archived');
    }
    updateArrows();
  }
  const before = { ...state.values };
  state.particle[state.mode] = key;
  for (const stepper of CONTROLS[state.mode].steppers) {
    if (STEPPERS[stepper].from) state.values[stepper] = particleData()[STEPPERS[stepper].from].value;
  }
  // Old tracks would feel the new particle's field settings, so start afresh (the E-field and
  // magnetic field tabs keep them to compare until Clear tracks or Reset).
  if (state.mode !== 'efield' && state.mode !== 'bfield') {
    state.beam = false;
    clearTracks();
  }
  buildControls();
  // Briefly mark the settings that changed, so the reset is visible where it happened.
  for (const stepper of CONTROLS[state.mode].steppers) {
    if (before[stepper] !== state.values[stepper]) document.querySelector(`[data-setting=${stepper}]`)?.classList.add('is-changed');
  }
  updateFireButton();
  const data = particleData();
  setMath(readout, `${data.name.toUpperCase()} · Charge ${data.q > 0 ? '+' : '−'}${sci(Math.abs(data.q))} C · Mass ${sci(data.m)} kg. The settings were reset to suit it.${state.mode === 'bfield' ? ' Previous paths are kept for comparison; fire to start the new particle.' : ''}`);
}
const TOGGLE_MESSAGES = {
  swap: () => 'POLARITY SWAPPED · The field now points the other way, so every particle bends the other way.',
  reverseB: () => 'FIELD REVERSED · The magnetic force reverses, so the particle circles the other way round.',
  autotune: () => state.autotune
    ? String.raw`AUTO-TUNE ON · The oscillator frequency follows \(f = \dfrac{qB}{2\pi m}\).`
    : 'AUTO-TUNE OFF · Step the frequency away from the cyclotron frequency and inject a particle.'
};
function toggle(key, button) {
  state[key] = !state[key];
  button.setAttribute('aria-pressed', String(state[key]));
  if (key === 'swap' || key === 'reverseB') rebuild();
  if (key === 'autotune' && state.autotune) tune();
  setMath(readout, TOGGLE_MESSAGES[key]());
  updateEquation();
  drawGraph();
}
// Rebuild the apparatus. The magnetic field tab keeps its tracks until Clear tracks or Reset; elsewhere
// the old tracks no longer match the new settings, so they are cleared.
function rebuild() {
  buildMode(false, { keepTracks: state.mode === 'bfield' });
}

viewer.addEventListener('keydown', event => {
  const step = 0.12;
  const actions = {
    ArrowLeft: () => nudgeCamera(-step, 0),
    ArrowRight: () => nudgeCamera(step, 0),
    ArrowUp: () => nudgeCamera(0, -step),
    ArrowDown: () => nudgeCamera(0, step),
    '+': () => nudgeCamera(0, 0, 0.88),
    '=': () => nudgeCamera(0, 0, 0.88),
    '-': () => nudgeCamera(0, 0, 1.14),
    _: () => nudgeCamera(0, 0, 1.14),
    Home: () => resetView(true),
    0: () => resetView(true)
  };
  // With a modifier the key is the browser's own shortcut, such as zooming the page.
  if (!actions[event.key] || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  actions[event.key]();
});

// ---------- Mode selection ----------
const DEFAULT_READOUT = {
  efield: 'PARALLEL PLATES · The top plate is positive, so the field points down. Choose a particle and press “Fire”, then change one setting at a time and compare the tracks. Tap a part to find out what it does.',
  bfield: 'UNIFORM MAGNETIC FIELD · At 90° the field points into the screen (away from you). Fire a particle from the source at the center, then change the speed, the field or the particle. Set the field angle to 45° for a helix.',
  selector: 'VELOCITY SELECTOR · An electric field (down) and a magnetic field (into the screen) between the same plates. Start the beam, then change the voltage or the field until a different color passes.',
  cyclotron: 'CYCLOTRON · Two hollow dees between the poles of a magnet, with an alternating voltage across the gap. Inject a particle, then compare a stronger field, a bigger gap voltage or a mistuned frequency.'
};
const LEGEND = {
  efield: ['efield', 'force'],
  bfield: ['bfield', 'force'],
  selector: ['efield', 'bfield', 'speed'],
  cyclotron: ['efield', 'bfield', 'force']
};
const GRAPH_LABELS = {
  efield: 'Graph of the velocity components against time',
  bfield: 'Graph of speed, one velocity component and kinetic energy against time',
  selector: 'Histogram of the speeds emitted and the speeds that pass through the slit',
  cyclotron: 'Graph of kinetic energy against time, with the maximum energy'
};
function buildMode(animate, { keepTracks = false } = {}) {
  const kept = keepTracks && lab?.kind === state.mode ? lab : null;
  kept?.tracks.removeFromParent();
  clearStage();
  if (state.mode === 'efield') buildEField();
  else if (state.mode === 'bfield') buildBField();
  else if (state.mode === 'selector') buildSelector();
  else buildCyclotron();
  updateFieldLines();
  if (kept) restoreTracks(kept);
  const shadow = { efield: [-4.2, 26, 1], bfield: [-10, 26, 2], selector: [-3, 22, 1], cyclotron: [-1.55, 14, 0] }[state.mode];
  floorShadow.position.set(state.mode === 'efield' ? 2 : 0, shadow[0], 0);
  floorShadow.scale.set(shadow[1], shadow[1] * 0.6, 1);
  floorShadow.visible = state.mode !== 'bfield';
  floorShadow.material.opacity = palette.dark ? 0.7 : 0.28;
  if (animate) fadeIn = { t: 0 };
  updateFireButton();
  updateEquation();
  drawGraph();
}
// Put kept tracks, counts and graphs into the new apparatus, recolored for the current theme.
const KEPT_KEYS = ['tracks', 'tracers', 'time', 'spawnClock', 'emitted', 'passed', 'flash', 'energy', 'crossings', 'oscillatorPhase'];
function restoreTracks(kept) {
  lab.tracks.removeFromParent();
  for (const key of KEPT_KEYS) lab[key] = kept[key];
  lab.group.add(lab.tracks);
  if (lab.scope) {
    for (const key of ['clock', 'column', 'value']) lab.scope[key] = kept.scope[key];
    lab.scope.samples.set(kept.scope.samples);
    drawScope(lab.scope);
  }
  for (const tracer of lab.tracers) {
    const color = tracer.fraction === undefined ? particleColor(tracer.key) : speedColor(tracer.fraction);
    tracer.mesh.material.color.copy(color);
    tracer.mesh.material.emissive.copy(color);
    tracer.spot?.material.color.copy(color);
    for (const marker of [tracer.mesh, tracer.spot]) {
      const halo = marker?.children[0]?.material;
      if (!halo) continue;
      halo.color.copy(color);
      halo.opacity = palette.dark ? 0.7 : 0.4;
      halo.blending = palette.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      halo.needsUpdate = true;
    }
    tracer.line.material.color.copy(color);
    tracer.dotMesh?.material.color.copy(color);
    pickables.push(tracer.mesh);
  }
}
// Two experiments have a speed setting, each for its own particle, so each keeps its own value.
const savedSpeeds = {};
function selectMode(mode, animate = true) {
  const previous = state.mode;
  state.mode = mode;
  if (previous !== mode) {
    savedSpeeds[previous] = state.values.speed;
    state.values.speed = savedSpeeds[mode];
  }
  state.beam = false;
  const data = MODES[mode];
  document.body.dataset.mode = mode;
  cameraTween = null;
  for (const key of CONTROLS[mode].steppers) {
    if (state.values[key] === undefined) state.values[key] = stepperSpec(key).value;
  }
  if (mode === 'cyclotron' && state.autotune) state.values.frequency = cyclotronFrequency() / 1e6;
  buildMode(animate && previous !== mode);
  buildControls();
  updateFireButton();
  document.querySelectorAll('[data-legend]').forEach(item => { item.hidden = !LEGEND[mode].includes(item.dataset.legend); });
  setMath(readout, DEFAULT_READOUT[mode]);
  for (const [id, key] of Object.entries({ 'mode-heading': 'heading', description: 'description', evidence: 'evidence', deeper: 'deeper' })) setMath($(id), data[key]);
  document.querySelectorAll('.models [data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  viewer.setAttribute('aria-label', `${data.title}. ${data.heading} Drag or use arrow keys to rotate; click then scroll, pinch, or use plus and minus keys to zoom.`);
  $('graph-canvas').setAttribute('aria-label', GRAPH_LABELS[mode]);
  resetView();
}
document.querySelectorAll('.models [data-mode]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.mode !== state.mode) selectMode(button.dataset.mode);
}));

// ---------- Theme ----------
window.addEventListener('panphy:theme-change', () => {
  palette = readPalette();
  scene.background = palette.background;
  keepHighlight(() => buildMode(false, { keepTracks: true }));
});
// Text on a canvas does not wait for its font, so ask for the fonts and redraw what was drawn without them.
Promise.all(['700 64px Figtree', '600 22px "IBM Plex Mono"'].map(font => document.fonts.load(font)))
  .then(() => keepHighlight(() => buildMode(false, { keepTracks: true })), () => {});

// ---------- Rendering ----------
function resize() {
  const { clientWidth: width, clientHeight: height } = renderer.domElement;
  if (!width || !height) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  if (!userMoved && !cameraTween) resetView();
  drawGraph();
  renderer.render(scene, camera);
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(viewer);
resizeObserver.observe(renderer.domElement);
new IntersectionObserver(entries => { state.visible = entries[entries.length - 1].isIntersecting; }).observe(viewer);
renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  $('load-status').hidden = false;
  $('load-status').textContent = 'The 3D view was interrupted. Reload this page to restore it.';
});
renderer.domElement.addEventListener('webglcontextrestored', () => { $('load-status').hidden = true; });

function stepLab(delta) {
  if (!lab) return;
  lab.time += delta;
  if (state.mode === 'selector' && state.beam) {
    lab.spawnClock += delta;
    if (lab.spawnClock > 0.22) {
      lab.spawnClock = 0;
      fireTracer();
    }
  }
  for (const tracer of [...lab.tracers]) advance(tracer, delta);
  if (state.mode === 'cyclotron') {
    const tracer = lab.tracers[0];
    if (tracer?.alive) lab.energy.push([tracer.displayTime, 0.5 * tracer.m * tracer.vel.lengthSq() / 1.602177e-13]);
    // Use the particle's model time, so the scope agrees with the gap field and dee glow.
    // The fixed vertical scale also shows changes in the peak gap voltage.
    const scopeVoltage = tracer?.alive ? gapVoltage(tracer.t) / (STEPPERS.gap.max * 1000) : 0;
    advanceScope(lab.scope, delta, scopeVoltage);
    // The dees glow with the sign of the alternating voltage.
    const voltage = tracer?.alive ? gapVoltage(tracer.t) / (state.values.gap * 1000) : 0;
    lab.dees.forEach((dee, i) => {
      const value = i === 0 ? -voltage : voltage;
      dee.material.emissive.copy(value >= 0 ? palette.positive : palette.negative);
      dee.material.emissiveIntensity = Math.abs(value) * 0.8;
    });
    // A positive voltage makes the left dee positive, so the field in the gap points to the right.
    const { heads } = lab.fieldDrawn.E.set.userData;
    heads.visible = Math.abs(voltage) > 0.05;
    heads.scale.x = voltage < 0 ? -1 : 1;
  }
  if (state.mode === 'selector' && lab.detector) {
    lab.flash = Math.max(0, (lab.flash || 0) - delta * 2);
    lab.detector.material.emissiveIntensity = 0.15 + lab.flash * 0.8;
  }
}

setPlaying(state.playing);
resize();
selectMode('efield', false);
$('load-status').hidden = true;
let previousTime = performance.now();
let readoutClock = 0;
renderer.setAnimationLoop(frame);
function frame(time) {
  const delta = Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;
  if (!state.visible || document.hidden) return;
  turnBField(delta);
  if (state.playing) stepLab(delta);
  // Also while paused, when the field can still be changed.
  updateArrows();
  if (fadeIn) {
    fadeIn.t += delta;
    const k = Math.min(1, fadeIn.t / TRANSITION_TIME);
    stage.scale.setScalar(0.85 + 0.15 * ease(k));
    if (k >= 1) fadeIn = null;
  }
  readoutClock += delta;
  if (readoutClock > 0.12) {
    readoutClock = 0;
    updateEquation();
    drawGraph();
  }
  if (selected) {
    selected.material.emissive.copy(palette.accent);
    selected.material.emissiveIntensity = 0.25 + 0.2 * Math.sin(time / 220);
  }
  stepCamera(delta);
  controls.update();
  renderer.render(scene, camera);
}
