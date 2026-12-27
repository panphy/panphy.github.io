// Virtual Ripple Tank: two-source interference, refraction at a boundary, and
// diffraction at barriers. Interference and refraction come from exact
// formulas; diffraction uses a step-by-step wave solver (solver.js).
// The water is drawn in 3D by Three.js; teaching overlays are drawn on a 2D
// canvas laid over it.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createSolver } from './solver.js';

const P = window.RipplePhysics;
const RS = window.RippleShapes;
const TANK = P.TANK_SIZE; // cm
const HALF = TANK / 2;
const SEGMENTS = 200;
const FINE_WAVELENGTH = 1; // cm: shorter waves have under a dozen mesh points each, so they are drawn pixel by pixel
const FRAME_STEP = 0.04;
const RATES = [0.1, 0.25, 0.5, 1, 2];
const MODES = ['interference', 'refraction', 'diffraction'];
const GRID = 256; // solver cells across the tank
const LINE_SOURCE_X = -5.5; // straight-wave source, just clear of the damping strip at the edge
const WALL_HEIGHT = 0.55; // how far barriers stand above the water (cm)
const ABSORB_DEPTH = 1.2; // cm of wave-soaking strip in front of barriers, to cut reflections
const MIN_SOLVER_WAVELENGTH = 0.8; // cm: about 13 grid cells, which the solver shows faithfully
const POINT_SOURCE_GAIN = 1.07; // matches the Interference tab: about amplitude/√2 at 1 cm and amplitude/2 at 3 cm
const REFRACTION_SOURCE_X = -HALF + 0.45;
const MAX_INCIDENCE = 43;

const DEFAULTS = {
  interference: {
    s1: { on: true, frequency: 2, amplitude: 0.5 },
    s2: { on: true, frequency: 2, amplitude: 0.5, phase: 0 },
    separation: 6,
    speed: 4,
    probe: { x: 0, y: 5 }
  },
  refraction: {
    frequency: 2,
    amplitude: 0.5,
    incidence: 35,
    offset: 0,
    twoRegions: true,
    speed1: 4,
    speed2: 2.4
  },
  diffraction: {
    source: 'straight',
    waveform: 'continuous',
    frequency: 2,
    amplitude: 0.4,
    speed: 4,
    point: { x: -5, y: 0 },
    shapes: RS.preset('single-slit')
  }
};
const DEFAULT_SHOW = { antinodal: false, nodal: false, probe: false, normal: false, rays: false };

const clone = (o) => JSON.parse(JSON.stringify(o));

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  mode: 'interference',
  t: 0,
  // An experiment starts paused for people who have asked their device for less motion.
  playing: !REDUCED_MOTION,
  rate: 1,
  view: '3d',
  show: { ...DEFAULT_SHOW },
  settings: clone(DEFAULTS)
};

const current = () => state.settings[state.mode];

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const canvas = $('tankCanvas');
const overlay = $('overlayCanvas');
const octx = overlay.getContext('2d');
const wrap = $('canvasWrap');
const tabs = Array.from(document.querySelectorAll('.mode-tab'));
const legend = $('legend');
const controlsEl = $('controls');
const playBtn = $('playBtn');
const rateGroup = $('rateGroup');
const viewToggle = $('viewToggle');
const hint = $('tankHint');

// ---------- Scene ----------
// The formula waves, for both shaders: the vertex shader lifts the surface, and the fragment
// shader works the height out again when the mesh is too coarse for the wavelength (FINE).
const waveFunctions = `
  uniform float uTime;
  uniform float uMode;
  uniform float uSpeed;
  uniform float uS1On;
  uniform float uS1Amp;
  uniform float uS1Freq;
  uniform vec2 uS1Pos;
  uniform float uS2On;
  uniform float uS2Amp;
  uniform float uS2Freq;
  uniform float uS2Phase;
  uniform vec2 uS2Pos;
  uniform float uRefrAmp;
  uniform float uRefrFreq;
  uniform float uTwoRegions;
  uniform vec2 uBoundaryNormal;
  uniform float uBoundaryOffset;
  uniform float uSpeedA;
  uniform float uSpeedB;

  const float PI = 3.14159265359;
  const float HALF_SIZE = ${HALF.toFixed(1)};
  const float EDGE_WIDTH = 1.8;

  // Point source: circular waves whose amplitude falls as 1/sqrt(r). A positive phase is a lead:
  // each crest leaves that much earlier.
  float sourceWave(vec2 p, vec2 src, float amp, float freq, float phase) {
    float r = distance(p, src);
    float decay = 1.0 / sqrt(1.0 + r);
    return amp * decay * cos(2.0 * PI * freq * (r / uSpeed - uTime) - phase);
  }

  // A straight wave from the left meets a straight boundary. The transmitted
  // wave keeps the phase along the boundary, which gives Snell's law. Past the
  // critical angle it dies away and a reflected wave returns instead.
  void refractionWaves(vec2 p, out float h1, out float h2) {
    float omega = 2.0 * PI * uRefrFreq;
    float vA = uSpeedA;
    float vB = uTwoRegions > 0.5 ? uSpeedB : uSpeedA;
    vec2 n = uBoundaryNormal;
    float side = dot(p, n) - uBoundaryOffset;
    float sn = n.x / vA;
    vec2 tv = vec2(1.0 / vA, 0.0) - sn * n;
    float along = dot(p, tv);
    float base = -uS1Pos.x / vA;
    float sn2sq = 1.0 / (vB * vB) - dot(tv, tv);
    h2 = 0.0;
    if (uTwoRegions < 0.5 || side <= 0.0) {
      h1 = uRefrAmp * cos(omega * ((p.x - uS1Pos.x) / vA - uTime));
      if (uTwoRegions > 0.5 && sn2sq < 0.0) {
        float tR = base + along - sn * (side + uBoundaryOffset) + 2.0 * sn * uBoundaryOffset;
        h2 = uRefrAmp * cos(omega * (tR - uTime));
      }
    } else if (sn2sq >= 0.0) {
      h1 = uRefrAmp * cos(omega * (base + along + sqrt(sn2sq) * side + sn * uBoundaryOffset - uTime));
    } else {
      h1 = uRefrAmp * exp(-omega * sqrt(-sn2sq) * side) * cos(omega * (base + along + sn * uBoundaryOffset - uTime));
    }
  }

  void heights(vec2 p, out float h1, out float h2) {
    if (uMode < 0.5) {
      h1 = uS1On > 0.5 ? sourceWave(p, uS1Pos, uS1Amp, uS1Freq, 0.0) : 0.0;
      h2 = uS2On > 0.5 ? sourceWave(p, uS2Pos, uS2Amp, uS2Freq, uS2Phase) : 0.0;
    } else {
      refractionWaves(p, h1, h2);
    }
    float edge = min(HALF_SIZE - abs(p.x), HALF_SIZE - abs(p.y));
    float fade = smoothstep(0.0, EDGE_WIDTH, edge);
    h1 *= fade;
    h2 *= fade;
  }

  float total(vec2 p) {
    float a; float b;
    heights(p, a, b);
    return a + b;
  }

  vec2 slope(vec2 p) {
    const float EPS = 0.045;
    return vec2(
      (total(p + vec2(EPS, 0.0)) - total(p - vec2(EPS, 0.0))) / (2.0 * EPS),
      (total(p + vec2(0.0, EPS)) - total(p - vec2(0.0, EPS))) / (2.0 * EPS)
    );
  }
`;

