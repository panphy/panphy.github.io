// Three-dimensional models that sit over a deck's flat figures. model3d('name', make) finds every
// [data-name] figure on the live deck, loads Three.js and puts a low-poly model over the flat
// picture, which stays for print and reduced motion and is all there is if the library cannot be
// fetched. The model can be dragged to turn it and scrolled or pinched to zoom; a double-click or
// double-tap goes back to the starting view. A still of it replaces the flat picture in the
// slide's thumbnail, and again when the theme changes.
//
// make({ THREE, scene, css, label, caption, fig, holder }) builds the scene and returns:
//   look   [x, y, z]  the point the camera looks at
//   view   { turn, lift, far }  the starting camera: angle about the vertical, angle above the
//          horizontal (radians) and distance
//   sway   how far the camera swings to and fro until someone turns the model (radians)
//   alt    the canvas's description for screen readers
//   paint  () => void  sets the colors from the theme
//   tick   (t, still) => void  moves the model to time t in seconds (optional), the figure's
//          Play/Pause clock when it has one; still is true
//          when the thumbnail is being drawn
//   still  the time drawn for the thumbnail (optional)
//   once   the length of the run in seconds, for a figure with Play/Pause: the model stops there
//          instead of starting again (optional)
//   frame  CSS that places the canvas in part of the figure, such as 'width:55%' (optional), so
//          that a flat graph added to `holder` can sit beside the model
// css('--name') reads a color from the theme; label(html, [x, y, z]) places a label at a point of
// the model, and returns the element, whose `anchor` (a Vector3) the model may move; caption(html)
// adds a line of text along the bottom. Labels and captions may hold math between \( and \),
// typeset by MathJax like the rest of the slide. `fig` is the figure, for a model that plays on a
// step (.step.play.shown), and `holder` the box over it that holds the canvas and labels.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';

