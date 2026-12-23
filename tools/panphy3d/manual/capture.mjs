// Retakes the PanPhy3D manual screenshots in headless Chrome, driving the real app over the
// DevTools protocol with the pointer and keyboard, as the manual's steps describe. Needs Chrome,
// cwebp and a local server at the repository root:
//   python3 -m http.server 8000
//   node tools/panphy3d/manual/capture.mjs [tag|pot|loft|sweep|sweep-edges|trace|measure|angle|dome|lowpoly|lowpoly-face|gears|hinge|objects|notes|mate|more]
// Set CHROME to the browser binary and BASE to another server if needed, and PORT to a debugging
// port of its own for each group taken at the same time as another. Where jsDelivr cannot be
// reached, set CDN_DIR to a node_modules folder holding three, replicad and replicad-opencascadejs
// at the versions the app pins.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const OUT = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE || 'http://localhost:8000';
const CDN_DIR = process.env.CDN_DIR || '';
const W = 1440, H = 960, PORT = Number(process.env.PORT) || 9334;
const TMP = mkdtempSync(join(tmpdir(), 'pp3d-capture-'));
const PROFILE = join(TMP, 'profile');

// Software WebGL, so the pictures do not depend on the machine's graphics card.
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
  '--hide-scrollbars', `--window-size=${W},${H}`, '--no-first-run', '--no-default-browser-check', 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, nextId = 1;
const pending = new Map();
function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject, method }));
}
async function evaluate(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('JS error: ' + JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result.value;
}

// Serve a paused jsDelivr request from CDN_DIR.
const TYPES = { '.js': 'text/javascript', '.wasm': 'application/wasm' };
function serveLocal({ requestId, request }) {
  const m = request.url.match(/\/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/);
  const file = m && join(CDN_DIR, m[1], m[2]);
  if (!file || !existsSync(file)) return send('Fetch.fulfillRequest', { requestId, responseCode: 404 });
  return send('Fetch.fulfillRequest', {
    requestId, responseCode: 200,
    responseHeaders: [{ name: 'content-type', value: TYPES[extname(file)] || 'text/plain' }, { name: 'access-control-allow-origin', value: '*' }],
    body: readFileSync(file).toString('base64')
  });
}

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
        ws.onmessage = (m) => {
          const msg = JSON.parse(m.data);
          if (msg.method === 'Runtime.exceptionThrown') console.error(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
          if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') console.error(msg.params.entry.text, msg.params.entry.url);
          if (msg.method === 'Fetch.requestPaused') return void serveLocal(msg.params);
          if (msg.id && pending.has(msg.id)) {
            const p = pending.get(msg.id); pending.delete(msg.id);
            if (msg.error) p.reject(new Error(p.method + ': ' + msg.error.message)); else p.resolve(msg.result);
          }
        };
        return;
      }
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const frames = (n = 3) => evaluate(`new Promise((r) => { let i = 0; const f = () => (++i >= ${n} ? r(true) : requestAnimationFrame(f)); requestAnimationFrame(f); })`);

// Wait for the geometry engine to finish and the camera to stop moving.
async function idle(ms = 700) {
  await sleep(350);
  for (let i = 0; i < 300; i++) {
    if (await evaluate(`document.getElementById('busy-label').hidden`)) break;
    await sleep(100);
  }
  await sleep(ms);
  await frames(3);
}

async function open() {
  await send('Page.navigate', { url: BASE + '/tools/panphy3d.html' });
  for (let i = 0; i < 300; i++) {
    await sleep(200);
    const ok = await evaluate(`document.readyState === 'complete' && document.getElementById('loader').hidden`).catch(() => false);
    if (ok) break;
    if (i === 299) throw new Error('app did not load');
  }
  await evaluate('document.fonts.ready.then(() => true)');
  await evaluate(`PanPhyTheme.set('light'); true`);
  await layoutView();
  await idle();
}

// The pointer positions below were laid out with the view framed less closely than it now is: the
// bed seen whole about its middle from 27° up at the start, and a model framed with more room by
// Fit and Home. layoutView puts the starting view back as it was; FIT_ROOM, a scroll, takes Fit's back out.
const FIT_ROOM = Math.log(1.9 / 1.5) / 0.0015;
async function layoutView() {
  await evaluate(`(async () => {
    const v = new URL([...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href).find((u) => /panphy3d\\/js\\/app\\.js/.test(u))).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    const c = document.getElementById('scene-canvas').getBoundingClientRect();
    const { w, d } = S.state.doc.bed;
    const half = Math.tan((16 * Math.PI) / 180) * Math.min(1, c.width / c.height);
    const wide = Math.min(1.4, Math.max(1, c.width / c.height));
    S.view.look({ yaw: (-58 * Math.PI) / 180, pitch: (27 * Math.PI) / 180, target: S.V([0, 0, 0]), dist: (Math.max(8, 0.5 * Math.hypot(w, d)) / half) * (1.12 / wide) }, false);
    return true;
  })()`);
}
// The starting angle, framed as Fit frames, from 27° up as before: the framing is about the
// model's middle at a distance that does not depend on the angle, so only the angle is put back.
async function home() {
  await evaluate(`(async () => {
    const v = new URL([...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href).find((u) => /panphy3d\\/js\\/app\\.js/.test(u))).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    const D = await import('/tools/panphy3d/js/app-document.js' + v);
    S.view.setView('home', D.objectsBox());
    return true;
  })()`);
  await idle();
  await evaluate(`(async () => {
    const v = new URL([...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href).find((u) => /panphy3d\\/js\\/app\\.js/.test(u))).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    S.view.look({ pitch: (27 * Math.PI) / 180 }, false);
    return true;
  })()`);
  await idle();
}
async function fit() {
  await press('#btn-fit');
  await idle();
  await zoom(FIT_ROOM);
}

const hideToast = () => evaluate(`(() => { document.getElementById('toast').hidden = true; return true; })()`);

async function capture(name, width = W, height = H) {
  // Park the pointer on the status bar, clear of its middle, so nothing in the picture is hovered.
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: width / 4, y: height - 4 });
  for (const theme of ['light', 'dark']) {
    await evaluate(`PanPhyTheme.set('${theme}'); true`);
    await hideToast();
    await frames(4);
    await sleep(300);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const png = join(TMP, `${name}-${theme}.png`);
    writeFileSync(png, Buffer.from(data, 'base64'));
    execFileSync('cwebp', ['-quiet', '-q', '90', png, '-o', join(OUT, `${name}-${theme}.webp`)]);
    console.log('captured', name, theme);
  }
  await evaluate(`PanPhyTheme.set('light'); true`);
  await frames(2);
}