const vertexShader = `
  ${waveFunctions}
  uniform sampler2D uHeight;
  uniform sampler2D uMask;
  uniform vec2 uTexel;
  uniform float uCell;
  uniform float uTopView;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vH1;
  varying float vH2;
  varying vec2 vUv;

  // Diffraction: the solver's water height, with barriers standing up out of it.
  // Fade only the drawn surface at the tank rim. Damping a plane wave's
  // height along its sides in the solver would bend the wavefronts again.
  float waterHeight(vec2 uv) {
    vec2 edge = min(uv, 1.0 - uv) * (2.0 * HALF_SIZE);
    return texture2D(uHeight, uv).r * smoothstep(0.0, EDGE_WIDTH, min(edge.x, edge.y));
  }

  float surface(vec2 uv) {
    float wall = texture2D(uMask, uv).r;
    float water = waterHeight(uv) * (1.0 - wall);
    return uTopView > 0.5 ? water : mix(water, ${WALL_HEIGHT.toFixed(2)}, wall);
  }

  void main() {
    vec3 pos = position;
    vUv = uv;
    if (uMode > 1.5) {
      float here = surface(uv);
      float sx = (surface(uv + vec2(uTexel.x, 0.0)) - surface(uv - vec2(uTexel.x, 0.0))) / (2.0 * uCell);
      float sz = -(surface(uv + vec2(0.0, uTexel.y)) - surface(uv - vec2(0.0, uTexel.y))) / (2.0 * uCell);
      bool wall = texture2D(uMask, uv).r > 0.5;
      pos.y = uTopView > 0.5 ? 0.0 : here;
      vH1 = wall ? 0.0 : waterHeight(uv);
      vH2 = 0.0;
      vNormal = normalize(vec3(-sx, 1.0, -sz));
      vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      return;
    }
    vec2 xz = pos.xz;
    float h1; float h2;
    heights(xz, h1, h2);
    vec2 grad = slope(xz);
    // From above, a flat sheet: lifting it would shift steep waves sideways, off the lines drawn over them.
    pos.y = uTopView > 0.5 ? 0.0 : h1 + h2;
    vH1 = h1;
    vH2 = h2;
    vNormal = normalize(vec3(-grad.x, 1.0, -grad.y));
    vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  #ifdef FINE
  ${waveFunctions}
  #else
  uniform float uMode;
  uniform float uTwoRegions;
  uniform vec2 uBoundaryNormal;
  uniform float uBoundaryOffset;
  #endif
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uBaseColor;
  uniform vec3 uDeepColor;
  uniform vec3 uLightDir;
  uniform float uTopView;
  uniform vec3 uCrest;
  uniform vec3 uTrough;
  uniform sampler2D uHeight;
  uniform sampler2D uMask;
  uniform vec3 uWall;
  uniform vec3 uWallEdge;
  uniform vec2 uTexel;
  uniform vec3 uRegionA;
  uniform vec3 uRegionB;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vH1;
  varying float vH2;
  varying vec2 vUv;

  // Refraction: tint each region of water. Drawn here, not as a sheet over the water,
  // so the tint never depends on the draw order, which changes as the tank turns.
  vec3 regionTint(vec3 c) {
    if (uTwoRegions < 0.5 || uMode < 0.5 || uMode > 1.5) return c;
    float side = dot(vWorldPos.xz, uBoundaryNormal) - uBoundaryOffset;
    return side > 0.0 ? mix(c, uRegionB, 0.1) : mix(c, uRegionA, 0.12);
  }

  void main() {
    float h1 = vH1;
    float h2 = vH2;
    vec3 normal = vNormal;
    #ifdef FINE
    heights(vWorldPos.xz, h1, h2);
    if (uTopView < 0.5) {
      vec2 grad = slope(vWorldPos.xz);
      normal = vec3(-grad.x, 1.0, -grad.y);
    }
    #endif
    float totalH = h1 + h2;
    float wall = 0.0;
    float rim = 0.0;
    if (uMode > 1.5) {
      float m = texture2D(uMask, vUv).r;
      wall = smoothstep(0.55, 0.75, m);
      // A dark rim round each barrier, so it stands out on bright crests and dark troughs alike.
      // It looks in eight directions, so corners stay square, and starts at the barrier's own edge.
      vec2 o = uTexel * 0.9;
      vec2 d = o * 0.7071;
      float near = max(max(max(texture2D(uMask, vUv + vec2(o.x, 0.0)).r, texture2D(uMask, vUv - vec2(o.x, 0.0)).r),
                           max(texture2D(uMask, vUv + vec2(0.0, o.y)).r, texture2D(uMask, vUv - vec2(0.0, o.y)).r)),
                       max(max(texture2D(uMask, vUv + d).r, texture2D(uMask, vUv - d).r),
                           max(texture2D(uMask, vUv + vec2(d.x, -d.y)).r, texture2D(uMask, vUv + vec2(-d.x, d.y)).r)));
      rim = smoothstep(0.05, 0.3, max(near, m));
      totalH = texture2D(uHeight, vUv).r;
    }

    // Top view: like the bright and dark bands a ripple tank casts on the screen below.
    if (uTopView > 0.5) {
      // Diffraction: a gentler curve, so weak diffracted waves still show.
      float k = uMode > 1.5 ? 0.5 + 0.5 * totalH / (abs(totalH) + 0.1) : smoothstep(-0.32, 0.32, totalH);
      vec3 top = mix(uTrough, uCrest, k);
      top = mix(top, uWallEdge, rim);
      top = mix(top, uWall, wall);
      gl_FragColor = vec4(regionTint(top), 1.0);
      return;
    }

    vec3 N = normalize(normal);
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float NdotL = max(dot(N, L), 0.0);
    float ambient = 0.38;
    float diffuse = ambient + (1.0 - ambient) * NdotL;
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 80.0) * 0.45;

    float heightFactor = clamp(totalH * 1.5 + 0.5, 0.0, 1.0);
    vec3 color = mix(uDeepColor, uBaseColor, heightFactor);
    color = mix(color, uColor1, clamp(h1 * 3.5, 0.0, 1.0) * 0.5);
    color = mix(color, uColor2, clamp(h2 * 3.5, 0.0, 1.0) * 0.5);
    float constructive = clamp(totalH * 2.0, 0.0, 1.0);
    color += vec3(0.12) * constructive * constructive;
    color = mix(color, uWallEdge, rim * 0.85);
    color = mix(color, uWall, wall);
    color *= diffuse;
    color += vec3(1.0) * spec * (1.0 - wall * 0.7);
    color += vec3(0.06) * pow(1.0 - max(dot(N, V), 0.0), 3.0);
    gl_FragColor = vec4(regionTint(color), 0.96);
  }
`;

const THEMES = {
  light: {
    sceneBg: 0xe8edf3,
    baseColor: new THREE.Vector3(0.38, 0.55, 0.72),
    deepColor: new THREE.Vector3(0.16, 0.24, 0.38),
    source1Color: new THREE.Vector3(0.0, 0.72, 0.70),
    source2Color: new THREE.Vector3(0.50, 0.40, 0.86),
    crest: new THREE.Vector3(0.93, 0.97, 1.0),
    trough: new THREE.Vector3(0.12, 0.22, 0.36),
    edge: 0xb0bac8,
    regionA: 0x0d9488,
    regionB: 0xea580c,
    wall: new THREE.Vector3(0.66, 0.44, 0.24),
    wallEdge: new THREE.Vector3(0.07, 0.09, 0.15)
  },
  dark: {
    sceneBg: 0x0a0c14,
    baseColor: new THREE.Vector3(0.16, 0.26, 0.44),
    deepColor: new THREE.Vector3(0.04, 0.07, 0.14),
    source1Color: new THREE.Vector3(0.0, 0.62, 0.60),
    source2Color: new THREE.Vector3(0.46, 0.36, 0.80),
    crest: new THREE.Vector3(0.80, 0.90, 1.0),
    trough: new THREE.Vector3(0.03, 0.06, 0.12),
    edge: 0x3a4050,
    regionA: 0x2dd4bf,
    regionB: 0xf4845f,
    wall: new THREE.Vector3(0.56, 0.39, 0.22),
    wallEdge: new THREE.Vector3(0.01, 0.02, 0.05)
  }
};
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
const theme = () => (isDark() ? THEMES.dark : THEMES.light);

const scene = new THREE.Scene();
scene.background = new THREE.Color(theme().sceneBg);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (error) {
  hint.textContent = 'This browser cannot draw the tank, because WebGL is turned off or unavailable.';
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minPolarAngle = 0;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 5;
controls.maxDistance = 30;
controls.enablePan = false;
let cameraMoved = false; // by the user, since the view was last fitted
controls.addEventListener('start', () => { cameraMoved = true; });

// While paused, the tank is drawn again only after something changes.
let needsDraw = true;
const requestDraw = () => { needsDraw = true; };
controls.addEventListener('change', requestDraw);
canvas.addEventListener('webglcontextrestored', requestDraw);
document.fonts.ready.then(requestDraw);

const S1 = new THREE.Vector2();
const S2 = new THREE.Vector2();

const uniforms = {
  uTime: { value: 0 },
  uMode: { value: 0 },
  uSpeed: { value: 4 },
  uS1On: { value: 1 }, uS1Amp: { value: 0.5 }, uS1Freq: { value: 2 }, uS1Pos: { value: S1 },
  uS2On: { value: 1 }, uS2Amp: { value: 0.5 }, uS2Freq: { value: 2 }, uS2Phase: { value: 0 }, uS2Pos: { value: S2 },
  uRefrAmp: { value: 0.5 }, uRefrFreq: { value: 2 },
  uTwoRegions: { value: 0 },
  uBoundaryNormal: { value: new THREE.Vector2(1, 0) },
  uBoundaryOffset: { value: 0 },
  uSpeedA: { value: 4 }, uSpeedB: { value: 2.4 },
  uColor1: { value: theme().source1Color.clone() },
  uColor2: { value: theme().source2Color.clone() },
  uBaseColor: { value: theme().baseColor.clone() },
  uDeepColor: { value: theme().deepColor.clone() },
  uLightDir: { value: new THREE.Vector3(4, 10, 6).normalize() },
  uTopView: { value: 0 },
  uCrest: { value: theme().crest.clone() },
  uTrough: { value: theme().trough.clone() },
  uHeight: { value: null },
  uMask: { value: null },
  uTexel: { value: new THREE.Vector2(1 / GRID, 1 / GRID) },
  uCell: { value: TANK / GRID },
  uWall: { value: theme().wall.clone() },
  uWallEdge: { value: theme().wallEdge.clone() },
  uRegionA: { value: new THREE.Color(theme().regionA) },
  uRegionB: { value: new THREE.Color(theme().regionB) }
};

const geometry = new THREE.PlaneGeometry(TANK, TANK, SEGMENTS, SEGMENTS);
geometry.rotateX(-Math.PI / 2);
// Two versions of one shader: working out every pixel is too slow for software drawing to do all the time.
const [material, fineMaterial] = [{}, { FINE: 1 }].map((defines) =>
  new THREE.ShaderMaterial({ uniforms, defines, vertexShader, fragmentShader, transparent: true, side: THREE.DoubleSide }));
const water = new THREE.Mesh(geometry, material);
scene.add(water);
const drawFor = (wavelength) => { water.material = wavelength < FINE_WAVELENGTH ? fineMaterial : material; };

const edgeMat = new THREE.LineBasicMaterial({ color: theme().edge, transparent: true, opacity: 0.5 });
const tankEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(TANK + 0.1, 0.4, TANK + 0.1)), edgeMat);
tankEdge.position.y = -0.2;
scene.add(tankEdge);

