/* PanPhy3D: the app. Holds the model (solid bodies and flat drawings), its undo history and the
   selection; turns pointer gestures into geometry operations run by the kernel worker; and builds
   the inspector. Lengths are millimeters.

   The model is immutable: every change makes a new document that shares the unchanged bodies, so
   undo is a step back through `history`, and a live drag (pull, round, extrude) re-runs its
   operation from the document it started on.

   The app is in parts by area, which run in this order, each importing the one before it first,
   as the one file they were split from ran from its top to its foot:

     app-state.js       what every part shares: lists, state, the view, the kernel, helpers
     app-kernel.js      kernel calls, the life of shapes, the command queue, Stop
     app-document.js    the document and its history, and showing what changed
     app-knobs.js       handles of what is selected, and the knobs on a drawing
     app-values.js      a drawing's sizes beside it, and changing a drawing
     app-sizes.js       a selected solid's size chips and scaling handle
     app-live.js        live operations: pulling a face, rounding edges, pulling a drawing
     app-commands.js    the commands that add, move, size, copy, combine and remove
     app-hollow.js      the second kernel: Shell's checks, and combining on it
     app-hinge.js       a hinge, loose or on the walls of a box and its lid
     app-import.js      cut in two, screw and threaded holes, importing, Repeat, print checks, the bed
     app-tools.js       choosing a tool, the Revolve board, and what a tap selects
     app-draw.js        drawing flat shapes, and outlines a section at a time
     app-gestures.js    pointer gestures and hovering
     app-ruler.js       the Measurement and Angle tools, and a length typed
     app-notes.js       the Note tool
     app-panels.js      fields, fonts, the toolbar's panels, More, and Cut in two as a mode
     app-inspector.js   Offset and Dome, Settings, and the Inspector's cards
     app-chrome.js      the status line, the toolbar's state, the shapes rail, the view cube
     app-files.js       saving, opening, exporting and the autosave
     app-context.js     the menu of a right-click, or of a finger that rests on the model
     app-wiring.js      menus, the toolbar, keys, and starting the app

   A part exports what another uses. A `let` that another part sets has a setter beside it
   (set…), since an import cannot be assigned. */

// On a phone the app does not fit: it says so and sends the visitor back to the homepage. The app
// never starts there: its parts are not run, and the 3D engine (about 6 MB) is not fetched. The
// app bar's buttons, which would do nothing, are hidden by the same query (css/app.css).
const PHONE = window.matchMedia('(max-width: 599px), (max-height: 500px) and (pointer: coarse)');
if (PHONE.matches) {
  const dialog = document.getElementById('phone-dialog');
  dialog.addEventListener('close', () => window.location.assign('/'));
  dialog.showModal();
} else {
  // Where a part or a library does not come, or the browser has no WebGL, the loader says so rather than
  // going on for good. (An engine that does not come is told of in start.)
  import('./app-wiring.js?v=20261223i').then(({ start }) => start()).catch((error) => {
    console.error(error);
    const drawn = document.createElement('canvas').getContext('webgl2');
    document.getElementById('loader').classList.add('is-error');
    document.getElementById('loader-part').textContent = '';
    document.getElementById('loader-text').textContent = drawn ? 'PanPhy3D could not be loaded. Check the internet connection and reload the page.'
      : 'This browser cannot show 3D graphics: WebGL is turned off or not available.';
  });
}
