// PanPhyPlot column model: sheets of columns with Origin-style roles.
// Pure functions only, so the same file runs in the browser and in node tests.
(function(root) {
	const ROLES = ['X', 'Y', 'xErr', 'yErr', 'none'];
	const ERROR_TYPES = ['absolute', 'percentage'];
	const DEFAULT_ROWS = 10;
	// A sheet draws a scatter graph from column roles, or a bar chart with one bar per column.
	const CHART_TYPES = ['scatter', 'bar'];
	// A bar sheet starts with room for three repeat readings.
	const BAR_START_ROWS = 3;
	// The All sheets bar chart groups its bars by column name or by sheet.
	const GROUP_MODES = ['columns', 'sheets'];
	// Column widths in pixels; null means the default width.
	const COLUMN_WIDTH_MIN = 72;
	const COLUMN_WIDTH_MAX = 420;
	// Decimal places of the displayed fitted equation.
	const EQUATION_DECIMALS_DEFAULT = 2;
	const EQUATION_DECIMALS_MAX = 8;
	const NAME_MAX_LENGTH = 40;
	const SHEET_NAME_MAX_LENGTH = 20;
	const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

	// A true minus sign, as web pages and this app's own superscripts use, counts as a hyphen.
	function parseNumber(value) {
		const text = String(value ?? '').trim().replace(/\u2212/g, '-');
		if (!NUMBER_PATTERN.test(text)) return NaN;
		const number = Number(text);
		return Number.isFinite(number) ? number : NaN;
	}

	function isBlank(value) {
		return String(value ?? '').trim() === '';
	}

	function columnLetter(index) {
		let letters = '';
		let n = index + 1;
		while (n > 0) {
			const remainder = (n - 1) % 26;
			letters = String.fromCharCode(65 + remainder) + letters;
			n = Math.floor((n - 1) / 26);
		}
		return letters;
	}

	// A deliberately small TeX grammar: symbols, not arbitrary expressions or macros.
	function isFitSymbol(value) {
		if (typeof value !== 'string' || value.length > 64) return false;
		const greek = '\\\\(?:alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|pi|varpi|rho|varrho|sigma|varsigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)';
		const base = `(?:[a-zA-Z]|${greek})`;
		const index = '(?:[a-zA-Z0-9]|\\{(?:[a-zA-Z0-9]+|\\\\mathrm\\{[a-zA-Z0-9]+\\})\\})';
		return new RegExp(`^(?:\\\\Delta\\s*)?${base}(?:_${index}(?:\\^${index})?|\\^${index}(?:_${index})?)?$`).test(value.trim());
	}

	function getFitSymbol(column, fallback) {
		if (column?.fitSymbol && isFitSymbol(column.fitSymbol)) return column.fitSymbol;
		const name = String(column?.name || '').trim();
		return /^[a-zA-Z]$/.test(name) ? name : fallback;
	}

	function formatFitSymbols(equation, horizontal, vertical) {
		// Replace once: inserted symbols must never be visited by a second replacement.
		// Commands such as \\exp, \\xi and \\times, and text labels, stay intact.
		return equation.replace(/\\(?:text|mathrm|operatorname)\{[^{}]*\}|\\[a-zA-Z]+|[xy]/g, (token, offset) => {
			if (token === 'y' && offset === 0) return vertical === 'y' ? 'y' : `{${vertical}}`;
			if (token === 'x') return horizontal === 'x' ? 'x' : horizontal.includes('^') ? `\\left(${horizontal}\\right)` : `{${horizontal}}`;
			return token;
		});
	}

	// Graph styles. A color is the name of a swatch, never a hex value: plot.js holds each swatch's
	// light, dark and print colors, so a choice stays readable in both themes and in a download.
	// An empty value means automatic. The first AUTO_COLOR_COUNT swatches are the automatic palette.
	const STYLE_COLORS = ['blue', 'red', 'green', 'orange', 'purple', 'teal', 'brown', 'pink', 'gray'];
	const AUTO_COLOR_COUNT = 6;
	const STYLE_SYMBOLS = ['circle', 'square', 'diamond', 'triangle-up', 'triangle-down', 'star', 'cross'];

	function normalizeStyle(saved) {
		return {
			color: STYLE_COLORS.includes(saved?.color) ? saved.color : '',
			symbol: STYLE_SYMBOLS.includes(saved?.symbol) ? saved.symbol : '',
			fitColor: STYLE_COLORS.includes(saved?.fitColor) ? saved.fitColor : ''
		};
	}

	function hasStyle(column) {
		const style = column?.style;
		return !!(style && (style.color || style.symbol || style.fitColor));
	}

	// The color of each column, in order, from `palette`. A chosen color is kept; the others take
	// the palette in order, leaving out the colors already chosen, so that choosing one color
	// never leaves it the same as an automatic neighbor.
	function shareColors(columns, palette) {
		const chosen = new Set(columns.map(column => column.style?.color).filter(Boolean));
		const free = palette.filter(color => !chosen.has(color));
		const pool = free.length ? free : palette;
		let next = 0;
		return columns.map((column) => {
			const color = column.style?.color;
			return color ? { color, custom: true } : { color: pool[next++ % pool.length], custom: false };
		});
	}

	// The points color of each plotted Y column, in order: its chosen color, or the automatic palette.
	function assignSeriesColors(columns) {
		return shareColors(columns, STYLE_COLORS.slice(0, AUTO_COLOR_COUNT));
	}

	// The color of each bar of a bar sheet, in column order. Bars share the first color unless
	// the sheet colors every bar differently, from every swatch; a bar's own chosen color always wins.
	function assignBarColors(sheet) {
		if (sheet.variedBars) return shareColors(sheet.columns, STYLE_COLORS);
		return sheet.columns.map((column) => {
			const color = column.style?.color;
			return color ? { color, custom: true } : { color: STYLE_COLORS[0], custom: false };
		});
	}

	function createColumn(id, options = {}, rowCount = DEFAULT_ROWS) {
		const cells = Array.isArray(options.cells) ? options.cells.map(cell => String(cell ?? '')) : [];
		while (cells.length < rowCount) cells.push('');
		return {
			id,
			name: typeof options.name === 'string' ? options.name.slice(0, NAME_MAX_LENGTH) : '',
			unit: typeof options.unit === 'string' ? options.unit.slice(0, NAME_MAX_LENGTH) : '',
			fitSymbol: isFitSymbol(options.fitSymbol) ? options.fitSymbol.trim() : '',
			role: ROLES.includes(options.role) ? options.role : 'Y',
			errorType: ERROR_TYPES.includes(options.errorType) ? options.errorType : 'absolute',
			width: Number.isFinite(options.width) ? Math.round(Math.min(Math.max(options.width, COLUMN_WIDTH_MIN), COLUMN_WIDTH_MAX)) : null,
			formula: typeof options.formula === 'string' ? options.formula : '',
			propagateFrom: typeof options.propagateFrom === 'string' ? options.propagateFrom : '',
			style: normalizeStyle(options.style),
			cells
		};
	}

	function createSheet(ids, name) {
		const rowCount = DEFAULT_ROWS;
		return {
			id: ids.next('s'),
			name: typeof name === 'string' ? name.slice(0, SHEET_NAME_MAX_LENGTH) : '',
			rowCount,
			columns: [
				createColumn(ids.next('c'), { name: 'x', role: 'X' }, rowCount),
				createColumn(ids.next('c'), { name: 'y', role: 'Y' }, rowCount)
			],
			title: { text: '', automatic: true },
			fitSeries: null,
			graphView: {},
			axisLabels: {},
			hiddenSeries: [],
			chartType: 'scatter',
			valueAxis: { name: '', unit: '' },
			categoryTitle: '',
			errorBars: false,
			variedBars: false
		};
	}

	// Ids are generated from a counter kept in the saved state so they never repeat.
	function createIdSource(state) {
		return {
			next(prefix) {
				state.nextId = (Number.isInteger(state.nextId) ? state.nextId : 1) + 1;
				return `${prefix}${state.nextId}`;
			}
		};
	}

	function createState() {
		const state = { version: 1, nextId: 0, activeSheet: 0, latexMode: false, equationDecimals: EQUATION_DECIMALS_DEFAULT, combinedGroupBy: 'columns', sheets: [], fits: {}, curves: {}, customFits: {}, extents: {} };
		state.sheets.push(createSheet(createIdSource(state), ''));
		return state;
	}

	function getColumnLabel(sheet, column) {
		const name = String(column.name || '').trim();
		return name || columnLetter(sheet.columns.indexOf(column));
	}

	// Origin's pairing rule: a Y column plots against the nearest X column to its left;
	// a yErr column belongs to the nearest Y to its left, an xErr column to the nearest X.
	function getSeries(sheet) {
		const series = [];
		let currentX = null;
		let currentXErr = null;
		let currentY = null;
		const yErrFor = new Map();
		sheet.columns.forEach((column) => {
			if (column.role === 'X') {
				currentX = column;
				currentXErr = null;
				currentY = null;
			} else if (column.role === 'xErr') {
				if (currentX && !currentXErr) {
					currentXErr = column;
					series.filter(entry => entry.xCol === currentX).forEach(entry => { entry.xErrCol = column; });
				}
			} else if (column.role === 'Y') {
				currentY = column;
				series.push({ id: column.id, yCol: column, xCol: currentX, xErrCol: currentX ? currentXErr : null, yErrCol: null });
			} else if (column.role === 'yErr') {
				if (currentY && !yErrFor.has(currentY.id)) {
					yErrFor.set(currentY.id, column);
					series.find(entry => entry.yCol === currentY).yErrCol = column;
				}
			}
		});
		return series;
	}

	function findSeries(sheet, seriesId) {
		return getSeries(sheet).find(entry => entry.id === seriesId) || null;
	}

	function toAbsoluteError(raw, value, errorType) {
		const error = parseNumber(raw);
		if (!Number.isFinite(error) || error < 0) return 0;
		if (errorType === 'percentage') return error > 0 ? Math.abs(value) * error / 100 : 0;
		return error;
	}

	// Rows where both x and y are numbers; blank or invalid rows are skipped.
	function getSeriesPoints(sheet, series) {
		if (!series || !series.xCol) return [];
		const points = [];
		for (let row = 0; row < sheet.rowCount; row++) {
			const x = parseNumber(series.xCol.cells[row]);
			const y = parseNumber(series.yCol.cells[row]);
			if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
			points.push({
				row,
				x,
				y,
				xError: series.xErrCol ? toAbsoluteError(series.xErrCol.cells[row], x, series.xErrCol.errorType) : 0,
				yError: series.yErrCol ? toAbsoluteError(series.yErrCol.cells[row], y, series.yErrCol.errorType) : 0
			});
		}
		return points;
	}

	function isPercentageColumn(column) {
		return (column.role === 'xErr' || column.role === 'yErr') && column.errorType === 'percentage';
	}

	function isCellInvalid(column, value) {
		if (isBlank(value)) return false;
		const number = parseNumber(value);
		if (!Number.isFinite(number)) return true;
		if (column.role === 'xErr' || column.role === 'yErr') {
			return column.errorType === 'percentage' ? number <= 0 : number < 0;
		}
		return false;
	}

	// LaTeX \mathrm drops spaces, so "m s^{-1}" would read as per millisecond; keep them as thin spaces.
	// A bare % would start a TeX comment and take the rest of the label with it.
	function formatUnitForLatex(unit) {
		return String(unit).trim().replace(/\s+/g, '\\,').replace(/\\?%/g, '\\%');
	}

	function formatAxisLabel(name, unit, latex = false) {
		const cleanName = String(name || '').trim();
		const cleanUnit = String(unit || '').trim();
		if (!latex) return cleanUnit ? `${cleanName} / ${cleanUnit}` : cleanName;
		return cleanUnit ? `${cleanName}\\ /\\ \\mathrm{${formatUnitForLatex(cleanUnit)}}` : cleanName;
	}

	/* ---------- Bar charts ---------- */

	function isBarSheet(sheet) {
		return sheet?.chartType === 'bar';
	}

	function isDefaultColumns(sheet, names) {
		return sheet.columns.length === 2 && sheet.columns[0].role === 'X' && sheet.columns[1].role === 'Y'
			&& sheet.columns.every((column, index) => column.name === names[index] && !column.unit && !column.formula);
	}

	// The app switches a sheet in place only while its cells are empty (ui.js); a sheet with data
	// keeps its kind, and copySheetAs makes the other kind on a new sheet.
	// A bar sheet drops its blank rows at the end, down to three; an untouched new sheet swaps
	// its x and y headings for unnamed bars, and back.
	function setChartType(sheet, type) {
		const next = CHART_TYPES.includes(type) ? type : 'scatter';
		if ((sheet.chartType || 'scatter') === next) return false;
		const empty = isSheetEmpty(sheet);
		sheet.chartType = next;
		sheet.graphView = {};
		if (next === 'bar') {
			if (empty && isDefaultColumns(sheet, ['x', 'y'])) sheet.columns.forEach((column) => { column.name = ''; });
			let last = -1;
			sheet.columns.forEach((column) => {
				column.cells.forEach((value, row) => { if (!isBlank(value) && row > last) last = row; });
			});
			setRowCount(sheet, Math.max(BAR_START_ROWS, last + 1));
		} else {
			if (empty && isDefaultColumns(sheet, ['', ''])) {
				sheet.columns[0].name = 'x';
				sheet.columns[1].name = 'y';
			}
			// Back as a scatter sheet, it has at least a new sheet's rows again.
			setRowCount(sheet, Math.max(sheet.rowCount, DEFAULT_ROWS));
		}
		return true;
	}

	// A new sheet of the other kind holding this sheet's column names and cell values. Formulas
	// become their values, and units, roles, uncertainty pairings and fits stay behind: a scatter
	// copy reads the first column as X and the others as Y.
	function copySheetAs(sheet, ids, type, name) {
		const copy = createSheet(ids, name);
		copy.chartType = CHART_TYPES.includes(type) ? type : 'scatter';
		let last = -1;
		sheet.columns.forEach((column) => {
			column.cells.forEach((value, row) => { if (!isBlank(value) && row > last) last = row; });
		});
		const rowCount = Math.max(isBarSheet(copy) ? BAR_START_ROWS : DEFAULT_ROWS, last + 1);
		copy.columns = sheet.columns.map((column, index) => createColumn(ids.next('c'), {
			name: column.name,
			role: index === 0 ? 'X' : 'Y',
			cells: column.cells.slice(0, rowCount)
		}, rowCount));
		setRowCount(copy, rowCount);
		return copy;
	}

	// One bar per column, in column order. Its height is the mean of the column's numbers; blank
	// and invalid cells are left out, as mean() leaves them out of a formula. With two or more
	// readings the uncertainty is half the spread between the largest and the smallest.
	function getBars(sheet) {
		return sheet.columns.map((column) => {
			const values = [];
			let min = Infinity;
			let max = -Infinity;
			for (let row = 0; row < sheet.rowCount; row++) {
				const number = parseNumber(column.cells[row]);
				if (!Number.isFinite(number)) continue;
				values.push(number);
				min = Math.min(min, number);
				max = Math.max(max, number);
			}
			const count = values.length;
			return {
				id: column.id,
				column,
				label: getColumnLabel(sheet, column),
				count,
				mean: count ? values.reduce((sum, value) => sum + value, 0) / count : null,
				uncertainty: count > 1 ? (max - min) / 2 : null
			};
		});
	}

	function hasBars(sheet) {
		return getBars(sheet).some(bar => bar.mean !== null);
	}

	// What All sheets can draw: 'scatter' or 'bar' when every sheet with data is of that kind,
	// 'mixed' otherwise. Sheets without data do not count, so a spare blank sheet never blocks it.
	function getCombinedMode(sheets) {
		const withData = sheets.filter(sheet => !isSheetEmpty(sheet));
		const kinds = new Set((withData.length ? withData : sheets).map(sheet => (isBarSheet(sheet) ? 'bar' : 'scatter')));
		return kinds.size > 1 ? 'mixed' : (kinds.values().next().value || 'scatter');
	}

	// Bars of the same name belong together across sheets. Names match without regard to case or
	// outer spaces; a repeated name within one sheet matches by its order of appearance.
	function barMatchKeys(sheet) {
		const seen = new Map();
		return getBars(sheet).map((bar) => {
			const base = bar.label.trim().toLowerCase();
			const turn = (seen.get(base) || 0) + 1;
			seen.set(base, turn);
			return { bar, key: turn > 1 ? `${base}\u0000${turn}` : base };
		});
	}

	// The All sheets bar chart as a grid: columns[i] and sheets[j] name the two directions, and
	// cells[j][i] holds sheet j's bar for column i, or null where that sheet has no such bar.
	// The first sheet sets the column order; names found only in later sheets follow.
	function getCombinedBars(sheets) {
		const columns = [];
		const index = new Map();
		const rows = sheets.filter(sheet => isBarSheet(sheet) && hasBars(sheet)).map((sheet) => {
			const bars = new Map();
			barMatchKeys(sheet).forEach(({ bar, key }) => {
				if (bar.mean === null) return;
				if (!index.has(key)) {
					index.set(key, columns.length);
					columns.push({ key, label: bar.label });
				}
				bars.set(key, bar);
			});
			return { sheet, bars };
		});
		return {
			columns,
			sheets: rows.map(row => row.sheet),
			cells: rows.map(row => columns.map(column => row.bars.get(column.key) || null))
		};
	}

	// Empties every cell but keeps the columns: names, units, roles and formulas.
	function clearSheetData(sheet) {
		sheet.columns.forEach((column) => { column.cells = column.cells.map(() => ''); });
		setRowCount(sheet, isBarSheet(sheet) ? BAR_START_ROWS : DEFAULT_ROWS);
		sheet.graphView = {};
	}

	// Back to a new sheet: two columns, x (X) and y (Y), and no name. Only the sheet's id is kept,
	// and a bar sheet stays a bar sheet: two unnamed bars and three rows.
	function resetSheet(sheet, ids) {
		const fresh = createSheet(ids, '');
		if (isBarSheet(sheet)) setChartType(fresh, 'bar');
		sheet.chartType = fresh.chartType;
		sheet.valueAxis = fresh.valueAxis;
		sheet.categoryTitle = fresh.categoryTitle;
		sheet.errorBars = fresh.errorBars;
		sheet.variedBars = fresh.variedBars;
		sheet.name = fresh.name;
		sheet.rowCount = fresh.rowCount;
		sheet.columns = fresh.columns;
		sheet.title = fresh.title;
		sheet.fitSeries = null;
		sheet.hiddenSeries = [];
		sheet.graphView = fresh.graphView;
		sheet.axisLabels = fresh.axisLabels;
		return sheet;
	}

	function isSheetEmpty(sheet) {
		return sheet.columns.every(column => column.cells.every(isBlank));
	}

	function setRowCount(sheet, rowCount) {
		sheet.rowCount = Math.max(1, rowCount);
		sheet.columns.forEach((column) => {
			while (column.cells.length < sheet.rowCount) column.cells.push('');
			column.cells.length = sheet.rowCount;
		});
	}

	function insertRow(sheet, index) {
		const at = Math.min(Math.max(index, 0), sheet.rowCount);
		sheet.columns.forEach(column => column.cells.splice(at, 0, ''));
		sheet.rowCount += 1;
	}

	function removeRow(sheet, index) {
		if (index < 0 || index >= sheet.rowCount) return;
		if (sheet.rowCount === 1) {
			sheet.columns.forEach((column) => { column.cells[0] = ''; });
			return;
		}
		sheet.columns.forEach(column => column.cells.splice(index, 1));
		sheet.rowCount -= 1;
	}

	function insertColumn(sheet, index, column) {
		const at = Math.min(Math.max(index, 0), sheet.columns.length);
		setRowCount({ rowCount: sheet.rowCount, columns: [column] }, sheet.rowCount);
		sheet.columns.splice(at, 0, column);
		return column;
	}

	function removeColumn(sheet, columnId) {
		const index = sheet.columns.findIndex(column => column.id === columnId);
		if (index < 0) return null;
		return sheet.columns.splice(index, 1)[0];
	}

	function moveColumn(sheet, columnId, offset) {
		const index = sheet.columns.findIndex(column => column.id === columnId);
		const target = index + offset;
		if (index < 0 || target < 0 || target >= sheet.columns.length) return false;
		const [column] = sheet.columns.splice(index, 1);
		sheet.columns.splice(target, 0, column);
		return true;
	}

	// Moves a column so that it ends up at index (0 = first), as a drag and drop does.
	function moveColumnTo(sheet, columnId, index) {
		const from = sheet.columns.findIndex(column => column.id === columnId);
		const to = Math.min(Math.max(index, 0), sheet.columns.length - 1);
		if (from < 0 || from === to) return false;
		const [column] = sheet.columns.splice(from, 1);
		sheet.columns.splice(to, 0, column);
		return true;
	}

	// A rectangle of cells, rows r0..r1 and columns c0..c1 inclusive, in either order.
	function normalizeRange(range) {
		return {
			r0: Math.min(range.r0, range.r1), r1: Math.max(range.r0, range.r1),
			c0: Math.min(range.c0, range.c1), c1: Math.max(range.c0, range.c1)
		};
	}

	// Tab-separated rows, as spreadsheets copy and paste them.
	function getRangeText(sheet, range) {
		const { r0, r1, c0, c1 } = normalizeRange(range);
		const lines = [];
		for (let row = r0; row <= r1; row++) {
			const cells = [];
			for (let col = c0; col <= c1; col++) cells.push(sheet.columns[col] ? String(sheet.columns[col].cells[row] ?? '') : '');
			lines.push(cells.join('\t'));
		}
		return lines.join('\n');
	}

	// Sets every cell of a range to one value, skipping calculated columns. Returns how many it set.
	function fillRange(sheet, range, value) {
		const { r0, r1, c0, c1 } = normalizeRange(range);
		let count = 0;
		for (let col = c0; col <= c1; col++) {
			const column = sheet.columns[col];
			if (!column || isComputedColumn(column)) continue;
			for (let row = r0; row <= r1 && row < sheet.rowCount; row++) {
				column.cells[row] = value;
				count++;
			}
		}
		return count;
	}

	// The character that separates cells: a tab, else a semicolon, else a comma, whichever most of
	// the first lines contain. Commas come last because they may be decimal commas (0,5;1,2).
	function detectDelimiter(text) {
		const sample = text.replace(/"(?:[^"]|"")*"/g, '').split('\n').filter(line => line.trim() !== '').slice(0, 20);
		return ['\t', ';'].find(delimiter => sample.filter(line => line.includes(delimiter)).length * 2 > sample.length)
			|| (text.includes('\t') && !text.includes(',') ? '\t' : ',');
	}

	// Rows of trimmed cells. A quote opens a quoted cell only at its start, so 5" stays as typed; a
	// quote that is never closed is ordinary text.
	function splitDelimited(source, delimiter, quotes = true) {
		const rows = [];
		let row = [];
		let cell = '';
		let quoted = false;
		for (let i = 0; i < source.length; i++) {
			const ch = source[i];
			if (quoted) {
				if (ch === '"' && source[i + 1] === '"') { cell += '"'; i++; }
				else if (ch === '"') quoted = false;
				else cell += ch;
			} else if (quotes && ch === '"' && cell.trim() === '') {
				quoted = true;
				cell = '';
			} else if (ch === delimiter) {
				row.push(cell.trim());
				cell = '';
			} else if (ch === '\n') {
				row.push(cell.trim());
				rows.push(row);
				row = [];
				cell = '';
			} else {
				cell += ch;
			}
		}
		if (quoted) return splitDelimited(source, delimiter, false);
		if (cell !== '' || row.length) {
			row.push(cell.trim());
			rows.push(row);
		}
		return rows;
	}

	const DECIMAL_COMMA = /^[+\-\u2212]?\d*,\d+(?:[eE][+\-\u2212]?\d+)?$/;

	// Decimal commas (0,5) become points where the commas can mean nothing else: the cells are not
	// separated by commas, no number has a decimal point, and some number cannot be thousands, as
	// 1,250 can (0,125 cannot). Otherwise the cells are kept as they are, and marked invalid.
	function convertDecimalCommas(rows, delimiter) {
		const cells = delimiter === ',' ? [] : rows.flat();
		const commas = cells.filter(cell => DECIMAL_COMMA.test(cell));
		if (!commas.length || commas.every(cell => /^[+\-\u2212]?[1-9]\d{0,2},\d{3}$/.test(cell))) return rows;
		if (cells.some(cell => cell.includes('.') && Number.isFinite(parseNumber(cell)))) return rows;
		return rows.map(row => row.map(cell => (DECIMAL_COMMA.test(cell) ? cell.replace(',', '.') : cell)));
	}

	// One column of decimal commas has no separator to find: every line under a heading without a
	// comma is a number with one.
	function isDecimalCommaColumn(source) {
		const [heading, ...lines] = source.split('\n').map(line => line.trim());
		return !heading.includes(',') && lines.length > 0 && lines.every(line => line === '' || DECIMAL_COMMA.test(line));
	}

	function parseDelimited(text, spreadsheet = false) {
		const source = String(text ?? '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
		const delimiter = spreadsheet || isDecimalCommaColumn(source) ? '\t' : detectDelimiter(source);
		return convertDecimalCommas(splitDelimited(source, delimiter), delimiter);
	}

	// Spreadsheets copy tab-separated rows; text separated by semicolons or commas is accepted too.
	// spreadsheet: the clipboard says that the text is a table's cells, so only tabs separate them.
	function parsePastedText(text, spreadsheet = false) {
		return parseDelimited(text, spreadsheet);
	}

	// A cell that is a value of some kind (1,250 or 5 % too) is not a heading.
	function looksLikeHeaderRow(cells) {
		return cells.some(cell => !isBlank(cell) && !Number.isFinite(parseNumber(cell)) && !/^[\d\s.,+\-\u2212±%]+$/.test(cell));
	}

	// "Length / m" or "Length (m)" splits into a name and a unit.
	function splitHeader(text) {
		const header = String(text || '').replace(/\s+/g, ' ').trim();
		const slash = header.match(/^(.*\S)\s+\/\s+(.+)$/);
		if (slash) return { name: slash[1], unit: slash[2] };
		const bracket = header.match(/^(.*\S)\s*[([]([^()[\]]+)[)\]]$/);
		if (bracket) return { name: bracket[1], unit: bracket[2] };
		return { name: header, unit: '' };
	}

	// Pastes a block at a cell, adding rows and columns as needed. A text first row pasted
	// into the top row becomes the column names. Returns how many cells were filled.
	function applyPaste(sheet, startRow, startColumn, grid, makeColumn) {
		let rows = grid.filter(row => row.length);
		if (!rows.length) return { cells: 0, headers: false };
		let headers = null;
		if (startRow === 0 && rows.length > 1 && looksLikeHeaderRow(rows[0])) {
			headers = rows[0];
			rows = rows.slice(1);
		}
		const width = rows.reduce((most, row) => Math.max(most, row.length), headers ? headers.length : 0);
		while (sheet.columns.length < startColumn + width) {
			insertColumn(sheet, sheet.columns.length, makeColumn());
		}
		if (sheet.rowCount < startRow + rows.length) setRowCount(sheet, startRow + rows.length);
		let filled = 0;
		rows.forEach((row, r) => {
			row.forEach((value, c) => {
				sheet.columns[startColumn + c].cells[startRow + r] = value;
				filled += 1;
			});
		});
		if (headers) {
			headers.forEach((header, c) => {
				if (isBlank(header)) return;
				// A bar's heading is its name, whole: the value axis carries the unit.
				const { name, unit } = isBarSheet(sheet) ? { name: header.replace(/\s+/g, ' ').trim(), unit: '' } : splitHeader(header);
				const column = sheet.columns[startColumn + c];
				column.name = name.slice(0, NAME_MAX_LENGTH);
				column.unit = unit.slice(0, NAME_MAX_LENGTH);
			});
		}
		return { cells: filled, headers: !!headers };
	}

	// Mean of Repeats once wrote its half spread as (max(...) - min(...)) / 2, which gives 0 for a
	// single reading; halfspread(...) leaves that row blank instead.
	const OLD_HALF_SPREAD = /^\s*\(\s*max\(([^()]*)\)\s*-\s*min\(\1\)\s*\)\s*\/\s*2\s*$/;

	function normalizeColumn(saved, fallbackId) {
		const column = createColumn(typeof saved?.id === 'string' ? saved.id : fallbackId, saved || {}, 0);
		// Keep existing labels intact, including longer headings imported from PanPhyPlotOG.
		if (typeof saved?.name === 'string') column.name = saved.name;
		if (typeof saved?.unit === 'string') column.unit = saved.unit;
		const old = column.formula.match(OLD_HALF_SPREAD);
		if (old) column.formula = `halfspread(${old[1].trim()})`;
		return column;
	}

	function normalizeGraphView(view) {
		const clean = {};
		['xaxis', 'yaxis'].forEach(axis => {
			const range = view?.[axis];
			if (Array.isArray(range) && range.length === 2 && range.every(Number.isFinite) && range[0] !== range[1]) clean[axis] = range.slice();
		});
		return clean;
	}

	// An axis label typed on the graph, with the headers it replaced: { x: { text, key }, y: ... }.
	// It stands until those headers change (see plot.js).
	const AXIS_LABEL_MAX_LENGTH = 200;

	function normalizeAxisLabels(labels) {
		const clean = {};
		['x', 'y'].forEach(axis => {
			const entry = labels?.[axis];
			if (typeof entry?.text === 'string' && entry.text.trim() !== '' && typeof entry.key === 'string') {
				clean[axis] = { text: entry.text.slice(0, AXIS_LABEL_MAX_LENGTH), key: entry.key };
			}
		});
		return clean;
	}

	// Repairs anything malformed in saved state so a bad save never stops the app loading.
	function normalizeState(saved) {
		if (!saved || typeof saved !== 'object' || !Array.isArray(saved.sheets) || !saved.sheets.length) return createState();
		const state = {
			version: 1,
			nextId: Number.isInteger(saved.nextId) ? saved.nextId : 0,
			activeSheet: 0,
			latexMode: saved.latexMode === true,
			originalImportDecision: ['accepted', 'declined'].includes(saved.originalImportDecision) ? saved.originalImportDecision : null,
			sheets: [],
			fits: saved.fits && typeof saved.fits === 'object' ? saved.fits : {},
			curves: saved.curves && typeof saved.curves === 'object' ? saved.curves : {},
			customFits: saved.customFits && typeof saved.customFits === 'object' ? saved.customFits : {},
			extents: saved.extents && typeof saved.extents === 'object' ? saved.extents : {},
			weightFits: saved.weightFits === true,
			showResiduals: saved.showResiduals === true,
			combinedGroupBy: GROUP_MODES.includes(saved.combinedGroupBy) ? saved.combinedGroupBy : 'columns',
			equationDecimals: Number.isInteger(saved.equationDecimals)
				? Math.min(Math.max(saved.equationDecimals, 0), EQUATION_DECIMALS_MAX)
				: EQUATION_DECIMALS_DEFAULT
		};
		const ids = createIdSource(state);
		const seen = new Set();
		saved.sheets.forEach((savedSheet) => {
			if (!savedSheet || typeof savedSheet !== 'object') return;
			const columns = (Array.isArray(savedSheet.columns) ? savedSheet.columns : [])
				.map(column => normalizeColumn(column, ids.next('c')))
				.map((column) => {
					if (seen.has(column.id)) column.id = ids.next('c');
					seen.add(column.id);
					return column;
				});
			let sheetId = typeof savedSheet.id === 'string' ? savedSheet.id : ids.next('s');
			if (seen.has(sheetId)) sheetId = ids.next('s');
			seen.add(sheetId);
			const sheet = {
				id: sheetId,
				name: typeof savedSheet.name === 'string' ? savedSheet.name.slice(0, SHEET_NAME_MAX_LENGTH) : '',
				rowCount: Math.max(1, ...columns.map(column => column.cells.length), Number.isInteger(savedSheet.rowCount) ? savedSheet.rowCount : DEFAULT_ROWS),
				columns: columns.length ? columns : [createColumn(ids.next('c'), { name: 'x', role: 'X' }), createColumn(ids.next('c'), { name: 'y', role: 'Y' })],
				title: {
					text: typeof savedSheet.title?.text === 'string' ? savedSheet.title.text : '',
					automatic: savedSheet.title?.automatic !== false
				},
				fitSeries: typeof savedSheet.fitSeries === 'string' ? savedSheet.fitSeries : null,
				graphView: normalizeGraphView(savedSheet.graphView),
				axisLabels: normalizeAxisLabels(savedSheet.axisLabels),
				hiddenSeries: Array.isArray(savedSheet.hiddenSeries) ? savedSheet.hiddenSeries.filter(id => typeof id === 'string') : [],
				chartType: CHART_TYPES.includes(savedSheet.chartType) ? savedSheet.chartType : 'scatter',
				valueAxis: {
					name: typeof savedSheet.valueAxis?.name === 'string' ? savedSheet.valueAxis.name.slice(0, NAME_MAX_LENGTH) : '',
					unit: typeof savedSheet.valueAxis?.unit === 'string' ? savedSheet.valueAxis.unit.slice(0, NAME_MAX_LENGTH) : ''
				},
				categoryTitle: typeof savedSheet.categoryTitle === 'string' ? savedSheet.categoryTitle.slice(0, NAME_MAX_LENGTH) : '',
				errorBars: savedSheet.errorBars === true,
				variedBars: savedSheet.variedBars === true
			};
			setRowCount(sheet, sheet.rowCount);
			state.sheets.push(sheet);
		});
		if (!state.sheets.length) return createState();
		const active = Number(saved.activeSheet);
		state.activeSheet = Number.isInteger(active) ? Math.min(Math.max(active, 0), state.sheets.length - 1) : 0;
		const numericIds = [...seen].map(id => Number(id.slice(1))).filter(Number.isInteger);
		state.nextId = Math.max(state.nextId, ...numericIds, 0);
		return state;
	}

	/* ---------- Formula columns ---------- */

	// Column letters always mean their column, so a sixth column makes E a column, not Euler's number.
	const FORMULA_CONSTANTS = new Set(['pi', 'e', 'tau', 'PI', 'E']);
	// Only these two are never a column's name: a column named E (energy) or tau (time constant) is that column.
	const RESERVED_CONSTANTS = new Set(['pi', 'e']);
	const FORMULA_FUNCTIONS = new Set([
		'abs', 'sqrt', 'cbrt', 'exp', 'log', 'log10', 'log2', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
		'sinh', 'cosh', 'tanh', 'pow', 'square', 'cube', 'nthRoot', 'hypot', 'round', 'floor', 'ceil', 'sign',
		'min', 'max', 'mean', 'median', 'sum', 'std', 'halfspread'
	]);
	// Over repeat readings, these use whichever readings a row has; a blank reading is left out.
	const READING_AGGREGATES = new Set(['mean', 'median', 'min', 'max', 'halfspread']);

	function presentValues(values) {
		return values.flat(Infinity).filter(value => typeof value === 'number' && Number.isFinite(value));
	}

	const AGGREGATE_SCOPE = {
		mean: (...values) => {
			const present = presentValues(values);
			return present.length ? present.reduce((sum, value) => sum + value, 0) / present.length : NaN;
		},
		median: (...values) => {
			const present = presentValues(values).sort((a, b) => a - b);
			if (!present.length) return NaN;
			const middle = Math.floor(present.length / 2);
			return present.length % 2 ? present[middle] : (present[middle - 1] + present[middle]) / 2;
		},
		min: (...values) => {
			const present = presentValues(values);
			return present.length ? Math.min(...present) : NaN;
		},
		max: (...values) => {
			const present = presentValues(values);
			return present.length ? Math.max(...present) : NaN;
		},
		// Half the spread between the largest and smallest readings; one reading has no spread.
		halfspread: (...values) => {
			const present = presentValues(values);
			return present.length >= 2 ? (Math.max(...present) - Math.min(...present)) / 2 : NaN;
		}
	};
	const FORMULA_FORBIDDEN_NODES = new Set(['AssignmentNode', 'FunctionAssignmentNode', 'BlockNode', 'AccessorNode', 'IndexNode', 'ObjectNode']);
	const DELETED_COLUMN_SYMBOL = 'deletedColumn';
	const IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

	function letterIndex(letters) {
		if (!/^[A-Z]+$/.test(letters)) return -1;
		let index = 0;
		for (const ch of letters) index = index * 26 + (ch.charCodeAt(0) - 64);
		return index - 1;
	}

	function isFormulaColumn(column) {
		return typeof column.formula === 'string' && column.formula.trim() !== '';
	}

	function cleanFormulaText(text) {
		return String(text ?? '').trim().replace(/^=\s*/, '');
	}

	// Symbol -> column id: every column's letter, plus each name that is a valid, unambiguous identifier.
	function getFormulaSymbols(sheet) {
		const symbols = new Map();
		sheet.columns.forEach((column, index) => symbols.set(columnLetter(index), column.id));
		const counts = new Map();
		sheet.columns.forEach((column) => {
			const name = String(column.name || '').trim();
			counts.set(name, (counts.get(name) || 0) + 1);
		});
		sheet.columns.forEach((column) => {
			const name = String(column.name || '').trim();
			if (!IDENTIFIER_PATTERN.test(name) || counts.get(name) > 1 || symbols.has(name)) return;
			if (RESERVED_CONSTANTS.has(name) || FORMULA_FUNCTIONS.has(name) || name === DELETED_COLUMN_SYMBOL) return;
			symbols.set(name, column.id);
		});
		return symbols;
	}

	// Parses a formula and lists the columns it reads, or explains in plain words why it cannot run.
	function analyzeFormula(sheet, text, math) {
		const formula = cleanFormulaText(text);
		if (!formula) return { ok: false, error: 'Enter a formula, such as T^2 or 1/L.' };
		let node;
		try {
			node = math.parse(formula);
		} catch (error) {
			return { ok: false, error: `Check the formula: ${error.message}` };
		}
		const symbols = getFormulaSymbols(sheet);
		const refs = new Map();
		const required = new Set();
		let problem = null;
		node.traverse((child, path, parent) => {
			if (child.isSymbolNode && path !== 'fn' && symbols.has(child.name)) {
				const insideAggregate = parent && parent.isFunctionNode && READING_AGGREGATES.has(parent.fn && parent.fn.name);
				if (!insideAggregate) required.add(child.name);
			}
			if (problem) return;
			if (FORMULA_FORBIDDEN_NODES.has(child.type)) {
				problem = 'Formulas cannot assign values or define functions.';
			} else if (child.isFunctionNode) {
				const name = child.fn && child.fn.name;
				if (!FORMULA_FUNCTIONS.has(name)) problem = `${name || 'That'} is not an available function.`;
			} else if (child.isSymbolNode && path !== 'fn') {
				if (child.name === DELETED_COLUMN_SYMBOL) problem = 'This formula used a column that has been deleted.';
				else if (symbols.has(child.name)) refs.set(child.name, symbols.get(child.name));
				else if (FORMULA_FUNCTIONS.has(child.name)) problem = `${child.name} is a function here. To use a column with that name, type its letter.`;
				else if (!FORMULA_CONSTANTS.has(child.name)) problem = `${child.name} is not a column letter or column name in this sheet.`;
			}
		});
		if (problem) return { ok: false, error: problem };
		const optional = new Set([...refs.keys()].filter(symbol => !required.has(symbol)));
		return { ok: true, formula, node, refs, optional, compiled: node.compile() };
	}

	// Computed values keep ten significant figures, which hides floating-point noise such as 2.4025000000000003.
	function formatComputed(value) {
		return String(Number(value.toPrecision(10)));
	}

	// A blank or invalid input leaves the row blank, unless it only feeds a reading aggregate
	// such as mean(B, C, D), which then uses the readings that are there.
	function readFormulaScope(sheet, analysis, row) {
		const scope = { ...AGGREGATE_SCOPE };
		for (const [symbol, id] of analysis.refs) {
			const column = sheet.columns.find(entry => entry.id === id);
			const value = parseNumber(column ? column.cells[row] : '');
			if (!Number.isFinite(value) && !(analysis.optional && analysis.optional.has(symbol))) return null;
			scope[symbol] = value;
		}
		return scope;
	}

	function evaluateScope(analysis, scope) {
		try {
			const result = analysis.compiled.evaluate(scope);
			return typeof result === 'number' && Number.isFinite(result) ? result : NaN;
		} catch (error) {
			return NaN;
		}
	}

	function evaluateFormulaRow(sheet, analysis, row) {
		const scope = readFormulaScope(sheet, analysis, row);
		const result = scope ? evaluateScope(analysis, scope) : NaN;
		return Number.isFinite(result) ? formatComputed(result) : '';
	}

	// Whether any row has a number for every input of a column's formula.
	function hasFormulaInputs(sheet, column, math) {
		const analysis = analyzeFormula(sheet, column.formula, math);
		return analysis.ok && Array.from({ length: sheet.rowCount }, (_, row) => row).some(row => readFormulaScope(sheet, analysis, row));
	}

	function isPropagatedColumn(column) {
		return typeof column.propagateFrom === 'string' && column.propagateFrom !== '';
	}

	function isComputedColumn(column) {
		return isFormulaColumn(column) || isPropagatedColumn(column);
	}

	// Each column's own uncertainty column, by the same pairing rule as the graph.
	function getUncertaintyColumns(sheet) {
		const map = new Map();
		getSeries(sheet).forEach((series) => {
			if (series.yErrCol) map.set(series.yCol.id, series.yErrCol);
			if (series.xCol && series.xErrCol) map.set(series.xCol.id, series.xErrCol);
		});
		let currentX = null;
		sheet.columns.forEach((column) => {
			if (column.role === 'X') currentX = column;
			else if (column.role === 'xErr' && currentX && !map.has(currentX.id)) map.set(currentX.id, column);
		});
		return map;
	}

	// First-order propagation: Δf = √Σ(∂f/∂xᵢ · Δxᵢ)², with each derivative taken numerically for this row.
	function propagateRow(sheet, analysis, uncertainties, row) {
		const scope = readFormulaScope(sheet, analysis, row);
		if (!scope || !Number.isFinite(evaluateScope(analysis, scope))) return '';
		let sum = 0;
		let used = false;
		// A column read by its letter and by its name (B*T) is still one quantity, so both move together.
		for (const id of new Set(analysis.refs.values())) {
			const errorColumn = uncertainties.get(id);
			if (!errorColumn) continue;
			const symbols = [...analysis.refs.keys()].filter(symbol => analysis.refs.get(symbol) === id);
			const value = scope[symbols[0]];
			if (!Number.isFinite(value)) continue;
			const error = toAbsoluteError(errorColumn.cells[row], value, errorColumn.errorType);
			if (!(error > 0)) continue;
			// A small part of the uncertainty where that is finer, so that a fast wave, such as
			// sin(2*pi*440*t) at a late t, is not stepped over.
			const step = Math.max(Math.min(Math.max(Math.abs(value), error) * 1e-6, error * 1e-3), Math.abs(value) * 1e-9);
			const moved = to => ({ ...scope, ...Object.fromEntries(symbols.map(symbol => [symbol, to])) });
			const plus = evaluateScope(analysis, moved(value + step));
			const minus = evaluateScope(analysis, moved(value - step));
			if (!Number.isFinite(plus) || !Number.isFinite(minus)) return '';
			sum += (((plus - minus) / (2 * step)) * error) ** 2;
			used = true;
		}
		// Six significant figures: more would only show the numerical derivative's rounding noise.
		return used ? String(Number(Math.sqrt(sum).toPrecision(6))) : '';
	}

	// Recalculates every formula and propagated-uncertainty column in dependency order.
	// A row with a blank or invalid input stays blank.
	function recomputeFormulas(sheet, math) {
		const computed = sheet.columns.filter(isComputedColumn);
		if (!computed.length || !math) return false;
		const uncertainties = getUncertaintyColumns(sheet);
		const nodes = new Map();
		computed.forEach((column) => {
			if (isFormulaColumn(column)) {
				const analysis = analyzeFormula(sheet, column.formula, math);
				nodes.set(column.id, { analysis, error: analysis.ok ? '' : analysis.error, deps: analysis.ok ? [...analysis.refs.values()] : [] });
				return;
			}
			const source = sheet.columns.find(entry => entry.id === column.propagateFrom);
			if (!source || !isFormulaColumn(source)) {
				nodes.set(column.id, { error: 'The formula column this uncertainty comes from has been deleted or no longer has a formula.', deps: [] });
				return;
			}
			const analysis = analyzeFormula(sheet, source.formula, math);
			const refs = analysis.ok ? [...analysis.refs.values()] : [];
			nodes.set(column.id, {
				analysis,
				propagated: true,
				error: '',
				deps: [source.id, ...refs, ...refs.map(id => uncertainties.get(id)).filter(Boolean).map(entry => entry.id)]
			});
		});
		const order = [];
		const state = new Map();
		const visit = (id, trail) => {
			if (state.get(id) === 'done') return;
			const node = nodes.get(id);
			if (state.get(id) === 'visiting') {
				trail.slice(trail.indexOf(id)).forEach((entry) => {
					const member = nodes.get(entry);
					if (member && !member.error) member.error = trail.length === 2 && trail[0] === id
						? 'A formula cannot use its own column.'
						: 'This formula depends on itself through other columns.';
				});
				return;
			}
			state.set(id, 'visiting');
			node.deps.forEach((dep) => { if (nodes.has(dep)) visit(dep, [...trail, dep]); });
			state.set(id, 'done');
			order.push(id);
		};
		computed.forEach(column => visit(column.id, [column.id]));
		let changed = false;
		order.forEach((id) => {
			const column = sheet.columns.find(entry => entry.id === id);
			const node = nodes.get(id);
			let error = node.error;
			if (!error && node.deps.some(dep => nodes.has(dep) && nodes.get(dep).error)) {
				error = node.propagated ? 'The formula this uncertainty comes from has a problem.' : 'A column this formula uses has a problem.';
			}
			if (column.formulaError !== error) changed = true;
			column.formulaError = error;
			for (let row = 0; row < sheet.rowCount; row++) {
				let value = '';
				if (!error) value = node.propagated ? propagateRow(sheet, node.analysis, uncertainties, row) : evaluateFormulaRow(sheet, node.analysis, row);
				if (column.cells[row] !== value) {
					column.cells[row] = value;
					changed = true;
				}
			}
		});
		return changed;
	}

	// Rows that Fill with one value should set. An uncertainty column follows the readings of the
	// column it belongs to (gaps included); any other column follows rows with data elsewhere.
	function getFillTarget(sheet, column) {
		const owner = [...getUncertaintyColumns(sheet).entries()].find(([, error]) => error === column);
		const ownerColumn = owner ? sheet.columns.find(entry => entry.id === owner[0]) : null;
		const rows = [];
		for (let row = 0; row < sheet.rowCount; row++) {
			const hasData = ownerColumn
				? !isBlank(ownerColumn.cells[row])
				: sheet.columns.some(entry => entry !== column && !isBlank(entry.cells[row]));
			if (hasData) rows.push(row);
		}
		return { rows, owner: ownerColumn };
	}

	// The symbolic working for the formula dialog: each ∂f/∂x that has an uncertainty, as TeX.
	function describePropagation(sheet, column, math) {
		const analysis = analyzeFormula(sheet, column.formula, math);
		if (!analysis.ok) return null;
		const uncertainties = getUncertaintyColumns(sheet);
		const terms = [];
		// One term for each column, however many of its symbols the formula uses.
		const symbolOf = new Map();
		for (const [symbol, id] of analysis.refs) if (!symbolOf.has(id)) symbolOf.set(id, symbol);
		const node = analysis.node.transform((child, path) => {
			const id = child.isSymbolNode && path !== 'fn' ? analysis.refs.get(child.name) : undefined;
			return id === undefined || symbolOf.get(id) === child.name ? child : new math.SymbolNode(symbolOf.get(id));
		});
		for (const [id, symbol] of symbolOf) {
			const errorColumn = uncertainties.get(id);
			if (!errorColumn) continue;
			let derivative = null;
			try {
				derivative = math.derivative(node, symbol).toTex();
			} catch (error) {
				derivative = null;
			}
			terms.push({ symbol, derivative, percentage: errorColumn.errorType === 'percentage' });
		}
		return { terms, missing: [...symbolOf].filter(([id]) => !uncertainties.has(id)).map(([, symbol]) => symbol) };
	}

	// After a rename, a formula that used a column's old name is rewritten to its new name, or to
	// its letter when the new name cannot be used as a symbol (blank, repeated or not one word).
	function remapFormulaNames(sheet, previousSymbols, math) {
		const current = getFormulaSymbols(sheet);
		const nameFor = (id) => {
			const index = sheet.columns.findIndex(column => column.id === id);
			if (index < 0) return DELETED_COLUMN_SYMBOL;
			const letter = columnLetter(index);
			const alias = [...current.entries()].find(([symbol, target]) => target === id && symbol !== letter);
			return alias ? alias[0] : letter;
		};
		let changed = false;
		sheet.columns.filter(isFormulaColumn).forEach((column) => {
			let node;
			try {
				node = math.parse(cleanFormulaText(column.formula));
			} catch (error) {
				return;
			}
			let rewritten = false;
			const result = node.transform((child, path) => {
				// Letters in use name columns by position, which a rename does not change.
				const isLetter = letterIndex(child.name) >= 0 && letterIndex(child.name) < sheet.columns.length;
				if (!child.isSymbolNode || path === 'fn' || isLetter) return child;
				const id = previousSymbols.get(child.name);
				if (id === undefined || current.get(child.name) === id) return child;
				rewritten = true;
				return new math.SymbolNode(nameFor(id));
			});
			if (rewritten) {
				column.formula = result.toString();
				changed = true;
			}
		});
		return changed;
	}

	// Column letters in formulas follow their columns when columns move, appear or are deleted. A name
	// that has become a letter (F, once there is a sixth column) keeps meaning the column it named:
	// previousSymbols is getFormulaSymbols from before the change.
	function remapFormulaLetters(sheet, previousIds, math, previousSymbols = new Map()) {
		const current = getFormulaSymbols(sheet);
		sheet.columns.filter(isFormulaColumn).forEach((column) => {
			let node;
			try {
				node = math.parse(cleanFormulaText(column.formula));
			} catch (error) {
				return;
			}
			let rewritten = false;
			const result = node.transform((child, path) => {
				if (!child.isSymbolNode || path === 'fn') return child;
				const oldIndex = letterIndex(child.name);
				if (oldIndex < 0 || oldIndex >= previousIds.length) {
					const id = previousSymbols.get(child.name);
					if (id === undefined || !current.has(child.name) || current.get(child.name) === id) return child;
					const index = sheet.columns.findIndex(entry => entry.id === id);
					rewritten = true;
					return new math.SymbolNode(index < 0 ? DELETED_COLUMN_SYMBOL : columnLetter(index));
				}
				const newIndex = sheet.columns.findIndex(entry => entry.id === previousIds[oldIndex]);
				const name = newIndex < 0 ? DELETED_COLUMN_SYMBOL : columnLetter(newIndex);
				if (name === child.name) return child;
				rewritten = true;
				return new math.SymbolNode(name);
			});
			if (rewritten) column.formula = result.toString();
		});
	}

	/* ---------- Mean of repeats ---------- */

	// T1, T2, T3 share the name T; anything less tidy is called "mean".
	function getRepeatBaseName(names) {
		const bases = names.map(name => String(name || '').trim().replace(/[\s_-]*\d+$/, '').trim());
		return bases.length && bases[0] && bases.every(base => base === bases[0]) ? bases[0] : 'mean';
	}

	function buildRepeatFormulas(sheet, columns) {
		const refs = columns.map(column => columnLetter(sheet.columns.indexOf(column))).join(', ');
		return {
			mean: `mean(${refs})`,
			halfSpread: `halfspread(${refs})`
		};
	}

	/* ---------- CSV ---------- */

	function parseCsv(text) {
		return parseDelimited(text).filter(entry => entry.some(value => value !== ''));
	}

	function escapeCsvCell(value) {
		const text = String(value ?? '');
		return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
	}

	// Headings read "name / unit", which import splits back into a name and a unit. A percentage
	// uncertainty is headed %, so that it is not read back as an absolute one.
	function buildCsv(sheet) {
		let lastRow = -1;
		sheet.columns.forEach((column) => {
			column.cells.forEach((value, row) => { if (!isBlank(value) && row > lastRow) lastRow = row; });
		});
		// A bar sheet's columns have no units of their own: the value axis carries the unit.
		const lines = [sheet.columns.map(column => escapeCsvCell(formatAxisLabel(getColumnLabel(sheet, column),
			isBarSheet(sheet) ? '' : isPercentageColumn(column) ? '%' : column.unit)))];
		for (let row = 0; row <= lastRow; row++) {
			lines.push(sheet.columns.map(column => escapeCsvCell(column.cells[row] ?? '')));
		}
		return `${lines.map(line => (Array.isArray(line) ? line.join(',') : line)).join('\r\n')}\r\n`;
	}

	// A suggestion only: the import preview lets the student change every role.
	function guessImportRole(header, index) {
		const text = String(header || '').trim();
		const errorType = /%|percent/i.test(text) ? 'percentage' : 'absolute';
		if (/^(Δ|∆|±|delta\b)|uncertaint|\berr(or)?\b/i.test(text) || /^d[A-Z]/.test(text)) {
			return { role: /^(Δ|∆|±|delta\s*)?x\b|\bx[\s_-]*(uncertaint|err)/i.test(text) ? 'xErr' : 'yErr', errorType };
		}
		return { role: index === 0 ? 'X' : 'Y', errorType: 'absolute' };
	}

	// "Δx" belongs to whichever column is called x (or x1, x2…): the X column gives ±ΔX, a Y column ±ΔY.
	function guessImportRoles(headers) {
		const roles = headers.map((header, index) => guessImportRole(header, index));
		// Case matters: t (time) and T (period) are different quantities.
		const baseOf = text => String(text || '').trim().replace(/[\s_-]*\d+$/, '');
		const names = headers.map(header => splitHeader(header).name);
		return roles.map((entry, index) => {
			if (entry.role !== 'xErr' && entry.role !== 'yErr') return entry;
			const quantity = baseOf(names[index]
				.replace(/^(Δ|∆|±|delta\s*|d(?=[A-Z]))/i, '')
				.replace(/\b(uncertainty|uncertainties|error|err)\b|\bin\b|%|\(.*\)/gi, ''));
			if (!quantity) return entry;
			const owner = roles.findIndex((other, otherIndex) => (other.role === 'X' || other.role === 'Y') && baseOf(names[otherIndex]) === quantity);
			if (owner < 0) return entry;
			return { ...entry, role: roles[owner].role === 'X' ? 'xErr' : 'yErr' };
		});
	}

	// Replaces a sheet's columns with imported ones; roles[i] gives each column's { role, errorType }.
	function importRows(sheet, rows, options, ids) {
		const width = rows.reduce((most, row) => Math.max(most, row.length), 0);
		const headers = options.headers ? rows[0] || [] : [];
		const data = options.headers ? rows.slice(1) : rows;
		// A bar sheet takes each column as a bar: the whole heading is its name, and no row is spare.
		const bar = options.bar === true;
		const rowCount = bar ? Math.max(BAR_START_ROWS, data.length) : Math.max(DEFAULT_ROWS, data.length + 1);
		sheet.columns = Array.from({ length: width }, (_, index) => {
			const { name, unit } = bar ? { name: String(headers[index] || '').trim(), unit: '' } : splitHeader(headers[index] || '');
			const role = options.roles[index] || { role: index === 0 && bar ? 'X' : 'Y', errorType: 'absolute' };
			return createColumn(ids.next('c'), {
				name: (name || (index === 0 && !bar ? 'x' : '')).slice(0, NAME_MAX_LENGTH),
				unit,
				role: role.role,
				errorType: role.errorType,
				cells: data.map(row => row[index] ?? '')
			}, rowCount);
		});
		sheet.rowCount = rowCount;
		setRowCount(sheet, rowCount);
		sheet.fitSeries = null;
		sheet.hiddenSeries = [];
		sheet.graphView = {};
		if (bar) sheet.chartType = 'bar';
		return sheet;
	}

	const api = {
		ROLES,
		CHART_TYPES,
		BAR_START_ROWS,
		GROUP_MODES,
		isBarSheet,
		setChartType,
		copySheetAs,
		getBars,
		hasBars,
		getCombinedMode,
		getCombinedBars,
		DEFAULT_ROWS,
		COLUMN_WIDTH_MIN,
		COLUMN_WIDTH_MAX,
		EQUATION_DECIMALS_DEFAULT,
		EQUATION_DECIMALS_MAX,
		NAME_MAX_LENGTH,
		SHEET_NAME_MAX_LENGTH,
		parseNumber,
		isBlank,
		columnLetter,
		isFitSymbol,
		getFitSymbol,
		formatFitSymbols,
		STYLE_COLORS,
		STYLE_SYMBOLS,
		normalizeStyle,
		hasStyle,
		assignSeriesColors,
		assignBarColors,
		createColumn,
		createSheet,
		createIdSource,
		createState,
		getColumnLabel,
		getSeries,
		findSeries,
		getSeriesPoints,
		isPercentageColumn,
		isCellInvalid,
		formatAxisLabel,
		isSheetEmpty,
		clearSheetData,
		resetSheet,
		setRowCount,
		insertRow,
		removeRow,
		insertColumn,
		removeColumn,
		moveColumn,
		moveColumnTo,
		normalizeRange,
		getRangeText,
		fillRange,
		parsePastedText,
		splitHeader,
		applyPaste,
		normalizeState,
		normalizeGraphView,
		normalizeAxisLabels,
		AXIS_LABEL_MAX_LENGTH,
		FORMULA_FUNCTIONS,
		isFormulaColumn,
		isPropagatedColumn,
		isComputedColumn,
		getUncertaintyColumns,
		getFillTarget,
		describePropagation,
		cleanFormulaText,
		getFormulaSymbols,
		analyzeFormula,
		recomputeFormulas,
		hasFormulaInputs,
		remapFormulaLetters,
		remapFormulaNames,
		getRepeatBaseName,
		buildRepeatFormulas,
		parseCsv,
		buildCsv,
		guessImportRole,
		guessImportRoles,
		importRows
	};

	if (typeof module === 'object' && module.exports) module.exports = api;
	else root.PanPhyPlotModel = api;
})(typeof globalThis === 'object' ? globalThis : this);
