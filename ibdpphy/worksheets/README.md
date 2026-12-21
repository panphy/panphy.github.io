# DP Physics worksheets

Printed practice worksheets in the IB style, one for each part of a teaching deck, with the answers at the end.
They are published 2-up only (two A4 pages on a landscape A4 sheet) to save paper.

| Path | Holds |
| --- | --- |
| `sheets/<name>.js` | One worksheet: its questions, answer space and answers |
| `pdf/` | The built PDFs |
| `list.js` | Every published worksheet by deck, with its slides, marks and topics |
| `<deck>/index.html` | A deck's worksheet page, filled in from `list.js` |
| `worksheet.html`, `assets/` | The page each PDF is printed from; the renderer, styles and figures |
| `build.mjs` | Prints the PDFs |

## Making a worksheet

1. Copy a file in `sheets/` and edit it.
2. Open `worksheet.html?sheet=<name>` in Chrome, straight from the folder, to see its A4 pages.
3. From this folder run `node build.mjs <name>` (with no name it rebuilds every sheet). It needs Chrome, `pdfjam`
   (TeX Live) and a network connection for MathJax. Build on a Mac, because the PDFs embed Arial.
4. Look at every page of the PDF.
5. Add the sheet to `list.js`, with `level: 'HL'` if it is HL only, and update the worksheet count on the deck's tab in
   `ibdpphy/index.html` (its text and its `aria-label`). A new deck also needs a page: copy `a1-kinematics/`, change
   its deck, code and title, and wrap its hub card in a `unit` with a `sheets-tab` link, as A.1's is.
6. Commit the sheet file, the PDF and the list.

The PDF is named by the sheet's `file`: `A.2 - Momentum and Collisions`, with no year, because a topic can be taught in
either year. The sheet file has the same name in lowercase with hyphens: `a2-momentum-and-collisions.js`.

## Content

- **Scope:** one part of the deck (the slides between two tinted section slides) and nothing beyond it. A part with
  about ten content slides or fewer joins the part next to it. Name the deck, parts and slides at the top of the sheet
  file. Leave HL slides out of an SL + HL sheet; an HL-only part gets its own.
- **Length:** about 90–105 marks, for students to do in their own time, so show no time allowed (leave out `minutes`).
- **Section A:** about 18 multiple-choice questions in the Paper 1A style, four options, 1 mark each.
- **Section B:** 8 or 9 structured questions in the Paper 1B and Paper 2 style, about 55–65 marks, covering every idea
  in the part with varied contexts and skills.
- **Section C, Challenge:** starts on a new page, with 2 or 3 harder Paper 2 questions, about 15–20 marks: unfamiliar
  contexts, fewer steps given, ideas joined across the part.
- Use IB command terms and give each part its marks.
- Use new contexts and numbers, never the deck's worked examples or Quick checks. Check every answer with a short script.
- Answers have one short point for each mark, ending in (1). Working starts from the data booklet equation and leaves
  the arithmetic until last. Allow error carried forward in later parts.
- Use g = 9.8 m s⁻². The math and wording rules in [`AGENTS.md`](../AGENTS.md) apply here too.

## Pages

Pages break only where the sheet file says `'break'`, and answer pages where a question has `schemeBreak: true`. Expect
about twelve pages for Sections A and B and two for Section C. The build stops if a page overflows, or if the
questions take an odd number of pages (the answers must start a sheet of their own); `ALLOW_OVERFLOW=1` prints anyway.

## The sheet file

`Worksheet({ ... })` takes `header`, `kind` (`Practice`, or `HL Practice`), `title`, `file`, `footer`, `endLabel`,
`instructions` and `sections`; any existing sheet shows the usual values. A section has a `title`, `items` (questions
and `'break'`) and, if wanted, `newPage: true`.

- **Multiple choice:** `{ text, options: [...], answer: 'B', scheme }`. `columns: 2` sets short options in two columns;
  `optionHead: [...]` makes the options the rows of a table.
- **Structured:** `{ text, body: [...] }`, where `body` holds, in order:
  - `{ part, marks, lines: 4, scheme: [...], schemeFigure }`, with `box: { height: 120, dot: true }` (mm) in place of
    `lines` for a drawing space
  - `{ p }` a paragraph, `{ eq }` a centered line, `{ table: { head, rows } }`, or `'break'`
  - `{ figure: 'graph', ... }` or `{ svg: '<svg …>' }`
- **Figures** are `graph`, `horizontalLaunch`, `angledLaunch`, `incline`, `fbd` and `energyLevels`. Their fields are in
  `assets/figures.js`; add new types there.
- **Math** is LaTeX between `\(` and `\)`, with each backslash doubled in the JavaScript string, and `\lt` for `<`.
- **Units and emphasis,** outside math only: `^{-1}`, `_{b}`, `~` for a non-breaking space (`2.7~m~s^{-1}`), `*italic*`,
  `**bold**` and `{{226|88|Ra}}`. Other HTML passes through, so write `&lt;` for `<`.
