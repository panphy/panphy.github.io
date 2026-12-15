// What a sweep asks of the kernel, what is taken of one from a file, and the line it follows as a
// drawing: no packages needed.
//   node --test tools/panphy3d/tests/sweep-path.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { FRAME_SECTIONS, SECTIONS, canOpen, chosenOf, cleanSweep, presetSection, sectionOf, sweepOf } from '../js/sweep-path.js';
import * as G from '../js/geom.js';

const poly = { kind: 'poly', pts: [[0, 0], [40, 0], [40, 30]] };
const ring = { kind: 'circle', cx: 0, cy: 0, r: 20 };
// Stand-ins for the app's own checks of a drawing.
const checks = { cleanProfile: (f) => (f && typeof f.kind === 'string' ? f : null), cleanWall: (w) => (w && w.t > 0 ? { t: w.t, out: w.out === true } : null), walled: ['rect', 'circle', 'poly', 'free'] };

test('only a polygon or a freehand outline can be followed without its closing side', () => {
  assert.equal(canOpen(poly), true);
  assert.equal(canOpen({ kind: 'free', pts: [] }), true);
  assert.equal(canOpen(ring), false);
  assert.equal(canOpen({ kind: 'rect', cx: 0, cy: 0, w: 1, h: 1 }), false);
});

test('a sweep asks for a round or square section of a size, or for a drawn one', () => {
  const choice = { section: 'square', size: 6, open: true };
  assert.deepEqual(sweepOf({ profile: poly, plane: {}, wall: { t: 1 } }, null, choice), { path: { profile: poly }, section: 'square', size: 6, open: true });
  // A circle has no closing side to leave out, and a drawn section has no size of the card's.
  assert.deepEqual(sweepOf({ profile: ring }, null, choice), { path: { profile: ring }, section: 'square', size: 6 });
  assert.deepEqual(sweepOf({ profile: ring }, { profile: poly, wall: { t: 1, out: false }, plane: {} }, { ...choice, open: false }),
    { path: { profile: ring }, section: { profile: poly, wall: { t: 1, out: false } } });
});

test('a common section is kept by name and size, or as the drawing it comes to with what made it', () => {
  const sizes = { size: 8, wall: 1.5 };
  assert.deepEqual(SECTIONS.map(([name]) => name), ['round', 'tube', 'square']);
  assert.deepEqual(sectionOf({ section: 'round', ...sizes }), { section: 'round', size: 8, preset: undefined });
  assert.deepEqual(sectionOf({ section: 'square', ...sizes }), { section: 'square', size: 8, preset: undefined });
  // A tube is a circle with a wall inside it; only the sizes it has are kept with it.
  assert.deepEqual(sectionOf({ section: 'tube', ...sizes }), { section: { profile: { kind: 'circle', cx: 0, cy: 0, r: 4 }, wall: { t: 1.5, out: false } }, size: undefined, preset: { name: 'tube', size: 8, wall: 1.5 } });
  // Along every edge of a solid: round, square or a diamond, a square on its corner, 8 from corner to corner.
  assert.deepEqual(FRAME_SECTIONS.map(([name]) => name), ['round', 'square', 'diamond']);
  assert.deepEqual(sectionOf({ section: 'diamond', ...sizes }), { section: { profile: { kind: 'poly', pts: [[4, 0], [0, 4], [-4, 0], [0, -4]] } }, size: undefined, preset: { name: 'diamond', size: 8 } });
  // A name that is none of them comes to a round one.
  assert.deepEqual(sectionOf({ section: 'flat', ...sizes }), { section: 'round', size: 8, preset: undefined });
  // Every one of them is a drawing with an outline, or one the kernel knows by name.
  for (const [name, , has] of [...SECTIONS, ...FRAME_SECTIONS]) {
    const drawn = presetSection({ name, ...sizes });
    assert.equal(Boolean(drawn), !['round', 'square'].includes(name), name);
    assert.equal(has[0], 'size');
    if (drawn && drawn.profile.pts) assert.ok(G.polygonArea(G.outline2d(drawn.profile)) > 0, name); // counterclockwise
  }
  assert.equal(presetSection({ name: 'star', ...sizes }), null);
  // A wall too thick for the shape leaves something of it.
  assert.equal(presetSection({ name: 'tube', size: 8, wall: 50 }).wall.t, 3.6);
});

