# Atoms and Nuclear Radiation (Year 10, unit 3)

Ten 50-minute lessons for AQA GCSE Physics 4.4.1–4.4.2 and Combined Science: Trilogy 6.4.1–6.4.2: a workbook
in four parts, a Unit review, five Preps and a [teaching deck](../../decks/atoms-and-nuclear-radiation/).

This unit is a copy of the Year 11 unit (`../../year11phy/unit01/`) for the new Year 10 sequence. They differ
only in the year labels and accent, and share no files, so this one keeps working when the Year 11 unit is
removed after its 2027 exams. Until then, change both when a fix applies to both.

| # | Lesson | Deck slides | Spec (Physics; Combined) |
| ---: | --- | --- | --- |
| 1 | Inside the atom | 3–6 | 4.4.1.1–2; 6.4.1.1–2 |
| 2 | Isotopes and ions | 7–8 | 4.4.1.2; 6.4.1.2 |
| 3 | From plum pudding to the nucleus | 9–17 | 4.4.1.3; 6.4.1.3 |
| 4 | Energy levels and the nucleus | 18–26 | 4.4.1.1–3; 6.4.1.1–3 |
| 5 | Radioactive decay (Nuclear Decay sim) | 27–31 | 4.4.2.1; 6.4.2.1 |
| 6 | Nuclear equations | 29–32 | 4.4.2.2; 6.4.2.2 |
| 7 | Properties and uses of radiation | 33–35 | 4.4.2.1; 6.4.2.1 |
| 8 | Half-life and random decay (half-life lab) | 36–38 | 4.4.2.3; 6.4.2.3 |
| 9 | Half-life calculations (with net decline) | 37 | 4.4.2.3; 6.4.2.3 |
| 10 | Contamination and irradiation | 39–43 | 4.4.2.4; 6.4.2.4 |

The parts are Lessons 1–2, 3–4, 5–7 and 8–10. Physics-only content (4.4.3–4.4.4: background radiation, medical
uses, fission and fusion) is the last section of the Unit review and deck slides 44–61, after the Key words
slides.

## Files

| Path | Use |
| --- | --- |
| `index.html` | Student hub |
| `workbook.html`, `build-pdfs.sh`, `pdf/` | The workbook, its build and the PDFs; see [the shared renderer](../../assets/workbook/README.md) |
| `assets/content/lessons-1-5.js`, `lessons-6-10.js` | The lessons |
| `assets/content/reference.js` | The toolkit, key words and the question bank for the Unit review |
| `assets/content/review-sections.js` | The Unit review, identical in both copies of the unit |
| `assets/content/helpers.js`, `assets/book.js` | Nuclide notation and diagrams; the unit's settings |
| `assets/figures-print.css` | The deck's figure styles for print; keep in step with the deck's `deck.css` |
| `prep/` | Preps, one after every second lesson; see [the Prep README](../../assets/prep/README.md) |

Diagrams come from the deck's `figures.js`: rebuild the PDFs after changing one that the workbook uses.
`sh build-pdfs.sh` builds everything; name booklets to build only those (`p1 p3 review`). The Unit review
should stay at 17 pages.

When a deck slide is added or removed, update the table above and the `slide` numbers in the lesson files and
`reference.js`, then rebuild.

## Story slides and history dates

The facts on slides 51 and 54–56 follow E.4 in
[the IB story sources](../../../ibdpphy/decks/STORY-SOURCES.md). Dates in the
deck, the booklets, the [Atomic Models sim](../../../simulations/atomic_models.html) and the
[IB E.1 deck](../../../ibdpphy/decks/e1-structure-of-the-atom/) follow the laureates' biographical pages on
nobelprize.org: check any new date there, and keep all four in step.

| Date | What it marks | Nobel page |
| --- | --- | --- |
| 1897 | Thomson announces the electron: the discovery, not the model | [Thomson](https://www.nobelprize.org/prizes/physics/1906/thomson/biographical/) |
| 1904 | Plum pudding model: Thomson's Yale lectures | Thomson |
| 1911 | Nuclear model, dated by Rutherford's paper; the Nobel page dates the idea to 1910 | [Rutherford](https://www.nobelprize.org/prizes/chemistry/1908/rutherford/biographical/) |
| 1913 | Bohr model | [Bohr](https://www.nobelprize.org/prizes/physics/1922/bohr/biographical/) |
| 1919 | Protons: Rutherford knocks them out of nitrogen nuclei | Rutherford, [Chadwick](https://www.nobelprize.org/prizes/physics/1935/chadwick/biographical/) |
| 1926 | Electron cloud (sim only): Schrödinger's wave equation | [Schrödinger](https://www.nobelprize.org/prizes/physics/1933/schrodinger/biographical/) |
| 1932 | Chadwick proves the neutron exists (Nobel Prize 1935) | Chadwick |

Two dates come from elsewhere: Geiger and Marsden's 1909 scattering result, and "from 1898" for the Curies'
polonium and radium.
