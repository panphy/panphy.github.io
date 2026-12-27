/**
 * Main module for the Markdown Editor
 * Initializes the application and sets up event handlers
 */

import {
  state,
  saveDraft,
  clearDraft,
  restoreDraft,
  loadUntouchedSampleDraftFlag,
  saveUntouchedSampleDraftFlag,
  saveSyncScrollPreference,
  debounce,
  isOpenWarningSuppressed,
  saveOpenWarningSuppressed,
  isSampleWarningSuppressed,
  saveSampleWarningSuppressed,
  saveSnapshot,
  loadSnapshots,
  markContentExported,
  isDirty,
  savePreviewFontPreference,
  loadPreviewFontPreference,
  loadPaneSplitPreference,
  savePaneSplitPreference
} from './state.js';

import {
  createMathExtension,
  prepareMarkdownSource,
  groupHtmlBlocks,
  diffBlocks
} from './rendering.js';

import {
  handleCopyClick,
  handleCopyHover,
  handleCopyHoverOut,
  dismissTableCopyActions
} from './copy.js';

import {
  initUI,
  initializeTheme,
  toggleTheme,
  initializeSyncScrollToggle,
  initializeFontSize,
  applyFontSize,
  updateOfflineFontState,
  getCurrentFontSize,
  showFilenameModal,
  showImageModal,
  showConfirmationModal,
  showHistoryModal,
  updateDirtyIndicator,
  normalizeCloudImageUrl,
  readLocalImage,
  updateHighlightTheme
} from './ui.js';

import { createEmbeddedImageEditor, replaceInputRange, parseLinkedImageImport, parseLinkedDocumentOpen } from './embedded-images.js';
import { initPagePreview } from './page-preview.js';
import { createImageActions, rememberImageSource } from './image-actions.js';

// DOM element references
const markdownInput = document.getElementById('markdownInput');
const sourceEditor = createEmbeddedImageEditor(
  markdownInput,
  document.getElementById('embeddedImageNotice'),
  document.getElementById('imageDataToggle'),
  () => buildSyncAnchorMap(markdownInput.value, renderCycleId)
);
const inputPane = document.getElementById('inputPane');
const outputPane = document.getElementById('outputPane');
const renderedOutput = document.getElementById('renderedOutput');
const imageActions = createImageActions({
  output: renderedOutput,
  input: markdownInput,
  fold: text => sourceEditor.displayText(text),
  // Same path as typing: render on the next frame, save after a pause.
  onChange: () => {
    previewLeadsNextRender = true;
    markdownInput.dispatchEvent(new Event('input', { bubbles: true }));
  }
});
// Edits made from the preview keep the preview still and move the editor to follow.
let previewLeadsNextRender = false;
const clearButton = document.getElementById('clearButton');
const insertMenu = document.getElementById('insertMenu');
const insertButton = document.getElementById('insertButton');
const insertPanel = document.getElementById('insertPanel');
const loadSampleButton = document.getElementById('loadSampleButton');
const exportHTMLButton = document.getElementById('exportHTMLButton');
const presentButton = document.getElementById('presentButton');
const printButton = document.getElementById('printButton');
const saveMDButton = document.getElementById('saveMDButton');
const loadFileButton = document.getElementById('loadFileButton');
const themeToggleButton = document.getElementById('themeToggleButton');
const syncScrollToggle = document.getElementById('syncScrollToggle');
const fontMenu = document.getElementById('fontMenu');
const fontButton = document.getElementById('fontButton');
const fontPanel = document.getElementById('fontPanel');
const highlightStyle = document.getElementById('highlightStyle');
const historyButton = document.getElementById('historyButton');
const dirtyIndicator = document.getElementById('dirtyIndicator');
const presentExitButton = document.getElementById('presentExitButton');
const presentThemeToggle = document.getElementById('presentThemeToggle');
const presentLaserToggle = document.getElementById('presentLaserToggle');
const presentZoomMenu = document.getElementById('presentZoomMenu');
const presentZoomButton = document.getElementById('presentZoomButton');
const presentZoomPanel = document.getElementById('presentZoomPanel');
const presentZoomValue = document.getElementById('presentZoomValue');
const laserPointer = document.getElementById('laserPointer');
const laserCanvas = document.getElementById('laserCanvas');
const laserContext = laserCanvas ? laserCanvas.getContext('2d') : null;
const previewFontMenu = document.getElementById('previewFontMenu');
const previewFontButton = document.getElementById('previewFontButton');
const previewFontPanel = document.getElementById('previewFontPanel');
const previewFontBtnWrapper = document.getElementById('previewFontBtnWrapper');

// Available preview fonts (loaded dynamically from Google Fonts when selected)
const PREVIEW_FONTS = [
  { key: 'Figtree', label: 'Default', fontFamily: "'Figtree', sans-serif", googleFontsParam: null },
  { key: 'Inter', label: 'Inter', fontFamily: "'Inter', sans-serif", googleFontsParam: 'Inter:wght@400;500;600;700' },
  { key: 'Lora', label: 'Lora', fontFamily: "'Lora', serif", googleFontsParam: 'Lora:ital,wght@0,400;0,500;0,600;0,700;1,400' },
  { key: 'Merriweather', label: 'Merriweather', fontFamily: "'Merriweather', serif", googleFontsParam: 'Merriweather:ital,wght@0,400;0,700;1,400' },
  { key: 'SourceSerif4', label: 'Source Serif', fontFamily: "'Source Serif 4', serif", googleFontsParam: 'Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400' },
];

let currentPreviewFont = PREVIEW_FONTS[0];

// Sync scroll guard flags
let isSyncingInputScroll = false;
let isSyncingOutputScroll = false;
let pendingSyncSource = null;
let syncScrollRafId = 0;
let previewBufferHost = null;
let syncedInputScrollTop = -1;
let syncedOutputScrollTop = -1;
let renderCycleId = 0;
let syncAnchorMap = null;
let syncAnchorMirror = null;
let syncAnchorRebuildTimeoutId = 0;

const SYNC_SCROLL_EPSILON = 1;
const SYNC_ANCHOR_REBUILD_DELAY_MS = 120;
const MAX_SYNC_ANCHORS = 400;

function clearPendingSyncAnchorRebuild() {
  if (!syncAnchorRebuildTimeoutId) return;
  window.clearTimeout(syncAnchorRebuildTimeoutId);
  syncAnchorRebuildTimeoutId = 0;
}

function clearSyncAnchorMap() {
  syncAnchorMap = null;
}

function ensureSyncAnchorMirror() {
  if (syncAnchorMirror) return syncAnchorMirror;
  // Singleton: intentionally never removed. The node lives for the full page
  // lifetime, which equals the app lifetime for this single-page tool.
  // The mirror is as tall as the whole source text, so it sits in a
  // zero-size clipping host; otherwise printing adds blank pages for it.
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'absolute';
  host.style.left = '0';
  host.style.top = '0';
  host.style.width = '0';
  host.style.height = '0';
  host.style.overflow = 'hidden';
  host.style.visibility = 'hidden';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  const mirror = document.createElement('div');
  mirror.style.position = 'absolute';
  mirror.style.left = '0';
  mirror.style.top = '0';
  mirror.style.whiteSpace = 'pre-wrap';
  mirror.style.overflowWrap = 'break-word';
  mirror.style.wordBreak = 'break-word';
  mirror.style.contain = 'layout style paint';
  host.appendChild(mirror);
  document.body.appendChild(host);
  syncAnchorMirror = mirror;
  return mirror;
}

/** Where each block of the preview starts: its line in the source and its place in the preview. */
function getBlockAnchors() {
  const anchors = [];
  let firstTop = null;
  previewBlocks.forEach(({ line, nodes }) => {
    const element = nodes.find(node => node.offsetParent);
    if (!element) return; // comments, styles and the like show nothing
    firstTop ??= element.offsetTop;
    anchors.push({ line, outputY: element.offsetTop - firstTop });
  });
  return anchors;
}

function getLineOffsets(content) {
  const offsets = [0];
  for (let index = content.indexOf('\n'); index !== -1; index = content.indexOf('\n', index + 1)) offsets.push(index + 1);
  return offsets;
}

function selectDistributedIndices(totalCount, selectedCount) {
  if (totalCount <= 0 || selectedCount <= 0) {
    return [];
  }
  if (selectedCount === 1) {
    return [0];
  }

  const indices = [];
  for (let i = 0; i < selectedCount; i += 1) {
    const ratio = i / (selectedCount - 1);
    indices.push(Math.round(ratio * (totalCount - 1)));
  }
  return indices;
}

function measureInputAnchorOffsets(content, sourceOffsets) {
  if (!sourceOffsets.length) return [];

  const inputWidth = markdownInput.clientWidth;
  if (inputWidth <= 0) return [];

  const mirror = ensureSyncAnchorMirror();
  const computedStyle = window.getComputedStyle(markdownInput);

  mirror.style.width = `${inputWidth}px`;
  mirror.style.padding = computedStyle.padding;
  mirror.style.border = computedStyle.border;
  mirror.style.boxSizing = computedStyle.boxSizing;
  mirror.style.fontFamily = computedStyle.fontFamily;
  mirror.style.fontSize = computedStyle.fontSize;
  mirror.style.fontStyle = computedStyle.fontStyle;
  mirror.style.fontWeight = computedStyle.fontWeight;
  mirror.style.fontVariant = computedStyle.fontVariant;
  mirror.style.lineHeight = computedStyle.lineHeight;
  mirror.style.letterSpacing = computedStyle.letterSpacing;
  mirror.style.textTransform = computedStyle.textTransform;
  mirror.style.textIndent = computedStyle.textIndent;
  mirror.style.textAlign = computedStyle.textAlign;
  mirror.style.direction = computedStyle.direction;
  mirror.style.tabSize = computedStyle.tabSize;
  mirror.style.webkitTextSizeAdjust = computedStyle.webkitTextSizeAdjust;

  mirror.textContent = '';

  const markerElements = [];
  const fragment = document.createDocumentFragment();
  let previousOffset = 0;
  const maxOffset = content.length;

  sourceOffsets.forEach((offset, index) => {
    const clampedOffset = Math.max(previousOffset, Math.min(maxOffset, offset));
    if (clampedOffset > previousOffset) {
      fragment.appendChild(document.createTextNode(content.slice(previousOffset, clampedOffset)));
    }

    const marker = document.createElement('span');
    marker.dataset.syncAnchor = String(index);
    marker.textContent = '\u200b';
    fragment.appendChild(marker);
    markerElements.push(marker);
    previousOffset = clampedOffset;
  });

  if (previousOffset < maxOffset) {
    fragment.appendChild(document.createTextNode(content.slice(previousOffset)));
  }
  if (content.endsWith('\n')) {
    fragment.appendChild(document.createTextNode('\u200b'));
  }

  mirror.appendChild(fragment);

  const baseTop = markerElements.length > 0 ? markerElements[0].offsetTop : 0;
  return markerElements.map(marker => marker.offsetTop - baseTop);
}

