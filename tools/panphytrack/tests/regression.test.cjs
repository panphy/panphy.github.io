const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
// Execute complete modules with mocked browser dependencies. No HTML text slicing.
function load(c, name) {
    const source = fs.readFileSync(path.join(__dirname, '../js', name + '.js'), 'utf8')
        .replace(/^import \{[^}]*\} from '[^']+';\n/gm, '')
        .replace(/^export \{[^}]*\};$/gm, '');
    c.loadedModules ??= new Set();
    if (c.loadedModules.has(name)) return c;
    c.loadedModules.add(name);
    const mocks = {...c};
    vm.runInContext(source, c, {filename: name + '.js'});
    Object.assign(c, mocks);
    return c;
}
function context(values) {
    const c = vm.createContext({setupButton: {}, setupMenu: {}, clearButton: {}, clearMenu: {}, ...values});
    c.state = c;
    return c;
}
test('FPS selects closest standard rate and cancels callbacks', () => {
    for (const rate of [24, 25, 29.97, 30, 59.94, 60, 120, 240]) {
        let callback, detected;
        const c = context({ hiddenVideo: { playbackRate: 1, requestVideoFrameCallback: fn => (callback = fn, 1), cancelVideoFrameCallback() {}, currentTime: 0, play: () => ({ catch() {} }), pause() {} },
            console: {log() {}}, cancelFpsDetection() {}, disableControls() {}, detectedFpsDisplay: {}, fpsLabel: {}, fpsDetectionPending: false, isPlaying: false,
            setTimeout: () => 1, clearTimeout() {}, applyDetectedFps: fps => detected = fps });
        load(c, 'video');
        vm.runInContext('detectFrameRate()', c);
        for (let i = 0; i < 11; i++) callback(0, {mediaTime: i / rate});
        assert.equal(detected, rate);
        assert.equal(c.hiddenVideo.playbackRate, 1);
        assert.equal(c.fpsDetectionPending, false);
    }
});
test('velocity graph and CSV share full precision values and midpoint times', () => {
    let output, exported = false;
    const c = context({frameData: [0,1,2,3,4].map(t => ({x:t*t, y:0, playbackTime:t})), getAnalysisTime:t=>t, scaleFactor:0.123456789, scaleUnit:'m,"test"', originSet:false,
        downloadFile: (_name, text) => output = text, clearUnsavedChanges: () => exported = true });
    load(c, 'analysis');
    load(c, 'export');
    const result = vm.runInContext('getVelocityData()', c);
    assert.equal(result.raw[0].time, .5);
    assert.equal(result.smoothed[0].time, 1.5);
    assert.ok(Math.abs(result.smoothed[0].x - 3 * c.scaleFactor) < 1e-12);
    vm.runInContext("exportCSV('test.csv')", c);
    assert.ok(output.includes('0.123456789'));
    assert.ok(output.startsWith('\ufeff'), 'Excel reads the file as UTF-8');
    assert.ok(output.includes('m,""test""'));
    assert.ok(output.includes('Smoothed velocity time'));
    assert.ok(output.includes('Smoothed speed (m,""test""/s)'));
    assert.equal(exported, true);
});
test('normal analysis time preserves precision; slow motion scales time', () => {
    const c=context({playbackFrameRate:30,captureFrameRate:30});
    load(c, 'analysis');
    assert.equal(vm.runInContext('getAnalysisTime(0.0123456789)',c),0.0123456789);
    c.captureFrameRate=240;
    assert.equal(vm.runInContext('getAnalysisTime(1)',c),0.125);
});
test('starting calibration cancels origin selection', () => {
    let click;
    const c = context({calibrateButton:{addEventListener:(_type,fn)=>click=fn},originMode:true,calibrationMode:false,calibrationStart:null,calibrationEnd:null,pauseVideo(){},showPickMode(){},cancelPickMode(){},drawOverlay(){},overlayCanvas:{style:{}}});
    load(c, 'overlay');
    click = c.handleCalibrationStart;
    click(); assert.equal(c.originMode,false); assert.equal(c.calibrationMode,true);
});
test('scale line and ruler accept a drag or a click on each end', () => {
    let message = '', dialog = null;
    const control = () => ({setAttribute(name, value) { this[name] = value; }, classList: {add() {}, remove() {}}, style: {}, focus() {}});
    const c = context({calibrationMode: false, originMode: false, rulerMode: false, calibrationStart: null, calibrationEnd: null, rulerStart: null, rulerEnd: null,
        previousCalibration: null, isDrawingLine: false, lineAnchored: false, rulers: [], selectedRuler: null, selectedMarkTime: null, scaleFactor: 0.5, scaleUnit: 'cm',
        protractorMode: false, protractorPoints: [], protractorHover: null, protractors: [], selectedProtractor: null, protractorButton: control(),
        updateStatusBar() {}, drawFrame() {}, replotCurrentView() {}, refreshGraphSelection() {}, stageDeleteButton: control(),
        pauseVideo() {}, drawOverlay() {}, getVisualScale: () => 1, setSelectMarksMode() {}, setMessage: text => message = text, formatNumber: String,
        isCalibrated: () => true, unitLabel: () => 'cm', openDialog: element => dialog = element, calibrationPrompt: {},
        document: {getElementById: control}, actualLengthInput: control(), actualUnitInput: control(),
        messageBar: control(), modeCancelButton: control(), calibrateButton: control(), setOriginButton: control(), rulerButton: control(), overlayCanvas: control()});
    load(c, 'overlay');
    const run = code => vm.runInContext(code, c);
    // Two clicks: the first sets one end, the pointer drags the line out, the second sets the other.
    run('handleCalibrationStart()');
    run("startLineDraw('calibration', {x: 10, y: 10}); endLineDraw('calibration')");
    assert.equal(c.lineAnchored, true); assert.equal(c.calibrationMode, true); assert.equal(dialog, null);
    run("updateLineDraw('calibration', {x: 50, y: 10})");
    run("startLineDraw('calibration', {x: 110, y: 10}); endLineDraw('calibration')");
    assert.deepEqual(JSON.parse(JSON.stringify([c.calibrationStart, c.calibrationEnd])), [{x: 10, y: 10}, {x: 110, y: 10}]);
    assert.equal(c.lineAnchored, false); assert.equal(c.calibrationMode, false); assert.equal(dialog, c.calibrationPrompt);
    // A drag still works, and the ruler reports in the scale's unit without changing the scale line.
    run('handleRulerToggle()');
    assert.equal(c.rulerButton['aria-pressed'], 'true'); assert.equal(c.modeCancelButton.textContent, 'Done');
    run("startLineDraw('ruler', {x: 0, y: 0}); updateLineDraw('ruler', {x: 30, y: 40}); endLineDraw('ruler')");
    assert.equal(c.rulerMode, true); assert.equal(message, 'Length: 25 cm');
    assert.equal(c.calibrationEnd.x, 110);
    // A right-click abandons a part-drawn line; the finished ruler stays, also after the tool is put away.
    run("startLineDraw('ruler', {x: 200, y: 200}); endLineDraw('ruler')");
    assert.equal(c.lineAnchored, true);
    run("cancelLineDraw('ruler')");
    assert.equal(c.lineAnchored, false); assert.equal(c.rulerStart, null); assert.equal(c.rulers.length, 1);
    // A click on a finished ruler selects it instead of starting a new one.
    run("startLineDraw('ruler', {x: 15, y: 21}); endLineDraw('ruler')");
    assert.equal(c.selectedRuler, 0); assert.equal(c.lineAnchored, false); assert.equal(message, 'Selected ruler: 25 cm');
    run('cancelPickMode()');
    assert.equal(c.rulerMode, false); assert.equal(c.rulers.length, 1); assert.equal(c.selectedRuler, null); assert.equal(c.calibrationStart.x, 10);
    assert.equal(run('findRulerAt(100, 100, 10)'), -1);
    c.selectedRuler = 0; run('deleteRuler(0)');
    assert.equal(c.rulers.length, 0); assert.equal(c.selectedRuler, null);
    // The protractor takes three clicks, the vertex second, and gives the angle between the arms.
    run('handleProtractorToggle()');
    assert.equal(c.protractorButton['aria-pressed'], 'true'); assert.equal(c.modeCancelButton.textContent, 'Done');
    run('placeProtractorPoint({x: 100, y: 0}); placeProtractorPoint({x: 0, y: 0})');
    assert.equal(c.protractorPoints.length, 2);
    run('cancelProtractorDraw()');
    assert.equal(c.protractorPoints.length, 0); assert.equal(c.protractors.length, 0);
    run('placeProtractorPoint({x: 100, y: 0}); placeProtractorPoint({x: 0, y: 0}); placeProtractorPoint({x: 50, y: 50})');
    assert.equal(c.protractors.length, 1); assert.equal(message, 'Angle: 45.0°');
    assert.equal(run('protractorText({a: {x: 0, y: 5}, vertex: {x: 0, y: 0}, b: {x: 0, y: -5}})'), '180.0°');
    // A click on an arm selects it; it stays after the tool is put away.
    run('placeProtractorPoint({x: 60, y: 2})');
    assert.equal(c.selectedProtractor, 0); assert.equal(c.protractorPoints.length, 0);
    run('cancelPickMode()');
    assert.equal(c.protractorMode, false); assert.equal(c.protractors.length, 1); assert.equal(c.selectedProtractor, null);
    run('deleteProtractor(0)');
    assert.equal(c.protractors.length, 0);
});
test('insufficient velocity points produces empty velocity graph', () => {
    const axis=()=>({title:{},grid:{},ticks:{}});
    const c=context({currentPlotMode:'pos',getVelocityData:()=>({smoothed:[]}),document:{getElementById:()=>({})},dataPointColors:{vx:'blue',vy:'red'},scaleUnit:'m',positionChart:{data:{datasets:[]},options:{scales:{x:axis(),y:axis()}},update(){}},applyThemeToChart(){},updateActivePlotButton(){}});
    load(c, 'plot');
    vm.runInContext("plotVelocity('x')",c);
    assert.equal(c.currentPlotMode,'vx'); assert.equal(c.positionChart.data.datasets[0].data.length,0);
    assert.equal(c.positionChart.options.scales.y.title.text,'Velocity (m/s)');
});
test('speed is the size of the smoothed velocity, on the graph and in both exports', () => {
    const axis=()=>({title:{},grid:{},ticks:{}}), button=()=>({disabled:false,setAttribute(name,value){this[name]=value;}});
    const c=context({currentPlotMode:'vx',frameData:[0,1,2,3,4].map(t=>({x:3*t,y:-4*t,playbackTime:t})),getAnalysisTime:t=>t,scaleFactor:1,scaleUnit:'m',originSet:false,videoReady:true,
        document:{getElementById:()=>({})},dataPointColors:{speed:'green'},positionChart:{data:{datasets:[]},options:{scales:{x:axis(),y:axis()}},update(){}},applyThemeToChart(){},closeTouchGraphCopyActions(){},
        graphEmpty:{},chartCanvasContainer:{classList:{toggle(){}}},plotPositionButton:button(),plotVelocityButton:button(),plotSpeedButton:button(),plotCompXButton:button(),plotCompYButton:button(),plotCompXYButton:button()});
    load(c, 'analysis'); load(c, 'export'); load(c, 'plot');
    vm.runInContext('plotSpeed()', c);
    assert.equal(c.currentPlotMode, 'speed');
    assert.deepEqual(JSON.parse(JSON.stringify(c.positionChart.data.datasets[0].data)), [{x:1.5,y:5},{x:2.5,y:5}]);
    assert.equal(c.positionChart.options.scales.y.title.text, 'Speed (m/s)');
    assert.equal(c.plotSpeedButton['aria-pressed'], 'true');
    assert.equal(c.plotCompXButton.disabled, true);
    // The component chosen before speed returns with velocity.
    vm.runInContext('plotVelocity(currentComponent())', c);
    assert.equal(c.currentPlotMode, 'vx');
    assert.equal(c.plotCompXButton.disabled, false);
    const payload = JSON.parse(decodeURIComponent(vm.runInContext('getPanPhyPlotUrl()', c).split('#import=')[1]));
    assert.deepEqual(payload.columns.at(-1), {name:'v',unit:'m/s',role:'Y',hidden:true,cells:[5,5]});
});

