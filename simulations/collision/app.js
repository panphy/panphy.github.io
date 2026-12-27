import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { radialTexture } from '/assets/three-textures.js';
import { advanceAxis, normalSpeed, applyPairImpulse, sweptContactNormal, isLoggedCollision } from '/simulations/collision/physics.js?v=20261227';

const ui = {
    startBtn: document.getElementById('startBtn'),
    addBtn: document.getElementById('addBtn'),
    resetBtn: document.getElementById('resetBtn'),
    pauseBtn: document.getElementById('pauseBtn'),
    stepBtn: document.getElementById('stepBtn'),
    speedSelect: document.getElementById('speedSelect'),
    dataPanel: document.getElementById('dataPanel'),
    dataPanelDock: document.getElementById('dataPanelDock'),
    dataToggle: document.getElementById('dataToggle'),
    trailsToggle: document.getElementById('trailsToggle'),
    arrowsToggle: document.getElementById('arrowsToggle'),
    physicsStepperGrid: document.getElementById('physicsStepperGrid'),
    controlsToggle: document.getElementById('controlsToggle'),
    controlsPanel: document.getElementById('controlsPanel'),
    controlsClose: document.getElementById('controlsClose'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    fullscreenExitBtn: document.getElementById('fullscreenExitBtn'),
    cameraSelect: document.getElementById('cameraSelect'),
    statusMetrics: document.getElementById('statusMetrics'),
    wallsToggle: document.getElementById('wallsToggle'),
    oneDToggle: document.getElementById('oneDToggle'),
    sensitivityRange: document.getElementById('sensitivityRange'),
    sensitivityValue: document.getElementById('sensitivityValue'),
    ballControlsSection: document.getElementById('ballControlsSection'),
    ballControlsCount: document.getElementById('ballControlsCount'),
    ballControlsList: document.getElementById('ballControlsList'),
    stage: document.getElementById('stage'),
    view: document.getElementById('view'),
    startLabel: document.getElementById('startLabel'),
    startCard: document.getElementById('startCard'),
    startTitle: document.getElementById('startTitle'),
    startText: document.getElementById('startText'),
    startCardBtn: document.getElementById('startCardBtn'),
    startCardLabel: document.getElementById('startCardLabel'),
    addCardBtn: document.getElementById('addCardBtn'),
    presetsBtn: document.getElementById('presetsBtn'),
    presetsMenu: document.getElementById('presetsMenu'),
    trackingToggle: document.getElementById('trackingToggle'),
    autoPictureBtn: document.getElementById('autoPictureBtn'),
    brightnessRange: document.getElementById('brightnessRange'),
    brightnessValue: document.getElementById('brightnessValue'),
    contrastRange: document.getElementById('contrastRange'),
    contrastValue: document.getElementById('contrastValue'),
    autoBrightnessToggle: document.getElementById('autoBrightnessToggle'),
    autoContrastToggle: document.getElementById('autoContrastToggle'),
    video: document.getElementById('camera'),
    canvas: document.getElementById('renderCanvas'),
    tipCanvas: document.getElementById('tipCanvas'),
    arrowCanvas: document.getElementById('arrowCanvas'),
    physicsDetails: document.getElementById('physicsDetails'),
    hud: document.querySelector('.hud'),
    selectionOverlay: document.getElementById('selectionOverlay'),
    removeTargetBtn: document.getElementById('removeTargetBtn'),
    cancelTargetBtn: document.getElementById('cancelTargetBtn')
};

function getFocusableElements(container) {
    return container.querySelectorAll(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    );
}

function trapFocus(event) {
    const focusable = getFocusableElements(ui.controlsPanel);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

// The settings drawer sits beside the view on wide screens and is a sheet on narrow ones.
const DRAWER_SHEET_QUERY = window.matchMedia('(max-width: 900px)');

function openControls() {
    ui.controlsPanel.hidden = false;
    ui.stage.classList.add('drawer-open');
    ui.controlsToggle.setAttribute('aria-expanded', 'true');
    ui.controlsPanel.addEventListener('keydown', handleControlsPanelKeydown);
    ui.controlsClose.focus({ preventScroll: true });
    scheduleResizeStage();
}

function closeControls() {
    ui.controlsPanel.hidden = true;
    ui.stage.classList.remove('drawer-open');
    ui.controlsToggle.setAttribute('aria-expanded', 'false');
    ui.controlsPanel.removeEventListener('keydown', handleControlsPanelKeydown);
    ui.controlsToggle.focus({ preventScroll: true });
    scheduleResizeStage();
}

function toggleControls() {
    if (ui.controlsPanel.hidden) openControls();
    else closeControls();
}

function handleControlsPanelKeydown(event) {
    if (event.key === 'Escape') {
        closeControls();
        return;
    }
    // Trap focus only while the drawer covers the page as a sheet.
    if (event.key === 'Tab' && DRAWER_SHEET_QUERY.matches) {
        trapFocus(event);
    }
}

const userAgent = navigator.userAgent || '';
const isTouchAppleDevice = /iPad|iPhone|iPod/.test(userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isSafariBrowser = /Safari/i.test(userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium|Android/i.test(userAgent);
const prefersPseudoFullscreen = isTouchAppleDevice && isSafariBrowser;

if (isTouchAppleDevice) {
    document.documentElement.classList.add('ios-touch-device');
}

function isPseudoFullscreenActive() {
    return ui.stage.classList.contains('pseudo-fullscreen');
}

function isNativeFullscreenActive() {
    return document.fullscreenElement === ui.stage ||
        document.fullscreenElement === ui.video ||
        document.webkitFullscreenElement === ui.stage ||
        document.webkitFullscreenElement === ui.video;
}

function isFullscreenActive() {
    return isNativeFullscreenActive() || isPseudoFullscreenActive();
}

function setPseudoFullscreen(active) {
    ui.stage.classList.toggle('pseudo-fullscreen', active);
    document.documentElement.classList.toggle('ball-fullscreen-lock', active);
    document.body.classList.toggle('ball-fullscreen-lock', active);
    if (active) {
        window.scrollTo(0, 0);
    }
}

function scheduleResizeStage() {
    resizeStage();
    requestAnimationFrame(() => {
        resizeStage();
        requestAnimationFrame(resizeStage);
    });
}

// On narrow screens the panel would cover much of the stage, balls and all, so it docks below the
// stage. In fullscreen it always sits inside the stage.
const DATA_PANEL_DOCK_QUERY = window.matchMedia('(max-width: 640px), (max-width: 900px) and (orientation: portrait)');

function placeDataPanel() {
    const docked = DATA_PANEL_DOCK_QUERY.matches && !isFullscreenActive();
    const parent = docked ? ui.dataPanelDock : ui.view;
    if (ui.dataPanel.parentElement !== parent) {
        parent.appendChild(ui.dataPanel);
    }
    ui.dataPanel.classList.toggle('is-docked', docked);
    ui.dataPanel.title = docked ? '' : 'Drag to move';
    ui.dataPanel.tabIndex = docked ? -1 : 0;
    syncDataPanelDock();
    positionDataPanel();
}

// Over the view, the panel can be dragged off the balls it covers, or moved with the arrow keys.
// It returns to its corner when it is next switched on.
const DATA_PANEL_KEY_STEP = 24;
let dataPanelAt = null; // the top left corner in the view, in pixels, once moved
let dataPanelDrag = null;

function positionDataPanel() {
    const { style } = ui.dataPanel;
    const moved = dataPanelAt !== null && !ui.dataPanel.classList.contains('is-docked');
    style.right = moved ? 'auto' : '';
    if (!moved) {
        style.left = '';
        style.top = '';
        return;
    }
    const top = isPseudoFullscreenActive()
        ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--standalone-top')) || 0
        : 0;
    const maxX = ui.view.clientWidth - ui.dataPanel.offsetWidth;
    const maxY = ui.view.clientHeight - ui.dataPanel.offsetHeight;
    style.left = `${Math.max(0, Math.min(maxX, dataPanelAt.x))}px`;
    style.top = `${Math.max(top, Math.min(maxY, dataPanelAt.y))}px`;
}

function moveDataPanelBy(startX, startY, dx, dy) {
    dataPanelAt = { x: startX + dx, y: startY + dy };
    positionDataPanel();
    dataPanelAt = { x: ui.dataPanel.offsetLeft, y: ui.dataPanel.offsetTop };
}

function endDataPanelDrag() {
    dataPanelDrag = null;
    ui.dataPanel.classList.remove('is-dragging');
}

ui.dataPanel.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary || ui.dataPanel.classList.contains('is-docked')) {
        return;
    }
    dataPanelDrag = { x: event.clientX, y: event.clientY, left: ui.dataPanel.offsetLeft, top: ui.dataPanel.offsetTop };
    ui.dataPanel.setPointerCapture(event.pointerId);
    ui.dataPanel.classList.add('is-dragging');
});
ui.dataPanel.addEventListener('pointermove', (event) => {
    if (dataPanelDrag && event.isPrimary) {
        moveDataPanelBy(dataPanelDrag.left, dataPanelDrag.top, event.clientX - dataPanelDrag.x, event.clientY - dataPanelDrag.y);
    }
});
ui.dataPanel.addEventListener('pointerup', endDataPanelDrag);
ui.dataPanel.addEventListener('pointercancel', endDataPanelDrag);
ui.dataPanel.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step || ui.dataPanel.classList.contains('is-docked')) {
        return;
    }
    event.preventDefault();
    moveDataPanelBy(ui.dataPanel.offsetLeft, ui.dataPanel.offsetTop, step[0] * DATA_PANEL_KEY_STEP, step[1] * DATA_PANEL_KEY_STEP);
});

function syncDataPanelDock() {
    ui.dataPanelDock.hidden = ui.dataPanel.parentElement !== ui.dataPanelDock || ui.dataPanel.hidden;
}

function updateFullscreenUI() {
    placeDataPanel();
    const active = isFullscreenActive();
    ui.stage.classList.toggle('is-fullscreen', active);
    // The app-bar button sits outside the stage, so in full screen the toolbar shows an exit button.
    ui.fullscreenBtn.querySelector('.enter-icon').style.display = active ? 'none' : '';
    ui.fullscreenBtn.querySelector('.exit-icon').style.display = active ? '' : 'none';
    ui.fullscreenBtn.setAttribute('aria-label', active ? 'Exit full screen' : 'Enter full screen');
    ui.fullscreenBtn.setAttribute('title', active ? 'Exit full screen' : 'Enter full screen');
    ui.fullscreenExitBtn.hidden = !active;
    scheduleResizeStage();
}

async function toggleFullscreen() {
    const requestFullscreen = ui.stage.requestFullscreen || ui.stage.webkitRequestFullscreen || ui.stage.webkitRequestFullScreen;
    const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;

    if (isPseudoFullscreenActive()) {
        setPseudoFullscreen(false);
        updateFullscreenUI();
        return;
    }

    if (isNativeFullscreenActive()) {
        if (exitFullscreen) {
            try {
                await exitFullscreen.call(document);
            } catch (error) {
                console.warn('Failed to exit native fullscreen:', error);
            }
        }
        return;
    }

    if (prefersPseudoFullscreen || !requestFullscreen) {
        setPseudoFullscreen(true);
        updateFullscreenUI();
        return;
    }

    try {
        await requestFullscreen.call(ui.stage);
    } catch (error) {
        console.warn('Native fullscreen request failed. Falling back to pseudo fullscreen.', error);
        setPseudoFullscreen(true);
        updateFullscreenUI();
    }
}

// Default open on wide screens
if (window.innerWidth >= 900) {
    ui.physicsDetails.open = true;
}

const state = {
    showTracking: false,
    running: false,
    lastFrameTime: 0,
    fps: 0,
    handLandmarker: null,
    stream: null,
    lastVideoTime: -1,
    lastHands: [],
    handsCount: 0,
    tipCount: 0,
    trackedTips: [],
    contactsCount: 0,
    boundaryMode: 'walls',
    oneD: false,
    sensitivity: 1.0,
    gravity: 0.0, // m/s^2
    airDrag: 0.0, // 1/s
    ballRestitution: 1.0,
    wallRestitution: 1.0,
    paused: false,
    timeScale: 1,
    pendingStep: false,
    showData: false,
    showTrails: false,
    showArrows: false,
    mirrored: true,
    lastCollision: null,
    lastHandIds: [],
    prevHandPalms: [],
    nextHandId: 0,
    handsUpdated: false,
    tipsDirty: false,
    tipTimeMs: 0,
    stageWidth: 0,
    stageHeight: 0,
    coverTransform: { sx: 1, sy: 1, ox: 0, oy: 0 },
    statusMessage: 'Camera is off.',
    statusIsError: false,
    statusBeforePause: null,
    nextTrackingErrorReportAt: 0,
    selectedSphere: null,
    // The ball shown in the ball settings editor.
    editedSphere: null,
    lastDrawVideoTime: -1,
    nextHandDetectAt: 0,
    // VIDEO mode needs strictly increasing timestamps across the tracker's whole life.
    lastDetectTimestamp: 0,
    lastHudUpdateAt: 0,
    lastHudText: '',
    tipOverlayVisible: false
};

let filesetResolverCtor = null;
let handLandmarkerCtor = null;

const LOCAL_MEDIAPIPE_BASE = new URL('./collision_assets/mediapipe/tasks-vision-0.10.32', import.meta.url).href;
const LOCAL_MODEL_PATH = new URL('./collision_assets/models/hand_landmarker.task', import.meta.url).href;
let mediapipeWasmBaseUrl = `${LOCAL_MEDIAPIPE_BASE}/wasm`;

const MEDIAPIPE_SOURCES = [
    {
        label: 'local-module',
        url: `${LOCAL_MEDIAPIPE_BASE}/vision_bundle.mjs`,
        wasmBase: `${LOCAL_MEDIAPIPE_BASE}/wasm`
    },
    {
        label: 'unpkg-module',
        url: 'https://unpkg.com/@mediapipe/tasks-vision@0.10.32/vision_bundle.mjs',
        wasmBase: 'https://unpkg.com/@mediapipe/tasks-vision@0.10.32/wasm'
    }
];

const CAMERA_PREFERENCE_STORAGE_KEY = 'panphy-collision-preferred-camera';

// The camera never starts by itself: it waits for Start camera. If the browser has already
// blocked it, say so on the start card straight away.
async function showBlockedCameraOnLoad() {
    try {
        if (navigator.permissions && navigator.permissions.query) {
            const status = await navigator.permissions.query({ name: 'camera' });
            if (status.state === 'denied') {
                setCameraCardState('blocked');
                setStatus('Camera access is blocked. Allow it in your browser’s settings, then press Start camera.');
            }
        }
    } catch (error) {
        // Some browsers cannot query camera permission.
    }
}

function loadPreferredCameraId() {
    try {
        const storedId = localStorage.getItem(CAMERA_PREFERENCE_STORAGE_KEY);
        if (typeof storedId === 'string' && storedId.trim()) {
            return storedId;
        }
    } catch (error) {
        // Ignore storage access issues (e.g. private mode restrictions).
    }
    return '';
}

function savePreferredCameraId(deviceId) {
    try {
        if (typeof deviceId === 'string' && deviceId.trim()) {
            localStorage.setItem(CAMERA_PREFERENCE_STORAGE_KEY, deviceId);
            return;
        }
        localStorage.removeItem(CAMERA_PREFERENCE_STORAGE_KEY);
    } catch (error) {
        // Ignore storage access issues (e.g. private mode restrictions).
    }
}

function getActiveStreamDeviceId(stream = state.stream) {
    if (!stream) {
        return '';
    }
    const activeTrack = stream.getVideoTracks()[0];
    if (!activeTrack) {
        return '';
    }
    const settings = activeTrack.getSettings();
    if (settings && typeof settings.deviceId === 'string' && settings.deviceId) {
        return settings.deviceId;
    }
    return '';
}

function hasCameraOption(deviceId) {
    if (!deviceId) {
        return false;
    }
    return [...ui.cameraSelect.options].some((option) => option.value === deviceId);
}

function buildVideoConstraints(deviceId = '') {
    const constraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 }
    };

    if (deviceId) {
        constraints.deviceId = { exact: deviceId };
    } else {
        constraints.facingMode = 'user';
    }
    return constraints;
}

function isLocalLoopbackHost() {
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(window.location.hostname);
}

function extractVisionApi(moduleNamespace) {
    const candidates = [
        moduleNamespace,
        moduleNamespace && moduleNamespace.default
    ];
    for (const candidate of candidates) {
        if (candidate && candidate.FilesetResolver && candidate.HandLandmarker) {
            return {
                filesetResolver: candidate.FilesetResolver,
                handLandmarker: candidate.HandLandmarker
            };
        }
    }
    return null;
}

async function ensureHandTrackingDeps() {
    if (filesetResolverCtor && handLandmarkerCtor) {
        return;
    }

    const errors = [];

    for (const source of MEDIAPIPE_SOURCES) {
        try {
            const moduleNamespace = await import(source.url);

            const api = extractVisionApi(moduleNamespace);
            if (!api) {
                errors.push(`${source.label}: API missing`);
                continue;
            }

            filesetResolverCtor = api.filesetResolver;
            handLandmarkerCtor = api.handLandmarker;
            mediapipeWasmBaseUrl = source.wasmBase;
            return;
        } catch (error) {
            const message = error && error.message ? error.message : String(error);
            errors.push(`${source.label}: ${message}`);
        }
    }

    throw new Error(`Unable to load MediaPipe hand tracker. ${errors.join(' | ')}`);
}

// --- Multi-sphere architecture ---

const SPHERE_RADIUS = 0.18;
const PLANE_Z = 0;
const MAX_SPHERES = 5;
const PHYSICS_SUBSTEPS = 3;
const PHYSICS_SUBSTEPS_1D = 6;
// Fast balls get more substeps, so that two of them close in by no more than this in one.
const MAX_SUBSTEP_APPROACH = 0.02;
const COLLISION_SOLVER_POSITION_ITERATIONS = 3;
const COLLISION_SOLVER_VELOCITY_ITERATIONS = 3;
const COLLISION_SOLVER_POSITION_ITERATIONS_1D = 10;
const COLLISION_SOLVER_VELOCITY_ITERATIONS_1D = 7;
const ONE_D_STACK_STABILIZATION_PASSES = 4;
const COLLISION_SEPARATION_EPSILON = SPHERE_RADIUS * 0.004;
const MIN_SPHERE_MASS = 0.2;
const MAX_SPHERE_MASS = 5.0;
const DEFAULT_SPHERE_MASS = 1.0;
const MIN_RESTITUTION = 0.0;
const MAX_RESTITUTION = 1.0;
const MAX_GRAVITY = 20.0;
const MAX_AIR_DRAG = 1.0;
const MAX_LAUNCH_SPEED = 5.0;
// Hand pushes and throws are capped so tracking glitches cannot fling a ball across the stage.
const MAX_HAND_SPEED = 6.0;
// Endless free fall (gravity with the walls off) stops gaining speed here.
const MAX_FALL_SPEED = 15.0;
// Heavy balls can make a light one much faster than any launch, and slowing it would lose energy and
// momentum, so this safety cap is beyond what the balls' energy allows.
const MAX_SPHERE_SPEED = 60.0;
const SPHERE_PALETTE = [0xF97316, 0x38BDF8, 0xE879F9, 0x22C55E, 0xFACC15];
const TRAIL_LENGTH = 120;
const TRAIL_MIN_STEP = 0.004;
const ARROW_SECONDS = 0.35;
const ARROW_MAX_LENGTH = 1.2;
const ARROW_MIN_SPEED = 0.02;
const FIXED_STEP_SECONDS = 1 / 60;
let nextSphereId = 1;

function pickSphereColor() {
    for (const color of SPHERE_PALETTE) {
        if (!spheres.some((sphere) => sphere.colorHex === color)) {
            return color;
        }
    }
    return SPHERE_PALETTE[spheres.length % SPHERE_PALETTE.length];
}

function darkenHexColor(colorValue, factor = 0.3) {
    const red = (colorValue >> 16) & 0xff;
    const green = (colorValue >> 8) & 0xff;
    const blue = colorValue & 0xff;

    const darkRed = Math.max(0, Math.floor(red * factor));
    const darkGreen = Math.max(0, Math.floor(green * factor));
    const darkBlue = Math.max(0, Math.floor(blue * factor));

    return (darkRed << 16) | (darkGreen << 8) | darkBlue;
}

const spheres = [];

// Shared geometry and wireframe material (reused across all spheres)
const sharedSphereGeometry = new THREE.SphereGeometry(SPHERE_RADIUS, 36, 28);
const sharedWireMaterial = new THREE.MeshBasicMaterial({
    color: 0x00131c,
    wireframe: true,
    transparent: true,
    opacity: 0.07,
    depthWrite: false
});

// A soft shadow under each ball while the camera is off, so the balls sit on the table.
const sharedShadowGeometry = new THREE.PlaneGeometry(SPHERE_RADIUS * 2.9, SPHERE_RADIUS * 2.9);
const sharedShadowMaterial = new THREE.MeshBasicMaterial({
    map: radialTexture(THREE, 64, [[0, 0.26], [0.4, 0.17], [0.75, 0.04], [1, 0]], [12, 18, 40]),
    transparent: true,
    depthWrite: false
});
const SHADOW_OFFSET_Y = -SPHERE_RADIUS * 0.28;

const FINGERTIP_POINTS = [4, 8, 12, 16, 20];
const PALM_LANDMARKS = [0, 5, 9, 13, 17]; // wrist + MCP joints
const FINGER_CHAINS = [
    [1, 2, 3, 4],   // thumb
    [5, 6, 7, 8],   // index
    [9, 10, 11, 12], // middle
    [13, 14, 15, 16], // ring
    [17, 18, 19, 20] // pinky
];
const HAND_MIN_DETECTION_CONFIDENCE = 0.62;
const HAND_MIN_PRESENCE_CONFIDENCE = 0.62;
const HAND_MIN_TRACKING_CONFIDENCE = 0.65;
const HAND_MIN_HANDEDNESS_SCORE = 0.6;
const HAND_MIN_BBOX_AREA = 0.003;
const HAND_MIN_SPAN = 0.06;
const HAND_MIN_PALM_WIDTH = 0.035;
const HAND_MIN_TIP_SPREAD_SCALE = 0.2;
const HAND_MIN_VALID_FINGER_CHAINS = 2;
const HAND_MIN_FINGER_CHAIN_SCALE = 0.42;
const HAND_MIN_THUMB_CHAIN_SCALE = 0.28;
const HAND_TRACKING_IDLE_INTERVAL_MS = 60;
const HUD_UPDATE_INTERVAL_MS = 200;

