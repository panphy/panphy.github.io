// Run with: node --test misc/panphyplotog/tests/regression.test.cjs
// No browser or npm dependencies are required for the model/solver regressions.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sourceDir = path.join(__dirname, '..', 'js');


function element(value = '') {
	const attributes = {};
	const classes = new Set();
	return { value, textContent: '', innerHTML: '', style: {}, dataset: {}, checked: false,
		classList: { add: key => classes.add(key), remove: key => classes.delete(key), contains: key => classes.has(key), toggle: (key, on) => on ? classes.add(key) : classes.delete(key) },
		setAttribute: (key, value) => { attributes[key] = value; }, getAttribute: key => attributes[key] ?? null,
		removeAttribute: key => { delete attributes[key]; }, appendChild() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
}
function harness() {
	const elements = Object.fromEntries(['graph-title', 'combined-title', 'combined-x-label', 'combined-y-label', 'x-column-name', 'y-column-name', 'toggle-x-error', 'toggle-y-error', 'x-error-type', 'y-error-type', 'fit-method', 'advanced-fit-method', 'initial-A-gaussian', 'initial-mu', 'initial-sigma', 'initial-c-gaussian'].map(id => [id, element()]));
	elements['x-error-type'].value = elements['y-error-type'].value = 'absolute';
	elements['fit-method'].value = 'Linear';
	elements['advanced-fit-method'].value = 'Gaussian';
	for (const id of ['initial-A-gaussian', 'initial-mu', 'initial-sigma', 'initial-c-gaussian']) elements[id].value = '1';
	let rows = [];
	const table = element();
	table.querySelectorAll = selector => selector === 'tr' || selector === 'tbody tr' ? rows : [];
	elements['data-table'] = table;
	const saved = new Map();
	let nextTimer = 0;
	const timers = new Map();
	const context = { console, Blob, document: {
		getElementById: id => elements[id] || null,
		querySelector: selector => selector === '#data-table tbody' ? table : null,
		querySelectorAll: selector => rows.flatMap(row => row.querySelector(selector) || []),
		createElement: () => element(), createDocumentFragment: () => element(), addEventListener() {}
	}, setTimeout: callback => { timers.set(++nextTimer, callback); return nextTimer; }, clearTimeout: id => timers.delete(id),
		localStorage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) },
		updatePlot() {}, plotGraph() {}, safeTypeset() {}, alert: message => { context.alerts.push(message); }, alerts: [], showToast() {}, listeners: {}, addEventListener: (type, fn) => { (context.listeners[type] ||= []).push(fn); }, confirm: () => true
	};
	context.window = context;
	vm.createContext(context);
	const run = code => vm.runInContext(code, context);
	run(fs.readFileSync(path.join(sourceDir, 'vendor/math.min.js'), 'utf8'));
	for (const name of ['state', 'display', 'fit-core', 'curve-fitting', 'ui']) run(fs.readFileSync(path.join(sourceDir, `${name}.js`), 'utf8'));
	context.renderFittingResult = () => {};
	context.clearFittingResultDisplay = () => {};
	context.showToast = () => {};
	function setRows(data) {
		rows = data.map(values => {
			const fields = Object.fromEntries(['.x-input', '.y-input', '.x-error-input', '.y-error-input'].map((key, index) => [key, element(String(values[index] ?? ''))]));
			return { querySelector: key => fields[key] || null };
		});
	}
	return { context, run, setRows, elements, table, saved, timers, core: context.PanPhyFitCore };
}

const near = (actual, expected, tolerance = 1e-8) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(Math.abs(expected), 1e-30), `${actual} != ${expected}`);

