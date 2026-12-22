/* PanPhy3D viewport: the Three.js scene (print bed, bodies, sketches, highlights), camera
   navigation and picking. Z is up, as on a printer, and one unit is one millimeter. The scene is
   drawn on demand: call invalidate() after any change. */
import * as THREE from 'three';
import { rgbaTexture } from '/assets/three-textures.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { cellsOf, edgeSides, isSeam, outline2d, partsOf, pulledPoints, splitTriangles, wrapPoint, wrappedPrism } from './geom.js?v=20261222o';
import { AXIS_COLORS, SLIDE_LENGTH, nearestCorner, slideObject } from './handles.js?v=20261222o';

const FOV = 32;
const RAD = Math.PI / 180;
const HOME = { yaw: -58 * RAD, pitch: 16 * RAD };
const PITCH_LIMIT = 89.5 * RAD;
const VIEWS = {
  top: { yaw: -90 * RAD, pitch: PITCH_LIMIT },
  bottom: { yaw: -90 * RAD, pitch: -PITCH_LIMIT },
  front: { yaw: -90 * RAD, pitch: 0 },
  back: { yaw: 90 * RAD, pitch: 0 },
  right: { yaw: 0, pitch: 0 },
  left: { yaw: 180 * RAD, pitch: 0 }
};

