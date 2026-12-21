# Work Like a Physicist (Year 9, unit 1)

Eight lessons on collecting, processing and presenting data: a workbook in three parts, a Unit review, seven
lesson plans, four Preps and a [teaching deck](../../decks/work-like-a-physicist/). There is no new physics;
the practicals carry skills that GCSE assesses in every required practical.

| # | Lesson | Practical |
| ---: | --- | --- |
| 1 | Can this data be trusted? Uncertainty, precision, accuracy, resolution, errors | One measurement, repeated three times |
| 2 | What are you actually changing? Variables, data types, graph choice | Optional demonstration |
| 3 | The drop test: categoric data, means, bar charts | Ball dropped onto shock absorbers |
| 4 | Higher ramp, further travel? Continuous data, scales, line graphs | Trolley distance against ramp height |
| 5 | The point that does not fit: best-fit lines, anomalous results, conclusions | None: uses Lesson 4's data |
| 6 | Solo flight: the whole process, unaided (collect books here) | Paper helicopter |
| 7–8 | Your investigation, in pairs or threes | Their choice |

Part 1 of the workbook is Lessons 1–2, Part 2 Lessons 3–5 and Part 3 Lessons 6–8.

## Files

| Path | Use |
| --- | --- |
| `index.html` | Student hub |
| `workbook.html`, `build-pdfs.sh`, `pdf/` | The workbook, its build and the PDFs; see [the shared renderer](../../assets/workbook/README.md) |
| `assets/lessons-a.js`, `-b.js`, `-c.js` | Lessons 1–2, 3–5 and 6–8. Lessons 7–8 are one entry (`n: 7, last: 8`) |
| `assets/content.js`, `assets/book.js` | Key words, mark-scheme phrases and the Physicist's toolkit; the unit's settings |
| `assets/review-sections.js`, `review.js` | The Unit review, and the question bank that it draws on |
| `assets/figures.js`, `figures.css` | Line drawings. Sample data match the deck |
| `prep/` | Preps, set after Lessons 2, 4, 6 and 8; see [the Prep README](../../assets/prep/README.md) |
| `lesson-plans/` | Lesson plans and their Markdown source; see [its README](lesson-plans/README.md) |

`sh build-pdfs.sh` builds everything, `ONLY_PART=2` one part and `ONLY_REVIEW=1` the review.

## Teaching decisions to keep

- **The order.** Lessons 3–5 use the vocabulary of Lessons 1–2, Lesson 5 needs the graphs from Lesson 4, and
  Lessons 7–8 assume everything before.
- **The independent variable decides the graph.** The dependent variable is almost always a number, so it
  cannot.
- **Three trials and a mean, every time**, with uncertainty as (largest − smallest) ÷ 2.
- **"Human error" is never accepted.** Students name the mechanism and say whether the error is random or
  systematic.
- **An anomalous result is investigated, not deleted.** One that cannot be explained is circled and reported.
- **No timings on the slides**, and maths in the workbook is plain text with ÷ (no MathJax).

The practicals can be swapped: any categoric investigation suits Lesson 3 and any continuous one Lesson 4. So
can the news story that opens each lesson; change its photograph (`images/case-*` in the deck) and credit
together.

## Practical tips

- Set out the equipment before students arrive for Lessons 3, 4 and 6: the practicals have only about 20
  minutes.
- Lesson 1: give the whole class the same task. The dropped-ruler reaction test shows random error best. The
  stubborn mistake here is "precise means correct", which the neutrino story is there to break.
- Lesson 4: more marks are lost to bad scales than to bad measuring. Have students write down what one big
  square is worth before they draw an axis.
- Lesson 3: use the same type of ball throughout, and settle first that the best absorber gives the lowest
  bounce.
- Lesson 5: have spare ramp data for anyone who missed Lesson 4.
- Lesson 6: cut templates beforehand (about 20 cm × 10 cm, cut down the middle from the top for the wings).
- Lessons 7–8: students may use only the equipment set out, which keeps their plans feasible.