function boundaryNormal(r = current()) {
  const a = THREE.MathUtils.degToRad(r.incidence);
  return new THREE.Vector2(Math.cos(a), Math.sin(a));
}

// Keep the boundary inside the tank, across it from top to bottom, and clear of the source.
function clampBoundary() {
  const r = state.settings.refraction;
  r.incidence = THREE.MathUtils.clamp(r.incidence, -MAX_INCIDENCE, MAX_INCIDENCE);
  const n = boundaryNormal(r);
  const maxOffset = Math.max(0, HALF * Math.abs(n.x) - HALF * Math.abs(n.y) - 0.25);
  const minOffset = Math.min(maxOffset, (REFRACTION_SOURCE_X + 1.2) * n.x + HALF * Math.abs(n.y));
  r.offset = THREE.MathUtils.clamp(r.offset, Math.max(-maxOffset, minOffset), maxOffset);
}

function boundaryEnds(r = current()) {
  const n = boundaryNormal(r);
  const nx = Math.abs(n.x) < 1e-4 ? 1e-4 : n.x;
  return [
    new THREE.Vector2(THREE.MathUtils.clamp((r.offset + n.y * HALF) / nx, -HALF, HALF), -HALF),
    new THREE.Vector2(THREE.MathUtils.clamp((r.offset - n.y * HALF) / nx, -HALF, HALF), HALF)
  ];
}

// ---------- Barriers & blocks: the wave solver ----------
let solver = null;
const maskBuffer = new Uint8Array(GRID * GRID * 4);
const tankUv = (p) => new THREE.Vector2(p.x / TANK + 0.5, 0.5 - p.y / TANK);

let solverUnavailable = false;
function ensureSolver() {
  if (!solver && !solverUnavailable) {
    solver = createSolver(renderer, GRID);
    if (solver) uniforms.uMask.value = solver.mask;
    else solverUnavailable = true;
  }
  return solver;
}

function clearRipples() {
  if (solver) solver.clear();
  state.t = 0;
  solverClock = 0;
  driveCycles = 0;
  requestDraw();
}

// Run the water forward by simDt seconds. Every step has the same length, short
// enough for the fastest wave speed: this method only stays stable with equal
// steps, so leftover time waits for the next frame rather than shortening a step.
const SOLVER_DT = (0.4 * (TANK / GRID)) / 8; // s, stable up to 8 cm/s
let solverClock = 0;
let driveCycles = 0; // cycles the source has made; added up step by step, so a new frequency carries on from here
function advance(simDt) {
  if (!solver || simDt <= 0) return;
  const b = state.settings.diffraction;
  const dx = TANK / GRID;
  solverClock += simDt;
  let steps = Math.floor(solverClock / SOLVER_DT);
  solverClock -= steps * SOLVER_DT;
  if (steps > 64) steps = 64; // on a very slow frame, let the tank fall behind instead of freezing
  const dt = SOLVER_DT;
  const k1 = ((b.speed * dt) / dx) ** 2;
  const sourceCell = tankUv(b.point).multiplyScalar(GRID);
  const lineColumn = Math.floor((LINE_SOURCE_X / TANK + 0.5) * GRID);
  // The staggered solver adds height directly: a line drive of 2·A·v·dt/dx
  // sends waves of amplitude A in each direction.
  // The height a point source sends out grows as √(f/v) for the same line drive, so its gain
  // takes that out; POINT_SOURCE_GAIN was measured at 4 cm/s and 2 Hz.
  const lineGain = (2 * b.amplitude * b.speed * dt) / dx;
  const gain = b.source === 'point' ? lineGain * POINT_SOURCE_GAIN * Math.sqrt(b.speed / (2 * b.frequency)) : lineGain;
  for (let i = 0; i < steps; i++) {
    state.t += dt;
    driveCycles += b.frequency * dt;
    const phase = 2 * Math.PI * driveCycles;
    let drive;
    if (b.waveform === 'pulse') {
      // One smooth crest, a period long: the water at the source rises and falls once.
      drive = driveCycles <= 1 ? 0.5 * gain * (1 - Math.cos(phase)) : 0;
    } else {
      const rampUp = Math.min(1, driveCycles); // start gently over the first cycle
      drive = gain * rampUp * Math.cos(phase);
    }
    solver.step({ k1, k2: k1, drive, source: b.source, sourceCell, lineColumn });
  }
}

// Highest frequency whose wavelength the grid can still show well.
const maxSolverFrequency = (b) => Math.floor((b.speed / MIN_SOLVER_WAVELENGTH) * 10) / 10;
function capFrequency(b) { b.frequency = Math.min(b.frequency, maxSolverFrequency(b)); }

// Copy the settings into the shader.
function syncScene() {
  const u = uniforms;
  if (state.mode === 'diffraction') {
    u.uMode.value = 2;
    water.material = material;
    const sv = ensureSolver();
    const b = state.settings.diffraction;
    if (sv) sv.setMask(RS.buildMask(b.shapes, GRID, maskBuffer, ABSORB_DEPTH));
    return;
  }
  if (state.mode === 'interference') {
    const s = state.settings.interference;
    u.uMode.value = 0;
    u.uSpeed.value = s.speed;
    drawFor(P.wavelength(s.speed, Math.max(s.s1.frequency, s.s2.frequency)));
    S1.set(-s.separation / 2, 0);
    S2.set(s.separation / 2, 0);
    u.uS1On.value = s.s1.on ? 1 : 0; u.uS1Amp.value = s.s1.amplitude; u.uS1Freq.value = s.s1.frequency;
    u.uS2On.value = s.s2.on ? 1 : 0; u.uS2Amp.value = s.s2.amplitude; u.uS2Freq.value = s.s2.frequency;
    u.uS2Phase.value = THREE.MathUtils.degToRad(s.s2.phase);
  } else {
    clampBoundary();
    const r = state.settings.refraction;
    u.uMode.value = 1;
    S1.set(REFRACTION_SOURCE_X, 0);
    drawFor(P.wavelength(Math.min(r.speed1, r.speed2), r.frequency));
    u.uRefrAmp.value = r.amplitude;
    u.uRefrFreq.value = r.frequency;
    u.uTwoRegions.value = r.twoRegions ? 1 : 0;
    u.uBoundaryNormal.value.copy(boundaryNormal(r));
    u.uBoundaryOffset.value = r.offset;
    u.uSpeedA.value = r.speed1;
    u.uSpeedB.value = r.speed2;
  }
}

function applyTheme() {
  const c = theme();
  scene.background.set(c.sceneBg);
  uniforms.uBaseColor.value.copy(c.baseColor);
  uniforms.uDeepColor.value.copy(c.deepColor);
  uniforms.uColor1.value.copy(c.source1Color);
  uniforms.uColor2.value.copy(c.source2Color);
  uniforms.uCrest.value.copy(c.crest);
  uniforms.uTrough.value.copy(c.trough);
  uniforms.uWall.value.copy(c.wall);
  uniforms.uWallEdge.value.copy(c.wallEdge);
  edgeMat.color.set(c.edge);
  uniforms.uRegionA.value.set(c.regionA);
  uniforms.uRegionB.value.set(c.regionB);
  readCssColors();
  requestDraw();
}

