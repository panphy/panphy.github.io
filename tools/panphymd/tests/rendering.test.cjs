const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '../js', name), 'utf8')
  .replace(/^import .*$/gm, '').replace(/export /g, '');
const { matchMath, wrapMathInHtml, createMathExtension, groupHtmlBlocks, diffBlocks, prepareMarkdownSource } = vm.runInNewContext(
  `${read('utils.js')}\n${read('rendering.js')}\n({ matchMath, wrapMathInHtml, createMathExtension, groupHtmlBlocks, diffBlocks, prepareMarkdownSource })`
);
const tex = source => matchMath(source)?.tex ?? null;

test('algebra that starts with a number is math, prices are not', () => {
  for (const math of ['1-x', '1 - x^2', '1/T', '2/x + 1', '2 a + 3', '5', '3 \\text{ days}']) {
    assert.equal(tex(`$${math}$`), math);
  }
  for (const text of ['$5 and $10', '$5/day, or $x', '$5/month$', '$5 per day$', '$20 a month$', '$5 USD$']) {
    assert.equal(tex(text), null, text);
  }
});

test('a dollar that opens a word closes nothing', () => {
  assert.equal(tex('$HOME and $PATH'), null);
  assert.equal(tex('$\\alpha $ and'), '\\alpha');
  assert.equal(tex('$ x $'), 'x');
});

test('dollar signs used as a unit are not math', () => {
  assert.equal(tex('$) and price ($)'), null);
  assert.equal(tex('$ and costs in $ too'), null);
  assert.equal(tex('$ too. Budget ($)'), null);
  assert.equal(tex('$ x + y $'), 'x + y');
  assert.equal(tex('$ \\text{two words} here $'), '\\text{two words} here');
});

test('bars inside table math are kept from splitting cells', () => {
  const table = '| a | b |\n|---|---|\n| $|x|$ | $P(A|B)$ |';
  const kept = '| $\\|x\\|$ | $P(A\\|B)$ |';
  const last = source => prepareMarkdownSource(source).split('\n').pop();
  const indent = (text, first, rest) => text.split('\n').map((line, i) => (i ? rest : first) + line).join('\n');
  assert.equal(last(table), kept);
  assert.equal(last(indent(table, '> ', '> ')), `> ${kept}`);
  assert.equal(last(indent(table, '- ', '  ')), `  ${kept}`);
  assert.equal(last(`1. a\n    - b\n\n${indent(table, '        ', '        ')}`), `        ${kept}`);
});

test('bars are left alone outside tables', () => {
  for (const source of [
    'x | y\n\n    | a | b |\n    |---|---|\n    | $|x|$ | 1 |',
    '- a\n\n  ```\n  | a | b |\n  |---|---|\n  | $|x|$ | 1 |\n  ```',
    '| a | b |\n|---|---|\n# $|x|$\n> $|x|$\n- $|x|$',
    '| Price ($) | Cost ($) |\n|---|---|\n| Price / $ | Cost / $ |'
  ]) assert.equal(prepareMarkdownSource(source), source);
});

test('math nested in \\text{} stays inside its equation', () => {
  assert.equal(tex('$a \\text{ if $x$ is {odd}} b$ c'), 'a \\text{ if $x$ is {odd}} b');
  assert.equal(tex('$\\text{a}$ and $\\text{b}$'), '\\text{a}');
  assert.equal(tex('$\\text{a$ b'), '\\text{a');
});

test('a less-than sign in raw HTML is not a tag', () => {
  assert.equal(wrapMathInHtml('<div>$a < b$ <b>$c$</b></div>'),
    '<div><span class="math-inline">\\(a < b\\)</span> <b><span class="math-inline">\\(c\\)</span></b></div>');
});

test('the block start finds $$ at the start of a line only', () => {
  const { start } = createMathExtension().extensions[0];
  assert.equal(start('a $$b$$\n  $$c$$'), 8);
  assert.equal(start('$$a$$'), 0);
  assert.equal(start('a\n    $$b$$'), undefined);
  assert.equal(start('none'), undefined);
});

test('raw HTML left open holds the blocks up to its closing tag', () => {
  const pieces = ['<p>a</p>', '<details><summary>s</summary>', '<p>b<br></p>', '</details>', '', '<p>c</p>'];
  assert.deepEqual([...groupHtmlBlocks(pieces)],
    ['<p>a</p>', '<details><summary>s</summary><p>b<br></p></details>', '<p>c</p>']);
  assert.equal(groupHtmlBlocks(['<!-- <div> -->', '<img alt="a > <b>">', '<p>x</p>']).length, 3);
  assert.equal(groupHtmlBlocks(['</div>', '<p>x</p>']).length, 2);
});

test('tags that HTML closes by itself do not hold the rest of the document', () => {
  const count = pieces => groupHtmlBlocks(pieces).length;
  assert.equal(count(['<p>intro\n', '<h2>a</h2>', '<p>b</p>']), 3);
  assert.equal(count(['<ul><li>a<li>b</ul>', '<p>c</p>']), 2);
  assert.equal(count(['<svg><path d="M0 0"/></svg>', '<p>c</p>']), 2);
  // A picture between <p align="center"> and </p> stays inside it.
  assert.equal(count(['<p align="center">\n', '<img src="a.png">\n', '</p>\n', '<p>c</p>']), 2);
});

test('each block says which piece it starts with', () => {
  const first = [];
  groupHtmlBlocks(['<p>a</p>', '', '<details>', '<p>b</p>', '</details>', '<p>c</p>'], first);
  assert.deepEqual(first, [0, 2, 5]);
});

test('only the blocks that changed are replaced', () => {
  const diff = (a, b) => ({ ...diffBlocks(a, b) });
  assert.deepEqual(diff(['a', 'b', 'c'], ['a', 'x', 'y', 'c']), { start: 1, endBefore: 2, endAfter: 3 });
  assert.deepEqual(diff(['a', 'a'], ['a', 'a', 'a']), { start: 2, endBefore: 2, endAfter: 3 });
  assert.deepEqual(diff(['a'], ['a']), { start: 1, endBefore: 1, endAfter: 1 });
  assert.deepEqual(diff([], ['a']), { start: 0, endBefore: 0, endAfter: 1 });
  assert.deepEqual(diff(['a', 'b'], []), { start: 0, endBefore: 2, endAfter: 0 });
});
