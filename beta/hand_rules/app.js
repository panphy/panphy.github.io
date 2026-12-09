// Hand rules: the camera finds a hand, the overlay draws the rule's arrows on it and the 3D model turns to match.
import { createScene } from './scene.js?v=20261209a';
import { RULES, toScene, handFromLabel, readPose, ruleFrame, describeDirection, orthogonal, sub, cross, norm, scale, add, length } from './gestures.js?v=20261209a';
import { RULES_TEXT, HAND_NAMES, POSE_MESSAGES } from './content.js?v=20261209a';

const $ = (id) => document.getElementById(id);
const { setMathHtml } = window.PanPhyMath;

// MediaPipe and the hand model are shared with the Collision sim, which caches them for offline use.
const MEDIAPIPE_VERSION = '0.10.32';
const LOCAL_MEDIAPIPE = `/simulations/collision/collision_assets/mediapipe/tasks-vision-${MEDIAPIPE_VERSION}`;
const MODEL_PATH = '/simulations/collision/collision_assets/models/hand_landmarker.task';
const MEDIAPIPE_SOURCES = [
  { url: `${LOCAL_MEDIAPIPE}/vision_bundle.mjs`, wasm: `${LOCAL_MEDIAPIPE}/wasm` },
  { url: `https://unpkg.com/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/vision_bundle.mjs`, wasm: `https://unpkg.com/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm` }
];
const CAMERA_KEY = 'panphy-hand-rules-camera';

// Frames a pose must hold before it counts, or be lost before it stops counting, so the readout does not flicker.
const OK_FRAMES = 3;
const LOST_FRAMES = 6;
const SMOOTHING = 0.45;

const LEGENDS = {
  wire: [['current', 'I', 'Conventional current'], ['field', 'B', 'Magnetic field']],
  solenoid: [['current', 'I', 'Conventional current'], ['field', 'B', 'Magnetic field'], ['north', 'N', 'North pole'], ['south', 'S', 'South pole']],
  left: [['force', 'F', 'Force (thumb)'], ['field', 'B', 'Field (first finger)'], ['current', 'I', 'Current (second finger)']],
  right: [['motion', 'v', 'Motion (thumb)'], ['field', 'B', 'Field (first finger)'], ['current', 'I', 'Induced current (second finger)']]
};
const DIRECTION_ROWS = {
  wire: [['I', 'current', 'Current']],
  solenoid: [['B', 'field', 'Field inside, to N']],
  left: [['F', 'force', 'Force'], ['B', 'field', 'Field'], ['I', 'current', 'Current']],
  right: [['v', 'motion', 'Motion'], ['B', 'field', 'Field'], ['I', 'current', 'Induced current']]
};
// The finger each rule draws on the camera, its color and its label.
const FINGER_ARROWS = {
  left: [[2, 4, 'force', 'F'], [5, 8, 'field', 'B'], [9, 12, 'current', 'I']],
  right: [[2, 4, 'motion', 'v'], [5, 8, 'field', 'B'], [9, 12, 'current', 'I']]
};
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

const ui = {
  workspace: $('workspace'), viewer: $('viewer'), camCanvas: $('cam-canvas'), video: $('camera'), camOff: $('cam-off'),
  camMessage: $('cam-message'), scenePane: $('scene-pane'), loadStatus: $('load-status'), legend: $('legend'),
  cameraToggle: $('camera-toggle'), hold: $('hold'), holdIcon: $('hold-icon'), holdLabel: $('hold-label'), reset: $('reset'),
  status: $('status'), directions: $('directions'), cameraSetting: $('camera-setting'), cameraSelect: $('camera-select'),
  ruleButtons: [...document.querySelectorAll('.models [data-rule]')], variantButtons: [...document.querySelectorAll('#variant-section [data-variant]')],
  heading: $('rule-heading'), description: $('description'), evidence: $('evidence'), deeper: $('deeper'), fullscreen: $('fullscreen')
};
const ctx = ui.camCanvas.getContext('2d');

