// The files files.js writes for slicers, read back, and the 3MFs it reads: no packages needed.
//   node --test tools/panphy3d/tests/files.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { readThreeMf, stlBinary, threeMf } from '../js/files.js';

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

test('corners a hair apart stay apart in a 3MF, so a sliver between them does not fold over', async () => {
  const one = box(10, 10, 10);
  const near = { positions: Float32Array.from(one.positions, (v, i) => (i === 0 ? v + 4e-5 : v)), indices: one.indices };
  const [back] = await readThreeMf(await (await threeMf([near], ['A'])).arrayBuffer());
  assert.equal(back.positions.length / 3, new Set(Array.from({ length: near.positions.length / 3 }, (_, i) => near.positions.slice(i * 3, i * 3 + 3).join())).size);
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

// ---------- Reading a 3MF ----------

const utf8 = (text) => new TextEncoder().encode(text);
function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
  }
  return ~crc >>> 0;
}

// A zip of [name, content, { store, streamed }], as other programs write one: streamed has an
// entry's sizes after it and none in front, and wide is a ZIP64 one, with every number in the
// longer places.
function zipped(files, { wide = false, comment = '' } = {}) {
  const chunks = [];
  const central = [];
  let at = 0;
  const put = (list, ...more) => list.push(...more.map((one) => Buffer.from(one)));
  const numbers = (...pairs) => Buffer.concat(pairs.map(([size, value]) => {
    const out = Buffer.alloc(size);
    if (size === 8) out.writeBigUInt64LE(BigInt(value));
    else out.writeUIntLE(value, 0, size);
    return out;
  }));
  for (const [name, content, { store = false, streamed = false } = {}] of files) {
    const bytes = typeof content === 'string' ? utf8(content) : content;
    const body = store ? Buffer.from(bytes) : deflateRawSync(bytes);
    const [method, flags, crc] = [store ? 0 : 8, streamed ? 8 : 0, crc32(bytes)];
    const front = streamed ? [0, 0, 0] : [crc, body.length, bytes.length];
    const title = Buffer.from(name);
    const local = [numbers([4, 0x04034B50], [2, 45], [2, flags], [2, method], [4, 0], [4, front[0]], [4, front[1]], [4, front[2]], [2, title.length], [2, 0]), title, body];
    if (streamed) local.push(numbers([4, 0x08074B50], [4, crc], [4, body.length], [4, bytes.length]));
    put(chunks, ...local);
    const long = wide ? numbers([2, 1], [2, 24], [8, bytes.length], [8, body.length], [8, at]) : Buffer.alloc(0);
    const short = (value) => (wide ? 0xFFFFFFFF : value);
    put(central, numbers([4, 0x02014B50], [2, 45], [2, 45], [2, flags], [2, method], [4, 0], [4, crc], [4, short(body.length)], [4, short(bytes.length)],
      [2, title.length], [2, long.length], [2, 0], [2, 0], [2, 0], [4, 0], [4, short(at)]), title, long);
    at += local.reduce((sum, one) => sum + one.length, 0);
  }
  const list = Buffer.concat(central);
  const end = [];
  if (wide) {
    put(end, numbers([4, 0x06064B50], [8, 44], [2, 45], [2, 45], [4, 0], [4, 0], [8, files.length], [8, files.length], [8, list.length], [8, at]),
      numbers([4, 0x07064B50], [4, 0], [8, at + list.length], [4, 1]));
  }
  put(end, numbers([4, 0x06054B50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, list.length], [4, wide ? 0xFFFFFFFF : at], [2, comment.length]), comment);
  const all = Buffer.concat([...chunks, list, ...end]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
}

// A 1 × 2 × 3 box's mesh, facing outward, with a corner at the origin.
const BOX = `<mesh><vertices>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<vertex x="${i & 1}" y="${i & 2}" z="${i & 4 ? 3 : 0}"/>`).join('')}</vertices><triangles>${
  [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]]
    .map(([a, b, c]) => `<triangle v1="${a}" v2="${b}" v3="${c}"/>`).join('')}</triangles></mesh>`;
const model = (resources, build, attrs = '') => `<?xml version="1.0"?><model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" ${attrs}><resources>${resources}</resources><build>${build}</build></model>`;
const only = (text) => zipped([['3D/3dmodel.model', text]]);
const boxOf = ({ positions: p }) => [0, 1, 2, 3, 4, 5].map((k) => {
  const along = [...p].filter((_, i) => i % 3 === k % 3);
  return Math.round((k < 3 ? Math.min(...along) : Math.max(...along)) * 1e3) / 1e3 + 0;
});
// Above zero where the triangles face outward.
const volumeOf = ({ positions: p, indices }) => {
  let six = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [...p.slice(indices[i + k] * 3, indices[i + k] * 3 + 3)]);
    six += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return Math.round(six / 6 * 1e3) / 1e3;
};
const refused = (data, code, ...more) => assert.rejects(() => readThreeMf(data, ...more), (error) => error.message === code);

