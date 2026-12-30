const BUILD_ID = '2026-12-30T14:11:52Z';
const CACHE_PREFIX = 'panphy-labs';
const PRECACHE_NAME = `${CACHE_PREFIX}-precache-${BUILD_ID}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}-runtime-${BUILD_ID}`;
// Large files that rarely change (Collision Lab hand tracking, about 30 MB, and
// PanPhy3D's CAD kernel, about 24 MB). They stay in
// ASSETS_TO_CACHE but are stored in their own cache, kept across builds, so a
// new build downloads them only when they are missing. Change
// STABLE_CACHE_VERSION whenever any of them changes; the repository checker
// enforces this.
const STABLE_CACHE_VERSION = 'mediapipe-0.10.32-replicad-1.2.1-notohk-1';
const STABLE_CACHE = `${CACHE_PREFIX}-stable-${STABLE_CACHE_VERSION}`;
const STABLE_ASSETS = [
  '/simulations/collision/collision_assets/models/hand_landmarker.task',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/vision_bundle.mjs',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_internal.js',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_internal.wasm',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_nosimd_internal.js',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_nosimd_internal.wasm',
  'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.js',
  'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.wasm',
  'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/replicad.js',
  'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/casting-BnJHCnOw.js'
];
const STABLE_ASSET_SET = new Set(STABLE_ASSETS);
// Large files few visitors need (PanPhy3D's Chinese font): not downloaded at install, but kept
// the first time they are fetched, in a cache that outlives builds, so they work offline from
// then on. They are served from that cache alone, never an older copy elsewhere. Change
// ON_DEMAND_CACHE_VERSION whenever any of them changes, so the next use fetches it afresh.
const ON_DEMAND_CACHE_VERSION = 'notohk-2';
const ON_DEMAND_CACHE = `${CACHE_PREFIX}-ondemand-${ON_DEMAND_CACHE_VERSION}`;
const ON_DEMAND_ASSETS = new Set([
  '/tools/panphy3d/fonts/noto-sans-hk-700-common.ttf'
]);
// Per-app content versions, stored in the precache so they survive worker restarts.
const APP_VERSIONS_KEY = '/__app-versions__';
// When this precache was filled and when each app's files were last compared
// with the server (see verifyAppFiles).
const PRECACHE_META_KEY = '/__precache-meta__';
const VERIFY_SETTLE_MS = 15 * 60 * 1000;
const VERIFY_INTERVAL_MS = 60 * 60 * 1000;
const CORS_REQUIRED_ASSETS = new Set([
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/lines/LineSegments2.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/lines/LineSegmentsGeometry.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/lines/LineMaterial.js',
  'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.js',
  'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.wasm',
  'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/replicad.js',
  'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/casting-BnJHCnOw.js'
]);

