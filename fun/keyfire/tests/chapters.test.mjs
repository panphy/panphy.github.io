import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY_BEATS, storyBeatForStage, BOSS_SPEECHES } from '../src/story.js';
import { CHAPTERS, MINE_PALETTE, FINAL_STAGE_PALETTE, SEASON_PALETTES, STAGE_COUNT, chapterForStage } from '../src/chapters.js';

test('five stages, one chapter each', () => {
  assert.equal(STAGE_COUNT, 5);
  const kits = [];
  for (let stage = 1; stage <= STAGE_COUNT; stage += 1) kits.push(chapterForStage(stage).kit);
  assert.deepEqual(kits, ['meadow', 'forest', 'mountain', 'winter', 'sky']);
});

test('every chapter has a title and its own boss', () => {
  const bosses = CHAPTERS.map(chapter => chapter.boss);
  assert.equal(new Set(bosses).size, CHAPTERS.length);
  for (const chapter of CHAPTERS) {
    assert.ok(chapter.title, chapter.kit);
    assert.ok(chapter.boss, chapter.kit);
  }
});

test('palettes follow the seasons, then the night sky; the pass runs into the mine', () => {
  for (let stage = 1; stage <= 4; stage += 1) assert.equal(chapterForStage(stage).palette, SEASON_PALETTES[stage - 1]);
  assert.equal(chapterForStage(5).palette, FINAL_STAGE_PALETTE);
  assert.equal(chapterForStage(3).late.palette, MINE_PALETTE);
  assert.ok(chapterForStage(3).late.title);
  for (const stage of [1, 2, 4, 5]) assert.equal(chapterForStage(stage).late, undefined);
});

test('every palette has the fields the game fades between', () => {
  const fields = Object.keys(SEASON_PALETTES[0]);
  for (const palette of [...SEASON_PALETTES, MINE_PALETTE, FINAL_STAGE_PALETTE]) {
    for (const field of fields) assert.ok(field in palette, `${palette.name} has ${field}`);
    assert.equal(palette.leafColors.length, 3);
  }
});

test('stages outside the run stay in range', () => {
  assert.equal(chapterForStage(0).kit, 'meadow');
  assert.equal(chapterForStage(9).kit, 'sky');
});

test('each chapter boss is a boss model the game has', async () => {
  const { readFileSync } = await import('node:fs');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = main.indexOf('const BOSS_TYPES = [');
  const table = main.slice(start, main.indexOf('\n];', start));
  for (const { boss } of CHAPTERS) assert.ok(table.includes(`name: '${boss}'`), boss);
});

test('the meadow is plain; every later chapter has a set-piece of its own', () => {
  assert.equal(chapterForStage(1).setPiece, undefined);
  const pieces = [2, 3, 4, 5].map(stage => chapterForStage(stage).setPiece);
  assert.deepEqual(pieces, ['bridge', 'cart', 'blizzard', 'flight']);
});

test('every stage has a storyteller; only the first is not held by a myth', async () => {
  assert.equal(STORY_BEATS.length, STAGE_COUNT);
  for (let stage = 1; stage <= STAGE_COUNT; stage += 1) {
    const beat = storyBeatForStage(stage);
    assert.ok(beat.name && beat.lines.length >= 3 && beat.lines.length <= 4, `stage ${stage}`);
    for (const line of beat.lines) assert.ok(line.length <= 125, line);
    assert.equal(!!beat.held, stage > 1);
  }
});

test('every boss has its say before its fight: three lines, in a voice deeper than any storyteller', () => {
  const lowestStoryVoice = Math.min(...STORY_BEATS.map(beat => beat.voice));
  for (const chapter of CHAPTERS) {
    const speech = BOSS_SPEECHES[chapter.boss];
    assert.ok(speech, `${chapter.boss} has a speech`);
    assert.equal(speech.lines.length, 3, chapter.boss);
    assert.equal(speech.defeat.length, 1, `${chapter.boss} has a last word`);
    for (const line of [...speech.lines, ...speech.defeat]) assert.ok(line.length <= 110, line);
    assert.ok(speech.voice < lowestStoryVoice, chapter.boss);
    // Blips are 360 + 70 × voice hertz: keep them an audible growl, not a rumble.
    assert.ok(360 + 70 * speech.voice >= 120, chapter.boss);
  }
  assert.deepEqual(Object.keys(BOSS_SPEECHES).sort(), CHAPTERS.map(chapter => chapter.boss).sort());
});
