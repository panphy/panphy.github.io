import {
	autoTrackToggle,
	calibrateButton,
	cancelFrameRateButton,
	captureRateSection,
	clearButton,
	detectedFpsDisplay,
	emptyImportButton,
	emptySampleButton,
	emptyVideo,
	fpsLabel,
	frameCanvas,
	frameDisplay,
	frameRateButton,
	frameRateHintButton,
	frameRatePrompt,
	frameStepSelect,
	hiddenVideo,
	hideCrossesToggle,
	rulerButton,
	protractorButton,
	manualModeButton,
	nextFrameButton,
	openVideoButton,
	playPauseButton,
	playPauseIcon,
	plotCompXButton,
	plotCompXYButton,
	plotCompYButton,
	plotPositionButton,
	plotSpeedButton,
	plotVelocityButton,
	previousFrameButton,
	setOriginButton,
	setupButton,
	slider,
	specialRecordingCheckbox,
	timeDisplay,
	userCaptureFrameRateInput,
	userPlaybackFrameRateInput,
	videoName,
	videoStage,
	videoUploadInput,
	videoWrapper
} from './dom.js';
import { state } from './state.js';
import { getAnalysisTime } from './analysis.js';
import { highlightCurrentRow, renderPointRows } from './points.js';
import { drawFrame, drawOverlay, resizeOverlay } from './overlay.js';
import {
	NEW_VIDEO_WARNING,
	closeDialog,
	confirmDataLoss,
	formatNumber,
	markUnsavedChanges,
	openDialog,
	rejectField,
	resetApp,
	setMessage,
	updateStatusBar
} from './ui.js';
import { plotPosition, replotCurrentView } from './plot.js';
import { readFrameTimes } from './frame-times.js';

const PLAY_ICON = 'M8 5.5v13l10.5-6.5z';

const PAUSE_ICON = 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z';

/* Frames are numbered by their place at the video's frame rate or, where the file says that they do not
   keep to it (phones film at an uneven rate), by the file's own list of times, state.frameTimes. */

// The last frame due by a time, from the list of times.
function lastFrameBy(time) {
	let low = 0, high = state.frameTimes.length;
	while (low < high) {
		const middle = (low + high) >> 1;
		if (state.frameTimes[middle] <= time) low = middle + 1; else high = middle;
	}
	return Math.max(0, low - 1);
}

// The frame whose own time is nearest, from the list of times.
function nearestFrame(time) {
	const times = state.frameTimes, before = lastFrameBy(time);
	return before + 1 < times.length && times[before + 1] - time < time - times[before] ? before + 1 : before;
}

// A video that has played to its end stands past its last frame, and still shows it.
function frameIndexAt(playbackTime) {
	if (state.frameTimes) return lastFrameBy(playbackTime + 1e-5);
	return Math.min(Math.floor(playbackTime * state.playbackFrameRate + 1e-4), lastFrameIndex());
}

function currentFrameIndex() {
	// Where frames crowd together the clock can stand beside the picture on show, which is what counts.
	// A picture far from the clock is one that Safari reports late, after a rewind.
	if (state.frameTimes && hiddenVideo.paused && hiddenVideo.currentTime > 0 && Number.isFinite(state.presentedTime)
		&& Math.abs(state.presentedTime - hiddenVideo.currentTime) < 0.1) return nearestFrame(state.presentedTime);
	return frameIndexAt(hiddenVideo.currentTime);
}

// Where to seek for a frame: the middle of its slot. A file's own times are rounded (to the
// millisecond in WebM), so a seek to where a frame should start can land on the one before.
function frameMiddle(index) {
	const times = state.frameTimes;
	if (times) {
		const next = index + 1 < times.length ? times[index + 1] : Math.min(times[index] + 1 / state.playbackFrameRate, Math.max(times[index], getSeekableEnd()));
		return (times[index] + next) / 2;
	}
	return (index + 0.5) / state.playbackFrameRate;
}

// Where a frame starts.
function frameStart(index) {
	return state.frameTimes ? state.frameTimes[index] : index / state.playbackFrameRate;
}

// The playback time of a frame: its place at the video's frame rate or, where the picture on show has
// a different time of its own (phones film at an uneven rate), that time. Smaller differences are
// the file's rounding. With the file's own times, those are the frames' times. In a video seen to keep
// to its rate, a picture's own time away from the frame's place is one reported late.
const FRAME_TIME_ROUNDING = 0.0015;

function frameTime(index) {
	const slot = frameStart(index);
	const shown = state.presentedTime;
	if (state.frameTimes || !state.unevenFrames || !Number.isFinite(shown) || Math.abs(shown - slot) <= FRAME_TIME_ROUNDING || shown > frameMiddle(index) + FRAME_TIME_ROUNDING) return slot;
	return shown;
}

// Times closer together than this belong to the same picture.
function samePictureGap() {
	if (state.frameTimes) return 0; // Each of its frames is a picture of its own.
	return Math.min(0.002, 0.4 / state.playbackFrameRate);
}