const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/assets/favicon.png',
  '/assets/apple-touch-icon.png',
  '/assets/panphy.png',
  '/assets/panphy-maskable.png',
  '/assets/labs-icon/v1/apple-touch-icon-180.png',
  '/assets/labs-icon/v1/apple-touch-icon-167.png',
  '/assets/labs-icon/v1/apple-touch-icon-152.png',
  '/assets/labs-icon/v1/icon-192.png',
  '/assets/labs-icon/v1/icon-512.png',
  '/assets/labs-icon/v1/icon-1024.png',
  '/assets/labs-icon/v1/icon-maskable-512.png',
  '/assets/labs-icon/v1/icon-maskable-1024.png',
  '/assets/theme.js',
  '/assets/manual-overlay.css',
  '/assets/manual-overlay.js',
  '/assets/manual-search.css',
  '/assets/manual-search.js',
  '/assets/three-textures.js',
  '/assets/theme-toggle.css',
  '/assets/theme-toggle.js',
  '/assets/fullscreen-button.css',
  '/assets/fullscreen-button.js',
  '/assets/math.js',
  '/assets/graph-range.js',
  '/assets/standalone-top.css',
  '/assets/sim-shell.css?v=20261217c',
  '/assets/sim-shell.js?v=20261217a',
  '/assets/design.css',
  '/assets/footer.css',
  '/assets/fonts/fonts.css',
  '/assets/fonts/figtree-normal-300-900-latin-ext.woff2',
  '/assets/fonts/figtree-normal-300-900-latin.woff2',
  '/assets/fonts/ibm-plex-mono-normal-400-cyrillic-ext.woff2',
  '/assets/fonts/ibm-plex-mono-normal-400-cyrillic.woff2',
  '/assets/fonts/ibm-plex-mono-normal-400-latin-ext.woff2',
  '/assets/fonts/ibm-plex-mono-normal-400-latin.woff2',
  '/assets/fonts/ibm-plex-mono-normal-400-vietnamese.woff2',
  '/assets/fonts/ibm-plex-mono-normal-500-cyrillic-ext.woff2',
  '/assets/fonts/ibm-plex-mono-normal-500-cyrillic.woff2',
  '/assets/fonts/ibm-plex-mono-normal-500-latin-ext.woff2',
  '/assets/fonts/ibm-plex-mono-normal-500-latin.woff2',
  '/assets/fonts/ibm-plex-mono-normal-500-vietnamese.woff2',
  '/assets/fonts/ibm-plex-mono-normal-600-cyrillic-ext.woff2',
  '/assets/fonts/ibm-plex-mono-normal-600-cyrillic.woff2',
  '/assets/fonts/ibm-plex-mono-normal-600-latin-ext.woff2',
  '/assets/fonts/ibm-plex-mono-normal-600-latin.woff2',
  '/assets/fonts/ibm-plex-mono-normal-600-vietnamese.woff2',
  '/assets/fonts/unbounded-normal-200-900-latin-ext.woff2',
  '/assets/fonts/unbounded-normal-200-900-latin.woff2',
  '/manifest.json',

  // Tools
  '/tools/panphymd.html',
  '/assets/sw-register.js',
  '/tools/panphymd/css/panphymd.css',
  '/tools/panphymd/js/state.js',
  '/tools/panphymd/js/utils.js',
  '/tools/panphymd/js/rendering.js',
  '/tools/panphymd/js/copy.js',
  '/tools/panphymd/js/ui.js',
  '/tools/panphymd/js/main.js',
  '/tools/panphymd/js/embedded-images.js',
  '/tools/panphymd/js/image-actions.js',
  '/tools/panphymd/js/page-preview.js',
  '/tools/panphymd/sample_doc.md',
  '/tools/panphymd/templates/math-basic.md',
  '/tools/panphymd/templates/math-calculus.md',
  '/tools/panphymd/templates/math-matrices.md',
  '/tools/panphymd/templates/math-table.md',
  '/tools/panphyplot.html',
  '/tools/panphyplot/css/panphyplot.css',
  '/tools/panphyplot/css/theme.css',
  '/tools/panphyplot/css/math-reference.css',
  '/tools/panphyplot/css/tour.css',
  '/tools/panphyplot/js/copy.js',
  '/tools/panphyplot/js/dialogs.js',
  '/tools/panphyplot/js/fit-core.js',
  '/tools/panphyplot/js/fit-worker.js',
  '/tools/panphyplot/js/fitting.js',
  '/tools/panphyplot/js/main.js',
  '/tools/panphyplot/js/legacy-import.js',
  '/tools/panphyplot/js/model.js',
  '/tools/panphyplot/js/panes.js',
  '/tools/panphyplot/js/plot.js',
  '/tools/panphyplot/js/project.js',
  '/tools/panphyplot/js/state.js',
  '/tools/panphyplot/js/stats.js',
  '/tools/panphyplot/js/tour.js',
  '/tools/panphyplot/js/ui.js',
  '/tools/panphyplot/js/vendor/math.min.js',
  '/tools/panphyplot/manual.html',
  '/tools/panphyplot/manual/manual.css?v=20261219',
  '/tools/panphyplot/manual/manual.js',
  '/tools/panphyplot/manual/bar-compare-dark.webp',
  '/tools/panphyplot/manual/bar-compare-light.webp',
  '/tools/panphyplot/manual/bar-data-dark.webp',
  '/tools/panphyplot/manual/bar-data-light.webp',
  '/tools/panphyplot/manual/bar-workspace-dark.webp',
  '/tools/panphyplot/manual/bar-workspace-light.webp',
  '/tools/panphyplot/manual/clear-dark.webp',
  '/tools/panphyplot/manual/clear-light.webp',
  '/tools/panphyplot/manual/columns-dark.webp',
  '/tools/panphyplot/manual/columns-light.webp',
  '/tools/panphyplot/manual/fit-dark.webp',
  '/tools/panphyplot/manual/fit-light.webp',
  '/tools/panphyplot/manual/formula-dark.webp',
  '/tools/panphyplot/manual/formula-light.webp',
  '/tools/panphyplot/manual/graph-dark.webp',
  '/tools/panphyplot/manual/graph-light.webp',
  '/tools/panphyplot/manual/mean-dark.webp',
  '/tools/panphyplot/manual/mean-light.webp',
  '/tools/panphyplot/manual/result-dark.webp',
  '/tools/panphyplot/manual/result-light.webp',
  '/tools/panphyplot/manual/table-dark.webp',
  '/tools/panphyplot/manual/table-light.webp',
  '/tools/panphyplot/manual/workspace-dark.webp',
  '/tools/panphyplot/manual/workspace-light.webp',
  '/tools/panphyplot/math_ref.html',
  'https://cdn.plot.ly/plotly-basic-2.29.1.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/highlight.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/default.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/monokai.min.css',
  'https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg-full.js',
  'https://cdn.jsdelivr.net/npm/marked@4.3.0/marked.min.js',
  'https://cdn.jsdelivr.net/npm/dompurify@3.4.16/dist/purify.min.js',
  'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
  'https://cdn.jsdelivr.net/npm/pagedjs@0.4.3/dist/paged.min.js',
  '/tools/panphytrack.html',
  '/tools/panphytrack/css/panphytrack.css',
  '/tools/panphytrack/js/analysis.js',
  '/tools/panphytrack/js/copy.js',
  '/tools/panphytrack/js/dom.js',
  '/tools/panphytrack/js/export.js',
  '/tools/panphytrack/js/main.js',
  '/tools/panphytrack/js/overlay.js',
  '/tools/panphytrack/js/panes.js',
  '/tools/panphytrack/js/plot.js',
  '/tools/panphytrack/js/points.js',
  '/tools/panphytrack/js/state.js',
  '/tools/panphytrack/js/theme.js',
  '/tools/panphytrack/js/tracking-core.js',
  '/tools/panphytrack/js/frame-times.js',
  '/tools/panphytrack/js/tracking.js',
  '/tools/panphytrack/js/ui.js',
  '/tools/panphytrack/js/video.js',
  '/tools/panphytrack/sample-bouncing-ball.mp4',
  '/tools/panphytrack/manual.html',
  '/tools/panphytrack/manual/manual.css?v=20261219',
  '/tools/panphytrack/manual/manual.js',
  '/tools/panphytrack/manual/workspace-light.webp',
  '/tools/panphytrack/manual/workspace-dark.webp',
  '/tools/panphytrack/manual/scale-light.webp',
  '/tools/panphytrack/manual/scale-dark.webp',
  '/tools/panphytrack/manual/origin-light.webp',
  '/tools/panphytrack/manual/origin-dark.webp',
  '/tools/panphytrack/manual/tracked-light.webp',
  '/tools/panphytrack/manual/tracked-dark.webp',
  '/tools/panphytrack/manual/results-light.webp',
  '/tools/panphytrack/manual/results-dark.webp',
  // PanPhy3D
  '/tools/panphy3d.html',
  '/tools/panphy3d/css/app.css?v=20261227c',
  '/tools/panphy3d/js/app.js?v=20261230a',
  '/tools/panphy3d/js/app-chrome.js?v=20261230a',
  '/tools/panphy3d/js/app-commands.js?v=20261230a',
  '/tools/panphy3d/js/app-document.js?v=20261230a',
  '/tools/panphy3d/js/app-draw.js?v=20261230a',
  '/tools/panphy3d/js/app-files.js?v=20261230a',
  '/tools/panphy3d/js/app-gestures.js?v=20261230a',
  '/tools/panphy3d/js/app-hinge.js?v=20261230a',
  '/tools/panphy3d/js/app-hollow.js?v=20261230a',
  '/tools/panphy3d/js/app-import.js?v=20261230a',
  '/tools/panphy3d/js/app-inspector.js?v=20261230a',
  '/tools/panphy3d/js/app-kernel.js?v=20261230a',
  '/tools/panphy3d/js/app-knobs.js?v=20261230a',
  '/tools/panphy3d/js/app-live.js?v=20261230a',
  '/tools/panphy3d/js/app-notes.js?v=20261230a',
  '/tools/panphy3d/js/app-panels.js?v=20261230a',
  '/tools/panphy3d/js/app-ruler.js?v=20261230a',
  '/tools/panphy3d/js/app-sizes.js?v=20261230a',
  '/tools/panphy3d/js/app-state.js?v=20261230a',
  '/tools/panphy3d/js/app-tools.js?v=20261230a',
  '/tools/panphy3d/js/app-values.js?v=20261230a',
  '/tools/panphy3d/js/app-context.js?v=20261230a',
  '/tools/panphy3d/js/context-rows.js?v=20261230a',
  '/tools/panphy3d/js/app-wiring.js?v=20261230a',
  '/tools/panphy3d/js/beds.js?v=20261230a',
  '/tools/panphy3d/js/corners.js?v=20261230a',
  '/tools/panphy3d/js/files.js?v=20261230a',
  '/tools/panphy3d/js/frame.js?v=20261230a',
  '/tools/panphy3d/js/geom.js?v=20261230a',
  '/tools/panphy3d/js/geom-align.js?v=20261230a',
  '/tools/panphy3d/js/geom-base.js?v=20261230a',
  '/tools/panphy3d/js/geom-corners.js?v=20261230a',
  '/tools/panphy3d/js/geom-mesh.js?v=20261230a',
  '/tools/panphy3d/js/geom-outline.js?v=20261230a',
  '/tools/panphy3d/js/geom-surface.js?v=20261230a',
  '/tools/panphy3d/js/handles.js?v=20261230a',
  '/tools/panphy3d/js/history-store.js?v=20261230a',
  '/tools/panphy3d/js/hinge.js?v=20261230a',
  '/tools/panphy3d/js/icons.js?v=20261230a',
  '/tools/panphy3d/js/kernel.js?v=20261230a',
  '/tools/panphy3d/js/kernel-base.js?v=20261230a',
  '/tools/panphy3d/js/kernel-core.js?v=20261230a',
  '/tools/panphy3d/js/kernel-corners.js?v=20261230a',
  '/tools/panphy3d/js/kernel-engine.js?v=20261230a',
  '/tools/panphy3d/js/kernel-lowpoly.js?v=20261230a',
  '/tools/panphy3d/js/kernel-mesh.js?v=20261230a',
  '/tools/panphy3d/js/kernel-outline.js?v=20261230a',
  '/tools/panphy3d/js/kernel-prims.js?v=20261230a',
  '/tools/panphy3d/js/kernel-pull.js?v=20261230a',
  '/tools/panphy3d/js/kernel-read.js?v=20261230a',
  '/tools/panphy3d/js/kernel-shell.js?v=20261230a',
  '/tools/panphy3d/js/kernel-sizes.js?v=20261230a',
  '/tools/panphy3d/js/kernel-sweep.js?v=20261230a',
  '/tools/panphy3d/js/kernel-thread.js?v=20261230a',
  '/tools/panphy3d/js/kernel.worker.js?v=20261230a',
  '/tools/panphy3d/js/live.js?v=20261230a',
  '/tools/panphy3d/js/low-poly.js?v=20261230a',
  '/tools/panphy3d/js/mesh-simplify.js?v=20261230a',
  '/tools/panphy3d/js/numpad.js?v=20261230a',
  '/tools/panphy3d/js/objects.js?v=20261230a',
  '/tools/panphy3d/js/rulers.js?v=20261230a',
  '/tools/panphy3d/js/svg.js?v=20261230a',
  '/tools/panphy3d/js/sweep.js?v=20261230a',
  '/tools/panphy3d/js/sweep-path.js?v=20261230a',
  '/tools/panphy3d/js/thin-walls.js?v=20261230a',
  '/tools/panphy3d/js/tips.js?v=20261230a',
  '/tools/panphy3d/js/trace.js?v=20261230a',
  '/tools/panphy3d/js/units.js?v=20261230a',
  '/tools/panphy3d/js/view.js?v=20261230a',
  '/tools/panphy3d/js/wall.js?v=20261230a',
  '/tools/panphy3d/fonts/figtree-800-latin.ttf',
  '/tools/panphy3d/fonts/ibm-plex-mono-600-latin.ttf',
  '/tools/panphy3d/fonts/manrope-800-latin.ttf',
  '/tools/panphy3d/fonts/unbounded-700-latin.ttf',
  '/tools/panphy3d/manual.html',
  '/tools/panphy3d/manual/manual.css?v=20261219',
  '/tools/panphy3d/manual/manual.js',
  '/tools/panphy3d/manual/box-dark.webp',
  '/tools/panphy3d/manual/box-light.webp',
  '/tools/panphy3d/manual/export-dark.webp',
  '/tools/panphy3d/manual/export-light.webp',
  '/tools/panphy3d/manual/hole-dark.webp',
  '/tools/panphy3d/manual/hole-light.webp',
  '/tools/panphy3d/manual/pot-hollow-dark.webp',
  '/tools/panphy3d/manual/pot-hollow-light.webp',
  '/tools/panphy3d/manual/pot-outline-dark.webp',
  '/tools/panphy3d/manual/pot-outline-light.webp',
  '/tools/panphy3d/manual/loft-dark.webp',
  '/tools/panphy3d/manual/loft-light.webp',
  '/tools/panphy3d/manual/mate-dark.webp',
  '/tools/panphy3d/manual/mate-light.webp',
  '/tools/panphy3d/manual/measure-dark.webp',
  '/tools/panphy3d/manual/measure-light.webp',
  '/tools/panphy3d/manual/angle-dark.webp',
  '/tools/panphy3d/manual/angle-light.webp',
  '/tools/panphy3d/manual/dome-dark.webp',
  '/tools/panphy3d/manual/dome-light.webp',
  '/tools/panphy3d/manual/lowpoly-dark.webp',
  '/tools/panphy3d/manual/lowpoly-face-dark.webp',
  '/tools/panphy3d/manual/lowpoly-face-light.webp',
  '/tools/panphy3d/manual/lowpoly-light.webp',
  '/tools/panphy3d/manual/gears-dark.webp',
  '/tools/panphy3d/manual/gears-light.webp',
  '/tools/panphy3d/manual/hinge-dark.webp',
  '/tools/panphy3d/manual/hinge-light.webp',
  '/tools/panphy3d/manual/objects-dark.webp',
  '/tools/panphy3d/manual/objects-light.webp',
  '/tools/panphy3d/manual/notes-dark.webp',
  '/tools/panphy3d/manual/notes-light.webp',
  '/tools/panphy3d/manual/more-dark.webp',
  '/tools/panphy3d/manual/more-light.webp',
  '/tools/panphy3d/manual/pot-pad-dark.webp',
  '/tools/panphy3d/manual/pot-pad-light.webp',
  '/tools/panphy3d/manual/pot-solid-dark.webp',
  '/tools/panphy3d/manual/pot-solid-light.webp',
  '/tools/panphy3d/manual/round-dark.webp',
  '/tools/panphy3d/manual/round-light.webp',
  '/tools/panphy3d/manual/sweep-dark.webp',
  '/tools/panphy3d/manual/sweep-edges-dark.webp',
  '/tools/panphy3d/manual/sweep-edges-light.webp',
  '/tools/panphy3d/manual/sweep-light.webp',
  '/tools/panphy3d/manual/text-dark.webp',
  '/tools/panphy3d/manual/text-light.webp',
  '/tools/panphy3d/manual/trace-dark.webp',
  '/tools/panphy3d/manual/trace-light.webp',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/lines/LineSegments2.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/lines/LineSegmentsGeometry.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/lines/LineMaterial.js',
  'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.js',
  'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.wasm',
  'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/replicad.js',
  'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/casting-BnJHCnOw.js',
  '/sandboxes/panphymech.html',
  '/sandboxes/panphymech/css/app.css',
  '/sandboxes/panphymech/examples/index.json',
  '/sandboxes/panphymech/examples/atwood.ppmech',
  '/sandboxes/panphymech/examples/car.ppmech',
  '/sandboxes/panphymech/examples/gear-train.ppmech',
  '/sandboxes/panphymech/examples/cart-pulley.ppmech',
  '/sandboxes/panphymech/examples/collision.ppmech',
  '/sandboxes/panphymech/examples/crumple-zone.ppmech',
  '/sandboxes/panphymech/examples/dominoes.ppmech',
  '/sandboxes/panphymech/examples/horizontal-spring.ppmech',
  '/sandboxes/panphymech/examples/newtons-cradle.ppmech',
  '/sandboxes/panphymech/examples/overstretched-springs.ppmech',
  '/sandboxes/panphymech/examples/pendulum.ppmech',
  '/sandboxes/panphymech/examples/projectile.ppmech',
  '/sandboxes/panphymech/examples/ramp.ppmech',
  '/sandboxes/panphymech/examples/terminal-velocity.ppmech',
  '/sandboxes/panphymech/js/app.js',
  '/sandboxes/panphymech/js/editor.js',
  '/sandboxes/panphymech/js/graph.js',
  '/sandboxes/panphymech/js/physics.js',
  '/sandboxes/panphymech/js/render.js',
  '/sandboxes/panphymech/js/scene.js',
  '/sandboxes/panphymech/js/shapes.js',
  '/sandboxes/panphymech/js/svg.js',
  '/sandboxes/panphymech/js/ui.js',
  '/sandboxes/panphymech/js/vendor/earcut.min.js',
  '/sandboxes/panphymech/js/vendor/planck.min.js',
  '/sandboxes/panphymech/js/vendor/polygon-clipping.min.js',
  '/sandboxes/panphymech/manual/build-1-dark.webp',
  '/sandboxes/panphymech/manual/build-1-light.webp',
  '/sandboxes/panphymech/manual/build-2-dark.webp',
  '/sandboxes/panphymech/manual/build-2-light.webp',
  '/sandboxes/panphymech/manual/build-3-dark.webp',
  '/sandboxes/panphymech/manual/build-3-light.webp',
  '/sandboxes/panphymech/manual/build-4-dark.webp',
  '/sandboxes/panphymech/manual/build-4-light.webp',
  '/sandboxes/panphymech/manual/build-5-dark.webp',
  '/sandboxes/panphymech/manual/gear-1-light.webp',
  '/sandboxes/panphymech/manual/gear-1-dark.webp',
  '/sandboxes/panphymech/manual/gear-2-light.webp',
  '/sandboxes/panphymech/manual/gear-2-dark.webp',
  '/sandboxes/panphymech/manual/gear-3-light.webp',
  '/sandboxes/panphymech/manual/gear-3-dark.webp',
  '/sandboxes/panphymech/manual/gear-4-light.webp',
  '/sandboxes/panphymech/manual/gear-4-dark.webp',
  '/sandboxes/panphymech/manual/gear-5-light.webp',
  '/sandboxes/panphymech/manual/gear-5-dark.webp',
  '/sandboxes/panphymech/manual/build-5-light.webp',
  '/sandboxes/panphymech/manual/file-dark.webp',
  '/sandboxes/panphymech/manual/file-light.webp',
  '/sandboxes/panphymech/manual/graph-dark.webp',
  '/sandboxes/panphymech/manual/graph-light.webp',
  '/sandboxes/panphymech/manual/inspect-dark.webp',
  '/sandboxes/panphymech/manual/inspect-light.webp',
  '/sandboxes/panphymech/manual/manual.css?v=20261219',
  '/sandboxes/panphymech/manual/manual.js',
  '/sandboxes/panphymech/manual/run-dark.webp',
  '/sandboxes/panphymech/manual/run-light.webp',
  '/sandboxes/panphymech/manual/workspace-dark.webp',
  '/sandboxes/panphymech/manual/workspace-light.webp',
  '/sandboxes/panphymech/manual.html',
  '/sandboxes/panphycircuits.html',
  '/sandboxes/panphycircuits/css/app.css',
  '/sandboxes/panphycircuits/examples/index.json',
  '/sandboxes/panphycircuits/examples/ammeter-and-voltmeter-connections.ppcir',
  '/sandboxes/panphycircuits/examples/capacitor-charging-and-discharging.ppcir',
  '/sandboxes/panphycircuits/examples/cell-switch-and-lamp.ppcir',
  '/sandboxes/panphycircuits/examples/full-wave-bridge-rectifier-and-oscilloscope.ppcir',
  '/sandboxes/panphycircuits/examples/led-with-a-current-limiting-resistor.ppcir',
  '/sandboxes/panphycircuits/examples/logic-gate-and.ppcir',
  '/sandboxes/panphycircuits/examples/npn-transistor-switch.ppcir',
  '/sandboxes/panphycircuits/examples/potentiometer-potential-divider.ppcir',
  '/sandboxes/panphycircuits/examples/series-and-parallel-resistors.ppcir',
  '/sandboxes/panphycircuits/js/app.js',
  '/sandboxes/panphycircuits/js/audio.js',
  '/sandboxes/panphycircuits/js/art-common.js',
  '/sandboxes/panphycircuits/js/art-realistic.js',
  '/sandboxes/panphycircuits/js/art-schematic.js',
  '/sandboxes/panphycircuits/js/circuit.js',
  '/sandboxes/panphycircuits/js/editor.js',
  '/sandboxes/panphycircuits/js/graph.js',
  '/sandboxes/panphycircuits/js/layout.js',
  '/sandboxes/panphycircuits/js/registry.js',
  '/sandboxes/panphycircuits/js/render.js',
  '/sandboxes/panphycircuits/js/solver.js',
  '/sandboxes/panphycircuits/js/ui.js',
  '/sandboxes/panphycircuits/js/units.js',
  '/sandboxes/panphycircuits/manual.html',
  '/sandboxes/panphycircuits/manual/manual.css?v=20261219',
  '/sandboxes/panphycircuits/manual/manual.js',
  '/sandboxes/panphycircuits/manual/realistic-light.webp',
  '/sandboxes/panphycircuits/manual/realistic-dark.webp',
  '/sandboxes/panphycircuits/manual/operate-light.webp',
  '/sandboxes/panphycircuits/manual/operate-dark.webp',
  '/sandboxes/panphycircuits/manual/meters-light.webp',
  '/sandboxes/panphycircuits/manual/meters-dark.webp',
  '/sandboxes/panphycircuits/manual/diagram-light.webp',
  '/sandboxes/panphycircuits/manual/diagram-dark.webp',
  '/sandboxes/panphycircuits/manual/file-light.webp',
  '/sandboxes/panphycircuits/manual/file-dark.webp',
  'https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js',
  '/tools/sound_analyzer.html',
  '/tools/tone_generator.html',

  // Simulations
  '/simulations/atomic_models.html',
  '/simulations/atomic_models/style.css?v=20261221a',
  '/simulations/atomic_models/app.js?v=20261227a',
  '/simulations/atomic_models/content.js',
  '/simulations/nuclear_decay.html',
  '/simulations/nuclear_decay/style.css?v=20261130e',
  '/simulations/nuclear_decay/app.js?v=20261227c',
  '/simulations/nuclear_decay/content.js',
  '/simulations/fission_fusion.html',
  '/simulations/fission_fusion/style.css?v=20261221a',
  '/simulations/fission_fusion/app.js?v=20261227a',
  '/simulations/fission_fusion/content.js?v=20261227a',
  '/simulations/electric_motors.html',
  '/simulations/electric_motors/style.css?v=20261227',
  '/simulations/electric_motors/app.js?v=20261221b',
  '/simulations/electric_motors/content.js',
  '/simulations/charges_in_fields.html',
  '/simulations/charges_in_fields/style.css?v=20261130e',
  '/simulations/charges_in_fields/app.js?v=20261227',
  '/simulations/charges_in_fields/content.js',
  '/simulations/star_life_cycle.html',
  '/simulations/star_life_cycle/style.css?v=20261221a',
  '/simulations/star_life_cycle/app.js?v=20261227a',
  '/simulations/star_life_cycle/content.js?v=20261227a',
  '/simulations/star_life_cycle/physics.js?v=20261227a',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js',
  '/simulations/ripple_tank.html',
  '/simulations/ripple_tank/app.css',
  '/simulations/ripple_tank/app.js',
  '/simulations/ripple_tank/physics.js',
  '/simulations/ripple_tank/shapes.js',
  '/simulations/ripple_tank/solver.js',
  '/simulations/superposition.html',
  '/simulations/superposition/app.css',
  '/simulations/superposition/app.js',
  '/simulations/superposition/physics.js',
  '/simulations/standing_wave.html',
  '/simulations/states.html',
  '/simulations/states/style.css?v=20261217a',
  '/simulations/states/app.js?v=20261227a',
  '/simulations/states/physics.js?v=20261221a',
  '/simulations/lorentz.html',
  '/simulations/lorentz/app.css',
  '/simulations/lorentz/app.js',
  '/simulations/lorentz/guide.css',
  '/simulations/lorentz/guide.js',
  '/simulations/lorentz/guides.js',
  '/simulations/lorentz/physics.js',
  '/simulations/lorentz/scenarios.js',
  '/simulations/lorentz_learn.html',
  '/simulations/collision.html',
  '/simulations/collision/styles.css?v=20261221b',
  '/simulations/collision/app.js?v=20261227',
  '/simulations/collision/physics.js?v=20261227',
  '/simulations/collision/collision_assets/models/hand_landmarker.task',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/vision_bundle.mjs',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_internal.js',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_internal.wasm',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_nosimd_internal.js',
  '/simulations/collision/collision_assets/mediapipe/tasks-vision-0.10.32/wasm/vision_wasm_nosimd_internal.wasm',

  // For Teachers
  '/for_teachers/timer.html',
  '/for_teachers/visualizer.html',
];

