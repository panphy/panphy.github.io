#!/usr/bin/env node
// Builds the link-preview cards (og:image, twitter:image and the JSON-LD image) in assets/og/: a
// 1200×630 PNG per app, with the app's name on the left and a dark-mode screenshot on the right.
// Each app opens in headless Chrome at 1280×800, runs its `setup` (load sample data, pick a stage)
// and is captured; og-card.html then lays the screenshot into the card. Rerun it for an app whose
// look changes, and add an entry for a new app. Needs Node 22+ and Chrome only.
//   node .github/scripts/og-cards.mjs [name ...]      e.g. ripple_tank (default: every card)
// Manuals share their app's card. The homepage and pages without an entry use assets/og-default.png.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, checkPages, sleep } from './headless.mjs';

const OUT = join(ROOT, 'assets/og');
const SHOT = { width: 1280, height: 800 };

// name (the card's file name), page, kind, title, and optionally setup: code run in the page
// before the screenshot, and wait: how long to let it settle afterwards (ms). Setup code can
// await wait(ms) and click(target), where target is a CSS selector or a visible button's text.
export const CARDS = [
  { name: 'panphyplot', page: 'tools/panphyplot.html', kind: 'Tool', title: 'PanPhyPlot',
    setup: `click('#sample-data-button'); await wait(800); click('Fit Curve');`, wait: 7000 },
  { name: 'panphytrack', page: 'tools/panphytrack.html', kind: 'Tool', title: 'PanPhyTrack',
    setup: `click('#emptySample');`, wait: 6000 },
  { name: 'panphymd', page: 'tools/panphymd.html', kind: 'Tool', title: 'PanPhyMD',
    setup: `click('#loadSampleButton');`, wait: 4000 },
  { name: 'panphy3d', page: 'tools/panphy3d.html', kind: 'Tool', title: 'PanPhy3D',
    setup: `click('#btn-hide-intro'); await wait(500); click('Box');`, wait: 4000 },
  { name: 'sound_analyzer', page: 'tools/sound_analyzer.html', kind: 'Tool', title: 'Sound Analyzer' },
  { name: 'tone_generator', page: 'tools/tone_generator.html', kind: 'Tool', title: 'Tone Generator' },
  { name: 'panphymech', page: 'sandboxes/panphymech.html', kind: 'Sandbox', title: 'PanPhyMech',
    setup: `click('#empty-examples'); await wait(800); click('cradle');`, wait: 4000 },
  { name: 'panphycircuits', page: 'sandboxes/panphycircuits.html', kind: 'Sandbox', title: 'PanPhyCircuits',
    setup: `click('#empty-start'); await wait(800); click('Series and parallel resistors');`, wait: 4000 },
  { name: 'atomic_models', page: 'simulations/atomic_models.html', kind: 'Simulation', title: 'Atomic Models' },
  { name: 'nuclear_decay', page: 'simulations/nuclear_decay.html', kind: 'Simulation', title: 'Nuclear Decay' },
  { name: 'fission_fusion', page: 'simulations/fission_fusion.html', kind: 'Simulation', title: 'Fission and Fusion' },
  { name: 'electric_motors', page: 'simulations/electric_motors.html', kind: 'Simulation', title: 'Electric Motors' },
  { name: 'charges_in_fields', page: 'simulations/charges_in_fields.html', kind: 'Simulation', title: 'Charges in Fields' },
  { name: 'star_life_cycle', page: 'simulations/star_life_cycle.html', kind: 'Simulation', title: 'Life Cycle of a Star',
    setup: `const examples = document.getElementById('examples');
      examples.value = '18'; examples.dispatchEvent(new Event('change'));
      const scrub = document.getElementById('scrub');
      scrub.value = '3.9'; scrub.dispatchEvent(new Event('input'));`,
    wait: 4000 },
  { name: 'ripple_tank', page: 'simulations/ripple_tank.html', kind: 'Simulation', title: 'Virtual Ripple Tank' },
  { name: 'superposition', page: 'simulations/superposition.html', kind: 'Simulation', title: 'Wave Superposition' },
  { name: 'standing_wave', page: 'simulations/standing_wave.html', kind: 'Simulation', title: 'Standing Waves' },
  { name: 'states', page: 'simulations/states.html', kind: 'Simulation', title: 'States of Matter' },
  { name: 'lorentz', page: 'simulations/lorentz.html', kind: 'Simulation', title: 'Lorentz Transform' },
  { name: 'lorentz_learn', page: 'simulations/lorentz_learn.html', kind: 'Simulation', title: 'Lorentz Transform Learn Path' },
  { name: 'collision', page: 'simulations/collision.html', kind: 'Simulation', title: 'Collision Lab',
    setup: `click('.cl-preset[data-preset="elasticEqual"]');`, wait: 1500 },
  { name: 'timer', page: 'for_teachers/timer.html', kind: 'For teachers', title: 'Exam Timer' },
  { name: 'visualizer', page: 'for_teachers/visualizer.html', kind: 'For teachers', title: 'Camera Visualizer' },
  { name: 'keyfire', page: 'fun/keyfire.html', kind: 'Game', title: 'KeyFire' },
  { name: 'worldfall', page: 'fun/worldfall.html', kind: 'Game', title: 'Worldfall' },
  { name: 'games', page: 'games/index.html', kind: 'Games', title: 'PanPhy Games' },
  { name: 'grit_crawler', page: 'games/grit_crawler.html', kind: 'Game', title: 'Grit Crawler', wait: 40000 },
  { name: 'asteroid_storm', page: 'games/asteroid_storm.html', kind: 'Game', title: 'Asteroid Storm' },
  { name: 'mahjong', page: 'games/mahjong.html', kind: 'Game', title: 'Hong Kong Mahjong', wait: 4000 },
];

