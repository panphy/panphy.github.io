// Small pieces of the page: tiles as pictures, and sheets that open over the table.
import * as pictures from './pieces.js';
import { tileName } from './text.js';
import { qr } from './qr.js';
import { tileCode } from './qrtile.js';
import { kindOf } from './tiles.js';

// h('button.big', { onclick }, 'text', child…)
export function h(name, ...rest) {
  const [tag, ...classes] = name.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (tag === 'button') el.type = 'button';
  for (const part of rest.flat(Infinity)) {
    if (part === null || part === undefined || part === false) continue;
    if (typeof part === 'object' && !(part instanceof Node)) {
      for (const [k, v] of Object.entries(part)) {
        if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'data') Object.assign(el.dataset, v);
        else if (v === true) el.setAttribute(k, ''); else if (v !== false && v !== null) el.setAttribute(k, v);
      }
    } else el.append(part);
  }
  return el;
}

// A thing cut out of one of the painted pictures: piece('span', 'pieces', 'cube0'). --z in the styles is the size of a base pixel.
export function piece(tag, sheet, name, ...rest) {
  const [x, y, w, h_] = pictures[sheet].at[name];
  return h(`${tag}.piece.of-${sheet}`, { style: `--x:${x};--y:${y};--w:${w};--h:${h_};--sheet:${pictures[sheet].width}` }, ...rest);
}
// A lacquer button with its word painted on it.
export const lacquer = (name, label, more) => piece('button', name in pictures.buttons.at ? 'buttons' : 'friends', name, { 'aria-label': label, ...more });

// A key like those in the settings, for words that are not painted.
export const key = (label, more) => h('button.key', more, h('span', label));

export function qrPicture(text, label) {
  const rows = qr(text);
  if (!rows) return null;
  const el = h('div.qr', { role: 'img', 'aria-label': label });
  el.innerHTML = tileCode(rows);
  return el;
}

export function tilePicture(kind, name = '.tile') {
  const el = h(`span${name}`, { role: 'img', 'aria-label': kind < 0 ? '' : tileName(kind) });
  if (kind < 0) el.classList.add('back');
  else { el.style.setProperty('--col', kind % 9); el.style.setProperty('--row', Math.floor(kind / 9)); }
  return el;
}
export const pictureOf = (tile, name) => tilePicture(tile === null ? -1 : kindOf(tile), name);

let open = null;
/* Opens a sheet over `parent` and keeps the keyboard inside it. close() ends it.
   A sheet with `stay` cannot be waved away with Escape. `buttons` stay in view under the scrolling page; `around` lies beside the paper. */
export function sheet(parent, content, { label, name = '', stay = false, buttons = [], around = [] } = {}) {
  const origin = open?.origin ?? document.activeElement; // where the keyboard was before the first of several sheets
  open?.close(true);
  const page = h('div.page', content); const more = h('span.more', { 'aria-hidden': 'true', onclick: () => page.scrollBy({ top: page.clientHeight * .8, behavior: 'smooth' }) });
  const box = h(`div.sheet-box${name}`, around, page, more, buttons.length ? h('div.buttons', buttons) : null);
  // A pencil arrow while there is more below.
  const below = () => { more.hidden = page.scrollHeight - page.scrollTop - page.clientHeight < 14; }; page.addEventListener('scroll', below, { passive: true });
  const sizes = new ResizeObserver(below); sizes.observe(page); for (const part of page.children) sizes.observe(part);
  const back = h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, box);
  const others = [...parent.children].filter((c) => !c.inert && !c.matches('.knock')); // somebody at the door can be answered over any sheet
  for (const c of others) c.inert = true;
  parent.append(back);
  const self = {
    box, origin,
    close(replaced = false) {
      if (open !== self) return;
      open = null; tip?.drop(); back.remove(); sizes.disconnect();
      for (const c of others) c.inert = false;
      document.removeEventListener('keydown', escape);
      if (!replaced && origin?.isConnected) origin.focus({ preventScroll: true });
    }
  };
  function escape(e) { if (e.key === 'Escape') self.close(); }
  open = self;
  if (!stay) {
    // Not before the finger is lifted, or the tap would also press what lies under the sheet.
    let down = null; back.addEventListener('pointerdown', (e) => { down = e.target; });
    back.addEventListener('click', (e) => { if (e.target === back && down === back) self.close(); });
    document.addEventListener('keydown', escape);
  }
  (box.querySelector('[data-first]') ?? box.querySelector('button, input'))?.focus({ preventScroll: true });
  return self;
}
/* Gives a button in a sheet a slip of paper that explains it, laid over the sheet: with the mouse over it, at a tap, or with the
   keyboard on it. A second tap, a tap elsewhere, scrolling or Escape takes the slip away. */