function normalizeSyncAnchorPairs(anchorPairs) {
  const normalized = [];
  let lastInputY = 0;
  let lastOutputY = 0;

  anchorPairs.forEach((pair, index) => {
    if (!pair || !Number.isFinite(pair.inputY) || !Number.isFinite(pair.outputY)) {
      return;
    }

    const inputY = index === 0 ? Math.max(0, pair.inputY) : Math.max(lastInputY, pair.inputY);
    const outputY = index === 0 ? Math.max(0, pair.outputY) : Math.max(lastOutputY, pair.outputY);

    if (normalized.length > 0) {
      const previous = normalized[normalized.length - 1];
      if (
        Math.abs(previous.inputY - inputY) <= SYNC_SCROLL_EPSILON
        && Math.abs(previous.outputY - outputY) <= SYNC_SCROLL_EPSILON
      ) {
        return;
      }
    }

    normalized.push({ inputY, outputY });
    lastInputY = inputY;
    lastOutputY = outputY;
  });

  return normalized;
}

function buildSyncAnchorMap(content, cycleId = renderCycleId) {
  content = markdownInput.value; // Measure the collapsed view, not the embedded bytes.
  if (!state.isSyncScrollEnabled) {
    clearSyncAnchorMap();
    return;
  }
  if (cycleId !== renderCycleId) return;

  const blockAnchors = getBlockAnchors();
  if (!blockAnchors.length) {
    clearSyncAnchorMap();
    return;
  }

  const anchors = selectDistributedIndices(blockAnchors.length, Math.min(blockAnchors.length, MAX_SYNC_ANCHORS))
    .map(index => blockAnchors[index]);
  const lineOffsets = getLineOffsets(content);
  // Measured from the start of the text, which the first block may not be.
  const sampledSourceOffsets = [0, ...anchors.map(({ line }) => lineOffsets[line] ?? content.length)];
  const sampledInputOffsets = measureInputAnchorOffsets(content, sampledSourceOffsets).slice(1);
  if (sampledInputOffsets.length !== anchors.length) {
    clearSyncAnchorMap();
    return;
  }

  const maxInputScrollTop = Math.max(0, markdownInput.scrollHeight - markdownInput.clientHeight);
  const maxOutputScrollTop = Math.max(0, renderedOutput.scrollHeight - renderedOutput.clientHeight);

  const rawPairs = [{ inputY: 0, outputY: 0 }];
  for (let i = 0; i < sampledInputOffsets.length; i += 1) {
    const inputY = Math.max(0, Math.min(maxInputScrollTop, sampledInputOffsets[i]));
    const outputY = Math.max(0, Math.min(maxOutputScrollTop, anchors[i].outputY));
    rawPairs.push({ inputY, outputY });
  }
  rawPairs.push({ inputY: maxInputScrollTop, outputY: maxOutputScrollTop });

  const normalizedPairs = normalizeSyncAnchorPairs(rawPairs);
  if (normalizedPairs.length < 2) {
    clearSyncAnchorMap();
    return;
  }

  syncAnchorMap = normalizedPairs;
}

function scheduleSyncAnchorMapRebuild(content, cycleId = renderCycleId, { resync = false, from = 'input' } = {}) {
  if (!state.isSyncScrollEnabled) {
    clearPendingSyncAnchorRebuild();
    clearSyncAnchorMap();
    return;
  }

  clearPendingSyncAnchorRebuild();
  syncAnchorRebuildTimeoutId = window.setTimeout(() => {
    syncAnchorRebuildTimeoutId = 0;
    buildSyncAnchorMap(content, cycleId);
    if (resync) (from === 'output' ? syncOutputToInput : syncInputToOutput)();
  }, SYNC_ANCHOR_REBUILD_DELAY_MS);
}

function interpolateSyncTarget(anchorPairs, sourceScrollTop, sourceKey, targetKey) {
  if (!anchorPairs || anchorPairs.length < 2) return null;

  const firstPair = anchorPairs[0];
  const lastPair = anchorPairs[anchorPairs.length - 1];
  const clampedSource = Math.min(
    Math.max(sourceScrollTop, firstPair[sourceKey]),
    lastPair[sourceKey]
  );

  let low = 0;
  let high = anchorPairs.length - 1;

  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    if (anchorPairs[mid][sourceKey] <= clampedSource) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const start = anchorPairs[low];
  const end = anchorPairs[high];
  const sourceSpan = end[sourceKey] - start[sourceKey];
  if (sourceSpan <= SYNC_SCROLL_EPSILON) {
    return end[targetKey];
  }

  const ratio = (clampedSource - start[sourceKey]) / sourceSpan;
  return start[targetKey] + (end[targetKey] - start[targetKey]) * ratio;
}

function syncScrollByAnchorMap(sourceElement, targetElement, sourcePane) {
  // The previous render's map stays close enough until its rebuild finishes.
  if (!syncAnchorMap || syncAnchorMap.length < 2) {
    return false;
  }

  const sourceKey = sourcePane === 'input' ? 'inputY' : 'outputY';
  const targetKey = sourcePane === 'input' ? 'outputY' : 'inputY';
  const interpolatedTarget = interpolateSyncTarget(
    syncAnchorMap,
    sourceElement.scrollTop,
    sourceKey,
    targetKey
  );

  if (!Number.isFinite(interpolatedTarget)) return false;

  const targetScrollableHeight = Math.max(0, targetElement.scrollHeight - targetElement.clientHeight);
  const clampedTarget = Math.max(0, Math.min(targetScrollableHeight, interpolatedTarget));

  if (Math.abs(targetElement.scrollTop - clampedTarget) > SYNC_SCROLL_EPSILON) {
    targetElement.scrollTop = clampedTarget;
  }
  return true;
}

function syncScrollByRatio(sourceElement, targetElement) {
  const sourceScrollableHeight = sourceElement.scrollHeight - sourceElement.clientHeight;
  const targetScrollableHeight = targetElement.scrollHeight - targetElement.clientHeight;

  if (sourceScrollableHeight <= 0 || targetScrollableHeight <= 0) {
    if (Math.abs(targetElement.scrollTop) > SYNC_SCROLL_EPSILON) {
      targetElement.scrollTop = 0;
    }
    return;
  }

  const sourceRatio = Math.min(1, Math.max(0, sourceElement.scrollTop / sourceScrollableHeight));
  const nextTargetScrollTop = sourceRatio * targetScrollableHeight;

  if (Math.abs(targetElement.scrollTop - nextTargetScrollTop) > SYNC_SCROLL_EPSILON) {
    targetElement.scrollTop = nextTargetScrollTop;
  }
}

function syncScroll(sourceElement, targetElement, sourcePane) {
  if (syncScrollByAnchorMap(sourceElement, targetElement, sourcePane)) {
    return;
  }
  syncScrollByRatio(sourceElement, targetElement);
}

function scheduleSyncScroll(source) {
  if (!state.isSyncScrollEnabled) return;

  // The editor leads after a render, so a preview scroll event cannot replace it.
  if (source === 'output' && pendingSyncSource === 'input') return;
  pendingSyncSource = source;
  if (syncScrollRafId) return;

  syncScrollRafId = requestAnimationFrame(() => {
    const sourceToSync = pendingSyncSource;
    pendingSyncSource = null;
    syncScrollRafId = 0;

    if (sourceToSync === 'input') {
      if (isSyncingInputScroll) return;
      isSyncingOutputScroll = true;
      syncScroll(markdownInput, renderedOutput, 'input');
      rememberSyncedScroll();
      requestAnimationFrame(() => {
        isSyncingOutputScroll = false;
      });
      return;
    }

    if (isSyncingOutputScroll) return;
    isSyncingInputScroll = true;
    syncScroll(renderedOutput, markdownInput, 'output');
    rememberSyncedScroll();
    requestAnimationFrame(() => {
      isSyncingInputScroll = false;
    });
  });
}

function syncInputToOutput() {
  scheduleSyncScroll('input');
}

function syncOutputToInput() {
  scheduleSyncScroll('output');
}

function rememberSyncedScroll() {
  syncedInputScrollTop = markdownInput.scrollTop;
  syncedOutputScrollTop = renderedOutput.scrollTop;
}

// A scroll event that leaves a pane where the last sync put it is that sync's
// echo. The anchor map is not an exact inverse, so answering it moves the other pane.
function handleInputScroll() {
  if (Math.abs(markdownInput.scrollTop - syncedInputScrollTop) <= SYNC_SCROLL_EPSILON) return;
  syncInputToOutput();
}

function handleOutputScroll() {
  if (Math.abs(renderedOutput.scrollTop - syncedOutputScrollTop) <= SYNC_SCROLL_EPSILON) return;
  syncOutputToInput();
}

// New content is typeset here, out of sight, so the preview only ever shows a
// finished render. MathJax needs it in the document with the preview's font.
function createPreviewBuffer() {
  if (!previewBufferHost) {
    previewBufferHost = document.createElement('div');
    previewBufferHost.setAttribute('aria-hidden', 'true');
    previewBufferHost.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none;';
    document.body.appendChild(previewBufferHost);
  }
  const computedStyle = window.getComputedStyle(renderedOutput);
  const buffer = document.createElement('div');
  buffer.className = 'mathjax-ignore';
  buffer.style.position = 'absolute';
  buffer.style.width = `${renderedOutput.clientWidth || inputPane.clientWidth}px`; // the preview may be the hidden tab
  buffer.style.fontFamily = computedStyle.fontFamily;
  buffer.style.fontSize = computedStyle.fontSize;
  buffer.style.lineHeight = computedStyle.lineHeight;
  previewBufferHost.appendChild(buffer);
  return buffer;
}

// The blocks on show, as { html, nodes, line } (the source line each starts on). A render
// only parses, cleans, typesets and replaces the blocks that changed, so typing stays quick
// in long documents.
let previewBlocks = [];
let previewIsTypeset = true;

function commitPreviewBlocks(buffer, blocks, { start, endBefore, endAfter }, lines) {
  dismissTableCopyActions();
  const scrollTop = renderedOutput.scrollTop;
  const removed = previewBlocks.splice(start, endBefore - start, ...blocks);
  // Raw HTML that does not divide is one block for all the lines from `start` on.
  const blockLines = blocks.length === endAfter - start ? lines : [...lines.slice(0, start + 1), ...lines.slice(endAfter)];
  previewBlocks.forEach((block, i) => { block.line = blockLines[i]; });
  const following = previewBlocks.slice(start + blocks.length).find(block => block.nodes.length);
  removed.forEach(block => block.nodes.forEach(node => node.remove()));
  const content = document.createDocumentFragment();
  while (buffer.firstChild) content.appendChild(buffer.firstChild);
  renderedOutput.insertBefore(content, following ? following.nodes[0] : null);
  renderedOutput.scrollTop = scrollTop;
  buffer.remove();
  imageActions.refresh();
}

// Initialize UI module with DOM references
initUI({
  themeToggleButton,
  highlightStyle
});

// Configure marked once at initialization (not per-render)
const markedLib = window.marked;
const escapeHtml = (value) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const customRenderer = {
  listitem(text, task) {
    if (task) {
      // In marked v4, 'text' already includes the <input> checkbox HTML.
      // Split checkbox from label so we can wrap the label in <span>
      // for the flex layout (.task-list-item uses flex: input + span).
      const match = text.match(/^(<input[^>]*>)\s*([\s\S]*)$/);
      if (match) {
        return `<li class="task-list-item">${match[1]} <span>${match[2]}</span></li>\n`;
      }
      return `<li class="task-list-item">${text}</li>\n`;
    }
    return `<li>${text}</li>\n`;
  }
};

