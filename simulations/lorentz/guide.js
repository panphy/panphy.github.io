// Scenario guides: a dimmed page with spotlight holes, a card of numbered points, and an arrow
// from each numbered point to what it explains. The page stays usable under the overlay.
// Steps come from guides.js; the app's positions come from window.LorentzApp (app.js).
(function () {
  const { GUIDES } = window.LorentzGuides;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const EDGE = 16;          // space kept free at the viewport's edges
  const CARD_GAP = 44;      // room between the card and the spotlight, for the arrows
  const HOLE_PAD = 10;
  const POINT_RING = 11;
  const TAIL_INSET = 10;    // how far an arrow's tail reaches onto the card
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let guide = null;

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
    const svg = svgEl('svg', { class: 'lguide-overlay', 'aria-hidden': 'true' });
    const defs = svgEl('defs', {}, svg);
    const mask = svgEl('mask', { id: 'lguideMask', maskUnits: 'userSpaceOnUse' }, defs);
    const maskBase = svgEl('rect', { fill: 'white' }, mask);
    const holes = svgEl('g', { fill: 'black' }, mask);
    const dim = svgEl('rect', { class: 'lguide-dim', mask: 'url(#lguideMask)' }, svg);
    const outlines = svgEl('g', { class: 'lguide-outlines' }, svg);
    // Arrows sit above the card, so each one can start a little way onto it
    const arrowSvg = svgEl('svg', { class: 'lguide-overlay lguide-arrow-layer', 'aria-hidden': 'true' });
    const arrows = svgEl('g', { class: 'lguide-arrows' }, arrowSvg);
    document.body.appendChild(svg);
    document.body.appendChild(arrowSvg);
    return { svg, arrowSvg, maskBase, holes, dim, outlines, arrows };
  }

  function buildCard() {
    const card = el('section', 'lguide-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-labelledby', 'lguideTitle');
    card.tabIndex = -1;
    const close = el('button', 'lguide-close', card);
    close.type = 'button';
    close.setAttribute('aria-label', 'End the guide');
    close.title = 'End the guide (Esc)';
    close.textContent = '×';
    close.addEventListener('click', endGuide);
    const eyebrow = el('div', 'lguide-eyebrow', card);
    const progress = el('div', 'lguide-progress', card);
    const title = el('h2', 'lguide-title', card);
    title.id = 'lguideTitle';
    const points = el('ol', 'lguide-points', card);
    const tryBox = el('div', 'lguide-try', card);
    const status = el('div', 'lguide-status', card);
    status.setAttribute('aria-live', 'polite');
    const nav = el('div', 'lguide-nav', card);
    const back = el('button', 'lguide-button', nav);
    back.type = 'button';
    back.textContent = 'Back';
    back.addEventListener('click', () => goTo(guide.index - 1));
    const next = el('button', 'lguide-button lguide-button-primary', nav);
    next.type = 'button';
    next.addEventListener('click', () => {
      if (guide.index < guide.def.steps.length - 1) goTo(guide.index + 1);
      else endGuide();
    });
    document.body.appendChild(card);
    return { card, eyebrow, progress, title, points, tryBox, status, back, next };
  }

  function renderStep() {
    const { def, index, ui, app } = guide;
    const step = def.steps[index];
    if (step.prepare) step.prepare(app);
    guide.done = !step.try;
    guide.openedAt = performance.now();
    guide.scrollTarget = null;

    ui.eyebrow.textContent = `${def.title} · Step ${index + 1} of ${def.steps.length}`;
    ui.progress.replaceChildren(...def.steps.map((s, i) => {
      const seg = el('span', i < index ? 'is-past' : i === index ? 'is-current' : '');
      return seg;
    }));
    ui.title.textContent = step.title;

    // Numbered points carry an arrow; the others are plain bullets
    let number = 0;
    guide.arrows = [];
    ui.points.replaceChildren(...step.points.map(point => {
      const li = el('li', point.target ? 'has-target' : '');
      const badge = el('span', 'lguide-num', li);
      if (point.target) {
        number += 1;
        badge.textContent = String(number);
        guide.arrows.push({ point, li, badge, number });
      }
      const text = el('span', 'lguide-text', li);
      window.PanPhyMath.setMathHtml(text, point.text);
      return li;
    }));
    // Pointing at a numbered point picks out its arrow
    guide.arrows.forEach((arrow, i) => {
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
    guide.holes = (step.spotlight || []).map(spec => ({
      spec,
      hole: svgEl('rect', { rx: 12 }, ui.holes),
      outline: svgEl('rect', { rx: 12 }, ui.outlines)
    }));
    guide.arrows.forEach(arrow => {
      const g = svgEl('g', { class: 'lguide-arrow' }, ui.arrows);
      arrow.group = g;
      arrow.halo = svgEl('path', { class: 'lguide-arrow-halo' }, g);
      arrow.line = svgEl('path', { class: 'lguide-arrow-line' }, g);
      arrow.head = svgEl('path', { class: 'lguide-arrow-head' }, g);
      arrow.ring = svgEl('circle', { class: 'lguide-arrow-ring', r: POINT_RING }, g);
      arrow.box = svgEl('rect', { class: 'lguide-arrow-box', rx: 6 }, g);
      arrow.port = svgEl('circle', { class: 'lguide-arrow-port', r: 11 }, g);
      arrow.portNumber = svgEl('text', { class: 'lguide-arrow-number' }, g);
      arrow.portNumber.textContent = String(arrow.number);
    });
    updateDone();
    ui.card.focus({ preventScroll: true });
  }

  function setFocus(i) {
    guide.ui.arrowSvg.classList.toggle('has-focus', i >= 0);
    guide.arrows.forEach((arrow, j) => {
      arrow.group.classList.toggle('is-focus', i === j);
      arrow.li.classList.toggle('is-focus', i === j);
    });
  }

  function updateDone() {
    const step = guide.def.steps[guide.index];
    if (step.try && !guide.done && step.try.isDone(guide.app)) {
      guide.done = true;
      window.PanPhyMath.setMathHtml(guide.ui.status, step.try.done || 'Done.');
    }
    guide.ui.next.disabled = !guide.done;
    guide.ui.card.classList.toggle('is-done', !!step.try && guide.done);
  }

  // --- Layout, every frame --------------------------------------------------------------
  function placeCard(regions) {
    const { card } = guide.ui;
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
    if (!guide) return;
    const { ui, app } = guide;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    setAttrs(ui.svg, { viewBox: `0 0 ${vw} ${vh}`, width: vw, height: vh });
    setAttrs(ui.arrowSvg, { viewBox: `0 0 ${vw} ${vh}`, width: vw, height: vh });
    setAttrs(ui.maskBase, { width: vw, height: vh });
    setAttrs(ui.dim, { width: vw, height: vh });

    const regions = [];
    guide.holes.forEach(({ spec, hole, outline }) => {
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
    if (performance.now() - guide.openedAt < 800) scrollIntoView(regions, spot);

    const cardRect = rectOf(ui.card.getBoundingClientRect());
    const edgeStarts = [];
    guide.arrows.forEach(arrow => drawArrow(arrow, cardRect, app, edgeStarts));
    updateDone();
    guide.frame = requestAnimationFrame(layout);
  }

  // Bring the spotlight into view, above the card when it is docked. When it is too tall, show
  // what the arrows point at; failing that, its top.
  function scrollIntoView(regions, spot) {
    if (!regions.length) return;
    const vh = window.innerHeight;
    const bottomLimit = spot ? vh - EDGE : guide.ui.card.getBoundingClientRect().top - 24;
    const topLimit = EDGE + 8;
    const room = bottomLimit - topLimit;
    const targets = guide.arrows
      .map(arrow => targetGeometry(arrow.point.target, guide.app))
      .filter(Boolean)
      .map(g => g.rect || grow({ left: g.point.x, top: g.point.y, right: g.point.x, bottom: g.point.y }, POINT_RING));
    const fitsRoom = r => r.bottom - r.top <= room;
    const all = union(regions);
    const u = fitsRoom(all) ? all : targets.length && fitsRoom(union(targets)) ? union(targets) : regions[0];
    if (u.top >= topLimit && u.bottom <= bottomLimit) return;
    const shift = fitsRoom(u) ? u.top - topLimit - (room - (u.bottom - u.top)) / 2 : u.top - topLimit;
    // An absolute target, so asking again while a smooth scroll runs changes nothing
    const target = Math.round(window.scrollY + shift);
    if (guide.scrollTarget !== null && Math.abs(target - guide.scrollTarget) < 3) return;
    guide.scrollTarget = target;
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
    let numberSpot = null;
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
      start = { x, y };
      // Away from its point, the arrow repeats the number just outside the card
      numberSpot = { x, y: y + normal.y * 14 };
    }
    // The tail starts a little way onto the card
    const tail = { x: start.x - normal.x * TAIL_INSET, y: start.y - normal.y * TAIL_INSET };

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
    const d = `M${tail.x},${tail.y} L${start.x},${start.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`;
    arrow.halo.setAttribute('d', `M${start.x},${start.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`);
    arrow.line.setAttribute('d', d);
    arrow.port.style.display = arrow.portNumber.style.display = numberSpot ? '' : 'none';
    if (numberSpot) {
      setAttrs(arrow.port, { cx: numberSpot.x, cy: numberSpot.y });
      setAttrs(arrow.portNumber, { x: numberSpot.x, y: numberSpot.y + 0.5 });
    }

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
    if (!guide) return;
    guide.index = Math.max(0, Math.min(guide.def.steps.length - 1, index));
    renderStep();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); endGuide(); return; }
    if (e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowRight' && !guide.ui.next.disabled) goTo(guide.index + 1);
    if (e.key === 'ArrowLeft' && guide.index > 0) goTo(guide.index - 1);
  }

  function startGuide(key) {
    const def = GUIDES[key];
    const app = window.LorentzApp;
    if (!def || !app) return;
    endGuide();
    app.applyScenario(key);
    const card = buildCard();
    const overlay = buildOverlay();
    guide = { key, def, app, index: 0, ui: { ...card, ...overlay }, arrows: [], holes: [] };
    document.documentElement.classList.add('lguide-active');
    document.addEventListener('keydown', onKey);
    renderStep();
    guide.frame = requestAnimationFrame(layout);
  }

  function endGuide() {
    if (!guide) return;
    cancelAnimationFrame(guide.frame);
    guide.ui.card.remove();
    guide.ui.svg.remove();
    guide.ui.arrowSvg.remove();
    document.removeEventListener('keydown', onKey);
    document.documentElement.classList.remove('lguide-active');
    guide = null;
    const button = document.getElementById('scenarioGuideBtn');
    if (button) button.focus({ preventScroll: true });
  }

  // --- The Guide button ------------------------------------------------------------------
  function setUp() {
    const select = document.getElementById('scenarioSelect');
    const button = document.getElementById('scenarioGuideBtn');
    const sync = () => {
      const def = GUIDES[select.value];
      button.hidden = !def;
      button.title = def ? `A step-by-step guide to ${def.title.toLowerCase()}` : '';
    };
    select.addEventListener('change', () => { endGuide(); sync(); });
    button.addEventListener('click', () => startGuide(select.value));
    sync();
    const params = new URLSearchParams(window.location.search);
    if (params.has('guide') && GUIDES[select.value]) startGuide(select.value);
  }

  if (window.LorentzApp) setUp();
  else window.addEventListener('lorentz:ready', setUp, { once: true });
})();
