/* PanPhy3D files: printable exports (binary STL and 3MF), reading a 3MF, downloads, and the
   autosave in the browser's IndexedDB. A part is { positions: Float32Array, indices: Uint32Array } in millimeters. */

// ---------- STL ----------

// One binary STL holding every part. STL has no units; slicers read it as millimeters.
export function stlBinary(parts) {
  const count = parts.reduce((sum, part) => sum + part.indices.length / 3, 0);
  const buffer = new ArrayBuffer(84 + count * 50);
  const data = new DataView(buffer);
  new TextEncoder().encodeInto('PanPhy3D model, millimeters', new Uint8Array(buffer, 0, 80));
  data.setUint32(80, count, true);
  let offset = 84;
  for (const { positions: p, indices } of parts) {
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3;
      const b = indices[i + 1] * 3;
      const c = indices[i + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const length = Math.hypot(nx, ny, nz) || 1;
      nx /= length; ny /= length; nz /= length;
      data.setFloat32(offset, nx, true);
      data.setFloat32(offset + 4, ny, true);
      data.setFloat32(offset + 8, nz, true);
      for (let k = 0; k < 3; k++) {
        const at = [a, b, c][k];
        data.setFloat32(offset + 12 + k * 12, p[at], true);
        data.setFloat32(offset + 16 + k * 12, p[at + 1], true);
        data.setFloat32(offset + 20 + k * 12, p[at + 2], true);
      }
      offset += 50;
    }
  }
  return new Blob([buffer], { type: 'model/stl' });
}

// ---------- 3MF ----------

// The kernel meshes each face separately. 3MF wants one closed mesh, so corners that share a
// position are joined: those that are written the same, and no others. Joining any that were near
// folded slivers over, and the mesh that came back could not be made solid.
function weld({ positions, indices }) {
  const seen = new Map();
  const vertices = []; // as they are written
  const remap = new Uint32Array(positions.length / 3);
  for (let i = 0; i < positions.length / 3; i++) {
    const key = `<vertex x="${num(positions[i * 3])}" y="${num(positions[i * 3 + 1])}" z="${num(positions[i * 3 + 2])}"/>`;
    let id = seen.get(key);
    if (id === undefined) {
      id = vertices.length;
      seen.set(key, id);
      vertices.push(key);
    }
    remap[i] = id;
  }
  const triangles = new Uint32Array(indices.length);
  const from = new Uint32Array(indices.length / 3); // the triangle each kept one was
  let kept = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = remap[indices[i]], b = remap[indices[i + 1]], c = remap[indices[i + 2]];
    if (a !== b && b !== c && a !== c) {
      from[kept / 3] = i / 3;
      triangles[kept] = a;
      triangles[kept + 1] = b;
      triangles[kept + 2] = c;
      kept += 3;
    }
  }
  return { vertices, triangles: triangles.subarray(0, kept), from };
}

const xmlText = (text) => String(text).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (value) => String(Number(value.toFixed(6)));

