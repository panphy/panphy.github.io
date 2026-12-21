# Energy: Stores and Transfers (Year 9, unit 2)

Nine lessons of AQA GCSE energy: a workbook in three parts, a Unit review, Revision exercises, nine lesson
plans, five Preps and a [teaching deck](../../decks/energy-stores-and-transfers/).

## Scope

AQA Physics 8463 (Combined Science 8464 in the same order under section 6): 4.1.1.1 stores and systems;
4.1.1.2 kinetic, gravitational and elastic energy; 4.1.1.4 power, as P = E ÷ t only; 4.1.2.1 conservation,
dissipation and insulation; 4.1.2.2 efficiency; and 4.5.3 Hooke's law, only to give k for Eₑ = ½ k e².

- **Left out:** specific heat capacity (Year 10 Particle Model), work done and weight (Forces), energy
  resources and required-practical write-ups.
- **Rearranging without square roots only:** h or m from Eₚ; k or e from F = k e; E or t from power; useful
  output or total input from efficiency. Never v or m from Eₖ, nor e from Eₑ.
- **No W = m g:** g = 9.8 N/kg is "each kilogram is pulled down with 9.8 N". The bench rule "each 100 g pulls
  down with about 1 N" is for the spring practical only.
- **Sankey diagrams** are not in the specification, but are used to picture efficiency.
- **Triple only:** the cooling cups practical (Lesson 8), and nothing else.

| # | Lesson | Week | Practical |
| ---: | --- | ---: | --- |
| 1 | Energy stores and systems | 1 | Optional energy circus |
| 2 | The kinetic store | 1 | Trolley over 1.00 m |
| 3 | The gravitational potential store | 2 | Lift it (activity) |
| 4 | Stretching springs | 2 | Force and extension, plotted both ways round |
| 5 | The elastic potential store | 3 | Energy of their own spring |
| 6 | Conservation of energy | 3 | Pendulum heights (no fast timing) |
| 7 | Power | 4 | Stair climb; everyone uses 50 kg |
| 8 | Wasted energy | 4 | Cooling cups; Eco House |
| 9 | Efficiency | 5 | Bouncing ball, from input and rebound energies |

The second lesson of week 5 is for revision, and the end-of-unit test is planned for week 6. The workbook's
parts are Lessons 1–3, 4–6 and 7–9.

## Files

| Path | Use |
| --- | --- |
| `index.html` | Student hub |
| `workbook.html`, `build-pdfs.sh`, `pdf/` | The workbook, its build and the PDFs; see [the shared renderer](../../assets/workbook/README.md) |
| `assets/lessons-a.js`, `-b.js`, `-c.js` | Lessons 1–2, 3–5 and 6–9 |
| `assets/content.js`, `assets/book.js` | The equation toolkit and key words; the unit's settings |
| `assets/review-sections.js`, `review.js` | The Unit review, and the question bank that it draws on |
| `assets/revision.js` | The Revision exercises. Their questions and numbers appear nowhere else in the unit |
| `assets/figures.js`, `figures.css` | Line drawings, shared with the deck |
| `prep/` | Preps, one a week; Prep 5 follows Lesson 9. See [the Prep README](../../assets/prep/README.md) |
| `lesson-plans/` | Lesson plans and their Markdown source; see [its README](lesson-plans/README.md) |

`sh build-pdfs.sh` builds everything, `ONLY_PART=2` one part, `ONLY_REVIEW=1` the review and `ONLY_REVISION=1`
the Revision exercises with their 2-up copy (needs `pdfjam`). MathJax needs a network connection.

## Sources of the deck's stories

20 mph default from 17 September 2023: gov.wales, ITV Wales. Hooke's anagram, 1676: MacTutor, Wikipedia.
Joule, 1845: the ChemTeam transcription of "On the Mechanical Equivalent of Heat". Horsepower (about 746 W)
and the watt, named in 1882: Live Science. Sankey's diagram, 1898: Wikipedia, Grace's Guide (Minutes of
Proceedings of the Institution of Civil Engineers, vol. 134).
