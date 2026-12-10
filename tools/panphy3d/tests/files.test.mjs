// The files files.js writes for slicers, read back: no packages needed.
//   node --test tools/panphy3d/tests/files.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { stlBinary, threeMf } from '../js/files.js';

// A box of the given size with a corner at the origin, each face with its own four corners, as
// the kernel meshes it.
function box(x, y, z) {
  const faces = [
    [[0, 0, 0], [0, y, 0], [x, y, 0], [x, 0, 0]], [[0, 0, z], [x, 0, z], [x, y, z], [0, y, z]],
    [[0, 0, 0], [x, 0, 0], [x, 0, z], [0, 0, z]], [[0, y, 0], [0, y, z], [x, y, z], [x, y, 0]],
    [[0, 0, 0], [0, 0, z], [0, y, z], [0, y, 0]], [[x, 0, 0], [x, y, 0], [x, y, z], [x, 0, z]]
  ];
  const positions = [];
  const indices = [];
  faces.forEach((corners, i) => {
    positions.push(...corners.flat());
    indices.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) };
}

// The files of a zip, by name, as text.
async function unzip(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const data = new DataView(bytes.buffer);
  const files = {};
  let at = 0;
  while (data.getUint32(at, true) === 0x04034B50) {
    const method = data.getUint16(at + 8, true);
    const size = data.getUint32(at + 18, true);
    const nameLength = data.getUint16(at + 26, true);
    const start = at + 30 + nameLength + data.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLength));
    const body = bytes.subarray(start, start + size);
    files[name] = method === 8
      ? await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
      : new TextDecoder().decode(body);
    at = start + size;
  }
  return files;
}

const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const tags = (xml, name) => [...xml.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => attrs(m[0]));

test('an STL holds every triangle of every part', async () => {
  const bytes = new DataView(await stlBinary([box(10, 20, 30), box(5, 5, 5)]).arrayBuffer());
  assert.equal(bytes.getUint32(80, true), 24);
  assert.equal(bytes.byteLength, 84 + 24 * 50);
});

test('a 3MF gives each object its color, as one color group for each color', async () => {
  const parts = [box(10, 20, 30), box(5, 5, 5), box(4, 4, 4)];
  const files = await unzip(await threeMf(parts, ['Box 1', 'Lid & <rim>', 'Box 2'], ['#5B8DEF', '#e57373', '#5b8def']));
  assert.deepEqual(Object.keys(files).sort(), ['3D/3dmodel.model', '[Content_Types].xml', '_rels/.rels']);
  const model = files['3D/3dmodel.model'];
  assert.match(model, /<model [^>]*xmlns:m="http:\/\/schemas\.microsoft\.com\/3dmanufacturing\/material\/2015\/02"/);
  assert.doesNotMatch(model, /requiredextensions/);

  // One group for each color, with that color alone, whatever case it was written in.
  const groups = [...model.matchAll(/<m:colorgroup id="(\d+)">(.*?)<\/m:colorgroup>/g)].map((m) => [m[1], tags(m[2], 'm:color').map((c) => c.color)]);
  assert.deepEqual(groups, [['1', ['#5B8DEFFF']], ['2', ['#E57373FF']]]);

  const objects = tags(model, 'object');
  assert.deepEqual(objects.map((o) => [o.pid, o.pindex]), [['1', '0'], ['2', '0'], ['1', '0']]);
  assert.deepEqual(objects.map((o) => o.name), ['Box 1', 'Lid &#38; &#60;rim&#62;', 'Box 2']);
  // No two resources share an id, each group comes before the objects that name it, and every
  // object is built.
  const ids = [...groups.map(([id]) => id), ...objects.map((o) => o.id)];
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(model.lastIndexOf('<m:colorgroup') < model.indexOf('<object'));
  assert.deepEqual(tags(model, 'item').map((i) => i.objectid), objects.map((o) => o.id));

  // Each face's own corners are joined, so a box is one closed mesh of 8 corners and 12 triangles.
  const meshes = [...model.matchAll(/<mesh>(.*?)<\/mesh>/g)].map((m) => m[1]);
  assert.deepEqual(meshes.map((mesh) => [tags(mesh, 'vertex').length, tags(mesh, 'triangle').length]), [[8, 12], [8, 12], [8, 12]]);
  assert.deepEqual(tags(meshes[0], 'vertex')[2], { x: '10', y: '20', z: '0' });
  // Colors are the objects' alone: a triangle with one of its own would be read as paint.
  assert.ok(tags(model, 'triangle').every((t) => !('pid' in t) && !('p1' in t)));
});

test('a 3MF without colors, or with one that is no color, names no color group', async () => {
  const plain = (await unzip(await threeMf([box(1, 1, 1)], ['Box'])))['3D/3dmodel.model'];
  assert.doesNotMatch(plain, /colorgroup|xmlns:m|pid=/);
  assert.deepEqual(tags(plain, 'object').map((o) => o.id), ['1']);

  const mixed = (await unzip(await threeMf([box(1, 1, 1), box(2, 2, 2)], ['A', 'B'], ['red', '#A9B2C3'])))['3D/3dmodel.model'];
  assert.deepEqual(tags(mixed, 'm:color').map((c) => c.color), ['#A9B2C3FF']);
  assert.deepEqual(tags(mixed, 'object').map((o) => [o.id, o.pid]), [['2', undefined], ['3', '1']]);
});

test('a large 3MF is compressed and reads back whole', async () => {
  const parts = Array.from({ length: 40 }, (_, i) => box(i + 1, 2, 3));
  const blob = await threeMf(parts, parts.map((_, i) => `Box ${i + 1}`), parts.map(() => '#81C784'));
  const model = (await unzip(blob))['3D/3dmodel.model'];
  assert.ok(blob.size < model.length / 2);
  assert.equal(tags(model, 'object').length, 40);
  assert.equal(tags(model, 'm:colorgroup').length, 1);
});
