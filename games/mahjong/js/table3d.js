/* The table in 3D: tiles that slide, turn and stand, drawn in flat color with a light side, a shade side and
   an outline. It knows nothing of the rules; layout.js tells it where every tile goes.
     const table = createTable(canvas, { onFrame });
     table.resize(width, height, inset)    inset: { left, right, top, bottom } kept clear of the notch
     table.setFaces(english)               the tiles with numbers and letters in the corner, or without
     table.place(key, pose, options)       moves a tile there, making it if it is new
     table.remove(key)
     table.hop(key, { ms, arc, delay })    lifts a tile and puts it back
     table.setDice([{ p, q, s }])          shows that many dice, p and q as lists of numbers (dice.js)
   A pose is { p: Vector3, q: Quaternion, s, face, held, mark, dim }. face is a kind (0–41) or -1 for blank.
   World units are meters, z is up and the player sits at −y. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MOODS } from './moods.js';
import { BODY, CLOTHS, MAKES, SHAPES } from './patterns.js';
import { propsOf } from './props3d.js';
import { SIDES } from './dice.js';

export const TILE = { w: .030, h: .040, d: .0235 }; export const DIE = .0200;
// The view was composed on a phone held sideways, 844 × 390: `unit` is the size of one of those pixels now.
const BASE = { w: 844, h: 390 };
const HALF_WIDTH = Math.tan(Math.PI / 8); // of the view, 45° across
const LOOK = new THREE.Vector3(0, .030, 0);
const FAR = .774; const LOW = .974; // how far the eye is from there, and how high it looks down from, in radians
const NEAR_EDGE = new THREE.Vector3(0, -.140, 0); // where the side rows end, always as far above the bottom of the screen as on a phone
const ACROSS = .156; const RISE = .030; // the row opposite on a phone: its place, and the top of its tiles
const HELD_DEPTH = .36;
const MAX = 200;
const SUN = new THREE.Vector3(-.86, -.30, .40).normalize();
const SOFT = new THREE.Vector3(-.36, .28, .89).normalize();
const LAMP = new THREE.Vector3(0, .03, .95);

const LIGHTING = /* glsl */`
  uniform int light, cloth, make; uniform vec3 lit, shade, lift, glow, edge, sun, line;
  uniform vec2 glowAt, screen; uniform float glowing, colorful, fade, soft, deep; uniform vec3 facing;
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
  ${SHAPES}
  // Outdoors: the shadow of a fishbone television aerial.
  float aerial(vec3 p) {
    vec2 q = turned((p.xy - vec2(.06, .02 + deep * .5)) / (1. + deep), .42); float d = abs(q.y) - .0050; d = max(d, abs(q.x) - .46);
    float n = clamp(floor(q.x / .062 + .5), -5., 4.); d = min(d, max(abs(q.x - n * .062) - .0032, abs(q.y) - (.125 + n * .010)));
    vec2 m = turned(q - vec2(.02, 0.), 1.25); d = min(d, max(abs(m.y) - .0062, -m.x)); float e = fwidth(d) * 1.2 + .0006; return smoothstep(-e, e, d);
  }
  // The window: an iron grille of upright bars, two rails and a row of ovals.
  float grille(vec3 p) {
    vec3 r = normalize(cross(sun, vec3(0., 0., 1.))), u = cross(r, sun), q = (p - vec3(-.02, .04 + deep * .5, 0.)) / (1. + deep * 1.3);
    vec2 w = vec2(dot(q, r), dot(q, u)); float e = fwidth(w.x) + fwidth(w.y) + .0008;
    float bar = abs(mod(w.x + .0525, .105) - .0525) - .0042;
    float rail = min(abs(w.y - .075), abs(w.y + .075)) - .0042;
    vec2 o = vec2(mod(w.x, .105) - .0525, w.y) / vec2(.040, .060); float k = length(o);
    float oval = abs(k - 1.) * k / max(length(o / vec2(.040, .060)), 1e-3) - .0032;
    float frame = max(abs(w.x) - .40, abs(w.y) - .20);
    float iron = min(min(bar, rail), oval);
    return smoothstep(-e, e, iron) * (1. - smoothstep(-e, e, frame));
  }
  float keep = 0.; // how much of its own color a tile keeps in the shade
  vec3 paint(vec3 col, vec3 n, vec3 p, float isTable, float held, float rim) {
    vec2 at = gl_FragCoord.xy / screen; at.y = 1. - at.y;
    float on, hot = 0., deep = 0.;
    if (held > .5) on = smoothstep(.45, .75, dot(n, facing));
    else if (light == 0) {
      float form = dot(n, sun); hot = smoothstep(.88, .92, form);
      on = smoothstep(.16, .20, form);
      float open = min(shadowAt(p, n), cloth == 4 ? aerial(p) : grille(p)); on *= open; hot *= open;
    } else {
      on = smoothstep(.50, .60, dot(n, normalize(vec3(-.28, -.10, .95)))) * shadowAt(p, n);
      if (light == 1) { float d = length((at - vec2(.5, .44)) / vec2(.49, .72)); on *= 1. - smoothstep(.985, 1., d); deep = smoothstep(1.24, 1.255, d); }
    }
    vec3 bright = clamp(strong(col, 1.10) * lit + .01, 0., 1.);
    vec3 dark = strong(col, 1.05) * shade + lift, mild = col * (shade * .45 + .55);
    float pale = step(.70, dot(col, LUMA)) * (1. - isTable) * (1. - held) * .40;
    dark = mix(mix(dark, mild, pale), mild, isTable * soft) * (1. - deep * .28);
    dark = mix(dark, col * mix(shade, dot(shade, LUMA) * vec3(1.16, 1.02, .84), .85) * 1.18 + lift * .4, keep);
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
  uniform sampler2D faces; ${LIGHTING}${BODY}
  void main() {
    float kind = vLook.x < 0. ? 44. : vLook.x; vec2 cell = vec2(mod(kind, 9.), floor(kind / 9.));
    vec2 uv = vec2(vAt.x / ${TILE.w} + .5, .5 - vAt.y / ${TILE.h});
    vec2 to = (cell + .03 + .94 * clamp(uv, 0., 1.)) / vec2(9., 5.);
    vec3 face = textureGrad(faces, to, dFdx(uv) * .94 / vec2(9., 5.), dFdy(uv) * .94 / vec2(9., 5.)).rgb;
    keep = make == 0 ? 0. : make == 2 || make == 4 ? .35 : .65;
    vec3 c = body(make, vAt, normalize(vShape), face);
    vec3 a = abs(normalize(vShape)); float big = max(a.x, max(a.y, a.z));
    float rim = (1. - smoothstep(.90, .97, big)) * step(0., vNormal.z);
    color = vec4(paint(c, normalize(vNormal), vWorld, 0., vLook.y, rim), 1.);
    if (vLook.w > 0.) color.rgb = mix(color.rgb, vec3(dot(color.rgb, LUMA)) * .72, vLook.w * .55);
  }`;