test('the selected mark is picked out on the position, velocity and speed graphs', () => {
    const axis=()=>({title:{},grid:{},ticks:{}}), button=()=>({disabled:false,setAttribute(){}});
    const c=context({currentPlotMode:'pos',frameData:[0,1,2,3,4,5].map(t=>({x:t,y:t,playbackTime:t})),selectedMarkTime:1,getAnalysisTime:t=>t,scaleFactor:1,scaleUnit:'m',originSet:false,videoReady:true,
        document:{getElementById:()=>({})},dataPointColors:{x:'blue',y:'red',vx:'blue',vy:'red',speed:'green'},positionChart:{data:{datasets:[]},options:{scales:{x:axis(),y:axis()}},update(){}},applyThemeToChart(){},closeTouchGraphCopyActions(){},getChartTheme:()=>({textColor:'white'}),
        graphEmpty:{},chartCanvasContainer:{classList:{toggle(){}}},plotPositionButton:button(),plotVelocityButton:button(),plotSpeedButton:button(),plotCompXButton:button(),plotCompYButton:button(),plotCompXYButton:button()});
    load(c, 'analysis'); load(c, 'plot');
    const picked = () => c.positionChart.data.datasets[0].data.map((_, dataIndex) => c.positionChart.data.datasets[0].pointRadius({dataIndex}) > 4);
    vm.runInContext("plotPosition('x')", c);
    assert.deepEqual([...picked()], [false, true, false, false, false, false]);
    assert.equal(c.positionChart.data.datasets[0].pointBorderColor({dataIndex: 1}), 'white');
    // Each smoothed value uses four marks: mark 1 is in the first two of the three.
    vm.runInContext("plotVelocity('x')", c);
    assert.deepEqual([...picked()], [true, true, false]);
    vm.runInContext('plotSpeed()', c);
    assert.deepEqual([...picked()], [true, true, false]);
    c.selectedMarkTime = null; // The styles follow the selection without a replot.
    assert.deepEqual([...picked()], [false, false, false]);
});

