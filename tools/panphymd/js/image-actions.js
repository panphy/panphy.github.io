/**
 * Image quick actions: click a picture in the preview to change its
 * alignment and width, and rewrite its tag in the editor at once.
 */

import { replaceInputRange } from './embedded-images.js';

const ALIGNMENTS = ['left', 'center', 'right'];
const MIN_WIDTH = 5;
const MAX_WIDTH = 100;
const MENU_OFFSET_PX = 8;
const FENCE_PATTERN = /^ {0,3}(`{3,}|~{3,})/;

// The preview rewrites cloud share links, so remember each image's source text.
const originalSources = new WeakMap();

export function rememberImageSource(image, src) {
  originalSources.set(image, src);
}

function getOriginalSource(image) {
  return originalSources.has(image) ? originalSources.get(image) : image.getAttribute('src') || '';
}

/* ---------- Source scanning (pure, tested in tests/image-actions.test.cjs) ---------- */

function getCodeRanges(text) {
  const ranges = [];
  let offset = 0;
  let fence = null;
  let fenceStart = 0;
  let proseStart = 0;
  const addInline = (start, end) => {
    const pattern = /(`+)[\s\S]*?[^`]\1(?!`)|(`+)\2(?!`)/g;
    const prose = text.slice(start, end);
    let match;
    while ((match = pattern.exec(prose))) ranges.push([start + match.index, start + match.index + match[0].length]);
    const comments = /<!--[\s\S]*?-->/g;
    while ((match = comments.exec(prose))) ranges.push([start + match.index, start + match.index + match[0].length]);
  };
  for (const line of text.split('\n')) {
    const match = FENCE_PATTERN.exec(line);
    if (fence) {
      if (match && match[1][0] === fence[0] && match[1].length >= fence.length && !line.slice(match[0].length).trim()) {
        ranges.push([fenceStart, offset + line.length]);
        fence = null;
        proseStart = offset + line.length + 1;
      }
    } else if (match) {
      addInline(proseStart, offset);
      fence = match[1];
      fenceStart = offset;
    }
    offset += line.length + 1;
  }
  if (fence) ranges.push([fenceStart, text.length]);
  else addInline(proseStart, text.length);
  return ranges;
}

function getAttribute(tag, name) {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag);
  if (!match) return null;
  return decodeEntities(match[1] ?? match[2] ?? match[3]);
}

function decodeEntities(value) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function readAlign(tag) {
  const style = tag ? getAttribute(tag, 'style') || '' : '';
  const match = /(?:^|;)\s*text-align\s*:\s*(left|center|right)\b/i.exec(style);
  return match ? match[1].toLowerCase() : null;
}

function readWidth(tag) {
  const style = getAttribute(tag, 'style') || '';
  const match = /(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)%/i.exec(style);
  return match ? Number(match[1]) : null;
}

/** Comparable form of an image address, tolerant of URL encoding. */
export function normalizeImageSource(src) {
  const value = String(src || '').trim();
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
}

/**
 * List the images written in Markdown source, outside code and comments.
 * kind: 'block' for <p style="text-align: …"><img …></p>, 'html' for a bare
 * <img>, 'markdown' for ![alt](src).
 */
