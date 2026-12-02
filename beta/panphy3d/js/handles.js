/* PanPhy3D drag handles: arrows and rings drawn over the scene at a constant screen size.
   Lengths below are CSS pixels; each handle is scaled every frame to keep them. */
import * as THREE from 'three';

const ARROW = { gap: 14, shaft: 46, head: 20, shaftRadius: 2.4, headRadius: 8.5, dot: 5 };
const RING = { radius: 74, tube: 2.6 };
const UP = new THREE.Vector3(0, 1, 0);
const OUT = new THREE.Vector3(0, 0, 1);

export const AXIS_COLORS = { x: '#E5484D', y: '#2FA36B', z: '#3B82F6' };

function material(color) {
  return new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true });
}

function arrowObject(color, withDot) {
  const group = new THREE.Group();
  const paint = material(color);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(ARROW.shaftRadius, ARROW.shaftRadius, ARROW.shaft, 12), paint);
  shaft.position.y = ARROW.gap + ARROW.shaft / 2;
  const head = new THREE.Mesh(new THREE.ConeGeometry(ARROW.headRadius, ARROW.head, 20), paint);
  head.position.y = ARROW.gap + ARROW.shaft + ARROW.head / 2;
  group.add(shaft, head);
  if (withDot) group.add(new THREE.Mesh(new THREE.SphereGeometry(ARROW.dot, 16, 12), paint));
  return group;
}

function ringObject(color) {
  return new THREE.Mesh(new THREE.TorusGeometry(RING.radius, RING.tube, 8, 96), material(color));
}

export function createHandles(view) {
  const root = new THREE.Group();
  view.overlay.add(root);
  let items = [];
  let activeId = null;

  // items: [{ id, kind: 'arrow' | 'ring', origin: Vector3, dir: Vector3, color, dot }]
  function set(list) {
    for (const item of items) {
      root.remove(item.object);
      item.object.traverse((child) => { if (child.geometry) child.geometry.dispose(); });
    }
    items = list.map((item) => {
      const object = item.kind === 'ring' ? ringObject(item.color) : arrowObject(item.color, item.dot);
      object.quaternion.setFromUnitVectors(item.kind === 'ring' ? OUT : UP, item.dir);
      root.add(object);
      return { ...item, object };
    });
    view.invalidate();
  }

  // While one handle is dragged the others hide.
  function setActive(id) {
    activeId = id;
    view.invalidate();
  }

  view.onBeforeRender(() => {
    for (const item of items) {
      item.object.visible = activeId == null || activeId === item.id;
      item.object.position.copy(item.origin);
      item.object.scale.setScalar(view.wpp(item.origin));
    }
  });

  function distanceToPath(x, y, points) {
    let best = Infinity;
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i];
      const b = points[i + 1];
      if (a.behind || b.behind) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2)) : 0;
      best = Math.min(best, Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)));
    }
    return best;
  }

  // The handle under (x, y), with a wider reach for fingers.
  function pick(x, y, touch) {
    let best = null;
    for (const item of items) {
      const scale = view.wpp(item.origin);
      let distance;
      let reach;
      if (item.kind === 'ring') {
        const side = Math.abs(item.dir.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
        const u = new THREE.Vector3().crossVectors(item.dir, side).normalize();
        const v = new THREE.Vector3().crossVectors(item.dir, u);
        const points = [];
        for (let i = 0; i <= 48; i++) {
          const angle = (i / 48) * 2 * Math.PI;
          points.push(view.toScreen(item.origin.clone().addScaledVector(u, Math.cos(angle) * RING.radius * scale).addScaledVector(v, Math.sin(angle) * RING.radius * scale)));
        }
        distance = distanceToPath(x, y, points);
        reach = touch ? 20 : 9;
      } else {
        const from = view.toScreen(item.origin.clone().addScaledVector(item.dir, ARROW.gap * scale));
        const to = view.toScreen(item.origin.clone().addScaledVector(item.dir, (ARROW.gap + ARROW.shaft + ARROW.head) * scale));
        distance = distanceToPath(x, y, [from, to]) - 3; // arrows win a tie with a ring
        reach = touch ? 24 : 12;
      }
      if (distance <= reach && (!best || distance < best.distance)) best = { item, distance };
    }
    return best ? best.item : null;
  }

  // The screen position of a handle's tip, for its value label.
  function tip(item) {
    const reach = item.kind === 'ring' ? RING.radius : ARROW.gap + ARROW.shaft + ARROW.head + 10;
    const along = item.kind === 'ring' ? new THREE.Vector3().setFromMatrixColumn(view.camera.matrixWorld, 1) : item.dir;
    return view.toScreen(item.origin.clone().addScaledVector(along, reach * view.wpp(item.origin)));
  }

  return { set, setActive, pick, tip, items: () => items };
}

// How far along the line (origin, dir) the pointer ray comes closest, or null when the line
// points straight at the viewer.
export function axisParam(ray, origin, dir) {
  const w = new THREE.Vector3().subVectors(origin, ray.origin);
  const b = dir.dot(ray.direction);
  const denom = 1 - b * b;
  if (denom < 1e-4) return null;
  return (b * ray.direction.dot(w) - dir.dot(w)) / denom;
}
