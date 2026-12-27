import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as Physics from './physics.js?v=20261221a';

const { N } = Physics;

// --- Display scale -------------------------------------------------------
// One proportional factor turns the simulation's reduced temperature into
// kelvin for a fictional substance, so equal steps in the model are equal
// steps on the thermometer. With this factor the 256-particle sample melts
// at roughly 300 K and boils at roughly 600 to 700 K at the lid's outside
// pressure. So small a sample has no sharp melting or boiling point (more
// than half its particles are at the surface), so the page marks neither.
const KELVIN_PER_UNIT = 750;
const DISPLAY_MAX_K = 1100;
const PRESET_K = { solid: 100, liquid: 450, gas: 1000 };

const kelvinToReduced = (k) => k / KELVIN_PER_UNIT;
const reducedToKelvin = (t) => t * KELVIN_PER_UNIT;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// --- Timing and control --------------------------------------------------
const SIM_SPEED = 2.5; // simulation time units per real second
const TIME_STEP = 0.005;
const MAX_STEPS_PER_FRAME = 40;
// Choosing a state heats or cools the sample at a constant power until it
// reaches that state's temperature, where a thermostat takes over and holds
// it. Nothing but the sample decides when it melts or boils. The power (energy
// per particle per time unit) is low enough for boiling to keep up: at 0.04
// the temperature climbs right through it, and below 0.02 the run only gets
// longer (Node).
const HEATER_POWER = 0.03;
const ARRIVAL_MARGIN = 0.02; // a closer target needs no heating, just the thermostat
const TEMPERATURE_SMOOTHING_TIME = 1.0;
// At this power the liquid freezes into a crystal on its way down (every Node
// run did). Should a sample ever end up a glass, choosing Solid again warms it
// to ANNEAL_T and holds it there until the particles have lined up (or the
// wait times out), then cools it again.
const ANNEAL_T = 0.3;
const ANNEAL_MIN_TIME = 5;
const ANNEAL_TIMEOUT = 100;
// Heating from Solid to Gas takes about 270 time units, so by default the
// heating and cooling run in fast-forward; users can turn that off.
const FAST_FORWARD = 4;
// The graph is a sketch of the heating curve of a large sample, not a
// measurement: 256 particles have no sharp melting or boiling point, so their
// own temperature climbs through melting and wavers through boiling. A dot on
// the sketch shows the stage the sample has reached. The stage comes from the
// phase shown in the readouts, and the place within it from the sample's
// energy (kinetic plus potential, per particle), which rises steadily under
// the heater. Each stage lists its span across the graph and up it (percent)
// and the energies at its ends, measured in Node while heating and cooling at
// HEATER_POWER. The slopes differ as the heat capacities do: the liquid's is
// the largest, so its line is the shallowest, and the gas's the smallest.
const CURVE_STAGES = [
  { key: 'solid', x: [0, 14], y: [0, 30], energy: [-5.53, -4.05] },
  { key: 'melting', x: [14, 27], y: [30, 30], energy: [-4.05, -3.7] },
  { key: 'liquid', x: [27, 51], y: [30, 62], energy: [-3.7, -0.65] },
  { key: 'boiling', x: [51, 89], y: [62, 62], energy: [-0.65, 0.9] },
  { key: 'gas', x: [89, 100], y: [62, 100], energy: [0.9, 1.95] }
];
const CURVE_INTERVAL = 0.5; // time units between redraws of the dot
const CURVE_ENERGY_SMOOTHING_TIME = 2.0;
const CURVE_DOT_EASE = 0.3; // share of the way to its new place the dot moves per redraw
const FAST_FORWARD_STORAGE_KEY = 'panphy-states-fast-forward';
const DIAG_INTERVAL = 3; // frames between structure analyses
const PHASE_CONFIRM_COUNT = 6; // analyses a new phase must persist for

const PARTICLE_RADIUS = 0.42;
const ROD_LENGTH = 3;
const WALL_INSET = Physics.WALL_CONTACT - PARTICLE_RADIUS;
const MAX_BONDS = 2000;

// --- DOM ------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const canvas = $('simCanvas');
const simPanel = $('simPanel');
const thermoOverlay = document.querySelector('.sim-thermometer-overlay');
const thermoTargetLine = document.querySelector('.thermometer-target-line');
const thermoReadout = $('thermoReadout');
const simInfo = document.querySelector('.sim-info');
const phaseVal = $('phaseVal');
const phaseText = $('phaseText');
const phaseDetail = $('phaseDetail');
const tempVal = $('tempVal');
const volumeVal = $('volumeVal');
const keVal = $('keVal');
const peVal = $('peVal');
const teVal = $('teVal');
const fastForwardToggle = $('fastForwardToggle');
const curveCanvas = $('curveCanvas');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const playPauseBtn = $('playPauseBtn');
const resetBtn = $('resetBtn');
const fastForwardBadge = $('fastForwardBadge');
const presetButtons = {
  solid: $('presetSolidBtn'),
  liquid: $('presetLiquidBtn'),
  gas: $('presetGasBtn')
};
const colorModeButtons = Array.from(document.querySelectorAll('[data-color-mode]'));
const legends = Array.from(document.querySelectorAll('[data-legend]'));

