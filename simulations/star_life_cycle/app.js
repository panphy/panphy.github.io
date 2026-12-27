import * as THREE from 'three';
import { radialTexture } from '../../assets/three-textures.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  MASS_MIN, MASS_MAX, CHANDRASEKHAR_MASS, OPPENHEIMER_VOLKOFF_MASS, SUN_T, SUN_RADIUS_KM, AU_IN_RSUN, SN_COLLAPSE_END, SN_BREAKOUT,
  buildLife, lifeState, hrTrack, mainSequence, blackbodyRGB
} from './physics.js?v=20261227a';
import { STAGES, ELEMENT, fmt } from './content.js?v=20261227a';

const $ = id => document.getElementById(id);
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const STAGE_SECONDS = 14;
const MASS_STEPS = [0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100];
const NEUTRON_STAR_VISUAL = 0.24;
const BLACK_HOLE_VISUAL = 0.35;
const STAR_SKY_FACE = 1536;
const CAMERA_HOME = new THREE.Vector3(5.6, 4.7, 7.9);
const BASE_FOV = 40;
const KIND_CODE = { inert: 0, fusion: 1, radiative: 2, convective: 3, degenerate: 4, shell: 5 };
const KIND_LABEL = { inert: 'no fusion', fusion: 'fusion', radiative: 'radiation', convective: 'convection', degenerate: 'degenerate', shell: 'burns at its base' };
const STAGE_COLOR = {
  cloud: '#8E99A4', proto: '#E07A10', ms: '#0D9488', blue: '#2F6FDB', rgb: '#D45132',
  pn: '#3F8A55', wd: '#657481', sg: '#D45132', late: '#7C3AED', sn: '#E11D48', ns: '#B7791F', bh: '#1B1B1B'
};
const FATE = {
  whiteDwarf: { name: 'white dwarf', color: 'var(--fate-wd)' },
  neutronStar: { name: 'neutron star', color: 'var(--fate-ns)' },
  blackHole: { name: 'black hole', color: 'var(--fate-bh)' }
};

// Position of a mass on the logarithmic band, from 0 at 0.1 to 1 at 100.
const massX = M => (Math.log10(M) + 1) / 3;
const state = { mass: 1, life: null, position: 0, playing: false, speed: 1, cutaway: false, layer: -1, gas: false };

const viewer = $('viewer');
const stageName = stage => (stage.id === 'sg' ? (stage.staysBlue ? 'Blue supergiant' : 'Red supergiant') : STAGES[stage.id].name);
const visualRadius = R => 1.25 * R ** 0.17;
// Blackbody color with the saturation strengthened, so that cool and hot stars are easy to tell apart.
function starRGB(T) {
  const rgb = blackbodyRGB(T);
  const gray = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
  const out = rgb.map(c => clamp(gray + (c - gray) * 2.2));
  out[1] *= lerp(0.72, 1, clamp((T - 2500) / 2500));
  return out;
}

/* ───────────────────────── Three.js scene ───────────────────────── */

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x08080a);
viewer.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 3000);
camera.position.copy(CAMERA_HOME);
// The wheel zooms only once the model has been clicked (or in fullscreen), so it never traps page scrolling.
// Registered before the orbit controls, so it runs first.
viewer.addEventListener('wheel', event => {
  if (!(document.getElementById('workspace').classList.contains('is-fullscreen') || event.ctrlKey || document.activeElement === viewer)) event.stopImmediatePropagation();
}, { capture: true, passive: true });
viewer.addEventListener('pointerdown', () => viewer.focus({ preventScroll: true }), { capture: true });
const controls = new OrbitControls(camera, viewer);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 3.5;
controls.maxDistance = 42;
controls.autoRotateSpeed = 0.9;

const NOISE_GLSL = `
float hash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s/0.9375; }
`;

// Background stars, drawn once into a cube texture. Each texel averages four directions, so that
// the stars stay smooth when the texture is magnified.
const STAR_GLSL = `
vec3 hash33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec3 starLayer(vec3 d, float scale, float sharp, float gain, float density){
  vec3 p = d*scale; vec3 cell = floor(p); vec3 col = vec3(0.);
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
    vec3 c = cell + vec3(float(i),float(j),float(k));
    vec3 h = hash33(c);
    if (h.x > density) continue;
    vec3 sd = normalize(c + 0.15 + 0.7*hash33(c+7.3));
    float dist = length(sd - d)*scale;
    float b = h.y*h.y;
    col += exp(-dist*dist*sharp)*(0.25 + 1.5*b)*gain*mix(vec3(1.,.82,.62), vec3(.72,.86,1.), h.z);
  }
  return col;
}
`;
const STAR_SKY_SIZE = Math.min(STAR_SKY_FACE, renderer.capabilities.maxCubemapSize);
const starTarget = new THREE.WebGLCubeRenderTarget(STAR_SKY_SIZE, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const starBakeScene = new THREE.Scene();
starBakeScene.add(new THREE.Mesh(
  new THREE.BoxGeometry(2, 2, 2),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uTexel: { value: 2 / STAR_SKY_SIZE } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      varying vec3 vDir; uniform float uTexel;
      ${STAR_GLSL}
      vec3 stars(vec3 d){ return starLayer(d, 26., 420., 1.1, .16) + starLayer(d, 61., 170., .5, .22); }
      void main(){
        vec3 d = normalize(vDir);
        vec3 t = normalize(cross(d, abs(d.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
        vec3 b = cross(d, t);
        float o = .25*uTexel;
        vec3 col = stars(normalize(d + o*(t + b))) + stars(normalize(d + o*(t - b)))
                 + stars(normalize(d - o*(t + b))) + stars(normalize(d - o*(t - b)));
        gl_FragColor = vec4(col*.25, 1.);
      }`
  })
));
const starCamera = new THREE.CubeCamera(0.1, 10, starTarget);
const bakeStars = () => starCamera.update(renderer, starBakeScene);
bakeStars();
// A lost graphics context (common on iOS) empties the texture, so draw it again.
renderer.domElement.addEventListener('webglcontextrestored', bakeStars);

// The sky. Its shader bends their light around a black hole with the lens equation
// β = θ − θE²/θ, where θE² = 2 r_s / D for sources far behind a hole at distance D.
// With infalling gas switched on, each pixel's ray is traced back past the hole instead, along a
// Schwarzschild light path (units of r_s, a = −1.5 h² r/r⁵), and picks up light where it crosses the
// accretion disk. The disk glow includes the Doppler shift of the orbiting gas and gravitational redshift.
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1500, 48, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uHole: { value: 0 }, uHoleDir: { value: new THREE.Vector3(0, 0, -1) }, uEinstein2: { value: 0.05 }, uShadow: { value: 0.06 },
      uDisk: { value: 0 }, uRs: { value: BLACK_HOLE_VISUAL }, uTime: { value: 0 }, uStars: { value: null }
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      varying vec3 vDir; uniform float uHole, uEinstein2, uShadow, uDisk, uRs, uTime; uniform vec3 uHoleDir;
      ${NOISE_GLSL}
      uniform samplerCube uStars;
      // The stars never change, so they are drawn once into a cube texture and only looked up here.
      // The faint haze stays procedural, because an 8-bit texture would band it.
      vec3 background(vec3 d){
        vec3 col = textureLod(uStars, d, 0.).rgb;
        float band = exp(-pow(d.y*2.6 + 0.3*d.x, 2.));
        col += vec3(.060,.046,.050)*band*(0.35 + fbm(d*5.));
        col += vec3(.012,.020,.024)*fbm(d*2.3 + 4.);
        return col;
      }
      // Blackbody color from the Planck curve at red, green and blue wavelengths (in micrometers).
      vec3 planck(float T){
        vec3 l = vec3(.61, .55, .465);
        vec3 b = 1./(l*l*l*l*l*(exp(min(14388./(l*T), 60.)) - 1.));
        return b/max(b.r, max(b.g, b.b));
      }
      // Gas clumps carried round at the orbital speed, which is faster nearer the hole. Two copies of the
      // pattern restart in turn, so the shearing never winds the streaks too tight.
      float clumps(float r, float phi){
        float period = 60.;
        float t1 = mod(uTime, period), t2 = mod(uTime + .5*period, period);
        float w = 1. - abs(2.*t1/period - 1.);
        float omega = 3.3*pow(r, -1.5);
        float a1 = phi - omega*t1, a2 = phi - omega*t2;
        float n1 = fbm(vec3(r*2.4, 1.7*cos(a1), 1.7*sin(a1)));
        float n2 = fbm(vec3(r*2.4 + 9.1, 1.7*cos(a2), 1.7*sin(a2)));
        return mix(n2, n1, w);
      }
      // Light from the disk where the ray crosses it at p, traveling (backward) along v.
      vec3 diskLight(vec3 p, vec3 v, out float alpha){
        float r = length(p.xz);
        float n = clumps(r, atan(p.z, p.x));
        float beta = sqrt(.5/(r - 1.));
        float gamma = 1./sqrt(1. - beta*beta);
        vec3 orbit = normalize(vec3(-p.z, 0., p.x));
        // g = observed / emitted frequency: gravitational redshift and the Doppler shift of the moving gas.
        float g = sqrt(1. - 1./r)/(gamma*(1. - beta*dot(orbit, -normalize(v))));
        // Thin-disk heating, zero at the inner edge (3 r_s) and peaking just outside it. Scaled to 1 at the peak.
        float heat = max((1. - sqrt(3./r))/(r*r*r), 0.)/0.00211;
        float edge = smoothstep(3., 3.3, r)*(1. - smoothstep(8.5, 12., r));
        alpha = edge*clamp(.75 + .8*n, 0., 1.);
        float T = 4300.*pow(heat, .25)*g;
        // The color is strengthened a little, as for the stars, so that the shift is easy to see.
        vec3 tint = planck(max(T, 900.));
        tint = max(mix(vec3(dot(tint, vec3(.3, .59, .11))), tint, 1.35), 0.);
        return tint*heat*g*g*g*g*(.35 + 1.4*n*n)*3.;
      }
      // Outside a sphere around the disk the bending is weak, so the deflection there comes from a formula for
      // a ray passing at distance b: 2/b + 2.95/b² in all, shared along the path by s/√(b² + s²). Only rays
      // inside the sphere are traced step by step.
      const float TRACE_R = 13.;
      vec3 bend(vec3 p, vec3 v, float s1, bool toInfinity){
        float s0 = dot(p, v);
        vec3 c = p - s0*v; float b = max(length(c), 1e-3);
        float f1 = toInfinity ? 1. : s1/sqrt(b*b + s1*s1);
        float alpha = (1./b + 1.473/(b*b))*(f1 - s0/sqrt(b*b + s0*s0));
        return normalize(v*cos(alpha) - (c/b)*sin(alpha));
      }
      vec3 tracedView(vec3 dir){
        vec3 p = cameraPosition/uRs; vec3 v = dir;
        float s0 = dot(p, v);
        vec3 closest = p - s0*v; float b = length(closest);
        // Rays that never come near the disk only need the formula.
        if (b > TRACE_R - .5) return background(bend(p, v, 0., true));
        if (dot(p, p) > TRACE_R*TRACE_R) {
          float entry = -sqrt(TRACE_R*TRACE_R - b*b);
          if (s0 > entry) return background(bend(p, v, 0., true));
          vec3 bent = bend(p, v, entry, false);
          p = closest + entry*v; v = bent;
        }
        vec3 hv = cross(p, v); float h2 = dot(hv, hv);
        vec3 col = vec3(0.); float through = 1.; float open = 0.;
        for (int i = 0; i < 160; i++) {
          float r = length(p);
          if (r < 1.) break;
          if (r > TRACE_R + .01 && dot(p, v) > 0.) { open = 1.; break; }
          float dt = clamp(.08*r, .015, 1.5);
          vec3 vh = v - 1.5*h2*p/pow(r, 5.)*(.5*dt);
          vec3 pn = p + vh*dt;
          v = vh - 1.5*h2*pn/pow(length(pn), 5.)*(.5*dt);
          if (p.y*pn.y < 0.) {
            vec3 hit = mix(p, pn, p.y/(p.y - pn.y));
            float rr = length(hit.xz);
            if (rr > 3. && rr < 12.) {
              float a; vec3 light = diskLight(hit, v, a);
              col += through*a*light; through *= 1. - a;
              if (through < .02) break;
            }
          }
          p = pn;
        }
        vec3 glow = 1. - exp(-col*2.6);
        if (open < .5 || through < .02) return glow;
        return glow + background(bend(p, normalize(v), 0., true))*through;
      }
      void main(){
        vec3 d = normalize(vDir);
        // With the disk fully in, the traced view replaces the simple lens, so skip the lens altogether.
        if (uDisk > .999) { gl_FragColor = vec4(tracedView(d), 1.); return; }
        float shade = 1.; float ring = 0.;
        vec3 lensed = d;
        if (uHole > 0.001) {
          float c = dot(d, uHoleDir);
          float theta = acos(clamp(c, -1., 1.));
          vec3 n = normalize(d - uHoleDir*c);
          float beta = theta - uHole*uEinstein2/max(theta, 1e-4);
          lensed = normalize(uHoleDir*cos(beta) + n*sin(beta));
          float edge = uShadow*uHole;
          shade = smoothstep(edge*0.97, edge*1.03, theta);
          ring = exp(-pow((theta - edge*1.05)/(edge*0.035), 2.))*0.22*uHole;
        }
        vec3 col = background(lensed)*shade + vec3(1.,.93,.82)*ring;
        if (uDisk > 0.001) col = mix(col, tracedView(d), uDisk);
        gl_FragColor = vec4(col, 1.);
      }`
  })
);
sky.frustumCulled = false;
sky.renderOrder = -10;
sky.material.uniforms.uStars.value = starTarget.texture;
scene.add(sky);

function additivePoints(count, fill, vertexShader, uniforms) {
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    fill(v, i);
    position.set([v.x, v.y, v.z], i * 3);
    seed.set([Math.random(), Math.random(), Math.random()], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 600 }, ...uniforms },
    vertexShader,
    // GLSL leaves reversed smoothstep edges undefined; Apple GPUs need ordered edges too.
    fragmentShader: 'varying vec3 vCol; varying float vAlpha; void main(){ float a = 1. - smoothstep(0., .5, length(gl_PointCoord-.5)); gl_FragColor = vec4(vCol, a*a*vAlpha); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  points.frustumCulled = false;
  points.renderOrder = 1;
  scene.add(points);
  return points;
}

const randomDirection = v => {
  const u = Math.random() * 2 - 1;
  const phi = Math.random() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  return v.set(s * Math.cos(phi), u, s * Math.sin(phi));
};

// The collapsing cloud and the disk it turns into. Angular momentum is conserved, so the gas
// orbits faster as it moves inward and the cloud flattens along its spin axis.
const cloud = additivePoints(15000, v => {
  randomDirection(v);
  const lump = 0.75 + 0.25 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.7 + 2) + 0.25 * Math.sin(v.z * 4.3 + v.x * 2);
  v.multiplyScalar(6.4 * Math.random() ** 0.55 * lump);
}, `
  attribute vec3 aSeed; uniform float uCollapse, uSpin, uClear, uTime, uPx, uOpacity;
  varying vec3 vCol; varying float vAlpha;
  void main(){
    vec3 p0 = position;
    float rho0 = length(p0.xz); float phi = atan(p0.z, p0.x);
    float c = uCollapse;
    // About half of the gas falls all the way in and becomes the star; the rest settles into the disk.
    float falls = step(aSeed.x, 0.5);
    float s = falls*smoothstep(0.15 + 0.5*aSeed.y, 0.6 + 0.4*aSeed.y, c);
    float rho = rho0*mix(1., 0.62, c)*(1. - s);
    float y = p0.y*mix(1., 0.045, pow(c, 1.4))*(1. - s);
    float omega = pow(max(rho, 0.35), -1.5);
    phi += uSpin*omega;
    vec3 p = vec3(rho*cos(phi), y, rho*sin(phi));
    p += 0.34*(1. - c)*sin(uTime*0.5 + aSeed*6.283 + p0.yzx);
    float r = length(p);
    float heat = c*(1. - smoothstep(0.4, 3.4, r));
    vec3 dust = mix(vec3(.98,.50,.20), vec3(.30,.85,.78), smoothstep(.55, 1., aSeed.z));
    dust = mix(dust, vec3(.85,.35,.45), smoothstep(.0, .25, aSeed.z)*(1. - smoothstep(.25, .5, aSeed.z)));
    vCol = mix(dust, vec3(1.,.86,.55), heat);
    float gone = smoothstep(aSeed.y*0.85, aSeed.y*0.85 + 0.15, uClear);
    float grain = step(0.82, aSeed.x*0.5 + aSeed.z*0.5);
    vAlpha = uOpacity*mix(0.034, 0.26, grain)*(1. + 0.5*heat)*mix(1., mix(0.8, 1.7, grain), c)*(1. - s)*(1. - gone);
    vec4 mv = modelViewMatrix*vec4(p, 1.);
    // A cold cloud only scatters a little starlight. It brightens as the collapse heats it, and the disk is denser still.
    vAlpha *= mix(0.5, 1., smoothstep(0., .6, c))*mix(1., 1.5, smoothstep(.85, 1., c));
    float pointSize = mix(0.5, 0.11, grain)*mix(1., 0.5, c)*(0.5 + aSeed.y)*uPx/-mv.z;
    // Keep point rasterization at least one pixel wide, preserving subpixel coverage in alpha.
    vAlpha *= min(pointSize*pointSize, 1.);
    gl_PointSize = max(pointSize, 1.);
    gl_Position = projectionMatrix*mv;
  }`, { uCollapse: { value: 0 }, uSpin: { value: 0 }, uClear: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 1 } });