// The time of the picture shown last, kept through a seek.
let lastShownTime = null;

// Keeps the time of the picture on show, for every browser that gives it.
function watchPresentedFrames() {
	if (typeof hiddenVideo.requestVideoFrameCallback !== 'function') return;
	let settledTimer = null;
	const redraw = () => {
		if (!hiddenVideo.paused || !state.videoReady || state.fpsDetectionPending || state.skippingFrame || state.trackRun) return;
		drawFrame();
		updateTimeDisplay(hiddenVideo.currentTime);
	};
	const watch = (_now, metadata) => {
		state.presentedTime = lastShownTime = metadata.mediaTime;
		if (state.videoReady && !state.fpsDetectionPending && !state.frameTimes) {
			const slot = Math.round(metadata.mediaTime * state.playbackFrameRate) / state.playbackFrameRate;
			if (Math.abs(metadata.mediaTime - slot) > FRAME_TIME_ROUNDING) state.unevenFrames = true;
		}
		if (!state.startingFrame && metadata.mediaTime <= FRAME_TIME_ROUNDING) keepStartingFrame();
		redraw();
		// Safari can still hand out the picture before for a moment after this.
		clearTimeout(settledTimer);
		if (hiddenVideo.paused) {
			requestAnimationFrame(() => requestAnimationFrame(redraw));
			settledTimer = setTimeout(redraw, 250);
		}
		hiddenVideo.requestVideoFrameCallback(watch);
	};
	hiddenVideo.requestVideoFrameCallback(watch);
	hiddenVideo.addEventListener('seeking', () => { state.presentedTime = null; });
}

// Copies the first frame for drawFrame. Safari has nothing to draw until a frame has been shown, and
// leaves the copy empty; watchPresentedFrames then takes it.
function keepStartingFrame() {
	const canvas = document.createElement('canvas');
	canvas.width = frameCanvas.width;
	canvas.height = frameCanvas.height;
	const context = canvas.getContext('2d');
	context.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height);
	const drawn = context.getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data[3] > 0;
	state.startingFrame = drawn ? canvas : null;
}

// Seeks to a frame and resolves once its picture is on show: to true, or to false when no new
// picture came, as at the ends of the video or where two frames share one. A frame callback can
// still be about the picture before the seek, so only a new time counts.
async function showFrame(index) {
	const times = state.frameTimes;
	const onShow = () => Number.isFinite(state.presentedTime) && nearestFrame(state.presentedTime) === index;
	if (times && hiddenVideo.paused && !hiddenVideo.seeking && onShow()) return true;
	const from = currentFrameIndex();
	let changed = await seekToPicture(index);
	// Safari can leave the first seek after the video has played without a new picture. Another seek
	// to the same time does not help; one to the frame beside it first does.
	if (!changed && !pictureCame && index !== from && state.frameTimes === times) {
		await seekToPicture(index > 0 ? index - 1 : index + 1);
		if (state.frameTimes === times) changed = await seekToPicture(index);
	}
	if (!times) return changed;
	if (state.frameTimes !== times) return false; // Another video was opened.
	return changed || onShow() || playToPicture(index);
}

// Whether the last seek brought the picture sought. Safari can still report one from before, even
// from when the video last played.
let pictureCame = false;

function seekToPicture(index) {
	const times = state.frameTimes;
	return new Promise((resolve) => {
		const before = lastShownTime;
		const hasCallback = typeof hiddenVideo.requestVideoFrameCallback === 'function';
		let callbackId = null;
		let settled = false;
		let timer = null;
		const settle = (changed) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			hiddenVideo.removeEventListener('seeked', onSeeked);
			if (callbackId !== null && typeof hiddenVideo.cancelVideoFrameCallback === 'function') hiddenVideo.cancelVideoFrameCallback(callbackId);
			resolve(changed);
		};
		pictureCame = false;
		const onFrame = (_now, metadata) => {
			callbackId = null;
			// In an evenly timed video, a picture on another frame's place is one reported late.
			const time = metadata.mediaTime;
			const fits = times ? state.frameTimes === times && nearestFrame(time) === index
				: state.unevenFrames ? Math.abs(time - frameMiddle(index)) <= Math.max(0.1, 1.5 / state.playbackFrameRate)
					: Math.round(time * state.playbackFrameRate) === index;
			if (fits) pictureCame = true;
			if (fits && (times || time !== before)) settle(true);
			else if (!settled) callbackId = hiddenVideo.requestVideoFrameCallback(onFrame);
		};
		const onSeeked = () => {
			clearTimeout(timer);
			if (hasCallback) timer = setTimeout(() => settle(false), 120);
			else requestAnimationFrame(() => settle(true));
		};
		timer = setTimeout(() => settle(false), 1500);
		if (hasCallback) callbackId = hiddenVideo.requestVideoFrameCallback(onFrame);
		hiddenVideo.addEventListener('seeked', onSeeked, { once: true });
		hiddenVideo.currentTime = frameMiddle(index);
	});
}

