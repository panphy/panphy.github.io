/* The table in 3D: tiles that slide, turn and stand, drawn in flat color with a light side, a shade side and
   an outline. It knows nothing of the rules; layout.js tells it where every tile goes.
     const table = createTable(canvas, { onFrame });
     table.resize(width, height, inset)    inset: { left, right, top, bottom } kept clear of the notch
     table.place(key, pose, options)       moves a tile there, making it if it is new
     table.remove(key)
   A pose is { p: Vector3, q: Quaternion, s, face, held, mark, dim }. face is a kind (0–41) or -1 for blank.
   World units are meters, z is up and the player sits at −y. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOODS } from './moods.js';

export const TILE = { w: .030, h: .040, d: .0235 };
// The view was composed on a phone held sideways, 844 × 390: `unit` is the size of one of those pixels now.
export const BASE = { w: 844, h: 390 };
const HALF_WIDTH = Math.tan(Math.PI / 8); // of the view, 45° across
const EYE = new THREE.Vector3(0, -.405, .640);
const LOOK = new THREE.Vector3(0, .030, 0);
const HELD_DEPTH = .36;
const MAX = 200;
const SUN = new THREE.Vector3(-.86, -.30, .40).normalize();
const SOFT = new THREE.Vector3(-.36, .28, .89).normalize();
const LAMP = new THREE.Vector3(0, .03, .95);

const LIGHTING = /* glsl */`
  uniform int light; uniform vec3 table, lit, shade, lift, glow, edge, sun, line;
  uniform vec2 glowAt, screen; uniform float glowing, colorful, fade, soft;
  uniform highp sampler2D shadowMap; uniform mat4 shadowMatrix; uniform float shadowTexel;
  const vec3 LUMA = vec3(.3, .59, .11);
  vec3 strong(vec3 c, float k) { return clamp(mix(vec3(dot(c, LUMA)), c, k), 0., 1.); }
  float shadowAt(vec3 p, vec3 n) {
    vec4 q = shadowMatrix * vec4(p + n * .0012, 1.); vec3 s = q.xyz / q.w * .5 + .5;
    if (any(lessThan(s.xy, vec2(0.))) || any(greaterThan(s.xy, vec2(1.)))) return 1.;
    float sum = 0.;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      vec2 at = s.xy / shadowTexel - .5 + vec2(i, j), f = fract(at); vec2 o = (floor(at) + .5) * shadowTexel;
      vec4 d = step(vec4(s.z - .0009), vec4(texture(shadowMap, o).r, texture(shadowMap, o + vec2(shadowTexel, 0.)).r, texture(shadowMap, o + vec2(0., shadowTexel)).r, texture(shadowMap, o + vec2(shadowTexel)).r));
      sum += mix(mix(d.x, d.y, f.x), mix(d.z, d.w, f.x), f.y);
    }
    return smoothstep(.25, .75, sum / 9.);
  }
  // The window: an iron grille of upright bars, two rails and a row of ovals.
  float grille(vec3 p) {
    vec3 r = normalize(cross(sun, vec3(0., 0., 1.))), u = cross(r, sun), q = p - vec3(-.02, .04, 0.);
    vec2 w = vec2(dot(q, r), dot(q, u)); float e = fwidth(w.x) + fwidth(w.y) + .0008;
    float bar = abs(mod(w.x + .0525, .105) - .0525) - .0042;
    float rail = min(abs(w.y - .075), abs(w.y + .075)) - .0042;
    vec2 o = vec2(mod(w.x, .105) - .0525, w.y) / vec2(.040, .060); float k = length(o);
    float oval = abs(k - 1.) * k / max(length(o / vec2(.040, .060)), 1e-3) - .0032;
    float frame = max(abs(w.x) - .40, abs(w.y) - .20);
    float iron = min(min(bar, rail), oval);
    return smoothstep(-e, e, iron) * (1. - smoothstep(-e, e, frame));
  }
  vec3 paint(vec3 col, vec3 n, vec3 p, float isTable, float held, float rim) {
    vec2 at = gl_FragCoord.xy / screen; at.y = 1. - at.y;
    float on, hot = 0., deep = 0.;
    if (held > .5) on = smoothstep(.45, .75, dot(n, vec3(0., -.535, .845)));
    else if (light == 0) {
      float form = dot(n, sun); hot = smoothstep(.88, .92, form);
      on = smoothstep(.16, .20, form);
      float open = min(shadowAt(p, n), grille(p)); on *= open; hot *= open;
    } else {
      on = smoothstep(.50, .60, dot(n, normalize(vec3(-.28, -.10, .95)))) * shadowAt(p, n);
      if (light == 1) { float d = length((at - vec2(.5, .44)) / vec2(.49, .72)); on *= 1. - smoothstep(.985, 1., d); deep = smoothstep(1.24, 1.255, d); }
    }
    vec3 bright = clamp(strong(col, 1.10) * lit + .01, 0., 1.);
    vec3 dark = strong(col, 1.05) * shade + lift, mild = col * (shade * .45 + .55);
    float pale = step(.70, dot(col, LUMA)) * (1. - isTable) * (1. - held) * .40;
    dark = mix(mix(dark, mild, pale), mild, isTable * soft) * (1. - deep * .28);
    vec3 c = mix(dark, bright, on); c = mix(c, 1. - (1. - c) * .84, hot);
    c = 1. - (1. - c) * (1. - vec3(.38, .37, .32) * rim * (.25 + .75 * on));
    if (held < .5) {
      vec2 g = (at - glowAt) / vec2(.5, .65); c = 1. - (1. - c) * (1. - glow * glowing * exp(-dot(g, g)));
      c *= 1. - edge * smoothstep(.50, 1.15, length((at - vec2(.5, .55)) * vec2(1.25, 1.15)));
    }
    return strong(c, colorful) * (1. - fade * 1.5) + fade * vec3(1., .98, .92);
  }`;

