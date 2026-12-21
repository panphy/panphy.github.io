// Slide navigation shared by the unit companion decks: scaling, keyboard /
// touch / button controls, step reveals, URL hash and fullscreen. Student
// revision notes beneath the slide come from deck-notes.js.
// Each deck fills its diagrams first through window.DeckFigures.render().
// A deck with maths loads MathJax first; the deck waits for it to typeset.
(() => {
  const SLIDE_W = 1600;
  const SLIDE_H = 900;
  const state = { index: 0, slides: [] };

  const deck = document.getElementById('deck');
  const stage = document.getElementById('stage');
  const counter = document.getElementById('counter');
  const progress = document.getElementById('progress-bar');
  const prevButton = document.getElementById('prev');
  const nextButton = document.getElementById('next');
  const fullscreenButton = document.getElementById('fullscreen');
  const thumbs = document.getElementById('thumbs');
  const thumbsToggle = document.getElementById('thumbs-toggle');
  const THUMB_W = 184;
  const THUMBS_KEY = `${document.body.dataset.deckKey || 'companion'}-deck-thumbs-hidden`;
  const deckTitle = document.body.dataset.deckTitle || document.title;

  // A landscape phone fills the screen with the slide, as when presenting.
  const LANDSCAPE_PHONE = window.matchMedia('screen and (orientation: landscape) and (max-height: 500px)');

  function fit() {
    const box = stage.getBoundingClientRect();
    const full = document.body.classList.contains('is-fullscreen') || LANDSCAPE_PHONE.matches;
    const pad = full ? 0 : 28;
    const scale = Math.min((box.width - pad * 2) / SLIDE_W, (box.height - pad * 2) / SLIDE_H);
    const left = (box.width - SLIDE_W * scale) / 2 - (full ? 0 : 6 * scale);
    // Fullscreen pins the slide to the top, so its year bar and badge stay at the top of a screen taller than 16:9.
    const top = full ? 0 : (box.height - SLIDE_H * scale) / 2 - 6 * scale;
    deck.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
    // The band left under the slide on a screen taller than 16:9, where the Triple flag hangs.
    deck.style.setProperty('--fs-extra', `${full ? Math.max(0, box.height / scale - SLIDE_H) : 0}px`);
  }

  // A figure can sit later in the markup while revealing before nearby text.
  const orderedSteps = slide => [...slide.querySelectorAll('.step')]
    .sort((a, b) => Number(a.dataset.stepOrder || 0) - Number(b.dataset.stepOrder || 0));
  const hiddenSteps = slide => orderedSteps(slide).filter(step => !step.classList.contains('shown'));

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
      if (current && document.body.classList.contains('show-thumbs')) thumb.scrollIntoView({ block: 'nearest' });
    });
    if (window.DeckNotes) window.DeckNotes.show(slide);
    if (location.hash !== `#${n}`) history.replaceState(null, '', `#${n}`);
    const name = slide.dataset.title;
    document.title = name && name !== deckTitle ? `${name} — ${deckTitle}` : deckTitle;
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
    const shown = orderedSteps(slide).filter(step => step.classList.contains('shown'));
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
    const scale = THUMB_W / SLIDE_W;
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
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      copy.querySelectorAll('.charge-dot').forEach(node => node.remove());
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

  function init() {
    if (window.DeckFigures) window.DeckFigures.render();
    // Typeset the diagram labels before the thumbnails copy them, then follow redraws.
    window.DeckMath?.labels(deck);
    window.DeckMath?.watch(deck);
    state.slides = [...deck.querySelectorAll('.slide')];
    if (window.DeckNotes) window.DeckNotes.collect(state.slides);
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
    window.addEventListener('hashchange', () => {
      const n = parseInt(location.hash.slice(1), 10);
      if (Number.isFinite(n) && n - 1 !== state.index) show(n - 1);
    });
    window.addEventListener('beforeprint', () => state.slides.forEach(slide => slide.querySelectorAll('.step').forEach(step => step.classList.add('shown'))));
  }

  // A deck that loads MathJax is typeset first, so thumbnails copy the finished maths.
  // Without MathJax (or offline) the deck starts straight away.
  Promise.resolve(window.MathJax?.startup?.promise).then(init, init);
})();