// Hand skeleton connections for visual feedback
const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [0, 9], [9, 10], [10, 11], [11, 12],
    [0, 13], [13, 14], [14, 15], [15, 16],
    [0, 17], [17, 18], [18, 19], [19, 20],
    [5, 9], [9, 13], [13, 17]
];

// velocityTransfer: fraction of hand approach speed added as impulse on first contact
const REAL_INTERACTION_PROFILE = {
    contactRadius: 0.15,
    spring: 112,
    damping: 6.4,
    correction: 0.64,
    velocityTransfer: 0.58
};

const scene = new THREE.Scene();
// A narrow field of view keeps balls near the edges round. The camera stands back far enough
// that the play area keeps the size it had with the original 52° lens at 2.2 units, because the
// presets, spawn ranges and wall limits are all measured from it.
const VIEW_HALF_HEIGHT = 2.2 * Math.tan(THREE.MathUtils.degToRad(26));
const CAMERA_FOV = 22;
const camera3d = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.5, 20);
camera3d.position.set(0, 0, VIEW_HALF_HEIGHT / Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV * 0.5)));
scene.add(camera3d);

const renderer = new THREE.WebGLRenderer({
    canvas: ui.canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'default'
});
const tipCtx = ui.tipCanvas.getContext('2d', { alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

scene.add(new THREE.HemisphereLight(0xb8f7ff, 0x091321, 1.05));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
keyLight.position.set(1.4, 1.6, 2.0);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.8);
rimLight.position.set(-1.4, -0.4, -1.0);
scene.add(rimLight);

// Reusable scratch vectors to avoid per-frame allocations.
// IMPORTANT: These are mutated in-place by landmarkToPlane, trackPoint,
// countFingertipsNearSphere, holdSphereWithHand, and applyTipForces.
// Callers must read values before the next mutation of the same field.
const scratch = {
    rayPoint: new THREE.Vector3(),
    rayDir: new THREE.Vector3(),
    tipWorld: new THREE.Vector3(),
    gripWorld: new THREE.Vector3(),
    normal: new THREE.Vector3()
};

// Per-landmark position/velocity history for fingertip velocity tracking
const tipHistory = new Map();
// Tracks which tip keys were in contact last frame (for first-contact impulse)
// Keyed by "${tipKey}:${sphereIndex}" to track per-sphere contacts
const activeContacts = new Set();
const handGripStates = new Map();

// The status line shows the latest message; tracking numbers are optional (Settings > Camera).
function renderHudInfo(force = false) {
    let nextText = state.statusMessage;
    if (state.showTracking) {
        const fpsText = state.running ? state.fps.toFixed(0) : '--';
        nextText += ` | FPS: ${fpsText} | Hands: ${state.handsCount} | Tips: ${state.tipCount} | Contacts: ${state.contactsCount} | Balls: ${spheres.length}`;
    }
    if (!force && state.lastHudText === nextText) {
        return;
    }
    state.lastHudText = nextText;
    ui.statusMetrics.textContent = nextText;
    ui.statusMetrics.classList.toggle('is-tracking', state.showTracking);
}

// --- Start card: shown while there are no balls and the camera is off ---

const START_CARD_COPY = {
    idle: ['Push balls with your hand', 'Start the camera and wave a hand at the balls, or set up a collision without a camera.', 'Start camera'],
    starting: ['Starting the camera…', 'If your browser asks, allow camera access. Hand tracking takes a moment to load.', ''],
    blocked: ['Camera access is blocked', 'Allow camera access for this site in your browser’s settings and try again, or use the balls without a camera.', 'Try again'],
    nocamera: ['No camera found', 'Connect a camera and try again, or use the balls without a camera.', 'Try again'],
    busy: ['The camera is busy', 'Another app or tab may be using it. Close that and try again, or use the balls without a camera.', 'Try again'],
    tracker: ['Hand tracking didn’t load', 'Check the internet connection and try again, or use the balls without a camera.', 'Try again'],
    unsupported: ['This browser can’t use a camera', 'Open this page over https in an up-to-date browser to use your hands. The balls still work without a camera.', ''],
    error: ['The camera didn’t start', 'Try again, or use the balls without a camera.', 'Try again']
};
let startCardVisible = null;

function setCameraCardState(cardState) {
    const copy = START_CARD_COPY[cardState] || START_CARD_COPY.error;
    ui.startCard.dataset.state = cardState;
    ui.startTitle.textContent = copy[0];
    ui.startText.textContent = copy[1];
    if (copy[2]) {
        ui.startCardLabel.textContent = copy[2];
    }
}

function cameraErrorCardState(name) {
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') return 'blocked';
    if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'nocamera';
    if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') return 'busy';
    return 'error';
}

// On phones the view grows to fit the start card, so hide it and re-measure the view
// before placing balls; otherwise they would be laid out for the wrong shape.
function hideStartCardNow() {
    if (ui.startCard.hidden) {
        return;
    }
    ui.startCard.hidden = true;
    startCardVisible = false;
    resizeStage();
}

// Called every frame; only touches the DOM when visibility changes.
function syncStartCard() {
    const visible = !state.running && spheres.length === 0;
    if (visible === startCardVisible) {
        return;
    }
    startCardVisible = visible;
    ui.startCard.hidden = !visible;
}

function setStatus(message, isError = false) {
    state.statusMessage = message;
    state.statusIsError = isError;
    ui.statusMetrics.classList.toggle('status-error', isError);
    renderHudInfo(true);
}

function getInteractionProfile() {
    const base = REAL_INTERACTION_PROFILE;
    const s = Math.max(0.6, Math.min(2.0, state.sensitivity));
    const sensitivityNorm = (s - 0.6) / 1.4;
    const powerScale = 0.75 + (0.9 * sensitivityNorm);
    const rangeScale = 0.9 + (0.2 * sensitivityNorm);
    return {
        contactRadius: base.contactRadius * rangeScale,
        spring: base.spring * powerScale,
        damping: base.damping,
        correction: base.correction,
        airDrag: Math.max(0, Math.min(MAX_AIR_DRAG, state.airDrag)),
        velocityTransfer: base.velocityTransfer * powerScale
    };
}

function updateBoundaryModeUI() {
    ui.stage.setAttribute('data-boundary-mode', state.boundaryMode);
}

function updateSensitivityLabel() {
    ui.sensitivityValue.textContent = `${state.sensitivity.toFixed(1)}x`;
}

function clampSphereMass(value) {
    return Math.max(MIN_SPHERE_MASS, Math.min(MAX_SPHERE_MASS, value));
}

function clampRestitution(value) {
    return Math.max(MIN_RESTITUTION, Math.min(MAX_RESTITUTION, value));
}

function toCssHexColor(colorValue) {
    return `#${colorValue.toString(16).padStart(6, '0')}`;
}

// --- Stepper control: tap for an exact step, hold to ramp, or type a value. ---

const STEPPER_HOLD_DELAY_MS = 400;
const STEPPER_REPEAT_START_MS = 140;
const STEPPER_REPEAT_MIN_MS = 45;
let stepperIdCounter = 0;

function roundToDecimals(value, decimals) {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}

function createStepper({
    labelText,
    labelSub = '',
    unitText = '',
    min,
    max,
    step,
    decimals,
    value,
    ariaLabel = labelText,
    tooltip = '',
    onChange
}) {
    const id = `stepper-${++stepperIdCounter}`;
    const block = document.createElement('div');
    block.className = 'control-block stepper-block';
    if (tooltip) block.title = tooltip;

    const row = document.createElement('span');
    row.className = 'control-label-row';
    const labelEl = document.createElement('label');
    labelEl.className = 'control-label';
    labelEl.htmlFor = id;
    labelEl.textContent = labelText;
    if (labelSub) {
        const subEl = document.createElement('sub');
        subEl.textContent = labelSub;
        labelEl.appendChild(subEl);
    }
    row.appendChild(labelEl);
    if (unitText) {
        const unitEl = document.createElement('span');
        unitEl.className = 'stepper-unit';
        unitEl.textContent = unitText;
        row.appendChild(unitEl);
    }

    const stepper = document.createElement('div');
    stepper.className = 'stepper';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'stepper-btn';
    minusBtn.textContent = '\u2212';
    minusBtn.setAttribute('aria-label', `Decrease ${ariaLabel}`);

    const input = document.createElement('input');
    input.type = 'number';
    input.id = id;
    input.inputMode = 'decimal';
    input.min = String(min);
    input.max = String(max);
    input.step = 'any';
    input.className = 'stepper-input mono';

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'stepper-btn';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', `Increase ${ariaLabel}`);

    stepper.append(minusBtn, input, plusBtn);
    block.append(row, stepper);

    let current = value;
    const display = (next) => {
        input.value = next.toFixed(decimals);
    };
    const commit = (next) => {
        const clamped = roundToDecimals(Math.max(min, Math.min(max, next)), decimals);
        current = clamped;
        display(clamped);
        onChange(clamped);
    };
    display(current);

    const commitTyped = () => {
        const parsed = Number(input.value);
        if (input.value.trim() === '' || !Number.isFinite(parsed)) {
            display(current);
            return;
        }
        commit(parsed);
    };
    input.addEventListener('change', commitTyped);
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            input.blur();
        }
    });

    const bindButton = (btn, direction) => {
        let holdTimer = 0;
        let repeatDelay = STEPPER_REPEAT_START_MS;
        const stepOnce = () => {
            // Move to the next multiple of the step, so a typed 0.33 steps to 0.35 or 0.30.
            const ratio = current / step;
            const onGrid = Math.abs(ratio - Math.round(ratio)) < 1e-6;
            const nextIndex = onGrid
                ? Math.round(ratio) + direction
                : (direction > 0 ? Math.ceil(ratio) : Math.floor(ratio));
            commit(nextIndex * step);
        };
        const stopHold = () => {
            clearTimeout(holdTimer);
            holdTimer = 0;
        };
        const repeat = () => {
            stepOnce();
            repeatDelay = Math.max(STEPPER_REPEAT_MIN_MS, repeatDelay * 0.85);
            holdTimer = setTimeout(repeat, repeatDelay);
        };
        btn.addEventListener('pointerdown', (event) => {
            if (btn.disabled || (event.pointerType === 'mouse' && event.button !== 0)) {
                return;
            }
            event.preventDefault();
            // The press leaves the focus in the field, so a value still being typed is taken first.
            if (document.activeElement === input) commitTyped();
            stepOnce();
            repeatDelay = STEPPER_REPEAT_START_MS;
            stopHold();
            holdTimer = setTimeout(repeat, STEPPER_HOLD_DELAY_MS);
        });
        btn.addEventListener('pointerup', stopHold);
        btn.addEventListener('pointerleave', stopHold);
        btn.addEventListener('pointercancel', stopHold);
        btn.addEventListener('click', (event) => {
            // Keyboard activation (Enter/Space) reports detail 0; pointer taps were handled on pointerdown.
            if (event.detail === 0) {
                stepOnce();
            }
        });
    };
    bindButton(minusBtn, -1);
    bindButton(plusBtn, 1);

    return {
        element: block,
        setValue(next) {
            current = next;
            display(next);
        },
        setDisabled(disabled) {
            minusBtn.disabled = disabled;
            plusBtn.disabled = disabled;
            input.disabled = disabled;
            block.classList.toggle('is-disabled', disabled);
        }
    };
}

// The ball settings show one ball at a time: a row of colored tabs picks the ball, one card
// edits it, and a line per ball below keeps every ball's settings in view.
function formatBallSummary(sphere) {
    const vx = sphere.launchVelocity.x.toFixed(2);
    const velocity = state.oneD ? vx : `${vx}, ${sphere.launchVelocity.y.toFixed(2)}`;
    return `${sphere.mass.toFixed(1)} kg · ${velocity} m/s`;
}

function getEditedSphere() {
    if (!spheres.includes(state.editedSphere)) {
        state.editedSphere = spheres[0] || null;
    }
    return state.editedSphere;
}

function setEditedSphere(sphere, focusTab = false) {
    if (!spheres.includes(sphere)) {
        return;
    }
    state.editedSphere = sphere;
    renderBallControls(focusTab);
}

function launchAllSpheres() {
    if (spheres.length === 0) {
        return;
    }
    restoreStartPositions(true);
    setStatus(`All balls launched.${state.paused ? ' Press play to run them.' : ''}`);
}

function buildBallTabs(edited, focusTab) {
    const tabs = document.createElement('div');
    tabs.className = 'ball-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Balls');

    const tabButtons = [];
    for (let index = 0; index < spheres.length; index++) {
        const sphere = spheres[index];
        const selected = sphere === edited;
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'ball-tab';
        tab.id = `ballTab${index + 1}`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('aria-controls', 'ballEditor');
        tab.setAttribute('aria-label', `Ball ${index + 1}`);
        tab.tabIndex = selected ? 0 : -1;
        tab.style.setProperty('--ball-color', toCssHexColor(sphere.colorHex));
        tab.innerHTML = `<span class="ball-color-dot" aria-hidden="true"></span><span class="ball-tab-num">${index + 1}</span>`;
        tab.addEventListener('click', () => setEditedSphere(sphere, true));
        tabButtons.push(tab);
        tabs.appendChild(tab);
    }
    tabs.addEventListener('keydown', (event) => {
        // The keyboard's way to remove a ball, which the pointer does by picking it in the view.
        if (event.key === 'Delete' && event.target.getAttribute('role') === 'tab') {
            event.preventDefault();
            removeSphere(edited);
            (ui.ballControlsList.querySelector('.ball-tab[aria-selected="true"]') || ui.controlsClose).focus({ preventScroll: true });
            return;
        }
        const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        let next = -1;
        const current = spheres.indexOf(edited);
        if (event.key in keys) {
            next = (current + keys[event.key] + spheres.length) % spheres.length;
        } else if (event.key === 'Home') {
            next = 0;
        } else if (event.key === 'End') {
            next = spheres.length - 1;
        }
        if (next >= 0 && event.target.getAttribute('role') === 'tab') {
            event.preventDefault();
            setEditedSphere(spheres[next], true);
        }
    });

    const addTab = document.createElement('button');
    addTab.type = 'button';
    addTab.className = 'ball-tab ball-tab-add';
    addTab.setAttribute('aria-label', 'Add a ball');
    addTab.title = 'Add a ball';
    addTab.disabled = spheres.length >= getMaxAllowedSpheres();
    addTab.innerHTML = '<svg class="cl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
    addTab.addEventListener('click', () => {
        addSphere();
        const tab = ui.ballControlsList.querySelector('.ball-tab[aria-selected="true"]');
        if (tab) {
            tab.focus({ preventScroll: true });
        }
    });
    tabs.appendChild(addTab);

    if (focusTab) {
        requestAnimationFrame(() => {
            const tab = tabButtons[spheres.indexOf(edited)];
            if (tab) {
                tab.focus({ preventScroll: true });
            }
        });
    }
    return tabs;
}

function renderBallControls(focusTab = false) {
    if (!ui.ballControlsList || !ui.ballControlsSection || !ui.ballControlsCount) {
        return;
    }

    ui.ballControlsCount.textContent = `${spheres.length} / ${MAX_SPHERES}`;
    ui.ballControlsList.innerHTML = '';
    const sphere = getEditedSphere();
    if (!sphere) {
        return;
    }

    ui.ballControlsList.appendChild(buildBallTabs(sphere, focusTab));

    const index = spheres.indexOf(sphere);
    const ballName = `Ball ${index + 1}`;
    const summaryValues = new Map();
    const refreshSummary = () => {
        const value = summaryValues.get(sphere);
        if (value) {
            value.textContent = formatBallSummary(sphere);
        }
    };

    const card = document.createElement('article');
    card.className = 'ball-control-card';
    card.id = 'ballEditor';
    card.setAttribute('role', 'tabpanel');
    card.setAttribute('aria-labelledby', `ballTab${index + 1}`);
    card.style.setProperty('--ball-color', toCssHexColor(sphere.colorHex));

    const header = document.createElement('div');
    header.className = 'ball-control-header';

    const colorDot = document.createElement('span');
    colorDot.className = 'ball-color-dot';

    const title = document.createElement('span');
    title.className = 'ball-control-title';
    title.textContent = ballName;

    const launchBtn = document.createElement('button');
    launchBtn.type = 'button';
    launchBtn.className = 'ball-launch-btn';
    launchBtn.setAttribute('aria-label', `Launch ${ballName} from its start position`);
    launchBtn.innerHTML = '<svg class="cl-icon" viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M7.5 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L8.7 4.5a.8.8 0 0 0-1.2.7z"/></svg><span>Launch</span>';
    launchBtn.addEventListener('click', () => launchSphere(sphere));

    // The dot and name sit in the card's top edge, like a legend.
    const legend = document.createElement('span');
    legend.className = 'ball-control-legend';
    legend.append(colorDot, title);

    header.append(legend, launchBtn);
    card.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'ball-control-grid';

    const massStepper = createStepper({
        labelText: 'Mass',
        unitText: 'kg',
        min: MIN_SPHERE_MASS,
        max: MAX_SPHERE_MASS,
        step: 0.1,
        decimals: 1,
        value: sphere.mass,
        ariaLabel: `mass of ${ballName}`,
        onChange: (next) => {
            sphere.mass = clampSphereMass(next);
            refreshSummary();
        }
    });
    grid.appendChild(massStepper.element);

    const vxStepper = createStepper({
        labelText: 'Launch v',
        labelSub: state.oneD ? '' : 'x',
        unitText: 'm/s',
        min: -MAX_LAUNCH_SPEED,
        max: MAX_LAUNCH_SPEED,
        step: 0.1,
        decimals: 2,
        value: sphere.launchVelocity.x,
        ariaLabel: `launch velocity${state.oneD ? '' : ' x'} of ${ballName}`,
        tooltip: 'Positive velocity points right',
        onChange: (next) => {
            sphere.launchVelocity.x = next;
            refreshSummary();
        }
    });
    grid.appendChild(vxStepper.element);

    if (!state.oneD) {
        const vyStepper = createStepper({
            labelText: 'Launch v',
            labelSub: 'y',
            unitText: 'm/s',
            min: -MAX_LAUNCH_SPEED,
            max: MAX_LAUNCH_SPEED,
            step: 0.1,
            decimals: 2,
            value: sphere.launchVelocity.y,
            ariaLabel: `launch velocity y of ${ballName}`,
            tooltip: 'Positive velocity points up',
            onChange: (next) => {
                sphere.launchVelocity.y = next;
                refreshSummary();
            }
        });
        grid.appendChild(vyStepper.element);
    }

    card.appendChild(grid);
    ui.ballControlsList.appendChild(card);

    if (spheres.length < 2) {
        return;
    }

    // One line per ball; picking a line edits that ball.
    const summary = document.createElement('div');
    summary.className = 'ball-summary';
    const list = document.createElement('ul');
    list.className = 'ball-summary-list';
    list.setAttribute('aria-label', 'All balls');
    spheres.forEach((other, otherIndex) => {
        const item = document.createElement('li');
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'ball-summary-row';
        row.style.setProperty('--ball-color', toCssHexColor(other.colorHex));
        if (other === sphere) {
            row.setAttribute('aria-current', 'true');
        }
        row.setAttribute('aria-label', `Edit Ball ${otherIndex + 1}: ${formatBallSummary(other)}`);
        const dot = document.createElement('span');
        dot.className = 'ball-color-dot';
        dot.setAttribute('aria-hidden', 'true');
        const num = document.createElement('span');
        num.className = 'ball-summary-num';
        num.textContent = String(otherIndex + 1);
        const value = document.createElement('span');
        value.className = 'ball-summary-value mono';
        value.textContent = formatBallSummary(other);
        summaryValues.set(other, value);
        row.append(dot, num, value);
        row.addEventListener('click', () => setEditedSphere(other, true));
        item.appendChild(row);
        list.appendChild(item);
    });
    summary.appendChild(list);

    const launchAllBtn = document.createElement('button');
    launchAllBtn.type = 'button';
    launchAllBtn.className = 'ball-launch-btn ball-launch-all';
    launchAllBtn.setAttribute('aria-label', 'Launch all balls from their start positions');
    launchAllBtn.innerHTML = '<svg class="cl-icon" viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M7.5 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L8.7 4.5a.8.8 0 0 0-1.2.7z"/></svg><span>Launch all</span>';
    launchAllBtn.addEventListener('click', launchAllSpheres);
    summary.appendChild(launchAllBtn);
    ui.ballControlsList.appendChild(summary);
}

function updateMetrics(now) {
    if ((now - state.lastHudUpdateAt) < HUD_UPDATE_INTERVAL_MS) {
        return false;
    }
    state.lastHudUpdateAt = now;
    renderHudInfo();
    return true;
}

function getOneDWallsSphereCapacity() {
    const bounds = getViewBounds();
    const xLimit = Math.max(0.2, bounds.halfWidth - SPHERE_RADIUS);
    const minSeparation = (SPHERE_RADIUS * 2) + COLLISION_SEPARATION_EPSILON;
    const availableSpan = Math.max(0, xLimit * 2);
    return Math.max(1, Math.floor(availableSpan / Math.max(0.0001, minSeparation)) + 1);
}

function updateAddBtnState() {
    const oneDCapacity = Math.min(MAX_SPHERES, getOneDWallsSphereCapacity());
    const maxAllowedSpheres = (state.oneD && state.boundaryMode === 'walls') ? oneDCapacity : MAX_SPHERES;
    ui.addBtn.disabled = spheres.length >= maxAllowedSpheres;
    const addTab = ui.ballControlsList && ui.ballControlsList.querySelector('.ball-tab-add');
    if (addTab) {
        addTab.disabled = ui.addBtn.disabled;
    }
    ui.resetBtn.disabled = spheres.length === 0;
}