test('a point tapped on the graph in Edit mode stands for one mark', () => {
    const axis=()=>({title:{},grid:{},ticks:{}}), button=()=>({disabled:false,setAttribute(){}});
    const c=context({currentPlotMode:'pos',frameData:[0,1,2,3,4,5].map(t=>({x:t,y:t,playbackTime:t})),selectedMarkTime:null,getAnalysisTime:t=>t,scaleFactor:1,scaleUnit:'m',originSet:false,videoReady:true,
        document:{getElementById:()=>({})},dataPointColors:{x:'blue',y:'red',vx:'blue',vy:'red',speed:'green'},positionChart:{data:{datasets:[]},options:{scales:{x:axis(),y:axis()}},update(){}},applyThemeToChart(){},closeTouchGraphCopyActions(){},getChartTheme:()=>({textColor:'white'}),
        graphEmpty:{},chartCanvasContainer:{classList:{toggle(){}}},plotPositionButton:button(),plotVelocityButton:button(),plotSpeedButton:button(),plotCompXButton:button(),plotCompYButton:button(),plotCompXYButton:button()});
    load(c, 'analysis'); load(c, 'plot');
    vm.runInContext("plotPosition('xy')", c);
    assert.equal(vm.runInContext('markForGraphPoint(3)', c).playbackTime, 3);
    // A velocity or speed point comes from four marks; the one nearest it in time is picked.
    vm.runInContext("plotVelocity('x')", c);
    assert.equal(vm.runInContext('markForGraphPoint(0)', c).playbackTime, 1);
    assert.equal(vm.runInContext('markForGraphPoint(1)', c).playbackTime, 2);
    vm.runInContext('plotSpeed()', c);
    assert.equal(vm.runInContext('markForGraphPoint(2)', c).playbackTime, 3);
    assert.equal(vm.runInContext('markForGraphPoint(9)', c), null);
});
// Auto-tracking: a shaded, anti-aliased disk on a textured background, as an RGBA image.
function diskImage(width, height, cx, cy, radius) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        let cover = 0;
        for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
            if (Math.hypot(x + (sx + 0.5) / 4 - 0.5 - cx, y + (sy + 0.5) / 4 - 0.5 - cy) <= radius) cover++;
        }
        cover /= 16;
        const shade = 1 - 0.4 * Math.hypot(x - cx + radius / 3, y - cy + radius / 3) / radius;
        const background = [200 + 20 * Math.sin(x / 7), 196 + 15 * Math.cos(y / 5), 188];
        const ball = [235 * shade, 90 * shade, 40 * shade];
        const i = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) data[i + c] = background[c] * (1 - cover) + ball[c] * cover;
        data[i + 3] = 255;
    }
    return { data, width, height };
}
const trackingCoreModule = import('../js/tracking-core.js');
async function trackingCore() { return trackingCoreModule; }
test('auto-tracking finds the clicked object and its size', async () => {
    const c = await trackingCore();
    const blob = c.findBlob(diskImage(120, 90, 50.3, 40.6, 9), 52, 42, 30);
    assert.ok(Math.abs(blob.x - 50.3) < 0.5 && Math.abs(blob.y - 40.6) < 0.5);
    assert.ok(Math.abs(blob.radius - 9) < 1.5);
    assert.equal(c.findBlob(diskImage(120, 90, 50, 40, 9), 5, 5, 20), null);
});
test('auto-tracking matches a moved object to a fraction of a pixel', async () => {
    const c = await trackingCore();
    const template = c.cutTemplate(diskImage(160, 120, 60, 50, 10), 60, 50, 13);
    const found = c.matchTemplate(diskImage(160, 120, 71.4, 44.7, 10), template, 70, 46, 12);
    assert.ok(Math.abs(found.x - 71.4) < 0.3, `x ${found.x}`);
    assert.ok(Math.abs(found.y - 44.7) < 0.3, `y ${found.y}`);
    assert.ok(found.score > 0.9);
    const empty = diskImage(160, 120, -100, -100, 10);
    assert.ok(c.matchTemplate(empty, template, 70, 46, 12).score < 0.6);
});
test('auto-tracking follows the same point of the object, not the pixel nearest it', async () => {
    const c = await trackingCore();
    const cut = (x, y) => c.cutTemplate(diskImage(160, 120, x, y, 10), x, y, 13);
    // Cut around a point half-way between pixels, and blended with a later one.
    for (const template of [cut(60.45, 50.4), c.blendTemplates(cut(60.45, 50.4), cut(64.4, 47.35))]) {
        const found = c.matchTemplate(diskImage(160, 120, 71, 45, 10), template, 70, 46, 12);
        assert.ok(Math.abs(found.x - 71) < 0.15, `x ${found.x}`);
        assert.ok(Math.abs(found.y - 45) < 0.15, `y ${found.y}`);
    }
});
test('auto-tracked marks and clicks measure from the same edge of the picture', () => {
    const c = context({document: {createElement: () => ({getContext: () => ({})})}});
    load(c, 'tracking');
    for (const scale of [1, 0.5]) {
        const work = vm.runInContext(`toWork(200.25, ${scale})`, c);
        assert.ok(Math.abs(vm.runInContext(`fromWork(${work}, ${scale})`, c) - 200.25) < 1e-9);
        // The middle of the first pixel tracked.
        assert.equal(vm.runInContext(`fromWork(0, ${scale})`, c), 0.5 / scale);
    }
});
test('a second finger leaves the scale line alone', () => {
    const listeners = {};
    const target = {addEventListener() {}, querySelector: () => target};
    const c = context({window: target, modeCancelButton: target, calibrateButton: target, rulerButton: target, protractorButton: target,
        setOriginButton: target, hideCrossesToggle: target, stageDeleteButton: target, calibrationPrompt: target, cancelCalibrationButton: target,
        overlayCanvas: {width: 100, height: 100, addEventListener: (type, fn) => listeners[type] = fn, getBoundingClientRect: () => ({left: 0, top: 0, width: 100, height: 100})},
        frameCanvas: {width: 100, height: 100, getBoundingClientRect: () => ({width: 100})},
        calibrationMode: true, isDrawingLine: false, lineAnchored: false, calibrationStart: null, calibrationEnd: null, rulers: []});
    load(c, 'overlay');
    vm.runInContext('drawOverlay = () => {}; initializeOverlay()', c);
    const finger = (type, x, isPrimary) => listeners[type]({clientX: x, clientY: 50, isPrimary, pointerId: isPrimary ? 1 : 2, preventDefault() {}});
    finger('pointerdown', 10, true); finger('pointermove', 40, true);
    finger('pointerdown', 90, false); finger('pointermove', 95, false); finger('pointerup', 95, false);
    assert.equal(c.isDrawingLine, true);
    assert.deepEqual([c.calibrationStart.x, c.calibrationEnd.x], [10, 40]);
});
test('auto-tracking predicts with constant acceleration', async () => {
    const c = await trackingCore();
    const track = [0, 1, 2].map(n => ({ x: 10 + 5 * n, y: 100 - 20 * n + 3 * n * n }));
    const next = c.predictPosition(track);
    assert.equal(next.x, 25);
    assert.equal(next.y, 100 - 60 + 27);
    // At uneven times, the same motion at the next frame's own time.
    const motion = t => ({x: 10 + 50 * t, y: 100 - 200 * t + 300 * t * t});
    const timed = [0, 0.03, 0.07].map(t => ({...motion(t), t}));
    const later = c.predictPosition(timed, 0.1);
    assert.ok(Math.abs(later.x - motion(0.1).x) < 1e-9 && Math.abs(later.y - motion(0.1).y) < 1e-9);
    assert.ok(Math.abs(c.predictPosition(timed.slice(0, 2), 0.06).x - motion(0.06).x) < 1e-9);
    // Positions a millisecond apart, each half a pixel out, do not throw the next one, 0.1 s on, far
    // off: a curve through those three would put it thousands of pixels out.
    const bunched = [0, 0.1, 0.101, 0.102].map((t, i) => ({x: motion(t).x + (i % 2 ? 0.5 : -0.5), y: motion(t).y, t}));
    const after = c.predictPosition(bunched, 0.2);
    assert.ok(Math.hypot(after.x - motion(0.2).x, after.y - motion(0.2).y) < 8, JSON.stringify(after));
    assert.deepEqual(c.predictPosition(track, undefined), next);
});
test('auto-tracking flags a match held at the image edge', async () => {
    const c = await trackingCore();
    const template = c.cutTemplate(diskImage(160, 120, 60, 50, 10), 60, 50, 13);
    assert.equal(c.matchTemplate(diskImage(160, 120, 80, 50, 10), template, 80, 50, 8).atEdge, false);
    assert.equal(c.matchTemplate(diskImage(160, 120, 150, 50, 10), template, 145, 50, 8).atEdge, true);
});