const AXIS_DIRS = [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]];
// The bed axes' cone tips and right-angle marks, as fractions of an axis's length.
const AXIS_HEAD = { length: 0.2, radius: 0.07 };
const AXIS_CORNER = 0.18;

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
  renderer.autoClear = false;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const overlay = new THREE.Scene(); // handles, drawn over everything else
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 5000);
  camera.up.set(0, 0, 1);
  scene.add(camera);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a93a6, 1.15);
  hemi.position.set(0, 0, 1);
  scene.add(hemi);
  // A headlight over the viewer's left shoulder, so faces always shade apart.
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(-0.7, 0.9, 0.6);
  sun.target.position.set(0, 0, -1);
  camera.add(sun, sun.target);

  const bedRoot = new THREE.Group();
  // X, Y and Z, AXES_PX long on the screen (see placeBedAxes): drawn over the model, as their
  // letters are, since they show directions on the screen rather than a place on the bed.
  const bedAxes = new THREE.Group();
  const boardRoot = new THREE.Group();
  const bodyRoot = new THREE.Group();
  const flashRoot = new THREE.Group();
  const sketchRoot = new THREE.Group();
  const markRoot = new THREE.Group();
  scene.add(bedRoot, boardRoot, bodyRoot, flashRoot, sketchRoot, markRoot);
  overlay.add(bedAxes);

  const size = { w: 1, h: 1 };
  const cam = { target: new THREE.Vector3(0, 0, 8), yaw: HOME.yaw, pitch: HOME.pitch, dist: 420 };
  const colors = {};
  const beforeRender = [];
  let frame = 0;
  let bed = { w: 180, d: 180 };

  // ---------- Theme ----------

  const lineMaterials = [];
  function lineMaterial(options) {
    const material = new LineMaterial({ color: 0x000000, linewidth: 1, ...options });
    lineMaterials.push(material);
    return material;
  }
  // An edge is a flat strip facing the viewer, and in a valley the faces on both sides rise in front
  // of it. So faces are set back in depth by as much as they rise across half the widest edge (2.4,
  // selected), slantwise at most, in the pixels of the screen: with less, edges break into dashes
  // that flicker as the view turns. level: steps further back, behind what lies in the same plane.
  const pixels = () => Math.min(window.devicePixelRatio || 1, 2);
  function setBack(material, level = 0) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = 0.5 + 1.2 * Math.SQRT2 * pixels() + level;
    material.polygonOffsetUnits = 4 + 2 * level;
    material.userData.level = level;
    return material;
  }
  // A ruler often lies on the face it measures along, so it is drawn a little nearer the eye than
  // it is: scaling the point toward the camera keeps it where it is on the screen. hidden: the
  // part that the model hides, drawn where the ruler is behind what is already drawn. Every part
  // is drawn among the transparent things, after the bed, which would otherwise cover it.
  const pullToEye = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );',
      '$&\n\t\t\tstart.xyz *= 0.992;\n\t\t\tend.xyz *= 0.992;');
  };
  function rulerMaterial({ hidden = false, opacity = 1, ...options }) {
    const material = lineMaterial({ ...options, depthWrite: false, transparent: true, opacity, dashed: hidden, depthFunc: hidden ? THREE.GreaterDepth : THREE.LessEqualDepth });
    material.onBeforeCompile = pullToEye;
    return material;
  }
  // Each kind of measurement has its own color: a length, an angle (its sides and arc), a size (see
  // app.css); a length aligned with an edge or a bed axis is a length with a glow behind it.
  // Each is drawn twice: solid where it is in sight, and faint and dashed where the model hides it.
  const RULER_COLORS = { length: 'ruler', angle: 'ruler-angle', size: 'ruler-size', aligned: 'ruler' };
  const rulerSet = () => ({
    line: rulerMaterial({ linewidth: 2.6 }),
    halo: rulerMaterial({ linewidth: 4.2 }),
    selected: rulerMaterial({ linewidth: 4.2 }),
    selectedHalo: rulerMaterial({ linewidth: 6.4 }),
    hidden: rulerMaterial({ linewidth: 2, hidden: true, opacity: 0.8 }),
    hiddenHalo: rulerMaterial({ linewidth: 3.6, hidden: true, opacity: 0.45 }),
    hiddenSelected: rulerMaterial({ linewidth: 3, hidden: true, opacity: 0.85 }),
    hiddenSelectedHalo: rulerMaterial({ linewidth: 5, hidden: true, opacity: 0.5 })
  });
  const rulerSets = { length: rulerSet(), angle: rulerSet(), size: rulerSet(), aligned: rulerSet() };
  // The glow of an aligned length, where it is in sight: a wide, faint band of its color.
  const rulerGlow = { line: rulerMaterial({ linewidth: 16, opacity: 0.32 }), selected: rulerMaterial({ linewidth: 19, opacity: 0.36 }) };
  // An edge of a body that the body itself hides, right there, is not drawn: an outside corner whose
  // faces both look away, or an inside corner with either one looking away. The depth cannot be left
  // to hide those: faces are set back (setBack), so where such an edge runs down behind the far rim
  // of a face, its first few pixels showed through as a tick. The sides come from edgeSides; lines
  // without them have zeros there, and are drawn whole.
  const hidesBehind = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('attribute vec3 instanceEnd;', '$&\n\t\tattribute vec4 sideA;\n\t\tattribute vec3 sideB;')
      .replace('vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );', `$&
\t\t\tvec3 toEye = - normalize( start.xyz );
\t\t\tbool awayA = dot( normalMatrix * sideA.xyz, toEye ) < - 0.002;
\t\t\tbool awayB = dot( normalMatrix * sideB, toEye ) < - 0.002;
\t\t\tif ( sideA.w < 0.0 ? ( awayA || awayB ) : ( awayA && awayB ) ) {
\t\t\t\tgl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
\t\t\t\treturn;
\t\t\t}`);
  };
  function edgeMaterial(options) {
    const material = lineMaterial(options);
    material.onBeforeCompile = hidesBehind;
    return material;
  }
  const mat = {
    edge: edgeMaterial({ linewidth: 1.3 }),
    edgeSelected: edgeMaterial({ linewidth: 2.4 }),
    edgeHover: edgeMaterial({ linewidth: 2 }),
    bounds: lineMaterial({ linewidth: 1.1, transparent: true, opacity: 0.55 }),
    flashEdge: lineMaterial({ linewidth: 1.1, transparent: true, depthTest: false, depthWrite: false }),
    ghostEdge: lineMaterial({ linewidth: 1.2, transparent: true, opacity: 0.55, depthWrite: false }),
    sectionFrame: lineMaterial({ linewidth: 1.6, transparent: true, opacity: 0.7, depthWrite: false, dashed: true }),
    pickEdge: lineMaterial({ linewidth: 5.5, depthTest: false }),
    hoverEdge: lineMaterial({ linewidth: 4, depthTest: false, transparent: true, opacity: 0.6 }),
    pullOutline: lineMaterial({ linewidth: 2, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, opacity: 0.9 }),
    badOutline: lineMaterial({ linewidth: 3.5, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, dashed: true }),
    bedAxisCorner: lineMaterial({ color: 0x8B93A7, linewidth: 1.2, transparent: true, opacity: 0.8, depthWrite: false }),
    bedAxisHead: Object.fromEntries([['x', 0xE5484D], ['y', 0x2FA36B], ['z', 0x3B82F6]].map(([name, color]) =>
      [name, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false })])),
    bedAxis: Object.fromEntries([['x', 0xE5484D], ['y', 0x2FA36B], ['z', 0x3B82F6]].map(([name, color]) =>
      [name, lineMaterial({ color, linewidth: 2, transparent: true, opacity: 0.8, depthWrite: false })])),
    sketch: lineMaterial({ linewidth: 2.2 }),
    sketchSelected: lineMaterial({ linewidth: 3.2 }),
    sketchPicked: lineMaterial({ linewidth: 3.6 }),
    guide: lineMaterial({ linewidth: 1.6, depthTest: false, transparent: true, opacity: 0.85 }),
    pickFace: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }),
    // A selected face with a color of its own: a wash faint enough to show the color, inside its outline.
    pickFaceOwn: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.12, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }),
    hoverFace: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }),
    sketchFill: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    sketchFillSelected: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    sketchFillPicked: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    parallel: lineMaterial({ linewidth: 2.5, depthTest: false, depthWrite: false, transparent: true }), // drawn after the bed, which would cover it
    focusLine: lineMaterial({ linewidth: 3.6, depthTest: false }),
    overhang: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false }),
    thinWall: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }),
    board: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }),
    boardGrid: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }),
    boardMajor: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false }),
    // A board that hides what is behind it: a sheet in the bed's color, set back a little in depth
    // so that its grid and what is drawn on it show on top.
    sheet: setBack(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 1),
    sheetGrid: new THREE.LineBasicMaterial(),
    sheetMajor: new THREE.LineBasicMaterial()
  };
  // A corner's dot: a disc a fixed size on the screen, ringed in white so it shows on any color.
  // Made pixel by pixel, not on a 2D canvas, which Safari can speckle (see /assets/three-textures.js).
  const disc = rgbaTexture(THREE, 64, 64, (x, y) => [255, 255, 255, Math.round(255 * Math.min(1, Math.max(0, 30.5 - Math.hypot(x - 32, y - 32))))]);
  const DOT = { ring: 15, fill: 10, hint: 8, draft: 5, first: 9, core: 5 }; // CSS pixels across; the last three mark an outline being drawn
  const dotMaterial = (opacity = 1, depthTest = false) => new THREE.PointsMaterial({ map: disc, sizeAttenuation: false, transparent: true, opacity, alphaTest: 0.05, depthTest, depthWrite: false });
  // The corners of the selected object that can move are marked faintly, where in sight, so a finger
  // can find them; one under the pointer, or selected, has a full dot.
  Object.assign(mat, { dotRing: dotMaterial(), pickDot: dotMaterial(), hoverDot: dotMaterial(0.65), hintDot: dotMaterial(0.55, true), draftDot: dotMaterial(), draftFirst: dotMaterial(), draftCore: dotMaterial() });
  mat.dotRing.color.set(0xffffff);
  mat.draftCore.color.set(0xffffff);

  // Overhangs are hatched in dark and light gray stripes, which show on an object of any color.
  // The stripes are a fixed width on the screen. Thin walls' lean the other way, in red and white.
  const stripe = { value: 14 };
  const striped = (material, dark, light, lean) => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.stripe = stripe;
      shader.fragmentShader = `uniform float stripe;\n${shader.fragmentShader}`.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
        `vec4 diffuseColor = vec4( mix( vec3( ${dark} ), vec3( ${light} ), step( 0.5, fract( ( gl_FragCoord.x ${lean} gl_FragCoord.y ) / stripe ) ) ), opacity );`);
    };
    material.customProgramCacheKey = () => `${dark} ${light} ${lean}`;
  };
  striped(mat.overhang, '0.03', '0.82', '+');
  striped(mat.thinWall, '0.6, 0.01, 0.05', '0.92', '-');

  function applyTheme() {
    const css = getComputedStyle(document.documentElement);
    for (const name of ['stage', 'bed', 'grid', 'grid-major', 'edge', 'ghost', 'select', 'sketch', 'ruler', 'ruler-angle', 'ruler-size', 'ruler-halo', 'parallel']) colors[name] = css.getPropertyValue(`--p3-${name}`).trim();
    scene.background = new THREE.Color(colors.stage);
    mat.edge.color.set(colors.edge);
    mat.ghostEdge.color.set(colors.ghost);
    mat.flashEdge.color.set(colors.ghost);
    mat.sectionFrame.color.set(colors.ghost);
    mat.badOutline.color.set(css.getPropertyValue('--p3-refused').trim());
    if (section) placeFrame(); // the grip takes the new color
    for (const key of ['edgeSelected', 'edgeHover', 'bounds', 'pickEdge', 'hoverEdge', 'pullOutline', 'pickFace', 'pickFaceOwn', 'hoverFace', 'sketchPicked', 'sketchFillPicked', 'focusLine', 'pickDot', 'hoverDot', 'hintDot']) mat[key].color.set(colors.select);
    // The corners' plane (setCornerPlane), made before the first call at the end.
    for (const material of [planeFill, planeEdge]) material.color.set(colors.select);
    cutPlaneFill.color.set(colors.sketch); // Cut in two's plane (setCutPlane), as its outline
    for (const [kind, set] of Object.entries(rulerSets)) {
      for (const key of ['line', 'selected', 'hidden', 'hiddenSelected']) set[key].color.set(colors[RULER_COLORS[kind]]);
      for (const key of ['halo', 'selectedHalo', 'hiddenHalo', 'hiddenSelectedHalo']) set[key].color.set(colors['ruler-halo']);
    }
    for (const material of Object.values(rulerGlow)) material.color.set(colors.ruler);
    for (const key of ['sketch', 'sketchSelected', 'guide', 'sketchFill', 'sketchFillSelected', 'draftDot', 'draftFirst', 'board', 'boardGrid', 'boardMajor']) mat[key].color.set(colors.sketch);
    mat.parallel.color.set(colors.parallel);
    mat.sheet.color.set(colors.bed);
    mat.sheetGrid.color.set(colors.grid);
    mat.sheetMajor.color.set(colors['grid-major']);
    buildBed();
    invalidate();
  }

  // ---------- Print bed ----------

  // ownMaterials: the group's materials are its own (the bed's), not shared ones from `mat`.
  function clearGroup(group, ownMaterials = false) {
    for (const child of [...group.children]) {
      group.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (ownMaterials && child.material) child.material.dispose();
    }
  }

  function gridLines(step, skipStep) {
    const points = [];
    const hw = bed.w / 2;
    const hd = bed.d / 2;
    for (let x = 0; x <= hw + 1e-6; x += step) {
      if (skipStep && Math.round(x) % skipStep === 0) continue;
      for (const sx of x === 0 ? [0] : [x, -x]) points.push(sx, -hd, 0, sx, hd, 0);
    }
    for (let y = 0; y <= hd + 1e-6; y += step) {
      if (skipStep && Math.round(y) % skipStep === 0) continue;
      for (const sy of y === 0 ? [0] : [y, -y]) points.push(-hw, sy, 0, hw, sy, 0);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  }

  function buildBed() {
    clearGroup(bedRoot, true);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(bed.w, bed.d),
      new THREE.MeshBasicMaterial({ color: colors.bed, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false }));
    plate.position.z = -0.02;
    plate.renderOrder = -3;
    const minor = new THREE.LineSegments(gridLines(10, 50), new THREE.LineBasicMaterial({ color: colors.grid, transparent: true, opacity: 0.8, depthWrite: false }));
    const major = new THREE.LineSegments(gridLines(50), new THREE.LineBasicMaterial({ color: colors['grid-major'], transparent: true, opacity: 0.9, depthWrite: false }));
    const hw = bed.w / 2;
    const hd = bed.d / 2;
    const border = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position',
      new THREE.Float32BufferAttribute([-hw, -hd, 0, hw, -hd, 0, hw, hd, 0, -hw, hd, 0], 3)), new THREE.LineBasicMaterial({ color: colors['grid-major'], depthWrite: false }));
    const axis = (x, y, color) => new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.02, x, y, 0.02], 3)),
      new THREE.LineBasicMaterial({ color, depthWrite: false }));
    for (const line of [minor, major, border]) line.renderOrder = -2;
    bedRoot.add(plate, minor, major, border, axis(14, 0, 0xE5484D), axis(0, 14, 0x2FA36B));
    // X, Y and Z along the bed's front and left edges and up, as on the view cube: lines of unit
    // length with a cone at each tip, and a small right-angle mark in each of the three planes
    // between them, so they read as the corner of a box; scaled and placed each frame
    // (placeBedAxes).
    clearGroup(bedAxes);
    const corner = [];
    AXIS_DIRS.forEach(([name, d], i) => {
      const line = new LineSegments2(new LineSegmentsGeometry().setPositions([0, 0, 0, ...d.map((c) => c * (1 - AXIS_HEAD.length))]), mat.bedAxis[name]);
      line.renderOrder = -1;
      const head = new THREE.Mesh(new THREE.ConeGeometry(AXIS_HEAD.radius, AXIS_HEAD.length, 16), mat.bedAxisHead[name]);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d));
      head.position.set(...d.map((c) => c * (1 - AXIS_HEAD.length / 2)));
      bedAxes.add(line, head);
      const [, e] = AXIS_DIRS[(i + 1) % 3];
      const a = d.map((c) => c * AXIS_CORNER);
      const b = e.map((c) => c * AXIS_CORNER);
      corner.push(...a, ...a.map((c, k) => c + b[k]), ...a.map((c, k) => c + b[k]), ...b);
    });
    const marks = new LineSegments2(new LineSegmentsGeometry().setPositions(corner), mat.bedAxisCorner);
    marks.renderOrder = -1;
    bedAxes.add(marks);
  }

  // The bed axes stay AXES_PX long on the screen as the view zooms, on the bed under a point near
  // the bottom left of the view (kept on the bed), with a letter at each tip; they hide where no
  // part of the bed is there, and whenever nothing on the page names an axis (setBedAxesShown).
  const AXES_PX = 56;
  let bedAxesShown = false;
  function setBedAxesShown(on) {
    if (bedAxesShown === Boolean(on)) return;
    bedAxesShown = Boolean(on);
    invalidate();
  }
  const axisLabels = AXIS_DIRS.map(([name]) => {
    const label = document.createElement('span');
    label.className = 'bed-axis-label';
    label.dataset.axis = name;
    label.textContent = name.toUpperCase();
    label.setAttribute('aria-hidden', 'true');
    label.hidden = true;
    canvas.parentElement.append(label);
    return label;
  });
  const bedPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  function placeBedAxes() {
    const hw = bed.w / 2;
    const hd = bed.d / 2;
    const edge = 24;
    const inView = ({ x, y, behind }) => !behind && x >= edge && x <= size.w - edge && y >= edge && y <= size.h - edge;
    const hit = ray(116, size.h - 116).intersectPlane(bedPlane, new THREE.Vector3());
    let at = bedAxesShown && !boardUp && hit && new THREE.Vector3(Math.min(hw, Math.max(-hw, hit.x)), Math.min(hd, Math.max(-hd, hit.y)), 0.05);
    if (at && !inView(toScreen(at))) at = null;
    bedAxes.visible = Boolean(at);
    if (!at) {
      for (const label of axisLabels) label.hidden = true;
      return;
    }
    const scale = AXES_PX * wpp(at);
    bedAxes.position.copy(at);
    bedAxes.scale.setScalar(scale);
    AXIS_DIRS.forEach(([, d], i) => {
      const label = axisLabels[i];
      label.hidden = false;
      const tip = toScreen(at.clone().add(new THREE.Vector3(...d).multiplyScalar(scale * 1.3)));
      label.style.left = `${canvas.offsetLeft + tip.x}px`;
      label.style.top = `${canvas.offsetTop + tip.y}px`;
    });
  }
  beforeRender.push(placeBedAxes);

  function setBed(next) {
    bed = { ...next };
    buildBed();
    invalidate();
  }

  // An upright drawing board, a sheet with the bed's grid: { at: [x, y], half, height } stands it at
  // (x, y), across the view from the front, or with side: true across it from the right. axis: true
  // draws the Revolve axis up its middle. { plane, half } is a square board on any plane instead,
  // its middle at the plane's origin: a solid sheet that hides what is behind it, with a grid of
  // 5 mm squares, every other line bolder, to draw a shape on. While it is up the bed is not
  // shown, so nothing crosses the sheet, and the view is held with the plane's own y upward on the
  // screen (boardUp), whichever way the plane stands. null takes the board away.
  let boardUp = null;
  function setBoard(board) {
    clearGroup(boardRoot);
    boardUp = board && board.plane ? new THREE.Vector3().crossVectors(new THREE.Vector3(...board.plane.n), new THREE.Vector3(...board.plane.x)).normalize() : null;
    bedRoot.visible = !boardUp;
    if (board && board.plane) {
      const { plane, half } = board;
      const matrix = planeMatrix(plane, 0);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), mat.sheet);
      const [minor, major] = [[], []];
      for (let u = 0; u <= half + 1e-6; u += 5) {
        for (const s of u ? [u, -u] : [0]) (Math.round(u) % 10 ? minor : major).push(s, -half, 0, s, half, 0, -half, s, 0, half, s, 0);
      }
      const lines = (points, material) => new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), material);
      // Its edge, in the color of what is drawn, so the sheet reads as one thing on any background.
      const rim = new LineSegments2(new LineSegmentsGeometry().setPositions([-half, -half, 0, half, -half, 0, half, -half, 0, half, half, 0, half, half, 0, -half, half, 0, -half, half, 0, -half, -half, 0]), mat.sketch);
      for (const part of [sheet, lines(minor, mat.sheetGrid), lines(major, mat.sheetMajor), rim]) {
        part.matrixAutoUpdate = false;
        // The sheet is a hair behind its lines: seen a little aslant, depth alone does not keep
        // lines that lie in a surface on top of it.
        part.matrix.copy(part === sheet ? planeMatrix(plane, -0.05) : matrix);
        boardRoot.add(part);
      }
    } else if (board) {
      const { at: [x, y], half, height, side = false, axis = true } = board;
      // A point on the board: u along it from its middle, z up.
      const at = (u, z) => (side ? [x, y + u, z] : [x + u, y, z]);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, height), mat.board);
      sheet.rotation.set(Math.PI / 2, side ? Math.PI / 2 : 0, 0, 'ZXY');
      sheet.position.set(x, y, height / 2);
      // Its grid is the bed's: a line every 10 mm and a bolder one every 50 mm, where the bed's
      // lines are (counted from the origin, not from the board's middle).
      const [minor, major] = [[], []];
      const start = side ? y : x;
      for (let w = Math.ceil((start - half) / 10) * 10; w <= start + half + 1e-6; w += 10) {
        (Math.round(w) % 50 ? minor : major).push(...at(w - start, 0), ...at(w - start, height));
      }
      for (let z = 10; z <= height + 1e-6; z += 10) (Math.round(z) % 50 ? minor : major).push(...at(-half, z), ...at(half, z));
      const lines = (points, material) => new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), material);
      boardRoot.add(sheet, lines(minor, mat.boardGrid), lines(major, mat.boardMajor));
      if (axis) boardRoot.add(new LineSegments2(new LineSegmentsGeometry().setPositions([x, y, 0, x, y, height]), mat.sketchSelected));
    }
    invalidate();
  }

  // ---------- Bodies ----------

  const bodies = new Map(); // id -> { group, mesh, lines, bounds, payload, color }

  // Edge segments without the seams of round faces, which are not real edges.
  const CREASE = Math.cos((30 * Math.PI) / 180);
  // soft: the body is a mesh (a solid from an STL or 3MF file), with an edge round every triangle. Only
  // its creases are drawn: the edges whose two faces lean more than CREASE apart.
  function visibleEdgeLines(payload, soft = false) {
    const out = [];
    const normal = (face) => {
      const v = payload.indices[payload.faceGroups[face * 2]] * 3;
      return [payload.normals[v], payload.normals[v + 1], payload.normals[v + 2]];
    };
    const smooth = (e) => {
      const [a, b] = [normal(payload.edgeFaces[e * 2]), normal(payload.edgeFaces[e * 2 + 1])];
      return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > CREASE;
    };
    for (let e = 0; e < payload.edgeGroups.length / 2; e++) {
      if (isSeam(payload, e) || (soft && smooth(e))) continue;
      const start = payload.edgeGroups[e * 2] * 3;
      const end = start + payload.edgeGroups[e * 2 + 1] * 3;
      for (let i = start; i < end; i++) out.push(payload.edgeLines[i]);
    }
    return out;
  }

  // The twelve edges of a box [minx, miny, minz, maxx, maxy, maxz], as line segments.
  function boxLines(b) {
    const out = [];
    for (const [i, j, k] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
      for (const u of [b[j], b[j + 3]]) {
        for (const v of [b[k], b[k + 3]]) {
          const from = [0, 0, 0];
          const to = [0, 0, 0];
          from[i] = b[i];
          to[i] = b[i + 3];
          from[j] = to[j] = u;
          from[k] = to[k] = v;
          out.push(...from, ...to);
        }
      }
    }
    return out;
  }

  // sides: which way the solid faces beside each segment (edgeSides), for the edges of a body.
  function setLines(lines, positions, sides = null) {
    lines.visible = positions.length >= 6;
    if (!lines.visible) return;
    lines.geometry.dispose();
    lines.geometry = new LineSegmentsGeometry().setPositions(positions);
    if (!sides) return;
    lines.geometry.setAttribute('sideA', new THREE.InstancedBufferAttribute(sides.a, 4));
    lines.geometry.setAttribute('sideB', new THREE.InstancedBufferAttribute(sides.b, 3));
  }

  // Flat faces of two objects in one plane would fight over each pixel and flicker as the view
  // turns. So where a flat face shares its plane with a flat face of a later object, and the two
  // overlap, it is drawn a step further back, and the later object always shows there. The step
  // grows with the slant of the face, since at a shallow view the depth of one plane varies most
  // from pixel to pixel. Every other face keeps the usual small offset, so curved faces that only
  // touch a flat one, as a cylinder touches the sides of a box it fits, are not pushed apart.
  const DEPTH_LEVELS = 8;
  const NEAR = 1e-3; // millimeters

  const boxesMeet = (a, b) => a[0] <= b[3] + NEAR && b[0] <= a[3] + NEAR && a[1] <= b[4] + NEAR
    && b[1] <= a[4] + NEAR && a[2] <= b[5] + NEAR && b[2] <= a[5] + NEAR;

  // Each flat face's plane (unit normal n and n·p) and box, worked out once per display mesh. They
  // are kept here and not on the mesh, which the app copies when it moves an object.
  const flatsOf = new WeakMap();
  function flatFaces(payload) {
    let flats = flatsOf.get(payload);
    if (!flats) {
      const { positions: pos, indices, faceGroups, facePlanar } = payload;
      flats = [];
      for (let f = 0; f < faceGroups.length / 2; f++) {
        const start = faceGroups[f * 2];
        const count = faceGroups[f * 2 + 1];
        if (!facePlanar[f] || count < 3) continue;
        const [a, b, c] = [0, 1, 2].map((k) => indices[start + k] * 3);
        const u = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
        const v = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const len = Math.hypot(...n);
        if (len < 1e-12) continue;
        for (let k = 0; k < 3; k++) n[k] /= len;
        const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        for (let i = start; i < start + count; i++) {
          for (let k = 0; k < 3; k++) {
            const x = pos[indices[i] * 3 + k];
            if (x < box[k]) box[k] = x;
            if (x > box[k + 3]) box[k + 3] = x;
          }
        }
        flats.push({ face: f, n, d: n[0] * pos[a] + n[1] * pos[a + 1] + n[2] * pos[a + 2], box });
      }
      flatsOf.set(payload, flats);
    }
    return flats;
  }

  const samePlane = (p, q) => {
    const dot = p.n[0] * q.n[0] + p.n[1] * q.n[1] + p.n[2] * q.n[2];
    return Math.abs(dot) > 1 - 1e-6 && Math.abs(p.d - Math.sign(dot) * q.d) < NEAR && boxesMeet(p.box, q.box);
  };

  // A box [min, max] carried by a matrix, as the box around its moved corners.
  function movedBox(box, matrix) {
    const out = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const point = new THREE.Vector3();
    for (let corner = 0; corner < 8; corner++) {
      point.set(box[corner & 1 ? 3 : 0], box[corner & 2 ? 4 : 1], box[corner & 4 ? 5 : 2]).applyMatrix4(matrix);
      for (let k = 0; k < 3; k++) {
        const x = point.getComponent(k);
        if (x < out[k]) out[k] = x;
        if (x > out[k + 3]) out[k + 3] = x;
      }
    }
    return out;
  }

  // An object's box and flat faces where it is shown: carried by its matrix while it is dragged.
  // The faces are worked out only where its box meets another's.
  function placedFaces(item) {
    if (!item.matrix) return { bbox: item.payload.bbox, flats: () => flatFaces(item.payload) };
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(item.matrix);
    let flats = null;
    return {
      bbox: movedBox(item.payload.bbox, item.matrix),
      flats: () => (flats ||= flatFaces(item.payload).map(({ face, n, d, box }) => {
        const normal = new THREE.Vector3(...n).applyMatrix3(normalMatrix).normalize();
        const point = new THREE.Vector3(...n).multiplyScalar(d).applyMatrix4(item.matrix);
        return { face, n: normal.toArray(), d: normal.dot(point), box: movedBox(box, item.matrix) };
      }))
    };
  }

  // The faces in one list that share a plane with any in another. An imported mesh has a flat face
  // for each of its thousands of triangles, so beyond a few, those of the second are filed by their
  // planes: how far out, and which way they face, where in or out does not matter.
  const PLANE_CELL = 0.05;
  const planeOf = ({ n, d }) => [Math.abs(d), Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])];
  function facesMet(own, other) {
    if (own.length * other.length < 2000) return own.filter((p) => other.some((q) => samePlane(p, q)));
    const cells = new Map();
    for (const q of other) {
      const [cell] = cellsOf(planeOf(q), 0, PLANE_CELL);
      if (!cells.has(cell)) cells.set(cell, []);
      cells.get(cell).push(q);
    }
    // Normals within samePlane's reach of each other are less than 0.0015 apart each way.
    return own.filter((p) => cellsOf(planeOf(p), 1.5e-3, PLANE_CELL).some((cell) => cells.get(cell)?.some((q) => samePlane(p, q))));
  }

  // For each box, the later ones of the list that it meets. They are gone through in the order they
  // start along X, so that a drag among thousands of objects does not try every pair at each step.
  function boxesMet(boxes) {
    const met = boxes.map(() => []);
    const order = boxes.map((_, i) => i).sort((p, q) => boxes[p][0] - boxes[q][0]);
    order.forEach((i, at) => {
      const end = boxes[i][3] + NEAR;
      for (let k = at + 1; k < order.length && boxes[order[k]][0] <= end; k++) {
        const j = order[k];
        if (boxesMeet(boxes[i], boxes[j])) met[Math.min(i, j)].push(Math.max(i, j));
      }
    });
    return met;
  }

  // For each object, its level (how many steps back its shared faces go) and those faces. A face
  // goes a step behind the level of every later object whose face it shares.
  function sharedFaces(list) {
    const levels = new Array(list.length).fill(0);
    const shared = list.map(() => new Set());
    const placed = list.map(placedFaces);
    const met = boxesMet(placed.map((one) => one.bbox));
    for (let i = list.length - 2; i >= 0; i--) {
      const own = placed[i];
      for (const j of met[i]) {
        const other = placed[j];
        const near = (from, box) => from.flats().filter((p) => boxesMeet(p.box, box));
        for (const p of facesMet(near(own, other.bbox), near(other, own.bbox))) {
          shared[i].add(p.face);
          levels[i] = Math.max(levels[i], Math.min(levels[j] + 1, DEPTH_LEVELS));
        }
      }
    }
    return { levels, shared };
  }

  // Splits a body's triangles into runs drawn with its usual material (0) or the stepped-back one
  // (1), or for a face with a color of its own, that color's pair (2 and 3, 4 and 5, ...).
  function setFaceGroups(body, faces) {
    const { faceGroups } = body.payload;
    const geometry = body.mesh.geometry;
    geometry.clearGroups();
    let run = null;
    for (let f = 0; f < faceGroups.length / 2; f++) {
      const start = faceGroups[f * 2];
      const count = faceGroups[f * 2 + 1];
      if (!count) continue;
      const material = 2 * (body.paints?.get(f) || 0) + (faces.has(f) ? 1 : 0);
      if (run && run.material === material && run.start + run.count === start) run.count += count;
      else {
        if (run) geometry.addGroup(run.start, run.count, run.material);
        run = { start, count, material };
      }
    }
    if (run) geometry.addGroup(run.start, run.count, run.material);
  }

  function stepBack(body, level, faces) {
    // A body shown as moved corners' preview has its faces' triangles where the preview put them.
    if (cornerPreview && cornerPreview.body === body) return;
    body.mesh.material.forEach((back, i) => {
      if (i % 2 === 0) return;
      setBack(back, level);
    });
    setFaceGroups(body, faces);
  }

  // A body's colors: its own on materials 0 and 1, and a pair more for each color its faces have of
  // their own (faceColors: { [face]: '#rrggbb' }), which setFaceGroups gives those faces.
  function setPaint(body, color, faceColors) {
    const [base, back] = body.mesh.material;
    base.color.set(color);
    back.color.set(color);
    const slots = new Map(); // color -> its pair
    const paints = new Map(); // face -> its pair
    const faces = body.payload ? body.payload.faceGroups.length / 2 : 0;
    for (const [face, own] of Object.entries(faceColors || {})) {
      if (!(Number(face) < faces)) continue;
      if (!slots.has(own)) slots.set(own, slots.size + 1);
      paints.set(Number(face), slots.get(own));
    }
    const list = [base, back];
    for (const own of slots.keys()) {
      for (const from of [base, back]) {
        const at = list.length;
        const old = body.mesh.material[at];
        const material = old || from.clone();
        material.color.set(own);
        material.clippingPlanes = from.clippingPlanes;
        list.push(material);
      }
    }
    for (const material of body.mesh.material.slice(list.length)) material.dispose();
    body.mesh.material = list;
    body.paints = paints.size ? paints : null;
  }

  function setBodies(list) {
    endFlash();
    const seen = new Set();
    const { levels, shared } = sharedFaces(list);
    for (const [index, item] of list.entries()) {
      seen.add(item.id);
      let body = bodies.get(item.id);
      if (!body) {
        const material = setBack(new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0, side: THREE.DoubleSide }));
        const mesh = new THREE.Mesh(new THREE.BufferGeometry(), [material, material.clone()]);
        mesh.userData.id = item.id;
        const lines = new LineSegments2(new LineSegmentsGeometry(), mat.edge);
        const bounds = new LineSegments2(new LineSegmentsGeometry(), mat.bounds);
        bounds.visible = false;
        const group = new THREE.Group();
        group.matrixAutoUpdate = false;
        group.add(mesh, lines, bounds);
        bodyRoot.add(group);
        body = { group, mesh, lines, bounds, payload: null, color: null };
        bodies.set(item.id, body);
      }
      if (body.payload !== item.payload) {
        const payload = item.payload;
        body.mesh.geometry.dispose();
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(payload.positions, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(payload.normals, 3));
        geometry.setIndex(new THREE.BufferAttribute(payload.indices, 1));
        body.mesh.geometry = geometry;
        body.soft = item.soft;
        const edges = visibleEdgeLines(payload, item.soft);
        setLines(body.lines, edges, edgeSides(payload.positions, payload.indices, edges));
        body.bounds.geometry.dispose();
        body.bounds.geometry = new LineSegmentsGeometry().setPositions(boxLines(payload.bbox));
        body.payload = payload;
      }
      if (body.color !== item.color || body.faceColors !== item.faceColors || body.painted !== body.payload) {
        setPaint(body, item.color, item.faceColors);
        Object.assign(body, { color: item.color, faceColors: item.faceColors, painted: body.payload });
      }
      stepBack(body, levels[index], shared[index]);
      body.order = index;
      body.group.matrix.identity();
      body.group.matrixWorldNeedsUpdate = true;
    }
    for (const [id, body] of bodies) {
      if (seen.has(id)) continue;
      bodyRoot.remove(body.group);
      if (cornerPreview?.body === body) {
        cornerPreview.geometry.dispose();
        cornerPreview = null;
      }
      body.mesh.geometry.dispose();
      for (const material of body.mesh.material) material.dispose();
      body.lines.geometry.dispose();
      body.bounds.geometry.dispose();
      if (body.overhang) body.overhang.geometry.dispose();
      if (body.thinWall) body.thinWall.geometry.dispose();
      for (const mesh of body.caps || []) mesh.material.dispose();
      for (const part of body.ghost || []) if (part.material !== mat.ghostEdge) part.material.dispose();
      bodies.delete(id);
    }
    if (section) syncSection();
    invalidate();
  }

  // Shows hidden bodies for a moment as ghosts: { color, payload, soft } each. They come in, stay
  // and fade out, seen through whatever is in front, and are never there to be picked.
  const FLASH = { in: 100, stay: 650, out: 450 }; // in all, as long as row-found in app.css
  let flashFrame = 0;
  let flashTimer = 0;
  function endFlash() {
    cancelAnimationFrame(flashFrame);
    clearTimeout(flashTimer);
    if (!flashRoot.children.length) return;
    for (const part of flashRoot.children) {
      part.geometry.dispose();
      if (part.material !== mat.flashEdge) part.material.dispose();
    }
    flashRoot.clear();
    invalidate();
  }
  function flash(list) {
    endFlash();
    const skins = list.map(({ color, payload, soft }) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(payload.positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(payload.normals, 3));
      geometry.setIndex(new THREE.BufferAttribute(payload.indices, 1));
      const skin = new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, transparent: true, depthTest: false, depthWrite: false });
      const lines = new LineSegments2(new LineSegmentsGeometry(), mat.flashEdge);
      setLines(lines, visibleEdgeLines(payload, soft));
      lines.renderOrder = 1;
      flashRoot.add(new THREE.Mesh(geometry, skin), lines);
      return skin;
    });
    const show = (k) => {
      for (const skin of skins) skin.opacity = 0.32 * k;
      mat.flashEdge.opacity = 0.3 * k;
      invalidate();
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(1);
      flashTimer = setTimeout(endFlash, FLASH.in + FLASH.stay + FLASH.out);
      return;
    }
    const started = performance.now();
    const step = (now) => {
      const t = Math.max(0, now - started);
      const left = FLASH.in + FLASH.stay + FLASH.out - t;
      if (left <= 0) return endFlash();
      show(Math.min(1, t / FLASH.in, left / FLASH.out));
      flashFrame = requestAnimationFrame(step);
    };
    step(started);
  }

  // Shows the bodies under a transform while they are being dragged (null ends the preview).
  function previewTransform(ids, matrix) {
    for (const [id, body] of bodies) {
      if (matrix && ids.includes(id)) body.group.matrix.copy(matrix);
      else body.group.matrix.identity();
      body.group.matrixWorldNeedsUpdate = true;
    }
    if (matrix && ids.includes(hinted.id)) hintRoot.matrix.copy(matrix);
    else hintRoot.matrix.identity();
    hintRoot.matrixWorldNeedsUpdate = true;
    // Faces that come to share a plane as an object moves are stepped apart as they are at rest.
    const shown = [...bodies].sort(([, a], [, b]) => a.order - b.order);
    const { levels, shared } = sharedFaces(shown.map(([id, body]) => ({ payload: body.payload, matrix: matrix && ids.includes(id) ? matrix : null })));
    shown.forEach(([, body], index) => stepBack(body, levels[index], shared[index]));
    if (section) {
      placeFrame();
      emphasizeFrame(Boolean(matrix));
    }
    invalidate();
  }

  let pullPreview = null;

  // The body stays on screen. The selected triangles and their rim make a unit-height prism
  // in the face's own plane, so dragging only scales this group along its z. With a turn (degrees,
  // counterclockwise seen from outside, by the far end) the outline shown is that of a twisted
  // pull: the far outline turned about middle, a point of the face, and each corner's line wound
  // round to it. Only the outline: a twisted pull is never shown filled.
  function makePullPreview(body, face, normal, turn = 0, middle = null) {
    const { positions, indices, faceGroups, edgeGroups, edgeFaces, edgeLines } = body.payload;
    const start = faceGroups[face * 2];
    const end = start + faceGroups[face * 2 + 1];
    const group = new THREE.Group();
    group.position.fromArray(positions, indices[start] * 3);
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...normal));
    const inverse = group.quaternion.clone().invert();
    const local = (array, offset) => {
      const p = new THREE.Vector3().fromArray(array, offset).sub(group.position).applyQuaternion(inverse);
      return [p.x, p.y];
    };
    const surface = [];
    const bottom = [];
    const lines = [];
    const border = new Map();
    for (let i = start; i < end; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = indices[i + j], b = indices[i + (j + 1) % 3];
        surface.push(...local(positions, a * 3), 1);
        // Wound the other way: the prism's floor, which closes it for a section's stencil.
        bottom.push(...local(positions, indices[i + 2 - j] * 3), 0);
        // The two triangles of an interior edge visit it in opposite directions.
        if (!border.delete(b + ',' + a)) border.set(a + ',' + b, [a, b]);
      }
    }
    const pivot = turn ? local(middle, 0) : [0, 0];
    const turned = ([x, y], t) => {
      if (!turn) return [x, y];
      const angle = (turn * t * Math.PI) / 180;
      const [c, s, dx, dy] = [Math.cos(angle), Math.sin(angle), x - pivot[0], y - pivot[1]];
      return [pivot[0] + dx * c - dy * s, pivot[1] + dx * s + dy * c];
    };
    const winds = turn ? Math.max(1, Math.min(72, Math.ceil(Math.abs(turn) / 10))) : 1; // a piece every 10°
    for (const [a, b] of border.values()) {
      const p = local(positions, a * 3), q = local(positions, b * 3);
      surface.push(...p, 0, ...q, 0, ...q, 1, ...p, 0, ...q, 1, ...p, 1);
      lines.push(...turned(p, 1), 1, ...turned(q, 1), 1);
    }
    // Only CAD vertices leave a vertical edge, not each sample of the curved rim.
    const corners = new Set();
    for (let e = 0; e < edgeGroups.length / 2; e++) {
      if (edgeFaces[2 * e] !== face && edgeFaces[2 * e + 1] !== face) continue;
      const first = edgeGroups[2 * e], count = edgeGroups[2 * e + 1];
      if (!count) continue;
      for (const index of [first, first + count - 1]) {
        const p = local(edgeLines, index * 3);
        const key = p.join(',');
        if (!corners.has(key)) for (let k = 0; k < winds; k++) lines.push(...turned(p, k / winds), k / winds, ...turned(p, (k + 1) / winds), (k + 1) / winds);
        corners.add(key);
      }
    }
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(surface, 3));
    geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry, body.mesh.material[0]), new LineSegments2(new LineSegmentsGeometry().setPositions(lines), mat.edge));
    group.userData = { body, turn, closed: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...surface, ...bottom], 3)), extras: [] };
    body.group.add(group);
    return group;
  }

  // In a section, a solid preview is closed off where it is cut like its body (syncSection): the
  // body's stencil marks and faint cut-away shell are drawn for the prism too.
  function syncPullSection() {
    if (!pullPreview) return;
    const { body, closed, extras } = pullPreview.userData;
    for (const part of extras.splice(0)) pullPreview.remove(part);
    if (!section || !body.caps || !body.ghost) return;
    for (const cap of body.caps) {
      const mesh = new THREE.Mesh(closed, cap.material);
      mesh.renderOrder = cap.renderOrder;
      extras.push(mesh);
    }
    const shell = new THREE.Mesh(closed, body.ghost[0].material);
    shell.renderOrder = body.ghost[0].renderOrder;
    extras.push(shell);
    pullPreview.add(...extras);
    showPullExtras();
  }

  // Only a solid prism is capped: an outline of a cut has no inside to close off.
  function showPullExtras() {
    for (const part of pullPreview.userData.extras) part.visible = pullPreview.children[0].visible;
  }

  function endPullPreview() {
    if (!pullPreview) return;
    pullPreview.removeFromParent();
    // The section's parts share the closed geometry and the body's materials.
    for (const part of pullPreview.userData.extras) pullPreview.remove(part);
    pullPreview.userData.closed.dispose();
    clearGroup(pullPreview);
    pullPreview = null;
  }

  // twist: the face's twist in degrees, about middle, as it is pulled out.
  function previewPull(id, face, normal, distance, filled, twist = 0, middle = null) {
    if (id == null) endPullPreview();
    else {
      const turn = middle ? twist : 0;
      if (pullPreview && pullPreview.userData.turn !== turn) endPullPreview();
      if (!pullPreview) {
        pullPreview = makePullPreview(bodies.get(id), face, normal, turn, middle);
        syncPullSection();
      }
      const [surface, outline] = pullPreview.children;
      surface.visible = filled;
      showPullExtras();
      outline.material = filled ? mat.edge : mat.pullOutline;
      outline.renderOrder = filled ? 0 : 3;
      pullPreview.visible = distance !== 0;
      pullPreview.scale.z = distance;
    }
    invalidate();
  }

  // Corners being moved, shown on the body itself while the kernel is too slow to make each step:
  // preview, its mesh as the kernel will make it (previewMesh in geom.js), and its edges, each point
  // moved by its share of the vector by (sharesOf(lines), lineShares in geom.js). Null ends it, putting the body's mesh
  // back unless a new one has come meanwhile.
  let cornerPreview = null;
  // A section's stencil marks and faint cut-away shell draw the body's own geometry, and its
  // edges (setSection): they go with a preview that stands in for it, or the cut stayed where the
  // solid was, and the faint edges drew lines already let go.
  function sectionTakes(body) {
    for (const cap of body.caps || []) cap.geometry = body.mesh.geometry;
    if (!body.ghost) return;
    body.ghost[0].geometry = body.mesh.geometry;
    body.ghost[1].geometry = body.lines.geometry;
  }
  function previewCorners(id, preview, sharesOf, by) {
    if (id == null) {
      if (!cornerPreview) return;
      const { body, payload, geometry, lines } = cornerPreview;
      cornerPreview = null;
      if (body.payload === payload) {
        body.mesh.geometry.dispose();
        body.mesh.geometry = geometry;
        setLines(body.lines, lines, edgeSides(payload.positions, payload.indices, lines));
        sectionTakes(body);
      } else geometry.dispose(); // a new mesh came meanwhile
      invalidate();
      return;
    }
    const body = bodies.get(id);
    if (!body || !body.payload) return;
    if (!cornerPreview || cornerPreview.body !== body || cornerPreview.payload !== body.payload) {
      if (cornerPreview) previewCorners(null);
      const lines = visibleEdgeLines(body.payload, body.soft);
      // The body's own geometry is kept aside, to be put back.
      cornerPreview = { body, payload: body.payload, geometry: body.mesh.geometry, lines, shares: sharesOf(lines) };
    }
    const { geometry: own, lines, shares } = cornerPreview;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(preview.positions, 3));
    geometry.setIndex(new THREE.BufferAttribute(preview.indices, 1));
    geometry.computeVertexNormals();
    // A face the move leaves alone keeps the kernel's own normals: by those worked out from its
    // triangles, a round face beside the corner showed its facets for as long as the drag lasted.
    const normal = geometry.getAttribute('normal');
    const { normals, indices: points, faceGroups } = body.payload;
    for (let f = 0; preview.kept && f < preview.kept.length; f++) {
      if (!preview.kept[f]) continue;
      for (let i = faceGroups[f * 2]; i < faceGroups[f * 2] + faceGroups[f * 2 + 1]; i++) {
        const v = points[i];
        normal.setXYZ(v, normals[v * 3], normals[v * 3 + 1], normals[v * 3 + 2]);
      }
    }
    geometry.computeBoundingSphere();
    geometry.addGroup(0, preview.indices.length, 0);
    if (body.mesh.geometry !== own) body.mesh.geometry.dispose();
    body.mesh.geometry = geometry;
    const moved = Float32Array.from(lines);
    for (const [i, share] of shares) for (let c = 0; c < 3; c++) moved[i + c] += by[c] * share;
    setLines(body.lines, moved, edgeSides(preview.positions, preview.indices, moved));
    sectionTakes(body);
    // What a pick finds on the preview is a triangle of the preview, not of the body's mesh.
    cornerPreview.shown = preview;
    invalidate();
  }

  // A rounding's outline, drawn over the body while the kernel is too slow to show each size:
  // positions are line segments in the body's frame (null ends the preview).
  let roundPreview = null;
  // bad: the kernel refused it. It is drawn thicker, dashed and in red, since red alone is hard to
  // tell from the orange of one that can be made.
  function previewRound(id, positions, bad = false) {
    if (roundPreview) {
      roundPreview.removeFromParent();
      roundPreview.geometry.dispose();
      roundPreview = null;
    }
    const body = id != null && bodies.get(id);
    if (body && positions?.length) {
      roundPreview = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), bad ? mat.badOutline : mat.pullOutline);
      roundPreview.renderOrder = 3;
      body.group.add(roundPreview);
      if (bad) {
        roundPreview.computeLineDistances();
        const pixel = wpp(body.group.localToWorld(new THREE.Vector3(positions[0], positions[1], positions[2])));
        Object.assign(mat.badOutline, { dashSize: 9 * pixel, gapSize: 5 * pixel });
      }
    }
    invalidate();
  }

  // ---------- Section and overhangs ----------

  // A section hides everything on one side of a plane, in the view alone, to show the inside of
  // the model. Each solid is closed off where it is cut: its back faces mark, in the stencil
  // buffer, where the cut looks into it, and a sheet in the plane is drawn there in its color.
  const cut = new THREE.Plane();
  const away = new THREE.Plane(); // the same plane, keeping the half that is cut away
  const capRoot = new THREE.Group();
  scene.add(capRoot);
  let section = null;
  const clipped = () => [mat.edge, mat.edgeSelected, mat.edgeHover, mat.pickEdge, mat.hoverEdge, mat.pickFace, mat.pickFaceOwn, mat.hoverFace, mat.overhang, mat.thinWall, mat.pullOutline, mat.badOutline,
    ...[...bodies.values()].flatMap((body) => body.mesh.material)];

  // The plane of the cut is outlined, a little beyond the model, so that it shows the cut stays
  // where it is while objects move through it. It stands out while something moves.
  const cutFrame = new LineSegments2(new LineSegmentsGeometry(), mat.sectionFrame);
  cutFrame.visible = false;
  cutFrame.renderOrder = 2002;
  scene.add(cutFrame);
  let cutFrameTimer = 0;
  let frameCorners = []; // the frame's corners, for picking it to drag the cut
  let frameHeld = false; // the frame stands out while it is hovered or dragged
  // A slim double arrow along the cut's axis, on a top corner of the frame, shows that the frame
  // can be dragged. It is in the frame's own color, so that it is not taken for a move arrow.
  let grip = null;
  let gripAxis = -1;
  let gripKey = '';
  function setGrip(axis) {
    const key = `${axis}:${colors.ghost}`;
    if (key === gripKey) return;
    if (grip) {
      overlay.remove(grip);
      grip.traverse((child) => {
        if (!child.geometry) return;
        child.geometry.dispose();
        child.material.dispose();
      });
    }
    gripKey = key;
    gripAxis = axis;
    grip = slideObject(colors.ghost);
    grip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().setComponent(axis, 1));
    overlay.add(grip);
  }
  // It sits on the corner of the frame nearest the viewer, and moves to another as the view turns.
  let gripCorner = -1;
  beforeRender.push(() => {
    if (!grip || !grip.visible || frameCorners.length !== 4) return;
    gripCorner = nearestCorner(frameCorners, camera.position, gripCorner);
    grip.position.copy(frameCorners[gripCorner]);
    grip.scale.setScalar(wpp(grip.position));
  });
  function emphasizeFrame(on) {
    on ||= frameHeld;
    clearTimeout(cutFrameTimer);
    mat.sectionFrame.opacity = on ? 1 : 0.7;
    mat.sectionFrame.linewidth = on ? 2.4 : 1.6;
  }
  function placeFrame() {
    cutFrame.visible = Boolean(section) && bodies.size > 0;
    frameCorners = [];
    if (grip) grip.visible = cutFrame.visible;
    if (!cutFrame.visible) return;
    // The box around the model as it is shown, dragged objects where they are dragged to.
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const body of bodies.values()) {
      const moved = movedBox(body.payload.bbox, body.group.matrix);
      for (let k = 0; k < 3; k++) {
        box[k] = Math.min(box[k], moved[k]);
        box[k + 3] = Math.max(box[k + 3], moved[k + 3]);
      }
    }
    const { axis, at } = section;
    const [u, v] = [0, 1, 2].filter((i) => i !== axis);
    const extent = Math.max(box[u + 3] - box[u], box[v + 3] - box[v]);
    const margin = Math.max(4, extent * 0.08);
    const lowU = box[u] - margin;
    const highU = box[u + 3] + margin;
    // A frame across the bed stops at the bed, unless the model goes below it.
    const lowV = v === 2 ? Math.min(box[2], Math.max(0, box[2] - margin)) : box[v] - margin;
    const highV = box[v + 3] + margin;
    const corner = (a, b) => {
      const point = [0, 0, 0];
      point[axis] = at;
      point[u] = a;
      point[v] = b;
      return point;
    };
    const corners = [corner(lowU, lowV), corner(highU, lowV), corner(highU, highV), corner(lowU, highV)];
    frameCorners = corners.map((p) => new THREE.Vector3(...p));
    setGrip(axis);
    grip.visible = true;
    cutFrame.geometry.dispose();
    cutFrame.geometry = new LineSegmentsGeometry().setPositions(corners.flatMap((p, i) => [...p, ...corners[(i + 1) % 4]]));
    cutFrame.computeLineDistances();
    const dash = Math.max(1, (extent + 2 * margin) / 60);
    mat.sectionFrame.dashSize = dash;
    mat.sectionFrame.gapSize = dash * 0.7;
  }

  function syncSection() {
    placeFrame();
    for (const body of bodies.values()) {
      for (const mesh of body.caps || []) {
        body.group.remove(mesh);
        mesh.material.dispose();
      }
      body.caps = null;
      for (const part of body.ghost || []) {
        body.group.remove(part);
        if (part.material !== mat.ghostEdge) part.material.dispose();
      }
      body.ghost = null;
    }
    for (const sheet of [...capRoot.children]) {
      capRoot.remove(sheet);
      sheet.geometry.dispose();
      sheet.material.dispose();
    }
    for (const material of clipped()) {
      material.clippingPlanes = section ? [cut] : null;
      material.needsUpdate = true;
    }
    if (!section) return syncPullSection();
    const { axis, at, flip } = section;
    // The far half of the model stays for a cut from front to back, the near (or lower) half otherwise.
    const high = (axis === 1) !== Boolean(flip);
    const normal = new THREE.Vector3().setComponent(axis, high ? 1 : -1);
    // The cut sits a hair inside the half that stays, so that a face lying in its plane is cut
    // away whole rather than speckled, and the cut face shows there evenly.
    cut.set(normal, (high ? -at : at) - 0.01);
    away.copy(cut).negate();
    mat.ghostEdge.clippingPlanes = [away];
    const marks = (side, op) => new THREE.MeshBasicMaterial({ side, depthWrite: false, depthTest: false, colorWrite: false, stencilWrite: true,
      stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op, clippingPlanes: [cut] });
    for (const body of bodies.values()) {
      const order = 10 + body.order * 2;
      body.caps = [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]].map(([side, op]) => {
        const mesh = new THREE.Mesh(body.mesh.geometry, marks(side, op));
        mesh.renderOrder = order;
        body.group.add(mesh);
        return mesh;
      });
      // The half that is cut away stays as a faint shell with its edges: the object is whole,
      // and only the view is open.
      const shell = new THREE.Mesh(body.mesh.geometry, new THREE.MeshBasicMaterial({ color: body.color, transparent: true, opacity: 0.18, depthWrite: false, clippingPlanes: [away] }));
      shell.renderOrder = 2000;
      const edges = new LineSegments2(body.lines.geometry, mat.ghostEdge);
      edges.renderOrder = 2001;
      body.ghost = [shell, edges];
      body.group.add(shell, edges);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1e4, 1e4), setBack(new THREE.MeshStandardMaterial({ color: new THREE.Color(body.color).multiplyScalar(0.72), roughness: 0.9, metalness: 0,
        // Set back in depth, so that the faint cut-away half, whose faces can lie in the same plane,
        // is drawn over it evenly from every angle.
        side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
        stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }), 1));
      sheet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      sheet.position.setComponent(axis, at);
      sheet.renderOrder = order + 1;
      // Each solid's marks are wiped once its sheet is drawn, before the next solid's are made.
      sheet.onAfterRender = () => renderer.clearStencil();
      capRoot.add(sheet);
    }
    syncPullSection();
  }

  // Slides the cut along its axis. Its materials stay: made anew, each step of a drag had the
  // browser compile their shaders again.
  function slideSection() {
    const { axis, at } = section;
    placeFrame();
    cut.constant = (cut.normal.getComponent(axis) > 0 ? -at : at) - 0.01;
    away.copy(cut).negate();
    for (const sheet of capRoot.children) sheet.position.setComponent(axis, at);
  }

  // { axis: 0, 1 or 2, at, flip } cuts the view across that axis at that place; null shows it whole.
  function setSection(next) {
    const slid = section && next && section.axis === next.axis && Boolean(section.flip) === Boolean(next.flip);
    section = next;
    if (slid) slideSection();
    else syncSection();
    // The outline stands out for a moment when the cut moves.
    emphasizeFrame(Boolean(section));
    if (section) {
      cutFrameTimer = setTimeout(() => {
        emphasizeFrame(false);
        invalidate();
      }, 900);
    }
    invalidate();
  }

  // The point of the cut's frame nearest to (x, y) within maxPx, or null. The frame is grabbed
  // to drag the cut along its axis.
  function pickSectionFrame(x, y, maxPx) {
    if (!cutFrame.visible || frameCorners.length !== 4) return null;
    settle(); // the grip is placed as the frame is drawn
    // The grip's arrows first, with a reach as wide as the move arrows'.
    const reach = SLIDE_LENGTH * wpp(grip.position);
    const ends = [1, -1].map((side) => toScreen(grip.position.clone().addScaledVector(new THREE.Vector3().setComponent(gripAxis, side), reach)));
    if (!ends.some((end) => end.behind)) {
      const dx = ends[1].x - ends[0].x;
      const dy = ends[1].y - ends[0].y;
      const len2 = dx * dx + dy * dy;
      const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - ends[0].x) * dx + (y - ends[0].y) * dy) / len2)) : 0.5;
      if (Math.hypot(x - (ends[0].x + dx * t), y - (ends[0].y + dy * t)) <= Math.max(maxPx, 12)) return { point: grip.position.clone() };
    }
    let best = null;
    for (let i = 0; i < 4; i++) {
      const a = frameCorners[i];
      const b = frameCorners[(i + 1) % 4];
      const sa = toScreen(a);
      const sb = toScreen(b);
      if (sa.behind || sb.behind) continue;
      const dx = sb.x - sa.x;
      const dy = sb.y - sa.y;
      const len2 = dx * dx + dy * dy;
      const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - sa.x) * dx + (y - sa.y) * dy) / len2)) : 0;
      const d = Math.hypot(x - (sa.x + dx * t), y - (sa.y + dy * t));
      if (d <= maxPx && (!best || d < best.d)) best = { d, point: a.clone().lerp(b, t) };
    }
    return best && { point: best.point };
  }

  // Holds the frame's emphasis while it is hovered or dragged.
  function holdSectionFrame(on) {
    if (frameHeld === on) return;
    frameHeld = on;
    emphasizeFrame(on);
    invalidate();
  }

  const hidden = (point) => Boolean(section) && cut.distanceToPoint(point) < -1e-6;

  // Marks part of each body's surface: found is a map from body id to what geometryOf makes a geometry of.
  function setMarks(name, found, order, geometryOf) {
    for (const [id, body] of bodies) {
      if (body[name]) {
        body.group.remove(body[name]);
        body[name].geometry.dispose();
        body[name] = null;
      }
      const marked = found && found.get(id);
      if (!marked || !marked.length) continue;
      body[name] = new THREE.Mesh(geometryOf(marked, body), mat[name]);
      body[name].renderOrder = order;
      body.group.add(body[name]);
    }
    invalidate();
  }
  // The overhanging triangles of each body, as corner indices.
  const setOverhangs = (found) => setMarks('overhang', found, 2, (triangles, body) => new THREE.BufferGeometry()
    .setAttribute('position', new THREE.BufferAttribute(body.payload.positions, 3)).setIndex(new THREE.BufferAttribute(triangles, 1)));
  // The thin walls of each body, as the corners of triangles of their own.
  const setThinWalls = (found) => setMarks('thinWall', found, 3, (corners) => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(corners, 3)));

  // ---------- Selection and hover marks ----------

  const marks = { selected: new Set(), hovered: null, boxed: false };

  function styleBodies() {
    for (const [id, body] of bodies) {
      const selected = marks.selected.has(id);
      // With a face or edge picked, the body's own edges stay dark so the picked part stands out.
      body.lines.material = selected && marks.boxed ? mat.edgeSelected : id === marks.hovered ? mat.edgeHover : mat.edge;
      body.bounds.visible = selected && marks.boxed;
    }
  }

  function faceMesh(payload, face, material) {
    const start = payload.faceGroups[face * 2];
    const count = payload.faceGroups[face * 2 + 1];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(payload.positions, 3));
    geometry.setIndex(new THREE.BufferAttribute(payload.indices.slice(start, start + count), 1));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = 2;
    return mesh;
  }

  function edgeLines(payload, edges, material) {
    const positions = [];
    for (const e of edges) {
      const start = payload.edgeGroups[e * 2] * 3;
      const end = start + payload.edgeGroups[e * 2 + 1] * 3;
      for (let i = start; i < end; i++) positions.push(payload.edgeLines[i]);
    }
    if (positions.length < 6) return null;
    const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), material);
    lines.renderOrder = 3;
    return lines;
  }

  const selectionRoot = new THREE.Group();
  const hoverRoot = new THREE.Group();
  const hintRoot = new THREE.Group();
  markRoot.add(hintRoot, selectionRoot, hoverRoot);

  // The plane selected corners slide across ({ o, n, u, v } and half, how far it is shown each
  // way from o), as a faint outlined square, or null for none. Seen through what is in front of it,
  // as it often lies in a face. On a small object, or from far away, it is shown larger, no less
  // than PLANE_LEAST pixels each way (cornerPlaneHalf), so that there is always room to drag it.
  const cornerPlaneRoot = new THREE.Group();
  markRoot.add(cornerPlaneRoot);
  const planeFill = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const planeEdge = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.32, depthTest: false, depthWrite: false });
  // Brighter under the pointer, and while it is dragged: it can be taken hold of anywhere.
  const PLANE_FILL = 0.14;
  function lightCornerPlane(on) {
    const opacity = on ? 0.26 : PLANE_FILL;
    if (planeFill.opacity === opacity) return;
    planeFill.opacity = opacity;
    if (shownPlane) invalidate();
  }
  const PLANE_LEAST = 72;
  let planeAt = null; // { o, half } of the one shown
  const cornerPlaneHalf = () => (planeAt ? Math.max(planeAt.half, PLANE_LEAST * wpp(planeAt.o)) : 0);
  beforeRender.push(() => { if (planeAt) cornerPlaneRoot.scale.setScalar(cornerPlaneHalf()); });
  let shownPlane = '';
  function setCornerPlane(plane, half = 0) {
    const key = plane ? [...plane.o, ...plane.n, half].map((v) => v.toFixed(5)).join() : '';
    if (key === shownPlane) return;
    shownPlane = key;
    clearGroup(cornerPlaneRoot);
    planeAt = plane && { o: new THREE.Vector3(...plane.o), half };
    if (plane) {
      cornerPlaneRoot.position.copy(planeAt.o);
      const at = (a, b) => [0, 1, 2].map((i) => plane.u[i] * a + plane.v[i] * b);
      const corners = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
      const edge = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3)), planeEdge);
      const fill = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => corners[i]), 3)), planeFill);
      edge.renderOrder = fill.renderOrder = 2;
      cornerPlaneRoot.add(fill, edge);
    }
    invalidate();
  }

  // points: the corners of object id to mark faintly, or null. They go with the object where a
  // drag shows it moved (previewTransform).
  let hinted = { points: null, id: null };
  hintRoot.matrixAutoUpdate = false;
  function setCornerHints(points, id = null) {
    if (points === hinted.points && id === hinted.id) return;
    hinted = { points, id };
    clearGroup(hintRoot);
    if (points && points.length) {
      const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)), mat.hintDot);
      dots.renderOrder = 3;
      hintRoot.add(dots);
    }
    invalidate();
  }

  function fillMarks(root, mark, faceMaterial, edgeMaterial) {
    clearGroup(root);
    if (mark && mark.face) {
      const { payload, index, own } = mark.face;
      root.add(faceMesh(payload, index, own ? mat.pickFaceOwn : faceMaterial));
      if (own) {
        const round = [];
        for (let e = 0; e < payload.edgeGroups.length / 2; e++) if (payload.edgeFaces[e * 2] === index || payload.edgeFaces[e * 2 + 1] === index) round.push(e);
        const outline = edgeLines(payload, round, edgeMaterial);
        if (outline) root.add(outline);
      }
    }
    if (mark && mark.edges) {
      const lines = edgeLines(mark.edges.payload, mark.edges.indices, edgeMaterial);
      if (lines) root.add(lines);
    }
    if (mark && mark.points && mark.points.length) {
      const geometry = () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(mark.points.flat(), 3));
      const ring = new THREE.Points(geometry(), mat.dotRing);
      const fill = new THREE.Points(geometry(), root === hoverRoot ? mat.hoverDot : mat.pickDot);
      ring.renderOrder = 4;
      fill.renderOrder = 5;
      root.add(ring, fill);
    }
  }

  // mark: { bodies: [id], face: { payload, index, own }, edges: { payload, indices }, points: [[x, y, z]], plain }
  // A face with own set has a color of its own, which a full wash would hide: it is marked by its
  // outline over a faint one.
  // Whole bodies get a box around them; a body shown for its face or edge (or plain) does not.
  function setSelection(mark) {
    marks.selected = new Set((mark && mark.bodies) || []);
    marks.boxed = Boolean(mark && !mark.face && !mark.edges && !mark.points && !mark.plain);
    styleBodies();
    fillMarks(selectionRoot, mark, mat.pickFace, mat.pickEdge);
    invalidate();
  }

  // mark: { body: id } or { face } or { edges } or { points }, or null
  function setHover(mark) {
    marks.hovered = mark && mark.body != null ? mark.body : null;
    styleBodies();
    fillMarks(hoverRoot, mark, mat.hoverFace, mat.hoverEdge);
    invalidate();
  }

  // ---------- Sketches ----------

  const sketches = new Map(); // id -> { group, fill }
  let draftGroups = [];

  function planeMatrix(plane, lift) {
    const x = new THREE.Vector3(...plane.x);
    const n = new THREE.Vector3(...plane.n);
    const y = new THREE.Vector3().crossVectors(n, x);
    return new THREE.Matrix4().makeBasis(x, y, n).setPosition(new THREE.Vector3(...plane.o).addScaledVector(n, lift));
  }

  // style: 'picked' for a selected drawing, which is marked in the color of what is selected, as
  // an object is; 'draft' for a shape being drawn, bolder than a drawing at rest.
  const WRAP_LIFT = 0.04; // mm a wrapped drawing is shown off its surface
  const WRAP_STEP = 0.8; // mm, the longest straight piece of a wrapped drawing shown
  function sketchGroup(sketch, style, closes = true) {
    const line = style === 'picked' ? mat.sketchPicked : style === 'draft' ? mat.sketchSelected : mat.sketch;
    const area = style === 'picked' ? mat.sketchFillPicked : style === 'draft' ? mat.sketchFillSelected : mat.sketchFill;
    const group = new THREE.Group();
    group.matrixAutoUpdate = false;
    // Text wrapped round a round face is bent onto it, in the model's own coordinates: its sides
    // in short pieces and its area in small triangles, a little off the surface.
    const wrapped = Boolean(sketch.wrap);
    const onWrap = (u, v) => wrapPoint(sketch, u, v, WRAP_LIFT);
    if (!wrapped) group.matrix.copy(planeMatrix(sketch.plane, 0.03));
    const positions = [];
    const side = (a, b) => {
      if (!wrapped) return void positions.push(a[0], a[1], 0, b[0], b[1], 0);
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / WRAP_STEP));
      let from = onWrap(a[0], a[1]);
      for (let k = 1; k <= steps; k++) {
        const to = onWrap(a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps);
        positions.push(...from, ...to);
        from = to;
      }
    };
    const loop = (points, closed) => {
      for (let i = 0; i + 1 < points.length || (closed && i < points.length); i++) side(points[i], points[(i + 1) % points.length]);
    };
    const path = (points) => new THREE.Path(points.map((p) => new THREE.Vector2(p[0], p[1])));
    // A drawing's areas are filled, and can be tapped; a shape in progress is left open, and a
    // line has no area: it is its outline alone, closed or not.
    const parts = partsOf(sketch).filter((part) => part.outer.length >= 3);
    const open = parts.length ? null : outline2d(sketch.profile);
    const lined = sketch.profile.kind === 'line';
    let fill = null;
    if (parts.length) {
      const shapes = parts.map((part) => {
        const shape = new THREE.Shape(part.outer.map((p) => new THREE.Vector2(p[0], p[1])));
        shape.holes = part.holes.map(path);
        loop(part.outer, true);
        for (const hole of part.holes) loop(hole, true);
        return shape;
      });
      let geometry = new THREE.ShapeGeometry(shapes);
      if (wrapped) {
        const flat = geometry.toNonIndexed().getAttribute('position');
        const xy = [];
        for (let i = 0; i < flat.count; i++) xy.push(flat.getX(i), flat.getY(i));
        const bent = splitTriangles(xy, WRAP_STEP);
        const out = [];
        for (let i = 0; i < bent.length; i += 2) out.push(...onWrap(bent[i], bent[i + 1]));
        geometry.dispose();
        geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
      }
      fill = new THREE.Mesh(geometry, area);
      fill.userData.sketch = sketch.id;
      fill.renderOrder = 1;
      group.add(fill);
    } else loop(open, lined && sketch.profile.closed === true);
    if (positions.length >= 6) {
      const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), line);
      lines.renderOrder = style === 'picked' ? 3 : 2;
      group.add(lines);
      // A drawing beside the Revolve axis shows the axis and its own reflection across it: the
      // far side of the solid it would make.
      if (sketch.axis) {
        let top = 0;
        const far = positions.map((value, i) => {
          if (i % 3 === 1) top = Math.max(top, value);
          return i % 3 ? value : -value;
        });
        const ghost = new LineSegments2(new LineSegmentsGeometry().setPositions([...far, 0, 0, 0, 0, top * 1.1 + 5, 0]), mat.sketch);
        ghost.renderOrder = 2;
        group.add(ghost);
      }
    }
    // The corners of an outline in progress, a fixed size on the screen; the first, which closes the
    // shape, is a larger ring.
    if (closes && sketch.profile.kind === 'path' && open.length) {
      const dots = (points, material, order) => {
        const one = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(([u, v]) => [u, v, 0]), 3)), material);
        one.renderOrder = order;
        group.add(one);
      };
      const corners = sketch.profile.corners || [];
      if (corners.length) dots(corners, mat.draftDot, 4);
      dots([open[0]], mat.draftFirst, 5);
      dots([open[0]], mat.draftCore, 6);
    }
    // A line is tapped along its length (pickSketch): its points, in the plane's coordinates.
    return { group, fill, path: lined && sketch.id != null && open.length >= 2 ? { points: open, closed: sketch.profile.closed === true } : null };
  }

  // A drawing pulled over a slow solid: its filled areas as a prism of unit height in its plane,
  // stretched along the plane's normal as it is dragged, as previewPull does for a face. Solid
  // (color) where the pull makes or adds to a solid, an outline where it cuts into one or the
  // view is sectioned (the prism has no body to close it off).
  let extrudePreview = null;
  function makeExtrudePreview(sketch, color) {
    const group = new THREE.Group();
    group.matrixAutoUpdate = false;
    const parts = partsOf(sketch).filter((part) => part.outer.length >= 3);
    const shapes = parts.map((part) => {
      const shape = new THREE.Shape(part.outer.map((p) => new THREE.Vector2(p[0], p[1])));
      shape.holes = part.holes.map((hole) => new THREE.Path(hole.map((p) => new THREE.Vector2(p[0], p[1]))));
      return shape;
    });
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    if (sketch.wrap) return makeWrappedPreview(sketch, parts, shapes, material, group);
    const solid = new THREE.Mesh(new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false, curveSegments: 1 }), material);
    // Each loop at both ends, and an upright edge only where the outline turns a corner.
    const lines = [];
    for (const loop of parts.flatMap((part) => [part.outer, ...part.holes])) {
      for (let i = 0; i < loop.length; i++) {
        const [a, b, c] = [loop[(i + loop.length - 1) % loop.length], loop[i], loop[(i + 1) % loop.length]];
        lines.push(b[0], b[1], 0, c[0], c[1], 0, b[0], b[1], 1, c[0], c[1], 1);
        const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
        const turn = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
        if (turn > 0.35) lines.push(b[0], b[1], 0, b[0], b[1], 1);
      }
    }
    const outline = new LineSegments2(new LineSegmentsGeometry().setPositions(lines), mat.edge);
    group.add(solid, outline);
    group.userData.base = planeMatrix(sketch.plane, 0);
    scene.add(group);
    return group;
  }

  // Text wrapped round a round face stands straight out from the curve, which no stretch of one
  // prism shows: its points are worked out again for each pull (wrappedPrism in geom.js).
  function makeWrappedPreview(sketch, parts, shapes, material, group) {
    const plain = new THREE.ShapeGeometry(shapes);
    const flat = plain.toNonIndexed().getAttribute('position');
    const uv = [];
    for (let i = 0; i < flat.count; i++) uv.push(flat.getX(i), flat.getY(i));
    plain.dispose();
    const { tris, lines } = wrappedPrism(sketch, parts, uv, WRAP_STEP);
    const geometry = new THREE.BufferGeometry();
    const solid = new THREE.Mesh(geometry, material);
    const outline = new LineSegments2(new LineSegmentsGeometry(), mat.edge);
    group.add(solid, outline);
    group.userData.pull = (distance) => {
      geometry.setAttribute('position', new THREE.BufferAttribute(pulledPoints(tris, distance), 3));
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      outline.geometry.setPositions(pulledPoints(lines, distance));
      outline.computeLineDistances?.();
    };
    group.userData.base = new THREE.Matrix4();
    scene.add(group);
    return group;
  }

  function previewExtrude(sketch, distance, color, filled) {
    if (!sketch) {
      if (!extrudePreview) return;
      extrudePreview.removeFromParent();
      const [solid] = extrudePreview.children;
      solid.material.dispose();
      clearGroup(extrudePreview);
      extrudePreview = null;
    } else {
      if (!extrudePreview) extrudePreview = makeExtrudePreview(sketch, color);
      const [solid, outline] = extrudePreview.children;
      const whole = filled && !section;
      solid.visible = whole;
      outline.material = whole ? mat.edge : mat.pullOutline;
      outline.renderOrder = whole ? 0 : 3;
      extrudePreview.visible = distance !== 0;
      if (extrudePreview.userData.pull) {
        if (distance !== 0 && distance !== extrudePreview.userData.at) extrudePreview.userData.pull(distance);
        extrudePreview.userData.at = distance;
      } else {
        // A zero scale would leave the matrix singular for the normals.
        extrudePreview.matrix.copy(extrudePreview.userData.base).multiply(new THREE.Matrix4().makeScale(1, 1, distance || 1));
      }
      extrudePreview.matrixWorldNeedsUpdate = true;
    }
    invalidate();
  }

  function disposeGroup(group) {
    group.traverse((child) => { if (child.geometry) child.geometry.dispose(); });
    group.removeFromParent();
  }

  // selected: the ids of the drawings that are selected.
  function setSketches(list, selected = []) {
    for (const entry of sketches.values()) disposeGroup(entry.group);
    sketches.clear();
    for (const sketch of list) {
      const entry = sketchGroup(sketch, selected.includes(sketch.id) ? 'picked' : 'plain');
      sketchRoot.add(entry.group);
      sketches.set(sketch.id, entry);
    }
    invalidate();
  }

  // The shape being drawn: { plane, profile, mirror } or null. mirror also shows it reflected
  // across the plane's y axis, as the far side of a spun outline.
  function setDraft(draft) {
    for (const group of draftGroups) disposeGroup(group);
    draftGroups = [];
    if (draft) {
      draftGroups.push(sketchGroup({ id: null, ...draft }, 'draft').group);
      if (draft.mirror) {
        const pts = draft.profile.pts.map(([u, v]) => [-u, v]);
        draftGroups.push(sketchGroup({ id: null, plane: draft.plane, profile: { ...draft.profile, pts } }, 'plain', false).group);
      }
      sketchRoot.add(...draftGroups);
    }
    invalidate();
  }

  // Thin lines over the model that show what a distance is measured between: [x, y, z, x, y, z, ...]
  // for each line's two ends.
  const guideRoot = new THREE.Group();
  scene.add(guideRoot);
  function setGuides(positions) {
    clearGroup(guideRoot);
    if (positions.length >= 6) {
      const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), mat.guide);
      lines.renderOrder = 4;
      guideRoot.add(lines);
    }
    invalidate();
  }

  // Edges of two objects that run the same way, drawn over the model in a yellow lime that stands
  // apart from the Y axis's green (--p3-parallel): [x, y, z, ...], two ends to a segment, or null.
  // axis ('x', 'y' or 'z'): an edge lined up with that axis of the bed, drawn in its color instead.
  const parallelRoot = new THREE.Group();
  scene.add(parallelRoot);
  const parallelAxis = {};
  function setParallel(positions, axis = null) {
    clearGroup(parallelRoot);
    if (positions && positions.length >= 6) {
      let material = mat.parallel;
      if (AXIS_COLORS[axis]) {
        material = parallelAxis[axis] ||= lineMaterial({ linewidth: 2.5, depthTest: false, depthWrite: false, transparent: true });
        material.color.set(AXIS_COLORS[axis]);
      }
      const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), material);
      lines.renderOrder = 6;
      parallelRoot.add(lines);
    }
    invalidate();
  }

  // The plane Cut in two will cut along, filled faintly in its outline's color inside the
  // outline (setGuides): its four corners in order, or null. The model hides it where the model is
  // nearer, so where it goes into the object shows; it hides nothing.
  const cutPlaneRoot = new THREE.Group();
  scene.add(cutPlaneRoot);
  const cutPlaneFill = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  function setCutPlane(corners) {
    clearGroup(cutPlaneRoot);
    if (corners && corners.length === 4) {
      const fill = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => corners[i]), 3)), cutPlaneFill);
      fill.renderOrder = 3;
      cutPlaneRoot.add(fill);
    }
    invalidate();
  }

  // The Ruler's lines, on a halo that keeps them clear on an object of any color: solid where they
  // are in sight, faint and dashed where the model hides them. [{ ends: [a, b], selected }], or
  // [{ segments: [x, y, z, ...], selected }] for an angle's sides or arc, two ends to a segment;
  // kind: length (the default), angle, size or aligned, which picks the color; the
  // selected one thicker. They are drawn once the model and the bed are: they are transparent.
  const rulerRoot = new THREE.Group();
  scene.add(rulerRoot);
  function setRulers(list) {
    clearGroup(rulerRoot);
    for (const { ends, segments, selected, kind = 'length' } of list) {
      const geometry = new LineSegmentsGeometry().setPositions(segments || [...ends[0], ...ends[1]]);
      const set = rulerSets[kind];
      const parts = selected
        ? [set.hiddenSelectedHalo, set.hiddenSelected, set.selectedHalo, set.selected]
        : [set.hiddenHalo, set.hidden, set.halo, set.line];
      if (kind === 'aligned') parts.splice(2, 0, selected ? rulerGlow.selected : rulerGlow.line);
      parts.forEach((material, i) => {
        const line = new LineSegments2(geometry, material);
        if (material.dashed) line.computeLineDistances();
        line.renderOrder = 6 + i;
        rulerRoot.add(line);
      });
    }
    invalidate();
  }

  // The outline of the one shape in focus within a combined drawing, drawn over the model in the
  // color of what is selected: [x, y, z, x, y, z, ...] for each line's two ends.
  const focusRoot = new THREE.Group();
  scene.add(focusRoot);
  function setFocus(positions) {
    clearGroup(focusRoot);
    if (positions.length >= 6) {
      const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(positions), mat.focusLine);
      lines.renderOrder = 5;
      focusRoot.add(lines);
    }
    invalidate();
  }

  // ---------- Camera ----------

  // Solids are drawn a little behind where they are, so that their edges show on them: by what one
  // pixel covers along the face (polygonOffset). Far out and at a slant, that is more than a thin
  // floor's thickness, and the bed showed through it. So, seen from above, the bed is set back
  // further still: scaled away from the eye, which leaves it where it is on the screen.
  function setBedBack() {
    const { x, y, z } = camera.position;
    const reach = Math.hypot(Math.abs(x) + bed.w / 2, Math.abs(y) + bed.d / 2); // to the bed's farthest corner
    const pixel = (2 * Math.tan((FOV * RAD) / 2)) / size.h;
    const back = z > 0 ? Math.min(0.5, 2 * pixel * (1 + reach / z)) : 0;
    bedRoot.scale.setScalar(1 + back);
    bedRoot.position.copy(camera.position).multiplyScalar(-back);
  }

  const UP = new THREE.Vector3(0, 0, 1);
  function applyCamera() {
    const cp = Math.cos(cam.pitch);
    camera.position.set(cam.target.x + cam.dist * cp * Math.cos(cam.yaw), cam.target.y + cam.dist * cp * Math.sin(cam.yaw), cam.target.z + cam.dist * Math.sin(cam.pitch));
    camera.near = Math.max(0.05, cam.dist / 300);
    camera.far = cam.dist * 30 + 4000;
    camera.aspect = size.w / size.h;
    camera.up.copy(boardUp || UP);
    camera.lookAt(cam.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    setBedBack();
    // The hidden part of a ruler keeps dashes about 7 pixels long at the center of the view.
    const dash = wpp(cam.target) * 7;
    for (const set of Object.values(rulerSets)) {
      for (const key of ['hidden', 'hiddenHalo', 'hiddenSelected', 'hiddenSelectedHalo']) {
        set[key].dashSize = dash;
        set[key].gapSize = dash * 0.75;
      }
    }
  }

  // World length of one CSS pixel at a point.
  const scratch = new THREE.Vector3();
  function wpp(point) {
    const forward = camera.getWorldDirection(scratch);
    const depth = Math.max(0.01, new THREE.Vector3().subVectors(point, camera.position).dot(forward));
    return (2 * depth * Math.tan((FOV * RAD) / 2)) / size.h;
  }

  function orbit(dx, dy) {
    cancelTween();
    cam.yaw -= dx * 0.0085;
    cam.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, cam.pitch + dy * 0.0085));
    invalidate();
  }

  function pan(dx, dy) {
    cancelTween();
    const scale = wpp(cam.target);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    cam.target.addScaledVector(right, -dx * scale).addScaledVector(up, dy * scale);
    invalidate();
  }

  // Zooming keeps what is under the pointer where it is: the model's surface there or, in a
  // section, the cut face seen into a solid; else the depth of the point the view turns about.
  function zoomAnchor(x, y) {
    const hit = pick(x, y);
    const line = ray(x, y);
    if (hit && section && hit.normal.dot(line.direction) > 0) {
      const inCut = line.intersectPlane(cut, new THREE.Vector3());
      if (inCut) return inCut;
    }
    if (hit) return hit.point;
    const forward = camera.getWorldDirection(new THREE.Vector3());
    return line.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(forward, cam.target), new THREE.Vector3());
  }

  // Zooms about the screen point (x, y), which stays put.
  // anchor: what is there, where that is known, as it is all through a pinch (zoomAnchor).
  function zoomAt(factor, x, y, anchor = zoomAnchor(x, y)) {
    cancelTween();
    const next = Math.max(4, Math.min(6000, cam.dist * factor));
    const applied = next / cam.dist;
    if (anchor) cam.target.lerp(anchor, 1 - applied);
    cam.dist = next;
    invalidate();
  }

  let tween = 0;
  function cancelTween() {
    if (tween) cancelAnimationFrame(tween);
    tween = 0;
  }

  function moveTo(goal, animate = true) {
    cancelTween();
    const from = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, target: cam.target.clone() };
    const to = { yaw: goal.yaw ?? cam.yaw, pitch: goal.pitch ?? cam.pitch, dist: goal.dist ?? cam.dist, target: goal.target ? goal.target.clone() : cam.target.clone() };
    // Turn the short way round.
    to.yaw = from.yaw + (((to.yaw - from.yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    const step = (now) => {
      const t = animate && !still ? Math.min(1, (now - started) / 260) : 1;
      const k = t * t * (3 - 2 * t);
      cam.yaw = from.yaw + (to.yaw - from.yaw) * k;
      cam.pitch = from.pitch + (to.pitch - from.pitch) * k;
      cam.dist = from.dist + (to.dist - from.dist) * k;
      cam.target.lerpVectors(from.target, to.target, k);
      invalidate();
      tween = t < 1 ? requestAnimationFrame(step) : 0;
    };
    step(started);
  }

  // The camera distance that fits a box [minx, miny, minz, maxx, maxy, maxz] in view.
  function framing(box, margin) {
    const center = new THREE.Vector3((box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2);
    const radius = Math.max(8, 0.5 * Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]));
    const half = Math.tan((FOV * RAD) / 2) * Math.min(1, size.w / size.h);
    return { target: center, dist: (radius / half) * margin };
  }

  // Frames the given box with room to work around it, or the whole bed. facing: { yaw, pitch } to
  // turn to as well.
  function fit(box, animate = true, facing = {}) {
    resize(); // the first fit comes before anything is drawn
    const goal = { yaw: facing.yaw ?? cam.yaw, pitch: facing.pitch ?? cam.pitch };
    moveTo({ ...goal, ...(box ? framing(box, 1.5) : bedFraming(goal)) }, animate);
  }

  // The bed seen from { yaw, pitch }, filling the canvas with a little room round it. Its nearer
  // half looks larger, so the view centers what is seen of it across the canvas rather than its
  // middle, and comes as close as its outline on the screen allows. Seen from low down, the bed
  // sits low, its near corner as far from the bottom edge as its sides are from the sides, which
  // leaves the room under the toolbar clear.
  function bedFraming({ yaw, pitch }) {
    const probe = camera.clone();
    probe.up.copy(UP);
    probe.aspect = size.w / size.h;
    probe.updateProjectionMatrix();
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => new THREE.Vector3((i * bed.w) / 2, (j * bed.d) / 2, 0));
    const tanHalf = Math.tan((FOV * RAD) / 2);
    const fill = 0.96;
    const target = new THREE.Vector3();
    let dist = framing([-bed.w / 2, -bed.d / 2, 0, bed.w / 2, bed.d / 2, 0], 1).dist;
    for (let i = 0; i < 8; i++) {
      const cp = Math.cos(pitch);
      probe.position.set(target.x + dist * cp * Math.cos(yaw), target.y + dist * cp * Math.sin(yaw), target.z + dist * Math.sin(pitch));
      probe.lookAt(target);
      probe.updateMatrixWorld(true);
      const seen = corners.map((corner) => corner.clone().project(probe));
      const [x0, x1] = [Math.min(...seen.map((p) => p.x)), Math.max(...seen.map((p) => p.x))];
      const [y0, y1] = [Math.min(...seen.map((p) => p.y)), Math.max(...seen.map((p) => p.y))];
      // Move what is seen to the middle of the canvas across and to its foot, then come in or back.
      const right = new THREE.Vector3().setFromMatrixColumn(probe.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(probe.matrixWorld, 1);
      const scale = Math.max((x1 - x0) / 2, (y1 - y0) / 2);
      target.addScaledVector(right, ((x0 + x1) / 2) * dist * tanHalf * probe.aspect).addScaledVector(up, (y0 + scale) * dist * tanHalf);
      dist *= scale / fill;
    }
    // The view turns about the point of the line of sight nearest the bed's middle, where the
    // target slides to, so a turn keeps the bed in view and a new solid lands near its middle.
    // (Where that line meets the bed, a low view sitting the bed at its foot would turn about a
    // spot far behind it.)
    const back = new THREE.Vector3(Math.cos(pitch) * Math.cos(yaw), Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch));
    const along = target.dot(back);
    target.addScaledVector(back, -along);
    return { target, dist: dist + along };
  }

  function setView(name, box) {
    if (name === 'home') fit(box, true, HOME);
    else if (VIEWS[name]) moveTo(VIEWS[name]);
  }

  // Where the camera is, to come back to with look().
  function pose() {
    return { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, target: cam.target.clone() };
  }

  // Looks squarely from a named view (top, front, right) at a w × h rectangle facing it, centered
  // on center, so that it fits the canvas below the top inset (px): in the middle of that room or,
  // with foot, its bottom edge along the bottom of the canvas.
  function faceRect(name, center, w, h, { inset = 0, foot = false } = {}) {
    resize();
    const { yaw, pitch } = VIEWS[name];
    const tanHalf = Math.tan((FOV * RAD) / 2);
    const room = Math.max(0.3, 1 - inset / size.h);
    const dist = Math.max(h / 2 / (tanHalf * room), w / 2 / (tanHalf * (size.w / size.h))) * 1.02;
    // Up the screen, in the world.
    const up = new THREE.Vector3(-Math.sin(pitch) * Math.cos(yaw), -Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch));
    const target = foot
      ? center.clone().addScaledVector(up, dist * tanHalf - h / 2)
      : center.clone().addScaledVector(up, (inset / 2) * ((2 * dist * tanHalf) / size.h));
    moveTo({ yaw, pitch, dist, target });
  }

  // Faces a box from the front, slightly from above so the bed still reads as a surface.
  function faceOn(box) {
    moveTo({ yaw: VIEWS.front.yaw, pitch: 6 * RAD, ...framing(box, 1.1) });
  }

  // Faces a square board on a plane ({ plane, half }, as setBoard takes) squarely, from the side
  // its normal points to.
  function faceBoard({ plane, half }) {
    const [nx, ny, nz] = plane.n;
    const flat = Math.hypot(nx, ny);
    const [ox, oy, oz] = plane.o;
    moveTo({
      yaw: flat > 1e-6 ? Math.atan2(ny, nx) : cam.yaw,
      pitch: Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, Math.asin(Math.max(-1, Math.min(1, nz))))),
      ...framing([ox - half, oy - half, oz - half, ox + half, oy + half, oz + half], 0.95)
    });
  }

  // ---------- Picking ----------

  const raycaster = new THREE.Raycaster();
  function ray(x, y) {
    settle();
    raycaster.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    return raycaster.ray;
  }

  function toScreen(point) {
    settle();
    const v = scratch.copy(point).project(camera);
    return { x: (v.x + 1) * 0.5 * size.w, y: (1 - v.y) * 0.5 * size.h, behind: v.z > 1 };
  }

  // Which face each triangle belongs to, worked out once per mesh.
  const triFacesOf = new WeakMap();
  function triangleFaces(payload) {
    let triFace = triFacesOf.get(payload);
    if (!triFace) {
      triFace = new Uint32Array(payload.indices.length / 3);
      for (let f = 0; f < payload.faceGroups.length / 2; f++) {
        const start = payload.faceGroups[f * 2] / 3;
        triFace.fill(f, start, start + payload.faceGroups[f * 2 + 1] / 3);
      }
      triFacesOf.set(payload, triFace);
    }
    return triFace;
  }

  // The nearest body under (x, y): { id, face, point, normal, planar, distance }, or null.
  function pick(x, y) {
    ray(x, y);
    const hits = raycaster.intersectObjects([...bodies.values()].map((body) => body.mesh), false).filter((h) => !hidden(h.point));
    if (!hits.length) return null;
    // Where faces of several objects meet in a plane, the one drawn there (the later) is picked.
    const order = (h) => bodies.get(h.object.userData.id).order;
    const hit = hits.filter((h) => h.distance - hits[0].distance < 1e-4).reduce((a, b) => (order(b) > order(a) ? b : a));
    const id = hit.object.userData.id;
    const payload = bodies.get(id).payload;
    // While a preview of moved corners stands in for the body, the triangle hit is one of the
    // preview's, which cuts its faces otherwise: read by the body's own, it was another face.
    const shown = cornerPreview && cornerPreview.body === bodies.get(id) && cornerPreview.shown;
    if (shown) {
      const face = triangleFaces(shown)[hit.faceIndex];
      return { id, face, point: hit.point.clone(), normal: hit.face.normal.clone(), planar: payload.facePlanar[face] === 1, distance: hit.distance };
    }
    const face = triangleFaces(payload)[hit.faceIndex];
    const a = payload.indices[hit.faceIndex * 3] * 3;
    const normal = new THREE.Vector3(payload.normals[a], payload.normals[a + 1], payload.normals[a + 2]);
    return { id, face, point: hit.point.clone(), normal, planar: payload.facePlanar[face] === 1, distance: hit.distance };
  }

  // Whether nothing of the model lies in front of a point, as far as can be told on the screen. It
  // stops at the first thing found and makes nothing on the way, so it takes a fraction of a pick.
  const eyeIn = new THREE.Vector3();
  const wayIn = new THREE.Vector3();
  const found = new THREE.Vector3();
  const back = new THREE.Matrix4();
  function inSight(point) {
    settle();
    const far = camera.position.distanceTo(point);
    const reach = far - (wpp(point) * 4 + 0.05);
    for (const { payload, group } of bodies.values()) {
      back.copy(group.matrix).invert();
      eyeIn.copy(camera.position).applyMatrix4(back);
      wayIn.copy(point).applyMatrix4(back).sub(eyeIn).divideScalar(far);
      const { positions: p, indices, bbox } = payload;
      const [ox, oy, oz, dx, dy, dz] = [eyeIn.x, eyeIn.y, eyeIn.z, wayIn.x, wayIn.y, wayIn.z];
      let near = 0;
      let last = reach;
      for (const [o, d, low, high] of [[ox, dx, bbox[0], bbox[3]], [oy, dy, bbox[1], bbox[4]], [oz, dz, bbox[2], bbox[5]]]) {
        if (Math.abs(d) < 1e-12) {
          if (o < low - 1e-3 || o > high + 1e-3) last = -1;
          continue;
        }
        const [one, two] = [(low - 1e-3 - o) / d, (high + 1e-3 - o) / d];
        near = Math.max(near, Math.min(one, two));
        last = Math.min(last, Math.max(one, two));
      }
      if (near > last) continue;
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
        const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        const qx = dy * vz - dz * vy, qy = dz * vx - dx * vz, qz = dx * vy - dy * vx;
        const det = ux * qx + uy * qy + uz * qz;
        if (det === 0) continue;
        const tx = ox - p[a], ty = oy - p[a + 1], tz = oz - p[a + 2];
        const s = (tx * qx + ty * qy + tz * qz) / det;
        if (s < 0 || s > 1) continue;
        const rx = ty * uz - tz * uy, ry = tz * ux - tx * uz, rz = tx * uy - ty * ux;
        const t = (dx * rx + dy * ry + dz * rz) / det;
        if (t < 0 || s + t > 1) continue;
        const along = (vx * rx + vy * ry + vz * rz) / det;
        if (along <= 0 || along > reach) continue;
        // What a section has cut away is not in front of anything.
        if (section && hidden(found.set(ox + dx * along, oy + dy * along, oz + dz * along).applyMatrix4(group.matrix))) continue;
        return false;
      }
    }
    return true;
  }

  // The line drawn nearest to (x, y) within reach pixels of it: { id, distance }, or null.
  function pickLine(x, y, reach) {
    let best = null;
    for (const [id, entry] of sketches) {
      if (!entry.path) continue;
      const { points, closed } = entry.path;
      const world = points.map((p) => new THREE.Vector3(p[0], p[1], 0).applyMatrix4(entry.group.matrix));
      const seen = world.map(toScreen);
      for (let i = 0; i + 1 < seen.length || (closed && i < seen.length); i++) {
        const [a, b] = [seen[i], seen[(i + 1) % seen.length]];
        if (a.behind || b.behind) continue;
        const length2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
        const t = length2 ? Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / length2)) : 0;
        const away = Math.hypot(x - a.x - t * (b.x - a.x), y - a.y - t * (b.y - a.y));
        if (away > reach || (best && away >= best.away)) continue;
        best = { id, away, distance: world[i].clone().lerp(world[(i + 1) % world.length], t).distanceTo(camera.position) };
      }
    }
    return best && { id: best.id, distance: best.distance };
  }

  // The drawing under (x, y): { id, distance }, or null. Where drawings overlap on one surface,
  // the one drawn there later is picked. A line, which has no area, is picked within reach pixels
  // of it, and before an area it lies over.
  function pickSketch(x, y, reach = 8) {
    const line = pickLine(x, y, reach);
    if (line) return line;
    ray(x, y);
    const fills = [...sketches.values()].map((entry) => entry.fill).filter(Boolean);
    const hits = raycaster.intersectObjects(fills, false);
    if (!hits.length) return null;
    const hit = hits.filter((h) => h.distance - hits[0].distance < 1e-3).reduce((a, b) => (fills.indexOf(b.object) > fills.indexOf(a.object) ? b : a));
    return { id: hit.object.userData.sketch, distance: hit.distance };
  }

  // The edge of one body nearest to (x, y) within maxPx, unless something hides it.
  function pickEdge(x, y, id, maxPx) {
    const body = bodies.get(id);
    if (!body) return null;
    const { edgeLines: lines, edgeGroups } = body.payload;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    let best = null;
    for (let e = 0; e < edgeGroups.length / 2; e++) {
      if (isSeam(body.payload, e)) continue;
      const start = edgeGroups[e * 2];
      const end = start + edgeGroups[e * 2 + 1];
      for (let i = start; i + 1 < end; i += 2) {
        a.fromArray(lines, i * 3);
        b.fromArray(lines, (i + 1) * 3);
        if (hidden(a) && hidden(b)) continue;
        const sa = toScreen(a);
        const sb = toScreen(b);
        if (sa.behind || sb.behind) continue;
        const dx = sb.x - sa.x;
        const dy = sb.y - sa.y;
        const len2 = dx * dx + dy * dy;
        const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - sa.x) * dx + (y - sa.y) * dy) / len2)) : 0;
        const d = Math.hypot(x - (sa.x + dx * t), y - (sa.y + dy * t));
        if (d <= maxPx && (!best || d < best.d)) best = { edge: e, d, point: a.clone().lerp(b, t) };
      }
    }
    if (!best) return null;
    const hit = pick(x, y);
    const reach = camera.position.distanceTo(best.point);
    if (hit && hit.distance < reach - (wpp(best.point) * maxPx * 2 + 0.3)) return null;
    return best;
  }

  // Where the ray through (x, y) meets a plane given by a point and a normal.
  function planePoint(x, y, origin, normal) {
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, origin);
    return ray(x, y).intersectPlane(plane, new THREE.Vector3());
  }

  // ---------- Rendering ----------

  let ratio = 0;
  const sizeNow = () => [Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), pixels()];
  function resized() {
    const [w, h, sharp] = sizeNow();
    return w !== size.w || h !== size.h || sharp !== ratio;
  }
  function resize() {
    if (!resized()) return;
    const [w, h, sharp] = sizeNow();
    size.w = w;
    size.h = h;
    ratio = sharp;
    renderer.setPixelRatio(sharp);
    for (const material of [mat.sheet, ...[...bodies.values()].flatMap((body) => [...body.mesh.material, ...(body.caps || []).map((cap) => cap.material)])]) {
      if (material.userData.level != null) setBack(material, material.userData.level);
    }
    stripe.value = 14 * renderer.getPixelRatio();
    mat.dotRing.size = DOT.ring * renderer.getPixelRatio();
    mat.pickDot.size = mat.hoverDot.size = DOT.fill * renderer.getPixelRatio();
    mat.hintDot.size = DOT.hint * renderer.getPixelRatio();
    mat.draftDot.size = DOT.draft * renderer.getPixelRatio();
    mat.draftFirst.size = DOT.first * renderer.getPixelRatio();
    mat.draftCore.size = DOT.core * renderer.getPixelRatio();
    renderer.setSize(w, h, false);
    for (const material of lineMaterials) material.resolution.set(w, h);
    invalidate();
  }

  // Puts the camera and everything placed by it where they are to be drawn. fresh: that is done,
  // and nothing has changed since.
  let rendering = false;
  let fresh = false;
  function place() {
    rendering = true;
    fresh = true;
    resize();
    applyCamera();
    for (const callback of beforeRender) callback();
    scene.updateMatrixWorld();
    overlay.updateMatrixWorld();
    rendering = false;
  }
  function render() {
    frame = 0;
    if (!fresh) place();
    rendering = true;
    // A clear leaves depth alone while writing to it is off, as the last line drawn (a ruler's) left it.
    const depth = renderer.state.buffers.depth;
    depth.setMask(true);
    renderer.clear();
    renderer.render(scene, camera);
    depth.setMask(true);
    renderer.clearDepth();
    renderer.render(overlay, camera);
    rendering = false;
  }

  // Picking reads the camera and the object matrices, so what a pending redraw would put in place
  // is put there first. The drawing itself waits for its frame: a pinch, which picks at every
  // move of either finger, drew everything three times a frame. A new size clears the canvas, so
  // that one is drawn.
  function settle() {
    if (!frame || rendering || fresh) return;
    if (!resized()) return place();
    cancelAnimationFrame(frame);
    render();
  }

  function invalidate() {
    fresh = false;
    if (!frame) frame = requestAnimationFrame(render);
  }

  new ResizeObserver(invalidate).observe(canvas);
  // A window moved to a sharper screen, or a less sharp one, keeps its size.
  (function watchSharpness() {
    matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener('change', () => {
      invalidate();
      watchSharpness();
    }, { once: true });
  })();
  canvas.addEventListener('webglcontextrestored', invalidate);
  applyCamera();
  applyTheme();

  return {
    camera, overlay, size, cam,
    invalidate, applyTheme, setBed, setBedAxesShown, setBoard, setBodies, flash, previewTransform, previewPull, previewExtrude, previewRound, previewCorners, setSelection, setHover, setCornerHints, setCornerPlane, lightCornerPlane, cornerPlaneHalf, setSketches, setDraft, setGuides, setParallel, setFocus, setCutPlane, setRulers, setSection, setOverhangs, setThinWalls, pickSectionFrame, holdSectionFrame,
    orbit, pan, zoomAt, zoomAnchor, fit, setView, faceRect, pose, look: moveTo, faceOn, faceBoard, wpp, ray, toScreen, inSight, pick, pickEdge, pickSketch, planePoint, isHidden: hidden,
    onBeforeRender: (callback) => beforeRender.push(callback)
  };
}
