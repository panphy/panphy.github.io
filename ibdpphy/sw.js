// IB DP Physics resources service worker (scope: /ibdpphy/).
// Keeps pages fresh rather than offline: nothing is stored in Cache Storage.
// Pages revalidate with the server on every load (a cheap 304 when unchanged).
// Cloudflare, in front of GitHub Pages, keeps scripts, stylesheets and other
// files (not pages) at its edge for hours, so a plain request could pair a new
// page with older files. Every other file is therefore requested with the
// deployment's key in its query: a new deployment means new URLs, fetched once
// from GitHub and then cached as usual until the next one. If the network is
// down, the browser's HTTP cache is used.

const DEPLOY_PARAM = '__deploy';
const SETTLE_MS = 15 * 60 * 1000;
let deployTime = 0;
let deployKey = '';
let deployLookup = null;

// GitHub Pages stamps every file's Last-Modified with the deployment time, so a
// page's Last-Modified names the latest deployment. While a deployment is still
// reaching all of GitHub's servers, a file can come from a server that has not
// got it yet, and Cloudflare would keep that old copy under the new URL; so for
// the first 15 minutes the key also changes every minute.
function noteDeploy(response) {
  if (!response || !response.ok) return;
  const modified = Date.parse(response.headers.get('Last-Modified') || '');
  if (!modified || modified < deployTime) return;
  const now = Date.parse(response.headers.get('Date') || '') || Date.now();
  deployTime = modified;
  deployKey = String(modified / 1000) + (now - modified < SETTLE_MS ? `-${Math.floor(now / 60000)}` : '');
}

// After a restart the worker asks for the section's hub page once to learn the key.
async function currentDeployKey() {
  if (deployKey) return deployKey;
  if (!deployLookup) {
    deployLookup = fetch(self.registration.scope, { method: 'HEAD', cache: 'no-cache' })
      .then(noteDeploy, () => {})
      .finally(() => { deployLookup = null; });
  }
  await deployLookup;
  return deployKey;
}

// Everything without a file extension is a page or redirects to one. A PDF opened from
// a link is a navigation, but Cloudflare keeps it like any other file.
const isPage = (url) => !/\.(?!html$)[^./]+$/i.test(url.pathname);

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isPage(url) || url.searchParams.has(DEPLOY_PARAM)) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (isPage(url)) noteDeploy(res);
        return res;
      } catch (error) {
        try {
          return await fetch(req, { cache: 'only-if-cached', mode: 'same-origin' });
        } catch {
          throw error;
        }
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const key = await currentDeployKey();
    if (!key) {
      try {
        return await fetch(req, { cache: 'no-cache' });
      } catch (error) {
        return fetch(req, { cache: 'only-if-cached', mode: 'same-origin' });
      }
    }
    const keyed = new URL(url.href);
    keyed.searchParams.set(DEPLOY_PARAM, key);
    try {
      return await fetch(keyed.href, { credentials: req.credentials });
    } catch (error) {
      for (const offline of [keyed.href, req]) {
        try {
          return await fetch(offline, { cache: 'only-if-cached', mode: 'same-origin' });
        } catch {
          // Try the next copy.
        }
      }
      throw error;
    }
  })());
});