const state = {
  rule: 'grip', variant: 'wire',
  stream: null, starting: false, mirrored: true,
  landmarker: null, lastVideoTime: -1, lastTimestamp: 0,
  held: false,
  smooth: null, okFrames: 0, lostFrames: 0, accepted: false,
  view: null, lastDirections: 0
};

const scene = createScene(ui.scenePane);
ui.loadStatus.hidden = true;

const modelName = () => state.rule === 'grip' ? state.variant : state.rule;
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

// ---------- Rule and readouts ----------
function setRule(rule) {
  state.rule = rule;
  document.body.dataset.rule = rule;
  ui.ruleButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rule === rule)));
  applyModel();
}

function setVariant(variant) {
  state.variant = variant;
  document.body.dataset.variant = variant;
  ui.variantButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.variant === variant)));
  applyModel();
}

function applyModel() {
  const name = modelName();
  scene.setModel(name);
  forgetHand();
  const text = RULES_TEXT[name];
  ui.heading.textContent = text.heading;
  setMathHtml(ui.description, text.description);
  setMathHtml(ui.evidence, text.evidence);
  setMathHtml(ui.deeper, text.deeper);
  ui.legend.innerHTML = LEGENDS[name].map(([color, symbol, words]) =>
    `<span><i class="chip" style="background:var(--${color})">${symbol}</i>${words}</span>`).join('');
  ui.directions.innerHTML = DIRECTION_ROWS[name].map(([key, color, words]) =>
    `<dt><i class="chip" style="background:var(--${color})">${key}</i>${words}</dt><dd data-key="${key}"></dd>`).join('');
  updateDirections(true);
  updateStatus();
}

function updateDirections(force = false) {
  const now = performance.now();
  if (!force && now - state.lastDirections < 200) return;
  state.lastDirections = now;
  const vectors = scene.directions();
  ui.directions.querySelectorAll('dd').forEach(dd => {
    const text = describeDirection(vectors[dd.dataset.key]);
    if (dd.textContent !== text) dd.textContent = text;
  });
}

function setStatus(text, tone = '') {
  if (ui.status.textContent !== text) ui.status.textContent = text;
  ui.status.className = `status-line${tone ? ` ${tone}` : ''}`;
}

function needed() { return HAND_NAMES[RULES[state.rule].hand]; }

function updateStatus(view = state.view) {
  if (!state.stream) { setStatus(state.starting ? 'Starting the camera…' : ''); return; }
  if (!state.landmarker) { setStatus('Loading hand tracking…'); return; }
  if (state.held) { setStatus('Held'); return; }
  if (!view) { setStatus(`Show your ${needed()}`); return; }
  if (view.wrongHand) { setStatus(`That’s your ${HAND_NAMES[view.hand]}. Use your ${needed()}.`, 'warn'); return; }
  if (state.accepted) {
    const done = state.rule === 'grip'
      ? (state.variant === 'wire' ? 'Gripping the wire' : 'Gripping the solenoid')
      : 'Thumb and fingers at right angles';
    setStatus(`${done} ✓`, 'good');
    return;
  }
  setStatus(POSE_MESSAGES[view.pose.reason] || `Show your ${needed()}`);
}

function forgetHand() {
  state.smooth = null;
  state.okFrames = 0;
  state.lostFrames = 0;
  state.accepted = false;
  state.view = null;
}

// ---------- Camera ----------
async function loadVision() {
  const errors = [];
  for (const source of MEDIAPIPE_SOURCES) {
    try {
      const module = await import(source.url);
      const api = module.HandLandmarker ? module : module.default;
      if (api && api.HandLandmarker && api.FilesetResolver) return { ...source, api };
      errors.push(`${source.url}: API missing`);
    } catch (error) {
      errors.push(`${source.url}: ${error.message || error}`);
    }
  }
  throw new Error(errors.join(' | '));
}