// The middle of an element on the page: by selector, or by selector and its exact text. A tile
// further down the shapes rail is scrolled into view first.
async function spot(selector, text) {
  const at = await evaluate(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length && (${JSON.stringify(text ?? null)} === null || e.textContent.trim() === ${JSON.stringify(text ?? '')}));
    if (!el) return null;
    const middle = () => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const under = document.elementFromPoint(middle().x, middle().y);
    // Its middle can lie below the foot of the rail, where what is under the pointer is the page
    // behind the rail, which holds the tile too: that is no hit.
    const cut = (() => {
      const at = middle();
      for (let box = el.parentElement; box; box = box.parentElement) {
        if (getComputedStyle(box).overflowY === 'visible') continue;
        const r = box.getBoundingClientRect();
        if (at.y < r.top || at.y > r.bottom || at.x < r.left || at.x > r.right) return true;
      }
      return false;
    })();
    if (cut || !under || !(el.contains(under) || under.contains(el))) el.scrollIntoView({ block: 'center' });
    return middle();
  })()`);
  if (!at) throw new Error(`nothing to press: ${selector} ${text ?? ''}`);
  return at;
}
const mouse = (type, x, y, more = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...more });
async function clickAt(x, y, modifiers = 0) {
  await mouse('mouseMoved', x, y, { buttons: 0, modifiers });
  await mouse('mousePressed', x, y, { modifiers });
  await mouse('mouseReleased', x, y, { modifiers });
  await idle(250);
}
async function press(selector, text) {
  const at = await spot(selector, text);
  await clickAt(at.x, at.y);
}
async function drag(x0, y0, x1, y1, steps = 12) {
  await mouse('mouseMoved', x0, y0, { buttons: 0 });
  await mouse('mousePressed', x0, y0);
  for (let i = 1; i <= steps; i++) await mouse('mouseMoved', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps);
  await mouse('mouseReleased', x1, y1);
  await idle(250);
}
async function key(name, code, modifiers = 0) {
  const params = { key: name, code: code || name, modifiers, windowsVirtualKeyCode: { Enter: 13, Escape: 27 }[name] || 0 };
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...params });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
}
// Type into the number pad, or into the focused field, and confirm.
async function enter(text) {
  for (const ch of String(text)) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch });
  }
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await idle(250);
}
// Replace what a field holds. Fields are found by their label, in the inspector or an open panel.
async function field(label, value) {
  const at = await evaluate(`(() => {
    const row = [...document.querySelectorAll('.field')].find((e) => e.getClientRects().length && e.querySelector('input') && e.textContent.trim().startsWith(${JSON.stringify(label)}));
    if (!row) return null;
    const input = row.querySelector('input');
    input.focus(); input.select();
    return true;
  })()`);
  if (!at) throw new Error(`no field: ${label}`);
  await enter(value);
}
// Every solid's sizes start linked, so that typing one scales the whole solid. The steps that
// type a solid's sizes one by one turn the link off first, as the manual says to.
async function unlinkSizes() {
  await press('.link-btn[aria-label="Link sizes"][aria-pressed="true"]');
}
// A point on the canvas, as fractions of its width and height.
async function canvasPoint(fx, fy) {
  const r = await evaluate(`(() => { const r = document.getElementById('scene-canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
  return { x: r.x + r.w * fx, y: r.y + r.h * fy };
}
const cube = (face) => press('.cube-face', face);
// Scroll over the middle of the canvas: negative comes closer.
async function zoom(deltaY) {
  const c = await canvasPoint(0.5, 0.5);
  await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c.x, y: c.y, deltaX: 0, deltaY });
  await idle(250);
}