const OUTFLOW_VERTEX = `
  attribute vec3 aSeed;
  uniform float uR0, uR1, uFlow, uPhase, uOpacity, uSize, uPx, uThick, uLumpy, uIon;
  uniform vec3 uColA, uColB, uSquash, uDust;
  varying vec3 vCol; varying float vAlpha;
  void main(){
    float f; float rad; float fade;
    if (uFlow > 0.5) {
      f = fract(aSeed.x + uPhase*(0.6 + 0.8*aSeed.y));
      rad = mix(uR0, uR1, f);
      fade = smoothstep(0., .08, f)*(1. - f)*(1. - f);
    } else {
      f = aSeed.x*aSeed.x;
      float lump = sin(position.x*9. + 1.3)*sin(position.y*11. + 2.1)*sin(position.z*7. + .5);
      rad = uR1*(1. - uThick*f)*(1. + uLumpy*lump);
      fade = 0.35 + 0.65*aSeed.z;
    }
    // Shells are mostly soft glowing gas, with a few bright knots.
    float knot = uFlow > 0.5 ? 1. : step(0.78, aSeed.y);
    fade *= mix(0.16, 1., knot);
    vec3 p = position*rad*uSquash;
    // Gas glows in its own colors only once ultraviolet light has ionized it. The ionization front
    // moves outward from the star; gas beyond it just scatters a little of the star's light.
    float front = 1.2 - 1.5*uIon;
    float lit = smoothstep(front - .15, front + .15, f);
    vCol = mix(uDust, mix(uColA, uColB, f), lit);
    vAlpha = uOpacity*fade*mix(.3, 1., lit);
    vec4 mv = modelViewMatrix*vec4(p, 1.);
    float pointSize = uSize*mix(4.2, 1., knot)*(0.5 + aSeed.y)*uPx/-mv.z;
    vAlpha *= min(pointSize*pointSize, 1.);
    gl_PointSize = max(pointSize, 1.);
    gl_Position = projectionMatrix*mv;
  }`;
const outflowUniforms = (extra = {}) => ({
  uR0: { value: 1 }, uR1: { value: 5 }, uFlow: { value: 1 }, uPhase: { value: 0 }, uOpacity: { value: 0 }, uSize: { value: 0.1 },
  uThick: { value: 0.5 }, uLumpy: { value: 0 }, uColA: { value: new THREE.Color(1, 1, 1) }, uColB: { value: new THREE.Color(1, 1, 1) },
  uSquash: { value: new THREE.Vector3(1, 1, 1) }, uIon: { value: 1 }, uDust: { value: new THREE.Color(1, 1, 1) }, ...extra
});
const wind = additivePoints(2200, randomDirection, OUTFLOW_VERTEX, outflowUniforms());
const shell = additivePoints(9000, randomDirection, OUTFLOW_VERTEX, outflowUniforms({ uFlow: { value: 0 } }));
// Two narrow jets along the spin axis.
const jets = additivePoints(1400, (v, i) => {
  const spread = 0.075 * Math.sqrt(Math.random());
  const phi = Math.random() * Math.PI * 2;
  v.set(spread * Math.cos(phi), i % 2 ? 1 : -1, spread * Math.sin(phi)).normalize();
}, OUTFLOW_VERTEX, outflowUniforms({ uColA: { value: new THREE.Color(0.75, 1, 0.95) }, uColB: { value: new THREE.Color(0.3, 0.7, 1) }, uSize: { value: 0.12 }, uR0: { value: 0.6 }, uR1: { value: 9.5 } }));

// The star: granulation from animated noise, color from the blackbody temperature and
// limb darkening I(μ) = 0.4 + 0.6 μ (the Eddington approximation).
const starGroup = new THREE.Group();
scene.add(starGroup);
const starMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uColor: { value: new THREE.Color(1, 0.9, 0.7) }, uTime: { value: 0 }, uSpin: { value: 0 }, uCells: { value: 9 },
    uContrast: { value: 0.2 }, uSpots: { value: 0 }, uGain: { value: 1 }, uCut: { value: 0 }, uOpacity: { value: 1 }
  },
  transparent: true,
  vertexShader: `
    varying vec3 vObj; varying vec3 vNormal; varying vec3 vView;
    void main(){
      vObj = position; vec4 wp = modelMatrix*vec4(position, 1.);
      vNormal = normalize(mat3(modelMatrix)*normal); vView = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix*viewMatrix*wp;
    }`,
  fragmentShader: `
    varying vec3 vObj; varying vec3 vNormal; varying vec3 vView;
    uniform vec3 uColor; uniform float uTime, uSpin, uCells, uContrast, uSpots, uGain, uCut, uOpacity;
    ${NOISE_GLSL}
    vec3 hash3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
    // Convection cells: distance to the nearest cell wall (0 in the lanes between cells). The cell centers
    // wander, so cells grow, shrink and are replaced, as granules do.
    float granules(vec3 p, float t, out float center){
      vec3 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
        vec3 g = vec3(float(x), float(y), float(z));
        vec3 h = hash3(i + g);
        vec3 r = g + .5 + .42*sin(t*(.6 + .8*h.yzx) + 6.283*h) - f;
        float d = dot(r, r);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
      }
      center = sqrt(d1);
      return sqrt(d2) - center;
    }
    void main(){
      if (uCut > .5 && vObj.x > 0. && vObj.y > 0. && vObj.z > 0.) discard;
      float cs = cos(uSpin), sn = sin(uSpin);
      vec3 p = vec3(cs*vObj.x + sn*vObj.z, vObj.y, -sn*vObj.x + cs*vObj.z);
      // Hot gas rises in the bright middle of each cell and sinks in the darker lanes around it.
      // The cell pattern is bent by slower, larger swirls so that no two cells have the same outline.
      vec3 q = p*uCells*0.8;
      vec3 swirl = vec3(fbm(q*1.3 + vec3(0., uTime*0.09, 0.)), fbm(q*1.3 + 5.2), fbm(q*1.3 + vec3(9.1, 0., uTime*0.07))) - .5;
      float center;
      float wall = granules(q + 1.1*swirl, uTime*0.5, center);
      float cell = smoothstep(-0.06, 0.5, wall)*(1.1 - 0.45*center);
      float cells = 0.42*cell + 0.58*fbm(p*uCells*0.6 + vec3(0., uTime*0.11, uTime*0.07)) + 0.1;
      float bright = 1. + uContrast*2.4*(cells - 0.5);
      float spots = uSpots*smoothstep(0.66, 0.74, fbm(p*1.7 + 11.));
      float mu = max(dot(normalize(vNormal), normalize(vView)), 0.);
      float limb = 0.4 + 0.6*mu;
      vec3 col = uColor*mix(vec3(1.,.84,.70), vec3(1.), mu)*bright*limb*(1. - 0.55*spots)*uGain;
      col += vec3(1.)*max(bright - 1., 0.)*0.22*uGain*limb;
      gl_FragColor = vec4(col, uOpacity);
    }`
});
const starMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), starMaterial);
starGroup.add(starMesh);

