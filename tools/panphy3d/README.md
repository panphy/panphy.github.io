# PanPhy3D

A beginner's 3D modeling app for 3D printing, in millimeters: add solids (springs, threaded rods and holes, and spur gears, racks and worms among them) and text (in fonts
people add too), draw a flat shape (ellipses, arcs, and freehand outlines drawn a section at a time: curves, or lines and arcs where a stroke is held still) and pull it up, straight, tapered or twisted,
as a whole or as a wall, or revolve it about an upright axis; loft one drawing to another; sweep a section along a line (drawn by hand or round a shape) or along an object's edges; push, pull and dome faces, round
or chamfer edges by dragging, type exact sizes on a number pad beside the model, hollow, cut in
two, mirror, duplicate, align (by their sides or true centers, or face to face) and repeat objects (mirror, duplicate and align drawings too), hide, lock and group them, merge, subtract and intersect objects (and drawings, before they are made solid), put text, screw or threaded holes (PanPhy3D's thread or ISO metric)
and offset outlines on faces, look inside with a section view, measure distances and sizes with the Measurement tool and angles with the Angle tool, check what would not print, import STEP, STL, 3MF and SVG, trace a picture, then
export STL, 3MF or STEP.
Entry point: `tools/panphy3d.html`.

## How it is built

- **Geometry** is done by a real CAD kernel, [replicad](https://replicad.xyz) on OpenCascade
  compiled to WebAssembly, loaded from jsDelivr at pinned versions (about 6 MB on first open, then
  kept for offline use in the service worker's stable cache). That is what makes exact round edges and STEP export possible. It runs in
  a worker (`js/kernel.worker.js`); the operations themselves are in `js/kernel-core.js`, which has
  no CDN imports so it can be run in Node against the npm packages of the same versions:
  `tests/kernel.test.mjs` does, where `CDN_DIR` names a `node_modules` folder that has them, and
  is skipped without it. The pull request checks install them (versions read from the worker) and
  run it.
- **The app is in parts** (`js/app-*.js`), split by area from what was one file. They run in the
  order `js/app.js` lists: each part's first import is the part before it, and the last
  (`app-wiring.js`) exports `start`. The parts import from each other in a circle, which works
  because a function is ready before any part runs, and a part's top level uses only what earlier
  parts declare. A part exports what another uses; a `let` that another part sets has a setter
  beside it (`setFailText`), since an import cannot be assigned. `js/app.js` loads the parts with
  `import()` only where the app starts, so nothing in them waits at the top level, and the page
  names them in `modulepreload` links so they are fetched at once. A new part goes in the order in
  `js/app.js`, the page's links, `sw.js` and `index.html`.
- **One version for every module.** The modules import each other with the `?v=` query the page
  loads `js/app.js` with, so a deploy never pairs a new module with an old one kept at the CDN's
  edge. Change it everywhere at once (`tools/panphy3d.html`, every import, `sw.js`, `index.html`)
  whenever any module changes; `tests/versions.test.mjs` checks that they agree.
- **Shapes are immutable.** Every operation makes a new shape under a new key and returns its
  display mesh. The model (`state.doc` in `js/app-state.js`) is immutable too, so undo is a step through
  `state.history`, and a live drag re-runs its operation from the document it started on. Shapes no
  document still shows are freed (`collect`).
- **Selection drills down.** A tap selects an object, which shows arrows to move it and curved
  arrows to turn it; a tap on a face or edge of the selected object selects that part and shows
  the orange arrow that pulls or rounds it, with its sizes beside it. Tapping a size opens the
  number pad (`js/numpad.js`), so a tablet's keyboard never covers the model.
- **Freehand strokes** are tidied on the main thread (`tidyStroke` in `js/geom.js`) into evenly
  spaced points, and the kernel fits one smooth curve through them, so a freehand solid has one
  side face.
- **Outlines grow a section at a time** with the Sweep, Polygon, Freehand and Revolve tools (`state.poly`,
  `addSection` and `strokeGesture` in `js/app-draw.js`): a tap is a corner, a stroke a curve, and a
  stroke held still at its end a line or an arc (`strokeShape`). The fit is made on the screen,
  and so are the tests for going on from the last point and for closing on the first, because a
  tilted drawing plane skews distances. `marks` keeps where each section began, for Clear last.
- **The Revolve board holds drawings.** A shape drawn on it is a drawing with `axis: true`: the
  axis runs up its plane from the plane's origin. Revolve starts drawing by hand on the board (the tool
  `revolve`, no `state.revolve.shape`); once a shape is drawn the tool is put down (`addSketch`), as
  on a Bed, Front or Side plane, and Revolve stays on (`makeTool()`: the Select tool, with
  `state.resume` `'revolve'`). A Draw tile then draws on the board again (`state.revolve.shape` the
  tile's, none for Freehand; `drawTool()` says which tool draws). An outline that ends off its first point is closed along the axis
  (`joinedToAxis`). The board (`state.revolve`) is up while Revolve is on and while such a drawing
  is selected, so selecting one brings its board and the face-on view back (`syncBoards`, run by
  `setTool` and `refresh`); Esc or the Revolve tile puts it away. Nothing is revolved until the
  Revolve button at the top of the view (`btn-make-go`) runs `revolveAll`, which makes a solid of
  every drawing on the board (`revolveDrawings`) in one step, raised to the height it was drawn at
  above the lowest (the kernel sets each down on the bed) and all moved together by `landingSpot`, so
  rings about one axis stay about it. `axisShape` keeps a round shape on its side of the axis and
  `spunOutline` draws it while it is dragged.
- **Loft makes a solid from two drawings** (`loftSketches`, `madeFrom` in `js/app-commands.js`), as a
  primitive of kind `loft` that keeps them, so its height and twist can be changed until it is reshaped.
  A twisted loft (`loftJoin` in `js/kernel-core.js`) is a pipe shell along the line up through the top's
  middle with the two outlines as its ends, kept square to a helix round that line, so the sides turn evenly.
  It takes the two selected drawings (`loftPair`), which must be on one flat surface: the first
  is the bottom and the second is lifted by the height. The toolbar's Loft panel
  (`drawLoftPanel`) sets the order and the height. The solid is made in the drawing's own plane
  and placed by `planeMatrix`; one that reaches below the bed is raised onto it (`lifted`).
  A smooth outline lofted to one with corners is first split into one piece per corner
  (`matched` in `js/kernel-core.js`), or OpenCascade adds a side of its own where the curve starts. Where the
  corners do not go round the outline's middle (an L), they are matched in order round it instead (`inOrder`).
  Outlines of straight sides with different numbers of corners would get sides OpenCascade split where it
  saw fit, twisted: two convex ones untwisted are instead wrapped in flat faces (`faceted`), and otherwise
  each corner of the one with more goes to a corner or a point along a side of the other (`paired`).
  Smooth sides (`smooth` on the loft, Flat or Smooth in its panel and the Inspector) are one face: each outline,
  curved sides sampled, is one curve of straight pieces between the paired points (`smoothPair`, `linkedCurve`).
  A corner paired with a point along a side would leave a crease all the way up, so it is rounded off over
  the first quarter of the height (`roundedSections`), and the side is a B-spline face through those sections
  (`sideSurface`) closed by ends made from its own edges (`closed`). The curves' parameters are spaced by
  length (`knotsAlong`): evenly spaced ones beside very uneven pieces leave OpenCascade unable to mesh an end.
  One drawing selected alone is lofted from the drawing on its flat surface that it overlaps most
  (`stackedPair`; `drawingUnder` and `overlapShare` in `js/geom.js`, by points on a grid over its box,
  the smaller drawing on a tie; kept for each two drawings, as every refresh asks), so a top drawn over a bottom takes one tap; the swap button selects
  both the other way round. Failing that, one drawing on an object's flat face (`faceLoft`) is lofted from that face instead
  (`loftFromFace`, kernel op `loftFace`): the face's outline goes up to the drawing, lifted by the
  height, and is added to the object, which keeps no loft primitive.
- **Sweep carries a section along a line** (`alongPath` in `js/kernel-core.js`, `js/sweep-path.js`). A line is a drawing of kind
  `line`, `{ pts, runs, bulges, closed }`, made with the Sweep tool (the tool `line`), which draws as Freehand does (`state.poly.line`,
  `lineClose` in `js/app-draw.js`). It bounds no area, so it has no fill, is picked along its length (`pickLine` in
  `js/view.js`) and is never pulled, revolved, lofted or combined (`isLine` in `js/app-state.js`): a Sweep button beside it,
  and beside a line and a drawing selected together (`sweepPair`), is all it offers. The solid is a primitive of kind `sweep`
  that keeps its path and its section, so they can be changed until it is reshaped. The section is `'round'` or `'square'`
  with a size, or a drawing; a tube, the third of the common sections (`SECTIONS` in `js/sweep-path.js`), is kept as the
  drawing it comes to (`presetSection`), with what made it beside it (`preset`), so the kernel knows nothing of it. There
  were more common sections once (half round, flat bar, angle, channel): a solid made with one is read as a drawing of
  that shape (`cleanSweep`). Custom, in the Sweep card, puts up a board across the start of the line, with the view turned to
  face it squarely (`sectionBoard` in `js/app-tools.js`, `state.sweepBoard`, the tool `section`; `sectionPlane` and
  `lineStart` in `js/geom.js` say where the kernel's path begins). The board is a solid sheet, and the model and the bed are
  left out of the view while it is up (`showBodies`, `setBoard` in `js/view.js`), so there is nothing else to read and
  nothing crosses it; the camera keeps the board's own up upward (`boardUp`), since a line drawn on an upright board has
  a section whose up is level. The board is a place to work, not one stroke: the Draw tiles draw on it (`boardTile`),
  and what is drawn stays as drawings (`onBoard` in `js/app-state.js`: those not there when the board came up), to be
  sized, moved and combined in the Select tool, with no pull arrow, loft or mirror. They are in the document meanwhile,
  each change an undo step, but are no part of the model: Undo stops at the step the board came up on (`historyFloor`),
  nothing is saved while it is up, and they leave with it, steps and all (`leaveBoard` in `js/app-document.js`). The tick,
  or Use this shape (`useSection`), takes what is there, several drawings merged into one, as the section. It runs the
  sweep with the board still up: `setDoc` puts the board away as soon as anything but the board's drawings changes, so a
  sweep that cannot be made leaves the board to draw on, and any other change to the model ends the board too. The cross,
  Cancel or Esc is `closeBoard`. The section is a shape alone: it is centered and made the size the Section field says,
  the longer side of the box round it, walls in proportion (`fittedSection`), and keeps that size as `side`, since a
  combined drawing's outline cannot say it; the field scales it afterwards (`scaledSection`). A section drawn at the size
  it happened to have on the board was nearly always too wide for the line's bends (`TIGHT_SWEEP`).
  Sweeps made when the path was a drawing's outline are still read: their `open` leaves out a polygon's or freehand
  outline's closing side. OpenCascade's pipe shell is given the plane's normal as its binormal, so the section never twists.
  Corners are mitered; a corner sharper than `SHARP` (a miter there is a long spike) and one it cannot miter are rounded,
  and a round section or a tube it can make neither way is a tube along each edge with a ball on each corner (`piped`,
  `beaded`; the balls are 1% larger, since the fuse can lose everything over one that only touches the tubes). The kernel
  can also hand back a valid solid that holds next to nothing: what a sweep holds is checked against its section's area
  along its path's length (`good`), and one that fails every way is refused (`SHARP_SWEEP`). A closed line's wire begins in the middle of a side
  (`closedEdges`), since the kernel fails at a corner the wire begins on. The kernel calls a sweep that folds through itself
  valid, so a path whose curves bend more tightly than the section reaches inward is refused before it is made (`bendOf`).
  The solid is made about its path and lifted onto the bed; `setPrim` sets it down again when its section changes.
- **Face to face places one object against another by their flat faces** (`mateTap` and `placeMate` in
  `js/app-commands.js`, the move worked out by `faceToFace` in `js/geom.js` and tested alone in
  `tests/mate.test.mjs`). The tool `pick-mate` takes two taps, kept in `state.mate` (one, where a flat face
  is selected when it starts). The faces' middles (of the area within the outer edge, so a hole does not
  pull them aside), normals and longest straight edges come from the kernel
  (`faceFrame`), as the display mesh is single precision and would leave the faces a hair apart, which a
  merge turns into slivers. After the smallest turn that sets the faces against each other, the object
  turns about the other face's normal until its edges are square with that face's longest edge, so a
  tilted face gets a tidy result. Which way the object meets the other is chosen by the faces tapped. Each change in the
  Inspector's Face to face card is made again from the document before the move (`base`), so nothing
  drifts; the card stays while the document is still the one the move made and its objects are still
  selected (`mateShown`). However often it is adjusted it is one undo step, as a pull is, and the card is not
  rebuilt while the objects are placed, so the slider in use keeps its focus. Anything else done to the object
  to move before the second face is tapped lets its face go (`checkMate`).
- **Shift keeps a rectangle square and makes an ellipse a circle**, while one is drawn (`drawGesture`) and while one is
  reshaped by a knob (`knobGesture`, `even` in `knobChange` in `js/geom.js`). An ellipse made a circle loses its second
  radius, so it is a circle from then on. By touch there is no Shift: a finger or a pen that rests on the knob for
  `HOLD_MS` before it drags does the same, and a label says when it has (`startGesture`, `knobEven`), as resting before
  drawing a rectangle or an ellipse does. On a corner of a polygon either makes the polygon regular: as many corners,
  evenly round the middle it has, with the dragged corner under the pointer and its sides straight (`regularPoints`).
  All of this holds beside the Revolve axis too, where a square dragged by a corner stops at the axis and the bed, and
  any other shape that would cross them is moved clear or, for a circle, made no wider than the axis lets it be.
- **Drawings turn in their own plane**, by a curved arrow (`turnHandle` in `js/app-knobs.js`). A
  rectangle, an ellipse and text keep an `angle`, so their sizes can still be typed and their knobs work along their own
  sides (`turnedKnobChange` in `js/geom.js`); every other drawing has its points turned. They turn about `turnCenter`, a
  middle that turning does not move, so there and back leaves a drawing where it was. Several on one surface turn together
  (`turnTarget`), and beside the Revolve axis they are moved clear of the axis and the bed (`clearOfAxis`).
- **A turn dragged on the model catches on edges.** When a drag starts, `edgeCatches` (`js/geom.js`) lists the turns
  at which a straight edge of what turns (an object's `straightEdges`, a drawing's `straightSides`) runs the same way as
  one round about (`edgesAround` in `js/app-gestures.js`), or as the Revolve board's two axes, whole (`boardAxes`); with
  nothing else about, the bed's X, Y and Z axes stand in (`bedAxes`). `turnGesture` catches within 2° of one, ahead of
  the 45° steps and not while Shift is held, and draws the pair in green with `view.setParallel`, as Face to face's Spin
  does; `pairNear` picks a pair in sight and long on the screen to show.
- **A move catches on lines.** Dragging an object (over the bed or by an arrow), a drawing or a shape in a combined
  drawing sets a straight edge end to end with a parallel one when it comes within 10 pixels of that edge's line
  (`parallelPairs` and `lineSnap` in `js/geom.js`, `lineCatch` in `js/app-gestures.js`), as far as the move's way allows;
  the green cue spans both (`lineSpan`).
- **Drawings combine.** Several drawings can be selected, as objects can (`sel.type` `sketches`),
  and Merge, Subtract and Intersect act on the selection, for drawings as for objects (`boolButton`).
  The drawings must be on the same flat surface (`combineSketches`;
  `planeShift` in `js/geom.js` says whether they are):
  the result is a profile of kind `combo`, `{ op, parts: [{ profile, wall }] }`, so each shape
  keeps its own sizes and Separate gives them back. The kernel joins the flat faces
  (`combined` and `faceBool` in `js/kernel-core.js`). A tap on a shape of the selected combined
  drawing puts it in focus (`sel.part`, `partAt`): it is then sized, dragged or deleted alone.
  A selected drawing is drawn in the color of what is selected, as an object is; with a shape in
  focus, that shape is marked instead (`setFocus` in `js/view.js`).
- **A drawing's sizes are typed beside it.** `sizeSpecs` and `placeSpecs` in `js/app-values.js` list a
  drawing's sizes and its place; the chips on the canvas (`sketchDims`) and the Inspector's fields
  are both built from them.
- **Measurements are not part of the model.** The Measurement and Angle tools' measurements (`state.rulers`) stay
  until deleted, but Undo does not step through them and files do not carry them; New model and
  opening a file clear them. An end follows its object through moves, turns and scales (`moved`), a primitive's typed size included when it stretches the whole solid (`primScale`); a kept size reads as the span between its ends grows (`sizeNow`). A measurement disappears if an edit removes
  its attachment point and returns if Undo restores it.
- **Files.** `.pp3d` is JSON holding the model's name (which names saved and exported files) and each
  body's BREP text; the same data is autosaved to
  IndexedDB, beside the fonts people add (`fontStore`), which files do not carry. STL and 3MF are written in `js/files.js` from a finer mesh (`tests/files.test.mjs` reads them back, and needs no packages), made once for each shape the kernel holds and moved to each copy of it (`fine`): twenty threaded rods took 22 s when each was meshed. At some settings the kernel leaves out a face of a complicated solid, or a few of its triangles, without saying so, and the file would have a hole: the mesh is checked (`openSides`), and the next of the `EXPORT` settings is tried until one is closed (`fineMesh`). BREP text is written without the kernel's triangles (`textOf`), or an exported spring took 11.6 MB to save. A 3MF's text is turned into bytes an object at a time, never held whole; STEP comes from the kernel. A 3MF carries each object's color as a color group of the materials extension, one group per color, which is the form Bambu Studio and OrcaSlicer read from other programs' files; PrusaSlicer and Cura read no colors from them.

| File | Holds |
| --- | --- |
| `js/app.js` | The entry: the phone notice, or the app's parts, which follow in the order they run |
| `js/app-state.js` | What every part shares: lists, state, the view, the kernel, helpers |
| `js/app-kernel.js` | Kernel calls, the life of shapes, the command queue, Stop |
| `js/app-document.js` | The document and its history, and showing what changed |
| `js/app-knobs.js` | Handles of what is selected, and the knobs on a drawing |
| `js/app-values.js` | A drawing's sizes beside it, and changing a drawing |
| `js/app-sizes.js` | A selected solid's size chips and scaling handle |
| `js/app-live.js` | Live operations: pulling a face, rounding edges, pulling a drawing |
| `js/app-commands.js` | The commands that add, move, size, copy, combine and remove |
| `js/app-hollow.js` | The second kernel: Hollow's checks, and combining on it |
| `js/app-import.js` | Cut in two, screw and threaded holes, importing, Repeat, print checks, the bed |
| `js/app-tools.js` | Choosing a tool, the Revolve board, and what a tap selects |
| `js/app-draw.js` | Drawing flat shapes, and outlines a section at a time |
| `js/app-gestures.js` | Pointer gestures and hovering |
| `js/app-ruler.js` | The Measurement and Angle tools |
| `js/app-panels.js` | Fields, fonts, the toolbar's panels, More, and Cut in two as a mode |
| `js/app-inspector.js` | Offset and Dome, Settings, and the Inspector's cards |
| `js/app-chrome.js` | The status line, the toolbar's state, the shapes rail, the view cube |
| `js/app-files.js` | Saving, opening, exporting and the autosave |
| `js/app-wiring.js` | Menus, the toolbar, keys, and starting the app |
| `js/live.js` | The order of a live pull's, rounding's or drawing pull's kernel steps (tested alone in `tests/live.test.mjs`) |
| `js/mesh-simplify.js` | Reads an STL as a mesh, mends its collapsed triangles and hairline gaps, takes triangles out of one that has too many, and takes one apart into its closed surfaces (tested alone in `tests/mesh-simplify.test.mjs`) |
| `js/view.js` | Three.js scene, camera, picking |
| `js/handles.js` | Move arrows, turning arcs, knobs and the ball at their middle |
| `js/numpad.js` | The number pad |
| `js/units.js` | Millimeters or inches: how every length is shown and typed (tested alone in `tests/units.test.mjs`) |
| `js/tips.js` | Tooltips on a long press, for touch screens |
| `js/icons.js` | The toolbar's line icons, the shape tiles' drawings and the 3D art in the Align, Mirror, Repeat, Round edges and Cut panels and the Face to face card |
| `js/geom.js` | Drawing planes, outlines, reading a display mesh (tested alone in `tests/drawing.test.mjs` and `tests/stroke.test.mjs`) |
| `js/kernel-core.js`, `js/kernel.worker.js`, `js/kernel.js` | Geometry operations, their worker, and the main-thread client |
| `js/sweep.js` | The display mesh of a face swept about an axis (coils, threaded rods, revolves), without the kernel |
| `js/files.js` | Writes STL and 3MF, reads 3MF (`readThreeMf`), download, autosave, added fonts (the files are tested alone in `tests/files.test.mjs`) |
| `js/beds.js` | The printers in Settings, with each one's bed and height limit, and custom beds, which have no height limit; what keeps an object from printing on a bed, and the words for it (tested alone in `tests/beds.test.mjs`) |
| `js/history-store.js` | Which undo steps are kept with the autosave, and how they come back (tested alone in `tests/history-store.test.mjs`) |
| `js/sweep-path.js` | Sweep: the Inspector's cards for it and what it asks of the kernel (tested alone in `tests/sweep-path.test.mjs`) |
| `js/objects.js` | Hiding, locking and grouping objects, as changes to a document (tested alone in `tests/objects.test.mjs`) |
| `js/svg.js` | Reads the outlines of an SVG file as one drawing |
| `js/trace.js` | Traces a picture's dark or light parts as one drawing, and its dialog (the tracing is tested alone in `tests/trace.test.mjs`) |
| `fonts/` | The built-in text fonts (OFL): Figtree 800, IBM Plex Mono 600, Manrope 800, Unbounded 700, and Noto Sans HK 700 for Chinese |
| `manual.html`, `manual/` | The user manual, its screenshots and the script that retakes them (see `manual/README.md`) |

## Not obvious

- The app bar's Manual link opens `manual.html` in the shared overlay (`/assets/manual-overlay.js`); the guide's Search uses `/assets/manual-search.js`.
  Keep the manual in step with the interface: its steps name tiles, tools and fields.
- Meshing is the slow part of most operations, above all on freeform faces, so the kernel keeps
  each face's triangles for as long as a shape shows that face (`faceCache` in
  `js/kernel-core.js`): a copy, and the faces a quick cut or merge leaves as they were, are not
  triangulated again. A move or turn does not mesh at all: the kernel's `place` only relocates
  the shape, and the app moves the display mesh it already has (`placed` in `js/app-kernel.js`).
- A face pull previews while it is dragged when the kernel is slow to build it: on a threaded
  rod's flat end (`isRodEnd` also recognizes one on a reshaped rod), on a solid with spline
  surfaces from the start, and on any solid once one of its pull steps takes longer than
  `SLOW_STEP_MS` (`js/live.js`); the result of a slow pull stays marked (`slowShapes`). An
  outward pull on a rod end draws the cap and its straight sides; other previews draw the
  outline of the cut or extension at the depth the wall allows. Release runs the exact
  operation. In a section the prism is closed off where it is cut, with its body's stencil
  marks and cut-away shell (`syncPullSection` in `js/view.js`), and overhang marks are those
  of the solid before the drag (`unsupported(shown)`). The first inward push measures the wall
  in the worker; on a rod, the worker uses the CAD surface directions to tell the straight
  extension's sides from the wall behind the cap. The measurement (`wallDepths` in
  `js/geom.js`) also gives the deepest ray: where it is more than `THROUGH_PAST` beyond the
  wall, as on a rod's end, Through is ruled out before the kernel is asked (`live.uneven`).
- Drawing pulls and roundings follow the same rule (`previewsDrag` in `js/live.js`): slow from
  the start on a solid with spline surfaces or one in `slowShapes`, or for text pulled from a
  solid's face (its letters took seconds before a drag moved), or once a step is slow. A
  drawing pull extrudes the drawing's filled areas as a prism (`previewExtrude` in
  `js/view.js`), solid where it makes or adds to a solid and an outline where it cuts or the
  view is sectioned; text round a round face stands straight out from the curve instead
  (`wrappedPrism`, `pulledPoints` in `js/geom.js`, its points worked out again at each step); a
  drawing with taper or twist is built at each step. A rounding or chamfer
  draws its outline on the solid as it was before the drag (`roundFrames` and `roundOutline` in
  `js/geom.js`): where it meets each face along the edge, and its section across the edge at
  the ends and the middle.