test('strict numbers accept decimals/exponents and reject truncation, null and infinity', () => {
	const { context: c } = harness();
	for (const [input, output] of [['-1.25', -1.25], ['1e-5', 1e-5], ['.5', .5], ['+2.', 2]]) assert.equal(c.parseNumericInput(input), output);
	for (const input of ['', null, '1,234', '12kg', '1e', 'Infinity', '1e999', '0x10']) assert.ok(Number.isNaN(c.parseNumericInput(input)), input);
});
test('input events immediately preserve incomplete rows, invalid text and trailing zeros', () => {
	const { setRows, run, saved, context: c } = harness();
	setRows([['', '12'], ['1,234', '5'], ['1.00', '2.00', '0.010']]);
	run('debouncedUpdateData(); flushSaveState()');
	const state = JSON.parse(saved.get('panphyplotog-intro-state-v1'));
	assert.equal(state.datasetDraftRows[0][0].yValue, '12');
	assert.equal(state.datasetDraftRows[0][1].xValue, '1,234');
	assert.equal(state.datasetDraftRows[0][2].xErrorValue, '0.010');
	assert.equal(state.rawData[0].length, 1);
	assert.equal(state.rawData[0][0].x, 1);
	assert.equal(c.isDatasetEmpty(0), false);
});

test('new data marks existing fit stale without deleting its equation', () => {
	const h = harness(); h.setRows([['0','0'],['1','1']]); h.context.fitCurve();
	assert.equal(h.run('datasetFitResults[0].stale'), false);
	h.setRows([['0','0'],['1','10']]); h.context.updateData();
	assert.equal(h.run('datasetFitResults[0].stale'), true);
	assert.equal(h.run('datasetFitResults[0].equation'), 'y = 1x + 0');
});


test('linear fits and R squared are independent of small measurement units', () => {
	const { core } = harness();
	for (const scale of [1, 1e-9, 1e-100]) {
		const x = [0,scale,2*scale]; const y=[0,1,2];
		const fit=core.computeLinearFit(x,y); near(fit.slope,1/scale); near(fit.evaluate(scale),1);
		near(core.computeRSq(x,y,fit.evaluate),1);
	}
	assert.throws(()=>core.computeLinearFit([2,2],[1,2]), /distinct/);
	assert.equal(core.computeRSq([0,1], [0,1e-9], () => 0), -1);
});
test('small coefficients stay nonzero in basic equations and the numerical core', () => {
	const h=harness();h.setRows([['0','0'],['1','0.00001']]);h.context.fitCurve();
	assert.doesNotMatch(h.run('datasetFitResults[0].equation'), /0\.000x/);
	near(h.run('fittedCurves[0].y[1]'),1e-5);
	assert.match(h.core.buildGaussianEquation({A:1e-9,mu:0,sigma:1e-9,c:0}), /10\^\{-9\}/);
	assert.match(h.core.buildGaussianEquation({A:1,mu:-2.5,sigma:1,c:0}), /\(x \+ 2\.5\)\^2/);
	assert.ok(!h.core.buildFitDomainFromData([{x:0},{x:1e-15}],3).every(x=>x===0));
});
test('View Table rounds a value to the last place of its uncertainty', () => {
	const { context:c }=harness();
	const shown=(value,uncertainty)=>c.formatDataValue(value,uncertainty,'absolute',false);
	assert.equal(shown(.001234,'1e-5'),'0.00123');
	assert.equal(shown(12.7,'1'),'13');
	assert.equal(shown(-3.2,'1'),'-3');
	assert.equal(shown(12.74,'1.5'),'12.7');
	assert.equal(shown(1299,'100'),'1300');
	assert.equal(shown(1234,'125'),'1234');
	assert.equal(shown(.5,'0.10'),'0.50');
	assert.equal(shown(1.25,'0'),'1.25');
	assert.equal(c.formatUncertainty('1e-5','absolute'),'0.00001');
	assert.equal(c.countDecimalPlaces('1.20e-3'),5);
	assert.equal(c.countDecimalPlaces('1.20e2'),0);
	assert.doesNotThrow(()=>c.formatFixedPrecision(1e-150,155));
});



test('solver diagnostics distinguish convergence from an exhausted iteration budget', () => {
	const {core}=harness();const data=[{x:0,y:2},{x:1,y:2}];const residual=(p,data)=>data.map(row=>p[0]-row.y);const jac=()=>[[1],[1]];
	const exhausted=core.levenbergMarquardt(data,[0],residual,jac,{maxIterations:1});assert.equal(exhausted.converged,false);assert.equal(exhausted.reason,'iteration-limit');
	const solved=core.levenbergMarquardt(data,[0],residual,jac);near(solved.params[0],2);assert.equal(solved.converged,true);
	const gaussian=core.solveGaussian(Array.from({length:21},(_,i)=>({x:i/5-2,y:3*Math.exp(-((i/5-2)**2)/.5)+1})),{A:2,mu:.1,sigma:.7,c:.5});
	near(gaussian.params.A,3,1e-5);near(gaussian.params.sigma,.5,1e-5);assert.equal(gaussian.converged,true);
});