test('a 3MF the app writes is read back with the same names, colors, sizes and places', async () => {
  const at = ({ positions, indices }, [x, y, z]) => ({ positions: positions.map((v, i) => v + [x, y, z][i % 3]), indices });
  const parts = [box(10, 20, 30), at(box(5, 5, 5), [40, -10.25, 2]), box(4, 4, 4)];
  const found = await readThreeMf(await (await threeMf(parts, ['Box 1', 'Lid & <rim> “é”', ''], ['#5B8DEF', '#e57373', 'none'])).arrayBuffer());
  assert.deepEqual(found.map((one) => [one.name, one.color]), [['Box 1', '#5B8DEF'], ['Lid & <rim> “é”', '#E57373'], ['Object', null]]);
  assert.deepEqual(found.map(boxOf), [[0, 0, 0, 10, 20, 30], [40, -10.25, 2, 45, -5.25, 7], [0, 0, 0, 4, 4, 4]]);
  assert.deepEqual(found.map(volumeOf), [6000, 125, 64]);
  assert.deepEqual(found.map((one) => [one.positions.length / 3, one.indices.length / 3]), [[8, 12], [8, 12], [8, 12]]);
  assert.equal(new Set(found.map((one) => one.set)).size, 3);
});

test('a 3MF is read in its own unit, where its transforms put each object', async () => {
  for (const [unit, k] of [['micron', 1e-3], ['millimeter', 1], ['centimeter', 10], ['inch', 25.4], ['foot', 304.8], ['meter', 1000]]) {
    const [one] = await readThreeMf(only(model(`<object id="1">${BOX}</object>`, '<item objectid="1" transform="1 0 0 0 1 0 0 0 1 5 0 0"/>', `unit="${unit}"`)));
    assert.deepEqual(boxOf(one), [5, 0, 0, 6, 2, 3].map((v) => Math.round(v * k * 1e3) / 1e3), unit);
  }
  const found = await readThreeMf(only(model(`<object id="1">${BOX}</object>`, [
    '1 0 0 0 1 0 0 0 1 0 0 0', // as it is
    '0 1 0 -1 0 0 0 0 1 10 0 0', // turned a quarter about z, then moved
    '-1 0 0 0 1 0 0 0 1 0 0 0', // mirrored: its triangles are turned to face outward still
    '2 0 0 0 2 0 0 0 2 0 0 1' // twice the size
  ].map((m) => `<item objectid="1" transform="${m}"/>`).join(''))));
  assert.deepEqual(found.map(boxOf), [[0, 0, 0, 1, 2, 3], [8, 0, 0, 10, 1, 3], [-1, 0, 0, 0, 2, 3], [0, 0, 1, 2, 4, 7]]);
  assert.deepEqual(found.map(volumeOf), [6, 6, 6, 48]);
});

