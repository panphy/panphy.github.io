import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { FRONTS } from '../js/patterns.js'; import { missing, request } from '../js/fonts.js';

const at = (path) => new URL(`../${path}`, import.meta.url); const page = readFileSync(at('../mahjong.html'), 'utf8');
test('every module of the page is under one version, so that a browser never mixes old ones with new', () => {
  const version = page.match(/js\/main\.js\?v=(\w+)"/)[1]; const { imports } = JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1]);
  const used = new Set(); const read = (name) => { if (used.has(name)) return; used.add(name); for (const [, next] of readFileSync(at(`js/${name}`), 'utf8').matchAll(/from '\.\/([\w-]+\.js)'/g)) read(next); }; read('main.js'); used.delete('main.js');
  assert.deepEqual(Object.keys(imports).filter((k) => k.startsWith('./')).sort(), [...used].map((name) => `./mahjong/js/${name}`).sort());
  for (const name of used) assert.equal(imports[`./mahjong/js/${name}`], `./mahjong/js/${name}?v=${version}`);
  assert.match(page, new RegExp(`style\\.css\\?v=${version}"`)); assert.ok(readdirSync(at('js')).length >= used.size + 1);
});
test('everything the page and its styles point to is there', () => {
  for (const [, path] of page.matchAll(/(?:href|src)="(mahjong\/[^"?]+)/g)) assert.ok(existsSync(at(`../${path}`)), path);
  for (const [, path] of readFileSync(at('style.css'), 'utf8').matchAll(/url\(((?:img|fonts)\/[^)?]+)/g)) assert.ok(existsSync(at(path)), path);
});
test('letters of a font are asked for once each, in an address that keeps them whole', () => {
  assert.deepEqual(missing('Chiron Hei HK', '宜 忌宜A&'), ['&', 'A', '宜', '忌']);
  const url = new URL(request('Chiron Hei HK', ['&', '+', '#', '宜'])); assert.equal(url.searchParams.get('text'), '&+#宜'); assert.equal(url.searchParams.get('family'), 'Chiron Hei HK:wght@600..900');
});

test('nothing on the table shares its class with the sheets', () => {
  // The count after the dice was once called .tally too, and moved the score table on the results sheet over the winning hand.
  const html = readFileSync(new URL('../../mahjong.html', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes('h(`div.tally'), 'the score table');
  assert.doesNotMatch(html, /class="(?:[^"]* )?tally[ "]/);
});

test('a flower of the own seat keeps to its place', () => {
  // The button over the player's own portrait was once called .own too, and laid that flower on top of the next one, without its gold.
  assert.doesNotMatch(readFileSync(at('style.css'), 'utf8'), /(?<!\.flower)\.own\b/);
});

test('every front of the tiles has its pictures in both languages', () => {
  const css = readFileSync(at('style.css'), 'utf8'); const [, version] = css.match(/url\(img\/tiles\.webp\?v=(\d+)\)/); // one number in the three places that load them
  for (const front of FRONTS) for (const en of ['', '-en']) {
    const file = `img/tiles${front === FRONTS[0] ? '' : `-${front}`}${en}.webp`; assert.ok(existsSync(at(file)), file);
    assert.ok(css.includes(`[data-front="${front}"]${en ? ':lang(en)' : ''} { --faces: url(${file}?v=${version}); }`), file);
  }
  assert.ok(page.includes(`.webp?v=${version}\` }));`), 'the early request in the page'); assert.ok(readFileSync(at('js/table3d.js'), 'utf8').includes(`img/\${name}.webp?v=${version}\``), 'the table');
  assert.match(page, new RegExp(`\\[${FRONTS.map((f) => `'${f}'`).join(', ')}\\]\\.includes`), 'the early request in the page');
});