// Dice of white bone with hollow spots: a large red one, a red four and the others dark blue.
const DIE_FRAGMENT = /* glsl */`
  precision highp float; precision highp int;
  in vec3 vAt, vNormal, vWorld, vShape; flat in vec4 vLook; out vec4 color; ${LIGHTING}
  float spot(vec2 q, vec2 at, float r, float e) { return 1. - smoothstep(-e, e, length(q - at) - r); }
  void main() {
    vec3 p = vAt / ${(.5 * DIE).toFixed(5)}, n = normalize(vShape), a = abs(n); float m = max(a.x, max(a.y, a.z)), e = length(fwidth(p)) * .5; int side = 0; vec2 q;
    ${Object.entries(SIDES).map(([value, d]) => { const i = d.findIndex(Boolean); return `if (n.${'xyz'[i]} * ${d[i]}. >= m - 1e-4) { side = ${value}; q = p.${['yz', 'xz', 'xy'][i]}; }`; }).join(' ')}
    vec3 ink = side == 1 || side == 4 ? vec3(.80, .13, .10) : vec3(.11, .17, .33); float r = side == 1 ? .38 : side == 4 ? .215 : .185, d = side == 6 ? .48 : .44;
    float in_ = 0., low = 0.; vec2 deep = vec2(r * .20);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      bool mid = i == 0 && j == 0, corner = i != 0 && j != 0;
      bool there = side == 1 ? mid : side == 2 ? corner && i == j : side == 3 ? mid || (corner && i == j) : side == 4 ? corner : side == 5 ? mid || corner : j != 0;
      if (there) { vec2 at = side == 6 ? vec2(float(i) * .50, float(j) * .36) : vec2(float(i), float(j)) * d; in_ = max(in_, spot(q, at, r, e)); low = max(low, spot(q, at + deep * .55, r * .80, e)); }
    }
    vec3 c = mix(vec3(.985, .970, .925), mix(ink * .62, ink, low), in_);
    keep = .5; float rim = (1. - smoothstep(.90, .97, m)) * step(0., vNormal.z);
    color = vec4(paint(c, normalize(vNormal), vWorld, 0., 0., rim), 1.);
  }`;
