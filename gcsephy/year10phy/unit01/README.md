# Electric Circuits

**Year 10 Physics, AQA GCSE electricity, twelve lessons**

The Year 10 electricity unit: a workbook in three part booklets with a Unit review, lesson plans, the teaching deck and six Preps. The student hub is `index.html`.

**Address:** <https://panphy.app/gcsephy/year10phy/unit01/>

## Scope

Written for AQA GCSE Combined Science: Trilogy (Higher) 6.2.1–6.2.4, which matches Physics (separate science) 4.2.1–4.2.4, for students with no prior knowledge of electricity. Static electricity (Physics 4.2.5) is on the Triple Science only page of the Unit review.

The deck is organised in nine topics; the workbook teaches them in twelve lessons, with a full lesson for each required practical (Lessons 5, 7 and 9). Lessons 2–4 and 10 have a lab in PanPhyCircuits (`/sandboxes/panphycircuits.html`), printed in the workbook; Lessons 7 and 9 say how to run their practicals there without kit. The answers to those labs are the app's own readings: if its models change, rerun the circuits and update the answer editions. Required-practical numbers differ by course: resistance is RP 15 (Trilogy) / RP 3 (Physics); I–V characteristics is RP 16 / RP 4.

## Equation sheet

AQA gives every student the full Physics Equations Sheet as an insert with each physics paper (Physics 8463 and Combined Science 8464/8465), so equations do not have to be memorised for the exam. Ofqual first required this for 2025–2027 and has since made it permanent for exams from 2028 onwards.

