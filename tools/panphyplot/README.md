# PanPhyPlot

A graphing and curve-fitting workspace built on sheets of columns. Entry point: `tools/panphyplot.html`. What
each tool does is in the manual (`manual.html`), and formula syntax is in `math_ref.html`. This file is for
whoever changes the code: how it fits together and what to watch for. Why a function works as it does is in the
comment above it.

## How it fits together

Classic scripts that share globals, no build step.

- **A sheet** is a scatter graph or a bar chart. In a scatter sheet each column has a role, and a Y column plots
  against the nearest X column to its left. In a bar sheet each column is a bar and its rows are repeat
  readings.
- **Fits** belong to a Y column and are keyed `<sheet id>:<Y column id>`. A fit is marked outdated when its data
  changes.
- **Heavy fits** run in a worker (`js/fit-worker.js`) that uses the same numerical core as the page.
- **The workspace** is saved in this browser and shared by every tab. A tab stops saving when another tab saves.
- **Project files** (`.ppplot`) are versioned JSON. They hold data and settings only, and are checked before they
  replace anything.

| File | Holds |
| --- | --- |
| `js/model.js`, `js/stats.js` | Columns, formulas, CSV, bars; statistics. Pure functions |
| `js/state.js`, `js/project.js`, `js/legacy-import.js` | Saved state, project files, data from the original app |
| `js/fit-core.js`, `js/fit-worker.js`, `js/fitting.js` | Numerical core, worker, fits and their uncertainties |
| `js/plot.js` | Graphs, color swatches, publication downloads |
| `js/ui.js`, `js/dialogs.js`, `js/copy.js`, `js/panes.js` | Table and menus, dialogs, copying, pane dividers |
| `js/tour.js` | The guided tour at `?tour=columns`, on practice data that is never saved |
| `css/theme.css` | Tokens added to `/assets/design.css`; the app, the manual and the formula reference use them |

## When you change something

- **`fit-core.js`** must stay identical to `misc/panphyplotog/js/fit-core.js` (a test checks). PanPhyPlotOG, the
  introductory app, also has its own copies of math.js, `math_ref.html` and `tour.css`: carry a fix across
  by hand.
- **Storage keys** all begin `panphyplot-neo-`. Renaming one loses people's work. `panphyplot-state-v2` belongs
  to the original app and is only ever read.
- **The `neo-` prefix** in ids and class names is a leftover name. Leave it.
- **Colors** are saved as swatch names, never hex values; `SWATCHES` in `js/plot.js` gives each its light, dark
  and print color.
- **Data from other apps** arrives as `panphyplot.html#import=<JSON>` (PanPhyTrack, PanPhyMech, PanPhyCircuits).
  A change to that format means changing `importLinkedData` in `js/ui.js` and all three senders.
- **Layout widths:** three panes from 1280px, two columns from 1000px, one below that. The same widths are in
  `css/panphyplot.css`, `js/panes.js` and `TOUR_NARROW_WIDTH` in `js/tour.js`.
- **The manual** has a Scatter and a Bar guide. Content marked `data-mode` shows in its own guide only; the rest
  shows in both. Retake the screenshots when the interface changes ([`manual/README.md`](manual/README.md)).
- **Any new file** goes in `ASSETS_TO_CACHE` in `sw.js` and in the app's offline requirements in `index.html`.
  Then bump `BUILD_ID`.

## Tests

```sh
node --test tools/panphyplot/tests/*.test.cjs misc/panphyplotog/tests/regression.test.cjs
```

## Third-party licenses

`js/vendor/math.min.js` is [math.js](https://mathjs.org) 11.5.0. Its license, and those of the libraries bundled
in it, are in `js/vendor/math-LICENSE.txt`.
