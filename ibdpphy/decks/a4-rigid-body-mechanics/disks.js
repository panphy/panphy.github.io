// Two disks on one axis for the coupled-bodies example: the lower disk spins, the upper one is
// dropped onto it, and friction brings them to one shared angular velocity. A low-poly model with
// thickness replaces the flat picture in every [data-disks] figure once Three.js has loaded, and a
// still of it replaces the flat picture in the slide's thumbnail; the flat picture stays for print
// and reduced motion, and is all there is if the library cannot be fetched.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// The worked example: I₁ = 0.20 kg m² at 12 rad/s, then I₁ + I₂ = 0.30 kg m² at 8.0 rad/s.
// On screen the speeds are scaled down by the same factor, so their ratio is still 3 : 2.
const OMEGA_1 = 12, OMEGA = 8, SHOWN = 0.2;
// After the press: the fall and the slip, in seconds. The slip is slowed down so that the change
// in each disk's speed can be watched.
const DROP = 0.55, SLIP = 3;
const LOWER = { radius: 1.3, thick: 0.24, color: '--brand-accent-strong' };
const UPPER = { radius: 0.9, thick: 0.24, color: '--brand-accent', held: 1.25 };
const SIDES = 12;

const cssColor = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';

// The state of the two disks at time t, when the upper disk was let go at `drop` (null: not yet).
// The lower disk always spins. During the slip, friction changes ω by equal and opposite angular
// impulses: ΔL of one is −ΔL of the other.
function at(t, drop) {
  const w1 = OMEGA_1 * SHOWN, w = OMEGA * SHOWN, rest = LOWER.thick / 2 + UPPER.thick / 2;
  if (drop === null || t < drop + DROP) {
    const d = drop === null ? 0 : Math.max(0, t - drop) / DROP;
    return { lower: w1 * t, upper: 0, height: rest + UPPER.held * (1 - d * d), phase: 'before' };
  }
  const start = drop + DROP, s = Math.min(t - start, SLIP), k = Math.max(0, t - start - SLIP);
  return {
    lower: w1 * (start + s) + (w - w1) * s * s / (2 * SLIP) + w * k,
    upper: w * s * s / (2 * SLIP) + w * k,
    height: rest,
    phase: k > 0 ? 'after' : 'slip'
  };
}