test('components are followed into the parts slicers keep them in, each in its own unit', async () => {
  const PRODUCTION = 'unit="millimeter" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06"';
  const files = [
    ['_rels/.rels', '<Relationships><Relationship Target="/Metadata/thumb.png" Id="r1" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail"/><Relationship Target="/3D/Main.model" Id="r2" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>', { store: true }],
    ['Metadata/thumb.png', new Uint8Array(5000)],
    ['3D/Main.model', model(`
      <object id="4" type="model"><components>
        <component p:path="/3D/Objects/a_1.model" objectid="1" transform="1 0 0 0 1 0 0 0 1 2 0 0"/>
        <component p:path="/3D/Objects/a_1.model" objectid="2"/>
        <component p:path="/3D/Objects/a_1.model" objectid="3"/>
      </components></object>
      <object id="5" type="model"><components><component p:path="/3D/Objects/b.model" objectid="1"/></components></object>`,
    '<item objectid="4" transform="0 1 0 -1 0 0 0 0 1 0 0 0"/><item objectid="5"/><item objectid="5" transform="1 0 0 0 1 0 0 0 1 100 0 0"/>', PRODUCTION), { streamed: true }],
    ['3D/Objects/a_1.model', model(`<object id="1">${BOX}</object><object id="2">${BOX}</object><object id="3" type="other">${BOX}</object>`, '', PRODUCTION)],
    ['3D/Objects/b.model', model(`<object id="1">${BOX}</object>`, '', 'unit="centimeter"'), { streamed: true, store: true }],
    ['Metadata/model_settings.config', `<?xml version="1.0"?><config>
      <object id="4"><metadata key="name" value="Lamp"/><part id="1" subtype="normal_part"><metadata key="name" value="Shade"/></part><part id="2" subtype="normal_part"></part></object>
      <object id="5"><metadata key="extruder" value="2"/><metadata key="name" value="Base &amp; foot"/></object></config>`]
  ];
  for (const how of [{}, { wide: true }, { comment: 'made by a test' }]) {
    const found = await readThreeMf(zipped(files, how));
    // The component is moved first, and then turned with the object it is in.
    assert.deepEqual(found.map((one) => [one.name, one.set, ...boxOf(one)]), [
      ['Shade', 0, -2, 2, 0, 0, 3, 3], ['Lamp', 0, -2, 0, 0, 0, 1, 3], ['Base & foot', 1, 0, 0, 0, 10, 20, 30], ['Base & foot', 2, 100, 0, 0, 110, 20, 30]
    ]);
  }
  // A piece that only says where a setting holds is no object.
  const settings = files.at(-1)[1].replace('id="2" subtype="normal_part"', 'id="2" subtype="modifier_part"');
  assert.deepEqual((await readThreeMf(zipped([...files.slice(0, -1), ['Metadata/model_settings.config', settings]]))).map((one) => one.name), ['Lamp', 'Base & foot', 'Base & foot']);
});

test('the parts PrusaSlicer keeps in one mesh come apart, and what is not solid is left out', async () => {
  // A part, a hole to take away, a place for a setting and a second part: four boxes in one mesh.
  const [points, triangles] = [BOX.match(/<vertices>(.*)<\/vertices>/)[1], BOX.match(/<triangles>(.*)<\/triangles>/)[1]];
  const four = `<mesh><vertices>${[0, 10, 20, 30].map((x) => points.replace(/x="(\d)"/g, (_, v) => `x="${Number(v) + x}"`)).join('')}</vertices><triangles>${
    [0, 8, 16, 24].map((from) => triangles.replace(/(v\d)="(\d)"/g, (_, name, v) => `${name}="${Number(v) + from}"`)).join('')}</triangles></mesh>`;
  const volume = (i, ...told) => `<volume firstid="${i * 12}" lastid="${i * 12 + 11}">${told.map(([key, value]) => `<metadata type="volume" key="${key}" value="${value}"/>`).join('')}</volume>`;
  const read = (...volumes) => readThreeMf(zipped([
    ['3D/3dmodel.model', model(`<object id="1" type="model">${four}</object>`, '<item objectid="1"/>')],
    ['Metadata/Slic3r_PE_model.config', `<config><object id="1" instances_count="1"><metadata type="object" key="name" value="Bracket"/>${volumes.join('')}</object></config>`]
  ]));
  const found = await read(volume(0, ['name', 'Plate'], ['volume_type', 'ModelPart']), volume(1, ['name', 'Hole'], ['volume_type', 'NegativeVolume']),
    volume(2, ['name', 'Infill'], ['volume_type', 'ParameterModifier']), volume(3, ['name', 'Clip'], ['volume_type', 'ModelPart']));
  assert.deepEqual(found.map((one) => [one.name, one.set, ...boxOf(one)]), [['Plate', 0, 0, 0, 0, 1, 2, 3], ['Clip', 0, 30, 0, 0, 31, 2, 3]]);
  assert.deepEqual(found.map((one) => one.positions.length / 3), [8, 8]);
  // As older versions say it; and one part alone has the object's name.
  const old = await read(volume(0, ['name', 'Plate']), ...[1, 2, 3].map((i) => volume(i, ['modifier', '1'])));
  assert.deepEqual(old.map((one) => [one.name, ...boxOf(one)]), [['Bracket', 0, 0, 0, 1, 2, 3]]);
  assert.equal((await read()).length, 1);
});

