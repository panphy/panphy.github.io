# PanPhyCircuits

A circuit builder and simulator. Entry point: `sandboxes/panphycircuits.html`. What each tool does is in the
manual (`manual.html`). This file is for whoever changes the code: how it fits together and what to watch for.
Why a function works as it does is in the comment above it.

## How it fits together

Classic scripts on the global `PPC`, no build step.

- **One circuit, two views.** The document holds one electrical circuit. The realistic and circuit-diagram
  views each keep their own positions, rotations and wire bends. A wire names the two terminals it joins, so a
  connection never depends on where things are drawn.
- **The solver** finds the steady state after every edit. Time advances only when something needs it
  (`app.needsTime`). While paused or just edited, capacitors, inductors, lamps and motors hold their stored
  state (`method: 'hold'`).
- **The automatic step** starts at 1/100 of the shortest RC or L/R time after every edit. The run loop
  (`sim.advance`) doubles it while every stored p.d. and current stays smooth, and shortens it when something
  switches. `sim.step` alone keeps the step it is given.
- **Networks** that share no connection are solved separately, so a p.d. between them is undefined. So is the
  current around a loop of ideal parts with no net EMF. Undefined values are reported, never made up.
- **Tidy up** (`layout.tidy`) works on one view and never changes a connection. It draws series and parallel
  circuits the textbook way (`layoutSeriesParallel`), arranged as they were drawn if that is close
  (`layoutAsDrawn`), two transistors between two rails (`layoutPair`), logic circuits left to right
  (`layoutLogic`), and anything else by search. Any other rough drawing except a logic circuit is lined up where
  it stands if that is enough (`lineUp`). Separate circuits are tidied one at a time, and loose ends are laid out as if joined up
  (`completeCircuit`). It never keeps a result worse than the original.
- **Files** (`.ppcir`) are JSON with `format: "panphy-circuits"`. They hold the circuit, not the live state.

| File | Holds |
| --- | --- |
| `js/units.js` | SI formatting and parsing; oscilloscope scales |
| `js/registry.js` | Component types: terminals, properties, electrical models, readings, help text |
| `js/circuit.js` | The document: components, wires, nets, import validation |
| `js/solver.js` | The circuit solver and the fixed-step simulation |
| `js/art-common.js`, `art-realistic.js`, `art-schematic.js` | Artwork and terminal positions for each view |
| `js/layout.js` | Wire routing, junctions, syncing the views, Tidy up |
| `js/render.js`, `editor.js`, `ui.js`, `graph.js` | Drawing, pointer and keyboard input, panels, the graph |
| `js/audio.js` | Loudspeaker tones |
| `js/app.js` | State, undo, the run loop, autosave, files |
| `examples/` | Example circuits as `.ppcir` files; `index.json` lists them in menu order with their text |

## When you change something

- **A component:** define it in `registry.js`, then add its artwork (`bounds`, `terms`, `draw`) to both art
  files, with the same terminal ids in all three. A part that stores a state of its own, such as a lamp's
  temperature, declares `dynamic: { init, dt, update }`.
- **An example:** save it from the app into `examples/` with both views laid out, and add it to `index.json`.
  In the bridge rectifier, the scope's CH2 stays unused: the ac input and the output share no reference terminal.
- **Any new file,** examples and manual images included, goes in `ASSETS_TO_CACHE` in `sw.js` and in the app's
  offline requirements in `index.html`. Then bump `BUILD_ID`.
- **A model:** the Physics topics in the manual's Reference state each model's assumptions and what it leaves
  out. Keep them in step with `registry.js` and `solver.js`.
- **A property that changes only the display or sound** goes through `app.displayPropChanged`, which keeps scope
  traces and meter averages. `app.electricalChanged` clears them.
- **Tidy up:** parallel branches must come out symmetric, however the circuit was wired, and a second click must
  change nothing. Look at the result in both views; `tidiesCleanly` in `tests/model.test.cjs` checks the rest.
- **Live text** (times, readings, counts) sits in fixed-width boxes so that nothing shifts as it changes.
- **Yellow** is kept for the current animation, so it is not a wire color. Old yellow wires turn purple on import.
- **The graph's range selector** is `/assets/graph-range.js`, shared with PanPhyMech.
- **The interface:** retake the manual's screenshots ([`manual/README.md`](manual/README.md)).

## Tests

```sh
node --test sandboxes/panphycircuits/tests/*.test.cjs
```

The solver is checked against hand calculations, and every example is loaded.
