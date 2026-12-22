// lighting.js — the light and air of each place, over its palette in chapters.js: the key
// light and fill, the sky, the haze and ground mist, and the monsters' own brightness.
//
// Nothing here adds a light. The haze lives in three.js's fog shader, so everything that
// fogs takes it at every quality level. It and the monsters' fill are off except while the
// game's own frame renders (setLightingActive), so the ending film keeps its own look.
import * as THREE from 'three';

// fogColor is the haze; glow tints it toward the moon or sun. bgColor and skyTop are the
// sky above the horizon. `ember` scales the light by the player, which fills faces.
const LOOKS = {
  spring: {
    sunColor: 0xffd9a0, sunIntensity: 2.7, hemiSky: 0xb8dcec, hemiGround: 0x8f9450, hemiIntensity: 0.75,
    rim: 0xffdf9c, rimIntensity: 1.2, environment: 0.5, ember: 6,
    horizon: 0xffdfa0, bgColor: 0x8fd0d4, skyTop: 0x2f86a8, fogColor: 0xa9cfc4, glow: 0xffd992,
    density: 0.0036, mist: 0.06, rays: 0.22, nebula: 0, cloud: 0xfff0d8, cloudGlow: 0x6f6a78,
  },
  summer: {
    sunColor: 0xc4d6ff, sunIntensity: 2.5, hemiSky: 0xa4bcf0, hemiGround: 0x5c6088, hemiIntensity: 1.5,
    rim: 0xbcd4ff, rimIntensity: 1.5, environment: 1.2, ember: 9,
    horizon: 0x4a72ac, bgColor: 0x27427c, skyTop: 0x0a1434, fogColor: 0x2c4a80, glow: 0x8fb4e8,
    density: 0.009, mist: 0.36, rays: 0.42, nebula: 0, cloud: 0x4f6ca0, cloudGlow: 0x141d3a,
  },
  autumn: {
    sunColor: 0xffb878, sunIntensity: 2.5, hemiSky: 0xb8b4dc, hemiGround: 0x7e6258, hemiIntensity: 0.85,
    rim: 0xffc890, rimIntensity: 1.2, environment: 0.5, ember: 6,
    horizon: 0xffb25c, bgColor: 0xd88468, skyTop: 0x57407e, fogColor: 0xa8788a, glow: 0xffb45e,
    density: 0.0065, mist: 0.12, rays: 0.6, nebula: 0, cloud: 0xf0b8a0, cloudGlow: 0x6a4658,
  },
  winter: {
    sunColor: 0xfff0e2, sunIntensity: 1.9, hemiSky: 0xe0eaf8, hemiGround: 0xa8b8d0, hemiIntensity: 1.3,
    rim: 0xffe0cc, rimIntensity: 0.9, environment: 0.4, ember: 6,
    horizon: 0xf2c4b4, bgColor: 0x86a4d0, skyTop: 0x22335e, fogColor: 0x9db6da, glow: 0xf4c4ac,
    density: 0.0065, mist: 0.18, rays: 0.4, nebula: 0, cloud: 0xd8c8d8, cloudGlow: 0x4a5078,
  },
  final: {
    sunColor: 0xe6dcff, sunIntensity: 2.5, hemiSky: 0xb0a6f0, hemiGround: 0x5a3c80, hemiIntensity: 1.6,
    rim: 0x80e8ff, rimIntensity: 1.4, environment: 0.8, ember: 9,
    horizon: 0x1c4a70, bgColor: 0x10204c, skyTop: 0x03061a, fogColor: 0x1a4468, glow: 0x5a94c8,
    density: 0.011, mist: 0.16, rays: 0.25, nebula: 1, cloud: 0xf0f2f8, cloudGlow: 0x6a6670,
  },
  mine: {
    sunColor: 0xffb878, sunIntensity: 2.4, hemiSky: 0xf2dcd0, hemiGround: 0x9c8290, hemiIntensity: 1.95,
    rim: 0xffb060, rimIntensity: 1.1, environment: 1, ember: 9,
    horizon: 0x705860, bgColor: 0x4a3a44, skyTop: 0x2a2220, fogColor: 0x544050, glow: 0x7a5232,
    density: 0.007, mist: 0.1, rays: 0, nebula: 0, cloud: 0xf0f2f8, cloudGlow: 0x6a6670,
  },
};
// The plain fog still closes the far end of the view, where the stage's scenery stops.
const FAR_FOG = { near: 88, far: 116 };
const FACE_LIGHT = new THREE.Color(0xfff0e0);
const FACE_LIGHT_SHARE = 0.6;
// With the moon down, the sky's own light makes up some of what it gave.
const MOONLESS_FILL = 0.5;

