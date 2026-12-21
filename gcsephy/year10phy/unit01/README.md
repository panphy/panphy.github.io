# Electric Circuits (Year 10, unit 1)

Twelve lessons of AQA GCSE electricity for students with no prior knowledge of it: a workbook in three parts,
a Unit review, Revision exercises, a Test revision, lesson plans, six Preps and a
[teaching deck](../../decks/electric-circuits/).

It covers Combined Science: Trilogy (Higher) 6.2.1–6.2.4, which matches Physics 4.2.1–4.2.4. Static
electricity (Physics 4.2.5) is in the Triple Science only section of the Unit review and on deck slides 60–67,
after the Key words slide.

| Part | # | Lesson |
| ---: | ---: | --- |
| 1 | 1 | Complete circuits and symbols |
| 1 | 2 | Current and charge |
| 1 | 3 | Potential difference |
| 1 | 4 | Resistance and V = I R |
| 2 | 5 | Resistance of a wire (required practical 15 Trilogy, 3 Physics) |
| 2 | 6 | Series and parallel circuits |
| 2 | 7 | Resistors in series and parallel (the same required practical) |
| 2 | 8 | I–V graphs |
| 3 | 9 | I–V characteristics (required practical 16 Trilogy, 4 Physics) |
| 3 | 10 | Thermistors, LDRs and sensors |
| 3 | 11 | Power and energy transfer |
| 3 | 12 | Mains, safety and the National Grid |

Lessons 2–4 and 10 have a lab in PanPhyCircuits (`/sandboxes/panphycircuits.html`), and Lessons 7 and 9 say
how to run their practicals there without kit. The answers are the app's own readings: if its models change,
run the circuits again and update the answer editions.

## Equation sheet

AQA gives every student the full Physics Equations Sheet with each physics paper (8463 and 8464), so equations
need not be memorised. This was first required for 2025–2027 and is now permanent for exams from 2028.

- Evidence:
  [AQA notice, 1 September 2026](https://www.aqa.org.uk/news/gcse-maths-sciences-formulae-equation-sheets-2027-28),
  which links the
  [Ofqual decision](https://www.gov.uk/government/consultations/proposed-changes-to-the-assessment-of-mathematics-physics-and-combined-science-gcses/outcome/decisions-proposed-changes-to-the-assessment-of-mathematics-physics-and-combined-science-gcses)
  and the [sheet](https://www.aqa.org.uk/filestore/physics/AQA-GCSE-Science-8463-INS-AI-V2.3.pdf).
- The sheet has Q = I t, V = I R, P = V I, P = I² R, E = P t, E = Q V and (HT) V_p I_p = V_s I_s. It does
  **not** have R_total = R₁ + R₂, which students must learn.
- The deck and workbook still teach every equation, and say which are on the sheet. If AQA changes this,
  update those labels, the note on the deck's Equation toolkit slides, `assets/plans.js` in this unit and in
  `../unit02/`, both [course summaries](../../course-summary/) and this section.

## Files

| Path | Use |
| --- | --- |
| `index.html` | Student hub |
| `workbook.html`, `build-pdfs.sh`, `pdf/` | The workbook, its build and the PDFs; see [the shared renderer](../../assets/workbook/README.md) |
| `assets/content.js`, `assets/book.js` | All the workbook content; the unit's settings |
| `assets/review-sections.js` | The Unit review |
| `assets/revision.js`, `revision2.js` | The Revision exercises (Lessons 1–11) and the Test revision (Lessons 1–10, deck slides 1–42), whose first ten questions are word for word from the [Do Now bank](../../do-now/questions.csv) |
| `assets/diagrams.js`, `practical-diagrams.js`, `diagrams-print.css` | Circuit, graph and practical drawings for the workbook, lesson plans, Preps and deck. After changing a symbol, rebuild the workbook and Prep PDFs |
| `assets/components/` | Pictures for the deck's "What the components look like" slide. All were generated with ChatGPT, not photographed; see [`ldr-source.md`](assets/components/ldr-source.md) |
| `lesson-plans/` | One plan for each lesson, drawn from `assets/content.js`, `plans-data.js` (teacher notes) and `plans.js`, with its own `build-pdfs.sh` |
| `prep/` | Preps, one after every second lesson; see [the Prep README](../../assets/prep/README.md) |

`sh build-pdfs.sh` builds everything; name booklets to build only those (`p1 p3 review revision test`). The
Revision exercises and Test revision also get a 2-up copy, which needs `pdfjam`. The Unit review should stay
at 15 pages.