// Each object's color is written as a color group of the materials extension, one group for each
// color with that color alone in it, named by the object's pid. That is the form the slicers that
// read colors from other programs' files take (Bambu Studio and OrcaSlicer, which gives each color
// its own filament); the core format's basematerials is read by fewer. A slicer that reads neither
// ignores it. A group must come before the objects that name it. A face with a color of its own
// (faceColors: { [face]: '#rrggbb' } for each object, found through a part's faceOf) has its
// triangles name that color's group.
const MATERIALS = 'http://schemas.microsoft.com/3dmanufacturing/material/2015/02';
const colorOf = (value) => (/^#[0-9a-f]{6}$/i.test(value || '') ? `${value.toUpperCase()}FF` : null);

export async function threeMf(parts, names, colors = [], faceColors = []) {
  const groups = new Map(); // color -> the id of its group
  const painted = parts.map((part, i) => (part.faceOf && faceColors[i] ? faceColors[i] : null));
  for (const value of [...colors, ...painted.flatMap((own) => Object.values(own || {}))]) {
    const color = colorOf(value);
    if (color && !groups.has(color)) groups.set(color, groups.size + 1);
  }
  // The model is turned into bytes an object at a time, so the text of the whole model, which
  // can run to hundreds of megabytes, is never held at once.
  const encoder = new TextEncoder();
  const model = [];
  const items = [];
  const colorGroups = [...groups].map(([color, id]) => `<m:colorgroup id="${id}"><m:color color="${color}"/></m:colorgroup>`);
  model.push(encoder.encode(`<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"${groups.size ? ` xmlns:m="${MATERIALS}"` : ''}><metadata name="Application">PanPhy3D</metadata><resources>${colorGroups.join('')}`));
  parts.forEach((part, index) => {
    const { vertices, triangles, from } = weld(part);
    const id = groups.size + index + 1;
    const group = groups.get(colorOf(colors[index]));
    const text = [`<object id="${id}" type="model" name="${xmlText(names[index] || 'Object')}"${group ? ` pid="${group}" pindex="0"` : ''}><mesh><vertices>`];
    for (const vertex of vertices) text.push(vertex);
    text.push('</vertices><triangles>');
    const own = painted[index];
    for (let i = 0; i < triangles.length; i += 3) {
      const face = own && own[part.faceOf[from[i / 3]]];
      const paint = face ? groups.get(colorOf(face)) : null;
      text.push(`<triangle v1="${triangles[i]}" v2="${triangles[i + 1]}" v3="${triangles[i + 2]}"${paint ? ` pid="${paint}" p1="0"` : ''}/>`);
    }
    text.push('</triangles></mesh></object>');
    model.push(encoder.encode(text.join('')));
    items.push(`<item objectid="${id}"/>`);
  });
  model.push(encoder.encode(`</resources><build>${items.join('')}</build></model>`));
  const types = '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
  const rels = '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
  return new Blob([await zip([['[Content_Types].xml', types], ['_rels/.rels', rels], ['3D/3dmodel.model', model]])], { type: 'model/3mf' });
}

// ---------- Zip ----------

let crcTable = null;
// A running CRC: pass the last one back in to go on with the next bytes.
function crc32(bytes, last = 0) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = (last ^ 0xFFFFFFFF) >>> 0;
  for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Deflates bytes where the browser has CompressionStream; otherwise the entry is stored as it is.
async function deflate(chunks) {
  if (typeof CompressionStream !== 'function') return null;
  try {
    const stream = new Blob(chunks).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

async function zip(files) {
  const encoder = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  // Each file is text or a list of byte chunks.
  for (const [name, content] of files) {
    const nameBytes = encoder.encode(name);
    const parts = typeof content === 'string' ? [encoder.encode(content)] : content;
    const size = parts.reduce((sum, part) => sum + part.length, 0);
    const crc = parts.reduce((sum, part) => crc32(part, sum), 0);
    const packed = size > 2048 ? await deflate(parts) : null;
    const body = packed || new Blob(parts);
    const method = packed ? 8 : 0;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034B50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, method, true);
    local.setUint16(10, 0, true);
    local.setUint16(12, 0x21, true); // 1980-01-01
    local.setUint32(14, crc, true);
    local.setUint32(18, packed ? packed.length : size, true);
    local.setUint32(22, size, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, body);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014B50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, method, true);
    entry.setUint16(12, 0, true);
    entry.setUint16(14, 0x21, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, packed ? packed.length : size, true);
    entry.setUint32(24, size, true);
    entry.setUint16(28, nameBytes.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), nameBytes);
    offset += 30 + nameBytes.length + (packed ? packed.length : size);
  }
  const centralSize = central.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054B50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)]);
}

// ---------- Reading a 3MF ----------