test('a sweep says what its section was chosen as, so it can be chosen again', () => {
  const last = { section: 'round', size: 6, wall: 1.5 };
  assert.deepEqual(chosenOf({ section: 'square', size: 9 }, last), { section: 'square', size: 9, wall: 1.5 });
  const tube = sweepOf({ profile: { kind: 'line', pts: [[0, 0], [9, 0]] } }, null, { ...last, section: 'tube', size: 10, wall: 2 });
  assert.deepEqual(Object.keys(tube), ['path', 'section', 'preset']);
  assert.deepEqual(chosenOf(tube, last), { section: 'tube', size: 10, wall: 2, name: 'tube' });
  // A drawing of the user's own.
  assert.equal(chosenOf({ section: { profile: { kind: 'rect', cx: 0, cy: 0, w: 2, h: 1 } } }, last).section, 'custom');
  // From a file, a common section is made again from its sizes, whatever drawing came with it.
  const path = { profile: { kind: 'line', pts: [[0, 0], [9, 0]] } };
  assert.deepEqual(cleanSweep({ path, section: { profile: { kind: 'rect' } }, preset: { name: 'tube', size: 8, wall: 2, extra: 1 } }, checks),
    { path, section: { profile: { kind: 'circle', cx: 0, cy: 0, r: 4 }, wall: { t: 2, out: false } }, preset: { name: 'tube', size: 8, wall: 2 } });
  // One whose sizes are not all there is read as the drawing alone.
  assert.deepEqual(cleanSweep({ path, section: { profile: { kind: 'rect' } }, preset: { name: 'tube', size: 8 } }, checks), { path, section: { profile: { kind: 'rect' } } });
  // So is one of the common sections there once were, which is the user's own from then on.
  const flat = cleanSweep({ path, section: { profile: { kind: 'rect', cx: 0, cy: 0, w: 8, h: 3 } }, preset: { name: 'flat', size: 8, height: 3 } }, checks);
  assert.deepEqual(flat, { path, section: { profile: { kind: 'rect', cx: 0, cy: 0, w: 8, h: 3 } } });
  assert.equal(chosenOf(flat, last).section, 'custom');
  assert.equal(chosenOf({ path, section: flat.section, preset: { name: 'flat', size: 8, height: 3 } }, last).section, 'custom');
  // A drawn section keeps the size it was fitted to, where it has one.
  assert.deepEqual(cleanSweep({ path, section: { profile: { kind: 'rect' }, side: 6, more: 1 } }, checks), { path, section: { profile: { kind: 'rect' }, side: 6 } });
  assert.deepEqual(cleanSweep({ path, section: { profile: { kind: 'rect' }, side: -1 } }, checks), { path, section: { profile: { kind: 'rect' } } });
  assert.deepEqual(sweepOf(path, { profile: poly, side: 6, id: 3 }, last).section, { profile: poly, side: 6 });
});

