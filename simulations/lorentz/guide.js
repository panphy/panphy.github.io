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
    card.addEventListener('pointerdown', startDrag);
    eyebrow.title = 'Drag the card to move it';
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
    guide.manual = null;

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
      arrow.marker = svgEl('circle', { class: 'lguide-marker', r: 11 }, g);
      arrow.markerNumber = svgEl('text', { class: 'lguide-marker-number' }, g);
      arrow.markerNumber.textContent = String(arrow.number);
    });
    updateDone();
    ui.card.focus({ preventScroll: true });
  }

  // --- Dragging the card ----------------------------------------------------------------
  // The card can be moved aside to show what it covers; it stays where it is put until the step
  // changes, and its arrows follow it.
  function clampManual(left, top) {
    const { card } = guide.ui;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    return {
      left: Math.max(EDGE - card.offsetWidth + 80, Math.min(vw - 80, left)),
      top: Math.max(topEdge(), Math.min(vh - 48, top))
    };
  }

  function startDrag(e) {
    if (!guide || e.button !== 0 || e.target.closest('button, a, input, select, textarea')) return;
    const { card } = guide.ui;
    const start = { x: e.clientX, y: e.clientY };
    let origin = null;
    const move = ev => {
      if (ev.pointerId !== e.pointerId || !guide) return;
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!origin) {
        if (Math.hypot(dx, dy) < 4) return;
        // Leave the dock (or the computed spot) from where the card is drawn now
        const r = card.getBoundingClientRect();
        card.classList.remove('is-docked');
        origin = { left: r.left, top: r.top };
        card.classList.add('is-dragging');
      }
      ev.preventDefault();
      guide.manual = clampManual(origin.left + dx, origin.top + dy);
    };
    // On the window, so a quick move that leaves the card before the drag begins is not lost
    const end = ev => {
      if (ev.pointerId !== e.pointerId) return;
      card.classList.remove('is-dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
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
  // The card sits right of the spotlight, else left of it, else below it (scrolling the page to
  // make room); failing those it docks at the bottom.
  function topEdge() {
    return EDGE + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--standalone-top')) || 0);
  }

  // The card's size as it floats, even while docked (wider and shorter there), so the choice of
  // place does not flip between the two every frame
  function floatingSize() {
    const { card } = guide.ui;
    const docked = card.classList.contains('is-docked');
    if (docked) card.classList.remove('is-docked');
    const size = { width: card.offsetWidth, height: card.offsetHeight };
    if (docked) card.classList.add('is-docked');
    return size;
  }

  function chooseMode(u, size) {
    const vw = document.documentElement.clientWidth;
    const tall = topEdge() + (u.bottom - u.top) + CARD_GAP + size.height + EDGE <= window.innerHeight;
    if (u.right + CARD_GAP + size.width <= vw - EDGE) return 'right';
    if (u.left - CARD_GAP - size.width >= EDGE) return 'left';
    if (tall) return 'below';
    return 'docked';
  }

  function cardPosition(mode, u, size) {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const clampTop = y => Math.max(topEdge(), Math.min(vh - EDGE - size.height, y));
    const clampLeft = x => Math.max(EDGE, Math.min(vw - EDGE - size.width, x));
    if (mode === 'right') return { left: u.right + CARD_GAP, top: clampTop(u.top) };
    if (mode === 'left') return { left: u.left - CARD_GAP - size.width, top: clampTop(u.top) };
    return { left: clampLeft(u.left), top: u.bottom + CARD_GAP };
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

    const size = floatingSize();
    const u = regions.length ? union(regions) : null;
    let mode = u ? chooseMode(u, size) : 'center';
    if (guide.manual) {
      // A moved card: arrows leave the side that faces the spotlight
      guide.manual = clampManual(guide.manual.left, guide.manual.top);
      const middle = u ? (u.left + u.right) / 2 : vw / 2;
      mode = guide.manual.left + size.width / 2 < middle ? 'left' : 'right';
    }
    guide.mode = mode;
    ui.card.classList.toggle('is-docked', mode === 'docked');
    // The numbers sit on the side the arrows leave from, facing what they point at
    ui.card.classList.toggle('numbers-right', mode === 'left');
    if (guide.manual) {
      ui.card.style.left = `${Math.round(guide.manual.left)}px`;
      ui.card.style.top = `${Math.round(guide.manual.top)}px`;
    } else if (mode === 'docked') {
      ui.card.style.left = '';
      ui.card.style.top = '';
    } else {
      const spot = u ? cardPosition(mode, u, size) : { left: (vw - size.width) / 2, top: (vh - size.height) / 2 };
      ui.card.style.left = `${Math.round(spot.left)}px`;
      ui.card.style.top = `${Math.round(spot.top)}px`;
    }
    // Keep checking while the page settles (fonts, math, layout) after the step opens
    if (u && !guide.manual && performance.now() - guide.openedAt < 800) scrollIntoView(regions, mode, size);

    const cardRect = rectOf(ui.card.getBoundingClientRect());
    guide.arrows.forEach((arrow, i) => drawArrow(arrow, i, cardRect, app));
    updateDone();
    guide.frame = requestAnimationFrame(layout);
  }

  // Bring the spotlight into view, with the card's room below it when the card goes there, or
  // above the card when it is docked. When that is too tall, show what the arrows point at;
  // failing that, its top.
  function scrollIntoView(regions, mode, size) {
    const vh = window.innerHeight;
    const topLimit = topEdge() + 8;
    const bottomLimit = mode === 'docked' ? guide.ui.card.getBoundingClientRect().top - 24 : vh - EDGE;
    const room = bottomLimit - topLimit;
    const extra = mode === 'below' ? CARD_GAP + size.height : 0;
    const targets = guide.arrows
      .map(arrow => targetGeometry(arrow.point.target, guide.app))
      .filter(Boolean)
      .map(g => g.rect || grow({ left: g.point.x, top: g.point.y, right: g.point.x, bottom: g.point.y }, POINT_RING));
    const fitsRoom = r => r.bottom - r.top + extra <= room;
    const all = union(regions);
    const u = fitsRoom(all) ? all : targets.length && fitsRoom(union(targets)) ? union(targets) : regions[0];
    const block = { top: u.top, bottom: u.bottom + extra };
    if (block.top >= topLimit && block.bottom <= bottomLimit) return;
    const height = block.bottom - block.top;
    const shift = height <= room ? block.top - topLimit - (room - height) / 2 : block.top - topLimit;
    // An absolute target, so asking again while a smooth scroll runs changes nothing
    const target = Math.round(window.scrollY + shift);
    if (guide.scrollTarget !== null && Math.abs(target - guide.scrollTarget) < 3) return;
    guide.scrollTarget = target;
    window.scrollTo({ top: target, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  // A target's number: up and left of a point, or on the top left corner of a box
  function drawMarker(arrow, geom) {
    let spot;
    if (geom.point) {
      const d = (POINT_RING + 12) / Math.SQRT2;
      spot = { x: geom.point.x - d, y: geom.point.y - d };
      setAttrs(arrow.ring, { cx: geom.point.x, cy: geom.point.y });
      arrow.ring.style.display = '';
      arrow.box.style.display = 'none';
    } else {
      const r = geom.rect;
      spot = { x: r.left, y: r.top };
      setAttrs(arrow.box, { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top });
      arrow.ring.style.display = 'none';
      arrow.box.style.display = '';
    }
    setAttrs(arrow.marker, { cx: spot.x, cy: spot.y });
    setAttrs(arrow.markerNumber, { x: spot.x, y: spot.y + 0.5 });
  }

  // Each arrow starts at its point's number and leaves the card on that side: the left, or the
  // right when the card is left of the spotlight. It curves into a target beyond that side; to a
  // target above or below the card it first climbs the card's side, so it never crosses it.
  function drawArrow(arrow, index, card, app) {
    const geom = targetGeometry(arrow.point.target, app);
    arrow.group.style.display = geom ? '' : 'none';
    if (!geom) return;
    // With the card below the spotlight (narrow screens), arrows would have to cross the page:
    // each target gets its number instead
    const marked = guide.mode === 'below' || guide.mode === 'docked';
    [arrow.halo, arrow.line, arrow.head].forEach(node => { node.style.display = marked ? 'none' : ''; });
    arrow.marker.style.display = arrow.markerNumber.style.display = marked ? '' : 'none';
    if (marked) {
      drawMarker(arrow, geom);
      return;
    }
    const badge = arrow.badge.getBoundingClientRect();
    const by = badge.top + badge.height / 2;
    const tc = geom.point || { x: (geom.rect.left + geom.rect.right) / 2, y: (geom.rect.top + geom.rect.bottom) / 2 };

    const out = guide.mode === 'left' ? 1 : -1;
    const exit = { x: out < 0 ? card.left : card.right, y: by };
    const tail = { x: out < 0 ? badge.left - 2 : badge.right + 2, y: by };

    const beyond = out < 0 ? tc.x < card.left - CARD_GAP / 2 : tc.x > card.right + CARD_GAP / 2;
    const arrive = beyond ? { x: out, y: 0 } : { x: 0, y: tc.y < by ? -1 : 1 };

    let end;
    if (geom.point) {
      end = { x: tc.x - arrive.x * (POINT_RING + 3), y: tc.y - arrive.y * (POINT_RING + 3) };
      setAttrs(arrow.ring, { cx: tc.x, cy: tc.y });
      arrow.ring.style.display = '';
      arrow.box.style.display = 'none';
    } else {
      const r = geom.rect;
      setAttrs(arrow.box, { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top });
      if (arrive.x < 0) end = { x: r.right + 3, y: tc.y };
      else if (arrive.x > 0) end = { x: r.left - 3, y: tc.y };
      else if (arrive.y < 0) end = { x: tc.x, y: r.bottom + 3 };
      else end = { x: tc.x, y: r.top - 3 };
      arrow.ring.style.display = 'none';
      arrow.box.style.display = '';
    }

    let path;
    let c2;
    if (beyond) {
      const dist = Math.hypot(end.x - exit.x, end.y - exit.y);
      const c1 = { x: exit.x + out * Math.min(70, dist * 0.45), y: exit.y };
      c2 = { x: end.x - arrive.x * Math.min(70, dist * 0.35), y: end.y };
      path = `C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`;
    } else {
      // Up (or down) the card's side to its corner, then over to the target. The first point
      // keeps closest to the card, so the arrows nest instead of crossing.
      const reach = 22 + index * 16;
      const corner = { x: exit.x + out * reach, y: arrive.y < 0 ? card.top : card.bottom };
      const rise = Math.abs(corner.y - exit.y);
      const c1 = { x: exit.x + out * reach * 0.6, y: exit.y };
      const c1b = { x: corner.x, y: corner.y - arrive.y * Math.min(rise * 0.6, 60) };
      const span = Math.hypot(end.x - corner.x, end.y - corner.y);
      const c3 = { x: corner.x, y: corner.y + arrive.y * Math.min(span * 0.45, 90) };
      c2 = { x: end.x, y: end.y - arrive.y * Math.min(span * 0.4, 80) };
      path = `C${c1.x},${c1.y} ${c1b.x},${c1b.y} ${corner.x},${corner.y} C${c3.x},${c3.y} ${c2.x},${c2.y} ${end.x},${end.y}`;
    }
    arrow.halo.setAttribute('d', `M${exit.x},${exit.y} ${path}`);
    arrow.line.setAttribute('d', `M${tail.x},${tail.y} L${exit.x},${exit.y} ${path}`);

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
