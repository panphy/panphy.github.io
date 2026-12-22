# PanPhy3D

A direct-modeling CAD app for 3D printing. Entry point: `tools/panphy3d.html`. What each tool does is in
the manual (`manual.html`). This file is for whoever changes the code: how it fits together and what to
watch for. Why a function works as it does is in the comment above it.

## How it fits together

- **The kernel** is [replicad](https://replicad.xyz) on OpenCascade (WebAssembly), running in a worker. Every
  operation makes a new shape under a new key and returns its display mesh; shapes are never changed.
- **The document** (`state.doc`) is never changed either: each change is a new one, given to `setDoc`, and
  undo steps through them. Shapes no document shows are freed.
- **A drag** re-runs its operation from the document it started on (`js/app-live.js`, `js/live.js`). Where the
  kernel is too slow it is previewed on the page, and the exact operation runs on release.
- **A second kernel**, the checker (`js/app-hollow.js`), tries Shell and slow booleans on copies, because a
  call can only be canceled by stopping its worker. Stop does that to the main one, whose shapes then come
  back from their saved text (`recoverKernel`).
- **Files** (`.pp3d`) are JSON with each solid's BREP text. The autosave in IndexedDB adds the last undo steps
  and added fonts.
  Tabs share it: each save has a name, and a tab may save only over the one its model comes from
  (`makeAutosave` in `js/files.js`); a tab that is refused stops saving and offers the two ways on.

| Files in `js/` | Hold |
| --- | --- |
| `app-*.js` | The app, in parts that run in the order `app.js` lists, with a line on each |
| `kernel-core.js`, `kernel-*.js` | The operations, and the parts under them in the order of `PARTS` |
| `kernel.js`, `kernel.worker.js` | The page's side of the worker, and the worker |
| `geom.js`, `geom-*.js` | Geometry without the kernel: import it from `geom.js` |
| `view.js`, `handles.js` | The Three.js scene, picking and previews; arrows, arcs and knobs |
| `sweep.js`, `frame.js`, `low-poly.js`, `corners.js`, `wall.js` | Faces, solids and outlines worked out without the kernel |
| `files.js`, `mesh-simplify.js`, `svg.js`, `trace.js` | Reading and writing files |
| the rest | One small job each, named in its first lines |

## When you change something

- **Any module:** bump the shared `?v=` everywhere at once: every import, `tools/panphy3d.html`, `sw.js` and
  `index.html` (`tests/versions.test.mjs` checks). A module named by two URLs loads twice.
- **A new module** also goes in the lists in `sw.js` and `index.html`; a new `app-` part in `js/app.js` and the
  page's `modulepreload` links too, with the part before it as its first import.
- **An app part:** parts import each other in a circle, so their top level may use only what earlier parts
  declare. A `let` that another part sets needs a setter beside it.
- **A kernel part** gets only what earlier parts returned. A helper that an earlier part comes to need moves
  there. What several parts set (`nextKey`, `swept`, `nowhere`) is read and set on `kernel` itself.
- **Kernel memory** is never given back unless each object is deleted. Wrap a shape the engine has just made in
  `fresh`, a handle in `lent`, and use `lineEdge`, `prismOn` and `compoundOf` in place of replicad's own.
  replicad's transforms and `makeCompound` delete their inputs: clone first. Add a new operation to
  `tests/engine-memory.test.mjs`.
- **Booleans:** never call OpenCascade's `SimplifyResult` on solids; it breaks some merges and the shapes they
  were made from. The kernel can also return a wrong solid with no error, so check the result, as
  `solidsBool` (against the display triangles), `changedBy` and `firm` do.
- **Directions and sizes** that a solid is made from come from the kernel, not the display mesh, which is only
  single precision.
- **Lengths** are millimeters everywhere but on screen: show and read them through `js/units.js`.
- **A command that uses up objects or drawings** joins their notes (`joinedNotes`); copies have none.
- **Toolbar icons** share one grid (about 17 of 24 units) and line weight; `class="tint"` shades what a tool
  makes or acts on.
- **The manual** names tiles, tools and fields: change the sentence that covers the feature rather than adding
  one, and retake its screenshots ([`manual/README.md`](manual/README.md)).
- **replicad:** change both URLs in `js/kernel.worker.js` with `WASM_BYTES`, and the same in `panphy3d.html`.
  Check that `quickLists` and `onceBooleans` (`js/kernel-engine.js`) still work or are no longer needed.

## What the engine build lacks

Non-uniform scaling, `BRepFill` and `GeomFill`, `BRepAlgoAPI_Check`, a cone's apex, a torus type in
`faceSize`, and a working `importSTL`. The app has its own way round each.

## Fonts

The text fonts are static TTFs cut down from the site's OFL fonts, with overlaps removed (fontTools
`instantiateVariableFont(..., overlap=OverlapMode.REMOVE)` or `removeOverlaps`; both need skia-pathops), since
an outline that crosses itself cannot be a solid. Glyphs that still touched themselves were grown by 1 font
unit until the kernel could build them, so check every character of a new font by building it. Noto Sans HK
is cached on first use (`ON_DEMAND_ASSETS` in `sw.js`).

## Tests

```sh
node --test tools/panphy3d/tests/*.test.mjs
```

`kernel.test.mjs` and `engine-memory.test.mjs` are skipped unless `CDN_DIR` names a `node_modules` folder with
`replicad` and `replicad-opencascadejs` at the versions in `js/kernel.worker.js`. The pull request checks run
them.
Pull requests run them only when a file they load changed by more than its `?v=` versions, with the kernel tests in four
parts side by side (`KERNEL_PART=2/4`); each of those tests must work without the ones before it.

## Third-party licenses

PanPhy3D uses [Open CASCADE Technology](https://github.com/Open-Cascade-SAS/OCCT) (OpenCascade), which
is licensed under the GNU Lesser General Public License, version 2.1, with the Open CASCADE exception.
These libraries load unmodified from jsDelivr and keep their own licenses, which the
[site license](../../LICENSE) does not change:

| Library | License | Source |
| --- | --- | --- |
| `replicad-opencascadejs` (OpenCascade compiled to WebAssembly) | [LGPL 2.1](https://cdn.jsdelivr.net/npm/replicad-opencascadejs/LICENSE) | [replicad](https://github.com/sgenoud/replicad), built with [opencascade.js](https://github.com/taucad/opencascade.js) |
| `replicad` | [MIT](https://cdn.jsdelivr.net/npm/replicad/LICENSE) | [replicad](https://github.com/sgenoud/replicad) |
| `three` (Three.js) | [MIT](https://cdn.jsdelivr.net/npm/three/LICENSE) | [three.js](https://github.com/mrdoob/three.js) |

The fonts in `fonts/` are under the SIL Open Font License; see the `*-OFL.txt` files there.
