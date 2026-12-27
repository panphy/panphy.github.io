/**
 * Rendering module for the Markdown Editor
 * Handles math tokenization and Markdown source preparation.
 *
 * Math is tokenized by a marked extension instead of being pre-escaped, so
 * Markdown syntax inside $...$ / $$...$$ (emphasis markers, links, HTML-like
 * text) is never interpreted. Each math span is emitted as an element with a
 * `math-inline` / `math-display` class containing \(...\) / \[...\]
 * delimiters, and MathJax is configured to typeset only those elements, so
 * literal dollar signs elsewhere in the document can never pair up as math.
 *
 * Quick manual checks:
 * - Inline TeX: $\frac{1}{2}$ renders; $a*b$ and $c*d$ render without emphasis.
 * - Currency: "Costs $5 and $10", "$5/day", "$5 per day" stay as plain text.
 * - Literal dollar: \$ stays as a plain dollar sign.
 * - Code: `$x$` and fenced code blocks are never touched.
 * - Tables: | $|x|$ | keeps the absolute-value bars inside the cell.
 * - Display math whose lines start with "+ " or "- " stays one equation.
 */

import { isCurrencyLike } from './utils.js';

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const TEXT_COMMAND = /\\(?:text(?:rm|bf|it|sf|tt|normal)?|mbox|hbox)\s*\{/g;

/**
 * If `index` is inside a \text{...} argument opened after `from`, return the
 * index just past its closing brace, otherwise -1.
 */
function endOfTextArgument(src, from, index) {
  TEXT_COMMAND.lastIndex = from;
  let match;
  while ((match = TEXT_COMMAND.exec(src)) && match.index < index) {
    let depth = 1;
    let i = TEXT_COMMAND.lastIndex;
    for (; i < src.length && depth > 0; i += 1) {
      if (src[i] === '\\') i += 1;
      else if (src[i] === '{') depth += 1;
      else if (src[i] === '}') depth -= 1;
      else if (src[i] === '\n' && BLANK_LINE_AHEAD.test(src.slice(i))) return -1;
    }
    if (depth > 0) return -1;
    if (i > index) return i;
    TEXT_COMMAND.lastIndex = i;
  }
  return -1;
}

const BLANK_LINE_AHEAD = /^\n[ \t]*(?:\n|$)/;

/**
 * Try to match a math span at the start of `src`.
 * @param {string} src - Source text that starts with '$'.
 * @returns {{raw: string, tex: string, display: boolean}|null}
 */
export function matchMath(src) {
  if (!src || src[0] !== '$') return null;

  const display = src[1] === '$';
  const delimiter = display ? '$$' : '$';
  let i = delimiter.length;

  while (i < src.length) {
    const char = src[i];
    if (char === '\\') {
      i += 2;
      continue;
    }
    if (char === '\n' && BLANK_LINE_AHEAD.test(src.slice(i))) return null;
    if (!display && char === '`') return null;
    if (src.startsWith(delimiter, i)) {
      // A $ inside \text{...} opens nested math; it does not close this one.
      const nestedEnd = display ? -1 : endOfTextArgument(src, delimiter.length, i);
      if (nestedEnd === -1) break;
      i = nestedEnd;
      continue;
    }
    i += 1;
  }

  if (i >= src.length) return null;

  const content = src.slice(delimiter.length, i);
  if (!content.trim()) return null;

  const end = i + delimiter.length;
  if (!display) {
    // Pandoc rule: a closing $ directly followed by a digit is not math
    // ("costs $5 and $10").
    if (/\d/.test(src[end] || '')) return null;
    if (isCurrencyLike(content)) return null;
    // "$5 and $" — starts with a number and the closing $ follows a space.
    if (/^\s*\d/.test(content) && /\s$/.test(content)) return null;
    // "$HOME and $PATH" — the second $ opens a word; it closes nothing.
    if (/^\S/.test(content) && /\s$/.test(content) && /[A-Za-z]/.test(src[end] || '')) return null;
    // "Cost ($) and price ($)" and "prices in $ and costs in $ too" — words, not math.
    if (/^\s*\)[^]*[\s(]$/.test(content) || /^\s[^]*\s\($/.test(content)) return null;
    if (/^\s[^\\^_={}]*\s$/.test(content) && /[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(content)) return null;
  }

  return { raw: src.slice(0, end), tex: content.trim(), display };
}

function isEscapedAt(text, index) {
  let backslashCount = 0;
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i -= 1) {
    backslashCount += 1;
  }
  return backslashCount % 2 === 1;
}

function findUnescapedDollar(text, fromIndex = 0) {
  let index = text.indexOf('$', fromIndex);
  while (index !== -1 && isEscapedAt(text, index)) {
    index = text.indexOf('$', index + 1);
  }
  return index;
}

function renderMathHtml(tex, display, { block = false, escape = true } = {}) {
  const body = escape ? escapeHtml(tex) : tex;
  if (block) {
    return `<p class="math-display">\\[${body}\\]</p>\n`;
  }
  return display
    ? `<span class="math-display">\\[${body}\\]</span>`
    : `<span class="math-inline">\\(${body}\\)</span>`;
}

/**
 * Wrap math spans found in a run of HTML text (outside tags).
 * TeX is left unescaped because it is already HTML source.
 */
function wrapMathInHtmlText(text) {
  let output = '';
  let cursor = 0;

  while (cursor < text.length) {
    const dollarIndex = findUnescapedDollar(text, cursor);
    if (dollarIndex === -1) break;

    const match = matchMath(text.slice(dollarIndex));
    if (!match) {
      const skip = text[dollarIndex + 1] === '$' ? 2 : 1;
      output += text.slice(cursor, dollarIndex + skip);
      cursor = dollarIndex + skip;
      continue;
    }

    output += text.slice(cursor, dollarIndex);
    output += renderMathHtml(match.tex, match.display, { escape: false });
    cursor = dollarIndex + match.raw.length;
  }

  output += text.slice(cursor);
  return output.replace(/\\\$/g, '$');
}

const RAW_TEXT_TAGS = new Set(['code', 'pre', 'script', 'style', 'textarea', 'kbd', 'samp']);

/**
 * Wrap math spans inside a raw HTML chunk, skipping tags and code-like
 * elements, so math written inside raw HTML blocks still renders.
 * @param {string} html
 * @returns {string}
 */
export function wrapMathInHtml(html) {
  if (!html || !html.includes('$')) return html;

  // A < that no tag name follows is a less-than sign, as in $a < b$.
  const parts = html.split(/(<[\/!?a-zA-Z][^>]*>)/);
  let rawTextDepth = 0;

  return parts.map(part => {
    if (/^<[\/!?a-zA-Z]/.test(part)) {
      const tagMatch = /^<\s*(\/)?\s*([a-zA-Z][\w-]*)/.exec(part);
      if (tagMatch && RAW_TEXT_TAGS.has(tagMatch[2].toLowerCase()) && !part.endsWith('/>')) {
        rawTextDepth = Math.max(0, rawTextDepth + (tagMatch[1] ? -1 : 1));
      }
      return part;
    }
    return rawTextDepth > 0 ? part : wrapMathInHtmlText(part);
  }).join('');
}

/**
 * Create the marked extension set that tokenizes math.
 * @returns {Object} Options object for marked.use()
 */
export function createMathExtension() {
  const blockMath = {
    name: 'blockMath',
    level: 'block',
    start(src) {
      // marked asks this for every paragraph, so jump between $$ with indexOf
      // rather than running a pattern over the rest of the document.
      for (let index = src.indexOf('$$'); index !== -1; index = src.indexOf('$$', index + 2)) {
        let lineStart = index;
        while (index - lineStart < 3 && src[lineStart - 1] === ' ') lineStart -= 1;
        if (lineStart === 0 || src[lineStart - 1] === '\n') return lineStart;
      }
      return undefined;
    },
    tokenizer(src) {
      const indent = /^ {0,3}(?=\$\$)/.exec(src);
      if (!indent) return undefined;
      const match = matchMath(src.slice(indent[0].length));
      if (!match || !match.display) return undefined;
      const consumed = indent[0].length + match.raw.length;
      const lineRest = /^[ \t]*(?:\n+|$)/.exec(src.slice(consumed));
      if (!lineRest) return undefined;
      return {
        type: 'blockMath',
        raw: src.slice(0, consumed + lineRest[0].length),
        tex: match.tex
      };
    },
    renderer(token) {
      return renderMathHtml(token.tex, true, { block: true });
    }
  };

  const inlineMath = {
    name: 'inlineMath',
    level: 'inline',
    start(src) {
      const index = findUnescapedDollar(src);
      return index === -1 ? undefined : index;
    },
    tokenizer(src) {
      const match = matchMath(src);
      if (!match) return undefined;
      return {
        type: 'inlineMath',
        raw: match.raw,
        tex: match.tex,
        display: match.display
      };
    },
    renderer(token) {
      return renderMathHtml(token.tex, token.display);
    }
  };

  return {
    extensions: [blockMath, inlineMath],
    renderer: {
      html(html) {
        return wrapMathInHtml(html);
      }
    }
  };
}

const FENCE_PATTERN = /^ {0,3}(`{3,}|~{3,})/;
const TABLE_DELIMITER_ROW = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

function protectPipesInMath(tex) {
  // In GFM tables every unescaped | splits a cell, and marked turns \| into
  // | before inline parsing. Map TeX's \| (double bar) to \Vert first, then
  // escape the remaining bars so they survive cell splitting.
  return tex
    .replace(/\\\|/g, '\\Vert{}')
    .replace(/\|/g, (match, offset, str) => (isEscapedAt(str, offset) ? match : '\\|'));
}

function protectTableRowMath(line) {
  if (!line.includes('$') || !line.includes('|')) return line;

  let output = '';
  let cursor = 0;

  while (cursor < line.length) {
    const char = line[cursor];

    if (char === '`') {
      let runEnd = cursor;
      while (line[runEnd] === '`') runEnd += 1;
      const fence = line.slice(cursor, runEnd);
      const closeIndex = line.indexOf(fence, runEnd);
      const spanEnd = closeIndex === -1 ? runEnd : closeIndex + fence.length;
      output += line.slice(cursor, spanEnd);
      cursor = spanEnd;
      continue;
    }

    if (char === '$' && !isEscapedAt(line, cursor)) {
      const match = matchMath(line.slice(cursor));
      // "Price / $ | Cost / $" — the bar between is the edge of a cell.
      const crossesCells = match && /^\$\s+\|\s/.test(match.raw) && match.tex.split('|').length % 2 === 0;
      if (match && !crossesCells) {
        const delimiter = match.display ? '$$' : '$';
        const inner = match.raw.slice(delimiter.length, -delimiter.length);
        output += delimiter + protectPipesInMath(inner) + delimiter;
        cursor += match.raw.length;
        continue;
      }
    }

    output += char;
    cursor += 1;
  }

  return output;
}