// --- State ----------------------------------------------------------------
const sim = Physics.createSim();

const state = {
  // Start paused for people who have asked their device for less motion.
  playing: !reducedMotion.matches,
  fastForwardEnabled: true,
  activePreset: 'solid',
  presetTarget: kelvinToReduced(PRESET_K.solid),
  heater: 0, // +1 heating, -1 cooling, 0 while the thermostat holds the temperature
  goal: kelvinToReduced(PRESET_K.solid),
  anneal: null,
  smoothT: kelvinToReduced(PRESET_K.solid),
  curveEnergy: 0,
  curveDot: 0, // the dot's place across the graph, in percent
  curveNextTime: 0,
  smoothKE: 0,
  smoothPE: 0,
  direction: 1,
  metrics: { isolated: 0, mobile: 0, volume: 1 },
  ordered: true,
  phaseKey: 'solid',
  phaseCandidate: 'solid',
  phaseCandidateCount: 0,
  referenceVolume: 1,
  referenceBonds: 1,
  colorMode: 'neighbors',
  userZoom: 1,
  userInteracting: false,
  lastInteraction: 0,
  viewReserve: 0, // width of the panel hidden behind the readouts and thermometer
  accumulator: 0
};

// --- Heating and cooling --------------------------------------------------------
// Heat or cool at constant power towards a temperature; the thermostat takes
// over on arrival (see updateHeating).
function headFor(goal) {
  state.goal = goal;
  const change = goal - state.smoothT;
  if (Math.abs(change) <= ARRIVAL_MARGIN) {
    state.heater = 0;
    sim.heaterPower = null;
    sim.targetT = goal;
    return;
  }
  state.heater = Math.sign(change);
  state.direction = state.heater;
  sim.heaterPower = state.heater * HEATER_POWER;
}

function updateHeating(dt) {
  if (state.heater !== 0) {
    const arrived = state.heater > 0 ? state.smoothT >= state.goal : state.smoothT <= state.goal;
    if (!arrived) return;
    state.heater = 0;
    sim.heaterPower = null;
    sim.targetT = state.goal;
  }
  const anneal = state.anneal;
  if (!anneal) return;
  anneal.held += dt;
  const ordered = anneal.held > ANNEAL_MIN_TIME && Physics.isWellOrdered(sim, state.smoothT);
  if (ordered || anneal.held > ANNEAL_TIMEOUT) {
    state.anneal = null;
    headFor(state.presetTarget);
  }
}

function applyPreset(preset) {
  state.presetTarget = kelvinToReduced(PRESET_K[preset]);
  state.activePreset = preset;
  state.anneal = null;
  // A cold glass is warmed until it can rearrange into a crystal.
  const coldGlass = preset === 'solid' && state.phaseKey === 'solid' && !state.ordered && state.smoothT < ANNEAL_T;
  if (coldGlass) state.anneal = { held: 0 };
  headFor(coldGlass ? ANNEAL_T : state.presetTarget);
  updatePresetButtons();
  showTarget();
  drawCurve();
}

// Shown at once, so a state chosen while paused can be seen to have been chosen.
function showTarget() {
  thermoTargetLine.style.setProperty('--p', kelvinFraction(reducedToKelvin(state.presetTarget)).toFixed(4));
  fastForwardBadge.hidden = !isFastForwarding();
}

