# PanPhy3D

A lightweight direct-modeling CAD app for 3D printing, in millimeters: solids, text and parts
(springs, threads, gears), flat drawings pulled, revolved, lofted or swept into solids, direct
editing of faces, edges and corners, booleans, measurement, print checks, STEP/STL/3MF/SVG import and
STL/3MF/STEP export. Entry point: `tools/panphy3d.html`. What each tool does for the user is in
the manual (`manual.html`); this file covers the code.

## How it is built

- **Geometry** is done by a real CAD kernel, [replicad](https://replicad.xyz) on OpenCascade
  compiled to WebAssembly, loaded from jsDelivr at pinned versions (about 6 MB, kept in the service
  worker's stable cache). It runs in a worker (`js/kernel.worker.js`, client `js/kernel.js`); the
  operations are in `js/kernel-core.js`, which has no CDN imports so Node tests can run it against
  the npm packages of the same versions.
- **The kernel is in parts** (`PARTS` in `js/kernel-core.js`), each a function given `kernel`, the object
  they share, and returning what the later parts use. A part takes what it needs from `kernel` at its
  top, and only parts before it are there: a helper that an earlier part comes to need moves to that
  part. What more than one part sets (`nextKey`, `swept`, `nowhere`) is read and set on `kernel` itself.
- **Shapes are immutable.** Every kernel operation makes a new shape under a new key and returns its
  display mesh. The document (`state.doc` in `js/app-state.js`) is immutable too: undo steps through
  `state.history`, a live drag re-runs its operation from the document it started on, and shapes no
  document shows are freed (`collect`). Change the document only through `setDoc`, which also tidies
  groups and ends the sweep section board.
- **The app is in parts** (`js/app-*.js`) that run in the order `js/app.js` lists: each part's first
  import is the part before it, and the last (`app-wiring.js`) exports `start`. The parts import
  from each other in a circle, which works because functions are hoisted and a part's top level uses
  only what earlier parts declare. A `let` another part sets has a setter beside it (`setFailText`),
  since an import cannot be assigned. `js/app.js` loads the parts with `import()` and the page names
  them in `modulepreload` links. A new part goes in the order in `js/app.js`, the page's links,
  `sw.js` and the offline list in `index.html`.
- **One version for every module.** Modules import each other with the same `?v=` the page loads
  `js/app.js` with, so a deploy never pairs a new module with an old one cached at the CDN edge.
  Whenever any module changes, change it everywhere at once: `tools/panphy3d.html` (where the
  `css/app.css` link carries it too), every import (including the worker URL in `js/kernel.js`),
  `sw.js` and `index.html`. `tests/versions.test.mjs` checks that the modules agree; a module named
  by two URLs loads twice.
- **Updating replicad** means changing both pinned URLs in `js/kernel.worker.js` together, with
  `WASM_BYTES` (the `.wasm` file's size), and the same URL and size in `panphy3d.html`, which
  fetches and compiles the engine itself while the modules load (`WebAssembly.compileStreaming`)
  and hands it to the first worker (`self.name === 'panphy3d-engine'`); other workers fetch it from
  the cache. `tests/versions.test.mjs` checks the page against the worker. Keep `quickLists` and
  `onceBooleans` (below) working, or drop them if replicad has fixed what they replace.
- **Two kernels.** The main worker holds the model. A second one, the checker (`js/app-hollow.js`),
  tries Shell, booleans and Sweep all edges on copies (`brep`, `adopt`), because a call cannot be cancelled except by
  stopping its worker: each try is stopped after `CHECK_LIMIT`, `HOLLOW_LIMIT`, `BOOL_LIMIT` or `FRAME_LIMIT`, and
  the checker stops after two idle minutes to free its 50 to 70 MB. A boolean or frame that took under
  `REDO_LIMIT` is made again on the main kernel, which keeps unchanged faces' triangles; a slower
  one is loaded from the checker's BREP.
- **Slow work** shows "Working…" after 0.35 s, Stop after 2 s and how long it has taken after 5 s
  (`slowNotice`, `showWork` in `js/app-kernel.js`). A command whose size says something says what it
  is doing instead (`setWork`: "Sweeping 222 edges").
- **Stop** (`stopWork`, `recoverKernel` in `js/app-kernel.js`) stops the worker and starts a new
  one (`restart` in `js/kernel.js`), which holds no shapes: they are reloaded from BREP text and every
  key the app holds (documents, clipboard, `slowShapes`, measurements) is remapped. That is why `run`
  asks for the BREP text of each shown shape as soon as a command ends (`brepsOf` caches it while the
  shape lives); where it is missing, the model comes back from the autosave. Added fonts are given to
  the new kernel again.
- **Live operations** (pulling a face or drawing, rounding, moving corners) go through `js/live.js`,
  which numbers requests, drops answers older than the newest preview, a refusal of a request a
  newer one has replaced and all answers once the operation closes, and lets only the newest
  request wait. A round's or dome's preview that rests is built in the background (`check`,
  `scheduleCheck`, `previewFault`), so one the kernel refuses turns dashed with the reason before
  release, which then uses that build. A preview of moved corners is checked the same way, and
  the kernel has the last word the other way too: a move the preview's own test for folds holds
  back is asked of the kernel once the drag rests on it (`holdRefused`), and if it is made, the
  solid the kernel made is shown (the preview cannot draw it right). A released operation still working runs
  inside `run`, so Undo, other edits and exports wait for it. A drag's label shows only the newest
  value asked for (`live.asked` in `liveHooks`), or it flickers. A drag previews on the main thread
  instead of asking the kernel when it is slow (`previewsDrag`, `SLOW_STEP_MS`, `slowShapes`; spline
  solids, threaded-rod ends and twisted pulls of a many-sided face, `twistSlow`, from the start);
  release runs the exact operation. A twisted pull's preview is its outline wound round
  (`makePullPreview` in `js/view.js`).
- **The menu of a right-click** (`js/app-context.js`), or of a finger or pen that rests `MENU_HOLD_MS` on
  the model, selects what it is on as a tap would unless that is selected already, then shows what
  `js/context-rows.js` lists for the selection. Its commands are the app's own; a value opens the
  number pad, which otherwise stays up only beside a chip of its name (`padHeld` in `app-values.js`
  holds it where the menu was). A right drag still looks around. The menu closes when the model or
  the selection changes under it (`closeStaleContext`), and takes a click only where the press
  began on it (`wireChipTaps`), or lifting the finger that opened it pressed what lay under it.
- **Files.** `.pp3d` is JSON with the model's name and each body's BREP text, written without the
  kernel's triangles (`textOf`), which would multiply its size. The same data is autosaved to
  IndexedDB with the last few undo steps (`js/history-store.js`, `STEPS_KEPT`, capped by BREP size)
  and added fonts (`fontStore`); files carry neither, nor measurements or `shown` outlines. Where
  model and steps pass the browser's quota the model is saved alone, and a toast says so if even
  that fails. A file with more than `MOST_OBJECTS` objects is not read, the autosave included, so
  none is made: `setDoc` refuses a document that passes it, and Repeat, copies and a new solid
  from a drawing say so first (`roomFor`). Copies are saved each as its own text; read back, only
  the first of a solid is meshed and the others stand on its geometry, each in its place
  (`loadShapes` in `js/app-kernel.js`, the kernel's `load` with `twins`). Read back from text, springs,
  threaded rods, worms and revolved solids are meshed by the kernel with two or three times the triangles
  `js/sweep.js` gives them, so once a model has opened (or Stop has brought it back) they are made again
  from their sizes in the background and take the old shapes' places in every step (`remeshFromPrims`). A save
  waits 0.9 s for the next change unless the page is hidden first (`visibilitychange` in
  `js/app-files.js`). STL and 3MF are written in `js/files.js` from a finer mesh made once per kernel
  shape and moved to each copy (`fine`); the kernel can silently leave a face out at some settings,
  so the mesh is checked (`openSides`) and the next of the `EXPORT` settings tried (`fineMesh`); one
  that none closes is written as it is and the export says so (`open`). A
  3MF's text is encoded an object at a time, and colors go in a materials-extension color group,
  the form Bambu Studio and OrcaSlicer read; a face's own color goes on its triangles, found by
  the face each export triangle came from (`faceOf`, from `fine` with `faces`; a mesh that had
  to be mended has none, and is written in its object's color). STEP comes from
  the kernel and carries no colors.
- **Face colors.** `faceColors` on a body gives faces of one display mesh colors of their own
  (`{ [face]: '#rrggbb' }`). A change renumbers the faces, so `withFaceColors` in
  `js/app-document.js` (called by `setDoc` and live operations) carries them to the new mesh by
  where the faces are (`carryFaceColors` in `js/geom.js`); `colorsKey` remembers which mesh each
  set belongs to. A solid that went into another (merged, or cut out of it) gives its colors only
  to faces left where they were (`gone`), and a painted face no longer where it was is looked for
  where it went only while the objects are the same as before (a pull or a dome; after a cut in
  two or a merge it is gone). The view draws them with a pair of materials per color
  (`setPaint`), and marks a selected face that has one by its outline, so the color shows.
- **Units.** Lengths are millimeters everywhere except on screen. Everything shown or typed goes
  through `js/units.js`: build text with `U.length` or `U.len`, never a number plus " mm";
  `numField` and `openPad` convert. A typed comma between groups of three is a thousands mark
  where the browser's language writes a decimal point, and a decimal comma otherwise
  (`typedNumber`). Snap steps are round numbers in each unit (`U.snaps`,
  `U.snapNow`). The nozzle stays in millimeters.

| File | Holds |
| --- | --- |
| `js/app.js` | The entry: the phone notice, or the app's parts in the order they run |
| `js/app-state.js` | What every part shares: lists, state, the view, the kernel, helpers |
| `js/app-kernel.js` | Kernel calls, the life of shapes, the command queue, Stop |
| `js/app-document.js` | The document and its history, and showing what changed |
| `js/app-knobs.js` | Handles of what is selected, and the knobs on a drawing |
| `js/app-values.js` | A drawing's sizes beside it, and changing a drawing |
| `js/app-sizes.js` | A selected solid's size chips and scaling handles |
| `js/app-live.js` | Live operations: pulling a face, rounding edges, pulling a drawing, moving corners |
| `js/app-commands.js` | The commands that add, move, size, copy, combine and remove |
| `js/app-hollow.js` | The second kernel: Shell's checks, and combining on it |
| `js/app-import.js` | Cut in two, screw and threaded holes, importing, Repeat, print checks, the bed |
| `js/app-tools.js` | Choosing a tool, the Revolve and section boards, and what a tap selects |
| `js/app-draw.js` | Drawing flat shapes, and outlines a section at a time |
| `js/app-gestures.js` | Pointer gestures and hovering |
| `js/app-ruler.js` | The Measurement and Angle tools, and a length typed to move what is measured |
| `js/app-notes.js` | The Note tool |
| `js/app-panels.js` | Fields, fonts, the toolbar's panels, More, and Cut in two as a mode |
| `js/app-inspector.js` | Offset and Dome, Settings, and the Inspector's cards |
| `js/app-chrome.js` | The status line, the toolbar's state, the shapes rail, the view cube |
| `js/app-files.js` | Saving, opening, exporting and the autosave |
| `js/app-context.js` | The menu of a right-click, or of a finger or pen that rests on the model |
| `js/context-rows.js` | Which rows that menu shows, for what it is opened on |
| `js/app-wiring.js` | Menus, the toolbar, keys, and starting the app |
| `js/live.js` | The order of a live operation's kernel steps |
| `js/corners.js` | How faces with curved edges or holes follow a moved corner |
| `js/frame.js` | The surface of a frame of straight round bars, for Sweep all edges, without the kernel |
| `js/low-poly.js` | Remeshes a solid's curved faces as even facets, without the kernel |
| `js/mesh-simplify.js` | Reads, mends, simplifies and separates STL meshes |
| `js/view.js` | Three.js scene, camera, picking, section view, previews |
| `js/handles.js` | Move arrows, turning arcs, knobs and the ball at their middle |
| `js/numpad.js` | The on-canvas number pad (a tablet's keyboard would cover the model) |
| `js/units.js` | Millimeters or inches: how every length is shown and typed |
| `js/tips.js` | Tooltips on a long press, for touch screens |
| `js/icons.js` | Toolbar icons, shape tiles and panel art |
| `js/geom.js` | Geometry without the kernel: import it from here. It gathers the files below, each of which imports only from those before it |
| `js/geom-base.js` | Vectors, numbers as shown and typed, drawing planes |
| `js/geom-outline.js` | Flat outlines, knobs, freehand strokes |
| `js/geom-mesh.js` | Reading a display mesh, overhangs, face colors |
| `js/geom-align.js` | Snapping, gaps, edges that line up, Face to face |
| `js/geom-surface.js` | Filled outlines, domes, text round a cylinder |
| `js/geom-corners.js` | Moving corners: their plane, how faces fold, the preview |
| `js/kernel-core.js` | The geometry operations themselves (`ops`, `run`), over the parts below |
| `js/kernel.worker.js`, `js/kernel.js` | The operations' worker, and the main-thread client |
| `js/kernel-sizes.js` | Default sizes and file limits: the only kernel file the page's own code imports |
| `js/kernel-engine.js` | What is put right in replicad (`quickLists`, `onceBooleans`, `sparePool`) |
| `js/kernel-base.js` | Kept shapes, shared helpers, soundness, volume, boxes |
| `js/kernel-mesh.js` | Display meshes, and the closed mesh of an export |
| `js/kernel-corners.js` | Moving corners |
| `js/kernel-outline.js` | Drawings as areas and wires; turned, twisted, tapered and lofted solids |
| `js/kernel-sweep.js` | Sweeps along a line or edges |
| `js/kernel-read.js` | Solids from STEP, STL and 3MF files |
| `js/kernel-lowpoly.js` | Low-poly solids |
| `js/kernel-prims.js` | Primitives, springs, threads, gears, text |
| `js/kernel-pull.js` | Pulls, resized edges, wrapped text |
| `js/kernel-shell.js` | Shell, and booleans that fall back to other ways |
| `js/sweep.js` | The display mesh of a face swept about an axis, without the kernel |
| `js/files.js` | Writes STL and 3MF, reads 3MF, download, autosave, added fonts |
| `js/beds.js` | Printers, beds and height limits, and what keeps an object from printing |
| `js/history-store.js` | Which undo steps are kept with the autosave, and how they come back |
| `js/sweep-path.js` | Sweep: its Inspector cards and what it asks of the kernel |
| `js/objects.js` | Hiding, locking and grouping objects, as changes to a document |
| `js/svg.js` | Reads the outlines of an SVG file as one drawing |
| `js/trace.js` | Traces a picture's dark or light parts as one drawing, and its dialog |
| `fonts/` | The built-in text fonts (OFL), prepared as described below |
| `manual.html`, `manual/` | The user manual, its screenshots and the script that retakes them (see [`manual/README.md`](manual/README.md)) |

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

## Tests

Everything in `tests/` runs with `node --test tools/panphy3d/tests/*.test.mjs`. All but
`kernel.test.mjs` and `engine-memory.test.mjs` need no packages. Those two need the npm packages
`replicad` and `replicad-opencascadejs` at the versions `js/kernel.worker.js` loads, in a
`node_modules` folder named by `CDN_DIR`, and are skipped without it:

```sh
CDN_DIR=/path/to/node_modules node --test tools/panphy3d/tests/kernel.test.mjs tools/panphy3d/tests/engine-memory.test.mjs
```

`engine-memory.test.mjs` counts the engine objects each kind of operation leaves behind (see
"Nothing in the engine is freed" below); add an operation to its list when one is added to the
kernel.

The pull request checks install the packages and run them when PanPhy3D changes.

## Not obvious

**Keep in step.** The app bar's Manual link opens `manual.html` in the shared overlay
(`/assets/manual-overlay.js`, search by `/assets/manual-search.js`). The manual's steps name tiles,
tools and fields, so update it when they change. Keep it short: change the sentence that covers the
feature instead of adding one, explain anything several tools share once, under Works everywhere, and
leave out what the app says itself (refusals, previews, hints). Each Reference topic is one line on
what it is for, up to six bullets, then Details and limits; `check.mjs` refuses a bullet over 45 words, here and in the other app manuals.

### Workarounds in the kernel

- **replicad's transforms and `makeCompound` delete their inputs**, so the kernel clones
  first. Kernel failures surface as WebAssembly exceptions, reported as `FAILED`.
- **Nothing in the engine is freed unless it is deleted**, and its memory only grows. replicad
  frees its own wrappers when they are collected, but leaves the raw engine objects it makes on
  the way: every item its lists look at (a handle that keeps the face or edge alive after its
  solid is freed, so no solid was ever freed), the builder of every edge and prism, the points
  handed to them, the shape behind each cast. `quickLists` lists faces, edges, wires and solids
  and reads an edge's points without leaving any. `sparePool` notes the kinds replicad leaves
  (builders and plane moves by `new`, the answers of a few methods, the `Shape()` of the builders it casts from) and `run` deletes them when
  no operation is under way; a second `delete` does nothing. In the kernel's own files: `fresh` for a shape the
  engine has just made (never `r.cast` alone), `lent` for a handle used all through a function,
  and `lineEdge`, `prismOn`, `compoundOf` and the fillet in `fillet` in place of replicad's
  `makeLine`, `basicFaceExtrusion`, `makeCompound` and `fillet`. A result that is wrapped as it
  is (`new r.Edge(maker.Edge())`) must not be noted as a spare.
- **A twisted pull of a face** (`pushPull` with `twist`) turns about the middle of the outline's
  box put on the face's own plane (off it, on a tilted three-sided face, the piece went less far
  than asked), and its result is checked as no straight pull needs: a solid in good order whose
  volume, by the kernel's own measure, changed the right way by no more than the piece's own. A
  twist whose rim would go `TWIST_STEEP` times as far round as up is refused (`twistSweep`): it
  took minutes and gigabytes to make and to mesh.
  A piece of `SEWN_FACES` faces or more pulled out (a gear's) is sewn on instead of fused
  (`sewnOn`): its other faces take the pulled face's place, in seconds where the fuse took up to
  half a minute. It is fused as before where anything of the solid stands before the face, the
  solid is in several pieces or has a cavity, or the sewn solid fails its checks.
  A push ignores the twist (`twistAt` in `app-live.js`): it left fins round the edge, loose ones on a
  gear, and the kernel lost some of them.
  A face whose sides are twisted (`twistedBeside`, asked with `wallBehind`) is not pushed in at all.
- **`basicFaceExtrusion` builds its prism on the face itself**, and a boolean with the face's own
  solid then leaves something on the solid's edges: a drag's steps, each made from that solid, got
  slower and slower. A pull with straight sides, and any pull once a solid has been pulled
  `PULLS_SHARED` times, builds on a copy (`facePrism`, `prismOn`); the first pulls do not, since a
  copy costs the faces beside it their place in the solid (a rod's thread would be meshed anew).
- **`quickLists`** replaces replicad's face and edge getters, which compare each item with all
  before it (seconds on a solid of thousands of faces), with hashed ones in the same order.
  **`onceBooleans`** replaces `fuse`, `cut` and `intersect`, which run OpenCascade's operation twice.
  Kernel tests check both.
- **Never call OpenCascade's `SimplifyResult`** on solids. It joins the pieces of round edges, breaking some
  merges and the input shapes (so Undo brought back broken ones). `faceBool` is the one exception: it
  combines freshly made flat faces of drawings, where joining is the point. `tidiedResult` joins faces and
  straight edges only. `solidsBool` fails rather than return a wrong solid. It checks the result's
  volume, and where the kernel claims a cut took next to nothing, that nothing is shared or that all
  but the largest lies inside it, asks the other way (`believed`): a ring and a block resting on the bed,
  touching along a circle, gave nothing. What is not believed is tried again with the others a
  millionth of a millimeter aside (`aside`), without the tolerance, and in halves (`inHalves`). Merge
  and cut take what misses by `BOOL_FUZZ` as touching, since objects are lined up by boxes rounded to
  the nearest millionth. Merge and Subtract of several objects go in one operation
  (`atOnce`); Intersect goes one by one, since OpenCascade's takes what the first shares with any.
- **What the WebAssembly build lacks:** non-uniform scaling (a reshaped solid scales only as a
  whole; an edge length moves the face that ends it, `resizeEdge`, `resizeLine`, `taperLine`),
  `BRepFill`/`GeomFill` (moved corners make a bilinear patch by a ruled loft instead),
  `BRepAlgoAPI_Check` (self-intersection is tested on the mesh, `meshFolds`), a cone's apex
  (`coneTip`), a torus type in `faceSize`, and a working `importSTL` (see `importStl`).
- **Meshing is the slow part**, so the kernel keeps each face's triangles while any shape shows that
  face (`faceCache`), and a move or turn only relocates the shape (`place`), while the app moves the
  mesh it has (`placed` in `js/app-kernel.js`).
- **Faces the app meshes itself.** Faces swept about an axis (coils, threaded rods, revolves) are
  meshed by `js/sweep.js` from what the builders say they are (`swept`, checked per face in
  `drawFace`, carried through `xform`). Whole untrimmed freeform faces (sweep, loft and twist sides)
  are drawn as a grid of the surface's own lines and normals (`gridFace`), as the kernel's triangles
  showed as blotches; one that closes to a point takes its normals there from a hair inside.
  Extrusion surfaces (a gear's teeth, letters' sides) are sampled along one line only: they run
  straight the other way, and sampling them as any surface tripled the time to merge 100 gears.
  Freeform faces their neighbors trim (a round that runs into another) keep the kernel's points
  round the border, so they meet the faces beside them, and are filled again inside from the same
  kind of grid (`evened`, with `fillRegion` in `js/geom.js`): the kernel's fans of triangles showed
  as kinks. Where the outline crosses itself or the surface folds, the kernel's triangles are parted
  where the normal strays (`parted`); a patch the kernel itself made folded still looks it.
  Exports still use the kernel's triangles, meshed again from the shape read back where they enclose
  a volume far from the one shown (`fineMesh`). The kernel's `stats` counts both.
- **Exact directions, not mesh ones.** The display mesh is single precision, so a face's normal
  (`exactNormal` in `pushPull`), a reshaped solid's frame (`exactFrame` over `frameOf`) and Face to
  face's frames (`faceFrame`) are read from the kernel; mesh values leave slivers or failed
  stretches. Likewise a drawing on a face is moved onto the face's plane before a pull or hole
  (`onFace`), and starts a hair off it (`FACE_LAP` in `extrude`), or cuts leave a skin.
- **Booleans** refuse a merge of objects that meet nowhere or a cut that removes nothing (`APART`),
  and every pulled drawing is checked (`firm`). `boxesApart` refuses at once where the boxes already
  show it, and Intersect and Subtract where the display meshes do, grown by more than they can be off
  (`meshesApart`, `MESH_OFF`): the kernel took up to 45 s to refuse a threaded rod in a nut.
  Subtract cuts from every object the others overlap (`cutFrom`), else the first picked.
- **A face pulled or pushed beside curved faces** (`pulledRight`): the kernel can get the prism's
  boolean wrong where its sides run along a curved neighbor (an end of half a ring), with no error,
  or work at it for minutes. The change is estimated from rays through the display triangles
  (`pullEstimate`), and the plain prism, then one a thousandth wider started a hair off the face, are
  tried on copies until one is valid and changes the volume by that much.
- **Shell** (`hollowed`; the code calls it hollow throughout) is built by the app itself, because
  the kernel can return the solid unchanged or turned inside out: each kept face must make an inner
  face at the wall. `shelled` tries joining to neighbors, to every face, then `flatShell` (convex
  flat solids, plane by plane), then `sideShell` (one curved side between flat ends, each section
  moved in by `insetSection`), then `cappedShell`, for an opening whose edges are rounded (the whole
  solid moved in, and the opening cut down to it), and last `unroundedShell`, the hollow of the
  solid without its small rounds. Whatever the way, walls that are not a valid solid with a closed
  export mesh are never accepted (`closedWalls`). `canHollow` rules out text and balls.
  A low-poly solid (`facets`) has a way of its own, `facetWalls` in `js/low-poly.js`: facets moved in
  by a wall no longer meet where more than three share a corner, so the corners are moved instead,
  each to a wall or more behind every facet round it. Where that turns inner facets over, as round a
  cone's point, their corners become one; a facet beside the opening that does is refused. Reshaped
  (`facets: 'cut'`), the kernel's ways are tried after it.
  With only some faces low poly, `partShell` hollows the smooth solid instead, which the kernel does
  quickly and well, and replaces both sides of each low-poly face: outside by the facets the solid
  has, inside by one a wall behind each (`facetsBehind`). Walls that come out too thin are made again
  a little thicker, and `behindLayer` is the way for facets that cannot be matched. Thinness is measured
  along the facets' sides as well as at their corners (`thinnest`), and walls are checked for passing
  through themselves (`runsThrough`): long facets behind a cross-drilled hole came out 0.2 mm thick
  for 2 mm. Where facets right behind those outside are far too thin, they are laid out anew
  (`anew`); tries are remembered and stop after `SHELL_SEARCH_MS`. One reshaped since, with facets and curved faces both, is hollowed from its triangles
  (`meshedShell`, `facetHollow`), so the inside of its curved faces is made of small facets.
- **Freehand curves are second-class:** rounding can fail or come back broken (`fillet` checks), and
  the kernel's volume can be off, so `meshOf` measures it from the mesh. Freehand strokes are tidied
  into evenly spaced points (`tidyStroke` in `js/geom.js`) and fitted as one curve, so the solid has
  one side face. Outline-drawing fits and closing tests are made in screen space, because a tilted
  plane skews distances.
- **Round edges** (`fillet` with `most`) halves a failing group of edges and retries each half,
  for at most `ROUND_SEARCH_MS`: on merged threaded rods each try takes seconds. A round that would
  leave nothing of a flat convex face is refused before the kernel tries it (`eatenAway`), which took
  up to half a minute to fail.
- **Gaps between objects** (`meshGaps` in `js/geom.js`) are measured on the display meshes, each in a
  tree of boxes (`gapTree`), so a drag looks only at the triangles that could meet: before, a drag
  beside 30 gears ran at a frame a second. Once let go, a gap is worked out exactly by the kernel
  (`slideGap`, by steps of the distance between the faces near the contact, `gapFaces`), as the
  display mesh of a round face lies inside it; a typed gap is measured again when the move runs.

### Lofts and sweeps

- **Lofts** (`loftJoin`, `matched`, `inOrder`, `faceted`, `paired` in `js/kernel-outline.js`) pair the
  two outlines' corners themselves, or OpenCascade adds or splits sides where it likes. Smooth sides
  are one B-spline face (`smoothPair`, `sideSurface`, `closed`), with parameters spaced by length
  (`knotsAlong`), as even spacing beside uneven pieces leaves an end unmeshable; a corner paired with
  a point along a side is rounded off low down (`roundedSections`). A smooth loft's end is one
  B-spline of straight pieces, so `offsetFace` first makes it lines (`straightened`).
- **Sweeps** (`alongPath`, `js/sweep-path.js`) give the pipe shell the plane's normal as binormal so
  the section never twists. Sharp corners (`SHARP`) and failed miters are rounded, and failures fall
  back to tubes and balls (`piped`, `beaded`, balls 1% larger so the fuse keeps them). The kernel
  can return a valid but nearly empty solid, so the volume is checked (`good`); a path bending more
  tightly than the section is refused first (`bendOf`), since the kernel calls a self-folding sweep
  valid. A closed line's wire starts mid-side (`closedEdges`), as a start at a corner fails.
  `piped` raises the segment limit (`SetMaxSegments`), or long freehand paths are fitted badly.
- **Sweep all edges** (`frameOf`) makes a round frame of straight edges as it is, without merging
  (`sewnFrame`, from `js/frame.js`): bars of one radius cross in planes half way between them. Bars too
  wide for that (`widest`) are merged, or refused where they are many (`THICK_FRAME`). Any other frame
  (`framed`) merges pieces that share a corner, the smallest first (`inTurn`; all at once the kernel lost
  most of a gear's), or many at once (`atOnce`) or in pairs, keeping a result only if it spans
  its pieces, is in as many parts as they are and holds the middle of every bar (`holds`), since both
  can drop pieces silently. Edges that run on smoothly into one another are one bar (`smoothRuns`), and
  bars differ in width by up to 0.4%: tubes just as wide, ended on one circle, lost pieces.
- **The section board** (`sectionBoard`, `state.sweepBoard`) puts its drawings in the document
  for undo, but Undo stops at `historyFloor`, nothing is saved while it is up, and `leaveBoard`
  removes them with their steps. `useSection` sweeps with the board still up, so a failed sweep
  leaves it to draw on. The section is fitted to the Section size (`fittedSection`, `side`).
  Old sweeps with removed common sections are read as drawings (`cleanSweep`).

### Corners

- **Corners move by remaking the faces that meet there** (`movedCorners`), not by booleans, a
  shell at a time (`sewnShell`, `solidOfShells`): the letters of a word, or a solid and the cavity
  in it, sewn all together make no one shell. A face
  with straight edges and no hole is made from its corners: flat where they stay coplanar, a
  bilinear patch for four that do not (a ruled loft with the kernel's compatibility check off, which
  otherwise joined the sides crosswise), flat triangles (`loopTriangles`, cut alike whatever corner
  the outline starts at) for more. A cone's side whose point alone moves is lofted to its new point
  and drawn as a grid (`gridFace`), as the kernel's mesher fanned it with a triangle through the
  inside, and its point may not pass through its foot.
- **Any other face follows as `js/corners.js` plans it** (`readFace`, `planFace`): an edge that
  ends at a moved corner goes along by less and less toward its other end, so curves keep their
  character. A flat face whose outline stays in one plane is made again within it, holes and all
  (`stillFlat`). A face of two to four sides becomes one B-spline patch over its moved edges
  (`wholePatch`, `gridPatch`). Any other is parted by a crease just inside the edges that move
  (`creased`): the strips between bend and the rest, with its holes, stays on its own surface
  (`restFace`). Every face reads its edges at the same evenly spaced points (`followSpans`) and
  puts a cubic through them (`polesThrough`), so two faces make the same curve of the edge between
  them and sew shut; an edge no such curve follows (a thread's) gives `CORNER_STIFF`.
- **Corners offered** (`movableCorners`): those of straight-edged faces, a cone's point, and any
  point where sharp edges meet (`sharpCorners`), not a round face's seam nor the ends of a rounding,
  where the faces run smoothly on. A move of any other point is refused.
- A face that would turn over on itself is refused (`faceTurns`, `gridTurns`), and so is the sewn
  solid if open, invalid or self-intersecting (`foldsIn`, `meshFolds`, which compares only triangles
  of different faces). Patches are drawn by rows of their own (`gridFace`), which cross a neighbor
  along a curved edge by what each strays from it, so a solid with faces that follow is refused only
  if the kernel's own mesh (`sharedMesh`) folds too, by more than its tolerance. Pieces left in one
  plane are joined again when a drag rests (`tidiedResult`): a drag's steps skip that, so
  `liveCommit` asks for the last one again (`live.rough`).
- The app keeps selected corners as points (`sel`, `sel.plane` from `planeWith`), since a remade
  solid renumbers its vertices. A drag is a live operation (`kind: 'corners'`) rebuilt each step from
  the solid as it was; its steps skip the corner list (`list: false`). A slow drag's preview remakes the
  touched faces as the kernel will (`previewMesh` in `js/geom.js`: flat faces re-cut from their moved
  outline, twisted quads as a grid patch, a cone's side stretched from its foot to its point), since
  the old triangles folded over one another and flickered. Faces that follow are drawn from the
  kernel's plan, asked for once when the move begins (`cornerFollow`, `live.follow`, `followFace`):
  each point with its share of the move, so a step is arithmetic. The plan is made as a move makes
  it (`followPlans` with the same least spans), or the preview refused moves the kernel makes; a
  face whose plan cannot be made has no strips, so the corner still previews. A flat face with very
  many curved edges (a gear's end) sends its outline at the plan's fewest points (`FINE_OUTLINE`),
  and only the sides that move are tested for crossing, or the preview is slower than the kernel.
  The box in which folds are looked for, in the kernel and in the preview, holds a face only where
  it changes (`near`): the outline where it moves, and the strips that bend. The preview tests
  only what moved against the rest (`meshFolds` with `moved`): the faces made again, the strips,
  and for a face filled again in its own plane what its sides passed over (`swept`), not its new
  fill. An outline is read finely beside the ends of its curved sides (`ENDS`), since a side can
  cross a neighbor it touches (a hole tangent to an edge) within a hair of the corner. Where a
  hole touches the outline, three things keep the face a face: an edge made anew ends on the
  kernel's own corner there (`cornerOn`), which the hole shares, not on a new one at the same
  place; a side or crease that crosses a hole is refused from the points themselves
  (`loopsCross`), since the kernel's check of a face lets such a crossing by beside a shared
  corner; and a result with a face that cannot be drawn is refused (`moveCorners`; `allDrawn`
  does the same after every operation but opening, importing and moving). The preview
  fills such an outline through the shared point (`filledAsOne`). What is left of a face that
  pinches to nothing at a corner cannot be creased, and the corner is stiff. An edge is asked
  whether it is straight at uneven places (`STRAIGHT_AT`): a wave can cross its chord at every
  quarter. A preview that would
  fold or turn a face over stays put (`previewFolds`); a move the kernel refuses goes as far as it
  can (`cornerHalfway`).

### Drawings

- **A drawing** is `{ plane, profile, host }`, with optional `wall` (`{ t, out }`), `taper`, `axis`
  (beside a Revolve axis), `angle` (rect, ellipse, text) and `mirrored` (text). Profiles: `rect`,
  `circle` (`ry` for an ellipse), `poly` (`bulges`), `free` (one smooth loop, or `runs` of curve
  points among straight sides and arcs; a run ending at `pts.length` ends on the first point),
  `text`, `shape` (SVG-style loops of lines and cubics with holes; also from Trace and Offset),
  `combo` (`{ op, parts }`, combined drawings, joined by `faceBool`) and `line` (Sweep paths: no
  area, never pulled or combined, `isLine`). The kernel's `areasOf` turns any of them into outlines;
  walled, text, combined and axis drawings get `shown` back from the kernel's `outline`.
- **Knobs** are computed in `js/geom.js` (`profileKnobs`, `knobChange`, `turnedKnobChange`) so they
  are tested without a browser. `shown` cannot follow a knob, so the new outline is drawn as a draft
  until release. Sizes and placement fields come from one list (`sizeSpecs`, `placeSpecs`).
- **A drawing on a face belongs to its object** (`host`): it moves, turns and scales with it
  (`transformEach`, `scaledHosted`, `stretchBody`, `ridersOf`, `reseated`), is deleted with it and
  passes on in a merge. Other changes leave it where it was.
- **Text on a round face** (`faceCylinder`, `wrappedLetters`) adds `wrap: { r, inner }`; its `cx`,
  `cy` are measured over the surface. The kernel unwraps onto its own cylinder with the seam behind
  the words (`sketchOnFace(face, 'original')`), thickens each letter (`MakeThickSolidBySimple`) and
  fuses or cuts them one at a time, since all at once did nothing. It refuses if the cylinder is
  gone (`WRAP_MOVED`).
- **Fonts.** A solid cannot be made from self-overlapping outlines, common in variable fonts, so
  `lettering` refuses them (`BAD_TEXT`) and missing glyphs (`NO_GLYPH`). The built-in fonts are latin
  subsets of the site's OFL fonts as static TTFs with overlaps removed (fontTools
  `instantiateVariableFont(..., overlap=OverlapMode.REMOVE)` or `removeOverlaps`, both needing
  skia-pathops); glyphs that still touch themselves were grown by 1 font unit until the kernel could
  build them, so every character is checked by building it. Noto Sans HK 700 covers Big5 levels 1
  and 2 and HKSCS (about 7 MB) and is cached on first use (`ON_DEMAND_ASSETS` in `sw.js`), not on
  install. Fonts other than Figtree load on first use (`fontReady`).
- **A revolved solid** (`revolve`) keeps its drawing and angle with the axis at its matrix origin;
  the kernel drops what lies across the axis (`axisAreas`). Old files with `p.pts` still go through
  `revolved`. A **loft** (`loft`) and a **sweep** (`sweep`) keep their drawings the same way until
  reshaped.
- **Cut in two** is a mode (`state.cut`), not a document object; old files' cut lines and `spin`
  solids open as plain ones. **Measurements** (`state.rulers`) are outside the document: no undo,
  not in files. So is hiding one from the Inspector's Measurements list (`hidden`, apart from
  `gone`, which `placeEnds` sets for one on a deleted or hidden object).
- **Notes** (`note` on a body or a drawing) are part of the document, unlike measurements. What takes
  several objects or drawings into one joins their notes (`joinedNotes` in `js/objects.js`), so a new
  command that uses drawings or objects up should too; copies leave `note` out. Which are folded
  (`state.notesFolded`) is outside the document but in files (`noteFolded`).
- **Toolbar icons** share one grid, about 17 of 24 units each way, and one line weight. `class="tint"`
  shades what a tool makes or acts on; leave it off where it would say nothing.

- **Parts** (springs, threads, gears, racks and worms; `isPart` in `js/app-state.js`) are made for what
  they do: Low poly, Sweep all edges, moving corners (`cornersOf` in `js/app-tools.js` lists none), Shell,
  Offset and Dome (`canHollow`, `canOffset`, `canDome` in `js/app-hollow.js`) and rounding or chamfering
  edges (no arrow, Size or Round edges) are not offered for them, nor for any of their faces, until a
  part is merged with another solid or reshaped. The kernel itself still takes them, as merged gears need.
  One given low-poly faces before this rule (an older file) can still be made smooth (`canLowPoly`).
- **Align's centers** (`alignBodies` in `js/app-commands.js`) are centroids, except for parts that turn
  about an axis (`axisMiddle` in `js/geom.js`): a thread winds round its axis, so its centroid is up to a few
  hundredths of a millimeter off it, and those parts center on the middle of the axis their prim places.
  Face to face does the same for their end faces (`axisOnFace`): a rod's end, outlined by its thread,
  has its middle about a third of a millimeter off the axis. Matching part (`addMatching`) puts the part
  that fits beside them, level with that axis, moving only along x if the spot beside them is taken; so
  does Hole and rod (`makeHole` in `js/app-import.js`), level with the hole's center.
- **Low poly** (`lowPolyButton`, `setDetail` in `js/app-commands.js`) makes a solid whose prim is
  `lowpoly`: `p` keeps the smooth solid's BREP text and prim, so Detail always starts from the smooth
  solid and Low poly can be turned off. The kernel (`lowPolyOf`) meshes the smooth solid, `lowPoly` in
  `js/low-poly.js` remeshes it, and the facets are sewn as an STL's are. Reshaped, it keeps only the
  `facets` mark, which picks Shell's way for facets and keeps Round edges off it: on facets that mostly
  fails, after seconds at it. Facets that would pass through a thin wall are refused (`crossesItself`,
  `LOW_POLY_THIN`), and the button then tries more detail. Copies of one solid are made once and put
  in their places (`movedFrom`), and share the smooth solid's text, which a file and the saved undo
  steps hold once (`namedTexts` in `js/history-store.js`). Face colors go by which face each facet
  lies nearest to (`nearestColors` in `js/geom.js`), since large facets are far off the curve.
- **Low poly on single faces** (`pickedFace`, `lowPolyFace` in `js/app-commands.js`) keeps `only`,
  `facets` and `from` in the prim too, which name faces by their places in the smooth solid. `only`
  holds each face's facets themselves, so nothing done to one face changes another, and the body
  has no Detail of its own, only its faces do. `lowPolyFace` in `js/low-poly.js` remeshes one
  face, taking the corners that low-poly faces beside it have on the edge between; `withFacets` in the
  kernel gives the flat faces their new outlines, leaves every other face alone, and sews them up.
  Where two such faces need different corners on their edge, a seam fills the gap (`seamFaces`). Files
  from before the facets were kept have only their number, and `ownFacets` reads them off the solid. Between a curved edge that stays and the straight sides of the facets there is a thin
  ledge; round a hole that stays the facets have the edge itself as a side (`openedUp`), or its wall
  would stand up through them. Once the solid is shelled or cut those ledges are faces of its own, and
  go when the face beside them is made low poly (`sliversBeside`).
- **Detail is exact**: after remeshing, `settle` (in `remesh`) adds and takes away facets until there
  are as many as asked for, counted as the kernel will have them (`inPlane`, `level`). Where the solid
  cannot have so few, more are tried, and the app says how many it has. Where two low-poly faces meet,
  their shared corners are made one (`joinedPatches`), moving one by up to a millionth of a millimeter or
  two, so the kernel counts triangles that near one plane as one facet (`JOINED_OFF` in `facetGroups`):
  a face's count never changes because a face beside it was made low poly.

### Import

- **STL** (`importStl`): OpenCascade reads a face per triangle, which are sewn
  (`BRepBuilderAPI_Sewing`), unified (`ShapeUpgrade_UnifySameDomain`) and made solid
  (`ShapeFix_Solid`). Cost grows with faces, so meshes over `STL_LIMIT` are simplified first if the
  user agrees (`askSimplify` in `js/app-import.js`, `simplified` in `js/mesh-simplify.js`, which
  never folds or opens the surface). Collapsed triangles and gaps up to 0.01 mm are mended first (`uncollapsed`, `mended`),
  since zero-area faces break `edgesOf`; wider gaps are refused. Closed surfaces are separated first
  (`surfacesOf`, `solidsOf`) so an inward-facing one becomes a cavity. Anything made from a mesh is
  marked `mesh`: no face or edge selection, Round edges, Dome, Shell or Offset, and only crease
  lines drawn (`visibleEdgeLines`).
- **3MF** (`importThreeMf`, `readThreeMf`) is parsed by hand in the worker (no `DOMParser`, and the
  text can exceed a string's maximum length), so the simplify question comes before any solid is
  made. Declared sizes may be false, so unpacked bytes, triangles, objects and nesting are counted
  (`UNPACKED_LIMIT`, `FILE_LIMIT`, shared by `meshShares`).
- **The file pickers' `accept` lists** gray out STEP, STL, 3MF and `.pp3d` in iPad and phone Files
  pickers, so touch devices drop them (`openPickers`) and `importFile` checks the kind instead.

### View and picking

- **Picking** needs the camera and placed objects as they will be drawn: `settle` in `js/view.js`
  places them and leaves the redraw to the frame. Use `inSight`, not `pick`, to ask whether a point
  is hidden. Anything that compares an imported mesh's faces or corners pairwise goes through
  `cellsOf` in `js/geom.js`.
- **Section view** (`setSection`) is the view's alone: a clipping plane with stencil caps and a
  faint shell of the cut-away half. Sliding it moves the planes and keeps the materials
  (`slideSection`), or shaders recompile.
- **Overhangs** come from the display mesh (`overhangsOf`, `unsupported`) and are no print warning
  (`problemsOf` in `js/beds.js`), since slicers add supports.
