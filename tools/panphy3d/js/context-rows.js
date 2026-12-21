/* PanPhy3D: what the menu of a right-click shows (app-context.js draws it and does the work). No
   DOM here, so the lists can be tested. */

// what, by its kind:
//   bodies    { twist, group, lowPoly, detail }: the objects selected. twist: the one object is a
//             solid with a Twist; group: 'group', 'ungroup' or null, what the Group button would do;
//             lowPoly: Low poly can be turned on or off; detail: the one object is low poly.
//   locked    a locked object, which nothing else can be done to.
//   face      { planar, twist, lowPoly, detail, part }: the face selected. twist: it can be pulled out
//             with one; lowPoly: as for objects; detail: it is a facet of a face made low poly by
//             itself; part: it is a Part's, which Dome, Offset and Shell are not for.
//   edges     { part }: the edges selected, to be rounded; part: a Part's, which are not.
//   sketch    { wall, shape, live }: one drawing. wall: it can be a wall along its outline;
//             shape: it can be pulled up with a taper and a twist; live: it is being pulled.
//   sketches  several drawings.
//   ruler     { length }: a measurement. length: a length can be typed to move what it ends on.
//   All but a measurement and the bed may have note: true, where the press was on one object or
//   drawing, which Note puts a note on.
//   empty     { hidden }: the bed. hidden: whether any object is.
// Returns { colors, values, actions }: whether the palette shows; the values asked for on the
// number pad, each shown as a pill with what it is now; and the commands, each an icon. Delete
// comes last, apart from the rest.
export function contextRows(what) {
  const none = { colors: false, values: [], actions: [] };
  const note = what.note ? ['Note'] : [];
  switch (what.kind) {
    case 'bodies':
      return { colors: true, values: [...(what.twist ? ['Twist'] : []), ...(what.detail ? ['Detail'] : [])],
        actions: ['Duplicate', 'Copy', ...(what.group ? [what.group === 'group' ? 'Group' : 'Ungroup'] : []), ...(what.lowPoly ? ['Low poly'] : []), ...note, 'Hide', 'Lock', 'Delete'] };
    case 'locked': return { ...none, actions: ['Unlock', ...note] };
    case 'face':
      return { colors: true, values: [...(what.planar && what.twist ? ['Twist'] : []), ...(what.detail ? ['Detail'] : [])],
        actions: [...(what.part ? [] : [...(what.planar ? ['Dome', 'Offset'] : []), 'Shell']), ...(what.lowPoly ? ['Low poly'] : []), ...note] };
    case 'edges': return what.part ? { ...none, actions: note } : { ...none, values: ['Size'], actions: ['Round', 'Chamfer', ...note] };
    case 'sketch':
      // Its sizes are settled once it is being pulled: only how it rises can still change.
      return { ...none, values: [...(what.wall && !what.live ? ['Wall'] : []), ...(what.shape ? ['Taper', 'Twist'] : [])], actions: ['Duplicate', 'Copy', ...note, 'Delete'] };
    case 'sketches': return { ...none, actions: ['Duplicate', 'Copy', ...note, 'Delete'] };
    case 'ruler': return { ...none, values: what.length ? ['Length'] : [], actions: ['Hide measurement', 'Delete measurement'] };
    case 'empty': return { ...none, actions: ['Paste', ...(what.hidden ? ['Show hidden'] : [])] };
    default: return none;
  }
}