let tip = null;
const SLIP = Object.assign(new Image(), { fetchPriority: 'low', src: new URL('../img/slip.webp?v=2', import.meta.url).href }); // here before the first slip
let slips = 0;
// Lays what is in an element on a piece of paper, torn by hand all round. The unit is the element's --z or --u in pixels.
// The same words always get the same tear, and paper that still fits stays where it is when only what is on it changes.
export function onTornPaper(el, unit, words, content) {
  const was = el.querySelector('.torn');
  if (content) { for (const child of [...el.childNodes]) if (child !== was) child.remove(); el.append(...content); }
  const w = el.offsetWidth / unit; const height = el.offsetHeight / unit;
  if (!w || was?.dataset.words === words && Math.abs(was.viewBox.baseVal.width - w) < 6 && Math.abs(was.viewBox.baseVal.height - height) < 2) return;
  was?.remove();
  el.insertAdjacentHTML('afterbegin', torn(w, height, [...words].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e6, 7)));
  el.firstElementChild.dataset.words = words;
}
function torn(w, h, seed) {
  const id = `torn${slips++}`;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  // A tear wanders: wide drifts, and ever smaller turns within them. It meets the next one at the corner.
  const tear = (length) => {
    const drifts = [[88, 1.7], [37, .8], [16, .42], [7, .22], [3, .12]].map(([step, size]) => [step, Array.from({ length: Math.ceil(length / step) + 2 }, () => (random() * 2 - 1) * size)]);
    const drift = (d) => drifts.reduce((sum, [step, at]) => { const i = Math.floor(d / step); const t = d / step - i; return sum + at[i] + (at[i + 1] - at[i]) * t * t * (3 - 2 * t); }, 0);
    const from = drift(0); const to = drift(length);
    return Array.from({ length: Math.ceil(length / 1.5) + 1 }, (_, i) => Math.min(i * 1.5, length)).map((d) => [d, drift(d) - from - (to - from) * d / length]);
  };
  const sides = [...tear(w), ...tear(h).map(([d, out]) => [w + out * .7, d]), ...tear(w).map(([d, out]) => [w - d, h + out]), ...tear(h).map(([d, out]) => [out * .7, h - d])];
  const edge = `M${sides.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
  const lines = Array.from({ length: Math.ceil(h / 7.3) }, (_, i) => `M-5 ${(i * 7.3 + 5.4).toFixed(1)}H${w + 5}`).join('');
  return `<svg class="torn" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><clipPath id="${id}"><path d="${edge}"/></clipPath><path class="shade" d="${edge}"/><path class="face" d="${edge}"/><path class="lines" clip-path="url(#${id})" d="${lines}"/><g class="paper" clip-path="url(#${id})"><image href="${SLIP.src}" x="-5" y="-5" width="${w + 10}" height="${h + 10}" preserveAspectRatio="${['xMin', 'xMid', 'xMax'][seed % 3]}${['YMin', 'YMid', 'YMax'][seed % 5 % 3]} slice"/></g><path class="edge" d="${edge}"/></svg>`;
}
export function tipped(button, content) {
  const shown = () => tip?.button === button;
  const lay = () => {
    if (shown()) return;
    tip?.drop();
    const box = button.closest('.sheet-box'); const slip = h('div.tip', { role: 'tooltip', id: 'tip' }, content()); const scrolled = button.closest('.page');
    box.append(slip); button.setAttribute('aria-describedby', 'tip');
    onTornPaper(slip, parseFloat(getComputedStyle(slip).fontSize) / 15.5, button.textContent);
    // Under the word, or over it where there is more room, and never off the screen.
    const place = () => {
      const b = button.getBoundingClientRect(); const o = box.getBoundingClientRect(); const s = slip.getBoundingClientRect(); const gap = 8;
      const under = innerHeight - b.bottom; const y = under >= s.height + gap * 2 || under >= b.top ? Math.min(b.bottom + gap, innerHeight - s.height - gap) : Math.max(gap, b.top - s.height - gap);
      slip.style.left = `${Math.max(gap, Math.min(b.left, innerWidth - s.width - gap)) - o.left}px`; slip.style.top = `${y - o.top}px`;
    };
    place();
    const scrolls = () => { if (button.matches(':focus-visible')) place(); else drop(); }; // the keyboard itself brings a word into view
    const away = (e) => { if (!button.contains(e.target)) drop(); }; const escape = (e) => { if (e.key === 'Escape') { e.stopPropagation(); drop(); } };
    const drop = () => { slip.remove(); button.removeAttribute('aria-describedby'); scrolled.removeEventListener('scroll', scrolls); removeEventListener('resize', drop); removeEventListener('pointerdown', away, true); removeEventListener('keydown', escape, true); tip = null; };
    scrolled.addEventListener('scroll', scrolls); addEventListener('resize', drop); addEventListener('pointerdown', away, true); addEventListener('keydown', escape, true);
    tip = { button, drop };
  };
  const drop = () => { if (shown()) tip.drop(); };
  let by = ''; // what pressed it
  button.addEventListener('pointerdown', (e) => { by = e.pointerType; });
  button.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') lay(); });
  button.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') drop(); });
  button.addEventListener('focus', () => { if (button.matches(':focus-visible')) lay(); });
  button.addEventListener('blur', drop);
  button.addEventListener('click', () => { if (shown() && by !== 'mouse') drop(); else lay(); by = ''; });
  return button;
}
export const closeSheet = () => open?.close();

// One choice out of a few: [{ value, label, note }]. The note of the chosen one is shown under the row.
export function choice(label, options, value, onchange) {
  const id = `c${Math.random().toString(36).slice(2, 8)}`;
  const note = h('p.note');
  const show = (v) => { note.textContent = options.find((o) => o.value === v)?.note ?? ''; };
  show(value);
  const row = h('div.choices', { role: 'radiogroup', 'aria-labelledby': id }, options.map((o) => h('label',
    h('input', { type: 'radio', name: id, checked: o.value === value, onchange: () => { show(o.value); onchange(o.value); } }), h('span', o.label))));
  return h('div.setting', h('span.setting-name', { id }, label), h('div.setting-side', row, options.some((o) => o.note) ? note : null));
}
