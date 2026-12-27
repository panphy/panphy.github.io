/**
 * Page preview and print layout.
 *
 * Paged.js lays the rendered document out on real pages (A4 or Letter, with
 * optional page numbers) inside an overlay. Its Print button prints exactly
 * those pages, so what you see is what the PDF holds, in every browser.
 *
 * Printing without the preview (Ctrl+P) uses the same paper size, margins and
 * page numbers through an injected @page rule; Chrome and Edge draw the
 * numbers there, other browsers may leave them out.
 */

import {
  loadPaperSizePreference,
  savePaperSizePreference,
  loadPageNumbersPreference,
  savePageNumbersPreference
} from './state.js';

const PAGED_JS_URL = 'https://cdn.jsdelivr.net/npm/pagedjs@0.4.3/dist/paged.min.js';

const PAPER_SIZES = {
  A4: { css: 'A4', label: 'A4', width: '210mm' },
  letter: { css: 'letter', label: 'Letter', width: '8.5in' }
};

const PAGE_MARGIN = '20mm 15mm';
const PAGE_SIDE_MARGINS = '30mm';
const FOOTER_FONT = "9pt 'Figtree', 'Segoe UI', system-ui, sans-serif";

const PAGED_BREAK_CSS = `.md-paged-doc .page-break { break-after: page; }
.md-paged-doc h1, .md-paged-doc h2, .md-paged-doc h3,
.md-paged-doc h4, .md-paged-doc h5, .md-paged-doc h6 { break-after: avoid; }
.md-paged-doc tr, .md-paged-doc img,
.md-paged-doc mjx-container[display="true"] { break-inside: avoid; }`;

let pagedLoadPromise = null;

function loadPagedJs() {
  if (window.PagedModule?.Previewer) return Promise.resolve(window.PagedModule);
  if (!pagedLoadPromise) {
    pagedLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PAGED_JS_URL;
      script.onload = () => (window.PagedModule?.Previewer ? resolve(window.PagedModule) : reject(new Error('Paged.js missing')));
      script.onerror = () => reject(new Error('Paged.js failed to load'));
      document.head.appendChild(script);
    }).catch(error => {
      pagedLoadPromise = null; // allow a retry once back online
      throw error;
    });
  }
  return pagedLoadPromise;
}

/** The @page rule shared by the preview and by plain printing. */
export function buildPageCss(paperKey, pageNumbers) {
  const paper = PAPER_SIZES[paperKey] || PAPER_SIZES.A4;
  const numbers = pageNumbers
    ? `@bottom-center { content: "Page " counter(page) " of " counter(pages); font: ${FOOTER_FONT}; color: #5f6672; }`
    : '';
  return `@page {
  size: ${paper.css};
  margin: ${PAGE_MARGIN};
  ${numbers}
}`;
}

/**
 * @param {object} options
 * @param {HTMLElement} options.source - the rendered preview to lay out
 * @param {() => Promise<unknown>} options.whenRendered - settles once math is typeset
 * @param {(open: boolean) => void} [options.onToggle] - called as the preview opens and closes
 */
