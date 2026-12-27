// Run with node .github/scripts/update-check.mjs. Serve small successive releases
// using the site's actual registration scripts and service workers in fresh Chrome.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkPages, ROOT, sleep } from './headless.mjs';

const read = (file) => readFileSync(`${ROOT}/${file}`, 'utf8');
const timer = '/for_teachers/timer.html';
const collision = '/simulations/collision.html';
const textures = '/assets/three-textures.js';
const rootClient = '/assets/sw-register.js';
const cached = [timer, collision, textures, rootClient];
const rootWorker = read('sw.js');
let build = 1;
// Builds are named by their time, as in sw.js.
const buildId = (n) => new Date(Date.UTC(2025, 0, 1, 0, n)).toISOString().replace('.000Z', 'Z');
let appRevision = 1;
let textureRevision = 1;
let moduleRevision = 1;
let fontCssRevision = 1;
const edge = new Map(); // Cloudflare's copies of files other than pages, by full URL.
let failCheck = false;
let fileDelay = 0; // Hold each precached file back a little longer than the one before.

function fixture(path) {
  if (path === '/sw.js') return rootWorker
    .replace(/^const BUILD_ID = .*?;/m, `const BUILD_ID = '${buildId(build)}';`)
    .replace(/const ASSETS_TO_CACHE = \[[\s\S]*?\n\];/, `const ASSETS_TO_CACHE = ${JSON.stringify(cached)};`);
  if (path === rootClient || /^\/(gcsephy|ibdpphy)\/sw(-register)?\.js$/.test(path)) return read(path);
  if (path === textures) return `window.textureRevision = ${textureRevision}`;
  if (path === collision || path === timer) {
    const script = path === collision ? `<script src="${textures}"></script>` : '';
    return `<p id="revision">${path === collision ? appRevision : 1}</p>${script}<script defer src="${rootClient}"></script>`;
  }
  if (path.endsWith('/lesson.html')) {
    const scope = path.split('/')[1];
    return `<link rel="stylesheet" href="/gcsephy/font.css"><script type="module" src="lesson.js"></script>
      <script defer src="/${scope}/sw-register.js"></script>`;
  }
  if (path.endsWith('/lesson.js')) return "import './model.js';";
  if (path.endsWith('/model.js')) return `window.moduleRevision = ${moduleRevision}`;
  if (path === '/gcsephy/font.css') return `:root { --font-revision: ${fontCssRevision}; }`;
}

async function serve(req, res) {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/stalled') {
    req.socket.once('end', () => res.destroy()); // Or this process would never exit.
    return res.writeHead(200, { 'Content-Type': 'text/plain' }).write('never finished');
  }
  if (path === '/sw.js' && failCheck) return res.writeHead(503).end();
  if (fileDelay && cached.includes(path) && req.url.includes('?v=')) await sleep(fileDelay * (cached.indexOf(path) + 1));
  if (path.endsWith('/sheet.pdf')) {
    if (!edge.has(req.url)) edge.set(req.url, String(build));
    return res.writeHead(200, { 'Content-Type': 'text/plain' }).end(edge.get(req.url));
  }
  const body = fixture(path);
  if (body === undefined) return res.writeHead(404).end();
  const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store',
    'Last-Modified': new Date(Date.UTC(2025, 0, 1, 0, build)).toUTCString() }).end(body);
}

async function waitFor(tab, predicate, arg) {
  const deadline = Date.now() + 15000;
  do {
    if (await tab.evaluate(predicate, arg)) return;
    await sleep(75);
  } while (Date.now() < deadline);
  throw new Error(`Timed out waiting for ${predicate}`);
}

const update = (tab) => tab.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
const focus = (tab) => tab.evaluate(() => {
  const next = Date.now() + 65000;
  Date.now = () => next;
  window.dispatchEvent(new Event('focus'));
});
const clickUpdate = (tab) => tab.evaluate(() => document.querySelector('.panphy-update-action').click());