const litPalettes = new Map();

// A chapter's palette with this place's light laid over it.
export function litPalette(palette) {
  if (!litPalettes.has(palette)) {
    const { ember, ...look } = LOOKS[palette.name];
    litPalettes.set(palette, {
      ...palette, ...look, fogNear: FAR_FOG.near, fogFar: FAR_FOG.far,
      emberColor: new THREE.Color(palette.emberColor).lerp(FACE_LIGHT, FACE_LIGHT_SHARE).getHex(),
      emberIntensity: palette.emberIntensity * ember,
    });
  }
  return litPalettes.get(palette);
}

// What the place's light is now; main.js fades it along with the season.
const COLOURS = ['rim', 'horizon', 'glow', 'cloud', 'cloudGlow'];
const NUMBERS = ['rimIntensity', 'environment', 'density', 'mist', 'rays', 'nebula'];

export function createLook(lit) {
  const look = { name: lit.name, skyGlow: lit.indoor ? 0 : 1 };
  for (const key of COLOURS) look[key] = new THREE.Color(lit[key]);
  for (const key of NUMBERS) look[key] = lit[key];
  return look;
}

export function copyLook(look) {
  const copy = { ...look };
  for (const key of COLOURS) copy[key] = look[key].clone();
  return copy;
}

export function lerpLook(out, from, to, t) {
  for (const key of COLOURS) out[key].lerpColors(from[key], to[key], t);
  for (const key of [...NUMBERS, 'skyGlow']) out[key] = THREE.MathUtils.lerp(from[key], to[key], t);
  out.name = to.name;
}

export const moonlessFill = (moonStrength) => 1 + MOONLESS_FILL * (1 - moonStrength);

// ── Shared uniforms ────────────────────────────────────────────────────────

// three.js clones a built-in material's uniforms for each material. These clone to
// themselves, so one write reaches every material.
function sharedVector() {
  const vector = new THREE.Vector4();
  vector.clone = () => vector;
  return vector;
}
const hazeAir = sharedVector(); // density, mist, time, on or off
const hazeGlow = sharedVector(); // colour, strength
const hazeSun = sharedVector(); // direction
const hazePlace = sharedVector().set(0, 0, 1, 0); // where the player stands on the route, and the cos and sin of their heading
const heroLight = { value: new THREE.Vector4() }; // edge colour, strength
const heroFill = { value: 0 };
const wind = { value: 0 };
const HERO_FILL = 0.5;
const HERO_EDGE = 0.2;
const WHITE = new THREE.Color(0xffffff);
const edgeColour = new THREE.Color();

const SHARED = { uHazeAir: hazeAir, uHazeGlow: hazeGlow, uHazeSun: hazeSun, uHazePlace: hazePlace };
for (const name of ['basic', 'lambert', 'standard', 'physical', 'phong', 'points', 'dashed', 'sprite']) {
  for (const [key, value] of Object.entries(SHARED)) THREE.ShaderLib[name].uniforms[key] = { value };
}

