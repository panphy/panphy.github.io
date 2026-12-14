// Scenario tours: a dimmed page with spotlight holes, a card of numbered points, and an arrow
// from each numbered point to what it explains. The page stays usable under the overlay.
// Steps come from tours.js; the app's positions come from window.LorentzApp (app.js).
(function () {
  const { TOURS } = window.LorentzTours;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const EDGE = 16;          // space kept free at the viewport's edges
  const CARD_GAP = 44;      // room between the card and the spotlight, for the arrows
  const HOLE_PAD = 10;
  const POINT_RING = 11;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let tour = null;

  const el = (tag, className, parent) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (parent) parent.appendChild(node);
    return node;
  };
  const svgEl = (tag, attrs, parent) => {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (parent) parent.appendChild(node);
    return node;
  };
  const setAttrs = (node, attrs) => Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));

  // --- Geometry -------------------------------------------------------------------------
  const rectOf = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  const grow = (r, d) => ({ left: r.left - d, top: r.top - d, right: r.right + d, bottom: r.bottom + d });
  const union = rects => rects.reduce((u, r) => ({
    left: Math.min(u.left, r.left), top: Math.min(u.top, r.top),
    right: Math.max(u.right, r.right), bottom: Math.max(u.bottom, r.bottom)
  }));
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const clip = (r, c) => ({
    left: Math.max(r.left, c.left), top: Math.max(r.top, c.top),
    right: Math.min(r.right, c.right), bottom: Math.min(r.bottom, c.bottom)
  });

  function elementRect(selector) {
    const rects = [].concat(selector)
      .flatMap(s => [...document.querySelectorAll(s)])
      .filter(node => node.offsetParent !== null)
      .map(node => rectOf(node.getBoundingClientRect()));
    return rects.length ? union(rects) : null;
  }

  function canvasRect() {
    return rectOf(document.getElementById('minkowskiCanvas').getBoundingClientRect());
  }

  // A spotlight region or arrow target, in viewport pixels
  function regionRect(spec, app) {
    if (spec.el) return elementRect(spec.el);
    if (spec.pill) {
      const r = app.pillRect(text => text.startsWith(spec.pill));
      return r && grow(r, 2);
    }
    if (spec.box) {
      const [x1, t1, x2, t2] = spec.box;
      const corners = [[x1, t1], [x1, t2], [x2, t1], [x2, t2]].map(([x, t]) => app.pointToClient(x, t));
      const r = {
        left: Math.min(...corners.map(c => c.x)), right: Math.max(...corners.map(c => c.x)),
        top: Math.min(...corners.map(c => c.y)), bottom: Math.max(...corners.map(c => c.y))
      };
      const c = clip(r, canvasRect());
      return c.right > c.left && c.bottom > c.top ? c : null;
    }
    return null;
  }

  // Where an arrow ends: a point on the diagram, or the near edge of a box
  function targetGeometry(target, app) {
    if (target.pt) {
      const p = app.pointToClient(target.pt[0], target.pt[1]);
      return p.inside ? { point: { x: p.x, y: p.y } } : null;
    }
    const r = regionRect(target, app);
    return r ? { rect: grow(r, 3) } : null;
  }

  // --- Building a step ------------------------------------------------------------------
  function buildOverlay() {
    const svg = svgEl('svg', { class: 'ltour-overlay', 'aria-hidden': 'true' });
    const defs = svgEl('defs', {}, svg);
    const mask = svgEl('mask', { id: 'ltourMask', maskUnits: 'userSpaceOnUse' }, defs);
    const maskBase = svgEl('rect', { fill: 'white' }, mask);
    const holes = svgEl('g', { fill: 'black' }, mask);
    const dim = svgEl('rect', { class: 'ltour-dim', mask: 'url(#ltourMask)' }, svg);
    const outlines = svgEl('g', { class: 'ltour-outlines' }, svg);
    const arrows = svgEl('g', { class: 'ltour-arrows' }, svg);
    document.body.appendChild(svg);
    return { svg, maskBase, holes, dim, outlines, arrows };
  }

  function buildCard() {
    const card = el('section', 'ltour-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-labelledby', 'ltourTitle');
    card.tabIndex = -1;
    const close = el('button', 'ltour-close', card);
    close.type = 'button';
    close.setAttribute('aria-label', 'End the tour');
    close.title = 'End the tour (Esc)';
    close.textContent = '×';
    close.addEventListener('click', endTour);
    const eyebrow = el('div', 'ltour-eyebrow', card);
    const progress = el('div', 'ltour-progress', card);
    const title = el('h2', 'ltour-title', card);
    title.id = 'ltourTitle';
    const points = el('ol', 'ltour-points', card);
    const tryBox = el('div', 'ltour-try', card);
    const status = el('div', 'ltour-status', card);
    status.setAttribute('aria-live', 'polite');
    const nav = el('div', 'ltour-nav', card);
    const back = el('button', 'ltour-button', nav);
    back.type = 'button';
    back.textContent = 'Back';
    back.addEventListener('click', () => goTo(tour.index - 1));
    const next = el('button', 'ltour-button ltour-button-primary', nav);
    next.type = 'button';
    next.addEventListener('click', () => {
      if (tour.index < tour.def.steps.length - 1) goTo(tour.index + 1);
      else endTour();
    });
    document.body.appendChild(card);
    return { card, eyebrow, progress, title, points, tryBox, status, back, next };
  }

  function renderStep() {
    const { def, index, ui, app } = tour;
    const step = def.steps[index];
    if (step.prepare) step.prepare(app);
    tour.done = !step.try;
    tour.openedAt = performance.now();
    tour.scrollTarget = null;

    ui.eyebrow.textContent = `${def.title} · Step ${index + 1} of ${def.steps.length}`;
    ui.progress.replaceChildren(...def.steps.map((s, i) => {
      const seg = el('span', i < index ? 'is-past' : i === index ? 'is-current' : '');
      return seg;
    }));
    ui.title.textContent = step.title;

    // Numbered points carry an arrow; the others are plain bullets
    let number = 0;
    tour.arrows = [];
    ui.points.replaceChildren(...step.points.map(point => {
      const li = el('li', point.target ? 'has-target' : '');
      const badge = el('span', 'ltour-num', li);
      if (point.target) {
        number += 1;
        badge.textContent = String(number);
        tour.arrows.push({ point, li, badge, number });
      }
      const text = el('span', 'ltour-text', li);
      window.PanPhyMath.setMathHtml(text, point.text);
      return li;
    }));
    // Pointing at a numbered point picks out its arrow
    tour.arrows.forEach((arrow, i) => {
      arrow.li.addEventListener('pointerenter', () => setFocus(i));
      arrow.li.addEventListener('pointerleave', () => setFocus(-1));
    });

    ui.tryBox.hidden = !step.try;
    ui.status.textContent = '';
    if (step.try) window.PanPhyMath.setMathHtml(ui.tryBox, step.try.text);
    ui.back.hidden = index === 0;
    ui.next.textContent = index === def.steps.length - 1 ? 'Finish' : 'Next';

    // Overlay pieces for this step
    ui.holes.replaceChildren();
    ui.outlines.replaceChildren();
    ui.arrows.replaceChildren();
    tour.holes = (step.spotlight || []).map(spec => ({
      spec,
      hole: svgEl('rect', { rx: 12 }, ui.holes),
      outline: svgEl('rect', { rx: 12 }, ui.outlines)
    }));
    tour.arrows.forEach(arrow => {
      const g = svgEl('g', { class: 'ltour-arrow' }, ui.arrows);
      arrow.group = g;
      arrow.halo = svgEl('path', { class: 'ltour-arrow-halo' }, g);
      arrow.line = svgEl('path', { class: 'ltour-arrow-line' }, g);
      arrow.head = svgEl('path', { class: 'ltour-arrow-head' }, g);
      arrow.ring = svgEl('circle', { class: 'ltour-arrow-ring', r: POINT_RING }, g);
      arrow.box = svgEl('rect', { class: 'ltour-arrow-box', rx: 6 }, g);
      arrow.port = svgEl('circle', { class: 'ltour-arrow-port', r: 4 }, g);
      arrow.portNumber = svgEl('text', { class: 'ltour-arrow-number' }, g);
      arrow.portNumber.textContent = String(arrow.number);
    });
    updateDone();
    ui.card.focus({ preventScroll: true });
  }

  function setFocus(i) {
    tour.ui.svg.classList.toggle('has-focus', i >= 0);
    tour.arrows.forEach((arrow, j) => {
      arrow.group.classList.toggle('is-focus', i === j);
      arrow.li.classList.toggle('is-focus', i === j);
    });
  }

  function updateDone() {
    const step = tour.def.steps[tour.index];
    if (step.try && !tour.done && step.try.isDone(tour.app)) {
      tour.done = true;
      window.PanPhyMath.setMathHtml(tour.ui.status, step.try.done || 'Done.');
    }
    tour.ui.next.disabled = !tour.done;
    tour.ui.card.classList.toggle('is-done', !!step.try && tour.done);
  }

  // --- Layout, every frame --------------------------------------------------------------
  function placeCard(regions) {
    const { card } = tour.ui;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const topEdge = EDGE + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--standalone-top')) || 0);
    // Measure the card as it floats, even while docked (wider and shorter there), or the
    // choice would flip between the two every frame
    const docked = card.classList.contains('is-docked');
    if (docked) card.classList.remove('is-docked');
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    if (docked) card.classList.add('is-docked');
    if (!regions.length) return { left: (vw - width) / 2, top: (vh - height) / 2 };
    const u = union(regions);
    const blocked = regions.map(r => grow(r, 12));
    const clampTop = y => Math.max(topEdge, Math.min(vh - EDGE - height, y));
    const clampLeft = x => Math.max(EDGE, Math.min(vw - EDGE - width, x));
    const candidates = [
      { left: u.right + CARD_GAP, top: clampTop(u.top) },
      { left: u.left - CARD_GAP - width, top: clampTop(u.top) },
      { left: clampLeft(u.left), top: u.bottom + CARD_GAP },
      { left: clampLeft(u.left), top: u.top - CARD_GAP - height }
    ];
    const fits = c => c.left >= EDGE && c.left + width <= vw - EDGE
      && c.top >= topEdge && c.top + height <= vh - EDGE
      && !blocked.some(b => overlaps(b, { left: c.left, top: c.top, right: c.left + width, bottom: c.top + height }));
    return candidates.find(fits) || null;
  }

  function layout() {
    if (!tour) return;
    const { ui, app } = tour;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    setAttrs(ui.svg, { viewBox: `0 0 ${vw} ${vh}`, width: vw, height: vh });
    setAttrs(ui.maskBase, { width: vw, height: vh });
    setAttrs(ui.dim, { width: vw, height: vh });

    const regions = [];
    tour.holes.forEach(({ spec, hole, outline }) => {
      const r = regionRect(spec, app);
      const visible = !!r;
      hole.style.display = outline.style.display = visible ? '' : 'none';
      if (!visible) return;
      const g = grow(r, spec.box ? 0 : HOLE_PAD);
      regions.push(g);
      const attrs = { x: g.left, y: g.top, width: g.right - g.left, height: g.bottom - g.top };
      setAttrs(hole, attrs);
      setAttrs(outline, attrs);
    });

    // The card sits beside the spotlight where it fits, else it docks at the bottom
    const spot = placeCard(regions);
    ui.card.classList.toggle('is-docked', !spot);
    if (spot) {
      ui.card.style.left = `${Math.round(spot.left)}px`;
      ui.card.style.top = `${Math.round(spot.top)}px`;
    } else {
      ui.card.style.left = '';
      ui.card.style.top = '';
    }
    // Keep checking while the page settles (fonts, math, layout) after the step opens
    if (performance.now() - tour.openedAt < 800) scrollIntoView(regions, spot);

    const cardRect = rectOf(ui.card.getBoundingClientRect());
    const edgeStarts = [];
    tour.arrows.forEach(arrow => drawArrow(arrow, cardRect, app, edgeStarts));
    updateDone();
    tour.frame = requestAnimationFrame(layout);
  }

  // Bring the spotlight into view, above the card when it is docked. When it is too tall, show
  // what the arrows point at; failing that, its top.
  function scrollIntoView(regions, spot) {
    if (!regions.length) return;
    const vh = window.innerHeight;
    const bottomLimit = spot ? vh - EDGE : tour.ui.card.getBoundingClientRect().top - 24;
    const topLimit = EDGE + 8;
    const room = bottomLimit - topLimit;
    const targets = tour.arrows
      .map(arrow => targetGeometry(arrow.point.target, tour.app))
      .filter(Boolean)
      .map(g => g.rect || grow({ left: g.point.x, top: g.point.y, right: g.point.x, bottom: g.point.y }, POINT_RING));
    const fitsRoom = r => r.bottom - r.top <= room;
    const all = union(regions);
    const u = fitsRoom(all) ? all : targets.length && fitsRoom(union(targets)) ? union(targets) : regions[0];
    if (u.top >= topLimit && u.bottom <= bottomLimit) return;
    const shift = fitsRoom(u) ? u.top - topLimit - (room - (u.bottom - u.top)) / 2 : u.top - topLimit;
    // An absolute target, so asking again while a smooth scroll runs changes nothing
    const target = Math.round(window.scrollY + shift);
    if (tour.scrollTarget !== null && Math.abs(target - tour.scrollTarget) < 3) return;
    tour.scrollTarget = target;
    window.scrollTo({ top: target, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  function drawArrow(arrow, card, app, edgeStarts) {
    const geom = targetGeometry(arrow.point.target, app);
    arrow.group.style.display = geom ? '' : 'none';
    if (!geom) return;
    const badge = arrow.badge.getBoundingClientRect();
    const by = badge.top + badge.height / 2;
    const tc = geom.point || { x: (geom.rect.left + geom.rect.right) / 2, y: (geom.rect.top + geom.rect.bottom) / 2 };

    // Leave the card from the side that faces the target: a left or right side level with the
    // point's number, or the top or bottom edge, spaced from the other arrows there
    const hGap = Math.max(card.left - tc.x, tc.x - card.right, 0);
    const vGap = Math.max(card.top - tc.y, tc.y - card.bottom, 0);
    let start;
    let normal;
    if (hGap > 0 && hGap >= vGap) {
      normal = { x: tc.x < card.left ? -1 : 1, y: 0 };
      start = { x: normal.x < 0 ? card.left : card.right, y: by };
    } else {
      normal = { x: 0, y: tc.y < card.top ? -1 : 1 };
      const y = normal.y < 0 ? card.top : card.bottom;
      const lo = card.left + 24;
      const hi = card.right - 24;
      let x = Math.max(lo, Math.min(hi, tc.x));
      const step = 30;
      const taken = () => edgeStarts.some(p => p.y === y && Math.abs(p.x - x) < step);
      for (let i = 0; taken() && i < 20; i++) x = x - step >= lo ? x - step : x + step * 2;
      edgeStarts.push({ x, y });
      // The numbered port sits just outside the card, where the card cannot cover it
      start = { x, y: y + normal.y * 12 };
    }

    // End on the ring round a point, or just short of a box's nearest edge
    let end;
    if (geom.point) {
      const dx = start.x - tc.x;
      const dy = start.y - tc.y;
      const d = Math.hypot(dx, dy) || 1;
      end = { x: tc.x + dx / d * (POINT_RING + 3), y: tc.y + dy / d * (POINT_RING + 3) };
      setAttrs(arrow.ring, { cx: tc.x, cy: tc.y });
      arrow.ring.style.display = '';
      arrow.box.style.display = 'none';
    } else {
      // Outline the target and end at the middle of the side that faces the card
      const r = geom.rect;
      setAttrs(arrow.box, { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top });
      if (start.x < r.left) end = { x: r.left - 3, y: tc.y };
      else if (start.x > r.right) end = { x: r.right + 3, y: tc.y };
      else if (start.y < r.top) end = { x: tc.x, y: r.top - 3 };
      else end = { x: tc.x, y: r.bottom + 3 };
      arrow.ring.style.display = 'none';
      arrow.box.style.display = '';
    }

    const dist = Math.hypot(end.x - start.x, end.y - start.y);
    const reach = Math.min(90, dist * 0.45);
    const c1 = { x: start.x + normal.x * reach, y: start.y + normal.y * reach };
    const c2 = { x: end.x + (c1.x - end.x) * 0.35, y: end.y + (c1.y - end.y) * 0.35 };
    const d = `M${start.x},${start.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`;
    arrow.halo.setAttribute('d', d);
    arrow.line.setAttribute('d', d);
    // Beside a point the port is a dot; on the card's top or bottom edge it repeats the number
    const numbered = normal.y !== 0;
    setAttrs(arrow.port, { cx: start.x, cy: start.y, r: numbered ? 11 : 4 });
    setAttrs(arrow.portNumber, { x: start.x, y: start.y + 0.5 });
    arrow.portNumber.style.display = numbered ? '' : 'none';

    // Arrowhead along the curve's last direction
    const ax = end.x - c2.x;
    const ay = end.y - c2.y;
    const al = Math.hypot(ax, ay) || 1;
    const ux = ax / al;
    const uy = ay / al;
    const size = 10;
    const back = { x: end.x - ux * size, y: end.y - uy * size };
    arrow.head.setAttribute('d', `M${end.x},${end.y} L${back.x - uy * size * 0.55},${back.y + ux * size * 0.55} L${back.x + uy * size * 0.55},${back.y - ux * size * 0.55} Z`);
  }

  // --- Starting and ending --------------------------------------------------------------
  function goTo(index) {
    if (!tour) return;
    tour.index = Math.max(0, Math.min(tour.def.steps.length - 1, index));
    renderStep();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); endTour(); return; }
    if (e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowRight' && !tour.ui.next.disabled) goTo(tour.index + 1);
    if (e.key === 'ArrowLeft' && tour.index > 0) goTo(tour.index - 1);
  }

  function startTour(key) {
    const def = TOURS[key];
    const app = window.LorentzApp;
    if (!def || !app) return;
    endTour();
    app.applyScenario(key);
    const card = buildCard();
    const overlay = buildOverlay();
    tour = { key, def, app, index: 0, ui: { ...card, ...overlay }, arrows: [], holes: [] };
    document.documentElement.classList.add('ltour-active');
    document.addEventListener('keydown', onKey);
    renderStep();
    tour.frame = requestAnimationFrame(layout);
  }

  function endTour() {
    if (!tour) return;
    cancelAnimationFrame(tour.frame);
    tour.ui.card.remove();
    tour.ui.svg.remove();
    document.removeEventListener('keydown', onKey);
    document.documentElement.classList.remove('ltour-active');
    tour = null;
    const button = document.getElementById('scenarioTourBtn');
    if (button) button.focus({ preventScroll: true });
  }

  // --- The Tour button ------------------------------------------------------------------
  function setUp() {
    const select = document.getElementById('scenarioSelect');
    const button = document.getElementById('scenarioTourBtn');
    const sync = () => {
      const def = TOURS[select.value];
      button.hidden = !def;
      button.title = def ? `Take a step-by-step tour of ${def.title.toLowerCase()}` : '';
    };
    select.addEventListener('change', () => { endTour(); sync(); });
    button.addEventListener('click', () => startTour(select.value));
    sync();
    const params = new URLSearchParams(window.location.search);
    if (params.has('tour') && TOURS[select.value]) startTour(select.value);
  }

  if (window.LorentzApp) setUp();
  else window.addEventListener('lorentz:ready', setUp, { once: true });
})();
