// sky-layers.js — what lies behind what in the sky. Everything up there hangs nearer the
// camera than the far land it should be behind, so its depth is squeezed into a thin band
// at the back of the depth range: all scenery nearer than about 107 units covers it. The
// band is cut into layers, so the order between them does not rest on where things hang.
//
// From the front: clouds and balloons, the skyline (hills, peaks, the castle), what is in
// the heavens (moon, planets, constellations), the aurora, the stars. Within a layer, things
// keep their order by distance: a flat depth made the overlapping puffs of a cloud flicker.
const LAYERS = {
  //            depth (NDC z) of the layer's front and back, and the distances they stand for
  clouds: { front: 0.9998, back: 0.999848, from: 30, to: 100 },
  skyline: { front: 0.99985, back: 0.999908, from: 30, to: 125 },
  meteors: { front: 0.99991, back: 0.99991 },
  heavens: { front: 0.999912, back: 0.999968, from: 30, to: 125 },
  aurora: { front: 0.999972, back: 0.999972 },
  stars: { front: 0.99998, back: 0.99998 },
};

// See-through things are drawn after solid ones, in this order: what is further back first.
export const SKY_ORDER = { stars: -999, aurora: -998, moon: -997, meteors: -996 };

// GLSL for a vertex shader, after gl_Position is set. `distance` is how far off the corner is.
export function skyDepth(name, distance = '0.0') {
  const { front, back, from = 0, to = 1 } = LAYERS[name];
  return `gl_Position.z = gl_Position.w * (${front.toFixed(7)} + clamp((${distance} - ${from.toFixed(1)}) / ${(to - from).toFixed(1)}, 0.0, 1.0) * ${(back - front).toFixed(7)});`;
}

export function keepInSky(material, name) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n  ${skyDepth(name, '-mvPosition.z')}`);
  };
  material.customProgramCacheKey = () => `keyfire-sky-${name}`;
  return material;
}

// GLSL: 1 where a depth-buffer value is open sky, which light comes through. Clouds let it
// through as well; the skyline does not.
const inBuffer = (z) => (z * 0.5 + 0.5).toFixed(7);
export const OPEN_SKY = `
    float openSky(float depth) {
      return step(${inBuffer(LAYERS.clouds.front - 0.00001)}, depth) - step(${inBuffer(LAYERS.skyline.front - 0.000001)}, depth) + step(${inBuffer(LAYERS.skyline.back + 0.000001)}, depth);
    }`;