// The walkthrough: a 60 × 25 × 3 mm name tag with a 6 mm hole, rounded edges and raised letters.
async function tag() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Box');
  await unlinkSizes();
  await field('Width', 60);
  await field('Depth', 25);
  await field('Height', 3);
  await fit();
  await zoom(-300);
  await capture('box');

  // From above, the tag is 610 px wide about the middle of the canvas: 7 mm in from its left end,
  // drag out a 3 mm radius.
  await cube('top');
  await idle();
  await fit();
  await zoom(-300);
  await press('.part', 'Circle');
  const c = await canvasPoint(0.5, 0.5);
  await drag(c.x - 234, c.y, c.x - 203.5, c.y);
  await capture('hole');
  await press('#dims .dim', 'Through');

  await home();
  await key('Escape');
  await idle(200);
  await press('.issue');
  await fit();
  await zoom(-300);
  await press('#btn-round');
  await field('Size', 1);
  await capture('round');
  await press('#menu-round .btn-primary');

  // With the tag's top selected (a tap on it, clear of the hole), the Text tile puts the words on
  // that face as a drawing, in its middle, with its distances from the nearest edges. The one
  // toward the hole (the pill farthest left) moves the name clear of it; Height raises the
  // letters out of the tag, one object with it.
  await clickAt(c.x + 180, c.y + 70);
  await press('.part', 'Text');
  await enter('Angelo');
  await idle();
  await field('Letter size', 9);
  const dists = await evaluate(`[...document.querySelectorAll('#dists .dim')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })`);
  const end = dists.reduce((a, b) => (b.x < a.x ? b : a));
  await clickAt(end.x, end.y);
  await enter(13);
  await idle();
  await field('Height', 1);
  await idle();
  await capture('text');

  // Name the object: nothing selected, a tap on the tag selects it.
  await key('Escape');
  await idle(200);
  await clickAt(c.x + 180, c.y + 70);
  await evaluate(`(() => { const t = document.querySelector('.insp-title'); t.focus(); t.select(); return true; })()`);
  await enter('Tag');
  await key('Escape');
  await idle(200);
  await field('Name', 'Name tag');
  await press('#btn-export');
  await capture('export');
}

