// Sheets for playing with friends: a name and a code, and the table before the start.
import { CODE } from './remote.js';
import { ruleChoices, ruleList } from './rules.js';
import { t } from './text.js';
import { closeSheet, h, key, lacquer, piece, qrPicture, sheet } from './ui.js';

const LETTERS = 12; // the longest name the server keeps
const DIGITS = 6; // in a table's code

export function messageSheet(app, text, back = closeSheet) {
  sheet(app, h('p.message', text), { label: text, name: '.narrow', buttons: [lacquer('back', t('back'), { onclick: back })] });
}

/* Asks for a name, and for a code when joining. go({ name, code, say }) is called with both; say(text) shows how it is going. */
export function whoSheet(app, { joining, name, code = '', face, back, go }) {
  const who = h('input.line', { type: 'text', maxlength: LETTERS * 2, autocomplete: 'nickname', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: joining ? 'next' : 'go', value: name });
  // inputmode none: the keys below are for fingers, and a phone's own keyboard would cover them.
  const number = joining ? h('input.line.code', { type: 'text', inputmode: 'none', autocomplete: 'off', value: code }) : null;
  const press = (digit) => { number.value = digit === null ? number.value.slice(0, -1) : `${number.value}${digit}`.slice(0, DIGITS); check(); };
  // After a click the keyboard goes on with the number.
  const pad = joining ? h('div.pad', [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, null].map((d) => key(d === null ? t('erase') : `${d}`, { onclick: (e) => { press(d); if (e.detail) number.focus({ preventScroll: true }); } }))) : null;
  const ready = () => who.value.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim() && // what the server would keep of it
    (!joining || CODE.test(number.value));
  const word = joining ? 'sit' : 'open'; const send = lacquer(word, t(word), { onclick: () => submit() }); const busy = h('p.hold', { role: 'status' });
  const check = () => { send.disabled = !ready(); };
  function submit() {
    if (!ready() || send.disabled) return;
    send.disabled = true; busy.textContent = t('connecting');
    go({ name: who.value.trim(), code: number?.value, say: (text) => { busy.textContent = text; } });
  }
  const trim = () => { const letters = [...who.value]; if (letters.length > LETTERS) who.value = letters.slice(0, LETTERS).join(''); check(); };
  who.addEventListener('input', (e) => { if (e.isComposing) check(); else trim(); }); who.addEventListener('compositionend', trim); trim();
  number?.addEventListener('input', () => { number.value = number.value.replace(/\D/g, '').slice(0, DIGITS); check(); });
  for (const box of [who, number]) box?.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; if (ready()) submit(); else if (box === who) number?.focus(); });
  pad?.addEventListener('keydown', (e) => { if (/^\d$/.test(e.key)) press(Number(e.key)); else if (e.key === 'Backspace') press(null); });
  const portrait = face(() => ({ name: who.value, code: number?.value }));
  const panel = sheet(app, h('div.asker', portrait, h('div.who', h('label', h('span', t('name')), who), joining ? h('label', h('span', t('code')), number) : null, pad)),
    { label: t(joining ? 'join' : 'open'), stay: true, name: '.asking', buttons: [busy, lacquer('back', t('back'), { onclick: back }), send] });
  check();
  if (!name) who.focus({ preventScroll: true }); else (number ?? send).focus({ preventScroll: true });
  return panel;
}

// Who has sat down; a mug of tea keeps the place of a computer player. The host can send somebody away; the key asks first, since they cannot come back.
function sitters({ you, host, seats }, remove, portrait) {
  const ask = (seat) => (e) => {
    const word = e.currentTarget.firstChild;
    if (word.textContent === t('sure')) { remove(seat); return; }
    word.textContent = t('sure'); setTimeout(() => { word.textContent = t('remove'); }, 3000);
  };
  return h('ol.sitters', seats.map((s, i) => h(`li${s ? '' : '.free'}${s && (!s.here || s.asleep) ? '.out' : ''}`, s ? portrait(s, i === you) : piece('span', 'props', 'mug', { 'aria-hidden': 'true' }), h('span.name', s ? s.name : t('computer')),
    i === you ? h('i', t('you')) : i === host ? h('i', t('host')) : null,
    you === host && s && i !== you ? key(t('remove'), { 'aria-label': `${t('remove')} ${s.name}`, data: { id: `out${i}` }, onclick: ask(i) }) : null)));
}
// In two halves, easier to read out.
export const codeLine = (code, tag = 'h2') => h(tag, `${t('code')} `, h('b.number', { 'aria-label': [...code].join(' ') }, [code.slice(0, code.length / 2), code.slice(code.length / 2)].map((half) => h('span', half))));

