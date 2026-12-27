import test from 'node:test';
import assert from 'node:assert/strict';
import { createLeaderboard } from '../src/leaderboard.js';

// Just enough of a page: the score list and its status, a saved board, and the server's answer.
async function board({ saved = null, answer = null } = {}) {
  const parts = {};
  const element = () => ({
    innerHTML: '', textContent: '', children: [], dataset: {}, style: {}, classList: { add() {}, remove() {} },
    addEventListener() {}, setAttribute() {},
    append(...nodes) { this.children.push(...nodes); }, appendChild(node) { this.children.push(node); },
    replaceChildren(...nodes) { this.children = nodes; },
  });
  globalThis.document = {
    getElementById: id => (['kfScoreList', 'kfLeaderboardStatus'].includes(id) ? (parts[id] ||= element()) : null),
    createElement: element,
    createDocumentFragment: element,
  };
  globalThis.window = {};
  globalThis.localStorage = { getItem: () => saved, setItem() {}, removeItem() {} };
  globalThis.fetch = async () => {
    if (!answer) throw new TypeError('Failed to fetch');
    return { ok: true, json: async () => answer };
  };
  const warnings = console.warn;
  const errors = console.error;
  console.warn = console.error = () => {};
  createLeaderboard({ formatScore: String }).init();
  const atStart = parts.kfScoreList.innerHTML;
  await new Promise(resolve => setTimeout(resolve, 20));
  console.warn = warnings;
  console.error = errors;
  return { atStart, list: parts.kfScoreList, status: parts.kfLeaderboardStatus.textContent };
}

test('a damaged saved board does not stop the game', async () => {
  for (const saved of ['{"scores":[null]}', '{"scores":[{"initials":5,"score":"x"},7]}', '{', 'null']) {
    const { atStart } = await board({ saved });
    assert.match(atStart, /Loading/, saved);
  }
});

test('a board that cannot be reached does not claim to be empty', async () => {
  const { list, status } = await board();
  assert.equal(status, 'Offline');
  assert.doesNotMatch(list.innerHTML, /No scores yet/);
  assert.match(list.innerHTML, /can’t be loaded/);
});

test('an empty board asks for a first score', async () => {
  const { list, status } = await board({ answer: [] });
  assert.equal(status, 'Live');
  assert.match(list.innerHTML, /No scores yet/);
});