function updateStartButtonState() {
    const isRunning = state.running;
    const label = isRunning ? 'Stop camera' : 'Start camera';
    ui.startLabel.textContent = label;
    ui.startBtn.setAttribute('aria-label', label);
    ui.startBtn.setAttribute('data-tooltip', label);
    ui.startBtn.querySelector('.icon-camera').style.display = isRunning ? 'none' : '';
    ui.startBtn.querySelector('.icon-camera-off').style.display = isRunning ? '' : 'none';
    ui.startBtn.classList.toggle('is-stop', isRunning);
    drawMotionOverlays();
}

function resizeStage() {
    const rect = ui.view.getBoundingClientRect();
    if (!rect.width || !rect.height) {
        return;
    }

    renderer.setSize(rect.width, rect.height, false);
    camera3d.aspect = rect.width / rect.height;
    camera3d.updateProjectionMatrix();
    cachedViewBounds = null;
    cachedViewBoundsFrame = -1;
    state.stageWidth = rect.width;
    state.stageHeight = rect.height;
    state.tipsDirty = true;

    resizeOverlayCanvases(rect.width, rect.height);
    ui.tipCanvas.width = Math.max(1, Math.round(rect.width));
    ui.tipCanvas.height = Math.max(1, Math.round(rect.height));
    if (tipCtx) {
        tipCtx.clearRect(0, 0, ui.tipCanvas.width, ui.tipCanvas.height);
        state.tipOverlayVisible = false;
        state.lastDrawVideoTime = -1;
    }

    keepSpheresInView();
    updateAddBtnState();
    positionDataPanel();
}

// The video is shown with `object-fit: cover`, so it is scaled and cropped to fill the stage.
// Landmarks are normalized to the video frame; this maps them to normalized stage coordinates.
function updateCoverTransform() {
    const videoWidth = ui.video.videoWidth;
    const videoHeight = ui.video.videoHeight;
    const stageWidth = state.stageWidth;
    const stageHeight = state.stageHeight;
    const transform = state.coverTransform;
    if (!videoWidth || !videoHeight || !stageWidth || !stageHeight) {
        transform.sx = 1;
        transform.sy = 1;
        transform.ox = 0;
        transform.oy = 0;
        return;
    }
    const scale = Math.max(stageWidth / videoWidth, stageHeight / videoHeight);
    const shownWidth = videoWidth * scale;
    const shownHeight = videoHeight * scale;
    transform.sx = shownWidth / stageWidth;
    transform.sy = shownHeight / stageHeight;
    transform.ox = (stageWidth - shownWidth) / (2 * stageWidth);
    transform.oy = (stageHeight - shownHeight) / (2 * stageHeight);
}

function videoToStageX(x) {
    return (x * state.coverTransform.sx) + state.coverTransform.ox;
}

function videoToStageY(y) {
    return (y * state.coverTransform.sy) + state.coverTransform.oy;
}

function syncSphereMeshes() {
    for (const sphere of spheres) {
        sphere.group.position.set(sphere.position.x, sphere.position.y, PLANE_Z);
    }
}

let cachedViewBounds = null;
let cachedViewBoundsFrame = -1;
let currentFrameId = 0;

function getViewBounds() {
    if (cachedViewBounds && cachedViewBoundsFrame === currentFrameId) {
        return cachedViewBounds;
    }
    const depth = camera3d.position.z - PLANE_Z;
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera3d.fov * 0.5)) * depth;
    const halfWidth = halfHeight * camera3d.aspect;
    cachedViewBounds = { halfWidth, halfHeight };
    cachedViewBoundsFrame = currentFrameId;
    return cachedViewBounds;
}

function createSphere(colorHex) {
    const material = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: darkenHexColor(colorHex),
        emissiveIntensity: 1.0,
        metalness: 0.08,
        roughness: 0.32,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        sheen: 0.4,
        sheenColor: 0xffffff,
        transparent: true,
        opacity: 0.95
    });
    const mesh = new THREE.Mesh(sharedSphereGeometry, material);
    const wire = new THREE.Mesh(sharedSphereGeometry, sharedWireMaterial);
    const shadow = new THREE.Mesh(sharedShadowGeometry, sharedShadowMaterial);
    // Just behind the trails, so they are drawn over it.
    shadow.position.set(0, SHADOW_OFFSET_Y, TRAIL_PLANE_Z - 0.02);
    shadow.renderOrder = -2;
    const group = new THREE.Group();
    group.add(mesh, wire, shadow);

    const trailPositions = new Float32Array(TRAIL_LENGTH * 3);
    const trailMesh = createTrailRibbon(Math.max(0, SPHERE_PALETTE.indexOf(colorHex)));

    return {
        id: nextSphereId++,
        colorHex,
        group,
        material,
        shadow,
        trailPositions,
        trailMesh,
        trailCount: 0,
        arrowLength: 0,
        position: new THREE.Vector3(0, 0, PLANE_Z),
        spawnPosition: new THREE.Vector3(0, 0, PLANE_Z),
        // Launch velocity in screen convention: +x is right, +y is up.
        launchVelocity: new THREE.Vector2(0, 0),
        prevSubstepX: 0,
        integratedSubstepX: 0,
        prevSubstepY: 0,
        integratedSubstepY: 0,
        velocity: new THREE.Vector3(0, 0, 0),
        mass: DEFAULT_SPHERE_MASS,
        contactCount: 0
    };
}

// The stage is mirrored for front cameras, so screen-right is world -x in that case.
function screenXSign() {
    return state.mirrored ? -1 : 1;
}

function getMaxAllowedSpheres() {
    const oneDCapacity = Math.min(MAX_SPHERES, getOneDWallsSphereCapacity());
    return (state.oneD && state.boundaryMode === 'walls') ? oneDCapacity : MAX_SPHERES;
}

function findSpawnPosition(out) {
    const bounds = getViewBounds();
    const rangeX = bounds.halfWidth * 0.6;
    const rangeY = state.oneD ? 0 : bounds.halfHeight * 0.6;
    const minGap = (SPHERE_RADIUS * 2) + (SPHERE_RADIUS * 0.25);
    let best = null;
    let bestClearance = -Infinity;
    for (let attempt = 0; attempt < 200; attempt++) {
        const x = (Math.random() * 2 - 1) * rangeX;
        const y = rangeY === 0 ? 0 : (Math.random() * 2 - 1) * rangeY;
        // Clear of where the balls are now, and of where Reset will put them back.
        let clearanceNow = Infinity;
        let clearanceAtStart = Infinity;
        for (const other of spheres) {
            clearanceNow = Math.min(clearanceNow, Math.hypot(other.position.x - x, other.position.y - y));
            const startY = state.oneD ? 0 : other.spawnPosition.y;
            clearanceAtStart = Math.min(clearanceAtStart, Math.hypot(other.spawnPosition.x - x, startY - y));
        }
        if (clearanceNow >= minGap && clearanceAtStart >= minGap) {
            out.set(x, y, PLANE_Z);
            return;
        }
        // With no room for both, clear of the balls as they are now comes first.
        const clearance = clearanceNow >= minGap ? minGap + clearanceAtStart : clearanceNow;
        if (clearance > bestClearance) {
            bestClearance = clearance;
            best = { x, y };
        }
    }
    out.set(best ? best.x : 0, best ? best.y : 0, PLANE_Z);
}

function placeSphere(sphere, x, y) {
    sphere.position.set(x, state.oneD ? 0 : y, PLANE_Z);
    sphere.prevSubstepX = sphere.position.x;
    sphere.integratedSubstepX = sphere.position.x;
    sphere.prevSubstepY = sphere.position.y;
    sphere.integratedSubstepY = sphere.position.y;
    sphere.group.position.copy(sphere.position);
}

function createAndAddSphere() {
    const sphere = createSphere(pickSphereColor());
    scene.add(sphere.group, sphere.trailMesh);
    spheres.push(sphere);
    return sphere;
}

function addSphere() {
    hideStartCardNow();
    if (spheres.length >= getMaxAllowedSpheres()) {
        return;
    }

    const spawn = new THREE.Vector3();
    findSpawnPosition(spawn);
    const sphere = createAndAddSphere();
    placeSphere(sphere, spawn.x, spawn.y);
    sphere.spawnPosition.copy(sphere.position);

    if (state.oneD && state.boundaryMode === 'walls') {
        stabilizeOneDWallPacking();
        syncSphereMeshes();
    }
    clearTrail(sphere);
    state.editedSphere = sphere;
    renderBallControls();
    updateAddBtnState();

    const count = spheres.length;
    setStatus(`Ball ${count} added.${count < MAX_SPHERES ? ' Add more or start pushing!' : ' Max reached.'}`);
}

function clearHandInteractionState() {
    activeContacts.clear();
    tipHistory.clear();
    handGripStates.clear();
    frameGrippedSpheres.clear();
    releaseHandSuppression.clear();
}

function restoreSphereStartPosition(sphere, withLaunch) {
    const xSign = screenXSign();
    placeSphere(sphere, sphere.spawnPosition.x, sphere.spawnPosition.y);
    if (withLaunch) {
        sphere.velocity.set(
            sphere.launchVelocity.x * xSign,
            state.oneD ? 0 : sphere.launchVelocity.y,
            0
        );
    } else {
        sphere.velocity.set(0, 0, 0);
    }
    sphere.contactCount = 0;
    sphere.group.rotation.set(0, 0, 0);
}

// Return every ball to its start position, optionally with its launch velocity.
function restoreStartPositions(withLaunch) {
    deselectSphere();
    for (const sphere of spheres) {
        restoreSphereStartPosition(sphere, withLaunch);
    }
    keepSpheresInView();
    clearAllTrails();
    clearHandInteractionState();
    state.lastCollision = null;
    updateAddBtnState();
    renderDataPanel(true);
}

function resetAll() {
    if (spheres.length === 0) {
        setStatus('No balls to reset. Press "Add Ball" to create one.');
        return;
    }
    restoreStartPositions(false);
    setStatus('Motion reset. Balls restored to their starting positions.');
}

function launchSphere(sphere) {
    if (!spheres.includes(sphere)) {
        return;
    }
    if (sphere === state.selectedSphere) {
        deselectSphere();
    }
    clearGripReferencesToSphere(sphere);
    frameGrippedSpheres.delete(sphere);
    restoreSphereStartPosition(sphere, true);
    keepSpheresInView();
    clearTrail(sphere);
    renderDataPanel(true);
    const ballName = getBallLabel(sphere);
    if (state.paused) {
        setStatus(`${ballName} launched. Press play to run it.`);
    } else {
        setStatus(`${ballName} launched from its start position.`);
    }
}

// --- Presets: 1D set-ups that run without the camera. Positions are fractions of the half-width. ---

const PRESETS = {
    elasticEqual: {
        label: 'Elastic collision, equal masses',
        ballRestitution: 1,
        balls: [
            { x: -0.6, mass: 1.0, v: 1.0 },
            { x: 0.15, mass: 1.0, v: 0 }
        ]
    },
    heavyLight: {
        label: 'Heavy ball hits a light ball',
        ballRestitution: 1,
        balls: [
            { x: -0.6, mass: 4.0, v: 1.0 },
            { x: 0.15, mass: 1.0, v: 0 }
        ]
    },
    perfectlyInelastic: {
        label: 'Perfectly inelastic collision',
        ballRestitution: 0,
        balls: [
            { x: -0.6, mass: 1.0, v: 1.0 },
            { x: 0.15, mass: 1.0, v: 0 }
        ]
    }
};

function applyPreset(name) {
    const preset = PRESETS[name];
    if (!preset) {
        return;
    }
    hideStartCardNow();
    removeAllSpheres();

    state.oneD = true;
    ui.oneDToggle.checked = true;
    state.boundaryMode = 'walls';
    ui.wallsToggle.checked = true;
    updateBoundaryModeUI();
    setBallRestitution(preset.ballRestitution);
    setWallRestitution(1);
    setGravity(0);
    setAirDrag(0);
    updateOneDDependentUI();

    const bounds = getViewBounds();
    const xLimit = Math.max(0.2, bounds.halfWidth - SPHERE_RADIUS);
    const xSign = screenXSign();
    for (const spec of preset.balls) {
        const sphere = createAndAddSphere();
        const screenX = Math.max(-xLimit, Math.min(xLimit, spec.x * bounds.halfWidth));
        sphere.mass = spec.mass;
        sphere.launchVelocity.set(spec.v, 0);
        placeSphere(sphere, screenX * xSign, 0);
        sphere.spawnPosition.copy(sphere.position);
    }
    stabilizeOneDWallPacking();
    for (const sphere of spheres) {
        sphere.spawnPosition.copy(sphere.position);
    }

    renderBallControls();
    restoreStartPositions(true);
    setStatus(`Preset: ${preset.label}.${state.paused ? ' Press play to run it.' : ''}`);
}

// --- Trails and velocity arrows ---

function clearTrail(sphere) {
    sphere.trailCount = 0;
}

function clearAllTrails() {
    for (const sphere of spheres) {
        clearTrail(sphere);
    }
}

function updateTrail(sphere) {
    const positions = sphere.trailPositions;
    const x = sphere.position.x;
    const y = sphere.position.y;
    if (sphere.trailCount > 0) {
        const lastIndex = (sphere.trailCount - 1) * 3;
        const jump = Math.hypot(x - positions[lastIndex], y - positions[lastIndex + 1]);
        if (jump < TRAIL_MIN_STEP) {
            return;
        }
        if (jump > SPHERE_RADIUS * 4) {
            // Wrapped across an edge: start a fresh trail instead of drawing a line across the stage.
            sphere.trailCount = 0;
        }
    }
    if (sphere.trailCount >= TRAIL_LENGTH) {
        positions.copyWithin(0, 3);
        sphere.trailCount = TRAIL_LENGTH - 1;
    }
    const index = sphere.trailCount * 3;
    positions[index] = x;
    positions[index + 1] = y;
    positions[index + 2] = PLANE_Z;
    sphere.trailCount += 1;
}

function updateOverlays(advanced) {
    if (state.showTrails && advanced) {
        for (const sphere of spheres) {
            updateTrail(sphere);
        }
    }
    drawMotionOverlays();
}

// --- Trails: a three.js stroke under each ball ---
// Each trail is drawn as a stroke with round joins: a disc at every trail point and a quad
// along every segment, so a bounce leaves a clean rounded corner instead of a pinched one.
// The stroke writes depth and later fragments at the same depth fail the test, so where the
// stroke overlaps itself (joints, 1D reversals) each pixel is colored once and never doubles
// up. The newest part of the trail is drawn first, so it lies on top where the path crosses.
// Edges are smoothed by the renderer's multisampling, so there is no feathered fringe to
// write depth and notch the stroke underneath.

const TRAIL_JOIN_SEGMENTS = 16;
const TRAIL_DISC_VERTICES = TRAIL_JOIN_SEGMENTS + 1;
const TRAIL_VERTICES_PER_POINT = TRAIL_DISC_VERTICES + 4;
const TRAIL_INDICES_PER_POINT = (TRAIL_JOIN_SEGMENTS * 3) + 6;
const TRAIL_MAX_HALF_WIDTH = SPHERE_RADIUS * 0.17;
const TRAIL_MIN_HALF_WIDTH_SCALE = 0.25;
const TRAIL_HEAD_ALPHA = 0.9;
const TRAIL_PLANE_Z = -0.03;

const trailJoinCos = new Float32Array(TRAIL_JOIN_SEGMENTS);
const trailJoinSin = new Float32Array(TRAIL_JOIN_SEGMENTS);
for (let k = 0; k < TRAIL_JOIN_SEGMENTS; k++) {
    const angle = (k / TRAIL_JOIN_SEGMENTS) * Math.PI * 2;
    trailJoinCos[k] = Math.cos(angle);
    trailJoinSin[k] = Math.sin(angle);
}

// Slots are ordered by age, newest first: slot r holds the disc for the r-th newest point and
// the quad joining it to the next older point. The index buffer is fixed; the draw range
// stops before the last slot's quad.
const trailIndex = (() => {
    const indices = new Uint16Array(TRAIL_LENGTH * TRAIL_INDICES_PER_POINT);
    let n = 0;
    for (let r = 0; r < TRAIL_LENGTH; r++) {
        const base = r * TRAIL_VERTICES_PER_POINT;
        for (let k = 0; k < TRAIL_JOIN_SEGMENTS; k++) {
            indices[n++] = base;
            indices[n++] = base + 1 + k;
            indices[n++] = base + 1 + ((k + 1) % TRAIL_JOIN_SEGMENTS);
        }
        const q = base + TRAIL_DISC_VERTICES;
        indices.set([q, q + 1, q + 2, q + 2, q + 1, q + 3], n);
        n += 6;
    }
    return new THREE.BufferAttribute(indices, 1);
})();

function createTrailRibbon(layer = 0) {
    const vertexCount = TRAIL_LENGTH * TRAIL_VERTICES_PER_POINT;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3));
    // Four components per color, so each vertex carries its own transparency.
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(vertexCount * 4), 4));
    geometry.setIndex(trailIndex);
    geometry.setDrawRange(0, 0);
    const material = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: true,
        depthTest: true,
        depthFunc: THREE.LessDepth,
        side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    // Just behind the balls, and drawn before them. Each ball's trail sits on its own layer,
    // so where two trails cross they overlap the same way every frame.
    mesh.position.z = TRAIL_PLANE_Z + (layer * 0.004);
    mesh.renderOrder = -1;
    mesh.visible = false;
    return mesh;
}

const ribbonHead = new THREE.Color();
const ribbonTail = new THREE.Color();
const ribbonWhite = new THREE.Color(0xffffff);

function isOnLightBackground() {
    return document.documentElement.getAttribute('data-theme') !== 'dark' && !state.running;
}

function writeTrailVertex(positions, colors, v, x, y, r, g, b, a) {
    positions[v * 3] = x;
    positions[(v * 3) + 1] = y;
    positions[(v * 3) + 2] = 0;
    colors[v * 4] = r;
    colors[(v * 4) + 1] = g;
    colors[(v * 4) + 2] = b;
    colors[(v * 4) + 3] = a;
}

function updateTrailRibbon(sphere, onLight) {
    const mesh = sphere.trailMesh;
    const count = sphere.trailCount;
    mesh.visible = state.showTrails && count >= 2;
    if (!mesh.visible) {
        mesh.geometry.setDrawRange(0, 0);
        return;
    }
    // The ball's own color at the head, easing to a lighter tint towards the tail. On a
    // light background the color is deepened a little so the trail keeps its contrast.
    ribbonHead.setHex(sphere.colorHex);
    if (onLight) {
        ribbonHead.multiplyScalar(0.78);
    }
    // On dark backgrounds the tail keeps the ball's hue; fading it towards white turns it gray.
    ribbonTail.copy(ribbonHead).lerp(ribbonWhite, onLight ? 0.3 : 0.12);

    const points = sphere.trailPositions;
    const positions = mesh.geometry.attributes.position.array;
    const colors = mesh.geometry.attributes.color.array;
    let prevHalfWidth = 0;
    let prevR = 0;
    let prevG = 0;
    let prevB = 0;
    let prevA = 0;
    for (let r = 0; r < count; r++) {
        const i = count - 1 - r; // trail point: 0 is the oldest, count - 1 is at the ball
        const t = i / (count - 1); // 0 at the tail, 1 at the ball
        const halfWidth = TRAIL_MAX_HALF_WIDTH * (TRAIL_MIN_HALF_WIDTH_SCALE + ((1 - TRAIL_MIN_HALF_WIDTH_SCALE) * Math.pow(t, 0.6)));
        const alpha = TRAIL_HEAD_ALPHA * t * t * (3 - (2 * t)); // smoothstep fade
        const cr = ribbonTail.r + ((ribbonHead.r - ribbonTail.r) * t);
        const cg = ribbonTail.g + ((ribbonHead.g - ribbonTail.g) * t);
        const cb = ribbonTail.b + ((ribbonHead.b - ribbonTail.b) * t);
        const x = points[i * 3];
        const y = points[(i * 3) + 1];
        const base = r * TRAIL_VERTICES_PER_POINT;

        // Round join: a disc centered on the point.
        writeTrailVertex(positions, colors, base, x, y, cr, cg, cb, alpha);
        for (let k = 0; k < TRAIL_JOIN_SEGMENTS; k++) {
            writeTrailVertex(positions, colors, base + 1 + k,
                x + (trailJoinCos[k] * halfWidth), y + (trailJoinSin[k] * halfWidth), cr, cg, cb, alpha);
        }

        // The quad from the previous (newer) point back to this one lives in the previous slot.
        if (r > 0) {
            const nx = points[(i + 1) * 3];
            const ny = points[((i + 1) * 3) + 1];
            let dx = nx - x;
            let dy = ny - y;
            const len = Math.hypot(dx, dy) || 1;
            dx /= len;
            dy /= len;
            const q = ((r - 1) * TRAIL_VERTICES_PER_POINT) + TRAIL_DISC_VERTICES;
            writeTrailVertex(positions, colors, q, nx - (dy * prevHalfWidth), ny + (dx * prevHalfWidth), prevR, prevG, prevB, prevA);
            writeTrailVertex(positions, colors, q + 1, nx + (dy * prevHalfWidth), ny - (dx * prevHalfWidth), prevR, prevG, prevB, prevA);
            writeTrailVertex(positions, colors, q + 2, x - (dy * halfWidth), y + (dx * halfWidth), cr, cg, cb, alpha);
            writeTrailVertex(positions, colors, q + 3, x + (dy * halfWidth), y - (dx * halfWidth), cr, cg, cb, alpha);
        }
        prevHalfWidth = halfWidth;
        prevR = cr;
        prevG = cg;
        prevB = cb;
        prevA = alpha;
    }
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.geometry.attributes.color.needsUpdate = true;
    // Every slot's disc and quad, except the oldest slot's quad, which has no older point.
    mesh.geometry.setDrawRange(0, (count * TRAIL_INDICES_PER_POINT) - 6);
}

// --- Velocity arrows: drawn on a 2D canvas over the balls ---
// It shares the WebGL canvas's mirroring, so world points project onto it as the balls do.

const overlayProjection = new THREE.Vector3();
const arrowCtx = ui.arrowCanvas.getContext('2d');
let overlayPixelRatio = 1;