function build(THREE, fig, index) {
  const flat = fig.querySelector('svg');
  const holder = document.createElement('div');
  holder.className = 'mover disks3d';
  holder.style.cssText = 'position:absolute;inset:0;';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'A disk spinning about a vertical axis, shown dashed, with a smaller disk at rest above it on the same axis. The smaller disk drops onto the spinning one; friction speeds it up and slows the lower disk until they turn together, more slowly than the lower disk turned alone');
  holder.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 2.7, 6.3);
  camera.lookAt(0, 0.5, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8078, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-3, 6, 4);
  scene.add(sun);

  // A low-poly disk made of SIDES wedges in two alternating tones, so that its turning shows
  // without any mark on it.
  const disk = ({ radius, thick }) => {
    const group = new THREE.Group(), materials = [0, 1].map(() => new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true }));
    for (let k = 0; k < SIDES; k++) group.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thick, 2, 1, false, k / SIDES * Math.PI * 2, Math.PI * 2 / SIDES), materials[k % 2]));
    return { group, materials };
  };
  const lower = disk(LOWER), upper = disk(UPPER);
  scene.add(lower.group, upper.group);

  // The axis: a dashed line through the centers of the disks, hidden where it passes inside them,
  // so that it reads in depth: it comes out of each face and runs on above and below.
  const axisMaterial = new THREE.LineDashedMaterial({ dashSize: 0.13, gapSize: 0.09 });
  const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.95, 0), new THREE.Vector3(0, 2.25, 0)]), axisMaterial);
  axis.computeLineDistances();
  scene.add(axis);

  // What has happened so far, one line per stage, in the deck's fonts. Earlier lines stay, in a
  // quieter color, so none of them disappears before it can be read.
  const caption = document.createElement('div');
  caption.style.cssText = 'position:absolute;left:12px;top:4px;font:500 26px/1.35 var(--font-body);color:var(--text-secondary);background:var(--viewer-bg);';
  holder.appendChild(caption);
  const STAGES = ['before', 'slip', 'after'];
  const words = {
    before: '1. Lower disk alone at \\(\\omega_{1} = 12\\)&nbsp;rad&nbsp;s⁻¹',
    slip: '2. Dropped on: friction slows the lower disk<br>&nbsp;&nbsp;&nbsp;&nbsp;and speeds up the upper one',
    after: '3. Turning together at \\(\\omega = 8.0\\)&nbsp;rad&nbsp;s⁻¹'
  };
  const describe = phase => STAGES.slice(0, STAGES.indexOf(phase) + 1).map(p => `<div style="${p === phase ? 'color:var(--text-main);font-weight:700' : ''}">${words[p]}</div>`).join('');

  const paint = () => {
    [[lower, LOWER], [upper, UPPER]].forEach(([d, spec]) => {
      const base = new THREE.Color(cssColor(spec.color));
      d.materials[0].color.copy(base);
      d.materials[1].color.copy(base).lerp(new THREE.Color(0xffffff), 0.42);
    });
    axisMaterial.color.set(cssColor('--text-main'));
  };
  paint();

  if (flat) flat.classList.add('still');
  fig.appendChild(holder);

  const slide = fig.closest('.slide');
  let width = 0, height = 0, shown = '';
  // Draws the disks at time t. False if the figure has no size yet.
  function draw(t, drop) {
    const w = holder.clientWidth, h = holder.clientHeight;
    if (!w || !h) return false;
    if (w !== width || h !== height) {
      width = w; height = h;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const state = at(t, drop);
    lower.group.rotation.y = state.lower;
    upper.group.rotation.y = state.upper;
    upper.group.position.y = state.height;
    renderer.render(scene, camera);
    if (state.phase !== shown) { shown = state.phase; caption.innerHTML = describe(shown); window.MathJax?.typesetPromise?.([caption]).catch(() => {}); }
    return true;
  }
  // The lower disk spins from when the slide opens. The figure's play step is the press that drops
  // the upper disk; hiding it again (going back) lifts the disk again. If the slide opens with the
  // step already shown, the disks are already turning together.
  let start = null, drop = null, wasActive = false;
  function frame(time) {
    requestAnimationFrame(frame);
    const active = slide.classList.contains('active') && !document.hidden;
    const pressed = !!fig.querySelector('.step.play.shown');
    if (active && !wasActive) { start = time; drop = pressed ? -10 : null; }
    wasActive = active;
    if (!active) return;
    const t = (time - start) / 1000;
    if (pressed && drop === null) drop = t;
    if (!pressed) drop = null;
    draw(t, drop);
  }
  requestAnimationFrame(frame);

  // The slide's thumbnail is a copy made before the model was built: give it a still of the disks
  // turning together, in place of the flat picture.
  const copy = document.querySelectorAll('#thumbs [data-disks]')[index];
  function snapshot() {
    if (!copy || !draw(2.3, 0)) return;
    const shot = holder.cloneNode(true), image = new Image();
    image.src = canvas.toDataURL();
    image.alt = '';
    image.style.cssText = canvas.style.cssText;
    shot.querySelector('canvas').replaceWith(image);
    copy.querySelector('.disks3d')?.remove();
    copy.querySelectorAll('svg').forEach(svg => { svg.style.display = 'none'; });
    copy.appendChild(shot);
  }
  snapshot();
  window.addEventListener('panphy:theme-change', () => { paint(); snapshot(); });
}

// The deck draws its figures when it starts, after the math is typeset: wait for the flat picture.
// With reduced motion the flat picture is all there is.
const drawn = fig => new Promise(resolve => { const check = () => (fig.querySelector('svg') ? resolve() : setTimeout(check, 120)); check(); });
const figures = [...document.querySelectorAll('#deck [data-disks]')];
if (figures.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  import(THREE_URL).then(THREE => figures.forEach((fig, index) => drawn(fig).then(() => {
    try { build(THREE, fig, index); } catch (error) { console.warn('The 3D disks could not be drawn; the flat picture stays.', error); }
  }))).catch(() => {});
}