test('an object takes its color from a color group or a base material, or from most of its triangles', async () => {
  const painted = BOX.replace(/<triangle /g, (tag) => `${tag}pid="7" p1="1" `).replace('p1="1"', 'p1="0"');
  const found = await readThreeMf(only(model(`
    <!-- a > in a comment, and <tags> -->
    <mat:colorgroup id="7"><mat:color color="#112233"/><mat:color color='#aabbccdd'/></mat:colorgroup>
    <basematerials id="8"><base name="PLA > red" displaycolor="#FF0000"/><base name="Odd" displaycolor="red"/></basematerials>
    <object id="1" name="A" pid="7" pindex="1">${BOX}</object><object id="2" name="B" pid="8">${BOX}</object>
    <object id="3" name="C" pid="8" pindex="1">${BOX}</object><object id="4" name="D" pid="9" pindex="4">${BOX}</object>
    <object id="5" name="E">${painted}</object>`, [1, 2, 3, 4, 5].map((id) => `<item objectid="${id}"/>`).join(''), 'xmlns:mat="http://schemas.microsoft.com/3dmanufacturing/material/2015/02"')));
  assert.deepEqual(found.map((one) => [one.name, one.color]), [['A', '#AABBCC'], ['B', '#FF0000'], ['C', null], ['D', null], ['E', '#AABBCC']]);
});

test('a file that is no 3MF, or has no mesh, is refused, each for its own reason', async () => {
  const good = new Uint8Array(only(model(`<object id="1">${BOX}</object>`, '<item objectid="1"/>')));
  assert.equal((await readThreeMf(good.buffer)).length, 1);
  await refused(new ArrayBuffer(0), 'BAD_3MF');
  await refused(utf8('ISO-10303-21; this is a STEP file and no zip at all').buffer, 'BAD_3MF');
  await refused(zipped([['word/document.xml', '<document/>']]), 'BAD_3MF');
  await refused(only('not XML'), 'BAD_3MF');
  await refused(only('<model><resources><object id="1'), 'BAD_3MF');
  // Cut short, or with a byte of it changed.
  for (const length of [good.length - 30, 100, 30]) await refused(good.slice(0, length).buffer, 'BAD_3MF');
  for (const i of [60, 200, good.length - 6, good.length - 40]) {
    const spoiled = good.slice();
    spoiled[i] ^= 0xFF;
    await refused(spoiled.buffer, 'BAD_3MF');
  }
  await refused(only(model(`<object id="1">${BOX}</object>`, '<item objectid="2"/>')), 'BAD_3MF');
  await refused(only(model(`<object id="1">${BOX.replace('v1="5"', 'v1="50"')}</object>`, '<item objectid="1"/>')), 'BAD_3MF');
  await refused(only(model(`<object id="1">${BOX.replace('x="1"', 'x="one"')}</object>`, '<item objectid="1"/>')), 'BAD_3MF');
  await refused(only(model(`<object id="1">${BOX}</object>`, '<item objectid="1" transform="1 0 0"/>')), 'BAD_3MF');
  await refused(only(model('', '')), 'NO_3MF_MESH');
  await refused(only(model(`<object id="1">${BOX}</object>`, '')), 'NO_3MF_MESH');
  await refused(only(model(`<object id="1" type="support">${BOX}</object>`, '<item objectid="1"/>')), 'NO_3MF_MESH');
});