test('the board for a section stands across the start of the line, its x to the outside', () => {
  const near = (got, want) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-9, `${got} is not ${want}`));
  const start = (f) => G.lineStart(f);
  // An open line begins at its first point; the outside is on the right of its way.
  let s = start({ kind: 'line', pts: [[0, 0], [40, 0], [40, 30]] });
  near(s.at, [0, 0]); near(s.way, [1, 0]); near(s.out, [0, -1]);
  // An arc sets off along its tangent: half a circle over a side along x, bowing to the right, leaves straight down.
  s = start({ kind: 'line', pts: [[0, 0], [40, 0]], bulges: [20, 0] });
  near(s.way, [0, -1]); near(s.out, [-1, 0]);
  // A closed line begins in the middle of its first straight side, as the kernel's path does;
  // run counterclockwise, the outside is on its right, and clockwise on its left.
  const square = [[0, 0], [40, 0], [40, 30], [0, 30]];
  s = start({ kind: 'line', pts: square, closed: true });
  near(s.at, [20, 0]); near(s.way, [1, 0]); near(s.out, [0, -1]);
  s = start({ kind: 'line', pts: [...square].reverse(), closed: true });
  near(s.at, [20, 30]); near(s.way, [1, 0]); near(s.out, [0, 1]);
  s = start({ kind: 'line', pts: square, bulges: [8, 0, 0, 0], closed: true });
  near(s.at, [40, 15]); near(s.way, [0, 1]);
  // With no straight side, in the middle of its first arc.
  s = start({ kind: 'line', pts: [[0, 0], [40, 0]], bulges: [20, 20], closed: true });
  near(s.at, [20, -20]); near(s.way, [1, 0]);
  // The plane the section is drawn on: its origin on the line, its x to the outside, its y up
  // from the plane the line is on, and its front toward where the line comes from.
  const bed = { o: [0, 0, 0], x: [1, 0, 0], n: [0, 0, 1] };
  const plane = G.sectionPlane({ kind: 'line', pts: [[5, 5], [45, 5]] }, bed);
  near(plane.o, [5, 5, 0]); near(plane.x, [0, -1, 0]); near(plane.n, [-1, 0, 0]);
  near(G.vec.cross(plane.n, plane.x), [0, 0, 1]);
});

test('what is drawn for a section is a shape: it is centered and made the size asked for', () => {
  const near = (got, want) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-9, `${got} is not ${want}`));
  // A rectangle 30 by 10, drawn off to one side: 6 by 2 about the middle.
  assert.deepEqual(G.fittedProfile({ kind: 'rect', cx: 20, cy: 15, w: 30, h: 10 }, 6), { kind: 'rect', cx: 0, cy: 0, w: 6, h: 2 });
  // The longer side is the one that is sized, whichever it is.
  assert.deepEqual(G.fittedProfile({ kind: 'rect', cx: 0, cy: 0, w: 10, h: 40 }, 8), { kind: 'rect', cx: 0, cy: 0, w: 2, h: 8 });
  assert.deepEqual(G.fittedProfile({ kind: 'circle', cx: 7, cy: 7, r: 12 }, 6), { kind: 'circle', cx: 0, cy: 0, r: 3 });
  // A polygon with an arc keeps its bow in proportion.
  const fitted = G.fittedProfile({ kind: 'poly', pts: [[10, 10], [50, 10], [50, 30], [10, 30]], bulges: [4, 0, 0, 0] }, 10);
  assert.equal(G.profileSide(fitted), 10);
  near(fitted.bulges, [1, 0, 0, 0]);
  const box = G.box2d(G.outline2d(fitted));
  near([box[0] + box[2], box[1] + box[3]], [0, 0]);
  // Sized again, it scales about its middle.
  assert.deepEqual(G.fittedProfile(G.fittedProfile({ kind: 'rect', cx: 3, cy: 3, w: 4, h: 2 }, 6), 12), { kind: 'rect', cx: 0, cy: 0, w: 12, h: 6 });
});