// ---------- View ----------
function setView(view, { keepCamera = false } = {}) {
  state.view = view;
  uniforms.uTopView.value = view === 'top' ? 1 : 0;
  controls.enableRotate = view !== 'top';
  if (!keepCamera) fitCamera();
  viewToggle.querySelectorAll('.seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === view)));
  updateHint();
  requestDraw();
}

// Place the camera so the whole tank, with a margin, fills the canvas at any shape.
const VIEW_ELEVATION = THREE.MathUtils.degToRad(48);
function fitCamera() {
  const dir = state.view === 'top'
    ? new THREE.Vector3(0, 1, 0.0001).normalize()
    : new THREE.Vector3(0, Math.sin(VIEW_ELEVATION), Math.cos(VIEW_ELEVATION));
  const corners = [];
  for (const x of [-HALF, HALF]) for (const z of [-HALF, HALF]) for (const y of [-0.6, 0.6]) corners.push(new THREE.Vector3(x, y, z));
  // Drop any turn or zoom that is still coasting, which would carry the new view off.
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  cameraMoved = false;
  controls.target.set(0, 0, 0);
  let lo = 6;
  let hi = 60;
  for (let i = 0; i < 30; i++) {
    const d = (lo + hi) / 2;
    camera.position.copy(dir).multiplyScalar(d);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const fits = corners.every((c) => {
      const p = c.clone().project(camera);
      return Math.abs(p.x) <= 0.9 && Math.abs(p.y) <= 0.86;
    });
    if (fits) hi = d; else lo = d;
  }
  camera.position.copy(dir).multiplyScalar(hi);
  controls.maxDistance = Math.max(30, hi * 1.6);
  controls.update();
}

// Keyboard control of the view, for people who cannot drag: arrow keys turn the tank (in the 3D
// view), plus and minus zoom.
function nudgeCamera(dTheta, dPhi, zoom = 1) {
  const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  if (state.view !== 'top') {
    spherical.theta += dTheta;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + dPhi, Math.max(controls.minPolarAngle, 0.05), controls.maxPolarAngle);
  }
  spherical.radius = THREE.MathUtils.clamp(spherical.radius * zoom, controls.minDistance, controls.maxDistance);
  camera.position.setFromSpherical(spherical).add(controls.target);
  controls.update();
  cameraMoved = true;
}
canvas.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const step = 0.12;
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

function updateHint() {
  const turn = state.view === 'top' ? 'Scroll or pinch to zoom' : 'Drag the tank to turn it';
  if (state.mode === 'interference') hint.textContent = state.show.probe ? `${turn} · drag P to move the probe` : turn;
  else if (state.mode === 'diffraction') hint.textContent = state.settings.diffraction.source === 'point' ? `${turn} · drag S to move the source` : turn;
  else hint.textContent = `${turn} · drag the boundary or its end dots`;
}

function resize() {
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (!w || !h) return;
  const aspectChanged = Math.abs(camera.aspect - w / h) > 0.01;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  if (aspectChanged && !cameraMoved) fitCamera();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  overlay.width = Math.round(w * dpr);
  overlay.height = Math.round(h * dpr);
  octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderFrame(); // resizing clears both canvases, so draw them again at once
}

// ---------- Overlays ----------
let css = {};
function readCssColors() {
  const cs = getComputedStyle(document.documentElement);
  const get = (n) => cs.getPropertyValue(n).trim();
  css = {
    s1: get('--source1-on-water'), s2: get('--source2-on-water'),
    r1: get('--region1-on-water'), r2: get('--region2-on-water'),
    nodal: get('--nodal-color'), antinodal: get('--antinodal-color'),
    ink: get('--ink'), font: get('--font-body') || 'sans-serif'
  };
}

const tmp = new THREE.Vector3();
function project(x, y) {
  tmp.set(x, 0, y).project(camera);
  if (tmp.z > 1) return null;
  return [(tmp.x + 1) / 2 * wrap.clientWidth, (1 - tmp.y) / 2 * wrap.clientHeight];
}

function path(points) {
  octx.beginPath();
  let started = false;
  for (const [x, y] of points) {
    const p = project(x, y);
    if (!p) { started = false; continue; }
    if (!started) { octx.moveTo(p[0], p[1]); started = true; } else octx.lineTo(p[0], p[1]);
  }
}

// A colored line with a dark halo, so it stands out on any part of the water.
function haloStroke(color, width, dash = []) {
  octx.setLineDash(dash);
  octx.lineCap = 'round';
  octx.lineJoin = 'round';
  octx.strokeStyle = 'rgba(4, 10, 24, 0.55)';
  octx.lineWidth = width + 3;
  octx.stroke();
  octx.strokeStyle = color;
  octx.lineWidth = width;
  octx.stroke();
  octx.setLineDash([]);
}

function label(text, x, y, color, dx = 0, dy = -16) {
  const p = project(x, y);
  if (!p) return;
  octx.font = `700 13px ${css.font}`;
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.lineWidth = 4;
  octx.strokeStyle = 'rgba(4, 10, 24, 0.7)';
  octx.strokeText(text, p[0] + dx, p[1] + dy);
  octx.fillStyle = color;
  octx.fillText(text, p[0] + dx, p[1] + dy);
}

function dot(x, y, color, radius = 5) {
  const p = project(x, y);
  if (!p) return null;
  octx.beginPath();
  octx.arc(p[0], p[1], radius, 0, Math.PI * 2);
  octx.fillStyle = color;
  octx.fill();
  octx.lineWidth = 2;
  octx.strokeStyle = 'rgba(4, 10, 24, 0.7)';
  octx.stroke();
  return p;
}

// A ray from (x0, y0) to (x1, y1) with its arrowhead centered on the midpoint. The shaft and
// head share one dark halo, drawn in a single stroke so it never doubles up where they meet.
function arrow(x0, y0, x1, y1, color) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const m = project(mx, my);
  const b = project(mx - (x1 - x0) * 0.08, my - (y1 - y0) * 0.08);
  let head = null;
  if (m && b) {
    const ang = Math.atan2(m[1] - b[1], m[0] - b[0]);
    const a = [m[0] + Math.cos(ang) * 3.5, m[1] + Math.sin(ang) * 3.5];
    head = [
      [a[0] + Math.cos(ang) * 3.5, a[1] + Math.sin(ang) * 3.5],
      [a[0] - Math.cos(ang - 0.45) * 11, a[1] - Math.sin(ang - 0.45) * 11],
      [a[0] - Math.cos(ang + 0.45) * 11, a[1] - Math.sin(ang + 0.45) * 11]
    ];
  }
  const traceHead = (pts) => {
    octx.moveTo(pts[0][0], pts[0][1]);
    octx.lineTo(pts[1][0], pts[1][1]);
    octx.lineTo(pts[2][0], pts[2][1]);
    octx.closePath();
  };
  const halo = 1;
  const shaft = 2;
  octx.lineCap = 'round';
  octx.lineJoin = 'round';
  path([[x0, y0], [x1, y1]]);
  // Inset the head by half the shaft width, so its halo stroke leaves the same rim as the shaft's.
  if (head) traceHead(insetTriangle(head, shaft / 2));
  octx.strokeStyle = 'rgba(4, 10, 24, 0.55)';
  octx.lineWidth = shaft + 2 * halo;
  octx.stroke();
  path([[x0, y0], [x1, y1]]);
  octx.strokeStyle = color;
  octx.lineWidth = shaft;
  octx.stroke();
  if (!head) return;
  octx.beginPath();
  traceHead(head);
  octx.fillStyle = color;
  octx.fill();
}

// Shrinks a triangle toward its incenter so every edge moves inward by d pixels.
function insetTriangle(pts, d) {
  const side = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const la = side(pts[1], pts[2]);
  const lb = side(pts[0], pts[2]);
  const lc = side(pts[0], pts[1]);
  const per = la + lb + lc;
  const ix = (la * pts[0][0] + lb * pts[1][0] + lc * pts[2][0]) / per;
  const iy = (la * pts[0][1] + lb * pts[1][1] + lc * pts[2][1]) / per;
  const area = Math.abs((pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])) / 2;
  const r = (2 * area) / per;
  const k = Math.max(0, (r - d) / r);
  return pts.map(([x, y]) => [ix + (x - ix) * k, iy + (y - iy) * k]);
}

// Arc around (cx, cy) from direction angle a0 to a1 (radians, shorter way).
function arc(cx, cy, radius, a0, a1, color) {
  let d = a1 - a0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const a = a0 + (d * i) / 24;
    pts.push([cx + radius * Math.cos(a), cy + radius * Math.sin(a)]);
  }
  path(pts);
  haloStroke(color, 2);
  return a0 + d / 2;
}

function interferenceLinesValid(s) {
  return s.s1.on && s.s2.on && s.s1.frequency === s.s2.frequency;
}

// The nodal and antinodal lines stand still while the waves run, and there can be hundreds of them, so they
// are drawn on a canvas of their own and copied from it until the settings, the view or the theme change.
const linesCanvas = document.createElement('canvas');
let linesKey = '';
function drawInterferenceLines(s) {
  const key = JSON.stringify([s.separation, s.speed, s.s1.frequency, s.s2.phase, state.show.antinodal, state.show.nodal,
    overlay.width, overlay.height, css.nodal, css.antinodal, camera.matrixWorld.elements, camera.projectionMatrix.elements]);
  if (key !== linesKey) {
    linesKey = key;
    linesCanvas.width = overlay.width;
    linesCanvas.height = overlay.height;
    const lambda = P.wavelength(s.speed, s.s1.frequency);
    for (const kind of ['antinodal', 'nodal']) {
      if (!state.show[kind]) continue;
      for (const d of P.interferenceOrders(s.separation, lambda, s.s2.phase, kind)) {
        path(P.hyperbola(s.separation, d, HALF - 0.4));
        haloStroke(kind === 'nodal' ? css.nodal : css.antinodal, 2.2, kind === 'nodal' ? [7, 6] : []);
      }
    }
    linesCanvas.getContext('2d').drawImage(overlay, 0, 0); // the lines are the first thing drawn, so nothing else is on it
    return;
  }
  octx.save();
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.drawImage(linesCanvas, 0, 0);
  octx.restore();
}

