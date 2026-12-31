// Sheets for playing with friends: how to play, a name and a code, and the table before the start.
import { ruleChoices, ruleList } from './rules.js';
import { t } from './text.js';
import { closeSheet, h, key, lacquer, sheet } from './ui.js';

const LETTERS = 12; // the longest name the server keeps

export function waysSheet(app, { alone, open, join }) {
  sheet(app, [], { label: t('start'), name: '.narrow.ways', buttons: [key(t('alone'), { data: { first: '' }, onclick: alone }), key(t('open'), { onclick: open }), key(t('join'), { onclick: join })] });
}

export function messageSheet(app, text, back = closeSheet) {
  sheet(app, h('p.message', text), { label: text, name: '.narrow', buttons: [lacquer('back', t('back'), { onclick: back })] });
}

/* Asks for a name, and for a code when joining. go({ name, code }) is called with both. */
export function whoSheet(app, { joining, name, code = '', back, go }) {
  const who = h('input.line', { type: 'text', maxlength: LETTERS * 2, autocomplete: 'nickname', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: joining ? 'next' : 'go', value: name });
  // inputmode none: the keys below are for fingers, and a phone's own keyboard would cover them.
  const number = joining ? h('input.line.code', { type: 'text', inputmode: 'none', autocomplete: 'off', maxlength: 4, value: code }) : null;
  const press = (digit) => { number.value = digit === null ? number.value.slice(0, -1) : `${number.value}${digit}`.slice(0, 4); check(); };
  const pad = joining ? h('div.pad', [1, 2, 3, 4, 5, null, 6, 7, 8, 9, 0].map((d) => key(d === null ? '⌫' : `${d}`, { 'aria-label': d === null ? t('erase') : `${d}`, onclick: () => press(d) }))) : null;
  const ready = () => who.value.trim() && (!joining || /^\d{4}$/.test(number.value));
  const send = key(t(joining ? 'sit' : 'open'), { onclick: () => submit() });
  const check = () => { send.disabled = !ready(); };
  function submit() {
    if (!ready() || send.disabled) return;
    send.disabled = true; send.firstChild.textContent = t('connecting');
    go({ name: who.value.trim(), code: number?.value });
  }
  who.addEventListener('input', check);
  number?.addEventListener('input', () => { number.value = number.value.replace(/\D/g, ''); check(); });
  for (const box of [who, number]) box?.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; if (ready()) submit(); else if (box === who) number?.focus(); });
  const panel = sheet(app, h('div.who', h('label', h('span', t('name')), who), joining ? h('label', h('span', t('code')), number) : null, pad),
    { label: t(joining ? 'join' : 'open'), stay: true, name: '.asking', buttons: [lacquer('back', t('back'), { onclick: back }), send] });
  check();
  if (!name) who.focus({ preventScroll: true }); else (number ?? send).focus({ preventScroll: true });
  return panel;
}

/* The table before the start. draw(message) shows a state from the server; `sent` sends one back. */
export function lobbySheet(app, { send, leave, changed }) {
  const page = h('div.lobby'); const feet = h('div.feet'); let last = ''; let now = null; let ruling = false; let panel = null;
  const show = () => { ruling = false; panel = sheet(app, page, { label: t('lobby'), stay: true, name: '.waiting', buttons: [feet] }); };
  function rules() {
    ruling = true;
    const options = { ...now.options };
    sheet(app, [h('h2', t('ruleSet')), ruleChoices(options, (name, value) => { options[name] = value; send({ type: 'options', options: { [name]: value } }); changed(name, value); })],
      { label: t('ruleSet'), stay: true, buttons: [lacquer('back', t('back'), { onclick: () => { show(); draw(now); } })] });
  }
  function draw(message) {
    now = message;
    if (ruling) return;
    const { you, host, seats } = message.table; const mine = you === host;
    const is = JSON.stringify([message.code, message.options, message.table, document.documentElement.lang]);
    if (is === last) return;
    last = is;
    const held = document.activeElement?.dataset?.id;
    page.replaceChildren(h('h2', `${t('code')} `, h('b.number', { 'aria-label': [...message.code].join(' ') }, message.code)),
      h('ol.sitters', seats.map((s, i) => h(`li${s ? '' : '.free'}${s && !s.here ? '.out' : ''}`, h('span.name', s ? s.name : t('computer')),
        i === you ? h('i', t('you')) : i === host ? h('i', t('host')) : null,
        mine && s && i !== you ? key(t('remove'), { 'aria-label': `${t('remove')} ${s.name}`, data: { id: `out${i}` }, onclick: () => send({ type: 'remove', seat: i }) }) : null))),
      ruleList(message.options));
    feet.replaceChildren(lacquer('leave', t('leave'), { data: { id: 'leave' }, onclick: leave }),
      ...(mine ? [key(t('ruleSet'), { data: { id: 'rules' }, onclick: rules }), lacquer('deal', t('deal'), { data: { id: 'deal' }, onclick: () => send({ type: 'start' }) })] : [h('p.hold', t('waitStart')(seats[host]?.name ?? ''))]));
    panel.box.querySelector(`[data-id="${held ?? (mine ? 'deal' : 'leave')}"]`)?.focus({ preventScroll: true });
  }
  show();
  return { draw, close: () => { if (ruling) closeSheet(); else panel.close(true); } };
}