// What a file may unpack to and hold, so that one that is huge, or made to be, is refused
// (BIG_3MF) and not read until the memory runs out.
const UNPACKED_LIMIT = 400 * 1024 * 1024; // bytes
const TRIANGLE_LIMIT = 5e5; // a little more than the largest STL the app takes
const OBJECT_LIMIT = 200;
const ENTRY_LIMIT = 10000;
const TAG_LIMIT = 1 << 20; // characters in one tag or comment

const MILLIMETERS = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const badFile = () => new Error('BAD_3MF');

// The files of a zip, from the list at its end: name -> where its bytes are. The names are in
// lower case with no slash before them, as a 3MF's parts are found whatever case they are in.
// ZIP64 (longer numbers, beside the old ones) is read too: slicers write it for small files.
function zipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const [u16, u32, u64] = [(at) => view.getUint16(at, true), (at) => view.getUint32(at, true), (at) => Number(view.getBigUint64(at, true))];
  let end = bytes.length - 22;
  const first = Math.max(0, end - 0xFFFF); // a comment can follow the list's end
  while (end >= first && u32(end) !== 0x06054B50) end--;
  if (end < first) throw badFile();
  let count = u16(end + 10);
  let at = u32(end + 16);
  if (end >= 20 && u32(end - 20) === 0x07064B50) {
    const far = u64(end - 12);
    if (u32(far) !== 0x06064B50) throw badFile();
    count = u64(far + 32);
    at = u64(far + 48);
  }
  if (count > ENTRY_LIMIT) throw badFile();
  const files = new Map();
  for (let i = 0; i < count; i++) {
    if (u32(at) !== 0x02014B50) throw badFile();
    const entry = { locked: Boolean(u16(at + 8) & 1), method: u16(at + 10), crc: u32(at + 16), packed: u32(at + 20), at: u32(at + 42) };
    const size = u32(at + 24);
    const extra = at + 46 + u16(at + 28);
    const extraEnd = extra + u16(at + 30);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, extra)).replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
    for (let k = extra; k + 4 <= extraEnd; k += 4 + u16(k + 2)) {
      if (u16(k) !== 1) continue;
      let from = k + 4; // only the numbers too long for their old places are here, in this order
      if (size === 0xFFFFFFFF) from += 8;
      if (entry.packed === 0xFFFFFFFF) { entry.packed = u64(from); from += 8; }
      if (entry.at === 0xFFFFFFFF) entry.at = u64(from);
      break;
    }
    if (!files.has(name)) files.set(name, entry);
    at = extraEnd + u16(at + 32);
  }
  return files;
}

// Unpacks one file of a zip, a piece at a time, to each(bytes). room.left is what may still be
// unpacked: it counts what comes out, as what the zip says of a file's size may not be so.
async function unpack(bytes, { locked, method, crc, packed, at }, room, each) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (locked || (method !== 0 && method !== 8) || view.getUint32(at, true) !== 0x04034B50) throw badFile();
  const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
  if (start + packed > bytes.length) throw badFile();
  let stream = new Blob([bytes.subarray(start, start + packed)]).stream();
  if (method === 8) stream = stream.pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  let sum = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    room.left -= value.length;
    if (room.left < 0) {
      reader.cancel().catch(() => {});
      throw new Error('BIG_3MF');
    }
    sum = crc32(value, sum);
    each(value);
  }
  if (sum !== crc) throw badFile();
}

const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const plainText = (text) => (text.includes('&') ? text.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (whole, hex, dec, name) => {
  if (name) return ENTITIES[name] ?? whole;
  const code = hex ? parseInt(hex, 16) : Number(dec);
  return code <= 0x10FFFF ? String.fromCodePoint(code) : whole;
}) : text);