if (markedLib) {
  markedLib.setOptions({
    gfm: true,
    breaks: true,
    headerIds: true,
    tables: true,
    langPrefix: 'hljs language-',
    highlight: function (code, lang) {
      if (typeof hljs === 'undefined') {
        return escapeHtml(code);
      }
      if (lang && hljs.getLanguage(lang)) {
        return hljs.highlight(code, { language: lang }).value;
      }
      // Avoid expensive auto-detection for unknown languages.
      return escapeHtml(code);
    }
  });
  markedLib.use({ renderer: customRenderer });
  markedLib.use(createMathExtension());
} else {
  console.error('Marked.js failed to load. Preview rendering is unavailable.');
}

let untouchedSampleContent = null;
let sampleLoadRequestId = 0;
const RESTORE_UNDO_TIMEOUT_MS = 7000;
let restoreUndoTimeoutId = 0;
let restoreUndoToast = null;

function isUntouchedSampleContent(content = sourceEditor.value) {
  return untouchedSampleContent !== null && content === untouchedSampleContent;
}

function setUntouchedSampleContent(content) {
  untouchedSampleContent = content;
  saveUntouchedSampleDraftFlag(content !== null);
}

function clearUntouchedSampleContent() {
  setUntouchedSampleContent(null);
}

function clearUntouchedSampleContentFlagIfEdited(content = sourceEditor.value) {
  if (untouchedSampleContent !== null && content !== untouchedSampleContent) {
    clearUntouchedSampleContent();
  }
}

// The draft as this tab found it. Until its text changes, a tab stores nothing,
// so one left open cannot write over newer work from another.
let restoredDraft = '';
let draftIsStored = true;

function storeDraft(content) {
  if (content === restoredDraft) return;
  restoredDraft = null;
  draftIsStored = saveDraft(content);
}

function saveSnapshotIfNeeded(content) {
  if (isUntouchedSampleContent(content)) return;
  saveSnapshot(content);
}

function dismissRestoreUndoToast() {
  if (restoreUndoTimeoutId) {
    window.clearTimeout(restoreUndoTimeoutId);
    restoreUndoTimeoutId = 0;
  }
  if (!restoreUndoToast) return;

  const toast = restoreUndoToast;
  restoreUndoToast = null;
  toast.classList.remove('visible');
  window.setTimeout(() => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 180);
}

function showRestoreUndoToast(previousContent) {
  dismissRestoreUndoToast();

  const toast = document.createElement('div');
  toast.className = 'history-undo-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');

  const message = document.createElement('span');
  message.className = 'history-undo-toast-message';
  message.textContent = 'Version restored.';

  const undoBtn = document.createElement('button');
  undoBtn.type = 'button';
  undoBtn.className = 'history-undo-toast-btn';
  undoBtn.textContent = 'Undo';
  undoBtn.addEventListener('click', () => {
    saveSnapshotIfNeeded(sourceEditor.value);
    sourceEditor.value = previousContent;
    clearUntouchedSampleContent();
    renderAndPersistDraft();
    dismissRestoreUndoToast();
  });

  toast.appendChild(message);
  toast.appendChild(undoBtn);
  document.body.appendChild(toast);
  restoreUndoToast = toast;

  requestAnimationFrame(() => {
    toast.classList.add('visible');
  });

  restoreUndoTimeoutId = window.setTimeout(() => {
    dismissRestoreUndoToast();
  }, RESTORE_UNDO_TIMEOUT_MS);
}

function setSampleLoadingState(isLoading) {
  if (!loadSampleButton) return;
  loadSampleButton.disabled = isLoading;
  loadSampleButton.setAttribute('aria-busy', isLoading ? 'true' : 'false');
}

function renderAndPersistDraft() {
  const content = sourceEditor.value;
  clearUntouchedSampleContentFlagIfEdited(content);
  renderContent();
  if (!isUntouchedSampleContent(content)) {
    storeDraft(content);
  }
  updateDirtyIndicator(dirtyIndicator, isDirty(content), draftIsStored);
}

function persistDraftAndDirtyState() {
  const content = sourceEditor.value;
  clearUntouchedSampleContentFlagIfEdited(content);
  if (!isUntouchedSampleContent(content)) {
    storeDraft(content);
  }
  updateDirtyIndicator(dirtyIndicator, isDirty(content), draftIsStored);
}

/**
 * Fetch and load the sample Markdown document
 */
async function loadSampleDocument() {
  dismissRestoreUndoToast();
  if (loadSampleButton && loadSampleButton.disabled) {
    return;
  }

  if (sourceEditor.value.trim() !== '') {
    const confirmed = await showConfirmationModal(
      'This will open a sample document and replace your current content. Any unsaved changes will be lost.',
      { isSuppressed: isSampleWarningSuppressed, saveSuppressed: saveSampleWarningSuppressed }
    );
    if (!confirmed) return;
  }

  const contentBeforeLoad = sourceEditor.value;
  saveSnapshotIfNeeded(contentBeforeLoad);

  const requestId = ++sampleLoadRequestId;
  setSampleLoadingState(true);

  try {
    const response = await fetch('/tools/panphymd/sample_doc.md');
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const data = await response.text();
    if (requestId !== sampleLoadRequestId) return;

    if (sourceEditor.value !== contentBeforeLoad) {
      const confirmed = await showConfirmationModal(
        'The sample finished loading, but your content changed while it was loading. Replace your current content with the sample?',
        { isSuppressed: isSampleWarningSuppressed, saveSuppressed: saveSampleWarningSuppressed }
      );
      if (!confirmed) return;
      saveSnapshotIfNeeded(sourceEditor.value);
    }

    sourceEditor.value = data;
    storeDraft(data);
    setUntouchedSampleContent(data);
    markContentExported(data);
    renderContent();
    updateDirtyIndicator(dirtyIndicator, false);
  } catch (error) {
    console.error('Error loading sample document:', error);
    alert('Failed to load the sample document.');
  } finally {
    if (requestId === sampleLoadRequestId) {
      setSampleLoadingState(false);
    }
  }
}


const mathTemplatePaths = {
  basic: '/tools/panphymd/templates/math-basic.md',
  calculus: '/tools/panphymd/templates/math-calculus.md',
  matrices: '/tools/panphymd/templates/math-matrices.md',
  table: '/tools/panphymd/templates/math-table.md'
};

function openInsertPanel() {
  if (!insertPanel || !insertButton) return;
  insertPanel.hidden = false;
  insertButton.setAttribute('aria-expanded', 'true');
}

function closeInsertPanel() {
  if (!insertPanel || !insertButton) return;
  insertPanel.hidden = true;
  insertButton.setAttribute('aria-expanded', 'false');
}

function toggleInsertPanel() {
  if (!insertPanel) return;
  if (insertPanel.hidden) {
    closeFontPanel();
    openInsertPanel();
    return;
  }
  closeInsertPanel();
}

// ---- Font panel ----
function openFontPanel() {
  if (!fontPanel || !fontButton) return;
  fontPanel.hidden = false;
  fontButton.setAttribute('aria-expanded', 'true');
}

function closeFontPanel() {
  if (!fontPanel || !fontButton) return;
  fontPanel.hidden = true;
  fontButton.setAttribute('aria-expanded', 'false');
}

function toggleFontPanel() {
  if (!fontPanel) return;
  if (fontPanel.hidden) {
    closeInsertPanel();
    openFontPanel();
    return;
  }
  closeFontPanel();
}

function updateFontPanelActiveState(activeSize) {
  if (!fontPanel) return;
  fontPanel.querySelectorAll('.font-option-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.size === activeSize);
  });
}

// ---- Preview font panel (output pane) ----
function openPreviewFontPanel() {
  if (!previewFontPanel || !previewFontButton) return;
  previewFontPanel.hidden = false;
  previewFontButton.setAttribute('aria-expanded', 'true');
}

function closePreviewFontPanel() {
  if (!previewFontPanel || !previewFontButton) return;
  previewFontPanel.hidden = true;
  previewFontButton.setAttribute('aria-expanded', 'false');
}

function togglePreviewFontPanel() {
  if (!previewFontPanel) return;
  if (previewFontPanel.hidden) {
    closeFontPanel();
    closeInsertPanel();
    openPreviewFontPanel();
    return;
  }
  closePreviewFontPanel();
}

function updatePreviewFontPanelActiveState(activeKey) {
  if (!previewFontPanel) return;
  previewFontPanel.querySelectorAll('.preview-font-option-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.fontKey === activeKey);
  });
}

function getPreviewFontByKey(key) {
  return PREVIEW_FONTS.find(f => f.key === key) || PREVIEW_FONTS[0];
}

function loadGoogleFont(font) {
  if (!font.googleFontsParam) return;
  const linkId = `gf-preview-${font.key}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${font.googleFontsParam}&display=swap`;
  document.head.appendChild(link);
}

function applyPreviewFont(font) {
  currentPreviewFont = font;
  loadGoogleFont(font);
  document.documentElement.style.setProperty('--preview-font-family', font.fontFamily);
  savePreviewFontPreference(font.key);
}

// MathJax sizes equations to the font around them, so size them again once the
// preview font arrives.
function resizeEquations() {
  forceFullRender = true;
  renderContent();
}

function initializePreviewFont() {
  const savedKey = loadPreviewFontPreference();
  const font = savedKey ? getPreviewFontByKey(savedKey) : PREVIEW_FONTS[0];
  applyPreviewFont(font);
  updatePreviewFontPanelActiveState(font.key);
}

function updatePreviewFontOfflineState() {
  const isOffline = !navigator.onLine;
  if (previewFontButton) {
    previewFontButton.disabled = isOffline;
  }
  if (previewFontMenu) {
    previewFontMenu.classList.toggle('preview-font-offline', isOffline);
  }
  if (isOffline && previewFontPanel && !previewFontPanel.hidden) {
    closePreviewFontPanel();
  }
}

// ---------------------------------------------------------------------- //
// File System Access API detection (used by save / open)                   //
// ---------------------------------------------------------------------- //
const CAN_OPEN_WITH_FSA = typeof window.showOpenFilePicker === 'function';
const CAN_SAVE_WITH_FSA = typeof window.showSaveFilePicker === 'function';

function insertTextAtCursor(textToInsert, { insertAtCursorOnBlankLine = false } = {}) {
  const inputValue = markdownInput.value;
  const caretPosition = Number.isInteger(markdownInput.selectionStart)
    ? markdownInput.selectionStart
    : inputValue.length;
  const normalizedText = sourceEditor.displayText(String(textToInsert || '').replace(/^\n+/, ''));

  if (!normalizedText) return;

  const lineEndIndex = inputValue.indexOf('\n', caretPosition);
  const currentLineEndIndex = lineEndIndex === -1 ? inputValue.length : lineEndIndex;
  let insertionPoint = currentLineEndIndex;
  let insertionText = `\n${normalizedText}`;

  if (insertAtCursorOnBlankLine) {
    const previousNewlineIndex = inputValue.lastIndexOf('\n', Math.max(0, caretPosition - 1));
    const lineStartIndex = previousNewlineIndex + 1;
    const currentLineText = inputValue.slice(lineStartIndex, currentLineEndIndex);
    if (currentLineText.trim() === '') {
      insertionPoint = caretPosition;
      insertionText = normalizedText;
    }
  }

  // Editing in place keeps the scroll position and Undo; then reveal the caret.
  const scrollTop = markdownInput.scrollTop;
  replaceInputRange(markdownInput, insertionPoint, insertionPoint, insertionText);
  markdownInput.scrollTop = scrollTop;
  sourceEditor.compactInput();
  revealInputCaret();

  renderAndPersistDraft();
}

