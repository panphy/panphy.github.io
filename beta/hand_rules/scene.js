// The 3D scene for the hand rules sim: a wire, a solenoid or a wire between magnets, turned to match the hand.
// Each model is built in its own frame and the hand's rule frame (gestures.js ruleFrame) turns it:
//   wire, solenoid:  +y along the thumb (current in the wire, field inside the solenoid), +x across
//   left (motor):    +x field B, +y force F, +z current I          (F = I × B)
//   right:           +x field B, +y motion v, −z induced current I  (I = v × B)
// The scene frame is the student's view of their hand: x right, y up, z toward them.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const UP = new THREE.Vector3(0, 1, 0);
const MODEL_RADIUS = 3.6;
const COLOR_NAMES = ['field', 'current', 'force', 'motion', 'north', 'south', 'copper'];

export function createScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer();
  labels.domElement.className = 'scene-labels';
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const HOME = new THREE.Vector3(2.4, 4.2, 9);
  camera.position.copy(HOME);
  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x3a4458, 2.2));
  const light = new THREE.DirectionalLight(0xffffff, 2.4);
  light.position.set(4, 6, 7);
  scene.add(light);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = 5;
  controls.maxDistance = 20;
  controls.saveState();

  const materials = {};
  for (const name of COLOR_NAMES) materials[name] = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: name === 'copper' ? 0.35 : 0.05 });
  const labelEls = [];
  function readColors() {
    const styles = getComputedStyle(document.documentElement);
    for (const name of COLOR_NAMES) materials[name].color.set(styles.getPropertyValue(`--${name}`).trim());
    for (const el of labelEls) el.style.color = styles.getPropertyValue(`--${el.dataset.color}`).trim();
  }

  // ---------- Building blocks ----------
  function label(text, color, position) {
    const el = document.createElement('span');
    el.className = 'scene-label';
    el.dataset.color = color;
    el.textContent = text;
    labelEls.push(el);
    const object = new CSS2DObject(el);
    object.position.copy(position);
    return object;
  }

  // An arrow from the origin along dir, for a vector at a point.
  function arrow(color, dir, length, text, radius = 0.055) {
    const group = new THREE.Group();
    const head = 0.3;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length - head, 20), materials[color]);
    shaft.position.y = (length - head) / 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, head, 24), materials[color]);
    cone.position.y = length - head / 2;
    group.add(shaft, cone);
    if (text) group.add(label(text, color, new THREE.Vector3(0, length + 0.25, 0)));
    group.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    return group;
  }

  // A field line along a curve, unbroken, with arrowheads part-way along at the given fractions.
  function fieldLine(curve, heads = [0.5], closed = false) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.018, 8, closed), materials.field));
    for (const t of heads) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 16), materials.field);
      cone.position.copy(curve.getPointAt(t));
      cone.quaternion.setFromUnitVectors(UP, curve.getTangentAt(t));
      group.add(cone);
    }
    return group;
  }

  // Moving markers along a curve, in the direction of the conventional current.
  const flows = [];
  function flow(curve, count, speed) {
    const group = new THREE.Group();
    const geometry = new THREE.SphereGeometry(0.12, 14, 10);
    const dots = Array.from({ length: count }, () => new THREE.Mesh(geometry, materials.current));
    group.add(...dots);
    flows.push({ curve, dots, speed, offset: 0, group });
    return group;
  }

  function wireMesh(curve, radius = 0.07, segments = 32) {
    return new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 12, false), materials.copper);
  }

  function magnets(group) {
    const size = [0.7, 1.8, 1.8];
    const north = new THREE.Mesh(new THREE.BoxGeometry(...size), materials.north);
    north.position.x = -2.15;
    const south = new THREE.Mesh(new THREE.BoxGeometry(...size), materials.south);
    south.position.x = 2.15;
    group.add(north, south, label('N', 'north', new THREE.Vector3(-2.15, 1.25, 0)), label('S', 'south', new THREE.Vector3(2.15, 1.25, 0)));
    // Field lines from N to S, heads part-way along so they never meet the arrows at the center.
    for (const y of [-0.55, 0.55]) {
      for (const z of [-0.55, 0.55]) {
        group.add(fieldLine(new THREE.LineCurve3(new THREE.Vector3(-1.8, y, z), new THREE.Vector3(1.8, y, z)), [0.25, 0.75]));
      }
    }
  }

  // ---------- Models ----------
  const models = {};

  models.wire = (() => {
    const group = new THREE.Group();
    const curve = new THREE.LineCurve3(new THREE.Vector3(0, -2.1, 0), new THREE.Vector3(0, 2.1, 0));
    group.add(wireMesh(curve, 0.08, 2), flow(curve, 9, 0.12));
    group.add(arrow('current', UP, 0.9, 'I', 0.07).translateY(2.15));
    // Circles about the wire, counterclockwise seen from where the current is going, closer together near it.
    for (const [y, radii] of [[-1.2, [0.7]], [0, [0.55, 1.05, 1.7]], [1.2, [0.7]]]) {
      for (const r of radii) {
        const points = Array.from({ length: 64 }, (_, i) => {
          const t = (i / 64) * Math.PI * 2;
          return new THREE.Vector3(r * Math.cos(t), y, -r * Math.sin(t));
        });
        group.add(fieldLine(new THREE.CatmullRomCurve3(points, true), [0.125], true));
      }
    }
    group.add(label('B', 'field', new THREE.Vector3(1.95, 0.25, 0)));
    return group;
  })();

  models.solenoid = (() => {
    const group = new THREE.Group();
    const turns = 7;
    const radius = 0.8;
    const half = 1.3;
    // The current goes around counterclockwise seen from the north end (+y), so the field inside points to +y.
    const helix = new THREE.Curve();
    helix.getPoint = (t, target = new THREE.Vector3()) => {
      const angle = t * turns * Math.PI * 2;
      return target.set(radius * Math.cos(angle), -half + 2 * half * t, -radius * Math.sin(angle));
    };
    group.add(wireMesh(helix, 0.06, 360), flow(helix, 28, 0.035));
    for (const t of [0.5 / turns, 3.5 / turns, 6.5 / turns]) {
      // Arrowheads for the current on the front of three turns.
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 20), materials.current);
      const at = t + 0.25 / turns;
      cone.position.copy(helix.getPoint(at));
      cone.quaternion.setFromUnitVectors(UP, helix.getTangent(at));
      group.add(cone);
    }
    // Field lines: straight up the inside, out of the north end and around the outside to the south end.
    for (const turn of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      for (const a of [0.3]) {
        const R = 1.75;
        const points = [[a, -half - 0.3], [a, 0], [a, half + 0.3], [a + 0.6, half + 1.05], [R - 0.15, half + 0.75], [R, 0], [R - 0.15, -half - 0.75], [a + 0.6, -half - 1.05]]
          .map(([x, y]) => new THREE.Vector3(x * Math.cos(turn), y, -x * Math.sin(turn)));
        group.add(fieldLine(new THREE.CatmullRomCurve3(points, true, 'centripetal'), [0.125, 0.625], true));
      }
    }
    group.add(label('N', 'north', new THREE.Vector3(0, half + 1.45, 0)), label('S', 'south', new THREE.Vector3(0, -half - 1.45, 0)));
    group.add(label('B', 'field', new THREE.Vector3(0.6, 0, 0)), label('I', 'current', new THREE.Vector3(1.15, -half + 0.2, 0.5)));
    return group;
  })();

  models.left = (() => {
    const group = new THREE.Group();
    magnets(group);
    const wire = new THREE.LineCurve3(new THREE.Vector3(0, 0, -2.4), new THREE.Vector3(0, 0, 2.4));
    group.add(wireMesh(wire, 0.07, 2), flow(wire, 8, 0.12));
    group.add(arrow('force', new THREE.Vector3(0, 1, 0), 1.6, 'F', 0.07));
    group.add(arrow('field', new THREE.Vector3(1, 0, 0), 1.4, 'B'));
    group.add(arrow('current', new THREE.Vector3(0, 0, 1), 1.4, 'I'));
    return group;
  })();

  models.right = (() => {
    const group = new THREE.Group();
    magnets(group);
    const wire = new THREE.LineCurve3(new THREE.Vector3(0, 0, 2.4), new THREE.Vector3(0, 0, -2.4));
    group.add(wireMesh(wire, 0.07, 2), flow(wire, 8, 0.12));
    group.add(arrow('motion', new THREE.Vector3(0, 1, 0), 1.6, 'v', 0.07));
    group.add(arrow('field', new THREE.Vector3(1, 0, 0), 1.4, 'B'));
    group.add(arrow('current', new THREE.Vector3(0, 0, -1), 1.4, 'I'));
    return group;
  })();

  const pivot = new THREE.Group();
  scene.add(pivot);
  for (const model of Object.values(models)) { model.visible = false; pivot.add(model); }

  // The models' own arrows, for naming their directions.
  const VECTORS = {
    wire: { I: [0, 1, 0] },
    solenoid: { B: [0, 1, 0] },
    left: { F: [0, 1, 0], B: [1, 0, 0], I: [0, 0, 1] },
    right: { v: [0, 1, 0], B: [1, 0, 0], I: [0, 0, -1] }
  };

  // Where each model faces before a hand turns it: a textbook view.
  const DEFAULTS = {
    wire: new THREE.Quaternion(),
    solenoid: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2),
    left: new THREE.Quaternion(),
    right: new THREE.Quaternion()
  };

  let active = 'wire';
  const target = new THREE.Quaternion();

  function setModel(name) {
    active = name;
    for (const [key, model] of Object.entries(models)) model.visible = key === name;
    resetOrientation();
  }

  function resetOrientation() {
    target.copy(DEFAULTS[active]);
    pivot.quaternion.copy(target);
  }

  // The rule frame from the hand (gestures.js ruleFrame), as the columns of the model's rotation.
  function setFrame(frame) {
    const v = (a) => new THREE.Vector3(...a);
    let x, y, z;
    if (active === 'wire' || active === 'solenoid') {
      y = v(frame.axis); x = v(frame.across); z = new THREE.Vector3().crossVectors(x, y);
    } else if (active === 'left') {
      x = v(frame.B); y = v(frame.F); z = v(frame.I);
    } else {
      x = v(frame.B); y = v(frame.v); z = new THREE.Vector3().crossVectors(x, y);
    }
    target.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }

  function directions() {
    const out = {};
    for (const [name, vector] of Object.entries(VECTORS[active])) {
      const world = new THREE.Vector3(...vector).applyQuaternion(pivot.quaternion);
      out[name] = [world.x, world.y, world.z];
    }
    return out;
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    labels.setSize(width, height);
    camera.aspect = width / height;
    // Fit a sphere around the model, whatever the pane's shape.
    const halfHeight = HOME.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.zoom = Math.min(halfHeight, halfHeight * camera.aspect) / MODEL_RADIUS;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);

  function resetView() {
    controls.reset();
    camera.position.copy(HOME);
    controls.update();
    // controls.reset() puts back the zoom it saved, before the view was fitted to the pane.
    resize();
  }

  let animate = true;
  function render(dt) {
    pivot.quaternion.slerp(target, 1 - Math.exp(-dt * 9));
    if (animate) {
      for (const f of flows) {
        if (!f.group.parent || !f.group.parent.visible) continue;
        f.offset = (f.offset + f.speed * dt) % 1;
        f.dots.forEach((dot, i) => dot.position.copy(f.curve.getPointAt((f.offset + i / f.dots.length) % 1)));
      }
    }
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }

  readColors();
  window.addEventListener('panphy:theme-change', readColors);
  resize();

  return {
    setModel, setFrame, resetOrientation, resetView, directions, render, resize,
    setAnimate(on) { animate = on; },
    element: renderer.domElement
  };
}