// Tracking runs on the GPU where it can, and falls back to the CPU.
async function createLandmarker() {
  const { api, wasm } = await loadVision();
  const fileset = await api.FilesetResolver.forVisionTasks(wasm);
  const create = (delegate) => api.HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_PATH, delegate },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.6,
    minTrackingConfidence: 0.6
  });
  try {
    return await create('GPU');
  } catch (error) {
    console.warn('GPU hand tracking unavailable; using the CPU.', error);
    return create('CPU');
  }
}

function savedCamera() {
  try { return localStorage.getItem(CAMERA_KEY) || ''; } catch { return ''; }
}

function saveCamera(id) {
  try { id ? localStorage.setItem(CAMERA_KEY, id) : localStorage.removeItem(CAMERA_KEY); } catch { /* private mode */ }
}

async function openStream(deviceId) {
  const video = { width: { ideal: 1280 }, height: { ideal: 720 } };
  if (deviceId) video.deviceId = { exact: deviceId };
  else video.facingMode = 'user';
  try {
    return await navigator.mediaDevices.getUserMedia({ video, audio: false });
  } catch (error) {
    if (deviceId && (error.name === 'OverconstrainedError' || error.name === 'NotFoundError')) {
      saveCamera('');
      return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    }
    throw error;
  }
}

async function useStream(stream) {
  stopTracks();
  state.stream = stream;
  ui.video.srcObject = stream;
  await ui.video.play().catch(() => {});
  const track = stream.getVideoTracks()[0];
  const settings = track ? track.getSettings() : {};
  // Rear cameras are shown as they see; front cameras like a mirror.
  state.mirrored = settings.facingMode !== 'environment' && !/back|rear|environment/i.test(track ? track.label : '');
  state.lastVideoTime = -1;
  forgetHand();
  if (settings.deviceId) saveCamera(settings.deviceId);
  await listCameras(settings.deviceId);
}

async function listCameras(activeId) {
  try {
    const cameras = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    ui.cameraSetting.hidden = cameras.length < 2;
    ui.cameraSelect.innerHTML = '';
    cameras.forEach((camera, i) => {
      const option = new Option(camera.label || `Camera ${i + 1}`, camera.deviceId);
      option.selected = camera.deviceId === activeId;
      ui.cameraSelect.add(option);
    });
  } catch { ui.cameraSetting.hidden = true; }
}

async function startCamera() {
  if (state.stream || state.starting) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    ui.camMessage.textContent = 'This browser cannot use a camera.';
    return;
  }
  state.starting = true;
  setCameraButton();
  updateStatus();
  ui.camMessage.textContent = 'Starting the camera…';
  try {
    await useStream(await openStream(savedCamera()));
  } catch (error) {
    state.starting = false;
    stopTracks();
    ui.camMessage.textContent = error.name === 'NotAllowedError'
      ? 'Camera access is blocked. Allow it in your browser’s settings, then press Start camera.'
      : 'No camera could be started.';
    setCameraButton();
    updateStatus();
    return;
  }
  state.starting = false;
  ui.camOff.hidden = true;
  setCameraButton();
  updateStatus();
  if (!state.landmarker) {
    try {
      state.landmarker = await createLandmarker();
    } catch (error) {
      console.error(error);
      setStatus('Hand tracking could not load. Check your internet connection and reload.', 'warn');
      return;
    }
  }
  updateStatus();
}

function stopTracks() {
  if (state.stream) state.stream.getTracks().forEach(track => track.stop());
  state.stream = null;
  ui.video.srcObject = null;
}

function stopCamera() {
  stopTracks();
  setHold(false);
  forgetHand();
  ui.camOff.hidden = false;
  ui.camMessage.textContent = 'Camera off';
  ctx.clearRect(0, 0, ui.camCanvas.width, ui.camCanvas.height);
  setCameraButton();
  updateStatus();
}