function revealInputCaret() {
  const caret = markdownInput.selectionEnd;
  const [textTop, caretTop] = measureInputAnchorOffsets(markdownInput.value, [0, caret]) || [];
  if (!Number.isFinite(textTop) || !Number.isFinite(caretTop)) return;
  const style = window.getComputedStyle(markdownInput);
  const paddingTop = parseFloat(style.paddingTop) || 0;
  const paddingBottom = parseFloat(style.paddingBottom) || 0;
  const lineHeight = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) || 16) * 1.5;
  const visibleTop = markdownInput.scrollTop;
  const visibleBottom = visibleTop + markdownInput.clientHeight - paddingTop - paddingBottom;
  if (caretTop < visibleTop) {
    markdownInput.scrollTop = caretTop;
  } else if (caretTop + lineHeight > visibleBottom) {
    markdownInput.scrollTop = caretTop + lineHeight - (markdownInput.clientHeight - paddingTop - paddingBottom);
  }
}

let isInsertingTemplate = false;

function insertMathTemplate(templateKey) {
  if (isInsertingTemplate) return;

  const selectedTemplate = templateKey || 'basic';
  const templatePath = mathTemplatePaths[selectedTemplate] || mathTemplatePaths.basic;

  isInsertingTemplate = true;

  fetch(templatePath)
    .then(response => {
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.text();
    })
    .then(data => {
      insertTextAtCursor(data, { insertAtCursorOnBlankLine: true });
      closeInsertPanel();
    })
    .catch(error => {
      console.error('Error loading math template:', error);
      alert('Failed to load the selected math template.');
    })
    .finally(() => {
      isInsertingTemplate = false;
    });
}

function getImageAlignmentStyle(align) {
  if (align === 'left') return 'text-align: left;';
  if (align === 'right') return 'text-align: right;';
  return 'text-align: center;';
}

function buildImageHtmlTag({ url, align, width }) {
  const safeUrl = escapeHtml(url);
  const normalizedWidth = Number.isFinite(width)
    ? Math.min(100, Math.max(5, width))
    : 60;

  const paragraphStyle = getImageAlignmentStyle(align);
  const imageStyle = `width: ${normalizedWidth}%; height: auto;`;
  return `<p style="${paragraphStyle}"><img src="${safeUrl}" alt="" style="${imageStyle}" /></p>`;
}

function insertImage(imageData) {
  const imageTag = `${buildImageHtmlTag(imageData)}\n\n`;
  insertTextAtCursor(imageTag, { insertAtCursorOnBlankLine: true });
}

async function insertImageFromModal() {
  const imageData = await showImageModal();
  if (imageData) insertImage(imageData);
}

async function insertImageFile(file) {
  try {
    insertImage({ url: await readLocalImage(file), align: 'center', width: 60 });
  } catch (error) {
    alert(error.message);
  }
}

function normalizeRenderedImageSources(container) {
  const imageNodes = container.querySelectorAll('img[src]');
  imageNodes.forEach((imageNode) => {
    const rawSrc = imageNode.getAttribute('src');
    if (!rawSrc) return;
    rememberImageSource(imageNode, rawSrc);
    imageNode.setAttribute('src', normalizeCloudImageUrl(rawSrc));
  });
}

// A document's own <style> applies to the document, not to the app around it.
function scopeDocumentStyles(container) {
  container.querySelectorAll('style').forEach(style => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(style.textContent);
    // Read back, an escaped "</style>" in a string is no longer escaped, and would end the
    // style element in exported HTML: keep every "</" apart ("<\/" is the same text in CSS).
    const rules = [...sheet.cssRules].map(rule => rule.cssText).join('\n').replace(/<\//g, '<\\/');
    style.textContent = `@scope (#renderedOutput, .md-paged-doc, .md-exported-doc) {\n${rules}\n}`;
  });
}

// MathJax typeset calls must not overlap; chain them on one promise.
let mathTypesetQueue = Promise.resolve();

function canTypesetMath() {
  return Boolean(window.MathJax && typeof MathJax.typesetPromise === 'function');
}

function queueMathTypeset(isCurrent, hasMath, target, onTypeset) {
  const readyPromise = window.MathJax && MathJax.startup && MathJax.startup.promise
    ? MathJax.startup.promise
    : Promise.resolve();

  mathTypesetQueue = mathTypesetQueue
    .then(() => readyPromise)
    .then(() => {
      // Skip stale renders: a newer render has replaced the content and
      // queued its own typeset.
      if (!isCurrent() || !canTypesetMath()) return undefined;
      // Only the preview holds math, so drop every record from earlier
      // renders (their nodes are gone) to keep MathJax's list from growing.
      if (typeof MathJax.typesetClear === 'function') {
        MathJax.typesetClear();
      }
      return hasMath ? MathJax.typesetPromise([target]) : undefined;
    })
    .catch(console.error)
    .then(onTypeset);

  return mathTypesetQueue;
}

// MathJax passes over math whose braces do not match: show it as it was typed.
function showUnreadMath(target) {
  target.querySelectorAll('.math-inline, .math-display').forEach(element => {
    if (element.querySelector('mjx-container')) return;
    const mark = element.classList.contains('math-display') ? '$$' : '$';
    element.textContent = element.textContent.replace(/^\\[([]|\\[)\]]$/g, () => mark);
  });
}

const wordCount = document.getElementById('wordCount');

function updateWordCount() {
  if (!wordCount) return;
  const text = sourceEditor.value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  wordCount.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
}

const CROSS_BLOCK_TEX = /\\(?:(?:re)?new(?:command|environment)|def|let|label|(?:eq)?ref|DeclareMathOperator)(?![a-zA-Z])/;
let forceFullRender = false;

/** The document's HTML, one string per block that can be rendered on its own, and the line each starts on. */
function parseMarkdownBlocks(source) {
  const prepared = prepareMarkdownSource(source);
  const tokens = markedLib.lexer(prepared, markedLib.defaults);
  const parser = new markedLib.Parser(markedLib.defaults); // shared, so heading ids stay unique
  const firstTokens = [];
  const htmlBlocks = groupHtmlBlocks(tokens.map(token => parser.parse([token])), firstTokens);
  const sourceLines = prepared.split('\n');
  let line = 0;
  const tokenLines = tokens.map(({ raw }) => {
    const rawLines = raw.split('\n');
    // Link definitions leave no token: step over their lines to where this one starts.
    const first = rawLines[0].trim();
    let start = line;
    while (start < sourceLines.length && !sourceLines[start].includes(first)) start += 1;
    if (start === sourceLines.length) start = line;
    line = start + rawLines.length - 1;
    return start;
  });
  return { htmlBlocks, lines: firstTokens.map(index => tokenLines[index]) };
}

/** Put cleaned HTML in the buffer; returns the blocks as { html, nodes }. */
function fillPreviewBuffer(buffer, htmlBlocks) {
  const clean = html => DOMPurify.sanitize(sourceEditor.expand(html));
  buffer.innerHTML = clean(htmlBlocks.map(html => `<div>${html}</div>`).join(''));
  if (buffer.childNodes.length === htmlBlocks.length) {
    const blocks = [...buffer.childNodes].map((wrapper, i) => ({ html: htmlBlocks[i], nodes: [...wrapper.childNodes] }));
    [...buffer.childNodes].forEach(wrapper => wrapper.replaceWith(...wrapper.childNodes));
    return blocks;
  }
  // Raw HTML with stray tags does not divide into blocks: keep it whole.
  const html = htmlBlocks.join('');
  buffer.innerHTML = clean(html);
  return [{ html, nodes: [...buffer.childNodes] }];
}

/**
 * Render the markdown content to the output pane
 */
function renderContent() {
  updateWordCount();
  const currentRenderCycle = ++renderCycleId;
  // Image data stays folded until the changed blocks are cleaned.
  const inputText = sourceEditor.foldedValue;
  const syncFrom = previewLeadsNextRender ? 'output' : 'input';
  previewLeadsNextRender = false;
  if (!markedLib || typeof DOMPurify === 'undefined') {
    clearSyncAnchorMap();
    renderedOutput.innerHTML = `
      <p>Preview unavailable: required libraries failed to load.</p>
    `;
    return;
  }

  const { htmlBlocks, lines } = parseMarkdownBlocks(inputText);
  // Definitions and references reach equations in other blocks.
  const reusesBlocks = previewIsTypeset && !forceFullRender && !CROSS_BLOCK_TEX.test(inputText);
  forceFullRender = false;
  const change = reusesBlocks
    ? diffBlocks(previewBlocks.map(block => block.html), htmlBlocks)
    : { start: 0, endBefore: previewBlocks.length, endAfter: htmlBlocks.length };
  const buffer = createPreviewBuffer();
  const newBlocks = fillPreviewBuffer(buffer, htmlBlocks.slice(change.start, change.endAfter));
  normalizeRenderedImageSources(buffer);
  scopeDocumentStyles(buffer);

  const isCurrentRender = () => currentRenderCycle === renderCycleId;
  const finalizeRender = () => {
    if (!isCurrentRender()) return;
    scheduleSyncAnchorMapRebuild(inputText, currentRenderCycle, { resync: true, from: syncFrom });
    if (state.isSyncScrollEnabled) (syncFrom === 'output' ? syncOutputToInput : syncInputToOutput)();
  };

  const hasMath = Boolean(buffer.querySelector('.math-inline, .math-display'));
  // Until MathJax has loaded, show the text rather than an out-of-date preview.
  const typesetsOffscreen = hasMath && canTypesetMath();
  if (!typesetsOffscreen) {
    commitPreviewBlocks(buffer, newBlocks, change, lines);
    previewIsTypeset = !hasMath;
  }

  if (window.MathJax) {
    const target = typesetsOffscreen ? buffer : renderedOutput;
    queueMathTypeset(isCurrentRender, hasMath, target, () => {
      if (canTypesetMath()) showUnreadMath(target);
      if (typesetsOffscreen) {
        if (isCurrentRender()) {
          commitPreviewBlocks(buffer, newBlocks, change, lines);
          previewIsTypeset = true;
        } else buffer.remove();
      } else if (isCurrentRender()) {
        previewIsTypeset = !hasMath || canTypesetMath();
      }
      finalizeRender();
    });
  } else {
    finalizeRender();
  }
}

/**
 * Check if currently in fullscreen (native or pseudo)
 */
function isInFullscreen() {
  return document.fullscreenElement === outputPane
    || document.webkitFullscreenElement === outputPane
    || outputPane.classList.contains('pseudo-fullscreen');
}

/**
 * Check if native fullscreen API is available
 */
function hasFullscreenSupport() {
  return typeof outputPane.requestFullscreen === 'function'
    || typeof outputPane.webkitRequestFullscreen === 'function';
}

/**
 * Toggle fullscreen presentation mode for rendered output pane.
 * Uses native Fullscreen API with webkit prefix fallback, and falls back
 * to a CSS-based pseudo-fullscreen for environments (e.g. older iPadOS)
 * where the API is unavailable.
 */