- `js/live.js` numbers each request and throws away answers older than the newest preview, and
  every answer once the operation is closed. Only the newest request waits while the kernel
  works. A released operation still working runs inside `run`, so Undo, another edit or an
  export waits for it.
- The curved faces of coils, threaded rods and revolved solids are not triangulated by the
  kernel, which takes it most of a second. Each is a curve turned about an axis, rising or not (a
  sweep), and `js/sweep.js` works its mesh out directly. The builders say what the sweep is
  (`swept`), each face is checked against it before it is drawn (`drawFace`), and it stays with
  the shape through moves, mirrors and scaling (`xform`). The faces a cut or a merge changes are
  the kernel's to triangulate again, and so is every export (`fine`). What a coil still waits
  for is the kernel cutting its ends flat. The kernel's `stats` counts both kinds of face, for
  the tests; `tests/sweep.test.mjs` tests `js/sweep.js` alone and needs no packages.
- A freeform face that is a whole patch of its surface (the side of a sweep along a freehand line
  or along one straight line, of a loft, of a twisted solid) is not left to the kernel's triangles either (`gridFace` in
  `js/kernel-core.js`): those come in every size and shape, which showed as dents and blotches in
  the shading, and in their tens of thousands where the section has a tight turn. It is drawn as
  a grid of the surface's own lines with the surface's own normals, rows set at half the display
  angle (at the full angle a twisted ring's volume, measured from the mesh, was half a percent
  out). A face trimmed by anything, such as a sweep's side at a corner of its line, is still the
  kernel's. Exports are the kernel's own, finer triangles as before.
