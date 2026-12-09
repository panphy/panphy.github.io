// Registers the /gcsephy/ freshness worker (no offline caching; see sw.js) and
// offers a reload when a page that is already open changes on the server.
(() => {
  // A page can list data files it loads with fetch (space-separated, relative to
  // the page) in data-watch on this script tag, so edits to them offer a reload too.
  const extraWatch = ((document.currentScript && document.currentScript.dataset.watch) || '').split(/\s+/).filter(Boolean);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/gcsephy/sw.js', { scope: '/gcsephy/' }).catch(() => {});
    });
  }

  // Compare the page, its same-origin resources and any data-watch files with what they were
  // when the page opened (or, for an image added later, when it was first seen).
  // Several deployments since then still make one banner, and Reload loads the
  // latest of everything. It never reloads by itself, so a lesson in progress is
  // not interrupted.
  const CHECK_INTERVAL_MS = 5 * 60 * 1000;
  const MIN_GAP_MS = 60 * 1000;
  const state = { baseline: null, lastCheck: 0, checking: false, dismissed: '', banner: null };

  // Resource Timing also records nested module imports, CSS @imports, fonts
  // and CSS images. Keep entries as they arrive, before the timing buffer fills.
  const loadedAssets = new Set();
  const recordResources = (entries) => {
    for (const entry of entries) {
      const url = new URL(entry.name, location.href);
      if (url.protocol !== location.protocol || url.origin !== location.origin) continue;
      if (!/\.(?:m?js|css|woff2?|ttf|otf|svg|png|webp|jpe?g|gif|avif)$/i.test(url.pathname)) continue;
      if (url.searchParams.has('__deploy')) url.searchParams.delete('__deploy');
      loadedAssets.add(url.href);
    }
  };
  if (window.PerformanceObserver?.supportedEntryTypes?.includes('resource')) {
    new PerformanceObserver((list) => recordResources(list.getEntries())).observe({ type: 'resource', buffered: true });
  }

  function watchedUrls() {
    const urls = new Set([location.origin + location.pathname + location.search]);
    recordResources(performance.getEntriesByType('resource'));
    loadedAssets.forEach((url) => urls.add(url));
    const add = (value) => {
      if (!value) return;
      const url = new URL(value, location.href);
      if (url.protocol === location.protocol && url.origin === location.origin) urls.add(url.origin + url.pathname + url.search);
    };
    document.querySelectorAll('script[src]').forEach((el) => add(el.getAttribute('src')));
    document.querySelectorAll('link[rel~="stylesheet"][href]').forEach((el) => add(el.getAttribute('href')));
    document.querySelectorAll('img[src]').forEach((el) => add(el.getAttribute('src')));
    document.querySelectorAll('svg image').forEach((el) => add(el.getAttribute('href') || el.getAttribute('xlink:href')));
    extraWatch.forEach(add);
    return [...urls];
  }

  // Hash the content, not the ETag: GitHub Pages stamps every file's ETag and
  // Last-Modified with the deploy time, so those change on every deploy.
  // A 'no-cache' GET is usually a cheap 304 answered from the HTTP cache.
  async function fingerprint(url) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) return null;
      const bytes = new Uint8Array(await res.arrayBuffer()); // bytes, so images hash too
      let hash = 0x811c9dc5; // FNV-1a
      for (let i = 0; i < bytes.length; i++) {
        hash ^= bytes[i];
        hash = Math.imul(hash, 0x01000193);
      }
      return (hash >>> 0).toString(16) + ':' + bytes.length;
    } catch {
      return null; // offline or blocked: treat as unknown
    }
  }

  // The page goes first: the worker learns the latest deployment from it and asks
  // for the other files under that deployment's URLs (see sw.js).
  async function snapshot() {
    const urls = watchedUrls();
    const first = await fingerprint(urls[0]);
    const tags = [first, ...await Promise.all(urls.slice(1).map(fingerprint))];
    const map = {};
    urls.forEach((url, i) => { if (tags[i]) map[url] = tags[i]; });
    return map;
  }

  async function check() {
    if (state.checking || (state.baseline && document.visibilityState !== 'visible')) return;
    state.checking = true;
    state.lastCheck = Date.now();
    try {
      const now = await snapshot();
      if (!state.baseline) {
        state.baseline = now;
        return;
      }
      const changed = Object.keys(now).filter((url) => state.baseline[url] && state.baseline[url] !== now[url]);
      // A file first seen now (an image the page added after it opened) is watched from here on.
      Object.keys(now).forEach((url) => { if (!state.baseline[url]) state.baseline[url] = now[url]; });
      if (!changed.length) return;
      const signature = changed.sort().map((url) => url + '=' + now[url]).join('|');
      if (signature !== state.dismissed) showBanner(signature);
    } finally {
      state.checking = false;
    }
  }

  function showBanner(signature) {
    if (state.banner) {
      state.banner.dataset.signature = signature;
      return;
    }
    const style = document.createElement('style');
    style.textContent = `
      .gcse-update { position: fixed; left: max(16px, env(safe-area-inset-left)); bottom: max(16px, env(safe-area-inset-bottom));
        z-index: 2147483000; display: flex; align-items: center; gap: 10px; max-width: min(420px, calc(100vw - 32px));
        padding: 10px 10px 10px 16px; border: 2px solid #0a1326; border-radius: 14px; background: #fffdf6; color: #0a1326;
        box-shadow: 0 8px 24px rgba(10, 19, 38, .25); font: 600 15px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif; }
      .gcse-update p { margin: 0; flex: 1; }
      .gcse-update button { min-height: 44px; border-radius: 10px; font: inherit; cursor: pointer; }
      .gcse-update .gcse-update-reload { padding: 0 16px; border: 2px solid #0a1326; background: #0a1326; color: #fff; font-weight: 800; }
      .gcse-update .gcse-update-close { min-width: 44px; border: 0; background: transparent; color: inherit; font-size: 22px; line-height: 1; }
      .gcse-update button:focus-visible { outline: 3px solid #1479a8; outline-offset: 2px; }
      @media print { .gcse-update { display: none !important; } }`;
    document.head.appendChild(style);

    const banner = document.createElement('div');
    banner.className = 'gcse-update';
    banner.setAttribute('role', 'status');
    banner.dataset.signature = signature;
    banner.innerHTML = '<p>A newer version of this page is available.</p>'
      + '<button type="button" class="gcse-update-reload">Reload</button>'
      + '<button type="button" class="gcse-update-close" aria-label="Dismiss">×</button>';
    banner.querySelector('.gcse-update-reload').addEventListener('click', () => location.reload());
    banner.querySelector('.gcse-update-close').addEventListener('click', () => {
      state.dismissed = banner.dataset.signature; // show again only if something else changes
      banner.remove();
      style.remove();
      state.banner = null;
    });
    document.body.appendChild(banner);
    state.banner = banner;
  }

  function maybeCheck() {
    if (Date.now() - state.lastCheck >= MIN_GAP_MS) check();
  }

  window.addEventListener('load', () => {
    check();
    setInterval(check, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') maybeCheck(); });
    window.addEventListener('focus', maybeCheck);
    window.addEventListener('online', maybeCheck);
  });
})();