function setCameraButton() {
  const on = !!state.stream;
  ui.cameraToggle.setAttribute('aria-pressed', String(on));
  ui.cameraToggle.textContent = on ? 'Stop camera' : (state.starting ? 'Starting…' : 'Start camera');
  ui.cameraToggle.disabled = state.starting;
  ui.hold.disabled = !on;
}

async function showBlockedCameraOnLoad() {
  try {
    const status = await navigator.permissions.query({ name: 'camera' });
    if (status.state === 'denied') ui.camMessage.textContent = 'Camera access is blocked. Allow it in your browser’s settings, then press Start camera.';
  } catch { /* Some browsers cannot query camera permission. */ }
}

function setHold(on) {
  state.held = on;
  ui.hold.setAttribute('aria-pressed', String(on));
  ui.holdLabel.textContent = on ? 'Resume' : 'Hold';
  ui.hold.setAttribute('aria-label', on ? 'Resume' : 'Hold');
  ui.holdIcon.setAttribute('d', on ? 'M8 5v14l11-7z' : 'M7 5h3v14H7zM14 5h3v14h-3z');
  scene.setAnimate(!on);
  updateStatus();
}

// ---------- Tracking ----------
// Picks the hand to use: the one the rule needs if both are in view.
function pickHand(result) {
  const hands = (result.worldLandmarks || []).map((world, i) => {
    const categories = (result.handedness || result.handednesses || [])[i] || [];
    return { world, image: result.landmarks[i], hand: handFromLabel(categories[0] ? categories[0].categoryName : 'Right') };
  });
  if (!hands.length) return null;
  return hands.find(h => h.hand === RULES[state.rule].hand) || hands[0];
}

function smoothPoints(previous, next) {
  if (!previous) return next.map(p => ({ ...p }));
  return next.map((p, i) => ({
    x: previous[i].x + (p.x - previous[i].x) * SMOOTHING,
    y: previous[i].y + (p.y - previous[i].y) * SMOOTHING,
    z: previous[i].z + (p.z - previous[i].z) * SMOOTHING
  }));
}

function track(now) {
  const video = ui.video;
  if (!state.landmarker || video.readyState < 2 || video.currentTime === state.lastVideoTime) return false;
  state.lastVideoTime = video.currentTime;
  // VIDEO mode needs strictly increasing timestamps.
  state.lastTimestamp = Math.max(state.lastTimestamp + 1, Math.round(now));
  let result;
  try { result = state.landmarker.detectForVideo(video, state.lastTimestamp); } catch (error) { console.warn(error); return false; }
  const picked = pickHand(result);
  if (!picked) {
    forgetHand();
    updateStatus(null);
    return true;
  }
  const wanted = RULES[state.rule].hand;
  if (picked.hand !== wanted) {
    state.smooth = null;
    state.accepted = false;
    state.okFrames = 0;
    state.view = { wrongHand: true, hand: picked.hand, image: picked.image };
    updateStatus();
    return true;
  }
  state.smooth = {
    world: smoothPoints(state.smooth && state.smooth.world, picked.world),
    image: smoothPoints(state.smooth && state.smooth.image, picked.image)
  };
  const pose = readPose(toScene(state.smooth.world, state.mirrored), RULES[state.rule].pose);
  if (pose.ok) { state.okFrames++; state.lostFrames = 0; } else { state.lostFrames++; state.okFrames = 0; }
  if (!state.accepted && state.okFrames >= OK_FRAMES) state.accepted = true;
  if (state.accepted && state.lostFrames >= LOST_FRAMES) state.accepted = false;
  if (state.accepted && pose.ok) scene.setFrame(ruleFrame(state.rule, pose));
  state.view = { wrongHand: false, hand: picked.hand, image: state.smooth.image, world: state.smooth.world, pose };
  updateStatus();
  return true;
}

// ---------- Camera overlay ----------
function fitCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(ui.camCanvas.clientWidth * ratio);
  const height = Math.round(ui.camCanvas.clientHeight * ratio);
  if (ui.camCanvas.width !== width || ui.camCanvas.height !== height) {
    ui.camCanvas.width = width;
    ui.camCanvas.height = height;
  }
  return ratio;
}