function updatePresetButtons() {
  for (const [key, button] of Object.entries(presetButtons)) {
    const active = state.activePreset === key;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

function setRadio(buttons, attribute, value, focus) {
  for (const button of buttons) {
    const selected = button.dataset[attribute] === value;
    button.setAttribute('aria-checked', selected ? 'true' : 'false');
    button.tabIndex = selected ? 0 : -1;
    if (selected && focus) button.focus();
  }
}

// --- Phase ------------------------------------------------------------------
// Gas is judged by how many particles have almost no neighbors; solid versus
// liquid by whether the other particles stay in place or wander off. Far below
// the freezing point anything that is not gas is solid, even if a loose,
// frosty clump is still settling. The lid starts to rise once about three
// particles in ten have left the liquid, and the last drops are gone at about
// eight in ten (a gas this dense always has a few particles passing close).
function classifyPhase(m) {
  if (m.isolated >= 0.8) return 'gas';
  if (m.isolated >= 0.3) return 'boiling';
  if (m.mobile < 0.2 || state.smoothT < 0.25) return 'solid';
  if (m.mobile < 0.42) return 'melting';
  return 'liquid';
}

const PHASE_TEXT = {
  melting: { data: 'melting', label: 'Melting', detail: 'The regular pattern is breaking up as the energy going in loosens the particles.' },
  boiling: { data: 'boiling', label: 'Boiling', detail: 'Particles are escaping from the liquid into the gas, which needs far more room, so the lid rises. The energy going in pulls particles apart, so the temperature hardly rises.' },
  condensing: { data: 'boiling', label: 'Condensing', detail: 'Gas particles are clumping back into a liquid, which needs far less room, so the lid comes down. They give out energy as they come together, so the temperature hardly falls.' }
};

function describePhase() {
  const key = state.phaseKey;
  const heating = state.direction >= 0;
  if (state.anneal && state.heater === 0) {
    return {
      data: 'solid',
      label: 'Crystal growing',
      detail: 'Kept just warm enough for the particles to shuffle into a regular pattern. They give out energy as they settle, which the surroundings take away.'
    };
  }
  switch (key) {
    case 'gas':
      return { data: 'gas', label: 'Gas', detail: 'Particles are far apart, moving fast in all directions and filling the container. Their collisions hold the lid up.' };
    case 'boiling':
      return heating ? PHASE_TEXT.boiling : PHASE_TEXT.condensing;
    case 'melting':
      return heating
        ? PHASE_TEXT.melting
        : { data: 'melting', label: 'Freezing', detail: 'Particles are settling into a regular pattern, giving out energy as they do.' };
    case 'liquid':
      return { data: 'liquid', label: 'Liquid', detail: 'Particles stay close together but slide past one another, so the liquid can flow and change shape.' };
    default:
      return state.ordered
        ? { data: 'solid', label: 'Solid', detail: 'Particles are locked in a regular pattern and vibrate about fixed positions.' }
        : { data: 'solid', label: 'Solid', detail: 'Particles are locked in place, but in a jumbled arrangement: an amorphous solid, like glass. It froze too quickly for a crystal to grow. Choose Solid to regrow a crystal.' };
  }
}

let shownPhase = null;
function renderPhase() {
  const info = describePhase();
  const signature = info.label + '|' + info.detail;
  if (signature === shownPhase) return;
  shownPhase = signature;
  phaseVal.dataset.phase = info.data;
  phaseText.textContent = info.label;
  phaseDetail.textContent = info.detail;
}

function updateStructure() {
  const result = Physics.analyzeStructure(sim, bondPositions);
  const m = state.metrics;
  m.isolated += (result.isolatedFraction - m.isolated) * 0.25;
  m.mobile += (result.mobileFraction - m.mobile) * 0.25;
  m.volume += (Physics.sampleVolume(sim, result.condensedVolume, m.isolated) - m.volume) * 0.25;

  // Crystal or glass, with a little hysteresis so the wording cannot flicker.
  // Judged at the temperature of this instant: the smoothed reading lags a
  // quick change, which would make a warming crystal look like a glass.
  const temperature = Physics.temperatureOf(sim);
  if (state.ordered && !Physics.isWellOrdered(sim, temperature, 0.35)) state.ordered = false;
  else if (!state.ordered && Physics.isWellOrdered(sim, temperature, 0.25)) state.ordered = true;

  const raw = classifyPhase(m);
  if (raw === state.phaseCandidate) {
    state.phaseCandidateCount++;
  } else {
    state.phaseCandidate = raw;
    state.phaseCandidateCount = 1;
  }
  if (raw !== state.phaseKey && state.phaseCandidateCount >= PHASE_CONFIRM_COUNT) {
    state.phaseKey = raw;
  }

  for (let i = 0; i < N; i++) {
    smoothCoordination[i] += (sim.coordination[i] - smoothCoordination[i]) * 0.35;
  }
  bondPosAttr.needsUpdate = true;
  bondGeo.setDrawRange(0, Math.min(result.bonds, MAX_BONDS) * 2);
  bondMat.opacity = 0.05 + 0.25 * clamp(result.bonds / state.referenceBonds, 0, 1);
}

// --- Three.js scene ---------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
camera.position.set(8, 12, 30);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
// Right-drag, Shift-drag or a two-finger drag slides the view.
controls.enablePan = true;
controls.minDistance = 3;
controls.maxDistance = 300;
controls.target.set(0, 4, 0);
controls.addEventListener('start', () => {
  state.userInteracting = true;
  state.lastInteraction = performance.now();
});
controls.addEventListener('end', () => {
  state.userInteracting = false;
  state.lastInteraction = performance.now();
});

scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
keyLight.position.set(12, 30, 18);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xffffff, 0.45);
fillLight.position.set(-14, 10, -12);
scene.add(fillLight);

const containerWidth = Physics.BOX_WIDTH - 2 * WALL_INSET;
const containerMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.6 });
const container = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), containerMat);
scene.add(container);

const floorMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(containerWidth, containerWidth), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = WALL_INSET;
scene.add(floor);

const lidGroup = new THREE.Group();
const lidPlateMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.3, roughness: 0.4, depthWrite: false });
const lidPlate = new THREE.Mesh(new THREE.BoxGeometry(containerWidth, 0.3, containerWidth), lidPlateMat);
lidPlate.position.y = 0.15;
lidGroup.add(lidPlate);
const lidEdgeMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.8 });
const lidEdges = new THREE.LineSegments(new THREE.EdgesGeometry(lidPlate.geometry), lidEdgeMat);
lidEdges.position.copy(lidPlate.position);
lidGroup.add(lidEdges);
const rodMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3 });
const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, ROD_LENGTH, 20), rodMat);
rod.position.y = 0.3 + ROD_LENGTH / 2;
lidGroup.add(rod);
scene.add(lidGroup);

const particleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.05 });
const particles = new THREE.InstancedMesh(new THREE.SphereGeometry(PARTICLE_RADIUS, 20, 14), particleMat, N);
particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
particles.frustumCulled = false;
scene.add(particles);
const dummy = new THREE.Object3D();

const bondPositions = new Float32Array(MAX_BONDS * 6);
const bondGeo = new THREE.BufferGeometry();
const bondPosAttr = new THREE.BufferAttribute(bondPositions, 3);
bondPosAttr.setUsage(THREE.DynamicDrawUsage);
bondGeo.setAttribute('position', bondPosAttr);
bondGeo.setDrawRange(0, 0);
const bondMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false });
const bondLines = new THREE.LineSegments(bondGeo, bondMat);
bondLines.frustumCulled = false;
scene.add(bondLines);

// --- Colors --------------------------------------------------------------
const palette = {
  plain: new THREE.Color(),
  fewNeighbors: new THREE.Color('#FDE725'),
  someNeighbors: new THREE.Color('#35B779'),
  manyNeighbors: new THREE.Color('#31688E'),
  slow: new THREE.Color('#0EA5E9'),
  mid: new THREE.Color('#FACC15'),
  fast: new THREE.Color('#DC2626')
};
const smoothCoordination = new Float32Array(N).fill(12);
const smoothSpeed = new Float32Array(N);
const tmpColor = new THREE.Color();

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function applyTheme() {
  const dark = isDark();
  scene.background = new THREE.Color(dark ? 0x151821 : 0xEEF0F6); // Spectrum surfaces, as the other viewers
  containerMat.color.setHex(dark ? 0x6B665E : 0x9C958B);
  floorMat.color.setHex(dark ? 0x9C9890 : 0x6B6560);
  lidPlateMat.color.setHex(dark ? 0x8A857C : 0xA8A097);
  lidEdgeMat.color.setHex(dark ? 0xA8A39A : 0x6B6560);
  rodMat.color.setHex(dark ? 0x8A857C : 0x8C857B);
  bondMat.color.setHex(dark ? 0xE7E2DA : 0x5A544E);
  palette.plain.setHex(dark ? 0xD6D0C8 : 0x77706A);
}

// A neutral scale (not the phase colors): particles on a crystal's surface
// have fewer neighbors than those inside it, which is why melting and
// evaporation start at the surface.
function neighborColor(c, out) {
  if (c <= 2) return out.copy(palette.fewNeighbors);
  if (c < 7) return out.copy(palette.fewNeighbors).lerp(palette.someNeighbors, (c - 2) / 5);
  if (c < 11) return out.copy(palette.someNeighbors).lerp(palette.manyNeighbors, (c - 7) / 4);
  return out.copy(palette.manyNeighbors);
}

function speedColor(s, out) {
  const t = clamp(s / 3.2, 0, 1);
  if (t < 0.55) return out.copy(palette.slow).lerp(palette.mid, t / 0.55);
  return out.copy(palette.mid).lerp(palette.fast, (t - 0.55) / 0.45);
}

function speedOf(i) {
  const vel = sim.vel;
  const b = i * 3;
  return Math.sqrt(vel[b] * vel[b] + vel[b + 1] * vel[b + 1] + vel[b + 2] * vel[b + 2]);
}

function updateParticleColors() {
  for (let i = 0; i < N; i++) {
    smoothSpeed[i] += (speedOf(i) - smoothSpeed[i]) * 0.25;
    if (state.colorMode === 'neighbors') neighborColor(smoothCoordination[i], tmpColor);
    else if (state.colorMode === 'speed') speedColor(smoothSpeed[i], tmpColor);
    else tmpColor.copy(palette.plain);
    particles.setColorAt(i, tmpColor);
  }
  particles.instanceColor.needsUpdate = true;
}

function setColorMode(mode, focus) {
  state.colorMode = mode;
  setRadio(colorModeButtons, 'colorMode', mode, focus);
  for (const legend of legends) legend.hidden = legend.dataset.legend !== mode;
  updateParticleColors();
}

// --- Scene sync and camera fit ---------------------------------------------
function syncScene() {
  const pos = sim.pos;
  for (let i = 0; i < N; i++) {
    dummy.position.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    dummy.updateMatrix();
    particles.setMatrixAt(i, dummy.matrix);
  }
  particles.instanceMatrix.needsUpdate = true;

  const lidFace = sim.lid - WALL_INSET;
  const height = lidFace - WALL_INSET;
  container.scale.set(containerWidth, height, containerWidth);
  container.position.y = WALL_INSET + height / 2;
  lidGroup.position.y = lidFace;
}

