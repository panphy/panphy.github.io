// Keyword search for the app manuals: a Search button beside Contents opens a dialog that lists the
// walkthrough steps and reference topics containing every word typed. Choosing one opens it, highlights
// the words and shows a bar to step through them. Works the same inside an app's manual overlay.
(() => {
  'use strict';

  const contentsButton = document.getElementById('contents-button');
  if (!contentsButton) return;
  const root = document.documentElement;
  const ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
  // Text that is navigation, a button label or typeset math adds noise to results.
  const SKIP = '.eyebrow, .step-nav, .screenshot-open, .step-index, mjx-container, script, style, svg';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'manual-search-button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', 'manual-search-dialog');
  button.setAttribute('aria-keyshortcuts', '/');
  button.title = 'Search the manual (/)';
  button.innerHTML = `${ICON}<span>Search</span><kbd aria-hidden="true">/</kbd>`;
  contentsButton.before(button);

  const dialog = document.createElement('dialog');
  dialog.id = 'manual-search-dialog';
  dialog.className = 'manual-search-dialog';
  dialog.setAttribute('aria-label', 'Search the manual');
  dialog.innerHTML = `<div class="manual-search-field">${ICON}
    <input type="search" role="combobox" aria-label="Search the manual" aria-autocomplete="list" aria-expanded="false" aria-controls="manual-search-results" autocomplete="off" spellcheck="false" enterkeyhint="go">
    <span class="manual-search-count" aria-live="polite"></span>
    <button type="button" class="manual-search-close" aria-label="Close search" title="Close"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <ul class="manual-search-results" id="manual-search-results" role="listbox" aria-label="Matching sections"></ul>`;
  document.body.append(dialog);
  const input = dialog.querySelector('input');
  const count = dialog.querySelector('.manual-search-count');
  const list = dialog.querySelector('.manual-search-results');

  const bar = document.createElement('div');
  bar.className = 'manual-search-bar';
  bar.hidden = true;
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Search matches');
  bar.innerHTML = `${ICON}<span class="manual-search-term"></span><span class="manual-search-position" aria-live="polite"></span>
    <button type="button" data-step="-1" aria-label="Previous match" title="Previous match">↑</button>
    <button type="button" data-step="1" aria-label="Next match" title="Next match">↓</button>
    <button type="button" class="manual-search-again">Results</button>
    <button type="button" class="manual-search-clear" aria-label="Clear search" title="Clear search">✕</button>`;
  document.body.append(bar);

  let entries = null;
  let results = [];
  let active = -1;
  let hits = [];
  let current = 0;

  function words(query) {
    return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))];
  }

  function textOf(element) {
    const parts = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: node => node.nodeType === Node.ELEMENT_NODE
        ? (node.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP)
        : NodeFilter.FILTER_ACCEPT
    });
    while (walker.nextNode()) parts.push(walker.currentNode.nodeValue);
    return parts.join('').replace(/\s+/g, ' ').trim();
  }

  // Indexed on first use, after MathJax and the guide's own script have run.
  function buildIndex() {
    entries = [...document.querySelectorAll('main .walkthrough-step, main details.reference-item')].map(section => {
      const isStep = section.matches('.walkthrough-step');
      const heading = isStep ? section.querySelector('h3') : section.querySelector('summary');
      let where = 'Reference';
      if (isStep) {
        const group = section.parentElement.closest('section')?.querySelector('h2');
        const step = section.querySelector('.eyebrow')?.textContent.trim();
        where = [group?.textContent.trim(), step].filter(Boolean).join(' · ');
      }
      const title = heading.textContent.trim();
      const body = textOf(section).replace(title, '').trim();
      return { section, heading, where, title, body, lowerTitle: title.toLowerCase(), lowerBody: body.toLowerCase() };
    });
  }

  function inMode(section) {
    const owner = section.closest('[data-mode]');
    return !owner || !root.dataset.manualMode || owner.dataset.mode === root.dataset.manualMode;
  }

  function countOf(text, word) {
    let n = 0;
    for (let i = text.indexOf(word); i !== -1; i = text.indexOf(word, i + word.length)) n += 1;
    return n;
  }

  // Appends text to a parent with each search word wrapped in <mark>.
  function appendMarked(parent, text, terms) {
    const lower = text.toLowerCase();
    let at = 0;
    while (at < text.length) {
      let best = -1;
      let length = 0;
      terms.forEach(term => {
        const i = lower.indexOf(term, at);
        if (i !== -1 && (best === -1 || i < best || (i === best && term.length > length))) { best = i; length = term.length; }
      });
      if (best === -1) break;
      parent.append(text.slice(at, best));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(best, best + length);
      parent.append(mark);
      at = best + length;
    }
    parent.append(text.slice(at));
  }

  function snippetOf(entry, terms) {
    const first = Math.min(...terms.map(term => entry.lowerBody.indexOf(term)).filter(i => i !== -1));
    if (!Number.isFinite(first)) return entry.body.slice(0, 160) + (entry.body.length > 160 ? '…' : '');
    let start = Math.max(0, first - 60);
    if (start > 0) start = entry.body.indexOf(' ', start) + 1 || start;
    let end = Math.min(entry.body.length, first + 120);
    if (end < entry.body.length) end = entry.body.lastIndexOf(' ', end) > first ? entry.body.lastIndexOf(' ', end) : end;
    return (start > 0 ? '…' : '') + entry.body.slice(start, end) + (end < entry.body.length ? '…' : '');
  }

  function setActive(index) {
    active = index;
    [...list.children].forEach((item, i) => item.setAttribute('aria-selected', String(i === index)));
    if (index >= 0) {
      input.setAttribute('aria-activedescendant', list.children[index].id);
      list.children[index].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function search() {
    if (!entries) buildIndex();
    const terms = words(input.value);
    list.replaceChildren();
    results = [];
    if (!terms.length) {
      count.textContent = '';
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
      return;
    }
    const matches = entries.filter(entry => inMode(entry.section)
      && terms.every(term => entry.lowerTitle.includes(term) || entry.lowerBody.includes(term)));
    const titleFirst = entry => terms.some(term => entry.lowerTitle.includes(term)) ? 0 : 1;
    results = matches.map((entry, order) => ({ entry, order, rank: titleFirst(entry) }))
      .sort((a, b) => a.rank - b.rank || a.order - b.order)
      .map(({ entry }) => entry);
    count.textContent = results.length === 1 ? '1 section' : `${results.length} sections`;
    input.setAttribute('aria-expanded', String(results.length > 0));
    if (!results.length) {
      const empty = document.createElement('li');
      empty.className = 'manual-search-empty';
      empty.setAttribute('role', 'presentation');
      empty.textContent = `Nothing matches “${input.value.trim()}”.`;
      list.append(empty);
      setActive(-1);
      return;
    }
    results.forEach((entry, i) => {
      const item = document.createElement('li');
      item.id = `manual-search-result-${i}`;
      item.setAttribute('role', 'option');
      const total = terms.reduce((sum, term) => sum + countOf(entry.lowerTitle, term) + countOf(entry.lowerBody, term), 0);
      const where = document.createElement('span');
      where.className = 'manual-search-where';
      where.textContent = `${entry.where} · ${total} ${total === 1 ? 'match' : 'matches'}`;
      const title = document.createElement('span');
      title.className = 'manual-search-title';
      appendMarked(title, entry.title, terms);
      const snippet = document.createElement('span');
      snippet.className = 'manual-search-snippet';
      appendMarked(snippet, snippetOf(entry, terms), terms);
      item.append(where, title, snippet);
      item.addEventListener('click', () => choose(i));
      item.addEventListener('mousemove', () => { if (active !== i) setActive(i); });
      list.append(item);
    });
    setActive(0);
  }

  function open() {
    if (dialog.open) return;
    if (!bar.hidden) input.value = bar.dataset.query;
    dialog.showModal();
    document.body.classList.add('dialog-open');
    input.select();
    search();
  }

  function clearHighlights() {
    hits.forEach(mark => {
      const parent = mark.parentNode;
      if (!parent) return;
      mark.replaceWith(...mark.childNodes);
      parent.normalize();
    });
    hits = [];
  }

  function clear() {
    clearHighlights();
    bar.hidden = true;
  }

  function highlight(section, terms) {
    const nodes = [];
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: node => node.nodeType === Node.ELEMENT_NODE
        ? (node.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP)
        : NodeFilter.FILTER_ACCEPT
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const lower = node.nodeValue.toLowerCase();
      if (!terms.some(term => lower.includes(term))) return;
      const fragment = document.createDocumentFragment();
      appendMarked(fragment, node.nodeValue, terms);
      fragment.querySelectorAll('mark').forEach(mark => mark.classList.add('manual-search-hit'));
      node.replaceWith(fragment);
    });
    hits = [...section.querySelectorAll('mark.manual-search-hit')];
  }

  function show(index) {
    if (!hits.length) return;
    current = (index + hits.length) % hits.length;
    hits.forEach((mark, i) => mark.classList.toggle('is-current', i === current));
    const mark = hits[current];
    for (let parent = mark.parentElement; parent; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    // Leave a match where it is when it is already in view; scroll-margin keeps it clear of the bar.
    const box = mark.getBoundingClientRect();
    if (box.top < bar.getBoundingClientRect().bottom + 8) mark.scrollIntoView({ block: 'start' });
    else if (box.bottom > innerHeight - 40) mark.scrollIntoView({ block: 'center' });
    bar.querySelector('.manual-search-position').textContent = `${current + 1} of ${hits.length}`;
  }

  function choose(index) {
    const entry = results[index];
    if (!entry) return;
    const terms = words(input.value);
    clearHighlights();
    dialog.close();
    if (entry.section instanceof HTMLDetailsElement) entry.section.open = true;
    highlight(entry.section, terms);
    bar.dataset.query = input.value.trim();
    bar.querySelector('.manual-search-term').textContent = `“${bar.dataset.query}”`;
    bar.hidden = false;
    // The address follows the section, as a Contents link does; the guide's own hash handler opens it.
    const id = entry.section.id || entry.heading.id;
    const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => show(0)));
    if (id && location.hash !== `#${id}`) {
      // Wait for the guide to scroll to the section before moving on to the first match.
      window.addEventListener('hashchange', reveal, { once: true });
      location.hash = id;
    } else {
      entry.heading.focus({ preventScroll: true });
      reveal();
    }
  }

  button.addEventListener('click', open);
  dialog.querySelector('.manual-search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('dialog-open');
    if (bar.hidden) button.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  input.addEventListener('input', search);
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!results.length) return;
      event.preventDefault();
      setActive((active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(active);    } else if (event.key === 'Escape') {
      // A search field would only clear itself; Escape closes the search, and only the search.
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
    }
  });

  bar.querySelectorAll('[data-step]').forEach(step => {
    step.addEventListener('click', () => show(current + Number(step.dataset.step)));
  });
  bar.querySelector('.manual-search-again').addEventListener('click', open);
  bar.querySelector('.manual-search-clear').addEventListener('click', () => {
    clear();
    button.focus({ preventScroll: true });
  });

  // Captured on the window so Escape clears the highlights before an app's manual overlay sees it.
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    const typing = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if (event.key === '/' && !typing) {
      event.preventDefault();
      open();
    } else if (event.key === 'Escape' && !bar.hidden) {
      event.preventDefault();
      event.stopImmediatePropagation();
      clear();
    }
  }, true);

  // Another guide (PanPhyPlot's Scatter and Bar) hides the highlighted section, so the search ends.
  new MutationObserver(() => { if (!bar.hidden) clear(); })
    .observe(root, { attributes: true, attributeFilter: ['data-manual-mode'] });
})();