const TILE_VERTEX = /* glsl */`
  in vec4 look; out vec3 vAt, vNormal, vWorld, vShape; flat out vec4 vLook;
  void main() {
    vAt = position; vShape = normal; vLook = look;
    mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.);
    vWorld = w.xyz; vNormal = normalize(mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const TILE_FRAGMENT = /* glsl */`
  precision highp float; precision highp int;
  in vec3 vAt, vNormal, vWorld, vShape; flat in vec4 vLook; out vec4 color;
  uniform sampler2D faces; ${LIGHTING}
  void main() {
    float kind = vLook.x < 0. ? 44. : vLook.x; vec2 cell = vec2(mod(kind, 9.), floor(kind / 9.));
    vec2 uv = vec2(vAt.x / ${TILE.w} + .5, .5 - vAt.y / ${TILE.h});
    vec2 to = (cell + .03 + .94 * clamp(uv, 0., 1.)) / vec2(9., 5.);
    vec3 face = textureGrad(faces, to, dFdx(uv) * .94 / vec2(9., 5.), dFdy(uv) * .94 / vec2(9., 5.)).rgb;
    vec3 ivory = vec3(.965, .933, .855);
    float back = 1. - smoothstep(-fwidth(vAt.z), fwidth(vAt.z), vAt.z + .0028);
    vec3 c = mix(mix(ivory, face, step(.0105, vAt.z)), vec3(.122, .490, .337), back);
    vec3 a = abs(normalize(vShape)); float big = max(a.x, max(a.y, a.z));
    float rim = (1. - smoothstep(.90, .97, big)) * step(0., vNormal.z);
    color = vec4(paint(c, normalize(vNormal), vWorld, 0., vLook.y, rim), 1.);
    if (vLook.w > 0.) color.rgb = mix(color.rgb, vec3(dot(color.rgb, LUMA)) * .72, vLook.w * .55);
  }`;
const PROP_VERTEX = /* glsl */`
  in vec3 tint; out vec3 vNormal, vWorld, vTint;
  void main() { vTint = tint; vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vNormal = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PROP_FRAGMENT = /* glsl */`
  precision highp float; precision highp int; in vec3 vNormal, vWorld, vTint; out vec4 color; ${LIGHTING}
  void main() { bool t = vTint.r < 0.; color = vec4(paint(t ? table : vTint, normalize(vNormal), vWorld, t ? 1. : 0., 0., 0.), 1.); }`;
// Outlines: the same shapes a little larger, seen from inside.
const outline = (instanced) => /* glsl */`
  ${instanced ? 'in vec4 look;' : ''} uniform vec2 screen; uniform float width; flat out float vMark;
  void main() {
    ${instanced ? 'mat4 m = modelMatrix * instanceMatrix; vMark = look.z;' : 'mat4 m = modelMatrix; vMark = 0.;'}
    vec4 a = projectionMatrix * viewMatrix * m * vec4(position, 1.), b = projectionMatrix * viewMatrix * m * vec4(position + normal * .001, 1.);
    vec2 d = (b.xy / b.w - a.xy / a.w) * screen; float l = length(d);
    a.xy += (l > 1e-6 ? d / l : vec2(0.)) * width * (vMark > .5 ? 3.2 : 1.) * 2. / screen * a.w;
    gl_Position = a;
  }`;
const OUTLINE_FRAGMENT = 'precision highp float; uniform vec3 line; flat in float vMark; out vec4 color; void main() { color = vec4(vMark > .5 ? vec3(.88, .19, .12) : line, 1.); }';
const shadowVertex = (instanced) => /* glsl */`
  ${instanced ? 'in vec4 look;' : ''}
  void main() { ${instanced ? 'if (look.y > .5) { gl_Position = vec4(2., 2., 2., 1.); return; }' : ''}
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * ${instanced ? 'instanceMatrix *' : ''} vec4(position, 1.); }`;

const tinted = (geometry, color) => {
  const c = color ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255) : [-1, 0, 0];
  const n = geometry.attributes.position.count;
  geometry.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => c[i % 3]), 3));
  geometry.deleteAttribute('uv');
  return geometry.index ? geometry.toNonIndexed() : geometry;
};
const lathe = (points, color, segments = 56) => {
  const g = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), segments);
  return tinted(g.rotateX(Math.PI / 2), color);
};
// An enamel mug and two mandarins, at the back of the table.
function props() {
  const mug = [
    lathe([[0, 0], [.037, 0], [.040, .002], [.041, .005], [.041, .077]], '#f4f1e6'), lathe([[.0395, .077], [.0393, .006]], '#f4f1e6'),
    lathe([[.0393, .0765], [.0400, .0790], [.0415, .0797], [.0426, .0785], [.0424, .0768], [.0412, .0762]], '#27538f'),
    lathe([[.0394, .0600], [0, .0601]], '#7a3712'),
    lathe([[.0411, .040], [.0417, .043], [.0411, .046]], '#c2301f'), lathe([[.0411, .0315], [.0417, .033], [.0411, .0345]], '#c2301f')
  ];
  const handle = new THREE.CatmullRomCurve3([[.040, .064], [.058, .064], [.067, .050], [.062, .031], [.040, .022]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  mug.push(tinted(new THREE.TubeGeometry(handle, 24, .0041, 10), '#27538f').rotateZ(-.55));
  const mandarin = (x, y, r) => [
    tinted(new THREE.SphereGeometry(r, 36, 24).scale(1, 1, .82).rotateX(Math.PI / 2).translate(x, y, r * .82), '#ee8420'),
    tinted(new THREE.ConeGeometry(.0028, .007, 8).rotateX(Math.PI / 2).translate(x, y, r * 1.66), '#6b5a34')
  ];
  return mergeGeometries([...mug.map((g) => g.translate(-.232, .222, 0)), ...mandarin(.236, .232, .030), ...mandarin(.296, .222, .029)]);
}

export function createTable(canvas, { onFrame = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders already give screen colors
  renderer.autoClear = false;
  const camera = new THREE.PerspectiveCamera(45, 2, .05, 5);
  camera.up.set(0, 0, 1); camera.position.copy(EYE); camera.lookAt(LOOK);

  const depth = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType);
  depth.minFilter = depth.magFilter = THREE.NearestFilter;
  const shadowTarget = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: depth });
  const shared = {
    light: { value: 0 }, table: { value: new THREE.Color() }, lit: { value: new THREE.Vector3() }, shade: { value: new THREE.Vector3() },
    lift: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector3() }, edge: { value: new THREE.Vector3() }, line: { value: new THREE.Vector3() },
    sun: { value: SUN }, glowAt: { value: new THREE.Vector2() }, screen: { value: new THREE.Vector2(1, 1) }, glowing: { value: 0 },
    colorful: { value: 1 }, fade: { value: 0 }, soft: { value: 0 }, width: { value: 1 },
    shadowMap: { value: depth }, shadowMatrix: { value: new THREE.Matrix4() }, shadowTexel: { value: 1 / 2048 }, faces: { value: null }
  };
  const material = (vertexShader, fragmentShader, more = {}) => new THREE.ShaderMaterial({ uniforms: shared, vertexShader, fragmentShader, glslVersion: THREE.GLSL3, ...more });
  const nothing = 'precision highp float; out vec4 color; void main() { color = vec4(1.); }';

  const shape = new RoundedBoxGeometry(TILE.w, TILE.h, TILE.d, 4, .0036);
  const look = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('look', look);
  const tiles = new THREE.InstancedMesh(shape, material(TILE_VERTEX, TILE_FRAGMENT), MAX);
  const lines = new THREE.InstancedMesh(shape, material(outline(true), OUTLINE_FRAGMENT, { side: THREE.BackSide }), MAX);
  lines.instanceMatrix = tiles.instanceMatrix;
  const objects = props();
  const ground = tinted(new THREE.PlaneGeometry(6, 6), null);
  const scene = new THREE.Scene();
  const things = new THREE.Mesh(objects, material(PROP_VERTEX, PROP_FRAGMENT, { side: THREE.DoubleSide }));
  scene.add(new THREE.Mesh(ground, things.material), things, new THREE.Mesh(objects, material(outline(false), OUTLINE_FRAGMENT, { side: THREE.BackSide })), tiles, lines);
  const casting = new THREE.Scene();
  const castTiles = new THREE.InstancedMesh(shape, material(shadowVertex(true), nothing), MAX);
  castTiles.instanceMatrix = tiles.instanceMatrix;
  casting.add(castTiles, new THREE.Mesh(objects, material(shadowVertex(false), nothing, { side: THREE.DoubleSide })));
  for (const s of [scene, casting]) s.traverse((o) => { o.frustumCulled = false; });

  const flat = new THREE.OrthographicCamera(-.52, .52, .34, -.34, .1, 3);
  const bulb = new THREE.PerspectiveCamera(66, 1.5, .3, 1.4);
  let lamp = flat;
  let unit = 1; let inset = { left: 0, right: 0, top: 0, bottom: 0 }; let size = { w: 1, h: 1 }; let area = { w: BASE.w, h: BASE.h };
  const held = new Map(); // key → tile
  let frame = 0; let dirty = true;

  function setMood(name) {
    const m = MOODS[name];
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    shared.light.value = ['sun', 'lamp', 'flat'].indexOf(m.light);
    shared.table.value.setRGB(...rgb(m.table)); shared.line.value.set(...rgb(m.line));
    for (const k of ['lit', 'shade', 'lift', 'glow', 'edge']) shared[k].value.set(...m[k]);
    shared.glowAt.value.set(...m.at); shared.glowing.value = m.glowing; shared.colorful.value = m.color; shared.fade.value = m.fade; shared.soft.value = m.soft;
    lamp = m.light === 'lamp' ? bulb : flat;
    lamp.up.set(0, m.light === 'lamp' ? 1 : 0, m.light === 'lamp' ? 0 : 1);
    if (m.light === 'lamp') { lamp.position.copy(LAMP); lamp.lookAt(0, .03, 0); } else { lamp.position.copy(m.light === 'sun' ? SUN : SOFT).multiplyScalar(1.4).add(LOOK); lamp.lookAt(LOOK); }
    lamp.updateMatrixWorld(); lamp.updateProjectionMatrix();
    shared.shadowMatrix.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
    wake();
  }

  function resize(w, h, keep) {
    size = { w, h }; inset = keep;
    const sw = w - keep.left - keep.right; const sh = h - keep.top - keep.bottom;
    unit = Math.min(sw / BASE.w, sh / BASE.h);
    area = { w: sw / unit, h: sh / unit };
    // On a taller screen the table sits a little lower than the middle, leaving room above for the mug and fruit;
    // on an upright tablet it is in the middle.
    const spare = area.h - BASE.h;
    const down = (Math.min(spare, 250) * .2 - Math.max(0, spare - 250) * .15) * unit;
    camera.fov = 2 * Math.atan(HALF_WIDTH * area.h / BASE.w) * 180 / Math.PI;
    camera.aspect = sw / sh;
    camera.setViewOffset(sw, sh, -keep.left, -keep.top - down, w, h);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const ratio = Math.min(devicePixelRatio || 1, 3);
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    shared.screen.value.set(w * ratio, h * ratio); shared.width.value = Math.max(1, unit * 1.05 * ratio);
    wake();
  }

  // A place just in front of the eye, for the tiles the player holds: x and y in base pixels from the
  // top left of the clear area, w the tile's width there.
  function heldPose(x, y, w, more = {}) {
    const cx = (inset.left + x * unit) / size.w * 2 - 1; const cy = 1 - (inset.top + y * unit) / size.h * 2;
    const ray = new THREE.Vector3(cx, cy, .5).applyMatrix4(camera.projectionMatrixInverse);
    const near = more.near ?? 1; // below 1: in front of the other held tiles, at the same size
    ray.multiplyScalar(-HELD_DEPTH * near / ray.z);
    const p = ray.applyMatrix4(camera.matrixWorld);
    const q = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), more.flip ? .2 + Math.PI : -.20));
    return { p, q, s: w * near * 2 * HELD_DEPTH * HALF_WIDTH / BASE.w / TILE.w, held: 1, ...more };
  }
  // Where a point of the table appears, in base pixels of the clear area.
  function project(p) {
    const v = p.clone().project(camera);
    return { x: ((v.x + 1) / 2 * size.w - inset.left) / unit, y: ((1 - v.y) / 2 * size.h - inset.top) / unit };
  }

  function place(key, pose, { from = null, ms = 260, delay = 0, arc = 0, turn = 0 } = {}) {
    const goal = { face: -1, held: 0, mark: 0, dim: 0, s: 1, ...pose };
    let tile = held.get(key);
    const now = performance.now();
    if (!tile) { tile = { now: { ...goal, ...(from ?? {}) } }; held.set(key, tile); } else if (tile.goal && tile.goal.p.distanceToSquared(goal.p) < 1e-10 && Math.abs(tile.goal.q.dot(goal.q)) > .999999 && Math.abs(tile.goal.s - goal.s) < 1e-5) {
      Object.assign(tile.goal, goal); Object.assign(tile.now, { face: goal.face, mark: goal.mark, dim: goal.dim, held: goal.held }); wake(); return;
    }
    tile.start = { ...tile.now, p: tile.now.p.clone(), q: tile.now.q.clone() };
    tile.goal = goal; tile.t0 = now + delay; tile.ms = ms; tile.arc = arc; tile.turn = turn;
    Object.assign(tile.now, { p: tile.start.p.clone(), q: tile.start.q.clone(), face: goal.face, mark: goal.mark, dim: goal.dim });
    wake();
  }
  const remove = (key) => { held.delete(key); wake(); };
  const poseOf = (key) => held.get(key)?.now ?? null;

  const matrix = new THREE.Matrix4(); const scale = new THREE.Vector3(); const spin = new THREE.Quaternion(); const X = new THREE.Vector3(1, 0, 0);
  function draw(now) {
    frame = 0;
    let moving = false; let i = 0;
    for (const tile of held.values()) {
      const { start, goal } = tile;
      const t = tile.ms ? Math.min(1, Math.max(0, (now - tile.t0) / tile.ms)) : 1;
      if (t < 1) moving = true;
      const e = 1 - (1 - t) ** 3;
      tile.now.p.lerpVectors(start.p, goal.p, e); tile.now.q.slerpQuaternions(start.q, goal.q, e);
      if (tile.arc) tile.now.p.z += Math.sin(Math.PI * e) * tile.arc;
      if (tile.turn && t < 1) tile.now.q.multiply(spin.setFromAxisAngle(X, Math.PI * tile.turn * (1 - e)));
      tile.now.s = start.s + (goal.s - start.s) * e; tile.now.held = t < .5 ? start.held : goal.held;
      if (i >= MAX) break;
      tiles.instanceMatrix.array.set(matrix.compose(tile.now.p, tile.now.q, scale.setScalar(Math.max(tile.now.s, 1e-4))).elements, i * 16);
      look.array.set([tile.now.face, tile.now.held, tile.now.mark, tile.now.dim], i * 4);
      i++;
    }
    tiles.count = lines.count = castTiles.count = i;
    tiles.instanceMatrix.needsUpdate = true; look.needsUpdate = true;
    if (shared.faces.value) {
      renderer.setRenderTarget(shadowTarget); renderer.clear(); renderer.render(casting, lamp);
      renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera);
    }
    dirty = false;
    onFrame();
    if (moving || dirty) wake();
  }
  function wake() { dirty = true; if (!frame) frame = requestAnimationFrame(draw); }

  new THREE.TextureLoader().load(new URL('../img/tiles.webp', import.meta.url).href, (texture) => {
    texture.colorSpace = THREE.NoColorSpace; texture.flipY = false; texture.anisotropy = 8; texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter; shared.faces.value = texture; wake();
  });
  canvas.addEventListener('webglcontextrestored', wake);
  setMood('morning');
  return {
    resize, setMood, heldPose, project, place, remove, poseOf, wake,
    keys: () => [...held.keys()],
    get unit() { return unit; }, get area() { return area; }, get inset() { return inset; },
    busy: () => { const now = performance.now(); return [...held.values()].some((t) => now < t.t0 + t.ms); },
    finish: () => { for (const t of held.values()) t.ms = 0; wake(); }
  };
}