async function togglePresentMode() {
  const fullscreen = isInFullscreen();
  dismissTableCopyActions();
  imageActions.dismiss();

  if (!fullscreen) {
    if (hasFullscreenSupport()) {
      try {
        if (typeof outputPane.requestFullscreen === 'function') {
          await outputPane.requestFullscreen();
        } else {
          await outputPane.webkitRequestFullscreen();
        }
      } catch (error) {
        console.error('Failed to enter fullscreen presentation mode:', error);
        outputPane.classList.add('pseudo-fullscreen');
        document.body.style.overflow = 'hidden';
        updatePresentButtonLabel();
        updatePresentThemeIcon();
      }
    } else {
      // Pseudo-fullscreen fallback (iPad / older Safari)
      outputPane.classList.add('pseudo-fullscreen');
      document.body.style.overflow = 'hidden';
      updatePresentButtonLabel();
      updatePresentThemeIcon();
    }
  } else {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        }
      } catch (error) {
        console.error('Failed to exit fullscreen presentation mode:', error);
        return;
      }
    } else {
      // Exit pseudo-fullscreen
      outputPane.classList.remove('pseudo-fullscreen');
      document.body.style.overflow = '';
      disableLaser();
      updatePresentButtonLabel();
      updatePresentThemeIcon();
    }
  }
}

function applyPresentZoom(value) {
  const zoomValue = Number(value);
  if (!zoomValue || Number.isNaN(zoomValue) || zoomValue <= 0) {
    return;
  }
  outputPane.style.setProperty('--present-zoom', (zoomValue / 100).toString());
  if (presentZoomValue) presentZoomValue.textContent = `${zoomValue}%`;
  if (presentZoomButton) presentZoomButton.setAttribute('aria-label', `Zoom: ${zoomValue}%`);
  if (presentZoomPanel) {
    presentZoomPanel.querySelectorAll('.present-zoom-option').forEach(option => {
      const isActive = Number(option.dataset.zoom) === zoomValue;
      option.classList.toggle('active', isActive);
      option.setAttribute('aria-pressed', String(isActive));
    });
  }
}

function setPresentZoomPanelOpen(open) {
  if (!presentZoomPanel || !presentZoomButton) return;
  presentZoomPanel.hidden = !open;
  presentZoomButton.setAttribute('aria-expanded', String(open));
}

// ---- Laser pointer ----
let laserEnabled = false;
const laserTail = [];
const LASER_POINTER_SIZE = 12;
const LASER_TAIL_MAX = 180;
let laserRenderRafId = 0;

function resizeLaserCanvas() {
  if (!laserCanvas || !laserContext) return;
  const dpr = window.devicePixelRatio || 1;
  const width = Math.ceil(window.innerWidth * dpr);
  const height = Math.ceil(window.innerHeight * dpr);
  laserCanvas.width = width;
  laserCanvas.height = height;
  laserCanvas.style.width = `${window.innerWidth}px`;
  laserCanvas.style.height = `${window.innerHeight}px`;
  laserContext.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getLaserRgb() {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--laser-color')
    .trim();
  const hex = raw || '#22c55e';
  const normalized = hex.replace('#', '');
  const value = parseInt(normalized.length === 3
    ? normalized.split('').map(c => c + c).join('')
    : normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
}

function addTailPoint(x, y) {
  laserTail.push({ x, y, life: 1 });
  if (laserTail.length > LASER_TAIL_MAX) laserTail.shift();
}

function renderLaserTail() {
  if (!laserCanvas || !laserContext) return;
  const w = laserCanvas.width;
  const h = laserCanvas.height;
  laserContext.clearRect(0, 0, w, h);
  if (laserEnabled && laserTail.length > 0) {
    const { r, g, b } = getLaserRgb();
    for (let i = 0; i < laserTail.length; i++) {
      const point = laserTail[i];
      point.life *= 0.94;
      if (point.life < 0.02) continue;
      const alpha = point.life;
      const radius = LASER_POINTER_SIZE * (0.65 + 0.55 * alpha);
      const glow = radius * 2.2 * 0.7;
      const gradient = laserContext.createRadialGradient(point.x, point.y, 0, point.x, point.y, glow);
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.3 * alpha})`);
      gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${0.1 * alpha})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      laserContext.fillStyle = gradient;
      laserContext.beginPath();
      laserContext.arc(point.x, point.y, glow, 0, Math.PI * 2);
      laserContext.fill();

      laserContext.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.9 * alpha})`;
      laserContext.beginPath();
      laserContext.arc(point.x, point.y, radius, 0, Math.PI * 2);
      laserContext.fill();

      laserContext.fillStyle = `rgba(255, 255, 255, ${0.5 * alpha})`;
      laserContext.beginPath();
      laserContext.arc(point.x, point.y, radius * 0.4, 0, Math.PI * 2);
      laserContext.fill();
    }
  }
  for (let j = laserTail.length - 1; j >= 0; j--) {
    if (laserTail[j].life < 0.02) laserTail.splice(j, 1);
  }
  if (laserEnabled) {
    laserRenderRafId = requestAnimationFrame(renderLaserTail);
  } else {
    laserRenderRafId = 0;
  }
}

function startLaserRendering() {
  if (!laserCanvas || !laserContext) return;
  if (laserRenderRafId) return;
  laserRenderRafId = requestAnimationFrame(renderLaserTail);
}

function stopLaserRendering() {
  if (laserRenderRafId) {
    cancelAnimationFrame(laserRenderRafId);
    laserRenderRafId = 0;
  }
  if (laserCanvas && laserContext) {
    laserContext.clearRect(0, 0, laserCanvas.width, laserCanvas.height);
  }
}

function onLaserMove(e) {
  laserPointer.style.left = e.clientX + 'px';
  laserPointer.style.top = e.clientY + 'px';
  addTailPoint(e.clientX, e.clientY);
}

function onLaserTouch(e) {
  if (e.target.closest('.present-controls')) {
    return;
  }
  e.preventDefault();
  const touch = e.touches[0];
  laserPointer.style.left = touch.clientX + 'px';
  laserPointer.style.top = touch.clientY + 'px';
  addTailPoint(touch.clientX, touch.clientY);
}

function enableLaser() {
  laserEnabled = true;
  laserPointer.style.display = 'block';
  if (laserCanvas) {
    laserCanvas.style.display = 'block';
    resizeLaserCanvas();
    startLaserRendering();
  }
  presentLaserToggle.classList.add('laser-active');
  presentLaserToggle.setAttribute('aria-pressed', 'true');
  document.documentElement.classList.add('laser-cursor-hidden');
  document.body.classList.add('laser-cursor-hidden');
  outputPane.classList.add('laser-cursor-hidden');
  document.addEventListener('mousemove', onLaserMove);
  document.addEventListener('touchstart', onLaserTouch, { passive: false });
  document.addEventListener('touchmove', onLaserTouch, { passive: false });
}

function disableLaser() {
  laserEnabled = false;
  laserPointer.style.display = 'none';
  if (laserCanvas) {
    laserCanvas.style.display = 'none';
  }
  stopLaserRendering();
  laserTail.length = 0;
  presentLaserToggle.classList.remove('laser-active');
  presentLaserToggle.setAttribute('aria-pressed', 'false');
  document.documentElement.classList.remove('laser-cursor-hidden');
  document.body.classList.remove('laser-cursor-hidden');
  outputPane.classList.remove('laser-cursor-hidden');
  document.removeEventListener('mousemove', onLaserMove);
  document.removeEventListener('touchstart', onLaserTouch);
  document.removeEventListener('touchmove', onLaserTouch);
}

function toggleLaser() {
  if (laserEnabled) {
    disableLaser();
  } else {
    enableLaser();
  }
}

// Print / PDF opens the page preview; its Print button prints those pages.
const pagePreview = initPagePreview({
  source: renderedOutput,
  whenRendered: () => mathTypesetQueue,
  onToggle: () => updateHighlightTheme()
});

function printToPDF() {
  if (isInFullscreen()) return;
  renderPendingInput();
  pagePreview.open();
}