// Chrome hands open pages to a newer worker only once this one has no work left,
// so a repair or freshness check still downloading holds up Update. The page cancels
// that work when the switch is held up (see sw-register.js), and none of it may stall.
const BACKGROUND_FETCH_TIMEOUT_MS = 2 * 60 * 1000;
let backgroundWork = new AbortController();

function backgroundFetchSignal(cancel) {
  if (!cancel || !AbortSignal.any || !AbortSignal.timeout) return cancel;
  return AbortSignal.any([cancel, AbortSignal.timeout(BACKGROUND_FETCH_TIMEOUT_MS)]);
}

async function cachePrecacheAsset(cache, url, onlyMissing, version = BUILD_ID, cancel) {
  try {
    const resolvedUrl = new URL(url, self.location.origin);
    if (onlyMissing && await cache.match(resolvedUrl.href)) {
      return true;
    }

    const isSameOrigin = resolvedUrl.origin === self.location.origin;
    const isCorsRequired = CORS_REQUIRED_ASSETS.has(resolvedUrl.href);
    const requestModes = isSameOrigin
      ? ['same-origin']
      : (isCorsRequired ? ['cors'] : ['cors', 'no-cors']);

    for (const mode of requestModes) {
      if (cancel?.aborted) break;
      try {
        const fetchUrl = new URL(resolvedUrl.href);
        if (isSameOrigin) {
          fetchUrl.searchParams.set('v', version);
        }
        const res = await fetch(
          new Request(fetchUrl.href, {
            cache: 'no-store',
            mode,
            signal: backgroundFetchSignal(cancel)
          })
        );

        const isOpaque = res.type === 'opaque';
        if (res.ok || isOpaque) {
          if (isCorsRequired && isOpaque) {
            continue;
          }
          // A stable file is kept across builds, so never keep a page (such as a
          // network login page) in its place.
          if (STABLE_ASSET_SET.has(url) && (res.headers.get('Content-Type') || '').includes('text/html')) {
            break;
          }
          await cache.put(resolvedUrl.href, res);
          return true;
        }
      } catch (fetchErr) {
        // Try fallback mode (if available) before reporting the failure.
      }
    }
  } catch (error) {
    // Report the URL below so a malformed entry cannot abort the whole repair.
  }

  console.warn('Precache failed:', url);
  return false;
}