// The camera frames the container at its tallest, as a gas at the Gas
// preset's temperature (the lid averages about 31 there and peaks near 35 in
// Node), and stays put. So the container is drawn at one size in every state,
// and the lid is seen to rise and fall. The user can slide the view, but not
// so far that the container is lost.
const VIEW_HEIGHT = 36 + 0.3 + ROD_LENGTH;
const cameraOffset = new THREE.Vector3();
const desiredTarget = new THREE.Vector3(0, VIEW_HEIGHT * 0.45, 0);
const PAN_MIN = new THREE.Vector3(-containerWidth, -0.25 * VIEW_HEIGHT, -containerWidth);
const PAN_MAX = new THREE.Vector3(containerWidth, 1.25 * VIEW_HEIGHT, containerWidth);
const panCorrection = new THREE.Vector3();

function fitDistance() {
  const width = canvas.clientWidth || 1;
  const height = canvas.clientHeight || 1;
  const usableAspect = Math.max(0.3, (width - state.viewReserve) / height);
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * usableAspect);
  const radius = 0.5 * Math.sqrt(2 * containerWidth * containerWidth + VIEW_HEIGHT * VIEW_HEIGHT);
  // A tall column is seen from above its middle, so its top comes closer to
  // the camera than a low box does and needs a little more room.
  const tall = clamp(VIEW_HEIGHT / containerWidth - 1, 0, 1);
  return (radius / Math.sin(Math.min(vFov, hFov) / 2)) * (0.9 + 0.12 * tall);
}

// Keeps the camera at the distance that fits the panel (which changes when
// the panel is resized), times the zoom the user chose.
function updateCamera() {
  // Hold the point the camera looks at within reach of the container, moving
  // the camera with it so that the view slides back and does not turn.
  panCorrection.copy(controls.target).clamp(PAN_MIN, PAN_MAX).sub(controls.target);
  controls.target.add(panCorrection);
  camera.position.add(panCorrection);

  cameraOffset.copy(camera.position).sub(controls.target);
  const distance = cameraOffset.length();
  const fit = fitDistance();
  const recentlyTouched = state.userInteracting || performance.now() - state.lastInteraction < 500;
  if (recentlyTouched) {
    state.userZoom = clamp(distance / fit, 0.3, 3);
  } else {
    const desired = fit * state.userZoom;
    cameraOffset.setLength(distance + (desired - distance) * 0.08);
    camera.position.copy(controls.target).add(cameraOffset);
  }
}

// The view as on arrival: room for the whole container at its tallest, seen
// from a little above.
function resetView() {
  state.userZoom = 1;
  // A drag that is still coasting must not carry the view away again.
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  controls.target.copy(desiredTarget);
  camera.position.copy(controls.target).add(new THREE.Vector3(0.3, 0.42, 1).normalize().multiplyScalar(fitDistance()));
}

