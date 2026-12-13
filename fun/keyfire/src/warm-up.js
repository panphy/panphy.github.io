// warm-up.js — what can be made ready behind the loading screen, so that nothing has to be
// the first time it comes into view. A graphics program is built at the first drawing of a
// material that needs it, which stalls that frame. So one tiny copy of every monster, boss,
// storyteller and scenery material is drawn once, along with whatever waits hidden in the
// scene (rain, snow, the mine cart), under the game's own lights and passes.
import * as THREE from 'three';
import { CHAPTERS } from './chapters.js?v=50';
import { createStageKit } from './stage-kits.js?v=50';
import { DRESSING_MATERIALS } from './stage-dressing.js?v=50';

// A program also depends on what a shape carries: colours with or without alpha, and
// normals, which the one see-through kind (the aurora) goes without.
function swatch(material) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  if (material.vertexColors) {
    const width = material.transparent ? 4 : 3;
    if (material.transparent) geometry.deleteAttribute('normal');
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(24 * width).fill(0.5), width));
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// `models` are the game's own. The materials are never disposed, which keeps their programs.
export function createUnderstudies(models) {
  const group = new THREE.Group();
  // In view and within the shadows' reach, but under the ground and too small to see.
  group.position.set(0, -1.2, -10);
  group.scale.setScalar(0.001);
  const scenery = CHAPTERS.flatMap((chapter) => Object.values(createStageKit(chapter.kit).materials()));
  group.add(...models, ...[...scenery, ...DRESSING_MATERIALS].map(swatch));
  return group;
}

export function dismissUnderstudies(group) {
  group.removeFromParent();
  group.traverse((child) => { if (child.geometry) child.geometry.dispose(); });
}