// The tip: a pot 70 mm across and 50 mm tall, revolved from four corners and hollowed.
async function pot() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Revolve');
  await idle();
  // On the board the axis is at x = 626 and the bed at y = 728, at about 3.2 px to a millimeter.
  // The last corner is tapped again to close the outline along the axis into a drawing.
  for (const [x, y] of [[626, 728], [706, 728], [737, 571], [626, 571], [626, 571]]) await clickAt(x, y);
  await idle();
  await capture('pot-outline');
  await press('#btn-make-go');
  await idle();
  await capture('pot-solid');
  await press('#btn-hollow');
  await clickAt(626, 435);
  await capture('pot-pad');
  await enter(2);
  await key('Escape');
  await idle(200);
  await capture('pot-hollow');
}

// The reference: a circle and a rectangle on the bed, selected in that order, with the Loft panel open.
async function loft() {
  await open();
  await press('#btn-hide-intro');
  await cube('top');
  await idle();
  const c = await canvasPoint(0.5, 0.5);
  await press('.part', 'Circle');
  await drag(c.x, c.y, c.x + 110, c.y);
  await press('.part', 'Rectangle');
  await drag(c.x - 45, c.y - 30, c.x + 45, c.y + 30);
  await clickAt(c.x - 80, c.y);
  await clickAt(c.x, c.y, 8);
  await home();
  await press('#btn-loft');
  await capture('loft');
}

// The reference: the Measurement tool from the center of a post's top to a corner of a box beside it,
// and from that corner down the box's edge, glowing as it runs along the edge.
async function measure() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Cylinder');
  await press('.part', 'Box');
  await home();
  await zoom(FIT_ROOM);
  await key('Escape');
  await press('#btn-ruler');
  await clickAt(565, 469);
  await clickAt(715, 472);
  await clickAt(565, 469);
  await clickAt(567, 611);
  await capture('measure');
}

// The reference: the Angle tool at a base corner of a pyramid, between its base and a sloping edge.
async function angle() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Pyramid');
  await home();
  await zoom(FIT_ROOM);
  await key('Escape');
  await press('#btn-angle');
  await clickAt(729, 655);
  await clickAt(561, 676);
  await clickAt(626, 405);
  await capture('angle');
}

// The reference: the top of a post 40 mm across, domed 8 mm.
async function dome() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Cylinder');
  await unlinkSizes();
  await field('Base diameter', 40);
  await field('Height', 10);
  await fit();
  await zoom(-150);
  const top = await canvasPoint(0.5, 0.42);
  await clickAt(top.x, top.y);
  await press('#btn-dome');
  await field('Dome', 8);
  // From a little above the front, where the dome's curve shows against the bed.
  await cube('front');
  await idle();
  const side = await canvasPoint(0.12, 0.85);
  await drag(side.x, side.y, side.x, side.y + 22);
  await fit();
  await zoom(-200);
  await capture('dome');
}

// The reference: a ball 40 mm across, made low poly.
async function lowpoly() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Sphere');
  await field('Diameter', 40);
  await press('#btn-lowpoly');
  await idle();
  await fit();
  await zoom(-100);
  await capture('lowpoly');
}

// The reference: a twisted prism with one curved face made low poly, which is selected with its own
// Detail, and beside it a copy turned to show the inside of that face, made a shell.
async function lowpolyFace() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Prism');
  await unlinkSizes();
  await field('Base diameter', 60);
  await field('Height', 40);
  await field('Twist', 60);
  await field('X', -36);
  await field('Y', 0);
  // From the front and high enough up to see into a shell.
  await lookFrom(-90, 50);
  await fit();
  const face = await curvedPoint('Prism 1');
  await clickAt(face.x, face.y);
  await press('#btn-lowpoly');
  await idle();
  await field('Detail', 50);
  await key('Escape');
  await idle(200);
  await clickAt(face.x, face.y);
  await press('#btn-duplicate');
  await idle();
  await turnBy('z', 180);
  await field('X', 36);
  await field('Y', 0);
  await fit();
  await press('#btn-hollow');
  const top = await facePoint('Low poly 1', [0, 0, 1]);
  await clickAt(top.x, top.y);
  await enter(2);
  await key('Escape');
  await idle(200);
  await zoom(-400);
  // A tap selects the solid, and another the facet.
  const facet = await curvedPoint('Prism 1', true);
  await clickAt(facet.x, facet.y);
  await clickAt(facet.x, facet.y);
  await capture('lowpoly-face');
}

