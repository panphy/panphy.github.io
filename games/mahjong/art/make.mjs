// Draws the tile faces, the stamps and the paper of the slips again after art.html changes (macOS: it needs the Kaiti TC, Songti TC,
// Weibei TC and Xingkai TC fonts, Chrome and cwebp).
//   node games/mahjong/art/make.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const here = import.meta.dirname;
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const temp = mkdtempSync(path.join(tmpdir(), 'mahjong-art-'));
const faces = ['', '-brush', '-city', '-food'].flatMap((front) => [front, `${front}-en`]).map((name) => [`tiles${name}`, '2160,1575', ['-q', '88']]);
for (const [name, size, quality] of [...faces, ['stamp', '1200,400', ['-q', '86']], ['slip', '1440,600', ['-q', '80']]]) {
  const png = path.join(temp, `${name}.png`);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--default-background-color=00000000',
    `--user-data-dir=${path.join(temp, 'profile')}`, '--virtual-time-budget=3000', `--window-size=${size}`, `--screenshot=${png}`, `file://${encodeURI(here)}/art.html?t=${name}`], { stdio: 'ignore' });
  execFileSync('cwebp', ['-quiet', ...quality, png, '-o', path.join(here, `../img/${name}.webp`)]);
}
rmSync(temp, { recursive: true, force: true });
