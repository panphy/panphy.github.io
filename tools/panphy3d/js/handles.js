/* PanPhy3D drag handles: arrows, turning arcs and knobs drawn over the scene at a constant screen size.
   Lengths below are CSS pixels; each handle is scaled every frame to keep them. */
import * as THREE from 'three';

const ARROW = { gap: 12, shaft: 37, head: 15, shaftRadius: 1.8, headRadius: 6.5, dot: 4 };
// A turning handle is a curved double arrow with a knob, outside the tips of two of the arrows.
// While it is dragged it shows as the whole ring.
const TURN = { radius: 72, tube: 1.8, from: 24, to: 66, knob: 5, head: 10, headRadius: 4.5 };
const KNOB = 8; // a knob on its own: an end of the line to cut along
const CROWD = 20; // knobs on a drawing's outline are hidden where they would be nearer than this
const PIVOT = 3; // the ball at the middle of the move arrows
const RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

export const AXIS_COLORS = { x: '#E5484D', y: '#2FA36B', z: '#3B82F6' };

function material(color) {
  return new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide });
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
// A dashed line from a knob moved out from the move arrows back to the corner it drags.
function leaderObject(color) {
  const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const line = new THREE.Line(geometry, new THREE.LineDashedMaterial({ color, dashSize: 1, gapSize: 1, depthTest: false, depthWrite: false, transparent: true, opacity: 0.7 }));
  line.frustumCulled = false;
  return line;
}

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
  //        [{ id, kind: 'knob', origin, color, radius, hollow, crowd, clear }], where crowd says that
  //        it is hidden while it is too near one before it in the list to tell them apart, and clear
  //        ({ origin, px }) that within px of that point on the screen it is shown further out, px
  //        from it on the line through its own origin (item.shown), or
  //        [{ id, kind: 'slide', origins, dir, color }]: a slim double arrow along dir, on whichever
  //        of the origins (the corners of a plane that slides) is nearest the viewer
  function set(list) {
    const same = (item, next) => item.id === next.id && item.kind === next.kind && item.color === next.color && Boolean(item.dot) === Boolean(next.dot)
      && item.radius === next.radius && Boolean(item.hollow) === Boolean(next.hollow);
    // A drag sets the same handles again on every pointer event: they are kept and only moved.
    const kept = list.length === items.length && items.every((item, i) => same(item, list[i]));
    if (!kept) {
      for (const item of items) {
        if (item.leader) {
          root.remove(item.leader);
          item.leader.geometry.dispose();
          item.leader.material.dispose();
        }
        root.remove(item.object);
        item.object.traverse((child) => {
          if (!child.geometry) return;
          child.geometry.dispose();
          child.material.dispose();
        });
      }
    }
    items = list.map((item, i) => {
      const object = kept ? items[i].object : item.kind === 'slide' ? slideObject(item.color) : item.kind === 'turn' ? turnObject(item.color) : item.kind === 'knob' ? knobObject(item.color, item.radius, item.hollow) : item.kind === 'pivot' ? pivotObject() : arrowObject(item.color, item.dot);
      if (item.kind === 'slide') placeSlide(item);
      if (item.kind === 'arrow' || item.kind === 'slide') object.quaternion.setFromUnitVectors(UP, item.dir);
      if (!kept) root.add(object);
      const leader = item.kind === 'knob' && item.clear ? (kept ? items[i].leader : leaderObject(item.color)) : null;
      if (leader && !kept) root.add(leader);
      return { ...item, object, leader };
    });
    crowd();
    view.invalidate();
  }

  // Which of the knobs that crowd are hidden: those too near one that is shown, on the screen.
  // A knob within px of its clear point (the middle of the move arrows, which keep their size on
  // the screen as the view zooms out) is moved out to px from it, away from the arrows, so the
  // corners of a small object can still be dragged; only one right over the point hides.
  function crowd() {
    const shown = [];
    for (const item of items) {
      item.hidden = false;
      item.shown = null;
      if (!item.crowd) continue;
      let at = view.toScreen(item.origin);
      if (item.clear && !at.behind) {
        const c = view.toScreen(item.clear.origin);
        const d = Math.hypot(c.x - at.x, c.y - at.y);
        if (d < 4) item.hidden = true;
        else if (d < item.clear.px) {
          item.shown = item.clear.origin.clone().lerp(item.origin, item.clear.px / d);
          at = view.toScreen(item.shown);
        }
      }
      item.hidden = item.hidden || at.behind || shown.some((other) => Math.hypot(other.x - at.x, other.y - at.y) < CROWD);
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
        item.object.position.copy(item.shown || item.origin);
        item.object.scale.setScalar(item.shown ? view.wpp(item.shown) : scale);
      }
      if (item.leader) {
        item.leader.visible = item.object.visible && Boolean(item.shown);
        if (item.leader.visible) {
          const position = item.leader.geometry.attributes.position;
          position.setXYZ(0, item.origin.x, item.origin.y, item.origin.z);
          position.setXYZ(1, item.shown.x, item.shown.y, item.shown.z);
          position.needsUpdate = true;
          item.leader.computeLineDistances();
          item.leader.material.dashSize = item.leader.material.gapSize = 3 * view.wpp(item.shown);
        }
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

  // The handle under (x, y), with a wider reach for fingers.
  function pick(x, y, touch) {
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
        const points = [];
        for (let angle = TURN.from; angle <= TURN.to; angle += 4.6) {
          points.push(view.toScreen(item.origin.clone().addScaledVector(u, Math.cos(angle * RAD) * TURN.radius * scale).addScaledVector(v, Math.sin(angle * RAD) * TURN.radius * scale)));
        }
        distance = distanceToPath(x, y, points);
        reach = touch ? 22 : 10;
      } else if (item.kind === 'slide') {
        const ends = [1, -1].map((side) => view.toScreen(item.origin.clone().addScaledVector(item.dir, side * SLIDE_LENGTH * scale)));
        distance = distanceToPath(x, y, ends);
        reach = touch ? 24 : 12;
      } else if (item.kind === 'knob') {
        const at = view.toScreen(item.shown || item.origin);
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

  return { set, setActive, pick, onPivot, tip, items: () => items };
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