test('FPS completion waits for the starting frame before enabling tracking', () => {
    for (const startTime of [0, 0.4, 2]) {
        let seeked, drawn = 0, canceled = 0, disabled;
        const video = {currentTime: startTime, seeking: false,
            addEventListener: (_type, fn) => seeked = fn,
            removeEventListener: (_type, fn) => { if (seeked === fn) seeked = null; },
            cancelVideoFrameCallback: () => canceled++};
        const c = context({hiddenVideo: video, playbackCallbackId: 42, fpsDetectionPending: false,
            detectedFps: null, playbackFrameRate: 30, captureFrameRate: 30, isSpecialRecording: false,
            frameRateHintButton: {hidden: true}, detectedFpsDisplay: {}, updateFpsButtonText() {}, slider: {}, getSliderStep: () => 1 / 30,
            pauseVideo: () => video.paused = true, updateTimeDisplay: t => { assert.equal(t, 0); },
            drawFrame: () => { assert.equal(video.currentTime, 0); drawn++; }, drawOverlay() {},
            disableControls: value => disabled = value, videoReady: true, frameData: [], sampleOpen: false,
            setMessage() {}, cancelFpsDetection() {}});
        load(c, 'video');
        c.applyDetectedFps(30);
        assert.equal(video.paused, true);
        assert.equal(canceled, 1);
        assert.equal(video.currentTime, 0);
        if (startTime > 0) {
            assert.equal(disabled, true);
            assert.equal(drawn, 0);
            seeked();
        }
        assert.equal(drawn, 1);
        assert.equal(disabled, false);
        assert.equal(c.fpsDetectionPending, false);
        assert.equal(c.slider.value, '0');
    }
});

test('canceling a pending rewind removes its stale callback', () => {
    let seeked;
    const c = context({hiddenVideo: {currentTime: 1, addEventListener: (_type, fn) => seeked = fn,
            removeEventListener: () => seeked = null}, playbackCallbackId: null,
        frameRateHintButton: {hidden: true}, detectedFpsDisplay: {}, updateFpsButtonText() {}, slider: {}, getSliderStep: () => .1,
        pauseVideo() {}, disableControls() {}, videoReady: true, frameData: [1],
        isSpecialRecording: false, cancelFpsDetection() {}});
    load(c, 'video');
    c.applyDetectedFps(30);
    assert.equal(typeof seeked, 'function');
    c.cancelFpsDetection();
    assert.equal(seeked, null);
    assert.equal(c.fpsDetectionPending, false);
});

test('clear video respects cancellation and releases the video before starting over', () => {
    for (const approved of [false, true]) {
        let click, reset = 0, unloaded = 0, revoked;
        const c = context({clearVideoButton: {addEventListener: (_type, fn) => click = fn},
            confirmDataLoss: () => approved, resetApp: () => reset++, pauseVideo() {},
            playbackCallbackId: null, hiddenVideo: {removeAttribute: name => assert.equal(name, 'src'), load: () => unloaded++},
            URL: {revokeObjectURL: url => revoked = url}, blobUrl: 'blob:old',
            sampleOpen: true, videoUploadInput: {value: 'old.mp4'}, videoName: {}, slider: {},
            updateTimeDisplay() {}, setMessage() {}, openVideoButton: {focus() {}}});
        load(c, 'ui');
        click = c.handleClearVideo;
        click();
        assert.equal(reset, Number(approved));
        assert.equal(unloaded, Number(approved));
        if (approved) {
            assert.equal(revoked, 'blob:old');
            assert.equal(c.blobUrl, null);
            assert.equal(c.sampleOpen, false);
            assert.equal(c.videoUploadInput.value, '');
            assert.equal(c.slider.value, '0');
            assert.equal(c.videoName.textContent, 'No video open');
        }
    }
});

test('rewinding redraws original pixels even if the video still exposes the detection frame', () => {
    const firstFrame = {pixels: 'first decoded frame'};
    const video = {readyState: 2, currentTime: 0, pixels: 'last FPS sampling frame'};
    let painted;
    const c = context({videoReady: true, hiddenVideo: video, startingFrame: firstFrame,
        frameCanvas: {width: 1280, height: 720}, crossesVisible: false, stageDeleteButton: {},
        ctx: {clearRect() {}, drawImage: source => painted = source.pixels}});
    load(c, 'overlay');
    c.drawFrame();
    assert.equal(painted, 'first decoded frame');
    video.currentTime = 0.00001; // Frame-step and slider seeks land just inside the frame.
    c.drawFrame();
    assert.equal(painted, 'first decoded frame');
    video.currentTime = 1 / 30;
    video.pixels = 'second frame';
    c.drawFrame();
    assert.equal(painted, 'second frame');
    c.startingFrame = null;
    video.currentTime = 0;
    c.drawFrame();
    assert.equal(painted, 'second frame'); // No stale snapshot after reset.
});

