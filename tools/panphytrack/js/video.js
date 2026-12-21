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

const PLAY_ICON = 'M8 5.5v13l10.5-6.5z';

const PAUSE_ICON = 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z';

// A video that has played to its end stands past its last frame, and still shows it.
function frameIndexAt(playbackTime) {
	return Math.min(Math.floor(playbackTime * state.playbackFrameRate + 1e-4), lastFrameIndex());
}

function currentFrameIndex() {
	return frameIndexAt(hiddenVideo.currentTime);
}

// Where to seek for a frame: the middle of its slot. A file's own times are rounded (to the
// millisecond in WebM), so a seek to where a frame should start can land on the one before.
function frameMiddle(index) {
	return (index + 0.5) / state.playbackFrameRate;
}

// The playback time of a frame: its place at the video's frame rate or, where the picture on show has
// a different time of its own (phones film at an uneven rate), that time. Smaller differences are
// the file's rounding.
const FRAME_TIME_ROUNDING = 0.0015;

function frameTime(index) {
	const slot = index / state.playbackFrameRate;
	const shown = state.presentedTime;
	if (!Number.isFinite(shown) || Math.abs(shown - slot) <= FRAME_TIME_ROUNDING || shown > frameMiddle(index) + FRAME_TIME_ROUNDING) return slot;
	return shown;
}

// Times closer together than this belong to the same picture.
function samePictureGap() {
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
		if (state.videoReady && !state.fpsDetectionPending) {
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
function showFrame(index) {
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
		const onFrame = (_now, metadata) => {
			callbackId = null;
			if (metadata.mediaTime !== before) settle(true);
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

function updateTimeDisplay(playbackTime) {
	const total = Math.max(1, Math.round(getSeekableEnd() * state.playbackFrameRate));
	const index = Math.min(total - 1, frameIndexAt(playbackTime));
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
function lastFrameIndex() {
	const end = getSeekableEnd();
	return end > 0 ? Math.max(0, Math.ceil(end * state.playbackFrameRate - 0.1) - 1) : Infinity;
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
	const shortest = Math.min(...gaps);
	const single = gaps.filter(gap => gap < 1.2 * shortest);
	const interval = single.reduce((sum, gap) => sum + gap, 0) / single.length;
	const counts = gaps.map(gap => Math.round(gap / interval));
	const missed = gaps.every((gap, i) => Math.abs(gap / interval - counts[i]) < 0.15);
	const fps = (missed ? counts.reduce((sum, count) => sum + count, 0) : gaps.length) / total;
	const nearest = COMMON_FRAME_RATES.reduce((best, rate) => Math.abs(fps - rate) < Math.abs(fps - best) ? rate : best);
	return Math.abs(fps - nearest) < 0.004 * nearest ? nearest : Number(fps.toPrecision(6));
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
			applyDetectedFps(30);
			return;
		}

		const fps = estimateFrameRate(frameTimes);
		if (fps === null) {
			console.log('No valid frame durations, using fallback FPS');
			applyDetectedFps(30);
			return;
		}
		console.log(`Detected FPS: ${fps}`);
		applyDetectedFps(fps);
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
		applyDetectedFps(30);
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
	slider.value = (hiddenVideo.paused ? currentFrameIndex() / state.playbackFrameRate : hiddenVideo.currentTime).toString();
}

function updateSliderDomain() {
	const end = getSeekableEnd();
	if (end > 0) {
		slider.max = (lastFrameIndex() / state.playbackFrameRate).toString();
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
	t = frameMiddle(end > 0 ? Math.min(index, lastFrameIndex()) : index);
	hiddenVideo.currentTime = t;
	updateTimeDisplay(t);
}

// Shows the frame at a stored playback time, as the points table does.
function seekToPlaybackTime(playbackTime) {
	if (!state.videoReady || state.fpsDetectionPending || state.skippingFrame) return;
	pauseVideo();
	hiddenVideo.currentTime = playbackTime + frameMiddle(0);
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
	pendingSteps = 0;

	// Always pause first
	if (!hiddenVideo.paused) pauseVideo();

	const end = getSeekableEnd();
	let target = currentFrameIndex() + direction;
	if (end > 0) target = Math.max(0, Math.min(target, lastFrameIndex()));
	// Where frames are unevenly spaced, a step can land on the same picture: go on to the next.
	for (let extra = 3; Number.isFinite(target); extra--) {
		const changed = await showFrame(target);
		if (!state.skippingFrame) return; // Another video was opened.
		const next = target + Math.sign(direction);
		if (changed || !state.unevenFrames || extra === 0 || next < 0 || next > lastFrameIndex()) break;
		target = next;
	}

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
		if (!state.fpsDetectionPending) setPlayIcon(true);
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
	frameMiddle,
	frameTime,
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
