(function () {
  const SELECTOR = '[data-panphy-fullscreen]';

  // Enter fullscreen: 4 outer corner L-shapes (corners of the frame)
  // Exit fullscreen: 2 diagonal arrows pointing inward
  const ICONS = {
    enter: `
      <svg class="panphy-fs-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>
      </svg>`,
    exit: `
      <svg class="panphy-fs-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M20 4l-6 6M14 5.5V10h4.5M4 20l6-6M10 18.5V14H5.5"/>
      </svg>`
  };

  function isFullscreen(target) {
    if (target) {
      return document.fullscreenElement === target || document.webkitFullscreenElement === target;
    }
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function getTarget(button) {
    const val = button.getAttribute('data-panphy-fullscreen');
    if (val) {
      const el = document.querySelector(val);
      if (el) return el;
    }
    return document.documentElement;
  }

  function syncButton(button) {
    if (!button) return;
    const full = isFullscreen(getTarget(button));
    const isDark = getCurrentTheme() === 'dark';

    button.classList.add('panphy-fullscreen-button');
    button.classList.toggle('is-fullscreen', full);
    button.classList.toggle('is-dark', isDark);

    button.setAttribute('aria-pressed', String(full));
    button.setAttribute('aria-label', full ? 'Exit fullscreen' : 'Enter fullscreen');
    button.setAttribute('title', full ? 'Exit fullscreen' : 'Enter fullscreen');

    const state = full ? 'exit' : 'enter';
    if (button.dataset.panphyFsState !== state || !button.querySelector('.panphy-fs-icon')) {
      button.innerHTML = ICONS[state];
      button.dataset.panphyFsState = state;
    }
  }

  function syncAll() {
    document.querySelectorAll(SELECTOR).forEach(syncButton);
  }

  function requestFullscreen(el) {
    if (el.requestFullscreen) return el.requestFullscreen();
    // Safari's older prefixed calls return nothing, not a promise.
    if (el.webkitRequestFullscreen) return Promise.resolve(el.webkitRequestFullscreen());
    return Promise.resolve();
  }

  function exitFullscreen() {
    if (document.exitFullscreen) return document.exitFullscreen();
    if (document.webkitExitFullscreen) return Promise.resolve(document.webkitExitFullscreen());
    return Promise.resolve();
  }

  function mountButton(button) {
    if (button.dataset.panphyFsReady === 'true') return;
    button.dataset.panphyFsReady = 'true';

    syncButton(button);

    button.addEventListener('click', () => {
      const target = getTarget(button);
      if (isFullscreen(target)) {
        exitFullscreen().catch(() => {});
      } else {
        requestFullscreen(target).catch(() => {});
      }
    });
  }

  function initAddedNodes(node) {
    if (!(node instanceof Element)) return;
    if (node.matches(SELECTOR)) mountButton(node);
    node.querySelectorAll(SELECTOR).forEach(mountButton);
  }

  function init() {
    document.querySelectorAll(SELECTOR).forEach(mountButton);
  }

  document.addEventListener('fullscreenchange', syncAll);
  document.addEventListener('webkitfullscreenchange', syncAll);
  window.addEventListener('panphy:theme-change', syncAll);

  new MutationObserver(() => syncAll())
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  if (document.body) {
    new MutationObserver((mutations) => {
      mutations.forEach((m) => m.addedNodes.forEach(initAddedNodes));
    }).observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      new MutationObserver((mutations) => {
        mutations.forEach((m) => m.addedNodes.forEach(initAddedNodes));
      }).observe(document.body, { childList: true, subtree: true });
    });
  }

  window.PanPhyFullscreen = { sync: syncButton, syncAll, isFullscreen: () => isFullscreen() };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
