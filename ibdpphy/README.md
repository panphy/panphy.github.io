# IB DP Physics

Resources for the IB Diploma Programme Physics course (first assessment 2025), organized by syllabus topic and
updated for the September 2026 revision, which applies from first exams in 2028.

**Address:** <https://panphy.app/ibdpphy/>

The rules for pages and decks are in [`AGENTS.md`](AGENTS.md). This file says where things are and what else to
know before editing them.

## Files

| Path | Holds |
| --- | --- |
| `index.html` | The hub: one card per deck, by theme A to E, with a tab for its worksheets |
| `course-summary/` | One-page summary of the subject guide; its "Limits" say what each topic leaves out |
| `data-booklet/` | Annotated data booklet: constants, tables and diagrams in `booklet.js` |
| `assets/` | What those two pages share: `equations.js` (every equation, with its symbols explained) and `page.css` |
| `decks/<topic>/` | 24 teaching decks, one per topic from A.1 to E.5, with their own figures, models and images |
| `decks/assets/` | Shared by the decks: styles, slide engine, drawing helpers, notes, 3D models and controls |
| `worksheets/` | Printed practice worksheets and their pages; see its [README](worksheets/README.md) |
| `sw.js`, `sw-register.js` | The worker that offers a reload after an update |

The first lines of each script say what it does.

## Reference pages

- An equation is edited once, in `assets/equations.js`, for both pages. The booklet shows every topic; the course
  summary shows a topic's equations where it has `<div data-eqs="A.1 sl"></div>` (`hl` for the additional HL ones).
- Keep a row to one relation where you can. Rows wrap before each `=` and never scroll sideways, so a long chain or
  a "where" clause reads better as two rows.
- The pages follow the data booklet for first assessment 2028, version 1.0. When the IB revises the booklet or the
  guide, update the booklet page, its version line and the course summary together.
- Both documents are the IB's copyright: explain and summarize them, never reproduce their text.

## Higher level content

Terracotta (`--hl`, or `--hl-text` for text on paper) means higher level only. In a deck with no HL content, use it
for nothing.

| Where | Markup |
| --- | --- |
| An HL slide | `hl` class on its `<section>`, and a footer ending `, ADDITIONAL HL` (`, HL ONLY` in an HL-only topic) |
| Any other slide | A footer ending `, SL + HL` |
| One HL item on a mixed slide | `<span class="hl-tag">HL only</span>`; a summary card takes `class="term hl"` or `class="card hl"` |
| The hub | `class="card t-deck hl"` and `<span class="level hl">` |

## Editing a deck

A slide is a `<section class="slide">` in the deck's `index.html`, and anything revealed on a click has the class
`step`. Copy the markup of a similar slide. These parts are easy to get wrong:

- **Worked examples** open on the question alone, because teachers set them as class exercises. The first line of
  `.work` is `<span class="ask">`, which names every part asked. Only that, the given data (`.say`) and figures of
  given values show at first; every other line is a `.step`. If the working is too tall, use
  `<div class="work cols">` with two `<div class="col">`, not a second slide.
- **Rounded values** are carried forward exactly as shown, so recheck every later line after changing a number. Some
  numbers run through several slides: the oscillator in C.1's HL examples and the 173 MeV per fission in E.4.
- **Value and unit:** wrap typeset math and the plain-text unit after it in `<span class="equation-inline">`, so that
  the unit cannot wrap onto the next line.
- **Bullets:** a one-line bullet with a `\dfrac` takes the class `frac`, which keeps its dot level with the text.
- **Notes for students** go inside the slide as `<aside class="revision-note" hidden>`. Each point has a heading
  (`<h3 class="rn-head">`) and its explanation in `<p>`; call-outs go in `<div class="rn-side">`.
- **Signed changes:** a change is always final minus initial, so the energy released is −Δm c², where Δm is products
  minus reactants. Say so where a value is a magnitude instead, such as a Doppler shift or an induced emf.
- **Constants** are the data booklet's, with g = 9.8 m s⁻². Give any other constant on the slide.
- **English** is for international students: "tripled", not "trebled"; "zero", not "nought"; "four times the original
  force", not "four times larger"; no idioms. Fingers in hand rules are thumb, index finger and middle finger, never
  first or second.
- **After adding or removing slides,** update the slide count on the hub card, and the slide numbers in the deck's
  scripts, in `worksheets/list.js` and at the top of its files in `worksheets/sheets/`.
- **After changing a deck's CSS or JS,** change the `?v=` on its links, in every deck if the file is shared.

