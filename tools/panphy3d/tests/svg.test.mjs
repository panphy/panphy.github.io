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
    return { documentElement: top.children[0], querySelector: () => null };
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