// Where pictures crowd together, a seek can give the one before (Chrome does so in WebM, which does not
// say how long each is shown). Playing on as slowly as possible gets to the right one.
const SLOWEST_PLAYBACK = 0.0625;

async function playToPicture(index) {
	const times = state.frameTimes;
	if (!hiddenVideo.paused || index === 0) return false;
	// From the frame before: the clock may stand past this one's time, or at the end of the video,
	// where playing would start again from the beginning.
	await seekToPicture(index - 1);
	if (state.frameTimes !== times || !hiddenVideo.paused || hiddenVideo.ended || !(lastShownTime < times[index])) return false;
	const rate = hiddenVideo.playbackRate;
	state.catchingUp = true;
	hiddenVideo.playbackRate = SLOWEST_PLAYBACK;
	await new Promise((resolve) => {
		let callbackId = null;
		const done = () => {
			clearTimeout(timer);
			hiddenVideo.cancelVideoFrameCallback(callbackId);
			hiddenVideo.removeEventListener('pause', done);
			hiddenVideo.removeEventListener('ended', done);
			hiddenVideo.pause();
			resolve();
		};
		const timer = setTimeout(done, Math.min(3000, 500 + 1000 * (times[index] - lastShownTime) / SLOWEST_PLAYBACK));
		const onFrame = (_now, metadata) => {
			if (state.frameTimes !== times || nearestFrame(metadata.mediaTime) >= index) done();
			else callbackId = hiddenVideo.requestVideoFrameCallback(onFrame);
		};
		callbackId = hiddenVideo.requestVideoFrameCallback(onFrame);
		hiddenVideo.addEventListener('pause', done);
		hiddenVideo.addEventListener('ended', done);
		hiddenVideo.play().catch(done);
	});
	hiddenVideo.playbackRate = rate;
	state.catchingUp = false;
	return state.frameTimes === times && nearestFrame(lastShownTime) === index;
}

// Seeks to a frame without waiting for it. In an unevenly timed video, seekedToFrame makes sure of the picture.
let soughtFrame = null;

function seekToFrame(index) {
	if (state.frameTimes) {
		state.presentedTime = null;
		soughtFrame = index;
	}
	hiddenVideo.currentTime = frameMiddle(index);
}

function seekedToFrame() {
	const index = soughtFrame;
	if (index === null) return;
	setTimeout(async () => {
		if (soughtFrame !== index || hiddenVideo.seeking) return;
		soughtFrame = null;
		if (!state.frameTimes || !hiddenVideo.paused || state.skippingFrame || state.trackRun || nearestFrame(lastShownTime) === index) return;
		state.skippingFrame = true;
		await showFrame(index);
		if (state.skippingFrame) finishStep(); // Else another video was opened.
	}, 150);
}

function updateTimeDisplay(playbackTime) {
	const total = state.frameTimes ? state.frameTimes.length : Math.max(1, Math.round(getSeekableEnd() * state.playbackFrameRate));
	const index = state.frameTimes ? currentFrameIndex() : Math.min(total - 1, frameIndexAt(playbackTime));
	const frame = index + 1;
	timeDisplay.textContent = `${getAnalysisTime(frameTime(index)).toFixed(3)} s`;
	frameDisplay.textContent = state.videoReady ? `frame ${frame} / ${total}` : 'frame 0';
	highlightCurrentRow();
}

/* Seekable helpers */
function getSeekableEnd() {
	const s = hiddenVideo.seekable;
	if (s && s.length > 0) return s.end(s.length - 1);
	const d = hiddenVideo.duration;
	if (Number.isFinite(d) && d > 0) return d;
	return 0;
}

// The index of the last frame. A clip of N frames ends at N / fps, which can read a hair over it
// (41 frames at 30 fps end at 1.366667 s, and containers round to the millisecond), so a tenth of a frame
// of tolerance keeps that from counting as another frame.
function lastFrameIndex(rate = state.playbackFrameRate) {
	if (state.frameTimes) return state.frameTimes.length - 1;
	const end = getSeekableEnd();
	return end > 0 ? Math.max(0, Math.ceil(end * rate - 0.1) - 1) : Infinity;
}

function isSafariBrowser() {
	const ua = navigator.userAgent;
	return /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg/.test(ua);
}

const COMMON_FRAME_RATES = [10, 12, 15, 23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 90, 100, 119.88, 120, 239.76, 240, 480];

