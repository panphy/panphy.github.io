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