// Tell open pages how far an install has got, for the update banner (see sw-register.js):
// one message per whole percent. Files count equally, as their sizes are not known in advance.
function createProgressReporter(total) {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel('panphy-update-progress');
  let done = 0;
  let sent = -1;
  return () => {
    done += 1;
    const percent = Math.floor((done / total) * 100);
    if (percent === sent) return;
    sent = percent;
    channel.postMessage({ buildId: BUILD_ID, percent });
    if (done === total) channel.close();
  };
}

async function cachePrecacheAssets(onlyMissing = false, cancel, onFileDone = () => {}) {
  const [precache, stableCache] = await Promise.all([caches.open(PRECACHE_NAME), caches.open(STABLE_CACHE)]);
  // Stable files are fetched only when they are missing, whatever the build.
  const cacheOne = (url, missingOnly) => (STABLE_ASSET_SET.has(url)
    ? cachePrecacheAsset(stableCache, url, true, STABLE_CACHE_VERSION, cancel)
    : cachePrecacheAsset(precache, url, missingOnly, BUILD_ID, cancel));
  const results = await Promise.all(ASSETS_TO_CACHE.map(async (url) => {
    const cached = await cacheOne(url, onlyMissing);
    if (cached) onFileDone(); // A failed file counts once it has been retried.
    return { url, cached };
  }));
  let failed = results.filter((result) => !result.cached).map((result) => result.url);
  if (failed.length && !cancel?.aborted) {
    // One more try for the files a flaky connection dropped, before the old cache is cleared.
    const retried = await Promise.all(failed.map(async (url) => {
      const cached = await cacheOne(url, true);
      onFileDone();
      return { url, cached };
    }));
    failed = retried.filter((result) => !result.cached).map((result) => result.url);
  }
  return {
    cached: results.length - failed.length,
    failed
  };
}