// The cutaway removes the octant x, y, z > 0. Three quarter-disks close it and show the layers.
const layerUniforms = {
  uRad: { value: new Array(8).fill(1) }, uKind: { value: new Array(8).fill(0) },
  uCol: { value: Array.from({ length: 8 }, () => new THREE.Color(1, 1, 1)) },
  uCount: { value: 1 }, uTime: { value: 0 }, uSel: { value: -1 }, uShock: { value: -1 }, uOpacity: { value: 1 }
};
const faceMaterial = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, transparent: true, uniforms: layerUniforms,
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    varying vec2 vP;
    uniform float uRad[8]; uniform float uKind[8]; uniform vec3 uCol[8];
    uniform int uCount; uniform float uTime, uSel, uShock, uOpacity;
    ${NOISE_GLSL}
    void main(){
      float r = length(vP); float ang = atan(vP.y, vP.x);
      int idx = 0; float inner = 0.;
      for (int i = 0; i < 7; i++) { if (i < uCount - 1 && r > uRad[i]) { idx = i + 1; inner = uRad[i]; } }
      float outer = uRad[idx]; float kind = uKind[idx]; vec3 base = uCol[idx];
      float t = clamp((r - inner)/max(outer - inner, 1e-4), 0., 1.);
      vec3 col = base*0.74;
      if (kind < 0.5) {
        col *= 0.82 + 0.18*noise(vec3(vP*42., 0.));
      } else if (kind < 1.5) {
        float pulse = 0.72 + 0.28*sin(uTime*3.2 - r*46.);
        float sparkle = pow(noise(vec3(vP*70., uTime*2.2)), 3.);
        col = mix(base, vec3(1.,.97,.86), 0.5*pulse) + sparkle*0.55;
      } else if (kind < 2.5) {
        float wave = 0.5 + 0.5*sin(r*64. - uTime*1.3 + noise(vec3(vP*7., uTime*.15))*7.);
        col *= 0.82 + 0.22*wave;
      } else if (kind < 3.5) {
        // Convection: alternate columns of hot gas rising and cooler gas sinking.
        float wob = (noise(vec3(vP*3.5, uTime*0.08)) - .5)*0.32;
        float lane = sin((ang + wob)*16.);
        float up = smoothstep(-.25, .25, lane);
        float stripe = 0.5 + 0.5*sin(6.283*(t*3.2 - sign(lane)*uTime*0.42));
        col *= 0.66 + 0.3*up + 0.16*stripe*abs(lane);
      } else if (kind < 4.5) {
        vec2 g = abs(fract(vP*34.) - .5);
        col *= 0.8 + 0.26*(1. - smoothstep(.12, .34, max(g.x, g.y)));
      } else {
        col = base*0.7 + vec3(1.,.95,.8)*exp(-t*7.)*0.55*(0.7 + 0.3*sin(uTime*4. + ang*22.));
      }
      float edge = min(inner > 0. ? r - inner : 1., outer < 0.999 ? outer - r : 1.);
      col *= 0.45 + 0.55*smoothstep(0., 0.007, edge);
      if (uSel > -0.5) col = abs(float(idx) - uSel) < 0.5 ? col*1.18 + 0.07 : col*0.42;
      if (uShock > 0.) {
        col = mix(col, vec3(1.,.72,.42), 0.45*step(r, uShock));
        col += vec3(1.,.93,.8)*exp(-pow((r - uShock)/0.022, 2.))*1.6;
      }
      gl_FragColor = vec4(col, uOpacity);
    }`
});
const quarterDisk = new THREE.CircleGeometry(1, 64, 0, Math.PI / 2);
const faces = [0, 1, 2].map(() => new THREE.Mesh(quarterDisk, faceMaterial));
faces[1].rotation.y = -Math.PI / 2;
faces[2].rotation.x = Math.PI / 2;
starGroup.add(...faces);

const makeSprite = stops => {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(THREE, 256, stops), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }));
  sprite.renderOrder = 2;
  scene.add(sprite);
  return sprite;
};
// The halo is hollow so that it hugs the limb without washing out the surface or the cutaway.
const halo = makeSprite([[0, 0], [0.29, 0], [0.335, 0.55], [0.38, 0.4], [0.46, 0.22], [0.6, 0.09], [0.8, 0.025], [1, 0]]);
const flash = makeSprite([[0, 1], [0.12, 0.7], [0.3, 0.28], [0.6, 0.07], [1, 0]]);

// Pulsar: a dipole field tilted away from the spin axis, with a beam from each magnetic pole.
const pulsar = new THREE.Group();
const magnet = new THREE.Group();
magnet.rotation.z = 0.62;
pulsar.add(magnet);
pulsar.scale.setScalar(NEUTRON_STAR_VISUAL);
pulsar.traverse(object => { object.renderOrder = 1; });
scene.add(pulsar);
const beamGeometry = new THREE.ConeGeometry(2.6, 34, 32, 1, true).rotateX(Math.PI).translate(0, 17, 0);
const beamMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uOpacity: { value: 1 } },
  vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = abs(position.y)/34.; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vV = -mv.xyz; gl_Position = projectionMatrix*mv; }',
  // The beam has no surface, so it fades toward its outline instead of ending at a sharp edge.
  fragmentShader: 'varying float vY; varying vec3 vN; varying vec3 vV; uniform float uOpacity; void main(){ float face = abs(dot(normalize(vN), normalize(vV))); float a = pow(1. - vY, 1.6)*0.62*uOpacity*face*face; gl_FragColor = vec4(vec3(.55,.9,1.), a); }'
});
const beamUp = new THREE.Mesh(beamGeometry, beamMaterial);
const beamDown = new THREE.Mesh(beamGeometry, beamMaterial);
beamDown.rotation.x = Math.PI;
magnet.add(beamUp, beamDown);
const fieldMaterial = new THREE.LineBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.4, depthWrite: false });
[1.9, 3.2, 5.4].forEach(shellSize => {
  const start = Math.asin(Math.sqrt(1 / shellSize));
  for (let k = 0; k < 6; k += 1) {
    const azimuth = k * Math.PI / 3;
    const points = [];
    for (let i = 0; i <= 48; i += 1) {
      const theta = lerp(start, Math.PI - start, i / 48);
      const r = shellSize * Math.sin(theta) ** 2;
      points.push(new THREE.Vector3(r * Math.sin(theta) * Math.cos(azimuth), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(azimuth)));
    }
    magnet.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), fieldMaterial));
  }
});

/* ───────────────────────── Per-frame visuals ───────────────────────── */

const view = {
  radius: 1, hole: 0, disk: 0, spin: 0, cloudSpin: 0, windPhase: 0, jetPhase: 0, surfaceTime: 0, color: new THREE.Color(1, 0.9, 0.7),
  // Eased copies of the stage targets, so that nothing snaps when a stage changes.
  star: 0, cells: 9, contrast: 0.2, spots: 0, flow: 1, spinRate: 0.15, pulse: 0, gain: 1, halo: 0,
  cloud: 0, collapse: 0, clear: 0, jets: 0, wind: 0, pulsar: 0,
  shell: 0, shellRadius: 3, shellKind: 'pn', ion: 1, flash: 0, flashScale: 5, flashColor: new THREE.Color(1, 1, 1),
  layerRad: [], layerCol: [], layerCount: 0
};
const targetColor = new THREE.Color();
const PN_OUTER = new THREE.Color(1, 0.3, 0.26);
const PN_INNER = new THREE.Color(0.2, 0.92, 0.78);
const SN_OUTER = new THREE.Color(1, 0.62, 0.3);
const SN_INNER = new THREE.Color(0.45, 0.78, 1);

// Surface looks: size and contrast of the convection cells, starspots, and how fast the pattern churns.
const PROTO_SURFACE = { cells: 5, contrast: 0.32, spots: 0.6, flow: 1 };
const GIANT_SURFACE = { cells: 2.3, contrast: 0.36, spots: 0, flow: 0.35 };
const HELIUM_SURFACE = { cells: 4, contrast: 0.26, spots: 0, flow: 0.7 };
const HOT_SURFACE = { cells: 4, contrast: 0.08, spots: 0, flow: 1 };
const SMOOTH_SURFACE = { cells: 4, contrast: 0, spots: 0, flow: 1 };
function mainSequenceSurface(M) {
  if (M < 0.5) return { cells: 6, contrast: 0.3, spots: 0.8, flow: 1 };
  if (M < 1.3) return { cells: 10, contrast: 0.22, spots: 0.35, flow: 1 };
  return { cells: 5, contrast: 0.05, spots: 0, flow: 1 };
}
const blendSurface = (a, b, t) => ({
  cells: lerp(a.cells, b.cells, t), contrast: lerp(a.contrast, b.contrast, t), spots: lerp(a.spots, b.spots, t), flow: lerp(a.flow, b.flow, t)
});

function currentLayers(st) {
  const make = STAGES[st.stage.id].layers;
  if (!make) return null;
  if (st.stage.id === 'sn' && st.p >= SN_BREAKOUT) return null;
  return make(context(st), st.p);
}

// What the scene should look like at this point in the life. Each stage starts from the look that the
// previous stage ended with and changes gradually, so neighboring stages join up.
function stageTargets(st) {
  const { stage } = st;
  // A stage made of phases looks like whichever phase it is in.
  const id = st.phase.id || stage.id;
  const p = st.q;
  const M = state.mass;
  const main = mainSequenceSurface(M);
  const mainWind = M > 15 ? 0.3 : 0;
  const v = {
    star: 0, radius: st.R ? visualRadius(st.R) : 1, surface: main, spinRate: 0.15, pulse: 0,
    cloud: 0, collapse: 0, clear: 0, jets: 0, wind: 0, shell: null, ion: 1, flash: null, pulsar: 0, hole: 0, disk: 0, halo: 0.7
  };
  const debris = { radius: 10 + 40 * p, opacity: 0.55 * (1 - smoothstep(0, 0.5, p)), kind: 'sn' };
  const afterglow = { scale: 22, opacity: 0.19 * (1 - smoothstep(0, 0.15, p)), color: [1, 0.66, 0.4] };

  if (id === 'cloud') {
    v.cloud = 1;
    v.collapse = 0.85 * smoothstep(0, 1, p);
    v.flash = { scale: 2.5 + 3 * p, opacity: 0.4 * smoothstep(0.45, 1, p), color: [1, 0.3, 0.12] };
  } else if (id === 'proto') {
    const settle = smoothstep(0.6, 1, p);
    // The protostar emerges from the glowing center of the cloud.
    v.star = smoothstep(0, 0.12, p);
    v.surface = blendSurface(PROTO_SURFACE, main, settle);
    v.spinRate = lerp(0.5, 0.15, settle);
    v.cloud = 1;
    v.collapse = 0.85 + 0.15 * smoothstep(0, 0.25, p);
    v.clear = p * 1.05;
    v.jets = smoothstep(0, 0.08, p) * (1 - smoothstep(0.5, 0.78, p));
    // The glow of the collapsing core fades. Nothing marks the start of hydrogen fusion from outside:
    // it takes over gradually from the heat of contraction.
    v.flash = { scale: 5.5, opacity: 0.4 * (1 - smoothstep(0, 0.2, p)), color: [1, 0.3, 0.12] };
  } else if (id === 'ms') {
    v.star = 1;
    v.wind = mainWind;
  } else if (id === 'blue') {
    v.star = 1;
  } else if (id === 'rgb') {
    const swell = smoothstep(0, 0.5, p);
    v.star = 1;
    v.surface = blendSurface(main, GIANT_SURFACE, swell);
    v.spinRate = lerp(0.15, 0.02, swell);
    v.wind = 0.3 * p;
  } else if (id === 'he') {
    v.star = 1;
    v.surface = HELIUM_SURFACE;
    v.spinRate = 0.05;
    v.wind = 0.08;
  } else if (id === 'agb') {
    const swell = smoothstep(0, 0.4, p);
    v.star = 1;
    v.surface = blendSurface(HELIUM_SURFACE, GIANT_SURFACE, swell);
    v.spinRate = lerp(0.05, 0.02, swell);
    v.wind = lerp(0.08, 0.5 + 0.5 * p, swell);
    v.pulse = 0.035 * swell;
  } else if (id === 'pn') {
    v.star = 1;
    v.surface = blendSurface(GIANT_SURFACE, SMOOTH_SURFACE, smoothstep(0, 0.6, p));
    v.spinRate = 0.05;
    v.wind = 1 - smoothstep(0, 0.3, p);
    v.shell = { radius: 2.6 + 4.2 * p, opacity: smoothstep(0, 0.12, p) * (1 - 0.4 * p), kind: 'pn' };
    // The shell lights up only when the bare core is hot enough (about 25 000 K) for its ultraviolet light to ionize the gas.
    v.ion = smoothstep(Math.log(18000), Math.log(60000), Math.log(st.T));
  } else if (id === 'wd') {
    v.star = 1;
    v.surface = SMOOTH_SURFACE;
    v.spinRate = 0.3;
    if (state.life.stages.some(s => s.id === 'pn')) v.shell = { radius: 6.8 + 40 * p, opacity: 0.6 * (1 - smoothstep(0, 0.14, p)), kind: 'pn' };
  } else if (id === 'sg' || id === 'late' || id === 'sn') {
    // Red supergiants get a few huge convection cells; the hottest stars stay smooth with fierce winds.
    const change = id !== 'sg' ? 1 : stage.staysBlue ? smoothstep(0, 0.4, p) : smoothstep(0.3, 0.9, p);
    v.star = 1;
    v.surface = blendSurface(main, stage.staysBlue ? HOT_SURFACE : GIANT_SURFACE, change);
    v.spinRate = lerp(0.15, stage.staysBlue ? 0.15 : 0.02, change);
    v.wind = lerp(mainWind, stage.staysBlue ? 0.9 : 0.6, change);
    if (id === 'sn' && p >= SN_BREAKOUT) {
      const t = (p - SN_BREAKOUT) / (1 - SN_BREAKOUT);
      const burst = Math.exp(-((t / 0.07) ** 2));
      v.star = 0; v.wind = 0; v.halo = 0;
      // The debris starts at the surface the shock has just reached.
      const surface = visualRadius(stage.pre.R);
      v.shell = { radius: surface + (10 - surface) * t ** 0.75, opacity: 1 - 0.45 * t, kind: 'sn' };
      v.flash = { scale: lerp(8 + 14 * t, 60, burst), opacity: Math.max(burst, 0.75 * (1 - 0.75 * t)), color: [1, lerp(0.66, 0.97, burst), lerp(0.4, 0.92, burst)] };
    }
  } else if (id === 'ns') {
    v.star = 1; v.radius = NEUTRON_STAR_VISUAL; v.surface = SMOOTH_SURFACE; v.spinRate = 7; v.pulsar = 1;
    v.shell = debris; v.flash = afterglow;
  } else if (id === 'bh') {
    v.hole = 1; v.halo = 0; v.disk = state.gas ? 1 : 0;
    v.shell = debris; v.flash = afterglow;
  }
  return v;
}

// Cutaway layers ease too. Layers are matched from the outside in, so a new core grows from the
// center while the old core becomes the shell around it.
function easeLayers(layers, k) {
  const count = layers.length;
  if (count !== view.layerCount) {
    const shift = view.layerCount - count;
    const rad = [];
    const col = [];
    for (let i = 0; i < count; i += 1) {
      const from = i + shift;
      rad.push(view.layerRad[from] ?? (view.layerCount ? 0 : layers[i].r));
      col.push(view.layerCol[from] ?? new THREE.Color(ELEMENT[layers[i].el]));
    }
    view.layerRad = rad;
    view.layerCol = col;
    view.layerCount = count;
  }
  layers.forEach((layer, i) => {
    view.layerRad[i] += (layer.r - view.layerRad[i]) * k;
    view.layerCol[i].lerp(targetColor.set(ELEMENT[layer.el]), k);
  });
}

function applyVisuals(st, dt, time) {
  const { stage, p } = st;
  const id = stage.id;
  const v = stageTargets(st);
  const rate = perSecond => 1 - Math.exp(-dt * perSecond);
  const ease = (key, target, k) => { view[key] += (target - view[key]) * k; };
  const slow = rate(3);
  const medium = rate(5);
  const fast = rate(12);

  // Star surface. While the star is invisible its size and color jump straight to the new values.
  const hidden = view.star < 0.02;
  ease('star', v.star, v.star < view.star && id === 'sn' ? fast : slow);
  ease('pulse', v.pulse, slow);
  const radius = v.radius * (1 + view.pulse * Math.sin(time * 1.4));
  ease('radius', radius, hidden ? 1 : rate(3.5));
  ease('spinRate', v.spinRate, slow);
  ease('cells', v.surface.cells, hidden ? 1 : slow);
  ease('contrast', v.surface.contrast, hidden ? 1 : slow);
  ease('spots', v.surface.spots, hidden ? 1 : slow);
  ease('flow', v.surface.flow, slow);
  view.spin += dt * view.spinRate;
  view.surfaceTime += dt * view.flow;
  if (st.T) {
    const rgb = starRGB(st.T);
    targetColor.setRGB(rgb[0], rgb[1], rgb[2]);
    view.color.lerp(targetColor, hidden ? 1 : rate(3.5));
  }
  // Fainter stars are drawn dimmer, but never so dim that they vanish.
  ease('gain', st.L ? clamp(1.0 + 0.12 * Math.log10(st.L / 10), 0.34, 1.08) : 1, hidden ? 1 : slow);
  starGroup.visible = view.star > 0.01;
  starGroup.scale.setScalar(view.radius);
  const layers = v.star > 0 ? currentLayers(st) : null;
  if (layers) easeLayers(layers, medium);
  const cut = state.cutaway && !!layers;
  faces.forEach(face => { face.visible = cut; });
  const su = starMaterial.uniforms;
  su.uColor.value.copy(view.color);
  su.uTime.value = view.surfaceTime;
  su.uSpin.value = view.spin;
  su.uCells.value = view.cells;
  su.uContrast.value = view.contrast;
  su.uSpots.value = view.spots;
  su.uGain.value = view.gain;
  su.uOpacity.value = view.star;
  su.uCut.value = cut ? 1 : 0;
  if (cut) {
    const lu = layerUniforms;
    lu.uCount.value = layers.length;
    layers.forEach((layer, i) => {
      lu.uRad.value[i] = view.layerRad[i];
      lu.uKind.value[i] = KIND_CODE[layer.kind];
      lu.uCol.value[i].copy(view.layerCol[i]);
    });
    lu.uTime.value = time;
    lu.uOpacity.value = view.star;
    lu.uSel.value = state.layer < layers.length ? state.layer : -1;
    lu.uShock.value = id === 'sn' && p > SN_COLLAPSE_END ? lerp(0.04, 1.02, (p - SN_COLLAPSE_END) / (SN_BREAKOUT - SN_COLLAPSE_END)) : -1;
  }
  ease('halo', v.halo, slow);
  halo.visible = view.star * view.halo > 0.01;
  halo.material.color.copy(view.color);
  halo.material.opacity = view.halo * view.star * clamp(view.gain, 0.3, 1);
  halo.scale.setScalar(view.radius * 6);

  // Cloud, disk and jets. The cloud keeps its shape while it fades out.
  const cloudHidden = view.cloud < 0.02;
  ease('cloud', v.cloud, slow);
  if (v.cloud > 0) {
    ease('collapse', v.collapse, cloudHidden ? 1 : medium);
    ease('clear', v.clear, cloudHidden ? 1 : medium);
  }
  cloud.visible = view.cloud > 0.01;
  const cu = cloud.material.uniforms;
  view.cloudSpin += dt * (0.05 + 1.5 * view.collapse ** 2);
  cu.uCollapse.value = view.collapse;
  cu.uClear.value = view.clear;
  cu.uOpacity.value = view.cloud;
  cu.uSpin.value = view.cloudSpin;
  cu.uTime.value = time;
  ease('jets', v.jets, slow);
  jets.visible = view.jets > 0.01;
  view.jetPhase += dt * 0.55;
  jets.material.uniforms.uPhase.value = view.jetPhase;
  jets.material.uniforms.uOpacity.value = 0.75 * view.jets;

  // Stellar wind.
  ease('wind', v.wind, slow);
  wind.visible = view.wind > 0.01;
  view.windPhase += dt * 0.12;
  const wu = wind.material.uniforms;
  wu.uPhase.value = view.windPhase;
  wu.uR0.value = view.radius;
  wu.uR1.value = view.radius + 4.5;
  wu.uOpacity.value = 0.34 * view.wind;
  wu.uColA.value.copy(view.color);
  wu.uColB.value.copy(view.color).multiplyScalar(0.5);

  // Planetary nebula shell or supernova debris.
  if (v.shell) {
    if (view.shell < 0.01) view.shellRadius = v.shell.radius;
    view.shellKind = v.shell.kind;
    ease('shellRadius', v.shell.radius, medium);
  }
  ease('shell', v.shell ? v.shell.opacity : 0, medium);
  ease('ion', v.ion, view.shell < 0.01 ? 1 : slow);
  shell.visible = view.shell > 0.005;
  const hu = shell.material.uniforms;
  const pn = view.shellKind === 'pn';
  hu.uR1.value = view.shellRadius;
  hu.uOpacity.value = view.shell * (pn ? 0.5 : 0.62);
  hu.uThick.value = pn ? 0.45 : 0.7;
  hu.uLumpy.value = pn ? 0.05 : 0.2;
  hu.uSize.value = pn ? 0.14 : 0.12;
  hu.uColA.value.copy(pn ? PN_OUTER : SN_OUTER);
  hu.uColB.value.copy(pn ? PN_INNER : SN_INNER);
  hu.uIon.value = view.ion;
  hu.uDust.value.copy(view.color).multiplyScalar(0.6);
  hu.uSquash.value.set(pn ? 0.82 : 1, pn ? 1.22 : 1, pn ? 0.82 : 1);

  // Glows and flashes.
  if (v.flash && v.flash.opacity > 0.005) {
    targetColor.setRGB(...v.flash.color);
    const k = view.flash < 0.01 ? 1 : fast;
    ease('flashScale', v.flash.scale, k);
    view.flashColor.lerp(targetColor, k);
  }
  ease('flash', v.flash ? v.flash.opacity : 0, fast);
  flash.visible = view.flash > 0.005;
  flash.material.color.copy(view.flashColor);
  flash.material.opacity = view.flash;
  flash.scale.setScalar(view.flashScale);

  ease('pulsar', v.pulsar, slow);
  pulsar.visible = view.pulsar > 0.01;
  // Negative: a positive rotation about y in Three.js turns the other way from the cloud's and the star's spin.
  pulsar.rotation.y = -view.spin;
  beamMaterial.uniforms.uOpacity.value = view.pulsar;
  fieldMaterial.opacity = 0.4 * view.pulsar;

  // Black hole lens.
  ease('hole', v.hole, rate(2.5));
  const distance = camera.position.length();
  const ku = sky.material.uniforms;
  ku.uHole.value = view.hole;
  ku.uHoleDir.value.copy(camera.position).multiplyScalar(-1 / distance);
  ku.uEinstein2.value = 2 * BLACK_HOLE_VISUAL / distance;
  ku.uShadow.value = 2.6 * BLACK_HOLE_VISUAL / distance;
  ease('disk', v.disk, rate(2));
  ku.uDisk.value = view.disk * view.hole;
  ku.uTime.value = time;
}

/* ───────────────────────── Interface ───────────────────────── */

const context = (st, M = state.mass, life = state.life) => ({ M, life, ms: life.ms, stage: st.stage, st, gas: state.gas });
const compactYears = y => fmt.years(y).replace(/ years?$/, ' yr');
const chipDuration = stage => {
  if (stage.id === 'sn') return 'seconds, then months';
  if (stage.id === 'bh') return 'the end';
  if (stage.id === 'wd' || stage.id === 'ns') return 'the end';
  return compactYears(stage.years);
};

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let shownStage = -1;
let layerSignature = '';
let layerNames = '';
let lastLayers = null;
let notesKey = '';
let fateDirty = true;
const workspace = $('workspace');
const notes = $('notes');
const SPEEDS = [1, 2, 0.5];
const EXAMPLES = [...$('examples').options].map(option => option.value).filter(Boolean);
// A change of mass keeps the stage, or moves to the one that plays the same part in the new star's life.
const SIMILAR_STAGES = [['rgb', 'blue', 'sg', 'late'], ['pn', 'sn'], ['wd', 'ns', 'bh']];

// What becomes of a star of this mass, and how its core compares with the two limits.
function fateText(M, life) {
  const universe = life.outlivesUniverse ? ` That is ${fmt.sig(life.yearsToRemnant / 1.38e10, 2)} times the present age of the universe.` : '';
  const limit = {
    whiteDwarf: `below the Chandrasekhar limit of about ${CHANDRASEKHAR_MASS}&nbsp;M<sub>☉</sub>`,
    neutronStar: `between the Chandrasekhar limit (about ${CHANDRASEKHAR_MASS}&nbsp;M<sub>☉</sub>) and the Oppenheimer–Volkoff limit (about ${OPPENHEIMER_VOLKOFF_MASS}&nbsp;M<sub>☉</sub>)`,
    blackHole: `above the Oppenheimer–Volkoff limit of about ${OPPENHEIMER_VOLKOFF_MASS}&nbsp;M<sub>☉</sub>`
  }[life.fate];
  return `A star with a starting mass of <b>${fmt.mass(M)}</b> shines for about ${fmt.years(life.yearsToRemnant)} and ends as a <b>${FATE[life.fate].name}</b>. Its core mass is ${fmt.mass(life.remnant)}, ${limit}.${universe}`;
}

function setMass(mass, keepInput = false) {
  const M = clamp(Number(mass.toPrecision(3)), MASS_MIN, MASS_MAX);
  const previous = state.life ? lifeState(state.life, state.position) : null;
  state.mass = M;
  state.life = buildLife(M);
  if (previous) {
    const same = state.life.stages.find(s => s.id === previous.stage.id)
      ?? state.life.stages.find(s => SIMILAR_STAGES.find(g => g.includes(previous.stage.id))?.includes(s.id));
    // A star too light to have a planetary nebula or a supernova goes straight to what is left of it.
    state.position = same ? same.index + previous.p : state.life.stages.length - 1;
  }
  if (!keepInput) $('mass-input').value = M;
  $('mass-slider').value = Math.log10(M);
  const bubble = $('mass-bubble');
  bubble.innerHTML = fmt.mass(M);
  bubble.style.setProperty('--x', massX(M));
  $('mass-down').disabled = M <= MASS_MIN;
  $('mass-up').disabled = M >= MASS_MAX;
  $('examples').value = EXAMPLES.includes(String(M)) ? String(M) : '';

  const { life } = state;
  const fate = FATE[life.fate];
  const fateBox = $('fate');
  workspace.dataset.fate = life.fate;
  fateBox.style.setProperty('--fate-color', fate.color);
  fateBox.innerHTML = fateText(M, life);

  $('stages').innerHTML = life.stages.map((stage, i) => `<li><button type="button" data-index="${i}"><strong>${stageName(stage)}</strong><span>${chipDuration(stage)}</span><i></i></button></li>`).join('');
  $('scrub').max = life.stages.length;

  // Durations to scale. The remnant is left out because it has no end.
  const timed = life.stages.slice(0, -1);
  $('life-bar').innerHTML = timed.map(stage => `<span title="${stageName(stage)}" style="flex:${stage.years / life.yearsToRemnant};background:${STAGE_COLOR[stage.id]}"></span>`).join('');
  $('durations').tBodies[0].innerHTML = life.stages.map((stage, i) => {
    const last = i === life.stages.length - 1;
    const share = stage.years / life.yearsToRemnant;
    const percent = last ? '' : share >= 0.001 ? ` · ${fmt.sig(share * 100, 2)}%` : ' · under 0.1%';
    const duration = stage.id === 'sn' ? 'under a second, then months' : last ? 'no end' : fmt.years(stage.years);
    return `<tr data-index="${i}"><td><i style="background:${STAGE_COLOR[stage.id]}"></i></td><td>${stageName(stage)}</td><td>${duration}${percent}</td></tr>`;
  }).join('');
  $('life-caption').textContent = `This star spends ${fmt.sig(life.ms.years / life.yearsToRemnant * 100, 2)}% of its life on the main sequence. That is why most of the stars in the sky are main sequence stars.`;

  shownStage = -1;
  layerSignature = '';
  refresh(true);
}

function setPosition(position) {
  state.position = clamp(position, 0, state.life.stages.length);
  hideBigPlay();
  refresh();
}

// The large Play button waits over the star until the first action, and again after a reset.
// Meanwhile the view turns slowly, so the page never looks like a still picture.
function showBigPlay() {
  $('big-play').hidden = false;
  workspace.classList.add('is-waiting');
  controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function hideBigPlay() {
  $('big-play').hidden = true;
  workspace.classList.remove('is-waiting');
  controls.autoRotate = false;
}
function setPlaying(playing) {
  state.playing = playing;
  $('play').setAttribute('aria-pressed', String(playing));
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  if (playing) hideBigPlay();
  $('play-icon').setAttribute('d', playing ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5v14l11-7z');
}

/* Data, The Physics and Inside: one kind of information at a time beside the star. */
const tabs = [...document.querySelectorAll('[data-tab]')];
function showTab(name) {
  tabs.forEach(tab => {
    const on = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    $(tab.dataset.tab).hidden = !on;
  });
  // The small diagram is only drawn while its tab is open, and the outcome only measured while it shows.
  hrDirty = true;
  fateDirty = true;
}
tabs.forEach(tab => {
  tab.addEventListener('click', () => { showTab(tab.dataset.tab); notes.scrollTop = 0; });
  tab.addEventListener('keydown', event => {
    const open = tabs.filter(item => !item.disabled);
    const target = { ArrowRight: open.indexOf(tab) + 1, ArrowLeft: open.indexOf(tab) - 1, Home: 0, End: open.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = open[(target + open.length) % open.length];
    next.focus();
    next.click();
  });
});

function setSpeed(speed) {
  state.speed = speed;
  const label = speed === 0.5 ? '½×' : `${speed}×`;
  $('speed').textContent = label;
  $('speed').setAttribute('aria-label', `Playback speed ${label}`);
}

function setCutaway(on) {
  if (on) showTab('inside');
  else if (!$('inside').hidden) showTab('data');
  state.cutaway = on;
  if (!on) state.layer = -1;
  layerSignature = '';
  refresh(true);
}

function selectLayer(index) {
  state.layer = state.layer === index ? -1 : index;
  if (state.layer >= 0 && !state.cutaway) state.cutaway = true;
  showTab('inside');
  layerSignature = '';
  refresh(true);
}

function renderStageNotes(st) {
  const { stage } = st;
  const c = context(st);
  const notes = STAGES[stage.id];
  $('stage-name').textContent = stageName(stage);
  $('stage-tagline').textContent = notes.tagline;
  $('stage-now').textContent = `${stageName(stage)}, ${chipDuration(stage)}`;
  PanPhyMath.setMathHtml($('stage-body'), notes.body(c));
  PanPhyMath.setMath($('stage-look'), notes.look(c));
  PanPhyMath.setMathHtml($('stage-deeper'), notes.deeper(c));
  const key = `${state.mass}|${stage.id}`;
  if (key !== notesKey) {
    notesKey = key;
    const aside = $('notes');
    if (!$('physics').hidden) aside.scrollTop = 0;
    aside.classList.remove('swap');
    void aside.offsetWidth;
    aside.classList.add('swap');
  }
  document.querySelectorAll('#stages button').forEach((button, i) => {
    button.classList.toggle('done', i < stage.index);
    if (i === stage.index) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
    if (i !== stage.index) button.lastElementChild.style.width = '';
  });
  document.querySelectorAll('#durations tr').forEach((row, i) => row.classList.toggle('current', i === stage.index));
}

// The outcome keeps the height of its longest text for any star, so nothing below it moves when the mass
// changes. Only the longest texts are worth measuring.
const longest = texts => {
  const plain = document.createElement('div');
  const length = html => { plain.innerHTML = html; return plain.textContent.length; };
  return [...new Set(texts)].map(html => [length(html), html]).sort((a, b) => b[0] - a[0]).slice(0, 40).map(item => item[1]);
};
let reservedFates = null;
function fatesToReserve() {
  // Every mass the slider can reach, to two significant figures.
  const fates = [];
  for (let step = -1; step <= 2; step += 0.005) {
    const M = Number((10 ** step).toPrecision(2));
    fates.push(fateText(M, buildLife(M)));
  }
  return longest(fates);
}
function reserveHeight(box, texts) {
  const { width } = box.getBoundingClientRect();
  if (!width) return;
  const probe = box.cloneNode();
  probe.removeAttribute('id');
  probe.removeAttribute('role');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;min-height:0;margin:0';
  probe.style.width = `${width}px`;
  box.after(probe);
  let height = 0;
  texts.forEach(text => { probe.innerHTML = text; height = Math.max(height, probe.offsetHeight); });
  probe.remove();
  box.style.minHeight = `${height}px`;
}
function reserveFate() {
  reservedFates ??= fatesToReserve();
  reserveHeight($('fate'), reservedFates);
}
document.fonts.ready.then(() => { fateDirty = true; });

function renderLayers(st) {
  const layers = currentLayers(st);
  lastLayers = layers;
  const cutaway = $('cutaway');
  cutaway.disabled = !layers;
  // A black hole has nothing to cut away; its switch adds infalling gas instead.
  const hole = st.stage.id === 'bh';
  cutaway.hidden = hole;
  $('gas').hidden = !hole;
  $('gas').setAttribute('aria-pressed', String(state.gas));
  // Say why the switch is unavailable rather than leaving it grayed out without a reason.
  cutaway.title = layers ? '' : 'This stage has no layers inside to cut away';
  cutaway.setAttribute('aria-pressed', String(state.cutaway && !!layers));
  cutaway.classList.toggle('nudge', st.stage.id === 'late' || (st.stage.id === 'sn' && st.p < SN_BREAKOUT));
  const names = layers ? layers.map(l => l.name).join('|') : 'none';
  const signature = `${state.cutaway}|${state.layer}|${names}`;
  if (signature === layerSignature) return;
  const rebuild = names !== layerNames;
  layerSignature = signature;
  layerNames = names;
  $('tab-inside').disabled = !layers;
  $('tab-inside').title = layers ? '' : 'This stage has no layers inside';
  if (!layers && !$('inside').hidden) showTab('data');
  if (!layers) return;
  if (state.layer >= layers.length) state.layer = -1;
  $('layers-hint').textContent = state.cutaway
    ? 'Tap a layer here or in the cutaway. From the center outward:'
    : 'Tap a layer to slice the star open. From the center outward:';
  // Rebuild the list only when the layers themselves change, so a pressed button keeps keyboard focus.
  if (rebuild) $('layers').innerHTML = layers.map((layer, i) => `<li><button type="button" data-layer="${i}"><i style="background:${ELEMENT[layer.el]}"></i>${layer.name}<em>${KIND_LABEL[layer.kind]}</em></button></li>`).join('');
  document.querySelectorAll('#layers button').forEach((button, i) => button.setAttribute('aria-pressed', String(state.layer === i)));
  $('layer-info').innerHTML = state.layer >= 0 ? layers[state.layer].info : 'Layers are widened so that you can see them.';
}

function renderReadout(st) {
  const { stage } = st;
  const id = stage.id;
  $('r-age').textContent = id === 'sn' ? `collapse + ${fmt.years(st.seconds / 3.156e7)}` : fmt.years(st.age);
  $('r-mass').innerHTML = fmt.mass(st.mass);
  $('r-radius').innerHTML = id === 'bh' ? `${fmt.radius(st.R)} horizon` : fmt.radius(st.R);
  $('r-temp').textContent = id === 'bh' ? 'no surface' : fmt.temp(st.T);
  $('r-lum').innerHTML = id === 'cloud' ? 'infrared only' : id === 'bh' ? (state.gas ? 'gas: X-rays' : 'none') : fmt.lum(st.L);
  $('r-core').textContent = fmt.temp(st.coreT);

  document.querySelectorAll('[data-copy]').forEach(copy => { copy.innerHTML = $(copy.dataset.copy).innerHTML; });

  const c = context(st);
  const notes = STAGES[id];
  // News from inside the star appears over it as a subtitle, in the stages that have any.
  const live = notes.live ? notes.live(c) : '';
  if ($('live').innerHTML !== live) $('live').innerHTML = live;
  const balance = notes.balance(c);
  const half = balance.v * 50;
  const fill = $('balance-fill');
  fill.style.left = `${Math.min(50, 50 + half)}%`;
  fill.style.right = `${Math.min(50, 50 - half)}%`;
  fill.style.background = balance.v < 0 ? 'var(--space-orange)' : 'var(--space-teal)';
  $('balance-marker').style.left = `${50 + half}%`;
  $('balance-text').textContent = balance.text;
  const current = document.querySelector('#stages button[aria-current] i');
  if (current) current.style.width = `${st.p * 100}%`;
  drawScale(st);
}

// Real size: the width of the star on a fixed log ladder of familiar widths, largest at the top.
// The faint trail is the range of sizes the star itself has had so far in its life.
const KM_PER_LY = 9.461e12;
const LADDER = [
  { name: 'A city', km: 20, text: 'a city' },
  { name: 'The Earth', km: 12742, text: 'the Earth' },
  { name: 'The Sun', km: 2 * SUN_RADIUS_KM, text: 'the Sun' },
  { name: "Earth's orbit", km: 2 * AU_IN_RSUN * SUN_RADIUS_KM, text: "the Earth's orbit" },
  { name: "Neptune's orbit", km: 60 * AU_IN_RSUN * SUN_RADIUS_KM, text: "Neptune's orbit" },
  { name: '1 light year', km: KM_PER_LY, text: 'a light year' }
];
const LADDER_LO = Math.log10(8), LADDER_HI = Math.log10(2.2 * KM_PER_LY);
const ladderY = km => clamp((Math.log10(km) - LADDER_LO) / (LADDER_HI - LADDER_LO), 0, 1) * 100;
$('ladder-rungs').innerHTML = LADDER.map(r => `<li style="bottom:${ladderY(r.km)}%">${r.name}</li>`).join('');
const ladderRungs = [...$('ladder-rungs').children];
let ladderTrail = { key: '', lo: Infinity, hi: 0, upTo: -1 };
// The star's own width (not the cloud or the debris) at a moment of its life, or null.
function starWidthKm(st) {
  if (!st.R || st.stage.id === 'cloud' || (st.stage.id === 'sn' && st.p >= SN_BREAKOUT)) return null;
  return 2 * st.R * SUN_RADIUS_KM;
}
function widthWords(km) {
  if (km < 1000) return `${fmt.sig(km, 2)} km`;
  if (km < 1e6) return `${Number(km.toPrecision(2)).toLocaleString('en-US')} km`;
  if (km < 1.5e8) return `${fmt.sig(km / 1e6, 2)} million km`;
  if (km < 0.1 * KM_PER_LY) return `${fmt.sig(km / (AU_IN_RSUN * SUN_RADIUS_KM), 2)} AU`;
  return `${fmt.sig(km / KM_PER_LY, 2)} light years`;
}
function drawScale(st) {
  const id = st.stage.id;
  const km = st.R ? 2 * st.R * SUN_RADIUS_KM : null;
  // Trail: sample the star's own width from the start of its life to now, once per mass.
  const key = `${state.mass}`;
  if (ladderTrail.key !== key || state.position < ladderTrail.upTo - 0.02) ladderTrail = { key, lo: Infinity, hi: 0, upTo: 0 };
  for (let t = ladderTrail.upTo; t <= state.position; t += 0.02) {
    const w = starWidthKm(lifeState(state.life, t));
    if (w) { ladderTrail.lo = Math.min(ladderTrail.lo, w); ladderTrail.hi = Math.max(ladderTrail.hi, w); }
    ladderTrail.upTo = t + 0.02;
  }
  const own = starWidthKm(st);
  if (own) { ladderTrail.lo = Math.min(ladderTrail.lo, own); ladderTrail.hi = Math.max(ladderTrail.hi, own); }
  const trail = $('ladder-trail');
  trail.hidden = !(ladderTrail.hi > 0);
  if (!trail.hidden) {
    const lo = ladderY(ladderTrail.lo), hi = ladderY(ladderTrail.hi);
    trail.style.bottom = `calc(${lo}% - 4px)`;
    trail.style.height = `calc(${hi - lo}% + 8px)`;
  }
  const dot = $('ladder-dot');
  dot.hidden = !km;
  if (!km) { $('scale-caption').textContent = ''; return; }
  dot.style.bottom = `${ladderY(km)}%`;
  const debris = id === 'cloud' || (id === 'sn' && st.p >= SN_BREAKOUT);
  dot.style.background = id === 'bh' ? '#000' : debris ? 'rgba(251,146,60,.5)' : `#${view.color.getHexString()}`;
  // Compare with the largest familiar width below it, or say "about as wide as" when within 1.5 times.
  const near = LADDER.find(r => km / r.km >= 1 / 1.5 && km / r.km <= 1.5);
  const below = [...LADDER].reverse().find(r => r.km <= km) ?? LADDER[0];
  ladderRungs.forEach((li, i) => li.classList.toggle('near', LADDER[i] === (near ?? below)));
  const what = id === 'cloud' ? 'Cloud' : id === 'bh' ? 'Horizon' : debris ? 'Debris' : 'Star';
  const ratio = km / below.km;
  const compare = near ? `about as wide as ${near.text}`
    : ratio < 1 ? `smaller than ${below.text}` : `about ${ratio < 3 ? fmt.sig(ratio, 2) : ratio < 100 ? Math.round(ratio) : fmt.sig(ratio, 1)} times as wide as ${below.text}`;
  $('scale-caption').textContent = `${what}: ${widthWords(km)} across, ${compare}.`;
}