// Reads XML that comes in pieces, and calls open(name, attributes) and close(name) for its tags:
// a worker has no DOMParser, and a model's text can be longer than one string may be. Names come
// without their prefix, which each program chooses for itself; what is between tags is let go.
function tagReader(open, close) {
  let rest = '';
  // Where the tag that begins at `from` ends, past any > inside its quotes, or -1.
  const endOf = (from) => {
    for (const [mark, finish] of [['<!--', '-->'], ['<![CDATA[', ']]>'], ['<?', '?>']]) {
      if (!rest.startsWith(mark, from)) continue;
      const end = rest.indexOf(finish, from + mark.length);
      return end < 0 ? -1 : end + finish.length - 1;
    }
    for (let i = from + 1; i < rest.length; i++) {
      const code = rest.charCodeAt(i);
      if (code === 62) return i; // >
      if (code !== 34 && code !== 39) continue; // a quote
      i = rest.indexOf(rest[i], i + 1);
      if (i < 0) return -1;
    }
    return -1;
  };
  return {
    push(text) {
      rest += text;
      let at = rest.indexOf('<');
      while (at >= 0) {
        const end = endOf(at);
        if (end < 0) break;
        const sort = rest[at + 1];
        if (sort === '/') close(rest.slice(at + 2, end).trim().replace(/^.*:/, ''));
        else if (sort !== '!' && sort !== '?') {
          const whole = rest[end - 1] === '/';
          const tag = rest.slice(at + 1, whole ? end - 1 : end);
          const space = tag.search(/\s/);
          const name = (space < 0 ? tag : tag.slice(0, space)).replace(/^.*:/, '');
          const attrs = {};
          if (space >= 0) for (const [, key, a, b] of tag.matchAll(/([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[key] = plainText(a ?? b);
          open(name, attrs);
          if (whole) close(name);
        }
        at = rest.indexOf('<', end + 1);
      }
      rest = at < 0 ? '' : rest.slice(at);
      if (rest.length > TAG_LIMIT) throw badFile();
    },
    end() { if (rest) throw badFile(); }
  };
}

// The 12 numbers of a 3MF transform, with its move in millimeters: a point is a row, times it.
function matrixOf(text, unit) {
  if (text === undefined) return IDENTITY;
  const m = text.trim().split(/\s+/).map(Number);
  if (m.length !== 12 || !m.every(Number.isFinite)) throw badFile();
  return m.map((value, i) => (i < 9 ? value : value * unit));
}
// One transform, then another.
const then = (a, b) => Array.from({ length: 12 }, (_, i) => {
  const [row, k] = [Math.floor(i / 3) * 3, i % 3];
  return a[row] * b[k] + a[row + 1] * b[k + 3] + a[row + 2] * b[k + 6] + (row === 9 ? b[k + 9] : 0);
});

const partName = (path) => {
  let name = String(path);
  try { name = decodeURIComponent(name); } catch { /* as it is written */ }
  return name.replace(/^(\.?\/)+/, '').toLowerCase();
};
// p:path, the part another object is in (the production extension), whatever its prefix is.
const pathIn = (attrs) => {
  const key = Object.keys(attrs).find((name) => /(^|:)path$/.test(name));
  return key && partName(attrs[key]);
};

// Reads one model part: { unit, objects, colors, items }. count.triangles and count.points are
// how many have been read from the file so far.
function modelReader(count) {
  const model = { unit: 0, objects: new Map(), colors: new Map(), items: [] };
  let object = null;
  let colors = null;
  let build = false;
  const open = (name, a) => {
    if (object) {
      if (name === 'vertex') {
        // No mesh the app takes has more points than three to a triangle: a small file of
        // millions of points no triangle uses would otherwise fill the memory.
        if ((count.points = (count.points || 0) + 1) > 3 * TRIANGLE_LIMIT) throw new Error('BIG_3MF');
        object.points.push(Number(a.x), Number(a.y), Number(a.z));
      }
      else if (name === 'triangle') {
        if (++count.triangles > TRIANGLE_LIMIT) throw new Error('BIG_3MF');
        object.corners.push(Number(a.v1), Number(a.v2), Number(a.v3));
        // What colors the triangle, its own color or else the object's, and how much of it.
        const paint = `${a.pid ?? object.pid}/${a.p1 ?? object.pindex}`;
        object.paints.set(paint, (object.paints.get(paint) || 0) + sizeIn(object.points, a.v1, a.v2, a.v3));
      } else if (name === 'component') object.components.push({ id: a.objectid, path: pathIn(a), matrix: matrixOf(a.transform, model.unit) });
    } else if (name === 'object') {
      object = { id: a.id, type: a.type || 'model', name: a.name || '', pid: a.pid, pindex: a.pindex ?? '0', points: [], corners: [], components: [], paints: new Map() };
      if (!model.objects.has(a.id)) model.objects.set(a.id, object);
    } else if (name === 'model') {
      model.unit = MILLIMETERS[a.unit || 'millimeter'];
      if (!model.unit) throw badFile();
    } else if (name === 'colorgroup' || name === 'basematerials') model.colors.set(a.id, (colors = []));
    else if (colors && (name === 'color' || name === 'base')) {
      const [, color] = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec((a.color || a.displaycolor || '').trim()) || [];
      colors.push(color ? `#${color.toUpperCase()}` : null);
    } else if (name === 'build') build = true;
    else if (build && name === 'item') model.items.push({ id: a.objectid, path: pathIn(a), matrix: matrixOf(a.transform, model.unit) });
  };
  const close = (name) => {
    if (name === 'object') object = null;
    else if (name === 'colorgroup' || name === 'basematerials') colors = null;
    else if (name === 'build') build = false;
  };
  return { model, open, close };
}

// A triangle's area among points as they are read, and something for one of no area or out of range.
function sizeIn(points, ...corners) {
  const [a, b, c] = corners.map((v) => [0, 1, 2].map((k) => points[v * 3 + k]));
  const [p, q] = [b, c].map((one) => one.map((v, k) => v - a[k]));
  return (Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]) || 0) + 1e-9;
}

// The color most of an object's surface has, or null where the file gives none.
function colorIn(model, object) {
  const [paint = ''] = [...object.paints].reduce((best, one) => (one[1] > best[1] ? one : best), ['', 0]);
  const [pid, index] = paint.split('/');
  return (model.colors.get(pid) || [])[Number(index)] || null;
}

// An object's mesh where it is placed, in millimeters: corners that share a place (as an STL
// holds places, in single precision) made one point, and turned the other way round by a mirror.
function meshAt(points, corners, unit, m) {
  const places = new Map();
  const positions = [];
  if (!corners.every((corner) => Number.isInteger(corner) && corner >= 0 && corner < points.length / 3)) throw badFile();
  const remap = new Uint32Array(points.length / 3);
  for (const i of new Set(corners)) {
    const [x, y, z] = [points[i * 3] * unit, points[i * 3 + 1] * unit, points[i * 3 + 2] * unit];
    const at = [0, 1, 2].map((k) => Math.fround(x * m[k] + y * m[k + 3] + z * m[k + 6] + m[k + 9]));
    if (!at.every(Number.isFinite)) throw badFile();
    const name = at.join();
    let id = places.get(name);
    if (id === undefined) {
      places.set(name, (id = places.size));
      positions.push(...at);
    }
    remap[i] = id;
  }
  const turned = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]) < 0;
  const indices = new Uint32Array(corners.length);
  for (let i = 0; i < corners.length; i += 3) {
    indices[i] = remap[corners[i]];
    indices[i + 1] = remap[corners[i + (turned ? 2 : 1)]];
    indices[i + 2] = remap[corners[i + (turned ? 1 : 2)]];
  }
  return { positions: new Float32Array(positions), indices };
}

