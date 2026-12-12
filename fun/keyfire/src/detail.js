// detail.js — how finely the world is faceted. The look stays flat-shaded and faceted;
// full detail just cuts round things into more, smaller facets. Battery saver keeps the
// coarse low-poly shapes. The game rebuilds the stage and the clouds when the setting
// changes (rebuildSceneryDetail in main.js); monsters take it from their next spawn.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export function isDetailed() {
  if (typeof document === 'undefined' || !document.body) return true;
  return !document.body.classList.contains('battery-saver');
}

// Sides for a round shape. Three- and four-sided shapes are deliberate and stay as written.
export function roundSides(sides, coarse = 1.6, fine = 2.6) {
  if (sides <= 4) return sides;
  return Math.round(sides * (isDetailed() ? fine : coarse));
}

// One step more subdivision for polyhedra when detailed.
export function polyDetail(base = 0) {
  return isDetailed() ? base + 1 : base;
}

function hash(a, b, c = 0) {
  const value = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

// Which corners of a shape are the same point: `point` numbers each corner's, `first` is the
// first corner at each. Shapes of one kind are welded alike whatever their size, so each
// kind is worked out once: a stage has over a thousand leaf clumps.
const welds = new Map();

function weldOf(geometry) {
  const { type, parameters, attributes: { position } } = geometry;
  const key = `${type}/${parameters.detail}`;
  if (!welds.has(key)) {
    const bare = new THREE.BufferGeometry();
    bare.setAttribute('position', position);
    const point = Array.from(mergeVertices(bare).index.array);
    const first = [];
    point.forEach((number, corner) => { if (first[number] === undefined) first[number] = corner; });
    welds.set(key, { point, first });
  }
  return welds.get(key);
}

// Nudges each corner of a subdivided polyhedron in or out a little, so a finer leaf clump
// or rock stays lumpy and hand-made instead of turning into a smooth ball. Shared corners
// move together, so no cracks open.
export function roughen(geometry, amount = 0.12, seed = 1) {
  if (!isDetailed()) return geometry;
  const { point, first } = weldOf(geometry);
  const source = geometry.attributes.position.array;
  const scales = first.map((corner, index) => 1 + (hash(index, seed, 3) - 0.5) * 2 * amount);
  const positions = new Float32Array(point.length * 3);
  point.forEach((number, corner) => {
    for (let axis = 0; axis < 3; axis += 1) positions[corner * 3 + axis] = source[first[number] * 3 + axis] * scales[number];
  });
  const faceted = new THREE.BufferGeometry();
  faceted.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  faceted.computeVertexNormals();
  return faceted;
}