// The frame rate behind the times of frames seen while the video played, or null. The screen can
// miss frames of a fast clip; gaps of two or three frames then stand among single ones, and count
// as that many. Uneven gaps of any other kind are averaged.
function estimateFrameRate(times) {
	const gaps = times.slice(1).map((time, i) => time - times[i]).filter(gap => gap > 0 && gap < 1);
	if (!gaps.length) return null;
	const total = gaps.reduce((sum, gap) => sum + gap, 0);
	const shortest = gaps.reduce((least, gap) => Math.min(least, gap));
	const single = gaps.filter(gap => gap < 1.2 * shortest);
	const interval = single.reduce((sum, gap) => sum + gap, 0) / single.length;
	const counts = gaps.map(gap => Math.round(gap / interval));
	const missed = gaps.every((gap, i) => Math.abs(gap / interval - counts[i]) < 0.15);
	const fps = (missed ? counts.reduce((sum, count) => sum + count, 0) : gaps.length) / total;
	const nearest = COMMON_FRAME_RATES.reduce((best, rate) => Math.abs(fps - rate) < Math.abs(fps - best) ? rate : best);
	return Math.abs(fps - nearest) < 0.004 * nearest ? nearest : Number(fps.toPrecision(6));
}

// The open file's list of frame times, as a promise of it or of null.
let fileFrameTimes = null;

const FILE_READ_WAIT_MS = 3000;

// Settles the frame rate and the frames' times from what was seen while the video played and what
// the file says. `seen` holds the times of the pictures seen, `rate` the frame rate they give.
function finishDetection(rate, seen) {
	if (!fileFrameTimes) {
		applyDetectedFps(rate);
		return;
	}
	// The file is read long before this, except for a very large WebM; that is not waited for long.
	let active = true;
	pauseVideo();
	state.fpsDetectionPending = true;
	state.cancelFpsDetection = () => {
		active = false;
		state.fpsDetectionPending = false;
	};
	Promise.race([fileFrameTimes, new Promise(resolve => setTimeout(resolve, FILE_READ_WAIT_MS, null))]).then((times) => {
		if (active) applyDetectedFps(useFrameTimes(times, rate, seen));
	});
}

// Takes up the file's times where its frames do not keep to the frame rate, and returns the frame
// rate. A list that disagrees with what the browser showed is not used.
function useFrameTimes(fileTimes, rate, seen) {
	if (!fileTimes) return rate;
	const close = (a, b) => Math.abs(a - b) <= FRAME_TIME_ROUNDING;
	// Frames past the end are never shown. A fragmented file's length grows as the browser reads on.
	const end = getSeekableEnd(), gap = (fileTimes[fileTimes.length - 1] - fileTimes[0]) / (fileTimes.length - 1);
	const times = end > 0 ? fileTimes.filter(time => time < end + gap) : fileTimes;
	if (times.length < 2 || !seen.every(shown => times.some(time => close(time, shown)))) return rate;
	const keepsTo = (fps) => times.length - 1 === lastFrameIndex(fps) && times.every((time, i) => close(time, i / fps));
	if (keepsTo(rate)) return rate;
	// All the frames give the rate better than the few seen. One gap far shorter than the rest does not set it.
	const average = (times.length - 1) / (times[times.length - 1] - times[0]);
	const estimate = estimateFrameRate(times);
	const fps = estimate && estimate <= 3 * average ? estimate : Number(average.toPrecision(6));
	if (keepsTo(fps)) return fps;
	// Frames only missing from an even rate are at its exact times; the differences are the file's rounding.
	const even = times.map(time => Math.round(time * fps) / fps);
	state.frameTimes = even.every((time, i) => close(time, times[i]) && (i === 0 || time > even[i - 1])) ? even : times;
	return fps;
}

function detectFrameRate() {
	state.cancelFpsDetection();
	if (typeof hiddenVideo.requestVideoFrameCallback !== 'function') {
		// Browser doesn't support requestVideoFrameCallback, use fallback
		console.log('requestVideoFrameCallback not supported, using fallback FPS');
		applyDetectedFps(30);
		return;
	}

	state.fpsDetectionPending = true;
	disableControls(true);
	detectedFpsDisplay.textContent = 'detecting...';
	fpsLabel.textContent = '... fps';

	const frameTimes = [];
	const maxSamples = 10;
	let lastMediaTime = null;
	let callbackId = null;
	let timeoutId = null;
	let active = true;
	const originalPlaybackRate = hiddenVideo.playbackRate;
	hiddenVideo.playbackRate = 0.25;

	const cleanup = () => {
		active = false;
		hiddenVideo.playbackRate = originalPlaybackRate;
		state.fpsDetectionPending = false;
		if (callbackId !== null && typeof hiddenVideo.cancelVideoFrameCallback === 'function') {
			hiddenVideo.cancelVideoFrameCallback(callbackId);
		}
		if (timeoutId !== null) {
			clearTimeout(timeoutId);
		}
	};

	state.cancelFpsDetection = cleanup;

	const calculateFps = () => {
		cleanup();

		if (frameTimes.length < 2) {
			// Not enough samples, use fallback
			console.log('Not enough frame samples, using fallback FPS');
			finishDetection(30, frameTimes);
			return;
		}

		const fps = estimateFrameRate(frameTimes);
		if (fps === null) {
			console.log('No valid frame durations, using fallback FPS');
			finishDetection(30, frameTimes);
			return;
		}
		console.log(`Detected FPS: ${fps}`);
		finishDetection(fps, frameTimes);
	};

	const onFrame = (now, metadata) => {
		if (!active || !state.fpsDetectionPending) return;

		const mediaTime = metadata.mediaTime;

		if (lastMediaTime !== null && mediaTime > lastMediaTime) {
			frameTimes.push(mediaTime);
		}
		lastMediaTime = mediaTime;

		if (frameTimes.length >= maxSamples) {
			calculateFps();
			return;
		}

		// Request next frame
		callbackId = hiddenVideo.requestVideoFrameCallback(onFrame);
	};

	// Set timeout for detection (max 2 seconds)
	timeoutId = setTimeout(() => {
		calculateFps();
	}, 2000);

	// Start capturing frames
	callbackId = hiddenVideo.requestVideoFrameCallback(onFrame);

	// Play video to get frames
	// All the samples are worth the second they take: a few frames of an unevenly timed video
	// misjudge its rate, and tracking then skips or repeats frames.
	hiddenVideo.play().catch(() => {
		if (!active) return;
		// Autoplay blocked, use fallback
		cleanup();
		console.log('Autoplay blocked, using fallback FPS');
		finishDetection(30, frameTimes);
	});
}