function resizeOverlayCanvases(width, height) {
    overlayPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    ui.arrowCanvas.width = Math.max(1, Math.round(width * overlayPixelRatio));
    ui.arrowCanvas.height = Math.max(1, Math.round(height * overlayPixelRatio));
}

function projectToOverlay(x, y, out) {
    overlayProjection.set(x, y, PLANE_Z).project(camera3d);
    out.x = (overlayProjection.x * 0.5 + 0.5) * state.stageWidth;
    out.y = (-overlayProjection.y * 0.5 + 0.5) * state.stageHeight;
    return out;
}

const overlayPointA = { x: 0, y: 0 };
const overlayPointB = { x: 0, y: 0 };
// The arrow eases to a new length over a few hundredths of a second, so it does not jump
// when a collision changes the speed suddenly. While paused it always shows the exact speed.
const ARROW_EASE_SECONDS = 0.05;
const arrowColor = new THREE.Color();
let lastArrowDrawAt = 0;

function cssRgba(color, alpha) {
    return `rgba(${Math.round(color.r * 255)}, ${Math.round(color.g * 255)}, ${Math.round(color.b * 255)}, ${alpha})`;
}

// A slim arrow in the ball's color from the ball's center, styled like PanPhyMech's velocity
// arrows: a thin line and a small solid head. A faint light edge keeps it visible over its ball.
function drawVelocityArrow(ctx, sphere, ballRadiusPx, easeAlpha, onCamera) {
    const speed = Math.hypot(sphere.velocity.x, sphere.velocity.y);
    if (speed < ARROW_MIN_SPEED) {
        sphere.arrowLength = 0;
        return;
    }
    const target = Math.min(ARROW_MAX_LENGTH, SPHERE_RADIUS + (speed * ARROW_SECONDS));
    sphere.arrowLength = sphere.arrowLength > 0
        ? sphere.arrowLength + ((target - sphere.arrowLength) * easeAlpha)
        : target;
    const length = sphere.arrowLength;
    const ux = sphere.velocity.x / speed;
    const uy = sphere.velocity.y / speed;
    projectToOverlay(sphere.position.x, sphere.position.y, overlayPointA);
    projectToOverlay(sphere.position.x + (ux * length), sphere.position.y + (uy * length), overlayPointB);

    const dx = overlayPointB.x - overlayPointA.x;
    const dy = overlayPointB.y - overlayPointA.y;
    const lengthPx = Math.hypot(dx, dy);
    if (lengthPx < 2) {
        return;
    }
    const shaft = Math.max(2, Math.min(3.2, ballRadiusPx * 0.06));
    const headLength = Math.min(lengthPx * 0.45, Math.max(9, Math.min(14, ballRadiusPx * 0.3)));
    const headHalf = headLength * 0.5;

    // Plain sRGB channels for the 2D canvas, without three.js's conversion to linear color.
    arrowColor.setHex(sphere.colorHex, THREE.LinearSRGBColorSpace);
    if (!onCamera && document.documentElement.getAttribute('data-theme') !== 'dark') {
        arrowColor.multiplyScalar(0.88);
    }
    const color = cssRgba(arrowColor, 1);
    const edge = onCamera ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.5)';

    ctx.save();
    ctx.translate(overlayPointA.x, overlayPointA.y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const shaftEnd = lengthPx - (headLength * 0.7);

    // Light edge first, then the colored arrow on top.
    ctx.strokeStyle = edge;
    ctx.fillStyle = edge;
    ctx.lineWidth = shaft + 0.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(shaftEnd, 0);
    ctx.stroke();
    traceArrowHead(ctx, lengthPx, headLength, headHalf);
    ctx.lineWidth = 0.4;
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = shaft;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(shaftEnd, 0);
    ctx.stroke();
    traceArrowHead(ctx, lengthPx, headLength, headHalf);
    ctx.fill();
    ctx.restore();
}

function traceArrowHead(ctx, tip, headLength, headHalf) {
    ctx.beginPath();
    ctx.moveTo(tip, 0);
    ctx.lineTo(tip - headLength, -headHalf);
    ctx.lineTo(tip - headLength, headHalf);
    ctx.closePath();
}

function drawMotionOverlays() {
    const onLight = isOnLightBackground();
    for (const sphere of spheres) {
        updateTrailRibbon(sphere, onLight);
    }
    if (!arrowCtx) {
        return;
    }
    arrowCtx.setTransform(1, 0, 0, 1, 0, 0);
    arrowCtx.clearRect(0, 0, ui.arrowCanvas.width, ui.arrowCanvas.height);
    const now = performance.now();
    const dt = lastArrowDrawAt ? (now - lastArrowDrawAt) / 1000 : 0;
    lastArrowDrawAt = now;
    if (!state.showArrows || spheres.length === 0 || !state.stageWidth) {
        return;
    }
    const easeAlpha = (state.paused || dt <= 0) ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) / ARROW_EASE_SECONDS);
    arrowCtx.setTransform(overlayPixelRatio, 0, 0, overlayPixelRatio, 0, 0);
    // Ball radius on screen, so the arrow scales with the view.
    projectToOverlay(0, 0, overlayPointA);
    projectToOverlay(SPHERE_RADIUS, 0, overlayPointB);
    const ballRadiusPx = Math.abs(overlayPointB.x - overlayPointA.x);
    for (const sphere of spheres) {
        drawVelocityArrow(arrowCtx, sphere, ballRadiusPx, easeAlpha, state.running);
    }
}

function landmarkToPlane(landmark, out) {
    const ndcX = (videoToStageX(landmark.x) * 2) - 1;
    const ndcY = -((videoToStageY(landmark.y) * 2) - 1);

    scratch.rayPoint.set(ndcX, ndcY, 0.5).unproject(camera3d);
    scratch.rayDir.copy(scratch.rayPoint).sub(camera3d.position);

    if (Math.abs(scratch.rayDir.z) < 0.0001) {
        return false;
    }

    const t = (PLANE_Z - camera3d.position.z) / scratch.rayDir.z;
    if (!Number.isFinite(t) || t < 0) {
        return false;
    }

    out.copy(camera3d.position).addScaledVector(scratch.rayDir, t);
    return true;
}

const tipPool = [];
let tipPoolIndex = 0;
const seenKeys = new Set();
function getTipObject() {
    if (tipPoolIndex >= tipPool.length) {
        tipPool.push({ key: '', x: 0, y: 0, worldX: 0, worldY: 0, velX: 0, velY: 0 });
    }
    return tipPool[tipPoolIndex++];
}

// `timeMs` is the capture time of the detection. Velocity is only updated when a new detection
// arrives (`updateVelocity`); on other frames positions are re-mapped but velocity is kept.
function trackPoint(key, landmark, timeMs, tips, updateVelocity) {
    if (!landmarkToPlane(landmark, scratch.tipWorld)) {
        return;
    }

    const worldX = scratch.tipWorld.x;
    const worldY = scratch.tipWorld.y;

    let velX = 0;
    let velY = 0;
    const prev = tipHistory.get(key);
    if (prev && !updateVelocity) {
        velX = prev.velX;
        velY = prev.velY;
        prev.worldX = worldX;
        prev.worldY = worldY;
    } else {
        if (prev) {
            const elapsed = (timeMs - prev.time) / 1000;
            if (elapsed > 0 && elapsed < TIP_VELOCITY_MAX_ELAPSED) {
                const rawVelX = (worldX - prev.worldX) / elapsed;
                const rawVelY = (worldY - prev.worldY) / elapsed;
                // EMA smoothing to reduce landmark noise
                const alpha = 0.55;
                velX = alpha * rawVelX + (1 - alpha) * prev.velX;
                velY = alpha * rawVelY + (1 - alpha) * prev.velY;
            }
        }
        tipHistory.set(key, { worldX, worldY, velX, velY, time: timeMs });
    }

    const tipObj = getTipObject();
    tipObj.key = key;
    tipObj.x = videoToStageX(landmark.x);
    tipObj.y = videoToStageY(landmark.y);
    tipObj.worldX = worldX;
    tipObj.worldY = worldY;
    tipObj.velX = velX;
    tipObj.velY = velY;
    tips.push(tipObj);
}

function getPalmLandmark(hand) {
    let palmX = 0;
    let palmY = 0;
    let palmZ = 0;
    let palmCount = 0;
    for (let i = 0; i < PALM_LANDMARKS.length; i++) {
        const lmIndex = PALM_LANDMARKS[i];
        const lm = hand[lmIndex];
        if (!lm) {
            continue;
        }
        palmX += lm.x;
        palmY += lm.y;
        palmZ += lm.z || 0;
        palmCount += 1;
    }
    if (palmCount < 3) {
        return null;
    }
    return {
        x: palmX / palmCount,
        y: palmY / palmCount,
        z: palmZ / palmCount
    };
}

function getLandmarkDistance(hand, indexA, indexB) {
    const a = hand[indexA];
    const b = hand[indexB];
    if (!a || !b) {
        return 0;
    }
    return Math.hypot(a.x - b.x, a.y - b.y);
}

function getHandednessScore(result, handIndex) {
    const handednessSets = result && (result.handedness || result.handednesses);
    if (!Array.isArray(handednessSets)) {
        return null;
    }
    const categories = handednessSets[handIndex];
    if (!Array.isArray(categories) || categories.length === 0) {
        return null;
    }
    let maxScore = null;
    for (let i = 0; i < categories.length; i++) {
        const category = categories[i];
        if (!category || !Number.isFinite(category.score)) {
            continue;
        }
        maxScore = maxScore === null ? category.score : Math.max(maxScore, category.score);
    }
    return maxScore;
}

function isLikelyRealHand(hand) {
    if (!Array.isArray(hand) || hand.length < 21) {
        return false;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < 21; i++) {
        const lm = hand[i];
        if (!lm || !Number.isFinite(lm.x) || !Number.isFinite(lm.y)) {
            return false;
        }
        minX = Math.min(minX, lm.x);
        minY = Math.min(minY, lm.y);
        maxX = Math.max(maxX, lm.x);
        maxY = Math.max(maxY, lm.y);
    }

    const boxWidth = maxX - minX;
    const boxHeight = maxY - minY;
    const bboxArea = boxWidth * boxHeight;
    if (bboxArea < HAND_MIN_BBOX_AREA || Math.max(boxWidth, boxHeight) < HAND_MIN_SPAN) {
        return false;
    }

    const palmWidth = getLandmarkDistance(hand, 5, 17);
    if (palmWidth < HAND_MIN_PALM_WIDTH) {
        return false;
    }

    const palm = getPalmLandmark(hand);
    if (!palm) {
        return false;
    }

    let tipSpreadSum = 0;
    for (let i = 0; i < FINGERTIP_POINTS.length; i++) {
        const tip = hand[FINGERTIP_POINTS[i]];
        tipSpreadSum += Math.hypot(tip.x - palm.x, tip.y - palm.y);
    }
    const avgTipSpread = tipSpreadSum / FINGERTIP_POINTS.length;
    if (avgTipSpread < palmWidth * HAND_MIN_TIP_SPREAD_SCALE) {
        return false;
    }

    let validFingerChains = 0;
    for (let chainIndex = 0; chainIndex < FINGER_CHAINS.length; chainIndex++) {
        const chain = FINGER_CHAINS[chainIndex];
        const chainLength =
            getLandmarkDistance(hand, chain[0], chain[1]) +
            getLandmarkDistance(hand, chain[1], chain[2]) +
            getLandmarkDistance(hand, chain[2], chain[3]);
        const requiredScale = chainIndex === 0
            ? HAND_MIN_THUMB_CHAIN_SCALE
            : HAND_MIN_FINGER_CHAIN_SCALE;
        if (chainLength >= palmWidth * requiredScale) {
            validFingerChains += 1;
        }
    }

    return validFingerChains >= HAND_MIN_VALID_FINGER_CHAINS;
}

function extractReliableHands(result) {
    const landmarks = result && Array.isArray(result.landmarks) ? result.landmarks : [];
    if (landmarks.length === 0) {
        return [];
    }
    const reliableHands = [];
    for (let i = 0; i < landmarks.length; i++) {
        const hand = landmarks[i];
        if (!isLikelyRealHand(hand)) {
            continue;
        }
        const handednessScore = getHandednessScore(result, i);
        if (handednessScore !== null && handednessScore < HAND_MIN_HANDEDNESS_SCORE) {
            continue;
        }
        reliableHands.push(hand);
    }
    return reliableHands;
}

// Match detected hands to the previous frame's hands by palm position, so each hand keeps a
// stable id even when the tracker reorders its results or drops a hand.
const HAND_MATCH_MAX_DISTANCE = 0.25;

function assignHandIds(hands) {
    const palms = hands.map((hand) => getPalmLandmark(hand));
    const ids = new Array(hands.length).fill(null);
    const pairs = [];
    for (let i = 0; i < palms.length; i++) {
        if (!palms[i]) {
            continue;
        }
        for (let j = 0; j < state.prevHandPalms.length; j++) {
            const prev = state.prevHandPalms[j];
            const dist = Math.hypot(palms[i].x - prev.x, palms[i].y - prev.y);
            if (dist <= HAND_MATCH_MAX_DISTANCE) {
                pairs.push({ i, j, dist });
            }
        }
    }
    pairs.sort((a, b) => a.dist - b.dist);
    const usedPrev = new Set();
    for (const pair of pairs) {
        if (ids[pair.i] !== null || usedPrev.has(pair.j)) {
            continue;
        }
        ids[pair.i] = state.prevHandPalms[pair.j].id;
        usedPrev.add(pair.j);
    }
    const nextPalms = [];
    for (let i = 0; i < hands.length; i++) {
        if (ids[i] === null) {
            ids[i] = state.nextHandId++;
        }
        if (palms[i]) {
            nextPalms.push({ id: ids[i], x: palms[i].x, y: palms[i].y });
        }
    }
    state.prevHandPalms = nextPalms;
    return ids;
}

function collectTrackedTips(updateVelocity) {
    const timeMs = state.tipTimeMs;
    const tips = [];
    seenKeys.clear();
    tipPoolIndex = 0;

    for (let handIndex = 0; handIndex < state.lastHands.length; handIndex++) {
        const hand = state.lastHands[handIndex];
        const handId = state.lastHandIds[handIndex];
        // Fingertips
        for (let i = 0; i < FINGERTIP_POINTS.length; i++) {
            const tipIndex = FINGERTIP_POINTS[i];
            const landmark = hand[tipIndex];
            if (!landmark) {
                continue;
            }
            const key = `${handId}-${tipIndex}`;
            seenKeys.add(key);
            trackPoint(key, landmark, timeMs, tips, updateVelocity);
        }

        const palmLandmark = getPalmLandmark(hand);
        if (palmLandmark) {
            const key = `${handId}-palm`;
            seenKeys.add(key);
            trackPoint(key, palmLandmark, timeMs, tips, updateVelocity);
        }
    }

    // Prune history for landmarks no longer visible
    for (const k of tipHistory.keys()) {
        if (!seenKeys.has(k)) {
            tipHistory.delete(k);
        }
    }

    return tips;
}

function drawTrackedTips() {
    if (!tipCtx) {
        return;
    }

    const hasOverlayContent = state.lastHands.length > 0 || state.trackedTips.length > 0;
    if (!hasOverlayContent) {
        if (!state.tipOverlayVisible) {
            return;
        }
        tipCtx.clearRect(0, 0, ui.tipCanvas.width, ui.tipCanvas.height);
        state.tipOverlayVisible = false;
        state.lastDrawVideoTime = state.lastVideoTime;
        return;
    }

    if (state.lastDrawVideoTime === state.lastVideoTime) {
        return;
    }
    state.lastDrawVideoTime = state.lastVideoTime;
    const width = ui.tipCanvas.width;
    const height = ui.tipCanvas.height;
    tipCtx.clearRect(0, 0, width, height);

    // Draw hand skeleton for each detected hand
    for (let handIndex = 0; handIndex < state.lastHands.length; handIndex++) {
        const hand = state.lastHands[handIndex];
        tipCtx.lineWidth = 1.5;
        tipCtx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
        tipCtx.lineJoin = 'round';
        for (let c = 0; c < HAND_CONNECTIONS.length; c++) {
            const conn = HAND_CONNECTIONS[c];
            const lmA = hand[conn[0]];
            const lmB = hand[conn[1]];
            if (!lmA || !lmB) {
                continue;
            }
            tipCtx.beginPath();
            tipCtx.moveTo(videoToStageX(lmA.x) * width, videoToStageY(lmA.y) * height);
            tipCtx.lineTo(videoToStageX(lmB.x) * width, videoToStageY(lmB.y) * height);
            tipCtx.stroke();
        }

        // Joint dots
        tipCtx.fillStyle = 'rgba(34, 197, 94, 0.55)';
        for (let i = 0; i < hand.length; i++) {
            const lm = hand[i];
            if (!lm) {
                continue;
            }
            tipCtx.beginPath();
            tipCtx.arc(videoToStageX(lm.x) * width, videoToStageY(lm.y) * height, 3, 0, Math.PI * 2);
            tipCtx.fill();
        }
    }

    // Highlighted fingertip and palm circles
    tipCtx.lineWidth = 2.5;
    tipCtx.strokeStyle = '#22c55e';
    tipCtx.fillStyle = 'rgba(34, 197, 94, 0.22)';
    for (let i = 0; i < state.trackedTips.length; i++) {
        const tip = state.trackedTips[i];
        const x = tip.x * width;
        const y = tip.y * height;
        const isPalm = tip.key.endsWith('-palm');
        const radius = isPalm ? 18 : 12;
        tipCtx.beginPath();
        tipCtx.arc(x, y, radius, 0, Math.PI * 2);
        tipCtx.fill();
        tipCtx.stroke();
    }

    state.tipOverlayVisible = true;
}

const newContacts = new Set();
const frameGrippedSpheres = new Set();
const releaseHandSuppression = new Map();
const GRIP_CAPTURE_RADIUS = SPHERE_RADIUS * 2.45;
const GRIP_FINGER_PROXIMITY_RADIUS = SPHERE_RADIUS * 1.95;
const GRIP_MIN_FINGERS_NEAR = 2;
const GRIP_CAPTURE_FRAMES = 1;
const GRIP_RELEASE_FRAMES = 2;
const GRIP_TRACK_LOST_GRACE_FRAMES = 6;
const GRIP_MIN_CLOSED_FINGERS = 4;
const GRIP_MIN_OPEN_FINGERS = 3;
const GRIP_PRECAPTURE_MIN_CLOSED_FINGERS = 3;
const GRIP_PRECAPTURE_MIN_FINGERS_NEAR = 2;
const GRIP_MAX_HOLD_SPEED = 5.5;
const GRIP_MEMORY_DAMPING = 0.9;
const GRIP_CARRY_VELOCITY_ALPHA = 0.4;
const GRIP_RELEASE_DEADZONE_SPEED = 0.12;
const GRIP_RELEASE_SUPPRESSION_SECONDS = 0.30;
const GRIP_RELEASE_RAMP_SECONDS = 0.24;
const GRIP_MEMORY_HOLD_MAX_SPEED = 0.45;
const PUSH_LOOKAHEAD_SECONDS = 0.05;
const PUSH_RADIUS_BOOST_MAX = SPHERE_RADIUS * 0.7;
const PUSH_SHELL_FORCE_SCALE = 0.32;
const PUSH_MIN_APPROACH_SPEED = 0.03;
const PALM_CONTACT_RADIUS_SCALE = 1.55;
const PALM_LOOKAHEAD_SCALE = 1.35;
const PALM_RADIUS_BOOST_SCALE = 1.4;
const PALM_SHELL_FORCE_SCALE_MIN = 0.55;
const PALM_FORCE_SCALE = 1.18;
const PALM_MIN_APPROACH_SPEED_SCALE = 0.55;
const PALM_IMPULSE_SCALE = 1.12;
const PALM_IDLE_SUPPRESS_MIN_OPEN_FINGERS = 4;
const PALM_IDLE_SUPPRESS_MAX_SPEED = 0.18;
const MAX_PUSH_ACCEL = 50.0;
const SHELL_IMPULSE_BOOST = 1.15;
const TIP_VELOCITY_MAX_ELAPSED = 0.12;
const FINGER_OPEN_RATIO = {
    4: 0.92,
    8: 1.02,
    12: 1.04,
    16: 1.0,
    20: 0.95
};
const FINGER_CLOSED_RATIO = {
    4: 0.72,
    8: 0.82,
    12: 0.84,
    16: 0.81,
    20: 0.78
};
const ONE_D_CONTACT_Y_TOLERANCE = SPHERE_RADIUS * 1.4;

function getOrCreateHandGripState(handKey) {
    let gripState = handGripStates.get(handKey);
    if (!gripState) {
        gripState = {
            sphere: null,
            closedFrames: 0,
            openFrames: 0,
            lostFrames: 0,
            lastGripX: 0,
            lastGripY: 0,
            lastVelX: 0,
            lastVelY: 0,
            carryVelX: 0,
            carryVelY: 0
        };
        handGripStates.set(handKey, gripState);
    }
    return gripState;
}

function clearGripState(gripState) {
    if (!gripState) {
        return;
    }
    gripState.sphere = null;
    gripState.closedFrames = 0;
    gripState.openFrames = 0;
    gripState.lostFrames = 0;
    gripState.lastVelX = 0;
    gripState.lastVelY = 0;
    gripState.carryVelX = 0;
    gripState.carryVelY = 0;
}

function updateReleaseHandSuppression(dt) {
    for (const [sphere, age] of releaseHandSuppression) {
        if (!spheres.includes(sphere)) {
            releaseHandSuppression.delete(sphere);
            continue;
        }
        const nextAge = age + dt;
        if (nextAge >= GRIP_RELEASE_SUPPRESSION_SECONDS + GRIP_RELEASE_RAMP_SECONDS) {
            releaseHandSuppression.delete(sphere);
        } else {
            releaseHandSuppression.set(sphere, nextAge);
        }
    }
}

function getReleaseHandInfluenceScale(sphere) {
    const age = releaseHandSuppression.get(sphere);
    if (age === undefined) {
        return 1;
    }
    if (age < GRIP_RELEASE_SUPPRESSION_SECONDS) {
        return 0;
    }
    const rampElapsed = age - GRIP_RELEASE_SUPPRESSION_SECONDS;
    return Math.min(1, rampElapsed / Math.max(0.0001, GRIP_RELEASE_RAMP_SECONDS));
}

