# Exam statistics deck

A deck showing where the recall (AO1) marks were in AQA GCSE Physics (8463) and Combined Science: Trilogy
(8464) Higher papers since November 2020, linked from the Do Now top bar. `?course=physics` (the default) and
`?course=trilogy` each count their own papers; only the repeated-facts slides use both. Every slide is drawn
from the CSV files, so updating them updates the deck. No wording from a paper is stored.

| File | Purpose |
| --- | --- |
| `index.html`, `deck.css`, `deck.js` | The deck, on the shared teaching-deck layout in the Do Now colours |
| `marks.csv` | One row per question part, as the mark scheme prints it |
| `corrections.csv` | Parts whose printed reference is not used: `Sections` replaces it, `Status` `Discounted` marks a question AQA discounted (still counted, with a footnote) and `Reason` says why |
| `sections.csv` | The unit and topic of each specification section; a reference uses the longest `Section` it starts with |
| `facts.csv` | Facts asked as recall in two or more series, one row for each time, written by hand |
| `practicals.csv` | Required practical numbers and names, 1–10 in Physics and 14–21 in Trilogy |
| `add-paper.py`, `audit-prompt.py` | Add a paper to `marks.csv`; print the prompt for an independent audit |
| `audits/` | A short record of each audit |

## `marks.csv` columns

| Column | Notes |
| --- | --- |
| `Series` | `YYYY-06` or `YYYY-11`. The November 2020 and 2021 papers are printed with June dates but recorded as November |
| `Paper`, `Part` | `8463/1H`, `8463/2H`, `8464/P/1H` or `8464/P/2H`; the part as `03.2` |
| `Marks` | From the question paper |
| `Recall` | The share of the part's printed objective labels that are AO1, as marks: a 5-mark part labelled AO2 four times and AO1 once has `1`. An estimate for an answer marked in levels. `0` for an equation part, because the equations sheet is now provided |
| `Equation`, `Levels` | `1` for a part that asks for an equation to be written or chosen; `1` for an answer marked in levels |
| `Sections` | Specification references, separated by `;`. Trilogy references (6.x) are renumbered to Physics (4.x) |
| `Practicals` | Required practical numbers, separated by `;` |

## Adding a year

Papers become public about a year after the exam; teachers can get them earlier from Centre Services. Never
add the PDFs to the repository. Count Higher tier only.

1. For each of the four papers, run `python3 add-paper.py 2026-06 8463/1H question-paper.pdf mark-scheme.pdf`
   (needs macOS or `pdftotext`).
2. Act on each `CHECK` line: marks must add up to 100 (Physics) or 70 (Trilogy), and a part it could not read
   is typed in by hand.
3. Add a row to `facts.csv` for each recall question on a fact already there, and start a new fact once it has
   been asked in two series. Every row must point at a part with recall marks.
4. If a printed reference is plainly wrong, or the examiner report says a question was discounted, add a row
   to `corrections.csv`; never change `marks.csv`.
5. Look through both views of the deck, then commit and push.
6. Have the figures audited (below), then review the `Target` column of `../questions.csv` against them, as in
   [the Do Now README](../README.md#how-the-target-7-questions-were-chosen).

## Independent audit

The figures are counted by one AI model, so a different one checks them before they are relied on.

1. After pushing, run `python3 audit-prompt.py > prompt.txt` and give the prompt to a model that can browse
   the web and run code.
2. Check that its report says which files and papers it read, and that its row counts match.
3. Test each finding against the data and the papers before acting on it: an auditor can be wrong too.
4. Add a record to `audits/` like the existing one.