## Settled choices, by deck

These differ from the guide or the data booklet on purpose, or keep a deck within the guide. Do not "correct" them.

- **A.1:** v² − u² = 2as and "terminal velocity", where the IB has v² = u² + 2as and "terminal speed".
- **A.2:** only calculations on two-dimensional collisions are HL.
- **A.4:** rolling without slipping only, and every moment of inertia that is needed is given.
- **A.5:** time dilation is derived once, from the light clock, on a slide labeled as not required in exams.
- **B.2:** emissivity is ϵ (`\epsilon`) and albedo α, though the guide gives them no symbols.
- **B.4:** ΔU = Q − W, where the booklet has Q = ΔU + W. The processes through one state have no arrowheads, because
  each can go either way.
- **C.4:** "first harmonic", never "fundamental" or "overtone"; displacement nodes only, and no end corrections.
- **C.5:** the source and the observer never both move. Observed and source frequency are f_o and f_s.
- **D.1:** circular orbits only, resultant fields only on the line joining two bodies, and drag in words.
- **D.3:** the left-hand rule is "FBI": thumb F, index finger B, middle finger I.
- **D.4:** self-induction is in words only, and its slide is flagged for exams in 2027 only.
- **E.3:** SL slides use whole numbers of half-lives; the exponential law is HL.
- **E.5:** L☉ = 3.85 × 10²⁶ W, given on the slide. The stars of the HR diagram are generated, not real data.

## Figures

`<div class="fig" data-fig="name">` is drawn by the function of that name. The figures of A.1, A.2, E.1 and E.2 are in
`decks/assets/figures.js`; the other decks, and A.2's circular motion, have a `figures.js` of their own.

- Start every new name with the topic (`d1-…`). All figures share one list, and a repeated name silently replaces
  the earlier figure.
- Labels shrink with their figure. A panel is about 550 to 800 px wide and 540 px high, so keep the `viewBox` near
  800 × 500 and look at the figure on its slide.
- A moving figure is drawn twice, `twoState(still, mover)`: thumbnails, print and reduced motion show the still one.
- On a content slide a moving figure gets Play/Pause and Reset unless told otherwise: `data-controls="off"` keeps its
  steps on clicks and its loops running, `data-controls="run"` shows its steps at once, `data-start-on-click` starts
  its loops on a click, and `data-once` plays a looping run once.
- Lesson maps never move: give each of their figures `data-still`. `data-plain` leaves the labels off a small copy.
- Draw each force where it acts, never on a point standing for a body. Field lines run unbroken to the mass, charge or
  pole with the arrowhead part of the way along; an arrowhead at the tip is only for a vector at a point.
- A nucleus drawn nucleon by nucleon has exactly the numbers in its label.
- A.2's collisions take their numbers from `COLLISIONS`, and its falling sphere moves by keyframes in `deck.css` that
  match the graph in `figures.js`: change both together. In C.5, change a speed and its label together.
- A Three.js model covers a flat figure, which stays for print, reduced motion and a failed load, so keep both right.

## Story slides

Give a deck story slides wherever a suitable story and a freely licensed picture exist: a short piece of history tied
to the physics around it, as a `class="slide history"` slide with the "Background story: not assessed" label, pictures
in the deck's `images/` folder, and a credit linking to the source. Change a picture and its credit together.

Check every date and number against a named source, and record it in
[`decks/STORY-SOURCES.md`](decks/STORY-SOURCES.md). The usual ones are the English Wikipedia article on the subject,
Wikimedia Commons for pictures and nobelprize.org for laureates. These slides differ from them on purpose, so do not
"correct" them:

- **A.1, Apollo 15:** no mass for the feather, because NASA's own page doubts the mission report's value.
- **A.2, Goddard:** Commons dates the photograph 8 March 1926, before the flight, so its caption says only March.
- **B.2, Keeling:** about 316 ppm in March 1958 is NOAA's monthly mean; Wikipedia gives 313.
- **C.3, Fraunhofer:** died of tuberculosis, from the Fraunhofer-Gesellschaft; Wikipedia gives metal vapor poisoning.
- **C.4, Chladni:** showed Napoleon his plates in February 1809, from the Deutsche Biographie.
- **E.4, Onkalo:** the depth of about 450 m and the canisters are from Posiva, the operator.

Some of E.1's and E.3's figures, slides and photographs were copied from the GCSE deck `atoms-and-radiation`, and the
GCSE decks copied photographs from E.4. A change to one does not reach the others.