function editingContext(points = []) {
    const c = context({frameData: structuredClone(points), undoHistory: [], redoHistory: [],
        videoReady: true, fpsDetectionPending: false, trackRun: null, selectedMarkTime: null,
        markUnsavedChanges() {}, renderPointRows() {}, replotCurrentView() {}, drawFrame() {}, setMessage() {}});
    load(c, 'points');
    load(c, 'points');
    return c;
}
test('deleting one auto-tracked mark, undoing the deletion and run, then redoing both preserves data', () => {
    const original = {x: 5, y: 10, playbackTime: 0};
    const c = editingContext([original]);
    c.rememberPoints(); // One snapshot before an entire auto-track run, including replaced marks.
    c.frameData = [0, 1, 2].map(t => ({x: t * 20, y: 30, playbackTime: t}));
    const run = JSON.stringify(c.frameData);
    c.deleteMark(1);
    assert.deepEqual(Array.from(c.frameData, p => p.playbackTime), [0, 2]);
    c.undoPoint();
    assert.equal(JSON.stringify(c.frameData), run);
    c.undoPoint();
    assert.equal(JSON.stringify(c.frameData), JSON.stringify([original]));
    c.redoPoint();
    assert.equal(JSON.stringify(c.frameData), run);
    c.redoPoint();
    assert.deepEqual(Array.from(c.frameData, p => p.playbackTime), [0, 2]);
});
test('new edits clear redo and history snapshots do not share mutable point objects', () => {
    const c = editingContext([{x: 1, y: 2, playbackTime: 0}]);
    c.rememberPoints();
    c.frameData[0].x = 99;
    c.undoPoint();
    assert.equal(c.frameData[0].x, 1);
    c.rememberPoints();
    c.frameData[0].y = 50;
    c.redoPoint();
    assert.equal(c.frameData[0].x, 1);
    assert.equal(c.redoHistory.length, 0);
    for (let i = 0; i < 110; i++) c.rememberPoints();
    assert.equal(c.undoHistory.length, 100);
});
test('history and deletion cannot modify an active auto-track run or pending video', () => {
    for (const blocked of [{trackRun: {}}, {fpsDetectionPending: true}, {videoReady: false}]) {
        const c = editingContext([{x: 1, y: 2, playbackTime: 0}]);
        c.rememberPoints();
        c.frameData.push({x: 3, y: 4, playbackTime: 1});
        c.undoPoint();
        Object.assign(c, blocked);
        c.redoPoint();
        c.undoPoint();
        c.deleteMark(0);
        assert.equal(c.frameData.length, 1);
        assert.equal(c.redoHistory.length, 1);
    }
});
test('mark selection uses a bounded hit area and resolves overlaps to the current frame', () => {
    const c = context({frameData: [
        {x: 10, y: 20, playbackTime: 0},
        {x: 10, y: 20, playbackTime: 1},
        {x: 40, y: 50, playbackTime: 2}], playbackFrameRate: 30, currentFrameIndex: () => 30});
    load(c, 'points');
    assert.equal(c.findMarkAt(10, 20, 12).playbackTime, 1);
    assert.equal(c.findMarkAt(42, 50, 12).playbackTime, 2);
    assert.equal(c.findMarkAt(100, 100, 12), null);
});

test('history and deletion shortcuts work outside fields and leave typing shortcuts alone', () => {
    let keydown, action;
    const c = context({document: {addEventListener: (_type, callback) => keydown = callback, querySelector: () => null},
        trackRun: null, videoReady: true, fpsDetectionPending: false, selectedMarkTime: 1,
        undoPoint: () => action = 'undo', redoPoint: () => action = 'redo', deleteMark: time => action = time,
        selectMarksMode: false});
    load(c, 'ui');
    keydown = c.handleKeyDown;
    for (const [key, modifiers, expected] of [
        ['z', {ctrlKey: true}, 'undo'], ['z', {metaKey: true}, 'undo'],
        ['Z', {ctrlKey: true, shiftKey: true}, 'redo'], ['z', {metaKey: true, shiftKey: true}, 'redo'],
        ['y', {ctrlKey: true}, 'redo'], ['Delete', {}, 1], ['Backspace', {}, 1]]) {
        for (const tagName of ['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT']) {
            action = null;
            let prevented = false;
            keydown({key, ...modifiers, target: {tagName}, preventDefault: () => prevented = true});
            assert.equal(action, tagName === 'BUTTON' ? expected : null);
            assert.equal(prevented, tagName === 'BUTTON');
        }
    }
});

test('import reminder offers filming-rate settings for user clips, without treating samples as slow motion', () => {
    for (const sampleOpen of [false, true]) {
        const c = context({hiddenVideo: {currentTime: 0, seeking: false, removeEventListener() {}},
            playbackCallbackId: null, detectedFpsDisplay: {}, updateFpsButtonText() {},
            frameRateHintButton: {hidden: true}, messageEl: {}, slider: {}, getSliderStep: () => 1 / 30,
            pauseVideo() {}, updateTimeDisplay() {}, drawFrame() {}, drawOverlay() {}, disableControls() {},
            videoReady: true, frameData: [], sampleOpen, isSpecialRecording: false, cancelFpsDetection() {}});
        load(c, 'ui');
        load(c, 'video');
        c.applyDetectedFps(30);
        assert.equal(c.frameRateHintButton.hidden, sampleOpen);
        assert.equal(c.captureFrameRate, 30);
        assert.equal(c.isSpecialRecording, false);
        if (!sampleOpen) assert.match(c.messageEl.textContent, /Playback: 30 fps\. Slow-mo or time-lapse\?/);
        c.setMessage('Scale set.');
        assert.equal(c.frameRateHintButton.hidden, true);
    }
});

test('Manual, Auto and Edit remain mutually exclusive, including repeated mode choices', () => {
    const button = () => ({attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }});
    const c = context({autoTrackOn: false, selectMarksMode: false, selectedMarkTime: 1,
        manualModeButton: button(), autoTrackToggle: button(), selectMarksButton: button(),
        hideCrossesToggle: button(), frameCanvas: {classList: {toggle() {}}, setAttribute() {}},
        stopAutoTrack() {}, cancelPickMode() {}, pauseVideo() {}, highlightCurrentRow() {},
        updateStatusBar() {}, drawFrame() {}, drawOverlay() {}, refreshGraphSelection() {}, setMessage() {}});
    load(c, 'points');
    load(c, 'points');
    for (const mode of ['auto', 'edit', 'auto', 'auto', 'manual', 'edit', 'manual']) {
        c.setTrackingMode(mode);
        const pressed = [c.manualModeButton, c.autoTrackToggle, c.selectMarksButton]
            .map(control => control.attributes['aria-pressed']);
        assert.deepEqual(pressed, ['manual', 'auto', 'edit'].map(value => String(value === mode)));
        assert.equal(c.autoTrackOn, mode === 'auto');
        assert.equal(c.selectMarksMode, mode === 'edit');
        assert.equal(c.selectedMarkTime, null);
    }
});

test('Delete appears only for a selected mark and stays unavailable during tracking', () => {
    const control = () => ({});
    const c = context({frameData: [{playbackTime: 1}], videoReady: true, fpsDetectionPending: false,
        trackRun: null, selectedMarkTime: null, undoHistory: [], redoHistory: [],
        document: {getElementById: control, querySelectorAll: () => []}, isCalibrated: () => false,
        originSet: false, rulers: [], protractors: [], clearMeasurementsButton: control(), clearDataPointsButton: control(), clearCalibrationButton: control(),
        clearOriginButton: control(), clearVideoButton: control(), exportDataButton: control(),
        exportPanPhyPlotButton: control(), undoPointButton: control(), redoPointButton: control(),
        selectMarksButton: control(), deleteSelectedButton: control()});
    load(c, 'ui');
    c.updateStatusBar();
    assert.equal(c.deleteSelectedButton.hidden, true);
    c.selectedMarkTime = 1;
    c.updateStatusBar();
    assert.equal(c.deleteSelectedButton.hidden, false);
    assert.equal(c.deleteSelectedButton.disabled, false);
    c.trackRun = {};
    c.updateStatusBar();
    assert.equal(c.deleteSelectedButton.disabled, true);
    c.selectedMarkTime = null;
    c.updateStatusBar();
    assert.equal(c.deleteSelectedButton.hidden, true);
});

