// The house rules as choices, for a game here and for a table with friends.
import { t } from './text.js';
import { choice, h } from './ui.js';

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

// changed(key, value) is called for each choice made. A time limit is offered if `options` has one.
export const ruleChoices = (options, changed) => shown(options).map(([key, list]) => choice(t(key),
  list.map((o) => ({ value: o.value, label: t(o.label), ...(o.note ? { note: t(o.note) } : {}) })), options[key], (value) => changed(key, value)));

// The same, only to read.
export const ruleList = (options) => h('dl.rule-list', shown(options).map(([key, list]) => h('div', h('dt', t(key)), h('dd', t(list.find((o) => o.value === options[key])?.label ?? 'off')))));