function sanitizeFilenameForDownload(filename, fallback) {
  const trimmed = typeof filename === 'string' ? filename.trim() : '';
  const candidate = trimmed || fallback;
  const sanitized = candidate.replace(/[<>:"/\\|?*]/g, '_').trim();
  return sanitized || fallback;
}

function isAppleMobileWebKitBrowser() {
  const ua = navigator.userAgent || '';
  const isiPadOSDesktopUA = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const isIOSDevice = /iPad|iPhone|iPod/.test(ua) || isiPadOSDesktopUA;
  const isWebKit = /AppleWebKit/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPR|SamsungBrowser/.test(ua);
  return isIOSDevice && isWebKit;
}

async function saveBlobWithFallback(blob, filename, { title = 'Save file' } = {}) {
  const safeFilename = sanitizeFilenameForDownload(filename, 'document');
  const safeType = blob?.type || 'application/octet-stream';
  const canUseShareSheet = Boolean(navigator.share)
    && typeof navigator.canShare === 'function';

  if (isAppleMobileWebKitBrowser() && canUseShareSheet) {
    try {
      const fileForShare = new File([blob], safeFilename, { type: safeType });
      if (navigator.canShare({ files: [fileForShare] })) {
        await navigator.share({
          title,
          files: [fileForShare]
        });
        return true;
      }
    } catch (error) {
      if (error && error.name === 'AbortError') return false;
      console.warn('Share sheet failed; falling back to direct download.', error);
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeFilename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

const HIGHLIGHT_LIGHT_CSS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/default.min.css';
const HIGHLIGHT_DARK_CSS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/monokai.min.css';

/**
 * CSS that MathJax's SVG output needs (display layout, hidden assistive
 * MathML). Without it, exported equations show duplicated text.
 */
function getMathJaxSvgStyles() {
  try {
    if (window.MathJax && typeof MathJax.svgStylesheet === 'function') {
      const sheet = MathJax.svgStylesheet();
      if (sheet && sheet.textContent) return sheet.textContent;
    }
  } catch (error) {
    console.warn('Unable to read the MathJax SVG stylesheet.', error);
  }
  const existing = document.getElementById('MJX-SVG-styles');
  return existing ? existing.textContent : '';
}

async function fetchStylesheetText(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

function getDocumentHeading() {
  const heading = renderedOutput.querySelector('h1, h2, h3');
  return heading ? heading.textContent.replace(/\s+/g, ' ').trim() : '';
}

function getExportTitle() {
  return getDocumentHeading() || 'Exported Document';
}

/**
 * Export the document as HTML.
 *
 * Math is already rendered to SVG and code is already highlighted, so the
 * exported file inlines the styles it needs and loads no scripts. It opens
 * offline and looks the same as the preview.
 */
async function exportHTML() {
  const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
  const highlightCssUrl = isDarkMode ? HIGHLIGHT_DARK_CSS_URL : HIGHLIGHT_LIGHT_CSS_URL;
  // Start fetching while the filename modal is open, so saving right after
  // the click stays within the user gesture (needed for the iOS share sheet).
  const highlightCssPromise = fetchStylesheetText(highlightCssUrl);

  const fileName = await showFilenameModal('document.html', 'Export as HTML');
  if (!fileName) return;

  renderPendingInput();
  await mathTypesetQueue;
  const renderedHTML = renderedOutput.innerHTML;
  const currentFontSize = getCurrentFontSize();
  const exportTitle = getExportTitle();
  const doc = document.implementation.createHTMLDocument(exportTitle);
  const head = doc.head;
  const body = doc.body;

  const meta = document.createElement('meta');
  meta.setAttribute('charset', 'UTF-8');
  head.appendChild(meta);

  const viewportMeta = document.createElement('meta');
  viewportMeta.setAttribute('name', 'viewport');
  viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1.0');
  head.appendChild(viewportMeta);

  doc.title = exportTitle;

  const exportFont = currentPreviewFont || PREVIEW_FONTS[0];
  const exportFontParam = exportFont.googleFontsParam || 'Figtree:wght@400;500;600;700;800';
  const exportFontImport = `https://fonts.googleapis.com/css2?family=${exportFontParam}&family=JetBrains+Mono:wght@400;600&display=swap`;

  const style = document.createElement('style');
  style.textContent = `
    @import url('${exportFontImport}');

    :root {
      --background-color: #ffffff;
      --text-color: #000000;
      --pane-background: #ffffff;
      --pane-heading-background: #333333;
      --pane-heading-color: #ffffff;
      --button-background: #f0f0f0;
      --button-color: #000000;
      --border-color: #ccc;
      --code-background: #f0f0f0;
      --table-border-color: black;
      --table-header-background: #f4f4f4;
    }

    [data-theme="dark"] {
      --background-color: #1e1e1e;
      --text-color: #e0e0e0;
      --pane-background: #1e1e1e;
      --pane-heading-background: #2d2c2c;
      --pane-heading-color: #ffffff;
      --button-background: #474646;
      --button-color: #ffffff;
      --border-color: #555555;
      --code-background: #2f2f2f;
      --table-border-color: #555555;
      --table-header-background: #333333;
      --code-text-color: #f8f8f2;
    }

    body {
      font-family: ${exportFont.fontFamily};
      line-height: 1.5;
      font-size: ${currentFontSize};
      margin: 20px;
      background-color: var(--background-color);
      color: var(--text-color);
    }

    body, div, p, h1, h2, h3, h4, h5, h6, pre, code, table, th, td, blockquote {
      background-color: var(--background-color);
      color: var(--text-color);
    }

    a {
      color: #ff5f1f;
      text-decoration: none;
    }

    a:hover {
      color: #ff5f1f;
      text-decoration: underline;
    }

    a:visited {
      color: #ff5f1f;
    }

    table {
      max-width: 100%;
      margin: 20px auto;
      border-collapse: collapse;
      border: 1px solid var(--table-border-color);
    }

    th, td {
      border: 1px solid var(--table-border-color);
      padding: 8px;
    }

    th[align="left"], td[align="left"] {
      text-align: left;
    }

    th[align="center"], td[align="center"] {
      text-align: center;
    }

    th[align="right"], td[align="right"] {
      text-align: right;
    }

    th, td {
      text-align: left;
    }

    code {
      background-color: var(--code-background);
      padding: 0.1em 0.2em;
      border-radius: 3px;
      font-size: 0.95em;
      line-height: 1;
      font-family: 'JetBrains Mono', monospace;
      vertical-align: baseline;
      color: inherit;
    }

    pre {
      background-color: var(--code-background);
      padding: 0;
      border-radius: 5px;
      overflow-x: auto;
      font-size: 1.05em;
      line-height: 1.5;
      margin: 2px 0;
    }

    pre code {
      background: none;
      padding: 0;
      border-radius: 0;
      font-family: inherit;
      line-height: 1.5;
      font-size: inherit;
      color: inherit;
    }

    .hljs {
      line-height: 1.5;
      font-size: 1.05em;
      background-color: inherit;
      color: inherit;
    }

    [data-theme="dark"] .hljs {
      color: #f8f8f2 !important;
    }

    [data-theme="dark"] .hljs-comment,
    [data-theme="dark"] .hljs-quote {
      color: #8d9a70 !important;
    }

    [data-theme="dark"] .hljs-keyword,
    [data-theme="dark"] .hljs-selector-tag,
    [data-theme="dark"] .hljs-subst {
      color: #66d9ef !important;
    }

    [data-theme="dark"] .hljs-string,
    [data-theme="dark"] .hljs-doctag {
      color: #e6db74 !important;
    }

    [data-theme="dark"] .hljs-number,
    [data-theme="dark"] .hljs-regexp,
    [data-theme="dark"] .hljs-tag .hljs-attr {
      color: #ae81ff !important;
    }

    [data-theme="dark"] .hljs-title,
    [data-theme="dark"] .hljs-section {
      color: #a6e22e !important;
    }

    [data-theme="dark"] .hljs-type,
    [data-theme="dark"] .hljs-built_in {
      color: #fd971f !important;
    }

    [data-theme="dark"] .hljs-symbol,
    [data-theme="dark"] .hljs-bullet {
      color: #f92672 !important;
    }

    [data-theme="dark"] .hljs-link {
      color: #e6db74 !important;
    }

    img {
      max-width: 100%;
      height: auto;
    }

    ul:has(> .task-list-item) {
      padding-left: 0;
      list-style: none;
    }

    .task-list-item {
      display: flex;
      align-items: flex-start;
      gap: 0.5em;
    }

    .task-list-item input {
      flex-shrink: 0;
      margin: 0.2em 0 0;
      width: 1.1em;
      height: 1.1em;
    }

    .page-break {
      break-after: page;
    }
  `;
  head.appendChild(style);

  const mathStyles = getMathJaxSvgStyles();
  if (mathStyles) {
    const mathStyle = document.createElement('style');
    mathStyle.textContent = mathStyles;
    head.appendChild(mathStyle);
  }

  const highlightCss = await highlightCssPromise;
  if (highlightCss) {
    const highlightStyleEl = document.createElement('style');
    highlightStyleEl.textContent = highlightCss;
    head.appendChild(highlightStyleEl);
  } else {
    const highlightLink = document.createElement('link');
    highlightLink.rel = 'stylesheet';
    highlightLink.href = highlightCssUrl;
    head.appendChild(highlightLink);
  }

  body.className = 'md-exported-doc';
  body.innerHTML = renderedHTML;

  if (isDarkMode) {
    doc.documentElement.setAttribute('data-theme', 'dark');
  }

  const exportedHTML = `<!DOCTYPE html>${doc.documentElement.outerHTML}`;
  const blob = new Blob([exportedHTML], { type: 'text/html' });
  await saveBlobWithFallback(blob, fileName, { title: 'Export HTML' });
}

/**
 * Save the markdown content to a file
 */
async function saveMarkdown() {
  const content = sourceEditor.value;

  if (CAN_SAVE_WITH_FSA) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: 'document.md',
        types: [{
          description: 'Markdown',
          accept: { 'text/markdown': ['.md'] }
        }]
      });

      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();

      // Store the parent directory as working folder for image insertion
      // (only possible if the handle exposes the parent via resolve)
      // Not available from showSaveFilePicker, so we skip this.

      markContentExported(content);
      updateDirtyIndicator(dirtyIndicator, false);
      return;
    } catch (err) {
      if (err.name === 'AbortError') return; // user canceled
      console.error('Save with File System Access API failed; using download fallback.', err);
    }
  }

  const fileName = await showFilenameModal('document.md', 'Save Markdown');
  if (!fileName) return;

  const blob = new Blob([content], { type: 'text/markdown' });
  const wasSaved = await saveBlobWithFallback(blob, fileName, { title: 'Save Markdown' });
  if (!wasSaved) return;

  markContentExported(content);
  updateDirtyIndicator(dirtyIndicator, false);
}

/**
 * Load a Markdown or plain text file from the user's computer
 */
async function loadMarkdownFile() {
  dismissRestoreUndoToast();
  if (!await confirmReplacingContent()) return;

  if (CAN_OPEN_WITH_FSA) {
    try {
      const [fileHandle] = await window.showOpenFilePicker({
        types: [{
          description: 'Markdown and plain text',
          accept: { 'text/markdown': ['.md', '.markdown'], 'text/plain': ['.txt'] }
        }]
      });
      await openFile(await fileHandle.getFile());
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Open with File System Access API failed; using file-input fallback.', err);
    }
  }

  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.md,.markdown,.txt,text/markdown,text/plain';
  input.onchange = () => {
    if (input.files[0]) openFile(input.files[0]);
  };
  input.click();
}

async function confirmReplacingContent() {
  if (sourceEditor.value.trim() === '') return true;
  return showConfirmationModal(
    'Opening a file will replace your current content. Any unsaved changes will be lost.',
    { isSuppressed: isOpenWarningSuppressed, saveSuppressed: saveOpenWarningSuppressed }
  );
}

async function openFile(file) {
  const text = await file.text();
  saveSnapshotIfNeeded(sourceEditor.value);
  sourceEditor.value = text;
  clearUntouchedSampleContent();
  markContentExported(sourceEditor.value);
  renderContent();
  storeDraft(sourceEditor.value);
  updateDirtyIndicator(dirtyIndicator, false);
}

// Files dropped on the page or pasted into the editor. Left to the browser, a
// dropped file opens in place of the app.
document.addEventListener('dragover', event => {
  if (!event.dataTransfer.types.includes('Files') || event.target.closest('input[type="file"]')) return;
  event.preventDefault();
  if (document.querySelector('.modal-overlay')) event.dataTransfer.dropEffect = 'none';
});
document.addEventListener('drop', async event => {
  const file = event.dataTransfer.files[0];
  if (!file || event.target.closest('input[type="file"]')) return;
  event.preventDefault();
  if (document.querySelector('.modal-overlay') || pagePreview.isOpen()) return;
  if (file.type.startsWith('image/')) insertImageFile(file);
  else if (/\.(?:md|markdown|txt)$/i.test(file.name) && await confirmReplacingContent()) openFile(file);
});
markdownInput.addEventListener('paste', event => {
  const { files, types } = event.clipboardData;
  // Word processors and spreadsheets copy a picture of the text beside the text.
  if (!files.length || !files[0].type.startsWith('image/') || types.includes('text/plain')) return;
  event.preventDefault();
  insertImageFile(files[0]);
});

/**
 * Open a whole document sent in the link (#open=), as the Open button does:
 * confirm before replacing, keep a snapshot, then replace the content.
 */
async function openLinkedDocument(hash) {
  let content;
  try {
    content = parseLinkedDocumentOpen(hash);
  } catch (error) {
    alert('The document in this link could not be read. Your draft has been kept.');
    return;
  }
  if (sourceEditor.value === content) return;
  if (!await confirmReplacingContent()) return;
  saveSnapshotIfNeeded(sourceEditor.value);
  sourceEditor.value = content;
  clearUntouchedSampleContent();
  renderContent();
  storeDraft(sourceEditor.value);
  updateDirtyIndicator(dirtyIndicator, isDirty(sourceEditor.value));
}

// ---------------------------------------------------------------------- //
// Sync Scroll                                                              //
// ---------------------------------------------------------------------- //
// Setup event listeners
let queuedInputRenderRafId = 0;
let queuedInputRenderTimeoutId = 0;
let inputRenderMs = 0;
const SLOW_RENDER_MS = 150;
const SLOW_RENDER_PAUSE_MS = 300;

function renderInput() {
  queuedInputRenderRafId = 0;
  window.clearTimeout(queuedInputRenderTimeoutId);
  queuedInputRenderTimeoutId = 0;
  const content = sourceEditor.value;
  clearUntouchedSampleContentFlagIfEdited(content);
  updateWordCount();
  if (!shouldRenderPreviewDuringTyping()) return;
  const startedAt = performance.now();
  renderContent();
  mathTypesetQueue.then(() => { inputRenderMs = performance.now() - startedAt; });
}

/** Bring the preview up to date with the editor before it is printed or exported. */
function renderPendingInput() {
  if (queuedInputRenderRafId || queuedInputRenderTimeoutId || !shouldRenderPreviewDuringTyping()) {
    window.cancelAnimationFrame(queuedInputRenderRafId);
    renderInput();
    if (!shouldRenderPreviewDuringTyping()) renderContent();
  }
}

function shouldRenderPreviewDuringTyping() {
  const isMobileViewport = window.matchMedia('(max-width: 900px)').matches;
  if (!isMobileViewport) return true;
  return !outputPane.classList.contains('mobile-hidden');
}

const debouncedPersistDraft = debounce(() => {
  persistDraftAndDirtyState();
}, 200);
const debouncedSyncAnchorMapRebuild = debounce(() => {
  scheduleSyncAnchorMapRebuild(sourceEditor.value, renderCycleId);
}, SYNC_ANCHOR_REBUILD_DELAY_MS);

markdownInput.addEventListener('input', () => {
  sourceEditor.compactInput();
  dismissRestoreUndoToast();
  if (inputRenderMs > SLOW_RENDER_MS) {
    // A long document that is always rendered whole would hold up every key: wait for a pause.
    window.clearTimeout(queuedInputRenderTimeoutId);
    queuedInputRenderTimeoutId = window.setTimeout(renderInput, SLOW_RENDER_PAUSE_MS);
  } else if (!queuedInputRenderRafId) {
    queuedInputRenderRafId = requestAnimationFrame(renderInput);
  }
  debouncedPersistDraft();
});
markdownInput.addEventListener('scroll', handleInputScroll, { passive: true });
renderedOutput.addEventListener('scroll', handleOutputScroll, { passive: true });

renderedOutput.addEventListener('mouseover', event => {
  if (!isInFullscreen()) {
    handleCopyHover(event);
  }
});

renderedOutput.addEventListener('mouseout', event => {
  if (!isInFullscreen()) {
    handleCopyHoverOut(event);
  }
});

renderedOutput.addEventListener('click', event => {
  // Opening a link here would replace the editor.
  const link = event.target.closest('a[href]');
  if (link && !event.defaultPrevented && !link.getAttribute('href').startsWith('#')) {
    event.preventDefault();
    window.open(link.href, '_blank', 'noopener');
    return;
  }
  // Disable click-to-copy while presenting
  if (!isInFullscreen()) {
    if (imageActions.handleClick(event)) {
      dismissTableCopyActions();
      return;
    }
    handleCopyClick(event);
  } else {
    dismissTableCopyActions();
    imageActions.dismiss();
  }
});

printButton.addEventListener('click', printToPDF);
exportHTMLButton.addEventListener('click', exportHTML);
presentButton.addEventListener('click', togglePresentMode);
saveMDButton.addEventListener('click', saveMarkdown);
loadFileButton.addEventListener('click', loadMarkdownFile);
loadSampleButton.addEventListener('click', loadSampleDocument);

if (insertButton) {
  insertButton.addEventListener('click', event => {
    event.stopPropagation();
    toggleInsertPanel();
  });
}

if (insertPanel) {
  insertPanel.addEventListener('click', async event => {
    const templateBtn = event.target.closest('.insert-action-btn[data-template]');
    if (templateBtn) {
      insertMathTemplate(templateBtn.dataset.template);
      return;
    }

    const actionBtn = event.target.closest('.insert-action-btn[data-action]');
    if (!actionBtn) return;

    if (actionBtn.dataset.action === 'table') {
      insertMathTemplate('table');
    } else if (actionBtn.dataset.action === 'pagebreak') {
      insertTextAtCursor('<div class="page-break"></div>\n\n', { insertAtCursorOnBlankLine: true });
      closeInsertPanel();
    } else if (actionBtn.dataset.action === 'image') {
      closeInsertPanel();
      await insertImageFromModal();
    }
  });
}

// Font panel toggle
if (fontButton) {
  fontButton.addEventListener('click', event => {
    event.stopPropagation();
    toggleFontPanel();
  });
}

if (fontPanel) {
  fontPanel.addEventListener('click', event => {
    const btn = event.target.closest('.font-option-btn');
    if (btn) {
      applyFontSize(btn.dataset.size);
      updateFontPanelActiveState(btn.dataset.size);
      debouncedSyncAnchorMapRebuild();
      closeFontPanel();
    }
  });
}

// Preview font panel (output pane)
if (previewFontButton) {
  previewFontButton.addEventListener('click', event => {
    event.stopPropagation();
    togglePreviewFontPanel();
  });
}

if (previewFontPanel) {
  previewFontPanel.addEventListener('click', event => {
    const btn = event.target.closest('.preview-font-option-btn');
    if (btn) {
      const font = getPreviewFontByKey(btn.dataset.fontKey);
      applyPreviewFont(font);
      resizeEquations();
      updatePreviewFontPanelActiveState(font.key);
      debouncedSyncAnchorMapRebuild();
      closePreviewFontPanel();
    }
  });
}

// Close panels when clicking outside
document.addEventListener('click', event => {
  if (insertMenu && insertPanel && !insertPanel.hidden && !insertMenu.contains(event.target)) {
    closeInsertPanel();
  }
  if (fontMenu && fontPanel && !fontPanel.hidden && !fontMenu.contains(event.target)) {
    closeFontPanel();
  }
  if (previewFontMenu && previewFontPanel && !previewFontPanel.hidden && !previewFontMenu.contains(event.target)) {
    closePreviewFontPanel();
  }
});

// Escape closes an open menu and goes back to its button.
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  for (const [panel, button, close] of [
    [insertPanel, insertButton, closeInsertPanel],
    [fontPanel, fontButton, closeFontPanel],
    [previewFontPanel, previewFontButton, closePreviewFontPanel]
  ]) {
    if (!panel || panel.hidden) continue;
    close();
    button.focus({ preventScroll: true });
  }
});

