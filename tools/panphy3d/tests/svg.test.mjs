// The outlines read from an SVG file: no packages needed.
//   node --test tools/panphy3d/tests/svg.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

// As much of a browser's DOMParser as svg.js asks for: elements, their attributes and a <style>'s text.
globalThis.DOMParser = class {
  parseFromString(text) {
    const element = (localName, attributes, parentNode) => ({
      localName, parentNode, children: [], textContent: '',
      getAttribute: (name) => attributes.get(name) ?? null,
      querySelectorAll(name) { return this.children.flatMap((el) => [...(el.localName === name ? [el] : []), ...el.querySelectorAll(name)]); }
    });
    const top = element('', new Map(), null);
    let at = top;
    for (const [, end, name, attributes, empty, words] of text.matchAll(/<(\/?)([\w:]+)([^>]*?)(\/?)>([^<]*)/g)) {
      if (end) { at = at.parentNode; continue; }
      const el = element(name, new Map([...attributes.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])), at);
      at.children.push(el);
      el.textContent = words;
      if (!empty) at = el;
    }
    const byId = (id, el = top) => el.children.reduce((found, one) => found || (one.getAttribute('id') === id ? one : byId(id, one)), null);
    return { documentElement: top.children[0], querySelector: () => null, getElementById: (id) => byId(id) };
  }
};
const { svgShape } = await import('../js/svg.js');

const PX = 25.4 / 96;
const drawing = (body, size = 'width="600" height="600"') => svgShape(`<svg ${size}>${body}</svg>`);
const near = (shape, w, h, parts = 1) => {
  assert.ok(Math.abs(shape.w - w) < 1e-6 && Math.abs(shape.h - h) < 1e-6, `${shape.w} x ${shape.h}, not ${w} x ${h}`);
  assert.equal(shape.parts.length, parts);
};

test('the size of a drawing is what its file says, in millimeters', () => {
  near(drawing('<rect width="100" height="50"/>', 'viewBox="0 0 200 100" width="100mm" height="50mm"'), 50, 25);
  near(drawing('<rect width="96" height="48"/>'), 25.4, 12.7);
  near(drawing('<rect width="100%" height="50%"/>', 'viewBox="0 0 300 300" width="300" height="300"'), 300 * PX, 150 * PX);
  near(drawing('<rect width="10" height="5"/>', 'viewBox="0 0 10 10" width="60mm" height="30mm" preserveAspectRatio="none"'), 60, 15);
});

// Each of these came out another size or in another place than a browser draws it.
test('a drawing inside the drawing is fitted as a browser fits it', () => {
  const box = 'viewBox="0 0 10 10"';
  const inner = '<rect width="10" height="5"/></svg>';
  near(drawing(`<svg ${box}>${inner}`), 600 * PX, 300 * PX);
  near(drawing(`<svg x="10%" width="50%" height="50%" ${box}>${inner}`), 300 * PX, 150 * PX);
  near(drawing(`<svg width="20mm" height="20mm" ${box}>${inner}`), 20, 10);
  near(drawing(`<svg width="200" height="100" ${box}>${inner}`), 100 * PX, 50 * PX);
  near(drawing(`<svg width="200" height="100" preserveAspectRatio="none" ${box}>${inner}`), 200 * PX, 50 * PX);
  near(drawing(`<rect x="500" y="500" width="50" height="50"/><svg width="200" height="100" preserveAspectRatio="xMinYMin" ${box}>${inner}`), 550 * PX, 550 * PX, 2);
  near(drawing('<svg width="200" height="100" viewBox="0 0 50 50"><rect width="100%" height="50%"/></svg>'), 100 * PX, 50 * PX);
});

test('sizes, turns and what is hidden are read from a style too', () => {
  near(drawing('<rect style="width:100px;height:50px"/>'), 100 * PX, 50 * PX);
  near(drawing('<ellipse rx="100"/>'), 200 * PX, 200 * PX);
  const turned = 100 * PX * (Math.cos(0.5) + Math.sin(0.5));
  near(drawing('<rect width="100" height="100" style="transform:rotate(0.5rad)"/>'), turned, turned);
  near(drawing('<rect width="100" height="50" style="transform:rotate(0.25turn)"/>'), 50 * PX, 100 * PX);
  // Hidden with its group, a shape may be shown again; one that is not drawn may not.
  near(drawing('<style>.a{visibility:hidden}.b{display:none}</style><g class="a"><rect width="100" height="100" visibility="visible"/><rect y="400" width="9" height="9"/></g>'
    + '<g class="b"><rect x="400" width="9" height="9" visibility="visible"/></g>'), 100 * PX, 100 * PX);
});

test('a path may leave out the spaces after the flags of an arc, and every sign or point that parts numbers', () => {
  near(drawing('<path d="M100 100a50 50 0 1150 50z"/>'), 100 * PX, 100 * PX);
  near(drawing('<path d="M1e2 1E2 h5e1v.5e2h-5e+1z"/>'), 50 * PX, 50 * PX);
  near(drawing('<path d="M100-.5L200.5.5 150.25.75L100+300z"/>'), 100.5 * PX, 300.5 * PX);
});