// The objects a 3MF is to print, in order: [{ name, color, set, positions, indices }], each a mesh
// in millimeters where the file puts it. name is '' and color null where the file gives none (a name is cut to the 40 letters one has here). An
// object put together from others (components) is all of those, with the same number as their set.
// Slicers' project files keep names in a settings file, which says as well which pieces are no solid
// but a place for a setting, or a piece to take away: those are left out. Bambu Studio's and
// OrcaSlicer's pieces are components; PrusaSlicer's are runs of the triangles of one mesh.
// Fails as BAD_3MF, NO_3MF_MESH, BIG_3MF or TOO_MANY. limit: how many bytes it may unpack to.
export async function readThreeMf(data, limit = UNPACKED_LIMIT) {
  try {
    const bytes = new Uint8Array(data);
    const files = zipEntries(bytes);
    const room = { left: limit };
    const count = { triangles: 0 };
    const readXml = async (name, open, close = () => {}) => {
      const entry = files.get(name);
      if (!entry) throw badFile();
      const tags = tagReader(open, close);
      let decoder = null;
      await unpack(bytes, entry, room, (chunk) => {
        // The first two bytes of UTF-16 say which it is; all else is UTF-8.
        decoder ||= new TextDecoder(chunk[0] === 0xFF && chunk[1] === 0xFE ? 'utf-16le' : chunk[0] === 0xFE && chunk[1] === 0xFF ? 'utf-16be' : 'utf-8');
        tags.push(decoder.decode(chunk, { stream: true }));
      });
      tags.end();
    };
    const models = new Map();
    const modelAt = async (path) => {
      if (!models.has(path)) {
        const { model, open, close } = modelReader(count);
        await readXml(path, open, close);
        if (!model.unit) throw badFile(); // no <model> in it
        models.set(path, model);
      }
      return models.get(path);
    };

    let root = '3d/3dmodel.model';
    if (files.has('_rels/.rels')) {
      await readXml('_rels/.rels', (name, a) => {
        if (name === 'Relationship' && /\/3dmodel$/.test(a.Type || '') && a.Target) root = partName(a.Target);
      });
    }

    // What slicers' settings say of an object, under its id, and of each piece of it: under both
    // ids (part), or in the object's volumes, with its first triangle and its last (volume).
    const told = new Map();
    for (const name of ['metadata/model_settings.config', 'metadata/slic3r_pe_model.config']) {
      if (!files.has(name)) continue;
      let id = null;
      let object = null;
      let piece = null;
      await readXml(name, (tag, a) => {
        if (tag === 'object') told.set((id = a.id), (object = { name: '', solid: true, volumes: [] }));
        else if (tag === 'part' && object) told.set(`${id}/${a.id}`, (piece = { name: '', solid: !a.subtype || a.subtype === 'normal_part' }));
        else if (tag === 'volume' && object) object.volumes.push((piece = { name: '', solid: true, first: Number(a.firstid), last: Number(a.lastid) }));
        else if (tag === 'metadata' && object) {
          const one = piece || object;
          if (a.key === 'name') one.name ||= a.value || '';
          else if (piece && ((a.key === 'volume_type' && a.value !== 'ModelPart') || (a.key === 'modifier' && a.value === '1'))) one.solid = false;
        }
      }, (tag) => {
        if (tag === 'part' || tag === 'volume') piece = null;
        else if (tag === 'object') object = piece = null;
      });
    }

    const out = [];
    let visits = 0;
    let triangles = 0;
    const { items } = await modelAt(root);
    for (const [set, item] of items.entries()) {
      const pieces = [];
      const visit = async (path, id, matrix, deep) => {
        // An object inside itself would go on for ever, and a few, each twice in the next, for as long.
        if (deep > 30 || ++visits > ENTRY_LIMIT) throw new Error('TOO_MANY');
        const model = await modelAt(path);
        const object = model.objects.get(id);
        if (!object) throw badFile();
        if (object.type !== 'model' || told.get(`${item.id}/${id}`)?.solid === false) return;
        if (object.corners.length) {
          const volumes = (path === root && told.get(id)?.volumes) || [];
          for (const { name, solid, first, last } of volumes.length ? volumes : [{ name: '', solid: true, first: 0, last: Infinity }]) {
            const corners = solid ? object.corners.slice(first * 3, (last + 1) * 3) : [];
            if (!corners.length) continue;
            if (out.length + pieces.length >= OBJECT_LIMIT) throw new Error('TOO_MANY');
            if ((triangles += corners.length / 3) > TRIANGLE_LIMIT) throw new Error('BIG_3MF');
            pieces.push({ name: name || told.get(`${item.id}/${id}`)?.name || object.name, color: colorIn(model, object), set, ...meshAt(object.points, corners, model.unit, matrix) });
          }
        }
        for (const part of object.components) await visit(part.path || path, part.id, then(part.matrix, matrix), deep + 1);
      };
      await visit(item.path || root, item.id, item.matrix, 0);
      const whole = (await modelAt(item.path || root)).objects.get(item.id).name || told.get(item.id)?.name || '';
      for (const piece of pieces) {
        out.push({ ...piece, name: (pieces.length > 1 ? piece.name || whole : whole || piece.name).trim().slice(0, 40).trim() });
      }
    }
    if (!out.length) throw new Error('NO_3MF_MESH');
    return out;
  } catch (error) {
    // Anything else that goes wrong comes of a file that is not what it should be.
    throw /^(BAD_3MF|NO_3MF_MESH|BIG_3MF|TOO_MANY)$/.test(error?.message) ? error : badFile();
  }
}