- Evidence: [AQA notice, 1 September 2026: formulae and equation sheets for 2027 and 2028 onwards](https://www.aqa.org.uk/news/gcse-maths-sciences-formulae-equation-sheets-2027-28), which links the [Ofqual decision](https://www.gov.uk/government/consultations/proposed-changes-to-the-assessment-of-mathematics-physics-and-combined-science-gcses/outcome/decisions-proposed-changes-to-the-assessment-of-mathematics-physics-and-combined-science-gcses) and the [sheet itself](https://www.aqa.org.uk/filestore/physics/AQA-GCSE-Science-8463-INS-AI-V2.3.pdf).
- The sheet has Q = I t, V = I R, P = V I, P = I² R, E = P t, E = Q V and (HT) V_p I_p = V_s I_s. It does **not** have R_total = R₁ + R₂, which students must learn.
- So the deck labels equations "on the equation sheet" (and R_total "learn it"), while the deck and workbook still teach each one. If AQA changes this, update those labels, the deck's revision note on its Equation toolkit slide, `assets/plans.js`, the equations sheet notes in both course summaries (`gcsephy/course-summary/`), and this section.

## Files

| Path | Purpose |
|---|---|
| `index.html` | Student hub, linked from the GCSE landing page and the deck: the three parts and their answer editions, the Unit review and the six Preps (not their answers). It uses `/gcsephy/assets/workbook-hub.css`, shared by all six workbook hubs, which does not affect the printed workbooks |
| `pdf/` | `Y10 - Unit 01 - Electric Circuits (Part 1).pdf` to `(Part 3)`, four lessons each, and an `(Ans)` edition of each with the same page numbers; the `(Unit Review)`, with its mark scheme on the last page; also `(Revision Exercises)` and `(Test Revision)`, each one booklet with its own mark scheme on the last page; and a `(2-up)` copy of the last two, the same pages two to a landscape A4 sheet (made with `pdfjam`), not linked from the hub |
| `workbook.html` | PDF source: `?part=1`…`6` (`parts` in `assets/book.js`) or `?review`, add `&answers`; `?revision` for the Revision exercises and `?revision=2` for the Test revision; `?lesson=N` previews one lesson, and with none it previews the whole unit |
| `assets/content.js` | All workbook content |
| `assets/revision.js` | The Revision exercises (`UNIT.revision`): 45 marks of AQA-style questions on Lessons 1–11 for about 45 minutes, Higher tier, Combined Science content, with numbers used nowhere else in the unit, each part with its mark scheme entry (`ms`) |
| `assets/revision2.js` | The Test revision for deck slides 1–42 (Lessons 1–10): 51 marks for about 50 minutes. Questions 1–10 come word for word from the Do Now AO1 question bank (`../../do-now/questions.csv`, row numbers in the comments), spread over the deck's topics 01–06; the rest cover unit conversions, series and parallel circuits, a circuit to draw and reading a thermistor graph, with fresh numbers. It sets `UNIT.revisions` to both sets |
| `assets/book.js` | Settings for the shared renderer ([`../../assets/workbook/README.md`](../../assets/workbook/README.md)): file names, parts, cover, equation triangles, the toolkit's unit conversions, the static electricity pages, the review's equation recall and the circuit-symbol blocks |
| `assets/diagrams.js`, `assets/practical-diagrams.js`, `assets/diagrams-print.css` | Circuit, graph and symbol helpers and pictorial practical diagrams, used by the workbook, the lesson plans, the Preps and the teaching deck, with their print styles. Rebuild the workbook and Prep PDFs after changing a circuit symbol |
| `assets/components/` | Component photos for the deck's "What they look like" slide; renaming one means updating `../../decks/electric-circuits/index.html` too. They are not photographs of real parts: all were generated with ChatGPT. The LDR picture is a redraw based on an ORP12 reference photo; see [`assets/components/ldr-source.md`](assets/components/ldr-source.md) |
| `build-pdfs.sh` | Rebuilds the workbook PDFs with headless Chrome, then shrinks each with Ghostscript (`gcsephy/assets/compress-pdfs.sh`); name booklets (`p1 p3 review`) to rebuild only those (`revision` for the Revision exercises, `test` for the Test revision) |
| `lesson-plans/` | One lesson plan per lesson (`pdf/… - Lesson Plan 01.pdf` to `12`), not linked from any page. `plan.html` renders them from `assets/content.js`, `assets/plans-data.js` (teacher notes per lesson) and `assets/plans.js` (`?lesson=N` for one plan, with none an overview and every plan); `build-pdfs.sh` there rebuilds them |
| `prep/` | One-page Prep (homework) sheets, one per two lessons, each out of 10, with answer editions: `content.js` (questions), `prep.html` (preview, `?n=2&answers`) and `pdf/`. See [`../../assets/prep/README.md`](../../assets/prep/README.md) |

Each part is self-contained: cover, four lessons, toolkit so far, key words and quick answers. The Unit review (`assets/review-sections.js`) has five sections, each a one-page summary to read and learn and a page of exam-style questions (40 marks, mostly the earlier review questions in `UNIT.review`), then static electricity (Triple Science only, 9 marks) and the mark scheme on the last page; it has no answer edition. Every page after the cover prints 1.2× larger (12 pt body text, 1.45 line spacing, ~9.6 mm writing lines) for students with additional learning needs; graph paper is scaled back to keep 2 mm and 1 cm squares, and grid columns use `minmax(0, 1fr)` because Chrome shrinks the whole print if anything overflows. Check body text is still 12 pt after changing a layout.

The 67-slide teaching deck (`../../decks/electric-circuits/`) uses the shared calm GCSE style with a lime Year 10 accent and the GCSE section theme preference; see [`../../decks/README.md`](../../decks/README.md). Slides 60–67 (static electricity) are GCSE Physics only and come after the Key words slide; the workbook does not cover them. It has four photo slides, the components, a lab transformer, the National Grid and the inside of a UK plug, photographs on six topic dividers (8, 15, 19, 33, 43 and 60), and a news-page story of Coulomb’s torsion balance (slide 63, an engraving shared with the IB D.2 deck). The transformer, Grid, plug, divider and Coulomb pictures are in the deck's `images/` folder, each with a credit on the slide linking to its source; change a photo and its credit together, and use only public domain or Creative Commons images that allow reuse.

## Sequence

| Part | # | Lesson |
|---:|---:|---|
| 1 | 1 | Complete circuits and symbols |
| 1 | 2 | Current and charge |
| 1 | 3 | Potential difference |
| 1 | 4 | Resistance and V = I R |
| 2 | 5 | RP: resistance of a wire |
| 2 | 6 | Series and parallel circuits |
| 2 | 7 | RP: resistors in series and parallel |
| 2 | 8 | I–V graphs |
| 3 | 9 | RP: I–V characteristics |
| 3 | 10 | Thermistors, LDRs and sensors |
| 3 | 11 | Power and energy transfer |
| 3 | 12 | Mains, safety and the National Grid |

After Lesson 12: the Unit review (40 marks, about 50 minutes, plus 9 Triple only). A Prep follows every second lesson.

Each lesson runs: opener → Do now → Learn it (models, diagrams, slide examples to fill in and worked examples, each with "Your turn") → Try it → Lab where relevant → Exam corner → Revise it.

**Slides and workbook match.** Every worked example on a deck slide (slides 10, 11, 16, 20, 31, 44, 45 and 47) is a `follow` block at the same point in Learn it (`slide` gives its number): the same question, printed blank with the slide's step labels for students to fill in as the teacher models it, beside a "Your turn" with numbers that appear on no slide. Each Quick check slide is a lesson's `quick` field, a box before the Exam corner, numbered on its own: slide 14 after Lesson 2, 26 after Lesson 5, 32 after Lesson 7, 42 after Lesson 10, and 50 and 56 after Lesson 12 (`quick` may be a list). Answers to both are in the answer editions only. When a slide example or Quick check changes, change its workbook copy, and keep practice questions from repeating their numbers. The other worked examples are not on a slide and stay printed (`worked`).

## Design notes

- Lesson 1 teaches circuits and symbols before testing; Q = I t comes in Lesson 2 and the voltmeter in Lesson 3.
- The toolkit teaches each equation, with triangles as rearranging help, although AQA provides the equation sheet (see [Equation sheet](#equation-sheet)).
- The student edition reserves the space answers take up, with answers hidden, so both editions have identical page numbers. Each lesson starts on a new page, so some end with white space.

## Rebuild

Serve the repository root (`python3 -m http.server 8000`), then run `sh build-pdfs.sh` here (and in `lesson-plans/` for the plans). PDFs are written one at a time, because parallel headless Chrome runs can truncate them. Check that each booklet and its answer edition have the same page count, and that each page of the Unit review (summaries, question pages, mark scheme) still fits on one page: its page count is 15.

## Hosting

Under `gcsephy/`: network-only, loads `/gcsephy/sw-register.js`, available by direct link; the GCSE landing page links the teaching deck and the student hub.

---

*Prepared by YPL. Adapt, improve and share.*