function resize() {
  const width = simPanel.clientWidth;
  const height = simPanel.clientHeight;
  if (!width || !height) return;
  const panelRect = simPanel.getBoundingClientRect();
  const leftEdge = thermoOverlay.getBoundingClientRect().left;
  // Center the container in the space between the readouts and the
  // thermometer instead of letting it disappear behind them.
  const right = clamp(panelRect.right - leftEdge + 8, 0, width * 0.35);
  const left = clamp(simInfo.getBoundingClientRect().right - panelRect.left + 8, 0, width * 0.35);
  state.viewReserve = left + right;
  const shift = Math.abs(right - left);
  camera.aspect = (width + shift) / height;
  camera.setViewOffset(width + shift, height, right > left ? shift : 0, 0, width, height);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

// --- Thermometer and readouts ----------------------------------------------
function kelvinFraction(k) {
  return clamp(k / DISPLAY_MAX_K, 0, 1);
}

function formatK(reducedT) {
  return Math.round(reducedToKelvin(reducedT)) + ' K';
}

// Two decimal places, with a true minus sign.
function formatEnergy(value) {
  return value.toFixed(2).replace('-', '\u2212');
}

let lastReadout = '';
function updateReadouts() {
  const shownT = formatK(state.smoothT);
  if (shownT !== lastReadout) {
    lastReadout = shownT;
    thermoReadout.textContent = shownT;
    tempVal.textContent = shownT;
  }
  thermoOverlay.style.setProperty('--fill', kelvinFraction(reducedToKelvin(state.smoothT)).toFixed(4));

  const volume = state.metrics.volume / state.referenceVolume;
  volumeVal.textContent = (volume < 9.95 ? volume.toFixed(1) : Math.round(volume)) + '×';

  state.smoothKE += (sim.kinetic / N - state.smoothKE) * 0.15;
  state.smoothPE += (sim.potential / N - state.smoothPE) * 0.15;
  keVal.textContent = formatEnergy(state.smoothKE);
  peVal.textContent = formatEnergy(state.smoothPE);
  teVal.textContent = formatEnergy(state.smoothKE + state.smoothPE);

  showTarget();
  updatePresetButtons();
  renderPhase();
}

// --- Simulation control -------------------------------------------------------
function resetSimulation() {
  const start = kelvinToReduced(PRESET_K.solid);
  Physics.resetSim(sim, start);
  state.smoothT = start;
  state.phaseKey = 'solid';
  state.ordered = true;
  applyPreset('solid');
  state.smoothKE = sim.kinetic / N;
  state.smoothPE = sim.potential / N;
  state.direction = 1;
  const result = Physics.analyzeStructure(sim, bondPositions);
  state.referenceVolume = result.condensedVolume;
  state.metrics.volume = result.condensedVolume;
  state.referenceBonds = Math.max(1, result.bonds);
  state.metrics.isolated = result.isolatedFraction;
  state.metrics.mobile = 0;
  state.phaseCandidate = 'solid';
  state.phaseCandidateCount = 0;
  smoothCoordination.set(sim.coordination);
  // Colored for the speeds they start with, also when the sample is reset while paused.
  for (let i = 0; i < N; i++) smoothSpeed[i] = speedOf(i);
  state.accumulator = 0;
  updateStructure();
  syncScene();
  setColorMode('neighbors');
  resetView();
  resetCurve();
  updateReadouts();
  // Moving again, unless the device asks for less motion, as on arrival.
  if (state.playing === reducedMotion.matches) togglePlay();
}

function syncPlayButton() {
  const label = state.playing ? 'Pause' : 'Play';
  playPauseBtn.dataset.playing = state.playing ? 'true' : 'false';
  playPauseBtn.setAttribute('aria-label', label);
  playPauseBtn.title = label + ' (Space)';
}

function togglePlay() {
  state.playing = !state.playing;
  syncPlayButton();
}

function isFastForwarding() {
  return state.fastForwardEnabled && (state.heater !== 0 || Boolean(state.anneal));
}

function advance(realDt) {
  state.accumulator += realDt * SIM_SPEED * (isFastForwarding() ? FAST_FORWARD : 1);
  let steps = Math.floor(state.accumulator / TIME_STEP);
  if (steps > MAX_STEPS_PER_FRAME) {
    steps = MAX_STEPS_PER_FRAME;
    state.accumulator = 0;
  } else {
    state.accumulator -= steps * TIME_STEP;
  }
  const alpha = TIME_STEP / TEMPERATURE_SMOOTHING_TIME;
  const energyAlpha = TIME_STEP / CURVE_ENERGY_SMOOTHING_TIME;
  for (let s = 0; s < steps; s++) {
    updateHeating(TIME_STEP);
    Physics.stepSim(sim, TIME_STEP);
    state.smoothT += (Physics.temperatureOf(sim) - state.smoothT) * alpha;
    state.curveEnergy += ((sim.kinetic + sim.potential) / N - state.curveEnergy) * energyAlpha;
  }
  moveCurveDot();
}

// --- Heating curve: a sketch with a dot for the sample --------------------------
function curveStage() {
  return CURVE_STAGES.find((stage) => stage.key === state.phaseKey) || CURVE_STAGES[0];
}

// Where the sample is across the graph, in percent.
function curveDotTarget() {
  const stage = curveStage();
  const share = clamp((state.curveEnergy - stage.energy[0]) / (stage.energy[1] - stage.energy[0]), 0, 1);
  return stage.x[0] + share * (stage.x[1] - stage.x[0]);
}

function curveHeight(x) {
  const stage = CURVE_STAGES.find((s) => x <= s.x[1]) || CURVE_STAGES[CURVE_STAGES.length - 1];
  return stage.y[0] + ((x - stage.x[0]) / (stage.x[1] - stage.x[0])) * (stage.y[1] - stage.y[0]);
}

function resetCurve() {
  state.curveEnergy = (sim.kinetic + sim.potential) / N;
  state.curveDot = curveDotTarget();
  state.curveNextTime = 0;
  drawCurve();
}

function moveCurveDot() {
  let moved = false;
  while (sim.time >= state.curveNextTime) {
    state.curveDot += (curveDotTarget() - state.curveDot) * CURVE_DOT_EASE;
    state.curveNextTime += CURVE_INTERVAL;
    moved = true;
  }
  if (moved) drawCurve();
}

function drawCurve() {
  const width = curveCanvas.clientWidth;
  const height = curveCanvas.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (curveCanvas.width !== Math.round(width * ratio) || curveCanvas.height !== Math.round(height * ratio)) {
    curveCanvas.width = Math.round(width * ratio);
    curveCanvas.height = Math.round(height * ratio);
  }
  const ctx = curveCanvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  const left = 28;
  const right = width - 12;
  const top = 12;
  const bottom = height - 24;
  // The curve keeps clear of the axes and of their arrowheads.
  const plotWidth = right - left - 16;
  const plotHeight = bottom - top - 20;
  const xOf = (x) => left + 6 + (x / 100) * plotWidth;
  const yOf = (y) => bottom - 8 - (y / 100) * plotHeight;

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Axes with arrowheads and no numbers: the sketch claims no temperatures.
  ctx.strokeStyle = color('--ink-3');
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left + 0.5, top);
  ctx.lineTo(left + 0.5, bottom + 0.5);
  ctx.lineTo(right, bottom + 0.5);
  ctx.moveTo(left - 3, top + 5);
  ctx.lineTo(left + 0.5, top);
  ctx.lineTo(left + 4, top + 5);
  ctx.moveTo(right - 5, bottom - 3);
  ctx.lineTo(right, bottom + 0.5);
  ctx.lineTo(right - 5, bottom + 4);
  ctx.stroke();

  ctx.fillStyle = color('--ink-2');
  ctx.font = '11px ' + (color('--font-body') || 'sans-serif');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('Energy supplied', (left + right) / 2, height - 3);
  ctx.save();
  ctx.translate(11, (top + bottom) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'middle';
  ctx.fillText('Temperature', 0, 0);
  ctx.restore();

  // The curve, with the stage the sample is in picked out.
  const current = curveStage();
  for (const stage of CURVE_STAGES) {
    const active = stage === current;
    ctx.strokeStyle = color(active ? '--accent' : '--ink-3');
    ctx.lineWidth = active ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(xOf(stage.x[0]), yOf(stage.y[0]));
    ctx.lineTo(xOf(stage.x[1]), yOf(stage.y[1]));
    ctx.stroke();
  }

  // Stage names in the clear space beside each stretch, far enough from the
  // curve for the dot to pass: under the level stretches, below and to the
  // right of the solid's line, above and to the left of the liquid's and the
  // gas's. On a graph too small for all five, only the current stage is
  // named. On the way down the level stretches are freezing and condensing.
  const cooling = state.direction < 0;
  const labels = [
    { key: 'solid', text: 'Solid', at: 5, side: 'below' },
    { key: 'melting', text: cooling ? 'Freezing' : 'Melting', at: 14, side: 'under' },
    { key: 'liquid', text: 'Liquid', at: 39, side: 'above' },
    { key: 'boiling', text: cooling ? 'Condensing' : 'Boiling', at: 70, side: 'under' },
    { key: 'gas', text: 'Gas', at: 94.5, side: 'above' }
  ];
  const lineAt = (px) => yOf(curveHeight(clamp(((px - left - 6) / plotWidth) * 100, 0, 100)));
  const font = (active) => (active ? '600 ' : '') + '11px ' + (color('--font-body') || 'sans-serif');
  const clearance = 10;
  const textHeight = 11;
  for (const label of labels) {
    label.active = label.key === current.key;
    ctx.font = font(label.active);
    const textWidth = ctx.measureText(label.text).width;
    const anchor = xOf(label.at);
    if (label.side === 'below') {
      label.left = anchor + 10;
      label.top = Math.min(lineAt(label.left) + clearance, bottom - 3 - textHeight);
    } else if (label.side === 'above') {
      label.left = anchor - 10 - textWidth;
      label.top = lineAt(anchor - 10) - clearance - textHeight;
    } else {
      // Under a level stretch: from its start for melting, centered for boiling.
      label.left = label.key === 'melting' ? anchor + 4 : anchor - textWidth / 2;
      label.top = lineAt(anchor + 1) + clearance;
    }
    label.right = label.left + textWidth;
  }
  const overlap = (p, q) => p.left < q.right + 4 && q.left < p.right + 4 && p.top < q.top + textHeight + 2 && q.top < p.top + textHeight + 2;
  const roomForAll = !labels.some((p, i) => labels.some((q, j) => j > i && overlap(p, q)));
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  for (const label of labels) {
    if (!label.active && !roomForAll) continue;
    ctx.font = font(label.active);
    ctx.fillStyle = color(label.active ? '--ink' : '--ink-2');
    ctx.fillText(label.text, label.left, label.top);
  }

  const dotX = xOf(state.curveDot);
  const dotY = yOf(curveHeight(state.curveDot));
  ctx.fillStyle = color('--surface');
  ctx.beginPath();
  ctx.arc(dotX, dotY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color('--accent');
  ctx.beginPath();
  ctx.arc(dotX, dotY, 5.5, 0, Math.PI * 2);
  ctx.fill();
}

// --- Events -------------------------------------------------------------------
for (const [key, button] of Object.entries(presetButtons)) {
  button.addEventListener('click', () => applyPreset(key));
}

function wireRadios(buttons, attribute, select) {
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(button.dataset[attribute]));
    button.addEventListener('keydown', (e) => {
      const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!delta) return;
      e.preventDefault();
      select(buttons[(index + delta + buttons.length) % buttons.length].dataset[attribute], true);
    });
  });
}

