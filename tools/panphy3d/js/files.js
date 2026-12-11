/* PanPhy3D files: printable exports (binary STL and 3MF), downloads, and the autosave in the
   browser's IndexedDB. A part is { positions: Float32Array, indices: Uint32Array } in millimeters. */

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
      for (const value of [nx, ny, nz, p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]]) {
        data.setFloat32(offset, value, true);
        offset += 4;
      }
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'model/stl' });
}

// ---------- 3MF ----------

// The kernel meshes each face separately. 3MF wants one closed mesh, so corners that share a
// position are joined.
function weld({ positions, indices }) {
  const seen = new Map();
  const vertices = [];
  const remap = new Uint32Array(positions.length / 3);
  for (let i = 0; i < positions.length / 3; i++) {
    const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let id = seen.get(key);
    if (id === undefined) {
      id = vertices.length / 3;
      seen.set(key, id);
      vertices.push(x, y, z);
    }
    remap[i] = id;
  }
  const triangles = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = remap[indices[i]], b = remap[indices[i + 1]], c = remap[indices[i + 2]];
    if (a !== b && b !== c && a !== c) triangles.push(a, b, c);
  }
  return { vertices, triangles };
}

const xmlText = (text) => String(text).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (value) => String(Number(value.toFixed(5)));

// Each object's color is written as a color group of the materials extension, one group for each
// color with that color alone in it, named by the object's pid. That is the form the slicers that
// read colors from other programs' files take (Bambu Studio and OrcaSlicer, which gives each color
// its own filament); the core format's basematerials is read by fewer. A slicer that reads neither
// ignores it. A group must come before the objects that name it.
const MATERIALS = 'http://schemas.microsoft.com/3dmanufacturing/material/2015/02';
const colorOf = (value) => (/^#[0-9a-f]{6}$/i.test(value || '') ? `${value.toUpperCase()}FF` : null);

export async function threeMf(parts, names, colors = []) {
  const groups = new Map(); // color -> the id of its group
  for (const value of colors) {
    const color = colorOf(value);
    if (color && !groups.has(color)) groups.set(color, groups.size + 1);
  }
  const objects = [];
  const items = [];
  parts.forEach((part, index) => {
    const { vertices, triangles } = weld(part);
    const v = [];
    for (let i = 0; i < vertices.length; i += 3) v.push(`<vertex x="${num(vertices[i])}" y="${num(vertices[i + 1])}" z="${num(vertices[i + 2])}"/>`);
    const t = [];
    for (let i = 0; i < triangles.length; i += 3) t.push(`<triangle v1="${triangles[i]}" v2="${triangles[i + 1]}" v3="${triangles[i + 2]}"/>`);
    const id = groups.size + index + 1;
    const group = groups.get(colorOf(colors[index]));
    objects.push(`<object id="${id}" type="model" name="${xmlText(names[index] || 'Object')}"${group ? ` pid="${group}" pindex="0"` : ''}><mesh><vertices>${v.join('')}</vertices><triangles>${t.join('')}</triangles></mesh></object>`);
    items.push(`<item objectid="${id}"/>`);
  });
  const colorGroups = [...groups].map(([color, id]) => `<m:colorgroup id="${id}"><m:color color="${color}"/></m:colorgroup>`);
  const model = `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"${groups.size ? ` xmlns:m="${MATERIALS}"` : ''}><metadata name="Application">PanPhy3D</metadata><resources>${colorGroups.join('')}${objects.join('')}</resources><build>${items.join('')}</build></model>`;
  const types = '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
  const rels = '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
  return new Blob([await zip([['[Content_Types].xml', types], ['_rels/.rels', rels], ['3D/3dmodel.model', model]])], { type: 'model/3mf' });
}

// ---------- Zip ----------

let crcTable = null;
function crc32(bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Deflates bytes where the browser has CompressionStream; otherwise the entry is stored as it is.
async function deflate(bytes) {
  if (typeof CompressionStream !== 'function') return null;
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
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
  for (const [name, text] of files) {
    const nameBytes = encoder.encode(name);
    const raw = encoder.encode(text);
    const crc = crc32(raw);
    const packed = raw.length > 2048 ? await deflate(raw) : null;
    const body = packed || raw;
    const method = packed ? 8 : 0;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034B50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, method, true);
    local.setUint16(10, 0, true);
    local.setUint16(12, 0x21, true); // 1980-01-01
    local.setUint32(14, crc, true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, raw.length, true);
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
    entry.setUint32(20, body.length, true);
    entry.setUint32(24, raw.length, true);
    entry.setUint16(28, nameBytes.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), nameBytes);
    offset += 30 + nameBytes.length + body.length;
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

async function transact(mode, work) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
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

// Storage can be unavailable (private windows): the app then simply does not remember the model.
// The model and its last undo steps (see history-store.js) are saved together, so that the steps
// read back are always those of the model read back.
export const autosave = {
  async load() {
    try { return (await transact('readonly', (store) => store.get('model'))) || null; } catch { return null; }
  },
  async loadHistory() {
    try { return (await transact('readonly', (store) => store.get('history'))) || null; } catch { return null; }
  },
  async save(model, history = null) {
    try {
      await transact('readwrite', (store) => {
        store.put(model, 'model');
        return history ? store.put(history, 'history') : store.delete('history');
      });
    } catch { /* not remembered */ }
  }
};