// Which app a precached same-origin file belongs to. Keep in step with
// getAppGroup in assets/sw-register.js. shared dependencies are assigned below.
function getAssetGroup(pathname) {
  if (pathname === '/' || pathname === '/index.html') return 'core';
  if (pathname.startsWith('/assets/') || pathname === '/manifest.json') return 'shared';
  if (pathname.startsWith('/simulations/lorentz')) return 'lorentz';
  const match = pathname.match(/^\/[^/]+\/([^/.]+)/);
  return match ? match[1] : 'core';
}

// Shared files used by a subset of apps. Other shared files (theme, design,
// fonts, favicon, logo and registration script) are used throughout the site.
const SHELL_APPS = ['atomic_models', 'charges_in_fields', 'electric_motors', 'fission_fusion', 'nuclear_decay'];
const MANUAL_APPS = ['panphy3d', 'panphycircuits', 'panphymech', 'panphyplot', 'panphytrack'];
const SHARED_FILE_APPS = {
  '/assets/sim-shell.css': SHELL_APPS,
  '/assets/sim-shell.js': SHELL_APPS,
  '/assets/apple-touch-icon.png': [...SHELL_APPS, 'star_life_cycle'],
  '/assets/three-textures.js': [...SHELL_APPS, 'star_life_cycle', 'collision', 'panphy3d'],
  '/assets/math.js': [...SHELL_APPS, 'star_life_cycle', 'lorentz', 'panphymech', 'ripple_tank', 'superposition'],
  '/assets/graph-range.js': ['panphycircuits', 'panphymech'],
  '/assets/manual-overlay.css': MANUAL_APPS,
  '/assets/manual-overlay.js': MANUAL_APPS,
  '/assets/manual-search.css': MANUAL_APPS,
  '/assets/manual-search.js': MANUAL_APPS,
  '/assets/panphy-maskable.png': [],
  '/manifest.json': ['core']
};