clearButton.addEventListener('click', async () => {
  dismissRestoreUndoToast();
  if (sourceEditor.value.trim() === '') {
    return;
  }
  const confirmed = await showConfirmationModal(
    'This will clear all your current content. Any unsaved changes will be lost.'
  );
  if (!confirmed) return;
  saveSnapshotIfNeeded(sourceEditor.value);
  sourceEditor.value = '';
  clearUntouchedSampleContent();
  markContentExported('');
  clearDraft();
  restoredDraft = null;
  draftIsStored = true;
  renderContent();
  updateDirtyIndicator(dirtyIndicator, false);
});

// History button — open snapshot browser
if (historyButton) {
  historyButton.addEventListener('click', async () => {
    dismissRestoreUndoToast();
    const snapshots = loadSnapshots();
    const restored = await showHistoryModal(snapshots);
    if (restored === null) return;

    const currentContent = sourceEditor.value;
    if (restored === currentContent) return;

    if (currentContent.trim() !== '') {
      const confirmed = await showConfirmationModal(
        'Restoring this snapshot will replace your current content. Any unsaved changes will be lost.',
        { allowSuppress: false }
      );
      if (!confirmed) return;
      saveSnapshotIfNeeded(currentContent);
    }

    sourceEditor.value = restored;
    clearUntouchedSampleContent();
    renderAndPersistDraft();
    showRestoreUndoToast(currentContent);
  });
}

themeToggleButton.addEventListener('click', () => {
  toggleTheme();
  updateMobileThemeToggle();
});

syncScrollToggle.addEventListener('change', event => {
  const enabled = event.target.checked;
  saveSyncScrollPreference(enabled);
  if (enabled) {
    clearPendingSyncAnchorRebuild();
    buildSyncAnchorMap(sourceEditor.value, renderCycleId);
    syncInputToOutput();
  } else {
    clearPendingSyncAnchorRebuild();
    clearSyncAnchorMap();
  }
});

// Print event handlers: light code colors, and a PDF named after the document.
let titleBeforePrint = null;
window.addEventListener('beforeprint', () => {
  if (!pagePreview.isOpen()) renderPendingInput();
  highlightStyle.href = HIGHLIGHT_LIGHT_CSS_URL;
  if (titleBeforePrint === null) {
    titleBeforePrint = document.title;
    document.title = sanitizeFilenameForDownload(getDocumentHeading(), 'PanPhyMD document');
  }
});

window.addEventListener('afterprint', () => {
  updateHighlightTheme();
  if (titleBeforePrint !== null) {
    document.title = titleBeforePrint;
    titleBeforePrint = null;
  }
});

// Network status handlers
window.addEventListener('online', () => {
  updateOfflineFontState();
  updatePreviewFontOfflineState();
});
window.addEventListener('offline', () => {
  updateOfflineFontState();
  updatePreviewFontOfflineState();
});
window.addEventListener('resize', debouncedSyncAnchorMapRebuild);

// Keep the desktop split preference independent of temporary viewport limits.
function initializePaneDivider() {
  const container = document.getElementById('editorContainer');
  const divider = document.getElementById('paneDivider');
  const desktopQuery = window.matchMedia('(min-width: 901px)');
  const MIN_PANE_WIDTH = 320;
  const CENTER_SNAP_DISTANCE = 16; // Pixels on either side of the 50/50 split.
  let preferredSplit = loadPaneSplitPreference();
  let activePointerId = null;
  let grabOffset = 0;

  function getLimits() {
    const availableWidth = container.clientWidth - divider.offsetWidth;
    const minimum = Math.min(50, Math.ceil(MIN_PANE_WIDTH / availableWidth * 100));
    return { availableWidth, minimum, maximum: 100 - minimum };
  }

  function applySplit(percentage) {
    if (!desktopQuery.matches) return;
    const { minimum, maximum } = getLimits();
    const split = Math.max(minimum, Math.min(maximum, percentage));
    container.style.setProperty('--editor-share', split);
    divider.setAttribute('aria-valuemin', minimum);
    divider.setAttribute('aria-valuemax', maximum);
    divider.setAttribute('aria-valuenow', Math.round(split));
    divider.setAttribute('aria-valuetext', `${Math.round(split)}% editor, ${100 - Math.round(split)}% preview`);
    debouncedSyncAnchorMapRebuild();
    return split;
  }

  function saveSplit(percentage) {
    if (!desktopQuery.matches) return;
    preferredSplit = applySplit(percentage);
    savePaneSplitPreference(preferredSplit);
  }

  function finishDrag() {
    if (activePointerId === null) return;
    const pointerId = activePointerId;
    activePointerId = null;
    container.classList.remove('is-resizing');
    if (divider.hasPointerCapture(pointerId)) divider.releasePointerCapture(pointerId);
    savePaneSplitPreference(preferredSplit);
    debouncedSyncAnchorMapRebuild();
  }

  divider.addEventListener('pointerdown', event => {
    if (!desktopQuery.matches || !event.isPrimary || event.button !== 0 || activePointerId !== null) return;
    event.preventDefault();
    divider.focus({ preventScroll: true });
    const rect = divider.getBoundingClientRect();
    grabOffset = event.clientX - rect.left;
    activePointerId = event.pointerId;
    divider.setPointerCapture(event.pointerId);
    container.classList.add('is-resizing');
  });

  divider.addEventListener('pointermove', event => {
    if (event.pointerId !== activePointerId) return;
    if (!desktopQuery.matches) {
      finishDrag();
      return;
    }
    const { availableWidth } = getLimits();
    const left = container.getBoundingClientRect().left;
    const editorWidth = event.clientX - left - grabOffset;
    const nearCenter = Math.abs(editorWidth - availableWidth / 2) <= CENTER_SNAP_DISTANCE;
    preferredSplit = applySplit(nearCenter ? 50 : editorWidth / availableWidth * 100);
  });
  divider.addEventListener('pointerup', finishDrag);
  divider.addEventListener('pointercancel', finishDrag);
  divider.addEventListener('lostpointercapture', finishDrag);
  window.addEventListener('blur', finishDrag);
  divider.addEventListener('dblclick', () => saveSplit(50));
  divider.addEventListener('keydown', event => {
    const { minimum, maximum } = getLimits();
    const current = Number(container.style.getPropertyValue('--editor-share')) || 50;
    const step = event.shiftKey ? 5 : 1;
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = current - step; break;
      case 'ArrowRight': next = current + step; break;
      case 'Home': next = minimum; break;
      case 'End': next = maximum; break;
      case 'Enter': next = 50; break;
      default: return;
    }
    event.preventDefault();
    saveSplit(next);
  });

  // Pane resizing changes line wrapping without firing a window resize event.
  new ResizeObserver(debouncedSyncAnchorMapRebuild).observe(inputPane);
  new ResizeObserver(() => {
    if (!desktopQuery.matches) finishDrag();
    applySplit(preferredSplit);
  }).observe(container);
  applySplit(preferredSplit);
}

