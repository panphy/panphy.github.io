/* PanPhy3D drag handles: arrows, turning arcs and knobs drawn over the scene at a constant screen size.
   Lengths below are CSS pixels; each handle is scaled every frame to keep them. */
import * as THREE from 'three';

const ARROW = { gap: 12, shaft: 37, head: 15, shaftRadius: 1.8, headRadius: 6.5, dot: 4 };
// A turning handle is a curved double arrow with a knob, outside the tips of two of the arrows.
// While it is dragged it shows as the whole ring.
const TURN = { radius: 72, tube: 1.8, from: 24, to: 66, knob: 7, head: 10, headRadius: 4.5 };
const KNOB = 8; // a knob on its own, such as the dome's top
const CROWD = 20; // knobs on a drawing's outline are hidden where they would be nearer than this
const PIVOT = 3; // the ball at the middle of the move arrows
const RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

export const AXIS_COLORS = { x: '#E5484D', y: '#2FA36B', z: '#3B82F6' };

// One material for each color, kept for good: handles are made anew whenever the selection
// changes, and a material thrown away with them took its shader along, which the browser then
// compiled again for the next ones, in the middle of a drag where a handle came or went.
const paints = new Map();
function material(color) {
  if (!paints.has(color)) paints.set(color, new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide }));
  return paints.get(color);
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

// A knob with a pale rim, so it shows on an object of any color; a hollow one is pale with a
// colored rim.
function knobObject(color, radius = KNOB, hollow = false) {
  const group = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.SphereGeometry(radius + (radius < KNOB ? 1.25 : 2), 20, 14), material(hollow ? color : '#FFFFFF'));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), material(hollow ? '#FFFFFF' : color));
  knob.renderOrder = 1;
  group.add(rim, knob);
  return group;
}

// A slim double arrow along its axis (its y axis) about a small dot: something slides that way,
// as the section's frame does. SLIDE_LENGTH is the reach of each arrow's tip from the dot, in pixels.
const SLIDE = { dot: 2.6, gap: 5.6, shaft: 14, shaftRadius: 1.1, head: 9, headRadius: 3.8 };
export const SLIDE_LENGTH = SLIDE.gap + SLIDE.shaft + SLIDE.head;
// Which of the corners of a plane a grip sits on: the one nearest the eye, so it stays on the
// side toward the viewer as the view turns. It stays on the corner it was on (index current)
// where that corner is as near as the nearest, as when the eye is level with the middle.
export function nearestCorner(corners, eye, current = -1) {
  const far = corners.map((p) => p.distanceTo(eye));
  const best = far.indexOf(Math.min(...far));
  return current >= 0 && current < corners.length && far[current] - far[best] <= 1e-6 * far[best] ? current : best;
}

export function slideObject(color) {
  const group = new THREE.Group();
  const paint = material(color);
  for (const side of [1, -1]) {
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(SLIDE.shaftRadius, SLIDE.shaftRadius, SLIDE.shaft, 12), paint);
    shaft.position.y = SLIDE.gap + SLIDE.shaft / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(SLIDE.headRadius, SLIDE.head, 20), paint);
    head.position.y = SLIDE.gap + SLIDE.shaft + SLIDE.head / 2;
    arrow.add(shaft, head);
    if (side < 0) arrow.rotation.z = Math.PI;
    group.add(arrow);
  }
  group.add(new THREE.Mesh(new THREE.SphereGeometry(SLIDE.dot, 16, 12), paint));
  return group;
}

// The ball where the move arrows start: it marks the middle they turn about. It is not a handle
// of its own: a drag on it slides the object, as a drag on the object does (see onPivot).
function pivotObject() {
  const group = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.SphereGeometry(PIVOT + 1, 16, 12), material('#2B303B'));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(PIVOT, 16, 12), material('#D5DAE3'));
  ball.renderOrder = 1;
  group.add(rim, ball);
  return group;
}

// Drawn in its own xy plane: the arc runs from its x axis toward its y axis.
function turnObject(color) {
  const paint = material(color);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(TURN.radius, TURN.tube, 8, 24, (TURN.to - TURN.from) * RAD), paint);
  arc.rotation.z = TURN.from * RAD;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(TURN.knob, 16, 12), paint);
  knob.position.set(TURN.radius * Math.SQRT1_2, TURN.radius * Math.SQRT1_2, 0);
  // An arrowhead at each end of the arc, pointing on round the circle.
  const heads = [[TURN.from, -1], [TURN.to, 1]].map(([angle, way]) => {
    const head = new THREE.Mesh(new THREE.ConeGeometry(TURN.headRadius, TURN.head, 16), paint);
    const tip = (angle + (way * (TURN.head / 2) * 180) / (Math.PI * TURN.radius)) * RAD;
    head.position.set(TURN.radius * Math.cos(tip), TURN.radius * Math.sin(tip), 0);
    head.rotation.z = tip + (way > 0 ? 0 : Math.PI);
    return head;
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(TURN.radius, TURN.tube, 8, 96), paint);
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;
  group.add(arc, knob, ...heads, ring);
  group.userData = { idle: [arc, knob, ...heads], ring };
  return group;
}

