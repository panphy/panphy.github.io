/* PanPhy3D: the last undo steps, kept with the autosave so that Undo still works after the page
   is reloaded, and so that the model and its steps can be brought back when the kernel has to be
   stopped. The autosave's `history` record is
     { version: 1, shapes: { key: BREP text }, steps: [the documents, oldest first] }
   Each step is a document as a file holds it (modelData in app-files.js), with `#key` in place of each
   body's BREP text and the ids of its bodies and drawings beside it, so that an object is the
   same object from step to step. The last step is the document shown, whose shapes the `model`
   record already has: `shapes` holds only what the earlier steps need beyond those. */

export const STEPS_KEPT = 5; // undo steps saved, beside the document shown: each adds to the wait on opening
export const STOP_STEPS = 20; // undo steps that survive Stop, where the work is still going on
export const BYTES_KEPT = 6e6; // characters of BREP text the kept steps may add

// The steps to keep, oldest first: the document shown (history[at]) and the steps before it,
// newest first, until there are STEPS_KEPT, or the text of the shapes they add would pass
// BYTES_KEPT, or a shape has no saved text yet. sizeOf(key): the length of a shape's text, or
// undefined. What Redo would bring back is not kept.
export function stepsToKeep(history, at, sizeOf, { steps = STEPS_KEPT, bytes = BYTES_KEPT } = {}) {
  const counted = new Set(history[at].bodies.map((b) => b.key));
  const kept = [history[at]];
  let total = 0;
  for (let i = at - 1; i >= 0 && kept.length <= steps; i--) {
    const added = new Map();
    for (const b of history[i].bodies) if (!counted.has(b.key)) added.set(b.key, sizeOf(b.key));
    const extra = [...added.values()].reduce((sum, size) => sum + size, 0);
    if ([...added.values()].includes(undefined) || total + extra > bytes) break;
    total += extra;
    for (const key of added.keys()) counted.add(key);
    kept.push(history[i]);
  }
  return kept.reverse();
}

// The shapes those steps use that the last of them does not.
export function extraKeys(steps) {
  const last = new Set(steps[steps.length - 1].bodies.map((b) => b.key));
  return [...new Set(steps.slice(0, -1).flatMap((doc) => doc.bodies.map((b) => b.key)))].filter((key) => !last.has(key));
}

const ints = (list, length) => Array.isArray(list) && list.length === length && list.every(Number.isInteger);

// The documents before the one shown, rebuilt from a record: oldest first, or null where the
// record does not fit the document shown. app gives what only the app can do:
//   clean(step)    a step checked as a file is (it throws on one that is not a model), with the
//                  `#key` of each body where its BREP text would be
//   load(texts)    the shapes of those BREP texts, as new keys in the same order
//   shown(sketch)  a drawing with what it looks like worked out
//   newId()        an id no object has
export async function restoredSteps(record, shownDoc, { clean, load, shown, newId }) {
  if (!record || record.version !== 1 || !Array.isArray(record.steps) || record.steps.length < 2) return null;
  const steps = [];
  // An older save may hold more steps than are kept now.
  for (const step of record.steps.slice(-STEPS_KEPT - 1)) {
    let model;
    try {
      model = clean(step);
    } catch {
      return null;
    }
    const own = step.ids || {};
    if (!ints(own.bodies, model.bodies.length) || !ints(own.sketches, model.sketches.length)) return null;
    steps.push({ model, own });
  }
  const last = steps.pop();
  if (last.model.bodies.length !== shownDoc.bodies.length || last.model.sketches.length !== shownDoc.sketches.length) return null;
  const keys = new Map(last.model.bodies.map((b, i) => [b.brep, shownDoc.bodies[i].key]));
  const ids = new Map([...last.own.bodies.map((id, i) => [id, shownDoc.bodies[i].id]), ...last.own.sketches.map((id, i) => [id, shownDoc.sketches[i].id])]);
  const wanted = [...new Set(steps.flatMap(({ model }) => model.bodies.map((b) => b.brep)))].filter((name) => !keys.has(name));
  const texts = wanted.map((name) => (record.shapes || {})[name.slice(1)]);
  if (texts.some((text) => typeof text !== 'string')) return null;
  const loaded = wanted.length ? await load(texts) : [];
  wanted.forEach((name, i) => keys.set(name, loaded[i]));
  const idFor = (old) => {
    if (!ids.has(old)) ids.set(old, newId());
    return ids.get(old);
  };
  const drawn = new Map(); // a drawing as text -> the drawing as shown: most are the same from step to step
  const docs = [];
  for (const { model, own } of steps) {
    const bodies = model.bodies.map(({ brep, ...b }, i) => ({ id: idFor(own.bodies[i]), ...b, key: keys.get(brep) }));
    const sketches = [];
    for (const [i, { host, ...k }] of model.sketches.entries()) {
      const sketch = { id: idFor(own.sketches[i]), ...k, host: bodies[host] ? bodies[host].id : null };
      const text = JSON.stringify(sketch);
      if (!drawn.has(text)) drawn.set(text, await shown(sketch));
      sketches.push(drawn.get(text));
    }
    docs.push({ bodies, sketches, bed: model.bed, name: model.name || shownDoc.name });
  }
  return docs;
}