function applyReleaseVelocity(gripState) {
    const sphere = gripState && gripState.sphere;
    if (!sphere) {
        return;
    }
    let releaseVelX = gripState.carryVelX;
    let releaseVelY = gripState.carryVelY;
    const releaseSpeed = Math.hypot(releaseVelX, releaseVelY);
    if (releaseSpeed < GRIP_RELEASE_DEADZONE_SPEED) {
        releaseVelX = 0;
        releaseVelY = 0;
    } else if (releaseSpeed > GRIP_MAX_HOLD_SPEED) {
        const scale = GRIP_MAX_HOLD_SPEED / releaseSpeed;
        releaseVelX *= scale;
        releaseVelY *= scale;
    }
    sphere.velocity.x = releaseVelX;
    sphere.velocity.y = releaseVelY;
    releaseHandSuppression.set(sphere, 0);
}

function releaseGripState(gripState, applyVelocity = true) {
    if (!gripState) {
        return;
    }
    if (applyVelocity && gripState.sphere) {
        applyReleaseVelocity(gripState);
    }
    clearGripState(gripState);
}

function clearGripReferencesToSphere(targetSphere) {
    for (const gripState of handGripStates.values()) {
        if (gripState.sphere === targetSphere) {
            clearGripState(gripState);
        }
    }
    releaseHandSuppression.delete(targetSphere);
}

function clearAllGripStates(applyVelocity = false) {
    for (const gripState of handGripStates.values()) {
        releaseGripState(gripState, applyVelocity);
    }
    handGripStates.clear();
    frameGrippedSpheres.clear();
    releaseHandSuppression.clear();
}

function analyzeHandGripPose(hand) {
    const palmLandmark = getPalmLandmark(hand);
    const indexMcp = hand[5];
    const pinkyMcp = hand[17];
    if (!palmLandmark || !indexMcp || !pinkyMcp) {
        return null;
    }

    const palmScale = Math.hypot(indexMcp.x - pinkyMcp.x, indexMcp.y - pinkyMcp.y);
    if (palmScale < 0.01) {
        return null;
    }

    let openCount = 0;
    let closedCount = 0;
    for (let i = 0; i < FINGERTIP_POINTS.length; i++) {
        const tipIndex = FINGERTIP_POINTS[i];
        const tip = hand[tipIndex];
        if (!tip) {
            return null;
        }
        const distToPalm = Math.hypot(tip.x - palmLandmark.x, tip.y - palmLandmark.y);
        if (distToPalm >= palmScale * FINGER_OPEN_RATIO[tipIndex]) {
            openCount += 1;
        }
        if (distToPalm <= palmScale * FINGER_CLOSED_RATIO[tipIndex]) {
            closedCount += 1;
        }
    }

    return {
        palmLandmark,
        openCount,
        closedCount,
        isMostlyOpen: openCount >= GRIP_MIN_OPEN_FINGERS,
        isMostlyClosed: closedCount >= GRIP_MIN_CLOSED_FINGERS
    };
}

function countFingertipsNearSphere(hand, sphere, radius) {
    let nearCount = 0;
    for (let i = 0; i < FINGERTIP_POINTS.length; i++) {
        const tipIndex = FINGERTIP_POINTS[i];
        const tip = hand[tipIndex];
        if (!tip || !landmarkToPlane(tip, scratch.tipWorld)) {
            continue;
        }
        const dist = Math.hypot(
            sphere.position.x - scratch.tipWorld.x,
            sphere.position.y - scratch.tipWorld.y
        );
        if (dist <= radius) {
            nearCount += 1;
        }
    }
    return nearCount;
}

function holdSphereAtWorld(sphere, worldX, worldY, velX, velY) {
    const clampedVelX = Math.max(-GRIP_MAX_HOLD_SPEED, Math.min(GRIP_MAX_HOLD_SPEED, velX || 0));
    const clampedVelY = state.oneD ? 0 : Math.max(-GRIP_MAX_HOLD_SPEED, Math.min(GRIP_MAX_HOLD_SPEED, velY || 0));
    let heldX = worldX;
    let heldY = state.oneD ? 0 : worldY;
    if (state.boundaryMode === 'walls') {
        // A held ball stays inside the walls rather than snapping back on release.
        const bounds = getViewBounds();
        const xLimit = Math.max(0.2, bounds.halfWidth - SPHERE_RADIUS);
        const yLimit = Math.max(0.2, bounds.halfHeight - SPHERE_RADIUS);
        heldX = Math.max(-xLimit, Math.min(xLimit, heldX));
        heldY = Math.max(-yLimit, Math.min(yLimit, heldY));
    }
    sphere.position.x = heldX;
    sphere.position.y = heldY;
    sphere.velocity.x = clampedVelX;
    sphere.velocity.y = clampedVelY;
    sphere.group.position.set(heldX, heldY, PLANE_Z);
    sphere.contactCount += 1;
    return true;
}

function holdSphereWithHand(sphere, handId, palmLandmark, gripState) {
    if (!landmarkToPlane(palmLandmark, scratch.gripWorld)) {
        return false;
    }

    const palmTipData = tipHistory.get(`${handId}-palm`);
    let velX = 0;
    let velY = 0;
    if (palmTipData) {
        velX = palmTipData.velX;
        velY = palmTipData.velY;
    }

    if (gripState) {
        gripState.carryVelX = (gripState.carryVelX * (1 - GRIP_CARRY_VELOCITY_ALPHA)) + (velX * GRIP_CARRY_VELOCITY_ALPHA);
        gripState.carryVelY = (gripState.carryVelY * (1 - GRIP_CARRY_VELOCITY_ALPHA)) + (velY * GRIP_CARRY_VELOCITY_ALPHA);
        gripState.lostFrames = 0;
        gripState.lastGripX = scratch.gripWorld.x;
        gripState.lastGripY = scratch.gripWorld.y;
        gripState.lastVelX = gripState.carryVelX;
        gripState.lastVelY = gripState.carryVelY;
    }
    return holdSphereAtWorld(sphere, scratch.gripWorld.x, scratch.gripWorld.y, gripState ? gripState.carryVelX : velX, gripState ? gripState.carryVelY : velY);
}

function holdSphereFromMemory(gripState, dt) {
    if (!gripState || !gripState.sphere) {
        return false;
    }
    const predictedX = gripState.lastGripX + (gripState.lastVelX * dt);
    const predictedY = gripState.lastGripY + (gripState.lastVelY * dt);
    gripState.lastGripX = predictedX;
    gripState.lastGripY = predictedY;
    gripState.lastVelX *= GRIP_MEMORY_DAMPING;
    gripState.lastVelY *= GRIP_MEMORY_DAMPING;
    gripState.carryVelX = gripState.lastVelX;
    gripState.carryVelY = gripState.lastVelY;
    return holdSphereAtWorld(
        gripState.sphere,
        predictedX,
        predictedY,
        gripState.lastVelX,
        gripState.lastVelY
    );
}

function shouldHoldGripFromMemory(gripState) {
    if (!gripState || !gripState.sphere) {
        return false;
    }
    if (state.oneD) {
        return false;
    }
    const carrySpeed = Math.hypot(
        gripState.carryVelX || 0,
        state.oneD ? 0 : (gripState.carryVelY || 0)
    );
    const sphereSpeed = Math.hypot(
        gripState.sphere.velocity.x || 0,
        state.oneD ? 0 : (gripState.sphere.velocity.y || 0)
    );
    return Math.max(carrySpeed, sphereSpeed) <= GRIP_MEMORY_HOLD_MAX_SPEED;
}

// `dt` is real elapsed time (grip timers, tracking prediction); `simDt` is simulation time,
// which differs from `dt` in slow motion.
function applyTipForces(dt, simDt, profile) {
    frameGrippedSpheres.clear();
    updateReleaseHandSuppression(dt);
    if (spheres.length === 0) {
        handGripStates.clear();
        releaseHandSuppression.clear();
        return 0;
    }
    if (state.oneD && handGripStates.size > 0) {
        clearAllGripStates(false);
    }

    let totalContacts = 0;
    newContacts.clear();

    const precaptureSpheres = new Set();
    const visibleHands = new Set();
    const idleOpenPalmHands = new Set();
    for (let handIndex = 0; handIndex < state.lastHands.length; handIndex++) {
        const handId = state.lastHandIds[handIndex];
        const handKey = String(handId);
        visibleHands.add(handKey);
        const hand = state.lastHands[handIndex];
        if (state.oneD) {
            continue;
        }
        const gripState = getOrCreateHandGripState(handKey);
        gripState.lostFrames = 0;
        const gripPose = analyzeHandGripPose(hand);
        if (!gripPose) {
            const fallbackPalm = getPalmLandmark(hand);
            if (gripState && gripState.sphere && fallbackPalm) {
                if (holdSphereWithHand(gripState.sphere, handId, fallbackPalm, gripState)) {
                    frameGrippedSpheres.add(gripState.sphere);
                }
            } else if (gripState && gripState.sphere) {
                gripState.lostFrames += 1;
                if (!shouldHoldGripFromMemory(gripState)) {
                    releaseGripState(gripState, false);
                } else if (gripState.lostFrames <= GRIP_TRACK_LOST_GRACE_FRAMES && holdSphereFromMemory(gripState, dt)) {
                    frameGrippedSpheres.add(gripState.sphere);
                } else {
                    releaseGripState(gripState, false);
                }
            }
            continue;
        }

        if (
            gripState.sphere &&
            (gripState.sphere === state.selectedSphere || !spheres.includes(gripState.sphere) || frameGrippedSpheres.has(gripState.sphere))
        ) {
            clearGripState(gripState);
        }

        const palmTipData = tipHistory.get(`${handId}-palm`);
        const palmSpeed = palmTipData ? Math.hypot(palmTipData.velX, palmTipData.velY) : 0;
        if (
            !gripState.sphere &&
            gripPose.openCount >= PALM_IDLE_SUPPRESS_MIN_OPEN_FINGERS &&
            palmSpeed <= PALM_IDLE_SUPPRESS_MAX_SPEED
        ) {
            idleOpenPalmHands.add(handKey);
        }

        if (gripState.sphere) {
            if (gripPose.isMostlyOpen) {
                gripState.openFrames += 1;
            } else {
                gripState.openFrames = 0;
            }

            if (gripState.openFrames >= GRIP_RELEASE_FRAMES) {
                releaseGripState(gripState);
            } else if (holdSphereWithHand(gripState.sphere, handId, gripPose.palmLandmark, gripState)) {
                frameGrippedSpheres.add(gripState.sphere);
            }
            continue;
        }

        if (!landmarkToPlane(gripPose.palmLandmark, scratch.gripWorld)) {
            gripState.closedFrames = 0;
            continue;
        }

        let closestSphere = null;
        let minDist = GRIP_CAPTURE_RADIUS;
        let precaptureSphere = null;
        let precaptureDist = GRIP_CAPTURE_RADIUS;
        for (let si = 0; si < spheres.length; si++) {
            const sphere = spheres[si];
            if (sphere === state.selectedSphere || frameGrippedSpheres.has(sphere)) {
                continue;
            }
            const dist = Math.hypot(
                sphere.position.x - scratch.gripWorld.x,
                sphere.position.y - scratch.gripWorld.y
            );
            if (dist >= GRIP_CAPTURE_RADIUS) {
                continue;
            }

            const fingertipsNear = countFingertipsNearSphere(hand, sphere, GRIP_FINGER_PROXIMITY_RADIUS);
            if (gripPose.closedCount >= GRIP_PRECAPTURE_MIN_CLOSED_FINGERS && fingertipsNear >= GRIP_PRECAPTURE_MIN_FINGERS_NEAR && dist < precaptureDist) {
                precaptureDist = dist;
                precaptureSphere = sphere;
            }
            if (fingertipsNear >= GRIP_MIN_FINGERS_NEAR && dist < minDist) {
                minDist = dist;
                closestSphere = sphere;
            }
        }

        if (precaptureSphere) {
            precaptureSpheres.add(precaptureSphere);
        }

        if (!gripPose.isMostlyClosed) {
            gripState.closedFrames = 0;
            continue;
        }

        gripState.closedFrames += 1;
        if (gripState.closedFrames < GRIP_CAPTURE_FRAMES) {
            continue;
        }

        if (closestSphere) {
            gripState.sphere = closestSphere;
            gripState.closedFrames = 0;
            gripState.openFrames = 0;
            gripState.lostFrames = 0;
            if (holdSphereWithHand(closestSphere, handId, gripPose.palmLandmark, gripState)) {
                frameGrippedSpheres.add(closestSphere);
            } else {
                clearGripState(gripState);
            }
        } else {
            gripState.closedFrames = 0;
        }
    }

    // Keep gripped spheres stable briefly across hand-tracker dropouts.
    for (const [handKey, gripState] of handGripStates) {
        if (!visibleHands.has(handKey)) {
            if (gripState.sphere) {
                gripState.lostFrames += 1;
                const shouldUseMemoryHold =
                    shouldHoldGripFromMemory(gripState) &&
                    gripState.lostFrames <= GRIP_TRACK_LOST_GRACE_FRAMES;
                if (shouldUseMemoryHold && holdSphereFromMemory(gripState, dt)) {
                    frameGrippedSpheres.add(gripState.sphere);
                    continue;
                }
                releaseGripState(gripState, false);
            }
            handGripStates.delete(handKey);
        }
    }

    // Reset contact counts for ungripped spheres
    for (let i = 0; i < spheres.length; i++) {
        if (!frameGrippedSpheres.has(spheres[i])) {
            spheres[i].contactCount = 0;
        }
    }

    for (let ti = 0; ti < state.trackedTips.length; ti++) {
        const tip = state.trackedTips[ti];
        const isPalm = tip.key.endsWith('-palm');
        if (state.oneD && isPalm) {
            continue;
        }
        if (isPalm) {
            const separatorIndex = tip.key.indexOf('-');
            const tipHandKey = separatorIndex >= 0 ? tip.key.slice(0, separatorIndex) : tip.key;
            if (idleOpenPalmHands.has(tipHandKey)) {
                continue;
            }
        }
        for (let si = 0; si < spheres.length; si++) {
            const sphere = spheres[si];
            if (frameGrippedSpheres.has(sphere) || sphere === state.selectedSphere || precaptureSpheres.has(sphere)) {
                continue;
            }
            if (state.oneD) {
                const laneOffsetY = Math.abs((sphere.position.y || 0) - tip.worldY);
                if (laneOffsetY > ONE_D_CONTACT_Y_TOLERANCE) {
                    continue;
                }
            }

            scratch.normal.set(
                sphere.position.x - tip.worldX,
                state.oneD ? 0 : (sphere.position.y - tip.worldY),
                0
            );

            const tipSpeed = state.oneD ? Math.abs(tip.velX) : Math.hypot(tip.velX, tip.velY);
            const baseLookaheadScale = 1.0;
            const lookaheadScale = baseLookaheadScale * (isPalm ? PALM_LOOKAHEAD_SCALE : 1);
            const baseContactRadius = profile.contactRadius * (isPalm ? PALM_CONTACT_RADIUS_SCALE : 1);
            const radiusBoost = Math.min(
                PUSH_RADIUS_BOOST_MAX * lookaheadScale * (isPalm ? PALM_RADIUS_BOOST_SCALE : 1),
                tipSpeed * PUSH_LOOKAHEAD_SECONDS * lookaheadScale
            );
            const effectiveContactRadius = baseContactRadius + radiusBoost;

            const distance = scratch.normal.length();
            if (distance >= effectiveContactRadius) {
                continue;
            }

            const handInfluenceScale = getReleaseHandInfluenceScale(sphere);
            if (handInfluenceScale <= 0) {
                continue;
            }

            totalContacts += 1;
            sphere.contactCount += 1;
            const contactKey = `${tip.key}:${sphere.id}`;
            newContacts.add(contactKey);

            if (distance < 0.000001) {
                scratch.normal.set(state.oneD ? 1 : 0, state.oneD ? 0 : 1, 0);
            } else {
                scratch.normal.multiplyScalar(1 / distance);
            }

            const corePenetration = baseContactRadius - distance;
            const minShellScale = isPalm
                ? Math.max(PUSH_SHELL_FORCE_SCALE, PALM_SHELL_FORCE_SCALE_MIN)
                : PUSH_SHELL_FORCE_SCALE;
            const shellScale = (corePenetration >= 0 || radiusBoost < 0.000001)
                ? 1
                : Math.max(minShellScale, 1 - ((distance - baseContactRadius) / radiusBoost));
            const contactScale = handInfluenceScale * shellScale * (isPalm ? PALM_FORCE_SCALE : 1);
            const sphereMass = clampSphereMass(sphere.mass);

            const nxF = scratch.normal.x;
            const nyF = state.oneD ? 0 : scratch.normal.y;

            const relVelAlongNormal =
                (tip.velX - sphere.velocity.x) * nxF +
                (state.oneD ? 0 : (tip.velY - sphere.velocity.y) * nyF);

            if (corePenetration > 0) {
                // Spring-damper: pushes sphere away from tip, damps inward sphere motion
                const inwardSpeed = Math.min(
                    (sphere.velocity.x * nxF) + (state.oneD ? 0 : sphere.velocity.y * nyF),
                    0
                );
                const pushForce = (profile.spring * corePenetration) - (profile.damping * inwardSpeed);
                let pushAccel = pushForce / sphereMass;

                pushAccel = Math.min(pushAccel, MAX_PUSH_ACCEL);

                sphere.position.x += nxF * corePenetration * profile.correction * contactScale;
                sphere.velocity.x += nxF * pushAccel * simDt * contactScale;
                if (!state.oneD) {
                    sphere.position.y += nyF * corePenetration * profile.correction * contactScale;
                    sphere.velocity.y += nyF * pushAccel * simDt * contactScale;
                }
            }

            // First-contact velocity impulse
            if (!activeContacts.has(contactKey) && handInfluenceScale >= 0.999) {
                const minApproachSpeed = PUSH_MIN_APPROACH_SPEED * (isPalm ? PALM_MIN_APPROACH_SPEED_SCALE : 1);
                if (relVelAlongNormal > minApproachSpeed) {
                    let impulse = (relVelAlongNormal * profile.velocityTransfer) / sphereMass;
                    if (corePenetration <= 0 && radiusBoost > 0) {
                        impulse *= SHELL_IMPULSE_BOOST;
                    }
                    if (isPalm) {
                        impulse *= PALM_IMPULSE_SCALE;
                    }
                    impulse = Math.min(impulse, MAX_HAND_SPEED);
                    sphere.velocity.x += nxF * impulse * contactScale;
                    if (!state.oneD) {
                        sphere.velocity.y += nyF * impulse * contactScale;
                    }
                }
            }
        }
    }

    // Cap speeds produced by hand pushes so tracking glitches cannot fling balls.
    for (const sphere of spheres) {
        if (sphere.contactCount === 0 || frameGrippedSpheres.has(sphere)) {
            continue;
        }
        const speed = Math.hypot(sphere.velocity.x, sphere.velocity.y);
        if (speed > MAX_HAND_SPEED) {
            sphere.velocity.x *= MAX_HAND_SPEED / speed;
            sphere.velocity.y *= MAX_HAND_SPEED / speed;
        }
    }

    // Update contact state for next frame's first-contact detection
    activeContacts.clear();
    newContacts.forEach(k => activeContacts.add(k));

    return totalContacts;
}

// Where a ball's center meets each wall.
function getWallLimits() {
    const bounds = getViewBounds();
    return {
        xLimit: Math.max(0.2, bounds.halfWidth - SPHERE_RADIUS),
        yLimit: Math.max(0.2, bounds.halfHeight - SPHERE_RADIUS)
    };
}

// Moves a free ball through one substep. Gravity acts exactly over the step, and with walls on,
// each wall bounce happens at the moment of contact, so e = 1 keeps a bouncing ball's height at
// any frame rate. constrainSphereToView still catches balls the solvers push into a wall.
function integrateSphere(sphere, dt) {
    const g = state.oneD ? 0 : state.gravity;
    if (state.boundaryMode === 'walls') {
        const { xLimit, yLimit } = getWallLimits();
        const e = clampRestitution(state.wallRestitution);
        const x = advanceAxis(sphere.position.x, sphere.velocity.x, 0, dt, -xLimit, xLimit, e);
        sphere.position.x = x.p;
        sphere.velocity.x = x.v;
        if (!state.oneD) {
            const y = advanceAxis(sphere.position.y, sphere.velocity.y, -g, dt, -yLimit, yLimit, e);
            sphere.position.y = y.p;
            sphere.velocity.y = y.v;
        }
        return;
    }
    sphere.position.x += sphere.velocity.x * dt;
    if (!state.oneD) {
        sphere.position.y += (sphere.velocity.y * dt) - (0.5 * g * dt * dt);
        sphere.velocity.y -= g * dt;
    }
}

// Moves a ball across to the opposite edge, taking its substep's start along, so that the jump
// is not mistaken for a path through the balls in between.
function wrapSphere(sphere, shiftX, shiftY) {
    sphere.position.x += shiftX;
    sphere.prevSubstepX += shiftX;
    sphere.integratedSubstepX += shiftX;
    sphere.position.y += shiftY;
    sphere.prevSubstepY += shiftY;
    sphere.integratedSubstepY += shiftY;
}