const linkTo = (code) => `${location.origin}${location.pathname}?table=${code}`;

/* The way to a table for friends: a QR code and a link. During a game it also lists who is at the table; draw(message) keeps that up to date. */
export function inviteSheet(app, { code, table = null, portrait, remove, back }) {
  const link = linkTo(code); const people = h('div.people'); const said = h('p.hold', { role: 'status' });
  const copy = async () => { try { await navigator.clipboard.writeText(link); said.textContent = t('copied'); } catch { said.replaceChildren(h('span.link', link)); } };
  let last = '';
  const draw = (message) => { const is = JSON.stringify(message.table); if (is !== last) { last = is; people.replaceChildren(sitters(message.table, remove, portrait)); } };
  if (table) draw({ table });
  // Phones offer WhatsApp and the like; where nothing is offered, the link can be copied.
  const send = navigator.share ? lacquer('send', t('send'), { data: { first: '' }, onclick: () => navigator.share({ title: t('title'), text: t('come')(code), url: link }).catch(() => {}) }) : null;
  const panel = sheet(app, h(`div.invite${table ? '.with' : ''}`, qrPicture(link, t('qr')), h('div', codeLine(code), table ? people : h('div.links', send, lacquer('copy', t('copy'), { onclick: copy })))),
    { label: t('invite'), stay: true, name: '.asking', buttons: [said, table ? send ?? lacquer('copy', t('copy'), { onclick: copy }) : null, lacquer('back', t('back'), { onclick: back })] });
  return { draw, open: () => panel.box.isConnected };
}

/* The table before the start. draw(message) shows a state from the server, and lost(true) that there is no connection. */
export function lobbySheet(app, { send, leave, portrait, byHand, changed }) {
  const page = h('div.lobby'); const feet = h('div.feet'); let last = ''; let now = null; let over = false; let cut = false; let panel = null;
  const show = () => { over = false; panel = sheet(app, page, { label: t('lobby'), stay: true, name: '.waiting', buttons: [feet] }); };
  const back = () => { last = ''; show(); draw(now); }; // drawn anew, as portraits stop once they are off the page
  // Other sheets lie over this one; it is drawn again on the way back.
  const invite = () => { over = true; inviteSheet(app, { code: now.code, back }); };
  function rules() {
    over = true;
    const options = { ...now.options };
    sheet(app, [h('h2', t('ruleSet')), ruleChoices(options, (changes) => { send({ type: 'options', options: changes }); changed(changes); })],
      { label: t('ruleSet'), stay: true, buttons: [lacquer('back', t('back'), { onclick: back })] });
  }
  function draw(message) {
    now = message;
    if (over) return;
    const { you, host, seats } = message.table; const mine = you === host;
    const is = JSON.stringify([message.code, message.options, message.table, cut, document.documentElement.lang]);
    if (is === last) return;
    last = is;
    const held = document.activeElement?.dataset?.id;
    page.replaceChildren(h('div', h('div.head', codeLine(message.code), lacquer('invite', t('invite'), { data: { id: 'invite' }, onclick: invite })), sitters(message.table, (seat) => send({ type: 'remove', seat }), portrait)), h('div', byHand(), ruleList(message.options)));
    feet.replaceChildren(lacquer('leave', t('leave'), { data: { id: 'leave' }, onclick: leave }),
      ...(cut ? [h('p.hold', { role: 'status' }, t('lost'))] : mine ? [lacquer('ruleSet', t('ruleSet'), { data: { id: 'rules' }, onclick: rules }), lacquer('deal', t('deal'), { data: { id: 'deal' }, onclick: () => send({ type: 'start' }) })] : [h('p.hold', t('waitStart')(seats[host]?.name ?? ''))]));
    panel.box.querySelector(`[data-id="${held ?? (mine ? 'deal' : 'leave')}"]`)?.focus({ preventScroll: true });
  }
  show();
  return { draw, lost: (yes) => { cut = yes; if (now) draw(now); }, close: () => { if (over) closeSheet(); else panel.close(true); } };
}
