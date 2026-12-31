// The six colorings of the table. light: 'sun' comes low through the window grille, 'lamp' hangs over the
// middle, 'flat' is a soft light from above. The page's own colors for each are in ../style.css.
//   table; lit and shade multiply a color, lift is added to the shade; glow, its place and strength;
//   edge darkens the corners; color is how strong colors are; fade whitens; soft lightens the table's shade; line.
export const MOODS = {
  morning: { light: 'sun', table: '#9ccfb8', lit: [1.04, 1.01, .93], shade: [.66, .76, .90], lift: [.02, .03, .06], glow: [1, .95, .70], at: [.06, 0], glowing: .20, edge: [.16, .13, .08], color: 1, fade: 0, soft: .30, line: '#2f5752' },
  cafe: { light: 'flat', table: '#e9dcb8', lit: [1, .99, .94], shade: [.70, .74, .74], lift: [.01, .03, .03], glow: [1, 1, .9], at: [.5, .2], glowing: .03, edge: [.14, .12, .12], color: 1.06, fade: 0, soft: 0, line: '#2c4a3f' },
  dusk: { light: 'sun', table: '#c98f8d', lit: [1.06, .95, .88], shade: [.50, .54, .74], lift: [.02, .03, .08], glow: [1, .62, .48], at: [.04, 0], glowing: .24, edge: [.40, .36, .22], color: .93, fade: 0, soft: .12, line: '#2c2850' },
  lamp: { light: 'lamp', table: '#2f7f6c', lit: [1.06, .99, .82], shade: [.40, .50, .70], lift: [0, .02, .07], glow: [1, .78, .42], at: [.5, .45], glowing: .10, edge: [.45, .40, .26], color: 1.03, fade: 0, soft: 0, line: '#12302f' },
  rain: { light: 'flat', table: '#5f8f93', lit: [.95, .99, 1], shade: [.58, .68, .80], lift: [.01, .03, .06], glow: [.75, .92, 1], at: [.1, 0], glowing: .17, edge: [.30, .24, .18], color: .90, fade: .02, soft: 0, line: '#1e3a46' },
  photo: { light: 'sun', table: '#c9b48c', lit: [1, .97, .86], shade: [.62, .66, .70], lift: [.04, .05, .05], glow: [1, .80, .62], at: [1, .1], glowing: .17, edge: [.16, .20, .22], color: .70, fade: .075, soft: .35, line: '#54463c' }
};
export const ROUND_MOODS = ['morning', 'cafe', 'dusk', 'lamp'];
