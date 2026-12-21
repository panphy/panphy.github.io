# Virtual Ripple Tank

Interference, refraction and diffraction of water waves in a 16 cm × 16 cm tank. Entry point:
`simulations/ripple_tank.html`. This file explains what the model does and leaves out, and what to watch for
when changing it.

## The model

The water's height is a linear wave: disturbances add, and the speed does not depend on frequency or amplitude,
so λ = v/f. Lengths are in cm, times in s and speeds in cm/s. Each tab uses its own model:

| Tab | Model |
| --- | --- |
| Interference | The sum of two circular waves, from a formula |
| Refraction | Plane waves matched in phase along a straight boundary (Snell's law), from a formula |
| Diffraction | The wave equation solved step by step on the graphics card, around solid barriers |

The first two fill the tank at once. Diffraction starts from still water, and its pattern comes from the solver:
no spreading arcs are drawn in advance.

## What is approximate

- **Interference:** amplitude falls as 1/√(1 + r/r₀) with r₀ = 1 cm, so it stays finite at the source. The
  nodal and antinodal lines show phase only: with unequal amplitudes the waves do not cancel fully on a nodal
  line. The lines are hidden when the frequencies differ, because the pattern then moves.
- **Refraction:** shallow and deep water are just two speeds. Below the critical angle there is no partial
  reflection and the amplitude does not change. Beyond it, the reflected wave has the full amplitude with a
  simplified phase.
- **Diffraction:** the 256 × 256 grid needs a wavelength of at least 0.8 cm (about 13 cells), so the frequency is
  capped. Every time step has the same length, short enough for the fastest speed allowed.
- **Absorption:** the outer rim soaks up waves, and so does a 1.2 cm strip in front of each barrier's left face.
  This favors a clear transmitted pattern over standing waves, so barriers do not behave as perfect reflectors.
- **Left out:** viscosity, surface tension, dispersion, currents and breaking waves.

Do not take energy, transmission or reflection measurements from any tab, or compare amplitudes between tabs.

## Files

| File | Holds |
| --- | --- |
| `app.js` | Shaders for the formula waves, drawing, overlays, controls |
| `physics.js` | The same formulas for the readouts and overlays |
| `solver.js` | The Diffraction solver |
| `shapes.js` | Barriers and their absorbing strips |
| `tests/` | Tests of `physics.js` and `shapes.js` |

## When you change something

- **A wave formula** is written twice, in the shader in `app.js` and in `physics.js`. Change both.
- **The rim fade** in Diffraction is for drawing only. Never feed it back into the solver: damping a plane wave
  along its sides bends its fronts.
- **Sources** add height rather than setting it, so returning waves pass through them.
- **Barriers** must be upright, or the absorbing strip ends up in the wrong place.
- **Diffraction** cannot step backward, and needs WebGL 2 with float textures. Without them the tab says that it is
  unavailable.
- **To check it:** `node --test simulations/ripple_tank/tests/*.test.cjs` covers the formulas and the barriers.
  In the browser, look at the overlay lines against the waves, refraction on both sides of the critical
  angle, straight fronts in the solver, all three barrier presets, a point source and a pulse.

© PanPhy Labs. All rights reserved.