- A sweep's side is fitted by the kernel in pieces along its line, 100 at most by default, and a
  freehand line needs more: past the limit the far end was fitted badly without a word, so
  `piped` asks for up to 1000 (`SetMaxSegments`).
- replicad's transforms and `makeCompound` delete the shapes they are given; `kernel-core.js`
  clones first. Kernel failures surface as WebAssembly exceptions, reported as `FAILED`.
- The build has no non-uniform scaling, so a solid keeps editable dimensions only until it is
  reshaped; after that it scales as a whole. An edge's length can still be set: the flat face
  that ends it squarely is moved (`resizeEdge`), and a plain round post or hole is remade.
- **Sweep all edges merges its pieces (`framed` in `js/kernel-core.js`)** one after another only when there are few: that took 45 s for a 64-sided prism. Many are merged in one go (`atOnce`), or else in pairs, and either is kept only where it reaches as far as its pieces and holds half their volume, since both can lose pieces without an error (a round frame on a gear in one go, a rack's end in pairs). A round frame on a gear still fails both and is refused.
- **Text on a round face** (a `CYLINDRE` face: `faceCylinder`, `wrappedLetters` in `js/kernel-core.js`)
  keeps the plane touching the cylinder at the middle of the words, n out of the material, and
  adds `wrap: { r, inner }`, so whatever moves or turns a drawing with its object moves it too. Its
  profile's `cx`, `cy` are measured over the surface. The kernel lays the letters on its own
  cylindrical surface, turned so its seam is behind the words, with replicad's exact unwrap
  (`sketchOnFace(face, 'original')`; mirrored first on a hole's wall, which runs the other way),
  thickens each letter along the surface normal (`MakeThickSolidBySimple`) and fuses or cuts them
  one at a time: a fuse of all the letters at once, reaching into the host, did nothing. Before
  that it checks the host still has that cylinder (`WRAP_MOVED`). The view bends the outline and
  fill onto the surface (`wrapPoint`, `splitTriangles` in `js/geom.js`); dragging slides it there
  (`rayOnWrap`). Knobs, the turn arrow, taper, twist, Through, duplicate, mirror and multiple
  selection are off for it.
- **A drawing pulled on a face starts a hair off it** (`FACE_LAP` in `extrude`): above it for a cut,
  into the solid for raised parts. Started exactly on a slanted face, a cut left a skin over part
  of what it cut (half of an engraved letter on a pyramid's side), and raised letters left part of
  the face inside them.
- **Text drawings mirror as their solids do**: a mirrored one has `mirrored: true`, which flips its
  letters across their own upright in `textDrawing` (`mirroredProfile` in `js/geom.js` also turns it).
- **Corners move by remaking the faces that meet there** (`movedCorners` in `js/kernel-core.js`),
  not by a boolean. Each such face must have a straight outer outline (`straightEdge`, which also
  takes a twisted patch's sides); holes with curved edges, such as letters on it, are kept whole,
  and its corners then move only within its plane (`faceOutlines`, `withCurvedHoles`). A cone's
  point (`coneTip`: where its straight edges meet and no curved one reaches, since this build cannot
  read a cone's apex) moves by lofting its foot to the new point, a ruled spline side whose point
  is offered again. The fold check compares only triangles of different faces: a pointed face's own
  triangles crowd and overlap a little. Movable corners of the object in focus are marked faintly
  (`showCornerHints` in `js/app-tools.js`, up to `CORNER_HINTS`). They are asked of the kernel only once a live drag rests, go
  with the object in a move's preview, follow a moved solid (`placed` moves a payload's `corners`),
  and are let go with their shape (`collect`). A solid's corners, moved, make a flat face where they still lie in one plane
  (holes kept), a bilinear patch where four do not (a ruled loft between two opposite sides run the
  same way: the WebAssembly build has no `BRepFill` or `GeomFill`), and flat triangles where more do not
  (`earClip` of the face as it was). The faces are sewn into a solid, which is refused where it
  is open, invalid or passes through itself within the box of the change (`meshFolds`; the build
  has no `BRepAlgoAPI_Check`). The app lists an object's movable corners once per shape
  (`corners`, `cornersOf` in `js/app-tools.js`) and keeps a selection of corners as points, since
  a remade solid numbers its vertices afresh. A drag is a live operation (`kind: 'corners'`) built
  at every step from the solid as it was, moved by the whole offset so far. Corners selected together lie in one plane, kept
  with the selection (`sel.plane`, from `planeWith` in `js/geom.js`) and drawn as a faint grid
  (`setCornerPlane` in `js/view.js`): the flat face the first was tapped on (`tappedFace` in
  `js/app-tools.js`) or the level one; a second keeps it where it lies on it, else the plane
  nearest level through both (`cornerPlane`); the third fixes it (`locked`), keeping the plane
  shown where it lies on it, else the plane through the three, and a corner off a fixed plane is
  refused. They slide across it, by the ball at their middle or by dragging one
  (`cornerSlideGesture`), in Snap steps along its own directions (`planeAxes`: u level, v up the
  slope), and its arrow pushes or pulls them off it (`cornerMoveGesture`). A move stays open, as
  a face's pull does: its fields (`cornerParts`, `setCornerPart` in `js/app-live.js`, named by
  `cornerPartNames`) show and take how far it has gone along u, v and n, and a drag goes on from
  there, all one undo step. A step's value numbers the offset it is at (`offsets`,
  `cornerOffset`), as the steps carry one number; `moveCorners` also takes a vector for each
  corner (`bys`). Once a step is slow, a drag previews (`previewCorners` in `js/view.js`: the
  solid as it was before the move, its display mesh's points and edges at the corners moved) and
  the solid is made once on release. A drag's steps ask for no list of the corners the solid can
  move next (`list: false`; the hints ask once it rests). A preview that would fold the mesh it
  shows through itself stays where it was (`movedMeshFolds` in `js/geom.js`): its faces crossed
  and flickered through one another. The kernel remakes faces its own way, so it can still refuse
  a move the preview allowed; then the move goes as far as it can, halving back toward the last
  that worked in Snap steps (`cornerHalfway` in `js/app-live.js`). Whether a step folds the solid
  through itself is asked of its display mesh (`foldsIn`), not of a second meshing; a step of a
  long box with engraved text went from 152 to 110 ms.
- **A live drag's label shows only the newest value the drag asked for** (`live.asked` in
  `liveHooks`): a step that landed after the pointer had passed it pulled the label back to its
  own value, and the label flickered between the two. It stays where the drag put it.
- The rail has three lists: Draw, Make and Solids (`buildShapes` in `js/app-chrome.js`). Make, in its own gold (`--p3-make`), holds Sweep and Revolve (`MAKE_LIST`): each chooses a drawing tool as the Draw tiles do (`TOOL_TILES`), but what is drawn makes a solid. The Solids list has the common solids, then Text, then the Parts menu (`SOLIDS` in `js/app-state.js`), each solid with flat sides before the round one it becomes with ever more sides: Prism then Cylinder, Pyramid then Cone. All four take a top diameter (`taperedOf`, `prismOf` in `js/kernel-core.js`); a pyramid is a prism with a top of 0, and tiles like it and Threaded rod are `PRESETS` of another kind. The card's kind names what a primitive now is (`shapeOf`: a cylinder with a top of 0 reads Cone). The Parts tile opens a menu and the Text tile a one-line box for the words, both beside the rail (`RAIL_MENUS`, `placeRailMenu`; they lie outside the rail, which scrolls and clips, and follow their tile as the rail scrolls). The Parts menu has Spring and Threaded rod, both coils (a spring's card offers round and diamond wire; the kernel's triangle wires are for the rod and older files), then Threaded hole (kind `tapped`: a block with the rod's thread grown by a clearance cut out of it), then the gears. A cylinder's Size card has Plain and Threaded (`setThreaded` in `js/app-commands.js`): Threaded swaps the primitive for a threaded rod of its diameter, height and placement, and Plain swaps it back. A circle pulled straight up keeps no sizes, so it is recognized from its mesh (`plainCylinder` in `js/geom.js`, `cylinderOf`). A threaded rod or hole makes the part that fits it beside it (`matchingPart` in `js/geom.js`, `addMatching`), from the toolbar's Fit tool or its card; a circle's threaded hole can be made with its rod (`holeWithRod`).
- A single selected solid shows size chips beside its box (`SIZE_CHIPS` in `js/app-state.js`; `renderSizes`, `placeSizes` in `js/app-sizes.js`), which edit what its Inspector fields edit, and knobs on its top corners (`cornerKnobs`, `cornerGesture`) that scale it evenly about the opposite bottom corner: a primitive's own lengths grow (`SCALED`, `scaleFromCorner`), anything else is scaled whole (`scaleBody`). A gear's module and a thread's pitch snap instead of the largest size (`snapSize`), and parts that fit and whose boxes overlap (gears of one module; a threaded rod and a hole of its thread) scale and move together about the same corner (`fits`, `fittingSet`, `fitsLinked`); typing one of the sizes that decide the fit (`FIT_SIZES`) scales the set the same way, about the middle of the typed part's base (`setPrim`). Every solid's Size card has one link for its sizes (`sizesLinked`, `sizesLink` in `js/app-inspector.js`), on at the start: linked, a primitive's typed length, in its card or a chip, scales it and the parts linked to it about the same point (`primSize` in `js/app-sizes.js`), and a reshaped solid's Width, Depth or Height scales it whole; unlinked, the size changes alone or stretches that way. Counts, angles, clearances and every size of an ISO thread change alone. The fit link shows the part's own icon (gear or rod), lit while on, so the two are not confused. A threaded hole's card draws it cut through its axis (`holeFigure`), as a coil's does (`coilFigure`). A selected group (the whole of it, `soleGroup`) has the same knobs and width, depth and height chips on the box around it all, and scales as one about the same point, each primitive by its own lengths and any other object whole, in one undo step. Each knob stays on its corner; one too near another on the screen is hidden (`crowd` in `js/handles.js`).
- A thread is PanPhy3D's own or ISO metric (`iso` on a rod's or hole's sizes, `holeIso` for a circle's hole), and
  `threadProfile` in `js/geom.js` gives its outline for both, for making it (`threadedRod` in `js/kernel-core.js`) and
  for the cards' drawings. PanPhy3D's is a point-out triangle with 45° sides, as deep as half its width along the axis
  (`wire`), so it prints standing up without support. ISO is ISO 68-1's basic profile (60° sides, flat crest and root),
  for metal fasteners; `ISO_THREADS` in `js/app-state.js` lists the coarse sizes M2 to M24. The Threaded rod, the
  Threaded hole (`tapped`) and the threaded hole a circle on a face makes (`threadHole`) all build that rod; a hole's is
  grown by `clear`, its outline moved out square to itself, and an ISO rod's is shrunk by its `clear` so a metal nut
  fits. A rod and a hole fit (`fits` in `js/app-sizes.js`) when both are PanPhy3D's or both ISO, of one diameter and
  pitch, and for PanPhy3D's of one `wire`. An ISO thread's sides lean 30° from level, so Show overhangs lets a curved
  overhang through when it is a band under 2 mm wide (`band` in `overhangsOf`), as it does a narrow flat ledge.