// Canvas text ending in a solar symbol, drawn as a true subscript: smaller and lowered.
function fillSolar(g, text, px, py) {
  const align = g.textAlign;
  const size = parseFloat(g.font.match(/([\d.]+)px/)[1]);
  const font = g.font;
  const wText = g.measureText(text).width;
  g.font = font.replace(/[\d.]+px/, `${size * 0.7}px`);
  const wSun = g.measureText('☉').width;
  let left = px;
  if (align === 'center') left = px - (wText + wSun) / 2;
  else if (align === 'right' || align === 'end') left = px - wText - wSun;
  g.textAlign = 'left';
  g.fillText('☉', left + wText, py + size * 0.28);
  g.font = font;
  g.fillText(text, left, py);
  g.textAlign = align;
}

/* Hertzsprung–Russell diagram */
const HR = { tMax: Math.log10(250000), tMin: Math.log10(2000), lMin: -5.6, lMax: 6.8 };
let hrDirty = true;
function drawHR(st) {
  const canvas = $('hr-canvas');
  const box = canvas.parentElement.getBoundingClientRect();
  if (!box.width) return;
  const dpr = Math.min(window.devicePixelRatio, 2);
  if (canvas.width !== Math.round(box.width * dpr)) { canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr); }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = box.width, H = box.height;
  const pad = { l: 54, r: 14, t: 12, b: 46 };
  const x = T => pad.l + (HR.tMax - Math.log10(T)) / (HR.tMax - HR.tMin) * (W - pad.l - pad.r);
  const y = L => pad.t + (HR.lMax - Math.log10(L)) / (HR.lMax - HR.lMin) * (H - pad.t - pad.b);
  const text = css('--text-secondary'), main = css('--text-main'), grid = css('--chart-grid');
  g.clearRect(0, 0, W, H);
  g.font = `500 11px ${css('--font-mono')}`;
  g.lineWidth = 1;

  // Grid and axes.
  g.strokeStyle = grid; g.fillStyle = text; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let e = -4; e <= 6; e += 2) {
    g.beginPath(); g.moveTo(pad.l, y(10 ** e)); g.lineTo(W - pad.r, y(10 ** e)); g.stroke();
    g.fillText(e === 0 ? '1' : `10${String(e).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`, pad.l - 8, y(10 ** e));
  }
  g.textAlign = 'center'; g.textBaseline = 'top';
  // On a narrow chart a label that would run into the one before it is left out.
  let labelEnd = -Infinity;
  [100000, 30000, 10000, 5000, 3000].forEach(T => {
    g.beginPath(); g.moveTo(x(T), pad.t); g.lineTo(x(T), H - pad.b); g.stroke();
    const label = T.toLocaleString('en-GB');
    const half = g.measureText(label).width / 2;
    if (x(T) - half < labelEnd + 8) return;
    g.fillText(label, x(T), H - pad.b + 12);
    labelEnd = x(T) + half;
  });
  // The color of a hot body at each temperature.
  for (let px = pad.l; px < W - pad.r; px += 2) {
    const T = 10 ** (HR.tMax - (px - pad.l) / (W - pad.l - pad.r) * (HR.tMax - HR.tMin));
    const [r, gg, b] = starRGB(T);
    g.fillStyle = `rgb(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0})`;
    g.fillRect(px, H - pad.b, 2, 7);
  }
  g.fillStyle = text;
  g.fillText('Surface temperature / K  (hotter ←)', (pad.l + W - pad.r) / 2, H - 16);
  g.save(); g.translate(13, (pad.t + H - pad.b) / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle';
  fillSolar(g, 'Brightness / L', 0, 0); g.restore();

  g.save();
  g.beginPath(); g.rect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b); g.clip();
  // Lines of constant radius, from L = R²(T/T☉)⁴.
  g.setLineDash([4, 5]); g.strokeStyle = text; g.globalAlpha = 0.55; g.textAlign = 'left'; g.textBaseline = 'bottom';
  [[0.01, 'R = 0.01 R'], [1, 'R = 1 R'], [100, 'R = 100 R']].forEach(([R, label]) => {
    const L = T => R * R * (T / SUN_T) ** 4;
    g.beginPath(); g.moveTo(x(250000), y(L(250000))); g.lineTo(x(2000), y(L(2000))); g.stroke();
    const T = R === 100 ? 9000 : R === 1 ? 20000 : 60000;
    fillSolar(g, label, x(T) + 4, y(L(T)) - 3);
  });
  g.setLineDash([]); g.globalAlpha = 1;

  // Main sequence band.
  g.strokeStyle = css('--chart-band'); g.lineWidth = 18; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i <= 60; i += 1) {
    const ms = mainSequence(10 ** (-1 + 3 * i / 60));
    if (i) g.lineTo(x(ms.T), y(ms.L)); else g.moveTo(x(ms.T), y(ms.L));
  }
  g.stroke();
  g.fillStyle = text; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `600 11px ${css('--font-body')}`;
  g.textAlign = 'right';
  g.fillText('MAIN SEQUENCE', x(mainSequence(0.8).T) - 22, y(mainSequence(0.8).L) + 20);
  g.textAlign = 'left';
  // Each name stays inside the chart, moved in from its right edge if it would run past it.
  const region = (label, px, py) => g.fillText(label, Math.min(px, W - pad.r - 4 - g.measureText(label).width), py);
  region('GIANTS', x(4300), y(30));
  region('SUPERGIANTS', x(7000), y(1.2e6));
  region('WHITE DWARFS', x(60000), y(0.0006));

  // This star's track: solid where it has been, faint where it is going.
  const track = hrTrack(state.life, 28);
  const trackColor = css('--chart-track');
  g.lineWidth = 2.5; g.strokeStyle = trackColor;
  let previous = null;
  track.forEach(segment => {
    const stage = state.life.stages.find(s => s.id === segment.id);
    const first = segment.points[0];
    if (previous && (Math.abs(Math.log10(previous.T / first.T)) > 0.01 || Math.abs(Math.log10(previous.L / first.L)) > 0.01)) {
      g.globalAlpha = 0.3; g.setLineDash([2, 4]);
      g.beginPath(); g.moveTo(x(previous.T), y(previous.L)); g.lineTo(x(first.T), y(first.L)); g.stroke();
      g.setLineDash([]);
    }
    const passed = stage.index < st.index ? 1 : stage.index === st.index ? st.p : 0;
    const split = Math.round(passed * (segment.points.length - 1));
    const stroke = (from, to, alpha) => {
      if (to <= from) return;
      g.globalAlpha = alpha; g.beginPath();
      for (let i = from; i <= to; i += 1) { const pt = segment.points[i]; if (i === from) g.moveTo(x(pt.T), y(pt.L)); else g.lineTo(x(pt.T), y(pt.L)); }
      g.stroke();
    };
    stroke(0, split, 1);
    stroke(split, segment.points.length - 1, 0.28);
    previous = segment.points[segment.points.length - 1];
  });
  g.globalAlpha = 1;
  if (st.onChart) {
    const [r, gg, b] = starRGB(st.T);
    g.beginPath(); g.arc(x(st.T), y(st.L), 8, 0, Math.PI * 2);
    g.fillStyle = `rgb(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0})`; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = main; g.stroke();
  }
  g.restore();

  const id = st.stage.id;
  $('hr-caption').innerHTML = st.onChart
    ? `<b>${stageName(st.stage)}:</b> ${fmt.temp(st.T)}, ${fmt.lum(st.L)}, ${fmt.radius(st.R)}.`
    : id === 'cloud' ? '<b>Not on the diagram yet.</b> The nebula is far too cold (10 K) to plot. The track begins when the protostar starts to glow.'
      : id === 'sn' ? `<b>Off the top of the diagram.</b> The supernova reaches about ${fmt.lum(3e9)}.`
        : id === 'ns' ? `<b>Off the left edge.</b> The surface is at ${fmt.temp(st.T)} and shines mostly in X-rays.`
          : '<b>Nothing to plot.</b> A black hole has no surface and gives out no light.';
}