test('native analysis module shares calibrated positions and filming-rate times with velocity calculations', async () => {
    const analysis = await import('../js/analysis.js');
    const {state} = await import('../js/state.js');
    const saved = {...state};
    try {
        Object.assign(state, {playbackFrameRate: 30, captureFrameRate: 240,
            scaleFactor: .01, scaleUnit: 'm', originSet: true, originPoint: {x: 10, y: 20},
            frameData: [0, 1, 2, 3, 4].map(t => ({x: 10 + 2 * t, y: 20 + 4 * t, playbackTime: t}))});
        assert.deepEqual(analysis.getPositionData()[1], {time: .125, x: .02, y: .04});
        assert.equal(analysis.getVelocityData().raw[0].time, .0625);
        assert.equal(analysis.getVelocityData().smoothed[0].x, .16);
        assert.equal(analysis.getVelocityData().smoothed[0].y, .32);
    } finally {
        Object.assign(state, saved);
    }
});

test('every PanPhyTrack module is listed for precaching and homepage offline readiness', () => {
    const sw = fs.readFileSync(path.join(__dirname, '../../../sw.js'), 'utf8');
    const home = fs.readFileSync(path.join(__dirname, '../../../index.html'), 'utf8');
    const requirements = home.split("'/tools/panphytrack.html': [")[1].split(']')[0];
    for (const file of fs.readdirSync(path.join(__dirname, '../js'))) {
        const url = `/tools/panphytrack/js/${file}`;
        assert.ok(sw.includes(`'${url}'`), `${file} must be precached`);
        assert.ok(requirements.includes(`'${url}'`), `${file} must count toward offline readiness`);
    }
});

test('Auto is the initial tracking mode and resetting a video restores it from Manual or Edit', async () => {
    const {state} = await import('../js/state.js');
    assert.equal(state.autoTrackOn, true);
    assert.equal(state.selectMarksMode, false);
    for (const mode of ['manual', 'edit']) {
        const control = () => ({style: {}, attributes: {},
            setAttribute(name, value) { this.attributes[name] = value; },
            classList: {toggle() {}}});
        const controls = Object.fromEntries(['manualModeButton', 'autoTrackToggle', 'selectMarksButton',
            'frameCanvas', 'overlayCanvas', 'videoWrapper', 'emptyVideo', 'hideCrossesToggle',
            'specialRecordingCheckbox', 'captureRateSection', 'detectedFpsDisplay'].map(name => [name, control()]));
        const c = context({...controls, autoTrackOn: false, selectMarksMode: mode === 'edit',
            selectedMarkTime: 1, frameData: [{x: 5, y: 10, playbackTime: 0}], positionChart: null,
            ctx: {clearRect() {}}, overlayCtx: {clearRect() {}},
            stopAutoTrack() {}, cancelFpsDetection() {}, clearUnsavedChanges() {}, setPlayIcon() {},
            hidePickMode() {}, setMessage() {}, resetGraphCopyStatus() {}, closeTouchGraphCopyActions() {},
            updateFpsButtonText() {}, renderPointRows() {}, closeAllDialogs() {}, closeMenus() {},
            disableControls() {}, updateActivePlotButton() {}, highlightCurrentRow() {},
            updateStatusBar() {}, drawFrame() {}, drawOverlay() {}, refreshGraphSelection() {}});
        load(c, 'points');
        load(c, 'ui');
        c.resetApp();
        assert.equal(c.autoTrackOn, true);
        assert.equal(c.selectMarksMode, false);
        assert.equal(c.selectedMarkTime, null);
        assert.equal(c.frameData.length, 0);
        assert.deepEqual([c.manualModeButton, c.autoTrackToggle, c.selectMarksButton]
            .map(button => button.attributes['aria-pressed']), ['false', 'true', 'false']);
    }
});

test('the frame rate survives frames the screen missed, rounded times and uneven filming', () => {
    const c = context({hiddenVideo: {}});
    load(c, 'video');
    const rate = times => c.estimateFrameRate(times);
    assert.equal(rate([0, 1, 2, 4, 5, 6, 9, 10, 11].map(i => i / 240)), 240);
    assert.equal(rate([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => Math.round(1000 * i / 30) / 1000)), 30);
    assert.equal(rate([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => i * 1001 / 24000)), 23.976);
    assert.equal(rate([0, .031, .066, .099, .135, .166].map(t => t + 2)), 30.1205); // not forced to 30
    assert.equal(rate([1]), null);
});

function videoContext(values = {}) {
    const c = context({hiddenVideo: {currentTime: 0, paused: true, duration: 3, seekable: {length: 1, end: () => 3}, pause() { this.paused = true; }, ...values.video},
        playbackFrameRate: 30, captureFrameRate: 30, presentedTime: null, videoReady: true, fpsDetectionPending: false, isPlaying: true,
        playPauseIcon: {setAttribute() {}}, playPauseButton: {setAttribute() {}}, frameData: [], ...values});
    load(c, 'video');
    return c;
}

test('a video played to its end stands on its last frame, and frames are sought by their middle', () => {
    const c = videoContext();
    c.hiddenVideo.currentTime = 3;
    assert.equal(c.currentFrameIndex(), 89);
    for (const index of [0, 1, 40, 89]) {
        c.hiddenVideo.currentTime = c.frameMiddle(index);
        assert.equal(c.currentFrameIndex(), index);
        // WebM rounds a frame's time to the millisecond; the middle is past it either way.
        assert.ok(c.frameMiddle(index) > Math.round(1000 * index / 30) / 1000);
    }
});

test('pausing settles on the picture that is on show, not the one the clock has reached', () => {
    const c = videoContext({presentedTime: 10 / 30, video: {paused: false, currentTime: 9.8 / 30}});
    c.pauseVideo();
    assert.equal(c.currentFrameIndex(), 10);
    c.hiddenVideo.currentTime = 1;
    c.pauseVideo(); // Already paused: the frame stays.
    assert.equal(c.hiddenVideo.currentTime, 1);
});

test('a mark takes its picture\'s own time when the video is unevenly timed', () => {
    const c = videoContext();
    load(c, 'analysis'); load(c, 'points');
    // In an evenly timed video, a time on another frame's place is a late report about that frame.
    c.presentedTime = 1 / 30;
    assert.equal(c.frameTime(2), 2 / 30);
    c.unevenFrames = true; // As the frame watcher finds on seeing a picture away from its place.
    c.presentedTime = 0.0671; // 0.4 ms from its slot: the file's rounding.
    c.addMark(2, 1, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(c.frameData)), [{x: 1, y: 1, playbackTime: 2 / 30}]);
    c.presentedTime = 0.0915;
    c.addMark(3, 2, 2);
    assert.equal(c.getMarkTime(c.frameData[1]), 0.0915);
    // The same picture again in the next slot replaces its mark.
    c.addMark(4, 3, 3);
    assert.deepEqual(Array.from(c.frameData, p => p.x), [1, 3]);
    // A time from before the seek, later than the frame, is not used.
    c.presentedTime = 2;
    c.addMark(10, 4, 4);
    assert.equal(c.getMarkTime(c.frameData[2]), 10 / 30);
    c.captureFrameRate = 240;
    assert.equal(c.getMarkTime(c.frameData[1]), 0.0915 / 8);
});