async function lookFrom(yaw, pitch) {
  await evaluate(`(async () => {
    const v = new URL(document.querySelector('script[src*="js/app.js"]').src).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    S.view.look({ yaw: (${yaw} * Math.PI) / 180, pitch: (${pitch} * Math.PI) / 180 }, false);
    return true;
  })()`);
  await idle();
}

// Where on the page the middle of an object's curved side lies that shows most, or, low, the
// one of its facets that does, by the app's own picking.
async function curvedPoint(name, low = false) {
  const at = await evaluate(`(async () => {
    const v = new URL(document.querySelector('script[src*="js/app.js"]').src).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    const c = document.getElementById('scene-canvas').getBoundingClientRect();
    const seen = new Map();
    for (let y = 10; y < c.height; y += 5) {
      for (let x = 10; x < c.width; x += 5) {
        const hit = S.view.pick(x, y);
        const b = hit && S.body(hit.id);
        if (!b || b.name !== ${JSON.stringify(name)}) continue;
        const own = b.prim?.p.only && b.prim.p.from[hit.face];
        if (${low} ? !(own in (b.prim?.p.only || {})) : hit.planar) continue;
        seen.set(hit.face, [...(seen.get(hit.face) || []), [c.left + x, c.top + y]]);
      }
    }
    const most = [...seen.values()].sort((a, b) => b.length - a.length)[0];
    if (!most) return null;
    const mid = [0, 1].map((k) => most.reduce((sum, p) => sum + p[k], 0) / most.length);
    const [x, y] = most.reduce((a, b) => (Math.hypot(b[0] - mid[0], b[1] - mid[1]) < Math.hypot(a[0] - mid[0], a[1] - mid[1]) ? b : a));
    return { x, y };
  })()`);
  if (!at) throw new Error(`no curved side of ${name}`);
  return at;
}

// Two spur gears and a rack in mesh, with the Parts menu open. A gear has a tooth along +x, so the
// gear of 12 is turned half a tooth to meet a gap; the rack is stood on its side, teeth toward the
// gear, a gap under the gear's middle, its pitch line on the gear's pitch circle.
// Turns the selected objects by an exact angle about an axis through their middle, as dragging
// a curved arrow does, through the app's own modules (the same instances, by their version).
async function turnBy(axis, degrees) {
  await evaluate(`(async () => {
    const v = new URL(document.querySelector('script[src*="js/app.js"]').src).search;
    const s = await import('/tools/panphy3d/js/app-state.js' + v);
    const c = await import('/tools/panphy3d/js/app-commands.js' + v);
    const ids = s.selectedIds();
    let m = null;
    await c.transformEach(ids, () => (m = m || s.turnAbout(s.centerOf(ids), s.AXES.${axis}, ${degrees})));
    return true;
  })()`);
  await idle();
}

async function gears() {
  await open();
  await press('#btn-hide-intro');
  const add = async (name) => {
    await press('#btn-parts');
    await press('#menu-parts .part', name);
    await idle();
  };
  await add('Spur gear');
  await field('X', -15);
  await field('Y', -10);
  await add('Spur gear');
  await field('Teeth', 12);
  await turnBy('z', 15);
  await field('X', 17);
  await field('Y', -10);
  await add('Rack');
  await turnBy('x', 90);
  await field('X', -15);
  await field('Y', 13);
  await field('Z', 0);
  await key('Escape');
  await idle();
  await fit();
  await zoom(-120);
  await press('#btn-parts');
  await capture('gears');
}