function applyDetectedFps(fps) {
	state.detectedFps = fps;
	state.playbackFrameRate = fps;

	// If not in special recording mode, capture rate = playback rate
	if (!state.isSpecialRecording) {
		state.captureFrameRate = fps;
	}

	// Update UI
	detectedFpsDisplay.textContent = `${fps} fps`;
	updateFpsButtonText();
	slider.step = getSliderStep();
	updateSliderDomain();

	// Keep tracking disabled until the decoded starting frame is ready.
	state.fpsDetectionPending = true;
	disableControls(true);
	pauseVideo();
	if (state.playbackCallbackId !== null) {
		hiddenVideo.cancelVideoFrameCallback(state.playbackCallbackId);
		state.playbackCallbackId = null;
	}
	const finishRewind = () => {
		hiddenVideo.removeEventListener('seeked', finishRewind);
		state.cancelFpsDetection = () => {};
		state.fpsDetectionPending = false;
		slider.value = "0";
		updateTimeDisplay(0);
		drawFrame();
		drawOverlay();
		disableControls(!state.videoReady);
	};
	state.cancelFpsDetection = () => {
		hiddenVideo.removeEventListener('seeked', finishRewind);
		state.fpsDetectionPending = false;
	};
	if (hiddenVideo.currentTime === 0 && !hiddenVideo.seeking) {
		finishRewind();
	} else {
		// Subscribe before seeking; all detection outcomes use this same rewind.
		hiddenVideo.addEventListener('seeked', finishRewind, { once: true });
		hiddenVideo.currentTime = 0;
	}

	if (state.videoReady && state.frameData.length === 0) {
		setMessage(state.sampleOpen
			? `Sample: a ball bouncing along a bench at ${fps} fps. The yellow rule is 1 m long.`
			: `Playback: ${fps} fps. Slow-mo or time-lapse?`);
		frameRateHintButton.hidden = state.sampleOpen;
	}
}

function updateFpsButtonText() {
	fpsLabel.textContent = state.isSpecialRecording
		? `${formatNumber(state.captureFrameRate, 6)} fps slow-mo`
		: `${formatNumber(state.playbackFrameRate, 6)} fps`;
	document.getElementById('setupFpsLabel').textContent = fpsLabel.textContent;
}

function getSliderStep() {
	return Math.max(1 / state.playbackFrameRate, 0.001).toString();
}

// The slider runs from the first frame to the last, one step a frame.
function syncSlider() {
	slider.value = (hiddenVideo.paused || state.frameTimes ? currentFrameIndex() / state.playbackFrameRate : hiddenVideo.currentTime).toString();
}

function updateSliderDomain() {
	const end = getSeekableEnd();
	if (end > 0) {
		// Half a step past the last frame: at the last frame itself, rounding can leave it just past the
		// maximum, and the slider would stop on the frame before.
		slider.max = ((lastFrameIndex() + 0.5) / state.playbackFrameRate).toString();
		slider.disabled = !state.videoReady || state.fpsDetectionPending;
	}
}

function disableControls(disabled) {
	[previousFrameButton, nextFrameButton, playPauseButton, calibrateButton, setOriginButton, frameRateButton, frameRateHintButton,
		hideCrossesToggle, rulerButton, protractorButton, autoTrackToggle, manualModeButton, setupButton, clearButton, frameStepSelect,
		plotPositionButton, plotVelocityButton, plotSpeedButton]
		.forEach(control => { control.disabled = disabled; });
	// Speed has no components to choose.
	[plotCompXButton, plotCompYButton, plotCompXYButton].forEach(control => { control.disabled = disabled || state.currentPlotMode === 'speed'; });
	slider.disabled = disabled;
	updateStatusBar();
}