function drawOverlay() {
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  octx.clearRect(0, 0, w, h);

  if (state.mode === 'diffraction') {
    const b = state.settings.diffraction;
    if (b.source === 'point') {
      sourceScreen = dot(b.point.x, b.point.y, css.s1, 7);
      label('S', b.point.x, b.point.y, css.s1, 0, -18);
    } else {
      sourceScreen = null;
      path([[LINE_SOURCE_X, -HALF + 1.4], [LINE_SOURCE_X, HALF - 1.4]]);
      haloStroke(css.s1, 3);
    }
    return;
  }

  if (state.mode === 'interference') {
    const s = state.settings.interference;
    const a = s.separation / 2;
    if (interferenceLinesValid(s) && (state.show.antinodal || state.show.nodal)) drawInterferenceLines(s);
    if (state.show.probe) {
      const p = s.probe;
      if (s.s1.on) { path([[-a, 0], [p.x, p.y]]); haloStroke(css.s1, 2.2); }
      if (s.s2.on) { path([[a, 0], [p.x, p.y]]); haloStroke(css.s2, 2.2); }
      const sp = dot(p.x, p.y, '#ffffff', 7);
      if (sp) probeScreen = sp;
      label('P', p.x, p.y, '#ffffff', 0, -18);
    }
    if (s.s1.on) { dot(-a, 0, css.s1, 5); label('S₁', -a, 0, css.s1); }
    if (s.s2.on) { dot(a, 0, css.s2, 5); label('S₂', a, 0, css.s2); }
    return;
  }

  const r = state.settings.refraction;
  if (!r.twoRegions) return;
  // Region names near the far edge, centered in each side of the boundary, or nearer the front where a
  // slanting boundary leaves too little room. A strip with no room anywhere has its name moved outward.
  const nEdge = boundaryNormal(r);
  const boundaryX = (y) => THREE.MathUtils.clamp((r.offset - nEdge.y * y) / nEdge.x, -HALF, HALF);
  const REGION_LABEL_ROOM = 84; // px: the name, and a gap each side
  for (const [text, color, edge] of [['Region 1', css.r1, -HALF], ['Region 2', css.r2, HALF]]) {
    const strip = (y) => { // the screen vector from the boundary to the tank's edge
      const a = project(boundaryX(y), y);
      const b = project(edge, y);
      return a && b ? [b[0] - a[0], b[1] - a[1]] : [0, 0];
    };
    let labelY = -HALF + 1.1;
    while (labelY < HALF - 1.6 && Math.hypot(...strip(labelY)) < REGION_LABEL_ROOM) labelY += 0.5;
    if (Math.hypot(...strip(labelY)) < REGION_LABEL_ROOM) labelY = -HALF + 1.1;
    const [dx, dy] = strip(labelY);
    const room = Math.hypot(dx, dy) || 1;
    const push = Math.max(0, REGION_LABEL_ROOM - room) / 2 / room;
    const labelX = (boundaryX(labelY) + edge) / 2;
    const at = project(labelX, labelY)?.[0] ?? 0;
    const pushX = THREE.MathUtils.clamp(at + dx * push, 32, w - 32) - at; // and never off the canvas
    label(text, labelX, labelY, color, push ? pushX : 0, dy * push);
  }
  // The boundary and its two end handles: drag the line to move it, an end to turn it.
  const [endA, endB] = boundaryEnds(r);
  path([[endA.x, endA.y], [endB.x, endB.y]]);
  haloStroke('#ffffff', 2.2);
  dot(endA.x, endA.y, '#ffffff', 7);
  dot(endB.x, endB.y, '#ffffff', 7);
  const n = boundaryNormal(r);
  const qx = r.offset / n.x; // where the central ray meets the boundary
  const qy = 0;
  const res = P.refraction(r.speed1, r.speed2, Math.abs(r.incidence));
  const nAng = Math.atan2(n.y, n.x);
  // Direction of the wave after the boundary, from Snell's law, turned to the same side as the normal.
  let outAng = null;
  if (!res.total) outAng = nAng - Math.sign(r.incidence || 1) * THREE.MathUtils.degToRad(res.refracted);
  const reflAng = Math.atan2(-2 * n.x * n.y, 1 - 2 * n.x * n.x);

  if (state.show.normal) {
    path([[qx - 3.2 * n.x, qy - 3.2 * n.y], [qx + 3.2 * n.x, qy + 3.2 * n.y]]);
    haloStroke('#ffffff', 1.8, [6, 5]);
    if (state.show.rays) {
      const mid1 = arc(qx, qy, 1.5, nAng + Math.PI, Math.PI, css.r1);
      label('θ₁', qx + 2.15 * Math.cos(mid1), qy + 2.15 * Math.sin(mid1), css.r1, 0, 0);
      if (outAng !== null) {
        const mid2 = arc(qx, qy, 1.5, nAng, outAng, css.r2);
        label('θ₂', qx + 2.15 * Math.cos(mid2), qy + 2.15 * Math.sin(mid2), css.r2, 0, 0);
      }
    }
  }
  if (state.show.rays) {
    arrow(qx - 4.2, qy, qx, qy, css.r1);
    if (outAng !== null) arrow(qx, qy, qx + 4.2 * Math.cos(outAng), qy + 4.2 * Math.sin(outAng), css.r2);
    else arrow(qx, qy, qx + 4.2 * Math.cos(reflAng), qy + 4.2 * Math.sin(reflAng), css.r1);
  }
}

let probeScreen = null;
let sourceScreen = null;

// Pull the probe onto the nearest nodal or antinodal line on show, when it is
// within a few pixels of one, so the readout lands on a whole or half wavelength.
const SNAP_PX = 9;
function snapToLine(x, y) {
  const s = state.settings.interference;
  if (!interferenceLinesValid(s)) return null;
  const here = project(x, y);
  if (!here) return null;
  const a = s.separation / 2;
  const lambda = P.wavelength(s.speed, s.s1.frequency);
  let best = null;
  for (const kind of ['antinodal', 'nodal']) {
    if (!state.show[kind]) continue;
    for (const d of P.interferenceOrders(s.separation, lambda, s.s2.phase, kind)) {
      // Newton steps along the gradient of r1 − r2 reach the hyperbola r1 − r2 = d.
      let px = x;
      let py = y;
      for (let i = 0; i < 5; i++) {
        const r1 = Math.hypot(px + a, py);
        const r2 = Math.hypot(px - a, py);
        const gx = (px + a) / r1 - (px - a) / r2;
        const gy = py / r1 - py / r2;
        const g2 = gx * gx + gy * gy;
        if (g2 < 1e-9) break;
        const k = (r1 - r2 - d) / g2;
        px -= k * gx;
        py -= k * gy;
      }
      if (Math.abs(Math.hypot(px + a, py) - Math.hypot(px - a, py) - d) > 1e-4) continue;
      if (Math.abs(px) > HALF - 0.3 || Math.abs(py) > HALF - 0.3) continue;
      const there = project(px, py);
      if (!there) continue;
      const dist = Math.hypot(there[0] - here[0], there[1] - here[1]);
      if (dist < SNAP_PX && (!best || dist < best.dist)) best = { x: px, y: py, dist };
    }
  }
  return best;
}

// ---------- Readouts ----------
const fmt = (v, d = 2) => {
  const t = Math.abs(v).toFixed(d);
  return (v < 0 && Number(t) !== 0 ? '−' : '') + t;
};