export function initPagePreview({ source, whenRendered, onToggle }) {
  const overlay = document.getElementById('pagePreview');
  const pagesHost = document.getElementById('pagePreviewPages');
  const scroller = document.getElementById('pagePreviewScroll');
  const status = document.getElementById('pagePreviewStatus');
  const printButton = document.getElementById('pagePreviewPrint');
  const closeButton = document.getElementById('pagePreviewClose');
  const paperButtons = [...overlay.querySelectorAll('[data-paper]')];
  const numbersToggle = document.getElementById('pagePreviewNumbers');
  const backgroundRegions = [...document.body.children].filter(element => element !== overlay);

  const pageStyle = document.createElement('style');
  pageStyle.id = 'mdPageStyle';
  document.head.appendChild(pageStyle);

  let paperKey = PAPER_SIZES[loadPaperSizePreference()] ? loadPaperSizePreference() : 'A4';
  let pageNumbers = loadPageNumbersPreference();
  numbersToggle.checked = pageNumbers;
  let previewer = null;
  let layoutId = 0;
  let opener = null;

  function refreshPageStyle() {
    pageStyle.textContent = buildPageCss(paperKey, pageNumbers);
  }

  function updatePaperButtons() {
    paperButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.paper === paperKey));
    });
  }

  function destroyPreviewer() {
    if (!previewer) return;
    try {
      // Each page watches its own size; disconnect those watchers before the
      // pages go, or they fire on removed pages.
      (previewer.chunker.pages || []).forEach(page => page.destroy());
      previewer.polisher.destroy();
      previewer.chunker.destroy();
    } catch (error) {
      console.error(error);
    }
    previewer = null;
    pagesHost.textContent = '';
  }

  // While the laid-out pages are showing, they are what prints; otherwise
  // printing falls back to the plain document with the @page rule above.
  function setPagesReady(ready) {
    document.body.classList.toggle('md-pages-ready', ready);
    pageStyle.media = ready ? 'not all' : 'all';
    printButton.disabled = !ready && !overlay.classList.contains('is-fallback');
  }

  function fitPages() {
    const firstPage = pagesHost.querySelector('.pagedjs_page');
    const pages = pagesHost.querySelector('.pagedjs_pages');
    if (!firstPage || !pages) return;
    pages.style.zoom = '';
    const available = scroller.clientWidth - 32;
    const scale = Math.min(1, available / firstPage.offsetWidth);
    pages.style.zoom = scale < 1 ? String(Math.max(0.2, scale)) : '';
  }

  async function waitForContent() {
    await whenRendered();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const images = [...source.querySelectorAll('img')];
    await Promise.all(images.map(image => (image.complete ? null : image.decode().catch(() => {}))));
  }

  // Paper does not scroll: tables and equations wider than the page are made smaller to fit.
  function shrinkWideContent(doc) {
    const frame = document.createElement('div');
    frame.style.cssText = `position:absolute;visibility:hidden;width:calc(${PAPER_SIZES[paperKey].width} - ${PAGE_SIDE_MARGINS})`;
    frame.appendChild(doc);
    pagesHost.appendChild(frame);
    const wide = [...doc.querySelectorAll('table, mjx-container > svg')];
    for (let pass = 0; pass < 2; pass += 1) { // borders do not shrink, so tables need a second pass
      wide.map(element => {
        let holder = element.parentElement;
        while (!holder.clientWidth && holder !== frame) holder = holder.parentElement;
        return [element, holder.clientWidth / element.getBoundingClientRect().width];
      }).forEach(([element, scale]) => {
        if (scale < 1) element.style.zoom = String(Math.floor(scale * (element.style.zoom || 1) * 1000) / 1000);
      });
    }
    frame.remove();
  }

  function buildContent() {
    const doc = document.createElement('div');
    doc.className = 'md-paged-doc';
    const copy = source.cloneNode(true);
    // The preview keeps its ids, so rename these and whatever points to them: links, and the
    // shapes of equations, which would vanish once the preview renders its equations again.
    copy.querySelectorAll('[id]').forEach(element => { element.id = `page-${element.id}`; });
    copy.querySelectorAll('a, use').forEach(element => {
      for (const name of ['href', 'xlink:href']) {
        const target = element.getAttribute(name);
        if (target && target.startsWith('#')) element.setAttribute(name, `#page-${target.slice(1)}`);
      }
    });
    doc.append(...copy.childNodes);
    shrinkWideContent(doc);
    // Paged.js drops the element it is given and keeps what is inside it on every page.
    const flow = document.createElement('div');
    flow.appendChild(doc);
    return flow;
  }

  async function layOut() {
    const id = ++layoutId;
    overlay.classList.remove('is-fallback');
    setPagesReady(false);
    destroyPreviewer();
    refreshPageStyle();
    status.textContent = 'Laying out pages…';
    overlay.setAttribute('aria-busy', 'true');

    try {
      const [Paged] = await Promise.all([loadPagedJs(), waitForContent()]);
      if (id !== layoutId || overlay.hidden) return;
      const next = new Paged.Previewer();
      previewer = next;
      // Paged.js only follows break rules from the CSS it is given.
      const pageCss = `${buildPageCss(paperKey, pageNumbers)}\n${PAGED_BREAK_CSS}`;
      const flow = await next.preview(buildContent(), [{ [new URL('panphymd-page.css', location.href).href]: pageCss }], pagesHost);
      if (id !== layoutId || overlay.hidden) {
        if (previewer === next) destroyPreviewer();
        return;
      }
      // The pages are final now; stop them reflowing when the zoom changes.
      (next.chunker.pages || []).forEach(page => page.removeListeners());
      const total = flow && flow.total ? flow.total : pagesHost.querySelectorAll('.pagedjs_page').length;
      status.textContent = `${total} ${total === 1 ? 'page' : 'pages'}`;
      setPagesReady(true);
      fitPages();
    } catch (error) {
      if (id !== layoutId) return; // stopped part-way by a newer layout
      console.error('Page preview failed:', error);
      destroyPreviewer();
      overlay.classList.add('is-fallback');
      status.textContent = 'Page preview is unavailable offline. Print still works, without the preview.';
      setPagesReady(false);
    } finally {
      if (id === layoutId) overlay.removeAttribute('aria-busy');
    }
  }

  function open() {
    if (!overlay.hidden) return;
    opener = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add('md-page-preview-open');
    backgroundRegions.forEach(element => { element.inert = true; });
    if (onToggle) onToggle(true);
    updatePaperButtons();
    closeButton.focus();
    layOut();
  }

  function close() {
    if (overlay.hidden) return;
    layoutId++;
    destroyPreviewer();
    setPagesReady(false);
    overlay.hidden = true;
    overlay.classList.remove('is-fallback');
    document.body.classList.remove('md-page-preview-open');
    backgroundRegions.forEach(element => { element.inert = false; });
    if (onToggle) onToggle(false);
    if (opener && typeof opener.focus === 'function') opener.focus();
    opener = null;
  }

  // window.print() must run straight from the click, or Safari blocks it.
  function print() {
    window.print();
  }

  paperButtons.forEach(button => {
    button.addEventListener('click', () => {
      if (button.dataset.paper === paperKey) return;
      paperKey = button.dataset.paper;
      savePaperSizePreference(paperKey);
      updatePaperButtons();
      layOut();
    });
  });
  numbersToggle.addEventListener('change', () => {
    pageNumbers = numbersToggle.checked;
    savePageNumbersPreference(pageNumbers);
    layOut();
  });
  printButton.addEventListener('click', print);
  closeButton.addEventListener('click', close);
  pagesHost.addEventListener('click', event => {
    // Opening a link here would replace the editor.
    const link = event.target.closest('a[href]');
    if (!link || link.getAttribute('href').startsWith('#')) return;
    event.preventDefault();
    window.open(link.href, '_blank', 'noopener');
  });
  overlay.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  });
  window.addEventListener('resize', () => {
    if (!overlay.hidden) fitPages();
  });
  refreshPageStyle();
  updatePaperButtons();

  return { open, close, isOpen: () => !overlay.hidden };
}