function constrainSphereToView(sphere, profile) {
    const bounds = getViewBounds();
    if (state.boundaryMode === 'wrap') {
        const xWrapLimit = Math.max(0.2, bounds.halfWidth + SPHERE_RADIUS);
        const yWrapLimit = Math.max(0.2, bounds.halfHeight + SPHERE_RADIUS);
        const xSpan = xWrapLimit * 2;
        const ySpan = yWrapLimit * 2;

        if (!Number.isFinite(sphere.position.x) || !Number.isFinite(sphere.position.y)) {
            sphere.position.set(0, 0, PLANE_Z);
            sphere.velocity.set(0, 0, 0);
            return;
        }

        if (sphere.position.x > xWrapLimit) {
            wrapSphere(sphere, -xSpan * Math.ceil((sphere.position.x - xWrapLimit) / xSpan), 0);
        } else if (sphere.position.x < -xWrapLimit) {
            wrapSphere(sphere, xSpan * Math.ceil((-xWrapLimit - sphere.position.x) / xSpan), 0);
        }
        if (sphere.position.y > yWrapLimit) {
            wrapSphere(sphere, 0, -ySpan * Math.ceil((sphere.position.y - yWrapLimit) / ySpan));
        } else if (sphere.position.y < -yWrapLimit) {
            wrapSphere(sphere, 0, ySpan * Math.ceil((-yWrapLimit - sphere.position.y) / ySpan));
        }

        sphere.position.z = PLANE_Z;
        sphere.velocity.z = 0;
        if (state.oneD) {
            sphere.position.y = 0;
            sphere.velocity.y = 0;
        }
        return;
    }

    const { xLimit, yLimit } = getWallLimits();
    const restitution = clampRestitution(state.wallRestitution);

    // Only bounce a ball that is moving into the wall. A ball pushed past the wall by the
    // overlap solver while already moving away keeps its speed.
    if (sphere.position.x > xLimit) {
        sphere.position.x = xLimit;
        if (sphere.velocity.x > 0) {
            sphere.velocity.x = -sphere.velocity.x * restitution;
        }
    } else if (sphere.position.x < -xLimit) {
        sphere.position.x = -xLimit;
        if (sphere.velocity.x < 0) {
            sphere.velocity.x = -sphere.velocity.x * restitution;
        }
    }

    if (sphere.position.y > yLimit) {
        sphere.position.y = yLimit;
        if (sphere.velocity.y > 0) {
            sphere.velocity.y = -sphere.velocity.y * restitution;
        }
    } else if (sphere.position.y < -yLimit) {
        sphere.position.y = -yLimit;
        if (sphere.velocity.y < 0) {
            sphere.velocity.y = -sphere.velocity.y * restitution;
        }
    }

    sphere.position.z = PLANE_Z;
    sphere.velocity.z = 0;

    if (state.oneD) {
        sphere.position.y = 0;
        sphere.velocity.y = 0;
    }
}

// Brings balls left outside a view that has become narrower back into it, also while paused.
function keepSpheresInView() {
    stabilizeOneDWallPacking();
    for (const sphere of spheres) {
        if (state.boundaryMode === 'walls') {
            const { xLimit, yLimit } = getWallLimits();
            sphere.position.x = Math.max(-xLimit, Math.min(xLimit, sphere.position.x));
            sphere.position.y = Math.max(-yLimit, Math.min(yLimit, sphere.position.y));
        } else {
            constrainSphereToView(sphere);
        }
    }
    syncSphereMeshes();
}

function isPinnedSphere(sphere) {
    return frameGrippedSpheres.has(sphere) || sphere === state.selectedSphere;
}

function getOneDCollisionNormalX(a, b, dx) {
    const prevDx = (b.prevSubstepX ?? b.position.x) - (a.prevSubstepX ?? a.position.x);
    if (Math.abs(prevDx) > 0.000001) {
        return prevDx >= 0 ? 1 : -1;
    }
    if (Math.abs(dx) > 0.000001) {
        return dx >= 0 ? 1 : -1;
    }
    const relVelX = b.velocity.x - a.velocity.x;
    if (Math.abs(relVelX) > 0.000001) {
        // Oppose relative motion so coincident centers can still resolve with an impulse.
        return relVelX >= 0 ? -1 : 1;
    }
    return 1;
}

function didOneDCentersCrossThisSubstep(a, b) {
    const prevDx = (b.prevSubstepX ?? b.position.x) - (a.prevSubstepX ?? a.position.x);
    const currDx = (b.integratedSubstepX ?? b.position.x) - (a.integratedSubstepX ?? a.position.x);
    return (prevDx > 0 && currDx < 0) || (prevDx < 0 && currDx > 0);
}

function stabilizeOneDWallPacking() {
    if (!state.oneD || state.boundaryMode !== 'walls' || spheres.length < 2) {
        return;
    }
    if (spheres.some(isPinnedSphere)) {
        return;
    }

    const bounds = getViewBounds();
    const xLimit = Math.max(0.2, bounds.halfWidth - SPHERE_RADIUS);
    const minSeparation = (SPHERE_RADIUS * 2) + COLLISION_SEPARATION_EPSILON;
    const ordered = [...spheres].sort((a, b) => a.position.x - b.position.x);
    const count = ordered.length;
    const availableSpan = xLimit * 2;
    const requiredSpan = minSeparation * (count - 1);
    const violationTolerance = COLLISION_SEPARATION_EPSILON * 0.5;

    let hasViolation = false;
    for (let i = 0; i < count; i++) {
        const sphere = ordered[i];
        if (sphere.position.x > xLimit + violationTolerance || sphere.position.x < -xLimit - violationTolerance) {
            hasViolation = true;
            break;
        }
    }
    if (!hasViolation) {
        for (let i = 0; i < count - 1; i++) {
            const gap = ordered[i + 1].position.x - ordered[i].position.x;
            if (gap < (minSeparation - violationTolerance)) {
                hasViolation = true;
                break;
            }
        }
    }
    if (!hasViolation) {
        return;
    }

    if (requiredSpan > availableSpan + 0.000001) {
        // Not enough horizontal room: spread as evenly as possible to minimize overlap.
        const spacing = availableSpan / Math.max(1, count - 1);
        for (let i = 0; i < count; i++) {
            const sphere = ordered[i];
            sphere.position.x = -xLimit + (spacing * i);
            sphere.position.y = 0;
            sphere.velocity.y = 0;
        }
        return;
    }

    const lowerBounds = new Array(count);
    const upperBounds = new Array(count);
    lowerBounds[0] = -xLimit;
    for (let i = 1; i < count; i++) {
        lowerBounds[i] = lowerBounds[i - 1] + minSeparation;
    }
    upperBounds[count - 1] = xLimit;
    for (let i = count - 2; i >= 0; i--) {
        upperBounds[i] = upperBounds[i + 1] - minSeparation;
    }

    for (let pass = 0; pass < ONE_D_STACK_STABILIZATION_PASSES; pass++) {
        ordered[0].position.x = Math.min(upperBounds[0], Math.max(lowerBounds[0], ordered[0].position.x));
        for (let i = 1; i < count; i++) {
            const clamped = Math.min(upperBounds[i], Math.max(lowerBounds[i], ordered[i].position.x));
            ordered[i].position.x = Math.max(clamped, ordered[i - 1].position.x + minSeparation);
        }

        ordered[count - 1].position.x = Math.min(upperBounds[count - 1], Math.max(lowerBounds[count - 1], ordered[count - 1].position.x));
        for (let i = count - 2; i >= 0; i--) {
            const clamped = Math.min(upperBounds[i], Math.max(lowerBounds[i], ordered[i].position.x));
            ordered[i].position.x = Math.min(clamped, ordered[i + 1].position.x - minSeparation);
        }
    }

    for (const sphere of ordered) {
        sphere.position.y = 0;
        sphere.velocity.y = 0;
    }
}


// The direction in which two balls first touched during the substep, from the paths they took before
// the overlap solver moved them apart, or null if they did not come together in it.
function getSweptCollisionNormal2D(a, b, diameter) {
    return sweptContactNormal(
        b.prevSubstepX - a.prevSubstepX,
        b.prevSubstepY - a.prevSubstepY,
        b.integratedSubstepX - a.integratedSubstepX,
        b.integratedSubstepY - a.integratedSubstepY,
        diameter
    );
}

// Collisions found during the current substep, for the data panel. Balls joined by impulses in
// the same substep (such as a row of touching balls) form one event, so the event's momentum
// before and after balances even when three balls take part.
const substepCollision = {
    before: new Map(),
    parent: new Map(),
    pinned: new Set(),
    logged: new Map(),
    order: 0
};

function beginSubstepCollisions() {
    substepCollision.before.clear();
    substepCollision.parent.clear();
    substepCollision.pinned.clear();
    substepCollision.logged.clear();
    substepCollision.order = 0;
    for (const sphere of spheres) {
        substepCollision.before.set(sphere, { x: sphere.velocity.x, y: sphere.velocity.y });
    }
}

function findCollisionRoot(sphere) {
    let root = sphere;
    while (substepCollision.parent.has(root) && substepCollision.parent.get(root) !== root) {
        root = substepCollision.parent.get(root);
    }
    substepCollision.parent.set(sphere, root);
    return root;
}

function recordCollisionImpulse(a, b, involvesPinned, isSignificant) {
    const rootA = findCollisionRoot(a);
    const rootB = findCollisionRoot(b);
    if (rootA !== rootB) {
        substepCollision.parent.set(rootB, rootA);
        if (substepCollision.pinned.has(rootB)) {
            substepCollision.pinned.add(rootA);
        }
        if (substepCollision.logged.has(rootB)) {
            substepCollision.logged.set(rootA, Math.max(substepCollision.logged.get(rootA) ?? -1, substepCollision.logged.get(rootB)));
        }
    }
    if (involvesPinned) {
        substepCollision.pinned.add(rootA);
    }
    if (isSignificant) {
        substepCollision.logged.set(rootA, substepCollision.order++);
    }
}

function finishSubstepCollisions(restitution) {
    let latestRoot = null;
    let latestOrder = -1;
    for (const [root, order] of substepCollision.logged) {
        if (findCollisionRoot(root) === root && !substepCollision.pinned.has(root) && order > latestOrder) {
            latestRoot = root;
            latestOrder = order;
        }
    }
    if (latestRoot) {
        const balls = spheres
            .filter((sphere) => substepCollision.parent.has(sphere) && findCollisionRoot(sphere) === latestRoot)
            .map((sphere) => ({
                sphere,
                mass: clampSphereMass(sphere.mass),
                before: substepCollision.before.get(sphere),
                after: { x: sphere.velocity.x, y: sphere.velocity.y }
            }));
        state.lastCollision = { balls, restitution };
    }
}

function resolveSphereCollisions(applyVelocity = true) {
    const diameter = SPHERE_RADIUS * 2;
    const diameterSq = diameter * diameter;
    const velocityContactDistance = diameter + COLLISION_SEPARATION_EPSILON;
    const velocityContactDistanceSq = velocityContactDistance * velocityContactDistance;
    const is1D = state.oneD;
    const allowSweptOneDCollision = is1D && state.boundaryMode === 'walls' && applyVelocity;
    for (let i = 0; i < spheres.length; i++) {
        for (let j = i + 1; j < spheres.length; j++) {
            const a = spheres[i];
            const b = spheres[j];
            const aPinned = isPinnedSphere(a);
            const bPinned = isPinnedSphere(b);
            if (aPinned && bPinned) {
                continue;
            }

            const dx = b.position.x - a.position.x;
            const dy = is1D ? 0 : (b.position.y - a.position.y);
            const distSq = (dx * dx) + (dy * dy);
            const contactLimitSq = applyVelocity ? velocityContactDistanceSq : diameterSq;
            const crossedInStep = allowSweptOneDCollision ? didOneDCentersCrossThisSubstep(a, b) : false;
            const sweptHit2D = (!is1D && applyVelocity) ? getSweptCollisionNormal2D(a, b, diameter) : null;

            if (distSq > contactLimitSq && !crossedInStep && !sweptHit2D) {
                continue;
            }

            let nx = 0;
            let ny = 0;
            let dist = Math.sqrt(Math.max(0, distSq));

            if (is1D) {
                // In 1D mode, collision normal is always along x-axis
                nx = getOneDCollisionNormalX(a, b, dx);
                ny = 0;
                dist = Math.abs(dx);
            } else if (sweptHit2D) {
                nx = sweptHit2D.nx;
                ny = sweptHit2D.ny;
                dist = Math.min(dist, diameter);
            } else if (dist > 0.000001) {
                nx = dx / dist;
                ny = dy / dist;
            } else {
                // Deterministic fallback normal when centers coincide.
                const rvx = b.velocity.x - a.velocity.x;
                const rvy = b.velocity.y - a.velocity.y;
                const rvLen = Math.hypot(rvx, rvy);
                if (rvLen > 0.000001) {
                    nx = rvx / rvLen;
                    ny = rvy / rvLen;
                } else {
                    const seed = ((i + 1) * 73856093) ^ ((j + 1) * 19349663);
                    const angle = (Math.abs(seed) % 6283) / 1000;
                    nx = Math.cos(angle);
                    ny = Math.sin(angle);
                }
                dist = 0;
            }

            const penetration = diameter - dist;
            if (penetration <= 0 && !applyVelocity) {
                continue;
            }
            // Pinned balls (held or selected) are not moved by position correction.
            const invMassA = aPinned ? 0 : (1 / clampSphereMass(a.mass));
            const invMassB = bPinned ? 0 : (1 / clampSphereMass(b.mass));
            const invMassSum = invMassA + invMassB;
            if (invMassSum <= 0) {
                continue;
            }

            if (penetration > 0) {
                // Position correction with small bias so contacts don't sink.
                const correction = (penetration + COLLISION_SEPARATION_EPSILON) / invMassSum;
                a.position.x -= nx * correction * invMassA;
                b.position.x += nx * correction * invMassB;
                if (!is1D) {
                    a.position.y -= ny * correction * invMassA;
                    b.position.y += ny * correction * invMassB;
                }
            } else if (is1D && crossedInStep) {
                // Reorder tunneled 1D pairs back to a touching state before impulse.
                const desiredSeparation = diameter + COLLISION_SEPARATION_EPSILON;
                const currentSeparationAlongNormal = (b.position.x - a.position.x) * nx;
                const correctionNeeded = desiredSeparation - currentSeparationAlongNormal;
                if (correctionNeeded > 0) {
                    const correction = correctionNeeded / invMassSum;
                    a.position.x -= nx * correction * invMassA;
                    b.position.x += nx * correction * invMassB;
                }
            }

            if (!applyVelocity) {
                continue;
            }

            // Resolve normal velocity with inverse-mass impulse.
            const relVelN = normalSpeed(a.velocity, b.velocity, nx, ny);

            // Only resolve if spheres are approaching
            if (relVelN >= 0) {
                continue;
            }

            // A ball held in the hand collides with its own mass (the other ball responds as it
            // would to a free ball moving at the hand's speed). A selected ball is frozen in place,
            // so it acts as an immovable obstacle.
            const velInvMassA = a === state.selectedSphere ? 0 : (1 / clampSphereMass(a.mass));
            const velInvMassB = b === state.selectedSphere ? 0 : (1 / clampSphereMass(b.mass));
            const velInvMassSum = velInvMassA + velInvMassB;
            if (velInvMassSum <= 0) {
                continue;
            }

            const pairRestitution = clampRestitution(state.ballRestitution);
            const apartBefore = Math.hypot(b.prevSubstepX - a.prevSubstepX, b.prevSubstepY - a.prevSubstepY) > velocityContactDistance + 1e-6;
            const isSignificant = isLoggedCollision(-relVelN, apartBefore, state.gravity > 0 && !is1D);
            applyPairImpulse(a.velocity, b.velocity, nx, ny, velInvMassA, velInvMassB, pairRestitution);
            recordCollisionImpulse(a, b, aPinned || bPinned, isSignificant);
        }
    }
}

function updatePhysics(dt, profile) {
    if (spheres.length === 0) {
        return;
    }

    const fallCap = state.boundaryMode === 'wrap' && state.gravity > 0 && !state.oneD;
    const speedCap = fallCap ? MAX_FALL_SPEED : MAX_SPHERE_SPEED;
    const fastest = Math.min(speedCap, Math.max(...spheres.map((sphere) => Math.hypot(sphere.velocity.x, sphere.velocity.y))));
    const substeps = Math.max(
        state.oneD ? PHYSICS_SUBSTEPS_1D : PHYSICS_SUBSTEPS,
        Math.ceil((2 * fastest * dt) / MAX_SUBSTEP_APPROACH)
    );
    const subDt = dt / substeps;
    for (let substep = 0; substep < substeps; substep++) {
        const positionIterations = state.oneD ? COLLISION_SOLVER_POSITION_ITERATIONS_1D : COLLISION_SOLVER_POSITION_ITERATIONS;
        const velocityIterations = state.oneD ? COLLISION_SOLVER_VELOCITY_ITERATIONS_1D : COLLISION_SOLVER_VELOCITY_ITERATIONS;

        for (const sphere of spheres) {
            sphere.prevSubstepX = sphere.position.x;
            sphere.integratedSubstepX = sphere.position.x;
            sphere.prevSubstepY = sphere.position.y;
            sphere.integratedSubstepY = sphere.position.y;
        }

        for (const sphere of spheres) {
            if (sphere === state.selectedSphere) {
                sphere.velocity.set(0, 0, 0);
            }
            if (isPinnedSphere(sphere)) {
                continue;
            }

            const speed = Math.hypot(sphere.velocity.x, sphere.velocity.y);
            if (speed > speedCap) {
                sphere.velocity.x *= speedCap / speed;
                sphere.velocity.y *= speedCap / speed;
            }
            integrateSphere(sphere, subDt);
            constrainSphereToView(sphere, profile);
            sphere.integratedSubstepX = sphere.position.x;
            sphere.integratedSubstepY = sphere.position.y;

            const linearDrag = Math.exp(-profile.airDrag * subDt);
            sphere.velocity.x *= linearDrag;
            sphere.velocity.y *= linearDrag;
        }

        // Position solver iterations to prevent visible overlap.
        for (let iter = 0; iter < positionIterations; iter++) {
            resolveSphereCollisions(false);
            for (const sphere of spheres) {
                if (!isPinnedSphere(sphere)) {
                    constrainSphereToView(sphere, profile);
                }
            }
        }
        if (state.oneD && state.boundaryMode === 'walls') {
            stabilizeOneDWallPacking();
        }

        // Iterative velocity solver improves simultaneous-contact chains.
        beginSubstepCollisions();
        for (let iter = 0; iter < velocityIterations; iter++) {
            resolveSphereCollisions(true);
            for (const sphere of spheres) {
                if (!isPinnedSphere(sphere)) {
                    constrainSphereToView(sphere, profile);
                }
            }
        }
        finishSubstepCollisions(clampRestitution(state.ballRestitution));
        if (state.oneD && state.boundaryMode === 'walls') {
            stabilizeOneDWallPacking();
        }
    }

    for (const sphere of spheres) {
        if (isPinnedSphere(sphere)) {
            continue;
        }
        sphere.group.rotation.z -= (sphere.velocity.x / SPHERE_RADIUS) * dt;
        sphere.group.rotation.x += (sphere.velocity.y / SPHERE_RADIUS) * dt;
        sphere.group.position.set(sphere.position.x, sphere.position.y, PLANE_Z);
    }
}

function updateGlow(dt) {
    for (const sphere of spheres) {
        // Shadows only make sense on the plain table; over live video they look wrong.
        sphere.shadow.visible = !state.running;
        const target = sphere.contactCount > 0 ? 3.0 : 1.0;
        const rate = sphere.contactCount > 0 ? 12.0 : 4.0;
        const alpha = 1 - Math.exp(-rate * dt);
        sphere.material.emissiveIntensity += (target - sphere.material.emissiveIntensity) * alpha;
    }
}

function detectHands(now) {
    if (!state.running || !state.handLandmarker || ui.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        return;
    }
    const currentVideoTime = ui.video.currentTime;
    if (currentVideoTime === state.lastVideoTime || now < state.nextHandDetectAt) {
        return;
    }
    state.lastVideoTime = currentVideoTime;
    state.handsUpdated = true;
    // Time tip velocities by the video frame time, not the render frame time.
    state.tipTimeMs = currentVideoTime * 1000;
    try {
        const result = state.handLandmarker.detectForVideo(ui.video, nextDetectTimestamp(now));
        const hands = extractReliableHands(result);
        state.lastHandIds = assignHandIds(hands);
        state.lastHands = hands;
        state.nextHandDetectAt = now + (hands.length > 0 ? 0 : HAND_TRACKING_IDLE_INTERVAL_MS);
    } catch (error) {
        state.lastHands = [];
        state.lastHandIds = [];
        state.nextHandDetectAt = now + HAND_TRACKING_IDLE_INTERVAL_MS;
        if (now >= state.nextTrackingErrorReportAt) {
            state.nextTrackingErrorReportAt = now + 2000;
            const message = error && error.message ? error.message : String(error);
            console.error('Hand tracking frame failed:', error);
            setStatus(`Tracking hiccup: ${message}. Continuing...`, true);
        }
    }
}

// The loop always runs so presets and launched balls work without the camera.
function step(now) {
    requestAnimationFrame(step);
    syncStartCard();

    if (document.hidden) {
        state.lastFrameTime = 0;
        return;
    }

    currentFrameId += 1;

    if (!state.lastFrameTime) {
        state.lastFrameTime = now;
        return;
    }
    const dt = Math.min((now - state.lastFrameTime) / 1000, 1 / 20);
    state.lastFrameTime = now;
    const instantFps = 1 / Math.max(dt, 0.0001);
    state.fps = state.fps ? (state.fps * 0.9) + (instantFps * 0.1) : instantFps;

    state.handsUpdated = false;
    detectHands(now);
    updateCoverTransform();
    if (state.handsUpdated || state.tipsDirty) {
        state.trackedTips = collectTrackedTips(state.handsUpdated);
        state.tipsDirty = false;
    }
    state.handsCount = state.lastHands.length;
    state.tipCount = state.trackedTips.length;

    const profile = getInteractionProfile();
    let simDt = 0;
    if (!state.paused) {
        simDt = dt * state.timeScale;
    } else if (state.pendingStep) {
        simDt = FIXED_STEP_SECONDS;
        state.pendingStep = false;
    }

    if (simDt > 0) {
        state.contactsCount = state.paused ? 0 : applyTipForces(dt, simDt, profile);
        updatePhysics(simDt, profile);
    } else {
        state.contactsCount = 0;
    }
    updateGlow(dt);
    updateOverlays(simDt > 0);
    drawTrackedTips();
    if (updateMetrics(now) || (state.paused && simDt > 0)) {
        renderDataPanel();
    }
    renderer.render(scene, camera3d);
}

// --- Data panel: velocity, momentum and kinetic energy (screen convention: +x right, +y up). ---
// Values sit in aligned, right-justified columns; 2D splits each vector into x and y columns.