// ---------- Download ----------

export function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// ---------- Autosave ----------

const DB_NAME = 'panphy3d';
const STORE = 'autosave';

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// The database stays open, so that a save begun as the page closes is under way before it is gone
// (see scheduleSave in app-files.js).
let opened = null;
function connected() {
  opened ||= open().then((db) => {
    const lost = () => { opened = null; };
    db.onclose = lost;
    db.onversionchange = () => { db.close(); lost(); };
    return db;
  }).catch((error) => {
    opened = null;
    throw error;
  });
  return opened;
}

const isFull = (error) => error?.name === 'QuotaExceededError';
const isTaken = (error) => error?.name === 'ConstraintError'; // add found the key there already

async function transact(mode, work) {
  const attempt = async () => {
    const db = await connected();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = (event) => reject(event?.target?.error || tx.error);
      tx.onabort = () => reject(tx.error);
      if (mode === 'readwrite') tx.commit?.(); // now: one left open when the page goes is undone
    });
  };
  try {
    return await attempt();
  } catch (error) {
    // Too much for the browser's storage, or a save already followed: the same again would only fail again.
    if (isFull(error) || isTaken(error)) throw error;
    // A tablet can drop the connection of an app that was put away: once more, over a new one.
    const db = await opened?.catch(() => null);
    db?.close();
    opened = null;
    return attempt();
  }
}