- Gears are primitives of kinds `gear` (spur), `rack` and `worm`. Each takes a module, and any two of one module mesh: teeth with 20° involute sides (straight on a rack and a worm's thread), a module above the pitch line and 1.25 below, and `BACKLASH` thinner at it, so printed teeth do not bind (`js/kernel-core.js`). A worm is the rack's tooth wound round its axis, built as a threaded rod is (`twisted`); a spur gear's straight teeth fit it only once one of the two is turned by the worm's lead angle, which its card shows.
- A revolved solid is a primitive of kind `revolve`: its drawing (`p.profile`, with `p.wall`) and
  angle are kept, with the axis at the origin of its matrix, so its angle can be changed until it
  is reshaped or scaled. The kernel leaves out what lies across the axis (`axisAreas`), so a
  circle centered on it makes a ball. Files from when an outline was revolved as it was drawn
  have `p.pts` instead, with each curve's range of points in `runs` and how far each arc bows in
  `bulges`; `revolved` still makes those.
- Text is a primitive of kind `text` built from font outlines. A solid cannot be made from an
  outline that overlaps or crosses itself, which variable fonts often have (screens fill them
  anyway), so `lettering` refuses such text with `BAD_TEXT`. The built-in fonts are latin
  subsets of the site's own OFL fonts as static TTFs with their overlaps removed: fontTools'
  `instantiateVariableFont(..., overlap=OverlapMode.REMOVE)` for variable ones, `removeOverlaps`
  for static ones (both need skia-pathops). Figtree is the kernel's own; the others are fetched
  the first time they are used (`fontReady`). Noto Sans HK is Google's variable font at weight
  700 with its overlaps removed, cut to the Traditional characters of Big5 (levels 1 and 2) and
  HKSCS that it has (17,574 Han characters, about 7 MB). Unlike the other fonts it is not downloaded when the app is installed for offline use:
  the service worker keeps it the first time it is used (`ON_DEMAND_ASSETS` in `sw.js`). Overlap removal leaves some outlines touching themselves at a point or along an edge,
  which the kernel cannot make solid: each such glyph is grown by 1 font unit all round
  (unioned with its outline stroked 2 units wide) until it can, so every character is checked
  by building it. Text with a character its font lacks is refused (`NO_GLYPH`) instead of
  showing an empty box.
- A mirrored copy keeps its own sizes when its shape is symmetric across its home x = 0 plane
  (`MIRROR_KEEPS`, and full revolves): its matrix is then the mirror times a flip in x, a plain
  turn and move.
- The drawing tools draw on the bed or a flat face in the view as it is; Bed, Front or Side
  (`drawOn`, none until one is tapped) turns the view square to the bed, or puts up an upright board
  through the middle of the model with its foot along the bottom of the view (`showUpright`,
  `view.faceRect`); a shape drawn there turns the view back and fits every object and drawing
  (`objectsBox`, also behind Fit and a reopened model); Round edges rounds
  or chamfers every edge of the selection except the seams of round faces, leaving out those that
  cannot take the size (the kernel's `fillet` with `most`, which halves a failing group of edges
  and tries each half again). A drawing starts only
  within the edges of the board that is up (Revolve, Front or Side, a sweep's section), or on a
  flat face, or within the bed (`drawSurface` in `js/app-draw.js`); a press anywhere else turns
  the view, so looking round with a drawing tool chosen draws nothing, and a tap there says why
  (a curved face, a locked object).
- A drawing on a face belongs to that object (`host`): it moves and turns with it (`movedPlane`), is
  deleted with it, and passes to the object that takes it in when objects are combined.
- A selected drawing on a face shows its distances from the face's two nearest straight edges that
  are not parallel (`distList`; a circle from its center, other shapes from their nearest point), and
  a Through chip that cuts a millimeter past the object's far side. A circle started near the
  middle of a face, or the center of a round edge or another drawing on it, starts on that center
  (`faceCenters`). A dragged drawing snaps to the same centers, and off any object to the
  centers of the drawings on its plane, the bed's middle on the bed and the line up through it on
  the Front or Side board (`boardCenters`).
- A selected drawing is reshaped by knobs on its outline (`sketchKnobs`, `knobGesture`): `profileKnobs`
  in `js/geom.js` says where they are and `knobChange` what dragging one makes of the profile, so both
  are tested without a browser. Rectangles, circles and polygons change by their own sizes; every
  other drawing is scaled about the far corner of the box around it (`scaledProfile`, which leaves a
  wall's thickness alone). What the kernel draws (`shown`) cannot follow a knob, so the new outline
  is drawn over it as a draft until the knob is let go. Knobs nearer than 20 px on the screen are
  hidden, corners winning over sides (`crowd` in `js/handles.js`), and the chips sit beside the
  drawing, clear of them (`besideKnobs`).
- An edge's Length moves the flat face at its end (`resizeLine` in the kernel). With its link button
  off (`edgeLinked`) it tapers instead (`taperLine`): the edge changes by half at each end, the face
  it borders that faces the camera (`taper`, a direction to the viewer) becomes a symmetric
  trapezoid, and each end face tilts about its far side.
- A drawing is `{ plane, profile, host }`, with an optional `wall` (`{ t, out }`: only a wall
  along the outline), `taper` and `axis` (it is beside a Revolve axis). Profiles: `rect`, `circle` (an ellipse with `ry`), `poly` (with
  `bulges`, how far each side bows out to the right of its way), `free` (one smooth loop, or
  `runs` of curve points among straight sides and arcs; a run that ends at `pts.length` ends on
  the first point), `text`, `shape` (an
  imported SVG: loops of straight sides and cubic curves, with holes), and `combo` (drawings combined into one). The kernel's `areasOf` turns any of them into
  outlines with holes; what a walled, text or combined drawing, or one beside the Revolve axis, looks like comes back from the kernel's
  `outline` and is kept as `shown`, which files do not carry.
- Cut in two is a mode (`state.cut`), not a menu, so the model can be worked on while its panel
  is open: it follows the selection (`syncCut`) and ends when no one object is selected. Its line
  lives only in that state, on the selected flat face; it is never a drawing in the document.
  A cut across an axis has a `slide` handle (`js/handles.js`) on its outline, dragged by
  `cutPlaneGesture`, and a Cut button floats beside the outline (`placeValues`).
  Files from when lines were drawings, or drawings were revolved about them (`spin`), still open:
  the lines are left out and those solids come in as plain ones.
- Section view is the view's alone (`setSection` in `js/view.js`): a clipping plane, with each
  solid closed off by a sheet drawn where the stencil buffer shows the cut looking into it.
  The half that is cut away is drawn again as a faint shell with its edges, clipped the other way.
  Dragging its dashed frame, or the grip (a slim double arrow in the frame's color) on its corner nearest the viewer (`nearestCorner` in `js/handles.js`), (`pickSectionFrame` in `js/view.js`, `sectionDragGesture` in `js/app-gestures.js`) moves the cut along its axis. A step of that moves the planes and keeps the materials (`slideSection`): new ones had their shaders compiled again.
- Picking needs the camera and what is placed by it as they will be drawn, not the drawing itself: `settle` in `js/view.js`
  puts them in place and leaves the redraw to its frame. Whether a point is hidden is asked of `inSight` there, a
  fraction of the cost of `pick`. An imported mesh has thousands of flat faces and corners, so anything that compares
  each with each goes through `cellsOf` in `js/geom.js` (`snapPoints`, and `facesMet` in `js/view.js`).
- Overhangs are read from the display mesh (`overhangsOf` in `js/geom.js`): triangles facing down
  more steeply than 45°. `unsupported` in `js/app-import.js` drops level faces that rest on the bed or
  on another object's flat top, flat overhangs under 2 mm wide (level or leaning, as Chinese
  strokes do), curved ones that drop under 1 mm (a small round) and curved bands under 2 mm wide (an ISO thread's sides). They are hatched in gray
  stripes of a fixed width on the screen, so that they show on an object of any color, and only while Show
  overhangs is on: they are no print warning (`problemsOf` in `js/beds.js`), since a slicer adds supports.
- The Measurement tool (`rulerPoint`, `rulerTap` and `rulerDragGesture` in `js/app-ruler.js`) changes nothing in the document. Its ends
  snap to the corners, straight-edge middles and round-edge centers `snapPoints` in `js/geom.js`
  reads from the display mesh, then to edges and faces, those of the object under the pointer
  first. From a flat face it reads straight across (`across`): an end on a parallel face, or close
  on the screen to straight out from it, is moved there, so a gap or thickness reads true. A round edge's size also comes from the
  mesh (`roundEdge`); a curved face's comes from the kernel (`faceSize`), which has no torus type,
  so a torus's tube is the circle through three points across it. The Angle tool's measurements
  (`kind: 'angle'`, corner `v`) share the same list, ends and snapping, without `across`. Ends move
  (`rulerEndGesture`) only while their own tool is on; a tap on a label or end with Select takes up that tool (`rulerGripAt`). A length parallel to a straight edge in view or
  a bed axis (`aligned`) glows (`rulerGlow` in `js/view.js`); an end on the bed,
  a face or an edge within `LINE_REACH` pixels of that catches there, staying on what it is on (`lineUp`): in the plane of the bed or a flat face, or where the line crosses an edge (`crossings`).
- Most actions live on the toolbar; the inspector describes the selection, and a drawing's card
  holds what makes a solid of it. Undo and Redo are round buttons on the canvas's top left corner (`.history`), Delete one on its bottom left (`.delete-btn`), the view cube on its bottom right, and Home view and Fit on its top right, which leaves the
  toolbar room for every tool at 1400 px and wider. The toolbar groups its tools as Select (Select several and Group), Combine, Copy, Arrange, Reshape,
  and Fit (the matching part of a threaded rod or hole), the last holding More. When it would wrap, buttons fold into its More menu one at a time in their
  `data-fold` order, a group left empty is hidden, and the last group shown has no line after it (`fitToolbar`).
- Freehand curves are second-class in the kernel: rounding one can fail or come back broken
  (`fillet` checks the result), and the kernel's volume of such a solid can be several percent
  out, so `meshOf` measures it from the display mesh.
- A face's outward normal comes from the display mesh too, so `pushPull` replaces it with the face's exact one (`exactNormal`): pushed in along a normal a few 1e-7 off, a turned cylinder's end was cut into slivers.
- A reshaped solid's own directions come from its display mesh (`frameOf`), which is single
  precision; turned by them, faces lie about 1e-8 off the bed's directions and a stretch fails, so
  the kernel reads the directions again from the flat faces (`exactFrame`).
- `hollowed` builds the shell itself, not through replicad, because the kernel's answer needs
  checking: walls too thick can return the solid unchanged or a hollow turned inside out, so each
  face that stays must have made an inner face no nearer than the wall. It tries joining inner
  faces to their neighbors, then to every face (needed where four faces meet at a corner, as on a
  chamfered box), then `flatShell`, which cuts the hollow of a convex flat-faced solid plane by
  plane (needed where a chamfer narrower than the wall would vanish), then `sideShell`. The kernel's
  walls fail on a side made of straight pieces round (a smooth loft's, which is creased between every
  two) and on the cone a loft between circles makes, whose seam is a curve. So a solid of one curved side
  between two flat ends, whose rows round the side are sections square to them, is cut in sections,
  each moved in within its plane (`insetSection`, a polygon offset whose pieces move further where the
  side leans), and the walls are made of the faces, with no boolean. Its thickness is checked against
  triangles through the side's sampled points, not with the kernel's distance, which took seconds;
  pieces found too near the side (where it bends) move further and the sections are made again.
  Text and a ball cannot be hollowed at all; `canHollow` finds that first, so Hollow is never offered there.
- Hollow runs on a second kernel worker (the checker, in `js/app-hollow.js`), never the main one: walls
  inside spline faces (coils, threads, lofts) take seconds to try. When an object is selected the
  checker gets a copy of the solid (`brep`, then `adopt`, which keeps face numbers) and asks
  `canHollow` of each flat face at the number pad's thinnest wall (`checkFlatFaces`); curved faces
  of lofts and coils never could be left open. A selected face is also asked for its thickest wall,
  halving from the last wall typed (`hollowCheck`), which becomes the pad's limit. The toolbar's
  Hollow is offered only for a face found to open (`canHollow`). The hollow
  itself is made there too (`hollowBrep`) and loaded into the main kernel. Calls to the checker
  can only be ended by stopping it, so each try is stopped after `CHECK_LIMIT` (it then counts as
  no) and a hollow after `HOLLOW_LIMIT`, and a try for a face no longer selected after a few
  seconds; the checker also stops after two idle minutes to free its engine (about 50 to 70 MB).
- Merge, Subtract and Intersect are tried first on the checker too (`combined` in `js/app-hollow.js`):
  two messy freehand solids can keep the kernel at them for minutes. The checker gets copies of
  the objects and makes the result (`boolBrep`), stopped after `BOOL_LIMIT` with nothing
  changed. A result that took under `REDO_LIMIT` is made again on the main kernel, which keeps
  the triangles of unchanged faces (loading a BREP triangulates every face again, three times
  slower on a threaded rod); a slower one is loaded from the checker's BREP.
- Offset (`offsetFace` in `js/kernel-core.js`) moves a flat face's outline in its plane with
  `offset2D`, rounded where it grows, and its holes the other way, then turns the result into an
  ordinary `shape` drawing on the face (marked `offset: true`, so it is named Offset outline):
  curved edges become short cubics, which is all a `shape` loop can hold. A smooth loft's end is one
  B-spline of straight pieces, on which `offset2D` fails, so such edges are first made the lines they are
  (`straightened`). Only an inset as deep as the face's largest inner circle (`inradius`) is refused as
  leaving nothing (`NO_OFFSET`); any other failure is the kernel's. The number pad for it is
  not one of the face's chips, so `renderDims` keeps it open while a face is selected.
- The model's name is part of the document (`doc.name`), so Undo after New model or Open file brings it back.
- Subtract cuts from the object every other one overlaps, by their boxes (`cutFrom`), else from
  the first picked, so cutters made with Repeat, which are selected first, still cut the object
  picked after them. The Inspector's Objects list stays under any selection, so an object hidden
  inside another can be added to it.
- An object may be hidden, locked or in a group (`hidden`, `locked` and `group` on a body; `js/objects.js`). Neither a hidden
  nor a locked object can be selected (`fixSelection`, `targetAt`), which is what keeps every command off them, so the Objects
  list's eye and padlock bring them back (`objectsCard`, `setMark`). A hidden object is not drawn, checked for printing or
  exported (`O.shownBodies`), and a drawing or measurement on it is hidden with it; the status bar counts the hidden ones,
  and a tap there shows them as ghosts for a moment (`flashHidden`, and `flash` in `js/view.js`); a locked one is still drawn, measured and
  in the way of a tap, but cannot be drawn on (`drawSurface`). A tap selects a group, then the tapped object alone
  (`O.tapped`). A group is hidden or locked as a whole and one left with a single object is no group: `setDoc` tidies every
  document (`O.tidied`). Copies of grouped objects make a group of their own (`O.copyGroups`), as each copy of a group Repeat makes does, a piece cut from a grouped
  object stays in its group, and a merge keeps the group only when everything merged was in it.
- Wheel zoom keeps the point under the pointer still: the surface there or, in a section, the cut
  face (`zoomAnchor` in `js/view.js`).
- A drawing on a face takes its plane from the tapped point on the display mesh, which can lie microns inside the solid, so `extrude` and `hole` first move it onto the flat face it lies on (`onFace` in `js/kernel-core.js`); otherwise a cut leaves a skin over its opening.
- The kernel's `bool` refuses a merge of objects that meet nowhere and a subtraction that takes nothing away (`APART`), and every pulled drawing is checked (`firm`), so an outline that crosses itself never becomes a solid. Where the objects' boxes already show it (no two meet, or for Intersect any two apart), the page refuses at once (`boxesApart` in `js/app-commands.js`): a hundred copies set apart in a row ran into the time limit before being refused.
- A drawing on a face goes with its object: moved and turned with it (`transformEach`), scaled with it about the same point (`scaledHosted`), moved with the end it lies on when the object is stretched (`stretchBody`), carried by a face that is pulled (`ridersOf`), and kept on an outermost face that moves when one of the object's sizes is typed (`reseated`). Other changes (a dome, a cut, a merge) leave it where it was.
- replicad lists a shape's faces or edges by comparing each with all before it, which took seconds on a solid of thousands of
  faces (6.6 of the 8.5 s to show a 3,700-face solid). `quickLists` in `js/kernel-core.js` replaces its two getters with ones
  that find repeats by hash, in the same order; a kernel test compares the two. Keep it when replicad is updated, or check
  that replicad's own are no longer slow.
- replicad's `fuse`, `cut` and `intersect` make OpenCascade's operation from the two shapes, which runs it, and then call
  `Build`, which runs it again, so every merge, cut and hole took twice as long. `onceBooleans` in `js/kernel-core.js`
  replaces the three with ones that run it once; a kernel test checks them. Keep it
  when replicad is updated, or check that replicad's own no longer build twice.
- Never call OpenCascade's `SimplifyResult`, which replicad tidies results with: it also joins the pieces of round edges,
  which broke one in ten merges with a ring or two balls, and spoiled the shapes that were merged, so that Undo brought
  back broken ones. `tidiedResult` joins faces and straight edges and leaves round ones in their pieces. `solidsBool`
  still checks the result's volume, tries the first solid in halves where it cannot be right (`inHalves`), and
  fails before it gives a wrong one. Merge and Subtract of several objects give
  the kernel all of them in one operation (`atOnce`): one after another, each step worked on all merged so far (twenty
  overlapping gears, 8 s rather than 1.8). Intersect still goes one by one, since OpenCascade's own takes what the first
  shares with any of the others.
- An STL comes in through `importStl` in `js/kernel-core.js`: OpenCascade's reader makes a face of each triangle, the faces
  are sewn into shells (`BRepBuilderAPI_Sewing`), flat neighbors are joined (`ShapeUpgrade_UnifySameDomain`) and each closed
  shell is made a solid (`ShapeFix_Solid`); replicad's own `importSTL` fails on this build, which reads a compound, not a
  shell. Every later step costs in proportion to the faces: on a desktop, 5,000 triangles of a curved mesh import in about
  1.1 s, cut in 0.8 s and save as 7 MB of BREP; 20,000 take 5.2 s, 2.8 s and 28 MB. `STL_LIMIT` (10,000) is set from that,
  with a tablet in mind. A few round parts have more than that: the app's own STL of a ball has 8,000 triangles, of a ring
  32,000, of a spring 190,000. So a mesh over the limit is taken down to it first, if the user agrees (`askSimplify` in
  `js/app-import.js`), by `simplified` in `js/mesh-simplify.js`: edges are collapsed, the one that moves the surface least
  first, and never where that would fold the surface or pinch it, so a closed surface stays closed. Those three then come
  in within 0.3% of their volume, in 2 to 4 s. Two faults are mended first, since each leaves a face of no area, which the
  kernel's edge lines (`edgesOf`) fail on: triangles with two corners in one place are dropped (`uncollapsed`), and gaps no
  more than 0.01 mm across are filled (`mended`). A wider gap is a real hole, and the STL is refused. A closed mesh is
  taken apart into its surfaces before any is made solid (`surfacesOf`, `solidsOf`), since one that faces inward is a cavity of
  the solid round it: the kernel alone makes a second solid of it. The object is marked `mesh` (kept in files), and so is anything combined with one or cut from one:
  a mesh's faces and edges are not selected (`targetAt`, which says why), Round edges, Dome, Hollow and Offset are not
  offered, the checker is not asked about its faces, its Size fields always scale it whole, and the view draws only its
  creases (`visibleEdgeLines`), not the edge round every triangle.
- A 3MF comes in through `importThreeMf` in `js/app-import.js`. The worker reads it first (`readThreeMf` in `js/files.js`,
  by hand, since a worker has no `DOMParser` and a model's text can be longer than a string may be), so the question about
  simplifying can be asked before anything is made solid (`importMeshes`). The reader follows the build's items through
  components and other model parts, each with its own unit. Pieces put together as one object come in as a group, not one
  solid, so each keeps its name and color. Bambu Studio, OrcaSlicer and PrusaSlicer keep names in their settings files,
  with which pieces are modifiers, support blockers or holes to take away (left out), and PrusaSlicer, which puts a whole
  object in one mesh, which triangles are whose. A project's filament colors are not read. The sizes a
  file states may be false, so what it unpacks to is counted as it comes (`UNPACKED_LIMIT`), and so are its triangles,
  objects and nested components.
  The solids of one mesh stay one object, merged where they overlap, as a slicer reads them, where an STL's are an object each. Each object
  may have `STL_LIMIT` triangles, since each is worked on by itself, and the file `FILE_LIMIT` (30,000), shared so that
  small objects keep all of theirs (`meshShares`): each 10,000 take 2 s, 40 MB of the engine's memory and 10 MB of BREP.
- A picture is traced on the main thread (`js/trace.js`), from its pixels made at most `TRACE_SIDE` (360) along the longer
  side: the border between inside and outside is followed along the pixels' edges, eased (`eased`: a corner between two
  runs of three pixels or more is the picture's own and stays exact; any other is a step, and the middles of the runs
  beside it take its place, which lie along the slant), straightened to within a pixel, and its points joined by straight
  sides at corners and curves elsewhere (`outlined`). The result is a `shape` profile, as an SVG gives, with the same
  limits on loops and sides. The dialog's threshold starts where it best parts dark from light (`fairThreshold`).
- Lengths are millimeters everywhere but on the screen. Settings' Units (`setUnits`, kept in `localStorage`) chooses how
  they are shown and typed, and everything that does either goes through `js/units.js`: text is made with `U.length` or
  `U.len`, never with a number and " mm"; `numField` converts a field whose unit is `mm`; `openPad` converts for the number
  pad; the chips are made again when the unit changes. The snap steps are round numbers in each unit (`U.snaps`), and a
  step from a file in the other unit becomes the one in the same place (`U.snapNow`). The nozzle stays in millimeters.
- The autosave keeps the last undo steps too (`js/history-store.js`): up to 5 steps before the document shown
  (`STEPS_KEPT`; each adds to the wait on opening), or fewer where the BREP text of the shapes they add would pass 6 MB.
  They are a second record, `history`, written in the same transaction as `model`, with each step as a file holds a
  model but `#key` in place of BREP text and its objects' ids beside it. On opening, the model is loaded first and then
  the steps behind it (`restoreHistory`), and the loader stays until both are back, so no Working… label follows it; a
  record that does not fit the model shown is ignored. A model left empty is saved without steps, so the app opens
  with nothing to undo. A shape's BREP text is asked of the kernel once and kept while
  the shape lives (`brepsOf`), so saving no longer serializes every body each time. Files (`.pp3d`) do not carry the
  steps, and what Redo would bring back is not kept. A save waits 0.9 s for the next change, unless the page is hidden or
  closed first (`visibilitychange` in `js/app-files.js`): then it is made at once, over a database kept open for it.
- Stop (`stopWork`, `recoverKernel` in `js/app-kernel.js`) appears in the Working… label once kernel work has gone on
  for two seconds. A kernel call cannot be ended, so the worker is stopped and a new one started (`restart` in
  `js/kernel.js`), which holds no shapes: they are loaded again from their BREP text, the model as it was at its last
  whole step and the steps before it that `stepsToKeep` allows (up to 20, `STOP_STEPS`), with every key the app keeps
  (documents, the clipboard, slow shapes, the moves and ends of measurements) changed to its new one. That is why `run`
  asks for the text of each shape now shown as soon as a command ends, ahead of the next. Work on the second kernel is
  stopped there alone. Added fonts are given to the new kernel again. Where the text of what is shown is missing, the
  model comes back from the autosave.
- The file inputs for Open file and Import list the kinds they accept, which gives a desktop picker its filter. The Files
  picker of an iPad or a phone grays out every file of a kind it has no name for, which is every STEP, STL, 3MF and
  `.pp3d` file, so on a touch device the list is taken off (`openPickers`) and `importFile` says so when a file is not one it takes.
- The engine's 6 MB file is most of a first open, so `panphy3d.html` fetches it itself as soon as the page is read, while
  the app's modules load, compiles it as it comes (`WebAssembly.compileStreaming`) and counts what has come for the
  loader's progress bar. `js/kernel.js` gives the compiled module to its first worker, which waits for it
  (`self.name === 'panphy3d-engine'`); any other worker (the checker, one started after Stop), or the first where the
  page's fetch failed, fetches the engine itself, by then from the cache, counting it the same way. Measured with nothing
  cached: ready in about 0.5 s where it took 0.72 s on a fast connection, and in 6.2 s where it took 6.6 s at 10 Mbit/s,
  where the size of the download is what counts.
- Updating replicad means changing both pinned URLs in `js/kernel.worker.js` together, with `WASM_BYTES` there (the
  size of the `.wasm` file) and the same URL and size in `panphy3d.html`; `tests/versions.test.mjs` checks the page
  against the worker.
