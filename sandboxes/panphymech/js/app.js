// PanPhyMech: application state, the run loop, undo, autosave, files and shortcuts.
(function (root) {
  // On a phone the app does not fit: it says so and sends the visitor back to the homepage.
  // The app never starts there. A window made that narrow later says the same until it is widened.
  if (root.matchMedia) {
    const narrow = root.matchMedia('(max-width: 599px), (max-height: 500px) and (pointer: coarse)');
    const started = !narrow.matches;
    const dialog = document.getElementById('dlg-phone');
    if (dialog && dialog.addEventListener) dialog.addEventListener('close', () => { if (narrow.matches) root.location.assign('/'); });
    if (narrow.addEventListener) {
      narrow.addEventListener('change', () => {
        if (narrow.matches) { if (!dialog.open) dialog.showModal(); } else if (started) dialog.close(); else root.location.reload();
      });
    }
    if (!started) { dialog.showModal(); return; }
  }
  const PPM = root.PPM;
  const S = PPM.scene;
  const G = PPM.graph;

  const SCENE_KEY = 'panphy-mech-scene-v1';
  const PREFS_KEY = 'panphy-mech-prefs-v1';
  // Set in ui.js once someone ticks Don't show again on the start card.
  const START_CARD_KEY = 'panphy-mech-start-card-hidden';
  const UNDO_LIMIT = 100;
  const STEP_SECONDS = 1 / 60;

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ } }
  };

  const $ = (id) => document.getElementById(id);
  const canvas = $('scene-canvas');

  const app = {
    canvas,
    scene: S.createScene(),
    sim: null,
    simStale: false,
    recorder: G.createRecorder(),
    selection: null,
    extra: [], // further selected objects, in the order they were picked
    // Connector ends fixed to the background ({ id, end }) and pulley wheels (link ids) caught
    // by a selection box: they move with the selected objects.
    anchors: { ends: [], wheels: [] },
    multiMode: false,
    hover: null,
    running: false,
    speed: 1,
    snap: true,
    display: { vectors: false, forces: false, trails: true, labels: false, grid: true },
    // How long arrows are drawn, as a multiple of their usual length, from 0.25 to 4.
    arrowLength: { vectors: 1, forces: 1 },
    // The graph starts closed on every visit; Graph opens it.
    graphOpen: false,
    graphHeight: null,
    graphGroup: 'energy',
    graphRange: null,
    track: { type: 'system' },
    emptyDismissed: store.get(START_CARD_KEY) === '1'
  };

  // ---------- Preferences ----------

  const SPEEDS = [0.1, 0.25, 0.5, 1, 2];
  // The speed to go back to, while a scene that sets its own (see useSceneSpeed) is open.
  let usualSpeed = null;
  (function loadPrefs() {
    let p = null;
    try { p = JSON.parse(store.get(PREFS_KEY) || 'null'); } catch (e) { p = null; }
    if (!p) return;
    if (p.display) Object.keys(app.display).forEach((k) => { if (typeof p.display[k] === 'boolean') app.display[k] = p.display[k]; });
    if (p.arrowLength) Object.keys(app.arrowLength).forEach((k) => { if (p.arrowLength[k] >= 0.25 && p.arrowLength[k] <= 4) app.arrowLength[k] = p.arrowLength[k]; });
    if (typeof p.snap === 'boolean') app.snap = p.snap;
    if (Number.isFinite(p.graphHeight)) app.graphHeight = p.graphHeight;
    if (SPEEDS.includes(p.speed)) app.speed = p.speed;
    if (SPEEDS.includes(p.usualSpeed)) usualSpeed = p.usualSpeed;
  })();
  function savePrefs() {
    store.set(PREFS_KEY, JSON.stringify({ display: app.display, arrowLength: app.arrowLength, snap: app.snap, graphHeight: app.graphHeight, speed: app.speed, usualSpeed }));
  }

  // ---------- Helpers used by the renderer and editor ----------

  app.poseOf = (b) => {
    if (app.sim && !app.simStale) {
      const p = app.sim.pose(b.id);
      if (p) return p;
    }
    return b;
  };
  // A joined pulley's winding while time runs, so drawings follow the simulated rope.
  app.poseOf.pulley = (id) => (app.sim && !app.simStale && app.sim.pulleyState ? app.sim.pulleyState(id) : null);
  // An overstretched spring as it is at this moment (see wornOf in scene.js).
  app.poseOf.spring = (l) => (app.sim && !app.simStale ? app.sim.wornOf(l.id) : l.worn);
  app.velocityOf = (b) => {
    if (!app.sim || app.simStale) return { vx: b.vx, vy: b.vy };
    const r = app.sim.readBody(b.id);
    return r ? { vx: r.vx, vy: r.vy } : null;
  };
  app.isSelected = (type, id) => !!(app.selection && app.selection.type === type && app.selection.id === id) || (type === 'body' && app.extra.includes(id));
  // Selected objects in the order they were picked (the first is the primary selection).
  app.selectedBodies = () => (app.selection && app.selection.type === 'body' ? [app.selection.id] : []).concat(app.extra);
  app.canEditGeometry = () => !app.running;

  let needsDraw = true;
  let needsGraph = true;
  app.requestDraw = () => { needsDraw = true; };
  app.requestGraph = () => { needsGraph = true; };

  app.setHint = (text) => { $('hint').textContent = text; };
  app.toast = (text, action) => app.ui.toast(text, action);

  // ---------- Building the simulation ----------

  function rebuild() {
    app.sim = PPM.physics.createSim(app.scene);
    app.simStale = false;
    app.graphRange = null;
    app.recorder.reset(app.scene, app.sim);
    needsDraw = true;
    needsGraph = true;
  }

  // Remove connectors whose objects are gone (a joined partner keeps a background end), and
  // selection or tracking of missing things.
  function tidyReferences() {
    S.tidyLinks(app.scene);
    const exists = (sel) => sel && (sel.type === 'body' ? !!S.bodyById(app.scene, sel.id) : sel.type === 'link' ? !!S.linkById(app.scene, sel.id) : true);
    if (app.selection && !exists(app.selection)) app.selection = null;
    app.extra = app.extra.filter((id) => S.bodyById(app.scene, id) && app.selection && app.selection.type === 'body');
    const bodySel = app.selection && app.selection.type === 'body';
    app.anchors = {
      ends: bodySel ? app.anchors.ends.filter(({ id, end }) => { const l = S.linkById(app.scene, id); return l && !l[end]; }) : [],
      wheels: bodySel ? app.anchors.wheels.filter((id) => { const l = S.linkById(app.scene, id); return l && l.kind === 'pulley'; }) : []
    };
    if (app.track.type !== 'system') {
      const ok = app.track.type === 'body'
        ? (() => { const b = S.bodyById(app.scene, app.track.id); return b && !b.fixed; })()
        : (() => { const l = S.linkById(app.scene, app.track.id); return l && l.kind === 'spring'; })();
      if (!ok) app.track = { type: 'system' };
    }
    ensureGroup();
  }

  function ensureGroup() {
    const groups = Object.keys(G.groupsFor(app.scene, app.track));
    if (!groups.includes(app.graphGroup)) app.graphGroup = groups[0] || 'energy';
  }

  // ---------- Undo ----------

  const undoStack = [];
  const redoStack = [];
  let lastUndoKey = null;
  let lastUndoTime = 0;
  const snapshot = () => JSON.stringify({ world: app.scene.world, bodies: app.scene.bodies, links: app.scene.links, nextId: app.scene.nextId });

  // Entries are { text, view, speed }: view is the camera, kept only where the whole scene
  // was replaced (an example, a file, Clear), so that Undo shows the old scene where it was,
  // and speed is the scene's own, if it had one.
  const undoEntry = (view) => ({ text: snapshot(), view: view ? { ...app.scene.camera } : null, speed: view && usualSpeed ? app.speed : null });
  function pushUndo(key, view) {
    const now = Date.now();
    if (key && key === lastUndoKey && now - lastUndoTime < 1500) { lastUndoTime = now; return; }
    undoStack.push(undoEntry(view));
    if (undoStack.length > UNDO_LIMIT) undoStack.shift();
    redoStack.length = 0;
    lastUndoKey = key || null;
    lastUndoTime = now;
  }
  app.canUndo = () => undoStack.length > 0;
  app.canRedo = () => redoStack.length > 0;

  // Fields that can change while time runs, without starting again from t = 0.
  const PARAM_KEYS = { body: ['mass', 'friction', 'staticFriction', 'restitution', 'crushForce', 'inertia', 'drag', 'dragModel', 'linearDragSource', 'linearDrag', 'viscosity', 'color', 'name', 'show'], link: ['k', 'rest', 'damping', 'speed', 'dir', 'torque', 'motor', 'name', 'length', 'elasticLimit', 'breakForce'], world: ['gravity', 'floorFriction', 'floorStaticFriction', 'floorRestitution', 'gpeZero', 'viscosity', 'dragModel', 'linearDragSource', 'linearDrag', 'drag'] };
  function setupSignature(data) {
    const strip = (o, keys) => { const c = { ...o }; keys.forEach((k) => delete c[k]); return c; };
    // A solid rod or rope is rebuilt from bodies, so its length and mass belong to the setup.
    const linkKeys = (l) => (l.solid ? PARAM_KEYS.link.filter((k) => k !== 'length') : PARAM_KEYS.link);
    // A joined end's stored point only records where the join was; it is not part of the setup.
    const bodyIds = new Set(data.bodies.map((b) => b.id));
    const link = (l) => { const c = strip(l, linkKeys(l)); ['a', 'b'].forEach((e) => { if (l[e] && !bodyIds.has(l[e])) delete c['l' + e]; }); return c; };
    return JSON.stringify({ w: strip(data.world, PARAM_KEYS.world), b: data.bodies.map((b) => strip(b, PARAM_KEYS.body)), l: data.links.map(link) });
  }

  function restore(entry) {
    const data = JSON.parse(entry.text);
    const live = app.sim && app.sim.t > 0 && setupSignature(data) === setupSignature(app.scene);
    if (live) {
      // Joined-pair solvers retain these objects and their attachment points.
      // Only parameters differ, so preserve those references during live undo/redo.
      Object.assign(app.scene.world, data.world);
      const restoreParams = (items, saved, keys) => items.forEach((item, i) => keys.forEach((key) => {
        if (Object.hasOwn(saved[i], key)) item[key] = saved[i][key]; else delete item[key];
      }));
      restoreParams(app.scene.bodies, data.bodies, PARAM_KEYS.body);
      restoreParams(app.scene.links, data.links, PARAM_KEYS.link);
    } else {
      app.scene.world = data.world;
      app.scene.bodies = data.bodies;
      app.scene.links = data.links;
    }
    app.scene.nextId = data.nextId;
    tidyReferences();
    if (live) {
      // Only parameters changed: keep the run going with the restored values.
      app.sim.syncParams();
    } else {
      app.running = false;
      rebuild();
    }
    if (entry.view) useSceneSpeed(entry.speed);
    afterChange();
    if (entry.view) { Object.assign(app.scene.camera, entry.view); app.cameraChanged(); }
  }
  // Move one entry from one stack to the other, and go to it.
  function step(from, to) {
    const entry = from.pop();
    to.push(undoEntry(entry.view));
    restore(entry);
    lastUndoKey = null;
  }
  // A command that changes the scene first ends whatever is being dragged.
  function endDrag() { if (app.editor && app.editor.endDrag) app.editor.endDrag(); }
  app.undo = function undo() {
    endDrag();
    if (undoStack.length) step(undoStack, redoStack);
  };
  app.redo = function redo() {
    endDrag();
    if (redoStack.length) step(redoStack, undoStack);
  };

  // ---------- Edits ----------

  // Editing the setup after time has run makes the current state the new start, keeping
  // every object's motion. Each time, a notice says so and offers Undo.
  function commitLiveIfNeeded() {
    if (!app.sim || app.sim.t <= 0) return false;
    const t = app.sim.t;
    const state = app.sim.capture();
    let moving = 0;
    app.scene.bodies.forEach((b) => {
      const s = state[b.id];
      if (!s) return;
      if (s.dents) b.dents = s.dents;
      if (b.fixed) return;
      b.x = s.x; b.y = s.y; b.angle = s.angle;
      b.vx = Math.abs(s.vx) < 1e-9 ? 0 : s.vx;
      b.vy = Math.abs(s.vy) < 1e-9 ? 0 : s.vy;
      b.omega = Math.abs(s.omega) < 1e-9 ? 0 : s.omega;
      if (Math.hypot(b.vx, b.vy) > 1e-3 || Math.abs(b.omega) > 1e-3) moving++; // resting jitter does not count
    });
    app.scene.links.forEach((l) => {
      if (!state[l.id]) return;
      if (l.kind === 'spring') l.worn = state[l.id].worn; else l.start = state[l.id];
    });
    rebuild();
    const keep = moving === 1 ? ' 1 object keeps moving.' : moving ? ` ${moving} objects keep moving.` : '';
    app.toast(`Edited at ${t.toFixed(2)} s, so this is now the start.${keep}`, { label: 'Undo', run: () => app.undo() });
    return true;
  }

  function afterChange(opts = {}) {
    // The start card is for an empty first visit; once something is built it stays away.
    if (app.scene.bodies.length) app.emptyDismissed = true;
    if (opts.fromInspector) app.ui.refreshFields(); else app.ui.renderInspector();
    app.ui.renderGraphControls();
    app.ui.syncToolbar();
    updateTime();
    needsDraw = true;
    needsGraph = true;
    scheduleSave();
  }

  // A change to the setup: objects, connectors, sizes, positions or starting velocities.
  app.edit = function edit(fn, opts = {}) {
    endDrag();
    pushUndo(opts.coalesce, opts.newScene);
    if (!opts.fresh) commitLiveIfNeeded();
    fn();
    tidyReferences();
    rebuild();
    afterChange(opts);
  };

  // A change to a parameter that applies at once, even mid-run.
  app.editParam = function editParam(fn, key, namesOnly = false, rerender = false) {
    pushUndo(key);
    fn();
    if (app.sim) {
      app.sim.syncParams();
      if (app.sim.t === 0) { app.graphRange = null; app.recorder.reset(app.scene, app.sim); }
    }
    if (rerender) app.ui.renderInspector(); else app.ui.refreshFields();
    if (!key || namesOnly) app.ui.renderGraphControls();
    app.ui.updateReadings();
    app.ui.syncToolbar();
    needsDraw = true;
    needsGraph = true;
    scheduleSave();
  };

  // Dragging on the canvas: one undo step and one rebuild per gesture.
  let gestureCommitted = false;
  let heldRedo = [];
  app.beginGesture = function beginGesture() {
    heldRedo = redoStack.slice();
    pushUndo(null);
    gestureCommitted = commitLiveIfNeeded();
    app.simStale = true;
  };
  // A drag that changed nothing (or was refused): drop its undo step, keep Redo, and redraw.
  app.cancelGesture = function cancelGesture() {
    if (!gestureCommitted) { undoStack.pop(); redoStack.push(...heldRedo); }
    tidyReferences();
    rebuild();
    afterChange();
  };
  let fieldsTimer = 0;
  app.gestureChanged = function gestureChanged() {
    needsDraw = true;
    if (!fieldsTimer) fieldsTimer = setTimeout(() => { fieldsTimer = 0; app.ui.refreshFields(); }, 80);
  };
  app.endGesture = function endGesture() {
    tidyReferences();
    rebuild();
    afterChange();
  };

  app.select = function select(sel) {
    const prev = app.selection;
    if (!sel || !prev || sel.type !== prev.type || sel.id !== prev.id) app.ui.closeQuick();
    app.selection = sel;
    app.extra = [];
    app.anchors = { ends: [], wheels: [] };
    if (sel) {
      const b = sel.type === 'body' ? S.bodyById(app.scene, sel.id) : null;
      const l = sel.type === 'link' ? S.linkById(app.scene, sel.id) : null;
      // The graph follows the selected moving object or spring.
      if ((b && !b.fixed) || (l && l.kind === 'spring')) app.trackObject({ type: sel.type, id: sel.id });
    }
    app.ui.renderInspector();
    app.ui.syncToolbar();
    needsDraw = true;
  };

  app.trackObject = function trackObject(track, openGraph) {
    app.track = track;
    ensureGroup();
    app.ui.renderGraphControls();
    if (openGraph && !app.graphOpen) app.setGraphOpen(true);
    if (openGraph) app.ui.renderInspector();
    needsGraph = true;
  };

  app.setGraphGroup = function setGraphGroup(g) {
    app.graphGroup = g;
    app.graph.hidden.clear();
    app.ui.renderGraphControls();
    needsGraph = true;
  };

  app.deleteSelection = function deleteSelection() {
    endDrag();
    const sel = app.selection;
    if (!sel) return;
    const ids = app.selectedBodies();
    const freeMotor = sel.type === 'link' && !(app.sim && app.sim.t > 0) ? S.linkById(app.scene, sel.id) : null;
    app.edit(() => {
      // A free motor deleted before time runs takes its starting spin with it.
      if (freeMotor && freeMotor.free) S.setFreeMotorSpin(app.scene, freeMotor, false);
      if (sel.type === 'body') ids.forEach((id) => S.removeBody(app.scene, id)); else S.removeLink(app.scene, sel.id);
      app.selection = null;
      app.extra = [];
    });
  };

  // Add an object to the selection, or take it out again.
  app.toggleInSelection = function toggleInSelection(id) {
    const sel = app.selection;
    if (!sel || sel.type !== 'body') { app.select({ type: 'body', id }); return; }
    if (sel.id === id) {
      if (app.extra.length) { app.selection = { type: 'body', id: app.extra.shift() }; } else { app.select(null); return; }
    } else if (app.extra.includes(id)) {
      app.extra = app.extra.filter((x) => x !== id);
    } else {
      app.extra.push(id);
    }
    app.ui.closeQuick();
    app.ui.renderInspector();
    app.ui.syncToolbar();
    needsDraw = true;
  };

  app.setMultiMode = function setMultiMode(on) {
    app.multiMode = on;
    app.ui.syncToolbar();
    app.setHint(on ? 'Selecting several' : app.editor.HINTS.select);
  };

  // Add what a selection box caught (S.boxContents) to the selection. Fixed connector ends
  // and pulley wheels count only alongside objects, which carry them when moved.
  app.addBoxToSelection = function addBoxToSelection(found) {
    const prev = app.selection && app.selection.type === 'body' ? app.selectedBodies() : [];
    const ids = prev.concat(found.bodies.filter((id) => !prev.includes(id)));
    if (!ids.length) { app.requestDraw(); return; }
    const keep = prev.length ? app.anchors : { ends: [], wheels: [] };
    const ends = keep.ends.concat(found.ends.filter((e) => !keep.ends.some((k) => k.id === e.id && k.end === e.end)));
    const wheels = keep.wheels.concat(found.wheels.filter((id) => !keep.wheels.includes(id)));
    if (!prev.length) app.select({ type: 'body', id: ids[0] });
    app.extra = ids.slice(1);
    app.anchors = { ends, wheels };
    app.ui.closeQuick();
    app.ui.renderInspector();
    app.ui.syncToolbar();
    needsDraw = true;
  };
  app.selectAll = function selectAll() {
    if (!app.scene.bodies.length) return;
    app.select(null);
    app.addBoxToSelection(S.boxContents(app.scene, { minX: -Infinity, minY: -Infinity, maxX: Infinity, maxY: Infinity }, app.poseOf));
  };
  app.isAnchorSelected = (id, end) => (end ? app.anchors.ends.some((e) => e.id === id && e.end === end) : app.anchors.wheels.includes(id));

  // ---------- Merge and subtract ----------

  // Move connector ends from old objects onto new ones, keeping their world positions.
  // pick(worldPoint, oldId) gives the new object for that end, or null to drop the connector.
  function remapLinks(oldBodies, pick) {
    const old = new Map(oldBodies.map((b) => [b.id, b]));
    const keep = [];
    app.scene.links.forEach((l) => {
      let ok = true;
      ['a', 'b'].forEach((end) => {
        const id = l[end];
        if (!id || !old.has(id)) return;
        const w = S.toWorld(old.get(id), l['l' + end]);
        const nb = pick(w, id);
        if (!nb) { ok = false; return; }
        l[end] = nb.id;
        l['l' + end] = S.toLocal(nb, w);
      });
      if (ok && l.a && l.a === l.b) ok = false; // both ends now on one object
      if (ok) keep.push(l);
    });
    app.scene.links = keep;
  }

  const SHAPE_FIELDS = ['w', 'h', 'r', 'sides', 'flip', 'paths', 'inertia', 'dents'];
  function asCustom(b, placed) {
    SHAPE_FIELDS.forEach((k) => delete b[k]);
    return Object.assign(b, { kind: 'custom', x: placed.x, y: placed.y, angle: 0, paths: placed.paths });
  }

  const drawnArea = (b, pose) => PPM.shapes.outlineArea(PPM.shapes.worldOutline(b, pose));

  app.canCombine = () => app.selectedBodies().length >= 2 && !app.running;

  app.mergeSelection = function mergeSelection() {
    if (!app.canCombine()) return;
    const ids = app.selectedBodies();
    const check = PPM.shapes.placeOutline(PPM.shapes.union(ids.map((id) => S.bodyById(app.scene, id)), app.poseOf));
    if (!check) { app.toast('These objects could not be merged.'); return; }
    // A shape that a saved scene could not hold would be gone after a reload.
    if (!S.parsePaths(check.paths)) { app.toast('These objects are too many or too far apart to merge into one.'); return; }
    let name = '';
    let apart = false;
    app.edit(() => {
      const bodies = ids.map((id) => S.bodyById(app.scene, id));
      const olds = bodies.map((b) => JSON.parse(JSON.stringify(b)));
      const multi = PPM.shapes.union(bodies);
      apart = multi.length > 1;
      const placed = PPM.shapes.placeOutline(multi);
      const primary = bodies[0];
      const fixed = bodies.some((b) => b.fixed);
      const mass = bodies.reduce((s, b) => s + b.mass, 0);
      asCustom(primary, placed);
      primary.mass = mass;
      primary.fixed = fixed;
      if (fixed) primary.color = 'slate';
      primary.name = name = S.nextName({ bodies: app.scene.bodies.filter((b) => !ids.includes(b.id)), links: app.scene.links }, 'Shape');
      app.scene.bodies = app.scene.bodies.filter((b) => b === primary || !ids.includes(b.id));
      remapLinks(olds, () => primary);
      app.selection = { type: 'body', id: primary.id };
      app.extra = [];
    });
    app.toast(apart ? `Merged into ${name}. The parts do not touch, but they now move as one rigid object.` : `Merged ${ids.length} objects into ${name}.`);
  };

  app.subtractSelection = function subtractSelection() {
    if (!app.canCombine()) return;
    const ids = app.selectedBodies();
    const cutterId = ids[ids.length - 1];
    const baseIds = ids.slice(0, -1);
    const cutterNow = S.bodyById(app.scene, cutterId);
    const touches = baseIds.some((id) => {
      const b = S.bodyById(app.scene, id);
      return Math.abs(PPM.shapes.outlineArea(PPM.shapes.difference(b, cutterNow, app.poseOf)) - drawnArea(b, app.poseOf(b))) > 1e-6 * Math.max(1, S.area(b));
    });
    if (!touches) { app.toast(`${cutterNow.name} (selected last) does not overlap the other objects, so there is nothing to cut.`); return; }
    const cutName = cutterNow.name;
    let removed = 0;
    let pieces = 0;
    app.edit(() => {
      const cutter = S.bodyById(app.scene, cutterId);
      baseIds.forEach((id) => {
        const base = S.bodyById(app.scene, id);
        const before = drawnArea(base);
        const multi = PPM.shapes.difference(base, cutter);
        const after = PPM.shapes.outlineArea(multi);
        if (Math.abs(after - before) <= 1e-6 * Math.max(1, before)) return;
        const old = JSON.parse(JSON.stringify(base));
        const parts = multi.map((poly) => PPM.shapes.placeOutline([poly])).filter(Boolean);
        if (!parts.length) { S.removeBody(app.scene, id); removed++; return; }
        // The largest part keeps the object (its name, id and connectors); others become new objects.
        parts.sort((p, q) => q.area - p.area);
        const total = parts.reduce((s, p) => s + p.area, 0);
        const made = [];
        parts.forEach((p, i) => {
          let b = base;
          if (i > 0) {
            b = JSON.parse(JSON.stringify(old));
            b.id = S.newId(app.scene, 'b');
            b.name = S.nextName(app.scene, old.name.replace(/\s+\d+$/, ''));
            app.scene.bodies.splice(app.scene.bodies.indexOf(base) + i, 0, b);
          }
          asCustom(b, p);
          b.mass = old.mass * (p.area / total);
          made.push(b);
        });
        pieces += made.length;
        // Each connector end goes to the part under it, or the nearest part.
        remapLinks([old], (w) => made.find((b) => S.containsPoint(b, w, 0.02)) || made.reduce((best, b) => (Math.hypot(b.x - w.x, b.y - w.y) < Math.hypot(best.x - w.x, best.y - w.y) ? b : best), made[0]));
      });
      S.removeBody(app.scene, cutterId);
      app.selection = null;
      app.extra = [];
    });
    app.toast(`Cut ${cutName} out${removed ? `; ${removed} object${removed === 1 ? ' was' : 's were'} cut away completely` : ''}${pieces > baseIds.length ? '; some objects split into separate pieces' : ''}.`);
  };

  // Copies taken during a run have the motion of that moment, as well as the place.
  const liveState = Object.assign((b) => {
    const pose = app.poseOf(b);
    const now = !b.fixed && app.sim && !app.simStale && app.sim.t > 0 ? app.sim.readBody(b.id) : null;
    return now ? { ...pose, vx: now.vx, vy: now.vy, omega: now.omega } : pose;
  }, { pulley: app.poseOf.pulley, spring: app.poseOf.spring });

  let clipboard = null;
  let pasteCount = 0;
  function insertCopy(fragment, offset) {
    app.edit(() => {
      const added = S.pasteFragment(app.scene, fragment, offset);
      app.selection = added.bodies.length ? { type: 'body', id: added.bodies[0] }
        : added.links.length ? { type: 'link', id: added.links[0] } : null;
      app.extra = added.bodies.slice(1);
    });
  }
  function copyOffset(fragment) {
    if (!fragment.bodies.length) return 0;
    const box = S.bounds({ bodies: fragment.bodies, links: [] });
    return Math.max(0.3, Math.min(box.maxX - box.minX, box.maxY - box.minY) + 0.1);
  }
  // A gear copied on its own would gear the same two wheels twice.
  const gearAlone = () => {
    const l = app.selection && app.selection.type === 'link' && S.linkById(app.scene, app.selection.id);
    if (l && l.kind === 'gear') { app.toast('A gear can’t be copied on its own. Select both wheels to copy them with their gear.'); return true; }
    return false;
  };
  app.copySelection = function copySelection() {
    if (gearAlone()) return;
    const fragment = S.copyFragment(app.scene, app.selection, app.extra, liveState);
    if (!fragment) return;
    clipboard = fragment;
    pasteCount = 0;
    app.toast('Selection copied. Press Ctrl+V or Command+V to paste.');
  };
  app.pasteSelection = function pasteSelection() {
    if (clipboard) insertCopy(clipboard, copyOffset(clipboard) * ++pasteCount);
  };
  app.duplicateSelection = function duplicateSelection() {
    if (gearAlone()) return;
    const fragment = S.copyFragment(app.scene, app.selection, app.extra, liveState);
    if (fragment) insertCopy(fragment, copyOffset(fragment));
  };

  app.rotateSelection = function rotateSelection(dir) {
    const sel = app.selection;
    if (!sel || sel.type !== 'body' || app.running) return;
    const b = S.bodyById(app.scene, sel.id);
    if (!b) return;
    app.edit(() => {
      const step = Math.PI / 12;
      const target = Math.round((b.angle + dir * step) / step) * step;
      app.ui.rotateBodyTo(b, target);
    }, { coalesce: `rotate ${sel.id}` });
  };

  app.removeDents = function removeDents(id) {
    app.edit(() => {
      delete S.bodyById(app.scene, id).dents;
      S.clearOverlaps(app.scene, id); // whole again, it may reach into what flattened it
    });
  };

  app.restoreSpring = (id) => app.edit(() => { delete S.linkById(app.scene, id).worn; });

  // Mirror the selected object left to right about its own center, with anything
  // hinged or glued to it, as rotation carries the same group.
  app.mirrorSelection = function mirrorSelection() {
    const sel = app.selection;
    if (!sel || sel.type !== 'body' || app.running || app.extra.length) return;
    const b = S.bodyById(app.scene, sel.id);
    if (!b) return;
    app.edit(() => S.mirrorBodies(app.scene, S.rigidGroup(app.scene, b.id), b.x));
  };

  // Arrow keys move every selected object (with what is hinged or glued to it) and any
  // connector ends and wheels a selection box caught.
  app.nudge = function nudge(dx, dy) {
    const sel = app.selection;
    if (!sel || sel.type !== 'body' || app.running) return;
    if (!S.bodyById(app.scene, sel.id)) return;
    app.edit(() => {
      const group = new Set();
      app.selectedBodies().forEach((id) => S.rigidGroup(app.scene, id).forEach((g) => group.add(g)));
      S.transformBodies(app.scene, group, (p, angle) => ({ x: p.x + dx, y: p.y + dy, angle }), app.anchors);
    }, { coalesce: `nudge ${app.selectedBodies().join(' ')}` });
  };

  app.clearScene = async function clearScene() {
    if (!app.scene.bodies.length && !app.scene.links.length) return;
    if (!(await app.ui.confirm('Clear the whole scene?', 'This removes every object and connector. You can undo it.', 'Clear scene', 'panphy-mech-clear-warning-hidden'))) return;
    app.emptyDismissed = true;
    app.edit(() => {
      app.scene.bodies = [];
      app.scene.links = [];
      app.selection = null;
    }, { fresh: true, newScene: true });
    app.running = false;
    useSceneSpeed();
    // A blank canvas starts from the default view, as on a first visit.
    app.fit();
    app.ui.syncToolbar();
    app.toast('Scene cleared.', { label: 'Undo', run: () => app.undo() });
  };

  function replaceScene(next, track, view, speed) {
    app.running = false;
    app.edit(() => {
      app.scene.world = next.world;
      app.scene.bodies = next.bodies;
      app.scene.links = next.links;
      app.scene.nextId = next.nextId;
      app.selection = null;
      if (track) app.track = track;
    }, { fresh: true, newScene: true });
    useSceneSpeed(speed);
    app.fit(view);
    app.ui.syncToolbar();
  }

  // Example scenes are ordinary .ppmech files in panphymech/examples/; index.json lists
  // them in menu order with their text, the object to graph and the view to frame.
  const EXAMPLES_DIR = 'panphymech/examples/';
  app.examples = null;
  app.loadExamples = async function loadExamples() {
    try {
      const res = await fetch(EXAMPLES_DIR + 'index.json');
      if (!res.ok) throw new Error(res.status);
      app.examples = await res.json();
    } catch (e) {
      app.examples = [];
    }
    app.ui.buildExamples();
  };

  app.openExample = async function openExample(i) {
    const ex = app.examples && app.examples[i];
    if (!ex) return;
    let next;
    try {
      const res = await fetch(EXAMPLES_DIR + ex.file);
      if (!res.ok) throw new Error(res.status);
      next = S.parse(await res.text()).scene;
    } catch (e) {
      app.toast('That example could not be loaded. Check your connection and try again.');
      return;
    }
    let track = { type: 'system' };
    const named = (list) => (ex.track && ex.track.name ? list.find((x) => x.name === ex.track.name) : null);
    const body = named(next.bodies), link = named(next.links);
    if (body) track = { type: 'body', id: body.id };
    else if (link) track = { type: 'link', id: link.id };
    replaceScene(next, track, ex.view, ex.speed);
    if (ex.track && ex.track.group) app.setGraphGroup(ex.track.group);
    // Choosing the group shows every series; an example may hide some to keep its graph clear.
    ((ex.track && ex.track.hide) || []).forEach((q) => app.graph.hidden.add(q));
    ensureGroup();
    app.ui.renderGraphControls();
    app.setHint('');
  };

  // ---------- Running ----------

  app.togglePlay = function togglePlay() {
    endDrag();
    if (!app.sim) rebuild();
    app.running = !app.running;
    lastFrame = performance.now();
    pace = newPace();
    app.editor.cancel();
    if (app.running) app.select(null);
    app.ui.syncToolbar();
    app.ui.renderInspector();
    needsDraw = true;
  };

  app.stepOnce = function stepOnce() {
    endDrag();
    if (app.running || !app.sim) return;
    app.sim.advance(STEP_SECONDS, (s) => app.recorder.sample(s));
    app.ui.syncToolbar();
    app.ui.updateReadings();
    updateTime();
    needsDraw = true;
    needsGraph = true;
  };

  app.reset = function reset() {
    endDrag();
    app.running = false;
    rebuild();
    tidyReferences();
    app.ui.syncToolbar();
    app.ui.renderInspector();
    updateTime();
  };

  app.setSpeed = function setSpeed(v) {
    app.speed = v;
    savePrefs();
  };
  // An example too quick to follow opens in slow motion. The usual speed comes back with
  // the next scene that does not set one.
  function useSceneSpeed(v) {
    if (v) { usualSpeed = usualSpeed || app.speed; app.speed = v; }
    else if (usualSpeed) { app.speed = usualSpeed; usualSpeed = null; }
    savePrefs();
  }

  // ---------- View ----------

  app.cameraChanged = function cameraChanged() {
    needsDraw = true;
    $('zoom-readout').textContent = `${Math.round(app.scene.camera.scale)} px/m`;
    scheduleSave();
  };

  app.zoomBy = function zoomBy(f) {
    app.editor.zoomAt(app.renderer.w / 2, app.renderer.h / 2, f);
  };

  // Frame the scene (or a given box), with the floor near the bottom of the view.
  let fitted = null; // the view Fit last left, to tell whether it has been moved since
  const untouched = () => fitted && fitted.scene === app.scene.camera && fitted.at === JSON.stringify(app.scene.camera);
  // The height the arrow sliders need, in pixels: 0 while they are hidden.
  const stripRoom = () => { const h = $('arrow-scales').offsetHeight; return h ? h + 12 : 0; };
  // Raise the fitted scene, if need be, so that the arrow sliders do not cover its lowest part.
  function clearStrip() {
    const cam = app.scene.camera;
    const room = stripRoom();
    if (room) cam.cy = Math.min(cam.cy, fitted.low + (app.renderer.h / 2 - room) / cam.scale);
    app.cameraChanged();
    fitted.at = JSON.stringify(cam);
  }
  app.fit = function fit(view) {
    const r = app.renderer;
    const found = view ? { box: view, far: [] } : S.fitBox(app.scene, app.poseOf);
    let bb = found.box || { minX: -4, maxX: 4, minY: 0, maxY: 4 };
    const minSpan = 3;
    const margin = 1.25;
    // The arrow sliders take a strip at the bottom, part of it from the margin there.
    const height = r.h - Math.max(0, stripRoom() - 0.1 * r.h);
    const scaleFor = (box) => S.clamp(Math.min(r.w / (Math.max(box.maxX - box.minX, minSpan) * margin), height / (Math.max(box.maxY - box.minY, minSpan * 0.6) * margin)), 4, 600);
    const cam = app.scene.camera;
    // Force arrows are drawn at a length in pixels, so their size in meters depends on the
    // scale being chosen: widen the box to hold them and their labels, and settle in a few passes.
    if (!view) {
      const objects = bb;
      for (let pass = 0; pass < 3; pass++) {
        const scale = scaleFor(bb);
        // Lengthened arrows are fitted at their usual length: zooming out would only lengthen them
        // further in meters, and leave the objects tiny.
        const pad = 22 / scale;
        bb = { ...objects };
        r.forceArrows(scale, Math.min(1, r.arrowLength('forces'))).forEach((a) => {
          bb.minX = Math.min(bb.minX, a.to.x - pad); bb.maxX = Math.max(bb.maxX, a.to.x + pad);
          bb.minY = Math.min(bb.minY, a.to.y - pad); bb.maxY = Math.max(bb.maxY, a.to.y + pad);
        });
      }
    }
    cam.scale = scaleFor(bb);
    cam.cx = (bb.minX + bb.maxX) / 2;
    const viewH = r.h / cam.scale;
    // With the floor in view, keep it near the bottom edge rather than mid-screen.
    cam.cy = app.scene.world.floor && bb.minY >= -1e-9 && bb.minY <= 1e-9 ? viewH * 0.4 : (bb.minY + bb.maxY) / 2;
    fitted = { scene: cam, view, low: bb.minY };
    clearStrip();
    if (found.far.length) {
      const f = found.far;
      const where = (i) => (Number.isFinite(i.x) ? ` (x = ${app.ui.fmt(i.x, 1)} m, y = ${app.ui.fmt(i.y, 1)} m)` : '');
      const names = f.slice(0, 2).map((i) => `${i.name}${where(i)}`).join(' and ');
      app.toast(`${names}${f.length > 2 ? ` and ${f.length - 2} more` : ''} ${f.length === 1 ? 'is' : 'are'} far from the rest of the scene and left out of the view. Reset, undo or delete to bring ${f.length === 1 ? 'it' : 'them'} back.`);
    }
  };

  app.setSnap = function setSnap(v) {
    app.snap = v;
    app.ui.syncToolbar();
    savePrefs();
  };

  app.setDisplay = function setDisplay(key, v) {
    app.display[key] = v;
    savePrefs();
    app.ui.refreshFields();
    needsDraw = true;
  };

  app.setArrowLength = function setArrowLength(key, k) {
    app.arrowLength[key] = k;
    savePrefs();
    needsDraw = true;
  };

  app.setGraphOpen = function setGraphOpen(open) {
    const cam = app.scene.camera, bottom = cam.cy - app.renderer.h / 2 / cam.scale;
    app.graphOpen = open;
    $('graph-panel').hidden = !open;
    app.ui.syncToolbar();
    savePrefs();
    resizeAll();
    // The graph takes its room from the bottom of the scene, where the floor is: fit again if the
    // view is still as Fit left it, or keep the bottom edge in place.
    if (untouched()) app.fit(fitted.view);
    else { cam.cy = bottom + app.renderer.h / 2 / cam.scale; app.cameraChanged(); }
  };

  // ---------- Files and exports ----------

  let saveTimer = 0;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.set(SCENE_KEY, S.serialize(app.scene)), 400);
  }

  function download(name, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const fileStem = (text) => (String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'data');

  app.saveFile = async function saveFile() {
    const text = JSON.stringify(app.scene, null, 1);
    const suggestedName = 'panphymech-scene.ppmech';
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const handle = await window.showSaveFilePicker({ suggestedName, types: [{ description: 'PanPhyMech scene', accept: { 'application/json': ['.ppmech'] } }] });
        const out = await handle.createWritable();
        await out.write(text);
        await out.close();
        app.toast(`Saved ${handle.name}.`);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    // Safari and Firefox do not offer the native picker; still let the user name the file.
    const name = window.prompt('Save scene as:', suggestedName);
    if (name === null) return;
    let filename = name.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, '-');
    if (!filename) return;
    if (!/\.ppmech$/i.test(filename)) filename += '.ppmech';
    download(filename, new Blob([text], { type: 'application/json' }));
  };

  app.openText = function openText(text) {
    let result;
    try {
      result = S.parse(text);
    } catch (e) {
      app.toast('That file is not a PanPhyMech scene.');
      return;
    }
    replaceScene(result.scene, { type: 'system' });
    if (result.skipped) app.toast(`Opened, but ${result.skipped} unsupported item${result.skipped === 1 ? ' was' : 's were'} skipped.`);
  };

  app.exportSvg = function exportSvg() {
    download('panphymech-scene.svg', new Blob([app.renderer.exportSvg()], { type: 'image/svg+xml' }));
  };

  app.exportPanPhyMD = function exportPanPhyMD() {
    const bytes = new TextEncoder().encode(app.renderer.exportSvg());
    const uri = 'data:image/svg+xml;base64,' + btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
    const markdown = `![Mechanics scene](${uri})`;
    const tab = window.open('/tools/panphymd.html#import=' + encodeURIComponent(JSON.stringify({ markdown })), '_blank');
    app.toast(tab === null ? 'The browser blocked the new tab. Allow pop-ups for this site, then try again.' : 'Scene image sent to PanPhyMD in a new tab.');
  };

  app.exportPng = function exportPng() {
    app.renderer.exportCanvas().toBlob((blob) => { if (blob) download('panphymech-scene.png', blob); }, 'image/png');
  };

  app.exportCsv = function exportCsv() {
    if (G.sampleIndices(app).length < 2) return;
    download(`panphymech-${fileStem(G.trackName(app.scene, app.track))}.csv`, new Blob([G.toCSV(app)], { type: 'text/csv;charset=utf-8;' }));
  };

  app.exportPlot = function exportPlot() {
    if (G.sampleIndices(app).length < 2) return;
    const win = window.open(G.panPhyPlotUrl(app), '_blank');
    if (!win) app.toast('Your browser blocked the new tab. Allow pop-ups for this site, or export a CSV instead.');
  };

  // ---------- Loop ----------

  let lastFrame = performance.now();
  let lastReadings = 0;
  let lastGraph = 0;
  const newPace = () => ({ due: 0, done: 0, real: 0 }); // s: simulated time wanted and covered, and real time
  let pace = newPace();

  function updateTime() {
    const t = app.sim ? app.sim.t : 0;
    $('time-readout').innerHTML = `<span class="t-prefix">t = </span>${t < 1000 ? t.toFixed(2) : t.toFixed(0)} s`;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = (now - lastFrame) / 1000;
    const dtReal = Math.min(elapsed, 0.05); // a long frame, or time in a hidden tab, is not made up for
    lastFrame = now;
    if (app.running && app.sim) {
      const t0 = app.sim.t;
      const budget = Math.max(200, Math.ceil((dtReal * app.speed) / app.sim.h) + 4);
      app.sim.advance(dtReal * app.speed, (s) => app.recorder.sample(s), Math.min(budget, 4000));
      // Whether the run keeps up, judged each second from the time it covered.
      pace.due += elapsed * app.speed; pace.done += app.sim.t - t0; pace.real += elapsed;
      if (pace.real >= 1) {
        const note = $('run-note');
        note.hidden = pace.done > 0.9 * pace.due;
        note.textContent = note.hidden ? '' : 'Running slower than real time';
        pace = newPace();
      }
      needsDraw = true;
      updateTime();
      if (now - lastReadings > 100) { lastReadings = now; app.ui.updateReadings(); }
      if (now - lastGraph > 66) { lastGraph = now; needsGraph = true; }
    } else if (!$('run-note').hidden) {
      $('run-note').hidden = true;
    }
    if (needsDraw) { needsDraw = false; app.renderer.draw(); if (app.ui.syncArrowScales() && untouched()) clearStrip(); }
    if (needsGraph && app.graphOpen) { needsGraph = false; app.graph.draw(); app.ui.updateLegend(); }
  }

  // ---------- Layout ----------

  function resizeAll() {
    app.renderer.resize();
    needsDraw = true;
    needsGraph = true;
  }

  function setGraphHeight(px) {
    const stage = document.querySelector('.stage').getBoundingClientRect().height;
    const h = Math.round(S.clamp(px, 140, Math.max(160, stage * 0.65)));
    app.graphHeight = h;
    $('graph-panel').style.flexBasis = h + 'px';
    resizeAll();
  }

  (function graphResizer() {
    const handle = $('graph-resize');
    let drag = null;
    handle.addEventListener('pointerdown', (e) => {
      drag = { y: e.clientY, h: $('graph-panel').getBoundingClientRect().height };
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', (e) => { if (drag) setGraphHeight(drag.h - (e.clientY - drag.y)); });
    const end = () => { if (drag) { drag = null; handle.classList.remove('is-dragging'); savePrefs(); } };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    handle.addEventListener('keydown', (e) => {
      const cur = $('graph-panel').getBoundingClientRect().height;
      if (e.key === 'ArrowUp') { setGraphHeight(cur + 20); savePrefs(); e.preventDefault(); }
      if (e.key === 'ArrowDown') { setGraphHeight(cur - 20); savePrefs(); e.preventDefault(); }
    });
  })();

  // ---------- Keyboard ----------

  // Whether the keyboard, not the pointer, put the focus where it is.
  let keyFocus = false;
  document.addEventListener('pointerdown', () => { keyFocus = false; }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) keyFocus = true; }, true);
  // Space belongs to a button reached with the keyboard, or in an open menu. A button that was
  // just clicked keeps the focus, but Space still plays. A switch, a choice or a color is the same.
  const onButton = (e) => { const b = e.target.closest && e.target.closest('button, summary, input:not([type="range"])'); return !!b && (keyFocus || !!b.closest('.menu')); };

  document.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    // Sliders, switches and choices take only their own keys: after using one, Space still plays and Ctrl+Z undoes.
    const typing = tag === 'INPUT' && !['range', 'checkbox', 'radio', 'color'].includes(e.target.type);
    if (typing || tag === 'SELECT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    // A focused graph or handle has already used the key.
    if (document.querySelector('dialog[open]') || e.defaultPrevented) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    if (mod && (k === 'z' || k === 'Z')) { e.preventDefault(); if (e.shiftKey) app.redo(); else app.undo(); return; }
    if (mod && (k === 'y' || k === 'Y')) { e.preventDefault(); app.redo(); return; }
    // With nothing selected, Copy is left to the browser (for text on the page).
    if (mod && k.toLowerCase() === 'c') { if (app.selection) { e.preventDefault(); app.copySelection(); } return; }
    if (mod && k.toLowerCase() === 'v') { e.preventDefault(); app.pasteSelection(); return; }
    // Ctrl+A selects the whole build only from the canvas; elsewhere it selects page text.
    if (mod && k.toLowerCase() === 'a' && document.activeElement === app.canvas) { e.preventDefault(); app.selectAll(); return; }
    if (mod) return;
    if (k === ' ') {
      if (onButton(e)) return;
      e.preventDefault();
      app.togglePlay();
      return;
    }
    if (k === 'Escape') {
      const hadMenu = app.ui.closeMenus();
      const hadSelection = !!app.selection;
      const cancelled = app.editor.cancel();
      if (!cancelled) app.select(null);
      // Esc leaves the full-screen scene only when it had nothing else to close.
      if (!hadMenu && !hadSelection && !cancelled && app.ui.sceneMax) app.ui.setSceneMax(false);
      return;
    }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); app.deleteSelection(); return; }
    if (k === '.') { app.stepOnce(); return; }
    if (k === 'v' || k === 'V') { app.editor.arm(null); app.editor.setTool('select'); return; }
    if (k === 'h' || k === 'H') { app.editor.setTool('pan'); return; }
    if (k === 'g' || k === 'G') { app.setSnap(!app.snap); return; }
    if (k === 'r' || k === 'R') { app.rotateSelection(e.shiftKey ? 1 : -1); return; }
    if (k === 'm' || k === 'M') { app.mirrorSelection(); return; }
    if (k === '0') { app.fit(); return; }
    if (k === '+' || k === '=') { app.zoomBy(1.25); return; }
    if (k === '-' || k === '_') { app.zoomBy(0.8); return; }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (arrows[k] && app.selection && app.selection.type === 'body' && document.activeElement === canvas) {
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.01;
      app.nudge(arrows[k][0] * step, arrows[k][1] * step);
    }
  });

  // ---------- Start ----------

  app.renderer = PPM.render.createRenderer(app, canvas);
  app.editor = PPM.editor.createEditor(app, canvas);
  app.graph = G.createGraph(app, $('graph-canvas'));
  app.ui = PPM.ui.createUI(app);
  app.loadExamples();

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const w = app.renderer.toWorld(e.clientX - rect.left, e.clientY - rect.top);
    $('cursor-readout').textContent = `x ${app.ui.fmt(w.x, 2)}  y ${app.ui.fmt(w.y, 2)} m`;
  });
  canvas.addEventListener('pointerleave', () => { $('cursor-readout').textContent = ''; });

  window.addEventListener('panphy:theme-change', () => {
    app.renderer.readColors();
    app.ui.renderLegend();
    needsDraw = true;
    needsGraph = true;
  });
  document.addEventListener('visibilitychange', () => { lastFrame = performance.now(); pace = newPace(); });
  new ResizeObserver(resizeAll).observe($('workspace'));
  new ResizeObserver(() => { needsGraph = true; }).observe($('graph-canvas'));
  window.addEventListener('pagehide', () => store.set(SCENE_KEY, S.serialize(app.scene)));

  let restored = false;
  const saved = store.get(SCENE_KEY);
  if (saved) {
    try {
      const { scene } = S.parse(saved);
      app.scene = scene;
      restored = scene.bodies.length > 0;
    } catch (e) { /* start empty */ }
  }
  if (app.graphHeight) $('graph-panel').style.flexBasis = app.graphHeight + 'px';
  $('graph-panel').hidden = !app.graphOpen;
  app.renderer.resize();
  app.renderer.readColors();
  rebuild();
  tidyReferences();
  app.ui.renderInspector();
  app.ui.renderGraphControls();
  app.ui.syncToolbar();
  app.editor.setTool('select');
  app.cameraChanged();
  updateTime();
  if (!restored) app.fit();
  requestAnimationFrame((t) => { lastFrame = t; frame(t); });

  PPM.app = app;
})(window);