test('a seek resolves on its own picture, not on a late callback about the one before', async () => {
    const callbacks = [], listeners = {};
    const c = videoContext({video: {requestVideoFrameCallback: fn => callbacks.push(fn), cancelVideoFrameCallback() {},
        addEventListener: (type, fn) => listeners[type] = fn, removeEventListener() {}}, setTimeout: () => 1, clearTimeout() {}, requestAnimationFrame() {},
        drawFrame() {}, startingFrame: {}, skippingFrame: true});
    c.watchPresentedFrames();
    callbacks.shift()(0, {mediaTime: 4 / 30});
    let result = null;
    const seek = c.showFrame(5).then(changed => result = changed);
    assert.equal(c.currentFrameIndex(), 5);
    listeners.seeking();
    const present = time => callbacks.splice(0).forEach(fn => fn(0, {mediaTime: time}));
    present(4 / 30);
    await null;
    assert.equal(result, null);
    present(5 / 30);
    await seek;
    assert.equal(result, true);
    assert.equal(c.presentedTime, 5 / 30);
});

// Unevenly timed videos: the frames' own times, from the file.
const frameTimesModule = import('../js/frame-times.js');
function mp4Box(type, ...parts) {
    const body = Buffer.concat(parts.map(part => Buffer.isBuffer(part) ? part : Buffer.from(part)));
    const head = Buffer.alloc(8); head.writeUInt32BE(8 + body.length); head.write(type, 4, 'latin1');
    return Buffer.concat([head, body]);
}
const words = (...values) => { const b = Buffer.alloc(4 * values.length); values.forEach((v, i) => b.writeInt32BE(v, 4 * i)); return b; };
// A movie of one video track whose frames are stored in decoding order, each with a display offset.
function mp4File({ scale = 600, steps, shifts, edits }) {
    const runs = steps.map(step => [1, step]).flat(), offsets = shifts ? shifts.map(shift => [1, shift]).flat() : null;
    const media = mp4Box('mdia', mp4Box('mdhd', words(0, 0, 0, scale, 0, 0)), mp4Box('hdlr', words(0, 0), 'vide', words(0, 0, 0), '\0'),
        mp4Box('minf', mp4Box('stbl', mp4Box('stts', words(0, steps.length, ...runs)), ...(offsets ? [mp4Box('ctts', words(0, shifts.length, ...offsets))] : []))));
    const track = mp4Box('trak', mp4Box('tkhd', words(0, 0, 0, 1, 0, 0)), ...(edits ? [mp4Box('edts', mp4Box('elst', words(0, edits.length, ...edits.flat())))] : []), media);
    return new Blob([mp4Box('ftyp', 'isom', words(0)), mp4Box('moov', mp4Box('mvhd', words(0, 0, 0, 1000, 0)), track), mp4Box('mdat', 'pictures')]);
}
function ebml(id, ...parts) {
    const body = Buffer.concat(parts.map(part => Buffer.isBuffer(part) ? part : Buffer.from(part)));
    const idBytes = Buffer.from(id.toString(16).padStart(2 * Math.ceil(id.toString(16).length / 2), '0'), 'hex');
    const size = Buffer.alloc(8); size.writeUInt32BE(body.length, 4); size[0] = 0x01;
    return Buffer.concat([idBytes, size, body]);
}
const ebmlUint = (id, value) => ebml(id, Buffer.from([value >> 8, value & 255]));
function webmBlock(track, time) { const b = Buffer.alloc(4); b[0] = 0x80 | track; b.writeInt16BE(time, 1); b[3] = 0x80; return ebml(0xa3, b, 'frame'); }
test('frame times come from an MP4 or MOV file in the order shown, edits applied', async () => {
    const {readFrameTimes} = await frameTimesModule;
    // Stored I P B B at 1/600 s steps of 20, 30, 10, 20, shown I B B P.
    const times = await readFrameTimes(mp4File({steps: [20, 30, 10, 20], shifts: [20, 60, 0, 0]}));
    assert.deepEqual(times, [20, 50, 60, 80].map(t => t / 600));
    // An edit that starts the clip 20 units in and a delay of 0.5 s before it.
    const edited = await readFrameTimes(mp4File({steps: [20, 30, 10, 20], shifts: [20, 60, 0, 0], edits: [[500, -1, 0x10000], [0, 20, 0x10000]]}));
    assert.deepEqual(edited.map(t => +t.toFixed(6)), [0.5, 0.55, 0.566667, 0.6]);
    // Edits that repeat or slow down part of a clip are not followed.
    assert.equal(await readFrameTimes(mp4File({steps: [20, 30], edits: [[100, 0, 0x10000], [100, 0, 0x10000]]})), null);
    assert.equal(await readFrameTimes(mp4File({steps: [20, 30], edits: [[100, 0, 0x8000]]})), null);
    // Two frames given one time are one picture; a damaged or unknown file gives nothing.
    assert.deepEqual(await readFrameTimes(mp4File({steps: [20, 0, 20, 20]})), [0, 20, 40].map(t => t / 600));
    const whole = Buffer.from(await mp4File({steps: [20, 30]}).arrayBuffer());
    assert.equal(await readFrameTimes(new Blob([whole.subarray(0, 60)])), null);
    assert.equal(await readFrameTimes(new Blob(['not a video at all'])), null);
});
test('frame times come from a WebM file, the video track only, also when recorded live', async () => {
    const {readFrameTimes} = await frameTimesModule;
    const tracks = ebml(0x1654ae6b, ebml(0xae, ebmlUint(0xd7, 1), ebmlUint(0x83, 2)), ebml(0xae, ebmlUint(0xd7, 2), ebmlUint(0x83, 1)));
    const clusters = [ebml(0x1f43b675, ebmlUint(0xe7, 0), webmBlock(2, 0), webmBlock(1, 5), webmBlock(2, 17), webmBlock(2, 67)),
        ebml(0x1f43b675, ebmlUint(0xe7, 100), webmBlock(2, -16), webmBlock(2, 0))];
    const segment = ebml(0x18538067, ebml(0x1549a966, ebml(0x2ad7b1, Buffer.from([0x0f, 0x42, 0x40]))), tracks, ...clusters);
    const file = Buffer.concat([ebml(0x1a45dfa3, ebmlUint(0x4282, 0)), segment]);
    assert.deepEqual(await readFrameTimes(new Blob([file])), [0, 0.017, 0.067, 0.084, 0.1]);
    // A live recording leaves the segment's size unknown.
    const live = Buffer.from(file), at = live.indexOf(Buffer.from([0x18, 0x53, 0x80, 0x67])) + 4;
    live.fill(0xff, at + 1, at + 8); live[at] = 0x01;
    assert.deepEqual(await readFrameTimes(new Blob([live])), [0, 0.017, 0.067, 0.084, 0.1]);
});
function unevenContext(values = {}) {
    return videoContext({unevenFrames: false, frameTimes: null, FRAME_TIME_ROUNDING: 0.0015, ...values});
}
test('a video\'s own frame times are taken up only where its frames do not keep to the frame rate', () => {
    const c = unevenContext({video: {duration: 20, seekable: {length: 1, end: () => 20}}});
    const even = Array.from({length: 90}, (_, i) => Math.round(600 * i / 30) / 600);
    c.hiddenVideo.seekable.end = () => 3;
    assert.equal(c.useFrameTimes(even, 30, even.slice(1, 10)), 30);
    c.hiddenVideo.seekable.end = () => 20;
    assert.equal(c.frameTimes, null);
    // One gap of 1/60 s, then three of 1/60 s, over and over: the clock would show every other picture.
    const alternating = Array.from({length: 180}, (_, i) => (i >> 1) * 4 / 60 + (i & 1) / 60);
    assert.equal(c.useFrameTimes(alternating, 60, alternating.slice(0, 10)), 60);
    assert.equal(c.frameTimes.length, 180);
    // Times the browser did not show mean that the file was not read as it plays.
    c.frameTimes = null;
    assert.equal(c.useFrameTimes(alternating, 60, [0.3]), 60);
    assert.equal(c.frameTimes, null);
    // Missing frames: the rest keep the exact times of the rate, whatever the file rounded them to.
    c.frameTimes = null;
    const dropped = Array.from({length: 120}, (_, i) => i + (i > 2) + 2 * (i > 5)).map(i => Math.round(1000 * i / 30) / 1000);
    assert.equal(c.useFrameTimes(dropped, 30, []), 30);
    assert.deepEqual(c.frameTimes.slice(0, 5), [0, 1 / 30, 2 / 30, 4 / 30, 5 / 30]);
    // An uneven phone clip: the rate is the average of all of it (89 gaps in 2.97 s), not of the first few frames.
    c.frameTimes = null;
    const phone = Array.from({length: 90}, (_, i) => i / 30 + (i ? 0.007 * Math.sin(1.7 * i) : 0));
    assert.equal(c.useFrameTimes(phone, 30.1205, phone.slice(1, 11)), 29.97);
    assert.deepEqual(Array.from(c.frameTimes), phone);
});
test('with its own times, an uneven video steps, seeks and marks by them', () => {
    const times = [0, 0.004, 0.05, 0.1, 0.104, 0.2];
    const c = unevenContext({frameTimes: times, playbackFrameRate: 30, video: {currentTime: 0, paused: true, duration: 0.25, seekable: {length: 1, end: () => 0.25}}});
    load(c, 'analysis'); load(c, 'points');
    assert.equal(c.lastFrameIndex(), 5);
    for (let i = 0; i < times.length; i++) {
        c.hiddenVideo.currentTime = c.frameMiddle(i);
        assert.equal(c.currentFrameIndex(), i);
        assert.ok(c.frameMiddle(i) > times[i] && (i === 5 || c.frameMiddle(i) < times[i + 1]));
    }
    // The picture on show counts, where the clock stands beside it, but not one reported late, far away.
    c.hiddenVideo.currentTime = 0.099;
    c.presentedTime = 0.104;
    assert.equal(c.currentFrameIndex(), 4);
    c.presentedTime = 0.2;
    c.hiddenVideo.currentTime = 0.002;
    assert.equal(c.currentFrameIndex(), 0);
    // A mark stores its frame's time and is found again by it, whatever the frame rate.
    c.presentedTime = null;
    c.addMark(4, 7, 8);
    c.addMark(1, 5, 6);
    assert.deepEqual(Array.from(c.frameData, p => [p.playbackTime, c.markFrame(p)]), [[0.004, 1], [0.104, 4]]);
    c.playbackFrameRate = c.captureFrameRate = 60;
    assert.deepEqual(Array.from(c.frameData, c.markFrame), [1, 4]);
    assert.equal(c.getMarkTime(c.frameData[1]), 0.104);
});
test('the file is read before the frame rate is settled, and canceling drops the answer', async () => {
    let applied = null, resolveTimes;
    const c = unevenContext({cancelFpsDetection() {}, applyDetectedFps: fps => applied = fps,
        setTimeout: (fn, ms, value) => setTimeout(fn, ms, value).unref()});
    vm.runInContext('fileFrameTimes = null', c);
    c.finishDetection(30, []);
    assert.equal(applied, 30);
    applied = null;
    c.fileFrameTimes = new Promise(resolve => resolveTimes = resolve);
    vm.runInContext('fileFrameTimes = this.fileFrameTimes', c);
    c.finishDetection(60, [1 / 60]);
    assert.equal(applied, null);
    assert.equal(c.fpsDetectionPending, true);
    resolveTimes(Array.from({length: 40}, (_, i) => (i >> 1) * 4 / 60 + (i & 1) / 60));
    await new Promise(resolve => setTimeout(resolve));
    assert.equal(applied, 60);
    assert.equal(c.frameTimes.length, 40);
    // A new video opened meanwhile cancels the old one's answer.
    applied = null;
    c.finishDetection(60, []);
    c.cancelFpsDetection();
    await new Promise(resolve => setTimeout(resolve));
    assert.equal(applied, null);
    // A file still being read after a while is not waited for.
    c.frameTimes = null;
    c.setTimeout = (fn, ms, value) => fn(value);
    vm.runInContext('fileFrameTimes = new Promise(() => {})', c);
    c.finishDetection(25, []);
    await new Promise(resolve => setTimeout(resolve));
    assert.equal(applied, 25);
    assert.equal(c.frameTimes, null);
});
test('a seek that brings no picture, as Safari\'s first after the video has played, is made again from the frame beside it', async () => {
    const times = [0, 0.04, 0.065, 0.1], seeks = [];
    let callbacks = [], listeners = {}, quiet = true;
    const video = {paused: true, seeking: false, duration: 0.13, seekable: {length: 1, end: () => 0.13},
        requestVideoFrameCallback: fn => callbacks.push(fn), cancelVideoFrameCallback() {},
        addEventListener: (type, fn) => listeners[type] = fn, removeEventListener() {},
        get currentTime() { return this.time ?? 0; },
        set currentTime(time) {
            this.time = time; seeks.push(time);
            const shown = times.filter(t => t <= time).at(-1), silent = quiet;
            quiet = false;
            setTimeout(() => {
                listeners.seeked?.();
                if (!silent) callbacks.splice(0).forEach(fn => fn(0, {mediaTime: shown}));
            });
        }};
    for (const frameTimes of [times, null]) {
        seeks.length = 0; quiet = true; callbacks = []; video.time = 0;
        const c = unevenContext({frameTimes, playbackFrameRate: 30, setTimeout, clearTimeout, requestAnimationFrame: fn => setTimeout(fn)});
        c.hiddenVideo = video;
        assert.equal(await c.showFrame(1), true);
        assert.equal(seeks.length, 3);
        assert.equal(seeks[2], seeks[0]);
        assert.equal(c.currentFrameIndex(), 1);
    }
});
