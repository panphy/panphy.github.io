// Whatever stands between you and the truck opens up: a soft round window, only as wide as the truck needs.
// What the truck is standing on never opens: it is below the truck, so it can't be in the way.
import * as THREE from 'three/webgpu';
import { uniform, positionWorld, cameraPosition, length, dot, smoothstep, float, fract, min, screenCoordinate, vec2, bool } from 'three/tsl';
export const truckAt = uniform(new THREE.Vector3()), truckUp = uniform(new THREE.Vector3(0, 1, 0)), solidK = uniform(0), thinK = uniform(1);
const windowIn = k => { const d = truckAt.sub(cameraPosition), L = length(d), ax = d.div(L), v = positionWorld.sub(cameraPosition), t = dot(v, ax), r = length(v.sub(ax.mul(t))), R = t.div(L).mul(.40).add(.015), a = smoothstep(R, R.mul(.70), r).mul(smoothstep(L.sub(.20), L.sub(.40), t)).mul(k).mul(smoothstep(.0, .04, min(dot(positionWorld.sub(truckAt), truckUp), positionWorld.y.sub(truckAt.y)))); const n = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(.06711056, .00583715))))); return a.lessThan(n.mul(.96).add(.02)); };
/** Give every thing on the map that window, except the ground and the truck. Shadows stay whole. */
export function openUp(scene, skip) {
  const seen = new Set(); scene.traverse(o => { if (!o.isMesh || o.name === 'ground' || o.name === 'far') return; for (let p = o; p; p = p.parent) if (skip.includes(p)) return; if (/Plane/.test(o.geometry.type) && !o.isInstancedMesh && (o.geometry.parameters?.width || 0) > 6) return; const solid = o.name === 'rock'; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m.isNodeMaterial || m.userData.low || seen.has(m)) continue; /* a mown lawn hides nothing, and a surface with no holes in it is quicker to draw */ seen.add(m); const w = windowIn(solid ? solidK : thinK); m.maskShadowNode = m.maskNode || bool(true); m.maskNode = m.maskNode ? m.maskNode.and(w) : w; } });
}
