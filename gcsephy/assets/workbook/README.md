# GCSE unit workbooks: shared renderer

Every unit workbook (`gcsephy/yearNphy/unitNN/workbook.html`) is printed by the files here. What is the same
for every unit is on this page; the unit READMEs give only what differs.

| File | Use |
| --- | --- |
| `workbook.js` | Builds the booklets from the unit's content (`window.UNIT`) and settings (`window.WORKBOOK`, in its `assets/book.js`). Its comments list the settings, hooks, question fields and graph options |
| `workbook.css` | A4 print styles. Figure styles stay in the unit |
| `cover-art.js` | The cover drawing for each topic |

Links to these files carry `?v=`: bump it when a page needs a matching change, because Cloudflare can serve
stale copies for hours.

## Booklets

| Query on `workbook.html` | Prints |
| --- | --- |
| `?part=N` | A part booklet (`parts` in `book.js`): cover, lessons, the toolkit so far, key words, quick answers |
| `?review` | The Unit review (`review-sections.js`): five or six sections, each a one-page summary and a page of questions, then any Triple Science only section and the mark scheme |
| `?revision`, `?revision=2` | Revision exercises (`UNIT.revision`, or a list in `UNIT.revisions`) |
| `?lesson=N` | One lesson |
| none | The whole unit, for previewing |

Add `&answers` for the answer edition. It has the same page numbers, because the student edition keeps the
space that answers take. The Unit review and Revision exercises have no answer edition: their mark scheme
(each part's `ms`) is the last page. Keep each review summary, each section's questions and the mark scheme to
one page.

## Content

- Each lesson runs: opener, Do now, Learn it, Try it, Practical, Quick check, Exam corner, Revise it. `order`
  or `flow` changes this, and `newPage` starts a part or a block on a new page.
- Block types (`t`) are the `case` list in `renderBlock` in `workbook.js`; a unit adds its own with the
  `block` hook. An unknown type stops the page with an error.
- `[[answer|a / b / c]]` prints a blank with its options and `{{a|b*|c}}` an AQA-style ring box (`*` marks the
  answer). Every gap shows its choices. A student's own results go in labelled rows (`vars`) or on lines
  instead.
- Written answers and working get `lines`; a dotted `box` with `grid: true` is only for drawings.
- Section headings carry no notes or labels. A lab's `safety` text prints as a Stay safe box.
- Mark a single Physics-only item with `<span class="triple-tag">Triple only</span>`. Higher-tier content is
  not marked, because both courses are taught at Higher.
- **Slides and workbook match.** Every worked example on a deck slide is a `follow` block at the same point in
  Learn it (`slide` gives its number): the same question, printed blank with the slide's step labels, beside a
  "Your turn" whose numbers are on no slide. Each Quick check slide is the lesson's `quick` field (it may be a
  list), numbered on its own so that question numbers do not move. When either slide changes, change its copy
  here, and keep practice questions from repeating the slides' numbers. Examples that are on no slide are
  `worked` blocks and print in full.
- Units with MathJax (Year 9 Energy and Particle Model) write their text as `String.raw` templates, so that
  backslashes survive.

## Page layout

- Pages after the cover print 1.2× larger (12 pt body text) for students with additional learning needs; the
  toolkit and mark scheme print at normal size, and graph paper is scaled back to keep 2 mm and 1 cm squares.
- Grid columns use `minmax(0, 1fr)`: Chrome shrinks the whole print if anything overflows, so check that body
  text is still 12 pt after changing a layout.
- Practical, Exam corner and question cards never split across pages. Keep each shorter than a page (about 224
  mm on screen), and split a long practical into two cards. Headings stay with their first block; where that
  still leaves an awkward break, use `newPage`.

## Build and check

Serve the repository root (`python3 -m http.server 8000`), then run `sh build-pdfs.sh` in the unit folder; its
header lists how to build less. It writes `pdf/`, one file at a time, because parallel runs of headless Chrome
can truncate PDFs. The skill `workbook-pdfs` has the checks. The hubs (`index.html` in each unit) print each
booklet's page count: update it when a rebuild changes one.

All six hubs share `/gcsephy/assets/workbook-hub.css`, which does not affect the printed workbooks. They link
the workbook, its answers, the Unit review, the deck and the Preps, but not the lesson plans, the Revision
exercises or the Preps' answers.