// An open box and its lid, each a box with a smaller one cut out of it, and the hinge between them.
async function hinge() {
  await open();
  await press('#btn-hide-intro');
  const box = async (sizes, y, z) => {
    await press('.part', 'Box');
    await unlinkSizes().catch(() => {}); // already off, after the first
    for (const [i, name] of ['Width', 'Depth', 'Height'].entries()) await field(name, sizes[i]);
    await field('X', 0);
    await field('Y', y);
    await field('Z', z);
  };
  const pick = (names) => evaluate(`(async () => {
    const v = new URL(document.querySelector('script[src*="js/app.js"]').src).search;
    const s = await import('/tools/panphy3d/js/app-state.js' + v);
    const d = await import('/tools/panphy3d/js/app-document.js' + v);
    d.select({ type: 'bodies', ids: ${JSON.stringify(names)}.map((name) => s.state.doc.bodies.find((b) => b.name === name).id) });
    return true;
  })()`);
  for (const [y, outer, inner] of [[-25, 'Box 1', 'Box 2'], [25, 'Box 3', 'Box 4']]) {
    await box([60, 38, 20], y, 0);
    await box([56, 34, 20], y, 2);
    await pick([outer, inner]);
    await press('#btn-subtract');
    await idle();
  }
  await pick(['Box 1', 'Box 3']);
  await press('#btn-parts');
  await press('#menu-parts .part', 'Hinge');
  await idle();
  await fit();
  await zoom(-500);
  await capture('hinge');
}

// A round bar swept along an open four-cornered path: the solid selected, with its Size card.
async function sweep() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Sweep');
  // Four corners, and the last tapped again to finish the line.
  const corners = [[0.44, 0.555], [0.555, 0.53], [0.585, 0.635], [0.475, 0.675]];
  for (const [fx, fy] of [...corners, corners[3]]) {
    const at = await canvasPoint(fx, fy);
    await clickAt(at.x, at.y);
  }
  await idle();
  const card = '#inspector-body .icard';
  await press(`${card} .section-seg button[aria-label="Round"]`);
  await field('Section', 8);
  await press(`${card} .btn-primary`, 'Sweep');
  await idle();
  await fit();
  await capture('sweep');
}

// The reference: a cup's outer rim selected, with the Sweep card below the Edge card, Round 3 mm,
// ready to run a bead round it.
async function sweepEdges() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Cylinder');
  await unlinkSizes();
  await field('Base diameter', 50);
  await field('Height', 40);
  await fit();
  const top = await facePoint('Cylinder 1', [0, 0, 1]);
  await press('#btn-hollow');
  await clickAt(top.x, top.y);
  await enter(2);
  await key('Escape');
  await idle(200);
  await fit();
  await clickAt(top.x, top.y); // the cup, selected, so a tap on its edge selects the edge
  // The front of the outer rim: the point of the top's outermost edge lowest on the page.
  const rim = await evaluate(`(async () => {
    const v = new URL([...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href).find((u) => /panphy3d\\/js\\/app\\.js/.test(u))).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    const m = S.meshOf(S.state.doc.bodies[0]);
    const c = document.getElementById('scene-canvas').getBoundingClientRect();
    let best = null;
    for (let i = 0; i < m.edgeGroups.length / 2; i++) {
      const [from, count] = [m.edgeGroups[2 * i], m.edgeGroups[2 * i + 1]];
      for (let k = from; k < from + count; k++) {
        const [x, y, z] = [0, 1, 2].map((j) => m.edgeLines[k * 3 + j]);
        if (Math.abs(z - m.bbox[5]) > 1e-3 || Math.hypot(x, y) < 24) continue;
        const at = S.view.toScreen(S.V([x, y, z]));
        if (!best || at.y > best.y) best = { x: c.left + at.x, y: c.top + at.y };
      }
    }
    return best;
  })()`);
  await clickAt(rim.x, rim.y - 1);
  await press('#inspector-body .section-seg button[aria-label="Round"]');
  await field('Section', 3);
  await capture('sweep-edges');
}

