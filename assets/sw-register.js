(() => {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  let updateBanner;
  let updateBannerStyle;
  let dismissedBuild = '';
  let refreshing = false;
  let newWorker;
  let currentRegistration = null;
  let updateFallbackTimer = 0;
  let updateNeeded = false;
  // Set only in the tab whose Update button was pressed: that tab reloads when the
  // new worker takes over; other tabs keep their banner, so no work is lost.
  let updateRequested = false;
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
      channel.port1.onmessage = (event) => {
        resolve(event.data);
      };
      worker.postMessage(message, [channel.port2]);
      setTimeout(() => resolve(null), timeoutMs);
    });
  };

  // A busy worker can take a while to answer, so ask again with longer to wait
  // before giving up; no answer would mean a prompt even in an unchanged app.
  const getWorkerVersions = async (worker) => {
    for (const timeoutMs of [3000, 10000]) {
      const info = await askWorker(worker, { type: 'GET_VERSION_MAP' }, timeoutMs);
      if (info) return info;
    }
    return null;
  };

  let waitingBuild = '';

  const checkUpdateNeeded = async (waitingWorker) => {
    if (!navigator.serviceWorker.controller) {
      return false;
    }

    try {
      const [activeInfo, newInfo] = await Promise.all([
        getWorkerVersions(navigator.serviceWorker.controller),
        getWorkerVersions(waitingWorker)
      ]);

      if (!newInfo || !activeInfo) {
        return true;
      }
      waitingBuild = newInfo.buildId || '';

      const activeVersions = activeInfo.appVersions || {};
      const activeBuild = activeInfo.buildId;

      const newVersions = newInfo.appVersions || {};
      const newBuild = newInfo.buildId;

      const activeVer = activeVersions[currentAppGroup] || activeBuild;
      const newVer = newVersions[currentAppGroup] || newBuild;

      console.info(`[PanPhy Labs] App: ${currentAppGroup}, Active Version: ${activeVer}, New Version: ${newVer}`);

      return activeVer !== newVer;
    } catch (e) {
      console.warn('[PanPhy Labs] Failed to compare version maps', e);
      return true;
    }
  };

  const handleUpdate = async (waitingWorker) => {
    const needed = await checkUpdateNeeded(waitingWorker);
    if (needed && waitingBuild && waitingBuild === dismissedBuild) {
      // Dismissing hides the prompt for that build only; a later build asks again.
      return;
    }
    if (needed) {
      updateNeeded = true;
      showUpdateBanner(waitingWorker, waitingBuild);
    } else {
      console.info(`[PanPhy Labs] Background update available but not required for current app (${currentAppGroup}).`);
    }
  };

  const completeRefresh = () => {
    if (refreshing) {
      return;
    }
    refreshing = true;
    if (updateFallbackTimer) {
      window.clearTimeout(updateFallbackTimer);
      updateFallbackTimer = 0;
    }
    removeUpdateBanner();
    window.location.reload();
  };

  const startUpdateFallback = () => {
    if (updateFallbackTimer) {
      window.clearTimeout(updateFallbackTimer);
    }

    updateFallbackTimer = window.setTimeout(() => {
      // Some browser/tab states may not emit controllerchange in-place.
      // Fall back to a hard reload so users are never stuck on "Updating...".
      completeRefresh();
    }, 5000);
  };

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

  const showUpdateBanner = (worker, build) => {
    if (updateBanner || refreshing) {
      return;
    }

    newWorker = worker;

    updateBannerStyle = document.createElement('style');
    updateBannerStyle.textContent = `
      /* Spectrum colors, written out because the banner also appears on pages without design.css. */
      .panphy-update { position: fixed; left: 50%; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%);
        z-index: 2147483000; box-sizing: border-box; display: flex; align-items: center; gap: 10px;
        width: max-content; max-width: min(440px, calc(100vw - 32px));
        padding: 10px 10px 10px 18px; border: 1px solid #CDD2DE; border-radius: 16px; background: #FFFFFF; color: #0B0D14;
        box-shadow: 0 24px 60px -18px rgba(28, 40, 90, .35); font: 600 15px/1.35 'Figtree', system-ui, -apple-system, "Segoe UI", sans-serif;
        animation: panphy-update-in .28s ease-out; }
      .panphy-update p { margin: 0; flex: 1; }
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
      @keyframes panphy-update-in { from { opacity: 0; transform: translate(-50%, 12px); } }
      @media (prefers-reduced-motion: reduce) { .panphy-update { animation: none; } }
      @media print { .panphy-update { display: none !important; } }`;
    document.head.appendChild(updateBannerStyle);

    updateBanner = document.createElement('div');
    updateBanner.className = 'panphy-update';
    updateBanner.setAttribute('role', 'status');
    updateBanner.setAttribute('aria-live', 'polite');

    const message = document.createElement('p');
    message.textContent = 'A new version is ready.';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'panphy-update-action';
    button.textContent = 'Update';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'panphy-update-close';
    closeButton.setAttribute('aria-label', 'Dismiss');
    closeButton.textContent = '×';
    closeButton.addEventListener('click', () => {
      dismissedBuild = build || '';
      // Dismissed: do not reload this tab if another tab applies the update.
      updateNeeded = false;
      removeUpdateBanner();
    });

    button.addEventListener('click', () => {
      if (refreshing) {
        return;
      }
      button.disabled = true;
      closeButton.disabled = true;
      button.textContent = 'Updating...';
      updateRequested = true;

      // Always apply the newest worker: one that arrived after the banner
      // appeared replaces the worker the banner was shown for.
      const waitingWorker = (currentRegistration && currentRegistration.waiting) || newWorker;
      if (!waitingWorker || waitingWorker.state === 'redundant') {
        const installing = currentRegistration && currentRegistration.installing;
        if (installing) {
          // A newer worker is still downloading: wait for it, then apply it.
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed') {
              installing.postMessage({ type: 'SKIP_WAITING' });
            } else if (installing.state === 'activated' || installing.state === 'redundant') {
              completeRefresh();
            }
          });
          return;
        }
        completeRefresh();
        return;
      }

      // If the worker has already activated (e.g. from another tab or fast transition),
      // reload immediately instead of waiting for statechange or fallback timer.
      if (waitingWorker.state === 'activated') {
        completeRefresh();
        return;
      }

      waitingWorker.addEventListener('statechange', () => {
        if (waitingWorker.state === 'activated') {
          completeRefresh();
        }
      });

      startUpdateFallback();
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    });

    updateBanner.append(message, button, closeButton);
    document.body.appendChild(updateBanner);
  };

  // Once installed, a new worker waits; prompt if there is an existing controller.
  // With no controller this is the very first install, so there is nothing to update.
  const watchedWorkers = new WeakSet();
  const watchInstalling = (registration, installingWorker) => {
    if (watchedWorkers.has(installingWorker)) return;
    watchedWorkers.add(installingWorker);
    installingWorker.addEventListener('statechange', () => {
      if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
        handleUpdate(registration.waiting || installingWorker);
      }
    });
  };

  const listenForUpdates = (registration) => {
    // If a worker is already waiting, it's ready to take over
    if (registration.waiting) {
      handleUpdate(registration.waiting);
    }
    // The browser checks for a new worker as the page loads, so one may already be
    // installing: its updatefound event fired before this script could listen.
    if (registration.installing) {
      watchInstalling(registration, registration.installing);
    }

    registration.addEventListener('updatefound', () => {
      if (registration.installing) watchInstalling(registration, registration.installing);
    });
  };

  // A worker that installed while a deployment was still reaching GitHub's servers
  // can hold old copies of this app's files under the new build, and then no
  // update is ever offered. Ask the newest worker to compare its copies with the
  // server (it decides how often); if it replaced any, offer the update.
  const verifyFreshness = async (registration) => {
    if (!navigator.serviceWorker.controller || registration.installing || updateBanner || refreshing) {
      return;
    }
    const waitingWorker = registration.waiting;
    const result = await askWorker(
      waitingWorker || registration.active,
      { type: 'VERIFY_APP', group: currentAppGroup },
      120000
    );
    if (!result || !result.updated || updateBanner || refreshing) {
      return;
    }
    console.info(`[PanPhy Labs] Replaced ${result.updated} outdated cached file(s) for app: ${currentAppGroup}`);
    if (waitingWorker) {
      // Its versions now differ from the active worker's, so the usual prompt applies.
      handleUpdate(waitingWorker);
      return;
    }
    // The active worker's cache is already corrected; Update only reloads the page.
    updateNeeded = true;
    showUpdateBanner(null, '');
  };

  const registerServiceWorker = async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        updateViaCache: 'none'
      });
      currentRegistration = registration;

      // Report the build from the service worker itself so there is no
      // second BUILD_ID constant to keep in sync with sw.js.
      getWorkerVersions(navigator.serviceWorker.controller || registration.active).then((info) => {
        if (info && info.buildId) {
          window.__BUILD_ID__ = info.buildId;
          console.info(`[PanPhy Labs] Build ${info.buildId}`);
        }
      });

      listenForUpdates(registration);

      // When the new worker takes over (activation completes and it claims clients),
      // we reload the page if this specific app needs the update.
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (updateRequested) {
          completeRefresh();
        } else if (updateNeeded) {
          // Another tab applied the update. Keep the banner; Update now only reloads.
          newWorker = null;
          console.info(`[PanPhy Labs] Update applied in another tab; reload to use it: ${currentAppGroup}`);
        } else {
          console.info(`[PanPhy Labs] Service Worker updated in background. No reload needed for app: ${currentAppGroup}`);
        }
      });

      // Check for updates while the page is open: every few minutes while it is
      // visible, and whenever it is shown, focused or back online. Each check
      // fetches sw.js, then lets the worker decide whether its cached copies of this
      // app are due for a comparison; checks less than a minute apart are skipped.
      let lastUpdateCheck = 0;
      const update = () => {
        if (document.visibilityState !== 'visible' || Date.now() - lastUpdateCheck < UPDATE_CHECK_MIN_GAP_MS) return;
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
