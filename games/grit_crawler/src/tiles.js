// Plants, stones and grass come from the maps as one great heap of each kind. Here every heap is cut into squares,
// so that what is behind the camera is left out, and what is near is drawn first and hides what is behind it.
import * as THREE from 'three/webgpu';
/** Small plants are on a layer of their own: the pass that finds the dark corners between things does not need them. */
export const LEAFY = 1;
const M = new THREE.Matrix4();
/** The same shape with everything finer than a cell melted together: its corners fall into cells, and a triangle that ends up in one or two of them is gone. Corners from different parts of the picture stay apart. */
export function melt(g, cell) {
  const A = Object.entries(g.attributes).filter(([, q]) => !q.isInstancedBufferAttribute), P = g.attributes.position, U = g.attributes.uv, T = g.attributes.part, at = new Map(), of = new Int32Array(P.count), first = [], N = [];
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)},${U ? Math.round(U.getX(i) * 14) + '/' + Math.round(U.getY(i) * 14) : ''},${T ? Math.round(T.getX(i) * 3) + '/' + Math.round(T.getY(i) * 3) : ''}`; let n = at.get(k); if (n === undefined) { at.set(k, n = first.length); first.push(i); N.push([0, 0, 0, 0]); } of[i] = n; const s = N[n]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3]++; }
  const ix = [], seen = new Set(), I = g.index, count = I ? I.count : P.count, c = i => of[I ? I.getX(i) : i]; for (let i = 0; i < count; i += 3) { const a = c(i), b = c(i + 1), d = c(i + 2); if (a === b || b === d || a === d) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); ix.push(a, b, d); }
  const out = new THREE.BufferGeometry(); for (const [n, q] of A) { const w = q.itemSize, v = new Float32Array(first.length * w), get = ['getX', 'getY', 'getZ', 'getW']; first.forEach((i, k) => { for (let j = 0; j < w; j++) v[k * w + j] = n === 'position' ? N[k][j] / N[k][3] : q[get[j]](i); }); out.setAttribute(n, new THREE.BufferAttribute(v, w)); } out.setIndex(ix); return out;
}
/** size: how wide a square is. least: a heap smaller than this stays whole. Call it before anything that moves is in the scene. */
export function tiles(scene, size = 3, least = 40) {
  const heaps = [], lawn = [], pairs = []; scene.traverse(o => { if (o.isDirectionalLight) o.shadow.camera.layers.enable(LEAFY); if (o.name === 'ground') o.renderOrder = 1; /* last of the solid things: most of it is under something */ else if (o.isInstancedMesh && !o.userData.cull && !o.userData.whole && o.count >= (o.name === 'rock' ? 8 : least)) heaps.push(o); });
  for (const o of heaps) {
    const by = new Map(), a = o.instanceMatrix.array, wide = o.name === 'rock' ? size * 1.4 : size; for (let i = 0; i < o.count; i++) { const k = Math.floor(a[i * 16 + 12] / wide) * 1000 + Math.floor(a[i * 16 + 14] / wide); let l = by.get(k); if (!l) by.set(k, l = []); l.push(i); }
    const own = Object.entries(o.geometry.attributes).filter(([, q]) => q.isInstancedBufferAttribute);
    // plants of many small parts have a plainer shape for when they are far off
    const each = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; let far = null; if (o.name !== 'rock' && each > 100) { let k = 0; for (let i = 0; i < o.count; i++) k += Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]); far = melt(o.geometry, .0075 / (k / o.count)); if (far.index.count / 3 > each * .7) far = null; }
    for (const ids of by.values()) {
      if (o.material.userData.low) ids.sort((p, q) => (p * 7919) % 1009 - (q * 7919) % 1009); // in no order, so that fewer of them are thinner and not a smaller patch
      const mine = own.map(([n, q]) => [n, new THREE.InstancedBufferAttribute(Float32Array.from({ length: ids.length * q.itemSize }, (_, i) => q.array[ids[i / q.itemSize | 0] * q.itemSize + i % q.itemSize]), q.itemSize)]), shape = g => { if (!own.length) return g; const c = new THREE.BufferGeometry(); c.setIndex(g.index); for (const [n, q] of Object.entries(g.attributes)) if (!q.isInstancedBufferAttribute) c.setAttribute(n, q); for (const [n, q] of mine) c.setAttribute(n, q); return c; };
      let x = 0, y = 0, z = 0; for (const i of ids) { x += a[i * 16 + 12]; y += a[i * 16 + 13]; z += a[i * 16 + 14]; } x /= ids.length; y /= ids.length; z /= ids.length;
      const t = new THREE.InstancedMesh(shape(o.geometry), o.material, ids.length); ids.forEach((i, k) => { M.fromArray(a, i * 16); M.elements[12] -= x; M.elements[13] -= y; M.elements[14] -= z; t.setMatrixAt(k, M); if (o.instanceColor) { t.instanceColor ||= new THREE.InstancedBufferAttribute(new Float32Array(ids.length * 3), 3); t.instanceColor.array.set(o.instanceColor.array.subarray(i * 3, i * 3 + 3), k * 3); } });
      const place = t => { t.position.set(x, y, z); t.updateMatrixWorld(); t.castShadow = o.castShadow; t.receiveShadow = o.receiveShadow; t.renderOrder = o.renderOrder; t.name = o.name; t.frustumCulled = false; t.userData.cull = 1; if (o.name !== 'rock') t.layers.set(LEAFY); o.parent.add(t); }; place(t); if (far) { const f = new THREE.InstancedMesh(shape(far), o.material, ids.length); f.instanceMatrix = t.instanceMatrix; f.instanceColor = t.instanceColor; place(f); pairs.push([t, f]); } if (o.material.userData.low) { t.userData.most = ids.length; lawn.push(t); }
    }
    o.removeFromParent(); o.dispose();
  }
  /** What is finer than a dot on the screen is only slow: far plants take their plain shape, and mown grass thins out. */
  return p => { for (const [t, f] of pairs) { const d = Math.hypot(t.position.x - p.x, t.position.z - p.z) - size * .7, on = t.visible ? d < 3.4 : d < 3.1; t.visible = on; f.visible = !on; } for (const t of lawn) { const d = Math.hypot(t.position.x - p.x, t.position.z - p.z) - size * .7, k = Math.min(1, Math.max(.3, 1.35 - d * .22)); t.count = Math.round(t.userData.most * k); } };
}