function updateReadouts() {
  const isInt = state.mode === 'interference';
  $('interferenceReadout').hidden = !isInt;
  $('refractionReadout').hidden = state.mode !== 'refraction';
  $('diffractionReadout').hidden = state.mode !== 'diffraction';
  if (state.mode === 'diffraction') {
    const b = state.settings.diffraction;
    $('deepLambda').textContent = P.wavelength(b.speed, b.frequency).toFixed(2);
    const note = $('diffractionReadout').querySelector('.readout-verdict');
    note.textContent = solverUnavailable ? 'This device cannot run the wave solver for this tab' : '';
    note.dataset.kind = solverUnavailable ? 'total' : '';
    return;
  }
  if (isInt) {
    const s = state.settings.interference;
    // The wavelength of the waves in the tank: of source 2 while source 1 is off, and of both when they differ.
    const lambda = P.wavelength(s.speed, !s.s1.on && s.s2.on ? s.s2.frequency : s.s1.frequency);
    const differ = s.s1.on && s.s2.on && s.s1.frequency !== s.s2.frequency;
    $('lambdaValue').textContent = differ
      ? `${lambda.toFixed(2)} and ${P.wavelength(s.speed, s.s2.frequency).toFixed(2)}` : lambda.toFixed(2);
    document.querySelectorAll('#interferenceReadout [data-probe]').forEach((e) => e.classList.toggle('is-off', !state.show.probe));
    const pd = P.pathDifference(s.probe.x, s.probe.y, s.separation, lambda, s.s2.phase);
    $('r1Value').textContent = pd.r1.toFixed(2);
    $('r2Value').textContent = pd.r2.toFixed(2);
    $('diffValue').textContent = fmt(pd.diff);
    $('diffLambda').textContent = differ ? '–' : fmt(pd.inWavelengths);
    const verdict = $('interferenceVerdict');
    let text = '';
    let kind = '';
    if (!s.s1.on || !s.s2.on) text = 'One source: no interference';
    else if (s.s1.frequency !== s.s2.frequency) text = 'Different frequencies: no steady pattern';
    else if (state.show.probe) {
      kind = pd.kind;
      text = kind === 'antinodal' ? 'Antinode: waves arrive in step' : kind === 'nodal' ? 'Node: waves arrive in antiphase' : '';
    }
    verdict.textContent = text;
    verdict.dataset.kind = kind;
    return;
  }
  const r = state.settings.refraction;
  const res = P.refraction(r.speed1, r.speed2, Math.abs(r.incidence));
  const refracted = r.twoRegions && !res.total;
  $('theta1Value').textContent = Math.abs(r.incidence).toFixed(1);
  $('lambda1Value').textContent = P.wavelength(r.speed1, r.frequency).toFixed(2);
  $('lambda2Value').textContent = P.wavelength(r.speed2, r.frequency).toFixed(2);
  document.querySelectorAll('#refractionReadout [data-refracted]').forEach((e) => e.classList.toggle('is-off', !refracted || r.incidence === 0));
  document.querySelectorAll('#refractionReadout [data-two-regions]').forEach((e) => e.classList.toggle('is-off', !r.twoRegions));
  if (refracted) {
    $('theta2Value').textContent = res.refracted.toFixed(1);
    $('sinRatio').textContent = (r.speed1 / r.speed2).toFixed(2);
  }
  const verdict = $('refractionVerdict');
  if (!r.twoRegions) { verdict.textContent = 'One depth: no refraction'; verdict.dataset.kind = ''; }
  else if (res.total) { verdict.textContent = `Total internal reflection: above the critical angle, ${res.critical.toFixed(1)}°`; verdict.dataset.kind = 'total'; }
  else if (r.incidence === 0) { verdict.textContent = 'Along the normal: no change of direction'; verdict.dataset.kind = ''; }
  else if (res.critical !== null) { verdict.textContent = `Faster: bends away from the normal; critical angle ${res.critical.toFixed(1)}°`; verdict.dataset.kind = ''; }
  else { verdict.textContent = r.speed2 < r.speed1 ? 'Slower: bends toward the normal' : r.speed2 > r.speed1 ? 'Faster: bends away from the normal' : 'Same speed: no bending'; verdict.dataset.kind = ''; }
}

// ---------- Controls ----------
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

const decimals = (step) => (String(step).includes('.') ? String(step).split('.')[1].length : 0);