test('basic polynomial, exponential and power fits produce finite diagnostics on reference curves', () => {
	const cases = [
		['Polynomial-2', x => 2*x*x - 3*x + 4],
		['Polynomial-3', x => .5*x*x*x - 2*x + 1],
		['Exponential', x => 3*Math.exp(-.5*x)+2],
		['Power', x => 2*(x+1)**1.5+1]
	];
	for (const [method, f] of cases) {
		const h=harness();h.elements['fit-method'].value=method;
		h.setRows(Array.from({length:12},(_,i)=>[i/2,f(i/2)]));h.context.fitCurve();
		assert.deepEqual(h.context.alerts,[],method);
		assert.ok(Number(h.run('datasetFitResults[0].rSquared'))>.999,method);
		assert.equal(h.run('datasetFitResults[0].residuals.length'),12);
		assert.equal(h.run('datasetFitResults[0].choice.method'),method);
		assert.ok(h.run('fittedCurves[0].y.every(Number.isFinite)'),method);
	}
});
test('the general power law y = A(x - x0)^b + c converges and recovers its parameters', () => {
	const h=harness();
	const exact = h.core.solveShiftedPowerLaw(Array.from({length:12},(_,i)=>({x:i/2,y:2*(i/2+1)**1.5+1})));
	assert.equal(exact.converged,true);
	near(exact.params.A,2,1e-6);near(exact.params.b,1.5,1e-6);near(exact.params.x0,-1,1e-6);near(exact.params.c,1,1e-6);
	const inverse = h.core.solveShiftedPowerLaw([1,1.5,2,3,4,5,6].map(x=>({x,y:3*x**-2+.5})));
	near(inverse.params.b,-2,1e-6);near(inverse.params.c,.5,1e-6);
	// Pendulum periods, T = 2π√(L/g) with rounding: the old multi-guess search stalled here.
	h.elements['fit-method'].value='Power';
	h.setRows([[.2,.9067],[.3,1.1],[.4,1.27],[.5,1.42],[.6,1.55],[.7,1.68],[.8,1.797],[.9,1.9]]);h.context.fitCurve();
	assert.deepEqual(h.context.alerts,[]);
	assert.match(h.run('datasetFitResults[0].status'),/^Converged in \d+ iterations\.$/);
	assert.ok(Number(h.run('datasetFitResults[0].rSquared'))>.9999);
});
test('a power-law fit the data cannot pin down says why, not to try other initial parameters', () => {
	const h=harness();h.elements['fit-method'].value='Power';
	// A straight line, as T² against L for a pendulum is: A, x0 and c trade off along a flat valley.
	h.setRows([[1,3],[2,5],[3,7],[4,9],[5,11]]);h.context.fitCurve();
	assert.deepEqual(h.context.alerts,[]);
	const status=h.run('datasetFitResults[0].status');
	assert.doesNotMatch(status,/initial parameters/);
	assert.match(status,/not pinned down by this data/);
	assert.ok(Number(h.run('datasetFitResults[0].rSquared'))>.9999);
});
test('sinusoidal and custom solvers preserve convergence metadata', () => {
	const h=harness();
	const sinusoidal = h.core.solveSinusoidal(Array.from({length:41},(_,i)=>({x:i/10,y:2*Math.sin(3*i/10-.2)+1})),{A:1.8,b:0,k:3,phi:0,c:1});
	near(sinusoidal.params.k,3,1e-6);near(sinusoidal.params.A,2,1e-6);assert.equal(sinusoidal.converged,true);
	const result=h.run(`(() => {
		const expr=math.compile('A*x+c');
		const points=Array.from({length:8},(_,x)=>({x,y:0.00001*x+0.000002}));
		return PanPhyFitCore.solveCustomMultiStart(points,[[0,0]],PanPhyFitCore.buildCustomResidualFn(expr,['A','c']),PanPhyFitCore.buildCustomJacobianFn(expr,['A','c']));
	})()`);
	near(result.params[0],1e-5,1e-6);near(result.params[1],2e-6,1e-6);assert.equal(result.converged,true);
});
test('draft values are safely escaped when restored into table markup', () => {
	const {context:c}=harness();
	const html=c.buildDataRowHtml({xValue:'"><img src=x onerror=alert(1)>'});
	assert.ok(!html.includes('<img'));
	assert.ok(html.includes('&quot;&gt;&lt;img'));
});
test('partially rendered tables cannot overwrite complete saved data', () => {
	const h=harness();h.setRows([['1','2']]);
	h.run('rawData[0]=Array.from({length:1000},(_,x)=>({x,y:x*2}))');
	h.table.setAttribute('aria-busy','true');h.context.updateData();
	assert.equal(h.run('rawData[0].length'),1000);
});

