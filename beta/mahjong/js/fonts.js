/* Fonts by the letter. A whole Chinese font is several megabytes, and even the list of its slices is a large file, so each time only the
   letters that are missing are asked for, in one small file. Letters that do not come are shown in the device's own font. */
const FONTS = { 'Chiron GoRound TC': '500..900', 'Chiron Hei HK': '600..900', 'Noto Serif HK': '900', Iansui: '400' };
const here = Object.fromEntries(Object.keys(FONTS).map((name) => [name, new Map()])); // letter → the promise that brings it
export const ASCII = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).join('');
const plain = (c) => c > ' ' && c < '\x7f';

export const missing = (name, text) => [...new Set(text)].filter((c) => c > ' ' && !here[name].has(c)).sort();
export const request = (name, letters) => `https://fonts.googleapis.com/css2?family=${name.replaceAll(' ', '+')}:wght@${FONTS[name]}&text=${encodeURIComponent(letters.join(''))}`;
const range = (letters) => letters.map((c) => `U+${c.codePointAt(0).toString(16)}`).join();

async function fetched(name, letters) {
  const reply = await fetch(request(name, letters)); if (!reply.ok) throw new Error(`${reply.status}`);
  const [, url] = (await reply.text()).match(/url\(([^)]+)\)/);
  const face = new FontFace(name, `url(${url})`, { weight: FONTS[name].replace('..', ' '), unicodeRange: range(letters), display: 'swap' });
  document.fonts.add(await face.load());
}
// The Latin fonts are in a stylesheet of their own, which the page does not wait for. Resolves when they can be asked for, or have failed to come.
let latin = null;
export function latinFont(font, text) {
  latin ??= new Promise((done) => { const link = document.getElementById('latin'); if (!link || link.media === 'all') done(); else for (const end of ['load', 'error']) link.addEventListener(end, done); });
  return latin.then(() => document.fonts.load(font, text)).catch(() => {});
}
/* Resolves when the letters of `text` are there, or have failed to come. */
export function letters(name, text) {
  const all = missing(name, text);
  if (all.length) {
    const job = fetched(name, all).catch(() => { for (const c of all) here[name].delete(c); }); // asked for again next time
    for (const c of all) here[name].set(c, job);
  }
  return Promise.all(new Set([...text].map((c) => here[name].get(c))));
}
// A name that a friend has typed may hold any letter at all: on a name plate, and on notebook paper.
export function lettersOf(names) {
  const text = names.filter((name) => typeof name === 'string').join('');
  if (![...text].some((c) => c > ' ' && !plain(c))) return Promise.resolve();
  return Promise.all([letters('Chiron GoRound TC', text), letters('Iansui', [...text].filter((c) => !plain(c)).join(''))]);
}
