/* PanPhy3D: measurements as a file and the autosave hold them. In use (state.rulers, app-ruler.js)
   an end names its object by id and has its place on each shape the object has been, by key. A
   file names the object by its place in the file's list, and has the one place:
     { a, b } or { kind: 'angle', a, v, b }, with hidden, size and way as in use, and each end
     { p, n?, kind, planar?, free?, stale?, body? }
   The undo steps kept with the autosave (history-store.js) have the ends' places on the steps'
   shapes too, so that a measurement still follows its objects back through Undo after a reload. */

const MOST = 2000;
const endKeys = (r) => (r.kind === 'angle' ? ['a', 'v', 'b'] : ['a', 'b']);
const endsOf = (r) => endKeys(r).map((k) => r[k]);

const END_KINDS = ['bed', 'face', 'edge', 'corner', 'middle', 'center', 'size'];
const SIZE_KINDS = ['diameter', 'tube', 'radius'];
const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isPoint = (value) => Array.isArray(value) && value.length === 3 && value.every(isNumber);

const spotData = ({ p, n }) => ({ p: [...p], ...(n ? { n: [...n] } : {}) });
const endData = (end) => ({ ...spotData(end), kind: end.kind, ...(end.planar ? { planar: true } : {}), ...(end.free ? { free: true } : {}), ...(end.stale ? { stale: true } : {}) });
const rulerData = (r, end) => ({
  ...(r.kind ? { kind: r.kind } : {}), ...(r.hidden ? { hidden: true } : {}), ...(r.size ? { size: { ...r.size } } : {}), ...(r.way ? { way: [...r.way] } : {}),
  ...Object.fromEntries(endKeys(r).map((k) => [k, end(r[k])]))
});

// The measurements of a model with these bodies, as its file holds them. One on an object that is
// not among them is left out.
export function savedRulers(rulers, bodies) {
  const place = new Map(bodies.map((b, i) => [b.id, i]));
  const on = (end) => end.on ?? end.bodyId;
  return rulers.filter((r) => !r.lost && endsOf(r).every((end) => on(end) == null || place.has(on(end))))
    .map((r) => rulerData(r, (end) => ({ ...endData(end), ...(on(end) == null ? {} : { body: place.get(on(end)) }) })));
}

// Measurements from a file with only what belongs to them; those that are none are left out.
// isBody(value): whether an end's body can be that.
export function cleanRulers(list, isBody) {
  const cleanSpot = (spot) => (spot && isPoint(spot.p) ? { p: spot.p, ...(isPoint(spot.n) ? { n: spot.n } : {}) } : null);
  const cleanEnd = (end) => {
    const spot = cleanSpot(end);
    if (!spot || (end.body !== undefined && !isBody(end.body))) return null;
    return { ...spot, kind: END_KINDS.includes(end.kind) ? end.kind : 'face', ...(end.planar === true ? { planar: true } : {}), ...(end.free === true ? { free: true } : {}), ...(end.stale === true ? { stale: true } : {}), ...(end.body === undefined ? {} : { body: end.body }) };
  };
  return (Array.isArray(list) ? list : []).slice(0, MOST).map((r) => {
    if (!r || typeof r !== 'object') return null;
    const { size } = r;
    const kind = r.kind === 'angle' ? { kind: 'angle' } : {};
    const ends = Object.fromEntries(endKeys(kind).map((k) => [k, cleanEnd(r[k])]));
    if (!Object.values(ends).every(Boolean)) return null;
    const sized = !kind.kind && size && SIZE_KINDS.includes(size.kind) && isNumber(size.value) && size.value > 0 && isNumber(size.span) && size.span >= 0;
    return { ...kind, ...(r.hidden === true ? { hidden: true } : {}), ...(sized ? { size: { kind: size.kind, value: size.value, span: size.span } } : {}), ...(isPoint(r.way) ? { way: r.way } : {}), ...ends };
  }).filter(Boolean);
}