test('CSV download keeps readings and uncertainties as they were typed', async () => {
	const h=harness();h.setRows([['0.001234','2','1e-5','']]);
	h.elements['x-column-name'].value='Time';h.elements['y-column-name'].value='Distance';h.elements['toggle-x-error'].checked=true;
	let csv='';h.context.saveBlobWithFallback=async blob=>{csv=await blob.text();};
	await h.context.exportCSV('check');
	assert.equal(csv,'Time,Distance,delta Time\n0.001234,2,1e-5\n');
});
test('CSV import takes uncertainties only from named columns and reports the rest', () => {
	const h=harness();const detect=(headers)=>{const r=h.context.detectCsvErrorColumns(headers,headers[0],headers[1]);return [r.xErrorIndex,r.yErrorIndex,r.xErrorType,r.yErrorType,r.ignoredIndices.join()];};
	// Repeat readings are never uncertainties.
	assert.deepEqual(detect(['L','T1','T2','T3']),[null,null,'absolute','absolute','2,3']);
	assert.deepEqual(detect(['L squared','T','T mean']),[null,null,'absolute','absolute','2']);
	// PanPhyPlotOG's own export headers, including labels where one contains the other.
	assert.deepEqual(detect(['Time','Distance','delta Time','delta Distance (%)']),[2,3,'absolute','percentage','']);
	assert.deepEqual(detect(['t','t^2','delta t^2']),[null,2,'absolute','absolute','']);
	assert.deepEqual(detect(['Length (m)','Period (s)','delta Length (m) (%)']),[2,null,'percentage','absolute','']);
	// Hand-written uncertainty headers still match.
	assert.deepEqual(detect(['V','I','ΔI','uncertainty in V']),[3,2,'absolute','absolute','']);
	assert.deepEqual(detect(['x','y','dy','notes']),[null,2,'absolute','absolute','3']);
	for (const name of ['renderLatex','toggleErrorColumn','updateData','setInitialParameters','updateGraphTitle']) h.context[name]=()=>{};
	const csv=h.context.alerts;h.context.alerts.length=0;
	h.context.parseCSV('L,T1,T2,T3\n0.1,0.63,0.64,0.62\n');
	assert.equal(h.elements['toggle-x-error'].checked,false);assert.equal(h.elements['toggle-y-error'].checked,false);
	assert.equal(csv.length,1);assert.match(csv[0],/"T2", "T3"/);
	h.context.alerts.length=0;h.context.parseCSV('Time,Distance,delta Time\n1,2,0.1\n');
	assert.equal(h.elements['toggle-x-error'].checked,true);assert.equal(h.context.alerts.length,0);
});
test('plain formatted table preserves a pipe inside a heading', () => {
	const h=harness();h.context.formatLabelForLatex=value=>value;h.setRows([['1','6']]);
	h.elements['x-column-name'].value='x | 1/x';h.elements['y-column-name'].value='y';
	const markdown=h.context.exportPlainText();
	assert.equal(h.context.parseMarkdownTableLine(markdown.split('\n')[0]).length,2);
	assert.equal(h.context.parseMarkdownTableLine(markdown.split('\n')[0])[0],'x | 1/x');
});


