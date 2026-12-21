const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../js/image-actions.js'), 'utf8').replace(/^import .*$/gm, '').replace(/export /g, '');
const { findSourceImages, locateSourceImage, rewriteSourceImage } = vm.runInNewContext(
  `${source}\n({ findSourceImages, locateSourceImage, rewriteSourceImage })`,
  { WeakMap }
);

function apply(text, image, change) {
  const edit = rewriteSourceImage(text, image, change);
  return text.slice(0, edit.start) + edit.replacement + text.slice(edit.end);
}

const inserted = '<p style="text-align: center;"><img src="https://example.com/a.png" alt="" style="width: 60%; height: auto;" /></p>';

test('inserted images change only their alignment and width', () => {
  const text = `Intro\n\n${inserted}\n\nEnd`;
  const [image] = findSourceImages(text);
  assert.equal(image.kind, 'block');
  assert.equal(image.align, 'center');
  assert.equal(image.width, 60);
  assert.equal(
    apply(text, image, { align: 'right' }),
    'Intro\n\n<p style="text-align: right;"><img src="https://example.com/a.png" alt="" style="width: 60%; height: auto;" /></p>\n\nEnd'
  );
  assert.equal(
    apply(text, image, { width: 35 }),
    'Intro\n\n<p style="text-align: center;"><img src="https://example.com/a.png" alt="" style="width: 35%; height: auto;" /></p>\n\nEnd'
  );
});

test('width edits leave max-width and other attributes alone', () => {
  const text = '<p style="color: red"><img class="x" src="a.png" style="max-width: 90%"></p>';
  const [image] = findSourceImages(text);
  assert.equal(image.width, null);
  assert.equal(
    apply(text, image, { align: 'left', width: 120 }),
    '<p style="color: red; text-align: left;"><img class="x" src="a.png" style="max-width: 90%; width: 100%; height: auto;"></p>'
  );
});

test('Markdown images become the inserted form and keep their alt text and title', () => {
  const text = 'Before\n\n![A \\[force\\] diagram](<my pic.png> "Forces")\n';
  const [image] = findSourceImages(text);
  assert.equal(image.kind, 'markdown');
  assert.equal(image.src, 'my pic.png');
  assert.equal(
    apply(text, image, { align: 'center', width: 50 }),
    'Before\n\n<p style="text-align: center;"><img src="my pic.png" alt="A [force] diagram" title="Forces" style="width: 50%; height: auto;" /></p>\n'
  );
});

test('folded image data matches the preview address', () => {
  const data = 'data:image/png;base64,iVBORw0KGgo=';
  const folded = 'panphy-image:abcd:1';
  const text = `![plot](${folded})`;
  const fold = value => value.replace(data, folded);
  const image = locateSourceImage(text, data, 0, fold);
  assert.ok(image);
  assert.equal(image.src, folded);
});

test('repeated addresses are told apart by their order', () => {
  const text = `![one](a.png)\n\n${inserted}\n\n![two](a.png)`;
  assert.equal(locateSourceImage(text, 'a.png', 0).alt, 'one');
  assert.equal(locateSourceImage(text, 'a.png', 1).alt, 'two');
  assert.equal(locateSourceImage(text, 'a.png', 2), null);
});

test('images in code and comments are not matched', () => {
  const text = [
    '```html',
    '<img src="a.png">',
    '```',
    'Use `![x](a.png)` in Markdown.',
    '<!-- ![old](a.png) -->',
    '![real](a.png)'
  ].join('\n');
  const images = findSourceImages(text);
  assert.equal(images.length, 1);
  assert.equal(images[0].alt, 'real');
});

test('encoded and plain addresses compare equal', () => {
  const text = '![x](my%20pic.png)';
  assert.ok(locateSourceImage(text, 'my pic.png', 0));
});

test('counts copies so a scanner miss never edits the wrong picture', () => {
  const { countSourceImages } = vm.runInNewContext(`${source}\n({ countSourceImages })`, { WeakMap });
  const text = '![a][ref]\n\n![b](a.png)\n\n[ref]: a.png';
  // The reference image renders too, so the preview shows two copies here.
  assert.equal(countSourceImages(text, 'a.png'), 1);
});