export function createHandles(view) {
  const root = new THREE.Group();
  view.overlay.add(root);
  let items = [];
  let activeId = null;

  // items: [{ id, kind: 'arrow', origin, dir, color, dot }] or
  //        [{ id, kind: 'turn', origin, dir: the axis, u, v: the two directions across it, color }] or
  //        [{ id, kind: 'pivot', origin }] (a ball that marks the middle, not a handle) or
  //        [{ id, kind: 'knob', origin, color, radius, hollow, crowd }], where crowd says that it
  //        is hidden while it is too near one before it in the list to tell them apart, or
  //        [{ id, kind: 'slide', origins, dir, color }]: a slim double arrow along dir, on whichever
  //        of the origins (the corners of a plane that slides) is nearest the viewer
  function set(list) {
    const same = (item, next) => item.id === next.id && item.kind === next.kind && item.color === next.color && Boolean(item.dot) === Boolean(next.dot)
      && item.radius === next.radius && Boolean(item.hollow) === Boolean(next.hollow);
    // A drag sets the same handles again on every pointer event: they are kept and only moved.
    const kept = list.length === items.length && items.every((item, i) => same(item, list[i]));
    if (!kept) {
      for (const item of items) {
        root.remove(item.object);
        item.object.traverse((child) => {
          if (child.geometry) child.geometry.dispose();
        });
      }
    }
    items = list.map((item, i) => {
      const object = kept ? items[i].object : item.kind === 'slide' ? slideObject(item.color) : item.kind === 'turn' ? turnObject(item.color) : item.kind === 'knob' ? knobObject(item.color, item.radius, item.hollow) : item.kind === 'pivot' ? pivotObject() : arrowObject(item.color, item.dot);
      if (item.kind === 'slide') placeSlide(item);
      if (item.kind === 'arrow' || item.kind === 'slide') object.quaternion.setFromUnitVectors(UP, item.dir);
      if (!kept) root.add(object);
      return { ...item, object };
    });
    crowd();
    view.invalidate();
  }

  // Which of the knobs that crowd are hidden: those too near one that is shown, on the screen.
  function crowd() {
    const shown = [];
    for (const item of items) {
      item.hidden = false;
      if (!item.crowd) continue;
      const at = view.toScreen(item.origin);
      item.hidden = at.behind || shown.some((other) => Math.hypot(other.x - at.x, other.y - at.y) < CROWD);
      if (!item.hidden) shown.push(at);
    }
  }

  const slideCorner = new Map(); // grip id -> the corner it is on, kept as the handles are set again
  function placeSlide(item) {
    const corner = nearestCorner(item.origins, view.camera.position, slideCorner.has(item.id) ? slideCorner.get(item.id) : -1);
    slideCorner.set(item.id, corner);
    item.origin = item.origins[corner];
  }

  // While one handle is dragged the others hide.
  function setActive(id) {
    activeId = id;
    view.invalidate();
  }

  // The quarter a turning arc sits in: the one facing the viewer, so it is never behind the object.
  function quarter(item) {
    const toEye = new THREE.Vector3().subVectors(view.camera.position, item.origin);
    return [item.u, item.v].map((side) => side.clone().multiplyScalar(toEye.dot(side) < 0 ? -1 : 1));
  }

  view.onBeforeRender(() => {
    crowd();
    for (const item of items) {
      if (item.kind === 'slide') placeSlide(item);
      const active = activeId === item.id;
      const scale = view.wpp(item.origin);
      item.object.visible = active || (activeId == null && !item.hidden);
      if (item.kind === 'turn') {
        const [u, v] = quarter(item);
        item.object.matrix.makeBasis(u, v, item.dir).scale(new THREE.Vector3(scale, scale, scale)).setPosition(item.origin);
        item.object.matrixWorldNeedsUpdate = true;
        for (const part of item.object.userData.idle) part.visible = !active;
        item.object.userData.ring.visible = active;
      } else {
        item.object.position.copy(item.origin);
        item.object.scale.setScalar(scale);
      }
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

  // Whether (x, y) is on the ball at the middle of the move arrows.
  function onPivot(x, y, touch) {
    const pivot = items.find((item) => item.kind === 'pivot');
    const middle = pivot && view.toScreen(pivot.origin);
    return Boolean(middle) && !middle.behind && Math.hypot(x - middle.x, y - middle.y) <= PIVOT + (touch ? 7 : 4);
  }

  // The points on the screen along a turning arc, step degrees apart.
  function arc(item, step) {
    const [u, v] = quarter(item);
    const reach = TURN.radius * view.wpp(item.origin);
    const points = [];
    for (let angle = TURN.from; angle <= TURN.to; angle += step) {
      points.push(view.toScreen(item.origin.clone().addScaledVector(u, Math.cos(angle * RAD) * reach).addScaledVector(v, Math.sin(angle * RAD) * reach)));
    }
    return points;
  }

  // The boxes on the screen that the handles are in: [left, top, right, bottom].
  function boxes() {
    const list = [];
    for (const item of items) {
      if (item.hidden || (activeId != null && activeId !== item.id)) continue;
      const along = (reach) => view.toScreen(item.origin.clone().addScaledVector(item.dir, reach * view.wpp(item.origin)));
      const points = item.kind === 'turn' ? arc(item, 14)
        : item.kind === 'slide' ? [along(-SLIDE_LENGTH), along(SLIDE_LENGTH)]
          : item.kind === 'arrow' ? [along(ARROW.gap), along(ARROW.gap + ARROW.shaft + ARROW.head)] : [view.toScreen(item.origin)];
      if (points.some((p) => p.behind)) continue;
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      list.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
    }
    return list;
  }

  // The handle under (x, y), with a wider reach for fingers. overPlane: (x, y) is on a plane that a
  // drag slides, so by touch an arc over it reaches less far along its length, to leave the plane
  // free beside it, but its knob as far as ever.
  function pick(x, y, touch, overPlane = false) {
    // A press on the ball is not one on an arrow beside it.
    if (onPivot(x, y, touch)) return null;
    let best = null;
    for (const item of items) {
      if (item.hidden || item.kind === 'pivot') continue;
      const scale = view.wpp(item.origin);
      let distance;
      let reach;
      if (item.kind === 'turn') {
        const [u, v] = quarter(item);
        const points = arc(item, 4.6);
        const middle = view.toScreen(item.origin.clone().addScaledVector(u, Math.SQRT1_2 * TURN.radius * scale).addScaledVector(v, Math.SQRT1_2 * TURN.radius * scale));
        const toKnob = middle.behind ? Infinity : Math.hypot(x - middle.x, y - middle.y);
        // On the knob itself the arc wins over an arrow it is drawn across.
        distance = Math.min(distanceToPath(x, y, points), toKnob - TURN.knob);
        reach = toKnob <= (touch ? 24 : 12) ? Infinity : touch ? (overPlane ? 14 : 22) : 10;
      } else if (item.kind === 'slide') {
        const ends = [1, -1].map((side) => view.toScreen(item.origin.clone().addScaledVector(item.dir, side * SLIDE_LENGTH * scale)));
        distance = distanceToPath(x, y, ends);
        reach = touch ? 24 : 12;
      } else if (item.kind === 'knob') {
        const at = view.toScreen(item.origin);
        distance = at.behind ? Infinity : Math.hypot(x - at.x, y - at.y) - 6; // a knob wins a tie
        reach = touch ? 18 : 8;
      } else {
        // grip: the fraction of the shaft, from its foot, that does not grab the arrow.
        const from = view.toScreen(item.origin.clone().addScaledVector(item.dir, (ARROW.gap + (item.grip || 0) * ARROW.shaft) * scale));
        const to = view.toScreen(item.origin.clone().addScaledVector(item.dir, (ARROW.gap + ARROW.shaft + ARROW.head) * scale));
        distance = distanceToPath(x, y, [from, to]) - 3; // arrows win a tie with an arc
        reach = touch ? 24 : 12;
      }
      if (distance <= reach && (!best || distance < best.distance)) best = { item, distance };
    }
    return best ? best.item : null;
  }

  // The screen position of a handle's tip, for its value label.
  function tip(item) {
    const turn = item.kind === 'turn';
    const reach = turn ? TURN.radius + 18 : ARROW.gap + ARROW.shaft + ARROW.head + 10;
    const along = turn ? new THREE.Vector3().setFromMatrixColumn(view.camera.matrixWorld, 1) : item.dir;
    return view.toScreen(item.origin.clone().addScaledVector(along, reach * view.wpp(item.origin)));
  }

  // Where the value of a drag is shown beside: the knob of a turning arc, or the head of an arrow, on
  // the screen, and the way out from the handle's middle there: { x, y, dx, dy, behind }.
  function valueSpot(item) {
    const scale = view.wpp(item.origin);
    const at = item.origin.clone();
    if (item.kind === 'turn') for (const side of quarter(item)) at.addScaledVector(side, Math.SQRT1_2 * TURN.radius * scale);
    else at.addScaledVector(item.dir, (ARROW.gap + ARROW.shaft + ARROW.head / 2) * scale);
    const spot = view.toScreen(at);
    const middle = view.toScreen(item.origin);
    const length = Math.hypot(spot.x - middle.x, spot.y - middle.y);
    const [dx, dy] = length < 1 ? [1, 0] : [(spot.x - middle.x) / length, (spot.y - middle.y) / length];
    return { x: spot.x, y: spot.y, dx, dy, behind: spot.behind };
  }

  return { set, setActive, pick, onPivot, tip, valueSpot, boxes, items: () => items };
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
