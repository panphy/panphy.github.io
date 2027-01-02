// The six tables. cloth is the top (patterns.js), and the things on it are in props3d.js under the same name. light: 'sun' comes low
// through a window grille, or past an aerial on the roof; 'lamp' hangs over the middle; 'flat' is a soft light from above. The page's
// own colors for each are in ../style.css.
//   table is the color round the page; lit and shade multiply a color, lift is added to the shade; glow, its place and strength;
//   edge darkens the corners; color is how strong colors are; fade whitens; soft lightens the table's shade; line.
export const MOODS = {
  home: { cloth: 1, light: 'sun', table: '#c9e0cf', lit: [1.01, 1.01, 1], shade: [.66, .75, .90], lift: [.02, .03, .06], glow: [1, .99, .94], at: [.06, 0], glowing: .10, edge: [.16, .13, .08], color: 1, fade: 0, soft: .55, line: '#2f4f52' },
  cafe: { cloth: 2, light: 'flat', table: '#d9dcd7', lit: [1, 1, 1], shade: [.68, .73, .75], lift: [.01, .03, .03], glow: [1, 1, 1], at: [.5, .2], glowing: .03, edge: [.16, .13, .12], color: 1.06, fade: 0, soft: 0, line: '#2c4a3f' },
  parlor: { cloth: 3, light: 'lamp', table: '#2f7f6c', lit: [1.03, 1.01, .96], shade: [.42, .50, .68], lift: [0, .02, .07], glow: [1, .90, .74], at: [.5, .45], glowing: .05, edge: [.42, .38, .26], color: 1.03, fade: 0, soft: 0, line: '#1d2c30' },
  rooftop: { cloth: 4, light: 'sun', table: '#a58d86', lit: [1.05, .97, .94], shade: [.52, .52, .74], lift: [.02, .03, .09], glow: [1, .72, .64], at: [.96, 0], glowing: .16, edge: [.38, .34, .20], color: .97, fade: 0, soft: .12, line: '#2c2444' },
  store: { cloth: 5, light: 'sun', table: '#b9d6e2', lit: [1.01, 1.01, 1.01], shade: [.66, .73, .90], lift: [.02, .03, .06], glow: [1, .99, .97], at: [.9, 0], glowing: .08, edge: [.16, .13, .08], color: 1.03, fade: 0, soft: .45, line: '#27435c' },
  stall: { cloth: 6, light: 'lamp', table: '#2b2f52', lit: [1.03, 1.01, 1.02], shade: [.46, .46, .74], lift: [.02, .02, .09], glow: [1, .86, .90], at: [.5, .40], glowing: .05, edge: [.40, .38, .22], color: 1.04, fade: 0, soft: 0, line: '#171a33' }
};