test('a save from another tab pauses autosave until this tab keeps its version', () => {
	const h = harness(); h.setRows([['1', '2']]);
	h.run('debouncedUpdateData(); flushSaveState()');
	const ownSave = h.saved.get('panphyplotog-intro-state-v1');
	let banners = 0;
	h.context.onWorkspaceChangedElsewhere = () => { banners++; };
	const storage = event => h.context.listeners.storage.forEach(fn => fn(event));
	storage({ key: 'panphyplotog-intro-state-v1', newValue: ownSave });
	storage({ key: 'panphyplot-theme', newValue: 'dark' });
	assert.equal(banners, 0);
	h.saved.set('panphyplotog-intro-state-v1', 'other tab');
	storage({ key: 'panphyplotog-intro-state-v1', newValue: 'other tab' });
	assert.equal(banners, 1);
	h.setRows([['1', '2'], ['3', '4']]);
	h.run('debouncedUpdateData(); flushSaveState()');
	assert.equal(h.saved.get('panphyplotog-intro-state-v1'), 'other tab');
	h.run('resolveTabConflict(true)');
	assert.equal(JSON.parse(h.saved.get('panphyplotog-intro-state-v1')).rawData[0].length, 2);
});
test('the tour ignores saves from other tabs', () => {
	const h = harness();
	let banners = 0;
	h.context.onWorkspaceChangedElsewhere = () => { banners++; };
	h.run('persistenceDisabled = true');
	h.context.listeners.storage.forEach(fn => fn({ key: 'panphyplotog-intro-state-v1', newValue: 'other tab' }));
	assert.equal(banners, 0);
});

test('intro migration copies only the active dataset while preserving every original save', () => {
    const h=harness();
    const original={schemaVersion:3,activeSet:1,rawData:[[{x:1,y:2}],[{x:3,y:4}],[{x:5,y:6}]],
        datasetHeaders:{1:{x:'Time / s',y:'Distance / m'}},datasetToggles:{1:{x:true,y:false}},
        datasetErrorTypes:{1:{x:'percentage',y:'absolute'}},
        datasetDraftRows:{1:[{xValue:'3.00',yValue:'4.0',xErrorValue:'2',yErrorValue:''},{xValue:'1e',yValue:'',xErrorValue:'',yErrorValue:''}]},
        datasetTitles:{1:{text:'Trial B',automatic:false}},
        datasetFitResults:{1:{equation:'y = 2x',choice:{kind:'basic',method:'Linear'},rSquared:'1',residuals:[]}},
        fittedCurves:{1:{x:[0,3],y:[0,6]}}};
    const source=JSON.stringify(original);
    h.saved.set('panphyplot-state-v2',source);
    h.saved.set('panphyplot-state-v1','older original');
    h.saved.set('panphyplot-neo-state-v1','full app');
    const copied=h.context.loadState();
    assert.equal(copied.rawData.length,1);assert.equal(copied.activeSet,0);
    assert.equal(copied.rawData[0][0].x,3);
    assert.equal(copied.datasetDraftRows[0][0].xValue,'3.00');
    assert.equal(copied.datasetDraftRows[0][1].xValue,'1e');
    assert.equal(copied.datasetHeaders[0].x,'Time / s');
    assert.equal(copied.datasetErrorTypes[0].x,'percentage');
    assert.equal(copied.datasetTitles[0].text,'Trial B');
    assert.equal(copied.datasetFitResults[0].equation,'y = 2x');
    h.setRows([['10','20']]);h.run('updateData(); flushSaveState()');
    assert.equal(JSON.parse(h.saved.get('panphyplotog-intro-state-v1')).rawData.length,1);
    assert.equal(h.saved.get('panphyplot-state-v2'),source);
    assert.equal(h.saved.get('panphyplot-state-v1'),'older original');
    assert.equal(h.saved.get('panphyplot-neo-state-v1'),'full app');
    assert.equal(h.context.loadState().rawData[0][0].x,10);
});

test('unsupported old fit types remain in original storage rather than appearing in the intro', () => {
    const h=harness();
    for(const kind of ['advanced','custom']) {
        const original={rawData:[[{x:1,y:2}]],datasetFitResults:{0:{equation:'old fit',choice:{kind}}},fittedCurves:{0:{x:[1,2],y:[2,4]}}};
        const source=JSON.stringify(original);h.saved.set('panphyplot-state-v2',source);
        const copied=h.context.loadState();
        assert.equal(Object.keys(copied.fittedCurves).length,0);
        assert.equal(Object.keys(copied.datasetFitResults).length,0);
        assert.equal(copied.rawData[0][0].y,2);
        assert.equal(h.saved.get('panphyplot-state-v2'),source);
    }
});