test('a section drawn on the board is fitted by the box round all of it, walls and combined drawings too', () => {
  // A rectangle 20 by 10 at (30, 5) with a 2 mm wall, fitted to 5: a quarter the size, wall and all.
  const walled = G.fittedSection({ profile: { kind: 'rect', cx: 30, cy: 5, w: 20, h: 10 }, wall: { t: 2, out: false } }, [20, 0, 40, 10], 5);
  assert.deepEqual(walled, { profile: { kind: 'rect', cx: 0, cy: 0, w: 5, h: 2.5 }, wall: { t: 0.5, out: false }, side: 5 });
  assert.equal(G.sectionSide(walled), 5);
  // Drawings combined into one: the box is of what they come to, which the profile does not say.
  const combo = { kind: 'combo', op: 'subtract', parts: [{ profile: { kind: 'rect', cx: 10, cy: 10, w: 20, h: 20 } }, { profile: { kind: 'circle', cx: 20, cy: 20, r: 5 }, wall: { t: 1, out: true } }] };
  const fitted = G.fittedSection({ profile: combo }, [0, 0, 20, 20], 10);
  assert.deepEqual(fitted.profile.parts[0], { profile: { kind: 'rect', cx: 0, cy: 0, w: 10, h: 10 } });
  assert.deepEqual(fitted.profile.parts[1], { profile: { kind: 'circle', cx: 5, cy: 5, r: 2.5 }, wall: { t: 0.5, out: true } });
  assert.equal(G.sectionSide(fitted), 10);
  // The Section field scales it: its size is kept with it, since the outline alone cannot say it.
  const twice = G.scaledSection(fitted, 2);
  assert.equal(twice.side, 20);
  assert.deepEqual(twice.profile.parts[1], { profile: { kind: 'circle', cx: 10, cy: 10, r: 5 }, wall: { t: 1, out: true } });
  // One with no size kept is measured by its outline.
  assert.equal(G.sectionSide({ profile: { kind: 'rect', cx: 0, cy: 0, w: 4, h: 9 } }), 9);
});

test('with Shift a knob keeps a rectangle square and makes an ellipse a circle', () => {
  const rect = { kind: 'rect', cx: 0, cy: 0, w: 20, h: 10 }; // from (-10, -5) to (10, 5)
  // Its top right corner dragged to (16, 8): 26 wide and 13 tall, so 26 square, from its bottom left corner.
  assert.deepEqual(G.knobChange(rect, 'c2', [16, 8], { even: true }).patch, { cx: 3, cy: 8, w: 26, h: 26 });
  assert.deepEqual(G.knobChange(rect, 'c2', [16, 8]).patch, { cx: 3, cy: 1.5, w: 26, h: 13 });
  // Its bottom left corner dragged out: the top right one stays.
  assert.deepEqual(G.knobChange(rect, 'c0', [-12, -25], { even: true }).patch, { cx: -5, cy: -10, w: 30, h: 30 });
  // A side: the top dragged to 15 makes it 20 tall, which is as wide as it is, about its middle.
  assert.deepEqual(G.knobChange(rect, 's2', [0, 15], { even: true }).patch, { cx: 0, cy: 5, w: 20, h: 20 });
  assert.deepEqual(G.knobChange(rect, 's1', [20, 0], { even: true }).patch, { cx: 5, cy: 0, w: 30, h: 30 });
  // An ellipse becomes a circle of the radius the knob is dragged to, and is one from then on.
  const oval = { kind: 'circle', cx: 0, cy: 0, r: 20, ry: 8 };
  assert.deepEqual(G.knobChange(oval, 'e1', [0, 12], { even: true }).patch, { r: 12, ry: undefined });
  assert.deepEqual(G.knobChange(oval, 'e0', [25, 0], { even: true }).patch, { r: 25, ry: undefined });
  assert.deepEqual(G.knobChange(oval, 'e1', [0, 12]).patch, { ry: 12 });
  // Beside the Revolve axis too, where the circle is lifted to stand on the bed.
  assert.deepEqual(G.knobChange(oval, 'e1', [0, 12], { even: true, beside: true }).patch, { cy: 12, r: 12, ry: undefined });
});

// A hook: three sides of a rectangle.
const hook = { kind: 'line', pts: [[0, 0], [40, 0], [40, 30], [0, 30]] };

test('a sweep along a line has no closing side to leave out', () => {
  assert.equal(canOpen(hook), false);
  assert.deepEqual(sweepOf({ profile: hook }, null, { section: 'round', size: 6, open: true }), { path: { profile: hook }, section: 'round', size: 6 });
  assert.deepEqual(cleanSweep({ path: { profile: hook }, section: 'round', size: 5, open: true }, checks), { path: { profile: hook }, section: 'round', size: 5 });
});