// The Trace a picture dialog, on a picture drawn here: a ring, a word and a bar on tinted paper.
async function trace() {
  await open();
  await press('#btn-hide-intro');
  await evaluate(`(async () => {
    const c = document.createElement('canvas');
    c.width = 900; c.height = 600;
    const g = c.getContext('2d');
    g.fillStyle = '#f4efe6'; g.fillRect(0, 0, 900, 600);
    g.fillStyle = '#20304a';
    g.beginPath(); g.arc(250, 300, 190, 0, 7); g.fill();
    g.fillStyle = '#f4efe6';
    g.beginPath(); g.arc(250, 300, 90, 0, 7); g.fill();
    g.fillStyle = '#20304a';
    g.font = '900 220px Figtree, Arial, sans-serif';
    g.fillText('Pan', 470, 380);
    g.fillRect(480, 430, 360, 50);
    const blob = await new Promise((done) => c.toBlob(done, 'image/png'));
    const files = new DataTransfer();
    files.items.add(new File([blob], 'logo.png', { type: 'image/png' }));
    const input = document.getElementById('picture-input');
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 100 && !document.querySelector('.trace-dialog'); i++) await new Promise((done) => setTimeout(done, 50));
    return Boolean(document.querySelector('.trace-dialog'));
  })()`);
  await idle();
  await capture('trace');
}

// A cylinder and a cone grouped on a locked plate, with a hidden sphere: the Objects list shows all three.
async function objects() {
  await open();
  await press('#btn-hide-intro');
  const place = async (x, y, z) => {
    await field('X', x);
    await field('Y', y);
    await field('Z', z);
  };
  await press('.part', 'Box');
  await unlinkSizes();
  await field('Width', 70);
  await field('Depth', 40);
  await field('Height', 4);
  await place(0, 0, 0);
  await press('.part', 'Cylinder');
  await place(-17, 0, 4);
  await press('.part', 'Cone');
  await place(17, 0, 4);
  await press('.part', 'Sphere');
  await place(0, 45, 0);
  await key('Escape');
  // The rail was scrolled to reach the Cone tile: back to its top for the picture.
  await evaluate("document.getElementById('shape-list').scrollTop = 0");
  await press('[aria-label="Hide Sphere 1"]');
  await press('[aria-label="Lock Box 1"]');
  await press('#inspector-body .issue', 'Cylinder 1');
  const cone = await spot('#inspector-body .issue', 'Cone 1');
  await clickAt(cone.x, cone.y, 8); // with Shift
  await press('#btn-group');
  await fit();
  await capture('objects');
}

// The reference: a box and a drawing with notes on them, and a post's note closed.
async function notes() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Box');
  await unlinkSizes();
  await field('Width', 50);
  await field('Depth', 30);
  await field('Height', 12);
  await field('X', -5);
  await field('Y', 15);
  await press('.part', 'Cylinder');
  await field('X', -65);
  await field('Y', 15);
  await key('Escape');
  await fit();
  const note = async (at, text) => {
    await clickAt(at.x, at.y);
    await send('Input.insertText', { text });
    await key('Escape');
    await idle();
  };
  await press('.part', 'Circle');
  const bed = await canvasPoint(0.55, 0.74);
  await drag(bed.x, bed.y, bed.x + 60, bed.y);
  await key('Escape');
  await fit();
  await press('#btn-note');
  await note(await facePoint('Box 1', [0, 0, 1]), 'Lid. Print it upside down, in black.');
  await note(await facePoint('Cylinder 1', [0, 0, 1]), 'Check the fit first.');
  await press('.note-btn[aria-label="Close the note on Cylinder 1"]');
  const circle = await evaluate(`(async () => {
    const v = new URL([...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href).find((u) => /panphy3d\\/js\\/app\\.js/.test(u))).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    const c = document.getElementById('scene-canvas').getBoundingClientRect();
    const k = S.state.doc.sketches[0];
    const p = S.view.toScreen(S.V([k.plane.o[0] + k.profile.cx, k.plane.o[1] + k.profile.cy, 0]));
    return { x: c.left + p.x, y: c.top + p.y };
  })()`);
  await note(circle, 'Pull this up 6 mm for the knob.');
  await capture('notes');
}

