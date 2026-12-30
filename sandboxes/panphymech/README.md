# PanPhyMech

A 2D mechanics sandbox. Entry point: `sandboxes/panphymech.html`. What each tool does is in the manual
(`manual.html`). This file is for whoever changes the code: how it fits together and what to watch for. Why a
function works as it does is in the comment above it.

## How it fits together

Classic scripts on the global `PPM`, no build step. SI units, y upward, with the floor's surface at y = 0.

- **The scene** is the setup at t = 0. Play builds a [Planck.js](https://github.com/piqnt/planck.js) (Box2D)
  world from it, and Reset rebuilds that world.
- **Two kinds of edit,** both with undo. `app.edit` changes the setup (position, size, connections), and after
  time has run it makes the current state the new start. `app.editParam` changes a parameter (mass, friction,
  spring, motor, gravity) while the run goes on.
- **Forces of our own.** Springs, quadratic drag and joined connectors are applied before each step. The
  pulley, gear and free-motor joints replace Planck's solver steps with their own.
- **Merged and cut shapes** keep their outline (`paths`), which is split into convex pieces for Box2D.
- **Files** (`.ppmech`) are JSON with `format: "panphy-mech"`, now version 2 (joined connectors). Older files
  name no drag model: `worldDragModel` and `objectDragModel` work it out from their coefficients.

| File | Holds |
| --- | --- |
| `js/scene.js` | The document: objects, connectors, gears, pulleys, geometry, file validation |
| `js/shapes.js` | Merge, Subtract and the split into convex pieces |
| `js/physics.js` | The Planck world, forces, readings and energies |
| `js/render.js`, `js/svg.js` | Drawing on the canvas, and the same drawing as SVG for exports |
| `js/editor.js` | Placing, connecting, moving, snapping, grabbing, panning and zooming |
| `js/graph.js` | The sample recorder, the time graph, CSV and PanPhyPlot export |
| `js/ui.js`, `js/app.js` | Panels and menus; state, run loop, undo, autosave, files, shortcuts |
| `js/vendor/` | Libraries, with their licenses |
| `examples/` | Example scenes as `.ppmech` files; `index.json` lists them in menu order with their text (`plain` is the version without math), what to graph (`track`), the view and, for one too quick to follow, the `speed` it opens at |

## When you change something

- **An example:** save it from the app into `examples/` and add it to `index.json`. The tests then run it too.
- **Any new file,** examples and manual images included, goes in `ASSETS_TO_CACHE` in `sw.js` and in the app's
  offline requirements in `index.html`. Then bump `BUILD_ID`.
- **`linearSlop`:** leave it alone. With a smaller value, perfectly elastic bounces lose height.
- **Forces before Play:** they come from a copy of the scene run for a moment in tiny steps (`sim.settle`). Read them
  through `forcesOn` or `readLink`, never from the scene's own contacts and joints, which have not been solved yet.
- **Energy:** each step leaves joined parts moving slightly against their joint, and Planck deletes that
  speed. `keepLineSpeeds` (ideal rods and ropes), `keepSwingSpeeds` (hinges, glue, solid rods),
  `keepPulleySpeeds` and `keepRopeSpeeds` give it back. Gears and running motors still lose energy slowly.
- **Solid ropes:** Planck does not solve their pins one by one; the pins of ropes that share objects are
  solved together, exactly, in one banded solve (`jointRows`). See "Solid ropes" in `js/physics.js`.
- **Ball impacts:** Planck solves all contacts of a step together, which spreads momentum along a row of touching
  balls. So `sim.step` splits a step where two balls meet and passes the impact on pair by pair (see "Ball impacts"
  in `js/physics.js`). Read joint forces with `jointForce` and its neighbors, which count every part of a split step.
- **Crushable objects** (`crushable`, `crushForce` on a body) are rigid until a
  contact force reaches the crush force, which then stays constant while the dent grows. `js/physics.js` patches
  Planck's contact solver for them and cuts each dent from the outline during the run (see "Crushing"). An
  edit during a run stores them as the body's `dents`; its own shape stays, as mass and size go by it. Code that needs
  the shape as it looks uses `S.drawn(b, app.poseOf(b))`. With one in the scene, steps are 1 ms or shorter and every
  1 ms is recorded. The contact force graph is the rate of the recorded impulse, so its area stays right when a long
  run drops samples.
- **Overstretchable springs** (`overstretch`, `elasticLimit`, `breakForce` on a spring) give way before each step, in
  `overstretch` in `js/physics.js`: past the limit the slope is k/5 and four fifths of the extra stretch are permanent. The limits go
  by the elastic pull, without damping. The simulation keeps what has happened to each spring (`sim.wornOf`); an edit
  during a run stores it as the spring's `worn`. Code that needs a spring's length uses `S.naturalLength(l, app.poseOf)`,
  not `rest`.
- **Joined connectors** are pairs only. The point where they join is worked out, never simulated, so it has no
  mass and two joined springs have no damping.
- **A ball** is a disk by default (I = ½mr²), so it rolls at ⅔ g sin θ, not a sphere's 5/7.
- **Exports** (PNG, SVG, PanPhyMD) leave out selection, handles and other editing cues (`clean` and
  `r.exporting` in `render.js`).
- **The Terminal velocity example** uses a restitution of 0.26 so that the rebound trail stays behind the ball.
- **The graph's range selector** is `/assets/graph-range.js`, shared with PanPhyCircuits.
- **The interface:** retake the manual's screenshots ([`manual/README.md`](manual/README.md)).

## Tests

```sh
node --test sandboxes/panphymech/tests/*.test.cjs
```

The physics is checked against textbook results, and every example is run.

## Third-party licenses

The libraries in `js/vendor/` keep their own licenses:

| Library | License |
| --- | --- |
| [Planck.js](https://github.com/piqnt/planck.js) 1.5.0 | MIT (`planck-LICENSE.txt`) |
| [polygon-clipping](https://github.com/mfogel/polygon-clipping) 0.15.7 | MIT (`polygon-clipping-LICENSE.txt`) |
| [earcut](https://github.com/mapbox/earcut) 3.2.4 | ISC (`earcut-LICENSE.txt`) |