// Fonts the person added for text, as [{ name, data }], kept beside the model.
export const fontStore = {
  async load() {
    try { return (await transact('readonly', (store) => store.get('fonts'))) || []; } catch { return []; }
  },
  async save(list) {
    try { await transact('readwrite', (store) => store.put(list, 'fonts')); } catch { /* not remembered */ }
  }
};

// Every tab saves to the same place, so a tab may save only over the save its own model comes from:
// the one it read, or its own last. Each save has a name of its own (`saved` in the model's record),
// and leaves a mark saying that the save before it has been followed. A mark can be made only once, so
// of two tabs that go on from the same save the second is refused, however close together they are.
// Nothing is read first: a save begun as the page closes would be gone before the answer came.
// A model saved by a version from before saves had names goes by what is in it.
const MARK = 'after ';
const MARKS_KEPT = 60 * 24 * 3600 * 1000; // milliseconds; a tab that slept for longer looks before it saves
const stampAt = (time) => String(Math.max(0, time)).padStart(14, '0');
const newName = () => `${stampAt(Date.now())} ${Math.random().toString(36).slice(2, 12)}`;
function nameOfSave(model) {
  if (!model) return 'none';
  if (typeof model.saved === 'string') return model.saved;
  let hash = 0;
  const text = JSON.stringify(model);
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0;
  return `old ${text.length} ${hash}`;
}