function pauseVideo() {
	const wasPlaying = !hiddenVideo.paused;
	if (wasPlaying) hiddenVideo.pause();
	state.isPlaying = false;
	setPlayIcon(false);
	if (wasPlaying) settleOnFrame();
}

// A pause falls anywhere within a frame, and the picture on show can be a frame ahead of the
// clock. Standing on that picture's own frame makes a mark put on it get the right time.
function settleOnFrame() {
	if (!state.videoReady || state.fpsDetectionPending) return;
	if (state.frameTimes) {
		seekToFrame(Number.isFinite(state.presentedTime) ? nearestFrame(state.presentedTime) : currentFrameIndex());
		return;
	}
	const index = Number.isFinite(state.presentedTime)
		? Math.min(Math.round(state.presentedTime * state.playbackFrameRate), lastFrameIndex()) : currentFrameIndex();
	hiddenVideo.currentTime = frameMiddle(index);
}

function setPlayIcon(playing) {
	playPauseIcon.setAttribute('d', playing ? PAUSE_ICON : PLAY_ICON);
	playPauseButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

/* Import video: the buttons, or a file dropped on the video area */
function chooseVideoFile() {
	if (!confirmDataLoss(NEW_VIDEO_WARNING)) return;
	videoUploadInput.click();
}

function openVideoFile(file) {
	if (!file) return;
	if (!/^video\//.test(file.type) && !/\.(mp4|m4v|mov|webm|ogv|ogg|mkv|avi)$/i.test(file.name)) {
		setMessage(`${file.name} is not a video file.`);
		return;
	}
	// Perform full reset before loading new file
	if (state.blobUrl) URL.revokeObjectURL(state.blobUrl);
	resetApp();

	state.sampleOpen = false;
	videoName.textContent = file.name;
	state.blobUrl = URL.createObjectURL(file);
	fileFrameTimes = readFrameTimes(file);
	hiddenVideo.src = state.blobUrl;
	hiddenVideo.load();
}

const SAMPLE_VIDEO_URL = '/tools/panphytrack/sample-bouncing-ball.mp4';

/* Fit the video to the stage, keeping its shape. Stacked panes cap the height
   so that a portrait clip still leaves the playback bar on screen. */
function fitVideoStage() {
	if (videoWrapper.hidden || !frameCanvas.width || !frameCanvas.height) return;
	const style = getComputedStyle(videoStage);
	const availableWidth = videoStage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
	const availableHeight = window.matchMedia('(max-width: 900px)').matches
		? window.innerHeight * 0.5
		: videoStage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
	const aspect = frameCanvas.width / frameCanvas.height;
	let width = Math.max(0, availableWidth);
	let height = width / aspect;
	if (height > availableHeight) {
		height = Math.max(0, availableHeight);
		width = height * aspect;
	}
	videoWrapper.style.width = `${Math.floor(width)}px`;
	videoWrapper.style.height = `${Math.floor(height)}px`;
}

/* Scrubbing */
function scrubToSlider() {
	if (!hiddenVideo.paused) pauseVideo();
	if (!state.videoReady || state.fpsDetectionPending || state.skippingFrame) return;
	const end = getSeekableEnd();
	let t = parseFloat(slider.value);
	if (!Number.isFinite(t)) return;
	const index = Math.max(0, Math.round(t * state.playbackFrameRate));
	const frame = end > 0 ? Math.min(index, lastFrameIndex()) : index;
	t = frameMiddle(frame);
	seekToFrame(frame);
	updateTimeDisplay(t);
}

// Shows the frame at a stored playback time, as the points table does.
function seekToPlaybackTime(playbackTime) {
	if (!state.videoReady || state.fpsDetectionPending || state.skippingFrame) return;
	pauseVideo();
	if (state.frameTimes) seekToFrame(nearestFrame(playbackTime));
	else hiddenVideo.currentTime = playbackTime + frameMiddle(0);
}

/* Play/Pause */
async function togglePlay() {
	if (!hiddenVideo.paused) {
		pauseVideo();
		return;
	}
	try {
		await hiddenVideo.play();
		state.isPlaying = true;
		setPlayIcon(true);
	} catch {
		state.isPlaying = false;
		setPlayIcon(false);
	}
}

// Steps asked for while another is under way, taken together once it is done.
let pendingSteps = 0;

// settling: the video was paused a moment ago and is still seeking to the frame to step from.
async function stepOneFrame(direction = 1, settling = false) {
	if (state.skippingFrame) pendingSteps += direction;
	if (!state.videoReady || state.fpsDetectionPending || (hiddenVideo.seeking && !settling) || state.skippingFrame) return;
	state.skippingFrame = true;
	soughtFrame = null;
	pendingSteps = 0;

	// Always pause first
	if (!hiddenVideo.paused) pauseVideo();

	const end = getSeekableEnd();
	let target = currentFrameIndex() + direction;
	if (end > 0) target = Math.max(0, Math.min(target, lastFrameIndex()));
	// Where frames are unevenly spaced and the file does not give their times, a step can land on the
	// same picture: go on to the next. With them, only pictures a millisecond or so apart are passed over.
	for (let extra = 3; Number.isFinite(target); extra--) {
		const changed = await showFrame(target);
		if (!state.skippingFrame) return; // Another video was opened.
		const next = target + Math.sign(direction);
		if (changed || !(state.unevenFrames || state.frameTimes) || extra === 0 || next < 0 || next > lastFrameIndex()) break;
		target = next;
	}
	finishStep();
}

function finishStep() {
	state.skippingFrame = false;
	updateSliderDomain();
	syncSlider();
	updateTimeDisplay(hiddenVideo.currentTime);
	drawFrame();
	drawOverlay();
	if (pendingSteps) stepOneFrame(pendingSteps, true);
}

function initializeVideo() {
	watchPresentedFrames();

	specialRecordingCheckbox.addEventListener('change', () => {
		userCaptureFrameRateInput.setCustomValidity('');
		captureRateSection.style.display = specialRecordingCheckbox.checked ? 'flex' : 'none';
	});

	openVideoButton.addEventListener('click', chooseVideoFile);

	emptyImportButton.addEventListener('click', chooseVideoFile);

	emptySampleButton.addEventListener('click', async () => {
		if (!confirmDataLoss(NEW_VIDEO_WARNING)) return;
		emptySampleButton.disabled = true;
		setMessage('Opening the sample video...');
		try {
			const response = await fetch(SAMPLE_VIDEO_URL);
			if (!response.ok) throw new Error(response.statusText);
			const blob = await response.blob();
			openVideoFile(new File([blob], 'sample-bouncing-ball.mp4', { type: 'video/mp4' }));
			state.sampleOpen = true;
		} catch (error) {
			setMessage('The sample video could not be loaded. Check the connection and try again.');
		} finally {
			emptySampleButton.disabled = false;
		}
	});

	videoUploadInput.addEventListener('change', (e) => {
		const file = e.target.files?.[0];
		e.target.value = '';
		openVideoFile(file); // Nothing happens if the user canceled
	});

	videoStage.addEventListener('dragover', (event) => {
		if (!event.dataTransfer || ![...event.dataTransfer.types].includes('Files')) return;
		event.preventDefault();
		event.dataTransfer.dropEffect = 'copy';
		videoStage.classList.add('is-dragover');
	});

	videoStage.addEventListener('dragleave', (event) => {
		if (!videoStage.contains(event.relatedTarget)) videoStage.classList.remove('is-dragover');
	});

	videoStage.addEventListener('drop', (event) => {
		event.preventDefault();
		videoStage.classList.remove('is-dragover');
		const file = event.dataTransfer?.files?.[0];
		if (!file || !confirmDataLoss(NEW_VIDEO_WARNING)) return;
		openVideoFile(file);
	});

	document.addEventListener('dragover', (event) => event.preventDefault());

	document.addEventListener('drop', (event) => event.preventDefault());

	if (typeof ResizeObserver === 'function') {
		new ResizeObserver(() => {
			fitVideoStage();
			drawFrame();
			drawOverlay();
		}).observe(videoStage);
	}

	hiddenVideo.addEventListener('loadedmetadata', () => {
		slider.min = "0";
		slider.max = "0";
		slider.step = getSliderStep();
		slider.value = "0";
		hiddenVideo.currentTime = 0;
		updateSliderDomain();
	});

	hiddenVideo.addEventListener('durationchange', updateSliderDomain);

	hiddenVideo.addEventListener('loadeddata', updateSliderDomain);

	hiddenVideo.addEventListener('canplay', updateSliderDomain);

	hiddenVideo.addEventListener('canplaythrough', updateSliderDomain);

	hiddenVideo.addEventListener('error', () => {
		if (!hiddenVideo.getAttribute('src')) return;
		state.cancelFpsDetection();
		state.videoReady = false;
		disableControls(true);
		videoWrapper.hidden = true;
		emptyVideo.hidden = false;
		videoName.textContent = 'No video open';
		setMessage('This video could not be opened. Try an MP4 or WebM file.');
	});

	hiddenVideo.addEventListener('play', () => {
		if (!state.fpsDetectionPending && !state.catchingUp) setPlayIcon(true);
		const paint = () => {
			if (hiddenVideo.paused || hiddenVideo.ended) return;
			drawFrame();
			state.playbackCallbackId = hiddenVideo.requestVideoFrameCallback(paint);
		};
		if (hiddenVideo.requestVideoFrameCallback) {
			if (state.playbackCallbackId !== null) hiddenVideo.cancelVideoFrameCallback(state.playbackCallbackId);
			state.playbackCallbackId = hiddenVideo.requestVideoFrameCallback(paint);
		}
	});

	hiddenVideo.addEventListener('pause', () => {
		setPlayIcon(false);
		// Paused by the system, such as a headphone button, rather than by pauseVideo.
		if (state.isPlaying && !hiddenVideo.ended) {
			state.isPlaying = false;
			settleOnFrame();
		}
	});

	hiddenVideo.addEventListener('loadeddata', () => {
		state.videoReady = true;
		frameCanvas.width = hiddenVideo.videoWidth || 1280;
		frameCanvas.height = hiddenVideo.videoHeight || 720;
		lastShownTime = null;
		keepStartingFrame();
		emptyVideo.hidden = true;
		videoWrapper.hidden = false;
		fitVideoStage();
		disableControls(false);
		drawFrame();
		resizeOverlay();
		drawOverlay();
		plotPosition();
		setMessage('Detecting the frame rate...');

		// Trigger automatic FPS detection
		detectFrameRate();
	});

	hiddenVideo.addEventListener('timeupdate', () => {
		if (!state.skippingFrame) {
			updateSliderDomain();
			syncSlider();
			updateTimeDisplay(hiddenVideo.currentTime);
			drawFrame();
		}
	});

	hiddenVideo.addEventListener('seeked', () => {
		if (!state.skippingFrame) {
			updateSliderDomain();
			syncSlider();
			updateTimeDisplay(hiddenVideo.currentTime);
			drawFrame();
			drawOverlay();
			seekedToFrame();
		}
	});

	hiddenVideo.addEventListener('ended', () => {
		state.isPlaying = false;
		setPlayIcon(false);
	});

	slider.addEventListener('input', scrubToSlider);

	slider.addEventListener('change', scrubToSlider);

	playPauseButton.addEventListener('click', togglePlay);

	frameRateHintButton.addEventListener('click', () => frameRateButton.click());

	frameRateButton.addEventListener('click', () => {
		userPlaybackFrameRateInput.value = state.playbackFrameRate;
		// Set up dialog state
		specialRecordingCheckbox.checked = state.isSpecialRecording;
		captureRateSection.style.display = state.isSpecialRecording ? 'flex' : 'none';
		userCaptureFrameRateInput.value = state.isSpecialRecording ? state.captureFrameRate : 240;
		detectedFpsDisplay.textContent = state.detectedFps ? `${state.detectedFps} fps` : 'not detected';
		openDialog(frameRatePrompt);
	});

	frameRatePrompt.querySelector('form').addEventListener('submit', (event) => {
		event.preventDefault();
		const rate = Number(userPlaybackFrameRateInput.value);
		const capture = Number(userCaptureFrameRateInput.value);
		if (!Number.isFinite(rate) || rate <= 0) {
			rejectField(userPlaybackFrameRateInput, 'Enter a frame rate greater than zero.');
			return;
		}
		if (specialRecordingCheckbox.checked && (!Number.isFinite(capture) || capture <= 0)) {
			rejectField(userCaptureFrameRateInput, 'Enter a frame rate greater than zero.');
			return;
		}
		state.playbackFrameRate = rate;
		state.isSpecialRecording = specialRecordingCheckbox.checked;
		// Normal mode: capture rate = playback rate
		state.captureFrameRate = state.isSpecialRecording ? capture : state.playbackFrameRate;
		markUnsavedChanges();

		closeDialog(frameRatePrompt);
		renderPointRows();
		updateFpsButtonText();
		slider.step = getSliderStep();
		updateSliderDomain();
		syncSlider();
		updateTimeDisplay(hiddenVideo.currentTime);

		// Re-plot (times are recalculated automatically from playbackTime)
		replotCurrentView();

		setMessage(state.isSpecialRecording
			? `Slow-motion recording: times use the filming rate, ${formatNumber(state.captureFrameRate, 6)} fps.`
			: `Frame rate set to ${formatNumber(state.playbackFrameRate, 6)} fps.`);
	});

	cancelFrameRateButton.addEventListener('click', () => closeDialog(frameRatePrompt));

	frameStepSelect.addEventListener('change', () => {
		state.frameStep = Math.max(1, Number(frameStepSelect.value) || 1);
	});

	previousFrameButton.addEventListener('click', () => stepOneFrame(-state.frameStep));

	nextFrameButton.addEventListener('click', () => stepOneFrame(state.frameStep));
}

export {
	currentFrameIndex,
	frameStart,
	frameMiddle,
	frameTime,
	nearestFrame,
	samePictureGap,
	showFrame,
	syncSlider,
	updateTimeDisplay,
	lastFrameIndex,
	isSafariBrowser,
	updateFpsButtonText,
	disableControls,
	pauseVideo,
	setPlayIcon,
	fitVideoStage,
	seekToPlaybackTime,
	togglePlay,
	stepOneFrame,
	initializeVideo
};
