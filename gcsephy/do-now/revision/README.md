# Revision sheets

Printable PDFs for students, listed by `index.html`: an AO1 revision sheet for each Do Now topic (every
question with its answer) and a one-page method sheet for each required practical, with a diagram for every
step.

| File | Use |
| --- | --- |
| `index.html`, `assets/revision.js` | The student page. It reads `../questions.csv` and `../methods.csv`, so its lists are always current |
| `sheet.html`, `assets/sheet.js` | Question sheet: `sheet.html?topic=<topic name>`. Target 7 questions get a star |
| `practical.html`, `assets/practical.js` | Method sheet: `practical.html?practical=M3` |
| `assets/shared.js` | CSV parser, lists and PDF file names, shared by the pages and the build |
| `practicals/` | One SVG for each step: `M3-2.svg` is step 2 of practical M3 |
| `pdf/`, `build-pdfs.sh` | The PDFs and their build |

## Practical diagrams

A diagram belongs to a step by its position in the `Steps` cell of `../methods.csv`: if steps are edited,
added or reordered, redraw to match. Keep the existing style: a 400 × 270 canvas, circuit symbols as in
`../images/symbols-*.svg`, red for annotations, blue for what is new in a step. Label apparatus that a student
may not recognise, and tag a diagram "view from above" where it could be read as a side view.

## Rebuild

The PDFs do not update by themselves. After editing either CSV, serve the repository root
(`python3 -m http.server 8000`) and run `sh build-pdfs.sh` here (needs Node and Chrome). A full rebuild clears
`pdf/` first; to rebuild a few, give words from their names or a practical's number:
`sh build-pdfs.sh density m3`. Look over each method sheet: "Diagram for step … is missing" means that it
needs rebuilding. Renaming a topic or practical renames its PDF.
