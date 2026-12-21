# Particle Model of Matter (Year 10, unit 2)

Eight 50-minute lessons over four weeks: a workbook in five booklets, a Unit review, lesson plans, four Preps
and a [teaching deck](../../decks/particle-model/). They cover AQA Physics 4.3 and Combined Science: Trilogy
6.3, plus specific heat capacity and its required practical (4.1.1.3, 6.1.1.3), which the Year 9 Energy unit
leaves for here.

| # | Lesson | Deck slides | Spec (Physics; Combined) | Practical |
| ---: | --- | --- | --- | --- |
| 1 | Solids, liquids and gases | 3–7 | 4.3.1.1–2; 6.3.1.1–2 | Syringes; melting ice on a balance |
| 2 | Gas particles and pressure | 8–12 | 4.3.3.1; 6.3.3.1 | Sealed flask and pressure gauge |
| 3 | Density | 13–17 | 4.3.1.1; 6.3.1.1 | None |
| 4 | Measuring density | 18–24 | RP 5; RP 17 | Required practical |
| 5 | Internal energy and heating curves | 25–29 | 4.3.2.1, 4.3.2.3; 6.3.2.1, 6.3.2.3 | Cooling curve of stearic acid |
| 6 | Specific latent heat | 30–35 | 4.3.2.3; 6.3.2.3 | Latent heat of fusion of ice |
| 7 | Specific heat capacity | 36–40 | 4.3.2.2, 4.1.1.3; 6.3.2.2, 6.1.1.3 | Water and oil |
| 8 | Measuring specific heat capacity | 41–45 | RP 1; RP 14 | Required practical |

The order follows the Scheme of Work (P3.1 to P3.5). Each required practical is a booklet of its own (Lessons
4 and 8); the parts are Lessons 1–2, 3 and 5, and 6–7. In Lessons 4 and 8 the Practical comes before Try it,
because the questions use the students' results.

## Files

| Path | Use |
| --- | --- |
| `index.html` | Student hub |
| `workbook.html`, `build-pdfs.sh`, `pdf/` | The workbook, its build and the PDFs; see [the shared renderer](../../assets/workbook/README.md) |
| `assets/lessons-1-4.js`, `lessons-5-8.js` | The lessons |
| `assets/reference.js`, `assets/book.js` | The equation toolkit, key words and review question bank; the unit's settings |
| `assets/review-sections.js` | The Unit review |
| `assets/figures.js`, `figures.css` | Line drawings, shared with the Preps and the deck |
| `lesson-plans/` | One plan for each lesson, drawn from the lesson files, `assets/plans-data.js` (teacher notes) and `plans.js`, with its own `build-pdfs.sh` |
| `prep/` | Preps, one after every second lesson; see [the Prep README](../../assets/prep/README.md) |

`sh build-pdfs.sh` builds everything; name booklets to build only those (`p1 p2 p3 4 8 review`). MathJax needs
a network connection. The Unit review should stay at 15 pages.

## Watch for

- **Triple only:** pressure and volume (4.3.3.2) and doing work on a gas (4.3.3.3) are deck slides 48–53,
  after the Key words slide, and the last section of the Unit review. A Triple class needs one extra lesson.
  Nothing else here is Physics only.
- **Slide numbers** are cited in the table above, in each lesson's `slides` field and in the lesson plans
  (`plans-data.js`): change all three together, then rebuild the PDFs.
- **The specific heat capacity results** (1.00 kg of aluminium, 12.0 V, 4.0 A, 600 s, 20.0 °C to 49.0 °C) give
  993 J/kg °C from the totals and 940 J/kg °C from the gradient. `lessons-5-8.js`, deck slide 43 and
  `shcGraph` in the deck's `figures.js` share them. The method uses E = V I t from Electric Circuits, with a
  joulemeter as the alternative.
- **Every equation here is on AQA's equations sheet,** and is labelled so; see
  [the evidence](../unit01/README.md#equation-sheet).