async function checkPublished(tab) {
  await tab.open(timer.slice(1), 100);
  await waitFor(tab, (id) => navigator.serviceWorker.controller && window.__BUILD_ID__ === id, buildId(1));
  build++;
  textureRevision++;
  await update(tab);
  await waitFor(tab, async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting));
  await sleep(300);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.panphy-update'))), false);

  // A waiting worker with temporarily unavailable versions supplies no evidence
  // that this app changed. Its map must be checked again on a later focus.
  await tab.evaluate(async (id) => {
    const cache = await caches.open(`panphy-labs-precache-${id}`);
    const saved = await cache.match('/__app-versions__');
    await cache.put('/saved-versions', saved);
    await cache.put('/__app-versions__', new Response('{}'));
  }, buildId(2));
  await tab.open(collision.slice(1), 250);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.panphy-update'))), false);
  await tab.evaluate(async (id) => {
    const cache = await caches.open(`panphy-labs-precache-${id}`);
    await cache.put('/__app-versions__', await cache.match('/saved-versions'));
  }, buildId(2));
  await focus(tab);
  await waitFor(tab, () => Boolean(document.querySelector('.panphy-update-action')));
  assert.equal(await tab.evaluate(() => window.textureRevision), 1);
  await tab.send('Runtime.evaluate', { expression: "window.otherApp = window.open(location.href, 'otherApp')", userGesture: true });
  await waitFor(tab, () => Boolean(window.otherApp?.document.querySelector('.panphy-update')));
  await tab.evaluate(() => { window.otherApp.unsaved = true; });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 1, mobile: false });
  failCheck = true;
  await clickUpdate(tab);
  await waitFor(tab, () => document.querySelector('.panphy-update-action')?.textContent === 'Retry');
  assert.equal(await tab.evaluate(() => window.textureRevision), 1);

  failCheck = false;
  build += 2;
  appRevision = build;
  fileDelay = 500;
  await clickUpdate(tab);
  // The banner follows the files being cached.
  for (const percent of ['25', '50', '75']) {
    await waitFor(tab, (value) => document.querySelector('.panphy-update-bar')?.getAttribute('aria-valuenow') === value
      && document.querySelector('.panphy-update p').textContent === `Loading... ${value}%`, percent);
  }
  fileDelay = 0;
  await waitFor(tab, (id) => document.querySelector('#revision')?.textContent === '4' && window.__BUILD_ID__ === id, buildId(4));
  assert.equal(await tab.evaluate(() => window.textureRevision), 2);
  await tab.send('Runtime.evaluate', { expression: "window.otherApp = window.open('', 'otherApp')", userGesture: true });
  assert.equal(await tab.evaluate(() => Boolean(window.otherApp.unsaved && window.otherApp.document.querySelector('.panphy-update'))), true);
  await tab.evaluate(() => window.otherApp.document.querySelector('.panphy-update-action').click());
  await waitFor(tab, () => window.otherApp.document.querySelector('#revision')?.textContent === '4');
  await tab.evaluate(() => window.otherApp.close());
  await update(tab);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.panphy-update'))), false);

  // Cloudflare can serve an older sw.js, with older files, after a newer one. It must
  // not be installed or offered; otherwise Update goes back and the next check
  // offers the newer build again, round and round.
  const latest = build;
  build = latest - 1;
  appRevision = build;
  await update(tab);
  await sleep(500);
  assert.equal(await tab.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting)), false);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.panphy-update'))), false);
  build = latest;
  appRevision = build;
  await focus(tab);
  await sleep(500);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.panphy-update'))), false);
  assert.equal(await tab.evaluate(() => window.__BUILD_ID__), buildId(latest));

  // An older sw.js fetched by the click's own check still applies the newer waiting build.
  build = latest + 1;
  appRevision = build;
  await focus(tab);
  await waitFor(tab, () => Boolean(document.querySelector('.panphy-update-action')));
  build = latest - 1;
  // A request of the page that never finishes must not hold the banner at "Finishing...".
  await tab.evaluate(() => { fetch('/stalled').then((response) => response.text()).catch(() => {}); });
  await clickUpdate(tab);
  await waitFor(tab, (id) => window.__BUILD_ID__ === id && document.readyState === 'complete', buildId(latest + 1));
  assert.equal(await tab.evaluate(() => document.querySelector('#revision')?.textContent), String(latest + 1));
  await sleep(500);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.panphy-update'))), false);
  build = latest + 1;
}

async function checkSection(tab, scope) {
  const path = `${scope}/lesson.html`;
  await tab.open(path, 100);
  await waitFor(tab, () => navigator.serviceWorker.controller?.scriptURL.includes(location.pathname.split('/')[1] + '/sw.js'));
  await tab.open(path, 350);
  build++;
  await focus(tab);
  await sleep(300);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.gcse-update'))), false);

  // The module is only referenced by an import. The IB page also loads a GCSE stylesheet.
  build++;
  if (scope === 'gcsephy') moduleRevision++;
  else fontCssRevision++;
  await focus(tab);
  await waitFor(tab, () => Boolean(document.querySelector('.gcse-update-reload')));
  build += 2;
  moduleRevision++;
  await tab.evaluate(() => document.querySelector('.gcse-update-reload').click());
  await waitFor(tab, () => window.moduleRevision && document.readyState === 'complete' && !document.querySelector('.gcse-update'));
  assert.equal(await tab.evaluate(() => window.moduleRevision), moduleRevision);
  assert.equal(await tab.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--font-revision').trim()), String(fontCssRevision));
  await sleep(250);
  await focus(tab);
  await sleep(300);
  assert.equal(await tab.evaluate(() => Boolean(document.querySelector('.gcse-update'))), false);

  // A PDF opened from a link is not a page: Cloudflare keeps its old copy after a new release.
  for (let release = 0; release < 2; release++) {
    await tab.open(`${scope}/sheet.pdf`, 100);
    assert.equal(await tab.evaluate(() => document.body.textContent), String(build));
    build++;
    await tab.open(path, 100);
  }
}

await checkPages(['updates'], {
  serve,
  setup: async (tab) => {
    await tab.send('Network.setBypassServiceWorker', { bypass: false });
    await tab.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  },
  check: async (tab) => {
    await checkPublished(tab);
    for (const scope of ['gcsephy', 'ibdpphy']) await checkSection(tab, scope);
  },
  report: () => console.log('Passed published app, GCSE and IB update checks')
});
