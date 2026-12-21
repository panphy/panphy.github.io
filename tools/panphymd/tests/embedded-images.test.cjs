const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/embedded-images.js'), 'utf8').replace(/export /g, '');
const page = { activeElement: null, execCommand: () => false };
const { createEmbeddedImageModel, createEmbeddedImageEditor, parseLinkedImageImport, parseLinkedDocumentOpen, MAX_LINKED_DOCUMENT_LENGTH, replaceInputRange } = vm.runInNewContext(`${source}\n({createEmbeddedImageModel, createEmbeddedImageEditor, parseLinkedImageImport, parseLinkedDocumentOpen, MAX_LINKED_DOCUMENT_LENGTH, replaceInputRange})`, {
  crypto: { randomUUID: () => 'test-session' }, Event, document: page
});
const png = 'data:image/png;base64,' + 'Ab12+/'.repeat(1000) + '==';
const svg = 'data:image/svg+xml;base64,PHN2Zy8+';
const documentText = `# Lesson\n<img src="${png}" width="60%" />\n\n![Diagram](${svg})\nText after.`;

test('HTML and Markdown images collapse and round-trip byte for byte', () => {
  const model = createEmbeddedImageModel('test');
  const compact = model.collapse(documentText).value;
  assert.ok(compact.length < 200);
  assert.ok(!compact.includes('base64'));
  assert.equal(model.expand(compact), documentText);
  assert.equal(model.collapse(model.expand(compact)).value, compact);
});

test('ordinary links, unknown references and non-image data URLs remain unchanged', () => {
  const model = createEmbeddedImageModel('test');
  const text = '![x](https://example.com/x.png) data:text/plain;base64,abc panphy-image:other:1';
  assert.equal(model.collapse(text).value, text);
  assert.equal(model.expand(text), text);
});

test('editing around, deleting, duplicating and undoing image references preserves images', () => {
  const model = createEmbeddedImageModel('test');
  const reference = model.collapse(png).value;
  assert.equal(model.collapse(png).value, reference);
  assert.equal(model.expand(`Before ${reference} after ${reference}`), `Before ${png} after ${png}`);
  assert.equal(model.expand('Deleted'), 'Deleted');
  assert.equal(model.expand(reference), png);
  const reopened = createEmbeddedImageModel('new');
  assert.equal(reopened.expand(reopened.collapse(model.expand(reference)).value), png);
});

test('caret positions before, within and after multiple collapsed images map correctly', () => {
  const model = createEmbeddedImageModel('test');
  const text = `A${png}B${svg}C`;
  const result = model.collapse(text, [0, 1, 15, png.length + 1, text.length]);
  const firstReference = model.collapse(png).value;
  assert.deepEqual(Array.from(result.positions), [0, 1, 1 + firstReference.length, 1 + firstReference.length, result.value.length]);
});

function harness() {
  const events = {};
  const input = {
    value: '', selectionStart: 0, selectionEnd: 0, selectionDirection: 'none', scrollTop: 10,
    addEventListener(type, callback) { events[type] = callback; },
    setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; },
    setRangeText(text, start, end) { this.value = this.value.slice(0, start) + text + this.value.slice(end); this.setSelectionRange(start, start); },
    focus() {},
    dispatchEvent() { editor.compactInput(); }
  };
  let click;
  const notice = { hidden: true };
  const toggle = { addEventListener(type, callback) { click = callback; }, setAttribute() {} };
  let changes = 0;
  const editor = createEmbeddedImageEditor(input, notice, toggle, () => changes++);
  return { input, notice, toggle, editor, events, click: () => click(), changes: () => changes };
}

test('editor setters and view toggle keep saved content identical', () => {
  const h = harness();
  h.editor.value = documentText;
  assert.equal(h.notice.hidden, false);
  assert.ok(h.input.value.length < 220);
  assert.equal(h.editor.value, documentText);
  h.click();
  assert.equal(h.input.value, documentText);
  assert.equal(h.toggle.textContent, 'Hide image data');
  h.click();
  assert.equal(h.editor.value, documentText);
  assert.ok(h.input.value.length < 220);
  assert.equal(h.changes(), 2);
  h.editor.value = '';
  assert.equal(h.notice.hidden, true);
});

test('pasted image data folds while retaining caret and scroll position', () => {
  const h = harness();
  h.input.value = documentText;
  h.input.selectionStart = h.input.selectionEnd = documentText.length;
  h.editor.compactInput();
  assert.equal(h.input.selectionStart, h.input.value.length);
  assert.equal(h.input.scrollTop, 10);
  assert.equal(h.editor.value, documentText);
});