function segmented(options, value, onChange, labelText, extraClass = '') {
  const group = el('div', `seg ${extraClass}`.trim());
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', labelText);
  for (const opt of options) {
    const btn = el('button', 'seg-btn', opt.label);
    btn.type = 'button';
    btn.dataset.value = String(opt.value);
    btn.setAttribute('aria-pressed', String(opt.value === value));
    if (opt.aria) btn.setAttribute('aria-label', opt.aria);
    btn.addEventListener('click', () => {
      group.querySelectorAll('.seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      onChange(opt.value);
    });
    group.append(btn);
  }
  return group;
}

const MINUS = '−';
let fieldId = 0;

// A precise number control: typed value, slider, and − / + buttons that repeat when held.
function numberField(spec) {
  const digits = decimals(spec.step);
  const id = `field-${fieldId++}`;
  const wrapEl = el('div', 'field');
  const head = el('div', 'field-head');
  const lab = el('label', 'field-label', spec.label);
  lab.htmlFor = id;
  const valueBox = el('span', 'field-value');
  const input = el('input', 'field-input');
  Object.assign(input, { type: 'number', autocomplete: 'off', id, min: spec.min, max: spec.max, step: spec.step, inputMode: 'decimal' });
  input.setAttribute('aria-label', `${spec.group ? spec.group + ' ' : ''}${spec.label} in ${spec.unitName || spec.unit}`);
  valueBox.append(input, el('span', 'field-unit', spec.unit));
  head.append(lab, valueBox);

  const row = el('div', 'field-row');
  const minus = el('button', 'step-btn', MINUS);
  const plus = el('button', 'step-btn', '+');
  minus.type = plus.type = 'button';
  minus.tabIndex = plus.tabIndex = -1;
  minus.setAttribute('aria-label', `Decrease ${spec.label.toLowerCase()}`);
  plus.setAttribute('aria-label', `Increase ${spec.label.toLowerCase()}`);
  const range = el('input', 'range');
  Object.assign(range, { type: 'range', autocomplete: 'off', min: spec.min, max: spec.max, step: spec.step });
  range.setAttribute('aria-label', `${spec.group ? spec.group + ' ' : ''}${spec.label}`);
  row.append(minus, range, plus);
  wrapEl.append(head, row);

  const show = (v) => {
    input.value = v.toFixed(digits);
    range.value = String(v);
    range.style.setProperty('--pct', `${((v - spec.min) / (spec.max - spec.min)) * 100}%`);
    minus.disabled = v <= spec.min + 1e-9;
    plus.disabled = v >= spec.max - 1e-9;
  };
  const set = (raw) => {
    let v = raw === '' ? NaN : Number(raw); // cleared, or not a number: keep the value it had
    if (!Number.isFinite(v)) { show(spec.get()); return; }
    v = Math.round(v / spec.step) * spec.step;
    v = Math.min(spec.max, Math.max(spec.min, Number(v.toFixed(digits))));
    spec.set(v);
    show(spec.get());
    changed();
  };
  wrapEl.refresh = () => show(spec.get());
  show(spec.get());

  range.addEventListener('input', () => set(range.value));
  input.addEventListener('change', () => set(input.value.replace(MINUS, '-')));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  for (const [btn, dir] of [[minus, -1], [plus, 1]]) {
    let timer = null;
    const stop = () => { clearTimeout(timer); clearInterval(timer); timer = null; };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      set(spec.get() + dir * spec.step);
      timer = setTimeout(() => { timer = setInterval(() => set(spec.get() + dir * spec.step), 70); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
  }
  return wrapEl;
}

function card(title, colorVar, switchSpec, ...children) {
  const c = el('section', 'card');
  const h = el('h2', 'card-title');
  if (colorVar) {
    const d = el('span', 'card-dot');
    d.style.background = `var(${colorVar})`;
    h.append(d);
  }
  h.append(title);
  if (switchSpec) {
    const sw = el('label', 'switch');
    sw.title = switchSpec.title;
    const input = el('input');
    input.type = 'checkbox';
    input.autocomplete = 'off';
    input.checked = switchSpec.get();
    input.setAttribute('aria-label', switchSpec.title);
    input.addEventListener('change', () => {
      switchSpec.set(input.checked);
      c.classList.toggle('is-off', !input.checked);
      changed();
    });
    sw.append(input, el('span'));
    h.append(sw);
    c.classList.toggle('is-off', !switchSpec.get());
  }
  c.append(h, ...children.filter(Boolean));
  return c;
}

// A wave source's card: its sliders and switch take the color of its waves in the tank.
function sourceCard(title, colorVar, switchSpec, ...children) {
  const c = card(title, colorVar, switchSpec, ...children);
  c.style.setProperty('--control-color', `var(${colorVar})`);
  return c;
}

const choiceRow = (text, group, cls = '') => {
  const row = el('div', `choice-row ${cls}`.trim());
  if (text) row.append(el('span', 'field-label', text));
  row.append(group);
  return row;
};
const note = (text) => el('p', 'card-note', text);

let liveFields = [];

// Rebuilding replaces the control that was just used, so give the keyboard its place back.
function buildControls() {
  const focusable = () => Array.from(controlsEl.querySelectorAll('button, input'));
  const at = focusable().findIndex((node) => node.matches(':focus-visible'));
  fillControls();
  if (at >= 0) focusable()[at]?.focus();
}

function fillControls() {
  controlsEl.replaceChildren();
  liveFields = [];
  const keep = (f) => { liveFields.push(f); return f; };

  if (state.mode === 'interference') {
    const s = state.settings.interference;
    for (const n of [1, 2]) {
      const src = s[`s${n}`];
      const g = `Source ${n}`;
      controlsEl.append(sourceCard(g, `--source${n}-color`,
        { title: `Turn source ${n} on or off`, get: () => src.on, set: (v) => { src.on = v; } },
        numberField({ group: g, label: 'Frequency', unit: 'Hz', unitName: 'hertz', min: 0.5, max: 5, step: 0.1, get: () => src.frequency, set: (v) => { src.frequency = v; } }),
        numberField({ group: g, label: 'Amplitude', unit: 'cm', unitName: 'centimeters', min: 0, max: 1, step: 0.05, get: () => src.amplitude, set: (v) => { src.amplitude = v; } }),
        n === 2 ? numberField({ group: g, label: 'Phase lead', unit: '°', unitName: 'degrees', min: 0, max: 360, step: 5, get: () => src.phase, set: (v) => { src.phase = v; } }) : null
      ));
    }
    controlsEl.append(card('Tank', null, null,
      keep(numberField({ label: 'Source separation', unit: 'cm', unitName: 'centimeters', min: 0.5, max: 12, step: 0.5, get: () => s.separation, set: (v) => { s.separation = v; } })),
      numberField({ label: 'Wave speed', unit: 'cm/s', unitName: 'centimeters per second', min: 1.2, max: 8, step: 0.1, get: () => s.speed, set: (v) => { s.speed = v; } }),
      note('Antinodal lines join points where the waves arrive in step; nodal lines, where they cancel. Turn on Probe and drag P to measure the path difference; it snaps onto the lines on show.')
    ));
    return;
  }

  if (state.mode === 'diffraction') {
    buildBarrierControls();
    return;
  }

  const r = state.settings.refraction;
  controlsEl.append(sourceCard('Waves', '--region1-color', null,
    numberField({ label: 'Frequency', unit: 'Hz', unitName: 'hertz', min: 0.5, max: 5, step: 0.1, get: () => r.frequency, set: (v) => { r.frequency = v; } }),
    numberField({ label: 'Amplitude', unit: 'cm', unitName: 'centimeters', min: 0, max: 1, step: 0.05, get: () => r.amplitude, set: (v) => { r.amplitude = v; } })
  ));
  controlsEl.append(card('Boundary', null,
    { title: 'Two depths of water', get: () => r.twoRegions, set: (v) => { r.twoRegions = v; } },
    keep(numberField({ label: 'Angle of incidence', unit: '°', unitName: 'degrees', min: -MAX_INCIDENCE, max: MAX_INCIDENCE, step: 1, get: () => r.incidence, set: (v) => { r.incidence = v; } })),
    note('Drag the boundary to move it, or an end dot to turn it.')
  ));
  const speed1 = keep(numberField({ label: 'Speed in region 1', unit: 'cm/s', unitName: 'centimeters per second', min: 1.2, max: 8, step: 0.1, get: () => r.speed1, set: (v) => { r.speed1 = v; } }));
  const speed2 = keep(numberField({ label: 'Speed in region 2', unit: 'cm/s', unitName: 'centimeters per second', min: 1.2, max: 8, step: 0.1, get: () => r.speed2, set: (v) => { r.speed2 = v; } }));
  const presets = el('div', 'preset-row');
  for (const [text, v1, v2] of [['Deep → shallow', 4, 2.4], ['Shallow → deep', 2.4, 4]]) {
    const b = el('button', 'preset-btn', text);
    b.type = 'button';
    b.addEventListener('click', () => {
      r.speed1 = v1; r.speed2 = v2; r.twoRegions = true;
      buildControls();
      changed();
    });
    presets.append(b);
  }
  controlsEl.append(card('Water', '--region2-color', null, speed1, speed2, choiceRow('', presets, 'presets'),
    note('Waves travel more slowly in shallow water. Region 1 is where the waves start.')));
}

function actionButton(text, onClick, cls = 'preset-btn') {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function buildBarrierControls() {
  const b = state.settings.diffraction;
  const keep = (f) => { liveFields.push(f); return f; };
  const clearBtn = b.waveform === 'pulse'
    ? actionButton('Send a pulse', () => { clearRipples(); state.playing = true; updatePlayButton(); })
    : actionButton('Clear ripples', () => { clearRipples(); });
  controlsEl.append(sourceCard('Waves', '--source1-color', null,
    choiceRow('Source', segmented([{ value: 'straight', label: 'Straight' }, { value: 'point', label: 'Point' }], b.source,
      (v) => { b.source = v; clearRipples(); changed(); }, 'Wave source')),
    choiceRow('Send', segmented([{ value: 'continuous', label: 'Continuous' }, { value: 'pulse', label: 'Single pulse' }], b.waveform,
      (v) => { b.waveform = v; clearRipples(); state.playing = true; updatePlayButton(); buildControls(); changed(); }, 'Continuous waves or a single pulse')),
    keep(numberField({ label: 'Frequency', unit: 'Hz', unitName: 'hertz', min: 0.5, max: 4, step: 0.1, get: () => b.frequency, set: (v) => { b.frequency = v; capFrequency(b); } })),
    numberField({ label: 'Amplitude', unit: 'cm', unitName: 'centimeters', min: 0.1, max: 1, step: 0.05, get: () => b.amplitude, set: (v) => { b.amplitude = v; } }),
    numberField({ label: 'Wave speed', unit: 'cm/s', unitName: 'centimeters per second', min: 1.2, max: 8, step: 0.1, get: () => b.speed, set: (v) => { b.speed = v; capFrequency(b); } }),
    choiceRow('', clearBtn, 'presets')
  ));

  const demos = el('div', 'preset-row');
  for (const [text, name] of [['Single slit', 'single-slit'], ['Double slit', 'double-slit'], ['Edge', 'edge']]) {
    demos.append(actionButton(text, () => {
      b.shapes = RS.preset(name);
      state.playing = true;
      updatePlayButton();
      clearRipples();
      changed();
    }));
  }
  controlsEl.append(card('Demonstrations', null, null, choiceRow('', demos, 'presets'),
    note(`Waves spread out as they pass a gap or an edge. The spreading is greatest when the gap is about one wavelength wide. The barriers are lined with a wave-absorbing strip, like the foam in a real tank, so they reflect little. The frequency is kept low enough that waves stay at least ${MIN_SOLVER_WAVELENGTH} cm long, the shortest the tank shows accurately.`)));
}

function buildLegend() {
  legend.replaceChildren();
  const items = state.mode === 'interference'
    ? [
      { key: 'antinodal', name: 'Antinodal', suffix: ' lines', swatch: '<path d="M1 6 H23" stroke-width="2.6"/>', color: '--antinodal-color' },
      { key: 'nodal', name: 'Nodal', suffix: ' lines', swatch: '<path d="M1 6 H23" stroke-dasharray="5 3.5" stroke-width="2.6"/>', color: '--nodal-color' },
      { key: 'probe', name: 'Probe', swatch: '<circle cx="12" cy="6" r="4" fill="currentColor" stroke="none"/>', color: '--ink-2' }
    ]
    : state.mode === 'diffraction'
    ? []
    : [
      { key: 'normal', name: 'Normal & angles', swatch: '<path d="M12 0 V12" stroke-dasharray="3 2.5"/><path d="M12 4 A3 3 0 0 1 15 6" />', color: '--ink-2' },
      { key: 'rays', name: 'Rays', swatch: '<path d="M1 6 H23"/><path d="M9 2 L15 6 L9 10" fill="currentColor"/>', color: '--region2-color' }
    ];
  for (const item of items) {
    const btn = el('button', 'legend-chip');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(state.show[item.key]));
    const fullName = item.name + (item.suffix || '');
    btn.title = `Show or hide ${fullName.toLowerCase()}`;
    btn.style.setProperty('--swatch', `var(${item.color})`);
    btn.innerHTML = `<svg class="legend-swatch" viewBox="0 0 24 12" aria-hidden="true">${item.swatch}</svg>`;
    const text = el('span', '', item.name);
    if (item.suffix) text.append(el('span', 'chip-suffix', item.suffix));
    btn.append(text);
    btn.addEventListener('click', () => {
      state.show[item.key] = !state.show[item.key];
      btn.setAttribute('aria-pressed', String(state.show[item.key]));
      changed();
    });
    legend.append(btn);
  }
}

function changed() {
  requestDraw();
  syncScene();
  updateHint();
  liveFields.forEach((f) => f.refresh());
  updateReadouts();
}

// ---------- Playback ----------
const ICONS = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>'
};

function updatePlayButton() {
  const icon = state.playing ? 'pause' : 'play';
  if (playBtn.dataset.icon === icon) return;
  playBtn.dataset.icon = icon;
  playBtn.innerHTML = ICONS[icon];
  const text = state.playing ? 'Pause' : 'Play';
  playBtn.setAttribute('aria-label', text);
  playBtn.title = `${text} (Space)`;
}

function togglePlay() {
  state.playing = !state.playing;
  updatePlayButton();
}

function step(dir) {
  state.playing = false;
  requestDraw();
  if (state.mode === 'diffraction') {
    if (dir > 0) advance(FRAME_STEP); // the solver can only run forward
  } else {
    state.t = Math.max(0, state.t + dir * FRAME_STEP);
  }
  updatePlayButton();
}

playBtn.addEventListener('click', togglePlay);
$('stepBackBtn').addEventListener('click', () => step(-1));
$('stepFwdBtn').addEventListener('click', () => step(1));

rateGroup.append(segmented(RATES.map((r) => ({ value: r, label: `${r}×`, aria: `Play at ${r} times speed` })), state.rate, (v) => { state.rate = v; }, 'Playback speed', 'seg-mini'));
viewToggle.append(segmented([{ value: '3d', label: '3D' }, { value: 'top', label: 'Top' }], state.view, (v) => setView(v), 'View', 'seg-mini'));

// Reset: this experiment's settings, overlays, playback and view as on arrival.
function reset() {
  state.settings[state.mode] = clone(DEFAULTS[state.mode]);
  if (state.mode === 'diffraction') clearRipples();
  state.show = { ...DEFAULT_SHOW };
  state.rate = 1;
  rateGroup.querySelectorAll('.seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.value) === 1)));
  state.t = 0;
  state.playing = !REDUCED_MOTION;
  updatePlayButton();
  setView('3d');
  buildLegend();
  buildControls();
  changed();
}
$('resetBtn').addEventListener('click', reset);

// ---------- Modes ----------
function setMode(mode, { fromHash = false } = {}) {
  if (!MODES.includes(mode)) mode = 'interference';
  state.mode = mode;
  tabs.forEach((tab) => {
    const on = tab.dataset.mode === mode;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('[data-about]').forEach((el) => { el.hidden = !el.dataset.about.split(' ').includes(mode); });
  if (!fromHash) history.replaceState(null, '', `#${mode}`);
  state.t = 0;
  if (mode === 'diffraction') { ensureSolver(); clearRipples(); }
  $('stepBackBtn').disabled = mode === 'diffraction';
  $('stepBackBtn').title = mode === 'diffraction' ? 'Step back (not available here)' : 'Step back';
  state.playing = !REDUCED_MOTION;
  updatePlayButton();
  buildLegend();
  buildControls();
  setView(state.view);
  changed();
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => { if (tab.dataset.mode !== state.mode) setMode(tab.dataset.mode); });
  tab.addEventListener('keydown', (e) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = tabs[(i + delta + tabs.length) % tabs.length];
    next.focus();
    setMode(next.dataset.mode);
  });
});

window.addEventListener('hashchange', () => {
  const mode = location.hash.slice(1);
  if (MODES.includes(mode) && mode !== state.mode) setMode(mode, { fromHash: true });
});

// ---------- Dragging the probe, the boundary and the point source ----------
const raycaster = new THREE.Raycaster();
const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function tankPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(waterPlane, hit)) return null;
  return new THREE.Vector2(THREE.MathUtils.clamp(hit.x, -HALF, HALF), THREE.MathUtils.clamp(hit.z, -HALF, HALF));
}

