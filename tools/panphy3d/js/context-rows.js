/* PanPhy3D: what the menu of a right-click shows (app-context.js draws it and does the work). No
   DOM here, so the lists can be tested. */

// what: { kind: 'bodies', twist, group } for the objects selected (twist: the one object is a
// solid with a Twist; group: 'group', 'ungroup' or null, what the Group button would do);
// { kind: 'locked' }; { kind: 'empty', hidden } (hidden: whether any object is).
// Returns { colors, values, actions }: whether the palette shows; the values asked for on the
// number pad, each shown as a pill with what it is now; and the commands, each an icon. Delete
// comes last, apart from the rest.
export function contextRows(what) {
  if (what.kind === 'bodies') {
    return { colors: true, values: what.twist ? ['Twist'] : [], actions: ['Duplicate', 'Copy', ...(what.group ? [what.group === 'group' ? 'Group' : 'Ungroup'] : []), 'Hide', 'Lock', 'Delete'] };
  }
  if (what.kind === 'locked') return { colors: false, values: [], actions: ['Unlock'] };
  if (what.kind === 'empty') return { colors: false, values: [], actions: ['Paste', ...(what.hidden ? ['Show hidden'] : [])] };
  return { colors: false, values: [], actions: [] };
}