// The video fills the pane (cropped, not squashed). Maps video pixels to canvas pixels, mirrored for a front camera.
function videoFit() {
  const W = ui.camCanvas.width, H = ui.camCanvas.height;
  const vw = ui.video.videoWidth || 1280, vh = ui.video.videoHeight || 720;
  const s = Math.max(W / vw, H / vh);
  const ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
  return {
    W, H, vw, vh, s, ox, oy,
    point: (vx, vy) => {
      const x = ox + vx * s;
      return [state.mirrored ? W - x : x, oy + vy * s];
    }
  };
}

function drawFrame() {
  const ratio = fitCanvas();
  const fit = videoFit();
  ctx.save();
  if (state.mirrored) { ctx.translate(fit.W, 0); ctx.scale(-1, 1); }
  ctx.drawImage(ui.video, fit.ox, fit.oy, fit.vw * fit.s, fit.vh * fit.s);
  ctx.restore();
  const view = state.view;
  if (!view || !view.image) return;
  const px = view.image.map(p => fit.point(p.x * fit.vw, p.y * fit.vh));
  drawSkeleton(px, ratio, view.wrongHand);
  if (view.wrongHand || !state.accepted) return;
  if (state.rule === 'grip') drawGrip(view, fit, ratio);
  else drawFingerArrows(px, ratio);
}

function drawSkeleton(px, ratio, dim) {
  ctx.lineWidth = 2 * ratio;
  ctx.strokeStyle = dim ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  for (const [a, b] of BONES) { ctx.moveTo(...px[a]); ctx.lineTo(...px[b]); }
  ctx.stroke();
  ctx.fillStyle = dim ? 'rgba(255,255,255,0.4)' : '#fff';
  for (const p of px) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.6 * ratio, 0, Math.PI * 2); ctx.fill(); }
}

function drawArrow(from, to, color, ratio, width = 6) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len < 4) return;
  const ux = dx / len, uy = dy / len;
  const head = Math.min(22 * ratio, len * 0.45);
  const base = [to[0] - ux * head, to[1] - uy * head];
  ctx.lineCap = 'round';
  for (const [stroke, extra] of [['rgba(0,0,0,0.45)', 3 * ratio], [color, 0]]) {
    ctx.strokeStyle = stroke;
    ctx.fillStyle = stroke;
    ctx.lineWidth = width * ratio + extra;
    ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...base); ctx.stroke();
    const w = head * 0.55 + extra / 2;
    ctx.beginPath();
    ctx.moveTo(to[0] + ux * extra / 2, to[1] + uy * extra / 2);
    ctx.lineTo(base[0] - uy * w, base[1] + ux * w);
    ctx.lineTo(base[0] + uy * w, base[1] - ux * w);
    ctx.closePath(); ctx.fill();
  }
}