export function findSourceImages(text) {
  const codeRanges = getCodeRanges(text);
  const inCode = index => codeRanges.some(([start, end]) => index >= start && index < end);
  const found = [];
  const patterns = [
    ['block', /<p\b[^>]*>[ \t]*(<img\b[^>]*>)[ \t]*<\/p>/gi],
    ['html', /<img\b[^>]*>/gi],
    ['markdown', /!\[((?:\\.|[^\]\\\n])*)\]\([ \t]*(<[^>\n]*>|[^\s)]+)((?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'))?)[ \t]*\)/g]
  ];
  for (const [kind, pattern] of patterns) {
    let match;
    while ((match = pattern.exec(text))) {
      const start = match.index;
      const end = start + match[0].length;
      if (inCode(start) || found.some(image => start >= image.start && start < image.end)) continue;
      if (kind === 'markdown') {
        const rawSrc = match[2].startsWith('<') ? match[2].slice(1, -1) : match[2];
        const titleMatch = /^\s*["'](.*)["']$/.exec(match[3] || '');
        found.push({
          kind, start, end,
          src: rawSrc,
          alt: match[1].replace(/\\(.)/g, '$1'),
          title: titleMatch ? titleMatch[1] : null,
          align: null,
          width: null
        });
        continue;
      }
      const imgTag = kind === 'block' ? match[1] : match[0];
      found.push({
        kind, start, end,
        src: getAttribute(imgTag, 'src') || '',
        align: kind === 'block' ? readAlign(match[0]) : null,
        width: readWidth(imgTag)
      });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

export function countSourceImages(text, src, fold = value => value) {
  const wanted = normalizeImageSource(fold(src));
  return findSourceImages(text).filter(image => normalizeImageSource(image.src) === wanted).length;
}

/** Find the source image for the n-th preview image with this address. */
export function locateSourceImage(text, src, occurrence, fold = value => value) {
  const wanted = normalizeImageSource(fold(src));
  const matches = findSourceImages(text).filter(image => normalizeImageSource(image.src) === wanted);
  return matches[occurrence] || null;
}

function setStyleProperty(tag, property, value) {
  const declaration = `${property}: ${value};`;
  const styleMatch = /(\sstyle\s*=\s*)(["'])([\s\S]*?)\2/i.exec(tag);
  if (!styleMatch) {
    return tag.replace(/\s*(\/?>)$/, (_, end) => ` style="${declaration}"${end === '/>' ? ' />' : '>'}`);
  }
  const quote = styleMatch[2];
  let style = styleMatch[3];
  const propertyPattern = new RegExp(`(^|;)(\\s*)${property}\\s*:[^;]*;?`, 'i');
  if (propertyPattern.test(style)) {
    style = style.replace(propertyPattern, (_, separator, space) => `${separator}${space}${declaration}`);
  } else {
    style = `${style.trim()}${style.trim() && !style.trim().endsWith(';') ? ';' : ''}${style.trim() ? ' ' : ''}${declaration}`;
  }
  return `${tag.slice(0, styleMatch.index)}${styleMatch[1]}${quote}${style}${quote}${tag.slice(styleMatch.index + styleMatch[0].length)}`;
}

function withWidth(imgTag, width) {
  let tag = setStyleProperty(imgTag, 'width', `${width}%`);
  if (!/(?:^|;|")\s*height\s*:/i.test(getAttribute(tag, 'style') || '')) {
    tag = setStyleProperty(tag, 'height', 'auto');
  }
  return tag;
}

/**
 * Rewrite one source image with a new alignment and/or width.
 * Inserted tags change only text-align and the width; bare <img> tags and
 * Markdown images become the inserted form, keeping their alt text.
 */
export function rewriteSourceImage(text, image, { align, width } = {}) {
  const original = text.slice(image.start, image.end);
  const nextAlign = ALIGNMENTS.includes(align) ? align : image.align || 'left';
  const nextWidth = Number.isFinite(width) ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(width))) : null;

  let replacement;
  if (image.kind === 'block') {
    replacement = original.replace(/<p\b[^>]*>/i, pTag => (align ? setStyleProperty(pTag, 'text-align', nextAlign) : pTag));
    if (nextWidth !== null) replacement = replacement.replace(/<img\b[^>]*>/i, imgTag => withWidth(imgTag, nextWidth));
  } else {
    let imgTag = image.kind === 'html'
      ? original
      : `<img src="${escapeAttribute(image.src)}" alt="${escapeAttribute(image.alt)}"${image.title ? ` title="${escapeAttribute(image.title)}"` : ''} />`;
    if (nextWidth !== null) imgTag = withWidth(imgTag, nextWidth);
    replacement = `<p style="text-align: ${nextAlign};">${imgTag}</p>`;
  }
  return { start: image.start, end: image.end, replacement };
}

/* ---------- Preview popover ---------- */

const ALIGN_ICONS = {
  left: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  center: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  right: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'
};

const ALIGN_LABELS = { left: 'Align left', center: 'Center', right: 'Align right' };

/** A picture alone in its paragraph, the only kind whose block can be realigned. */
function getEditableImage(target, output) {
  const image = target instanceof Element ? target.closest('img') : null;
  if (!image || !output.contains(image)) return null;
  const paragraph = image.parentElement;
  if (!paragraph || paragraph.tagName !== 'P') return null;
  const alone = [...paragraph.childNodes].every(node => node === image
    || (node.nodeType === Node.TEXT_NODE && !node.textContent.trim())
    || (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'BR'));
  return alone ? image : null;
}

function previewOccurrence(output, image) {
  const wanted = normalizeImageSource(getOriginalSource(image));
  let count = 0;
  for (const candidate of output.querySelectorAll('img')) {
    if (candidate === image) return count;
    if (normalizeImageSource(getOriginalSource(candidate)) === wanted) count += 1;
  }
  return -1;
}

function countPreviewImages(output, src) {
  const wanted = normalizeImageSource(src);
  return [...output.querySelectorAll('img')]
    .filter(image => normalizeImageSource(getOriginalSource(image)) === wanted).length;
}

function findPreviewImage(output, src, occurrence) {
  const wanted = normalizeImageSource(src);
  const matches = [...output.querySelectorAll('img')]
    .filter(image => normalizeImageSource(getOriginalSource(image)) === wanted);
  return matches[occurrence] || null;
}

/**
 * @param {object} options
 * @param {HTMLElement} options.output - The preview element
 * @param {HTMLTextAreaElement} options.input - The editor (shows folded image data)
 * @param {(text: string) => string} options.fold - Maps image data to the editor's folded form
 * @param {() => void} options.onChange - Renders and saves after the editor text changes
 */
export function createImageActions({ output, input, fold, onChange }) {
  let menu = null;
  let alignButtons = {};
  let widthRange = null;
  let widthNumber = null;
  let active = null; // { src, occurrence, image }
  let pending = null;
  let frameId = 0;

  function buildMenu() {
    menu = document.createElement('div');
    menu.className = 'image-edit-actions';
    menu.hidden = true;
    menu.setAttribute('role', 'group');
    menu.setAttribute('aria-label', 'Image layout');

    const alignGroup = document.createElement('div');
    alignGroup.className = 'image-edit-align';
    for (const align of ALIGNMENTS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'image-edit-btn';
      button.title = ALIGN_LABELS[align];
      button.setAttribute('aria-label', ALIGN_LABELS[align]);
      button.setAttribute('aria-pressed', 'false');
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ALIGN_ICONS[align]}</svg>`;
      button.addEventListener('click', () => queueChange({ align }));
      alignButtons[align] = button;
      alignGroup.appendChild(button);
    }

    const widthGroup = document.createElement('div');
    widthGroup.className = 'image-edit-width';
    widthGroup.title = 'Width';

    widthRange = document.createElement('input');
    widthRange.type = 'range';
    widthRange.min = String(MIN_WIDTH);
    widthRange.max = String(MAX_WIDTH);
    widthRange.step = '1';
    widthRange.setAttribute('aria-label', 'Width (%)');

    widthNumber = document.createElement('input');
    widthNumber.type = 'number';
    widthNumber.min = String(MIN_WIDTH);
    widthNumber.max = String(MAX_WIDTH);
    widthNumber.step = '1';
    widthNumber.inputMode = 'numeric';
    widthNumber.setAttribute('aria-label', 'Width (%)');

    const unit = document.createElement('span');
    unit.className = 'image-edit-unit';
    unit.textContent = '%';

    widthRange.addEventListener('input', () => {
      widthNumber.value = widthRange.value;
      showChange({ width: Number(widthRange.value) });
    });
    // One edit per drag, so one Undo takes it back.
    widthRange.addEventListener('change', () => queueChange({ width: Number(widthRange.value) }));
    widthNumber.addEventListener('input', () => {
      const value = Number(widthNumber.value);
      if (widthNumber.value === '' || !Number.isFinite(value) || value < MIN_WIDTH || value > MAX_WIDTH) return;
      widthRange.value = String(Math.round(value));
      queueChange({ width: value });
    });
    widthNumber.addEventListener('change', () => {
      const value = Number(widthNumber.value);
      const clamped = Number.isFinite(value) && widthNumber.value !== ''
        ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)))
        : Number(widthRange.value);
      widthNumber.value = String(clamped);
      widthRange.value = String(clamped);
      queueChange({ width: clamped });
    });
    widthNumber.addEventListener('keydown', event => {
      if (event.key === 'Enter') widthNumber.dispatchEvent(new Event('change'));
    });

    widthGroup.append(widthRange, widthNumber, unit);
    menu.append(alignGroup, widthGroup);
    document.body.appendChild(menu);

    document.addEventListener('pointerdown', event => {
      if (!isOpen()) return;
      if (menu.contains(event.target) || (active.image && active.image.contains(event.target))) return;
      dismiss();
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && isOpen()) {
        event.preventDefault();
        dismiss();
      }
    });
    output.addEventListener('scroll', position, { passive: true });
    window.addEventListener('resize', position);
  }

  // Mark only pictures the menu can edit, and only while hovered, so the
  // class never reaches exported HTML.
  output.addEventListener('mouseover', event => {
    const image = getEditableImage(event.target, output);
    if (image) image.classList.add('image-edit-hover');
  });
  output.addEventListener('mouseout', event => {
    if (event.target instanceof Element && event.target.tagName === 'IMG') {
      event.target.classList.remove('image-edit-hover');
    }
  });

  function isOpen() {
    return Boolean(menu && !menu.hidden && active);
  }

  function currentState() {
    const image = active && active.image;
    if (!image) return { align: 'center', width: 60 };
    const source = locateSourceImage(input.value, active.src, active.occurrence, fold);
    const computedAlign = window.getComputedStyle(image.parentElement).textAlign;
    const align = (source && source.align) || (ALIGNMENTS.includes(computedAlign) ? computedAlign
      : computedAlign === 'end' ? 'right' : 'left');
    const containerWidth = image.parentElement.clientWidth;
    const measured = containerWidth ? (image.getBoundingClientRect().width / containerWidth) * 100 : 100;
    const width = Math.round((source && source.width) ?? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, measured)));
    return { align, width };
  }

  function syncControls() {
    const { align, width } = currentState();
    for (const [value, button] of Object.entries(alignButtons)) {
      button.setAttribute('aria-pressed', String(value === align));
    }
    if (document.activeElement !== widthRange) widthRange.value = String(width);
    if (document.activeElement !== widthNumber) widthNumber.value = String(width);
  }

  function position() {
    if (!isOpen() || !active.image) return;
    const rect = active.image.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      // A picture just rendered again may have no size until it loads.
      if (!active.image.complete) {
        active.image.addEventListener('load', position, { once: true });
        return;
      }
      dismiss();
      return;
    }
    const paneRect = output.getBoundingClientRect();
    // Hide the menu while its picture is scrolled out of the preview.
    menu.style.visibility = rect.bottom < paneRect.top || rect.top > paneRect.bottom ? 'hidden' : '';
    const outputRect = paneRect;
    const menuRect = menu.getBoundingClientRect();
    const padding = 8;
    const visibleTop = Math.max(rect.top, outputRect.top);
    let left = rect.left + rect.width / 2 - menuRect.width / 2;
    left = Math.min(Math.max(left, padding), window.innerWidth - menuRect.width - padding);
    let top = visibleTop - menuRect.height - MENU_OFFSET_PX;
    if (top < Math.max(padding, outputRect.top)) {
      top = Math.min(rect.bottom, outputRect.bottom) + MENU_OFFSET_PX;
    }
    top = Math.min(top, window.innerHeight - menuRect.height - padding);
    menu.style.left = `${Math.round(left + window.scrollX)}px`;
    menu.style.top = `${Math.round(top + window.scrollY)}px`;
  }

  function setActiveImage(image) {
    if (active && active.image && active.image !== image) active.image.classList.remove('image-edit-selected');
    active.image = image;
    if (image) image.classList.add('image-edit-selected');
  }

  function open(image) {
    if (!menu) buildMenu();
    const src = getOriginalSource(image);
    const occurrence = previewOccurrence(output, image);
    if (occurrence < 0 || !locateSourceImage(input.value, src, occurrence, fold)) return false;
    // Reference links, indented code and the like can hide a copy from the
    // scanner; editing then might change the wrong picture, so offer nothing.
    if (countSourceImages(input.value, src, fold) !== countPreviewImages(output, src)) return false;
    if (active && active.image) active.image.classList.remove('image-edit-selected');
    active = { src, occurrence, image: null };
    setActiveImage(image);
    menu.hidden = false;
    syncControls();
    position();
    requestAnimationFrame(() => menu.classList.add('visible'));
    return true;
  }

  function dismiss() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    const unsaved = pending;
    pending = null;
    if (unsaved && active) applyChange(unsaved);
    if (active && active.image) active.image.classList.remove('image-edit-selected');
    active = null;
    if (menu) {
      menu.classList.remove('visible');
      menu.hidden = true;
    }
  }

  function queueChange(change) {
    if (!active) return;
    pending = { ...pending, ...change };
    showChange(change);
    if (!frameId) {
      frameId = requestAnimationFrame(() => {
        frameId = 0;
        const next = pending;
        pending = null;
        if (next && active) applyChange(next);
      });
    }
  }

  /** Show the result at once; the full render follows once it is in the source. */
  function showChange(change) {
    if (!active) return;
    if (active.image) {
      if (change.width !== undefined) {
        active.image.style.width = `${Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(change.width)))}%`;
        active.image.style.height = 'auto';
      }
      if (change.align) active.image.parentElement.style.textAlign = change.align;
    }
    if (change.align) {
      for (const [value, button] of Object.entries(alignButtons)) {
        button.setAttribute('aria-pressed', String(value === change.align));
      }
    }
  }

  /**
   * Undo keeps only edits made as if typed, which need the editor shown and focused. So it is, for
   * this moment: with inputmode none, so that no on-screen keyboard comes up, and out of the layout
   * where the Preview tab hides it.
   */
  function editKeepingUndo(edit) {
    const focused = document.activeElement;
    const inputMode = input.getAttribute('inputmode');
    const hiddenPane = input.closest('.mobile-hidden');
    if (focused !== input) input.setAttribute('inputmode', 'none');
    if (hiddenPane) {
      hiddenPane.style.position = 'fixed';
      hiddenPane.classList.remove('mobile-hidden');
    }
    replaceInputRange(input, edit.start, edit.end, edit.replacement);
    if (focused) focused.focus({ preventScroll: true });
    // Safari gives a tapped button no focus to go back to: on a touch screen the editor lets go of it.
    if (focused !== input && document.activeElement === input && (hiddenPane || navigator.maxTouchPoints > 0)) input.blur();
    if (hiddenPane) {
      hiddenPane.classList.add('mobile-hidden');
      hiddenPane.style.position = '';
    }
    if (inputMode === null) input.removeAttribute('inputmode');
    else input.setAttribute('inputmode', inputMode);
  }

  function applyChange(change) {
    const text = input.value;
    const source = locateSourceImage(text, active.src, active.occurrence, fold);
    if (!source) {
      dismiss();
      return;
    }
    // A Markdown image takes the alignment it shows now when only its width changes.
    const pressed = ALIGNMENTS.find(value => alignButtons[value].getAttribute('aria-pressed') === 'true');
    const edit = rewriteSourceImage(text, source, source.kind === 'block' || change.align ? change : { ...change, align: pressed });
    if (text.slice(edit.start, edit.end) === edit.replacement) return;
    const scrollTop = input.scrollTop;
    editKeepingUndo(edit);
    input.scrollTop = scrollTop;
    onChange();
  }

  /** Call after each preview render: follow the edited image into the new DOM. */
  function refresh() {
    if (!isOpen()) return;
    const image = findPreviewImage(output, active.src, active.occurrence);
    if (!image || !getEditableImage(image, output)) {
      dismiss();
      return;
    }
    setActiveImage(image);
    syncControls();
    position();
  }

  /** @returns {boolean} true when the click opened the menu */
  function handleClick(event) {
    if (event.target instanceof Element && event.target.closest('a[href]')) return false;
    const image = getEditableImage(event.target, output);
    if (!image) return false;
    if (isOpen() && active.image === image) {
      dismiss();
      return true;
    }
    if (!open(image)) return false;
    event.preventDefault();
    return true;
  }

  return { handleClick, refresh, dismiss };
}