test('a line is its outline alone: two ends, or closed, and no area', () => {
  assert.deepEqual(G.outline2d(hook), hook.pts);
  assert.deepEqual(G.partsOf({ profile: hook }), []);
  assert.deepEqual(G.rimOf({ profile: hook }), hook.pts);
  assert.deepEqual(G.profileCenter(hook), [20, 15]);
  assert.equal(G.profileLabel(hook), '110 mm');
  assert.equal(G.profileLabel({ ...hook, closed: true }), '140 mm');
  // A side that bows is an arc, drawn as short sides; the line still ends on its last point.
  const bowed = G.outline2d({ kind: 'line', pts: [[0, 0], [40, 0]], bulges: [20, 0] });
  assert.ok(bowed.length > 10);
  assert.deepEqual(bowed[bowed.length - 1], [40, 0]);
  assert.ok(bowed.every(([x, y]) => Math.abs(Math.hypot(x - 20, y) - 20) < 1e-9));
  // A curved stretch among its points.
  const curved = { kind: 'line', pts: [[0, 0], [10, 5], [20, 0], [30, 5], [40, 0]], runs: [[0, 4]] };
  assert.equal(G.outline2d(curved).length, 17);
  assert.notEqual(G.profileShape(hook), G.profileShape({ ...hook, closed: true }));
  // One curve all the way round a closed line is smooth where it closes: no corner at its start.
  const ring = Array.from({ length: 16 }, (_, k) => [20 * Math.cos((k * Math.PI) / 8), 20 * Math.sin((k * Math.PI) / 8)]);
  const drawn = G.outline2d({ kind: 'line', pts: ring, runs: [[0, 16]], closed: true });
  assert.equal(drawn.length, 64);
  assert.ok(drawn.every(([x, y]) => Math.abs(Math.hypot(x, y) - 20) < 0.1));
});

test('a line crosses itself only where its own sides do', () => {
  const zed = [[0, 0], [10, 0], [0, 10], [10, 10]];
  assert.equal(G.crossesItself(zed, false), false);
  assert.equal(G.crossesItself(zed), true); // closed, the side back to the start crosses the slant
  assert.equal(G.crossesItself([[0, 0], [10, 0], [5, 5], [5, -5]], false), true);
});

test('a line of straight sides and arcs has a knob on each point and each side', () => {
  const ids = (f) => G.profileKnobs(f).map((knob) => knob.id);
  assert.deepEqual(ids(hook), ['p0', 'p1', 'p2', 'p3', 'b0', 'b1', 'b2']);
  assert.deepEqual(ids({ ...hook, closed: true }), ['p0', 'p1', 'p2', 'p3', 'b0', 'b1', 'b2', 'b3']);
  // An end moves, and takes only its one side with it.
  assert.deepEqual(G.knobChange(hook, 'p3', [0, 40]).patch.pts, [[0, 0], [40, 0], [40, 30], [0, 40]]);
  assert.deepEqual(G.knobChange(hook, 'p0', [-10, 0]).patch.pts[0], [-10, 0]);
  // Dragged across another side, it would cross it.
  assert.deepEqual(G.knobChange(hook, 'p3', [20, -10]), { crossed: true });
  // A side bends into an arc, to the right of its way for a pull that way.
  assert.deepEqual(G.knobChange(hook, 'b0', [20, -5]).patch.bulges, [5, 0, 0, 0]);
  // With a curve among its points, it is scaled by the box around it.
  const curved = { kind: 'line', pts: [[0, 0], [10, 5], [20, 0]], runs: [[0, 2]] };
  assert.deepEqual(G.profileKnobs(curved, [0, 0, 20, 5]).map((knob) => knob.id), ['z0', 'z1', 'z2', 'z3']);
});