function drawTag(at, text, color, ratio) {
  const r = 13 * ratio;
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2 * ratio;
  ctx.beginPath(); ctx.arc(at[0], at[1], r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `italic 800 ${15 * ratio}px Figtree, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, at[0], at[1] + ratio);
}

// Fleming's rules: an arrow along each finger, carried on past the tip.
function drawFingerArrows(px, ratio) {
  for (const [base, tip, color, symbol] of FINGER_ARROWS[state.rule]) {
    const from = px[base];
    const dx = px[tip][0] - from[0], dy = px[tip][1] - from[1];
    const to = [from[0] + dx * 1.7, from[1] + dy * 1.7];
    drawArrow(from, to, css(color), ratio);
    const len = Math.hypot(dx, dy) || 1;
    drawTag([to[0] + dx / len * 20 * ratio, to[1] + dy / len * 20 * ratio], symbol, css(color), ratio);
  }
}

// World points (meters, camera frame) drawn on the video: a scale and offset fitted to the hand's own landmarks.
function worldProjector(view, fit) {
  const world = view.world, image = view.image;
  const n = world.length;
  let wx = 0, wy = 0, ix = 0, iy = 0;
  for (let i = 0; i < n; i++) { wx += world[i].x; wy += world[i].y; ix += image[i].x * fit.vw; iy += image[i].y * fit.vh; }
  wx /= n; wy /= n; ix /= n; iy /= n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    const dwx = world[i].x - wx, dwy = world[i].y - wy;
    num += dwx * (image[i].x * fit.vw - ix) + dwy * (image[i].y * fit.vh - iy);
    den += dwx * dwx + dwy * dwy;
  }
  const s = den ? num / den : 1;
  return (p) => fit.point(ix + (p[0] - wx) * s, iy + (p[1] - wy) * s);
}

// The right-hand grip rule on the camera: a wire or a coil through the fist along the thumb.
function drawGrip(view, fit, ratio) {
  const w = view.world.map(p => [p.x, p.y, p.z]);
  const project = worldProjector(view, fit);
  const axis = norm(sub(w[4], w[2]));
  // The center of the fist: the middle of the knuckles and fingertips.
  let center = [0, 0, 0];
  for (const i of [5, 8, 9, 12, 13, 16, 17, 20]) center = add(center, scale(w[i], 1 / 8));
  const palm = length(sub(w[9], w[0]));
  // From the wrist to the middle knuckle, squared up to the wire: the line of the knuckles runs along it.
  const across = orthogonal(sub(w[9], w[0]), axis);
  const third = cross(axis, across);
  // In the camera frame (x right, y down, z away), axis × radial turns the way a right hand's fingers curl.
  const ring = (c, r, theta) => add(c, add(scale(across, r * Math.cos(theta)), scale(third, r * Math.sin(theta))));
  const field = css('field'), current = css('current');

  if (state.variant === 'wire') {
    const reach = palm * 2.2;
    const back = project(add(center, scale(axis, -reach)));
    const front = project(add(center, scale(axis, reach)));
    ctx.strokeStyle = css('copper');
    ctx.lineWidth = 7 * ratio;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...back); ctx.lineTo(...front); ctx.stroke();
    drawArrow(project(add(center, scale(axis, reach * 0.75))), project(add(center, scale(axis, reach * 1.25))), current, ratio, 7);
    drawTag(project(add(center, scale(axis, reach * 1.45))), 'I', current, ratio);
    for (const offset of [-1.3, 1.25]) {
      const c = add(center, scale(axis, palm * offset));
      drawLoop(project, (t) => ring(c, palm * 0.95, t), w, field, ratio, offset > 0);
    }
    return;
  }

  // Solenoid: a coil around the fist; the current goes the way the fingers curl, and the thumb end is north.
  const turns = 4, radius = palm * 0.95, half = palm * 0.9;
  const coil = (t) => add(ring(center, radius, t * turns * Math.PI * 2), scale(axis, -half + 2 * half * t));
  const steps = 160;
  ctx.lineCap = 'round';
  for (let i = 0; i < steps; i++) {
    const a = coil(i / steps), b = coil((i + 1) / steps);
    // Nearer the camera (smaller z) than the fist's center: in front of the hand, so drawn solid.
    const front = (a[2] + b[2]) / 2 < center[2];
    ctx.strokeStyle = front ? css('copper') : 'rgba(184,115,61,0.35)';
    ctx.lineWidth = (front ? 5 : 3) * ratio;
    ctx.beginPath(); ctx.moveTo(...project(a)); ctx.lineTo(...project(b)); ctx.stroke();
  }
  for (let k = 0; k < turns; k++) {
    // An arrowhead for the current on the front of each turn.
    let best = null;
    for (let j = 0; j < 24; j++) {
      const t = (k + j / 24) / turns;
      const p = coil(t);
      if (!best || p[2] < best.z) best = { t, z: p[2] };
    }
    const from = project(coil(best.t - 0.02 / turns));
    const to = project(coil(best.t + 0.06 / turns));
    drawArrow(from, to, current, ratio, 4);
  }
  drawArrow(project(add(center, scale(axis, -half * 0.6))), project(add(center, scale(axis, half * 1.9))), field, ratio, 6);
  drawTag(project(add(center, scale(axis, half * 2.35))), 'N', css('north'), ratio);
  drawTag(project(add(center, scale(axis, -half * 1.6))), 'S', css('south'), ratio);
}

// A field line around the wire, with an arrowhead on the side nearest the camera.
function drawLoop(project, at, w, color, ratio, labelIt) {
  const steps = 72;
  const points = Array.from({ length: steps + 1 }, (_, i) => at((i / steps) * Math.PI * 2));
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5 * ratio;
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(...project(p)) : ctx.moveTo(...project(p)));
  ctx.stroke();
  let nearest = 0;
  points.forEach((p, i) => { if (p[2] < points[nearest][2]) nearest = i; });
  const from = project(points[(nearest - 3 + steps) % steps]);
  const to = project(points[(nearest + 3) % steps]);
  drawArrow(from, to, color, ratio, 3.5);
  if (labelIt) {
    const far = points[(nearest + steps / 4) % steps];
    drawTag(project(far), 'B', color, ratio);
  }
}

// ---------- Loop ----------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.stream && !state.held) {
    track(now);
    if (ui.video.readyState >= 2) drawFrame();
  }
  scene.render(dt);
  updateDirections();
  requestAnimationFrame(frame);
}

// ---------- Controls ----------
ui.ruleButtons.forEach(b => b.addEventListener('click', () => setRule(b.dataset.rule)));
ui.variantButtons.forEach(b => b.addEventListener('click', () => setVariant(b.dataset.variant)));
ui.cameraToggle.addEventListener('click', () => state.stream ? stopCamera() : startCamera());
ui.hold.addEventListener('click', () => setHold(!state.held));
ui.cameraSelect.addEventListener('change', async () => {
  try { await useStream(await openStream(ui.cameraSelect.value)); } catch (error) { console.warn(error); }
  updateStatus();
});
// Reset: everything as on arrival for this rule, except that a running camera keeps running.
ui.reset.addEventListener('click', () => {
  setHold(false);
  scene.resetView();
  if (state.rule === 'grip') setVariant('wire'); else applyModel();
});
window.addEventListener('pagehide', stopTracks);

// Fullscreen for the workspace, as in the other sims.
let fallbackFullscreen = false;
function updateFullscreen() {
  const expanded = document.fullscreenElement === ui.workspace || fallbackFullscreen;
  ui.workspace.classList.toggle('is-fullscreen', expanded);
  document.body.classList.toggle('viewer-expanded', expanded);
  ui.fullscreen.setAttribute('aria-label', expanded ? 'Exit fullscreen' : 'Enter fullscreen');
  ui.fullscreen.title = expanded ? 'Exit fullscreen' : 'Enter fullscreen';
  ui.fullscreen.querySelector('path').setAttribute('d', expanded
    ? 'M20 4l-6 6M14 5.5V10h4.5M4 20l6-6M10 18.5V14H5.5'
    : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5');
  ui.fullscreen.setAttribute('aria-pressed', String(expanded));
}
ui.fullscreen.addEventListener('click', async () => {
  if (document.fullscreenElement === ui.workspace) await document.exitFullscreen();
  else if (fallbackFullscreen) { fallbackFullscreen = false; updateFullscreen(); }
  else {
    try { await ui.workspace.requestFullscreen(); } catch { fallbackFullscreen = true; updateFullscreen(); }
  }
});
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && fallbackFullscreen) { fallbackFullscreen = false; updateFullscreen(); }
});

setRule('grip');
setCameraButton();
showBlockedCameraOnLoad();
requestAnimationFrame(frame);