const MINUS_SIGN = '\u2212';

function formatNumber(value, decimals = 2) {
    const rounded = roundToDecimals(value, decimals);
    if (rounded === 0) {
        return (0).toFixed(decimals);
    }
    return `${rounded < 0 ? MINUS_SIGN : ''}${Math.abs(rounded).toFixed(decimals)}`;
}

function formatPercentChange(value) {
    const rounded = Math.round(value);
    if (rounded === 0) {
        return '0%';
    }
    return `${rounded > 0 ? '+' : MINUS_SIGN}${Math.abs(rounded)}%`;
}

function getBallLabel(sphere) {
    const index = spheres.indexOf(sphere);
    return index >= 0 ? `Ball ${index + 1}` : 'Removed ball';
}

function describeRestitution(e) {
    if (e >= 0.995) {
        return 'Elastic (e = 1)';
    }
    if (e <= 0.005) {
        return 'Perfectly inelastic (e = 0)';
    }
    return `Inelastic (e = ${e.toFixed(2)})`;
}

const DATA_RULE = '<span class="data-rule" aria-hidden="true"></span>';

function dataCell(text, className = '') {
    return `<span class="data-cell${className ? ` ${className}` : ''}">${text}</span>`;
}

// Momentum columns for one vector: one column in 1D, x and y in 2D.
function vectorCells(x, y, className = '') {
    return state.oneD
        ? dataCell(formatNumber(x), className)
        : dataCell(formatNumber(x), className) + dataCell(formatNumber(y), className);
}

function buildBallTableHtml() {
    const xSign = screenXSign();
    const is2D = !state.oneD;
    let html = '';
    if (is2D) {
        html += dataCell('', 'data-group') +
            dataCell('Velocity <em>m/s</em>', 'data-group data-span-2') +
            dataCell('Momentum <em>kg&middot;m/s</em>', 'data-group data-span-2') +
            dataCell('KE', 'data-group');
        html += dataCell('Ball', 'data-head data-label') +
            dataCell('x', 'data-head') + dataCell('y', 'data-head') +
            dataCell('x', 'data-head') + dataCell('y', 'data-head') +
            dataCell('J', 'data-head');
    } else {
        html += dataCell('Ball', 'data-head data-label') +
            dataCell('v <em>m/s</em>', 'data-head') +
            dataCell('p <em>kg&middot;m/s</em>', 'data-head') +
            dataCell('KE <em>J</em>', 'data-head');
    }
    html += DATA_RULE;

    let totalPx = 0;
    let totalPy = 0;
    let totalKe = 0;
    spheres.forEach((sphere, index) => {
        const mass = clampSphereMass(sphere.mass);
        const vx = sphere.velocity.x * xSign;
        const vy = is2D ? sphere.velocity.y : 0;
        const ke = 0.5 * mass * ((vx * vx) + (vy * vy));
        totalPx += mass * vx;
        totalPy += mass * vy;
        totalKe += ke;
        const dot = `<i class="data-dot" style="background:${toCssHexColor(sphere.colorHex)}"></i>`;
        html += dataCell(`${dot}${index + 1}`, 'data-label') +
            vectorCells(vx, vy) +
            vectorCells(mass * vx, mass * vy) +
            dataCell(ke.toFixed(2));
    });

    const velocityGap = is2D ? dataCell('', 'data-total') + dataCell('', 'data-total') : dataCell('', 'data-total');
    html += DATA_RULE;
    html += dataCell('Total', 'data-label data-total') +
        velocityGap +
        vectorCells(totalPx, totalPy, 'data-total') +
        dataCell(totalKe.toFixed(2), 'data-total');

    return `<div class="data-grid ${is2D ? 'is-2d' : 'is-1d'}">${html}</div>`;
}

function buildCollisionHtml(event) {
    const xSign = screenXSign();
    const is2D = !state.oneD;
    const totals = (key) => event.balls.reduce((sum, ball) => {
        const v = ball[key];
        sum.x += ball.mass * v.x * xSign;
        sum.y += ball.mass * v.y;
        sum.ke += 0.5 * ball.mass * ((v.x * v.x) + (v.y * v.y));
        return sum;
    }, { x: 0, y: 0, ke: 0 });
    const before = totals('before');
    const after = totals('after');
    const keChange = before.ke > 1e-9 ? ((after.ke - before.ke) / before.ke) * 100 : 0;
    const ballNames = event.balls.map((ball) => getBallLabel(ball.sphere)).join(' &harr; ');

    let html = dataCell('', 'data-head data-label');
    html += is2D
        ? dataCell('p<sub>x</sub>', 'data-head') + dataCell('p<sub>y</sub>', 'data-head')
        : dataCell('p <em>kg&middot;m/s</em>', 'data-head');
    html += dataCell(is2D ? 'KE' : 'KE <em>J</em>', 'data-head');
    html += DATA_RULE;
    html += dataCell('Before', 'data-label') + vectorCells(before.x, before.y) + dataCell(before.ke.toFixed(2));
    html += dataCell('After', 'data-label') + vectorCells(after.x, after.y) + dataCell(after.ke.toFixed(2));

    return `
        <div class="data-collision">
            <div class="data-title">Last collision <span>${ballNames}</span></div>
            <div class="data-grid data-collision-grid ${is2D ? 'is-2d' : 'is-1d'}">${html}</div>
            <div class="data-verdict">${describeRestitution(event.restitution)}<span>KE change ${formatPercentChange(keChange)}</span></div>
        </div>`;
}

let lastDataPanelHtml = '';

function renderDataPanel(force = false) {
    if (!state.showData) {
        return;
    }
    let html;
    if (spheres.length === 0) {
        html = '<div class="data-empty">Add a ball or pick a preset to see its data.</div>';
    } else {
        html = buildBallTableHtml();
        html += state.lastCollision
            ? buildCollisionHtml(state.lastCollision)
            : '<div class="data-empty">No ball&ndash;ball collision yet.</div>';
    }
    if (force || lastDataPanelHtml !== html) {
        lastDataPanelHtml = html;
        ui.dataPanel.innerHTML = html;
        positionDataPanel();
    }
}

// --- Playback, display and physics settings ---

function setPaused(paused) {
    state.paused = paused;
    state.pendingStep = false;
    ui.pauseBtn.querySelector('.icon-pause').style.display = paused ? 'none' : '';
    ui.pauseBtn.querySelector('.icon-play').style.display = paused ? '' : 'none';
    ui.pauseBtn.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    ui.pauseBtn.setAttribute('data-tooltip', paused ? 'Play' : 'Pause');
    ui.stepBtn.disabled = !paused;
    ui.stage.classList.toggle('is-paused', paused);
    if (paused) {
        clearAllGripStates(false);
        activeContacts.clear();
        for (const sphere of spheres) {
            sphere.contactCount = 0;
        }
        state.statusBeforePause = { message: state.statusMessage, isError: state.statusIsError };
        setStatus('Paused. Use the step button to advance one frame.');
    } else {
        const previous = state.statusBeforePause;
        state.statusBeforePause = null;
        if (previous) {
            setStatus(previous.message, previous.isError);
        } else {
            setStatus('Running.');
        }
    }
}

const physicsSteppers = {};

function buildPhysicsSteppers() {
    physicsSteppers.ballRestitution = createStepper({
        labelText: 'Ball\u2013ball e',
        min: MIN_RESTITUTION,
        max: MAX_RESTITUTION,
        step: 0.05,
        decimals: 2,
        value: state.ballRestitution,
        ariaLabel: 'coefficient of restitution between balls',
        tooltip: 'e is the coefficient of restitution: 1 is elastic, 0 is perfectly inelastic',
        onChange: (next) => {
            state.ballRestitution = next;
        }
    });
    physicsSteppers.wallRestitution = createStepper({
        labelText: 'Wall e',
        min: MIN_RESTITUTION,
        max: MAX_RESTITUTION,
        step: 0.05,
        decimals: 2,
        value: state.wallRestitution,
        ariaLabel: 'coefficient of restitution with the walls',
        tooltip: 'e is the coefficient of restitution: 1 is elastic, 0 is perfectly inelastic',
        onChange: (next) => {
            state.wallRestitution = next;
        }
    });
    physicsSteppers.gravity = createStepper({
        labelText: 'Gravity',
        unitText: 'm/s\u00B2',
        min: 0,
        max: MAX_GRAVITY,
        step: 0.1,
        decimals: 2,
        value: state.gravity,
        ariaLabel: 'gravitational field strength',
        onChange: (next) => {
            state.gravity = next;
        }
    });
    physicsSteppers.airDrag = createStepper({
        labelText: 'Air drag',
        unitText: '1/s',
        min: 0,
        max: MAX_AIR_DRAG,
        step: 0.01,
        decimals: 2,
        value: state.airDrag,
        ariaLabel: 'air drag',
        onChange: (next) => {
            state.airDrag = next;
        }
    });
    ui.physicsStepperGrid.append(
        physicsSteppers.ballRestitution.element,
        physicsSteppers.wallRestitution.element,
        physicsSteppers.gravity.element,
        physicsSteppers.airDrag.element
    );
}

function setBallRestitution(value) {
    state.ballRestitution = clampRestitution(value);
    physicsSteppers.ballRestitution.setValue(state.ballRestitution);
}

function setWallRestitution(value) {
    state.wallRestitution = clampRestitution(value);
    physicsSteppers.wallRestitution.setValue(state.wallRestitution);
}

function setGravity(value) {
    state.gravity = Math.max(0, Math.min(MAX_GRAVITY, value));
    physicsSteppers.gravity.setValue(state.gravity);
}

function setAirDrag(value) {
    state.airDrag = Math.max(0, Math.min(MAX_AIR_DRAG, value));
    physicsSteppers.airDrag.setValue(state.airDrag);
}

function updateOneDDependentUI() {
    physicsSteppers.gravity.setDisabled(state.oneD);
    physicsSteppers.gravity.element.title = state.oneD ? 'Gravity is off in 1D mode because the balls move horizontally only' : '';
    renderBallControls();
    updateAddBtnState();
    renderDataPanel(true);
}

// The view has just been turned from mirrored to not, or back. Turning the balls' world the same way
// leaves each one where it was on the screen, still moving the same way.
function flipWorldX() {
    for (const sphere of spheres) {
        sphere.spawnPosition.x *= -1;
        sphere.velocity.x *= -1;
        placeSphere(sphere, -sphere.position.x, sphere.position.y);
    }
    velocityBeforeSelection.x *= -1;
    for (const ball of state.lastCollision?.balls ?? []) {
        ball.before = { x: -ball.before.x, y: ball.before.y };
        ball.after = { x: -ball.after.x, y: ball.after.y };
    }
    clearAllTrails();
    clearHandInteractionState();
}

// Rear cameras are not mirrored; front cameras are shown mirror-image like a mirror.
function updateMirrorForStream(stream) {
    const track = stream ? stream.getVideoTracks()[0] : null;
    let isRearCamera = false;
    if (track) {
        const settings = typeof track.getSettings === 'function' ? track.getSettings() : {};
        isRearCamera = settings.facingMode === 'environment' ||
            /\b(back|rear|environment)\b/i.test(track.label || '');
    }
    if (state.mirrored === isRearCamera) {
        state.mirrored = !isRearCamera;
        flipWorldX();
    }
    ui.stage.classList.toggle('no-mirror', isRearCamera);
    renderDataPanel(true);
}

// Raycaster for mouse/touch selection
const raycaster = new THREE.Raycaster();
const mouseVector = new THREE.Vector2();

function handleStageClick(event) {
    if (spheres.length === 0) return;
    // A second finger makes it a pinch, not a tap.
    if (!event.isPrimary) return;
    if (ui.selectionOverlay.style.display !== 'none') return;
    if (
        event.target !== ui.video &&
        event.target !== ui.canvas &&
        event.target !== ui.tipCanvas
    ) {
        return;
    }

    const rect = ui.canvas.getBoundingClientRect();
    let clientX, clientY;
    if (event.touches && event.touches.length > 0) {
        clientX = event.touches[0].clientX;
        clientY = event.touches[0].clientY;
    } else {
        clientX = event.clientX;
        clientY = event.clientY;
    }

    const normalizedX = (clientX - rect.left) / rect.width;
    const normalizedY = (clientY - rect.top) / rect.height;
    if (normalizedX < 0 || normalizedX > 1 || normalizedY < 0 || normalizedY > 1) {
        return;
    }

    // The stage is mirrored in CSS (`scaleX(-1)`) for front cameras, so pointer x must be mirrored too.
    mouseVector.x = (state.mirrored ? (1 - normalizedX) : normalizedX) * 2 - 1;
    mouseVector.y = -(normalizedY * 2 - 1);

    raycaster.setFromCamera(mouseVector, camera3d);

    // Check intersection with spheres
    const meshes = spheres.map(s => s.group.children[0]);
    const intersects = raycaster.intersectObjects(meshes);

    if (intersects.length > 0) {
        const hitMesh = intersects[0].object;
        const hitSphere = spheres.find(s => s.group.children[0] === hitMesh);

        if (hitSphere) {
            // Stop the follow-up mousedown from moving focus off the dialog's Cancel button.
            event.preventDefault();
            selectSphere(hitSphere);
        }
    } else {
        deselectSphere();
    }
}

let focusBeforeSelection = null;
// The velocity a selected ball had, given back if it is not removed.
const velocityBeforeSelection = new THREE.Vector3();

function selectSphere(sphere) {
    focusBeforeSelection = document.activeElement;
    state.selectedSphere = sphere;
    velocityBeforeSelection.copy(sphere.velocity);
    sphere.velocity.set(0, 0, 0);
    // A ball picked in the view also opens in the ball settings.
    if (state.editedSphere !== sphere) {
        state.editedSphere = sphere;
        renderBallControls();
    }
    ui.selectionOverlay.style.display = 'flex';
    ui.cancelTargetBtn.focus();
}

function deselectSphere() {
    const wasOpen = ui.selectionOverlay.style.display !== 'none';
    state.selectedSphere = null;
    ui.selectionOverlay.style.display = 'none';
    if (wasOpen && focusBeforeSelection && document.contains(focusBeforeSelection) &&
        typeof focusBeforeSelection.focus === 'function') {
        focusBeforeSelection.focus();
    }
    focusBeforeSelection = null;
}

function cancelSelection() {
    const sphere = state.selectedSphere;
    if (sphere) {
        sphere.velocity.set(velocityBeforeSelection.x, state.oneD ? 0 : velocityBeforeSelection.y, 0);
    }
    deselectSphere();
}

function handleSelectionOverlayKeydown(event) {
    if (event.key === 'Escape') {
        event.preventDefault();
        cancelSelection();
        return;
    }
    if (event.key === 'Tab') {
        const first = ui.removeTargetBtn;
        const last = ui.cancelTargetBtn;
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
}

function disposeSphere(sphere) {
    clearGripReferencesToSphere(sphere);
    scene.remove(sphere.group, sphere.trailMesh);
    sphere.material.dispose();
    sphere.trailMesh.geometry.dispose();
    sphere.trailMesh.material.dispose();
    if (state.lastCollision && state.lastCollision.balls.some((ball) => ball.sphere === sphere)) {
        state.lastCollision = null;
    }
}

function removeSphere(target) {
    if (!target) {
        return;
    }
    disposeSphere(target);
    const idx = spheres.indexOf(target);
    if (idx > -1) {
        spheres.splice(idx, 1);
    }
    if (state.editedSphere === target) {
        state.editedSphere = spheres[Math.min(Math.max(idx, 0), spheres.length - 1)] || null;
    }
    if (target === state.selectedSphere) {
        deselectSphere();
    }
    renderBallControls();
    updateAddBtnState();
    renderDataPanel(true);
    setStatus('Ball removed.');
}

function removeAllSpheres() {
    deselectSphere();
    for (const sphere of spheres) {
        disposeSphere(sphere);
    }
    spheres.length = 0;
    state.editedSphere = null;
    state.lastCollision = null;
    renderBallControls();
    clearHandInteractionState();
    updateAddBtnState();
    renderDataPanel(true);
}

function nextDetectTimestamp(now) {
    state.lastDetectTimestamp = Math.max(now, state.lastDetectTimestamp + 1);
    return state.lastDetectTimestamp;
}

// Waits until the camera has a frame, so the tracker has something to warm up on.
function waitForVideoFrame() {
    if (ui.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        return Promise.resolve();
    }
    return new Promise((resolve) => {
        ui.video.addEventListener('loadeddata', resolve, { once: true });
        setTimeout(resolve, 3000);
    });
}

// Tracking runs on the GPU where it can: on the CPU each frame's detection takes longer than a
// 60 fps frame, which makes the whole view stutter. The first GPU detection compiles shaders and
// can block for a few seconds, so it runs once here, behind the loading status, not mid-session.
async function createHandLandmarker() {
    await ensureHandTrackingDeps();
    const vision = await filesetResolverCtor.forVisionTasks(
        mediapipeWasmBaseUrl
    );
    const create = (delegate) => handLandmarkerCtor.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: LOCAL_MODEL_PATH,
            delegate
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: HAND_MIN_DETECTION_CONFIDENCE,
        minHandPresenceConfidence: HAND_MIN_PRESENCE_CONFIDENCE,
        minTrackingConfidence: HAND_MIN_TRACKING_CONFIDENCE
    });
    const warmUp = async (landmarker) => {
        await waitForVideoFrame();
        // Let the status paint before the blocking first detection (a hidden tab paints nothing).
        await new Promise((resolve) => {
            requestAnimationFrame(() => setTimeout(resolve, 0));
            setTimeout(resolve, 100);
        });
        if (ui.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            landmarker.detectForVideo(ui.video, nextDetectTimestamp(performance.now()));
        }
    };

    let gpu = null;
    try {
        gpu = await create('GPU');
        await warmUp(gpu);
        console.info('[Collision Lab] Hand tracking runs on the GPU.');
        return gpu;
    } catch (error) {
        console.warn('[Collision Lab] GPU hand tracking unavailable; using the CPU.', error);
        try { gpu?.close(); } catch { /* already gone */ }
    }
    const cpu = await create('CPU');
    await warmUp(cpu);
    console.info('[Collision Lab] Hand tracking runs on the CPU.');
    return cpu;
}

async function populateCameraList() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        if (videoDevices.length <= 1) {
            const activeDeviceId = getActiveStreamDeviceId();
            if (activeDeviceId) {
                savePreferredCameraId(activeDeviceId);
            }
            return;
        }
        ui.cameraSelect.innerHTML = '';
        videoDevices.forEach((device, index) => {
            const option = document.createElement('option');
            option.value = device.deviceId;
            option.textContent = device.label || `Camera ${index + 1}`;
            ui.cameraSelect.appendChild(option);
        });

        // Prefer active stream device, otherwise remembered preference.
        const activeDeviceId = getActiveStreamDeviceId();
        if (hasCameraOption(activeDeviceId)) {
            ui.cameraSelect.value = activeDeviceId;
            savePreferredCameraId(activeDeviceId);
        } else {
            const preferredDeviceId = loadPreferredCameraId();
            if (hasCameraOption(preferredDeviceId)) {
                ui.cameraSelect.value = preferredDeviceId;
            }
        }

        ui.cameraSelect.disabled = false;
    } catch (error) {
        console.warn('Could not enumerate cameras:', error);
    }
}

async function switchCamera(deviceId) {
    if (!deviceId) {
        return;
    }
    const previousStream = state.stream;
    const previousTrack = previousStream ? previousStream.getVideoTracks()[0] : null;
    const previousSettings = previousTrack ? previousTrack.getSettings() : null;
    const previousDeviceId = previousSettings && previousSettings.deviceId ? previousSettings.deviceId : null;
    let nextStream = null;
    ui.cameraSelect.disabled = true;
    setStatus('Switching camera...');
    try {
        nextStream = await navigator.mediaDevices.getUserMedia({
            video: buildVideoConstraints(deviceId),
            audio: false
        });
        if (!state.running) {
            // The camera was stopped while the new one was opening.
            nextStream.getTracks().forEach((track) => track.stop());
            return;
        }
        ui.video.srcObject = nextStream;
        await ui.video.play();
        if (!state.running) {
            nextStream.getTracks().forEach((track) => track.stop());
            ui.video.srcObject = null;
            return;
        }
        state.stream = nextStream;
        watchForCameraLoss(nextStream);
        state.lastVideoTime = -1;
        state.lastDrawVideoTime = -1;
        state.nextHandDetectAt = 0;
        state.tipOverlayVisible = false;
        state.tipsDirty = true;
        state.prevHandPalms = [];
        tipHistory.clear();
        activeContacts.clear();
        updateMirrorForStream(nextStream);

        if (previousStream && previousStream !== nextStream) {
            previousStream.getTracks().forEach((track) => track.stop());
        }

        if (hasCameraOption(deviceId)) {
            ui.cameraSelect.value = deviceId;
        }
        const activeDeviceId = getActiveStreamDeviceId(nextStream);
        savePreferredCameraId(activeDeviceId || deviceId);
        setStatus('Camera switched.');
    } catch (error) {
        const message = error && error.message ? error.message : String(error);
        const name = error && error.name ? error.name : '';
        console.error('Camera switch failed:', error);
        if (nextStream) {
            nextStream.getTracks().forEach((track) => track.stop());
        }
        if (!state.running) {
            return;
        }

        const hasLivePreviousStream =
            previousStream && previousStream.getTracks().some((track) => track.readyState === 'live');

        if (hasLivePreviousStream) {
            state.stream = previousStream;
            if (ui.video.srcObject !== previousStream) {
                ui.video.srcObject = previousStream;
            }
            try {
                await ui.video.play();
            } catch (resumeError) {
                console.warn('Could not resume previous camera stream:', resumeError);
            }

            if (hasCameraOption(previousDeviceId)) {
                ui.cameraSelect.value = previousDeviceId;
            }
            if (previousDeviceId) {
                savePreferredCameraId(previousDeviceId);
            }

            setStatus(`Could not switch camera: ${message}. Keeping current camera.`, true);
        } else {
            state.stream = null;
            if (name === 'NotFoundError' || name === 'OverconstrainedError') {
                savePreferredCameraId('');
            }
            setStatus(`Could not switch camera: ${message}`, true);
        }
    } finally {
        ui.cameraSelect.disabled = !state.running || ui.cameraSelect.options.length <= 1;
    }
}