const QUOTE_LINE = /^ {0,3}>[ \t]?/;
const LIST_ITEM_START = /^( {0,3}(?:[-*+]|\d{1,9}[.)]))([ \t]+)(?=\S)/;
const HEADING_LINE = /^ {0,3}#{1,6}(?:[ \t]|$)/;

/**
 * Find the quote or list item that starts at `lines[from]`.
 * @returns {string[]|null} The marker or indent to take off each of its lines
 */
function containerPrefixes(lines, from) {
  const quote = QUOTE_LINE.exec(lines[from]);
  if (quote) {
    const prefixes = [];
    for (let i = from, match = quote; match; match = i < lines.length && QUOTE_LINE.exec(lines[i])) {
      prefixes.push(match[0]);
      i += 1;
    }
    return prefixes;
  }
  const item = LIST_ITEM_START.exec(lines[from]);
  if (!item) return null;
  const first = item[1] + (item[2].length > 4 ? item[2][0] : item[2]);
  const indent = new RegExp(`^(?: {${first.length}}|\\t)`);
  const prefixes = [first];
  for (let i = from + 1; i < lines.length; i += 1) {
    const match = lines[i].trim() ? indent.exec(lines[i]) : [''];
    if (!match) break;
    prefixes.push(match[0]);
  }
  return prefixes;
}

