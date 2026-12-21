const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '../js', name), 'utf8')
  .replace(/^import .*$/gm, '').replace(/export /g, '');
const { matchMath, wrapMathInHtml, createMathExtension, groupHtmlBlocks, diffBlocks } = vm.runInNewContext(
  `${read('utils.js')}\n${read('rendering.js')}\n({ matchMath, wrapMathInHtml, createMathExtension, groupHtmlBlocks, diffBlocks })`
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

test('only the blocks that changed are replaced', () => {
  const diff = (a, b) => ({ ...diffBlocks(a, b) });
  assert.deepEqual(diff(['a', 'b', 'c'], ['a', 'x', 'y', 'c']), { start: 1, endBefore: 2, endAfter: 3 });
  assert.deepEqual(diff(['a', 'a'], ['a', 'a', 'a']), { start: 2, endBefore: 2, endAfter: 3 });
  assert.deepEqual(diff(['a'], ['a']), { start: 1, endBefore: 1, endAfter: 1 });
  assert.deepEqual(diff([], ['a']), { start: 0, endBefore: 0, endAfter: 1 });
  assert.deepEqual(diff(['a', 'b'], []), { start: 0, endBefore: 2, endAfter: 0 });
});