const PROP_VERTEX = /* glsl */`
  in vec3 tint; out vec3 vNormal, vWorld, vTint;
  void main() { vTint = tint; vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vNormal = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PROP_FRAGMENT = /* glsl */`
  precision highp float; precision highp int; in vec3 vNormal, vWorld, vTint; out vec4 color; uniform sampler2D painted; ${LIGHTING}
  void main() { bool t = vTint.r < 0.; color = vec4(paint(t ? texelFetch(painted, ivec2(gl_FragCoord.xy), 0).rgb : vTint, normalize(vNormal), vWorld, t ? 1. : 0., 0., 0.), 1.); }`;
// The tabletop never moves on the screen, so its pattern is painted once for each table and size, and read back pixel by pixel.
const CLOTH_FRAGMENT = /* glsl */`
  precision highp float; precision highp int; in vec3 vWorld; out vec4 color; uniform int cloth; uniform float deep; ${SHAPES}${CLOTHS}
  void main() { color = vec4(tabletop(cloth, vWorld.xy), 1.); }`;
// Outlines: the same shapes a little larger, seen from inside.
const outline = (instanced) => /* glsl */`
  ${instanced ? 'in vec4 look;' : ''} uniform vec2 screen; uniform float width; 
  void main() {
    ${instanced ? 'mat4 m = modelMatrix * instanceMatrix;' : 'mat4 m = modelMatrix;'}
    vec4 a = projectionMatrix * viewMatrix * m * vec4(position, 1.), b = projectionMatrix * viewMatrix * m * vec4(position + normal * .001, 1.);
    vec2 d = (b.xy / b.w - a.xy / a.w) * screen; float l = length(d);
    a.xy += (l > 1e-6 ? d / l : vec2(0.)) * width * 2. / screen * a.w;
    gl_Position = a;
  }`;
const OUTLINE_FRAGMENT = 'precision highp float; uniform vec3 line; out vec4 color; void main() { color = vec4(line, 1.); }';
// The latest discard glows, and so does the tile to be drawn by hand. They are drawn last, over their neighbors: first the tile's own shape is marked in the stencil, then the
// light goes everywhere round it, from the widest and faintest layer to a bright line, a little nearer the eye than it is, so that
// only the tiles in the hand can cover it. The place of the tile is modelMatrix; `layer` is how wide and how strong.
const LAYERS = [...Array.from({ length: 12 }, (_, i) => [22 - 17 * i / 11, .035 + .012 * i]), [4.4, 1]];
const glowVertex = (grown) => /* glsl */`
  ${grown ? 'in vec2 layer; out vec2 light;' : ''} uniform vec2 screen; uniform float width;
  void main() {
    mat4 m = viewMatrix * modelMatrix; vec4 p = m * vec4(position, 1.), a = projectionMatrix * p;
    ${grown ? 'light = layer; vec4 b = projectionMatrix * m * vec4(position + normal * .001, 1.); vec2 d = (b.xy / b.w - a.xy / a.w) * screen; float l = length(d); a.xy += (l > 1e-6 ? d / l : vec2(0.)) * width * layer.x / screen * a.w;' : ''}
    vec4 near = projectionMatrix * vec4(p.xyz * (1. - .045 / length(p.xyz)), 1.); a.z = near.z / near.w * a.w; gl_Position = a;
  }`;
const GLOW_FRAGMENT = 'precision highp float; in vec2 light; out vec4 color; void main() { color = vec4(mix(vec3(1., .66, .08), vec3(1., .79, .20), step(1., light.y)), light.y); }';
const shadowVertex = (instanced) => /* glsl */`
  ${instanced ? 'in vec4 look;' : ''}
  void main() { ${instanced ? 'if (look.y > .5) { gl_Position = vec4(2., 2., 2., 1.); return; }' : ''}
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * ${instanced ? 'instanceMatrix *' : ''} vec4(position, 1.); }`;

export function createTable(canvas, { onFrame = () => {}, onFail = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders already give screen colors
  renderer.autoClear = false;
  const camera = new THREE.PerspectiveCamera(45, 2, .05, 5);
  camera.up.set(0, 0, 1);

  const depth = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType);
  depth.minFilter = depth.magFilter = THREE.NearestFilter;
  const shadowTarget = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: depth });
  const shared = {
    light: { value: 0 }, cloth: { value: 0 }, make: { value: 0 }, lit: { value: new THREE.Vector3() }, shade: { value: new THREE.Vector3() },
    lift: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector3() }, edge: { value: new THREE.Vector3() }, line: { value: new THREE.Vector3() },
    sun: { value: SUN }, glowAt: { value: new THREE.Vector2() }, screen: { value: new THREE.Vector2(1, 1) }, glowing: { value: 0 },
    colorful: { value: 1 }, fade: { value: 0 }, soft: { value: 0 }, deep: { value: 0 }, facing: { value: new THREE.Vector3() }, width: { value: 1 }, painted: { value: null },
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
  const halo = new THREE.InstancedBufferGeometry().copy(shape); halo.deleteAttribute('look'); halo.instanceCount = LAYERS.length; halo.setAttribute('layer', new THREE.InstancedBufferAttribute(new Float32Array(LAYERS.flat()), 2));
  const over = { stencilWrite: true, stencilRef: 1, depthWrite: false, transparent: true };
  const solid = new RoundedBoxGeometry(TILE.w, TILE.h, TILE.d, 4, .0036);
  const inside = material(glowVertex(false), nothing, { ...over, side: THREE.DoubleSide, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, colorWrite: false });
  const light = material(glowVertex(true), GLOW_FRAGMENT, { ...over, stencilFunc: THREE.NotEqualStencilFunc });
  const glowing = [0, 1].map(() => { const g = new THREE.Group(); g.add(new THREE.Mesh(solid, inside), new THREE.Mesh(halo, light)); g.matrixAutoUpdate = false; g.children.forEach((m, k) => { m.renderOrder = 10 + k; m.frustumCulled = false; }); return g; }); // the latest discard, and the tile to be drawn by hand
  const cube = new RoundedBoxGeometry(DIE, DIE, DIE, 5, DIE * .2); cube.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(12), 4));
  const dice = [new THREE.InstancedMesh(cube, material(TILE_VERTEX, DIE_FRAGMENT), 3), new THREE.InstancedMesh(cube, lines.material, 3)];
  let objects = propsOf('home');
  const ground = new THREE.PlaneGeometry(6, 6); ground.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(12).fill(-1), 3));
  const scene = new THREE.Scene();
  const things = new THREE.Mesh(objects, material(PROP_VERTEX, PROP_FRAGMENT, { side: THREE.DoubleSide }));
  const onTable = [things, new THREE.Mesh(objects, material(outline(false), OUTLINE_FRAGMENT, { side: THREE.BackSide })), tiles, lines, ...dice];
  scene.add(new THREE.Mesh(ground, things.material), ...onTable, ...glowing);
  const top = new THREE.Scene(); top.add(new THREE.Mesh(ground, material(PROP_VERTEX, CLOTH_FRAGMENT))); top.children[0].frustumCulled = false;
  const painting = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); shared.painted.value = painting.texture;
  let unpainted = true; const pixels = new THREE.Vector2();
  const casting = new THREE.Scene();
  const castTiles = new THREE.InstancedMesh(shape, material(shadowVertex(true), nothing), MAX);
  castTiles.instanceMatrix = tiles.instanceMatrix;
  const castDice = new THREE.InstancedMesh(cube, castTiles.material, 3); dice.push(castDice); for (const m of dice) { m.instanceMatrix = dice[0].instanceMatrix; m.count = 0; }
  onTable.push(castTiles, castDice, new THREE.Mesh(objects, material(shadowVertex(false), nothing, { side: THREE.DoubleSide })));
  casting.add(...onTable.slice(-3));
  for (const s of [scene, casting]) s.traverse((o) => { o.frustumCulled = false; });

  const flat = new THREE.OrthographicCamera(-.52, .52, .34, -.34, .1, 3);
  const bulb = new THREE.PerspectiveCamera(66, 1.5, .3, 1.4);
  let lamp = flat;
  let deep = 0; // how much deeper the table is than on a phone
  let unit = 1; let inset = { left: 0, right: 0, top: 0, bottom: 0 }; let size = { w: 1, h: 1 }; let area = { w: BASE.w, h: BASE.h };
  const held = new Map(); // key → tile
  let frame = 0; let dirty = true;

  function setMood(name) {
    const m = MOODS[name];
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    shared.cloth.value = m.cloth; unpainted = true;
    objects = propsOf(name); for (const o of onTable) if (!o.isInstancedMesh) o.geometry = objects;
    shared.light.value = ['sun', 'lamp', 'flat'].indexOf(m.light);
    shared.line.value.set(...rgb(m.line));
    for (const k of ['lit', 'shade', 'lift', 'glow', 'edge']) shared[k].value.set(...m[k]);
    shared.glowAt.value.set(...m.at); shared.glowing.value = m.glowing; shared.colorful.value = m.color; shared.fade.value = m.fade; shared.soft.value = m.soft;
    mood = m; hangLamp();
  }
  // Lights the whole table, however deep it is, and keeps the things on it at its far side.
  let mood = null; const middle = new THREE.Vector3();
  function hangLamp() {
    const m = mood; if (!m) return;
    lamp = m.light === 'lamp' ? bulb : flat; middle.copy(LOOK); middle.y += deep / 2;
    lamp.up.set(0, m.light === 'lamp' ? 1 : 0, m.light === 'lamp' ? 0 : 1);
    if (m.light === 'lamp') { lamp.position.copy(LAMP); lamp.position.y += deep / 2; } else lamp.position.copy(m.light === 'sun' ? SUN : SOFT).multiplyScalar(1.4).add(middle);
    lamp.lookAt(middle);
    flat.right = -(flat.left = -.52 - deep * .5); flat.top = -(flat.bottom = -.34 - deep * .5);
    for (const o of onTable) if (!o.isInstancedMesh) o.position.y = deep;
    lamp.updateMatrixWorld(); lamp.updateProjectionMatrix();
    shared.shadowMatrix.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
    wake();
  }

  function setTiles(name) { shared.make.value = Math.max(0, MAKES.indexOf(name)); wake(); }

  function resize(w, h, keep) {
    size = { w, h }; inset = keep;
    const sw = w - keep.left - keep.right; const sh = h - keep.top - keep.bottom;
    unit = Math.min(sw / BASE.w, sh / BASE.h);
    area = { w: sw / unit, h: sh / unit };
    // The taller the screen, the deeper the table and the steeper the view of it, so that it always reaches from the names at the top
    // to the player's own tiles.
    const spare = area.h - BASE.h; const focal = BASE.w / 2 / HALF_WIDTH;
    const steep = Math.min(.30, spare * .0007); const eye = (a) => camera.position.set(0, -Math.cos(a) * FAR, Math.sin(a) * FAR).add(LOOK);
    const edge = (a) => { eye(a); camera.lookAt(LOOK); camera.updateMatrixWorld(); const v = NEAR_EDGE.clone().applyMatrix4(camera.matrixWorldInverse); return focal * v.y / v.z; }; // base pixels below the middle
    const bottom = BASE.h / 2 - edge(LOW); const low = area.h / 2 - bottom - edge(LOW + steep); const down = low * unit;
    shared.facing.value.set(0, -Math.cos(1.0066 + steep), Math.sin(1.0066 + steep));
    const up = LOW + steep + Math.atan((Math.min(74, 44.6 + spare) - area.h / 2 - low) / focal); // toward the top of the row opposite
    deep = shared.deep.value = spare > 0 ? Math.max(0, camera.position.y + (camera.position.z - RISE) / Math.tan(up) - ACROSS) : 0;
    camera.fov = 2 * Math.atan(HALF_WIDTH * area.h / BASE.w) * 180 / Math.PI;
    camera.aspect = sw / sh;
    camera.setViewOffset(sw, sh, -keep.left, -keep.top - down, w, h);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); hangLamp();
    const ratio = Math.min(devicePixelRatio || 1, 3);
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); unpainted = true;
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
    const q = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.20));
    return { p, q, s: w * near * 2 * HELD_DEPTH * HALF_WIDTH / BASE.w / TILE.w, held: 1, ...more };
  }
  // Where a point of the table appears, in base pixels of the clear area.
  function project(p) {
    const v = p.clone().project(camera);
    return { x: ((v.x + 1) / 2 * size.w - inset.left) / unit, y: ((1 - v.y) / 2 * size.h - inset.top) / unit };
  }

  // The other way round: the point of the table, or that far above it, seen there.
  function under(x, y, z = 0) {
    const ray = new THREE.Vector3((inset.left + x * unit) / size.w * 2 - 1, 1 - (inset.top + y * unit) / size.h * 2, .5).unproject(camera).sub(camera.position);
    return ray.multiplyScalar((z - camera.position.z) / ray.z).add(camera.position);
  }

  function place(key, pose, { from = null, ms = 260, delay = 0, arc = 0, turn = 0, even = false, gentle = false } = {}) {
    const goal = { face: -1, held: 0, mark: 0, dim: 0, s: 1, ...pose };
    let tile = held.get(key);
    const now = performance.now();
    if (!tile) { tile = { now: { ...goal, ...(from ?? {}) } }; held.set(key, tile); } else if (tile.goal && tile.goal.p.distanceToSquared(goal.p) < 1e-10 && Math.abs(tile.goal.q.dot(goal.q)) > .999999 && Math.abs(tile.goal.s - goal.s) < 1e-5) {
      Object.assign(tile.goal, goal); Object.assign(tile.now, { face: goal.face, mark: goal.mark, dim: goal.dim, held: goal.held }); wake(); return;
    }
    tile.start = { ...tile.now, p: tile.now.p.clone(), q: tile.now.q.clone() };
    tile.goal = goal; tile.t0 = now + delay; tile.ms = ms; tile.arc = arc; tile.turn = turn; tile.even = even; tile.gentle = gentle;
    Object.assign(tile.now, { p: tile.start.p.clone(), q: tile.start.q.clone(), face: goal.face, mark: goal.mark, dim: goal.dim });
    wake();
  }
  function hop(key, { ms = 200, arc = .008, delay = 0 } = {}) {
    const tile = held.get(key); if (!tile) return;
    const at = { ...tile.goal, p: tile.goal.p.clone(), q: tile.goal.q.clone() }; Object.assign(tile, { start: at, t0: performance.now() + delay, ms, arc, turn: 0, even: true }); wake();
  }
  function setDice(list) {
    list.forEach((d, i) => dice[0].setMatrixAt(i, matrix.compose(point.fromArray(d.p), spin.fromArray(d.q), scale.setScalar(Math.max(d.s, 1e-4))))); for (const m of dice) m.count = list.length;
    dice[0].instanceMatrix.needsUpdate = true; wake();
  }
  const remove = (key) => { held.delete(key); wake(); };
  const bare = (on) => { for (const o of onTable) o.visible = !on; bared = on; wake(); }; let bared = false; // nothing but the table itself
  const poseOf = (key) => held.get(key)?.now ?? null;

  const matrix = new THREE.Matrix4(); const point = new THREE.Vector3(); const scale = new THREE.Vector3(); const spin = new THREE.Quaternion(); const X = new THREE.Vector3(1, 0, 0);
  function draw(now) {
    frame = 0;
    let moving = false; let i = 0; let lit = 0; for (const g of glowing) g.visible = false;
    for (const tile of held.values()) {
      const { start, goal } = tile;
      const t = tile.ms ? Math.min(1, Math.max(0, (now - tile.t0) / tile.ms)) : 1;
      if (t < 1) moving = true;
      const e = tile.even ? t : tile.gentle ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
      tile.now.p.lerpVectors(start.p, goal.p, e); tile.now.q.slerpQuaternions(start.q, goal.q, e);
      if (tile.arc) tile.now.p.z += Math.sin(Math.PI * e) * tile.arc;
      if (tile.turn && t < 1) tile.now.q.multiply(spin.setFromAxisAngle(X, Math.PI * tile.turn * (1 - e)));
      tile.now.s = start.s + (goal.s - start.s) * e; tile.now.held = t < .5 ? start.held : goal.held;
      if (i >= MAX) break;
      tiles.instanceMatrix.array.set(matrix.compose(tile.now.p, tile.now.q, scale.setScalar(Math.max(tile.now.s, 1e-4))).elements, i * 16);
      if (tile.now.mark && !bared && lit < glowing.length) { const g = glowing[lit++]; g.visible = true; g.matrix.copy(matrix); g.matrixWorldNeedsUpdate = true; }
      look.array.set([tile.now.face, tile.now.held, tile.now.mark, tile.now.dim], i * 4);
      i++;
    }
    for (const m of [tiles, lines, castTiles]) m.count = i;
    tiles.instanceMatrix.needsUpdate = true; look.needsUpdate = true;
    if (shared.faces.value) {
      if (unpainted) { renderer.getDrawingBufferSize(pixels); painting.setSize(pixels.x, pixels.y); renderer.setRenderTarget(painting); renderer.clear(); renderer.render(top, camera); unpainted = false; }
      renderer.setRenderTarget(shadowTarget); renderer.clear(); renderer.render(casting, lamp);
      renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera);
    }
    dirty = false;
    onFrame();
    if (moving || dirty) wake();
  }
  function wake() { dirty = true; if (!frame) frame = requestAnimationFrame(draw); }

  // The tiles on the table keep their old faces until the new ones are here.
  let faces = null;
  const load = (name, tries) => new THREE.TextureLoader().load(new URL(`../img/${name}.webp`, import.meta.url).href, (texture) => {
    if (name !== faces) { texture.dispose(); return; }
    texture.colorSpace = THREE.NoColorSpace; texture.flipY = false; texture.anisotropy = 8; texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter; shared.faces.value?.dispose(); shared.faces.value = texture; wake();
  }, undefined, () => { if (name !== faces) return; if (tries) setTimeout(() => load(name, tries - 1), 1500); else if (!shared.faces.value) onFail(); }); // without the faces of the tiles there is nothing to play with
  function setFaces(english) { const name = english ? 'tiles-en' : 'tiles'; if (name !== faces) { faces = name; load(name, 3); } }
  canvas.addEventListener('webglcontextrestored', () => { unpainted = true; wake(); });
  setMood('home');
  return {
    resize, setMood, setTiles, setFaces, heldPose, project, under, place, hop, setDice, remove, bare, poseOf, wake,
    keys: () => [...held.keys()],
    get unit() { return unit; }, get area() { return area; }, get deep() { return deep; }, get inset() { return inset; },
    busy: () => { const now = performance.now(); return [...held.values()].some((t) => now < t.t0 + t.ms); },
    finish: () => { for (const t of held.values()) t.ms = 0; wake(); }
  };
}
