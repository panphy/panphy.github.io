// Mutable analysis and interaction state, shared by the app modules.
export const state = {
	playbackFrameRate: 30,
	captureFrameRate: 30,
	detectedFps: null,
	isSpecialRecording: false,
	fpsDetectionPending: false,
	dataPointColors: { x: '#4e79a7', y: '#e15759', vx: '#4e79a7', vy: '#e15759', speed: '#59a14f' },
	// Marks use original canvas coordinates (Cartesian y) and video playback times (the frame's place
	// at the video's frame rate), with frameTime added where the picture's own time differs.
	frameData: [],
	isPlaying: false,
	positionChart: null,
	skippingFrame: false,
	blobUrl: null,
	currentPlotMode: 'pos',
	crossesVisible: true,
	graphCopyInProgress: false,
	graphTouchCopyMode: false,
	graphCopyStatusResetTimeoutId: 0,
	hasUnsavedChanges: false,
	videoReady: false,
	sampleOpen: false,
	undoHistory: [],
	redoHistory: [],
	selectMarksMode: false,
	selectedMarkTime: null,
	cancelFpsDetection: () => {},
	playbackCallbackId: null,
	startingFrame: null, // Decoded before FPS detection temporarily plays the video.
	unevenFrames: false, // A picture has been seen away from its place at the frame rate.
	frameTimes: null, // When each frame is shown, where the file says that they do not keep to the frame rate.
	catchingUp: false, // Playing slowly up to a frame that a seek did not reach.
	presentedTime: null, // The video's own time of the picture on show; null while a seek is under way.
	frameStep: 1,
	calibrationMode: false,
	calibrationStart: null,
	calibrationEnd: null,
	previousCalibration: null,
	scaleFactor: 1,
	scaleUnit: "pixels",
	isDrawingLine: false, // Drawing the scale line or the ruler.
	lineAnchored: false, // Its first end was clicked; the next click sets the other.
	rulerMode: false,
	rulerStart: null,
	rulerEnd: null, // rulerStart and rulerEnd hold the line being drawn.
	rulers: [], // Finished rulers, as { start, end } in canvas coordinates.
	selectedRuler: null,
	protractorMode: false,
	protractorPoints: [], // Clicked so far for the one being drawn: an arm end, then the vertex.
	protractorHover: null,
	protractorPointerDown: false,
	protractors: [], // Finished protractors, as { a, vertex, b } in canvas coordinates.
	selectedProtractor: null,
	originMode: false,
	originSet: false,
	originPoint: { x: 0, y: 0 },
	originGuide: null,
	originPointerDown: false,
	autoTrackOn: true,
	trackRun: null, // A token invalidates stale replies after a run stops.
	trackRunCounter: 0,
};