// A cleaned measurement from a file, in use again on bodies ({ id, key }), in the file's order. An
// end that was out of date still is: it has no place on its object as it is.
export function rulerInUse(r, bodies, id) {
  const end = ({ body, stale, ...rest }) => {
    if (body === undefined) return rest;
    const b = bodies[body];
    return { ...rest, bodyId: b.id, on: b.id, stale: Boolean(stale), spots: new Map(stale ? [] : [[b.key, { p: rest.p, n: rest.n }]]), misses: new Set(stale ? [b.key] : []) };
  };
  return { id, ...r, ...Object.fromEntries(endKeys(r).map((k) => [k, end(r[k])])) };
}

// The measurements of the kept undo steps (documents, the one shown last): { list, steps, pieces }.
// steps: which of the list each step has. One changed from step to step is in the list once for each way it
// was, with the same id. pieces: the objects cut from each object, by id. spotOn(end, key): the end's place on a
// shape, or null.
export function stepRulers(steps, pieces, spotOn) {
  const keys = new Map(); // a body's id -> its shapes in these steps
  for (const doc of steps) for (const b of doc.bodies) keys.set(b.id, (keys.get(b.id) || new Set()).add(b.key));
  const cut = new Map();
  const family = (id) => {
    const ids = [id];
    for (let i = 0; i < ids.length; i++) ids.push(...(pieces.get(ids[i]) || []));
    return ids;
  };
  const kept = [...new Set(steps.flatMap((doc) => doc.rulers || []))].filter((r) => endsOf(r).every((end) => end.bodyId == null || family(end.bodyId).some((id) => keys.has(id))));
  const list = kept.map((r) => ({ id: r.id, ...rulerData(r, (end) => {
    if (end.bodyId == null) return endData(end);
    const spots = [];
    const misses = [];
    for (const id of family(end.bodyId)) {
      if (pieces.has(id)) cut.set(id, pieces.get(id));
      for (const key of keys.get(id) || []) {
        const spot = spotOn(end, key);
        if (spot) spots.push([key, spotData(spot)]);
        else misses.push(key);
      }
    }
    return { ...endData(end), body: end.bodyId, on: end.on ?? end.bodyId, spots, misses };
  }) }));
  return { list, steps: steps.map((doc) => (doc.rulers || []).map((r) => kept.indexOf(r)).filter((i) => i >= 0)), pieces: [...cut] };
}

// Those measurements in use again: { stepOf(i), pieces }, or null where the save has none of them (an
// older one). stepOf(i): those of a step, counted back from the one shown (0); a save from before each step had its
// own has the same for all. idFor(id) and keyFor(key): an object's id and a shape's key now, from those saved.
export function stepRulersInUse(record, { idFor, keyFor, newId }) {
  if (!record || !Array.isArray(record.list) || !Array.isArray(record.pieces)) return null;
  const isId = Number.isInteger;
  const end = (one, was) => {
    if (one.body === undefined) return one;
    const { body, ...rest } = one;
    const known = (key) => Number.isInteger(key) && keyFor(key) !== undefined;
    const spots = (Array.isArray(was.spots) ? was.spots : []).filter((spot) => Array.isArray(spot) && known(spot[0]) && isPoint(spot[1]?.p));
    return {
      ...rest, bodyId: idFor(body), on: idFor(isId(was.on) ? was.on : body),
      spots: new Map(spots.map(([key, { p, n }]) => [keyFor(key), { p, n: isPoint(n) ? n : undefined }])),
      misses: new Set((Array.isArray(was.misses) ? was.misses : []).filter(known).map(keyFor))
    };
  };
  const ids = new Map();
  const idOf = (id) => {
    if (!isId(id)) return newId();
    if (!ids.has(id)) ids.set(id, newId());
    return ids.get(id);
  };
  const rulers = record.list.map((r) => {
    const [clean] = cleanRulers([r], isId);
    return clean ? { id: idOf(r.id), ...clean, ...Object.fromEntries(endKeys(clean).map((k) => [k, end(clean[k], r[k])])) } : null;
  });
  const pieces = record.pieces.filter((one) => Array.isArray(one) && isId(one[0]) && Array.isArray(one[1]) && one[1].every(isId));
  const stepOf = (i) => {
    const own = Array.isArray(record.steps) ? record.steps.at(-1 - i) : rulers.keys();
    return (own ? [...own] : []).map((at) => rulers[at]).filter(Boolean);
  };
  return { stepOf, pieces: pieces.map(([id, ids]) => [idFor(id), ids.map(idFor)]) };
}
