# Prep sheets: shared renderer

Prep is the school's word for homework. Each unit has one A4 sheet for every two lessons (Year 9 Energy: one a
week), out of 10 so that it is quick to mark: up to three 1-mark questions on earlier learning from the
[Do Now bank](../../do-now/questions.csv), then short questions on the latest lessons. The answer edition has
the same layout and shows each bank question's number (`DN 852`). The unit's hub links the sheets only; the
answer editions are for teachers and are linked nowhere, though they are public at their addresses.

| File | Use |
| --- | --- |
| `prep.js` | Builds the sheets from a unit's `prep/content.js`; its header lists the fields and inline marks |
| `prep.css` | A4 print styles |
| `graph.js` | Graph paper (`PrepGraph`) and tables (`PrepTable`) |
| `build-pdfs.sh` | Prints the sheets and answer editions of the named units to `<unit>/prep/pdf/` |

Preview at `<unit>/prep/prep.html` (`?n=2` for one sheet, `&answers` for its answers). A sheet that overflows
its page gets a red outline, and the console warns when one is not out of 10.

To rebuild, serve the repository root (`python3 -m http.server 8000`), then from the root:

```sh
sh gcsephy/assets/prep/build-pdfs.sh gcsephy/year9phy/unit01   # any unit folders; ONLY=2 for one sheet
```

The Year 9 Energy and Particle Model sheets use MathJax from a CDN, so they need a network connection. Check
that each PDF is one page. After renaming a sheet or changing its title or lessons, update its card in the
unit's hub.
