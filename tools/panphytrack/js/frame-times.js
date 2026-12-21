// Reads when each frame of a video file is shown from the file's own index, without playing it.
// Phones film at an uneven rate, and a browser says only when the picture on show now is due.
// No app state. MP4, MOV, WebM and MKV; any other file, or one that is damaged or edited in a way
// not followed here, gives null.

// Reads anywhere in the file through a window, so that a jump over picture data costs nothing.
const WINDOW_BYTES = 1 << 16;

function fileReader(file) {
	let start = 0;
	let view = new DataView(new ArrayBuffer(0));
	const load = async (from, length) => new DataView(await file.slice(from, from + length).arrayBuffer());
	return {
		size: file.size,
		// A view that begins at `from` and holds `length` bytes, or as many as are left.
		async at(from, length) {
			if (length > WINDOW_BYTES) return load(from, length);
			if (from < start || from + length > start + view.byteLength) {
				start = from;
				view = await load(from, WINDOW_BYTES);
			}
			const offset = from - start;
			return new DataView(view.buffer, offset, Math.max(0, Math.min(length, view.byteLength - offset)));
		}
	};
}

/* MP4 and MOV: boxes of [size, type, content] */
const LARGEST_INDEX = 1 << 27;
// More frames than any clip the app can step through: a damaged table, which would hold up the page.
const MOST_FRAMES = 1e6;
const room = (list, count) => { if (list.length + count > MOST_FRAMES) throw new RangeError('too many frames'); };

const boxType = (view, at) => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));

const uint64 = (view, at) => view.getUint32(at) * 2 ** 32 + view.getUint32(at + 4);

const int64 = (view, at) => view.getInt32(at) * 2 ** 32 + view.getUint32(at + 4);

// The boxes directly inside a view, as { type, body }.
function boxesIn(view) {
	const boxes = [];
	for (let at = 0; at + 8 <= view.byteLength;) {
		let size = view.getUint32(at), header = 8;
		if (size === 1 && at + 16 <= view.byteLength) { size = uint64(view, at + 8); header = 16; }
		if (size === 0) size = view.byteLength - at;
		if (size < header || at + size > view.byteLength) break;
		boxes.push({ type: boxType(view, at + 4), body: new DataView(view.buffer, view.byteOffset + at + header, size - header) });
		at += size;
	}
	return boxes;
}

// The first box down a path of types, or undefined.
function boxAt(view, ...path) {
	let body = view;
	for (const type of path) body = body && boxesIn(body).find(box => box.type === type)?.body;
	return body;
}

// Movie, media and track headers put the same fields after times of 4 or 8 bytes.
const timescaleOf = (header) => header.getUint32(header.getUint8(0) === 1 ? 20 : 12);

const trackIdOf = (header) => header.getUint32(header.getUint8(0) === 1 ? 20 : 12);

// The part of the track that is shown: { delay, from, until } in the track's own units.
function readEdit(trak, movieScale, scale) {
	const list = boxAt(trak, 'edts', 'elst');
	const edit = { delay: 0, from: 0, until: Infinity };
	if (!list) return edit;
	const long = list.getUint8(0) === 1, bytes = long ? 20 : 12;
	let found = false;
	for (let i = 0; i < list.getUint32(4); i++) {
		const at = 8 + i * bytes;
		const duration = (long ? uint64(list, at) : list.getUint32(at)) * scale / movieScale;
		const from = long ? int64(list, at + 8) : list.getInt32(at + 4);
		const rate = list.getInt32(at + bytes - 4);
		if (from < 0 && !found) edit.delay += duration;
		else if (found || from < 0 || rate !== 0x10000) return null;
		else {
			found = true;
			edit.from = from;
			if (duration > 0) edit.until = from + duration;
		}
	}
	return edit;
}

// Times of the frames in the movie's own table, in the order they are stored.
function readSampleTimes(trak) {
	const table = boxAt(trak, 'mdia', 'minf', 'stbl');
	const steps = boxAt(table, 'stts'), shifts = boxAt(table, 'ctts');
	const times = [];
	let time = 0;
	for (let i = 0; steps && i < steps.getUint32(4); i++) {
		const step = steps.getUint32(12 + i * 8);
		room(times, steps.getUint32(8 + i * 8));
		for (let n = steps.getUint32(8 + i * 8); n > 0; n--) { times.push(time); time += step; }
	}
	let index = 0;
	for (let i = 0; shifts && i < shifts.getUint32(4); i++) {
		const shift = shifts.getInt32(12 + i * 8);
		for (let n = shifts.getUint32(8 + i * 8); n > 0 && index < times.length; n--) times[index++] += shift;
	}
	return { times, end: time };
}

// Adds the frames of one fragment (recordings made in a browser come in fragments).
function readFragment(moof, trackId, usualStep, track) {
	for (const { type, body: traf } of boxesIn(moof)) {
		const header = type === 'traf' && boxAt(traf, 'tfhd');
		if (!header || header.getUint32(4) !== trackId) continue;
		const flags = header.getUint32(0) & 0xffffff;
		const step = flags & 8 ? header.getUint32(8 + (flags & 1 ? 8 : 0) + (flags & 2 ? 4 : 0)) : usualStep;
		const start = boxAt(traf, 'tfdt');
		if (start) track.end = start.getUint8(0) === 1 ? uint64(start, 4) : start.getUint32(4);
		for (const { type: runType, body: run } of boxesIn(traf)) {
			if (runType !== 'trun') continue;
			const has = run.getUint32(0) & 0xffffff;
			let at = 8 + (has & 1 ? 4 : 0) + (has & 4 ? 4 : 0);
			room(track.times, run.getUint32(4));
			for (let n = run.getUint32(4); n > 0; n--) {
				const duration = has & 0x100 ? run.getUint32(at) : step;
				if (has & 0x100) at += 4;
				if (has & 0x200) at += 4;
				if (has & 0x400) at += 4;
				track.times.push(track.end + (has & 0x800 ? run.getInt32(at) : 0));
				if (has & 0x800) at += 4;
				track.end += duration;
			}
		}
	}
}

