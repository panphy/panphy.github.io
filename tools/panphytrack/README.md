# PanPhyTrack

Manual and automatic video analysis. Entry point: `tools/panphytrack.html`. What each tool does is in the manual
(`manual.html`). This file is for whoever changes the code.

HTML, CSS and ES modules, no build step. The page holds the markup, and `js/main.js` starts the modules.

| File | Holds |
| --- | --- |
| `js/state.js` | The state that all modules share |
| `js/dom.js` | Page elements and canvas contexts |
| `js/analysis.js` | Positions, times, velocities and speed. Keep calculations here, away from the page |
| `js/tracking-core.js` | Image matching and prediction. No app state and no browser calls |
| `js/tracking.js` | A tracking run: seeking, canceling, adding marks |
| `js/video.js` | Importing, playback, frame stepping, frame-rate detection, filming rate |
| `js/frame-times.js` | Each frame's time, read from an MP4, MOV or WebM file. No app state |
| `js/points.js` | Marking, selecting, the table, undo and redo |
| `js/overlay.js` | Drawing on the video, scale, origin, ruler, protractor |
| `js/plot.js`, `js/theme.js` | Chart.js graphs and their theme colors |
| `js/copy.js`, `js/export.js` | Copying the graph, CSV, sending data to PanPhyPlot |
| `js/ui.js`, `js/panes.js` | Dialogs, menus, reset, shortcuts, the pane divider |

## When you change something

- **Modules import each other in circles,** so their top level must not call another module. Event listeners go in
  the `initialize…` functions that `main.js` calls.
- **Marks** store the video's playback time, so a new filming rate recalculates the analysis times. `markFrame` gives
  a mark's frame.
- **Unevenly timed videos** (phones film so) are stepped by the file's own frame times (`state.frameTimes`), taken up
  when the frames do not keep to the frame rate; evenly timed ones keep frame index ÷ frame rate. Without that list,
  a mark whose picture has a time of its own also stores it (`frameTime`), and `getMarkTime` uses it.
- **Seek to a frame** with `frameMiddle(index)`, never to the time it starts: files round their frame times. With the
  file's times, `showFrame` plays slowly up to a picture that a seek did not reach (Chrome, WebM).
- **Video timing:** keep the canceling of frame callbacks, and the saved first frame (`state.startingFrame`).
  Frame-rate detection plays the video for a moment.
- **A tracking run** is one undo step. A token (`state.trackRun`) drops replies that arrive after it stops.
- **Rulers and protractors** are not part of undo.
- **Any new file** goes in `ASSETS_TO_CACHE` in `sw.js` and in the app's offline requirements in `index.html`.
  Then bump `BUILD_ID`.
- **The interface:** retake the manual's screenshots ([`manual/README.md`](manual/README.md)).

## Tests

```sh
node --test tools/panphytrack/tests/regression.test.cjs
```

These mock the browser. Check video, tracking, undo and export in a real one too.