function boundaryDragKind(point) {
  const r = state.settings.refraction;
  const [a, b] = boundaryEnds(r);
  if (point.distanceTo(a) < 0.8 || point.distanceTo(b) < 0.8) return 'rotate';
  return Math.abs(point.dot(boundaryNormal(r)) - r.offset) < 0.6 ? 'move' : null;
}

// Turn the boundary so that the dragged end follows the pointer, pivoting on the other end.
// Both are settled when the drag starts: "fixed" stays put, wherever the pointer goes.
function rotateBoundaryTo(point, fixed) {
  const r = state.settings.refraction;
  const end = new THREE.Vector2(point.x, -Math.sign(fixed.y) * HALF);
  const [lo, hi] = end.y < fixed.y ? [end, fixed] : [fixed, end];
  const normalAngle = Math.atan2(hi.y - lo.y, hi.x - lo.x) - Math.PI / 2;
  r.incidence = Math.round(THREE.MathUtils.radToDeg(normalAngle));
  r.offset = fixed.dot(boundaryNormal(r));
}

let drag = null;
canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const sx = event.clientX - rect.left;
  const sy = event.clientY - rect.top;
  let kind = null;
  if (state.mode === 'interference' && state.show.probe && probeScreen && Math.hypot(sx - probeScreen[0], sy - probeScreen[1]) < 26) kind = 'probe';
  else if (state.mode === 'refraction' && state.settings.refraction.twoRegions) {
    const point = tankPoint(event);
    if (point) kind = boundaryDragKind(point);
  }
  if (state.mode === 'diffraction' && state.settings.diffraction.source === 'point' && sourceScreen
    && Math.hypot(sx - sourceScreen[0], sy - sourceScreen[1]) < 26) kind = 'source';
  if (!kind) return;
  event.preventDefault();
  event.stopPropagation();
  canvas.setPointerCapture(event.pointerId);
  controls.enabled = false;
  const start = tankPoint(event);
  drag = { kind, id: event.pointerId, start, offset: state.settings.refraction.offset };
  if (kind === 'rotate') drag.fixed = boundaryEnds(state.settings.refraction)[start.y >= 0 ? 0 : 1];
}, true);

canvas.addEventListener('pointermove', (event) => {
  if (!drag || drag.id !== event.pointerId) return;
  const point = tankPoint(event);
  if (!point) return;
  event.preventDefault();
  event.stopPropagation();
  if (drag.kind === 'probe') {
    const p = state.settings.interference.probe;
    p.x = Math.round(THREE.MathUtils.clamp(point.x, -HALF + 0.3, HALF - 0.3) * 20) / 20;
    p.y = Math.round(THREE.MathUtils.clamp(point.y, -HALF + 0.3, HALF - 0.3) * 20) / 20;
    const snap = snapToLine(p.x, p.y);
    if (snap) { p.x = snap.x; p.y = snap.y; }
  } else if (drag.kind === 'source') {
    const p = state.settings.diffraction.point;
    p.x = Math.round(THREE.MathUtils.clamp(point.x, -HALF + 2.6, HALF - 2.6) * 20) / 20;
    p.y = Math.round(THREE.MathUtils.clamp(point.y, -HALF + 2.6, HALF - 2.6) * 20) / 20;
  } else if (drag.kind === 'move') {
    const r = state.settings.refraction;
    r.offset = drag.offset + point.clone().sub(drag.start).dot(boundaryNormal(r));
  } else {
    rotateBoundaryTo(point, drag.fixed);
  }
  changed();
}, true);

function endDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  drag = null;
  controls.enabled = true;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
}
canvas.addEventListener('pointerup', endDrag, true);
canvas.addEventListener('pointercancel', endDrag, true);

// Cursor hints over draggable things.
canvas.addEventListener('pointermove', (event) => {
  if (drag) return;
  const rect = canvas.getBoundingClientRect();
  let cursor = '';
  if (state.mode === 'interference' && state.show.probe && probeScreen
    && Math.hypot(event.clientX - rect.left - probeScreen[0], event.clientY - rect.top - probeScreen[1]) < 26) cursor = 'move';
  else if (state.mode === 'refraction' && state.settings.refraction.twoRegions) {
    const point = tankPoint(event);
    const kind = point && boundaryDragKind(point);
    if (kind === 'rotate') cursor = 'alias';
    else if (kind === 'move') cursor = 'move';
  } else if (state.mode === 'diffraction' && state.settings.diffraction.source === 'point' && sourceScreen
    && Math.hypot(event.clientX - rect.left - sourceScreen[0], event.clientY - rect.top - sourceScreen[1]) < 26) {
    cursor = 'move';
  }
  canvas.style.cursor = cursor;
});

// ---------- Keyboard ----------
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (btn && e.detail > 0) btn.blur();
  // A switch clicked with the mouse keeps no focus either, or Space would flip it back instead of playing.
  if (e.target.matches('input[type="checkbox"]') && !e.target.matches(':focus-visible')) e.target.blur();
});
document.addEventListener('keydown', (e) => {
  const t = e.target;
  const isSlider = t.matches && t.matches('input[type="range"]');
  if (!isSlider && t.closest && t.closest('input, textarea, select, button, summary')) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) togglePlay(); } // held down, it must not scroll the page
  else if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) reset();
});

// ---------- Drawing a frame ----------
// Every frequency is a whole number of tenths of a hertz, so the formula waves repeat after 10 s.
// Sending the shader the time within that span keeps it exact however long the tank has run.
const REPEAT_TIME = 10;
function renderFrame() {
  needsDraw = false;
  if (solver) uniforms.uHeight.value = solver.texture;
  uniforms.uTime.value = state.t % REPEAT_TIME;
  renderer.render(scene, camera);
  drawOverlay();
}

// ---------- Start ----------
window.PanPhyThemeToggle.mount(document.getElementById('theme-button'));
window.addEventListener('panphy:theme-change', applyTheme);
readCssColors();
new ResizeObserver(resize).observe(wrap);
resize();

const startMode = location.hash.slice(1);
setMode(MODES.includes(startMode) ? startMode : 'interference', { fromHash: true });

let last = null;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
  last = now;
  if (state.playing) {
    if (state.mode === 'diffraction') advance(dt * state.rate);
    else state.t += dt * state.rate;
  }
  controls.update();
  if (state.playing || needsDraw) renderFrame();
}
requestAnimationFrame(animate);

// The notes on the model close when you click elsewhere or press Escape.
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