function setStreamTracksEnabled(enabled) {
    if (!state.stream) {
        return;
    }
    const tracks = state.stream.getVideoTracks();
    for (let i = 0; i < tracks.length; i++) {
        tracks[i].enabled = enabled;
    }
}

let statusBeforeHidden = null;

function handleVisibilityChange() {
    if (!state.running) {
        return;
    }

    if (document.hidden) {
        setStreamTracksEnabled(false);
        state.lastFrameTime = 0;
        state.lastDrawVideoTime = -1;
        state.nextHandDetectAt = 0;
        if (!statusBeforeHidden) {
            statusBeforeHidden = { message: state.statusMessage, isError: state.statusIsError };
        }
        setStatus('Paused in background to save battery.');
        return;
    }

    setStreamTracksEnabled(true);
    state.lastFrameTime = performance.now();
    state.lastVideoTime = -1;
    state.lastDrawVideoTime = -1;
    state.nextHandDetectAt = 0;
    if (ui.video.paused) {
        void ui.video.play().catch((error) => {
            console.warn('Could not resume camera playback after background pause:', error);
        });
    }
    const previous = statusBeforeHidden;
    statusBeforeHidden = null;
    if (previous) {
        setStatus(previous.message, previous.isError);
    } else {
        setStatus('Ready.');
    }
}

async function startCameraAndTracking() {
    if (state.running) {
        return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraCardState('unsupported');
        setStatus('getUserMedia is not available in this browser.', true);
        return;
    }

    if (!window.isSecureContext && !isLocalLoopbackHost()) {
        setCameraCardState('unsupported');
        setStatus(`Camera access requires HTTPS or localhost. Current URL: ${window.location.origin}`, true);
        return;
    }

    ui.startBtn.disabled = true;
    ui.startCardBtn.disabled = true;
    setCameraCardState('starting');
    setStatus('Requesting camera permission...');

    try {
        const hasLiveStream = state.stream && state.stream.getTracks().some((track) => track.readyState === 'live');
        if (!hasLiveStream) {
            let nextStream = null;
            const preferredCameraId = loadPreferredCameraId();

            if (preferredCameraId) {
                try {
                    nextStream = await navigator.mediaDevices.getUserMedia({
                        video: buildVideoConstraints(preferredCameraId),
                        audio: false
                    });
                } catch (preferredError) {
                    const preferredName = preferredError && preferredError.name ? preferredError.name : 'Error';
                    console.warn(
                        `Preferred camera unavailable (${preferredName}). Falling back to default camera.`,
                        preferredError
                    );
                    if (preferredName === 'NotFoundError' || preferredName === 'OverconstrainedError') {
                        savePreferredCameraId('');
                    }
                }
            }

            if (!nextStream) {
                nextStream = await navigator.mediaDevices.getUserMedia({
                    video: buildVideoConstraints(),
                    audio: false
                });
            }

            state.stream = nextStream;
            watchForCameraLoss(nextStream);
        }

        if (ui.video.srcObject !== state.stream) {
            ui.video.srcObject = state.stream;
        }
        await ui.video.play();
        await populateCameraList();
        updateMirrorForStream(state.stream);
        const activeDeviceId = getActiveStreamDeviceId();
        if (activeDeviceId) {
            savePreferredCameraId(activeDeviceId);
        }
    } catch (error) {
        if (state.stream && state.stream.getTracks().every((track) => track.readyState !== 'live')) {
            state.stream = null;
        }
        ui.startBtn.disabled = false;
        ui.startCardBtn.disabled = false;
        updateStartButtonState();
        const name = error && error.name ? error.name : 'Error';
        const message = error && error.message ? error.message : String(error);
        console.error('Camera/tracking startup failed:', error);
        setCameraCardState(cameraErrorCardState(name));

        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            setStatus('Camera access is blocked. Allow it in your browser’s settings, then press Start camera.');
        } else {
            setStatus(`Could not access camera (${name}): ${message}`, true);
        }
        return;
    }

    setStatus('Preparing hand tracking...');

    try {
        // The tracker outlives a camera stop, so restarting skips its slow first detection.
        state.handLandmarker ??= await createHandLandmarker();
    } catch (error) {
        ui.startBtn.disabled = false;
        ui.startCardBtn.disabled = false;
        updateStartButtonState();
        const name = error && error.name ? error.name : 'Error';
        const message = error && error.message ? error.message : String(error);
        console.error('Hand tracker load failed:', error);
        setCameraCardState('tracker');
        // Without tracking the picture has no use, and nothing on the page could turn the camera off.
        state.stream.getTracks().forEach((track) => track.stop());
        state.stream = null;
        ui.video.srcObject = null;
        setStatus(`Hand tracking didn’t load (${name}): ${message}. Press Start camera to retry.`, true);
        return;
    }

    resizeStage();
    state.running = true;
    state.lastVideoTime = -1;
    state.nextHandDetectAt = 0;
    state.lastHudUpdateAt = 0;
    state.tipsDirty = true;
    state.prevHandPalms = [];
    if (spheres.length === 0) {
        addSphere();
    }
    updateAddBtnState();
    ui.startBtn.disabled = false;
    ui.startCardBtn.disabled = false;
    setCameraCardState('idle');
    updateStartButtonState();
    if (document.hidden) {
        setStreamTracksEnabled(false);
        setStatus('Paused in background to save battery.');
    } else {
        setStatus('Ready.');
    }
}

// The camera was unplugged, or the browser or another app took it away.
function watchForCameraLoss(stream) {
    stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (state.running && state.stream === stream) {
            stopCameraAndTracking();
            setStatus('The camera was disconnected. The balls keep running without hand tracking.', true);
        }
    });
}

// Stopping the camera keeps the balls and their settings; the simulation keeps running.
function stopCameraAndTracking() {
    state.running = false;
    state.fps = 0;
    state.lastVideoTime = -1;
    state.lastDrawVideoTime = -1;
    state.nextHandDetectAt = 0;
    state.lastHudUpdateAt = 0;
    state.tipOverlayVisible = false;
    state.lastHands = [];
    state.lastHandIds = [];
    state.prevHandPalms = [];
    state.handsCount = 0;
    state.tipCount = 0;
    state.contactsCount = 0;
    state.trackedTips = [];
    state.nextTrackingErrorReportAt = 0;
    clearAllGripStates(false);
    clearHandInteractionState();
    for (const sphere of spheres) {
        sphere.contactCount = 0;
    }

    if (state.stream) {
        state.stream.getTracks().forEach((track) => track.stop());
        state.stream = null;
    }
    ui.video.srcObject = null;
    ui.cameraSelect.innerHTML = '<option value="">Default</option>';
    ui.cameraSelect.disabled = true;

    if (tipCtx) {
        tipCtx.clearRect(0, 0, ui.tipCanvas.width, ui.tipCanvas.height);
    }
    updateStartButtonState();
    setStatus('Camera stopped. The balls keep running without hand tracking.');
}

async function handleStartStopClick() {
    if (state.running) {
        stopCameraAndTracking();
        return;
    }
    await startCameraAndTracking();
}

ui.startBtn.addEventListener('click', handleStartStopClick);
ui.addBtn.addEventListener('click', addSphere);
ui.resetBtn.addEventListener('click', resetAll);
ui.pauseBtn.addEventListener('click', () => setPaused(!state.paused));
ui.stepBtn.addEventListener('click', () => {
    if (state.paused) {
        state.pendingStep = true;
    }
});
ui.speedSelect.addEventListener('change', () => {
    const nextValue = Number(ui.speedSelect.value);
    state.timeScale = Number.isFinite(nextValue) && nextValue > 0 ? nextValue : 1;
    setStatus(state.timeScale === 1 ? 'Normal speed.' : `Slow motion: ${state.timeScale}\u00D7 speed.`);
});
for (const presetBtn of document.querySelectorAll('[data-preset]')) {
    presetBtn.addEventListener('click', () => applyPreset(presetBtn.dataset.preset));
}
ui.dataToggle.addEventListener('change', () => {
    state.showData = ui.dataToggle.checked;
    ui.dataPanel.hidden = !state.showData;
    dataPanelAt = null;
    positionDataPanel();
    syncDataPanelDock();
    renderDataPanel(true);
});
ui.trailsToggle.addEventListener('change', () => {
    state.showTrails = ui.trailsToggle.checked;
    clearAllTrails();
    updateOverlays(false);
});
ui.arrowsToggle.addEventListener('change', () => {
    state.showArrows = ui.arrowsToggle.checked;
    updateOverlays(false);
});
ui.controlsToggle.addEventListener('click', toggleControls);
ui.startCardBtn.addEventListener('click', startCameraAndTracking);
ui.addCardBtn.addEventListener('click', addSphere);
ui.trackingToggle.addEventListener('change', () => {
    state.showTracking = ui.trackingToggle.checked;
    renderHudInfo(true);
});

function setPresetsMenuOpen(open) {
    ui.presetsMenu.hidden = !open;
    ui.presetsBtn.setAttribute('aria-expanded', String(open));
    if (open) {
        const first = ui.presetsMenu.querySelector('button');
        if (first) first.focus({ preventScroll: true });
    }
}
ui.presetsBtn.addEventListener('click', () => setPresetsMenuOpen(ui.presetsMenu.hidden));
ui.presetsMenu.addEventListener('click', (event) => {
    if (event.target.closest('[data-preset]')) {
        setPresetsMenuOpen(false);
        ui.presetsBtn.focus({ preventScroll: true });
    }
});
ui.presetsMenu.addEventListener('keydown', (event) => {
    const items = [...ui.presetsMenu.querySelectorAll('button')];
    const index = items.indexOf(document.activeElement);
    if (event.key === 'Escape') {
        event.preventDefault();
        setPresetsMenuOpen(false);
        ui.presetsBtn.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const next = (index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
        items[next].focus();
    } else if (event.key === 'Tab') {
        // Tab leaves the menu, as in any menu, from the button it belongs to.
        ui.presetsBtn.focus({ preventScroll: true });
        setPresetsMenuOpen(false);
    }
});
document.addEventListener('pointerdown', (event) => {
    const inMenu = event.target instanceof Element && event.target.closest('.cl-menu-wrap');
    if (!ui.presetsMenu.hidden && !inMenu) {
        setPresetsMenuOpen(false);
    }
});
window.addEventListener('panphy:theme-change', drawMotionOverlays);
if (window.PanPhyThemeToggle) {
    window.PanPhyThemeToggle.mount(document.getElementById('theme-button'));
}
ui.controlsClose.addEventListener('click', closeControls);
ui.fullscreenBtn.addEventListener('click', toggleFullscreen);
ui.fullscreenExitBtn.addEventListener('click', toggleFullscreen);

ui.stage.addEventListener('pointerdown', handleStageClick);
ui.removeTargetBtn.addEventListener('click', () => removeSphere(state.selectedSphere));
ui.cancelTargetBtn.addEventListener('click', cancelSelection);
ui.selectionOverlay.addEventListener('keydown', handleSelectionOverlayKeydown);
ui.video.addEventListener('resize', () => {
    state.tipsDirty = true;
});


ui.cameraSelect.addEventListener('change', () => {
    if (state.running && ui.cameraSelect.value) {
        switchCamera(ui.cameraSelect.value);
    }
});
ui.wallsToggle.addEventListener('change', () => {
    state.boundaryMode = ui.wallsToggle.checked ? 'walls' : 'wrap';
    updateBoundaryModeUI();
    if (state.oneD && state.boundaryMode === 'walls') {
        stabilizeOneDWallPacking();
        syncSphereMeshes();
    }
    updateAddBtnState();
    if (state.boundaryMode === 'wrap') {
        setStatus('Walls removed. Spheres now wrap across edges.');
    } else {
        setStatus('Walls enabled. Spheres now bounce at edges.');
    }
});
ui.oneDToggle.addEventListener('change', () => {
    state.oneD = ui.oneDToggle.checked;
    if (state.oneD) {
        clearAllGripStates(false);
        // Keep each ball's 2D start height so Reset restores it after leaving 1D mode.
        for (const sphere of spheres) {
            sphere.position.y = 0;
            sphere.velocity.y = 0;
            sphere.group.position.y = 0;
        }
        if (state.boundaryMode === 'walls') {
            stabilizeOneDWallPacking();
            syncSphereMeshes();
        }
        clearAllTrails();
        // A collision in 2D cannot be shown as one line of momentum.
        state.lastCollision = null;
        setStatus('1D mode: balls move horizontally only.');
    } else {
        setStatus('2D mode restored.');
    }
    updateOneDDependentUI();
});
// --- Camera picture: brightness and contrast, set by hand or automatically ---
// Only the shown video is filtered; hand tracking reads the camera frames as they are.
// Auto samples a small copy of the frame a few times a second and eases the values:
// brightness lifts dark pictures as far as the highlights allow and only dims when they
// clip; contrast stretches the 2nd-98th percentile range around mid-grey.
const PICTURE_MIN = 50;
const PICTURE_MAX = 200;
const AUTO_PICTURE_INTERVAL_MS = 250;
const AUTO_PICTURE_EASE = 0.35;
const picture = {
    brightness: 100,
    contrast: 100,
    autoBrightness: false,
    autoContrast: false,
    autoB: 100,
    autoC: 100,
    timer: null,
    sample: null,
    sampleCtx: null
};

// Brightness, contrast and the auto switches are remembered between visits.
const PICTURE_STORAGE_KEY = 'panphy-collision-picture';

function savePictureSettings() {
    try {
        localStorage.setItem(PICTURE_STORAGE_KEY, JSON.stringify({
            brightness: picture.brightness,
            contrast: picture.contrast,
            autoBrightness: picture.autoBrightness,
            autoContrast: picture.autoContrast
        }));
    } catch (error) {
        // Ignore storage access issues (e.g. private mode restrictions).
    }
}

function loadPictureSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(PICTURE_STORAGE_KEY) || 'null');
        if (saved && typeof saved === 'object') return saved;
    } catch (error) {
        // Ignore storage access issues and bad data.
    }
    return {};
}

function clampPicture(value) {
    return Math.max(PICTURE_MIN, Math.min(PICTURE_MAX, Math.round(Number(value) || 100)));
}

// Auto ticks pass save = false; the value is saved when auto is turned off.
function setPicture(brightness, contrast, save = true) {
    picture.brightness = clampPicture(brightness);
    picture.contrast = clampPicture(contrast);
    if (save) savePictureSettings();
    ui.brightnessRange.value = String(picture.brightness);
    ui.contrastRange.value = String(picture.contrast);
    ui.brightnessValue.textContent = `${picture.brightness}%`;
    ui.contrastValue.textContent = `${picture.contrast}%`;
    ui.video.style.filter = (picture.brightness === 100 && picture.contrast === 100)
        ? ''
        : `brightness(${picture.brightness}%) contrast(${picture.contrast}%)`;
}

function samplePictureTones() {
    if (!state.running || ui.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !ui.video.videoWidth) {
        return null;
    }
    if (!picture.sample) {
        picture.sample = document.createElement('canvas');
        picture.sample.width = 64;
        picture.sample.height = 48;
        picture.sampleCtx = picture.sample.getContext('2d', { willReadFrequently: true });
    }
    const { width, height } = picture.sample;
    try {
        picture.sampleCtx.drawImage(ui.video, 0, 0, width, height);
    } catch (error) {
        return null;
    }
    const data = picture.sampleCtx.getImageData(0, 0, width, height).data;
    const hist = new Uint32Array(256);
    let count = 0;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
        const y = Math.round((0.2126 * data[i]) + (0.7152 * data[i + 1]) + (0.0722 * data[i + 2]));
        hist[y] += 1;
        sum += y;
        count += 1;
    }
    const percentile = (p) => {
        const target = p * count;
        let acc = 0;
        for (let v = 0; v < 256; v += 1) {
            acc += hist[v];
            if (acc >= target) return v / 255;
        }
        return 1;
    };
    return { mean: sum / count / 255, lo: percentile(0.02), hi: percentile(0.98), p95: percentile(0.95) };
}

function autoPictureTick() {
    const tones = samplePictureTones();
    if (!tones) return;
    let b = picture.brightness / 100;
    if (picture.autoBrightness) {
        const toMid = 0.5 / Math.max(tones.mean, 0.02);
        const toHighlights = 0.92 / Math.max(tones.p95, 0.02);
        b = Math.max(Math.min(toMid, toHighlights), Math.min(1, toHighlights));
    }
    let c = picture.contrast / 100;
    if (picture.autoContrast) {
        const hi = Math.min(1, tones.hi * b);
        const lo = Math.min(1, tones.lo * b);
        const up = hi > 0.5 ? 0.48 / (hi - 0.5) : Infinity;
        const down = lo < 0.5 ? 0.48 / (0.5 - lo) : Infinity;
        c = Math.max(1, Math.min(up, down));
    }
    const clampRaw = (v) => Math.max(PICTURE_MIN, Math.min(PICTURE_MAX, v));
    if (picture.autoBrightness) picture.autoB += (clampRaw(b * 100) - picture.autoB) * AUTO_PICTURE_EASE;
    if (picture.autoContrast) picture.autoC += (clampRaw(c * 100) - picture.autoC) * AUTO_PICTURE_EASE;
    const nextB = picture.autoBrightness ? picture.autoB : picture.brightness;
    const nextC = picture.autoContrast ? picture.autoC : picture.contrast;
    if (Math.round(nextB) !== picture.brightness || Math.round(nextC) !== picture.contrast) {
        setPicture(nextB, nextC, false);
    }
}

function updateAutoPictureUI() {
    const { autoBrightness, autoContrast } = picture;
    // Mixed when only one of the two is on.
    ui.autoPictureBtn.setAttribute('aria-pressed',
        autoBrightness && autoContrast ? 'true' : (autoBrightness || autoContrast ? 'mixed' : 'false'));
    ui.autoBrightnessToggle.checked = autoBrightness;
    ui.autoContrastToggle.checked = autoContrast;
    ui.brightnessRange.disabled = autoBrightness;
    ui.contrastRange.disabled = autoContrast;
}

// Turning auto off keeps the last value as the setting.
function setAutoPicture(autoBrightness, autoContrast) {
    picture.autoBrightness = autoBrightness;
    picture.autoContrast = autoContrast;
    picture.autoB = picture.brightness;
    picture.autoC = picture.contrast;
    savePictureSettings();
    updateAutoPictureUI();
    const running = autoBrightness || autoContrast;
    if (running && !picture.timer) {
        picture.timer = setInterval(autoPictureTick, AUTO_PICTURE_INTERVAL_MS);
        autoPictureTick();
    } else if (!running && picture.timer) {
        clearInterval(picture.timer);
        picture.timer = null;
    }
}

{
    const saved = loadPictureSettings();
    setPicture(saved.brightness ?? 100, saved.contrast ?? 100, false);
    setAutoPicture(saved.autoBrightness === true, saved.autoContrast === true);
}

ui.brightnessRange.addEventListener('input', () => setPicture(ui.brightnessRange.value, picture.contrast));
ui.contrastRange.addEventListener('input', () => setPicture(picture.brightness, ui.contrastRange.value));
ui.autoBrightnessToggle.addEventListener('change', () => {
    setAutoPicture(ui.autoBrightnessToggle.checked, picture.autoContrast);
});
ui.autoContrastToggle.addEventListener('change', () => {
    setAutoPicture(picture.autoBrightness, ui.autoContrastToggle.checked);
});
// The toolbar button turns both on, or both off once both are on.
ui.autoPictureBtn.addEventListener('click', () => {
    const on = !(picture.autoBrightness && picture.autoContrast);
    setAutoPicture(on, on);
    setStatus(on ? 'Auto brightness and contrast on.' : 'Auto brightness and contrast off.');
});

ui.sensitivityRange.addEventListener('input', () => {
    const nextValue = Number(ui.sensitivityRange.value);
    if (!Number.isFinite(nextValue)) {
        return;
    }
    state.sensitivity = Math.max(0.6, Math.min(2.0, nextValue));
    updateSensitivityLabel();
});
window.addEventListener('resize', scheduleResizeStage);
window.addEventListener('orientationchange', scheduleResizeStage);
if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
    window.visualViewport.addEventListener('resize', scheduleResizeStage);
}
document.addEventListener('fullscreenchange', updateFullscreenUI);
if (typeof DATA_PANEL_DOCK_QUERY.addEventListener === 'function') {
    DATA_PANEL_DOCK_QUERY.addEventListener('change', placeDataPanel);
}
document.addEventListener('webkitfullscreenchange', updateFullscreenUI);
document.addEventListener('visibilitychange', handleVisibilityChange);
if ('ResizeObserver' in window) {
    new ResizeObserver(scheduleResizeStage).observe(ui.view);
}

ui.canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    setStatus('WebGL context lost. Waiting for recovery...', true);
});
ui.canvas.addEventListener('webglcontextrestored', () => {
    setStatus('WebGL context restored.');
    resizeStage();
    if (state.running) {
        renderer.render(scene, camera3d);
    }
});

window.addEventListener('beforeunload', () => {
    if (state.stream) {
        state.stream.getTracks().forEach((track) => track.stop());
    }
    sharedSphereGeometry.dispose();
    sharedShadowGeometry.dispose();
    sharedShadowMaterial.dispose();
    sharedWireMaterial.dispose();
    renderer.dispose();
});

ui.wallsToggle.checked = state.boundaryMode === 'walls';
ui.oneDToggle.checked = state.oneD;
updateBoundaryModeUI();
ui.sensitivityRange.value = state.sensitivity.toFixed(1);
updateSensitivityLabel();
ui.dataToggle.checked = state.showData;
ui.trailsToggle.checked = state.showTrails;
ui.arrowsToggle.checked = state.showArrows;
ui.dataPanel.hidden = !state.showData;
placeDataPanel();
buildPhysicsSteppers();
updateOneDDependentUI();
setPaused(false);
updateStartButtonState();
renderHudInfo();
updateFullscreenUI();
resizeStage();
setStatus('Camera is off.');
syncStartCard();
requestAnimationFrame(step);
showBlockedCameraOnLoad();