function appUsesFile(group, pathname) {
  const owner = getAssetGroup(pathname);
  if (owner !== 'shared') return owner === group;
  if (pathname.startsWith('/assets/labs-icon/')) return group === 'core';
  if (pathname === '/assets/footer.css') return group !== 'core';
  if (pathname === '/assets/fullscreen-button.js') return group !== 'collision';
  return SHARED_FILE_APPS[pathname]?.includes(group) ?? true;
}

async function sha256Hex(data) {
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Cloudflare, which serves panphy.app, hides email addresses in pages behind a
// code that is different on every request. Blank those codes before hashing a
// page, or two copies of the same page would never match.
async function contentHash(response, pathname) {
  const data = await response.arrayBuffer();
  if (!(pathname.endsWith('/') || pathname.endsWith('.html'))) {
    return sha256Hex(data);
  }
  const text = new TextDecoder().decode(data)
    .replace(/(email-protection#|data-cfemail=")[0-9a-f]+/g, '$1');
  return sha256Hex(new TextEncoder().encode(text));
}

// One version per app, hashed from the precached bytes of its own files plus
// the shared ones, so an update prompt appears only in apps whose files changed.
// CDN files are left out: their URLs are version-pinned in same-origin files.
// Stable files count by STABLE_CACHE_VERSION, which changes with their content.
async function computeAppVersions() {
  const [cache, stableCache] = await Promise.all([caches.open(PRECACHE_NAME), caches.open(STABLE_CACHE)]);
  const local = ASSETS_TO_CACHE.map((url) => new URL(url, self.location.origin))
    .filter((url) => url.origin === self.location.origin);
  const files = await Promise.all(local.map(async (resolvedUrl) => {
    const key = resolvedUrl.pathname + resolvedUrl.search;
    let hash;
    if (STABLE_ASSET_SET.has(key)) {
      hash = await stableCache.match(resolvedUrl.href) ? STABLE_CACHE_VERSION : 'missing';
    } else {
      const cached = await cache.match(resolvedUrl.href);
      hash = cached ? await contentHash(cached, resolvedUrl.pathname) : 'missing';
    }
    return { pathname: resolvedUrl.pathname, line: `${key}=${hash}` };
  }));

  const groups = new Set(local.map((url) => getAssetGroup(url.pathname)));
  groups.delete('shared');
  const appVersions = {};
  await Promise.all([...groups].map(async (group) => {
    const lines = files.filter(({ pathname }) => appUsesFile(group, pathname))
      .map(({ line }) => line).sort().join('\n');
    appVersions[group] = (await sha256Hex(new TextEncoder().encode(lines))).slice(0, 16);
  }));
  return appVersions;
}

async function storeAppVersions() {
  try {
    const appVersions = await computeAppVersions();
    const cache = await caches.open(PRECACHE_NAME);
    await cache.put(APP_VERSIONS_KEY, new Response(JSON.stringify(appVersions), {
      headers: { 'Content-Type': 'application/json' }
    }));
    return appVersions;
  } catch (error) {
    console.warn('App versions unavailable:', error);
    return {};
  }
}

// Serve the saved per-app versions even after the worker restarts.
async function getAppVersions() {
  try {
    const cache = await caches.open(PRECACHE_NAME);
    const stored = await cache.match(APP_VERSIONS_KEY);
    if (stored) return await stored.json();
  } catch (error) {
    // Recompute below.
  }
  return storeAppVersions();
}

async function readPrecacheMeta(cache) {
  try {
    const stored = await cache.match(PRECACHE_META_KEY);
    if (stored) return { installedAt: 0, verified: {}, ...(await stored.json()) };
  } catch (error) {
    // Start again below.
  }
  return { installedAt: 0, verified: {} };
}

function writePrecacheMeta(cache, meta) {
  return cache.put(PRECACHE_META_KEY, new Response(JSON.stringify(meta), {
    headers: { 'Content-Type': 'application/json' }
  }));
}

// A deployment reaches GitHub's servers one at a time, so a worker installing
// during one can receive the new sw.js but old copies of other files. Those would
// stay in the precache, unnoticed, until the next build. To recover, compare one
// app's precached files (and the shared ones) with the server and replace any that
// differ. The page then offers a reload. Runs at most once an hour per app, and not
// until the deployment that installed this worker has had time to finish.
async function verifyAppFilesNow(group) {
  const cache = await caches.open(PRECACHE_NAME);
  const meta = await readPrecacheMeta(cache);
  const now = Date.now();
  if (now - meta.installedAt < VERIFY_SETTLE_MS || now - (meta.verified[group] || 0) < VERIFY_INTERVAL_MS) {
    return { checked: false, updated: 0 };
  }

  const urls = ASSETS_TO_CACHE
    .filter((url) => !STABLE_ASSET_SET.has(url))
    .map((url) => new URL(url, self.location.origin))
    .filter((url) => url.origin === self.location.origin)
    .filter((url) => appUsesFile(group, url.pathname))
    // A versioned shared file belongs to the apps' cached pages that name that version. Replacing its content while
    // checking one app would give every other app's older pages and scripts a newer stylesheet.
    .filter((url) => !(url.search && getAssetGroup(url.pathname) === 'shared'));

  const cancel = backgroundWork.signal;
  let fresh;
  try {
    fresh = await Promise.all(urls.map(async (url) => {
      // Cloudflare keeps scripts and stylesheets at its edge for hours, but not pages. A plain
      // request could bring a new page with old scripts; a fresh query string reaches the server.
      const fetchUrl = new URL(url.href);
      fetchUrl.searchParams.set('v', `verify-${now}`);
      const res = await fetch(new Request(fetchUrl.href, { cache: 'no-store', signal: backgroundFetchSignal(cancel) }));
      const isPage = url.pathname.endsWith('/') || url.pathname.endsWith('.html');
      // Never replace a file with an error page or a network login page.
      if (!res.ok || (!isPage && (res.headers.get('Content-Type') || '').includes('text/html'))) {
        throw new Error(`Unexpected response for ${url.pathname}`);
      }
      const cached = await cache.match(url.href);
      const [freshHash, cachedHash] = await Promise.all([
        contentHash(res.clone(), url.pathname),
        cached ? contentHash(cached, url.pathname) : ''
      ]);
      return freshHash === cachedHash ? null : { href: url.href, res };
    }));
  } catch (error) {
    // Offline or a partial answer: change nothing and try again next time.
    return { checked: false, updated: 0 };
  }

  const changed = fresh.filter(Boolean);
  await Promise.all(changed.map(({ href, res }) => cache.put(href, res)));
  if (changed.length) {
    await storeAppVersions();
  }
  const latestMeta = await readPrecacheMeta(cache);
  latestMeta.verified[group] = now;
  await writePrecacheMeta(cache, latestMeta);
  return { checked: true, updated: changed.length };
}

const verifyPromises = new Map();

function verifyAppFiles(group) {
  if (!verifyPromises.has(group)) {
    verifyPromises.set(group, verifyAppFilesNow(group).finally(() => verifyPromises.delete(group)));
  }
  return verifyPromises.get(group);
}

let precacheRepairPromise = null;

function repairPrecache() {
  if (!precacheRepairPromise) {
    precacheRepairPromise = cachePrecacheAssets(true, backgroundWork.signal)
      .then(async (result) => {
        await storeAppVersions();
        return result;
      })
      .finally(() => {
        precacheRepairPromise = null;
      });
  }
  return precacheRepairPromise;
}

// Cloudflare can keep an older sw.js at its edge for hours, so an update check can
// fetch a build older than the one already installed. Installing it would offer an
// "update" that goes backwards, and the next check, getting the newer sw.js, would
// offer another, again and again. A build older than any installed one gives up.
const BUILD_ID_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

async function newerBuildInstalled() {
  if (!BUILD_ID_PATTERN.test(BUILD_ID)) return false;
  const prefix = `${CACHE_PREFIX}-precache-`;
  return (await caches.keys()).some((name) => {
    const build = name.startsWith(prefix) ? name.slice(prefix.length) : '';
    return BUILD_ID_PATTERN.test(build) && build > BUILD_ID;
  });
}

// Install: pre-cache your core pages. Individual failures do not block the
// worker; the landing page can ask it to repair only the missing entries.
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (await newerBuildInstalled()) {
      throw new Error(`Build ${BUILD_ID} is older than an installed build; not installing it.`);
    }
    await cachePrecacheAssets(false, undefined, createProgressReporter(ASSETS_TO_CACHE.length));
    await storeAppVersions();
    await writePrecacheMeta(await caches.open(PRECACHE_NAME), { installedAt: Date.now(), verified: {} });
  })());
});

