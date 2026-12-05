# DP Physics worksheets

Printed practice worksheets in the IB style, one for each part of a teaching deck, each built from one file in `sheets/` into `pdf/`. Every PDF puts the answers at the end and is published 2-up only, two A4 pages per landscape A4 sheet, to save paper and ink. Each deck with worksheets has a page listing them, linked from a worksheets tab joined to the bottom of its card on the hub.

| Path | Use |
|---|---|
| `sheets/<name>.js` | One worksheet: its questions, answer space and markscheme points together |
| `pdf/` | Built PDFs, `<file>.pdf`, each 2-up |
| `worksheet.html` | Build source and preview: `worksheet.html?sheet=<name>`, opened straight from the folder (marked `noindex`) |
| `assets/` | Renderer (`worksheet.js`), A4 styles (`worksheet.css`) and figures (`figures.js`, a copy of the local topic tests' figures) |
| `<deck>/index.html` | A deck's worksheet page, listing its sheets from `list.js` with `assets/topic.js` and `assets/topic.css` |
| `list.js` | Every published worksheet by deck: title, PDF name, deck parts and slides, marks and topics |
| `build.mjs` | Prints the worksheet's A4 pages to a temporary file and keeps only the 2-up; needs Node, Chrome, `pdfjam` (TeX Live) and a network connection, for MathJax. It shrinks the PDF with Ghostscript when installed |

## Rules

- **Scope.** A worksheet covers one part of a deck, the slides between two tinted section slides, and nothing beyond it. A part too thin to fill a sheet of its own, with about ten content slides or fewer, joins the part next to it. Name the deck, parts and slides in the comment at the top of the sheet file. Leave HL slides out of a sheet for SL + HL parts; an HL-only part gets its own sheet with `level: 'HL'` in `list.js`.
- **Length.** Practice for students to work through in their own time: about 90–105 marks in all. Show no time allowed: leave `minutes` out. Section A has about 18 multiple-choice questions and Section B 8–9 structured questions (about 55–65 marks), varied in context and in skill (calculation, explanation, graphs and data, sketching), covering every idea in the part. Section C, Challenge, starts on a new page with 2–3 harder questions in the Paper 2 style (about 15–20 marks): unfamiliar contexts where students build the model, fewer stepping-stone parts, ideas joined across the part, and data, uncertainty or the limits of a model.
- **IB style.** Section A is multiple choice in the Paper 1A style: four options, 1 mark each. Section B is structured questions in the Paper 1B and Paper 2 style. Use IB command terms (state, outline, calculate, determine, show that, explain) and give each part its marks.
- **Fresh questions.** Don't reuse the deck's worked examples or Quick checks. Use new contexts and numbers, check every answer with a short script, and mark error carried forward in later parts.
- **House rules for ibdpphy.**
  - American English.
  - *g* = 9.8 m s⁻².
  - Typeset all mathematics as LaTeX between `\(` and `\)`: variables, equations, fractions, working, powers of ten and roots, in questions, options and answers. Numbers with units stay plain text (`2.0~m~s^{-1}`), and so do labels inside figures.
  - Write division as a fraction (`\dfrac{a}{b}` in options and working, `\frac` inside a sentence), never ÷; the repository checker enforces this.
  - The settled forms: *v*² − *u*² = 2*as*, Δ*U* = *Q* − *W*, terminal velocity.
  - Working in the answers starts from the data booklet equation and leaves the arithmetic until last.
- **Answers.** Mark each marking point with (1). Keep the points short. They run to several pages: put `schemeBreak: true` on the question that should start each new answer page.
- **Pages.** About twelve pages of questions for Sections A and B and two for Section C, then the answers. Pages break only where the sheet file says `'break'`. The questions take an even number of pages, so the answers start a 2-up sheet of their own. The build stops on an overflowing page or an odd number of question pages; `ALLOW_OVERFLOW=1 node build.mjs <name>` prints anyway to inspect.
- **Footer.** Every page carries the running footer `<footer>, © PanPhy Labs. All rights reserved.` and the page number, as the GCSE workbooks do.

## Naming

- PDFs: `<topic> - <Title in Title Case>`, the sheet's `file`, such as `A.2 - Momentum and Collisions`. No year: a topic can be taught in either year.
- Sheet files: the same in lowercase with hyphens, such as `a2-momentum-and-collisions.js`.

## Making a worksheet

1. Copy a file in `sheets/` to the new name and edit it.
2. Open `worksheet.html?sheet=<name>` in Chrome to check the pages.
3. From this folder, run `node build.mjs <name>`. Run it with no name to rebuild every sheet. Build on a Mac, because the PDFs embed Arial.
4. Look at every page of the PDF (preview the A4 pages at `worksheet.html?sheet=<name>`).
5. Add the sheet to `list.js`. For a deck's first sheet, copy a deck page folder (such as `a1-kinematics/`), change its deck, code and title, and wrap the deck's card on `ibdpphy/index.html` in a `unit` with a `sheets-tab` link (add `hl` for an HL-only deck), as A.1's is. Keep the tab's worksheet count in step with `list.js`.
6. Commit the sheet file, the PDF and the list.

## The sheet file

It calls `Worksheet({ ... })`. Top level:

| Field | Use |
|---|---|
| `header` | Running head: `DP Physics` |
| `kind` | Right of the running head, default "Worksheet"; the deck worksheets use "Practice", and HL sheets "HL Practice" (with `level: 'HL'` in `list.js`) |
| `title` | Shown on the first page |
| `file` | PDF name, without `.pdf` |
| `footer` | Footer text before the copyright, such as `Momentum and Collisions, DP Physics: Practice` (`… HL Practice` on an HL sheet) |
| `endLabel` | Default "End of worksheet" |
| `minutes` | Optional time allowed, shown on the first page; the deck worksheets leave it out |
| `instructions` | Paragraphs |
| `schemeNotes` | Optional; replaces the standard marking note |
| `sections` | See below |

A section has `title`, `items` and optionally `newPage`. `items` holds questions and `'break'`.

- **Multiple choice:** `{ text, options: [...], answer: 'B', scheme }`, worth 1 mark.
  - `columns: 2` sets short options in two columns.
  - `optionHead: [...]` takes the options as rows of a table.
- **Structured:** `{ text, body: [...] }`. `schemeBreak: true` on a question starts a new answer page with it. `body` holds, in order:
  - `{ part, marks, lines: 4, scheme: [points], schemeFigure }`: a part with answer lines. Use `box: { height: 120, dot: true }` (mm) instead of `lines` for a drawing space.
  - `{ p }`: a paragraph between parts.
  - A figure such as `{ figure: 'graph', ... }`, or `{ svg: '<svg …>' }`.
  - `{ eq }`: a centered line.
  - `{ table: { head, rows } }`.
  - `'break'`.

Text:
- Math is LaTeX between `\(` and `\)`, typeset by MathJax after the pages are built; double each backslash inside a JavaScript string (`'\\(v^{2} - u^{2} = 2as\\)'`). Write `\lt` for `<` inside math.
- Outside math, shorthand for units and emphasis: `^{-1}` superscript (hyphens become minus signs) and `_{b}` subscript, `~` non-breaking space (`2.7~m~s^{-1}`), `*italic*` and `**bold**`, `{{226|88|Ra}}` nuclides. Don't use it for math.

Other HTML passes through, so write `&lt;` for `<`.

## Figures (`assets/figures.js`, drawn in mm)

| Figure | Fields |
|---|---|
| `graph` | `x`, `y`: `{ min, max, major, minor, label, decimals }`; `points`: `[x, y, Δy, Δx]`; `line`: two points; `path`: a polyline through `[x, y]` points; `size`: `[w, h]` |
| `horizontalLaunch` | `height`, `range` (optional), `speed` (optional, by the arrow), `angle` (optional, launches upward from the edge), `label`, `note` (`false` hides "Diagram not to scale") |
| `angledLaunch` | `angle`, `speed` (label by the arrow), `label`, `note`; launched from level ground |
| `incline` | `angle`, `label`, `blockAt` (0–1 along the slope), `motion: false` hides the arrow |
| `fbd` | `forces`: `{ dir` (degrees anticlockwise from right), `len` (mm), `label }` |
| `energyLevels` | `levels`: `[left label, value, right label]`; `arrows`: `[from, to]`; `height`; `even: true` spaces levels evenly; `note: true` adds "Diagram not to scale" |

Add new figure types to `figures.js` and list them here.
