// PanPhy3D's modules load each other with one shared version query, the one the page loads app.js
// with, so a changed module reaches users at once rather than after Cloudflare's edge lets go of
// the old one. Every importer must name a module by the same URL, or the browser loads it twice.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (file) => fs.readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
const modules = fs.readdirSync(new URL('../js/', import.meta.url)).filter((name) => name.endsWith('.js'));
const version = read('tools/panphy3d.html').match(/panphy3d\/js\/app\.js\?v=(\w+)/)[1];

test('every module import between PanPhy3D modules carries the app version', () => {
  for (const name of modules) {
    const source = read(`tools/panphy3d/js/${name}`);
    const local = [...source.matchAll(/(?:from\s+|import\(\s*|new URL\(\s*)'(\.{1,2}\/[^']+\.js[^']*)'/g)].map((m) => m[1]);
    for (const url of local) assert.match(url, new RegExp(`^\\./[\\w.-]+\\.js\\?v=${version}$`), `${name} loads ${url}`);
  }
});

test('the offline lists name every module with the app version', () => {
  for (const file of ['sw.js', 'index.html']) {
    const listed = [...read(file).matchAll(/'\/tools\/panphy3d\/js\/([^']+)'/g)].map((m) => m[1]).sort();
    assert.deepEqual(listed, modules.map((name) => `${name}?v=${version}`).sort(), file);
  }
});

// The app's parts run in the order app.js lists: each imports the one before it first, and app.js
// loads the last. The page names every part, so that they are fetched as it is read.
test('the parts of the app are chained in the order app.js gives, and the page preloads them', () => {
  const entry = read('tools/panphy3d/js/app.js');
  const parts = [...entry.matchAll(/^ {5}(app-[\w-]+\.js) /gm)].map((m) => m[1]);
  assert.deepEqual([...parts].sort(), modules.filter((name) => name.startsWith('app-')).sort());
  parts.forEach((name, i) => {
    const first = read(`tools/panphy3d/js/${name}`).match(/^import [^;]+;/m)[0];
    if (i) assert.equal(first, `import './${parts[i - 1]}?v=${version}';`, name);
    else assert.doesNotMatch(first, /app-/, name);
  });
  assert.ok(entry.includes(`import('./${parts[parts.length - 1]}?v=${version}')`));
  const preloaded = [...read('tools/panphy3d.html').matchAll(/<link rel="modulepreload" href="panphy3d\/js\/([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(preloaded, parts.map((name) => `${name}?v=${version}`));
});

// The page fetches the engine itself as it opens, before app.js has loaded: not on a phone, by the
// same test app.js makes, and the same file the worker would fetch, measured against the same size.
test('the page fetches the engine the worker would, and not on a phone', () => {
  const page = read('tools/panphy3d.html');
  const phone = (source) => source.match(/matchMedia\('([^']*pointer: coarse[^']*)'\)/)[1];
  assert.equal(phone(page), phone(read('tools/panphy3d/js/app.js')));
  const worker = read('tools/panphy3d/js/kernel.worker.js');
  assert.ok(page.includes(`fetch('${worker.match(/const WASM_URL = '([^']+)'/)[1]}')`));
  assert.ok(page.includes(`come / ${worker.match(/const WASM_BYTES = (\d+)/)[1]})`));
});