let lastReadout = 0;
let lastHR = -1;
function refresh(force = false) {
  const st = lifeState(state.life, state.position);
  if (st.index !== shownStage || force) {
    shownStage = st.index;
    renderStageNotes(st);
    lastReadout = 0;
  }
  renderLayers(st);
  $('scrub').value = state.position;
  hrDirty = true;
}

/* Controls */
$('mass-input').addEventListener('change', event => {
  const value = Number(event.target.value);
  setMass(Number.isFinite(value) && value > 0 ? value : state.mass);
});
const massDown = () => [...MASS_STEPS].reverse().find(m => m < state.mass - 1e-9) ?? MASS_MIN;
const massUp = () => MASS_STEPS.find(m => m > state.mass + 1e-9) ?? MASS_MAX;
// Dragging snaps to two significant figures, so every readout shows the same tidy value.
$('mass-slider').addEventListener('input', event => setMass(Number((10 ** Number(event.target.value)).toPrecision(2))));
$('mass-input').addEventListener('keydown', event => {
  if (event.key === 'Enter') event.target.blur();
  // The arrow keys take the same steps as the buttons beside the box, from whatever has been typed.
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();
  if (Number(event.target.value) > 0) setMass(Number(event.target.value));
  setMass(event.key === 'ArrowUp' ? massUp() : massDown());
});
// Arrow keys step through the same values as the − and + buttons.
$('mass-slider').addEventListener('keydown', event => {
  const target = { ArrowRight: massUp, ArrowUp: massUp, PageUp: massUp, ArrowLeft: massDown, ArrowDown: massDown, PageDown: massDown,
    Home: () => MASS_MIN, End: () => MASS_MAX }[event.key];
  if (!target) return;
  event.preventDefault();
  setMass(target());
});
const bandSlider = document.querySelector('.band-slider');
$('mass-slider').addEventListener('pointerdown', () => bandSlider.classList.add('dragging'));
['pointerup', 'pointercancel', 'blur'].forEach(type => $('mass-slider').addEventListener(type, () => bandSlider.classList.remove('dragging')));
$('mass-down').addEventListener('click', () => setMass(massDown()));
$('mass-up').addEventListener('click', () => setMass(massUp()));
$('examples').addEventListener('change', event => setMass(Number(event.target.value)));
$('stages').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) setPosition(Number(button.dataset.index));
});
$('scrub').addEventListener('input', event => { setPlaying(false); setPosition(Number(event.target.value)); });
$('play').addEventListener('click', () => {
  if (!state.playing && state.position >= state.life.stages.length - 0.001) setPosition(0);
  setPlaying(!state.playing);
});
$('prev').addEventListener('click', () => {
  const index = Math.floor(Math.min(state.position, state.life.stages.length - 0.001));
  setPosition(state.position - index > 0.05 ? index : Math.max(0, index - 1));
});
// From the last stage this goes on to its end, never back to its start.
$('next').addEventListener('click', () => setPosition(Math.floor(state.position) + 1));
$('speed').addEventListener('click', () => setSpeed(SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length]));
$('cutaway').addEventListener('click', () => setCutaway(!state.cutaway));
$('gas').addEventListener('click', () => {
  state.gas = !state.gas;
  refresh(true);
});
$('layers').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) selectLayer(Number(button.dataset.layer));
});
function resetCamera() {
  // A drag that is still coasting must not carry the view away again.
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  camera.position.copy(CAMERA_HOME);
  controls.target.set(0, 0, 0);
  controls.update();
}
// Reset is a full reset: stop, go back to the Sun's first stage and restore the default view.
$('reset').addEventListener('click', () => {
  setPlaying(false);
  setMass(1);
  setSpeed(1);
  showTab('data');
  state.cutaway = false;
  state.layer = -1;
  state.gas = false;
  layerSignature = '';
  resetCamera();
  state.position = 0;
  showBigPlay();
  refresh(true);
});
// Fullscreen, with an expanded-panel fallback for browsers without element fullscreen (iPhone).
const fullscreenButton = $('fullscreen');
let fallbackFullscreen = false;
// Fullscreen hides the mass panel, so it borrows the stepper, example stars and outcome for the top of the
// controls. On wide screens the controls then move into the right-hand column, leaving the star the full height.
// Otherwise the outcome heads the data when it is beside the star, or stays with the mass controls.
const wideQuery = window.matchMedia('(min-width: 900px)');
const sideBySide = window.matchMedia('(min-width: 1280px)');
const viewerPanel = $('viewer-panel');
const sideControls = $('side-controls');
const fsMass = $('fs-mass');
const massRow = $('mass-row');
const massEntry = $('mass-entry');
const dataPanel = $('data');
function placeControls() {
  const expanded = workspace.classList.contains('is-fullscreen');
  const inSide = expanded && wideQuery.matches;
  // Elements move only when their place changes, so that they keep keyboard focus.
  if (inSide && sideControls.parentElement !== notes) notes.prepend(sideControls);
  else if (!inSide && sideControls.parentElement !== viewerPanel) viewerPanel.append(sideControls);
  if (expanded && massEntry.parentElement !== fsMass) {
    fsMass.append(massEntry, $('examples'), $('fate'));
  } else if (!expanded) {
    if (massEntry.parentElement === fsMass) {
      massRow.prepend(massEntry);
      massRow.append($('examples'));
    }
    const fateHome = sideBySide.matches ? dataPanel : $('mass-panel');
    if ($('fate').parentElement !== fateHome) {
      if (fateHome === dataPanel) dataPanel.prepend($('fate')); else fateHome.append($('fate'));
    }
  }
  fsMass.hidden = !expanded;
  fateDirty = true;
}
[wideQuery, sideBySide].forEach(query => query.addEventListener('change', placeControls));
placeControls();
function updateFullscreen() {
  const expanded = document.fullscreenElement === workspace || fallbackFullscreen;
  workspace.classList.toggle('is-fullscreen', expanded);
  document.body.classList.toggle('viewer-expanded', expanded);
  fullscreenButton.classList.toggle('is-fullscreen', expanded);
  fullscreenButton.setAttribute('aria-label', expanded ? 'Exit fullscreen' : 'Enter fullscreen');
  fullscreenButton.title = expanded ? 'Exit fullscreen' : 'Enter fullscreen';
  fullscreenButton.querySelector('path').setAttribute('d', expanded
    ? 'M20 4l-6 6M14 5.5V10h4.5M4 20l6-6M10 18.5V14H5.5'
    : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5');
  fullscreenButton.setAttribute('aria-pressed', String(expanded));
  placeControls();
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
      fallbackFullscreen = true;
      updateFullscreen();
    }
  }
});
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && fallbackFullscreen) { fallbackFullscreen = false; updateFullscreen(); }
});
// Space and the arrow keys work anywhere on the page while the 3D view is on screen, except on another control.
document.addEventListener('keydown', event => {
  if (!viewerOnScreen || event.shiftKey || event.target.closest?.('input, select, button, a, summary') || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === ' ') { event.preventDefault(); $('play').click(); }
  else if (event.key === 'ArrowRight') { event.preventDefault(); setPosition(state.position + 0.02); }
  else if (event.key === 'ArrowLeft') { event.preventDefault(); setPosition(state.position - 0.02); }
});
// Keyboard control of the view, for people who cannot drag: Shift with an arrow key turns it, plus and minus zoom.
viewer.addEventListener('keydown', event => {
  if (event.target !== viewer || event.ctrlKey || event.metaKey || event.altKey) return;
  const move = {
    ...(event.shiftKey && { ArrowLeft: [-0.12, 0, 1], ArrowRight: [0.12, 0, 1], ArrowUp: [0, -0.12, 1], ArrowDown: [0, 0.12, 1] }),
    '+': [0, 0, 0.88], '=': [0, 0, 0.88], '-': [0, 0, 1.14], _: [0, 0, 1.14]
  }[event.key];
  if (!move) return;
  event.preventDefault();
  controls.autoRotate = false;
  const spherical = new THREE.Spherical().setFromVector3(camera.position);
  spherical.theta += move[0];
  spherical.phi = clamp(spherical.phi + move[1], 0.1, Math.PI - 0.1);
  spherical.radius = clamp(spherical.radius * move[2], controls.minDistance, controls.maxDistance);
  camera.position.setFromSpherical(spherical);
  controls.update();
});
// The controls on the 3D view must not start a drag: the orbit controls would capture the pointer and swallow the click.
document.querySelectorAll('#big-play, .view-tools').forEach(el =>
  ['pointerdown', 'pointerup'].forEach(type => el.addEventListener(type, event => event.stopPropagation())));