function mount(THREE, fig, index, attr, make) {
  const flat = fig.querySelector('svg');
  const holder = document.createElement('div');
  holder.className = 'mover model3d';
  holder.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;';
  canvas.setAttribute('role', 'img');
  holder.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  const labels = [];
  const label = (html, anchor) => {
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;transform:translate(-50%,-50%);white-space:nowrap;text-align:center;pointer-events:none;font:500 28px/1.3 var(--font-body);color:var(--text-main);';
    el.innerHTML = html;
    holder.appendChild(el);
    el.anchor = new THREE.Vector3(...anchor);
    labels.push({ el, anchor: el.anchor });
    return el;
  };
  const caption = html => {
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:0;right:0;bottom:6px;text-align:center;pointer-events:none;font:500 28px/1.35 var(--font-body);color:var(--text-main);';
    el.innerHTML = html;
    holder.appendChild(el);
    return el;
  };

  const model = make({ THREE, scene, css, label, caption, fig, holder });
  if (model.frame) canvas.style.cssText += model.frame;
  canvas.setAttribute('aria-label', model.alt || flat?.getAttribute('aria-label') || '');
  const look = new THREE.Vector3(...model.look), start = { ...model.view }, sway = model.sway ?? 0.1;
  let { lift, far } = start, turn = null;
  model.paint();

  if (flat) flat.classList.add('still');
  fig.appendChild(holder);

  const slide = fig.closest('.slide'), point = new THREE.Vector3();
  let width = 0, height = 0;
  // Draws the model at time t (seconds) with the camera turned by `angle`. False if the figure has no size yet.
  function draw(t, angle, still = false) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    if (w !== width || h !== height) {
      width = w; height = h;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    camera.position.set(look.x + far * Math.cos(lift) * Math.sin(angle), look.y + far * Math.sin(lift), look.z + far * Math.cos(lift) * Math.cos(angle));
    camera.lookAt(look);
    model.tick?.(t, still);
    renderer.render(scene, camera);
    labels.forEach(({ el, anchor }) => {
      point.copy(anchor).project(camera);
      el.style.left = `${(canvas.offsetLeft + (point.x + 1) / 2 * w).toFixed(1)}px`;
      el.style.top = `${(canvas.offsetTop + (1 - point.y) / 2 * h).toFixed(1)}px`;
      el.style.visibility = point.z < 1 ? 'visible' : 'hidden';
    });
    return true;
  }
  const swayed = time => start.turn + sway * Math.sin(time / 2600);
  let angleShown = start.turn; // a drag goes on from here
  function frame(time) {
    requestAnimationFrame(frame);
    if (!slide.classList.contains('active') || document.hidden) return;
    // A slow sway, so that the model reads in depth, until someone turns it. A figure with
    // Play/Pause and Reset (deck.js) runs the model, sway and all, by its own clock, which stops
    // while paused; a model with an end (`once`) stops there and tells the deck.
    const clock = fig.deckClock, now = clock ? clock.t : time;
    let t = now / 1000;
    if (clock && model.once && t >= model.once) { t = model.once; if (clock.playing) fig.deckDone?.(); }
    angleShown = turn ?? swayed(now);
    draw(t, angleShown);
  }
  requestAnimationFrame(frame);

  // Dragging and zooming. The canvas keeps its touches, so a drag never changes the slide.
  const pointers = new Map();
  let pinch = 0;
  const spread = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const zoom = k => { far = Math.min(start.far * 2, Math.max(start.far * 0.5, far * k)); };
  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) pinch = spread();
    canvas.style.cursor = 'grabbing';
    event.stopPropagation();
  });
  canvas.addEventListener('pointermove', event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    if (pointers.size === 1) {
      turn = (turn ?? angleShown) - (event.clientX - last.x) * 0.008;
      lift = Math.min(1.4, Math.max(-1.0, lift + (event.clientY - last.y) * 0.006));
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) { const now = spread(); if (pinch) zoom(pinch / now); pinch = now; }
  });
  const release = event => { pointers.delete(event.pointerId); pinch = 0; if (!pointers.size) canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', event => { event.preventDefault(); zoom(Math.exp(event.deltaY * 0.0012)); }, { passive: false });
  canvas.addEventListener('dblclick', () => { turn = null; ({ lift, far } = start); });
  ['touchstart', 'touchend', 'click'].forEach(type => canvas.addEventListener(type, event => event.stopPropagation()));

  // The slide's thumbnail is a copy made before the model was built: give it a still of the model,
  // from the starting view.
  const copy = document.querySelectorAll(`#thumbs [data-${attr}]`)[index];
  function snapshot() {
    const keep = { lift, far };
    ({ lift, far } = start);
    const ok = copy && draw(model.still ?? 1, start.turn, true);
    ({ lift, far } = keep);
    if (!ok) return;
    const shot = holder.cloneNode(true), image = new Image();
    image.src = canvas.toDataURL();
    image.alt = '';
    image.style.cssText = canvas.style.cssText;
    shot.querySelector('canvas').replaceWith(image);
    // A thumbnail is a picture: controls the model added (sim-control.js rows) stay on the slide.
    shot.querySelectorAll('.sim-row').forEach(node => node.remove());
    copy.querySelector('.model3d')?.remove();
    copy.querySelectorAll('svg').forEach(svg => { svg.style.display = 'none'; });
    copy.appendChild(shot);
  }
  // Typeset any math in the labels and caption, then take the thumbnail still.
  Promise.resolve(window.MathJax?.typesetPromise?.([holder])).catch(() => {}).then(snapshot);
  window.addEventListener('panphy:theme-change', () => { model.paint(); snapshot(); });
}

// The deck draws its figures when it starts, after the math is typeset: wait for the flat picture.
// With reduced motion the flat picture is all there is.
const drawn = fig => new Promise(resolve => { const check = () => (fig.querySelector('svg') ? resolve() : setTimeout(check, 120)); check(); });

export function model3d(attr, make) {
  const figures = [...document.querySelectorAll(`#deck [data-${attr}]`)];
  if (!figures.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  import(THREE_URL).then(THREE => figures.forEach((fig, index) => drawn(fig).then(() => {
    try { mount(THREE, fig, index, attr, make); } catch (error) { console.warn('The 3D model could not be drawn; the flat picture stays.', error); }
  }))).catch(() => {});
}