// Storage can be unavailable (private windows): the app then simply does not remember the model.
// The model and its last undo steps (see history-store.js) are saved together, so that the steps
// read back are always those of the model read back. Where the two together are more than the
// browser will keep, the model is saved alone, without its steps, rather than not at all: a
// reload then opened an older model.
// One tab's hold on the saved model. tell(): called after each save, for the other tabs to hear of it.
export function makeAutosave(tell = () => {}) {
  let from = 'none'; // the save this tab's model comes from
  let over = false; // the save it goes on from is one it was told to replace (takeOver)
  let queue = Promise.resolve(); // one after another, so that each knows whether the one before was kept
  const next = (work) => (queue = queue.then(work, work));
  const read = (key) => transact('readonly', (store) => store.get(key));

  async function write(model, history) {
    if (from < stampAt(Date.now() - MARKS_KEPT) && nameOfSave(await read('model').catch(() => null)) !== from) return 'behind';
    const name = newName();
    const attempt = (steps) => transact('readwrite', (store) => {
      // The same model can be saved again without a name, and have its mark already.
      if (over && !/^\d/.test(from)) store.delete(MARK + from);
      store.add(1, MARK + from);
      store.delete(IDBKeyRange.bound(MARK, MARK + stampAt(Date.now() - MARKS_KEPT)));
      store.put({ ...model, saved: name }, 'model');
      return steps ? store.put({ ...steps, saved: name }, 'history') : store.delete('history');
    });
    const kept = () => {
      from = name;
      over = false;
      tell();
      return true;
    };
    for (const steps of history ? [history, null] : [null]) {
      try {
        await attempt(steps);
        return kept();
      } catch (error) {
        // Tried twice over a lost connection, a save can find its own mark.
        if (isTaken(error)) return nameOfSave(await read('model').catch(() => null)) === name ? kept() : 'behind';
        if (!isFull(error)) return false; // not remembered
      }
    }
    return 'full';
  }

  return {
    // The saved model, which this tab goes on from; null where there is none.
    load: () => next(async () => {
      try {
        const model = (await read('model')) || null;
        from = nameOfSave(model);
        over = false;
        return model;
      } catch { return null; }
    }),
    // The undo steps saved with that model; null where another tab has saved since.
    loadHistory: () => next(async () => {
      try {
        const steps = await read('history');
        return steps && (steps.saved || 'old') === (from.startsWith('old') ? 'old' : from) ? steps : null;
      } catch { return null; }
    }),
    // Whether another tab has saved since: a model this one's does not come from.
    newer: () => next(async () => {
      try {
        const model = await read('model');
        return Boolean(model) && nameOfSave(model) !== from;
      } catch { return false; }
    }),
    // This tab's model may take the place of the one saved, whichever that is.
    takeOver: () => next(async () => {
      try {
        from = nameOfSave(await read('model'));
        over = true;
      } catch { /* the save says how it went */ }
    }),
    // Resolves true once the model is kept, 'behind' where another tab has saved since, 'full' where
    // even the model alone is too much, and false where storage cannot be used.
    save: (model, history = null) => next(() => write(model, history))
  };
}

let tabs = null; // where tabs tell each other of a save
export const autosave = makeAutosave(() => tabs?.postMessage('saved'));
// listener() runs when another tab has saved, where the browser lets tabs talk to each other.
export function onOtherSave(listener) {
  try {
    tabs = new BroadcastChannel('panphy3d-autosave');
    tabs.onmessage = listener;
  } catch { /* found out when the tab is next shown, or saves */ }
}