test('a 3MF made to be endless or huge is refused before it fills the memory', async () => {
  const inside = (id, of, times = 1) => `<object id="${id}"><components>${`<component objectid="${of}"/>`.repeat(times)}</components></object>`;
  await refused(only(model(inside(1, 1), '<item objectid="1"/>')), 'TOO_MANY');
  // Thirty objects, each the next twice: a thousand million boxes.
  await refused(only(model(`${Array.from({ length: 29 }, (_, i) => inside(i + 1, i + 2, 2)).join('')}<object id="30">${BOX}</object>`, '<item objectid="1"/>')), 'TOO_MANY');
  await refused(only(model(`<object id="1">${BOX}</object>`, '<item objectid="1"/>'.repeat(201))), 'TOO_MANY');
  // Copies of one mesh count for as many triangles as they come to.
  const strip = `<object id="1"><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices><triangles>${'<triangle v1="0" v2="1" v3="2"/>'.repeat(1e5)}</triangles></mesh></object>`;
  assert.equal((await readThreeMf(only(model(strip, '<item objectid="1"/>'.repeat(5))))).length, 5);
  await refused(only(model(strip, '<item objectid="1"/>'.repeat(6))), 'BIG_3MF');
  // Ten million spaces pack to ten kilobytes.
  const bomb = only(`${' '.repeat(1e7)}${model('', '')}`);
  assert.ok(bomb.byteLength < 2e4);
  await refused(bomb, 'BIG_3MF', 1e6);
  await refused(bomb, 'NO_3MF_MESH');
  await refused(only(`<model a="${'x'.repeat(3e6)}`), 'BAD_3MF');
  // Points no triangle uses are counted too: more than three to each triangle the app takes.
  const points = `<object id="1"><mesh><vertices>${'<vertex x="0" y="0" z="0"/>'.repeat(1.5e6 + 1)}</vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object>`;
  await refused(only(model(points, '<item objectid="1"/>')), 'BIG_3MF');
});

// A stand-in for IndexedDB whose store keeps at most `quota` characters: a transaction that would
// pass it aborts with QuotaExceededError, as a browser's does, and nothing of it is kept. Adding a key
// that is there aborts with ConstraintError. Transactions run one after another.
function quotaStore(quota) {
  const kept = new Map();
  const count = { puts: 0 };
  const db = {
    close() {},
    transaction() {
      const tx = { error: null, commit() {} };
      const ops = []; // done in turn, on what the transactions before have left
      tx.objectStore = () => ({
        add: (value, key) => (ops.push((staged) => { if (staged.has(key)) tx.error = new DOMException('there', 'ConstraintError'); staged.set(key, value); }), {}),
        put: (value, key) => (count.puts++, ops.push((staged) => staged.set(key, value)), {}),
        delete: (key) => (ops.push((staged) => {
          for (const one of [...staged.keys()]) if (key.upper ? one >= key.lower && one <= key.upper : one === key) staged.delete(one);
        }), {}),
        get: (key) => ({ result: kept.get(key) })
      });
      setTimeout(() => {
        const staged = new Map(kept);
        for (const op of ops) op(staged);
        if (tx.error) return tx.onabort?.();
        const size = [...staged.values()].reduce((sum, value) => sum + JSON.stringify(value).length, 0);
        if (size > quota) {
          tx.error = new DOMException('full', 'QuotaExceededError');
          return tx.onabort?.();
        }
        kept.clear();
        for (const [key, value] of staged) kept.set(key, value);
        return tx.oncomplete?.();
      });
      return tx;
    }
  };
  return { kept, count, indexedDB: { open() { const request = {}; queueMicrotask(() => { request.result = db; request.onsuccess(); }); return request; } } };
}