/** Escape | inside math in the table rows of `lines`, in place, line for line. */
function protectTables(lines) {
  let fenceChar = null;
  let fenceLength = 0;
  let inTable = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fenceMatch = FENCE_PATTERN.exec(line);

    if (fenceChar) {
      if (fenceMatch && fenceMatch[1][0] === fenceChar && fenceMatch[1].length >= fenceLength
        && !line.slice(fenceMatch[0].length).trim()) {
        fenceChar = null;
        fenceLength = 0;
      }
      continue;
    }

    if (fenceMatch) {
      fenceChar = fenceMatch[1][0];
      fenceLength = fenceMatch[1].length;
      inTable = false;
      continue;
    }

    const prefixes = containerPrefixes(lines, i);
    if (prefixes) {
      const inner = protectTables(prefixes.map((prefix, k) => lines[i + k].slice(prefix.length)));
      inner.forEach((text, k) => { lines[i + k] = prefixes[k] + text; });
      i += prefixes.length - 1;
      inTable = false;
      continue;
    }

    if (!line.trim() || HEADING_LINE.test(line)) {
      inTable = false;
      continue;
    }

    if (!inTable && line.includes('|') && TABLE_DELIMITER_ROW.test(line)
      && i > 0 && lines[i - 1].includes('|') && lines[i - 1].trim()) {
      inTable = true;
      lines[i - 1] = protectTableRowMath(lines[i - 1]);
      continue;
    }

    if (inTable) {
      lines[i] = protectTableRowMath(line);
    }
  }

  return lines;
}