// Sizes and places as Chrome draws each of these.
test('what <use> draws again is read as a browser draws it', () => {
  const rect = '<rect id="a" width="100" height="60"/>';
  const symbol = (more = '') => `<symbol id="s" viewBox="0 0 10 10" ${more}><rect width="10" height="5"/></symbol>`;
  near(drawing(`${rect}<use href="#a" x="150" y="100"/>`), 250 * PX, 160 * PX, 2);
  // Before what it draws, by the older name of its link, and not twice where what it draws is only defined.
  near(drawing(`<use xlink:href="#a" x="50"/><defs>${rect}</defs>`), 100 * PX, 60 * PX);
  // x and y after its own transform, and before that of what it draws.
  near(drawing('<defs><rect id="a" width="100" height="60" transform="scale(2)"/></defs><rect width="1" height="1"/><use href="#a" x="10" y="5" transform="scale(3)"/>'), 630 * PX, 375 * PX, 2);
  // Its width and height are for a symbol or a drawing, and not for a shape.
  near(drawing(`${symbol()}<use href="#s" width="200" height="100"/>`), 100 * PX, 50 * PX);
  near(drawing(`${symbol('preserveAspectRatio="none"')}<use href="#s" width="200" height="60"/>`), 200 * PX, 30 * PX);
  near(drawing(`${symbol()}<use href="#s"/>`), 600 * PX, 300 * PX);
  near(drawing('<defs><svg id="s" width="80" height="80" viewBox="0 0 10 10"><rect width="10" height="5"/></svg></defs><use href="#s"/>'), 80 * PX, 40 * PX);
  near(drawing('<defs><svg id="s" width="80" height="80" viewBox="0 0 10 10"><rect width="10" height="5"/></svg></defs><use href="#s" width="200" height="160"/>'), 160 * PX, 80 * PX);
  near(drawing(`<defs>${rect}</defs><use href="#a" width="300" height="300"/>`), 100 * PX, 60 * PX);
  // A group of copies, copied.
  near(drawing(`<defs>${rect}<g id="g"><use href="#a"/><use href="#a" x="120"/></g></defs><use href="#g"/><use href="#g" y="100"/>`), 220 * PX, 160 * PX, 4);
  // With the fill and visibility of where it is drawn, not of where it was written; a symbol in a hidden sheet is drawn.
  near(drawing(`<g visibility="hidden">${rect}</g><use href="#a"/>`), 100 * PX, 60 * PX);
  near(drawing(`<svg style="display:none">${symbol()}</svg><use href="#s" width="100" height="100"/>`), 100 * PX, 50 * PX);
  near(drawing('<g fill="none"><path id="a" d="M0 0L100 0L50 60"/></g><use href="#a" x="200"/>'), 100 * PX, 60 * PX);
  for (const none of ['fill="none"', 'display="none"', 'visibility="hidden"']) {
    assert.throws(() => drawing(`<defs><path id="a" d="M0 0L100 0L50 60"/></defs><use href="#a" ${none}/>`), { message: 'NO_SHAPES' });
  }
});

test('a <use> of nothing, of itself or of another file draws nothing, and copies of copies have an end', () => {
  const mark = '<rect width="50" height="50"/>';
  for (const use of ['<use href="#none"/>', '<use/>', '<use href="other.svg#a"/>', '<use id="u" href="#u"/>', '<symbol id="s"><rect width="99" height="9"/></symbol>',
    '<clipPath id="c"><rect width="99" height="9"/></clipPath><use href="#c"/>', '<svg id="s" width="0" height="9" viewBox="0 0 9 9"><rect width="99" height="9"/></svg>']) near(drawing(mark + use), 50 * PX, 50 * PX);
  near(drawing('<g id="g"><rect width="50" height="50"/><use href="#g" x="100"/></g>'), 50 * PX, 50 * PX);
  // Two groups with a copy of each other in them: each is drawn once in the other.
  near(drawing('<g id="g"><rect width="20" height="20"/><use href="#h" x="50"/></g><g id="h"><rect y="100" width="10" height="10"/><use href="#g" y="50"/></g>'), 60 * PX, 110 * PX, 4);
  // Ten of ten of ten… and so on, with a shape in them or with none.
  for (const shape of [mark, '']) {
    const levels = Array.from({ length: 12 }, (_, i) => `<g id="g${i + 1}">${`<use href="#g${i}"/>`.repeat(10)}</g>`).join('');
    const start = performance.now();
    assert.throws(() => drawing(`<defs><g id="g0">${shape}</g>${levels}</defs><use href="#g12"/>`), { message: 'TOO_MANY' });
    assert.ok(performance.now() - start < 2000);
  }
  const chain = Array.from({ length: 10000 }, (_, i) => `<use id="g${i + 1}" href="#g${i}"/>`).join('');
  assert.throws(() => drawing(`<defs><rect id="g0" width="9" height="9"/>${chain}</defs><use href="#g10000"/>`), { message: 'TOO_MANY' });
});
