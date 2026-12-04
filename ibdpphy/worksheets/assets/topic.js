// Lists a deck's worksheets on its page (worksheets/<deck>/index.html, <main data-deck="<deck>">) from
// ../list.js: where each sheet sits in the deck, what it covers, and its PDF and 2-up copy.
(function () {
  const main = document.querySelector('main[data-deck]');
  const list = document.getElementById('sheets');
  const deck = (window.DP_WORKSHEETS || {})[main.dataset.deck];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pdf = (name) => `../pdf/${encodeURIComponent(name)}.pdf`;
  const icon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';

  if (!deck || !deck.sheets.length) {
    list.outerHTML = '<p class="sheets empty">No worksheets yet.</p>';
    return;
  }
  list.innerHTML = deck.sheets.map((s) => {
    const hl = s.level === 'HL';
    return `<li class="sheet${hl ? ' hl' : ''}">
      <p class="where"><b>${esc(s.parts)}</b><span>Slides ${esc(s.slides)}</span></p>
      <div>
        <h2>${esc(s.title)}</h2>
        <p class="topics">${esc(s.topics)}</p>
        <ul class="facts"><li class="level${hl ? ' hl' : ''}">${hl ? 'HL only' : 'SL + HL'}</li><li>${s.marks} marks</li><li>${s.minutes} minutes</li></ul>
      </div>
      <div class="get">
        <a class="pdf" href="${pdf(s.file)}" aria-label="${esc(s.title)} worksheet, PDF">${icon} Worksheet</a>
        <a class="twoup" href="${pdf(`${s.file} (2-up)`)}" aria-label="${esc(s.title)}, two pages per sheet, PDF">2-up</a>
      </div>
    </li>`;
  }).join('');
})();
