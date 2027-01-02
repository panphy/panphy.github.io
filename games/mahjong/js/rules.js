// The house rules as choices, for a game here and for a table with friends.
import { DEFAULTS } from './game.js';
import { t } from './text.js';
import { choice, h, key } from './ui.js';

const flag = (note) => [{ value: true, label: 'on', note }, { value: false, label: 'off' }];
const RULES = {
  level: ['easy', 'normal', 'hard'].map((value) => ({ value, label: value })),
  rounds: [1, 2, 4].map((n) => ({ value: n, label: `rounds${n}` })),
  minFaan: [{ value: 3, label: 'faan3' }, { value: 1, label: 'faan1' }],
  payment: [{ value: 'full', label: 'full', note: 'fullNote' }, { value: 'half', label: 'half', note: 'halfNote' }],
  multipleWins: [{ value: false, label: 'single', note: 'singleNote' }, { value: true, label: 'several', note: 'severalNote' }],
  dealerStaysOnDraw: [{ value: false, label: 'passes' }, { value: true, label: 'stays' }],
  liability: flag('liabilityNote'), flowerWins: flag('flowerWinsNote'),
  swapCalls: [{ value: false, label: 'notAllowed', note: 'noSwapNote' }, { value: true, label: 'allowed', note: 'swapNote' }]
};
const PACE = { pace: ['normal', 'slow', 'none'].map((value) => ({ value, label: `pace_${value}`, ...(value === 'none' ? {} : { note: `pace_${value}Note` }) })) };
const shown = (options) => Object.entries({ ...RULES, ...('pace' in options ? PACE : {}) }).filter(([key]) => key in options);

// changed({ key: value }) is called for each choice made. A time limit is offered if `options` has one. When something differs
// from the usual rules, a button at the end puts them all back.
export function ruleChoices(options, changed) {
  const usual = { ...DEFAULTS, pace: 'normal' }; const odd = () => shown(options).filter(([key]) => options[key] !== usual[key]).map(([key]) => [key, usual[key]]);
  const box = h('div'); const set = (changes) => { Object.assign(options, changes); changed(changes); };
  const back = h('div.setting', h('span'), h('div', key(t('usualRules'), { onclick: () => { set(Object.fromEntries(odd())); draw(); box.querySelector('input:checked').focus(); } })));
  const draw = () => {
    box.replaceChildren(...shown(options).map(([name, list]) => choice(t(name), list.map((o) => ({ value: o.value, label: t(o.label), ...(o.note ? { note: t(o.note) } : {}) })), options[name],
      (value) => { set({ [name]: value }); back.hidden = !odd().length; })), back);
    back.hidden = !odd().length;
  };
  draw();
  return box;
}

// The same, only to read.
export const ruleList = (options) => h('dl.rule-list', shown(options).map(([key, list]) => h('div', h('dt', t(key)), h('dd', t(list.find((o) => o.value === options[key])?.label ?? 'off')))));
