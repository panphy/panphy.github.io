import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  NORMAL_PROMPT_LENGTH_CAPS, HARD_GUEST_COUNTS,
  typedLength, normalPromptLengthCap, withinLength, hardGuestCount, variantCounts, planVariants,
} from '../src/difficulty.js';
import { EASY_WORDS, MEDIUM_WORDS, HARD_WORDS } from '../src/question-bank.js';

const longest = (entries) => entries.reduce((best, entry) => (typedLength(entry) > typedLength(best) ? entry : best));

test('typed length ignores spaces and punctuation', () => {
  assert.equal(typedLength({ term: 'specific latent heat of fusion' }), 26);
  assert.equal(typedLength({ term: "Fleming's left hand rule" }), 20);
});

test('minion caps increase gently and stay capped in late stages', () => {
  for (let level = 2; level <= 10; level += 1) {
    assert.ok(normalPromptLengthCap(level) >= normalPromptLengthCap(level - 1), `level ${level}`);
  }
  assert.equal(normalPromptLengthCap(NORMAL_PROMPT_LENGTH_CAPS.length + 1), 14);
  assert.equal(normalPromptLengthCap(10), 14);
});

// Stage 1 draws only from the easy list, so an over-long easy keyword would be silently dropped.
test('every easy keyword fits the stage 1 cap', () => {
  const worst = longest(EASY_WORDS);
  assert.ok(
    typedLength(worst) <= normalPromptLengthCap(1),
    `"${worst.term}" is ${typedLength(worst)} letters; move it to MEDIUM_WORDS or shorten it`,
  );
});

test('stage 1 has no hard guests and stages 2-4 have some that fit', () => {
  assert.equal(hardGuestCount(1), 0);
  assert.equal(hardGuestCount(5), 0);
  for (let level = 2; level <= HARD_GUEST_COUNTS.length; level += 1) {
    const [fewest, most] = HARD_GUEST_COUNTS[level - 1];
    assert.equal(hardGuestCount(level, () => 0), fewest);
    assert.equal(hardGuestCount(level, () => 0.999), most);
    assert.ok(withinLength(HARD_WORDS, normalPromptLengthCap(level)).length >= 10, `level ${level} guest pool`);
  }
});

test('every capped stage still has plenty of normal keywords', () => {
  const poolFor = (level) => (level >= 5 ? [...MEDIUM_WORDS, ...HARD_WORDS] : level >= 3 ? [...EASY_WORDS, ...MEDIUM_WORDS] : EASY_WORDS);
  for (let level = 1; level <= NORMAL_PROMPT_LENGTH_CAPS.length; level += 1) {
    assert.ok(withinLength(poolFor(level), normalPromptLengthCap(level)).length >= 40, `level ${level}`);
  }
});

test('long phrases stay out of normal pools at every stage', () => {
  const longTerms = HARD_WORDS.filter(entry => typedLength(entry) > 14);
  for (let level = 1; level <= 10; level += 1) {
    assert.equal(withinLength(longTerms, normalPromptLengthCap(level)).length, 0);
  }
});


test('startup dependencies share the page release version to avoid mixed cached code', () => {
  const html = readFileSync(new URL('../../keyfire.html', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const difficulty = readFileSync(new URL('../src/difficulty.js', import.meta.url), 'utf8');
  const version = html.match(/keyfire\/src\/main\.js\?v=([^"&]+)/)?.[1];
  assert.ok(version, 'entry module must have a cache version');
  assert.ok(html.includes(`keyfire/src/styles.css?v=${version}"`));
  assert.ok(main.includes(`from './difficulty.js?v=${version}'`));
  assert.ok(main.includes(`from './prompt-utils.js?v=${version}'`));
  assert.ok(difficulty.includes(`from './prompt-utils.js?v=${version}'`));
});


test('the meadow has only plain monsters, and later stages add variants', () => {
  assert.deepEqual(variantCounts(1), { shield: 0, splitter: 0, caster: 0 });
  assert.ok(variantCounts(2).shield > 0);
  assert.ok(variantCounts(3).splitter > 0);
  assert.ok(variantCounts(4).caster > 0);
  assert.equal(variantCounts(9), variantCounts(5));
});

test('variants never take the first monster or a reserved slot', () => {
  for (let stage = 1; stage <= 5; stage += 1) {
    const plan = planVariants(stage, 14, [3, 7]);
    const counts = variantCounts(stage);
    assert.equal(plan.size, counts.shield + counts.splitter + counts.caster);
    for (const slot of plan.keys()) assert.ok(slot >= 1 && slot < 14 && slot !== 3 && slot !== 7);
    for (const kind of ['shield', 'splitter', 'caster']) {
      assert.equal([...plan.values()].filter(value => value === kind).length, counts[kind]);
    }
  }
  assert.equal(planVariants(5, 3).size, 2);
});