$('big-play').addEventListener('click', () => { $('play').click(); $('play').focus({ preventScroll: true }); });
controls.addEventListener('start', () => { controls.autoRotate = false; });
// Picking a layer in the cutaway: find where the ray enters the removed octant, then which face it meets.
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function pickLayer(event) {
  if (!state.cutaway || !lastLayers || !starGroup.visible) return -1;
  const rect = viewer.getBoundingClientRect();
  pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const origin = raycaster.ray.origin.clone().divideScalar(view.radius);
  const direction = raycaster.ray.direction;
  const b = origin.dot(direction);
  const disc = b * b - (origin.lengthSq() - 1);
  if (disc < 0) return -1;
  const entry = origin.clone().addScaledVector(direction, -b - Math.sqrt(disc));
  if (!(entry.x > 0 && entry.y > 0 && entry.z > 0)) return -1;
  let best = Infinity;
  let hit = null;
  [['z', 'x', 'y'], ['x', 'y', 'z'], ['y', 'z', 'x']].forEach(([flat, a, b2]) => {
    if (Math.abs(direction[flat]) < 1e-6) return;
    const t = -origin[flat] / direction[flat];
    const point = origin.clone().addScaledVector(direction, t);
    if (t > 0 && t < best && point[a] > 0 && point[b2] > 0 && point.length() <= 1) { best = t; hit = point; }
  });
  if (!hit) return -1;
  const r = hit.length();
  const index = lastLayers.findIndex((layer, i) => r <= view.layerRad[i]);
  return index < 0 ? lastLayers.length - 1 : index;
}
// The same diagram smaller, beside the 3D view: the main sequence, this star's track and where it is now.
function drawMiniHR(st) {
  const track = hrTrack(state.life, 28);
  const canvas = $('mini-hr-canvas');
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const pad = { l: 10, r: 10, t: 10, b: 30 };
  const x = T => pad.l + (HR.tMax - Math.log10(T)) / (HR.tMax - HR.tMin) * (W - pad.l - pad.r);
  const y = L => pad.t + (HR.lMax - Math.log10(L)) / (HR.lMax - HR.lMin) * (H - pad.t - pad.b);
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round'; g.lineJoin = 'round';
  // The color of a hot body at each temperature, with the hot end on the left.
  for (let px = pad.l; px < W - pad.r; px += 2) {
    const [r, gg, b] = starRGB(10 ** (HR.tMax - (px - pad.l) / (W - pad.l - pad.r) * (HR.tMax - HR.tMin)));
    g.fillStyle = `rgb(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0})`;
    g.fillRect(px, H - pad.b + 4, 2, 6);
  }
  g.fillStyle = '#A8A49C'; g.font = `600 17px ${css('--font-mono')}`; g.textBaseline = 'alphabetic';
  g.textAlign = 'left'; g.fillText('HOT', pad.l, H - 1);
  g.textAlign = 'right'; g.fillText('COOL', W - pad.r, H - 1);
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5;
  g.strokeRect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b);

  g.save();
  g.beginPath(); g.rect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b); g.clip();
  g.strokeStyle = 'rgba(94,234,212,.3)'; g.lineWidth = 16;
  g.beginPath();
  for (let i = 0; i <= 30; i += 1) {
    const ms = mainSequence(10 ** (-1 + 3 * i / 30));
    if (i) g.lineTo(x(ms.T), y(ms.L)); else g.moveTo(x(ms.T), y(ms.L));
  }
  g.stroke();
  g.strokeStyle = '#FB923C'; g.lineWidth = 3.5;
  track.forEach(segment => {
    const stage = state.life.stages.find(s => s.id === segment.id);
    const passed = stage.index < st.index ? 1 : stage.index === st.index ? st.p : 0;
    const split = Math.round(passed * (segment.points.length - 1));
    [[0, split, 1], [split, segment.points.length - 1, 0.3]].forEach(([from, to, alpha]) => {
      if (to <= from) return;
      g.globalAlpha = alpha; g.beginPath();
      for (let i = from; i <= to; i += 1) { const pt = segment.points[i]; if (i === from) g.moveTo(x(pt.T), y(pt.L)); else g.lineTo(x(pt.T), y(pt.L)); }
      g.stroke();
    });
  });
  g.globalAlpha = 1;
  if (st.onChart) {
    const [r, gg, b] = starRGB(st.T);
    g.beginPath(); g.arc(x(st.T), y(st.L), 11, 0, Math.PI * 2);
    g.fillStyle = `rgb(${r * 255 | 0},${gg * 255 | 0},${b * 255 | 0})`; g.fill();
    g.lineWidth = 3.5; g.strokeStyle = '#fff'; g.stroke();
  }
  g.restore();
  const id = st.stage.id;
  $('mini-hr-caption').innerHTML = `HR DIAGRAM<br>${st.onChart ? 'brighter ↑ · hotter ←'
    : id === 'cloud' ? 'too cold to plot yet' : id === 'sn' ? 'off the top' : id === 'ns' ? 'off the left edge' : 'nothing to plot'}`;
}