function readFastForwardPreference() {
  try {
    return localStorage.getItem(FAST_FORWARD_STORAGE_KEY) !== '0';
  } catch (error) {
    return true;
  }
}

function setFastForward(enabled) {
  state.fastForwardEnabled = enabled;
  fastForwardToggle.checked = enabled;
  try {
    if (enabled) localStorage.removeItem(FAST_FORWARD_STORAGE_KEY);
    else localStorage.setItem(FAST_FORWARD_STORAGE_KEY, '0');
  } catch (error) {
    // The choice still applies for this visit when storage is unavailable.
  }
}

fastForwardToggle.addEventListener('change', () => setFastForward(fastForwardToggle.checked));

wireRadios(colorModeButtons, 'colorMode', setColorMode);

playPauseBtn.addEventListener('click', togglePlay);
syncPlayButton();
resetBtn.addEventListener('click', resetSimulation);

// Keyboard control of the view, for people who cannot drag: arrow keys turn
// it, Shift with an arrow key slides it, plus and minus zoom.
function nudgeCamera(dTheta, dPhi, zoom = 1) {
  const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  spherical.theta += dTheta;
  spherical.phi = clamp(spherical.phi + dPhi, 0.1, Math.PI - 0.1);
  spherical.radius = clamp(spherical.radius * zoom, controls.minDistance, controls.maxDistance);
  camera.position.setFromSpherical(spherical).add(controls.target);
  // Counts as a touch, so the automatic framing keeps the chosen zoom.
  state.lastInteraction = performance.now();
  controls.update();
}
// The focus ring is for people who reach the view with the keyboard. Browsers
// also draw it on a view that was clicked as soon as any key is pressed, Shift
// included, so a view focused by pointer is marked until the focus leaves it.
canvas.addEventListener('pointerdown', () => canvas.classList.add('pointer-focus'));
canvas.addEventListener('blur', () => canvas.classList.remove('pointer-focus'));