// Where on the page a flat face of an object lies, the face whose outward normal is n: the first
// point of it found on a grid over the canvas, by the app's own picking.
async function facePoint(name, n) {
  const at = await evaluate(`(async () => {
    const v = new URL([...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href).find((u) => /panphy3d\\/js\\/app\\.js/.test(u))).search;
    const S = await import('/tools/panphy3d/js/app-state.js' + v);
    const c = document.getElementById('scene-canvas').getBoundingClientRect();
    const n = ${JSON.stringify(n)};
    for (let y = 10; y < c.height; y += 5) {
      for (let x = 10; x < c.width; x += 5) {
        const hit = S.view.pick(x, y);
        if (!hit || !hit.planar || S.body(hit.id).name !== ${JSON.stringify(name)}) continue;
        if (hit.normal.x * n[0] + hit.normal.y * n[1] + hit.normal.z * n[2] > 0.99) return { x: c.left + x, y: c.top + y };
      }
    }
    return null;
  })()`);
  if (!at) throw new Error(`no face of ${name} facing ${n}`);
  return at;
}

// The reference: Face to face, a bar's end set on a block's top and spun 30 degrees, its card open.
async function mate() {
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Box');
  await unlinkSizes();
  await field('Width', 50);
  await field('Depth', 40);
  await field('Height', 10);
  await press('.part', 'Box');
  await field('Width', 30);
  await field('Depth', 12);
  await field('Height', 8);
  await field('X', -55);
  await key('Escape');
  await fit();
  await press('#btn-align');
  await press('#menu-align .align-mate');
  const end = await facePoint('Box 2', [1, 0, 0]);
  await clickAt(end.x, end.y);
  const top = await facePoint('Box 1', [0, 0, 1]);
  await clickAt(top.x, top.y);
  await idle();
  // Spin's row holds its slider first: the angle is typed in its number box.
  await evaluate(`(() => { const input = document.querySelector('.mate-spin .num input'); input.focus(); input.select(); return true; })()`);
  await enter(30);
  await idle();
  await fit();
  await zoom(-200);
  await capture('mate');
}

// The folded toolbar on a portrait tablet, with an object selected.
async function more() {
  const width = 768, height = 1024;
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await open();
  await press('#btn-hide-intro');
  await press('.part', 'Cylinder');
  await fit();
  await press('#btn-more');
  await capture('more', width, height);
}

try {
  await connect();
  await send('Page.enable');
  await send('Log.enable');
  // Capture the running source in a clean profile, without an offline update banner.
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: [BASE + '/assets/sw-register.js'] });
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  // Panel tiles hold still, so a picture is never caught part-way through its motion.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (CDN_DIR) await send('Fetch.enable', { patterns: [{ urlPattern: 'https://cdn.jsdelivr.net/*' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { indexedDB.deleteDatabase('panphy3d'); localStorage.removeItem('panphy3d-intro-hidden'); localStorage.setItem('panphy3d-reshaped-told', '1'); localStorage.setItem('panphy-theme', 'light'); } catch (e) {}` });
  const only = process.argv[2];
  if (!only || only === 'tag') await tag();
  if (!only || only === 'pot') await pot();
  if (!only || only === 'loft') await loft();
  if (!only || only === 'measure') await measure();
  if (!only || only === 'angle') await angle();
  if (!only || only === 'dome') await dome();
  if (!only || only === 'lowpoly') await lowpoly();
  if (!only || only === 'lowpoly-face') await lowpolyFace();
  if (!only || only === 'gears') await gears();
  if (!only || only === 'hinge') await hinge();
  if (!only || only === 'objects') await objects();
  if (!only || only === 'notes') await notes();
  if (!only || only === 'mate') await mate();
  if (!only || only === 'sweep') await sweep();
  if (!only || only === 'sweep-edges') await sweepEdges();
  if (!only || only === 'trace') await trace();
  if (!only || only === 'more') await more();
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill();
  await sleep(500);
  rmSync(TMP, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