// Bring the layer's description into view beside the 3D view, where the notes scroll on their own. The notes
// pane is as tall as the 3D view's column, which can be taller than the window, so the pane scrolls first and
// the page makes up the rest, but never by so much that it hides more than the top third of the 3D view.
// On narrow screens the notes are below the 3D view, and scrolling to them would carry it off the screen.
function showLayerNotes() {
  const aside = $('notes');
  if (!/auto|scroll/.test(getComputedStyle(aside).overflowY)) return;
  const pane = aside.getBoundingClientRect();
  const box = $('inside').getBoundingClientRect();
  const view3d = viewer.getBoundingClientRect();
  const margin = 16;
  // The tabs stay at the top of the pane.
  const top = Math.max(pane.top, view3d.top, 0) + aside.querySelector('.tabs').offsetHeight;
  if (box.top >= top && box.bottom <= Math.min(pane.bottom, window.innerHeight)) return;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const paneShift = clamp(box.top - top - margin, -aside.scrollTop, aside.scrollHeight - aside.clientHeight - aside.scrollTop);
  if (paneShift) aside.scrollBy({ top: paneShift, behavior });
  const below = box.bottom - paneShift + margin - window.innerHeight;
  const banner = Math.max(document.querySelector('.banner').getBoundingClientRect().bottom, 0);
  const pageShift = Math.min(below, view3d.top - banner + view3d.height / 3);
  if (pageShift > 0 && !workspace.classList.contains('is-fullscreen')) window.scrollBy({ top: pageShift, behavior });
}