self.addEventListener('message', (event) => {
  if (event && event.data) {
    if (event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    } else if (event.data.type === 'CANCEL_BACKGROUND_WORK') {
      backgroundWork.abort();
      backgroundWork = new AbortController();
    } else if (event.data.type === 'DROP_PAGE_REQUESTS') {
      if (event.source?.id) dropPageRequests(event.source.id);
    } else if (event.data.type === 'REPAIR_PRECACHE') {
      const replyPort = event.ports && event.ports[0];
      event.waitUntil(
        repairPrecache()
          .then((result) => {
            if (replyPort) {
              replyPort.postMessage({ ok: result.failed.length === 0, ...result });
            }
          })
          .catch((error) => {
            console.warn('Precache repair failed:', error);
            if (replyPort) {
              replyPort.postMessage({ ok: false, cached: 0, failed: ASSETS_TO_CACHE });
            }
          })
      );
    } else if (event.data.type === 'VERIFY_APP') {
      const replyPort = event.ports && event.ports[0];
      if (replyPort && typeof event.data.group === 'string') {
        event.waitUntil(
          verifyAppFiles(event.data.group)
            .catch((error) => {
              console.warn('Freshness check failed:', error);
              return { checked: false, updated: 0 };
            })
            .then((result) => replyPort.postMessage(result))
        );
      }
    } else if (event.data.type === 'GET_VERSION_MAP') {
      const replyPort = event.ports && event.ports[0];
      if (replyPort) {
        event.waitUntil(getAppVersions().then((appVersions) => {
          replyPort.postMessage({ buildId: BUILD_ID, appVersions });
        }));
      }
    }
  }
});