test('an autosave too large with its undo steps keeps the model alone, and says when even that is too much', async () => {
  const { autosave } = await import('../js/files.js');
  const store = quotaStore(1000);
  const had = globalThis.indexedDB;
  globalThis.indexedDB = store.indexedDB;
  globalThis.IDBKeyRange = { bound: (lower, upper) => ({ lower, upper }) };
  try {
    assert.equal(await autosave.save({ name: 'first', bodies: 'x'.repeat(300) }, { steps: 'y'.repeat(300) }), true);
    assert.ok(store.kept.get('history'));
    // Model and steps together pass the quota; the model alone fits, and the old steps go with the old model.
    store.count.puts = 0;
    assert.equal(await autosave.save({ name: 'second', bodies: 'x'.repeat(600) }, { steps: 'y'.repeat(600) }), true);
    assert.equal((await autosave.load()).name, 'second');
    assert.equal(await autosave.loadHistory(), null);
    assert.equal(store.count.puts, 3, 'written once with its steps and once without, not twice each');
    // A model too large by itself is not kept, and save says so; the last one that fitted stays.
    assert.equal(await autosave.save({ name: 'third', bodies: 'x'.repeat(2000) }, { steps: 'y' }), 'full');
    assert.equal(await autosave.save({ name: 'third', bodies: 'x'.repeat(2000) }), 'full');
    assert.equal((await autosave.load()).name, 'second');
  } finally {
    globalThis.indexedDB = had;
  }
});

// Tabs over one stand-in store: { tab() } opens one, as a page does, with the model it starts from.
async function withTabs(work, quota = 1e6) {
  const { makeAutosave } = await import(`../js/files.js?tabs=${Math.random()}`); // its own connection
  const store = quotaStore(quota);
  const had = globalThis.indexedDB;
  globalThis.indexedDB = store.indexedDB;
  globalThis.IDBKeyRange = { bound: (lower, upper) => ({ lower, upper }) };
  const told = [];
  let count = 0;
  try {
    await work({
      store,
      told,
      async tab() {
        const n = ++count;
        const saver = makeAutosave(() => told.push(n));
        return { saver, model: await saver.load() };
      }
    });
  } finally {
    globalThis.indexedDB = had;
  }
}
const named = async (saver) => (await saver.load())?.name;

test('a tab saves over its own saves, and a second tab that only looks changes nothing', async () => {
  await withTabs(async ({ tab, store, told }) => {
    const a = await tab();
    assert.equal(a.model, null);
    assert.equal(await a.saver.save({ name: 'one' }), true);
    const before = JSON.stringify([...store.kept]);
    const b = await tab();
    assert.equal(b.model.name, 'one');
    assert.equal(await b.saver.newer(), false);
    assert.equal(JSON.stringify([...store.kept]), before, 'opening a tab writes nothing');
    assert.equal(await a.saver.newer(), false);
    assert.equal(await a.saver.save({ name: 'two' }), true);
    assert.equal(await a.saver.save({ name: 'three' }), true);
    assert.deepEqual(told, [1, 1, 1]);
    assert.equal(await b.saver.newer(), true);
  });
});

test('a tab whose model another has gone on from is refused, however many saves later', async () => {
  await withTabs(async ({ tab }) => {
    const a = await tab();
    await a.saver.save({ name: 'one' });
    const b = await tab();
    assert.equal(await b.saver.save({ name: 'from b' }), true); // b goes on from a's
    assert.equal(await a.saver.save({ name: 'from a' }), 'behind');
    await b.saver.save({ name: 'from b again' });
    assert.equal(await a.saver.save({ name: 'from a' }), 'behind');
    assert.equal(await named(b.saver), 'from b again');
  });
});

test('of two tabs saving at once one is kept and the other told, also into an empty store', async () => {
  await withTabs(async ({ tab, store }) => {
    for (const round of [0, 1]) {
      const [a, b] = [await tab(), await tab()];
      const kept = await Promise.all([a.saver.save({ name: `a${round}` }), b.saver.save({ name: `b${round}` })]);
      assert.deepEqual(kept, [true, 'behind']);
      assert.equal(store.kept.get('model').name, `a${round}`);
    }
    // One tab's own saves, begun before the one before is through, are not taken for another's.
    const { saver } = await tab();
    assert.deepEqual(await Promise.all([saver.save({ name: 'x' }), saver.save({ name: 'y' })]), [true, true]);
    assert.equal(store.kept.get('model').name, 'y');
  });
});