/**
 * Prepare Markdown source for marked: escape | inside math within GFM table
 * rows so absolute values and conditional bars do not split cells. Tables may
 * sit in quotes and list items. The number of lines never changes.
 * @param {string} input
 * @returns {string}
 */
export function prepareMarkdownSource(input) {
  if (!input || !input.includes('$') || !input.includes('|')) return input || '';
  return protectTables(input.split('\n')).join('\n');
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

// Elements that end an open <p>, as the HTML parser does.
const CLOSES_PARAGRAPH = /^(?:address|article|aside|blockquote|center|details|dialog|dir|div|dl|fieldset|figcaption|figure|footer|form|h[1-6]|header|hgroup|hr|main|menu|nav|ol|p|pre|section|summary|table|ul)$/;

/** Follow the tags of a piece of HTML; `open` lists the elements left open so far. */
function trackOpenTags(html, open) {
  const tags = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-zA-Z][\w-]*)(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  let match;
  while ((match = tags.exec(html))) {
    if (!match[2]) continue;
    const name = match[2].toLowerCase();
    const endOf = tag => { if (open.includes(tag)) open.length = open.lastIndexOf(tag); };
    if (match[1]) {
      endOf(name); // also ends what is still open inside it, such as <li> in </ul>
      continue;
    }
    if (CLOSES_PARAGRAPH.test(name)) endOf('p');
    if (!VOID_TAGS.has(name)) open.push(name);
  }
}

/**
 * Join the HTML of consecutive top-level tokens into blocks that can be
 * parsed on their own: raw HTML left open in one token (<details>, <div>)
 * holds everything up to its closing tag.
 * @param {string[]} pieces - HTML of each top-level token, in order
 * @param {number[]} [firstPieces] - Receives the index of each block's first piece
 * @returns {string[]}
 */
export function groupHtmlBlocks(pieces, firstPieces = []) {
  const blocks = [];
  const open = [];
  pieces.forEach((piece, index) => {
    if (!piece) return;
    const startsBlock = /^\s*<([a-zA-Z][\w-]*)/.exec(piece);
    if (open.length === 1 && open[0] === 'p' && startsBlock && CLOSES_PARAGRAPH.test(startsBlock[1].toLowerCase())) open.length = 0;
    if (open.length > 0) blocks[blocks.length - 1] += piece;
    else {
      blocks.push(piece);
      firstPieces.push(index);
    }
    trackOpenTags(piece, open);
  });
  return blocks;
}

/**
 * Find the blocks that differ between two renders.
 * @returns {{start: number, endBefore: number, endAfter: number}} Blocks
 *   before[start..endBefore) are replaced by after[start..endAfter).
 */
export function diffBlocks(before, after) {
  const shared = Math.min(before.length, after.length);
  let start = 0;
  while (start < shared && before[start] === after[start]) start += 1;
  let tail = 0;
  while (tail < shared - start && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail += 1;
  return { start, endBefore: before.length - tail, endAfter: after.length - tail };
}
