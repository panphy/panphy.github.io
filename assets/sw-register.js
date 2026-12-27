(() => {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  let updateBanner;
  let updateBannerStyle;
  let dismissedVersion = '';
  let offeredVersion = '';
  let applying = false;
  let currentRegistration;
  // Keep the version this document opened with, even if another tab activates a worker.
  let runningWorker = navigator.serviceWorker.controller;
  let runningVersion;
  const UPDATE_CHECK_INTERVAL_MS = 10 * 60 * 1000;
  const UPDATE_CHECK_MIN_GAP_MS = 60 * 1000;

  // Keep in step with getAssetGroup in sw.js, which versions each app's files.
  const getAppGroup = (pathname) => {
    if (pathname === '/' || pathname === '/index.html') return 'core';
    if (pathname.startsWith('/simulations/lorentz')) return 'lorentz';
    const match = pathname.match(/^\/[^/]+\/([^/.]+)/);
    return match ? match[1] : 'core';
  };

  const currentAppGroup = getAppGroup(window.location.pathname);

  const askWorker = (worker, message, timeoutMs) => {
    return new Promise((resolve) => {
      if (!worker) {
        resolve(null);
        return;
      }
      const channel = new MessageChannel();
      const finish = (data) => {
        clearTimeout(timer);
        channel.port1.close();
        resolve(data);
      };
      const timer = setTimeout(() => finish(null), timeoutMs);
      channel.port1.onmessage = (event) => finish(event.data);
      try {
        worker.postMessage(message, [channel.port2]);
      } catch {
        finish(null); // A newer worker may have replaced this one.
      }
    });
  };

  const getVersion = async (worker) => {
    if (!worker) return null;
    for (const timeout of [3000, 10000]) {
      const info = await askWorker(worker, { type: 'GET_VERSION_MAP' }, timeout);
      if (info?.appVersions?.[currentAppGroup]) return info;
    }
    return null;
  };

  const readRunningVersion = () => {
    runningWorker ??= navigator.serviceWorker.controller;
    if (!runningVersion && runningWorker) {
      runningVersion = getVersion(runningWorker).then((info) => {
        if (info) window.__BUILD_ID__ = info.buildId;
        else runningVersion = null; // Retry on the next check.
        return info?.appVersions[currentAppGroup];
      });
    }
    return runningVersion;
  };
  readRunningVersion();

  // Cloudflare can serve an older sw.js than the one running (sw.js refuses to
  // install it, but a worker left from before may still be waiting). Never offer to go back.
  const BUILD_ID_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
  const isOlderBuild = (buildId) => BUILD_ID_PATTERN.test(buildId || '')
    && BUILD_ID_PATTERN.test(window.__BUILD_ID__ || '') && buildId < window.__BUILD_ID__;

  let comparison = 0;
  const compareVersions = async () => {
    const sequence = ++comparison;
    const registration = currentRegistration;
    const worker = registration.waiting || registration.active;
    const [running, latest] = await Promise.all([readRunningVersion(), getVersion(worker)]);
    if (sequence !== comparison || !running || !latest || applying || worker !== (registration.waiting || registration.active)) return;
    const version = latest.appVersions[currentAppGroup];
    if (version === running || version === dismissedVersion || isOlderBuild(latest.buildId)) {
      removeUpdateBanner();
    } else {
      offeredVersion = version;
      showUpdateBanner();
    }
  };

  // Check the server again on click. An already waiting worker can be several
  // releases behind. Only finish when the newest worker controls this document.
  // onStage hears 'downloading' (with a percentage once the installing worker
  // reports one; workers from before it did never do), then 'finishing', and
  // 'blocked' when only another tab can be holding up the switch.
  const applyLatest = (registration, onStage) => new Promise((resolve, reject) => {
    const previousActive = registration.active;
    let poll;
    let target;
    let requested;
    let requestedAt = 0;
    let cancelled;
    let stopped;
    let finished = false;
    let percent = null;
    let deadline;
    const progress = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('panphy-update-progress');
    const finish = (error) => {
      finished = true;
      progress?.close();
      clearTimeout(deadline);
      clearInterval(poll);
      if (error) reject(error);
      else resolve();
    };
    // Give up after two minutes without progress, not while a slow download still advances.
    const restartDeadline = () => {
      clearTimeout(deadline);
      deadline = setTimeout(() => finish(new Error('Update timed out')), 120000);
    };
    restartDeadline();
    if (progress) {
      progress.onmessage = ({ data }) => {
        if (finished || typeof data?.percent !== 'number') return;
        percent = data.percent;
        restartDeadline();
        if (registration.installing) onStage('downloading', percent);
      };
    }
    const advance = () => {
      // A failed install with nothing else to apply leaves the tab open for Retry.
      // An install also fails when the check fetched an older sw.js than one
      // already installed (see sw.js); then the waiting worker is applied.
      if (target?.state === 'redundant' && !registration.installing && registration.active === previousActive
          && !registration.waiting) {
        finish(new Error('Update installation was interrupted'));
        return;
      }
      target = registration.installing || registration.waiting || registration.active;
      if (registration.installing) onStage('downloading', percent);
      else if (target && target === stopped && target === registration.waiting && performance.now() - requestedAt > 8000) onStage('blocked');
      else onStage('finishing');
      if (target && target === registration.waiting && target !== requested) {
        try {
          target.postMessage({ type: 'SKIP_WAITING' });
          requested = target;
          requestedAt = performance.now();
        } catch (error) {
          finish(error);
        }
      } else if (target && target === requested && target === registration.waiting && cancelled !== target
          && performance.now() - requestedAt > 1500) {
        // Chrome lets the new worker take over only once the running one has no work
        // left, so a repair or freshness check still downloading holds up the update:
        // ask it to stop. Only now, because waking a stopped worker delays the switch.
        cancelled = target;
        try {
          registration.active?.postMessage({ type: 'CANCEL_BACKGROUND_WORK' });
        } catch {
          // A newer worker may have replaced it.
        }
      } else if (target && target === cancelled && target === registration.waiting && stopped !== target
          && performance.now() - requestedAt > 4000) {
        // A request of this page that never finishes counts as the running worker's
        // work too. The page is about to reload, so drop whatever it is still loading.
        stopped = target;
        try {
          registration.active?.postMessage({ type: 'DROP_PAGE_REQUESTS' });
        } catch {
          // A newer worker may have replaced it.
        }
      } else if (target?.state === 'activated' && navigator.serviceWorker.controller === target) {
        finish();
      }
    };
    registration.update().then(() => {
      if (finished) return;
      poll = setInterval(advance, 150);
      advance();
    }, finish);
  });

  const removeUpdateBanner = () => {
    if (!updateBanner) {
      return;
    }
    updateBanner.remove();
    updateBanner = null;
    if (updateBannerStyle) {
      updateBannerStyle.remove();
      updateBannerStyle = null;
    }
  };

  const showUpdateBanner = () => {
    if (updateBanner) {
      return;
    }

    updateBannerStyle = document.createElement('style');
    updateBannerStyle.textContent = `
      /* Spectrum colors, written out because the banner also appears on pages without design.css. */
      .panphy-update { position: fixed; left: 50%; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%);
        z-index: 2147483000; box-sizing: border-box; display: flex; align-items: center; gap: 10px;
        width: max-content; max-width: min(440px, calc(100vw - 32px));
        padding: 10px 10px 10px 18px; border: 1px solid #CDD2DE; border-radius: 16px; background: #FFFFFF; color: #0B0D14;
        box-shadow: 0 24px 60px -18px rgba(28, 40, 90, .35); font: 600 15px/1.35 'Figtree', system-ui, -apple-system, "Segoe UI", sans-serif;
        animation: panphy-update-in .28s ease-out; }
      .panphy-update-text { flex: 1; }
      .panphy-update p { margin: 0; }
      .panphy-update-percent { font-family: 'IBM Plex Mono', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
      .panphy-update-bar { height: 4px; margin-top: 6px; border-radius: 2px; background: #DDE2EC; overflow: hidden; }
      .panphy-update-bar[hidden] { display: none; }
      .panphy-update-bar i { display: block; width: 0; height: 100%; border-radius: 2px; background: #1C64D8; transition: width .2s linear; }
      /* No percentage to show: a moving segment says the update is still working. */
      .panphy-update-bar:not([aria-valuenow]) i { width: 35%; transition: none; animation: panphy-update-busy 1.3s ease-in-out infinite alternate; }
      .panphy-update button { box-sizing: border-box; flex: none; width: auto; min-height: 48px; margin: 0; border-radius: 12px; box-shadow: none;
        font: inherit; letter-spacing: normal; text-transform: none; transform: none; cursor: pointer; }
      /* Outrank page-wide button:hover:not(:disabled) rules so the label stays readable. */
      .panphy-update button.panphy-update-action { padding: 0 18px; border: 2px solid #1C64D8; background: #1C64D8; color: #fff; font-weight: 700; white-space: nowrap; }
      .panphy-update button.panphy-update-action:hover:not(:disabled) { border-color: #1550B3; background: #1550B3; color: #fff; }
      .panphy-update .panphy-update-action:disabled { opacity: .75; cursor: progress; }
      .panphy-update .panphy-update-close { min-width: 48px; padding: 0; border: 0; background: transparent; color: inherit; font-size: 26px; font-weight: 700; line-height: 1; }
      .panphy-update button:focus-visible { outline: 3px solid rgba(28, 100, 216, .38); outline-offset: 2px; }
      :root[data-theme="dark"] .panphy-update { border-color: #333A4C; background: #151821; color: #F1F3F9; box-shadow: 0 24px 70px -20px rgba(0, 0, 0, .7); }
      :root[data-theme="dark"] .panphy-update button.panphy-update-action { border-color: #54A6FF; background: #54A6FF; color: #04101F; }
      :root[data-theme="dark"] .panphy-update button.panphy-update-action:hover:not(:disabled) { border-color: #82BEFF; background: #82BEFF; color: #04101F; }
      :root[data-theme="dark"] .panphy-update button:focus-visible { outline-color: rgba(84, 166, 255, .42); }
      :root[data-theme="dark"] .panphy-update-bar { background: #333A4C; }
      :root[data-theme="dark"] .panphy-update-bar i { background: #54A6FF; }
      @keyframes panphy-update-busy { from { transform: translateX(0); } to { transform: translateX(186%); } }
      @keyframes panphy-update-in { from { opacity: 0; transform: translate(-50%, 12px); } }
      @media (prefers-reduced-motion: reduce) { .panphy-update { animation: none; }
        .panphy-update-bar:not([aria-valuenow]) i { width: 100%; animation: panphy-update-pulse 1.6s ease-in-out infinite alternate; } }
      @keyframes panphy-update-pulse { from { opacity: .35; } }
      @media print { .panphy-update { display: none !important; } }`;
    document.head.appendChild(updateBannerStyle);

    updateBanner = document.createElement('div');
    updateBanner.className = 'panphy-update';
    updateBanner.setAttribute('role', 'status');
    updateBanner.setAttribute('aria-live', 'polite');

    const message = document.createElement('p');
    message.textContent = 'A new version is ready.';

    const bar = document.createElement('div');
    bar.className = 'panphy-update-bar';
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', 'Update progress');
    bar.hidden = true;
    const fill = document.createElement('i');
    bar.append(fill);

    const text = document.createElement('div');
    text.className = 'panphy-update-text';
    text.append(message, bar);

    // The banner is a live region, so its words change only with the stage; the
    // percentage is hidden from screen readers, which can read the bar's value.
    const percentLabel = document.createElement('span');
    percentLabel.className = 'panphy-update-percent';
    percentLabel.setAttribute('aria-hidden', 'true');
    const STAGE_TEXT = { checking: 'Checking... ', downloading: 'Loading... ', finishing: 'Finishing... ',
      blocked: 'Another PanPhy tab is still loading. Close it to finish. ' };
    let shownStage = '';
    const showStage = (stage, percent = null) => {
      if (stage !== shownStage) {
        shownStage = stage;
        message.replaceChildren(STAGE_TEXT[stage], percentLabel);
        bar.hidden = false;
      }
      const label = percent === null ? '' : `${percent}%`;
      if (percentLabel.textContent !== label) percentLabel.textContent = label;
      if (percent === null) {
        bar.removeAttribute('aria-valuenow');
        fill.style.width = '';
      } else {
        bar.setAttribute('aria-valuenow', percent);
        fill.style.width = `${percent}%`;
      }
    };

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'panphy-update-action';
    button.textContent = 'Update';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'panphy-update-close';
    closeButton.setAttribute('aria-label', 'Dismiss');
    closeButton.textContent = '×';
    // Closing the banner during an update lets it finish in the background, without reloading this tab.
    let closed = false;
    closeButton.addEventListener('click', () => {
      closed = true;
      dismissedVersion = offeredVersion;
      removeUpdateBanner();
    });

    button.addEventListener('click', async () => {
      if (applying) return;
      applying = true;
      button.disabled = true;
      text.style.minWidth = `${text.offsetWidth}px`; // Keep the banner's size as the words change.
      showStage('checking');
      try {
        await applyLatest(currentRegistration, showStage);
        if (closed) {
          applying = false;
          return;
        }
        window.location.reload();
        // Still here: the visitor chose to stay when the page warned about unsaved
        // work (timers wait for that dialog). Offer the update again.
        setTimeout(() => {
          applying = false;
          shownStage = '';
          bar.hidden = true;
          message.textContent = 'A new version is ready.';
          button.disabled = false;
        }, 3000);
      } catch {
        applying = false;
        shownStage = '';
        bar.hidden = true;
        message.textContent = 'Could not finish the update.';
        button.textContent = 'Retry';
        button.disabled = false;
      }
    });

    updateBanner.append(text, button, closeButton);
    document.body.appendChild(updateBanner);
  };

  // Once installed, a new worker waits; prompt if there is an existing controller.
  // With no controller this is the very first install, so there is nothing to update.
  const watchedWorkers = new WeakSet();
  const watchInstalling = (installingWorker) => {
    if (watchedWorkers.has(installingWorker)) return;
    watchedWorkers.add(installingWorker);
    installingWorker.addEventListener('statechange', () => {
      if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
        compareVersions();
      }
    });
  };

  const listenForUpdates = (registration) => {
    // If a worker is already waiting, it's ready to take over
    if (registration.waiting) {
      compareVersions();
    }
    // The browser checks for a new worker as the page loads, so one may already be
    // installing: its updatefound event fired before this script could listen.
    if (registration.installing) {
      watchInstalling(registration.installing);
    }

    registration.addEventListener('updatefound', () => {
      if (registration.installing) watchInstalling(registration.installing);
    });
  };

  // A worker that installed while a deployment was still reaching GitHub's servers
  // can hold old copies of this app's files under the new build, and then no
  // update is ever offered. Ask the newest worker to compare its copies with the
  // server (it decides how often); if it replaced any, offer the update.
  const verifyFreshness = async (registration) => {
    if (registration.installing || applying || !(await readRunningVersion())) return;
    if (!updateBanner) {
      await askWorker(registration.waiting || registration.active,
        { type: 'VERIFY_APP', group: currentAppGroup }, 120000);
    }
    // Compare even when another tab repaired the cache, or a previous version
    // lookup timed out and the same worker is still waiting.
    await compareVersions();
  };

  const registerServiceWorker = async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        updateViaCache: 'none'
      });
      currentRegistration = registration;

      listenForUpdates(registration);
      navigator.serviceWorker.addEventListener('controllerchange', compareVersions);

      // Check for updates while the page is open: every few minutes while it is
      // visible, and whenever it is shown, focused or back online. Each check
      // fetches sw.js, then lets the worker decide whether its cached copies of this
      // app are due for a comparison; checks less than a minute apart are skipped.
      let lastUpdateCheck = 0;
      const update = () => {
        if (applying || document.visibilityState !== 'visible' || Date.now() - lastUpdateCheck < UPDATE_CHECK_MIN_GAP_MS) return;
        lastUpdateCheck = Date.now();
        registration.update().catch(() => { }).then(() => verifyFreshness(registration));
      };
      update();
      setInterval(update, UPDATE_CHECK_INTERVAL_MS);
      document.addEventListener('visibilitychange', update);
      window.addEventListener('focus', update);
      window.addEventListener('online', update);
    } catch (err) {
      console.warn('Service Worker registration failed', err);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerServiceWorker, { once: true });
  } else {
    registerServiceWorker();
  }
})();
