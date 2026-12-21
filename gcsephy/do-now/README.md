# Do Now starters

Lesson starters for AQA GCSE Physics (Higher): the teacher picks topics, and the board shows a random draw or
hand-picked questions, large enough to read from the back of the room. The page also makes flashcards and
printed worksheets, and shows required practical methods with jumbled steps to put in order. No build step.

| Path | Purpose |
| --- | --- |
| `index.html`, `do_now.css`, `do_now.js` | The page |
| `questions.csv` | The question bank, read on every load: edit it to change a question |
| `methods.csv` | The required practicals, one row each, with the steps in the correct order, one per line in `Steps` (the page jumbles them). `Note` is added to the answer |
| `images/` | Diagrams named in the `Image` column |
| `revision/` | Printed revision and method sheets made from the two CSVs; see [its README](revision/README.md) |
| `exam-stats/` | A deck on where the recall marks were in past papers; see [its README](exam-stats/README.md) |
| `review-changes.csv`, `review-target7.csv` | Records of why the original questions changed and why each Target 7 question was chosen. The page does not use them |

After editing either CSV, rebuild the sheets it feeds in `revision/`. The method sheets match diagrams to
steps by position, so redraw them if steps change.

## Question bank columns

| Column | Notes |
| --- | --- |
| `Number` | Stable ID, cited by the Prep sheets and the Electric Circuits test revision: never renumber or reuse one. Gaps are removed questions |
| `Unit` | AQA unit; sets the grouping and Paper 1 or 2. "Working scientifically" comes first and counts for both papers |
| `Topic` | Row order sets the order on the page. Separate Physics topics start with `(S) ` |
| `Course` | `Combined` or `Separate`, from the "(physics only)" markers in AQA 8463 version 1.1. Every topic is wholly one or the other. One exception to the markers: the transformer power equation (839) is `Combined`, because Trilogy 6.2.4.3 requires it at Higher tier |
| `Question`, `Answer` | Plain text; line breaks are kept. `[not]` in a question prints bold red: use it only where the negative is the point. Type numbers as Unicode superscripts and subscripts (`m/s²`, `R₁`), letters after an underscore (`V_p`, `R_total`), and nuclides as superscripts then subscripts (`⁴₂He`) |
| `Image` | A file name in `images/`, or empty |
| `Target` | `7` for a priority question; empty for one shown only under Target 9. Give a repeated question the same value in every topic |

Save the file as UTF-8 (in Excel, "CSV UTF-8 (Comma delimited)"), or symbols such as Ω are garbled. Questions
with the same wording and image count as one on the board.

## How the Target 7 questions were chosen

Target 7 is for students who would be overwhelmed by the whole bank: about 40% of it. Each topic's share
follows how often it earned recall (AO1) marks in the Higher papers counted in `exam-stats/marks.csv`
(November 2020 to June 2025): about half of an often-tested topic, a third of a middling one, a quarter of a
rarely tested one, and never fewer than two. Within a topic, facts those papers asked for directly come first,
then units, definitions that mark schemes expect and standard explanations. "State the equation" questions
stay in Target 9, because AQA provides the [equations sheet](../year10phy/unit01/README.md#equation-sheet).
Check the shares again when newer papers are counted.