// Activate: clear old caches, then claim clients.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    if ('navigationPreload' in self.registration) {
      await self.registration.navigationPreload.enable();
    }
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => {
      if (k.startsWith(CACHE_PREFIX) && k !== PRECACHE_NAME && k !== RUNTIME_CACHE && k !== STABLE_CACHE && k !== ON_DEMAND_CACHE) {
        return caches.delete(k);
      }
      return null;
    }));
    await self.clients.claim();
  })());
});

function getNavigationCandidates(requestUrl) {
  const candidates = [];
  const pathname = requestUrl.pathname;

  // Try exact route, then route with trailing slash handling.
  if (pathname === '/') {
    candidates.push('/');
    candidates.push('/index.html');
  } else {
    candidates.push(pathname);
    if (pathname.endsWith('/')) {
      candidates.push(`${pathname}index.html`);
    } else {
      candidates.push(`${pathname}/index.html`);
    }
  }

  return [...new Set(candidates)];
}

// Search only this SW version's caches (precache, then stable files, then runtime).
async function matchCurrentCaches(request) {
  const precache = await caches.open(PRECACHE_NAME);
  const hit = await precache.match(request);
  if (hit) return hit;
  const stableCache = await caches.open(STABLE_CACHE);
  const stableHit = await stableCache.match(request);
  if (stableHit) return stableHit;
  const runtime = await caches.open(RUNTIME_CACHE);
  return runtime.match(request);
}

// Sections whose pages always come from the network (no SW cache reads/writes).
// /gcsephy/ and /ibdpphy/ also have their own freshness workers.
const NETWORK_ONLY_SECTIONS = ['/beta', '/misc', '/fun', '/games', '/gcsephy', '/ibdpphy'];

function isNetworkOnlyPath(pathname) {
  return NETWORK_ONLY_SECTIONS.some((section) => pathname === section || pathname.startsWith(`${section}/`));
}

// A page from a network-only section is always the deployed version, so the files
// it loads come from the network too (falling back to the caches offline);
// otherwise it could pair new HTML with older precached /assets/ files.
async function isFromNetworkOnlyPage(clientId) {
  if (!clientId) return false;
  try {
    const client = await self.clients.get(clientId);
    return Boolean(client) && isNetworkOnlyPath(new URL(client.url).pathname);
  } catch {
    return false;
  }
}

// Navigation preload is on, so use its response rather than fetching the page twice.
async function fetchNavigation(event) {
  try {
    const preload = await event.preloadResponse;
    if (preload) return preload;
  } catch {
    // Fall through to a normal fetch.
  }
  return fetch(event.request);
}

// Fetch on behalf of a page, in a way the page can call off: a request that never
// finishes counts as this worker's work, and Chrome then holds back a newer worker.
const pageRequests = new Map(); // Client id: the controller of that page's requests.

function pageSignal(clientId) {
  if (!pageRequests.has(clientId)) pageRequests.set(clientId, new AbortController());
  return pageRequests.get(clientId).signal;
}

function fetchForPage(event) {
  const { referrer, referrerPolicy } = event.request; // Any option resets these two.
  return fetch(event.request, { signal: pageSignal(event.clientId), referrer, referrerPolicy });
}

function dropPageRequests(clientId) {
  pageRequests.get(clientId)?.abort();
  pageRequests.delete(clientId);
}

function putInRuntimeCache(event, request, response) {
  if (response && (response.ok || response.type === 'opaque')) {
    const copy = response.clone();
    event.waitUntil(caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)).catch(() => {}));
  }
}

// Fetch: cache-first for navigations and assets
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Don't try to cache non-GET (POST, etc.)
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;

  // Network-only sections, and Supabase API calls (leaderboards) so they stay fresh.
  if ((isSameOrigin && isNetworkOnlyPath(url.pathname)) || (!isSameOrigin && url.hostname.endsWith('.supabase.co'))) {
    // Only pages need the worker (for their preloaded response). The browser fetches the rest
    // itself, so a long request never counts as this worker's work and holds up an update.
    if (req.mode === 'navigate') event.respondWith(fetchNavigation(event));
    return;
  }

  // Files kept on first use: from their own cache, or fetched and kept there.
  if (isSameOrigin && ON_DEMAND_ASSETS.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(ON_DEMAND_CACHE);
      const kept = await cache.match(url.pathname);
      if (kept) return kept;
      // The version in the query keeps the CDN's copy of an older file out of a new version.
      const fresh = await fetch(`${url.pathname}?v=${ON_DEMAND_CACHE_VERSION}`, { signal: pageSignal(event.clientId) });
      if (fresh.ok) event.waitUntil(cache.put(url.pathname, fresh.clone()).catch(() => {}));
      return fresh;
    })());
    return;
  }

  // Navigations: Cache first, network next, cached homepage only as offline fallback
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const navigationCandidates = getNavigationCandidates(url);

      for (const candidate of navigationCandidates) {
        const cachedCandidate = await matchCurrentCaches(candidate);
        if (cachedCandidate) return cachedCandidate;
      }

      try {
        const fresh = await fetchNavigation(event);
        putInRuntimeCache(event, req, fresh);
        return fresh;
      } catch {
        const homeFallback = await matchCurrentCaches('/index.html');
        if (homeFallback) return homeFallback;
        return Response.error();
      }
    })());
    return;
  }

  // Assets (same-origin and cross-origin): cache-first, then fetch and store
  event.respondWith((async () => {
    if (await isFromNetworkOnlyPage(event.clientId)) {
      try {
        return await fetchForPage(event);
      } catch {
        return (await matchCurrentCaches(req)) || Response.error();
      }
    }

    const cached = await matchCurrentCaches(req);
    if (cached) {
      // Opaque responses cannot satisfy CORS requests (e.g. module scripts).
      if (!(req.mode === 'cors' && cached.type === 'opaque')) {
        return cached;
      }
    }

    try {
      const fresh = await fetchForPage(event);
      putInRuntimeCache(event, req, fresh);
      return fresh;
    } catch {
      return Response.error();
    }
  })());
});
