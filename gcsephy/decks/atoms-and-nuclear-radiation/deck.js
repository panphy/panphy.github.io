// Slide navigation for the Atoms and Nuclear Radiation deck: scaling,
// keyboard / touch / button controls, step reveals, URL hash and fullscreen.
(() => {
  const SLIDE_W = 1600;
  const SLIDE_H = 900;
  const state = { index: 0, slides: [], scatter: null };

  const deck = document.getElementById('deck');
  const stage = document.getElementById('stage');
  const counter = document.getElementById('counter');
  const progress = document.getElementById('progress-bar');
  const prevButton = document.getElementById('prev');
  const nextButton = document.getElementById('next');
  const fullscreenButton = document.getElementById('fullscreen');
  const thumbs = document.getElementById('thumbs');
  const thumbsToggle = document.getElementById('thumbs-toggle');
  const THUMBS_KEY = 'atoms-radiation-deck-thumbs-hidden';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // A landscape phone fills the screen with the slide, as when presenting.
  const LANDSCAPE_PHONE = window.matchMedia('screen and (orientation: landscape) and (max-height: 500px)');

  function fit() {
    const box = stage.getBoundingClientRect();
    const full = document.body.classList.contains('is-fullscreen') || LANDSCAPE_PHONE.matches;
    const pad = full ? 0 : 16;
    const scale = Math.min((box.width - pad * 2) / SLIDE_W, (box.height - pad * 2) / SLIDE_H);
    const left = (box.width - SLIDE_W * scale) / 2;
    // Fullscreen pins the slide to the top, so its year bar and badge stay at the top of a screen taller than 16:9.
    const top = full ? 0 : (box.height - SLIDE_H * scale) / 2;
    deck.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
    // The band left under the slide on a screen taller than 16:9, where the Triple flag hangs.
    deck.style.setProperty('--fs-extra', `${full ? Math.max(0, box.height / scale - SLIDE_H) : 0}px`);
  }

  const hiddenSteps = slide => [...slide.querySelectorAll('.step:not(.shown)')];

  function show(index, { fromEnd = false } = {}) {
    state.index = Math.max(0, Math.min(state.slides.length - 1, index));
    state.slides.forEach((slide, i) => {
      const active = i === state.index;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
    });
    const slide = state.slides[state.index];
    slide.querySelectorAll('.step').forEach(step => step.classList.toggle('shown', fromEnd));
    const n = state.index + 1;
    const total = state.slides.length;
    counter.innerHTML = `<b>${String(n).padStart(2, '0')}</b> / ${String(total).padStart(2, '0')}`;
    progress.style.width = `${(n / total) * 100}%`;
    prevButton.disabled = state.index === 0;
    nextButton.disabled = state.index === total - 1 && !hiddenSteps(slide).length;
    // Keyboard focus in the sidebar follows the current slide, so no ring is left on the old thumbnail.
    const thumbFocused = thumbs.contains(document.activeElement);
    thumbs.querySelectorAll('.thumb').forEach((thumb, i) => {
      const current = i === state.index;
      thumb.setAttribute('aria-current', String(current));
      if (current && thumbFocused && document.activeElement !== thumb) thumb.focus({ preventScroll: true });
      if (current && document.body.classList.contains('show-thumbs')) thumb.scrollIntoView({ block: 'center' });
    });
    if (window.DeckNotes) window.DeckNotes.show(slide);
    if (location.hash !== `#${n}`) history.replaceState(null, '', `#${n}`);
    document.title = `${slide.dataset.title || 'Atoms and Nuclear Radiation'} — GCSE Physics`;
    setScatterActive();
  }

  function next() {
    const slide = state.slides[state.index];
    const pending = hiddenSteps(slide);
    if (pending.length) {
      pending[0].classList.add('shown');
      nextButton.disabled = state.index === state.slides.length - 1 && pending.length === 1;
      return;
    }
    if (state.index < state.slides.length - 1) show(state.index + 1);
  }

  function prev() {
    const slide = state.slides[state.index];
    const shown = slide.querySelectorAll('.step.shown');
    if (shown.length) {
      shown[shown.length - 1].classList.remove('shown');
      nextButton.disabled = false;
      return;
    }
    if (state.index > 0) show(state.index - 1, { fromEnd: true });
  }

  function onKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (thumbs.contains(event.target) && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      const index = state.index + (event.key === 'ArrowDown' ? 1 : -1);
      if (index >= 0 && index < state.slides.length) show(index);
      return;
    }
    if (event.target.closest('a, button') && (event.key === 'Enter' || event.key === ' ')) return;
    switch (event.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
        event.preventDefault(); next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        event.preventDefault(); prev(); break;
      case 'Home': event.preventDefault(); show(0); break;
      case 'End': event.preventDefault(); show(state.slides.length - 1); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'Escape': if (document.body.classList.contains('is-window-fullscreen')) setPresenting(false); break;
      case 't': case 'T': setThumbs(!document.body.classList.contains('show-thumbs')); break;
      default: break;
    }
  }

  // Thumbnail photos decode in the background, or each one coming near stalls the slide on screen. Not in
  // WebKit, which can leave a photo decoded that way blank.
  const DECODE_LATER = !/AppleWebKit/.test(navigator.userAgent) || /Chrome\//.test(navigator.userAgent);

  // A thumbnail holds its photos only while it is near the visible part of the sidebar. Otherwise
  // every photo in the deck stays decoded at once, and iPad browsers (all WebKit) run short of
  // memory and paint some photos on the slides as blank white boxes.
  function holdThumbImages(holder, near) {
    holder.querySelectorAll('img').forEach(img => {
      if (near && img.dataset.thumbSrc) {
        img.src = img.dataset.thumbSrc;
        delete img.dataset.thumbSrc;
      } else if (!near && img.getAttribute('src')) {
        img.dataset.thumbSrc = img.getAttribute('src');
        img.removeAttribute('src');
      }
    });
  }

  // Thumbnails are scaled copies of each slide, with steps shown and motion removed.
  function buildThumbs() {
    const scale = 184 / SLIDE_W;
    const nearView = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
      entries.forEach(entry => holdThumbImages(entry.target.querySelector('.thumb-slide'), entry.isIntersecting));
    }, { root: thumbs, rootMargin: '400px 0px' });
    state.slides.forEach((slide, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'thumb';
      button.setAttribute('aria-label', `Slide ${i + 1}: ${slide.dataset.title || ''}`);
      const copy = slide.cloneNode(true);
      copy.classList.remove('active');
      copy.querySelectorAll('.step').forEach(step => step.classList.add('shown'));
      copy.removeAttribute('aria-hidden');
      copy.querySelectorAll('.mover, [id]').forEach(node => (node.classList.contains('mover') ? node.remove() : node.removeAttribute('id')));
      copy.querySelectorAll('.pulse, .draw').forEach(node => node.classList.remove('pulse', 'draw'));
      button.innerHTML = `<span class="thumb-num">${i + 1}</span><span class="thumb-frame" aria-hidden="true"><span class="thumb-slide" style="transform: scale(${scale})"></span></span>`;
      const holder = button.querySelector('.thumb-slide');
      holder.appendChild(copy);
      holder.inert = true;
      if (nearView) {
        if (DECODE_LATER) holder.querySelectorAll('img').forEach(img => { img.decoding = 'async'; });
        holdThumbImages(holder, false);
        nearView.observe(button);
      }
      button.addEventListener('click', () => {
        // Focus explicitly: Safari does not focus buttons on pointer clicks.
        button.focus({ preventScroll: true });
        show(i);
      });
      thumbs.appendChild(button);
    });
  }

  function setThumbs(visible, remember = true) {
    document.body.classList.toggle('show-thumbs', visible);
    thumbsToggle.setAttribute('aria-pressed', String(visible));
    thumbsToggle.setAttribute('aria-label', visible ? 'Hide slide thumbnails' : 'Show slide thumbnails');
    if (remember) {
      try { if (visible) localStorage.removeItem(THUMBS_KEY); else localStorage.setItem(THUMBS_KEY, '1'); } catch (error) {}
    }
    fit();
    if (visible) thumbs.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' });
  }

  // Swipe left / right on touch screens.
  let touchStart = null;
  function onTouchStart(event) {
    if (event.touches.length !== 1) { touchStart = null; return; }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }
  function onTouchEnd(event) {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next(); else prev();
    }
  }

  // iPhone has no Fullscreen API, so presenting there fills the browser window
  // instead and shows a button to leave.
  const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const requestFullscreen = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  const exitButton = document.createElement('button');
  function setPresenting(on, inWindow = false) {
    document.body.classList.toggle('is-fullscreen', on);
    document.body.classList.toggle('is-window-fullscreen', on && inWindow);
    fullscreenButton.setAttribute('aria-pressed', String(on));
    fullscreenButton.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Present fullscreen');
    requestAnimationFrame(() => {
      fit();
      // The hidden sidebar could not follow the slides while presenting.
      if (!on && document.body.classList.contains('show-thumbs')) {
        thumbs.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' });
      }
    });
  }
  function toggleFullscreen() {
    if (fullscreenElement()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else if (requestFullscreen) {
      requestFullscreen.call(document.documentElement);
    } else {
      setPresenting(!document.body.classList.contains('is-fullscreen'), true);
    }
  }
  function onFullscreenChange() {
    setPresenting(!!fullscreenElement());
  }
  function buildExitButton() {
    exitButton.type = 'button';
    exitButton.className = 'exit-present';
    exitButton.setAttribute('aria-label', 'Exit fullscreen');
    exitButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    exitButton.addEventListener('click', () => setPresenting(false));
    document.body.appendChild(exitButton);
  }

  // iOS can keep a stale or over-tall layout viewport after the phone is
  // turned, which cuts the slide off with no way to scroll. Pin the layout to
  // the visible viewport and refit whenever the stage really changes size.
  function syncViewport() {
    const viewport = window.visualViewport;
    if (viewport && viewport.scale < 1.01) {
      const gap = Math.round(document.documentElement.clientHeight - viewport.offsetTop - viewport.height);
      document.documentElement.style.setProperty('--vv-bottom', `${gap > 1 ? gap : 0}px`);
      if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    }
    fit();
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SCATTER_INTERVAL = 420;

  function setScatterActive() {
    const scatter = state.scatter;
    if (!scatter) return;
    const active = scatter.svg.closest('.slide').classList.contains('active') && !reduceMotion.matches;
    if (active === scatter.active) return;
    scatter.active = active;
    scatter.svg.classList.toggle('scatter-playing', active);
    scatter.group.replaceChildren();
    scatter.particles = [];
    scatter.lastSpawn = null;
  }

  function spawnAlpha(time) {
    const scatter = state.scatter;
    const slot = scatter.count++ % 20;
    const kind = slot === 19 ? 'bounce' : [4, 11, 17].includes(slot) ? 'deflect' : 'straight';
    const startY = 210 + Math.random() * 40;
    let d, labelX, labelY, turnLength = 0;
    if (kind === 'straight') {
      d = `M140,${startY} L720,${startY}`;
    } else if (kind === 'deflect') {
      const direction = Math.random() < .5 ? -1 : 1;
      const endY = startY + direction * (28 + Math.random() * 48);
      const endX = 700 + Math.random() * 20;
      d = `M140,${startY} L520,${startY} L${endX},${endY}`;
      turnLength = 380;
      labelX = (520 + endX) / 2;
      labelY = (startY + endY) / 2 + direction * 30;
    } else {
      const direction = Math.random() < .5 ? -1 : 1;
      const endY = startY + direction * (70 + Math.random() * 35);
      const turnX = 490 + Math.random() * 25;
      const endX = 315 + Math.random() * 55;
      d = `M140,${startY} L${turnX},${startY} L${endX},${endY}`;
      turnLength = turnX - 140;
      labelX = endX;
      labelY = endY + direction * 25;
    }
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', `alpha-path ${kind}`);
    const particle = document.createElementNS(SVG_NS, 'circle');
    particle.setAttribute('r', '7');
    particle.setAttribute('fill', 'url(#g-alpha)');
    scatter.group.append(path, particle);
    let label = null;
    if (kind !== 'straight') {
      label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('x', labelX);
      label.setAttribute('y', labelY);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('class', 'lbl scatter-label');
      label.textContent = kind === 'bounce' ? 'bounce back' : 'small deflection';
      label.style.visibility = 'hidden';
      scatter.group.append(label);
    }
    const length = path.getTotalLength();
    path.style.strokeDasharray = String(length);
    path.style.strokeDashoffset = String(length);
    scatter.particles.push({ path, particle, label, length, turnLength, born: time, kind, travel: kind === 'bounce' ? 2900 : 2400 });
  }

  function animateScatter(time) {
    const scatter = state.scatter;
    if (!scatter?.active) return;
    if (scatter.lastSpawn === null || time - scatter.lastSpawn >= SCATTER_INTERVAL) {
      spawnAlpha(time);
      scatter.lastSpawn = time;
    }
    scatter.particles = scatter.particles.filter(item => {
      const age = time - item.born;
      const hold = item.kind === 'straight' ? 500 : 1400;
      const fade = item.kind === 'straight' ? 800 : 1500;
      if (age >= item.travel + hold + fade) {
        item.path.remove();
        item.particle.remove();
        item.label?.remove();
        return false;
      }
      const progress = Math.min(age / item.travel, 1);
      const point = item.path.getPointAtLength(item.length * progress);
      item.path.style.strokeDashoffset = String(item.length * (1 - progress));
      item.particle.setAttribute('cx', point.x);
      item.particle.setAttribute('cy', point.y);
      item.particle.style.visibility = progress < 1 ? 'visible' : 'hidden';
      const fadeProgress = Math.max(0, (age - item.travel - hold) / fade);
      const opacity = String((item.kind === 'straight' ? .55 : .95) * (1 - fadeProgress));
      item.path.style.opacity = opacity;
      if (item.label) {
        item.label.style.visibility = item.length * progress >= item.turnLength ? 'visible' : 'hidden';
        item.label.style.opacity = opacity;
      }
      return true;
    });
  }

  // Move electrons around their orbits on the visible slide only.
  function animateOrbits(time) {
    requestAnimationFrame(animateOrbits);
    if (reduceMotion.matches) return;
    animateScatter(time);
    const slide = state.slides[state.index];
    slide.querySelectorAll('[data-orbit]').forEach(node => {
      const [cx, cy, rx, ry, phase, period, tilt] = node.dataset.orbit.split(',').map(Number);
      const [x, y] = window.DeckFigures.orbitPoint(cx, cy, rx, ry, phase + (time / 1000) * (Math.PI * 2 / period), tilt);
      node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });
  }

  function init() {
    window.DeckFigures.render();
    // Typeset the diagram labels before the thumbnails copy them, then follow redraws.
    window.DeckMath?.labels(deck);
    window.DeckMath?.watch(deck);
    state.slides = [...deck.querySelectorAll('.slide')];
    if (window.DeckNotes) window.DeckNotes.collect(state.slides);
    const scatterSvg = deck.querySelector('[data-fig="scatter"] svg');
    state.scatter = { svg: scatterSvg, group: scatterSvg.querySelector('.scatter-live'), particles: [], lastSpawn: null, count: 0, active: false };
    state.slides.forEach((slide, i) => {
      const foot = slide.querySelector('.slide-foot [data-page]');
      if (foot) foot.textContent = String(i + 1).padStart(2, '0');
    });
    buildThumbs();
    let thumbsHidden = false;
    try { thumbsHidden = !!localStorage.getItem(THUMBS_KEY); } catch (error) {}
    setThumbs(!thumbsHidden, false);
    const fromHash = parseInt(location.hash.slice(1), 10);
    show(Number.isFinite(fromHash) ? fromHash - 1 : 0);
    syncViewport();

    prevButton.addEventListener('click', prev);
    nextButton.addEventListener('click', next);
    fullscreenButton.addEventListener('click', toggleFullscreen);
    thumbsToggle.addEventListener('click', () => setThumbs(!document.body.classList.contains('show-thumbs')));
    buildExitButton();
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    stage.addEventListener('touchstart', onTouchStart, { passive: true });
    stage.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', () => [0, 300, 800].forEach(delay => setTimeout(syncViewport, delay)));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', syncViewport);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
    reduceMotion.addEventListener('change', setScatterActive);
    window.addEventListener('hashchange', () => {
      const n = parseInt(location.hash.slice(1), 10);
      if (Number.isFinite(n) && n - 1 !== state.index) show(n - 1);
    });
    window.addEventListener('beforeprint', () => state.slides.forEach(slide => slide.querySelectorAll('.step').forEach(step => step.classList.add('shown'))));
    requestAnimationFrame(animateOrbits);
  }

  // MathJax typesets the slides first, so thumbnails copy the finished maths.
  // Without MathJax (offline) the deck starts straight away, showing the LaTeX source.
  Promise.resolve(window.MathJax?.startup?.promise).then(init, init);
})();