// Marks a view focused by a press rather than by Tab, until the focus leaves it (see style.css).
viewer.addEventListener('pointerdown', () => viewer.classList.add('is-pointed'), true);
viewer.addEventListener('blur', () => viewer.classList.remove('is-pointed'));
let downAt = null;
// A second finger makes it a pinch, not a tap.
viewer.addEventListener('pointerdown', event => { downAt = event.isPrimary ? [event.clientX, event.clientY] : null; });
viewer.addEventListener('pointerup', event => {
  if (!downAt || Math.hypot(event.clientX - downAt[0], event.clientY - downAt[1]) > 6) return;
  const index = pickLayer(event);
  if (index < 0) return;
  selectLayer(index);
  if (state.layer >= 0) showLayerNotes();
});
viewer.addEventListener('pointermove', event => { if (event.pointerType === 'mouse') viewer.classList.toggle('is-hovering', pickLayer(event) >= 0); });

function resize() {
  const width = viewer.clientWidth;
  const height = viewer.clientHeight;
  if (!width || !height) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  // On tall screens widen the field of view so that the scene keeps its width.
  // Elsewhere it leaves room for the largest giants.
  const half = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(half * 1.2, Math.min(half * 1.1 / camera.aspect, 1.1))));
  camera.updateProjectionMatrix();
  const px = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  [cloud, wind, shell, jets].forEach(points => { points.material.uniforms.uPx.value = px; });
  hrDirty = true;
  fateDirty = true;
}
new ResizeObserver(resize).observe(viewer);
new ResizeObserver(() => { hrDirty = true; }).observe($('hr-canvas').parentElement);
new MutationObserver(() => { hrDirty = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// Drawing the 3D view is most of the work, so skip it while the view is scrolled out of sight.
// Playback, the notes and the HR diagram keep going.
let viewerOnScreen = true;
new IntersectionObserver(([entry]) => { viewerOnScreen = entry.isIntersecting; }).observe(viewer);

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  const time = clock.elapsedTime;
  if (state.playing) {
    const end = state.life.stages.length;
    // A stage made of several phases plays for twice as long, so that each phase can be seen.
    const stage = state.life.stages[Math.min(Math.floor(state.position), state.life.stages.length - 1)];
    const seconds = STAGE_SECONDS * (stage.phases && stage.phases.length > 1 ? 2 : 1);
    state.position = Math.min(end, state.position + dt * state.speed / seconds);
    if (state.position >= end) setPlaying(false);
    refresh();
  }
  const st = lifeState(state.life, state.position);
  if (viewerOnScreen) {
    controls.update(dt);
    sky.position.copy(camera.position);
    applyVisuals(st, dt, time);
  }
  if (time - lastReadout > 0.12 || lastReadout === 0) {
    lastReadout = time || 0.001;
    renderReadout(st);
  }
  // While playing, the diagram only needs to keep up roughly ten times a second.
  if (hrDirty && time - lastHR > (state.playing ? 0.1 : 0)) {
    hrDirty = false; lastHR = time; drawHR(st);
    if (!$('data').hidden) drawMiniHR(st);
  }
  if (fateDirty) { fateDirty = false; reserveFate(); }
  if (viewerOnScreen) renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

setSpeed(1);
setMass(1);
reserveFate();
resize();
resetCamera();
view.cloud = 1;
showBigPlay();
$('load-status').hidden = true;
requestAnimationFrame(frame);

// The notes on the model close when you click elsewhere or press Escape.
const modelNote = $('model-note');
document.addEventListener('pointerdown', event => {
  if (modelNote.open && !modelNote.contains(event.target)) modelNote.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && modelNote.open) {
    modelNote.open = false;
    modelNote.querySelector('summary').focus();
  }
});