const panRight = new THREE.Vector3();
const panUp = new THREE.Vector3();
// Slides the view by a share of the camera's distance: right and up as seen on screen.
function slideCamera(right, up) {
  const reach = camera.position.distanceTo(controls.target);
  panRight.setFromMatrixColumn(camera.matrix, 0).multiplyScalar(right * reach);
  panUp.setFromMatrixColumn(camera.matrix, 1).multiplyScalar(up * reach);
  controls.target.add(panRight).add(panUp);
  camera.position.add(panRight).add(panUp);
  state.lastInteraction = performance.now();
  controls.update();
}
canvas.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const step = 0.12;
  const slide = 0.06;
  // The arrow keys move the camera, so the container goes the other way.
  const slides = {
    ArrowLeft: () => slideCamera(slide, 0),
    ArrowRight: () => slideCamera(-slide, 0),
    ArrowUp: () => slideCamera(0, -slide),
    ArrowDown: () => slideCamera(0, slide)
  };
  if (event.shiftKey && slides[event.key]) {
    event.preventDefault();
    slides[event.key]();
    return;
  }
  const actions = {
    ArrowLeft: () => nudgeCamera(-step, 0),
    ArrowRight: () => nudgeCamera(step, 0),
    ArrowUp: () => nudgeCamera(0, -step),
    ArrowDown: () => nudgeCamera(0, step),
    '+': () => nudgeCamera(0, 0, 0.88),
    '=': () => nudgeCamera(0, 0, 0.88),
    '-': () => nudgeCamera(0, 0, 1.14),
    _: () => nudgeCamera(0, 0, 1.14)
  };
  if (!actions[event.key]) return;
  event.preventDefault();
  actions[event.key]();
});

const INTERACTIVE = 'button, summary, input, select, textarea, a, label, [role="radio"], [contenteditable]';
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlay();
  } else if (e.code === 'KeyR') {
    resetSimulation();
  }
});

const modelNote = document.getElementById('modelNote');
document.addEventListener('pointerdown', (event) => {
  if (modelNote.open && !modelNote.contains(event.target)) modelNote.open = false;
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modelNote.open) {
    modelNote.open = false;
    modelNote.querySelector('summary').focus();
  }
});

new MutationObserver(() => {
  applyTheme();
  updateParticleColors();
  drawCurve();
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

new ResizeObserver(resize).observe(simPanel);
new ResizeObserver(drawCurve).observe(curveCanvas);

// --- Start --------------------------------------------------------------------
function showPresetTemperatures() {
  for (const [key, k] of Object.entries(PRESET_K)) {
    const label = document.querySelector('[data-preset-temp="' + key + '"]');
    if (label) label.textContent = k + ' K';
  }
}

showPresetTemperatures();
applyTheme();
setFastForward(readFastForwardPreference());
resetSimulation();
resize();
resetView();

let lastTime = 0;
let frameCount = 0;
let animationId = null;

function animate(timestamp) {
  animationId = requestAnimationFrame(animate);
  const realDt = lastTime ? Math.min(0.05, (timestamp - lastTime) / 1000) : 0;
  lastTime = timestamp;

  if (state.playing && realDt > 0) {
    advance(realDt);
    if (++frameCount >= DIAG_INTERVAL) {
      frameCount = 0;
      updateStructure();
    }
    syncScene();
    updateParticleColors();
    updateReadouts();
  }

  updateCamera();
  controls.update();
  renderer.render(scene, camera);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (animationId) cancelAnimationFrame(animationId);
    animationId = null;
  } else if (!animationId) {
    lastTime = 0;
    animationId = requestAnimationFrame(animate);
  }
});

animationId = requestAnimationFrame(animate);