initializePaneDivider();


function updatePresentButtonLabel() {
  if (!presentButton) return;

  const isOutputFullscreen = isInFullscreen();
  // Entering or leaving Present closes the zoom menu.
  setPresentZoomPanelOpen(false);
  // Rename the label only, keeping the icon beside it.
  const presentLabel = presentButton.querySelector('span') || presentButton;
  presentLabel.textContent = isOutputFullscreen ? 'Exit Present' : 'Present';
  presentButton.setAttribute('title', isOutputFullscreen
    ? 'Exit fullscreen presentation mode'
    : 'Show rendered output in fullscreen');
}

function updatePresentThemeIcon() {
  if (!presentThemeToggle) return;
  if (document.documentElement.getAttribute('data-theme') === 'dark') {
    presentThemeToggle.textContent = '\u{1F319}';
    presentThemeToggle.setAttribute('title', 'Switch to Light Mode');
  } else {
    presentThemeToggle.textContent = '\u{2600}\u{FE0F}';
    presentThemeToggle.setAttribute('title', 'Switch to Dark Mode');
  }
}

document.addEventListener('fullscreenchange', () => {
  dismissTableCopyActions();
  updatePresentButtonLabel();
  updatePresentThemeIcon();
  if (!isInFullscreen()) disableLaser();
});
document.addEventListener('webkitfullscreenchange', () => {
  dismissTableCopyActions();
  updatePresentButtonLabel();
  updatePresentThemeIcon();
  if (!isInFullscreen()) disableLaser();
});

presentExitButton.addEventListener('click', togglePresentMode);
presentLaserToggle.addEventListener('click', toggleLaser);
presentThemeToggle.addEventListener('click', () => {
  toggleTheme();
  updatePresentThemeIcon();
  updateMobileThemeToggle();
});
if (presentZoomButton && presentZoomPanel) {
  presentZoomButton.addEventListener('click', event => {
    event.stopPropagation();
    setPresentZoomPanelOpen(presentZoomPanel.hidden);
  });
  presentZoomPanel.addEventListener('click', event => {
    const option = event.target.closest('.present-zoom-option');
    if (!option) return;
    applyPresentZoom(option.dataset.zoom);
    setPresentZoomPanelOpen(false);
    presentZoomButton.focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (!presentZoomPanel.hidden && !presentZoomMenu.contains(event.target)) {
      setPresentZoomPanelOpen(false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!presentZoomPanel.hidden) {
      setPresentZoomPanelOpen(false);
      presentZoomButton.focus({ preventScroll: true });
    } else if (outputPane.classList.contains('pseudo-fullscreen')) {
      togglePresentMode(); // the browser does this itself in real fullscreen
    }
  });
  applyPresentZoom(200);
}
// ---------------------------------------------------------------------- //
// Mobile tab bar — switch between Edit / Preview on narrow screens        //
// ---------------------------------------------------------------------- //
const mobileTabBar = document.getElementById('mobileTabBar');
const mobileTabs = mobileTabBar ? mobileTabBar.querySelectorAll('.mobile-tab') : [];
const mobileThemeToggle = document.getElementById('mobileThemeToggle');

function updateMobileThemeToggle() {
  if (!mobileThemeToggle) return;
  mobileThemeToggle.textContent = document.documentElement.getAttribute('data-theme') === 'dark'
    ? '\u{1F319}'   // Moon
    : '\u{2600}\u{FE0F}'; // Sun
}

function switchMobilePane(targetPane) {
  mobileTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.pane === targetPane);
  });

  if (targetPane === 'input') {
    inputPane.classList.remove('mobile-hidden');
    outputPane.classList.add('mobile-hidden');
  } else {
    inputPane.classList.add('mobile-hidden');
    outputPane.classList.remove('mobile-hidden');
    renderContent();
  }
}

mobileTabs.forEach(tab => {
  tab.addEventListener('click', () => switchMobilePane(tab.dataset.pane));
});

if (mobileThemeToggle) {
  mobileThemeToggle.addEventListener('click', () => {
    toggleTheme();
    updateMobileThemeToggle();
  });
}

function initMobileLayout() {
  const isMobile = window.matchMedia('(max-width: 900px)').matches;
  if (isMobile) {
    outputPane.classList.add('mobile-hidden');
    inputPane.classList.remove('mobile-hidden');
  } else {
    inputPane.classList.remove('mobile-hidden');
    outputPane.classList.remove('mobile-hidden');
  }
  updateMobileThemeToggle();
}

const mobileQuery = window.matchMedia('(max-width: 900px)');
const handleMobileQueryChange = () => {
  if (!mobileQuery.matches) {
    inputPane.classList.remove('mobile-hidden');
    outputPane.classList.remove('mobile-hidden');
    // Typing does not render while the preview is hidden.
    renderContent();
  } else {
    // Restore to whichever tab is active
    const activeTab = mobileTabBar
      ? mobileTabBar.querySelector('.mobile-tab.active')
      : null;
    switchMobilePane(activeTab ? activeTab.dataset.pane : 'input');
  }
  debouncedSyncAnchorMapRebuild();
};

if (typeof mobileQuery.addEventListener === 'function') {
  mobileQuery.addEventListener('change', handleMobileQueryChange);
} else if (typeof mobileQuery.addListener === 'function') {
  mobileQuery.addListener(handleMobileQueryChange);
}

window.addEventListener('panphy:theme-change', () => {
  updatePresentThemeIcon();
  updateMobileThemeToggle();
});

// Initialize the application
updateOfflineFontState();
initializeTheme();
initializeSyncScrollToggle(syncScrollToggle);
initializeFontSize(fontPanel, updateFontPanelActiveState);
initializePreviewFont();
updatePreviewFontOfflineState();
if (document.fonts) {
  document.fonts.addEventListener('loadingdone', event => {
    const family = currentPreviewFont.fontFamily.split(',')[0].replace(/'/g, '');
    if (event.fontfaces.some(face => face.family.replace(/["']/g, '') === family)
      && renderedOutput.querySelector('mjx-container')) resizeEquations();
  });
}
updatePresentButtonLabel();
updatePresentThemeIcon();
initMobileLayout();
if (laserCanvas && laserContext) {
  resizeLaserCanvas();
  window.addEventListener('resize', debounce(resizeLaserCanvas, 100));
}

// Restore draft and render
const savedDraft = restoreDraft();
restoredDraft = savedDraft ?? '';
if (savedDraft !== null) {
  sourceEditor.value = savedDraft;
  if (loadUntouchedSampleDraftFlag()) {
    setUntouchedSampleContent(savedDraft);
    markContentExported(savedDraft);
  } else {
    saveUntouchedSampleDraftFlag(false);
  }
} else {
  saveUntouchedSampleDraftFlag(false);
}
let importedImage = false;
if (window.location.hash.startsWith('#import=')) {
  const importHash = window.location.hash;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  try {
    const imageMarkdown = parseLinkedImageImport(importHash);
    const previous = sourceEditor.value;
    saveSnapshotIfNeeded(previous);
    sourceEditor.value = (previous.trim() ? previous.trimEnd() + '\n\n' : '') + imageMarkdown + '\n';
    clearUntouchedSampleContent();
    storeDraft(sourceEditor.value);
    importedImage = true;
  } catch (error) {
    alert('The image in this link could not be read. Your draft has been kept.');
  }
}
renderContent();
function openDocumentFromLocation() {
  if (!window.location.hash.startsWith('#open=')) return;
  const openHash = window.location.hash;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  openLinkedDocument(openHash);
}
openDocumentFromLocation();
window.addEventListener('hashchange', openDocumentFromLocation);
if (importedImage) {
  if (mobileQuery.matches) switchMobilePane('output');
  mathTypesetQueue.then(() => {
    const image = [...renderedOutput.querySelectorAll('img')].pop();
    if (!image) return;
    const showImage = () => image.scrollIntoView({ block: 'nearest' });
    if (image.complete) requestAnimationFrame(showImage);
    else image.addEventListener('load', showImage, { once: true });
  });
}

// Dirty-state indicator on load (never exported yet, so show if non-empty)
updateDirtyIndicator(dirtyIndicator, isDirty(sourceEditor.value));

// ---------------------------------------------------------------------- //
// Auto-save snapshots every 5 minutes                                     //
// ---------------------------------------------------------------------- //
const SNAPSHOT_INTERVAL_MS = 5 * 60 * 1000;
setInterval(() => {
  if (sourceEditor.value !== restoredDraft) saveSnapshotIfNeeded(sourceEditor.value);
}, SNAPSHOT_INTERVAL_MS);

// Persist immediately when the page is hidden or unloaded: the debounced
// draft save may still be pending, and mobile browsers often skip
// beforeunload entirely.
function flushDraftAndSnapshot() {
  persistDraftAndDirtyState();
  if (sourceEditor.value !== restoredDraft) saveSnapshotIfNeeded(sourceEditor.value);
}

window.addEventListener('pagehide', flushDraftAndSnapshot);
document.addEventListener('visibilitychange', () => {
  // Draft only: snapshotting on every tab switch would crowd out history.
  if (document.visibilityState === 'hidden') {
    persistDraftAndDirtyState();
  }
});

// Also snapshot right before leaving the page
window.addEventListener('beforeunload', (e) => {
  flushDraftAndSnapshot();

  // Warn if there are unsaved changes
  if (isDirty(sourceEditor.value)) {
    e.preventDefault();
    e.returnValue = '';
  }
});
