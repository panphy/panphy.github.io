# GCSE Physics teaching decks

Six browser presentations, linked from the GCSE hub. The rules for slides (type sizes, contrast, maths, worked
examples, eyebrows, animation, `triple`) are in [`../AGENTS.md`](../AGENTS.md); this page covers the files and
what those rules leave out.

| Deck | Year | Slides | Workbook |
| --- | ---: | ---: | --- |
| `work-like-a-physicist/` | 9 | 61 | `../year9phy/unit01/` |
| `energy-stores-and-transfers/` | 9 | 78 | `../year9phy/unit02/` |
| `electric-circuits/` | 10 | 67 | `../year10phy/unit01/` |
| `particle-model/` | 10 | 53 | `../year10phy/unit02/` |
| `atoms-and-nuclear-radiation/` | 10 | 61 | `../year10phy/unit03/` |
| `atoms-and-radiation/` | 11 | 61 | `../year11phy/unit01/` |

The two atoms decks are independent copies, so change both when a fix applies to both. The Year 11 unit goes
after its 2027 exams: delete `atoms-and-radiation/`, `../year11phy/unit01/` and the Year 11 card in
`../index.html`, and leave the shared stylesheets as they are.

## Files

Serve the repository root and open a deck's `index.html`. It holds the slides and revision notes; `figures.js`
draws the diagrams, mostly with the unit workbook's own drawing code (the atoms workbooks draw from the deck).
There is no build step.

| File in `assets/` | Use |
| --- | --- |
| `companion-deck.css`, `.js` | Layout and viewer for the four decks with `companion-deck` on `<html>`, and for the Do Now exam statistics deck |
| `teaching-deck.css`, `.js` | Shared style, year colours, themes; year badges and the Triple flag. The atoms decks (`deck-atoms`) have their own `deck.css` and `deck.js` as well |
| `readable.css` | Type sizes for a large room, loaded last. It enlarges the workbook drawings' labels on slides only |
| `deck-math.js` | MathJax set-up and typeset diagram labels (`window.DeckSvgTex`) |
| `deck-notes.css`, `.js` | The Note panel |

- Names are year-neutral: `data-year` on `<html>` sets the accent and badge, so a unit can change year by
  changing its labels only.
- Links to the shared files carry a version (`?v=`). Cloudflare keeps stylesheets and scripts for hours but
  not pages, so when a page needs a matching change to a shared file, give every deck's link to it a new
  version.
- Workbooks (`slide` fields), lesson plans and unit READMEs cite slide numbers. After adding or removing a
  slide, update them and rebuild their PDFs.

## Writing slides

- **Notes:** each point opens with its question or heading, `<h3 class="rn-head">`, then the explanation in
  `<p>`. Call-outs go in `<div class="rn-side">` as `trap`, `tip`, `more` or `spec` paragraphs.
- **Equations on one line:** put an equation made of several pieces (text and maths, or a word equation) in
  `<span class="equation-inline">`. Do the same for a typeset quantity and the plain unit after it: a
  non-breaking space alone can still wrap after MathJax.
- **Specification references:** slide 2 and each part divider list what the part teaches for both courses in
  `<p class="spec-ref">`; physics-only parts say "Not in Combined", and Work Like a Physicist cites the
  Working scientifically statements. Check them against the AQA specification, and update them when content
  moves.
- **Physics only:** a whole physics-only topic is its own `triple` part after the Key words slide, so that
  Combined classes stop there and the slide numbers cited elsewhere do not move.
- **Beyond both specifications:** no label on the slide. Its note has a `<p class="spec">` that quotes what
  AQA requires, with both references. Higher-tier content is not marked either.
- **Pictures:** each has a credit linking to its source; change the two together, and use only public domain
  or Creative Commons images that allow reuse. Check the facts and dates on a news or story slide against a
  named source. Prompts for generated illustrations are in the `.md` files beside them.

## Chadwick photograph

`chadwick.jpg` in both atoms decks is from Los Alamos National Laboratory, which asks for this notice to
accompany copies: "Unless otherwise indicated, this information has been authored by an employee or employees
of the Los Alamos National Security, LLC (LANS), operator of the Los Alamos National Laboratory under Contract
No. DE-AC52-06NA25396 with the U.S. Department of Energy. The U.S. Government has rights to use, reproduce,
and distribute this information. The public may copy and use this information without charge, provided that
this Notice and any statement of authorship are reproduced on all copies. Neither the Government nor LANS
makes any warranty, express or implied, or assumes any liability or responsibility for the use of this
information."