test('copy and cut export actual image data instead of temporary references', () => {
  for (const type of ['copy', 'cut']) {
    const h = harness();
    h.editor.value = documentText;
    h.input.selectionEnd = h.input.value.length;
    let clipboard;
    let prevented = false;
    h.events[type]({ preventDefault() { prevented = true; }, clipboardData: { setData(mime, text) { assert.equal(mime, 'text/plain'); clipboard = text; } } });
    assert.equal(prevented, true);
    assert.equal(clipboard, documentText);
    assert.equal(h.editor.value, type === 'cut' ? '' : documentText);
  }
});


test('pasted image data arrives already folded', () => {
  const h = harness();
  h.editor.value = 'Before after';
  h.input.setSelectionRange(7, 7);
  let prevented = false;
  const paste = text => h.events.paste({ preventDefault() { prevented = true; }, clipboardData: { getData: () => text } });
  paste('plain text');
  assert.equal(prevented, false);
  paste(`![x](${png})`);
  assert.equal(prevented, true);
  assert.ok(!h.input.value.includes('base64'));
  assert.equal(h.editor.value, `Before ![x](${png})after`);
});

test('linked circuit images round-trip without depending on shared storage', () => {
  const markdown = `![Circuit diagram](${svg})`;
  const hash = '#import=' + encodeURIComponent(JSON.stringify({ markdown }));
  assert.equal(parseLinkedImageImport(hash), markdown);
  const model = createEmbeddedImageModel('linked');
  assert.equal(model.expand(model.collapse(markdown).value), markdown);
  assert.equal(parseLinkedImageImport('#unrelated'), null);
});

test('linked image import rejects malformed payloads and non-image content', () => {
  for (const hash of ['#import=%', '#import=null', '#import={}',
    ...['# Lesson', '![x](https://example.com/image.svg)', '![x](data:text/html;base64,YQ==)',
      `![x](${svg})\n<script>bad()</script>`].map(markdown => '#import=' + encodeURIComponent(JSON.stringify({ markdown })))]) {
    assert.throws(() => parseLinkedImageImport(hash));
  }
});

test('#open= links carry a whole Markdown document', () => {
  const doc = '# Feedback\r\n\n1. **Point.** Uncertainty $\\pm 0.5$ m/s.\n';
  const hash = '#open=' + encodeURIComponent(JSON.stringify({ markdown: doc }));
  assert.equal(parseLinkedDocumentOpen(hash), '# Feedback\n\n1. **Point.** Uncertainty $\\pm 0.5$ m/s.\n');
  assert.equal(parseLinkedDocumentOpen('#import=x'), null);
  assert.equal(parseLinkedDocumentOpen(''), null);
});

test('#open= links reject empty, oversized and malformed documents', () => {
  const link = value => '#open=' + encodeURIComponent(JSON.stringify(value));
  assert.throws(() => parseLinkedDocumentOpen(link({ markdown: '  ' })));
  assert.throws(() => parseLinkedDocumentOpen(link({ markdown: 42 })));
  assert.throws(() => parseLinkedDocumentOpen(link({ text: 'x' })));
  assert.throws(() => parseLinkedDocumentOpen(link({ markdown: 'x'.repeat(MAX_LINKED_DOCUMENT_LENGTH + 1) })));
  assert.throws(() => parseLinkedDocumentOpen('#open=%7Bnot-json'));
});

test('an edit is made as if typed only while the editor has the focus', () => {
  const editor = (canFocus) => ({
    value: 'one two', inputs: 0,
    focus() { if (canFocus) page.activeElement = this; },
    setSelectionRange() {},
    setRangeText(text, start, end) { this.value = this.value.slice(0, start) + text + this.value.slice(end); },
    dispatchEvent() { this.inputs += 1; }
  });
  const typed = [];
  page.execCommand = (command, _, text) => { typed.push([command, text]); return true; };
  try {
    const shown = editor(true);
    replaceInputRange(shown, 0, 3, 'six');
    assert.deepEqual(typed, [['insertText', 'six']]);
    // A hidden editor takes no focus: the command would type into the field that has it.
    page.activeElement = { value: '45' };
    const hidden = editor(false);
    replaceInputRange(hidden, 0, 3, 'six');
    assert.equal(typed.length, 1);
    assert.equal(hidden.value, 'six two');
    assert.equal(hidden.inputs, 1);
  } finally {
    page.execCommand = () => false;
    page.activeElement = null;
  }
});