const wanted = process.argv.slice(2);
const cards = wanted.length ? CARDS.filter((card) => wanted.includes(card.name)) : CARDS;
if (!cards.length) { console.error(`No card named ${wanted.join(', ')}`); process.exit(1); }
mkdirSync(OUT, { recursive: true });

const shots = new Map();
await checkPages(cards, {
  tabs: 1,
  setup: async (tab) => {
    await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    await tab.send('Emulation.setDeviceMetricsOverride', { ...SHOT, deviceScaleFactor: 2, mobile: false });
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('panphy-theme', 'dark'); } catch {}" });
  },
  check: async (tab, card) => {
    // Every app opens in dark mode; first-visit prompts are declined.
    const problems = await tab.open(card.page, 5000);
    if (problems.length) return problems;
    await tab.evaluate(() => [...document.querySelectorAll('button')]
      .filter((button) => /^(Not now|Skip)$/.test(button.textContent.trim()) && button.offsetParent)
      .forEach((button) => button.click()));
    if (card.setup) {
      const expression = `(async () => {
        const wait = (ms) => new Promise((done) => setTimeout(done, ms));
        const click = (target) => {
          const element = /^[#.\\[]/.test(target) ? document.querySelector(target)
            : [...document.querySelectorAll('button, [role="button"], [role="menuitem"], li')]
              .filter((el) => el.offsetParent && el.textContent.toLowerCase().includes(target.toLowerCase()))
              .sort((a, b) => (a.tagName === 'LI') - (b.tagName === 'LI') || a.textContent.length - b.textContent.length)[0];
          if (!element) throw new Error('Nothing to click: ' + target);
          element.click();
        };
        ${card.setup}
      })()`;
      const result = await tab.send('Runtime.evaluate', { expression, awaitPromise: true });
      if (result.exceptionDetails) return [result.exceptionDetails.exception?.description || result.exceptionDetails.text];
    }
    await sleep(card.wait ?? 1000);
    const shot = await tab.send('Page.captureScreenshot', { format: 'png' });
    shots.set(card.name, Buffer.from(shot.data, 'base64'));
    return [];
  },
  report: (card, problems) => console.log(`${card.name}: ${problems.length ? problems.join('; ') : 'captured'}`),
});

// Lay each screenshot into the card, served from memory beside the repository's own files.
await checkPages(cards.filter((card) => shots.has(card.name)), {
  tabs: 1,
  setup: (tab) => tab.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false }),
  check: async (tab, card) => {
    const query = new URLSearchParams({ kind: card.kind, title: card.title, shot: card.name });
    await tab.open(`.github/scripts/og-card.html?${query}`, 300);
    await tab.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((img) => img.decode())]));
    await tab.evaluate(() => new Promise((done) => { const tick = () => ('ready' in document.body.dataset ? done() : setTimeout(tick, 50)); tick(); }));
    const png = await tab.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${card.name}.png`), Buffer.from(png.data, 'base64'));
    return [];
  },
  report: (card) => console.log(`${card.name}: assets/og/${card.name}.png`),
  serve: await shotServer(),
});

// The repository's files, plus /og-shot/<name>.png from the screenshots just taken.
async function shotServer() {
  const { createServer } = await import('node:http');
  const { existsSync, readFileSync, statSync } = await import('node:fs');
  const { extname, normalize, sep } = await import('node:path');
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2' };
  return (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const shot = path.match(/^\/og-shot\/(.+)\.png$/);
    if (shot && shots.has(shot[1])) { res.writeHead(200, { 'Content-Type': 'image/png' }).end(shots.get(shot[1])); return; }
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
  };
}