test('labels and table cells are literal text while basic-fit notation remains readable', () => {
    const {context:c}=harness();
    assert.equal(c.processLabel('$x^2$'),'$x^2$');
    assert.equal(c.processLabel('<img src=x>'),'&lt;img src=x&gt;');
    assert.equal(c.formatEquationText('y = 2\\times 10^{-9}x^{2}'),'y = 2× 10⁻⁹x²');
    const clean=c.buildCleanTableFromMarkdown('| $x^2$ | <img src=x> |\n|---|---|\n| 1 | 2 |\n');
    assert.match(clean.html,/\$x\^2\$/);
    assert.doesNotMatch(clean.html,/<img/);
    assert.match(clean.text,/<img src=x>/);
});

test('changes to original/full-app storage do not pause the intro autosave', () => {
    const h=harness();let notices=0;h.context.onWorkspaceChangedElsewhere=()=>notices++;
    for(const key of ['panphyplot-state-v2','panphyplot-neo-state-v1']) h.context.listeners.storage.forEach(fn=>fn({key,newValue:'changed'}));
    assert.equal(notices,0);
    h.setRows([['1','2']]);h.run('updateData(); flushSaveState()');
    assert.equal(JSON.parse(h.saved.get('panphyplotog-intro-state-v1')).rawData[0][0].y,2);
});

test('a polynomial needs enough different x values, and writes its shift with one sign', () => {
	const h=harness();h.elements['fit-method'].value='Polynomial-2';
	h.setRows([['1','1'],['2','4'],['2','4.1']]);h.context.fitCurve();
	assert.match(h.context.alerts[0],/3 different x values/);
	h.setRows([['-2000.004','1'],['-2000.003','4'],['-2000.002','9'],['-2000.001','15']]);h.context.fitCurve();
	assert.match(h.run('datasetFitResults[0].equation'),/x \+ 2000\.0025/);
});
test('a polynomial is written in x, and in a shifted variable only where x would not reproduce it', () => {
	const h=harness();h.elements['fit-method'].value='Polynomial-2';
	const equation=points=>{h.setRows(points.map(([x,y])=>[x,y]));h.run('updateData();fitCurve()');return h.run('datasetFitResults[0].equation');};
	assert.equal(equation([1,2,3,4,5,6].map(x=>[x,4.9*x*x+2*x+1])),'y = 4.9x² + 2x + 1');
	assert.equal(equation([1,2,3,4,5,6].map(x=>[x,x*x-2*x])),'y = 1x² - 2x');
	assert.match(equation([1,2,3,4,5,6].map(x=>[x*1e-3+2000,x*x+(x===3?.1:0)])),/u = \(x - 2000\.0035\)/);
});
test('exact readings give an RMSE of zero and a confirmed fit', () => {
	const h=harness();h.setRows([.1,.2,.3,.4,.5,.6].map(x=>[x,+(3e-7*x).toPrecision(12)]));h.run('updateData();fitCurve()');
	assert.equal(h.run('datasetFitResults[0].rmse'),0);
	// Readings typed to six figures from a curve: rounding hides the last improvement, not the fit.
	for(const [method,f] of [['Exponential',x=>3*Math.exp(-.4*x)+1],['Power',x=>3*(x+1)**1.5-2]]) {
		h.elements['fit-method'].value=method;h.setRows([1,2,3,4,5,6,7,8].map(x=>[x,+f(x).toPrecision(6)]));h.run('updateData();fitCurve()');
		assert.match(h.run('datasetFitResults[0].status'),/^Converged/,method);
	}
});
test('a CSV file that cannot be used leaves the fitted line in place', async () => {
	const h=harness();h.setRows([[1,2],[2,4],[3,6]]);h.run('updateData();fitCurve()');
	h.context.FileReader=class{readAsText(file){this.onload({target:{result:file}});}};
	h.context.handleCSVUpload({target:{files:['only one row'],value:''}});
	assert.equal(h.context.alerts.length,1);
	assert.equal(h.run('Boolean(fittedCurves[0] && datasetFitResults[0])'),true);
});