test('a line mirrored keeps its order, and its arcs bow to their mirrored side', () => {
  const bent = { kind: 'line', pts: [[0, 0], [40, 0], [40, 30]], bulges: [5, 0, 0] };
  assert.deepEqual(G.mirroredProfile(bent, -1, 1, [0, 0]), { kind: 'line', pts: [[0, 0], [-40, 0], [-40, 30]], bulges: [-5, 0, 0] });
  assert.deepEqual(G.scaledProfile(bent, 2, [0, 0]), { kind: 'line', pts: [[0, 0], [80, 0], [80, 60]], bulges: [10, 0, 0] });
});

test('a sweep from a file is checked before it is used', () => {
  assert.deepEqual(cleanSweep({ path: { profile: poly }, section: 'round', size: 5, open: true, extra: 1 }, checks), { path: { profile: poly }, section: 'round', size: 5, open: true });
  assert.deepEqual(cleanSweep({ path: { profile: ring }, section: 'round', size: 5, open: true }, checks), { path: { profile: ring }, section: 'round', size: 5 });
  assert.deepEqual(cleanSweep({ path: { profile: ring }, section: { profile: poly, wall: { t: 2, out: true } } }, checks), { path: { profile: ring }, section: { profile: poly, wall: { t: 2, out: true } } });
  // A wall on a section that cannot have one is dropped.
  assert.deepEqual(cleanSweep({ path: { profile: ring }, section: { profile: { kind: 'text' }, wall: { t: 2 } } }, checks), { path: { profile: ring }, section: { profile: { kind: 'text' } } });
  for (const bad of [null, {}, { path: {}, section: 'round', size: 5 }, { path: { profile: poly }, section: 'round' }, { path: { profile: poly }, section: 'round', size: -1 },
    { path: { profile: poly }, section: 'star', size: 5 }, { path: { profile: poly }, section: { profile: null } }]) assert.equal(cleanSweep(bad, checks), null);
});

test('a drawing\'s outline becomes a closed line that runs round the same shape', () => {
  const length = (f) => G.pathLength(G.outline2d(f), true);
  // A rectangle by its corners, turned as the rectangle is.
  const box = G.lineOf({ kind: 'rect', cx: 5, cy: 0, w: 40, h: 30, angle: 90 });
  assert.deepEqual(box, { kind: 'line', pts: [[20, -20], [20, 20], [-10, 20], [-10, -20]], closed: true });
  // A circle as two half circles, which a line's knobs can bend and move.
  const ring = G.lineOf({ kind: 'circle', cx: 3, cy: 4, r: 20 });
  assert.deepEqual(ring, { kind: 'line', pts: [[23, 4], [-17, 4]], bulges: [20, 20], closed: true });
  assert.ok(Math.abs(length(ring) - 2 * Math.PI * 20) < 0.1);
  // An ellipse as one curve round it, through points on it.
  const oval = G.lineOf({ kind: 'circle', cx: 0, cy: 0, r: 30, ry: 15 });
  assert.equal(oval.runs.length, 1);
  assert.deepEqual(oval.runs[0], [0, oval.pts.length]);
  for (const [x, y] of oval.pts) assert.ok(Math.abs((x / 30) ** 2 + (y / 15) ** 2 - 1) < 1e-9);
  // A polygon and a freehand outline keep their sides, arcs and curves.
  assert.deepEqual(G.lineOf({ kind: 'poly', pts: [[0, 0], [10, 0], [0, 10]], bulges: [2, 0, 0] }), { kind: 'line', pts: [[0, 0], [10, 0], [0, 10]], bulges: [2, 0, 0], closed: true });
  assert.deepEqual(G.lineOf({ kind: 'free', pts: [[0, 0], [10, 0], [0, 10]] }).runs, [[0, 3]]);
  // Text, imported shapes and combinations are no one outline.
  assert.equal(G.lineOf({ kind: 'text', text: 'A', size: 10, cx: 0, cy: 0, angle: 0 }), null);
});