async function readMp4Times(reader) {
	let movie = null, track = null, trackId = 0, scale = 0, edit = null, usualStep = 0;
	for (let at = 0; at + 8 <= reader.size;) {
		const header = await reader.at(at, 16);
		let size = header.getUint32(0);
		const type = boxType(header, 4);
		if (size === 1) size = uint64(header, 8);
		if (size === 0) size = reader.size - at;
		if (size < 8) break;
		if ((type === 'moov' || (type === 'moof' && track)) && size <= LARGEST_INDEX) {
			const body = boxesIn(await reader.at(at, size))[0]?.body;
			if (!body) break;
			if (type === 'moof') readFragment(body, trackId, usualStep, track);
			else {
				movie = body;
				const trak = boxesIn(movie).filter(box => box.type === 'trak').map(box => box.body)
					.find(body => boxType(boxAt(body, 'mdia', 'hdlr'), 8) === 'vide');
				if (!trak) return null;
				scale = timescaleOf(boxAt(trak, 'mdia', 'mdhd'));
				trackId = trackIdOf(boxAt(trak, 'tkhd'));
				edit = readEdit(trak, timescaleOf(boxAt(movie, 'mvhd')), scale);
				track = readSampleTimes(trak);
				const defaults = boxesIn(boxAt(movie, 'mvex') || new DataView(new ArrayBuffer(0)))
					.find(box => box.type === 'trex' && box.body.getUint32(4) === trackId);
				if (defaults) usualStep = defaults.body.getUint32(12);
			}
		}
		at += size;
	}
	if (!track || !edit) return null;
	return track.times.filter(time => time >= edit.from && time < edit.until).map(time => (time - edit.from + edit.delay) / scale);
}

/* WebM and MKV: elements of [id, size, content], with an unknown size in live recordings */
const EBML = {
	segment: 0x18538067, info: 0x1549a966, timestampScale: 0x2ad7b1, tracks: 0x1654ae6b, track: 0xae, trackNumber: 0xd7,
	trackType: 0x83, cluster: 0x1f43b675, timestamp: 0xe7, simpleBlock: 0xa3, blockGroup: 0xa0, block: 0xa1
};

const EBML_PARENTS = new Set([EBML.segment, EBML.info, EBML.tracks, EBML.track, EBML.cluster, EBML.blockGroup]);

// A number whose first byte says how long it is; keepMarker leaves that mark in, as ids have it.
function readVint(view, at, keepMarker = false) {
	const first = view.getUint8(at), length = Math.clz32(first) - 23;
	let value = keepMarker ? first : first & (0xff >> length), unknown = (first | (0xff << (8 - length)) & 0xff) === 0xff;
	for (let i = 1; i < length; i++) {
		const byte = view.getUint8(at + i);
		value = value * 256 + byte;
		if (byte !== 0xff) unknown = false;
	}
	return { value, length, unknown };
}

async function readWebmTimes(reader) {
	const blocks = [];
	let nanoseconds = 1e6, videoTrack = 0, number = 0, clusterTime = 0;
	for (let at = 0; at + 2 <= reader.size;) {
		const header = await reader.at(at, 24);
		const id = readVint(header, 0, true);
		const size = readVint(header, id.length);
		const content = id.length + size.length;
		if (EBML_PARENTS.has(id.value)) { at += content; continue; } // Go inside.
		const unsigned = () => { let value = 0; for (let i = 0; i < size.value; i++) value = value * 256 + header.getUint8(content + i); return value; };
		if (id.value === EBML.timestampScale) nanoseconds = unsigned();
		else if (id.value === EBML.trackNumber) number = unsigned();
		else if (id.value === EBML.trackType) { if (unsigned() === 1 && !videoTrack) videoTrack = number; }
		else if (id.value === EBML.timestamp) clusterTime = unsigned();
		else if (id.value === EBML.simpleBlock || id.value === EBML.block) {
			const track = readVint(header, content);
			if (track.value === videoTrack) room(blocks, 1);
			if (track.value === videoTrack) blocks.push(clusterTime + header.getInt16(content + track.length));
		}
		if (size.unknown) return null;
		at += content + size.value;
	}
	return blocks.map(time => time * nanoseconds / 1e9);
}

// Two frames given the same time are one picture in a browser.
const SAME_TIME = 1e-5;

// The time of every frame in seconds, in the order shown, or null.
async function readFrameTimes(file) {
	try {
		const reader = fileReader(file);
		const start = await reader.at(0, 12);
		const times = start.getUint32(0) === 0x1a45dfa3 ? await readWebmTimes(reader)
			: ['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(boxType(start, 4)) ? await readMp4Times(reader) : null;
		if (!times) return null;
		times.sort((a, b) => a - b);
		const distinct = times.filter((time, i) => i === 0 || time - times[i - 1] > SAME_TIME);
		return distinct.length > 1 ? distinct : null;
	} catch {
		return null; // Cut short or damaged.
	}
}

export { readFrameTimes };