THREE.ShaderChunk.fog_pars_vertex = `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vHazeRay;
#endif`;
// The view matrix is a rotation and a shift, so its transpose turns the ray back to the world.
THREE.ShaderChunk.fog_vertex = `
#ifdef USE_FOG
  vFogDepth = -mvPosition.z;
  vHazeRay = transpose(mat3(viewMatrix)) * mvPosition.xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vHazeRay;
  uniform float fogNear;
  uniform float fogFar;
  uniform vec4 uHazeAir;
  uniform vec4 uHazeGlow;
  uniform vec4 uHazeSun;
  uniform vec4 uHazePlace;
  float hazeHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hazeNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hazeHash(i), hazeHash(i + vec2(1.0, 0.0)), f.x),
      mix(hazeHash(i + vec2(0.0, 1.0)), hazeHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
#endif`;
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  vec3 fogAir = fogColor;
  if (uHazeAir.w > 0.5) {
    float hazeDist = length(vHazeRay);
    float hazeFar = max(hazeDist - 17.0, 0.0) * uHazeAir.x;
    float haze = 1.0 - exp(-hazeFar - pow(hazeFar * 0.75, 3.0));
    // Ground mist pools low, drifts, and leaves the fighting ground clear.
    vec3 hazeAt = cameraPosition + vHazeRay;
    float hazeLow = exp(-max(hazeAt.y + 0.1, 0.0) * 0.5) * smoothstep(13.0, 42.0, hazeDist) * uHazeAir.y;
    if (hazeLow > 0.004) {
      // The banks of mist lie on the land, so they pass by as the player moves.
      vec2 bank = uHazePlace.xy + vec2(hazeAt.x * uHazePlace.z + hazeAt.z * uHazePlace.w, hazeAt.z * uHazePlace.z - hazeAt.x * uHazePlace.w);
      float drift = hazeNoise(bank * 0.11 + uHazeAir.z * vec2(0.12, 0.05)) * 0.65
        + hazeNoise(bank * 0.27 - uHazeAir.z * 0.1) * 0.35;
      haze = 1.0 - (1.0 - haze) * (1.0 - min(hazeLow * (0.35 + 1.3 * drift), 0.85));
    }
    #ifdef HERO_HAZE
      haze *= HERO_HAZE;
    #endif
    fogFactor = max(fogFactor, haze);
    float toSun = max(dot(vHazeRay / hazeDist, uHazeSun.xyz), 0.0);
    fogAir = mix(fogAir, uHazeGlow.rgb, pow(toSun, 6.0) * 0.7 * uHazeGlow.w);
  }
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogAir, fogFactor);
#endif`;

// Called once a frame. `moonShare` is how much of the moon is up, 0 to 1.
export function updateLighting(look, seconds, moonDirection, moonShare) {
  hazeAir.set(look.density, look.mist, seconds % 3600, hazeAir.w);
  hazeGlow.set(look.glow.r, look.glow.g, look.glow.b, look.skyGlow * moonShare);
  hazeSun.set(moonDirection.x, moonDirection.y, moonDirection.z, 0);
  edgeColour.copy(look.rim).lerp(WHITE, 0.35);
  heroLight.value.set(edgeColour.r, edgeColour.g, edgeColour.b, HERO_EDGE);
  wind.value = seconds % 3600;
}

export function placeHaze({ x, z, yaw }) {
  hazePlace.set(x, z, Math.cos(yaw), Math.sin(yaw));
}

export function setLightingActive(on) {
  hazeAir.w = on ? 1 : 0;
  heroFill.value = on ? HERO_FILL : 0;
}

// ── Materials ──────────────────────────────────────────────────────────────

// Monsters stand with the light behind them, so their material adds a soft fill from the
// player's side and a bright edge. They also cut through most of the haze.
export function makeHero(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHeroFill = heroFill;
    shader.uniforms.uHeroLight = heroLight;
    shader.fragmentShader = `#define HERO_HAZE 0.3\nuniform float uHeroFill;\nuniform vec4 uHeroLight;\n${shader.fragmentShader}`.replace('#include <opaque_fragment>', `
      if (uHeroFill > 0.0) {
        vec3 heroEye = normalize(vViewPosition);
        float heroFacing = clamp(dot(normal, normalize(vViewPosition + vec3(-2.0, 5.0, 0.0))), 0.0, 1.0);
        // Dark bodies need it most; pale ones would lose their shape.
        float heroDark = 1.0 - 0.85 * smoothstep(0.1, 0.55, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));
        outgoingLight += (diffuseColor.rgb + 0.012 * uHeroLight.rgb) * uHeroFill * heroDark * (0.3 + 0.7 * heroFacing);
        outgoingLight += uHeroLight.rgb * uHeroLight.a * heroDark * pow(1.0 - clamp(dot(normal, heroEye), 0.0, 1.0), 3.0);
      }
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'keyfire-hero';
  return material;
}

// Leaves sway gently, more the higher they are.
export function makeSway(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = `uniform float uWind;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float swayLift = smoothstep(1.0, 5.0, position.y);
      transformed.x += sin(uWind * 1.3 + position.x * 0.35 + position.z * 0.3) * 0.16 * swayLift;
      transformed.z += cos(uWind + position.x * 0.25 + position.z * 0.4) * 0.12 * swayLift;`);
  };
  material.customProgramCacheKey = () => 'keyfire-sway';
  return material;
}
