// Small pieces of the page: tiles as pictures, brush lettering, and sheets that open over the table.
import * as pictures from './pieces.js';
import { tileName } from './text.js';
import { qr } from './qr.js';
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
  const edge = 4; const size = rows.length + edge * 2; const el = h('div.qr', { role: 'img', 'aria-label': label });
  const path = rows.flatMap((row, y) => [...row.map((dark) => (dark ? 1 : 0)).join('').matchAll(/1+/g)].map((run) => `M${run.index + edge} ${y + edge}h${run[0].length}v1h-${run[0].length}z`)).join('');
  el.innerHTML = `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path d="${path}"/></svg>`;
  return el;
}

export const brush = (word) => h('span.brush', { 'aria-hidden': 'true', data: { word } });
export function tilePicture(kind, name = '.tile') {
  const el = h(`span${name}`, { role: 'img', 'aria-label': kind < 0 ? '' : tileName(kind) });
  if (kind < 0) el.classList.add('back');
  else { el.style.setProperty('--col', kind % 9); el.style.setProperty('--row', Math.floor(kind / 9)); }
  return el;
}
export const pictureOf = (tile, name) => tilePicture(tile === null ? -1 : kindOf(tile), name);

let open = null;
/* Opens a sheet over `parent` and keeps the keyboard inside it. close() ends it; onclose runs then.
   A sheet with `stay` cannot be waved away with Escape. `buttons` stay in view under the scrolling page; `around` lies beside the paper. */
export function sheet(parent, content, { label, name = '', stay = false, buttons = [], around = [], onclose = () => {} } = {}) {
  open?.close(true);
  const box = h(`div.sheet-box${name}`, around, h('div.page', content), buttons.length ? h('div.buttons', buttons) : null);
  const back = h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, box);
  const before = document.activeElement;
  const others = [...parent.children].filter((c) => !c.inert);
  for (const c of others) c.inert = true;
  parent.append(back);
  const self = {
    box,
    close(replaced = false) {
      if (open !== self) return;
      open = null; back.remove();
      for (const c of others) c.inert = false;
      if (!replaced && before?.isConnected) before.focus({ preventScroll: true });
      onclose(replaced);
    }
  };
  open = self;
  if (!stay) {
    back.addEventListener('pointerdown', (e) => { if (e.target === back) self.close(); });
    back.addEventListener('keydown', (e) => { if (e.key === 'Escape') self.close(); });
  }
  (box.querySelector('[data-first]') ?? box.querySelector('button, input'))?.focus({ preventScroll: true });
  return self;
}
export const closeSheet = () => open?.close(true);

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