test('a tab told to use its own model takes the place of the newer one, whose tab is then refused', async () => {
  await withTabs(async ({ tab, store }) => {
    const a = await tab();
    await a.saver.save({ name: 'one' });
    const b = await tab();
    await b.saver.save({ name: 'from b' });
    await a.saver.takeOver();
    assert.equal(await a.saver.save({ name: 'from a' }), true);
    assert.equal(store.kept.get('model').name, 'from a');
    assert.equal(await b.saver.newer(), true);
    assert.equal(await b.saver.save({ name: 'from b again' }), 'behind');
    // The other way: it loads the newer one, and goes on from there.
    assert.equal(await named(b.saver), 'from a');
    assert.equal(await b.saver.save({ name: 'on from a' }), true);
    // Between being told and saving, another save still counts.
    await a.saver.takeOver();
    await b.saver.save({ name: 'just before' });
    assert.equal(await a.saver.save({ name: 'too late' }), 'behind');
  });
});

test('the undo steps come back only with the model they were saved with', async () => {
  await withTabs(async ({ tab }) => {
    const a = await tab();
    await a.saver.save({ name: 'one' }, { steps: ['one'] });
    const b = await tab();
    assert.deepEqual((await b.saver.loadHistory()).steps, ['one']);
    await a.saver.save({ name: 'two' }, { steps: ['one', 'two'] });
    assert.equal(await b.saver.loadHistory(), null);
    assert.deepEqual((await a.saver.loadHistory()).steps, ['one', 'two']);
  });
});

test('a tab still running the version before is noticed, and never leaves another unable to save', async () => {
  await withTabs(async ({ tab, store }) => {
    const older = (name) => { store.kept.set('model', { name }); store.kept.set('history', { steps: [name] }); };
    older('old');
    const a = await tab();
    assert.equal(a.model.name, 'old');
    assert.deepEqual((await a.saver.loadHistory()).steps, ['old']);
    assert.equal(await a.saver.save({ name: 'one' }), true);
    older('old again');
    assert.equal(await a.saver.newer(), true);
    // The very model the older tab saved before, whose mark is there already.
    older('old');
    const b = await tab();
    assert.equal(await b.saver.save({ name: 'two' }), 'behind');
    await b.saver.takeOver();
    assert.equal(await b.saver.save({ name: 'two' }), true);
  });
});

test('marks are let go after a while, and a tab that slept for longer looks before it saves', async () => {
  const now = Date.now;
  try {
    await withTabs(async ({ tab, store }) => {
      const marks = () => [...store.kept.keys()].filter((key) => /^after \d/.test(key)).length;
      const [a, b] = [await tab(), await tab()];
      await a.saver.save({ name: 'one' });
      await b.saver.load();
      await a.saver.save({ name: 'two' });
      assert.equal(marks(), 1);
      Date.now = () => now() + 100 * 24 * 3600 * 1000;
      assert.equal(await a.saver.save({ name: 'three' }), true);
      await a.saver.save({ name: 'four' });
      assert.equal(marks(), 1, 'those of a hundred days ago are gone');
      assert.equal(await b.saver.save({ name: 'asleep' }), 'behind');
      assert.equal(store.kept.get('model').name, 'four');
    });
  } finally {
    Date.now = now;
  }
});

test('a save too large for the browser, or refused storage, is not taken for another tab', async () => {
  await withTabs(async ({ tab, store }) => {
    const { saver } = await tab();
    assert.equal(await saver.save({ name: 'one' }), true);
    assert.equal(await saver.save({ name: 'x'.repeat(2000) }), 'full');
    assert.equal(await saver.save({ name: 'two' }), true, 'one that fits is kept again');
  }, 1000);
  const { makeAutosave } = await import(`../js/files.js?blocked=${Math.random()}`);
  const had = globalThis.indexedDB;
  globalThis.indexedDB = { open() { throw new DOMException('no', 'SecurityError'); } };
  try {
    const saver = makeAutosave();
    assert.equal(await saver.load(), null);
    assert.equal(await saver.newer(), false);
    await saver.takeOver();
    assert.equal(await saver.save({ name: 'one' }), false);
  } finally {
    globalThis.indexedDB = had;
  }
});
